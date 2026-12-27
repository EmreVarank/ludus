import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ink } from './athlete.js';
import { tierOf } from '../tiers.ts';

// Closed gladiator helmets, modelled in the space of the old Galea node: metres,
// x to the side, -y out of the face, z up. The eyes sit at x = ±0.031, z = 0.013.
const { sin, cos, abs, max, min, hypot, exp, PI, sqrt, sign } = Math;
const mix = (a, b, t) => a + (b - a) * t;
/** Smooth 0 to 1 as x runs from a to b. Unlike Three's own, a may be the larger one. */
const step = (a, b, x) => {
  const t = min(1, max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Outline of the head at one height: half width, reach of the face, reach of the nape. */
const ring = (a, w, f, b) => [w * sin(a), cos(a) > 0 ? -f * cos(a) : -b * cos(a)];
const dome = (w, f, b, base, top) => (a, t) => {
  const s = sqrt(max(0, 1 - t ** 2.25));
  return [...ring(a, w * s, f * s, b * s), base + (top - base) * t];
};

function forge() {
  const parts = [];
  function push(position, normal, uv, color, index) {
    const g = new T.BufferGeometry();
    const set = (name, list, n) => g.setAttribute(name, new T.Float32BufferAttribute(list, n));
    set('position', position, 3);
    set('normal', normal, 3);
    set('uv', uv, 2);
    set('color', color, 3);
    g.setIndex(index);
    parts.push(g);
  }
  /**
   * A curved sheet of metal. `cut(point)` is the distance to its edge in metres, negative where
   * the sheet is cut away, so an opening gets a clean contour whatever the grid under it is.
   */
  function sheet({ at, u: [u0, u1], v: [v0, v1], n: [nu, nv], cut = () => 1, color, worn, thick = 0.0032 }) {
    const base = new T.Color(color),
      bright = new T.Color(worn ?? color).lerp(new T.Color('#fff0cf'), worn ? 0 : 0.35),
      c = new T.Color();
    const P = [], N = [], UV = [], C = [], I = [];
    const e = 1e-4,
      a = new T.Vector3(),
      b = new T.Vector3(),
      p = new T.Vector3();
    const point = (u, v) => p.fromArray(at(u, v));
    const made = new Map();
    function vertex(key, u, v, edge) {
      if (made.has(key)) return made.get(key);
      const back = v + e * (v1 - v0) > v1 ? -1 : 1;
      a.fromArray(at(u + e, v)).sub(point(u - e, v));
      b.fromArray(at(u, v + back * e * (v1 - v0))).sub(point(u, v)).multiplyScalar(back);
      const n = a.cross(b).normalize();
      point(u, v);
      if (n.lengthSq() < 0.5) n.set(0, 0, 1);
      if (n.dot(b.set(p.x, p.y, p.z * 0.4 + 0.01)) < 0) n.negate();
      const id = P.length / 3;
      P.push(...p);
      N.push(...n);
      UV.push(u * 1.15, p.z * 10);
      // Handling polishes the edges, soot settles low.
      c.copy(base).lerp(bright, 0.75 * (1 - step(0, 0.006, edge))).multiplyScalar(0.84 + 0.16 * step(-0.13, 0.04, p.z));
      C.push(...c);
      made.set(key, id);
      return id;
    }
    const field = [];
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) field.push(cut(at(mix(u0, u1, i / nu), mix(v0, v1, j / nv))));
    const A = new T.Vector3(), B = new T.Vector3(), D = new T.Vector3(), M = new T.Vector3();
    const get = (list, i, to) => to.fromArray(list, i * 3);
    function triangle(i, j, k) {
      get(P, i, A);
      const area = get(P, j, B).sub(A).cross(get(P, k, D).sub(A));
      if (area.lengthSq() < 1e-16) return;
      if (area.dot(get(N, i, M)) < 0) I.push(i, k, j);
      else I.push(i, j, k);
    }
    const rim = [];
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const corners = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
        const value = corners.map(([x, y]) => field[y * (nu + 1) + x]);
        const shape = [];
        for (let k = 0; k < 4; k++) {
          const [x, y] = corners[k],
            [X, Y] = corners[(k + 1) % 4],
            d = value[k],
            q = value[(k + 1) % 4];
          const place = (s) => [mix(u0, u1, mix(x, X, s) / nu), mix(v0, v1, mix(y, Y, s) / nv)];
          if (d > 0) shape.push([vertex(x + ',' + y, ...place(0), d), false, x, y]);
          if (d > 0 !== q > 0) {
            const key = [x + ',' + y, X + ',' + Y].sort().join('|');
            shape.push([vertex(key, ...place(d / (d - q)), 0), true]);
          }
        }
        for (let k = 2; k < shape.length; k++) triangle(shape[0][0], shape[k - 1][0], shape[k][0]);
        const inside = shape.reduce((m, [id]) => m.add(get(P, id, A)), new T.Vector3()).divideScalar(shape.length || 1);
        shape.forEach((s, k) => {
          const t = shape[(k + 1) % shape.length];
          const border = !s[1] && !t[1] && [[2, 0, u0 !== -PI], [2, nu, u0 !== -PI], [3, 0, true], [3, nv, v1 !== 1]]
            .some(([axis, end, open]) => open && s[axis] === end && t[axis] === end);
          if ((s[1] && t[1]) || border) rim.push([s[0], t[0], inside]);
        });
      }
    // The cut edge shows the thickness of the metal.
    for (const [i, j, inside] of thick ? rim : []) {
      const id = P.length / 3;
      get(P, i, A);
      get(P, j, B);
      const out = B.clone().sub(A).cross(get(N, i, D)).normalize();
      if (out.dot(inside.clone().sub(A)) > 0) out.negate();
      for (const k of [i, j])
        for (const deep of [0, thick]) {
          get(P, k, A).addScaledVector(get(N, k, D), -deep);
          P.push(...A);
          N.push(...out);
          UV.push(UV[k * 2], UV[k * 2 + 1]);
          c.copy(bright).multiplyScalar(deep ? 0.45 : 0.95);
          C.push(...c);
        }
      triangle(id, id + 1, id + 2);
      triangle(id + 2, id + 1, id + 3);
    }
    push(P, N, UV, C, I);
  }
  function add(g, color) {
    const paint = new T.Color(color);
    const { position, normal, uv } = g.attributes;
    push([...position.array], [...normal.array], [...uv.array], Array.from({ length: position.count }, () => [...paint]).flat(), [...g.index.array]);
    g.dispose();
  }
  const wire = (color, points, r, closed = false, n = points.length * 2, sides = 5) =>
    add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)), closed), n, r, sides, closed), color);
  /** A dome-headed rivet, or with three radii any small raised form. */
  const stud = (color, at, r = 0.0042, turn = [0, 0, 0], n = [6, 4]) =>
    add(new T.SphereGeometry(1, ...n).scale(...(r.length ? r : [r, r, r]))
      .applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...turn))).translate(...at), color);
  const finish = () => {
    const g = mergeGeometries(parts);
    parts.forEach((x) => x.dispose());
    return g;
  };
  return { sheet, wire, stud, finish };
}

