import { standing, walker, rounded, type Point } from '../gait.ts';

// The player's way through the town. Places are pixels of the 1586 x 992 town painting. The walk
// itself is counted in metres on the ground, so feet and distances agree.
export const stops = [
  [792, 447],
  [512, 490],
  [1030, 469],
  [510, 610],
  [670, 660],
  [1050, 607],
  [907, 673],
  [941, 632],
  [790, 693],
];
const ring = [
  [497, 564],
  [552, 511],
  [675, 478],
  [790, 465],
  [905, 478],
  [1020, 510],
  [1060, 579],
  [1018, 620],
  [923, 648],
  [792, 666],
  [650, 646],
  [529, 615],
];
/** The ring node in front of every stop. */
const anchors = [3, 1, 5, 11, 10, 7, 8, 8, 9];
export const road = (n: number) => {
  const r = ((n % 12) + 12) % 12,
    i = Math.floor(r),
    p = ring[i],
    q = ring[(i + 1) % 12];
  return p.map((x, j) => x + (q[j] - x) * (r - i));
};
/** Pixels per metre at a height of the painting. */
export const scaleAt = (y: number) => (y + 245) * 0.063;
// The square is seen at a slant, so a step away from the viewer covers more ground.
export const depth = 1.83;
export const tilt = Math.asin(1 / depth);
const slant = depth / 0.063;

/** Project the contact separately from the body. Even a fixed foot changes
 * local position as the walker moves across the perspective painting. */
export function roadContact(body: Point, foot: Point) {
  const factor = Math.exp((foot.z - body.z) / slant);
  return { x: foot.x * factor - body.x, z: (factor - 1) * slant };
}
export const floorAt = ([x, y]: number[]): Point => ({ x: (x - 793) / scaleAt(y), z: slant * Math.log((y + 245) / 800) });
export const mapAt = ({ x, z }: Point) => {
  const y = 800 * Math.exp(z / slant) - 245;
  return [793 + x * scaleAt(y), y];
};
const gap = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** Beside a stop the body turns half towards the viewer. */
const view = (stop: number) => (stop === 5 || stop === 6 ? -1.19 : 1.19);

export function stroller(build = 1) {
  const body = walker({ stance: standing(build) });
  let stop = 8;
  function rest(at: number) {
    stop = at;
    body.place(floorAt(stops[at]), view(at));
  }
  function go(dest: number, done: () => void) {
    const from = mapAt(body.where());
    let a = anchors[stop];
    const b = anchors[dest];
    // From the middle of the road, join the ring at its closest node.
    if (gap(from, stops[stop]) > 1) ring.forEach((p, i) => gap(p, from) < gap(ring[a], from) && (a = i));
    const delta = ((b - a + 18) % 12) - 6,
      way = [from];
    for (let i = 0; i <= Math.abs(delta); i++) way.push(ring[(a + i * Math.sign(delta) + 12) % 12]);
    way.push(stops[dest]);
    // Do not run back to a node that already lies behind.
    if (way.length > 3 && gap(from, way[2]) < gap(way[1], way[2])) way.splice(1, 1);
    const path = rounded(way.map(floorAt), undefined, 1.2);
    let length = 0;
    for (let i = 1; i < path.length; i++) length += Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z);
    const end = path[path.length - 1],
      face = { x: end.x + Math.sin(view(dest)), z: end.z + Math.cos(view(dest)) };
    body.go(path, face, {
      // Short ways are walked and long ones run, so nobody waits long for a door.
      cruise: Math.max(1.8, Math.min(10, length / 0.9)),
      haste: 2.3,
      done() {
        stop = dest;
        done();
      },
    });
  }
  rest(stop);
  return { state: body.state, step: body.step, at: () => mapAt(body.state), rest, go };
}
