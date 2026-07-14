export type PackageFaceId = 'front' | 'back' | 'left' | 'right' | 'top' | 'bottom';

export type PackageTextureFitMode = 'contain' | 'cover';

export type PackageFaceTransform = {
  scale: number;
  scaleX: number;
  scaleY: number;
  rotation: number;
};

export type PackageFaceImage = {
  fileName: string;
  url: string;
  width: number;
  height: number;
  aspectRatio: number;
};

export type PackageFaceImages = Record<PackageFaceId, PackageFaceImage | null>;
export type PackageFaceTransforms = Record<PackageFaceId, PackageFaceTransform>;

export const PACKAGE_FACE_IDS: PackageFaceId[] = [
  'front',
  'back',
  'left',
  'right',
  'top',
  'bottom',
];

export const PACKAGE_FACE_LABELS: Record<PackageFaceId, string> = {
  front: '正面',
  back: '背面',
  left: '左侧',
  right: '右侧',
  top: '顶部',
  bottom: '底部',
};

export const createEmptyPackageFaceImages = (): PackageFaceImages => ({
  front: null,
  back: null,
  left: null,
  right: null,
  top: null,
  bottom: null,
});

export const createDefaultPackageFaceTransform = (): PackageFaceTransform => ({
  scale: 1,
  scaleX: 1,
  scaleY: 1,
  rotation: 0,
});

export const createDefaultPackageFaceTransforms = (): PackageFaceTransforms => ({
  front: createDefaultPackageFaceTransform(),
  back: createDefaultPackageFaceTransform(),
  left: createDefaultPackageFaceTransform(),
  right: createDefaultPackageFaceTransform(),
  top: createDefaultPackageFaceTransform(),
  bottom: createDefaultPackageFaceTransform(),
});