/** The face plate shared by all three: from the brow down to a pointed chin, with a keel down the nose. */
const mask = ({ w = 0.112, f = 0.134, jaw = 0.074, chin = 0.122, keel = 0.014, sharp = 0.016, grow = 0 }) => (a, z) => {
  const t = step(-0.01, -0.15, z);
  const [x, y] = ring(a, mix(w, jaw, t) + grow, mix(f, chin, t) + grow, 0.12);
  return [x, y - keel * exp(-((x / sharp) ** 2)) * step(0.075, 0.03, z), z];
};
const nape = ({ w = 0.114, b = 0.128, flare = 0.05, from = 0.05, to = -0.105 }) => (a, z) => {
  const t = (from - z) / (from - to);
  const [x, y] = ring(a, w - 0.013 * sin(t * PI) + flare * 0.5 * t ** 5, 0.13, b - 0.018 * sin(t * PI) + flare * t ** 4);
  return [x, y, z];
};
const circle = (x, z, r) => (p) => hypot(abs(p[0]) - x, p[2] - z) - r;

function provocator({ sheet, wire, stud }, { metal, trim }) {
  const bowl = dome(0.116, 0.137, 0.131, 0.05, 0.156);
  sheet({ at: bowl, u: [-PI, PI], v: [0, 1], n: [28, 8], color: metal });
  // The brim is a short ledge over the eyes that dies out behind the temples.
  sheet({
    at: (a, t) => {
      const out = t * 0.034 * step(2, 0.7, abs(a));
      return [...ring(a, 0.117 + out * 0.75, 0.138 + out, 0.132), 0.05 - 0.013 * t * step(2, 0.7, abs(a))];
    },
    u: [-1.9, 1.9], v: [0, 1], n: [24, 2], color: trim,
  });
  const band = (z, r, grow) => wire(trim, Array.from({ length: 32 }, (_, i) => [...ring((i / 32) * 2 * PI, 0.116 + grow, 0.137 + grow, 0.131 + grow), z]), r, true, 30, 4);
  band(0.053, 0.0042, 0.001);
  band(0.07, 0.0022, -0.001);
  const at = mask({});
  const eyes = circle(0.0475, 0.006, 0.034);
  sheet({
    at, u: [-1.5, 1.5], v: [0.05, -0.15], n: [32, 20], color: metal,
    cut: (p) => min(eyes(p), 0.9 * (p[2] + 0.143 - 0.62 * abs(p[0]) ** 1.12)),
  });
  const reach = (x, z, grow = 0) => {
    const m = mask({ grow });
    let lo = 0, hi = 1.5;
    for (let i = 0; i < 22; i++) m((lo + hi) / 2, z)[0] < abs(x) ? (lo = (lo + hi) / 2) : (hi = (lo + hi) / 2);
    const p = m(lo, z);
    return [sign(x) * p[0], p[1], z];
  };
  for (const s of [-1, 1]) {
    wire(trim, Array.from({ length: 18 }, (_, i) => reach(s * (0.0475 + 0.0345 * cos((i * PI) / 9)), 0.006 + 0.0345 * sin((i * PI) / 9), 0.001)), 0.0036, true, 18, 4);
    // A chunky lattice. The eyes stay readable behind it.
    const pitch = 0.0172;
    sheet({
      at: mask({ grow: -0.0035 }), u: s > 0 ? [0.09, 0.84] : [-0.84, -0.09], v: [0.042, -0.03], n: [15, 14],
      color: '#6b4c33', worn: '#b88a55', thick: 0,
      cut: (p) => {
        const X = abs(p[0]) - 0.0475, Z = p[2] - 0.006;
        const row = Math.round(Z / (pitch * 0.866));
        const x = X / pitch - (row % 2 ? 0.5 : 0);
        return min(hypot((x - Math.round(x)) * pitch, Z - row * pitch * 0.866) - 0.0065, 0.036 - hypot(X, Z));
      },
    });
    // Ear guards stand away from the head like small wings.
    sheet({
      at: (a, t) => {
        const out = 0.006 + 0.05 * t ** 2.2;
        return [s * (0.113 + out), mix(-0.036, 0.05, a) + 0.012 * t, 0.044 - 0.125 * t];
      },
      u: [0, 1], v: [0, 1], n: [7, 7], color: metal,
      cut: (p) => 0.052 - hypot((p[1] - 0.012) * 0.95, max(0, -p[2] - 0.035) * 1.05),
    });
    for (const z of [0.03, 0.012]) stud(trim, [s * 0.121, 0.006, z], 0.005);
    // An olive branch runs from the brow round to the nape.
    const stem = (i) => bowl(s * (0.13 + i * 0.215), 0.4 + 0.02 * i);
    wire(trim, Array.from({ length: 9 }, (_, i) => stem(i)), 0.0017, false, 14, 4);
    for (let i = 0; i < 8; i++)
      for (const side of [-1, 1]) {
        const a = s * (0.24 + i * 0.215);
        stud(trim, bowl(a, 0.41 + 0.02 * i + side * 0.075), [0.0128, 0.003, 0.0046], [0, s * (-0.12 - side * 0.55), a], [5, 3]);
      }
    for (const [x, z] of [[0.092, -0.05], [0.066, -0.075], [0.04, -0.095]]) stud(trim, reach(s * x * 0.86, z), 0.0034);
  }
  stud(trim, bowl(0, 0.4), [0.0135, 0.006, 0.0135], [0, 0, 0], [10, 6]);
  sheet({ at: nape({}), u: [1.42, 2 * PI - 1.42], v: [0.05, -0.105], n: [20, 6], color: metal });
}

