import { useState } from 'react';
import { useDesignerStore } from '../../store/designerStore';
import type { CameraViewPreset, LightPreset } from '../../store/storeTypes';
import {
  exportProductImage,
  type ProductExportBackground,
} from '../../features/export/productImageExporter';
import { MATERIAL_PRESETS } from '../../features/material/materialPresets';
import { downloadBlob } from '../../utils/file';

const lightPresets: Array<{ id: LightPreset; label: string }> = [
  { id: 'standardSoft', label: '标准柔光' },
  { id: 'leftKey', label: '左侧主光' },
  { id: 'rightKey', label: '右侧主光' },
  { id: 'metalStudio', label: '金属高光' },
];

const backgroundPresets: Array<{
  id: 'white' | 'lightGray' | 'darkGray' | 'black' | 'transparent';
  label: string;
  color: string;
}> = [
  { id: 'white', label: '白色', color: '#ffffff' },
  { id: 'lightGray', label: '浅灰', color: '#f3f6f9' },
  { id: 'darkGray', label: '深灰', color: '#24282e' },
  { id: 'black', label: '黑色', color: '#08090b' },
  { id: 'transparent', label: '透明', color: 'transparent' },
];

const cameraViews: Array<{ id: CameraViewPreset; label: string }> = [
  { id: 'front', label: '正面' },
  { id: 'left45', label: '左 45°' },
  { id: 'right45', label: '右 45°' },
  { id: 'topOblique', label: '顶部俯视' },
];

type BaseMaterialPreset = (typeof MATERIAL_PRESETS)[number];

const baseMaterialPresets: BaseMaterialPreset[] = ['matte', 'cardboard', 'metal', 'wood']
  .map((id) => MATERIAL_PRESETS.find((preset) => preset.id === id))
  .filter((preset): preset is BaseMaterialPreset => preset !== undefined);

const isMaterialPresetActive = (
  material: BaseMaterialPreset['material'],
  preset: BaseMaterialPreset,
) =>
  (material.finish === preset.id ||
    (Math.abs(material.metalness - preset.material.metalness) < 0.01 &&
  Math.abs(material.roughness - preset.material.roughness) < 0.01 &&
      Math.abs(material.opacity - preset.material.opacity) < 0.01));

