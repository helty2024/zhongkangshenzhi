import { useState } from 'react';
import { useAssetStore } from '../../store/assetStore';
import type { AssetType, ModelAsset, ProductType } from '../../types/modelAsset';

type AssetLibraryProps = {
  variant?: 'embedded' | 'dialog';
  onClose?: () => void;
  onImportModel?: (asset: ModelAsset) => void;
};

type AssetFilter = 'all' | AssetType;

const assetTypeLabels: Record<AssetType, string> = {
  model: '模型',
  texture: '贴图',
  image: '图片',
  project: '项目',
};

const productTypeLabels: Record<ProductType, string> = {
  bottle: '瓶子',
  box: '盒子',
  giftBox: '礼盒',
  can: '罐子',
  pouch: '袋装',
  other: '其他',
};

const filters: Array<{ value: AssetFilter; label: string }> = [
  { value: 'all', label: '全部' },
  { value: 'model', label: '模型' },
  { value: 'texture', label: '贴图' },
  { value: 'image', label: '图片' },
  { value: 'project', label: '项目' },
];

export function AssetLibrary({
  variant = 'embedded',
  onClose,
  onImportModel,
}: AssetLibraryProps) {
  const [activeFilter, setActiveFilter] = useState<AssetFilter>('all');
  const assets = useAssetStore((state) => state.assets);
  const filteredAssets =
    activeFilter === 'all'
      ? assets
      : assets.filter((asset) => asset.type === activeFilter);

  return (
    <section className={`asset-library-panel ${variant}`} aria-label="AI3D 资产库">
      <header className="asset-library-header">
        <div>
          <span>ASSET LIBRARY</span>
          <h2>AI3D 资产库</h2>
          <p>统一管理模型、贴图、图片和项目资产。</p>
        </div>
        <div className="asset-library-header-actions">
          <strong>{assets.length} 个资产</strong>
          {onClose && (
            <button type="button" aria-label="关闭资产库" onClick={onClose}>
              ×
            </button>
          )}
        </div>
      </header>

      <div className="asset-library-filters" role="tablist" aria-label="资产类型">
        {filters.map((filter) => (
          <button
            key={filter.value}
            type="button"
            role="tab"
            aria-selected={activeFilter === filter.value}
            className={activeFilter === filter.value ? 'active' : ''}
            onClick={() => setActiveFilter(filter.value)}
          >
            {filter.label}
            <span>
              {filter.value === 'all'
                ? assets.length
                : assets.filter((asset) => asset.type === filter.value).length}
            </span>
          </button>
        ))}
      </div>

      {filteredAssets.length > 0 ? (
        <div className="asset-library-grid">
          {filteredAssets.map((asset) => {
            const previewImage = 'previewImage' in asset ? asset.previewImage : undefined;

            return (
              <article key={asset.id} className="asset-library-card">
                <div className="asset-library-thumbnail">
                  {previewImage ? (
                    <img src={previewImage} alt="" />
                  ) : (
                    <span aria-hidden="true">{asset.type.toUpperCase()}</span>
                  )}
                  <small>{assetTypeLabels[asset.type]}</small>
                </div>
                <div className="asset-library-card-copy">
                  <strong title={asset.name}>{asset.name}</strong>
                  <span>
                    {asset.type === 'model'
                      ? productTypeLabels[asset.productType]
                      : assetTypeLabels[asset.type]}
                    {' · '}
                    {new Date(asset.createdAt).toLocaleDateString('zh-CN')}
                  </span>
                  {asset.tags.length > 0 && (
                    <div className="asset-library-tags">
                      {asset.tags.slice(0, 2).map((tag) => (
                        <small key={tag}>{tag}</small>
                      ))}
                    </div>
                  )}
                </div>
                {asset.type === 'model' && onImportModel && (
                  <button
                    type="button"
                    className="asset-import-button"
                    onClick={() => onImportModel(asset)}
                  >
                    导入到场景
                  </button>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <div className="asset-library-empty-state">
          <span aria-hidden="true">AI3D</span>
          <strong>
            {activeFilter === 'all'
              ? '资产库还是空的'
              : `暂无${assetTypeLabels[activeFilter]}资产`}
          </strong>
          <p>在 AI 模型生成工作站完成生成后，点击“加入资产库”。</p>
        </div>
      )}
    </section>
  );
}
