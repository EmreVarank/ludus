import type { Drill } from './motion';
import type { Direction } from './scene';
export function tremor(
  drill: Drill,
  time: number,
  options: Direction,
  calm?: boolean,
): { x: number; y: number; scale: number };
