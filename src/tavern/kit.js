import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function dice(seed) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function sheet(w, h, draw, repeat = true) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  if (repeat) map.wrapS = map.wrapT = T.RepeatWrapping;
  return map;
}
function stains(c, w, h, r, count, colors, size, strength) {
  for (let i = 0; i < count; i++) {
    const x = r() * w,
      y = r() * h,
      s = size * (0.3 + r());
    for (const ox of [-w, 0, w])
      for (const oy of [-h, 0, h]) {
        const g = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, s);
        g.addColorStop(0, colors[i % colors.length]);
        g.addColorStop(1, 'transparent');
        c.globalAlpha = strength;
        c.fillStyle = g;
        c.fillRect(x + ox - s, y + oy - s, 2 * s, 2 * s);
      }
  }
  c.globalAlpha = 1;
}
// Planks run along V. One tile covers 1 x 1 metre.
const woodMap = () =>
  sheet(512, 512, (c, w, h) => {
    const r = dice(5);
    c.fillStyle = '#c89058';
    c.fillRect(0, 0, w, h);
    stains(c, w, h, r, 26, ['#e9b878', '#8c5630'], 150, 0.3);
    for (let i = 0; i < 120; i++) {
      const x = r() * w,
        sway = 3 + r() * 7,
        turn = r() * 6;
      c.strokeStyle = r() < 0.7 ? '#5b2f1a' : '#f2c88b';
      c.globalAlpha = 0.18 + r() * 0.42;
      c.lineWidth = 0.6 + r() * 2.1;
      c.beginPath();
      for (let y = 0; y <= h; y += 16)
        c.lineTo(x + sway * Math.sin((y / h) * Math.PI * 2 + turn), y);
      c.stroke();
    }
    c.globalAlpha = 0.6;
    for (let i = 0; i < 5; i++) {
      const x = r() * w,
        y = 40 + r() * (h - 80);
      for (let j = 1; j < 5; j++) {
        c.beginPath();
        c.ellipse(x, y, j * 3.4, j * 7, 0, 0, 7);
        c.stroke();
      }
    }
  });
// Uneven slabs, 4 x 4 metres.
const slabMap = () =>
  sheet(1024, 1024, (c, w, h) => {
    const r = dice(12);
    c.fillStyle = '#4d342c';
    c.fillRect(0, 0, w, h);
    const rows = 7,
      dy = h / rows;
    for (let j = 0; j < rows; j++) {
      const cuts = [];
      let x = r() * 90;
      const first = x;
      while (x < first + w - 90) {
        cuts.push(x);
        x += 120 + r() * 120;
      }
      cuts.push(first + w);
      for (let i = 0; i < cuts.length - 1; i++) {
        const tone = 0.76 + r() * 0.3,
          warm = r();
        for (const off of [0, -w]) {
          const a = cuts[i] + 4 + off,
            b = cuts[i + 1] - 4 + off,
            t = j * dy + 4,
            u = (j + 1) * dy - 4;
          c.fillStyle = `rgb(${(188 + warm * 20) * tone},${(146 + warm * 6) * tone},${(112 - warm * 10) * tone})`;
          c.beginPath();
          c.roundRect(a, t, b - a, u - t, 9);
          c.fill();
          c.strokeStyle = 'rgba(255,226,176,.35)';
          c.lineWidth = 3;
          c.beginPath();
          c.moveTo(a + 8, u - 8);
          c.lineTo(a + 5, t + 5);
          c.lineTo(b - 10, t + 5);
          c.stroke();
        }
      }
    }
    stains(c, w, h, r, 40, ['#5b3324', '#f0c490'], 140, 0.2);
    c.strokeStyle = '#4a2f28';
    for (let i = 0; i < 34; i++) {
      let x = r() * w,
        y = r() * h;
      c.lineWidth = 1 + r() * 1.6;
      c.globalAlpha = 0.6;
      c.beginPath();
      c.moveTo(x, y);
      for (let k = 0; k < 4; k++) c.lineTo((x += (r() - 0.5) * 60), (y += (r() - 0.3) * 34));
      c.stroke();
    }
    c.globalAlpha = 1;
  });
