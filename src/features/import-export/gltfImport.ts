import type { ModelSource, SceneObject } from '../../types/scene';
import { createId } from '../../utils/ids';

export function createModelSource(file: File): ModelSource {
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
