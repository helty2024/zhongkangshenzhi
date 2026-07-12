import { useLoader } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { MeshStandardMaterial } from 'three';
import type { Object3D } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { ModelSource, SceneMaterial } from '../../types/scene';

type ViewportModelProps = {
  source: ModelSource;
  material: SceneMaterial;
};

export function ViewportModel({ source, material }: ViewportModelProps) {
  const gltf = useLoader(GLTFLoader, source.url);
  const model = useMemo<Object3D>(() => gltf.scene.clone(true), [gltf.scene]);
  const modelMaterial = useMemo(
    () =>
      new MeshStandardMaterial({
        color: material.color,
        metalness: material.metalness,
        roughness: material.roughness,
        opacity: material.opacity,
        transparent: material.opacity < 1,
        depthWrite: material.opacity >= 0.5,
      }),
    [material.color, material.metalness, material.opacity, material.roughness],
  );

  useEffect(() => {
    model.traverse((child) => {
      const mesh = child as Object3D & {
        isMesh?: boolean;
        castShadow?: boolean;
        material?: MeshStandardMaterial;
        receiveShadow?: boolean;
      };

      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.material = modelMaterial;
      }
    });
  }, [model, modelMaterial]);

  return <primitive object={model} />;
}
