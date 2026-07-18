import { create } from 'zustand';
import type { Asset, GeneratedModelResult, ModelAsset } from '../types/modelAsset';

type AssetStore = {
  assets: Asset[];
  addAsset: (asset: Asset) => void;
  addModelAsset: (result: GeneratedModelResult) => ModelAsset;
  removeAsset: (id: string) => void;
};

const createModelAsset = (result: GeneratedModelResult): ModelAsset => ({
  id: crypto.randomUUID(),
  type: 'model',
  name: result.modelName,
  productType: result.productType,
  modelUrl: result.modelUrl,
  textureUrl: result.textureUrl,
  previewImage: result.previewImage,
  sourceImage: result.sourceImage,
  createdAt: new Date().toISOString(),
  tags: ['AI生成', result.productType],
});

export const useAssetStore = create<AssetStore>((set, get) => ({
  assets: [],
  addAsset: (asset) =>
    set((state) => {
      if (state.assets.some((item) => item.id === asset.id)) {
        return state;
      }

      return {
        assets: [asset, ...state.assets],
      };
    }),
  addModelAsset: (result) => {
    const existingAsset = get().assets.find(
      (asset): asset is ModelAsset =>
        asset.type === 'model' && asset.modelUrl === result.modelUrl,
    );

    if (existingAsset) {
      return existingAsset;
    }

    const asset = createModelAsset(result);
    set((state) => ({ assets: [asset, ...state.assets] }));
    return asset;
  },
  removeAsset: (id) =>
    set((state) => ({
      assets: state.assets.filter((asset) => asset.id !== id),
    })),
}));
