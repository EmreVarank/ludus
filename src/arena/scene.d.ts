import type { Drill } from './motion';
import type { Shot } from './exchange';
import type { Hour } from '../model';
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
  /** The helmet can come off during the fight. */
  loose?: boolean;
}
export interface Direction {
  flip?: boolean;
  exposed?: boolean;
  action?: string;
  loser?: number;
  fall?: number;
  critical?: boolean;
  shot?: Shot;
  strike?: Shot['strike'];
  guard?: Shot['guard'];
  floor?: number;
  crown?: number;
  occupancy?: number;
  hour?: Hour;
  /** Colour of the edge light that the rival brings. */
  tone?: number;
  /** Seconds since each side lost its helmet. */
  shed?: (number | undefined)[];
  /** How loud the stands are beyond the last blow. */
  cheer?: number;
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
  warm(bounds?: HTMLElement | null): Promise<unknown>;
};
