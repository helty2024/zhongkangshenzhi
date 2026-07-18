export type SceneObjectType =
  | 'cube'
  | 'sphere'
  | 'cylinder'
  | 'packageBox'
  | 'giftBox'
  | 'bottle'
  | 'model'
  | 'customModel';

export type PrimitiveObjectType = Exclude<SceneObjectType, 'model' | 'customModel'>;

export type LocalModelSource = {
  kind: 'local-file';
  fileName: string;
  fileType: string;
  size: number;
  lastModified: number;
  url: string;
};

export type RemoteModelSource = {
  kind: 'remote-glb';
  assetId: string;
  url: string;
  textureUrl: string;
};

export type ModelSource = LocalModelSource | RemoteModelSource;

export type SceneMaterial = {
  color: string;
  metalness: number;
  roughness: number;
  opacity: number;
  finish?: MaterialFinish;
  envMapIntensity?: number;
  clearcoat?: number;
  clearcoatRoughness?: number;
  texture?: {
    kind: 'local-file';
    fileName: string;
    url: string;
  };
};

export type MaterialFinish =
  | 'matte'
  | 'metal'
  | 'plastic'
  | 'glass'
  | 'wood'
  | 'cardboard';

export type TextureSource = {
  kind: 'local-file';
  fileName: string;
  url: string;
};

export type DecalAnchor =
  | 'top-left'
  | 'top'
  | 'top-right'
  | 'left'
  | 'center'
  | 'right'
  | 'bottom-left'
  | 'bottom'
  | 'bottom-right';

export type ProductDecal = {
  id: string;
  name: string;
  meshKey: string;
  texture: TextureSource;
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
  anchor?: DecalAnchor;
  surfaceCenter?: [number, number, number];
  surfaceSize?: [number, number];
  surfaceU?: [number, number, number];
  surfaceV?: [number, number, number];
};

export type SceneObject = {
  id: string;
  name: string;
  type: SceneObjectType;
  visible: boolean;
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
  material: SceneMaterial;
  productType?: 'customModel';
  modelUrl?: string;
  textureUrl?: string;
  materialConfig?: SceneMaterial;
  decals?: ProductDecal[];
  source?: ModelSource;
};

export type CustomModelProductObject = Omit<
  SceneObject,
  'type' | 'productType' | 'modelUrl' | 'textureUrl' | 'materialConfig' | 'source'
> & {
  type: 'customModel';
  productType: 'customModel';
  modelUrl: string;
  textureUrl: string;
  materialConfig: SceneMaterial;
  source: RemoteModelSource;
};

export type ProductObject = SceneObject;

export type AmbientLightState = {
  id: string;
  type: 'ambient';
  intensity: number;
};

export type DirectionalLightState = {
  id: string;
  type: 'directional';
  intensity: number;
  position: [number, number, number];
};

export type HemisphereLightState = {
  id: string;
  type: 'hemisphere';
  intensity: number;
  skyColor: string;
  groundColor: string;
};

export type PointLightState = {
  id: string;
  type: 'point';
  intensity: number;
  position: [number, number, number];
  color: string;
  distance: number;
  decay: number;
};

export type LightState =
  | AmbientLightState
  | DirectionalLightState
  | HemisphereLightState
  | PointLightState;

export type LightPreset = 'standardSoft' | 'leftKey' | 'rightKey' | 'metalStudio';

export type BackgroundPreset = 'white' | 'lightGray' | 'darkGray' | 'black' | 'transparent';

export type RenderSettings = {
  backgroundColor: string;
  backgroundPreset: BackgroundPreset;
  shadowsEnabled: boolean;
  previewBrightness: number;
  lightPreset: LightPreset;
};

export const DEFAULT_RENDER_SETTINGS: RenderSettings = {
  backgroundColor: '#f3f6f9',
  backgroundPreset: 'lightGray',
  shadowsEnabled: true,
  previewBrightness: 1,
  lightPreset: 'standardSoft',
};
