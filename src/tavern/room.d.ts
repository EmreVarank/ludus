import type { Outfit } from '../arena/scene.js';
import type { Guest } from './patrons';
import type { Point } from './layout';
export type Hour = 'day' | 'evening' | 'night';
export interface Anchor {
  x: number;
  y: number;
  width: number;
  height: number;
}
export interface Room {
  canvas: HTMLCanvasElement;
  /** Resolves when the room can be drawn without a freeze. */
  ready(): Promise<boolean>;
  enter(outfit: Outfit, at: Point, calm: boolean): void;
  setHour(hour: Hour): void;
  setGuests(guests: Guest[]): void;
  walk(path: Point[], face: Point | null, done: () => void): void;
  where(): Point;
  /** The guest who faces the player during a talk, or null. */
  listen(patron: number | null): void;
  /** Places of Livia (-1) and the guests in the wide picture, in CSS pixels. */
  anchors(): Map<number, Anchor>;
  /** Left edge of the visible part of the wide picture. */
  pan(): number;
  floorAt(x: number, y: number): Point | null;
  draw(now: number): void;
  leave(): void;
}
export function openRoom(lost: () => void): Promise<Room>;
