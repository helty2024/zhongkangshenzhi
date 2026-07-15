import type { MeshPhysicalMaterialParameters } from 'three';
import type { SceneMaterial } from '../../types/scene';

export function getMaterialRenderingProps(
  material: SceneMaterial,
): MeshPhysicalMaterialParameters {
  return {
    color: material.color,
    metalness: material.metalness,
    roughness: material.roughness,
    opacity: material.opacity,
    transparent: material.opacity < 1,
    depthWrite: material.opacity >= 0.5,
    envMapIntensity: material.envMapIntensity ?? (material.metalness > 0.7 ? 1.2 : 0.2),
    clearcoat: material.clearcoat ?? 0,
    clearcoatRoughness: material.clearcoatRoughness ?? 0.5,
  };
}
