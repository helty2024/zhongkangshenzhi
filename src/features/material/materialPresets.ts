import type { SceneMaterial } from '../../types/scene';

export type MaterialPreset = {
  id: 'matte' | 'metal' | 'plastic' | 'glass' | 'wood';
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
      roughness: 0.86,
      opacity: 1,
    },
  },
  {
    id: 'metal',
    label: '金属',
    material: {
      color: '#c9ced6',
      metalness: 0.92,
      roughness: 0.18,
      opacity: 1,
    },
  },
  {
    id: 'plastic',
    label: '塑料',
    material: {
      color: '#2f80ed',
      metalness: 0.02,
      roughness: 0.3,
      opacity: 1,
    },
  },
  {
    id: 'glass',
    label: '玻璃',
    material: {
      color: '#b9e6ff',
      metalness: 0,
      roughness: 0.04,
      opacity: 0.34,
    },
  },
  {
    id: 'wood',
    label: '木质',
    material: {
      color: '#8a5a32',
      metalness: 0,
      roughness: 0.64,
      opacity: 1,
    },
  },
];
