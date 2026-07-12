import { PerspectiveCamera } from '@react-three/drei';

export function ViewportCamera() {
  return <PerspectiveCamera makeDefault position={[5, 4, 7]} fov={45} />;
}
