import type {
  GeneratedModelResult,
  ModelGenerationProgress,
  ModelGenerationRequest,
} from '../types/modelAsset';

type ProgressCallback = (progress: ModelGenerationProgress) => void;

const generationSteps: ModelGenerationProgress[] = [
  { progress: 12, message: '正在分析产品轮廓' },
  { progress: 34, message: '正在估算产品结构' },
  { progress: 58, message: '正在生成基础网格' },
  { progress: 78, message: '正在优化模型表面' },
  { progress: 94, message: '正在整理模型与贴图资产' },
];

const wait = (duration: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    const handleAbort = () => {
      if (timeoutId !== undefined) globalThis.clearTimeout(timeoutId);
      reject(new DOMException('模型生成已取消', 'AbortError'));
    };

    if (signal?.aborted) {
      handleAbort();
      return;
    }

    timeoutId = globalThis.setTimeout(() => {
      signal?.removeEventListener('abort', handleAbort);
      resolve();
    }, duration);

    signal?.addEventListener('abort', handleAbort, { once: true });
  });

const createAssetSlug = (name: string) => {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return slug || 'product-model';
};

export async function mockGenerateModelFromImage(
  request: ModelGenerationRequest,
  onProgress: ProgressCallback,
  signal?: AbortSignal,
): Promise<GeneratedModelResult> {
  for (const step of generationSteps) {
    await wait(520, signal);
    onProgress(step);
  }

  await wait(420, signal);
  onProgress({ progress: 100, message: '模型生成完成' });

  const assetId = `${createAssetSlug(request.productName)}-${Date.now()}`;

  return {
    modelName: request.productName.trim(),
    productType: request.productType,
    previewImage: request.sourceImage,
    sourceImage: request.sourceImage,
    modelUrl: `/assets/mock-product.glb?asset=${encodeURIComponent(assetId)}`,
    textureUrl: `mock://textures/${assetId}.png`,
    status: 'completed',
  };
}
