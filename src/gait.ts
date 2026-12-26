// How the player walks, without a screen or a model. Distances are metres, angles are radians and
// a heading of zero looks along +z. Feet are fixed to the floor and the body travels over them.
export interface Point {
  x: number;
  z: number;
}
/** Where a foot rests beside a standing body, left foot first. */
export interface Stand extends Point {
  yaw: number;
}
export interface Foot extends Stand {
  planted: boolean;
  /** Height of the sole and its tilt. A positive pitch raises the heel, a negative one the toes. */
  lift: number;
  pitch: number;
  /** How many times the foot has been set down. */
  steps: number;
}
export interface Gait extends Point {
  heading: number;
  speed: number;
  /** False once the body and both feet are at rest. */
  active: boolean;
  /** True while both feet stand exactly as in the standing clip. */
  home: boolean;
  /** One full cycle of two steps, from 0 to 1. The left foot lands at 0. */
  phase: number;
  /** Phase for the clip that swings the arms, which has no double support. */
  clip: number;
  /** 0 while standing, 1 in a full walk. */
  swing: number;
  /** 0 in a walk, 1 in a run. */
  run: number;
  /** Weight carried to the left, in metres, and the forward lean. */
  sway: number;
  lean: number;
  /** How far the eyes run ahead of the body in a turn. */
  look: number;
  feet: Foot[];
}
export const pace = 1.55;
const reach = 0.76;
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = (x: number) => ((x = clamp(x)), x * x * (3 - 2 * x));
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const between = (a: Point, b: Point, k: number): Point => ({ x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k });
const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);

/** Cycles per second, metres per cycle and the share of a cycle each foot spends on the floor. */
export function legs(speed: number) {
  const rate = 0.95 + 0.19 * speed,
    length = speed / rate;
  return { rate, length, stance: Math.min(0.6, reach / Math.max(0.01, length)) };
}

// Even braking with a soft end: the distance needed to stop from a speed, and its inverse.
const soft = 0.06;
const stopping = (speed: number, brake: number) => speed ** 2 / (2 * brake) + speed * soft;
const allowed = (distance: number, brake: number) =>
  Math.sqrt((brake * soft) ** 2 + 2 * brake * Math.max(0, distance)) - brake * soft;

/** Turns sharp corners into short curves. A curve that would leave the free floor is made tighter. */
export function rounded(path: Point[], free: (x: number, z: number) => boolean = () => true, radius = 0.3): Point[] {
  const result = path.slice(0, 1);
  for (let i = 1; i < path.length - 1; i++) {
    const corner = path[i],
      into = gap(path[i - 1], corner),
      out = gap(corner, path[i + 1]);
    let curve = [corner];
    for (let t = Math.min(radius, into * 0.45, out * 0.45); t > 0.03; t *= 0.6) {
      const a = between(corner, path[i - 1], t / into),
        b = between(corner, path[i + 1], t / out);
      const arc = Array.from({ length: 9 }, (_, k) =>
        between(between(a, corner, k / 8), between(corner, b, k / 8), k / 8),
      );
      const open = arc.every((p, k) => {
        if (!k) return free(p.x, p.z);
        for (let j = 1; j <= 20; j++) {
          const q = between(arc[k - 1], p, j / 20);
          if (!free(q.x, q.z)) return false;
        }
        return true;
      });
      if (!open) continue;
      curve = arc;
      break;
    }
    result.push(...curve);
  }
  if (path.length > 1) result.push(path[path.length - 1]);
  return result;
}

interface Trip {
  path: Point[];
  marks: number[];
  /** Highest speed allowed at every point, so the body slows down before a corner. */
  limits: number[];
  gone: number;
  face: Point | null;
  cruise: number;
  rise: number;
  brake: number;
  done: () => void;
}
interface Step {
  from: Stand;
  start: number;
  pitch: number;
  /** The foot has been down since the cycle began, so it may leave the floor. */
  ready: boolean;
}
export interface Options {
  cruise?: number;
  /** Above 1 the body gathers speed, turns and stops more sharply. */
  haste?: number;
  done?: () => void;
}
/** The feet of the gladiator's Idle clip. A broad body stands wider. */
export const standing = (build = 1): Stand[] => [
  { x: 0.211 * build, z: 0.212, yaw: 0.1571 },
  { x: -0.211 * build, z: -0.184, yaw: -0.5934 },
];

/** Feet of someone who waits at ease, close together with the weight on the right leg. */
export const resting = (build = 1): Stand[] => [
  { x: 0.125 * build, z: 0.06, yaw: 0.26 },
  { x: -0.115 * build, z: -0.03, yaw: -0.2 },
];

