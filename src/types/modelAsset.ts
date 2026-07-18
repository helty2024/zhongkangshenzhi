export type ProductType = 'bottle' | 'box' | 'giftBox' | 'can' | 'pouch' | 'other';

export type ModelGenerationMode =
  | 'fast'
  | 'highQuality'
  | 'modelOnly'
  | 'modelAndTexture';

export type ModelGenerationStatus = 'completed';
export type AssetType = 'model' | 'texture' | 'image' | 'project';

export type ModelGenerationRequest = {
  productName: string;
  productType: ProductType;
  generationMode: ModelGenerationMode;
  sourceImage: string;
};

export type ModelGenerationProgress = {
  progress: number;
  message: string;
};

export type GeneratedModelResult = {
  modelName: string;
  productType: ProductType;
  previewImage: string;
  sourceImage: string;
  modelUrl: string;
  textureUrl: string;
  status: ModelGenerationStatus;
};

type BaseAsset = {
  id: string;
  type: AssetType;
  name: string;
  createdAt: string;
  tags: string[];
};

export type ModelAsset = BaseAsset & {
  type: 'model';
  productType: ProductType;
  modelUrl: string;
  textureUrl: string;
  previewImage: string;
  sourceImage: string;
};

export type TextureAsset = BaseAsset & {
  type: 'texture';
  textureUrl: string;
  previewImage: string;
};

export type ImageAsset = BaseAsset & {
  type: 'image';
  imageUrl: string;
  previewImage: string;
};

export type ProjectAsset = BaseAsset & {
  type: 'project';
  projectData: string;
  previewImage?: string;
};

export type Asset = ModelAsset | TextureAsset | ImageAsset | ProjectAsset;
