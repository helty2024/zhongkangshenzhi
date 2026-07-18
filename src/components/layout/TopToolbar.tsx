import type { ChangeEvent, MouseEvent } from 'react';
import { useRef, useState } from 'react';
import { AssetLibrary } from '../assets/AssetLibrary';
import { PRIMITIVE_DEFINITIONS } from '../../features/geometry/geometryTypes';
import { parseProjectFile, serializeProject } from '../../features/import-export/projectSerializer';
import { useAssetStore } from '../../store/assetStore';
import { useDesignerStore } from '../../store/designerStore';
import type { ModelAsset } from '../../types/modelAsset';
import type { TransformMode } from '../../store/storeTypes';
import { createTimestampedFilename, downloadJson, readJsonFile } from '../../utils/file';

const transformModes: Array<{ mode: TransformMode; label: string }> = [
  { mode: 'translate', label: '移动' },
  { mode: 'rotate', label: '旋转' },
  { mode: 'scale', label: '缩放' },
];

export function TopToolbar() {
  const modelInputRef = useRef<HTMLInputElement>(null);
  const projectInputRef = useRef<HTMLInputElement>(null);
  const [assetLibraryOpen, setAssetLibraryOpen] = useState(false);
  const assets = useAssetStore((state) => state.assets);
  const objects = useDesignerStore((state) => state.objects);
  const lights = useDesignerStore((state) => state.lights);
  const renderSettings = useDesignerStore((state) => state.renderSettings);
  const selectedObjectIds = useDesignerStore((state) => state.selectedObjectIds);
  const addPrimitive = useDesignerStore((state) => state.addPrimitive);
  const addModel = useDesignerStore((state) => state.addModel);
  const addAssetModel = useDesignerStore((state) => state.addAssetModel);
  const deleteObjects = useDesignerStore((state) => state.deleteObjects);
  const toggleObjectVisibility = useDesignerStore((state) => state.toggleObjectVisibility);
  const selectObject = useDesignerStore((state) => state.selectObject);
  const loadProject = useDesignerStore((state) => state.loadProject);
  const transformMode = useDesignerStore((state) => state.transformMode);
  const setTransformMode = useDesignerStore((state) => state.setTransformMode);
  const advancedToolsOpen = useDesignerStore((state) => state.advancedToolsOpen);
  const setAdvancedToolsOpen = useDesignerStore((state) => state.setAdvancedToolsOpen);
  const hasNonPersistentAssets = objects.some(
    (object) =>
      object.type === 'model' ||
      object.type === 'customModel' ||
      (object.decals?.length ?? 0) > 0,
  );

  const handleImportModel = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';

    if (!file) return;

    try {
      addModel(file);
    } catch (error) {
      const message = error instanceof Error ? error.message : '模型文件导入失败';
      window.alert(message);
    }
  };

  const handleSaveProject = () => {
    const project = serializeProject(objects, lights, renderSettings);
    const filename = createTimestampedFilename('package-preview-project', 'json');
    downloadJson(filename, project);
  };

  const handleLoadProject = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    if (!file) return;

    try {
      const json = await readJsonFile(file);
      const project = parseProjectFile(json);
      loadProject(project);
    } catch (error) {
      const message = error instanceof Error ? error.message : '项目文件加载失败';
      window.alert(message);
    } finally {
      event.currentTarget.value = '';
    }
  };

  const handleSelectObject = (objectId: string, event: MouseEvent<HTMLButtonElement>) => {
    selectObject(objectId, event.ctrlKey || event.metaKey || event.shiftKey);
  };

  const handleImportAsset = (asset: ModelAsset) => {
    addAssetModel(asset);
    setAssetLibraryOpen(false);
  };

  return (
    <header className="top-toolbar">
      <div className="brand-block">
        <div className="brand-mark">AI</div>
        <div className="brand-copy">
          <span className="creator-badge">耀林AI出品</span>
          <h1>极简包装 3D 预览工具</h1>
          <p>原型工具第一版 · 包装盒快速预览</p>
        </div>
      </div>

      <div className="toolbar-group muted-actions" aria-label="项目文件">
        <input
          ref={projectInputRef}
          className="visually-hidden"
          type="file"
          accept=".json,application/json"
          onChange={handleLoadProject}
        />
        <button type="button" onClick={handleSaveProject}>
          保存项目
        </button>
        <button type="button" onClick={() => projectInputRef.current?.click()}>
          加载项目
        </button>
        <button type="button" onClick={() => setAssetLibraryOpen(true)}>
          资产库 {assets.length}
        </button>
      </div>

      <p className={hasNonPersistentAssets ? 'toolbar-warning active' : 'toolbar-warning'}>
        当前上传贴图和外部 GLB 暂不随 JSON 持久化，第一版建议以 PNG 导出为主。
      </p>

      <details
        className="advanced-panel"
        open={advancedToolsOpen}
        onToggle={(event) => setAdvancedToolsOpen(event.currentTarget.open)}
      >
        <summary>高级功能</summary>
        <div className="advanced-panel-content">
          <section className="advanced-section">
            <h3>对象列表</h3>
            <div className="advanced-object-list">
              {objects.map((object) => (
                <div
                  key={object.id}
                  className={[
                    'object-row',
                    selectedObjectIds.includes(object.id) ? 'selected' : '',
                    object.visible ? '' : 'hidden',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  <button
                    type="button"
                    className="object-row-main"
                    onClick={(event) => handleSelectObject(object.id, event)}
                  >
                    <span className={`object-dot ${object.type}`} />
                    <span>
                      <strong>{object.name}</strong>
                      <small>{object.visible ? object.type : `${object.type} / 已隐藏`}</small>
                    </span>
                  </button>
                  <div className="object-row-actions">
                    <button type="button" onClick={() => toggleObjectVisibility(object.id)}>
                      {object.visible ? '隐藏' : '显示'}
                    </button>
                    <button type="button" className="danger" onClick={() => deleteObjects([object.id])}>
                      删除
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="advanced-section">
            <h3>添加对象</h3>
            <div className="toolbar-group wrap" aria-label="添加对象">
              {PRIMITIVE_DEFINITIONS.map((item) => (
                <button key={item.type} type="button" onClick={() => addPrimitive(item.type)}>
                  添加{item.label}
                </button>
              ))}
            </div>
          </section>

          <section className="advanced-section">
            <h3>变换控制</h3>
            <div className="toolbar-group segmented" aria-label="变换模式">
              {transformModes.map((item) => (
                <button
                  key={item.mode}
                  type="button"
                  className={transformMode === item.mode ? 'active' : ''}
                  onClick={() => setTransformMode(item.mode)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </section>

          <section className="advanced-section">
            <h3>导入模型</h3>
            <div className="toolbar-group" aria-label="GLB 导入">
              <input
                ref={modelInputRef}
                className="visually-hidden"
                type="file"
                accept=".glb,.gltf,model/gltf-binary,model/gltf+json"
                onChange={handleImportModel}
              />
              <button type="button" onClick={() => modelInputRef.current?.click()}>
                导入 GLB/GLTF
              </button>
              <button
                type="button"
                disabled={selectedObjectIds.length === 0}
                onClick={() => deleteObjects(selectedObjectIds)}
              >
                删除选中
              </button>
            </div>
          </section>
        </div>
      </details>

      {assetLibraryOpen && (
        <div
          className="asset-library-overlay"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setAssetLibraryOpen(false);
            }
          }}
        >
          <div role="dialog" aria-modal="true" aria-label="AI3D 资产库">
            <AssetLibrary
              variant="dialog"
              onClose={() => setAssetLibraryOpen(false)}
              onImportModel={handleImportAsset}
            />
          </div>
        </div>
      )}
    </header>
  );
}
