import type { ModelAsset, ProductType } from '../../types/modelAsset';
import type { CustomModelProductObject, SceneMaterial } from '../../types/scene';
import { createId } from '../../utils/ids';

const getAssetSpawnPosition = (index: number): [number, number, number] => {
  const spacing = 2.25;
  const preferredPositions: Array<[number, number]> = [
    [0, 0],
    [spacing, 0],
    [-spacing, 0],
    [0, -spacing],
    [spacing, -spacing],
    [-spacing, -spacing],
  ];
  const preferredPosition = preferredPositions[index];

  if (preferredPosition) {
    return [preferredPosition[0], 0.85, preferredPosition[1]];
  }

  const fallbackIndex = index - preferredPositions.length;
  const column = fallbackIndex % 4;
  const row = Math.floor(fallbackIndex / 4);
  return [(column - 1.5) * spacing, 0.85, -(row + 2) * spacing];
};

const getAssetMaterial = (productType: ProductType): SceneMaterial => {
  if (productType === 'can') {
    return {
      color: '#aab4bf',
      metalness: 0.72,
      roughness: 0.28,
      opacity: 1,
      finish: 'metal',
    };
  }

  if (productType === 'bottle') {
    return {
      color: '#d6ebe7',
      metalness: 0.05,
      roughness: 0.26,
      opacity: 0.9,
      finish: 'plastic',
    };
  }

  return {
    color: productType === 'giftBox' ? '#b83246' : '#d7bd91',
    metalness: 0,
    roughness: 0.82,
    opacity: 1,
    finish: 'cardboard',
  };
};

export function createAssetModelObject(
  asset: ModelAsset,
  index: number,
): CustomModelProductObject {
  const materialConfig = getAssetMaterial(asset.productType);

  return {
    id: createId('custom-model'),
    name: asset.name,
    type: 'customModel',
    productType: 'customModel',
    modelUrl: asset.modelUrl,
    textureUrl: asset.textureUrl,
    visible: true,
    position: getAssetSpawnPosition(index),
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    material: { ...materialConfig },
    materialConfig: { ...materialConfig },
    source: {
      kind: 'remote-glb',
      assetId: asset.id,
      url: asset.modelUrl,
      textureUrl: asset.textureUrl,
    },
  };
}
