import * as T from 'three';

// The marching boot of the legions, in the bind pose of the left foot: metres, z up, toes at -y.
const mid = 0.197;
// y, half width, height over the sole, and the lean toward the big toe.
const last = [
  [0.063, 0.017, 0.03, 0],
  [0.038, 0.042, 0.082, 0],
  [-0.028, 0.047, 0.101, 0],
  [-0.062, 0.049, 0.088, 0],
  [-0.13, 0.058, 0.058, 0.001],
  [-0.163, 0.059, 0.047, 0.002],
  [-0.193, 0.054, 0.039, 0.005],
  [-0.217, 0.043, 0.031, 0.008],
  [-0.241, 0.008, 0.01, 0.013],
];
const sole = 0.014;
const at = (y) => {
  const i = Math.max(1, last.findIndex((r) => r[0] <= y)),
    a = last[i - 1],
    b = last[i],
    t = (y - a[0]) / (b[0] - a[0]);
  return a.map((v, k) => v + (b[k] - v) * t);
};
/** Across the foot from the outer edge over the instep to the inner edge. */
const arch = ([y, w, h, lean], a, grow = 0) => {
  const c = Math.cos(a),
    s = Math.sin(a);
  return [
    mid - lean + (w + grow) * Math.sign(c) * Math.abs(c) ** 0.72,
    y,
    sole - 0.004 + (h + grow) * s ** 0.8,
  ];
};

function surface() {
  const P = [], C = [], I = [];
  /** A strip of rows. Every row has the same number of points. */
  function skin(rows, color, closed = false) {
    const start = P.length / 3,
      n = rows[0].length;
    for (const [j, row] of rows.entries())
      for (const p of row) {
        P.push(...p);
        C.push(...(typeof color === 'function' ? color(j, p) : color));
      }
    const faces = [];
    for (let j = 0; j < rows.length - 1; j++)
      for (let i = 0; i < n - (closed ? 0 : 1); i++) {
        const a = start + j * n + i,
          b = start + j * n + ((i + 1) % n);
        faces.push([a, a + n, b], [b, a + n, b + n]);
      }
    // Whichever way the rows ran, the outside of a strip faces away from its middle.
    const point = (i) => new T.Vector3().fromArray(P, i * 3),
      heart = new T.Vector3();
    for (let i = start; i < P.length / 3; i++) heart.add(point(i));
    heart.divideScalar(rows.length * n);
    let out = 0;
    for (const [a, b, c] of faces) {
      const p = point(a);
      out += point(b).sub(p).cross(point(c).sub(p)).dot(p.sub(heart));
    }
    for (const [a, b, c] of faces) I.push(...(out < 0 ? [a, c, b] : [a, b, c]));
  }
  function finish(mirror) {
    const g = new T.BufferGeometry();
    const p = mirror ? P.map((v, i) => (i % 3 ? v : -v)) : P,
      index = [...I];
    if (mirror) for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]];
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(p.flatMap((v, i) => (i % 3 ? [v * 5] : [])), 2));
    g.setIndex(index);
    g.computeVertexNormals();
    g.computeBoundingBox();
    return g;
  }
  return { skin, finish };
}
const arc = (n, f) => Array.from({ length: n }, (_, i) => f(i / (n - 1)));
const loop = (n, f) => Array.from({ length: n }, (_, i) => f((i * 2 * Math.PI) / n));

function build(hide, metal) {
  const dark = hide.map((v) => v * 0.4),
    pale = hide.map((v) => v * 1.3);
  const leather = surface(),
    trim = surface();
  // Worn paler over the instep, dark where it meets the sole.
  leather.skin(
    last.map((row) => arc(7, (t) => arch(row, t * Math.PI))),
    (_, p) => hide.map((v) => v * (0.62 + 0.62 * Math.min(1, (p[2] - sole) / 0.05))),
  );
  leather.skin(
    [
      [0.07, 0.047, 0.05, 0.004],
      [0.13, 0.055, 0.058, -0.005],
    ].map(([z, rx, ry, y]) => loop(11, (a) => [mid + rx * Math.cos(a), y + ry * Math.sin(a), z])),
    pale,
    true,
  );
  // The sole follows the foot and stands out all round.
  const edge = (z, grow) => [
    ...last.map(([y, w, , lean]) => [mid - lean + w + grow, y, z]),
    ...[...last].reverse().map(([y, w, , lean]) => [mid - lean - w - grow, y, z]),
  ];
  const floor = edge(-0.005, 0.002);
  leather.skin([floor.map(([, y]) => [mid, y, -0.005]), floor, edge(sole, 0.004), edge(sole + 0.001, -0.003)], dark, true);
  // Two straps over the instep and one round the ankle carry the metal of the level.
  for (const y of [-0.06, -0.115])
    trim.skin(
      [-0.0075, 0, 0.0075].map((d, k) => arc(7, (t) => arch(at(y + d), t * Math.PI, k === 1 ? 0.0055 : 0.001))),
      metal,
    );
  trim.skin(
    [
      [0.1, 0.05, 0.054],
      [0.109, 0.0565, 0.0605],
      [0.117, 0.0525, 0.056],
    ].map(([z, rx, ry]) => loop(11, (a) => [mid + rx * Math.cos(a), -0.002 + ry * Math.sin(a), z])),
    metal,
    true,
  );
  return [leather, trim];
}

let cast;
/** Leather and metal of one boot. Every actor shares them, so nobody may dispose of them. */
export function caliga(side) {
  if (!cast) {
    const parts = build([0.12, 0.03, 0.017], [0.455, 0.122, 0.016]);
    cast = { l: parts.map((p) => p.finish(false)), r: parts.map((p) => p.finish(true)) };
  }
  return cast[side];
}
