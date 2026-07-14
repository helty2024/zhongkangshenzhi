import { useDesignerStore } from '../../store/designerStore';

export function ViewportGrid() {
  const renderSettings = useDesignerStore((state) => state.renderSettings);

  if (renderSettings.backgroundPreset === 'transparent') {
    return null;
  }

  return (
    <group>
      {renderSettings.shadowsEnabled && (
        <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
          <planeGeometry args={[48, 48]} />
          <shadowMaterial color="#1f2b37" opacity={0.16} transparent />
        </mesh>
      )}
      <gridHelper args={[14, 14, '#9aa7b2', '#d4dce3']} />
    </group>
  );
}
