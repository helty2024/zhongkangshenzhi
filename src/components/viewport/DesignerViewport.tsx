import { Canvas } from '@react-three/fiber';
import { ACESFilmicToneMapping, SRGBColorSpace } from 'three';
import { useDesignerStore } from '../../store/designerStore';
import { ColorPickerPopover } from './ColorPickerPopover';
import { ViewportCamera } from './ViewportCamera';
import { ViewportControls } from './ViewportControls';
import { ViewportGrid } from './ViewportGrid';
import { ViewportLights } from './ViewportLights';
import { ViewportObjects } from './ViewportObjects';
import { TextureDropController } from './TextureDropController';
import { StudioEnvironment } from './StudioEnvironment';
import { ModelLoadErrorNotice } from './ModelLoadErrorNotice';

export function DesignerViewport() {
  const selectObject = useDesignerStore((state) => state.selectObject);
  const isTransforming = useDesignerStore((state) => state.isTransforming);
  const renderSettings = useDesignerStore((state) => state.renderSettings);

  return (
    <>
      <Canvas
        className="designer-canvas"
        shadows={renderSettings.shadowsEnabled ? 'basic' : false}
        gl={{
          alpha: true,
          antialias: true,
          preserveDrawingBuffer: true,
          toneMapping: ACESFilmicToneMapping,
          outputColorSpace: SRGBColorSpace,
        }}
        onCreated={({ gl }) => {
          gl.toneMappingExposure = 0.95;
        }}
        onPointerMissed={() => {
          if (!isTransforming) {
            selectObject(null);
          }
        }}
        onContextMenu={(event) => event.nativeEvent.preventDefault()}
      >
        {renderSettings.backgroundPreset !== 'transparent' && (
          <color attach="background" args={[renderSettings.backgroundColor]} />
        )}
        <ViewportCamera />
        <StudioEnvironment />
        <ViewportLights />
        <ViewportGrid />
        <ViewportObjects />
        <TextureDropController />
        <ViewportControls />
      </Canvas>
      <ColorPickerPopover />
      <ModelLoadErrorNotice />
    </>
  );
}
