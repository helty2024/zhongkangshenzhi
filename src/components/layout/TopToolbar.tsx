import type { ChangeEvent } from 'react';
import { useRef } from 'react';
import { PRIMITIVE_DEFINITIONS } from '../../features/geometry/geometryTypes';
import { parseProjectFile, serializeProject } from '../../features/import-export/projectSerializer';
import { useDesignerStore } from '../../store/designerStore';
import type { TransformMode } from '../../store/storeTypes';
import {
  createTimestampedFilename,
  downloadBlob,
  downloadJson,
  downloadUrl,
  readJsonFile,
} from '../../utils/file';

const transformModes: Array<{ mode: TransformMode; label: string }> = [
  { mode: 'translate', label: '移动' },
  { mode: 'rotate', label: '旋转' },
  { mode: 'scale', label: '缩放' },
];

export function TopToolbar() {
  const modelInputRef = useRef<HTMLInputElement>(null);
  const projectInputRef = useRef<HTMLInputElement>(null);
  const objects = useDesignerStore((state) => state.objects);
  const lights = useDesignerStore((state) => state.lights);
  const renderSettings = useDesignerStore((state) => state.renderSettings);
  const selectedObjectIds = useDesignerStore((state) => state.selectedObjectIds);
  const addPrimitive = useDesignerStore((state) => state.addPrimitive);
  const addModel = useDesignerStore((state) => state.addModel);
  const deleteObjects = useDesignerStore((state) => state.deleteObjects);
  const loadProject = useDesignerStore((state) => state.loadProject);
  const transformMode = useDesignerStore((state) => state.transformMode);
  const setTransformMode = useDesignerStore((state) => state.setTransformMode);

  const handleImportModel = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];

    if (file) {
      addModel(file);
    }

    event.currentTarget.value = '';
  };

  const handleSaveProject = () => {
    const project = serializeProject(objects, lights, renderSettings);
    const filename = createTimestampedFilename('zhongkangshenzhi-project', 'json');

    downloadJson(filename, project);
  };

  const handleLoadProject = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];

    if (!file) {
      return;
    }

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

  const handleExportImage = () => {
    const viewport = document.querySelector('.designer-canvas');
    const canvas =
      viewport?.querySelector<HTMLCanvasElement>('canvas') ??
      document.querySelector<HTMLCanvasElement>('canvas.designer-canvas, canvas');

    if (!canvas) {
      window.alert('未找到可导出的 3D 视图');
      return;
    }

    const filename = createTimestampedFilename('design-preview', 'png');

    try {
      if (typeof canvas.toDataURL === 'function') {
        const dataUrl = canvas.toDataURL('image/png');

        if (dataUrl.startsWith('data:image/png')) {
          downloadUrl(filename, dataUrl);
          return;
        }
      }
    } catch {
      // Fall back to toBlob below when a browser cannot synchronously read the canvas.
    }

    if (typeof canvas.toBlob === 'function') {
      canvas.toBlob((blob) => {
        if (!blob) {
          window.alert('导出图片失败，请稍后重试');
          return;
        }

        downloadBlob(filename, blob);
      }, 'image/png');
      return;
    }

    window.alert('当前浏览器不支持导出 PNG 图片');
  };

  return (
    <header className="top-toolbar">
      <div className="brand-block">
        <span className="brand-mark">ZS</span>
        <div>
          <h1>Zhongkangshenzhi 3D Designer</h1>
          <p>Web MVP</p>
        </div>
      </div>

      <div className="toolbar-group" aria-label="添加基础几何体">
        {PRIMITIVE_DEFINITIONS.map((item) => (
          <button key={item.type} type="button" onClick={() => addPrimitive(item.type)}>
            添加{item.label}
          </button>
        ))}
      </div>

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

      <div className="toolbar-group">
        <button
          type="button"
          disabled={selectedObjectIds.length === 0}
          onClick={() => deleteObjects(selectedObjectIds)}
        >
          删除选中
        </button>
      </div>

      <div className="toolbar-group muted-actions" aria-label="导入导出">
        <input
          ref={modelInputRef}
          className="visually-hidden"
          type="file"
          accept=".glb,.gltf,model/gltf-binary,model/gltf+json"
          onChange={handleImportModel}
        />
        <input
          ref={projectInputRef}
          className="visually-hidden"
          type="file"
          accept=".json,application/json"
          onChange={handleLoadProject}
        />
        <button type="button" onClick={() => modelInputRef.current?.click()}>
          导入模型
        </button>
        <button type="button" onClick={handleSaveProject}>
          保存项目
        </button>
        <button type="button" onClick={() => projectInputRef.current?.click()}>
          加载项目
        </button>
        <button type="button" onClick={handleExportImage}>
          导出图片
        </button>
      </div>
    </header>
  );
}
