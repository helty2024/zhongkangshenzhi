import { CanvasTexture, SRGBColorSpace } from 'three';
import type { PackageFaceTransform, PackageTextureFitMode } from './packageTextureTypes';

const TEXTURE_SIZE = 1024;

export const loadImageElement = (url: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('图片加载失败，请确认文件没有损坏。'));
    image.src = url;
  });

export function createFaceTexture(
  image: HTMLImageElement,
  fitMode: PackageTextureFitMode,
  _backgroundColor: string,
  textureSize = TEXTURE_SIZE,
  transform: PackageFaceTransform = { scale: 1, scaleX: 1, scaleY: 1, rotation: 0 },
) {
  const canvas = document.createElement('canvas');
  canvas.width = textureSize;
  canvas.height = textureSize;

  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('无法创建贴图画布。');
  }

  context.clearRect(0, 0, canvas.width, canvas.height);

  const imageRatio = image.naturalWidth / image.naturalHeight;
  const canvasRatio = canvas.width / canvas.height;
  const useWidth =
    fitMode === 'contain' ? imageRatio >= canvasRatio : imageRatio < canvasRatio;
  const drawWidth =
    (useWidth ? canvas.width : canvas.height * imageRatio) * (transform.scaleX ?? transform.scale);
  const drawHeight =
    (useWidth ? canvas.width / imageRatio : canvas.height) * (transform.scaleY ?? transform.scale);
  const rotationRadians = (transform.rotation * Math.PI) / 180;

  context.save();
  context.translate(canvas.width / 2, canvas.height / 2);
  context.rotate(rotationRadians);
  context.drawImage(image, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);
  context.restore();

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;

  return texture;
}