function secutor({ sheet, wire, stud }, { metal, trim }) {
  const bowl = dome(0.115, 0.134, 0.131, 0.03, 0.165);
  sheet({ at: bowl, u: [-PI, PI], v: [0, 1], n: [34, 12], color: metal });
  sheet({ at: nape({ from: 0.03, w: 0.115, b: 0.131, flare: 0.058 }), u: [1.3, 2 * PI - 1.3], v: [0.03, -0.11], n: [26, 9], color: metal });
  // A blade of a crest: nothing for a net to catch on.
  sheet({
    at: (a, t) => {
      const spine = bowl(0, 0)[1], f = a;
      const y = -cos(f), z = sin(f);
      const r = 1 + 0.17 * sin(f * 0.92 + 0.12) ** 1.4 * (1 - abs(t) ** 1.6);
      return [t * 0.0105, (y < 0 ? -spine : 0.131) * y * r, 0.03 + 0.135 * z * r];
    },
    u: [0.32, 2.95], v: [-1, 1], n: [26, 4], color: metal, worn: trim,
  });
  const at = mask({ w: 0.117, f: 0.138, jaw: 0.078, keel: 0.017, sharp: 0.02 });
  const hole = circle(0.0345, 0.012, 0.0145);
  sheet({
    at, u: [-1.42, 1.42], v: [0.075, -0.152], n: [42, 28], color: metal, worn: trim,
    cut: (p) => {
      const x = abs(p[0]);
      const brow = 0.068 - p[2] - 0.32 * max(0, x - 0.012) * step(0.12, 0.02, x) - 0.012 * step(0.05, 0.1, x);
      const jaw = 0.9 * (p[2] + 0.146 - 0.66 * x ** 1.12);
      const breath = max(abs(x - 0.041) - 0.0125, abs(p[2] + 0.073 - 0.35 * (x - 0.041)) - 0.0026);
      return min(hole(p), brow, jaw, breath);
    },
  });
  for (const s of [-1, 1]) {
    // The wide collar turns blades away from the throat.
    sheet({
      at: (a, t) => {
        const out = 0.004 + 0.062 * t ** 1.8;
        return [...ring(s * a, 0.106 + out, 0.112 + out * 0.8, 0.11 + out), -0.045 - 0.075 * t + 0.012 * sin(a * 2)];
      },
      u: [0.42, 1.95], v: [0, 1], n: [18, 8], color: metal, worn: trim,
      // Rounded where the two halves face each other.
      cut: (p) => 0.62 - hypot(max(0, 0.5 - abs(p[0]) * 5.2) * 1.25, max(0, -p[2] - 0.045) * 6.4),
    });
    stud(trim, [s * 0.1165, -0.006, 0.02], 0.0075, [0, 0, 0], [10, 7]);
    stud(trim, [s * 0.1125, -0.002, -0.03], 0.005);
  }
}

