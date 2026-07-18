import { useEffect, useMemo, useState } from 'react';
import {
  Box3,
  MeshPhysicalMaterial,
  Vector3,
  type BufferGeometry,
  type Material,
  type Object3D,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { getMaterialRenderingProps } from '../../features/material/materialRendering';
import { useDesignerStore } from '../../store/designerStore';
import type { ModelSource, SceneMaterial } from '../../types/scene';

type ViewportModelProps = {
  objectId: string;
  objectName: string;
  source: ModelSource;
  material: SceneMaterial;
};

type LoadedMesh = Object3D & {
  isMesh?: boolean;
  castShadow?: boolean;
  geometry?: BufferGeometry;
  material?: Material | Material[];
  receiveShadow?: boolean;
};

const normalizeModel = (model: Object3D) => {
  const bounds = new Box3().setFromObject(model);
  const size = bounds.getSize(new Vector3());
  const maxDimension = Math.max(size.x, size.y, size.z);

  if (Number.isFinite(maxDimension) && maxDimension > 0) {
    model.scale.setScalar(1.8 / maxDimension);
  }

  const normalizedBounds = new Box3().setFromObject(model);
  const center = normalizedBounds.getCenter(new Vector3());
  model.position.sub(center);
};

const getLoadErrorMessage = (objectName: string, error: unknown) => {
  const detail = error instanceof Error && error.message ? `：${error.message}` : '';
  return `模型“${objectName}”加载失败${detail}`;
};

export function ViewportModel({
  objectId,
  objectName,
  source,
  material,
}: ViewportModelProps) {
  const [model, setModel] = useState<Object3D | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const setModelLoadError = useDesignerStore((state) => state.setModelLoadError);
  const clearModelLoadError = useDesignerStore((state) => state.clearModelLoadError);
  const modelMaterial = useMemo(
    () => new MeshPhysicalMaterial(getMaterialRenderingProps(material)),
    [material],
  );

  useEffect(() => {
    let active = true;
    const loader = new GLTFLoader();

    setModel(null);
    setLoadFailed(false);
    clearModelLoadError(objectId);

    loader.load(
      source.url,
      (gltf) => {
        if (!active) return;

        const nextModel = gltf.scene.clone(true);
        normalizeModel(nextModel);
        setModel(nextModel);
        clearModelLoadError(objectId);
      },
      undefined,
      (error) => {
        if (!active) return;

        setModel(null);
        setLoadFailed(true);
        setModelLoadError(objectId, getLoadErrorMessage(objectName, error));
      },
    );

    return () => {
      active = false;
    };
  }, [
    clearModelLoadError,
    objectId,
    objectName,
    setModelLoadError,
    source.url,
  ]);

  useEffect(() => {
    if (!model) return;

    model.traverse((child) => {
      const mesh = child as LoadedMesh;

      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.material = modelMaterial;
      }
    });
  }, [model, modelMaterial]);

  useEffect(
    () => () => {
      model?.traverse((child) => {
        const mesh = child as LoadedMesh;
        mesh.geometry?.dispose();
      });
    },
    [model],
  );

  useEffect(() => () => modelMaterial.dispose(), [modelMaterial]);

  if (model) {
    return <primitive object={model} />;
  }

  return (
    <mesh castShadow receiveShadow>
      <boxGeometry args={[1.2, 1.2, 1.2]} />
      <meshPhysicalMaterial
        color={loadFailed ? '#d95555' : '#8da0b2'}
        transparent
        opacity={loadFailed ? 0.55 : 0.28}
        roughness={0.72}
        wireframe
      />
    </mesh>
  );
}
