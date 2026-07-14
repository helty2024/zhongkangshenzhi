export type SceneObjectType =
  | 'cube'
  | 'sphere'
  | 'cylinder'
  | 'packageBox'
  | 'giftBox'
  | 'bottle'
  | 'model';

export type PrimitiveObjectType = Exclude<SceneObjectType, 'model'>;

export type ModelSource = {
  kind: 'local-file';
  fileName: string;
  fileType: string;
  size: number;
  lastModified: number;
  url: string;
};

export type SceneMaterial = {
  color: string;
  metalness: number;
  roughness: number;
  opacity: number;
  texture?: {
    kind: 'local-file';
    fileName: string;
    url: string;
  };
};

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
  decals?: ProductDecal[];
  source?: ModelSource;
};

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

export type LightState = AmbientLightState | DirectionalLightState;

export type RenderSettings = {
  backgroundColor: string;
  backgroundPreset: 'white' | 'lightGray' | 'transparent';
  shadowsEnabled: boolean;
  previewBrightness: number;
};

export const DEFAULT_RENDER_SETTINGS: RenderSettings = {
  backgroundColor: '#f3f6f9',
  backgroundPreset: 'lightGray',
  shadowsEnabled: true,
  previewBrightness: 1,
};
