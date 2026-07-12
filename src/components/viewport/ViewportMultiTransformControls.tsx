import { TransformControls } from '@react-three/drei';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Euler, Group, Matrix4, Quaternion, Vector3 } from 'three';
import type { TransformControls as TransformControlsImpl } from 'three-stdlib';
import { useDesignerStore } from '../../store/designerStore';
import type { ObjectTransform, TransformMode } from '../../store/storeTypes';
import type { SceneObject } from '../../types/scene';

type ViewportMultiTransformControlsProps = {
  objects: SceneObject[];
  transformMode: TransformMode;
};

type DragSnapshot = {
  pivotInverseMatrix: Matrix4;
  objectMatrices: Array<{
    id: string;
    matrix: Matrix4;
  }>;
};

type TransformControlsApi = {
  addEventListener: (
    type: 'dragging-changed',
    listener: (event: { value: boolean }) => void,
  ) => void;
  removeEventListener: (
    type: 'dragging-changed',
    listener: (event: { value: boolean }) => void,
  ) => void;
};

const composeTransformMatrix = (transform: ObjectTransform) =>
  new Matrix4().compose(
    new Vector3(...transform.position),
    new Quaternion().setFromEuler(new Euler(...transform.rotation)),
    new Vector3(...transform.scale),
  );

const matrixToTransform = (matrix: Matrix4): ObjectTransform => {
  const position = new Vector3();
  const quaternion = new Quaternion();
  const scale = new Vector3();
  const rotation = new Euler();

  matrix.decompose(position, quaternion, scale);
  rotation.setFromQuaternion(quaternion);

  return {
    position: [position.x, position.y, position.z],
    rotation: [rotation.x, rotation.y, rotation.z],
    scale: [scale.x, scale.y, scale.z],
  };
};

export function ViewportMultiTransformControls({
  objects,
  transformMode,
}: ViewportMultiTransformControlsProps) {
  const pivotRef = useRef<Group>(null);
  const controlsRef = useRef<TransformControlsImpl | null>(null);
  const dragSnapshotRef = useRef<DragSnapshot | null>(null);
  const draggingRef = useRef(false);
  const [pivotTarget, setPivotTarget] = useState<Group | null>(null);
  const setIsTransforming = useDesignerStore((state) => state.setIsTransforming);
  const updateObjectsTransform = useDesignerStore((state) => state.updateObjectsTransform);

  const handlePivotRef = useCallback((group: Group | null) => {
    pivotRef.current = group;
    setPivotTarget(group);
  }, []);

  const pivotPosition = useMemo(() => {
    const center = objects.reduce(
      (sum, object) => sum.add(new Vector3(...object.position)),
      new Vector3(),
    );

    return center.divideScalar(objects.length || 1);
  }, [objects]);

  useEffect(() => {
    const pivot = pivotRef.current;

    if (!pivot || draggingRef.current) {
      return;
    }

    pivot.position.copy(pivotPosition);
    pivot.rotation.set(0, 0, 0);
    pivot.scale.set(1, 1, 1);
  }, [pivotPosition]);

  const prepareDragSnapshot = () => {
    const pivot = pivotRef.current;

    if (!pivot) {
      return;
    }

    pivot.updateMatrixWorld(true);

    dragSnapshotRef.current = {
      pivotInverseMatrix: pivot.matrixWorld.clone().invert(),
      objectMatrices: objects.map((object) => ({
        id: object.id,
        matrix: composeTransformMatrix(object),
      })),
    };
  };

  const applyDragTransform = () => {
    const pivot = pivotRef.current;
    const snapshot = dragSnapshotRef.current;

    if (!pivot || !snapshot) {
      return;
    }

    pivot.updateMatrixWorld(true);

    const deltaMatrix = pivot.matrixWorld.clone().multiply(snapshot.pivotInverseMatrix);
    const updates = snapshot.objectMatrices.map((item) => ({
      id: item.id,
      transform: matrixToTransform(deltaMatrix.clone().multiply(item.matrix)),
    }));

    updateObjectsTransform(updates);
  };

  const finishDrag = () => {
    applyDragTransform();
    dragSnapshotRef.current = null;
    draggingRef.current = false;
    setIsTransforming(false);
  };

  useEffect(() => {
    const controls = controlsRef.current as unknown as TransformControlsApi | null;

    if (!controls) {
      return;
    }

    const handleDraggingChanged = (event: { value: boolean }) => {
      draggingRef.current = event.value;
      setIsTransforming(event.value);

      if (event.value) {
        prepareDragSnapshot();
      } else {
        finishDrag();
      }
    };

    controls.addEventListener('dragging-changed', handleDraggingChanged);

    return () => {
      controls.removeEventListener('dragging-changed', handleDraggingChanged);
    };
  }, [objects, setIsTransforming]);

  if (objects.length < 2) {
    return null;
  }

  return (
    <>
      <group ref={handlePivotRef} />
      {pivotTarget && (
        <TransformControls
          ref={controlsRef}
          object={pivotTarget}
          mode={transformMode}
          size={1.25}
          onMouseDown={() => {
            draggingRef.current = true;
            setIsTransforming(true);
            prepareDragSnapshot();
          }}
          onMouseUp={finishDrag}
          onObjectChange={applyDragTransform}
        />
      )}
    </>
  );
}
