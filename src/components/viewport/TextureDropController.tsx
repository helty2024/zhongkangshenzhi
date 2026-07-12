import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { Vector2 } from 'three';
import type { Mesh } from 'three';
import { useDesignerStore } from '../../store/designerStore';
import { getSurfacePreviewFromHit } from './surfacePlacement';

type SurfaceUserData = {
  designerSurface?: boolean;
  designerObjectId?: string;
  designerMeshKey?: string;
};

export function TextureDropController() {
  const { camera, gl, raycaster, scene } = useThree();

  useEffect(() => {
    const pointer = new Vector2();

    const getSurfaceHit = (event: PointerEvent) => {
      const rect = gl.domElement.getBoundingClientRect();
      const isInside =
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom;

      if (!isInside) return null;

      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -(((event.clientY - rect.top) / rect.height) * 2 - 1);
      raycaster.setFromCamera(pointer, camera);

      const intersections = raycaster.intersectObjects(scene.children, true);
      const state = useDesignerStore.getState();

      for (const intersection of intersections) {
        const userData = intersection.object.userData as SurfaceUserData;
        const objectId = userData.designerObjectId;
        const meshKey = userData.designerMeshKey;

        if (!userData.designerSurface || !objectId || !meshKey || !intersection.face) {
          continue;
        }

        const sceneObject = state.objects.find((item) => item.id === objectId);
        if (!sceneObject || !sceneObject.visible) continue;

        const preview = getSurfacePreviewFromHit(
          sceneObject,
          intersection.object as Mesh,
          intersection.point,
          intersection.face.normal,
          meshKey,
        );

        if (!preview) continue;

        return {
          objectId,
          preview,
        };
      }

      return null;
    };

    const handlePointerUp = (event: PointerEvent) => {
      const state = useDesignerStore.getState();
      const texture = state.draggedDecalTexture;
      if (!texture) return;

      const hit = getSurfaceHit(event);
      if (!hit) {
        state.stopDraggingDecalTexture();
        return;
      }

      event.preventDefault();
      state.selectObject(hit.objectId);
      state.addObjectDecal(hit.objectId, {
        meshKey: hit.preview.meshKey,
        texture,
        position: hit.preview.position,
        rotation: hit.preview.rotation,
        scale: hit.preview.scale,
        anchor: 'center',
        surfaceCenter: hit.preview.surfaceCenter,
        surfaceSize: hit.preview.surfaceSize,
        surfaceU: hit.preview.surfaceU,
        surfaceV: hit.preview.surfaceV,
      });
      state.stopDraggingDecalTexture();
    };

    window.addEventListener('pointerup', handlePointerUp);
    return () => window.removeEventListener('pointerup', handlePointerUp);
  }, [camera, gl, raycaster, scene]);

  return null;
}