export function walker({ stance = standing() }: { stance?: Stand[] } = {}) {
  const foot = (): Foot => ({ x: 0, z: 0, yaw: 0, planted: true, lift: 0, pitch: 0, steps: 0 });
  const state: Gait = {
    x: 0, z: 0, heading: 0, speed: 0, active: false, home: true, phase: 0, clip: 0, swing: 0, run: 0, sway: 0, lean: 0, look: 0,
    feet: [foot(), foot()],
  };
  const swings: Step[] = [0, 1].map(() => ({ from: { x: 0, z: 0, yaw: 0 }, start: 0, pitch: 0, ready: false }));
  let trip: Trip | null = null,
    aim = 0,
    spin = 0,
    gain = 0,
    turnRate = 4.2,
    wait = 0,
    arrived: (() => void) | null = null;

  /** The place of a foot beside a body at `p`. */
  const beside = (p: Point, heading: number, s: Stand): Stand => ({
    x: p.x + s.x * Math.cos(heading) + s.z * Math.sin(heading),
    z: p.z - s.x * Math.sin(heading) + s.z * Math.cos(heading),
    yaw: heading + s.yaw,
  });
  function settle() {
    state.feet.forEach((f, i) => {
      Object.assign(f, beside(state, state.heading, stance[i]), { planted: true, lift: 0, pitch: 0 });
      swings[i].ready = false;
    });
    Object.assign(state, { active: false, home: true, speed: 0, swing: 0, run: 0, sway: 0, lean: 0, look: 0 });
    spin = gain = wait = 0;
  }
  function place(p: Point, heading: number) {
    state.x = p.x;
    state.z = p.z;
    state.heading = aim = heading;
    trip = arrived = null;
    settle();
  }
  function locate({ path, marks }: Trip, d: number) {
    let k = 1;
    while (k < path.length - 1 && marks[k] <= d) k++;
    return { k, point: between(path[k - 1], path[k], clamp((d - marks[k - 1]) / Math.max(1e-6, marks[k] - marks[k - 1]))) };
  }
  const tangent = ({ path }: Trip, k: number) => Math.atan2(path[k].x - path[k - 1].x, path[k].z - path[k - 1].z);
  /** Metres needed to stop from the present speed. */
  const halt = () => (trip ? Math.min(trip.marks[trip.marks.length - 1], trip.gone + stopping(state.speed, trip.brake)) : 0);

  /** Starts a walk. A body that is already moving first runs on to `where()`. */
  function go(way: Point[], face: Point | null = null, { cruise = pace, haste = 1, done = () => {} }: Options = {}) {
    turnRate = 4.2 * haste;
    let points = [{ x: state.x, z: state.z }];
    if (trip && state.speed > 0.02) {
      const stop = halt();
      points.push(...trip.path.filter((_, i) => trip.marks[i] > trip.gone && trip.marks[i] < stop), locate(trip, stop).point);
    }
    points.push(...way);
    points = points.filter((p, i) => !i || gap(p, points[i - 1]) > 1e-5);
    const marks = [0];
    for (let i = 1; i < points.length; i++) marks.push(marks[i - 1] + gap(points[i - 1], points[i]));
    // A new walk may be slower than the present one. The speed still has to fall gradually.
    const rise = (cruise * haste) / 0.5,
      brake = Math.max((cruise * haste) / 0.52, trip?.brake ?? 0);
    const limits = points.map(() => cruise);
    limits[limits.length - 1] = 0;
    for (let i = points.length - 2; i > 0; i--) {
      const a = Math.atan2(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z),
        b = Math.atan2(points[i + 1].x - points[i].x, points[i + 1].z - points[i].z),
        bend = Math.abs(wrap(b - a)),
        near = Math.min(marks[i] - marks[i - 1], marks[i + 1] - marks[i]);
      limits[i] = Math.min(cruise * Math.cos(bend / 2) ** 2, near > 0.12 || bend < 0.02 ? cruise : (0.8 * turnRate * near) / bend);
      limits[i] = Math.min(limits[i], allowed(stopping(limits[i + 1], brake) + marks[i + 1] - marks[i], brake));
    }
    trip = points.length > 1 ? { path: points, marks, limits, gone: 0, face, cruise, rise, brake, done } : null;
    if (trip) {
      arrived = null;
      aim = tangent(trip, 1);
    } else {
      if (face && gap(face, state) > 0.01) aim = Math.atan2(face.x - state.x, face.z - state.z);
      arrived = done;
    }
    if (state.active) return;
    // The weight moves over one foot before the other leaves the floor.
    state.active = true;
    state.home = false;
    wait = 0.13 / haste;
    const turn = wrap(aim - state.heading);
    const behind = state.feet.map((f) => (f.x - state.x) * Math.sin(aim) + (f.z - state.z) * Math.cos(aim));
    const first = Math.abs(turn) > 1 ? (turn > 0 ? 0 : 1) : behind[0] < behind[1] ? 0 : 1;
    state.phase = (legs(0).stance - wait * legs(0).rate + (first ? 0.5 : 0)) % 1;
    swings.forEach((s, i) => (s.ready = i === first));
  }
  /** Skips to the end of the walk, for players who asked for less movement. */
  function finish() {
    const ending = trip?.done ?? arrived;
    if (trip) {
      const { path, face, marks } = trip,
        end = path[path.length - 1];
      aim = tangent(trip, marks.length - 1);
      if (face && gap(face, end) > 0.01) aim = Math.atan2(face.x - end.x, face.z - end.z);
      Object.assign(state, end);
    }
    place(state, aim);
    ending?.();
  }

  function advance(h: number) {
    // The body follows the path.
    const before = state.speed;
    if (trip) {
      const { marks, limits, cruise, rise, brake, face } = trip,
        total = marks[marks.length - 1];
      const { k } = locate(trip, trip.gone),
        way = tangent(trip, k),
        next = tangent(trip, locate(trip, trip.gone + 0.05 + state.speed * 0.09).k);
      // The body turns a little before a bend, but reaches a sharp corner before it turns back.
      aim = Math.abs(wrap(next - way)) < 1 ? next : way;
      const facing = Math.cos(wrap(way - state.heading));
      let wanted = Math.min(cruise, allowed(stopping(limits[k], brake) + marks[k] - trip.gone, brake));
      wanted *= smooth((facing - 0.2) / 0.6);
      if (wait > 0) {
        wait -= h;
        wanted = 0;
      }
      gain += ((wanted > state.speed ? rise : 0) - gain) * (1 - Math.exp(-h * 3.8 * turnRate));
      state.speed =
        wanted > state.speed ? Math.min(wanted, state.speed + gain * h) : Math.max(wanted, state.speed - brake * 1.25 * h);
      // A last slow push. Without it the braking curve never quite arrives.
      if (facing > 0.5 && wait <= 0 && marks[k] - trip.gone < 0.01) state.speed = Math.max(state.speed, 0.04);
      trip.gone += state.speed * h;
      if (total - trip.gone < 0.0008) {
        Object.assign(state, trip.path[trip.path.length - 1]);
        state.speed = 0;
        if (face && gap(face, state) > 0.01) aim = Math.atan2(face.x - state.x, face.z - state.z);
        arrived = trip.done;
        trip = null;
      } else Object.assign(state, locate(trip, trip.gone).point);
    }
    const rest = wrap(aim - state.heading);
    spin += clamp(clamp(rest * 2.2 * turnRate, -turnRate, turnRate) - spin, -8 * turnRate * h, 8 * turnRate * h);
    state.heading += spin * h;
    if (!trip && Math.abs(rest) < 0.004 && Math.abs(spin) < 0.1) {
      state.heading = aim;
      spin = 0;
    }
    const push = (state.speed - before) / h;

    // The feet. One cycle holds a step of each.
    const v = state.speed,
      { rate: walkRate, stance: down } = legs(v),
      rate = walkRate + (0.22 * Math.abs(spin)) / (1 + v);
    state.phase = (state.phase + rate * h) % 1;
    const vigour = clamp(v / pace);
    let busy = !!trip || state.heading !== aim;
    state.feet.forEach((f, i) => {
      const u = (state.phase + i * 0.5) % 1,
        s = swings[i];
      const home = beside(state, aim, stance[i]);
      const astray = gap(f, home) > 0.03 || Math.abs(wrap(f.yaw - home.yaw)) > 0.12;
      if (f.planted) {
        if (u < 0.5) s.ready = true;
        if (u >= down && s.ready && (trip || astray)) {
          s.ready = f.planted = false;
          s.from = { x: f.x, z: f.z, yaw: f.yaw };
          s.start = u;
          s.pitch = f.pitch;
        } else {
          // Heel strike, flat foot, then a push from the toes.
          const roll = (trip || astray) && s.ready ? smooth((u - down + 0.2) / 0.2) * (0.12 + 0.36 * vigour) : 0;
          f.pitch = f.pitch < 0 ? Math.min(0, f.pitch + h * 5) : Math.max(roll, f.pitch - h * 5 * (roll ? 0 : 1));
        }
      }
      if (!f.planted) {
        const landing = u < s.start;
        const q = landing ? 1 : (u - s.start) / (1 - s.start);
        const to = target(i, landing ? 0 : (1 - u) / rate, push, down, rate);
        const k = smooth(q);
        Object.assign(f, between(s.from, to, k));
        f.yaw = s.from.yaw + wrap(to.yaw - s.from.yaw) * k;
        f.lift = (0.045 + 0.035 * vigour + 0.13 * state.run) * Math.sin(Math.PI * q) ** 2;
        f.pitch = s.pitch * (1 - smooth(q / 0.55)) - 0.26 * vigour * smooth((q - 0.5) / 0.4);
        if (landing) {
          f.planted = true;
          f.lift = 0;
          f.steps++;
          s.ready = true;
        }
      }
      if (!f.planted || astray || f.pitch) busy = true;
    });

    // The body answers late, as a heavy one does.
    const ease = (now: number, goal: number, speed: number) => now + (goal - now) * (1 - Math.exp(-h * speed));
    let weight = 0,
      side = 0;
    state.feet.forEach((f, i) => {
      const u = (state.phase + i * 0.5) % 1,
        leaving = swings[i].ready ? clamp((down + 0.02 - u) / 0.13) : 1;
      const load = f.planted ? 0.02 + leaving : 0.02;
      weight += load;
      side += load * ((f.x - state.x) * Math.cos(state.heading) - (f.z - state.z) * Math.sin(state.heading));
    });
    state.sway = ease(state.sway, busy ? clamp((side / weight) * (0.34 - 0.16 * vigour), -0.06, 0.06) : 0, 14);
    state.swing = ease(state.swing, smooth(v / 1.1), 11);
    state.run = ease(state.run, smooth((v - 2) / 2.5), 9);
    state.lean = ease(state.lean, clamp(push * 0.028, -0.1, 0.13) + 0.02 * vigour + 0.11 * state.run, 9);
    state.look = ease(state.look, clamp(wrap(aim - state.heading), -0.8, 0.8), 12);
    state.clip = (state.phase + 0.25 - down / 2 + 1) % 1;
    if (arrived && Math.abs(wrap(aim - state.heading)) < 0.3) {
      const tell = arrived;
      arrived = null;
      tell();
    }
    if (busy || trip || arrived || state.swing > 0.002 || Math.abs(state.sway) > 0.0005 || Math.abs(state.lean) > 0.001)
      return;
    // The feet keep the place they were set down in, a few centimetres from the clip's.
    Object.assign(state, { active: false, swing: 0, run: 0, sway: 0, lean: 0, look: 0 });
    spin = gain = 0;
  }
  /** Where a foot in the air should land, so the body passes over it. */
  function target(i: number, left: number, push: number, down: number, rate: number): Stand {
    if (!trip) return beside(state, state.heading + clamp(wrap(aim - state.heading), -turnRate * left, turnRate * left), stance[i]);
    const total = trip.marks[trip.marks.length - 1],
      later = clamp(state.speed + push * left, 0, trip.cruise),
      at = trip.gone + ((state.speed + later) / 2) * left,
      room = Math.max(0, total - at);
    const { k, point } = locate(trip, Math.min(total, at));
    const heading = state.heading + clamp(wrap(tangent(trip, k) - state.heading), -turnRate * left - 0.1, turnRate * left + 0.1);
    const half = Math.min((later * down) / rate / 2, room),
      open = smooth(1 - room / 0.3),
      width = 0.105 - 0.035 * state.run;
    const stride = { x: i ? -width : width, z: half, yaw: i ? -0.1 : 0.1 },
      home = stance[i];
    return beside(point, heading, {
      x: stride.x + (home.x - stride.x) * open,
      z: stride.z + (home.z - stride.z) * open,
      yaw: stride.yaw + (home.yaw - stride.yaw) * open,
    });
  }
  function step(dt: number) {
    if (!state.active) return;
    // Short, equal steps give the same walk at every frame rate.
    const n = Math.max(1, Math.ceil(dt / 0.0101));
    for (let i = 0; i < n && state.active; i++) advance(dt / n);
  }
  place({ x: 0, z: 0 }, 0);
  return {
    state,
    place,
    go,
    step,
    finish,
    /** Where the body can come to rest. A new route starts here. */
    where: (): Point => (trip && state.speed > 0.02 ? locate(trip, halt()).point : { x: state.x, z: state.z }),
  };
}
export type Walker = ReturnType<typeof walker>;
