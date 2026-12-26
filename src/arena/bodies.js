import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import cassius from '../../arena/cassius.glb?url';
import valeria from '../../arena/valeria.glb?url';
import { gladiator } from './gladiator.js';

const assets = [];
export async function prepareBodies() {
  if (!window.WebGL2RenderingContext) return;
  const probe = document.createElement('canvas').getContext('webgl2');
  if (!probe) return;
  probe.getExtension('WEBGL_lose_context')?.loseContext();
  const loader = new GLTFLoader();
  await Promise.all(
    [cassius, valeria].map(async (url, index) => {
      try {
        const response = await fetch(url, { signal: AbortSignal.timeout(12000) });
        if (!response.ok) throw new Error(String(response.status));
        assets[index] = await loader.parseAsync(await response.arrayBuffer(), '');
      } catch (error) {
        console.warn('Model açılamadı. Çizim kullanılacak.', error);
      }
    }),
  );
}
export const loaded = (style) => !!assets[style.woman ? 1 : 0];
export function playable(style, side = 0) {
  const asset = assets[style.woman ? 1 : 0];
  return asset && gladiator(asset, style, side);
}