function spaniard({ sheet, wire, stud }, { metal, trim }) {
  const bowl = dome(0.117, 0.137, 0.131, 0.045, 0.157);
  // Three hammered ribs keep the iron from looking like a plain ball.
  const ribbed = (a, t) => {
    const p = bowl(a, t);
    const lift = 0.004 * (exp(-(((abs(p[0]) - 0.05) / 0.006) ** 2)) * step(1, 0.6, abs(p[0]) / 0.06));
    return [p[0], p[1], p[2] + lift];
  };
  sheet({ at: ribbed, u: [-PI, PI], v: [0, 1], n: [32, 9], color: metal });
  // A low comb, notched like a wolf's back.
  sheet({
    at: (f, t) => {
      const y = -cos(f), z = sin(f), saw = 0.5 + 0.5 * ((f * 4.2) % 1);
      const r = 1 + 0.15 * step(0.45, 1, f) * step(2.75, 2.2, f) * saw * (1 - abs(t) ** 1.8) + 0.012;
      return [t * 0.0085, (y < 0 ? 0.137 : 0.131) * y * r, 0.045 + 0.112 * z * r];
    },
    u: [0.4, 2.8], v: [-1, 1], n: [48, 2], color: metal, worn: trim,
  });
  // Brass brow, bent down over the nose.
  const brow = mask({ w: 0.12, f: 0.142, jaw: 0.12, chin: 0.142, keel: 0.01, sharp: 0.025 });
  sheet({
    at: brow, u: [-1.62, 1.62], v: [0.078, 0.004], n: [30, 8], color: trim,
    cut: (p) => {
      const x = abs(p[0]);
      return min(0.066 + 0.012 * step(0.05, 0, x) - p[2], p[2] - 0.041 + 0.032 * exp(-((x / 0.017) ** 2)) - 0.012 * step(0.05, 0.11, x));
    },
  });
  const at = mask({ w: 0.117, f: 0.137, jaw: 0.082, chin: 0.125, keel: 0.017, sharp: 0.026 });
  sheet({
    at, u: [-1.5, 1.5], v: [0.056, -0.155], n: [42, 27], color: metal, worn: trim,
    cut: (p) => {
      const x = abs(p[0]), z = p[2];
      // Slanted eyes: two arcs that meet in points.
      const X = x - 0.041, Z = z - 0.011 - 0.26 * X;
      const eye = -(0.0305 - max(hypot(X, Z - 0.0185), hypot(X, Z + 0.0185)));
      const split = z < -0.028 ? x - 0.0024 : 0.02;
      const slots = [0, 1, 2].map((i) => max(abs(x - 0.04 + 0.003 * i) - 0.0135 + 0.002 * i, abs(z + 0.05 + i * 0.0165 - 0.3 * (x - 0.04)) - 0.0027));
      // Square cheeks with a notch at the throat.
      const jaw = min(z + 0.142 - 0.16 * x, z + 0.108 + 1.5 * x, (0.31 - x + 1.35 * (z + 0.0)) * 0.6);
      return min(eye, split, ...slots, jaw);
    },
  });
  for (const s of [-1, 1]) {
    stud(trim, [s * 0.121, -0.014, 0.036], [0.007, 0.014, 0.014], [0, 0, 0], [12, 8]);
    stud(metal, [s * 0.127, -0.014, 0.036], 0.0052);
    for (let i = 0; i < 4; i++) {
      const p = brow(s * (0.36 + i * 0.29), 0.056);
      stud(metal, p, 0.0036);
    }
  }
  // Overlapping plates guard the neck and leave it free to turn.
  for (let i = 0; i < 4; i++)
    sheet({
      at: (a, t) => [...ring(a, 0.111 + 0.011 * t + 0.0015 * i, 0.13, 0.121 + 0.017 * t + 0.0065 * i), 0.05 - i * 0.036 - 0.042 * t],
      u: [1.36, 2 * PI - 1.36], v: [0, 1], n: [22, 2], color: metal, worn: trim,
    });
}

