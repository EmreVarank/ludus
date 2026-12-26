import { readFileSync } from 'node:fs';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { gladiator } from '../src/arena/gladiator.js';

export async function readModel(body) {
  const file = readFileSync(new URL('../arena/' + body + '.glb', import.meta.url));
  const end = 20 + file.readUInt32LE(12);
  const doc = JSON.parse(file.subarray(20, end));
  // Node has no image decoder. Keep the actual rig and geometry from the shipping asset.
  const data = structuredClone(doc);
  for (const m of data.materials) {
    delete m.pbrMetallicRoughness.baseColorTexture;
    delete m.normalTexture;
  }
  const copy = Buffer.from(file);
  copy.fill(32, 20, end);
  Buffer.from(JSON.stringify(data)).copy(copy, 20);
  const asset = await new GLTFLoader().parseAsync(
    copy.buffer.slice(copy.byteOffset, copy.byteOffset + copy.length),
    '',
  );
  return { file, doc, end, asset };
}
export const bodies = await Promise.all(['cassius', 'valeria'].map(readModel));
export function model(style, side = 0) {
  return gladiator(bodies[style.woman ? 1 : 0].asset, style, side);
}
