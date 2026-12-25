import type { Citizen } from './life';
export interface Walker {
  x: number;
  y: number;
  dir: number;
  stride: number;
  walking: boolean;
  look: number;
  hair: number;
  helmet: number;
}
export function population(): (map: HTMLElement, walkers: Citizen[], clock: number, hero: Walker) => void;
