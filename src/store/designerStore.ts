import { create } from 'zustand';
import { createPrimitiveObject } from '../features/geometry/geometryFactory';
import { createModelObject } from '../features/import-export/gltfImport';
import {
  createDefaultPackageFaceTransform,
  createDefaultPackageFaceTransforms,
  createEmptyPackageFaceImages,
  type PackageFaceId,
  type PackageFaceImage,
} from '../features/package-texture/packageTextureTypes';
import { loadImageElement } from '../features/package-texture/createFaceTexture';
import type { DesignerState, LightPreset, TransformMode } from './storeTypes';
import { DEFAULT_RENDER_SETTINGS } from '../types/scene';
import type { LightState, SceneObject, TextureSource } from '../types/scene';
import { createId } from '../utils/ids';

const initialObjects: SceneObject[] = [createPrimitiveObject('packageBox', 0)];
const initialLights: LightState[] = [
  {
    id: 'ambient-default',
    type: 'ambient',
    intensity: 0.65,
  },
  {
    id: 'directional-default',
    type: 'directional',
    intensity: 1.6,
    position: [4, 6, 5],
  },
];

const backgroundColors = {
  white: '#ffffff',
  lightGray: '#f3f6f9',
  transparent: '#000000',
} as const;

const lightPresets: Record<
  LightPreset,
  {
    ambient: number;
    directional: number;
    position: [number, number, number];
  }
> = {
  standardSoft: {
    ambient: 0.78,
    directional: 1.45,
    position: [4, 6, 5],
  },
  leftKey: {
    ambient: 0.58,
    directional: 1.9,
    position: [-5, 5, 4],
  },
  rightKey: {
    ambient: 0.58,
    directional: 1.9,
    position: [5, 5, 4],
  },
};

const releaseFaceImageUrl = (image: PackageFaceImage | null) => {
  if (image) {
    URL.revokeObjectURL(image.url);
  }
};

const supportedImageTypes = new Set(['image/png', 'image/jpeg']);

const isSupportedImageFile = (file: File) => {
  if (file.type) {
    return supportedImageTypes.has(file.type);
  }

  return /\.(png|jpe?g)$/i.test(file.name);
};

const assertSupportedImageFile = (file: File) => {
  if (!isSupportedImageFile(file)) {
    throw new Error('只支持上传 PNG 或 JPG 图片。');
  }
};

const releaseObjectUrl = (url?: string | null) => {
  if (url) {
    URL.revokeObjectURL(url);
  }
};

const releaseObjectResourceUrls = (object: SceneObject) => {
  releaseObjectUrl(object.source?.url);
  releaseObjectUrl(object.material.texture?.url);
  object.decals?.forEach((decal) => releaseObjectUrl(decal.texture.url));
};

const isTextureUrlInUse = (
  url: string,
  state: DesignerState,
  ignoredDecalId?: string,
) =>
  state.stagedDecalTexture?.url === url ||
  state.draggedDecalTexture?.url === url ||
  state.objects.some(
    (object) =>
      object.material.texture?.url === url ||
      object.decals?.some(
        (decal) => decal.id !== ignoredDecalId && decal.texture.url === url,
      ),
  );

const releaseTextureSourceIfUnused = (
  texture: TextureSource | null,
  state: DesignerState,
  ignoredDecalId?: string,
) => {
  if (texture && !isTextureUrlInUse(texture.url, state, ignoredDecalId)) {
    releaseObjectUrl(texture.url);
  }
};

const releaseRemovedObjectResourceUrls = (object: SceneObject, state: DesignerState) => {
  releaseObjectUrl(object.source?.url);
  releaseTextureSourceIfUnused(object.material.texture ?? null, state);
  object.decals?.forEach((decal) => {
    releaseTextureSourceIfUnused(decal.texture, state, decal.id);
  });
};

