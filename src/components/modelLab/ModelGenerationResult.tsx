import type { GeneratedModelResult, ProductType } from '../../types/modelAsset';
import { AssetLibrary } from '../assets/AssetLibrary';

type ModelGenerationResultProps = {
  result: GeneratedModelResult | null;
  isGenerating: boolean;
  progress: number;
  progressMessage: string;
  error: string | null;
  isAdded: boolean;
  onAddToLibrary: () => void;
};

const productTypeLabels: Record<ProductType, string> = {
  bottle: '瓶子',
  box: '盒子',
  giftBox: '礼盒',
  can: '罐子',
  pouch: '袋装',
  other: '其他',
};

export function ModelGenerationResult({
  result,
  isGenerating,
  progress,
  progressMessage,
  error,
  isAdded,
  onAddToLibrary,
}: ModelGenerationResultProps) {
  return (
    <div className="model-lab-results-column">
      <section className="model-lab-section generation-progress-section" aria-live="polite">
        <div className="model-lab-section-heading">
          <div>
            <span>03</span>
            <h2>生成进度</h2>
          </div>
          <strong>{progress}%</strong>
        </div>
        <div
          className="generation-progress-track"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
        >
          <span style={{ width: `${progress}%` }} />
        </div>
        <p>{progressMessage}</p>
        {error && <p className="model-lab-error" role="alert">{error}</p>}
      </section>

      <section className="model-lab-section generation-result-section">
        <div className="model-lab-section-heading">
          <div>
            <span>04</span>
            <h2>生成结果预览</h2>
          </div>
          {result && <small className="mock-result-badge">MOCK 资产</small>}
        </div>

        {result ? (
          <div className="generated-result">
            <div className="generated-result-preview">
              <img src={result.previewImage} alt={`${result.modelName} 模型预览`} />
              <span>AI 3D MOCK</span>
            </div>
            <div className="generated-result-details">
              <div>
                <small>模型名称</small>
                <strong>{result.modelName}</strong>
              </div>
              <div>
                <small>产品类型</small>
                <strong>{productTypeLabels[result.productType]}</strong>
              </div>
              <div>
                <small>模型资产</small>
                <code>{result.modelUrl}</code>
              </div>
              <div>
                <small>贴图资产</small>
                <code>{result.textureUrl}</code>
              </div>
              <button type="button" disabled={isAdded} onClick={onAddToLibrary}>
                {isAdded ? '已加入资产库' : '加入资产库'}
              </button>
            </div>
          </div>
        ) : (
          <div className={isGenerating ? 'generation-empty active' : 'generation-empty'}>
            <span aria-hidden="true">3D</span>
            <strong>{isGenerating ? '正在构建产品模型' : '等待生成结果'}</strong>
            <p>完成左侧设置后，模拟模型资产将在这里显示。</p>
          </div>
        )}
      </section>

      <AssetLibrary />
    </div>
  );
}
