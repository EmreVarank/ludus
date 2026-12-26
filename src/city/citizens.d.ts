import type { Citizen } from './life';
export interface Walker {
  x: number;
  y: number;
  dir: number;
  stride: number;
  walking: boolean;
  key: string;
  outfit: import('../arena/scene.js').Outfit;
}
export function population(
  lost?: () => void,
): (map: HTMLElement, walkers: Citizen[], clock: number, hero: Walker, time: string) => void;
