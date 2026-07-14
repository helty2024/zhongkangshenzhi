import { useEffect, useRef, useState } from 'react';
import type { Texture } from 'three';
import { createFaceTexture, loadImageElement } from './createFaceTexture';
import {
  PACKAGE_FACE_IDS,
  type PackageFaceId,
  type PackageFaceImages,
  type PackageFaceTransforms,
  type PackageTextureFitMode,
} from './packageTextureTypes';

export type PackageFaceTextures = Record<PackageFaceId, Texture | null>;

const createEmptyTextures = (): PackageFaceTextures => ({
  front: null,
  back: null,
  left: null,
  right: null,
  top: null,
  bottom: null,
});

export function usePackageTextures(
  faceImages: PackageFaceImages,
  faceTransforms: PackageFaceTransforms,
  fitMode: PackageTextureFitMode,
  backgroundColor: string,
) {
  const [textures, setTextures] = useState<PackageFaceTextures>(() => createEmptyTextures());
  const texturesRef = useRef(textures);

  useEffect(() => {
    let cancelled = false;
    const nextTextures = createEmptyTextures();

    Promise.all(
      PACKAGE_FACE_IDS.map(async (face) => {
        const faceImage = faceImages[face];
        if (!faceImage) return;

        const image = await loadImageElement(faceImage.url);
        nextTextures[face] = createFaceTexture(
          image,
          fitMode,
          backgroundColor,
          undefined,
          faceTransforms[face],
        );
      }),
    )
      .then(() => {
        if (cancelled) {
          PACKAGE_FACE_IDS.forEach((face) => nextTextures[face]?.dispose());
          return;
        }

        setTextures((previousTextures) => {
          PACKAGE_FACE_IDS.forEach((face) => previousTextures[face]?.dispose());
          texturesRef.current = nextTextures;
          return nextTextures;
        });
      })
      .catch(() => {
        PACKAGE_FACE_IDS.forEach((face) => nextTextures[face]?.dispose());
      });

    return () => {
      cancelled = true;
    };
  }, [backgroundColor, faceImages, faceTransforms, fitMode]);

  useEffect(
    () => () => {
      PACKAGE_FACE_IDS.forEach((face) => texturesRef.current[face]?.dispose());
    },
    [],
  );

  return textures;
}
