import type { ChangeEvent } from 'react';
import { useEffect, useRef } from 'react';
import { MATERIAL_PRESETS } from '../../features/material/materialPresets';
import { useDesignerStore } from '../../store/designerStore';
import type { ObjectTransform } from '../../store/storeTypes';
import type { DecalAnchor, ProductDecal } from '../../types/scene';
import { RenderSettingsPanel } from './RenderSettingsPanel';

const axes = ['x', 'y', 'z'] as const;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const radiansToDegrees = (value: number) => (value * 180) / Math.PI;
const degreesToRadians = (value: number) => (value * Math.PI) / 180;
const decalAnchors: Array<{ id: DecalAnchor; label: string }> = [
  { id: 'top-left', label: '左上' },
  { id: 'top', label: '上' },
  { id: 'top-right', label: '右上' },
  { id: 'left', label: '左' },
  { id: 'center', label: '居中' },
  { id: 'right', label: '右' },
  { id: 'bottom-left', label: '左下' },
  { id: 'bottom', label: '下' },
  { id: 'bottom-right', label: '右下' },
];
const anchorOffsets: Record<DecalAnchor, [number, number]> = {
  'top-left': [-0.5, 0.5],
  top: [0, 0.5],
  'top-right': [0.5, 0.5],
  left: [-0.5, 0],
  center: [0, 0],
  right: [0.5, 0],
  'bottom-left': [-0.5, -0.5],
  bottom: [0, -0.5],
  'bottom-right': [0.5, -0.5],
};

type VectorKey = keyof ObjectTransform;
type Vec3 = [number, number, number];

const getAnchoredDecalPosition = (
  decal: ProductDecal,
  anchor: DecalAnchor,
  scale: [number, number, number],
): Vec3 => {
  const center = decal.surfaceCenter ?? decal.position;
  const size = decal.surfaceSize ?? [scale[0], scale[1]];
  const u = decal.surfaceU ?? [1, 0, 0];
  const v = decal.surfaceV ?? [0, 1, 0];
  const [anchorX, anchorY] = anchorOffsets[anchor];
  const offsetX = (size[0] - scale[0]) * anchorX;
  const offsetY = (size[1] - scale[1]) * anchorY;

  return [
    center[0] + u[0] * offsetX + v[0] * offsetY,
    center[1] + u[1] * offsetX + v[1] * offsetY,
    center[2] + u[2] * offsetX + v[2] * offsetY,
  ];
};

