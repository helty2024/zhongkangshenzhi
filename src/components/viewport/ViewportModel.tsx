import { useLoader } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { MeshPhysicalMaterial } from 'three';
import type { Object3D } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { ModelSource, SceneMaterial } from '../../types/scene';
import { getMaterialRenderingProps } from '../../features/material/materialRendering';

type ViewportModelProps = {
  source: ModelSource;
  material: SceneMaterial;
};

export function ViewportModel({ source, material }: ViewportModelProps) {
  const gltf = useLoader(GLTFLoader, source.url);
  const model = useMemo<Object3D>(() => gltf.scene.clone(true), [gltf.scene]);
  const modelMaterial = useMemo(
    () =>
      new MeshPhysicalMaterial(getMaterialRenderingProps(material)),
    [material],
  );

  useEffect(() => {
    model.traverse((child) => {
      const mesh = child as Object3D & {
        isMesh?: boolean;
        castShadow?: boolean;
        material?: MeshPhysicalMaterial;
        receiveShadow?: boolean;
      };

      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.material = modelMaterial;
      }
    });
  }, [model, modelMaterial]);

  useEffect(() => () => modelMaterial.dispose(), [modelMaterial]);

  return <primitive object={model} />;
}