// Roman wall: ochre plaster over a red painted base, 4 metres wide and 3.6 high.
const wallMap = () =>
  sheet(1024, 922, (c, w, h) => {
    const r = dice(31),
      m = h / 3.6;
    c.fillStyle = '#d9a566';
    c.fillRect(0, 0, w, h);
    stains(c, w, h, r, 46, ['#f3cf92', '#a96a3c', '#e2b06e'], 190, 0.36);
    for (let i = 0; i < 3; i++) {
      // Bare brick where the plaster has fallen away.
      const x = 130 + i * 330 + r() * 90,
        y = 90 + r() * (h * 0.4);
      c.save();
      c.beginPath();
      for (let k = 0; k < 26; k++) {
        const a = (k / 26) * 6.283,
          q = 0.8 + 0.22 * Math.sin(a * 2 + i) + 0.16 * Math.sin(a * 5 + i * 3) + r() * 0.12;
        c.lineTo(x + Math.cos(a) * 58 * q, y + Math.sin(a) * 34 * q);
      }
      c.closePath();
      c.fillStyle = '#5a2f22';
      c.fill();
      c.lineWidth = 5;
      c.strokeStyle = '#7d4a2c';
      c.stroke();
      c.clip();
      for (let q = -4; q < 5; q++)
        for (let k = -4; k < 5; k++) {
          c.fillStyle = ['#a9553a', '#8f4530', '#bd6b46'][(q * 3 + k + 40) % 3];
          c.fillRect(x + k * 34 + (q & 1) * 17, y + q * 13, 31, 10);
        }
      c.restore();
    }
    const base = h - 1.02 * m;
    c.fillStyle = '#8f2a20';
    c.fillRect(0, base, w, h);
    c.fillStyle = '#2b1717';
    c.fillRect(0, base - 12, w, 14);
    c.fillRect(0, h - 0.2 * m, w, 0.2 * m);
    c.fillStyle = '#e4ab4f';
    c.fillRect(0, base - 18, w, 5);
    c.strokeStyle = '#dba24b';
    c.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      c.strokeRect(i * 256 + 24, base + 26, 208, 0.82 * m - 52);
      c.beginPath();
      c.arc(i * 256 + 128, base + 0.41 * m, 26, 0, 7);
      c.stroke();
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        c.beginPath();
        c.moveTo(i * 256 + 128, base + 0.41 * m);
        c.lineTo(i * 256 + 128 + 22 * Math.cos(a), base + 0.41 * m + 22 * Math.sin(a));
        c.stroke();
      }
    }
    c.save();
    c.beginPath();
    c.rect(0, base, w, h);
    c.clip();
    stains(c, w, h, r, 60, ['#5b1813', '#c4553c'], 110, 0.3);
    c.restore();
    c.strokeStyle = '#6d3b26';
    for (let i = 0; i < 22; i++) {
      let x = r() * w,
        y = r() * h * 0.7;
      c.globalAlpha = 0.65;
      c.lineWidth = 1 + r() * 1.7;
      c.beginPath();
      c.moveTo(x, y);
      for (let k = 0; k < 6; k++) c.lineTo((x += (r() - 0.5) * 42), (y += r() * 30));
      c.stroke();
    }
    c.globalAlpha = 1;
  });

export function kit(scene) {
  const matter = (map, roughness, metalness = 0, more = {}) =>
    new T.MeshStandardMaterial({ map, roughness, metalness, vertexColors: true, ...more });
  const materials = {
    wood: matter(woodMap(), 0.72),
    slab: matter(slabMap(), 0.62),
    wall: matter(wallMap(), 0.93),
    clay: matter(null, 0.74),
    metal: matter(null, 0.36, 0.62),
    soft: matter(null, 0.92, 0, { side: T.DoubleSide }),
  };
  const lists = Object.fromEntries(Object.keys(materials).map((k) => [k, []]));
  const r = dice(77);
  const M = new T.Matrix4(),
    Q = new T.Quaternion();
  function put(name, source, color, at = [0, 0, 0], turn = [0, 0, 0], size = 1) {
    const g = source.index ? source.toNonIndexed() : source;
    const n = g.attributes.position.count,
      paint = new Float32Array(n * 3),
      c = new T.Color(color);
    for (let i = 0; i < n; i++) c.toArray(paint, i * 3);
    g.setAttribute('color', new T.BufferAttribute(paint, 3));
    g.applyMatrix4(
      M.compose(
        new T.Vector3(...at),
        Q.setFromEuler(new T.Euler(...turn)),
        new T.Vector3(size, size, size),
      ),
    );
    lists[name].push(g);
  }
  /** A box whose grain follows its longest side. */
  function box(name, [w, h, d], color, at, turn) {
    const g = new T.BoxGeometry(w, h, d).toNonIndexed();
    const p = g.attributes.position,
      n = g.attributes.normal,
      uv = g.attributes.uv;
    const long = w >= h && w >= d ? 0 : h >= d ? 1 : 2,
      ox = r(),
      oy = r();
    for (let i = 0; i < p.count; i++) {
      const xyz = [p.getX(i), p.getY(i), p.getZ(i)],
        nn = [n.getX(i), n.getY(i), n.getZ(i)];
      const face = nn.findIndex((v) => Math.abs(v) > 0.5);
      const rest = [0, 1, 2].filter((a) => a !== face);
      const v = rest.includes(long) ? long : rest[1],
        u = rest.find((a) => a !== v);
      uv.setXY(i, xyz[u] + ox, xyz[v] + oy);
    }
    put(name, g, color, at, turn);
  }
  function lathe(name, rows, color, at, turn, size, steps = 28) {
    const g = new T.LatheGeometry(
      rows.map(([y, x]) => new T.Vector2(x, y)),
      steps,
    );
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i));
    put(name, g, color, at, turn, size);
  }
  const ring = (name, radius, tube, color, at, turn = [Math.PI / 2, 0, 0], arc = 6.2832) =>
    put(name, new T.TorusGeometry(radius, tube, 8, 32, arc), color, at, turn);
  const tube = (name, points, radius, color, at, turn) =>
    put(
      name,
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
        points.length * 5,
        radius,
        7,
      ),
      color,
      at,
      turn,
    );
  const ball = (name, radii, color, at, turn) =>
    put(name, new T.SphereGeometry(1, ...(Math.max(...radii) < 0.08 ? [8, 6] : [14, 10])).scale(...radii), color, at, turn);
  function finish() {
    const meshes = [];
    for (const [name, list] of Object.entries(lists)) {
      if (!list.length) continue;
      const mesh = new T.Mesh(mergeGeometries(list), materials[name]);
      mesh.castShadow = mesh.receiveShadow = true;
      scene.add(mesh);
      meshes.push(mesh);
    }
    return meshes;
  }
  return { put, box, lathe, ring, tube, ball, finish, r };
}
