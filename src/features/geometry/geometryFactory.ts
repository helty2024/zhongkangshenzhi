import type { PrimitiveObjectType, SceneObject } from '../../types/scene';
import { createId } from '../../utils/ids';
import { getPrimitiveDefinition } from './geometryTypes';
import { MATERIAL_PRESETS } from '../material/materialPresets';

const getSpawnPosition = (index: number): [number, number, number] => {
  const spacing = 2.2;
  const preferredPositions: Array<[number, number]> = [
    [0, 0],
    [spacing, 0],
    [-spacing, 0],
    [0, spacing],
    [0, -spacing],
    [spacing, spacing],
    [-spacing, spacing],
    [spacing, -spacing],
    [-spacing, -spacing],
  ];

  const preferredPosition = preferredPositions[index];

  if (preferredPosition) {
    return [preferredPosition[0], 0.7, preferredPosition[1]];
  }

  const fallbackIndex = index - preferredPositions.length;
  const columns = 5;
  const column = fallbackIndex % columns;
  const row = Math.floor(fallbackIndex / columns);
  const x = (column - Math.floor(columns / 2)) * spacing;
  const z = -(row + 2) * spacing;

  return [x, 0.7, z];
};

export function createPrimitiveObject(type: PrimitiveObjectType, index: number): SceneObject {
  const definition = getPrimitiveDefinition(type);
  const defaultFinish = type === 'packageBox' ? 'matte' : null;
  const defaultMaterial = defaultFinish
    ? MATERIAL_PRESETS.find((preset) => preset.id === defaultFinish)?.material
    : null;

  return {
    id: createId(type),
    name: `${definition.label} ${index + 1}`,
    type,
    visible: true,
    position: getSpawnPosition(index),
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    material: defaultMaterial
      ? { ...defaultMaterial, color: definition.color }
      : {
          color: definition.color,
          metalness: 0.1,
          roughness: 0.45,
          opacity: 1,
        },
  };
}
