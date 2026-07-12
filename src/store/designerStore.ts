import { create } from 'zustand';
import { createPrimitiveObject } from '../features/geometry/geometryFactory';
import { createModelObject } from '../features/import-export/gltfImport';
import type { DesignerState, TransformMode } from './storeTypes';
import { DEFAULT_RENDER_SETTINGS } from '../types/scene';
import type { LightState, SceneObject } from '../types/scene';
import { createId } from '../utils/ids';

const initialObjects: SceneObject[] = [createPrimitiveObject('cube', 0)];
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
  stagedDecalTexture: null,
  draggedDecalTexture: null,
  selectedDecalId: null,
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
  loadProject: (project) =>
    set({
      objects: project.objects,
      lights: project.lights,
      renderSettings: project.renderSettings,
      selectedObjectId: project.objects[0]?.id ?? null,
      selectedObjectIds: project.objects[0] ? [project.objects[0].id] : [],
      transformPreview: null,
      isTransforming: false,
      colorPicker: null,
    }),
  deleteObjects: (ids) =>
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
    }),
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
  stageDecalTexture: (file) =>
    set({
      stagedDecalTexture: {
        kind: 'local-file',
        fileName: file.name,
        url: URL.createObjectURL(file),
      },
    }),
  clearStagedDecalTexture: () => set({ stagedDecalTexture: null }),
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
  deleteObjectDecal: (objectId, decalId) =>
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
    })),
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
