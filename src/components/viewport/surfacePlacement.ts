import { Euler, Matrix4, Vector3 } from 'three';
import type { Mesh } from 'three';
import type { SceneObject } from '../../types/scene';

export type SurfacePreview = {
  meshKey: string;
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
  surfaceCenter: [number, number, number];
  surfaceSize: [number, number];
  surfaceU: [number, number, number];
  surfaceV: [number, number, number];
};

const toTuple = (vector: Vector3): [number, number, number] => [vector.x, vector.y, vector.z];

const createSurfaceRotation = (u: Vector3, v: Vector3, normal: Vector3) =>
  new Euler().setFromRotationMatrix(new Matrix4().makeBasis(u, v, normal));

export function getSurfacePreviewFromHit(
  object: SceneObject,
  mesh: Mesh,
  worldPoint: Vector3,
  faceNormal: Vector3,
  meshKey: string,
): SurfacePreview | null {
  const geometry = mesh.geometry;
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  if (!box) return null;

  const size = new Vector3();
  const center = new Vector3();
  box.getSize(size);
  box.getCenter(center);

  const localPoint = mesh.worldToLocal(worldPoint.clone());
  const localNormal = faceNormal.clone().normalize();
  let normal = localNormal;
  let u = new Vector3(1, 0, 0);
  let v = new Vector3(0, 1, 0);
  let surfaceSize: [number, number] = [size.x, size.y];
  const surfaceCenter = center.clone();

  const isCylindricalSide =
    (object.type === 'bottle' || object.type === 'cylinder') && Math.abs(localNormal.y) < 0.65;

  if (isCylindricalSide) {
    normal = new Vector3(localPoint.x, 0, localPoint.z).normalize();
    if (normal.lengthSq() < 0.001) normal = new Vector3(0, 0, 1);
    u = new Vector3(-normal.z, 0, normal.x).normalize();
    v = new Vector3(0, 1, 0);
    const radius = Math.max(size.x, size.z) / 2;
    surfaceCenter.set(normal.x * radius, center.y, normal.z * radius);
    surfaceSize = [Math.max(size.x, size.z) * 1.2, size.y * 0.92];
  } else {
    const ax = Math.abs(localNormal.x);
    const ay = Math.abs(localNormal.y);
    const az = Math.abs(localNormal.z);

    if (ax >= ay && ax >= az) {
      const sign = Math.sign(localNormal.x) || 1;
      normal = new Vector3(sign, 0, 0);
      u = new Vector3(0, 0, -sign);
      v = new Vector3(0, 1, 0);
      surfaceCenter.x = sign > 0 ? box.max.x : box.min.x;
      surfaceSize = [size.z, size.y];
    } else if (ay >= ax && ay >= az) {
      const sign = Math.sign(localNormal.y) || 1;
      normal = new Vector3(0, sign, 0);
      u = new Vector3(1, 0, 0);
      v = new Vector3(0, 0, -sign);
      surfaceCenter.y = sign > 0 ? box.max.y : box.min.y;
      surfaceSize = [size.x, size.z];
    } else {
      const sign = Math.sign(localNormal.z) || 1;
      normal = new Vector3(0, 0, sign);
      u = new Vector3(sign, 0, 0);
      v = new Vector3(0, 1, 0);
      surfaceCenter.z = sign > 0 ? box.max.z : box.min.z;
      surfaceSize = [size.x, size.y];
    }
  }

  const position = surfaceCenter.clone().add(normal.clone().multiplyScalar(0.0005));
  const rotation = createSurfaceRotation(u, v, normal);

  return {
    meshKey,
    position: toTuple(position),
    rotation: [rotation.x, rotation.y, rotation.z],
    scale: [surfaceSize[0], surfaceSize[1], 1],
    surfaceCenter: toTuple(position),
    surfaceSize,
    surfaceU: toTuple(u),
    surfaceV: toTuple(v),
  };
}