export function RightInspector() {
  const decalInputRef = useRef<HTMLInputElement>(null);
  const objects = useDesignerStore((state) => state.objects);
  const selectedObjectId = useDesignerStore((state) => state.selectedObjectId);
  const selectedObjectIds = useDesignerStore((state) => state.selectedObjectIds);
  const transformMode = useDesignerStore((state) => state.transformMode);
  const transformPreview = useDesignerStore((state) => state.transformPreview);
  const stagedDecalTexture = useDesignerStore((state) => state.stagedDecalTexture);
  const selectedDecalId = useDesignerStore((state) => state.selectedDecalId);
  const updateObjectName = useDesignerStore((state) => state.updateObjectName);
  const updateObjectTransform = useDesignerStore((state) => state.updateObjectTransform);
  const updateObjectsMaterial = useDesignerStore((state) => state.updateObjectsMaterial);
  const stageDecalTexture = useDesignerStore((state) => state.stageDecalTexture);
  const clearStagedDecalTexture = useDesignerStore((state) => state.clearStagedDecalTexture);
  const startDraggingDecalTexture = useDesignerStore((state) => state.startDraggingDecalTexture);
  const stopDraggingDecalTexture = useDesignerStore((state) => state.stopDraggingDecalTexture);
  const selectDecal = useDesignerStore((state) => state.selectDecal);
  const updateObjectDecal = useDesignerStore((state) => state.updateObjectDecal);
  const deleteObjectDecal = useDesignerStore((state) => state.deleteObjectDecal);

  const selectedObject = objects.find((object) => object.id === selectedObjectId);
  const selectedDecal = selectedObject?.decals?.find((decal) => decal.id === selectedDecalId);
  const materialTargetIds =
    selectedObjectIds.length > 0 ? selectedObjectIds : selectedObjectId ? [selectedObjectId] : [];
  const displayedTransform =
    selectedObject && transformPreview?.objectId === selectedObject.id
      ? transformPreview.transform
      : selectedObject;

  useEffect(() => {
    const handlePointerUp = () => {
      window.setTimeout(stopDraggingDecalTexture, 0);
    };

    window.addEventListener('pointerup', handlePointerUp);
    return () => window.removeEventListener('pointerup', handlePointerUp);
  }, [stopDraggingDecalTexture]);

  const updateVector = (key: VectorKey, axisIndex: number, nextValue: number) => {
    if (!selectedObject || !displayedTransform || Number.isNaN(nextValue)) return;

    const nextVector = [...displayedTransform[key]] as [number, number, number];
    nextVector[axisIndex] = key === 'rotation' ? degreesToRadians(nextValue) : nextValue;
    updateObjectTransform(selectedObject.id, {
      position: displayedTransform.position,
      rotation: displayedTransform.rotation,
      scale: displayedTransform.scale,
      [key]: nextVector,
    });
  };

  const updateUnitMaterialValue = (
    key: 'metalness' | 'roughness' | 'opacity',
    rawValue: string,
  ) => {
    if (!selectedObject) return;
    const nextValue = Number.parseFloat(rawValue);
    if (Number.isNaN(nextValue)) return;
    updateObjectsMaterial(materialTargetIds, {
      [key]: clamp(nextValue, key === 'opacity' ? 0.05 : 0, 1),
    });
  };

  const uploadDecalTexture = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    if (file) stageDecalTexture(file);
    event.currentTarget.value = '';
  };

  const updateSelectedDecalVector = (
    key: 'position' | 'scale' | 'rotation',
    index: number,
    value: number,
  ) => {
    if (!selectedObject || !selectedDecal || Number.isNaN(value)) return;
    const nextVector = [...selectedDecal[key]] as [number, number, number];
    nextVector[index] = value;
    updateObjectDecal(selectedObject.id, selectedDecal.id, { [key]: nextVector });
  };

  const snapSelectedDecal = (anchor: DecalAnchor, scale = selectedDecal?.scale) => {
    if (!selectedObject || !selectedDecal || !scale) return;
    updateObjectDecal(selectedObject.id, selectedDecal.id, {
      anchor,
      position: getAnchoredDecalPosition(selectedDecal, anchor, scale),
      scale,
    });
  };

  const fitSelectedDecalToSurface = () => {
    if (!selectedObject || !selectedDecal?.surfaceSize) return;
    const scale: [number, number, number] = [
      selectedDecal.surfaceSize[0],
      selectedDecal.surfaceSize[1],
      1,
    ];
    updateObjectDecal(selectedObject.id, selectedDecal.id, {
      anchor: 'center',
      position: getAnchoredDecalPosition(selectedDecal, 'center', scale),
      scale,
    });
  };

  const updateSelectedDecalScaleRatio = (ratio: number) => {
    if (!selectedObject || !selectedDecal || Number.isNaN(ratio)) return;
    const surfaceSize = selectedDecal.surfaceSize ?? [selectedDecal.scale[0], selectedDecal.scale[1]];
    const nextScale: [number, number, number] = [
      surfaceSize[0] * ratio,
      surfaceSize[1] * ratio,
      1,
    ];
    const anchor = selectedDecal.anchor ?? 'center';
    updateObjectDecal(selectedObject.id, selectedDecal.id, {
      scale: nextScale,
      position: getAnchoredDecalPosition(selectedDecal, anchor, nextScale),
    });
  };

  const renderVectorInputs = (key: VectorKey, label: string, step: number) => {
    if (!displayedTransform) return null;

    return (
      <div className="inspector-field">
        <label>{label}</label>
        <div className="vector-inputs">
          {axes.map((axis, index) => {
            const rawValue = displayedTransform[key][index];
            const value = key === 'rotation' ? radiansToDegrees(rawValue) : rawValue;
            return (
              <label key={`${key}-${axis}`} className="axis-input">
                <span>{axis.toUpperCase()}</span>
                <input
                  type="number"
                  step={step}
                  min={key === 'scale' ? 0.01 : undefined}
                  value={Number(value.toFixed(3))}
                  onChange={(event) =>
                    updateVector(key, index, Number.parseFloat(event.currentTarget.value))
                  }
                />
              </label>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <aside className="side-panel right-panel" aria-label="属性面板">
      <div className="panel-header">
        <h2>属性面板</h2>
        <span>{transformMode}</span>
      </div>

      <div className="inspector-stack">
        <RenderSettingsPanel />

        {selectedObject && displayedTransform ? (
          <>
            <section>
              <h3>基础信息</h3>
              <div className="inspector-field">
                <label htmlFor="object-name">名称</label>
                <input
                  id="object-name"
                  type="text"
                  value={selectedObject.name}
                  onChange={(event) => updateObjectName(selectedObject.id, event.currentTarget.value)}
                />
              </div>
              <div className="readonly-row">
                <span>类型</span>
                <strong>{selectedObject.type}</strong>
              </div>
            </section>

            <section>
              <h3>变换</h3>
              {renderVectorInputs('position', '位置', 0.1)}
              {renderVectorInputs('rotation', '旋转(°)', 1)}
              {renderVectorInputs('scale', '缩放', 0.1)}
            </section>

            <section>
              <h3>贴图</h3>
              <div className="inspector-field">
                <label>待放置贴图</label>
                <input
                  ref={decalInputRef}
                  className="visually-hidden"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={uploadDecalTexture}
                />
                <div className="texture-row">
                  <button type="button" onClick={() => decalInputRef.current?.click()}>
                    上传贴图
                  </button>
                  <button type="button" disabled={!stagedDecalTexture} onClick={clearStagedDecalTexture}>
                    清空
                  </button>
                </div>
                {stagedDecalTexture ? (
                  <div
                    className="texture-preview draggable"
                    draggable={false}
                    onDragStart={(event) => event.preventDefault()}
                    onPointerDown={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      startDraggingDecalTexture(stagedDecalTexture);
                    }}
                  >
                    <img
                      src={stagedDecalTexture.url}
                      alt={stagedDecalTexture.fileName}
                      draggable={false}
                    />
                    <small>{stagedDecalTexture.fileName}</small>
                  </div>
                ) : (
                  <small className="texture-name">上传后，右键点击模型表面放置；或按 T + 左键放置。</small>
                )}
              </div>

              {(selectedObject.decals ?? []).length > 0 && (
                <div className="inspector-field">
                  <label>已放置贴图</label>
                  <div className="decal-list">
                    {(selectedObject.decals ?? []).map((decal) => (
                      <button
                        key={decal.id}
                        type="button"
                        className={selectedDecalId === decal.id ? 'active' : ''}
                        onClick={() => selectDecal(decal.id)}
                      >
                        {decal.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {selectedDecal && (
                <div className="inspector-field">
                  <label>贴图编辑</label>
                  <div className="texture-preview">
                    <img src={selectedDecal.texture.url} alt={selectedDecal.texture.fileName} />
                    <small>{selectedDecal.texture.fileName}</small>
                  </div>
                  <div className="texture-row">
                    <button type="button" onClick={fitSelectedDecalToSurface}>
                      铺满整面
                    </button>
                    <button type="button" onClick={() => snapSelectedDecal('center')}>
                      居中磁吸
                    </button>
                  </div>
                  <label className="texture-name">边角磁吸</label>
                  <div className="decal-anchor-grid">
                    {decalAnchors.map((anchor) => (
                      <button
                        key={anchor.id}
                        type="button"
                        className={(selectedDecal.anchor ?? 'center') === anchor.id ? 'active' : ''}
                        onClick={() => snapSelectedDecal(anchor.id)}
                      >
                        {anchor.label}
                      </button>
                    ))}
                  </div>
                  <label className="texture-name">缩放比例</label>
                  <div className="range-row">
                    <input
                      type="range"
                      min="0.2"
                      max="1.5"
                      step="0.01"
                      value={Number(
                        (
                          selectedDecal.scale[0] /
                          (selectedDecal.surfaceSize?.[0] || selectedDecal.scale[0] || 1)
                        ).toFixed(2),
                      )}
                      onChange={(event) =>
                        updateSelectedDecalScaleRatio(Number.parseFloat(event.currentTarget.value))
                      }
                    />
                    <input
                      type="number"
                      min="0.2"
                      max="1.5"
                      step="0.01"
                      value={Number(
                        (
                          selectedDecal.scale[0] /
                          (selectedDecal.surfaceSize?.[0] || selectedDecal.scale[0] || 1)
                        ).toFixed(2),
                      )}
                      onChange={(event) =>
                        updateSelectedDecalScaleRatio(Number.parseFloat(event.currentTarget.value))
                      }
                    />
                  </div>
                  <label className="texture-name">旋转</label>
                  <div className="range-row">
                    <input
                      type="range"
                      min="-3.14"
                      max="3.14"
                      step="0.01"
                      value={selectedDecal.rotation[2]}
                      onChange={(event) =>
                        updateSelectedDecalVector('rotation', 2, Number.parseFloat(event.currentTarget.value))
                      }
                    />
                    <button
                      type="button"
                      className="danger"
                      onClick={() => deleteObjectDecal(selectedObject.id, selectedDecal.id)}
                    >
                      删除
                    </button>
                  </div>
                </div>
              )}
            </section>

            <section>
              <h3>材质</h3>
              <div className="inspector-field">
                <label>材质预设</label>
                <div className="preset-grid">
                  {MATERIAL_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => updateObjectsMaterial(materialTargetIds, preset.material)}
                    >
                      <span className="material-swatch" style={{ background: preset.material.color }} />
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="inspector-field">
                <label htmlFor="object-color">颜色</label>
                <div className="color-row">
                  <input
                    id="object-color"
                    type="color"
                    value={selectedObject.material.color}
                    onInput={(event) => updateObjectsMaterial(materialTargetIds, { color: event.currentTarget.value })}
                    onChange={(event) => updateObjectsMaterial(materialTargetIds, { color: event.currentTarget.value })}
                  />
                  <code>{selectedObject.material.color}</code>
                </div>
              </div>

              {(['metalness', 'roughness', 'opacity'] as const).map((key) => (
                <div key={key} className="inspector-field">
                  <label htmlFor={`object-${key}`}>{key}</label>
                  <div className="range-row">
                    <input
                      id={`object-${key}`}
                      type="range"
                      min={key === 'opacity' ? '0.05' : '0'}
                      max="1"
                      step="0.01"
                      value={selectedObject.material[key]}
                      onChange={(event) => updateUnitMaterialValue(key, event.currentTarget.value)}
                    />
                    <input
                      type="number"
                      min={key === 'opacity' ? '0.05' : '0'}
                      max="1"
                      step="0.01"
                      value={Number(selectedObject.material[key].toFixed(2))}
                      onChange={(event) => updateUnitMaterialValue(key, event.currentTarget.value)}
                    />
                  </div>
                </div>
              ))}
            </section>
          </>
        ) : (
          <p className="empty-state">未选择对象</p>
        )}
      </div>
    </aside>
  );
}