const createFaceImageFromFile = async (file: File): Promise<PackageFaceImage> => {
  assertSupportedImageFile(file);

  const url = URL.createObjectURL(file);

  try {
    const image = await loadImageElement(url);

    return {
      fileName: file.name,
      url,
      width: image.naturalWidth,
      height: image.naturalHeight,
      aspectRatio: image.naturalWidth / image.naturalHeight,
    };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
};

export const useDesignerStore = create<DesignerState>((set, get) => ({
  objects: initialObjects,
  lights: initialLights,
  renderSettings: DEFAULT_RENDER_SETTINGS,
  selectedObjectId: initialObjects[0]?.id ?? null,
  selectedObjectIds: initialObjects[0] ? [initialObjects[0].id] : [],
  transformMode: 'translate',
  isTransforming: false,
  transformPreview: null,
  colorPicker: null,
  cameraViewRequest: null,
  stagedDecalTexture: null,
  draggedDecalTexture: null,
  selectedDecalId: null,
  packageFaceImages: createEmptyPackageFaceImages(),
  packageFaceTransforms: createDefaultPackageFaceTransforms(),
  packageTextureFitMode: 'contain',
  addPrimitive: (type) => {
    const object = createPrimitiveObject(type, get().objects.length);

    set((state) => ({
      objects: [...state.objects, object],
      selectedObjectId: object.id,
      selectedObjectIds: [object.id],
      colorPicker: null,
    }));
  },
  addModel: (file) => {
    const object = createModelObject(file);

    set((state) => ({
      objects: [...state.objects, object],
      selectedObjectId: object.id,
      selectedObjectIds: [object.id],
      colorPicker: null,
    }));
  },
  loadProject: (project) => {
    const previousState = get();

    previousState.objects.forEach(releaseObjectResourceUrls);
    Object.values(previousState.packageFaceImages).forEach(releaseFaceImageUrl);
    releaseTextureSourceIfUnused(previousState.stagedDecalTexture, {
      ...previousState,
      stagedDecalTexture: null,
    });

    set({
      objects: project.objects,
      lights: project.lights,
      renderSettings: project.renderSettings,
      selectedObjectId: project.objects[0]?.id ?? null,
      selectedObjectIds: project.objects[0] ? [project.objects[0].id] : [],
      transformPreview: null,
      isTransforming: false,
      colorPicker: null,
      stagedDecalTexture: null,
      draggedDecalTexture: null,
      selectedDecalId: null,
      packageFaceImages: createEmptyPackageFaceImages(),
      packageFaceTransforms: createDefaultPackageFaceTransforms(),
    });
  },
  deleteObjects: (ids) => {
    const state = get();
    const targetIds = new Set(ids);
    const removedObjects = state.objects.filter((object) => targetIds.has(object.id));

    set((state) => {
      const targetIds = new Set(ids);
      const objects = state.objects.filter((object) => !targetIds.has(object.id));
      const selectedObjectIds = state.selectedObjectIds.filter((id) => !targetIds.has(id));
      const selectedObjectId = selectedObjectIds.includes(state.selectedObjectId ?? '')
        ? state.selectedObjectId
        : selectedObjectIds[selectedObjectIds.length - 1] ?? objects[0]?.id ?? null;

      return {
        objects,
        selectedObjectId,
        selectedObjectIds:
          selectedObjectIds.length > 0
            ? selectedObjectIds
            : selectedObjectId
              ? [selectedObjectId]
              : [],
        transformPreview: null,
        isTransforming: false,
        colorPicker: null,
      };
    });

    const nextState = get();
    removedObjects.forEach((object) => releaseRemovedObjectResourceUrls(object, nextState));
  },
  toggleObjectVisibility: (id) =>
    set((state) => ({
      objects: state.objects.map((object) =>
        object.id === id
          ? {
              ...object,
              visible: !object.visible,
            }
          : object,
      ),
      transformPreview: state.transformPreview?.objectId === id ? null : state.transformPreview,
      isTransforming: false,
      colorPicker: state.colorPicker?.objectId === id ? null : state.colorPicker,
    })),
  selectObject: (id, additive = false) =>
    set((state) => {
      if (!id) {
        return {
          selectedObjectId: null,
          selectedObjectIds: [],
          isTransforming: false,
          transformPreview: null,
          colorPicker: null,
        };
      }

      if (state.selectedObjectIds.length > 1 && state.selectedObjectIds.includes(id)) {
        return {
          selectedObjectId: id,
          selectedObjectIds: state.selectedObjectIds,
          isTransforming: false,
          transformPreview: null,
          colorPicker: null,
        };
      }

      if (!additive) {
        return {
          selectedObjectId: id,
          selectedObjectIds: [id],
          isTransforming: false,
          transformPreview: null,
          colorPicker: null,
        };
      }

      const isSelected = state.selectedObjectIds.includes(id);
      const selectedObjectIds = isSelected
        ? state.selectedObjectIds.filter((objectId) => objectId !== id)
        : [...state.selectedObjectIds, id];

      return {
        selectedObjectId: isSelected
          ? selectedObjectIds[selectedObjectIds.length - 1] ?? null
          : id,
        selectedObjectIds,
        isTransforming: false,
        transformPreview: null,
        colorPicker: null,
      };
    }),
  setTransformMode: (mode: TransformMode) => set({ transformMode: mode }),
  setIsTransforming: (isTransforming) => set({ isTransforming }),
  applyLightPreset: (preset) =>
    set((state) => {
      const lightPreset = lightPresets[preset];
      const brightness = state.renderSettings.previewBrightness;

      return {
        lights: state.lights.map((light) =>
          light.type === 'ambient'
            ? { ...light, intensity: lightPreset.ambient * brightness }
            : {
                ...light,
                intensity: lightPreset.directional * brightness,
                position: lightPreset.position,
              },
        ),
      };
    }),
  setPreviewBrightness: (brightness) =>
    set((state) => {
      const nextBrightness = Math.min(1.8, Math.max(0.25, brightness));
      const currentAmbient = state.lights.find((light) => light.type === 'ambient')?.intensity ?? 0.78;
      const currentDirectional =
        state.lights.find((light) => light.type === 'directional')?.intensity ?? 1.45;
      const previousBrightness = state.renderSettings.previewBrightness || 1;

      return {
        renderSettings: {
          ...state.renderSettings,
          previewBrightness: nextBrightness,
        },
        lights: state.lights.map((light) => {
          const baseIntensity =
            light.type === 'ambient' ? currentAmbient / previousBrightness : currentDirectional / previousBrightness;

          return {
            ...light,
            intensity: baseIntensity * nextBrightness,
          };
        }),
      };
    }),
  setBackgroundPreset: (preset) =>
    set((state) => ({
      renderSettings: {
        ...state.renderSettings,
        backgroundPreset: preset,
        backgroundColor: backgroundColors[preset],
      },
    })),
  requestCameraView: (preset) =>
    set({
      cameraViewRequest: {
        id: Date.now(),
        preset,
      },
    }),
  setPackageFaceImage: async (face: PackageFaceId, file: File) => {
    const nextImage = await createFaceImageFromFile(file);
    const previousImage = get().packageFaceImages[face];

    set((state) => ({
      packageFaceImages: {
        ...state.packageFaceImages,
        [face]: nextImage,
      },
    }));
    releaseFaceImageUrl(previousImage);
  },
  clearPackageFaceImage: (face) =>
    set((state) => {
      releaseFaceImageUrl(state.packageFaceImages[face]);

      return {
        packageFaceImages: {
          ...state.packageFaceImages,
          [face]: null,
        },
        packageFaceTransforms: {
          ...state.packageFaceTransforms,
          [face]: createDefaultPackageFaceTransform(),
        },
      };
    }),
  updatePackageFaceTransform: (face, transform) =>
    set((state) => ({
      packageFaceTransforms: {
        ...state.packageFaceTransforms,
        [face]: {
          ...state.packageFaceTransforms[face],
          ...transform,
        },
      },
    })),
  setPackageTextureFitMode: (fitMode) => set({ packageTextureFitMode: fitMode }),
  updateObjectName: (id, name) =>
    set((state) => ({
      objects: state.objects.map((object) => (object.id === id ? { ...object, name } : object)),
    })),
  updateObjectMaterial: (id, material) =>
    set((state) => ({
      objects: state.objects.map((object) =>
        object.id === id
          ? {
              ...object,
              material: {
                ...object.material,
                ...material,
              },
            }
          : object,
      ),
    })),
  updateObjectsMaterial: (ids, material) =>
    set((state) => {
      const targetIds = new Set(ids);

      return {
        objects: state.objects.map((object) =>
          targetIds.has(object.id)
            ? {
                ...object,
                material: {
                  ...object.material,
                  ...material,
                },
              }
            : object,
        ),
      };
    }),
  updateObjectsTransform: (updates) =>
    set((state) => {
      const updatesById = new Map(updates.map((update) => [update.id, update.transform]));

      return {
        objects: state.objects.map((object) => {
          const transform = updatesById.get(object.id);

          return transform
            ? {
                ...object,
                ...transform,
              }
            : object;
        }),
      };
    }),
  stageDecalTexture: (file) => {
    assertSupportedImageFile(file);

    const previousTexture = get().stagedDecalTexture;
    const nextTexture: TextureSource = {
      kind: 'local-file',
      fileName: file.name,
      url: URL.createObjectURL(file),
    };

    set({
      stagedDecalTexture: {
        ...nextTexture,
      },
    });
    releaseTextureSourceIfUnused(previousTexture, get());
  },
  clearStagedDecalTexture: () => {
    const previousTexture = get().stagedDecalTexture;

    set({ stagedDecalTexture: null });
    releaseTextureSourceIfUnused(previousTexture, get());
  },
  startDraggingDecalTexture: (texture) =>
    set({
      draggedDecalTexture: texture,
      isTransforming: true,
    }),
  stopDraggingDecalTexture: () =>
    set({
      draggedDecalTexture: null,
      isTransforming: false,
    }),
  addObjectDecal: (objectId, decal) => {
    const id = createId('decal');

    set((state) => ({
      selectedDecalId: id,
      objects: state.objects.map((object) =>
        object.id === objectId
          ? {
              ...object,
              decals: [
                ...(object.decals ?? []),
                {
                  ...decal,
                  id,
                  name: `贴图 ${(object.decals ?? []).length + 1}`,
                },
              ],
            }
          : object,
      ),
    }));
  },
  updateObjectDecal: (objectId, decalId, decal) =>
    set((state) => ({
      objects: state.objects.map((object) =>
        object.id === objectId
          ? {
              ...object,
              decals: (object.decals ?? []).map((item) =>
                item.id === decalId ? { ...item, ...decal } : item,
              ),
            }
          : object,
      ),
    })),
  deleteObjectDecal: (objectId, decalId) => {
    const removedDecal = get()
      .objects.find((object) => object.id === objectId)
      ?.decals?.find((decal) => decal.id === decalId);

    set((state) => ({
      selectedDecalId: state.selectedDecalId === decalId ? null : state.selectedDecalId,
      objects: state.objects.map((object) =>
        object.id === objectId
          ? {
              ...object,
              decals: (object.decals ?? []).filter((item) => item.id !== decalId),
            }
          : object,
      ),
    }));

    releaseTextureSourceIfUnused(removedDecal?.texture ?? null, get(), decalId);
  },
  selectDecal: (decalId) => set({ selectedDecalId: decalId }),
  updateAmbientLightIntensity: (intensity) =>
    set((state) => ({
      lights: state.lights.map((light) =>
        light.type === 'ambient' ? { ...light, intensity } : light,
      ),
    })),
  updateDirectionalLight: (partialLight) =>
    set((state) => ({
      lights: state.lights.map((light) =>
        light.type === 'directional'
          ? {
              ...light,
              ...partialLight,
            }
          : light,
      ),
    })),
  updateRenderSettings: (settings) =>
    set((state) => ({
      renderSettings: {
        ...state.renderSettings,
        ...settings,
      },
    })),
  openColorPicker: (id, x, y) =>
    set((state) => ({
      selectedObjectId: id,
      selectedObjectIds: state.selectedObjectIds.includes(id)
        ? state.selectedObjectIds
        : [id],
      colorPicker: { objectId: id, x, y },
      isTransforming: false,
      transformPreview: null,
    })),
  closeColorPicker: () => set({ colorPicker: null }),
  previewObjectTransform: (id, transform) =>
    set({
      transformPreview: {
        objectId: id,
        transform,
      },
    }),
  commitObjectTransform: (id, transform) =>
    set((state) => ({
      isTransforming: false,
      transformPreview: null,
      objects: state.objects.map((object) =>
        object.id === id
          ? {
              ...object,
              ...transform,
            }
          : object,
      ),
    })),
  updateObjectTransform: (id, transform) =>
    set((state) => ({
      transformPreview: state.transformPreview?.objectId === id ? null : state.transformPreview,
      objects: state.objects.map((object) =>
        object.id === id
          ? {
              ...object,
              ...transform,
            }
          : object,
      ),
    })),
}));
