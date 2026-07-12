import type { PrimitiveObjectType } from '../../types/scene';

export type PrimitiveDefinition = {
  type: PrimitiveObjectType;
  label: string;
  color: string;
};

export const PRIMITIVE_DEFINITIONS: PrimitiveDefinition[] = [
  { type: 'cube', label: '立方体', color: '#3b82f6' },
  { type: 'sphere', label: '球体', color: '#12b981' },
  { type: 'cylinder', label: '圆柱体', color: '#f59e0b' },
  { type: 'packageBox', label: '包装盒', color: '#f2d3a4' },
  { type: 'giftBox', label: '礼盒', color: '#b83246' },
  { type: 'bottle', label: '瓶子', color: '#5fd0c6' },
];

export const getPrimitiveDefinition = (type: PrimitiveObjectType) => {
  const definition = PRIMITIVE_DEFINITIONS.find((item) => item.type === type);

  if (!definition) {
    throw new Error(`Unsupported primitive type: ${type}`);
  }

  return definition;
};
