import * as T from 'three';
import { kit } from './kit.js';
import { bar, seats, tables } from './layout.ts';

const oak = '#a5714a',
  dark = '#6f4430',
  pale = '#d39a62',
  iron = '#4a4247',
  brass = '#d9973f',
  clay = '#b9562f';

export const flames = {
  lamps: [
    [-2.5, 2.3, -1.45],
    [-0.35, 2.3, -1.45],
    [2.3, 2.42, 0.35],
  ],
  candles: tables.map(({ x, z }) => [x + 0.05, 0.93, z - 0.02]),
  hearth: [-4.42, 0.42, -0.45],
};

export function furnish(scene) {
  const { put, box, lathe, ring, tube, ball, finish, r } = kit(scene);
  const shade = (color, spread = 0.2) =>
    '#' + new T.Color(color).multiplyScalar(1 - spread / 2 + r() * spread).getHexString();

  // Floor and walls
  {
    const floor = new T.PlaneGeometry(10.4, 8.4);
    const uv = floor.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2.6, uv.getY(i) * 2.1);
    put('slab', floor, '#ffffff', [0, 0, 0.7], [-Math.PI / 2, 0, 0]);
  }
  const wall = (w, holes, at, turn) => {
    const s = new T.Shape([
      new T.Vector2(0, 0),
      new T.Vector2(w, 0),
      new T.Vector2(w, 3.6),
      new T.Vector2(0, 3.6),
    ]);
    for (const [x, half, sill, spring] of holes) {
      const p = new T.Path();
      p.moveTo(x - half, sill);
      p.lineTo(x + half, sill);
      p.lineTo(x + half, spring);
      p.absarc(x, spring, half, 0, Math.PI, false);
      p.lineTo(x - half, sill);
      s.holes.push(p);
    }
    const g = new T.ExtrudeGeometry(s, { depth: 0.34, bevelEnabled: false, curveSegments: 20 });
    const p = g.attributes.position,
      uv = g.attributes.uv,
      n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const side = Math.abs(n.getZ(i)) < 0.5;
      uv.setXY(i, (p.getX(i) + (side ? p.getZ(i) : 0)) / 4, side ? 0.55 : p.getY(i) / 3.6);
    }
    put('wall', g, '#ffffff', at, turn);
  };
  const arches = [
    [6.95, 0.62, 0.98, 2.02],
    [8.55, 0.62, 0.98, 2.02],
  ];
  wall(9.8, arches, [-4.9, 0, -3.44], [0, 0, 0]);
  wall(8, [], [-4.9, 0, 4.6], [0, Math.PI / 2, 0]);
  wall(8, [[3.1, 0.62, 0, 1.85]], [4.9, 0, -3.4], [0, -Math.PI / 2, 0]);
  // Carved stone around the arches
  for (const [x, half, sill, spring] of arches) {
    const cx = x - 4.9;
    box('clay', [half * 2 + 0.36, 0.11, 0.5], '#d9b98c', [cx, sill - 0.05, -3.12]);
    for (let i = 0; i < 9; i++) {
      const a = (Math.PI * (i + 0.5)) / 9;
      box('clay', [0.2, 0.225, 0.09], shade('#dcbc8e'), [
        cx + (half + 0.09) * Math.cos(a),
        spring + (half + 0.09) * Math.sin(a),
        -3.08,
      ], [0, 0, a]);
    }
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++)
        box('clay', [0.2, 0.25, 0.09], shade('#d5b384'), [cx + s * (half + 0.09), sill + 0.13 + i * 0.26, -3.08]);
  }
  // Drapes
  for (const [x, s] of [
    [1.22, 1],
    [4.62, -1],
  ]) {
    const g = new T.PlaneGeometry(0.62, 2.5, 26, 20),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / 0.62 + 0.5,
        v = p.getY(i) / 2.5 + 0.5;
      const tie = 1 - 0.62 * Math.exp(-(((v - 0.42) / 0.16) ** 2)) - 0.1 * (1 - v);
      p.setX(i, s * ((u - 0.5) * 0.62 * tie - 0.1 * Math.exp(-(((v - 0.42) / 0.2) ** 2))));
      p.setZ(i, 0.055 * Math.sin(u * 27) * (0.45 + 0.55 * tie));
    }
    g.computeVertexNormals();
    put('soft', g, '#9d2523', [x, 1.72, -2.98]);
    ring('metal', 0.13, 0.018, brass, [x - 0.08 * s, 1.52, -2.98], [Math.PI / 2, 0, 0]);
  }
  tube('metal', [[0.95, 2.98, -2.98], [2.9, 2.98, -2.98], [4.85, 2.98, -2.98]], 0.022, brass);

  // Roof timbers
  for (let i = 0; i < 6; i++) box('wood', [9.8, 0.2, 0.2], shade(dark), [0, 3.38, -2.75 + i * 1.12]);
  for (const x of [-3.3, 0.85, 4.1]) box('wood', [0.24, 0.26, 7], shade(dark), [x, 3.14, 0]);
  for (const [x, z] of [[0.85, -2.98], [-4.72, -2.98]]) {
    box('wood', [0.24, 3.1, 0.24], shade(oak), [x, 1.55, z]);
    box('wood', [0.36, 0.12, 0.36], shade(dark), [x, 2.95, z]);
  }

  // Bar: painted masonry with a heavy oak top
  const width = bar.right - bar.left,
    mid = (bar.right + bar.left) / 2;
  box('clay', [width - 0.12, bar.top - 0.1, 0.44], '#7e2a20', [mid, (bar.top - 0.1) / 2, bar.z - 0.04]);
  box('clay', [width - 0.04, 0.14, 0.5], '#3a2322', [mid, 0.07, bar.z - 0.02]);
  for (let i = 0; i < 6; i++)
    box('wood', [width + 0.12, 0.09, 0.104], shade(pale, 0.3), [mid, bar.top - 0.045, bar.z - 0.29 + i * 0.106]);
  box('metal', [width + 0.13, 0.024, 0.012], brass, [mid, bar.top - 0.075, bar.z + 0.3]);
  for (let i = 0; i < 5; i++) {
    const w = (width - 0.2) / 5,
      x = bar.left + 0.1 + w * (i + 0.5),
      z = bar.z + 0.185;
    for (const [sx, sy, ax, ay] of [
      [w - 0.14, 0.02, 0, 0.32],
      [w - 0.14, 0.02, 0, -0.32],
      [0.02, 0.66, (w - 0.14) / 2, 0],
      [0.02, 0.66, -(w - 0.14) / 2, 0],
    ])
      box('metal', [sx, sy, 0.012], '#c98f3e', [x + ax, 0.57 + ay, z]);
    // A gilded wreath on every panel
    for (let k = 0; k < 18; k++) {
      const a = Math.PI / 2 + 0.36 + (k / 17) * (Math.PI * 2 - 0.72);
      ball('metal', [0.016, 0.042, 0.007], k % 2 ? '#e8b557' : '#b97c31', [
        x + 0.17 * Math.cos(a),
        0.57 + 0.17 * Math.sin(a),
        z,
      ], [0, 0, a + 0.5]);
    }
    ball('metal', [0.035, 0.035, 0.012], '#e8b557', [x, 0.57, z]);
  }

  // Vessels
  const jar = (at, size, color, name = 'clay') => {
    lathe(name, [
      [0, 0.001], [0, 0.052], [0.03, 0.062], [0.12, 0.108], [0.22, 0.128], [0.31, 0.112],
      [0.37, 0.066], [0.41, 0.045], [0.47, 0.045], [0.5, 0.062], [0.515, 0.056], [0.5, 0.036], [0.44, 0.03],
    ], color, at, [0, r() * 6, 0], size);
    const [x, y, z] = at;
    for (const s of [-1, 1])
      tube(name, [
        [s * 0.04 * size, 0.47 * size, 0], [s * 0.125 * size, 0.46 * size, 0],
        [s * 0.142 * size, 0.38 * size, 0], [s * 0.095 * size, 0.31 * size, 0],
      ], 0.013 * size, color, [x, y, z]);
    for (const h of [0.2, 0.245]) ring('clay', (0.127 - (h - 0.2) * 0.1) * size, 0.006 * size, '#3c1f1b', [x, y + h * size, z]);
  };
  const mug = (at, color = clay) =>
    lathe('clay', [
      [0, 0.001], [0, 0.034], [0.05, 0.038], [0.1, 0.042], [0.1, 0.036], [0.075, 0.034], [0.074, 0.001],
    ], color, at, [0, 0, 0], 1, 16);
  const barrel = (at, turn, size = 1) => {
    const place = new T.Matrix4().compose(
      new T.Vector3(...at),
      new T.Quaternion().setFromEuler(new T.Euler(...turn)),
      new T.Vector3(1, 1, 1),
    );
    const on = (x, y, z) => new T.Vector3(x * size, y * size, z * size).applyMatrix4(place).toArray();
    lathe('wood', [
      [-0.4, 0.25], [-0.3, 0.29], [-0.12, 0.325], [0.12, 0.325], [0.3, 0.29], [0.4, 0.25],
      [0.4, 0.222], [0.365, 0.22], [0.365, 0.001],
    ], shade(oak), on(0, 0, 0), turn, size, 26);
    for (const [y, q] of [[-0.31, 0.29], [-0.13, 0.328], [0.13, 0.328], [0.31, 0.29]]) {
      lathe('metal', [[-0.022, q], [-0.022, q + 0.009], [0.022, q + 0.009], [0.022, q]], iron, on(0, y, 0), turn, size, 26);
    }
    ball('metal', [0.028 * size, 0.028 * size, 0.05 * size], brass, on(0, 0.42, 0.13), turn);
  };
  // Three barrels lie on a rack behind the bar
  for (const [x, y] of [[-4.05, 0.62], [-3.33, 0.62], [-3.69, 1.23]]) barrel([x, y, -2.78], [Math.PI / 2, 0, 0], 1);
  for (const y of [0.22]) box('wood', [1.6, 0.14, 0.5], shade(dark), [-3.69, y, -2.8]);
  for (const x of [-4.35, -3.69, -3.03]) box('wood', [0.12, 0.3, 0.5], shade(dark), [x, 0.15, -2.8]);
  // Shelves
  for (const [y, from, to] of [[1.62, -2.75, 0.62], [2.24, -4.5, 0.62]]) {
    box('wood', [to - from, 0.06, 0.34], shade(pale), [(from + to) / 2, y, -2.92]);
    for (let x = from + 0.2; x < to; x += 0.78)
      tube('metal', [[x, y - 0.03, -2.78], [x, y - 0.16, -2.84], [x, y - 0.26, -3.08]], 0.014, iron);
  }
  const glaze = [clay, '#cf7a43', '#8f3d28', '#39777a', '#d8b27a', '#6a2f2c'];
  for (let i = 0; i < 10; i++) {
    const x = -4.25 + i * 0.5;
    if (Math.abs(x + 1.45) > 0.2) jar([x, 2.27, -2.92], 0.78 + r() * 0.36, glaze[Math.floor(r() * 6)]);
  }
  for (let i = 0; i < 8; i++) {
    const x = -2.6 + i * 0.43;
    if (i % 3 === 1)
      for (let k = 0; k < 4; k++) lathe('clay', [[0, 0.03], [0.012, 0.06], [0.03, 0.105], [0.036, 0.1], [0.02, 0.05], [0.02, 0.001]], glaze[k % 3], [x, 1.65 + k * 0.02, -2.92]);
    else if (i % 3) jar([x, 1.65, -2.92], 0.5 + r() * 0.24, glaze[Math.floor(r() * 6)]);
    else for (let k = 0; k < 3; k++) mug([x - 0.1 + k * 0.1, 1.65, -2.9 + (k % 2) * 0.06], glaze[k]);
  }
  // On the bar
  jar([-3.28, bar.top, bar.z - 0.06], 0.72, '#cf7a43');
  jar([0.3, bar.top, bar.z - 0.14], 0.62, '#39777a');
  for (const x of [-1.98, -1.84, -1.9]) mug([x, bar.top, bar.z - 0.1 + 0.12 * (x === -1.9)], '#cf7a43');
  const bowl = (x, y, z, food) => {
    lathe('clay', [[0, 0.05], [0.015, 0.05], [0.05, 0.11], [0.066, 0.135], [0.062, 0.12], [0.03, 0.06], [0.03, 0.001]], '#d8b27a', [x, y, z]);
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4,
        q = 0.088 * Math.sqrt(i / 16);
      ball('clay', [0.024, 0.023, 0.024], food[i % food.length], [x + q * Math.cos(a), y + 0.068 - q * 0.12, z + q * Math.sin(a)]);
    }
  };
  bowl(-0.18, bar.top, bar.z + 0.02, ['#596b2e', '#3f4d24', '#7c8a3c']);

  // Tables, benches and what stands on them
  tables.forEach(({ x, z, w, d }, n) => {
    for (let i = 0; i < 5; i++)
      box('wood', [w, 0.055, d / 5 - 0.006], shade(pale, 0.3), [x, 0.732, z - d / 2 + (d / 5) * (i + 0.5)]);
    for (const s of [-1, 1]) {
      box('wood', [0.09, 0.09, d - 0.1], shade(dark), [x + s * (w / 2 - 0.17), 0.66, z]);
      for (const k of [-1, 1])
        box('wood', [0.085, 0.66, 0.085], shade(oak), [x + s * (w / 2 - 0.17), 0.33, z + k * (d / 2 - 0.12)], [k * 0.07, 0, 0]);
    }
    box('wood', [w - 0.34, 0.07, 0.05], shade(dark), [x, 0.26, z]);
    lathe('clay', [[0, 0.001], [0, 0.07], [0.012, 0.075], [0.022, 0.03], [0.09, 0.026], [0.09, 0.001]], '#c07a3a', [x + 0.05, 0.76, z - 0.02]);
    lathe('soft', [[0, 0.024], [0.06, 0.022], [0.066, 0.001]], '#f3dfb0', [x + 0.05, 0.85, z - 0.02], undefined, 1, 12);
    if (n !== 1) jar([x - 0.2, 0.76, z + 0.2], 0.5, n ? '#39777a' : '#cf7a43');
    bowl(x + 0.36, 0.76, z + 0.16, n ? ['#6b2347', '#4a1a3c', '#8d3460'] : ['#c7762f', '#8a3c21', '#d9a04a']);
    // Bread
    ball('clay', [0.115, 0.055, 0.08], '#c98744', [x - 0.02 - 0.3 * (n === 1), 0.8, z + 0.17], [0, n, 0]);
    for (const k of [-1, 0, 1]) ball('clay', [0.012, 0.006, 0.055], '#f0c886', [x - 0.02 - 0.3 * (n === 1) + k * 0.045, 0.848, z + 0.17], [0, n + 0.3, 0]);
  });
  // A red runner hangs over the front of the nearest table
  for (const n of [2]) {
    const { x, z, d } = tables[n];
    box('soft', [0.5, 0.008, d + 0.03], '#a32a25', [x - 0.42, 0.765, z]);
    box('soft', [0.5, 0.3, 0.01], '#a32a25', [x - 0.42, 0.62, z + d / 2 + 0.012]);
    box('metal', [0.5, 0.025, 0.014], brass, [x - 0.42, 0.5, z + d / 2 + 0.014]);
  }
  for (const seat of seats) {
    const high = seat.stool ? 0.75 : 0.41,
      { x, z, turn } = seat;
    lathe('wood', [[high - 0.05, 0.001], [high - 0.05, 0.17], [high - 0.035, 0.185], [high - 0.008, 0.185], [high, 0.17], [high, 0.001]], shade(pale), [x, 0, z]);
    for (let i = 0; i < 3; i++) {
      const a = turn + (i * 2 * Math.PI) / 3;
      box('wood', [0.05, high, 0.05], shade(oak), [x + 0.135 * Math.sin(a), high / 2 - 0.02, z + 0.135 * Math.cos(a)], [0.14 * Math.cos(a), 0, -0.14 * Math.sin(a)]);
    }
    if (seat.stool) ring('metal', 0.172, 0.011, iron, [x, 0.3, z]);
  }

  // Hearth on the left wall
  {
    const [x, , z] = flames.hearth;
    box('clay', [0.72, 0.16, 1.7], '#8d6d59', [x + 0.02, 0.08, z]);
    for (const s of [-1, 1])
      for (let i = 0; i < 6; i++)
        box('clay', [0.56, 0.215, 0.27], shade('#a9836a', 0.28), [x - 0.12, 0.27 + i * 0.22, z + s * 0.64]);
    box('wood', [0.68, 0.16, 1.72], shade(dark), [x - 0.06, 1.55, z]);
    for (let i = 0; i < 6; i++)
      box('clay', [0.46 - i * 0.045, 0.25, 1.42 - i * 0.13], shade('#a9836a', 0.24), [x - 0.2, 1.75 + i * 0.26, z]);
    box('clay', [0.05, 1.3, 1.1], '#20120f', [x - 0.42, 0.8, z]);
    for (const [dz, dy, a] of [[-0.12, 0.23, 0.2], [0.12, 0.23, -0.25], [0, 0.32, 0.05]])
      put('wood', new T.CylinderGeometry(0.06, 0.07, 0.7, 10), '#4f2b1d', [x, dy, z + dz], [Math.PI / 2, 0, a]);
    // Cooking pot
    lathe('metal', [[0, 0.001], [0.01, 0.1], [0.1, 0.165], [0.2, 0.15], [0.23, 0.165], [0.22, 0.14], [0.2, 0.001]], '#4a3a38', [x + 0.02, 0.72, z]);
    tube('metal', [[0, 0.93, -0.15], [0, 1.16, 0], [0, 0.93, 0.15]], 0.012, iron, [x + 0.02, 0, z]);
    tube('metal', [[0, 1.12, 0], [0, 1.3, 0], [0, 1.5, 0]], 0.01, iron, [x + 0.02, 0, z]);
    jar([x + 0.02, 1.63, z - 0.52], 0.6, '#39777a');
    jar([x + 0.04, 1.63, z + 0.5], 0.5, '#cf7a43');
    ring('metal', 0.23, 0.02, brass, [x + 0.16, 2.2, z], [0, Math.PI / 2, 0]);
    ball('metal', [0.03, 0.2, 0.2], '#a9402c', [x + 0.13, 2.2, z]);
  }

  // Lanterns
  for (const [x, y, z] of flames.lamps) {
    tube('metal', [[x, y + 0.26, z], [x, y + 0.6, z], [x, 3.3, z]], 0.009, iron);
    lathe('metal', [[0.12, 0.14], [0.14, 0.13], [0.2, 0.06], [0.25, 0.025], [0.27, 0.001]], brass, [x, y, z], undefined, 1, 8);
    lathe('metal', [[-0.15, 0.001], [-0.15, 0.1], [-0.12, 0.115], [-0.115, 0.001]], brass, [x, y, z], undefined, 1, 8);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      tube('metal', [[0.1 * Math.cos(a), -0.12, 0.1 * Math.sin(a)], [0.122 * Math.cos(a), 0, 0.122 * Math.sin(a)], [0.13 * Math.cos(a), 0.12, 0.13 * Math.sin(a)]], 0.007, brass, [x, y, z]);
    }
  }

  // Vine along the front beams and over the arches, garlic and herbs over the bar
  const leaf = new T.Shape();
  leaf.moveTo(0, -0.02);
  for (const [a, q] of [[-0.5, 0.05], [-0.95, 0.105], [-0.62, 0.075], [-0.35, 0.13], [-0.16, 0.085], [0, 0.15], [0.16, 0.085], [0.35, 0.13], [0.62, 0.075], [0.95, 0.105], [0.5, 0.05]])
    leaf.lineTo(Math.sin(a * 1.7) * q, Math.cos(a * 1.7) * q);
  const greens = ['#5f7f2c', '#7d9a35', '#46642a', '#94a83f'];
  const vine = (points, density) => {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    put('wood', new T.TubeGeometry(path, 40, 0.017, 6), dark);
    const count = Math.round(path.getLength() * density);
    for (let i = 0; i < count; i++) {
      const p = path.getPointAt(i / count);
      put('soft', new T.ShapeGeometry(leaf), greens[Math.floor(r() * 4)], [
        p.x + (r() - 0.5) * 0.2, p.y - 0.03 + (r() - 0.7) * 0.2, p.z + r() * 0.14,
      ], [(r() - 0.5) * 0.9, (r() - 0.5) * 1.1, Math.PI + (r() - 0.5) * 1.7], 0.75 + r() * 0.55);
      if (i % 11 === 5)
        for (let k = 0; k < 17; k++) {
          const t = Math.sqrt(k / 17);
          ball('clay', [0.025, 0.026, 0.025], ['#5b2450', '#7a3565', '#431a3f'][k % 3], [
            p.x + (1 - t) * 0.062 * Math.cos(k * 2.4), p.y - 0.11 - t * 0.2, p.z + 0.07 + (1 - t) * 0.05 * Math.sin(k * 2.4),
          ]);
        }
    }
  };
  vine([[0.9, 2.95, -2.94], [2.05, 3.1, -2.9], [2.9, 2.96, -2.9], [3.7, 3.1, -2.9], [4.7, 2.9, -2.9]], 26);
  vine([[0.85, 3.0, -2.8], [0.95, 2.4, -2.82], [0.82, 1.8, -2.82], [0.93, 1.3, -2.82]], 17);
  vine([[-4.7, 3.16, 1.72], [-3.1, 3.02, 1.78], [-1.3, 3.18, 1.74], [0.9, 3.0, 1.8], [2.8, 3.18, 1.74], [4.7, 3.02, 1.74]], 17);
  for (const [x, z] of [[-3.0, -1.7], [-1.65, -1.7], [-1.1, -1.7], [0.2, -1.7]]) {
    tube('wood', [[x, 3.3, z], [x, 3.0, z], [x + 0.01, 2.72, z]], 0.008, pale);
    const garlic = x > -2 && x < -1.2;
    for (let k = 0; k < (garlic ? 9 : 26); k++)
      ball(garlic ? 'clay' : 'soft', garlic ? [0.04, 0.043, 0.04] : [0.011, 0.075, 0.013], garlic ? '#ecdcc0' : greens[k % 4], [
        x + 0.045 * Math.cos(k * 2.4), 2.97 - k * (garlic ? 0.032 : 0.011), z + 0.045 * Math.sin(k * 2.4),
      ], garlic ? [0, 0, 0] : [0.5 * Math.sin(k), 0, 0.55 * Math.cos(k * 2.4)]);
  }

  // Corners: jars, sacks, a barrel by the wall
  jar([-4.45, 0, 2.55], 2.1, clay);
  jar([-3.95, 0, 2.95], 1.5, '#cf7a43');
  jar([4.5, 0, -2.75], 1.9, clay);
  barrel([1.25, 0.41, -2.72], [0, 0.6, 0]);
  mug([1.2, 0.82, -2.66], '#39777a');
  return finish();
}
