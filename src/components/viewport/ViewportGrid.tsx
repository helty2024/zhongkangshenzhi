import { useDesignerStore } from '../../store/designerStore';

export function ViewportGrid() {
  const renderSettings = useDesignerStore((state) => state.renderSettings);
  const isDark =
    renderSettings.backgroundPreset === 'darkGray' || renderSettings.backgroundPreset === 'black';

  if (renderSettings.backgroundPreset === 'transparent') {
    return null;
  }

  return (
    <group>
      {renderSettings.shadowsEnabled && (
        <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
          <planeGeometry args={[48, 48]} />
          <shadowMaterial color="#000000" opacity={isDark ? 0.32 : 0.16} transparent />
        </mesh>
      )}
      <gridHelper
        args={
          isDark
            ? [14, 14, '#59636f', '#343b44']
            : [14, 14, '#9aa7b2', '#d4dce3']
        }
      />
    </group>
  );
}
