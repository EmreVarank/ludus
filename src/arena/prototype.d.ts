import type { Strike } from './motion';
export type Sequence = 'quick' | 'heavy' | 'parry' | 'fall';
export const sequences: Record<Sequence, { duration: number; strikes: Strike[] }>;
export function mount(canvas: HTMLCanvasElement): Promise<{
  paint(name: Sequence, t: number, clock: number, angle: number, calm: boolean, inspect?: number): void;
  resize(): void;
  dispose(): void;
}>;
