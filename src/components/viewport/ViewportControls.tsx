import { OrbitControls } from '@react-three/drei';
import { useDesignerStore } from '../../store/designerStore';

export function ViewportControls() {
  const isTransforming = useDesignerStore((state) => state.isTransforming);

  return (
    <OrbitControls
      makeDefault
      enabled={!isTransforming}
      enableDamping
      dampingFactor={0.08}
      enablePan
      enableRotate
      enableZoom
    />
  );
}
