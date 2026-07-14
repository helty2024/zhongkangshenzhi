import {
  DEFAULT_RENDER_SETTINGS,
  type LightState,
  type PrimitiveObjectType,
  type RenderSettings,
  type SceneMaterial,
  type SceneObject,
} from '../../types/scene';

export type PersistedSceneObject = Omit<SceneObject, 'source' | 'type'> & {
  type: PrimitiveObjectType;
};

export type ProjectFile = {
  version: 1;
  objects: PersistedSceneObject[];
  lights: LightState[];
  renderSettings: RenderSettings;
};

const primitiveTypes = new Set<PrimitiveObjectType>([
  'cube',
  'sphere',
  'cylinder',
  'packageBox',
  'giftBox',
  'bottle',
]);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isNumberVector = (value: unknown): value is [number, number, number] =>
  Array.isArray(value) &&
  value.length === 3 &&
  value.every((item) => typeof item === 'number' && Number.isFinite(item));

const isMaterial = (value: unknown): value is SceneMaterial => {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.color === 'string' &&
    typeof value.metalness === 'number' &&
    Number.isFinite(value.metalness) &&
    typeof value.roughness === 'number' &&
    Number.isFinite(value.roughness) &&
    (value.opacity === undefined ||
      (typeof value.opacity === 'number' && Number.isFinite(value.opacity)))
  );
};

const normalizeMaterial = (material: SceneMaterial): SceneMaterial => ({
  ...material,
  opacity: material.opacity ?? 1,
});

const isPersistedSceneObject = (value: unknown): value is PersistedSceneObject => {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.type === 'string' &&
    (value.visible === undefined || typeof value.visible === 'boolean') &&
    primitiveTypes.has(value.type as PrimitiveObjectType) &&
    isNumberVector(value.position) &&
    isNumberVector(value.rotation) &&
    isNumberVector(value.scale) &&
    isMaterial(value.material)
  );
};

const isLightState = (value: unknown): value is LightState => {
  if (!isRecord(value)) {
    return false;
  }

  if (
    value.type === 'ambient' &&
    typeof value.id === 'string' &&
    typeof value.intensity === 'number' &&
    Number.isFinite(value.intensity)
  ) {
    return true;
  }

  return (
    value.type === 'directional' &&
    typeof value.id === 'string' &&
    typeof value.intensity === 'number' &&
    Number.isFinite(value.intensity) &&
    isNumberVector(value.position)
  );
};

const isRenderSettings = (value: unknown): value is RenderSettings => {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.backgroundColor === 'string' &&
    (value.backgroundPreset === undefined ||
      value.backgroundPreset === 'white' ||
      value.backgroundPreset === 'lightGray' ||
      value.backgroundPreset === 'transparent') &&
    typeof value.shadowsEnabled === 'boolean' &&
    (value.previewBrightness === undefined ||
      (typeof value.previewBrightness === 'number' && Number.isFinite(value.previewBrightness)))
  );
};

const normalizeRenderSettings = (settings: Partial<RenderSettings> | undefined): RenderSettings => ({
  ...DEFAULT_RENDER_SETTINGS,
  ...(settings ?? {}),
});

export function serializeProject(
  objects: SceneObject[],
  lights: LightState[],
  renderSettings: RenderSettings,
): ProjectFile {
  return {
    version: 1,
    objects: objects
      .filter((object): object is PersistedSceneObject =>
        primitiveTypes.has(object.type as PrimitiveObjectType),
      )
      .map((object) => ({
        id: object.id,
        name: object.name,
        type: object.type,
        visible: object.visible,
        position: object.position,
        rotation: object.rotation,
        scale: object.scale,
        material: normalizeMaterial(object.material),
      })),
    lights,
    renderSettings,
  };
}

export function parseProjectFile(value: unknown): ProjectFile {
  if (!isRecord(value) || value.version !== 1) {
    throw new Error('不支持的项目文件版本');
  }

  if (!Array.isArray(value.objects) || !value.objects.every(isPersistedSceneObject)) {
    throw new Error('项目对象数据无效');
  }

  if (!Array.isArray(value.lights) || !value.lights.every(isLightState)) {
    throw new Error('项目灯光数据无效');
  }

  return {
    version: 1,
    objects: value.objects.map((object) => ({
      ...object,
      visible: object.visible ?? true,
      material: normalizeMaterial(object.material),
    })),
    lights: value.lights,
    renderSettings: isRenderSettings(value.renderSettings)
      ? normalizeRenderSettings(value.renderSettings)
      : DEFAULT_RENDER_SETTINGS,
  };
}