/** What sets the finer helmets apart from afar. All of it sits on the bowl, clear of the face. */
function regalia({ sheet, stud }, { metal, trim }, level) {
  const blade = (color, from, to, wide, lean = 0) =>
    // A flat feather from `from` to `to`, pointed at the end.
    sheet({
      at: (u, v) => {
        const w = wide * (1 - v ** 1.7) * (0.55 + 0.45 * sin(PI * min(1, v * 1.6 + 0.2)));
        // Lean 1 spreads across the brow. Otherwise the feather is broad seen from the side.
        const y = to[1] - from[1], z = to[2] - from[2], l = hypot(y, z);
        return [mix(from[0], to[0], v) + lean * u * w, mix(from[1], to[1], v) - (1 - lean) * u * w * (z / l), mix(from[2], to[2], v) + (1 - lean) * u * w * (y / l)];
      },
      u: [-1, 1], v: [0, 1], n: [2, 4], color, worn: trim, thick: 0,
    });
  if (level === 4 || level === 7) {
    // A fan of sun rays over the brow.
    const n = level === 7 ? 11 : 7;
    for (let i = 0; i < n; i++) {
      const a = (i / (n - 1) - 0.5) * (level === 7 ? 2.5 : 1.9),
        long = (level === 7 ? 0.125 : 0.075) * (i % 2 ? 0.72 : 1);
      const r = 0.1;
      blade(i % 2 ? metal : trim, [r * sin(a), -0.062, 0.045 + r * cos(a)], [(r + long) * sin(a), -0.036, 0.045 + (r + long) * cos(a)], 0.013, 1);
    }
  }
  if (level === 5 || level === 7)
    // Eagle wings swept back from the temples.
    for (const s of [-1, 1])
      for (let i = 0; i < 5; i++)
        blade(i % 2 ? trim : metal, [s * (0.121 + 0.002 * i), -0.01 + i * 0.004, 0.022 + i * 0.011], [s * (0.158 + 0.006 * i), 0.15 - 0.012 * i, 0.055 + 0.045 * i], 0.027);
  if (level === 6)
    // A row of ice along the crown.
    for (let i = 0; i < 7; i++) {
      const f = 0.75 + i * 0.27,
        y = -0.134 * cos(f),
        z = 0.045 + 0.112 * sin(f),
        long = 0.055 + 0.06 * sin((PI * (i + 0.6)) / 7);
      for (const s of i % 2 ? [-1, 1] : [0])
        blade(i % 2 ? metal : trim, [s * 0.03, y, z - 0.008], [s * 0.058, y * 1.12 + 0.02, z + long * (s ? 0.75 : 1)], 0.015);
    }
  if (level === 7) stud('#fff0a0', [0, -0.139, 0.078], [0.014, 0.009, 0.018], [0, 0, 0], [10, 7]);
}

