import type { Citizen } from './life';
export function prepareCitizen(kind: Citizen['kind']): void;
export interface Walker {
  x: number;
  y: number;
  state: import('../gait').Gait;
  key: string;
  outfit: import('../arena/scene.js').Outfit;
}
export function population(
  lost?: () => void,
): (map: HTMLElement | null, walkers: Citizen[], clock: number, hero: Walker, time: string) => void;
