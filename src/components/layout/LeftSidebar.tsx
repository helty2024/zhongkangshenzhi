import type { ChangeEvent } from 'react';
import { useMemo } from 'react';
import {
  PACKAGE_FACE_IDS,
  PACKAGE_FACE_LABELS,
  type PackageFaceId,
  type PackageTextureFitMode,
} from '../../features/package-texture/packageTextureTypes';
import { useDesignerStore } from '../../store/designerStore';

const BASE_PACKAGE_SIZE = {
  width: 1.65,
  height: 2.15,
  thickness: 0.72,
};

const toDisplaySize = (value: number) => Number(value.toFixed(2));

export function LeftSidebar() {
  const objects = useDesignerStore((state) => state.objects);
  const packageFaceImages = useDesignerStore((state) => state.packageFaceImages);
  const packageFaceTransforms = useDesignerStore((state) => state.packageFaceTransforms);
  const packageTextureFitMode = useDesignerStore((state) => state.packageTextureFitMode);
  const setPackageFaceImage = useDesignerStore((state) => state.setPackageFaceImage);
  const clearPackageFaceImage = useDesignerStore((state) => state.clearPackageFaceImage);
  const updatePackageFaceTransform = useDesignerStore((state) => state.updatePackageFaceTransform);
  const setPackageTextureFitMode = useDesignerStore((state) => state.setPackageTextureFitMode);
  const updateObjectTransform = useDesignerStore((state) => state.updateObjectTransform);
  const product = objects.find((object) => object.type === 'packageBox') ?? objects[0] ?? null;
  const frontImage = packageFaceImages.front;

  const dimensions = useMemo(() => {
    if (!product) {
      return {
        width: BASE_PACKAGE_SIZE.width,
        height: BASE_PACKAGE_SIZE.height,
        thickness: BASE_PACKAGE_SIZE.thickness,
      };
    }

    return {
      width: toDisplaySize(BASE_PACKAGE_SIZE.width * product.scale[0]),
      height: toDisplaySize(BASE_PACKAGE_SIZE.height * product.scale[1]),
      thickness: toDisplaySize(BASE_PACKAGE_SIZE.thickness * product.scale[2]),
    };
  }, [product]);

  const updateDimension = (key: 'width' | 'height' | 'thickness', value: number) => {
    if (!product || Number.isNaN(value) || value <= 0) return;

    const nextScale = [...product.scale] as [number, number, number];

    if (key === 'width') {
      nextScale[0] = value / BASE_PACKAGE_SIZE.width;
    } else if (key === 'height') {
      nextScale[1] = value / BASE_PACKAGE_SIZE.height;
    } else {
      nextScale[2] = value / BASE_PACKAGE_SIZE.thickness;
    }

    updateObjectTransform(product.id, {
      position: product.position,
      rotation: product.rotation,
      scale: nextScale,
    });
  };

  const handleFaceUpload = async (
    face: PackageFaceId,
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;

    try {
      await setPackageFaceImage(face, file);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : '图片读取失败，请选择 PNG 或 JPG 图片。';
      window.alert(message);
    }
  };

  const applyFrontAspectRatio = () => {
    if (!product || !frontImage) return;

    const nextWidth = dimensions.height * frontImage.aspectRatio;
    updateObjectTransform(product.id, {
      position: product.position,
      rotation: product.rotation,
      scale: [
        nextWidth / BASE_PACKAGE_SIZE.width,
        dimensions.height / BASE_PACKAGE_SIZE.height,
        product.scale[2],
      ],
    });
  };

  return (
    <aside className="side-panel left-panel" aria-label="产品设置">
      <div className="panel-header">
        <h2>产品设置</h2>
        <span>包装盒</span>
      </div>

      <div className="product-settings">
        <section>
          <div className="readonly-row">
            <span>产品类型</span>
            <strong>包装盒</strong>
          </div>
        </section>

        <section>
          <h3>包装设计图</h3>
          <div className="fit-mode-row" aria-label="贴图适配模式">
            {(['contain', 'cover'] as PackageTextureFitMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                className={packageTextureFitMode === mode ? 'active' : ''}
                onClick={() => setPackageTextureFitMode(mode)}
              >
                {mode === 'contain' ? '完整显示' : '铺满裁切'}
              </button>
            ))}
          </div>

          <div className="face-upload-grid">
            {PACKAGE_FACE_IDS.map((face) => {
              const faceImage = packageFaceImages[face];
              const faceTransform = packageFaceTransforms[face];
              const scaleX = faceTransform.scaleX ?? faceTransform.scale;
              const scaleY = faceTransform.scaleY ?? faceTransform.scale;

              return (
                <div key={face} className="face-upload-card">
                  <label>
                    <span>{PACKAGE_FACE_LABELS[face]}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg"
                      onChange={(event) => handleFaceUpload(face, event)}
                    />
                  </label>

                  {faceImage ? (
                    <>
                      <img src={faceImage.url} alt={faceImage.fileName} />
                      <small>
                        {faceImage.width} × {faceImage.height}
                      </small>
                      <label className="texture-control">
                        <span>宽度缩放 {scaleX.toFixed(2)}x</span>
                        <input
                          type="range"
                          min="0.2"
                          max="2.5"
                          step="0.01"
                          value={scaleX}
                          onChange={(event) => {
                            const nextScaleX = Number.parseFloat(event.currentTarget.value);
                            updatePackageFaceTransform(face, {
                              scaleX: nextScaleX,
                              scale: Number(((nextScaleX + scaleY) / 2).toFixed(3)),
                            });
                          }}
                        />
                      </label>
                      <label className="texture-control">
                        <span>高度缩放 {scaleY.toFixed(2)}x</span>
                        <input
                          type="range"
                          min="0.2"
                          max="2.5"
                          step="0.01"
                          value={scaleY}
                          onChange={(event) => {
                            const nextScaleY = Number.parseFloat(event.currentTarget.value);
                            updatePackageFaceTransform(face, {
                              scaleY: nextScaleY,
                              scale: Number(((scaleX + nextScaleY) / 2).toFixed(3)),
                            });
                          }}
                        />
                      </label>
                      <label className="texture-control">
                        <span>旋转 {Math.round(faceTransform.rotation)}°</span>
                        <input
                          type="range"
                          min="-180"
                          max="180"
                          step="1"
                          value={faceTransform.rotation}
                          onChange={(event) =>
                            updatePackageFaceTransform(face, {
                              rotation: Number.parseFloat(event.currentTarget.value),
                            })
                          }
                        />
                      </label>
                      <div className="face-action-row">
                        <button
                          type="button"
                          onClick={() =>
                            updatePackageFaceTransform(face, {
                              scale: 1,
                              scaleX: 1,
                              scaleY: 1,
                              rotation: 0,
                            })
                          }
                        >
                          重置
                        </button>
                        <button type="button" onClick={() => clearPackageFaceImage(face)}>
                          删除
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="face-empty">使用基础颜色</div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <section>
          <h3>包装尺寸</h3>
          <button
            type="button"
            className="secondary-action"
            disabled={!frontImage}
            onClick={applyFrontAspectRatio}
          >
            按正面图比例调整宽高
          </button>
          {frontImage && (
            <small className="helper-text">正面图比例：{frontImage.aspectRatio.toFixed(3)}</small>
          )}
          <label className="inspector-field">
            <span>包装宽度</span>
            <input
              type="number"
              min="0.1"
              step="0.1"
              value={dimensions.width}
              onChange={(event) =>
                updateDimension('width', Number.parseFloat(event.currentTarget.value))
              }
            />
          </label>
          <label className="inspector-field">
            <span>包装高度</span>
            <input
              type="number"
              min="0.1"
              step="0.1"
              value={dimensions.height}
              onChange={(event) =>
                updateDimension('height', Number.parseFloat(event.currentTarget.value))
              }
            />
          </label>
          <label className="inspector-field">
            <span>包装厚度</span>
            <div className="range-row">
              <input
                type="range"
                min="0.1"
                max="3"
                step="0.05"
                value={dimensions.thickness}
                onChange={(event) =>
                  updateDimension('thickness', Number.parseFloat(event.currentTarget.value))
                }
              />
              <input
                type="number"
                min="0.1"
                step="0.05"
                value={dimensions.thickness}
                onChange={(event) =>
                  updateDimension('thickness', Number.parseFloat(event.currentTarget.value))
                }
              />
            </div>
          </label>
        </section>
      </div>
    </aside>
  );
}
