import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import {
  BoxGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  Scene,
} from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

class NodeFileReader {
  result = null;
  onerror = null;
  onloadend = null;

  async readAsArrayBuffer(blob) {
    try {
      this.result = await blob.arrayBuffer();
      this.onloadend?.();
    } catch (error) {
      this.onerror?.(error);
    }
  }

  async readAsDataURL(blob) {
    try {
      const bytes = Buffer.from(await blob.arrayBuffer());
      this.result = `data:${blob.type};base64,${bytes.toString('base64')}`;
      this.onloadend?.();
    } catch (error) {
      this.onerror?.(error);
    }
  }
}

globalThis.FileReader = NodeFileReader;

const scene = new Scene();
const product = new Group();
product.name = 'AI3D_Mock_Gift_Box';

const boxMaterial = new MeshStandardMaterial({
  color: '#d8bd91',
  metalness: 0,
  roughness: 0.78,
});
const ribbonMaterial = new MeshStandardMaterial({
  color: '#8f2737',
  metalness: 0.08,
  roughness: 0.48,
});

const body = new Mesh(new BoxGeometry(1.45, 1.12, 1.22), boxMaterial);
body.name = 'GiftBoxBody';
body.position.y = 0.56;
product.add(body);

const lid = new Mesh(new BoxGeometry(1.55, 0.16, 1.32), boxMaterial);
lid.name = 'GiftBoxLid';
lid.position.y = 1.2;
product.add(lid);

const verticalRibbon = new Mesh(new BoxGeometry(0.19, 1.3, 1.35), ribbonMaterial);
verticalRibbon.name = 'VerticalRibbon';
verticalRibbon.position.y = 0.64;
product.add(verticalRibbon);

const horizontalRibbon = new Mesh(new BoxGeometry(1.58, 1.3, 0.19), ribbonMaterial);
horizontalRibbon.name = 'HorizontalRibbon';
horizontalRibbon.position.y = 0.64;
product.add(horizontalRibbon);

scene.add(product);

const exporter = new GLTFExporter();
const glb = await exporter.parseAsync(scene, {
  binary: true,
  onlyVisible: true,
});
const outputPath = resolve('public/assets/mock-product.glb');

await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, new Uint8Array(glb));

console.log(`Generated ${outputPath}`);
