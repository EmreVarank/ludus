import type { Drill } from './motion';
export interface Outfit {
  dye: string;
  metal: string;
  gold: string;
  skin: string;
  build?: number;
  crest?: number;
  gear?: number[];
  height?: number;
  waist?: number;
  muscle?: number;
  agility?: number;
  rival?: number;
  face?: number;
  woman?: boolean;
  beard?: number;
  hair?: string;
  cut?: number;
}
export interface Direction {
  guard?: 'none' | 'held' | 'broken' | 'missed';
  strike?: 'quick' | 'heavy' | 'pierce';
  flip?: boolean;
  exposed?: boolean;
  action?: string;
  loser?: number;
  fall?: number;
  critical?: boolean;
  floor?: number;
  crown?: number;
  occupancy?: number;
}
export function mount(
  canvas: HTMLCanvasElement,
  styles?: Outfit[],
): {
  paint(
    drill: Drill,
    time: number,
    clock: number,
    angle: number,
    reduced: boolean,
    options?: Direction,
  ): void;
  resize(): void;
  dress(styles: Outfit[]): void;
  backdrop: HTMLCanvasElement;
  dispose(): void;
};
