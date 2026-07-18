import type { ModelGenerationMode, ProductType } from '../../types/modelAsset';

type ModelGenerationSettingsProps = {
  productName: string;
  productType: ProductType;
  generationMode: ModelGenerationMode;
  disabled: boolean;
  canGenerate: boolean;
  onProductNameChange: (value: string) => void;
  onProductTypeChange: (value: ProductType) => void;
  onGenerationModeChange: (value: ModelGenerationMode) => void;
  onGenerate: () => void;
};

const productTypes: Array<{ value: ProductType; label: string }> = [
  { value: 'bottle', label: '瓶子' },
  { value: 'box', label: '盒子' },
  { value: 'giftBox', label: '礼盒' },
  { value: 'can', label: '罐子' },
  { value: 'pouch', label: '袋装' },
  { value: 'other', label: '其他' },
];

const generationModes: Array<{
  value: ModelGenerationMode;
  label: string;
  description: string;
}> = [
  { value: 'fast', label: '快速模型', description: '快速验证结构和比例' },
  { value: 'highQuality', label: '高质量模型', description: '模拟更精细的网格生成' },
  { value: 'modelOnly', label: '仅生成模型', description: '只输出模型资产' },
  { value: 'modelAndTexture', label: '模型 + 贴图', description: '同时模拟生成贴图资产' },
];

export function ModelGenerationSettings({
  productName,
  productType,
  generationMode,
  disabled,
  canGenerate,
  onProductNameChange,
  onProductTypeChange,
  onGenerationModeChange,
  onGenerate,
}: ModelGenerationSettingsProps) {
  return (
    <section className="model-lab-section model-generation-settings">
      <div className="model-lab-section-heading">
        <div>
          <span>02</span>
          <h2>生成设置</h2>
        </div>
      </div>

      <label className="model-lab-field">
        <span>产品名称</span>
        <input
          type="text"
          value={productName}
          maxLength={60}
          placeholder="例如：耀林养生礼盒"
          disabled={disabled}
          onChange={(event) => onProductNameChange(event.target.value)}
        />
      </label>

      <label className="model-lab-field">
        <span>产品类型</span>
        <select
          value={productType}
          disabled={disabled}
          onChange={(event) => onProductTypeChange(event.target.value as ProductType)}
        >
          {productTypes.map((type) => (
            <option key={type.value} value={type.value}>{type.label}</option>
          ))}
        </select>
      </label>

      <fieldset className="generation-mode-fieldset" disabled={disabled}>
        <legend>生成模式</legend>
        <div className="generation-mode-grid">
          {generationModes.map((mode) => (
            <label
              key={mode.value}
              className={generationMode === mode.value ? 'active' : ''}
            >
              <input
                type="radio"
                name="generation-mode"
                value={mode.value}
                checked={generationMode === mode.value}
                onChange={() => onGenerationModeChange(mode.value)}
              />
              <strong>{mode.label}</strong>
              <small>{mode.description}</small>
            </label>
          ))}
        </div>
      </fieldset>

      <button
        type="button"
        className="model-generate-button"
        disabled={!canGenerate || disabled}
        onClick={onGenerate}
      >
        {disabled ? '正在生成模型…' : '开始生成模型'}
      </button>
      {!canGenerate && !disabled && <small className="generation-hint">请先上传图片并填写产品名称</small>}
    </section>
  );
}
