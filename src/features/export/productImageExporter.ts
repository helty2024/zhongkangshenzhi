import {
  ACESFilmicToneMapping,
  AmbientLight,
  Box3,
  Color,
  DirectionalLight,
  DoubleSide,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  PMREMGenerator,
  Scene,
  Sphere,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
  type Material,
  type Object3D,
  type Texture,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createFaceTexture, loadImageElement } from '../package-texture/createFaceTexture';
import {
  PACKAGE_FACE_IDS,
  type PackageFaceId,
  type PackageFaceImages,
  type PackageFaceTransforms,
  type PackageTextureFitMode,
} from '../package-texture/packageTextureTypes';
import type { LightState, RenderSettings, SceneObject } from '../../types/scene';
import { getMaterialRenderingProps } from '../material/materialRendering';

const EXPORT_SIZE = 2048;
const BASE_PACKAGE_SIZE = {
  width: 1.65,
  height: 2.15,
  depth: 0.72,
};
export type ProductExportBackground = 'white' | 'transparent';

export type ProductImageExportInput = {
  objects: SceneObject[];
  lights: LightState[];
  renderSettings: RenderSettings;
  packageFaceImages: PackageFaceImages;
  packageFaceTransforms: PackageFaceTransforms;
  packageTextureFitMode: PackageTextureFitMode;
  background: ProductExportBackground;
};

export type ProductImageExportResult = {
  blob: Blob;
  filename: string;
};

type PackageFaceTarget = {
  face: PackageFaceId;
  position: [number, number, number];
  rotation: [number, number, number];
  size: [number, number];
};

const packageFaceTargets: PackageFaceTarget[] = [
  {
    face: 'front',
    position: [0, 0, BASE_PACKAGE_SIZE.depth / 2],
    rotation: [0, 0, 0],
    size: [BASE_PACKAGE_SIZE.width, BASE_PACKAGE_SIZE.height],
  },
  {
    face: 'back',
    position: [0, 0, -BASE_PACKAGE_SIZE.depth / 2],
    rotation: [0, Math.PI, 0],
    size: [BASE_PACKAGE_SIZE.width, BASE_PACKAGE_SIZE.height],
  },
  {
    face: 'right',
    position: [BASE_PACKAGE_SIZE.width / 2, 0, 0],
    rotation: [0, Math.PI / 2, 0],
    size: [BASE_PACKAGE_SIZE.depth, BASE_PACKAGE_SIZE.height],
  },
  {
    face: 'left',
    position: [-BASE_PACKAGE_SIZE.width / 2, 0, 0],
    rotation: [0, -Math.PI / 2, 0],
    size: [BASE_PACKAGE_SIZE.depth, BASE_PACKAGE_SIZE.height],
  },
  {
    face: 'top',
    position: [0, BASE_PACKAGE_SIZE.height / 2, 0],
    rotation: [-Math.PI / 2, 0, 0],
    size: [BASE_PACKAGE_SIZE.width, BASE_PACKAGE_SIZE.depth],
  },
  {
    face: 'bottom',
    position: [0, -BASE_PACKAGE_SIZE.height / 2, 0],
    rotation: [Math.PI / 2, 0, 0],
    size: [BASE_PACKAGE_SIZE.width, BASE_PACKAGE_SIZE.depth],
  },
];

const createProductPreviewFilename = () => {
  const now = new Date();
  const date = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('');
  const time = [
    String(now.getHours()).padStart(2, '0'),
    String(now.getMinutes()).padStart(2, '0'),
    String(now.getSeconds()).padStart(2, '0'),
  ].join('');

  return `product-preview-${date}-${time}.png`;
};

const canvasToBlob = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
        return;
      }

      reject(new Error('导出 PNG 失败：浏览器没有生成图片数据。'));
    }, 'image/png');
  });

const createFaceTextures = async (
  faceImages: PackageFaceImages,
  faceTransforms: PackageFaceTransforms,
  fitMode: PackageTextureFitMode,
  backgroundColor: string,
) => {
  const entries = await Promise.all(
    PACKAGE_FACE_IDS.map(async (face) => {
      const imageSource = faceImages[face];
      if (!imageSource) return [face, null] as const;

      const image = await loadImageElement(imageSource.url);
      return [
        face,
        createFaceTexture(image, fitMode, backgroundColor, EXPORT_SIZE, faceTransforms[face]),
      ] as const;
    }),
  );

  return Object.fromEntries(entries) as Record<PackageFaceId, Texture | null>;
};

const createPackageBox = (
  object: SceneObject,
  faceTextures: Record<PackageFaceId, Texture | null>,
) => {
  const group = new Group();

  group.position.set(...object.position);
  group.rotation.set(...object.rotation);
  group.scale.set(...object.scale);

  for (const target of packageFaceTargets) {
    const texture = faceTextures[target.face];
    const material = new MeshPhysicalMaterial({
      ...getMaterialRenderingProps(object.material),
      side: DoubleSide,
    });
    const mesh = new Mesh(new PlaneGeometry(...target.size), material);

    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.position.set(...target.position);
    mesh.rotation.set(...target.rotation);
    group.add(mesh);

    if (texture) {
      const overlayMaterial = new MeshBasicMaterial({
        map: texture,
        transparent: true,
        toneMapped: false,
        depthWrite: false,
        side: DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -4,
      });
      const overlayMesh = new Mesh(new PlaneGeometry(...target.size), overlayMaterial);

      overlayMesh.renderOrder = 2;
      overlayMesh.position.set(0, 0, 0.002);
      mesh.add(overlayMesh);
    }
  }

  return group;
};

