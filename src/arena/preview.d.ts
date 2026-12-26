import type { Outfit } from './scene.js';
export function preview(
  host: Element | null,
  style: Outfit,
  mode?: 'body' | 'wardrobe' | 'icon' | 'face' | 'mini',
  angle?: number,
  animated?: boolean,
): void;
export function afterPortraits(job: () => void): void;
