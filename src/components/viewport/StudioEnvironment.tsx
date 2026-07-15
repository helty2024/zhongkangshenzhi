import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { PMREMGenerator } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export function StudioEnvironment() {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);

  useEffect(() => {
    const pmremGenerator = new PMREMGenerator(gl);
    const roomEnvironment = new RoomEnvironment();
    const environmentMap = pmremGenerator.fromScene(roomEnvironment, 0.04).texture;
    const previousEnvironment = scene.environment;

    scene.environment = environmentMap;

    return () => {
      if (scene.environment === environmentMap) {
        scene.environment = previousEnvironment;
      }
      environmentMap.dispose();
      roomEnvironment.dispose();
      pmremGenerator.dispose();
    };
  }, [gl, scene]);

  return null;
}
