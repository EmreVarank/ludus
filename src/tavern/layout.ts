// The floor plan of the Kızıl Amfora, in metres. The room, the guests and the walk share it.
export interface Point {
  x: number;
  z: number;
}
export interface Seat extends Point {
  turn: number;
  plane: number;
  stool?: boolean;
  table?: number;
}
export const bar = { left: -3.55, right: 0.55, z: -1.62, top: 1.1 };
export const tables = [
  { x: -2.35, z: 1.4, w: 1.5, d: 0.78 },
  { x: 2.45, z: -1.15, w: 1.35, d: 0.74 },
  { x: 3.05, z: 1.45, w: 1.5, d: 0.78 },
];
/** Every place a guest can sit: position, facing and the height of the surface in front. */
export const seats: Seat[] = [
  ...[-2.95, -2.05, -0.55, 0.2].map((x, i) => ({
    x,
    z: bar.z + 0.55,
    turn: Math.PI + [0.42, -0.5, 0.5, -0.62][i],
    plane: bar.top,
    stool: true,
  })),
  ...tables.flatMap(({ x, z, w, d }, table) => [
    { x: x - 0.36, z: z - d / 2 - 0.2, turn: 0.12, plane: 0.76, table },
    { x: x + 0.36, z: z - d / 2 - 0.2, turn: -0.12, plane: 0.76, table },
    { x: x - w / 2 - 0.2, z: z + 0.04, turn: Math.PI / 2 - 0.12, plane: 0.76, table },
    { x: x + w / 2 + 0.2, z: z + 0.04, turn: -Math.PI / 2 + 0.12, plane: 0.76, table },
  ]),
];
export const door: Point = { x: 4.45, z: -0.12 };
/** Where the player stands to talk to Livia. */
export const counter: Point = { x: -1.3, z: -0.72 };

const reach = 0.24,
  room = { left: -3.75, right: 4.6, back: -2.3, front: 3.1 };
const boxes = [
  [bar.left - 1.4, bar.right + 0.1, -4, bar.z + 0.32],
  [-5, -3.6, -1.5, 0.6],
  [0.6, 2, -4, -2.3],
  ...tables.map(({ x, z, w, d }) => [x - w / 2, x + w / 2, z - d / 2, z + d / 2]),
];
/** True where a body would touch furniture, a stool or a wall. */
export function blocked(x: number, z: number) {
  if (x < room.left || x > room.right || z < room.back || z > room.front) return true;
  if (seats.some((s) => Math.hypot(s.x - x, s.z - z) < reach + 0.16)) return true;
  return boxes.some(
    ([a, b, c, d]) =>
      Math.hypot(x - Math.max(a, Math.min(b, x)), z - Math.max(c, Math.min(d, z))) < reach,
  );
}
const cell = 0.12,
  columns = Math.floor((room.right - room.left) / cell) + 1,
  rows = Math.floor((room.front - room.back) / cell) + 1;
const at = (i: number): Point => ({
  x: room.left + (i % columns) * cell,
  z: room.back + Math.floor(i / columns) * cell,
});
let open: number[] | undefined;
function floor() {
  // Only the part of the floor that can be reached from the door counts.
  if (open) return open;
  const free = Array.from({ length: columns * rows }, (_, i) => !blocked(at(i).x, at(i).z));
  const start = nearest(door, free.map((ok, i) => (ok ? i : -1)).filter((i) => i >= 0));
  const seen = new Set([start]),
    queue = [start];
  for (const i of queue)
    for (const j of around(i))
      if (free[j] && !seen.has(j)) {
        seen.add(j);
        queue.push(j);
      }
  return (open = [...seen]);
}
function around(i: number) {
  const c = i % columns,
    list = [];
  if (c) list.push(i - 1);
  if (c < columns - 1) list.push(i + 1);
  if (i >= columns) list.push(i - columns);
  if (i < columns * (rows - 1)) list.push(i + columns);
  return list;
}
function nearest(p: Point, cells: number[]) {
  let best = cells[0],
    d = Infinity;
  for (const i of cells) {
    const q = at(i),
      e = (q.x - p.x) ** 2 + (q.z - p.z) ** 2;
    if (e < d) {
      d = e;
      best = i;
    }
  }
  return best;
}
/** The camera's place on the floor plan. */
export const eye: Point = { x: 0.25, z: 7.7 };
/** True when someone at `p` stands between the camera and the guest. */
export function hides(p: Point, seat: Point) {
  if (p.z <= seat.z) return false;
  const x = eye.x + ((seat.x - eye.x) * (eye.z - p.z)) / (eye.z - seat.z);
  return Math.abs(x - p.x) < 0.5;
}
/** A free place close to a guest and, where the furniture allows, in their view. */
export function spotBy(seat: Seat): Point {
  let best = at(floor()[0]),
    least = Infinity;
  for (const i of floor()) {
    const p = at(i),
      x = p.x - seat.x,
      z = p.z - seat.z,
      d = Math.hypot(x, z);
    const facing = (x * Math.sin(seat.turn) + z * Math.cos(seat.turn)) / d;
    const cost = d - 0.6 * Math.min(0.3, facing) - 0.05 * p.z + (hides(p, seat) ? 3 : 0);
    if (cost < least) {
      least = cost;
      best = p;
    }
  }
  return best;
}
function clear(a: Point, b: Point) {
  const n = Math.ceil(Math.hypot(a.x - b.x, a.z - b.z) / 0.02);
  for (let k = 0; k <= n; k++)
    if (blocked(a.x + ((b.x - a.x) * k) / n, a.z + ((b.z - a.z) * k) / n)) return false;
  return true;
}
/** Shortest way around the furniture, with needless corners removed. */
export function route(from: Point, to: Point): Point[] {
  const cells = floor(),
    allowed = new Set(cells),
    start = nearest(from, cells),
    goal = nearest(to, cells);
  const previous = new Map([[start, -1]]),
    queue = [start];
  for (const i of queue) {
    if (i === goal) break;
    for (const j of around(i))
      if (allowed.has(j) && !previous.has(j)) {
        previous.set(j, i);
        queue.push(j);
      }
  }
  const steps: Point[] = [];
  for (let i = goal; i >= 0; i = previous.get(i) ?? -1) steps.unshift(at(i));
  if (!blocked(from.x, from.z)) steps.unshift(from);
  const last = steps[steps.length - 1];
  if (!blocked(to.x, to.z) && clear(last, to)) steps.push(to);
  const path = [steps[0]];
  for (let i = 0; i < steps.length - 1; ) {
    let j = steps.length - 1;
    while (j > i + 1 && !clear(steps[i], steps[j])) j--;
    path.push(steps[j]);
    i = j;
  }
  return path;
}
