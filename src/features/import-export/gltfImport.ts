import type { ModelSource, SceneObject } from '../../types/scene';
import { createId } from '../../utils/ids';

const supportedModelExtension = /\.(glb|gltf)$/i;

export function assertSupportedModelFile(file: File) {
  if (!supportedModelExtension.test(file.name)) {
    throw new Error('只支持导入 GLB 或 GLTF 模型文件。');
  }
}

export function createModelSource(file: File): ModelSource {
  assertSupportedModelFile(file);

  return {
    kind: 'local-file',
    fileName: file.name,
    fileType: file.type || 'model/gltf-binary',
    size: file.size,
    lastModified: file.lastModified,
    url: URL.createObjectURL(file),
  };
}

export function createModelObject(file: File): SceneObject {
  const source = createModelSource(file);
  const name = file.name.replace(/\.(glb|gltf)$/i, '') || '导入模型';

  return {
    id: createId('model'),
    name,
    type: 'model',
    visible: true,
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    material: {
      color: '#ffffff',
      metalness: 0,
      roughness: 0.5,
      opacity: 1,
    },
    source,
  };
}
