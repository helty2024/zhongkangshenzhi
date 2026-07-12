import type {
  DirectionalLightState,
  LightState,
  PrimitiveObjectType,
  RenderSettings,
  ProductDecal,
  SceneMaterial,
  SceneObject,
  TextureSource,
} from '../types/scene';
import type { ProjectFile } from '../features/import-export/projectSerializer';

export type TransformMode = 'translate' | 'rotate' | 'scale';

export type ObjectTransform = Pick<SceneObject, 'position' | 'rotation' | 'scale'>;

export type TransformPreview = {
  objectId: string;
  transform: ObjectTransform;
};

export type ObjectTransformUpdate = {
  id: string;
  transform: ObjectTransform;
};

export type ColorPickerState = {
  objectId: string;
  x: number;
  y: number;
};

export type DesignerState = {
  objects: SceneObject[];
  lights: LightState[];
  renderSettings: RenderSettings;
  selectedObjectId: string | null;
  selectedObjectIds: string[];
  transformMode: TransformMode;
  isTransforming: boolean;
  transformPreview: TransformPreview | null;
  colorPicker: ColorPickerState | null;
  stagedDecalTexture: TextureSource | null;
  draggedDecalTexture: TextureSource | null;
  selectedDecalId: string | null;
  addPrimitive: (type: PrimitiveObjectType) => void;
  addModel: (file: File) => void;
  loadProject: (project: ProjectFile) => void;
  deleteObjects: (ids: string[]) => void;
  toggleObjectVisibility: (id: string) => void;
  selectObject: (id: string | null, additive?: boolean) => void;
  setTransformMode: (mode: TransformMode) => void;
  setIsTransforming: (isTransforming: boolean) => void;
  updateObjectName: (id: string, name: string) => void;
  updateObjectMaterial: (id: string, material: Partial<SceneMaterial>) => void;
  updateObjectsMaterial: (ids: string[], material: Partial<SceneMaterial>) => void;
  updateObjectsTransform: (updates: ObjectTransformUpdate[]) => void;
  stageDecalTexture: (file: File) => void;
  clearStagedDecalTexture: () => void;
  startDraggingDecalTexture: (texture: TextureSource) => void;
  stopDraggingDecalTexture: () => void;
  addObjectDecal: (objectId: string, decal: Omit<ProductDecal, 'id' | 'name'>) => void;
  updateObjectDecal: (objectId: string, decalId: string, decal: Partial<ProductDecal>) => void;
  deleteObjectDecal: (objectId: string, decalId: string) => void;
  selectDecal: (decalId: string | null) => void;
  updateAmbientLightIntensity: (intensity: number) => void;
  updateDirectionalLight: (light: Partial<Pick<DirectionalLightState, 'intensity' | 'position'>>) => void;
  updateRenderSettings: (settings: Partial<RenderSettings>) => void;
  openColorPicker: (id: string, x: number, y: number) => void;
  closeColorPicker: () => void;
  previewObjectTransform: (id: string, transform: ObjectTransform) => void;
  commitObjectTransform: (id: string, transform: ObjectTransform) => void;
  updateObjectTransform: (id: string, transform: ObjectTransform) => void;
};
