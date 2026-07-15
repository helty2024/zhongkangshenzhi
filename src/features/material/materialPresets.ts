import type { SceneMaterial } from '../../types/scene';

export type MaterialPreset = {
  id: 'matte' | 'metal' | 'plastic' | 'glass' | 'wood' | 'cardboard';
  label: string;
  material: SceneMaterial;
};

export const MATERIAL_PRESETS: MaterialPreset[] = [
  {
    id: 'matte',
    label: '哑光',
    material: {
      color: '#d7dde4',
      metalness: 0,
      roughness: 0.94,
      opacity: 1,
      finish: 'matte',
      envMapIntensity: 0.12,
      clearcoat: 0,
      clearcoatRoughness: 1,
    },
  },
  {
    id: 'metal',
    label: '金属',
    material: {
      color: '#8f969f',
      metalness: 1,
      roughness: 0.26,
      opacity: 1,
      finish: 'metal',
      envMapIntensity: 1.35,
      clearcoat: 0.08,
      clearcoatRoughness: 0.3,
    },
  },
  {
    id: 'plastic',
    label: '塑料',
    material: {
      color: '#2f80ed',
      metalness: 0,
      roughness: 0.32,
      opacity: 1,
      finish: 'plastic',
      envMapIntensity: 0.62,
      clearcoat: 0.5,
      clearcoatRoughness: 0.22,
    },
  },
  {
    id: 'glass',
    label: '玻璃',
    material: {
      color: '#b9e6ff',
      metalness: 0,
      roughness: 0.08,
      opacity: 0.34,
      finish: 'glass',
      envMapIntensity: 1,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
    },
  },
  {
    id: 'wood',
    label: '木质',
    material: {
      color: '#8a5a32',
      metalness: 0,
      roughness: 0.76,
      opacity: 1,
      finish: 'wood',
      envMapIntensity: 0.24,
      clearcoat: 0.05,
      clearcoatRoughness: 0.8,
    },
  },
  {
    id: 'cardboard',
    label: '纸板',
    material: {
      color: '#b68a52',
      metalness: 0,
      roughness: 1,
      opacity: 1,
      finish: 'cardboard',
      envMapIntensity: 0.04,
      clearcoat: 0,
      clearcoatRoughness: 1,
    },
  },
];
