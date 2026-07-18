import { useEffect, useRef, useState } from 'react';
import {
  activeImageTo3DProviderId,
  createImageTo3DTask,
  getImageTo3DResult,
  getImageTo3DTaskStatus,
} from '../../services/imageTo3dService';
import { useAssetStore } from '../../store/assetStore';
import type {
  GeneratedModelResult,
  ModelGenerationMode,
  ProductType,
} from '../../types/modelAsset';
import { ImageUploadPanel } from './ImageUploadPanel';
import { ModelGenerationResult } from './ModelGenerationResult';
import { ModelGenerationSettings } from './ModelGenerationSettings';

const createGenerationAbortError = () =>
  new DOMException('模型生成已取消', 'AbortError');

const throwIfGenerationAborted = (signal: AbortSignal) => {
  if (signal.aborted) throw createGenerationAbortError();
};

const waitForTaskPolling = (signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const handleAbort = () => {
      window.clearTimeout(timeoutId);
      reject(createGenerationAbortError());
    };

    if (signal.aborted) {
      reject(createGenerationAbortError());
      return;
    }

    const timeoutId = window.setTimeout(() => {
      signal.removeEventListener('abort', handleAbort);
      resolve();
    }, 300);

    signal.addEventListener('abort', handleAbort, { once: true });
  });

export function ModelLabPage() {
  const abortControllerRef = useRef<AbortController | null>(null);
  const [sourceImage, setSourceImage] = useState<string | null>(null);
  const [sourceFileName, setSourceFileName] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [productName, setProductName] = useState('');
  const [productType, setProductType] = useState<ProductType>('box');
  const [generationMode, setGenerationMode] = useState<ModelGenerationMode>('modelAndTexture');
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressMessage, setProgressMessage] = useState('等待生成任务');
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [result, setResult] = useState<GeneratedModelResult | null>(null);
  const assets = useAssetStore((state) => state.assets);
  const addModelAsset = useAssetStore((state) => state.addModelAsset);

  useEffect(
    () => () => {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
    },
    [],
  );

  const handleImageChange = (file: File, dataUrl: string) => {
    setSourceImage(dataUrl);
    setSourceFileName(file.name);
    setUploadError(null);
    setResult(null);
    setGenerationError(null);
    setProgress(0);
    setProgressMessage('图片已就绪，可以开始生成');
  };

  const handleClearImage = () => {
    setSourceImage(null);
    setSourceFileName('');
    setUploadError(null);
    setResult(null);
    setGenerationError(null);
    setProgress(0);
    setProgressMessage('等待生成任务');
  };

  const handleGenerate = async () => {
    if (!sourceImage || !productName.trim() || isGenerating) return;

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    setIsGenerating(true);
    setResult(null);
    setGenerationError(null);
    setProgress(4);
    setProgressMessage('正在创建生成任务');

    try {
      let task = await createImageTo3DTask({
        productName,
        productType,
        generationMode,
        sourceImage,
      });
      throwIfGenerationAborted(controller.signal);

      setProgress(task.progress);
      setProgressMessage(task.message);

      while (task.status === 'queued' || task.status === 'processing') {
        await waitForTaskPolling(controller.signal);
        task = await getImageTo3DTaskStatus(task.taskId);
        throwIfGenerationAborted(controller.signal);
        setProgress(task.progress);
        setProgressMessage(task.message);
      }

      if (task.status === 'failed') {
        throw new Error(task.error ?? '模型生成失败');
      }

      const nextResult = await getImageTo3DResult(task.taskId);
      throwIfGenerationAborted(controller.signal);
      setResult(nextResult);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      setProgress(0);
      setProgressMessage('生成失败');
      setGenerationError(error instanceof Error ? error.message : '模拟模型生成失败');
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
        setIsGenerating(false);
      }
    }
  };

  const resultIsAdded = result
    ? assets.some(
        (asset) => asset.type === 'model' && asset.modelUrl === result.modelUrl,
      )
    : false;

  return (
    <main className="model-lab-page">
      <header className="model-lab-header">
        <div>
          <span className="model-lab-eyebrow">IMAGE TO 3D · PROTOTYPE</span>
          <h1>AI 模型生成工作站</h1>
          <p>从产品 AI 渲染图创建可进入视觉编辑流程的 3D 模型资产。</p>
        </div>
        <div className="model-lab-status">
          <span />
          {activeImageTo3DProviderId === 'mock'
            ? 'Mock 服务运行中'
            : `${activeImageTo3DProviderId} 后端代理模式`}
        </div>
      </header>

      <div className="model-lab-workspace">
        <aside className="model-lab-inputs">
          <ImageUploadPanel
            previewImage={sourceImage}
            fileName={sourceFileName}
            error={uploadError}
            disabled={isGenerating}
            onImageChange={handleImageChange}
            onClear={handleClearImage}
            onError={setUploadError}
          />
          <ModelGenerationSettings
            productName={productName}
            productType={productType}
            generationMode={generationMode}
            disabled={isGenerating}
            canGenerate={Boolean(sourceImage && productName.trim())}
            onProductNameChange={setProductName}
            onProductTypeChange={setProductType}
            onGenerationModeChange={setGenerationMode}
            onGenerate={handleGenerate}
          />
        </aside>

        <ModelGenerationResult
          result={result}
          isGenerating={isGenerating}
          progress={progress}
          progressMessage={progressMessage}
          error={generationError}
          isAdded={resultIsAdded}
          onAddToLibrary={() => result && addModelAsset(result)}
        />
      </div>
    </main>
  );
}
