import { Edges, TransformControls } from '@react-three/drei';
import { useLoader, useThree, type ThreeEvent } from '@react-three/fiber';
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { DoubleSide, Plane, Raycaster, TextureLoader, Vector2, Vector3 } from 'three';
import type { Texture } from 'three';
import type { Group, Mesh } from 'three';
import type { TransformControls as TransformControlsImpl } from 'three-stdlib';
import { useDesignerStore } from '../../store/designerStore';
import type { ObjectTransform, TransformMode } from '../../store/storeTypes';
import type { SceneObject } from '../../types/scene';
import type {
  PackageFaceId,
  PackageFaceImage,
  PackageFaceTransform,
  PackageTextureFitMode,
} from '../../features/package-texture/packageTextureTypes';
import { usePackageTextures } from '../../features/package-texture/usePackageTextures';
import { getSurfacePreviewFromHit, type SurfacePreview } from './surfacePlacement';
import { ViewportModel } from './ViewportModel';
import { getMaterialRenderingProps } from '../../features/material/materialRendering';

type ViewportObjectProps = {
  object: SceneObject;
  selected: boolean;
  primarySelected: boolean;
  transformMode: TransformMode;
  onSelect: (id: string, additive?: boolean) => void;
};

type SelectableMeshProps = {
  object: SceneObject;
  selected: boolean;
  onSelect: (event: ThreeEvent<PointerEvent>) => void;
  onDoubleClick: (event: ThreeEvent<MouseEvent>) => void;
  onSurfacePointerDown: (event: ThreeEvent<PointerEvent>, meshKey: string) => void;
  onSurfacePointerMove: (event: ThreeEvent<PointerEvent>, meshKey: string) => void;
  onSurfacePointerUp: (event: ThreeEvent<PointerEvent>, meshKey: string) => void;
  onSurfacePointerLeave: () => void;
  surfacePreview: SurfacePreview | null;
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

const clampTextureScale = (value: number) => Math.min(2.5, Math.max(0.2, value));

const normalizeRotation = (value: number) => {
  const normalized = ((((value + 180) % 360) + 360) % 360) - 180;
  return Number(normalized.toFixed(2));
};

const getTransformScaleX = (transform: PackageFaceTransform) => transform.scaleX ?? transform.scale;
const getTransformScaleY = (transform: PackageFaceTransform) => transform.scaleY ?? transform.scale;

const getFittedImageSize = (
  faceSize: [number, number],
  image: PackageFaceImage,
  fitMode: PackageTextureFitMode,
  transform: PackageFaceTransform,
): [number, number] => {
  const imageRatio = image.width / image.height;
  const faceRatio = faceSize[0] / faceSize[1];
  const useWidth = fitMode === 'contain' ? imageRatio >= faceRatio : imageRatio < faceRatio;
  const width = useWidth ? faceSize[0] : faceSize[1] * imageRatio;
  const height = useWidth ? faceSize[0] / imageRatio : faceSize[1];

  return [width * getTransformScaleX(transform), height * getTransformScaleY(transform)];
};

function ObjectMaterial({ object }: { object: SceneObject }) {
  if (object.material.texture) {
    return <TexturedObjectMaterial object={object} />;
  }

  return (
    <meshPhysicalMaterial {...getMaterialRenderingProps(object.material)} />
  );
}

function TexturedObjectMaterial({ object }: { object: SceneObject }) {
  const texture = useLoader(TextureLoader, object.material.texture!.url);

  return (
    <meshPhysicalMaterial
      map={texture}
      {...getMaterialRenderingProps(object.material)}
    />
  );
}

type PackageBoxFaceTarget = BoxSurfaceTarget & {
  face: PackageFaceId;
};

type TextureControlDragState = {
  type: 'scale' | 'rotate';
  handleX: number;
  handleY: number;
  centerX: number;
  centerY: number;
  startWidth: number;
  startHeight: number;
  startScaleX: number;
  startScaleY: number;
  startAngle: number;
  startRotation: number;
  cleanup: () => void;
};

const createPackageBoxFaceTargets = (
  width: number,
  height: number,
  depth: number,
): PackageBoxFaceTarget[] => [
  {
    face: 'front',
    key: 'front',
    position: [0, 0, depth / 2],
    rotation: [0, 0, 0],
    size: [width, height],
  },
  {
    face: 'back',
    key: 'back',
    position: [0, 0, -depth / 2],
    rotation: [0, Math.PI, 0],
    size: [width, height],
  },
  {
    face: 'right',
    key: 'right',
    position: [width / 2, 0, 0],
    rotation: [0, Math.PI / 2, 0],
    size: [depth, height],
  },
  {
    face: 'left',
    key: 'left',
    position: [-width / 2, 0, 0],
    rotation: [0, -Math.PI / 2, 0],
    size: [depth, height],
  },
  {
    face: 'top',
    key: 'top',
    position: [0, height / 2, 0],
    rotation: [-Math.PI / 2, 0, 0],
    size: [width, depth],
  },
  {
    face: 'bottom',
    key: 'bottom',
    position: [0, -height / 2, 0],
    rotation: [Math.PI / 2, 0, 0],
    size: [width, depth],
  },
];

function PackageFaceTextureControls({
  face,
  faceImage,
  faceSize,
  faceTransform,
  fitMode,
  onTextureControlsHover,
  onTextureDragStateChange,
}: {
  face: PackageFaceId;
  faceImage: PackageFaceImage;
  faceSize: [number, number];
  faceTransform: PackageFaceTransform;
  fitMode: PackageTextureFitMode;
  onTextureControlsHover: (face: PackageFaceId) => void;
  onTextureDragStateChange: (face: PackageFaceId, isDragging: boolean) => void;
}) {
  const { camera, gl } = useThree();
  const groupRef = useRef<Group>(null);
  const raycasterRef = useRef(new Raycaster());
  const pointerRef = useRef(new Vector2());
  const dragStateRef = useRef<TextureControlDragState | null>(null);
  const updatePackageFaceTransform = useDesignerStore(
    (state) => state.updatePackageFaceTransform,
  );
  const setIsTransforming = useDesignerStore((state) => state.setIsTransforming);
  const [frameWidth, frameHeight] = getFittedImageSize(
    faceSize,
    faceImage,
    fitMode,
    faceTransform,
  );
  const scaleX = getTransformScaleX(faceTransform);
  const scaleY = getTransformScaleY(faceTransform);
  const rotationRadians = (faceTransform.rotation * Math.PI) / 180;
  const cornerPositions: Array<[number, number]> = [
    [-frameWidth / 2, -frameHeight / 2],
    [frameWidth / 2, -frameHeight / 2],
    [frameWidth / 2, frameHeight / 2],
    [-frameWidth / 2, frameHeight / 2],
  ];

  useEffect(
    () => () => {
      const wasDragging = dragStateRef.current !== null;
      dragStateRef.current?.cleanup();
      dragStateRef.current = null;
      setIsTransforming(false);
      if (wasDragging) {
        onTextureDragStateChange(face, false);
      }
    },
    [face, onTextureDragStateChange, setIsTransforming],
  );

  const getScreenCenter = () => {
    const group = groupRef.current;
    if (!group) return null;

    const rect = gl.domElement.getBoundingClientRect();
    const center = group.getWorldPosition(new Vector3()).project(camera);

    return {
      x: rect.left + ((center.x + 1) / 2) * rect.width,
      y: rect.top + ((1 - center.y) / 2) * rect.height,
    };
  };

  const getPointerLocalPoint = (event: PointerEvent) => {
    const group = groupRef.current;
    if (!group) return null;

    const rect = gl.domElement.getBoundingClientRect();
    pointerRef.current.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    raycasterRef.current.setFromCamera(pointerRef.current, camera);

    const origin = group.getWorldPosition(new Vector3());
    const normal = new Vector3(0, 0, 1).transformDirection(group.matrixWorld);
    const plane = new Plane().setFromNormalAndCoplanarPoint(normal, origin);
    const hit = raycasterRef.current.ray.intersectPlane(plane, new Vector3());

    return hit ? group.worldToLocal(hit) : null;
  };

  const snapLengthToEdge = (length: number, edgeLength: number) => {
    const snapDistance = Math.max(0.035, edgeLength * 0.06);
    return Math.abs(length - edgeLength) <= snapDistance ? edgeLength : length;
  };

  const updateDragFromPointer = (event: PointerEvent) => {
    const dragState = dragStateRef.current;
    if (!dragState) return;

    event.preventDefault();

    if (dragState.type === 'scale') {
      const point = getPointerLocalPoint(event);
      if (!point) return;

      const nextWidth = snapLengthToEdge(Math.abs(point.x) * 2, faceSize[0]);
      const nextHeight = snapLengthToEdge(Math.abs(point.y) * 2, faceSize[1]);
      const baseWidth = dragState.startWidth / dragState.startScaleX;
      const baseHeight = dragState.startHeight / dragState.startScaleY;
      const nextScaleX = clampTextureScale(nextWidth / baseWidth);
      const nextScaleY = clampTextureScale(nextHeight / baseHeight);

      updatePackageFaceTransform(face, {
        scale: Number(((nextScaleX + nextScaleY) / 2).toFixed(3)),
        scaleX: Number(nextScaleX.toFixed(3)),
        scaleY: Number(nextScaleY.toFixed(3)),
      });
      return;
    }

    const angle = Math.atan2(event.clientY - dragState.centerY, event.clientX - dragState.centerX);
    const deltaDegrees = ((angle - dragState.startAngle) * 180) / Math.PI;
    updatePackageFaceTransform(face, {
      rotation: normalizeRotation(dragState.startRotation + deltaDegrees),
    });
  };

  const stopDrag = () => {
    const dragState = dragStateRef.current;
    if (!dragState) return;

    dragState.cleanup();
    dragStateRef.current = null;
    setIsTransforming(false);
    onTextureDragStateChange(face, false);
  };
  const disableFrameRaycast = (mesh: Mesh | null) => {
    if (mesh) {
      mesh.raycast = () => undefined;
    }
  };

  const startDrag = (
    event: ThreeEvent<PointerEvent>,
    type: 'scale' | 'rotate',
    handleX = 0,
    handleY = 0,
  ) => {
    const center = getScreenCenter();
    if (!center) return;

    event.stopPropagation();
    event.nativeEvent.preventDefault();
    onTextureDragStateChange(face, true);
    setIsTransforming(true);

    const startAngle = Math.atan2(
      event.nativeEvent.clientY - center.y,
      event.nativeEvent.clientX - center.x,
    );
    const handlePointerMove = (nativeEvent: PointerEvent) => updateDragFromPointer(nativeEvent);
    const handlePointerUp = () => stopDrag();

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp, { once: true });
    window.addEventListener('pointercancel', handlePointerUp, { once: true });

    dragStateRef.current = {
      type,
      handleX,
      handleY,
      centerX: center.x,
      centerY: center.y,
      startWidth: frameWidth,
      startHeight: frameHeight,
      startScaleX: scaleX,
      startScaleY: scaleY,
      startAngle,
      startRotation: faceTransform.rotation,
      cleanup: () => {
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerup', handlePointerUp);
        window.removeEventListener('pointercancel', handlePointerUp);
      },
    };
  };

  const updateDrag = (event: ThreeEvent<PointerEvent>) => {
    if (!dragStateRef.current) return;

    event.stopPropagation();
    event.nativeEvent.preventDefault();
    updateDragFromPointer(event.nativeEvent);
  };

  const endDrag = (event: ThreeEvent<PointerEvent>) => {
    if (!dragStateRef.current) return;

    event.stopPropagation();
    stopDrag();
  };

  return (
    <group
      ref={groupRef}
      position={[0, 0, 0.008]}
      rotation={[0, 0, rotationRadians]}
      renderOrder={5}
      onPointerMove={() => onTextureControlsHover(face)}
    >
      <mesh position={[0, 0.1, -0.002]}>
        <planeGeometry args={[frameWidth + 0.24, frameHeight + 0.4]} />
        <meshBasicMaterial
          transparent
          opacity={0}
          depthWrite={false}
          side={DoubleSide}
          toneMapped={false}
        />
      </mesh>
      <mesh ref={disableFrameRaycast} position={[0, frameHeight / 2, 0]}>
        <planeGeometry args={[frameWidth + 0.04, 0.012]} />
        <meshBasicMaterial color="#ffd24a" depthTest={false} toneMapped={false} />
      </mesh>
      <mesh ref={disableFrameRaycast} position={[0, -frameHeight / 2, 0]}>
        <planeGeometry args={[frameWidth + 0.04, 0.012]} />
        <meshBasicMaterial color="#ffd24a" depthTest={false} toneMapped={false} />
      </mesh>
      <mesh ref={disableFrameRaycast} position={[-frameWidth / 2, 0, 0]}>
        <planeGeometry args={[0.012, frameHeight + 0.04]} />
        <meshBasicMaterial color="#ffd24a" depthTest={false} toneMapped={false} />
      </mesh>
      <mesh ref={disableFrameRaycast} position={[frameWidth / 2, 0, 0]}>
        <planeGeometry args={[0.012, frameHeight + 0.04]} />
        <meshBasicMaterial color="#ffd24a" depthTest={false} toneMapped={false} />
      </mesh>

      {cornerPositions.map(([x, y], index) => (
        <mesh
          key={`texture-scale-${index}`}
          position={[x, y, 0.004]}
          onPointerDown={(event) => startDrag(event, 'scale', Math.sign(x), Math.sign(y))}
          onPointerMove={updateDrag}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          <planeGeometry args={[0.18, 0.18]} />
          <meshBasicMaterial color="#ffffff" depthTest={false} toneMapped={false} />
        </mesh>
      ))}

      <mesh
        position={[0, frameHeight / 2 + 0.18, 0.004]}
        onPointerDown={(event) => startDrag(event, 'rotate')}
        onPointerMove={updateDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <circleGeometry args={[0.1, 32]} />
        <meshBasicMaterial color="#2f80ed" depthTest={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

function PackageBoxFace({
  object,
  target,
  faceImage,
  faceTransform,
  packageTextureFitMode,
  texture,
  hoveredFace,
  draggingFace,
  onHoverFace,
  onLeaveFace,
  onTextureDragStateChange,
  surfacePreview,
  onSurfacePointerDown,
  onSurfacePointerMove,
  onSurfacePointerUp,
  onSurfacePointerLeave,
}: {
  object: SceneObject;
  target: PackageBoxFaceTarget;
  faceImage: PackageFaceImage | null;
  faceTransform: PackageFaceTransform;
  packageTextureFitMode: PackageTextureFitMode;
  texture: Texture | null;
  hoveredFace: PackageFaceId | null;
  draggingFace: PackageFaceId | null;
  onHoverFace: (face: PackageFaceId) => void;
  onLeaveFace: (face: PackageFaceId) => void;
  onTextureDragStateChange: (face: PackageFaceId, isDragging: boolean) => void;
  surfacePreview: SurfacePreview | null;
  onSurfacePointerDown: (event: ThreeEvent<PointerEvent>, meshKey: string) => void;
  onSurfacePointerMove: (event: ThreeEvent<PointerEvent>, meshKey: string) => void;
  onSurfacePointerUp: (event: ThreeEvent<PointerEvent>, meshKey: string) => void;
  onSurfacePointerLeave: () => void;
}) {
  return (
    <mesh
      castShadow
      receiveShadow
      position={target.position}
      rotation={target.rotation}
      userData={{
        designerSurface: true,
        designerObjectId: object.id,
        designerMeshKey: target.key,
      }}
      onPointerDown={(event) => {
        onSurfacePointerDown(event, target.key);
      }}
      onPointerMove={(event) => {
        if (texture) {
          onHoverFace(target.face);
        }
        onSurfacePointerMove(event, target.key);
      }}
      onPointerUp={(event) => onSurfacePointerUp(event, target.key)}
      onPointerLeave={() => {
        if (texture) {
          onLeaveFace(target.face);
        }
        onSurfacePointerLeave();
      }}
    >
      <planeGeometry args={target.size} />
      <meshPhysicalMaterial
        {...getMaterialRenderingProps(object.material)}
        side={DoubleSide}
      />
      {texture && (
        <mesh position={[0, 0, 0.002]} renderOrder={2}>
          <planeGeometry args={target.size} />
          <meshBasicMaterial
            map={texture}
            transparent
            toneMapped={false}
            depthWrite={false}
            side={DoubleSide}
            polygonOffset
            polygonOffsetFactor={-4}
          />
        </mesh>
      )}
      {texture &&
        faceImage &&
        (hoveredFace === target.face || draggingFace === target.face) && (
        <PackageFaceTextureControls
          face={target.face}
          faceImage={faceImage}
          faceSize={target.size}
          faceTransform={faceTransform}
          fitMode={packageTextureFitMode}
          onTextureControlsHover={onHoverFace}
          onTextureDragStateChange={onTextureDragStateChange}
        />
      )}
      <ObjectDecals object={object} meshKey={target.key} />
      <SurfaceHighlight meshKey={target.key} preview={surfacePreview} />
    </mesh>
  );
}

function PackageBoxMesh({
  object,
  selected,
  surfacePreview,
  onSurfacePointerDown,
  onSurfacePointerMove,
  onSurfacePointerUp,
  onSurfacePointerLeave,
}: {
  object: SceneObject;
  selected: boolean;
  surfacePreview: SurfacePreview | null;
  onSurfacePointerDown: (event: ThreeEvent<PointerEvent>, meshKey: string) => void;
  onSurfacePointerMove: (event: ThreeEvent<PointerEvent>, meshKey: string) => void;
  onSurfacePointerUp: (event: ThreeEvent<PointerEvent>, meshKey: string) => void;
  onSurfacePointerLeave: () => void;
}) {
  const gl = useThree((state) => state.gl);
  const [hoveredTextureFace, setHoveredTextureFace] = useState<PackageFaceId | null>(null);
  const [draggingTextureFace, setDraggingTextureFace] = useState<PackageFaceId | null>(null);
  const hoverClearTimerRef = useRef<number | null>(null);
  const packageFaceImages = useDesignerStore((state) => state.packageFaceImages);
  const packageFaceTransforms = useDesignerStore((state) => state.packageFaceTransforms);
  const packageTextureFitMode = useDesignerStore((state) => state.packageTextureFitMode);
  const textures = usePackageTextures(
    packageFaceImages,
    packageFaceTransforms,
    packageTextureFitMode,
    object.material.color,
  );
  const faces = createPackageBoxFaceTargets(1.65, 2.15, 0.72);

  const showTextureFace = useCallback((face: PackageFaceId) => {
    if (hoverClearTimerRef.current !== null) {
      window.clearTimeout(hoverClearTimerRef.current);
      hoverClearTimerRef.current = null;
    }
    setHoveredTextureFace(face);
  }, []);

  const scheduleHideTextureFace = useCallback((face: PackageFaceId) => {
    if (hoverClearTimerRef.current !== null) {
      window.clearTimeout(hoverClearTimerRef.current);
    }
    hoverClearTimerRef.current = window.setTimeout(() => {
      setHoveredTextureFace((currentFace) => (currentFace === face ? null : currentFace));
      hoverClearTimerRef.current = null;
    }, 90);
  }, []);

  const clearTextureHover = useCallback(() => {
    if (hoverClearTimerRef.current !== null) {
      window.clearTimeout(hoverClearTimerRef.current);
      hoverClearTimerRef.current = null;
    }
    setHoveredTextureFace(null);
  }, []);

  const handleTextureDragStateChange = useCallback(
    (face: PackageFaceId, isDragging: boolean) => {
      setDraggingTextureFace(isDragging ? face : null);
    },
    [],
  );

  useEffect(
    () => {
      const canvas = gl.domElement;
      const handleWindowPointerMove = (event: PointerEvent) => {
        const bounds = canvas.getBoundingClientRect();
        const pointerOutsideCanvas =
          event.clientX < bounds.left ||
          event.clientX > bounds.right ||
          event.clientY < bounds.top ||
          event.clientY > bounds.bottom;

        if (pointerOutsideCanvas) {
          clearTextureHover();
        }
      };

      canvas.addEventListener('pointerleave', clearTextureHover);
      window.addEventListener('pointermove', handleWindowPointerMove);

      return () => {
        canvas.removeEventListener('pointerleave', clearTextureHover);
        window.removeEventListener('pointermove', handleWindowPointerMove);
        if (hoverClearTimerRef.current !== null) {
          window.clearTimeout(hoverClearTimerRef.current);
        }
      };
    },
    [clearTextureHover, gl],
  );

  return (
    <group>
      {faces.map((target) => (
        <PackageBoxFace
          key={target.face}
          object={object}
          target={target}
          faceImage={packageFaceImages[target.face]}
          faceTransform={packageFaceTransforms[target.face]}
          packageTextureFitMode={packageTextureFitMode}
          texture={textures[target.face]}
          hoveredFace={hoveredTextureFace}
          draggingFace={draggingTextureFace}
          onHoverFace={showTextureFace}
          onLeaveFace={scheduleHideTextureFace}
          onTextureDragStateChange={handleTextureDragStateChange}
          surfacePreview={surfacePreview}
          onSurfacePointerDown={onSurfacePointerDown}
          onSurfacePointerMove={onSurfacePointerMove}
          onSurfacePointerUp={onSurfacePointerUp}
          onSurfacePointerLeave={onSurfacePointerLeave}
        />
      ))}
    </group>
  );
}

function ObjectDecal({ decal }: { decal: NonNullable<SceneObject['decals']>[number] }) {
  const texture = useLoader(TextureLoader, decal.texture.url);
  const selectDecal = useDesignerStore((state) => state.selectDecal);

  return (
    <mesh
      position={decal.position}
      rotation={decal.rotation}
      onPointerDown={(event) => {
        event.stopPropagation();
        selectDecal(decal.id);
      }}
    >
      <planeGeometry args={[decal.scale[0], decal.scale[1]]} />
      <meshBasicMaterial
        map={texture}
        transparent
        side={DoubleSide}
        polygonOffset
        polygonOffsetFactor={-10}
        depthTest
      />
    </mesh>
  );
}

function ObjectDecals({ object, meshKey }: { object: SceneObject; meshKey: string }) {
  return (
    <>
      {(object.decals ?? [])
        .filter((decal) => decal.meshKey === meshKey)
        .map((decal) => (
          <ObjectDecal key={decal.id} decal={decal} />
        ))}
    </>
  );
}

function SurfaceHighlight({
  meshKey,
  preview,
}: {
  meshKey: string;
  preview: SurfacePreview | null;
}) {
  if (!preview || preview.meshKey !== meshKey) return null;

  return (
    <mesh position={preview.position} rotation={preview.rotation}>
      <planeGeometry args={[preview.scale[0], preview.scale[1]]} />
      <meshBasicMaterial
        color="#ffd45a"
        transparent
        opacity={0.34}
        side={DoubleSide}
        depthTest={false}
      />
    </mesh>
  );
}

type BoxSurfaceTarget = {
  key: string;
  position: [number, number, number];
  rotation: [number, number, number];
  size: [number, number];
};

const createBoxSurfaceTargets = (
  width: number,
  height: number,
  depth: number,
  prefix = 'surface',
): BoxSurfaceTarget[] => {
  const offset = 0.001;

  return [
    {
      key: `${prefix}-front`,
      position: [0, 0, depth / 2 + offset],
      rotation: [0, 0, 0],
      size: [width, height],
    },
    {
      key: `${prefix}-back`,
      position: [0, 0, -depth / 2 - offset],
      rotation: [0, Math.PI, 0],
      size: [width, height],
    },
    {
      key: `${prefix}-right`,
      position: [width / 2 + offset, 0, 0],
      rotation: [0, Math.PI / 2, 0],
      size: [depth, height],
    },
    {
      key: `${prefix}-left`,
      position: [-width / 2 - offset, 0, 0],
      rotation: [0, -Math.PI / 2, 0],
      size: [depth, height],
    },
    {
      key: `${prefix}-top`,
      position: [0, height / 2 + offset, 0],
      rotation: [-Math.PI / 2, 0, 0],
      size: [width, depth],
    },
    {
      key: `${prefix}-bottom`,
      position: [0, -height / 2 - offset, 0],
      rotation: [Math.PI / 2, 0, 0],
      size: [width, depth],
    },
  ];
};

function SurfaceTarget({
  object,
  target,
  surfacePreview,
  onSurfacePointerDown,
  onSurfacePointerMove,
  onSurfacePointerUp,
  onSurfacePointerLeave,
}: {
  object: SceneObject;
  target: BoxSurfaceTarget;
  surfacePreview: SurfacePreview | null;
  onSurfacePointerDown: (event: ThreeEvent<PointerEvent>, meshKey: string) => void;
  onSurfacePointerMove: (event: ThreeEvent<PointerEvent>, meshKey: string) => void;
  onSurfacePointerUp: (event: ThreeEvent<PointerEvent>, meshKey: string) => void;
  onSurfacePointerLeave: () => void;
}) {
  return (
    <mesh
      position={target.position}
      rotation={target.rotation}
      userData={{
        designerSurface: true,
        designerObjectId: object.id,
        designerMeshKey: target.key,
      }}
      onPointerDown={(event) => onSurfacePointerDown(event, target.key)}
      onPointerMove={(event) => onSurfacePointerMove(event, target.key)}
      onPointerUp={(event) => onSurfacePointerUp(event, target.key)}
      onPointerLeave={onSurfacePointerLeave}
    >
      <planeGeometry args={target.size} />
      <meshBasicMaterial transparent opacity={0} side={DoubleSide} depthWrite={false} />
      <ObjectDecals object={object} meshKey={target.key} />
      <SurfaceHighlight meshKey={target.key} preview={surfacePreview} />
    </mesh>
  );
}

function ProductMesh({
  object,
  selected,
  onSelect,
  onDoubleClick,
  onSurfacePointerDown,
  onSurfacePointerMove,
  onSurfacePointerUp,
  onSurfacePointerLeave,
  surfacePreview,
}: SelectableMeshProps) {
  const material = <ObjectMaterial object={object} />;
  const eventProps = (meshKey: string) => ({
    onPointerDown: (event: ThreeEvent<PointerEvent>) => onSurfacePointerDown(event, meshKey),
    onPointerMove: (event: ThreeEvent<PointerEvent>) => onSurfacePointerMove(event, meshKey),
    onPointerUp: (event: ThreeEvent<PointerEvent>) => onSurfacePointerUp(event, meshKey),
    onPointerLeave: onSurfacePointerLeave,
    onDoubleClick,
  });

  if (object.type === 'packageBox') {
    return (
      <PackageBoxMesh
        object={object}
        selected={selected}
        surfacePreview={surfacePreview}
        onSurfacePointerDown={onSurfacePointerDown}
        onSurfacePointerMove={onSurfacePointerMove}
        onSurfacePointerUp={onSurfacePointerUp}
        onSurfacePointerLeave={onSurfacePointerLeave}
      />
    );
  }

  if (object.type === 'giftBox') {
    const surfaces = createBoxSurfaceTargets(1.65, 1.25, 1.65);

    return (
      <group>
        <mesh castShadow receiveShadow {...eventProps('main')}>
          <boxGeometry args={[1.65, 1.25, 1.65]} />
          {material}
          <ObjectDecals object={object} meshKey="main" />
          <SurfaceHighlight meshKey="main" preview={surfacePreview} />
          {selected && <Edges color="#ffffff" scale={1.02} />}
        </mesh>
        <mesh castShadow receiveShadow position={[0, 0.02, 0]} {...eventProps('ribbon-a')}>
          <boxGeometry args={[0.16, 1.34, 1.72]} />
          <meshStandardMaterial color="#f6d365" roughness={0.35} metalness={0.08} />
          <ObjectDecals object={object} meshKey="ribbon-a" />
          <SurfaceHighlight meshKey="ribbon-a" preview={surfacePreview} />
        </mesh>
        <mesh castShadow receiveShadow position={[0, 0.03, 0]} {...eventProps('ribbon-b')}>
          <boxGeometry args={[1.72, 1.34, 0.16]} />
          <meshStandardMaterial color="#f6d365" roughness={0.35} metalness={0.08} />
          <ObjectDecals object={object} meshKey="ribbon-b" />
          <SurfaceHighlight meshKey="ribbon-b" preview={surfacePreview} />
        </mesh>
        <mesh castShadow receiveShadow position={[0, 0.72, 0]} {...eventProps('lid')}>
          <boxGeometry args={[1.78, 0.16, 1.78]} />
          <meshStandardMaterial color="#f8e08e" roughness={0.32} metalness={0.08} />
          <ObjectDecals object={object} meshKey="lid" />
          <SurfaceHighlight meshKey="lid" preview={surfacePreview} />
        </mesh>
        {surfaces.map((target) => (
          <SurfaceTarget
            key={target.key}
            object={object}
            target={target}
            surfacePreview={surfacePreview}
            onSurfacePointerDown={onSurfacePointerDown}
            onSurfacePointerMove={onSurfacePointerMove}
            onSurfacePointerUp={onSurfacePointerUp}
            onSurfacePointerLeave={onSurfacePointerLeave}
          />
        ))}
      </group>
    );
  }

  return (
    <group>
      <mesh castShadow receiveShadow position={[0, -0.15, 0]} {...eventProps('body')}>
        <cylinderGeometry args={[0.46, 0.52, 1.55, 48]} />
        {material}
        <ObjectDecals object={object} meshKey="body" />
        <SurfaceHighlight meshKey="body" preview={surfacePreview} />
      </mesh>
      <mesh castShadow receiveShadow position={[0, 0.78, 0]} {...eventProps('neck')}>
        <cylinderGeometry args={[0.2, 0.26, 0.62, 40]} />
        {material}
        <ObjectDecals object={object} meshKey="neck" />
        <SurfaceHighlight meshKey="neck" preview={surfacePreview} />
      </mesh>
      <mesh castShadow receiveShadow position={[0, 1.13, 0]} {...eventProps('cap')}>
        <cylinderGeometry args={[0.23, 0.23, 0.16, 40]} />
        <meshStandardMaterial color="#263241" roughness={0.28} metalness={0.18} />
        <ObjectDecals object={object} meshKey="cap" />
        <SurfaceHighlight meshKey="cap" preview={surfacePreview} />
        {selected && <Edges color="#ffffff" scale={1.04} />}
      </mesh>
    </group>
  );
}

function SelectablePrimitiveMesh({
  object,
  selected,
  onSelect,
  onDoubleClick,
  onSurfacePointerDown,
  onSurfacePointerMove,
  onSurfacePointerUp,
  onSurfacePointerLeave,
  surfacePreview,
}: SelectableMeshProps) {
  if (object.type === 'cube') {
    const surfaces = createBoxSurfaceTargets(1.3, 1.3, 1.3);

    return (
      <group>
        <mesh
          castShadow
          receiveShadow
          onPointerDown={(event) => onSurfacePointerDown(event, 'main')}
          onPointerMove={(event) => onSurfacePointerMove(event, 'main')}
          onPointerUp={(event) => onSurfacePointerUp(event, 'main')}
          onPointerLeave={onSurfacePointerLeave}
          onDoubleClick={onDoubleClick}
        >
          <boxGeometry args={[1.3, 1.3, 1.3]} />
          <ObjectMaterial object={object} />
          <ObjectDecals object={object} meshKey="main" />
          <SurfaceHighlight meshKey="main" preview={surfacePreview} />
          {selected && <Edges color="#ffffff" scale={1.03} />}
        </mesh>
        {surfaces.map((target) => (
          <SurfaceTarget
            key={target.key}
            object={object}
            target={target}
            surfacePreview={surfacePreview}
            onSurfacePointerDown={onSurfacePointerDown}
            onSurfacePointerMove={onSurfacePointerMove}
            onSurfacePointerUp={onSurfacePointerUp}
            onSurfacePointerLeave={onSurfacePointerLeave}
          />
        ))}
      </group>
    );
  }

  return (
    <mesh
      castShadow
      receiveShadow
      userData={{
        designerSurface: true,
        designerObjectId: object.id,
        designerMeshKey: 'main',
      }}
      onPointerDown={(event) => onSurfacePointerDown(event, 'main')}
      onPointerMove={(event) => onSurfacePointerMove(event, 'main')}
      onPointerUp={(event) => onSurfacePointerUp(event, 'main')}
      onPointerLeave={onSurfacePointerLeave}
      onDoubleClick={onDoubleClick}
    >
      {object.type === 'sphere' && <sphereGeometry args={[0.78, 32, 24]} />}
      {object.type === 'cylinder' && <cylinderGeometry args={[0.72, 0.72, 1.45, 32]} />}
      <ObjectMaterial object={object} />
      <ObjectDecals object={object} meshKey="main" />
      <SurfaceHighlight meshKey="main" preview={surfacePreview} />
      {selected && <Edges color="#ffffff" scale={1.03} />}
    </mesh>
  );
}

export function ViewportObject({
  object,
  selected,
  primarySelected,
  transformMode,
  onSelect,
}: ViewportObjectProps) {
  const groupRef = useRef<Group>(null);
  const [transformTarget, setTransformTarget] = useState<Group | null>(null);
  const transformControlsRef = useRef<TransformControlsImpl | null>(null);
  const setIsTransforming = useDesignerStore((state) => state.setIsTransforming);
  const previewObjectTransform = useDesignerStore((state) => state.previewObjectTransform);
  const commitObjectTransform = useDesignerStore((state) => state.commitObjectTransform);
  const openColorPicker = useDesignerStore((state) => state.openColorPicker);
  const stagedDecalTexture = useDesignerStore((state) => state.stagedDecalTexture);
  const addObjectDecal = useDesignerStore((state) => state.addObjectDecal);
  const stopDraggingDecalTexture = useDesignerStore((state) => state.stopDraggingDecalTexture);
  const isTexturePlacementModeRef = useRef(false);
  const [surfacePreview, setSurfacePreview] = useState<SurfacePreview | null>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === 't') {
        isTexturePlacementModeRef.current = true;
      }
    };
    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === 't') {
        isTexturePlacementModeRef.current = false;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  const handlePointerDown = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    const nativeEvent = event.nativeEvent;
    onSelect(object.id, nativeEvent.ctrlKey || nativeEvent.metaKey || nativeEvent.shiftKey);
  };

  const handleDoubleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    openColorPicker(object.id, event.nativeEvent.clientX, event.nativeEvent.clientY);
  };

  const getSurfacePreview = (
    event: ThreeEvent<PointerEvent>,
    meshKey: string,
  ): SurfacePreview | null => {
    const face = event.face;
    if (!face) return null;

    return getSurfacePreviewFromHit(object, event.object as Mesh, event.point, face.normal, meshKey);
  };

  const placeDecal = (event: ThreeEvent<PointerEvent>, meshKey: string, texture = stagedDecalTexture) => {
    const preview = getSurfacePreview(event, meshKey);
    if (!texture || !preview) return false;

    event.stopPropagation();
    event.nativeEvent.preventDefault();
    onSelect(object.id);
    addObjectDecal(object.id, {
      meshKey,
      texture,
      position: preview.position,
      rotation: preview.rotation,
      scale: preview.scale,
      anchor: 'center',
      surfaceCenter: preview.surfaceCenter,
      surfaceSize: preview.surfaceSize,
      surfaceU: preview.surfaceU,
      surfaceV: preview.surfaceV,
    });
    setSurfacePreview(null);
    return true;
  };

  const handleSurfacePointerDown = (event: ThreeEvent<PointerEvent>, meshKey: string) => {
    const shouldPlaceDecal =
      Boolean(stagedDecalTexture) && (event.nativeEvent.button === 2 || isTexturePlacementModeRef.current);

    if (shouldPlaceDecal && placeDecal(event, meshKey)) return;
    handlePointerDown(event);
  };

  const handleSurfacePointerMove = (event: ThreeEvent<PointerEvent>, meshKey: string) => {
    const activeTexture = useDesignerStore.getState().draggedDecalTexture;
    if (!activeTexture) return;

    const preview = getSurfacePreview(event, meshKey);
    if (preview) {
      event.stopPropagation();
      setSurfacePreview(preview);
    }
  };

  const handleSurfacePointerUp = (event: ThreeEvent<PointerEvent>, meshKey: string) => {
    const activeTexture = useDesignerStore.getState().draggedDecalTexture;
    if (!activeTexture) return;

    placeDecal(event, meshKey, activeTexture);
    stopDraggingDecalTexture();
  };

  const handleSurfacePointerLeave = () => {
    setSurfacePreview(null);
  };

  const handleGroupRef = useCallback((group: Group | null) => {
    if (groupRef.current !== group) {
      groupRef.current = group;
      setTransformTarget(group);
    }
  }, []);

  const getGroupTransform = (): ObjectTransform | null => {
    const group = groupRef.current;

    if (!group) {
      return null;
    }

    return {
      position: [group.position.x, group.position.y, group.position.z],
      rotation: [group.rotation.x, group.rotation.y, group.rotation.z],
      scale: [group.scale.x, group.scale.y, group.scale.z],
    };
  };

  const previewTransform = () => {
    const transform = getGroupTransform();

    if (transform) {
      previewObjectTransform(object.id, transform);
    }
  };

  const commitTransform = () => {
    const transform = getGroupTransform();

    if (transform) {
      commitObjectTransform(object.id, transform);
    } else {
      setIsTransforming(false);
    }
  };

  useEffect(() => {
    const controls = transformControlsRef.current as unknown as TransformControlsApi | null;

    if (!primarySelected || !controls) {
      return;
    }

    const handleDraggingChanged = (event: { value: boolean }) => {
      setIsTransforming(event.value);

      if (!event.value) {
        commitTransform();
      }
    };

    controls.addEventListener('dragging-changed', handleDraggingChanged);

    return () => {
      controls.removeEventListener('dragging-changed', handleDraggingChanged);
    };
  }, [primarySelected, setIsTransforming]);

  const isModelObject = object.type === 'model' || object.type === 'customModel';
  const objectContent = (
    <group
      ref={handleGroupRef}
      position={object.position}
      rotation={object.rotation}
      scale={object.scale}
      onPointerDown={isModelObject ? handlePointerDown : undefined}
      onDoubleClick={isModelObject ? handleDoubleClick : undefined}
    >
      {(object.type === 'cube' || object.type === 'sphere' || object.type === 'cylinder') && (
        <SelectablePrimitiveMesh
          object={object}
          selected={selected}
          onSelect={handlePointerDown}
          onDoubleClick={handleDoubleClick}
          onSurfacePointerDown={handleSurfacePointerDown}
          onSurfacePointerMove={handleSurfacePointerMove}
          onSurfacePointerUp={handleSurfacePointerUp}
          onSurfacePointerLeave={handleSurfacePointerLeave}
          surfacePreview={surfacePreview}
        />
      )}

      {(object.type === 'packageBox' || object.type === 'giftBox' || object.type === 'bottle') && (
        <ProductMesh
          object={object}
          selected={selected}
          onSelect={handlePointerDown}
          onDoubleClick={handleDoubleClick}
          onSurfacePointerDown={handleSurfacePointerDown}
          onSurfacePointerMove={handleSurfacePointerMove}
          onSurfacePointerUp={handleSurfacePointerUp}
          onSurfacePointerLeave={handleSurfacePointerLeave}
          surfacePreview={surfacePreview}
        />
      )}

      {isModelObject && object.source && (
        <ViewportModel
          objectId={object.id}
          objectName={object.name}
          source={object.source}
          material={object.material}
        />
      )}
    </group>
  );

  return (
    <Fragment>
      {objectContent}
      {primarySelected && transformTarget && (
        <TransformControls
          ref={transformControlsRef}
          object={transformTarget}
          mode={transformMode}
          size={1.15}
          onMouseDown={() => setIsTransforming(true)}
          onMouseUp={commitTransform}
          onObjectChange={previewTransform}
        />
      )}
    </Fragment>
  );
}
