import { useDesignerStore } from '../../store/designerStore';

export function ViewportLights() {
  const lights = useDesignerStore((state) => state.lights);
  const shadowsEnabled = useDesignerStore((state) => state.renderSettings.shadowsEnabled);

  return (
    <>
      {lights.map((light) => {
        if (light.type === 'ambient') {
          return <ambientLight key={light.id} intensity={light.intensity} />;
        }

        return (
          <directionalLight
            key={light.id}
            castShadow={shadowsEnabled}
            position={light.position}
            intensity={light.intensity}
            shadow-mapSize-width={1024}
            shadow-mapSize-height={1024}
            shadow-camera-near={0.5}
            shadow-camera-far={40}
            shadow-camera-left={-12}
            shadow-camera-right={12}
            shadow-camera-top={12}
            shadow-camera-bottom={-12}
          />
        );
      })}
    </>
  );
}
