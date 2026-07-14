import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { Vector3 } from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useDesignerStore } from '../../store/designerStore';
import type { CameraViewPreset } from '../../store/storeTypes';

const BASE_PACKAGE_SIZE = new Vector3(1.65, 2.15, 0.72);

type CameraTarget = {
  position: Vector3;
  target: Vector3;
};

const viewDirections: Record<Exclude<CameraViewPreset, 'fit'>, Vector3> = {
  front: new Vector3(0, 0.08, 1),
  left45: new Vector3(-0.78, 0.34, 0.78),
  right45: new Vector3(0.78, 0.34, 0.78),
  topOblique: new Vector3(0.35, 0.92, 0.42),
};

export function ViewportControls() {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const cameraTargetRef = useRef<CameraTarget | null>(null);
  const isTransforming = useDesignerStore((state) => state.isTransforming);
  const objects = useDesignerStore((state) => state.objects);
  const cameraViewRequest = useDesignerStore((state) => state.cameraViewRequest);

  const productBounds = useMemo(() => {
    const product = objects.find((object) => object.visible && object.type === 'packageBox') ?? objects.find((object) => object.visible);
    const center = new Vector3(...(product?.position ?? [0, 0.7, 0]));
    const scale = new Vector3(...(product?.scale ?? [1, 1, 1]));
    const size = BASE_PACKAGE_SIZE.clone().multiply(scale);
    const radius = Math.max(size.x, size.y, size.z, 1) * 0.95;

    return {
      center,
      radius,
    };
  }, [objects]);

  useEffect(() => {
    if (!cameraViewRequest) return;

    const target = productBounds.center.clone();
    const distance = Math.max(productBounds.radius * 3.1, 3.2);
    const direction =
      cameraViewRequest.preset === 'fit'
        ? camera.position.clone().sub(target).normalize()
        : viewDirections[cameraViewRequest.preset].clone().normalize();

    if (direction.lengthSq() < 0.001) {
      direction.set(0.78, 0.42, 0.78).normalize();
    }

    cameraTargetRef.current = {
      position: target.clone().add(direction.multiplyScalar(distance)),
      target,
    };
  }, [camera, cameraViewRequest, productBounds]);

  useFrame(() => {
    const cameraTarget = cameraTargetRef.current;
    const controls = controlsRef.current;

    if (!cameraTarget || !controls) return;

    camera.position.lerp(cameraTarget.position, 0.12);
    controls.target.lerp(cameraTarget.target, 0.12);
    controls.update();

    if (
      camera.position.distanceTo(cameraTarget.position) < 0.015 &&
      controls.target.distanceTo(cameraTarget.target) < 0.015
    ) {
      camera.position.copy(cameraTarget.position);
      controls.target.copy(cameraTarget.target);
      controls.update();
      cameraTargetRef.current = null;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={!isTransforming}
      enableDamping
      dampingFactor={0.08}
      enablePan
      enableRotate
      enableZoom
    />
  );
}
