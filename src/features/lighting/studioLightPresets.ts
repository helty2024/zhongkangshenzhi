import type { LightPreset, LightState } from '../../types/scene';

type StudioRigDefinition = {
  keyPosition: [number, number, number];
  keyIntensity: number;
  fillPosition: [number, number, number];
  fillIntensity: number;
  rimPosition: [number, number, number];
  rimIntensity: number;
  ambientIntensity: number;
  hemisphereIntensity: number;
};

const STUDIO_RIGS: Record<LightPreset, StudioRigDefinition> = {
  standardSoft: {
    keyPosition: [-4.5, 6.5, 5.5],
    keyIntensity: 1.55,
    fillPosition: [4.5, 2.8, 4],
    fillIntensity: 17,
    rimPosition: [0, 4.5, -5],
    rimIntensity: 22,
    ambientIntensity: 0.1,
    hemisphereIntensity: 0.4,
  },
  leftKey: {
    keyPosition: [-6, 5.5, 4.5],
    keyIntensity: 1.9,
    fillPosition: [4.5, 2.5, 3.5],
    fillIntensity: 12,
    rimPosition: [2.5, 4.2, -5],
    rimIntensity: 26,
    ambientIntensity: 0.08,
    hemisphereIntensity: 0.34,
  },
  rightKey: {
    keyPosition: [6, 5.5, 4.5],
    keyIntensity: 1.9,
    fillPosition: [-4.5, 2.5, 3.5],
    fillIntensity: 12,
    rimPosition: [-2.5, 4.2, -5],
    rimIntensity: 26,
    ambientIntensity: 0.08,
    hemisphereIntensity: 0.34,
  },
  metalStudio: {
    keyPosition: [-5.5, 7, 3.5],
    keyIntensity: 2.25,
    fillPosition: [5.5, 4, 2.5],
    fillIntensity: 28,
    rimPosition: [0, 5, -5.5],
    rimIntensity: 42,
    ambientIntensity: 0.08,
    hemisphereIntensity: 0.34,
  },
};

export function createStudioLights(preset: LightPreset, brightness = 1): LightState[] {
  const rig = STUDIO_RIGS[preset];

  return [
    {
      id: 'studio-ambient',
      type: 'ambient',
      intensity: rig.ambientIntensity * brightness,
    },
    {
      id: 'studio-hemisphere',
      type: 'hemisphere',
      intensity: rig.hemisphereIntensity * brightness,
      skyColor: '#f7fbff',
      groundColor: '#25282d',
    },
    {
      id: 'studio-key',
      type: 'directional',
      intensity: rig.keyIntensity * brightness,
      position: rig.keyPosition,
    },
    {
      id: 'studio-fill',
      type: 'point',
      intensity: rig.fillIntensity * brightness,
      position: rig.fillPosition,
      color: '#e8f2ff',
      distance: 18,
      decay: 2,
    },
    {
      id: 'studio-rim',
      type: 'point',
      intensity: rig.rimIntensity * brightness,
      position: rig.rimPosition,
      color: '#fff0dc',
      distance: 20,
      decay: 2,
    },
  ];
}