const designs = { provocator, secutor, spaniard };
const cast = new Map();

// Hammer marks and fine scratches as one small tiling normal map, made once.
let hammered;
function marks() {
  if (hammered) return hammered;
  const n = 128, cells = 9, h = new Float32Array(n * n), data = new Uint8Array(n * n * 4);
  const random = (x, y, k) => {
    const v = sin(((x + cells) % cells) * 127.1 + ((y + cells) % cells) * 311.7 + k * 74.7) * 43758.5453;
    return v - Math.floor(v);
  };
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const X = (x / n) * cells, Y = (y / n) * cells;
      let near = 9;
      for (let j = -1; j < 2; j++)
        for (let i = -1; i < 2; i++) {
          const a = Math.floor(X) + i, b = Math.floor(Y) + j;
          near = min(near, hypot(a + 0.2 + 0.6 * random(a, b, 1) - X, b + 0.2 + 0.6 * random(a, b, 2) - Y));
        }
      h[y * n + x] = min(near, 0.75) ** 2;
    }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const at = (i, j) => h[((y + j + n) % n) * n + ((x + i + n) % n)];
      const v = new T.Vector3(at(-1, 0) - at(1, 0), at(0, -1) - at(0, 1), 0.32).normalize();
      [v.x, v.y, v.z].forEach((c, i) => (data[(y * n + x) * 4 + i] = 127.5 + 127.5 * c));
      data[(y * n + x) * 4 + 3] = 255;
    }
  hammered = new T.DataTexture(data, n, n);
  hammered.wrapS = hammered.wrapT = T.RepeatWrapping;
  hammered.minFilter = T.LinearMipmapLinearFilter;
  hammered.magFilter = T.LinearFilter;
  hammered.generateMipmaps = true;
  hammered.anisotropy = 4;
  hammered.needsUpdate = true;
  return hammered;
}

/** The geometry is shared between actors. Only the material belongs to the caller. */
export function helmet(name, level) {
  const { metal, trim, metalness, roughness } = tierOf(level);
  const key = name + level;
  if (!cast.has(key)) {
    const tools = forge();
    designs[name](tools, { metal, trim });
    if (level > 3) regalia(tools, { metal, trim }, level);
    cast.set(key, tools.finish());
  }
  const material = new T.MeshStandardMaterial({
    vertexColors: true, metalness, roughness, side: T.DoubleSide,
    normalMap: marks(), normalScale: new T.Vector2(0.2, 0.2),
  });
  material.onBeforeCompile = ink;
  const mesh = new T.Mesh(cast.get(key), material);
  mesh.name = 'Helmet-' + name;
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