const addLights = (scene: Scene, lights: LightState[]) => {
  for (const light of lights) {
    if (light.type === 'ambient') {
      scene.add(new AmbientLight('#ffffff', light.intensity));
      continue;
    }

    if (light.type === 'hemisphere') {
      scene.add(
        new HemisphereLight(light.skyColor, light.groundColor, light.intensity),
      );
      continue;
    }

    if (light.type === 'point') {
      const pointLight = new PointLight(
        light.color,
        light.intensity,
        light.distance,
        light.decay,
      );
      pointLight.position.set(...light.position);
      scene.add(pointLight);
      continue;
    }

    const directionalLight = new DirectionalLight('#ffffff', light.intensity);
    directionalLight.position.set(...light.position);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.set(2048, 2048);
    directionalLight.shadow.camera.near = 0.5;
    directionalLight.shadow.camera.far = 40;
    directionalLight.shadow.camera.left = -12;
    directionalLight.shadow.camera.right = 12;
    directionalLight.shadow.camera.top = 12;
    directionalLight.shadow.camera.bottom = -12;
    scene.add(directionalLight);
  }
};

const fitCameraToObject = (camera: PerspectiveCamera, object: Object3D) => {
  const bounds = new Box3().setFromObject(object);
  if (bounds.isEmpty()) {
    throw new Error('导出失败：产品模型尺寸无效。');
  }

  const center = bounds.getCenter(new Vector3());
  const sphere = bounds.getBoundingSphere(new Sphere());
  const safetyRatio = 0.88;
  const halfFov = (camera.fov * Math.PI) / 360;
  const distance = sphere.radius / (Math.sin(halfFov) * safetyRatio);
  const viewDirection = new Vector3(4.2, 3.2, 5).normalize();

  camera.position.copy(center).add(viewDirection.multiplyScalar(distance));
  camera.near = Math.max(0.01, distance - sphere.radius * 4);
  camera.far = distance + sphere.radius * 4;
  camera.lookAt(center);
  camera.updateProjectionMatrix();
};

const disposeScene = (scene: Scene, textures: Record<PackageFaceId, Texture | null>) => {
  scene.traverse((object) => {
    if (!(object instanceof Mesh)) return;

    object.geometry.dispose();
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    materials.forEach((material: Material) => material.dispose());
  });

  Object.values(textures).forEach((texture) => texture?.dispose());
};

export async function exportProductImage({
  objects,
  lights,
  renderSettings,
  packageFaceImages,
  packageFaceTransforms,
  packageTextureFitMode,
  background,
}: ProductImageExportInput): Promise<ProductImageExportResult> {
  const product = objects.find((object) => object.visible && object.type === 'packageBox');

  if (!product) {
    throw new Error('导出失败：未找到可导出的包装盒对象。');
  }

  const renderer = new WebGLRenderer({
    alpha: background === 'transparent',
    antialias: true,
    preserveDrawingBuffer: true,
  });
  const scene = new Scene();
  const camera = new PerspectiveCamera(45, 1, 0.1, 100);
  let faceTextures = Object.fromEntries(PACKAGE_FACE_IDS.map((face) => [face, null])) as Record<
    PackageFaceId,
    Texture | null
  >;
  let pmremGenerator: PMREMGenerator | null = null;
  let roomEnvironment: RoomEnvironment | null = null;
  let environmentMap: Texture | null = null;

  try {
    faceTextures = await createFaceTextures(
      packageFaceImages,
      packageFaceTransforms,
      packageTextureFitMode,
      product.material.color,
    );

    renderer.setPixelRatio(1);
    renderer.setSize(EXPORT_SIZE, EXPORT_SIZE, false);
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.95;
    renderer.shadowMap.enabled = renderSettings.shadowsEnabled;
    renderer.shadowMap.type = PCFShadowMap;

    if (background === 'transparent') {
      renderer.setClearColor(0x000000, 0);
      scene.background = null;
    } else {
      renderer.setClearColor(new Color('#ffffff'), 1);
      scene.background = new Color('#ffffff');
    }

    const productGroup = createPackageBox(product, faceTextures);
    scene.add(productGroup);
    pmremGenerator = new PMREMGenerator(renderer);
    roomEnvironment = new RoomEnvironment();
    environmentMap = pmremGenerator.fromScene(roomEnvironment, 0.04).texture;
    scene.environment = environmentMap;
    addLights(scene, lights);
    fitCameraToObject(camera, productGroup);
    renderer.render(scene, camera);

    return {
      blob: await canvasToBlob(renderer.domElement),
      filename: createProductPreviewFilename(),
    };
  } finally {
    scene.environment = null;
    environmentMap?.dispose();
    roomEnvironment?.dispose();
    pmremGenerator?.dispose();
    disposeScene(scene, faceTextures);
    renderer.dispose();
    renderer.forceContextLoss();
  }
}