export function RightInspector() {
  const [exportingBackground, setExportingBackground] = useState<ProductExportBackground | null>(
    null,
  );
  const objects = useDesignerStore((state) => state.objects);
  const lights = useDesignerStore((state) => state.lights);
  const renderSettings = useDesignerStore((state) => state.renderSettings);
  const packageFaceImages = useDesignerStore((state) => state.packageFaceImages);
  const packageFaceTransforms = useDesignerStore((state) => state.packageFaceTransforms);
  const packageTextureFitMode = useDesignerStore((state) => state.packageTextureFitMode);
  const selectedObjectId = useDesignerStore((state) => state.selectedObjectId);
  const updateObjectMaterial = useDesignerStore((state) => state.updateObjectMaterial);
  const applyLightPreset = useDesignerStore((state) => state.applyLightPreset);
  const setPreviewBrightness = useDesignerStore((state) => state.setPreviewBrightness);
  const setBackgroundPreset = useDesignerStore((state) => state.setBackgroundPreset);
  const requestCameraView = useDesignerStore((state) => state.requestCameraView);
  const product =
    objects.find((object) => object.id === selectedObjectId) ??
    objects.find((object) => object.type === 'packageBox') ??
    objects[0] ??
    null;

  const handleExportImage = async (background: ProductExportBackground) => {
    if (exportingBackground) return;

    setExportingBackground(background);

    try {
      const result = await exportProductImage({
        objects,
        lights,
        renderSettings,
        packageFaceImages,
        packageFaceTransforms,
        packageTextureFitMode,
        background,
      });

      downloadBlob(result.filename, result.blob);
    } catch (error) {
      const message = error instanceof Error ? error.message : '导出失败：未知错误。';
      window.alert(message);
    } finally {
      setExportingBackground(null);
    }
  };

  return (
    <aside className="side-panel right-panel" aria-label="预览设置">
      <div className="panel-header">
        <h2>预览设置</h2>
        <span>渲染</span>
      </div>

      <div className="inspector-stack">
        <section>
          <h3>基础材质</h3>
          {product ? (
            <>
              <div className="preset-button-grid material-preset-grid">
                {baseMaterialPresets.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    className={isMaterialPresetActive(product.material, preset) ? 'active' : ''}
                    onClick={() => updateObjectMaterial(product.id, preset.material)}
                  >
                    <span
                      className="material-swatch"
                      style={{ backgroundColor: preset.material.color }}
                    />
                    <span>{preset.label}</span>
                  </button>
                ))}
              </div>

              <div className="inspector-field">
                <label htmlFor="product-color">基础颜色</label>
                <div className="color-row">
                  <input
                    id="product-color"
                    type="color"
                    value={product.material.color}
                    onInput={(event) =>
                      updateObjectMaterial(product.id, { color: event.currentTarget.value })
                    }
                    onChange={(event) =>
                      updateObjectMaterial(product.id, { color: event.currentTarget.value })
                    }
                  />
                  <code>{product.material.color}</code>
                </div>
              </div>
            </>
          ) : (
            <p className="empty-state">未找到包装盒对象</p>
          )}
        </section>

        <section>
          <h3>灯光</h3>
          <div className="preset-button-grid">
            {lightPresets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={renderSettings.lightPreset === preset.id ? 'active' : ''}
                onClick={() => applyLightPreset(preset.id)}
              >
                {preset.label}
              </button>
            ))}
          </div>
          <div className="inspector-field">
            <label htmlFor="preview-brightness">整体亮度</label>
            <div className="range-row">
              <input
                id="preview-brightness"
                type="range"
                min="0.25"
                max="1.8"
                step="0.01"
                value={renderSettings.previewBrightness}
                onChange={(event) =>
                  setPreviewBrightness(Number.parseFloat(event.currentTarget.value))
                }
              />
              <input
                type="number"
                min="0.25"
                max="1.8"
                step="0.01"
                value={Number(renderSettings.previewBrightness.toFixed(2))}
                onChange={(event) =>
                  setPreviewBrightness(Number.parseFloat(event.currentTarget.value))
                }
              />
            </div>
          </div>
        </section>

        <section>
          <h3>背景</h3>
          <div className="preset-button-grid">
            {backgroundPresets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={renderSettings.backgroundPreset === preset.id ? 'active' : ''}
                onClick={() => setBackgroundPreset(preset.id)}
              >
                <span
                  className={`background-swatch ${preset.id === 'transparent' ? 'transparent' : ''}`}
                  style={{ backgroundColor: preset.color }}
                />
                {preset.label}
              </button>
            ))}
          </div>
        </section>

        <section>
          <h3>视角</h3>
          <div className="preset-button-grid">
            {cameraViews.map((view) => (
              <button key={view.id} type="button" onClick={() => requestCameraView(view.id)}>
                {view.label}
              </button>
            ))}
          </div>
          <button type="button" className="secondary-action" onClick={() => requestCameraView('fit')}>
            适应产品
          </button>
        </section>

        <section>
          <h3>导出图片</h3>
          <button
            type="button"
            className="primary-action"
            disabled={Boolean(exportingBackground)}
            onClick={() => handleExportImage('white')}
          >
            {exportingBackground === 'white' ? '导出中...' : '导出白底 PNG'}
          </button>
          <button
            type="button"
            className="secondary-action"
            disabled={Boolean(exportingBackground)}
            onClick={() => handleExportImage('transparent')}
          >
            {exportingBackground === 'transparent' ? '导出中...' : '导出透明 PNG'}
          </button>
        </section>
      </div>
    </aside>
  );
}
