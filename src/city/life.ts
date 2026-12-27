export interface Citizen {
  kind: number;
  x: number;
  y: number;
  angle: number;
  size: number;
  phase: number;
  activity: number;
  chat: number;
}

// The two lanes skirt the flower beds and meet at the steps behind the fountain.
const loop = 2 * Math.PI;
function lane(distance: number, inner: boolean) {
  const a = (distance / 1240) * loop;
  return {
    x: 792 + (inner ? 221 : 279) * Math.cos(a),
    y: 552 + (inner ? 84 : 112) * Math.sin(a) - Math.max(0, -Math.sin(a)) ** 6 * (inner ? 62 : 63),
  };
}
export function street(t: number, night: boolean, fame: number, market: boolean, avoided = false): Citizen[] {
  const result: Citizen[] = [];
  function add(kind: number, x: number, y: number, angle: number, phase = 0, activity = 0, chat = 0) {
    result.push({
      kind,
      x,
      y,
      angle,
      phase,
      activity,
      chat,
      size: (68 + (y - 525) * 0.121) * (kind === 7 ? 1.12 : 1),
    });
  }
  // Equal headway within a lane. The two streams move at different speeds.
  const count = (night ? 3 : 7) + Math.min(night ? 2 : 4, Math.floor(fame / 40)) - (avoided ? (night ? 1 : 3) : 0);
  for (let i = 0; i < count; i++) {
    const inner = i % 2 === 0,
      sign = inner ? 1 : -1;
    const group = inner ? Math.ceil(count / 2) : Math.floor(count / 2);
    // Slow down by the two shop fronts, then set off in the same order.
    const path = (inner ? 99 : 422) + (Math.floor(i / 2) * 1240) / group + sign * t * (inner ? 33 : 38);
    const turn = (path * loop) / 620;
    const dist = path - (0.92 * Math.sin(turn) * 620) / loop;
    const a = lane(dist, inner),
      b = lane(dist + sign, inner);
    const pace = sign * dist * 0.114;
    const walking = Math.min(0.98, (1 - 0.92 * Math.cos(turn)) * 1.6);
    const facing = Math.atan2(1.83 * (b.y - a.y), b.x - a.x);
    add(
      night ? [7, 0, 6, 7, 5][i] : [2, 1, 0, 6, 3, 4, 5, 1, 4, 6, 2][i],
      a.x,
      a.y,
      facing,
      pace + i * 2.1,
      walking,
      Math.max(0, 0.65 - walking) * Math.cos(t * 3 + i),
    );
  }
  // Two sentries maintain the approach to the arena. Neighbours alternate gestures.
  add(7, 690, 456, 0.72, 0, 0, 0.08 * Math.sin(t));
  add(7, 896, 456, 2.42, 0, 0, 0.08 * Math.cos(t));
  // Neighbours go home when a villain walks the square.
  if (!night && !avoided) {
    const talk = Math.sin(2.14 * t + 0.62 * Math.sin(t));
    add(4, 526, 474, 0.44, 0, 0, Math.max(0, talk));
    add(3, 565, 483, 2.86, 0, 0, Math.max(0, -talk));
  }
  const chat = Math.sin(t * 1.71);
  add(0, 1052, 623, 0.52, 0, 0, Math.max(0, chat));
  add(5, 1098, 636, 2.74, 0, 0, Math.max(0, -chat));
  if (market) add(6, 979, 615, 2.57, 0, 0, 0.2);
  return result;
}
