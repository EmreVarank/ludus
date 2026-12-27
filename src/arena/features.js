import * as T from 'three';
import { faceVertex } from './expression.js';
import { landmarks } from './eyes.js';
import { ink } from './athlete.js';
import { fitted } from './fitted.js';

// Paint on the undeformed face in MPFB coordinates. The skin carries the paint through every pose.
function complexion(style) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const c = canvas.getContext('2d');
  c.translate(512, 512);
  c.scale(5.12, -5.12);
  const woman = style.woman;
  const hair = style.hair || '#321d16';
  const brow = new T.Color(hair).multiplyScalar(0.42).lerp(new T.Color('#361912'), 0.33);
  const line = (d, color) => {
    c.fillStyle = color;
    c.fill(new Path2D(d));
  };
  function wash(x, y, w, h, color) {
    c.save();
    c.translate(x, y);
    c.scale(w, h);
    const grad = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    grad.addColorStop(0, color);
    grad.addColorStop(1, color.slice(0, 7) + '00');
    c.fillStyle = grad;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  const mark = landmarks[woman ? 'woman' : 'man'];
  const [eyeX, eyeY] = mark.eye;
  const strand = (x, y, dx, dy, width, color) => {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + dx * 0.6, y + dy * 0.35, x + dx, y + dy);
    c.stroke();
  };
  const outline = (points) => {
    c.beginPath();
    points.forEach(([x, y], i) => {
      const next = points[i + 1];
      if (!i) c.moveTo(x, y);
      else if (next) c.quadraticCurveTo(x, y, (x + next[0]) / 2, (y + next[1]) / 2);
      else c.lineTo(x, y);
    });
    c.stroke();
  };
  // Warm the forehead, cheeks and nose, cool the jaw. All paint stays soft here:
  // the modelled brow, lids and lips cast the hard shadows themselves.
  wash(0, 44, 46, 20, '#ffc88a1c');
  wash(0, mark.nose - 21, 11, 10, '#b8432a30');
  wash(0, mark.mouth - 76, 34, 14, '#5a3b3a1c');
  c.lineCap = 'round';
  for (const sign of [-1, 1]) {
    c.save();
    c.scale(sign, 1);
    wash(40, mark.nose - 22, 21, 17, '#b03a2434');
    wash(eyeX, eyeY + 6.5, 17, 6, '#4a1a126b');
    wash(eyeX - 13, eyeY - 1, 8, 9, '#5a201640');
    wash(eyeX, eyeY - 8, 15, 5, '#6b2a2030');
    // Lashes follow the measured rim of the modelled lids.
    c.strokeStyle = '#1a0a08e0';
    c.lineWidth = woman ? 2.3 : 1.7;
    outline(mark.upper);
    c.strokeStyle = '#4a1c14a0';
    c.lineWidth = 0.7;
    outline(mark.lower);
    if (woman)
      for (let j = 0; j < 7; j++) strand(33 + j, 15.2 - j * 0.35, 1.6 + j * 0.25, 1.9, 0.45, '#1a0a08c0');
    // Brow hairs rise at the bridge, then lie down towards the temple.
    c.translate(0, mark.brow + sign * [0.6, 0.3, 0.9, -0.3][style.face ?? 0]);
    const full = woman ? 0.62 : 1;
    const ridge = (t) => [
      (woman ? 12.5 : 11.5) + 40 * t,
      (woman ? 29.5 : 27.5) + (woman ? 7.6 : 6.6) * Math.sin(Math.min(1, t * 1.1) * 2.1) - 2.4 * t,
    ];
    for (let j = 0; j < 9; j++) {
      const [x, y] = ridge(j / 9);
      wash(x + 1, y + 0.3, 6.5, (4.6 - 0.26 * j) * full, '#2a130d70');
    }
    for (let j = 0; j < 260; j++) {
      const t = (j * 0.61803) % 1,
        across = ((j * 0.7549) % 1) - 0.5;
      const [x, y] = ridge(t);
      const thick = 7.6 * full * (1 - 0.7 * t ** 1.8) * (0.55 + 0.45 * Math.min(1, t * 7));
      const lie = Math.min(1, 0.18 + t * 1.5);
      c.globalAlpha = 0.5 + 0.4 * ((j * 0.317) % 1);
      strand(x, y + across * thick, 1 + 3.7 * lie, 3 * (1 - lie) - across * 1.6 - 1.3 * t, 0.62, brow.getStyle());
    }
    c.globalAlpha = 1;
    c.restore();
  }
  // Nostrils and the shade under the nose and the lower lip.
  for (const sign of [-1, 1]) wash(sign * 8, mark.nose - 33.5, 4.6, 2.6, '#2c0d0a96');
  wash(0, mark.nose - 38, 15, 4, '#55241c42');
  c.translate(0, mark.mouth);
  wash(0, -70, 16, 4, '#3b140e52');
  if (style.beard) {
    for (let i = 0; i < 680; i++) {
      const x = 50 * Math.sin(i * 73.34),
        y = -47 - 47 * ((i * 0.61803) % 1) + x * x * 0.012;
      if (Math.abs(x) < 26 && y > -68 && y < -45) continue;
      c.fillStyle = i % 4 ? '#2816156b' : '#1b0e0d8c';
      c.fillRect(x, y, 0.57, 1.38);
    }
  }
  if (style.beard === 2) {
    line(
      'M-28 -60 Q-15 -39 -1 -42 L-2 -46.5 Q-17 -48 -28 -60 M28 -60 Q15 -39 1 -42 L2 -46.5 Q17 -48 28 -60',
      hair,
    );
  }
  // Lips meet at the modelled groove. A blurred edge keeps them from reading as stickers.
  c.save();
  c.filter = 'blur(2.6px)';
  line(
    'M-26 -55.6 Q-15 -49.5 -5 -46.6 Q0 -48.4 5 -46.6 Q15 -49.5 26 -55.6 Q14 -65.8 0 -66.4 Q-14 -65.8 -26 -55.6',
    woman ? '#a0342fb8' : '#93402f78',
  );
  c.filter = 'blur(1.1px)';
  line(
    'M-26 -55.8 Q-13 -54.6 -5 -55 Q0 -56 5 -55 Q13 -54.6 26 -55.8 Q13 -56.8 5 -56.6 Q0 -57.3 -5 -56.6 Q-13 -56.8 -26 -55.8',
    '#2e0d0ac8',
  );
  c.restore();
  wash(0, -61.5, 11, 2.6, '#ffb99a3c');
  for (const sign of [-1, 1]) wash(sign * 27, -56, 4, 3.4, '#44190e5c');
  return canvas;
}

// Pores and shallow creases. They fade out before they can shimmer at arena distance.
const skinShader = `
float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float grain(vec3 p){
  vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1.,0.,0.)),f.x),mix(hash(i+vec3(0.,1.,0.)),hash(i+vec3(1.,1.,0.)),f.x),f.y),
    mix(mix(hash(i+vec3(0.,0.,1.)),hash(i+vec3(1.,0.,1.)),f.x),mix(hash(i+vec3(0.,1.,1.)),hash(i+vec3(1.,1.,1.)),f.x),f.y),f.z);
}
`;
const skinRelief = `
  {
    vec3 q=bindPoint*620.;
    float near=1.-smoothstep(.35,1.1,length(fwidth(q)));
    float height=near*.00009*grain(q)+.00013*grain(bindPoint*150.)*(1.-smoothstep(.4,1.2,length(fwidth(bindPoint*150.))));
    #ifndef USE_NORMALMAP
    if(cloth>0.)height=.0011*sin(bindPoint.x*88.+4.*sin(bindPoint.z*21.))*smoothstep(0.,.03,cloth);
    #else
    if(cloth>0.)height=0.;
    #endif
    vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);
    vec3 r1=cross(dy,normal),r2=cross(normal,dx);
    float det=dot(dx,r1);
    vec3 slope=sign(det)*(dFdx(height)*r1+dFdy(height)*r2);
    float steep=length(slope)/max(abs(det),1e-9);
    // Drop the spikes that screen derivatives give along triangle edges.
    slope*=1.-smoothstep(.16,.3,steep);
    normal=normalize(abs(det)*normal+slope);
  }
`;

// The baked relief also straightens the coarse skull. A rounded one has nothing to correct.
const bareRelief = `
  #ifdef USE_NORMALMAP
  normal=normalize(mix(normal,nonPerturbedNormal,smoothstep(-.012,.012,crown)));
  #endif
`;

// Vertices split along texture seams share one id. The GLB never changes, so match them once.
const welds = new WeakMap();
function seams(geometry) {
  if (!welds.has(geometry)) {
    const p = geometry.attributes.position,
      ids = new Map();
    welds.set(
      geometry,
      Int32Array.from({ length: p.count }, (_, i) => {
        const key = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 1e5)).join();
        if (!ids.has(key)) ids.set(key, ids.size);
        return ids.get(key);
      }),
    );
  }
  return welds.get(geometry);
}

// The tunic is woven cloth. Let it span the chest instead of tracing every contour.
function drape(g, fabric, woman, seam) {
  const { position: p } = g.attributes,
    index = g.index;
  const draped = new Uint8Array(p.count),
    ids = new Map(),
    slot = new Int32Array(p.count).fill(-1),
    points = [],
    near = [];
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i);
    if (fabric[i] < 0.004 || z < 1.17 || z > 1.4 || p.getY(i) > -0.05) continue;
    const key = seam[i];
    if (!ids.has(key)) {
      ids.set(key, points.length);
      points.push(new T.Vector3().fromBufferAttribute(p, i));
      near.push(new Set());
    }
    slot[i] = ids.get(key);
    draped[i] = 1;
  }
  const taut = points.map((v) => v.clone());
  const border = new Uint8Array(points.length);
  for (let i = 0; i < index.count; i += 3) {
    const f = [0, 1, 2].map((k) => slot[index.getX(i + k)]);
    const out = f.some((n) => n < 0);
    for (let k = 0; k < 3; k++) {
      if (f[k] < 0) continue;
      if (out) border[f[k]] = 1;
      for (const n of [f[(k + 1) % 3], f[(k + 2) % 3]]) if (n >= 0) near[f[k]].add(n);
    }
  }
  for (let pass = 0; pass < 14; pass++) {
    const next = points.map((point, n) => {
      if (border[n] || !near[n].size) return point;
      const mean = new T.Vector3();
      for (const k of near[n]) mean.add(points[k]);
      mean.divideScalar(near[n].size).lerp(point, 0.4);
      // Cloth bridges a hollow freely but can only press a little into the body.
      const give = woman && taut[n].z < 1.34 && Math.abs(taut[n].x) > 0.035 ? 0.008 : 0.003;
      mean.y = Math.min(mean.y, taut[n].y + give);
      return mean;
    });
    next.forEach((point, n) => (points[n] = point));
  }
  slot.forEach((n, i) => n >= 0 && p.setXYZ(i, points[n].x, points[n].y, points[n].z));
  return draped;
}

// Decimation left a few sliver triangles with stray normals on the cheeks. Rebuild the
// head from its fitted surface, weighting each face by its corner angle.
function smoothSurface(g, fabric, woman, seam) {
  const draped = drape(g, fabric, woman, seam);
  const { position: p, normal } = g.attributes,
    index = g.index;
  const shared = new Map(),
    slot = new Int32Array(p.count).fill(-1),
    sums = [];
  for (let i = 0; i < p.count; i++) {
    if (p.getZ(i) < 1.47 && !draped[i]) continue;
    const key = seam[i];
    if (!shared.has(key)) {
      shared.set(key, sums.length);
      sums.push(new T.Vector3());
    }
    slot[i] = shared.get(key);
  }
  unfold(g, slot, sums.length);
  const v = [0, 1, 2].map(() => new T.Vector3()),
    e = new T.Vector3(),
    f = new T.Vector3(),
    n = new T.Vector3();
  for (let i = 0; i < index.count; i += 3) {
    const ids = [0, 1, 2].map((k) => index.getX(i + k));
    if (ids.every((k) => slot[k] < 0)) continue;
    ids.forEach((id, k) => v[k].fromBufferAttribute(p, id));
    n.crossVectors(e.subVectors(v[1], v[0]), f.subVectors(v[2], v[0]));
    if (n.lengthSq() < 1e-16) continue;
    n.normalize();
    ids.forEach((id, k) => {
      if (slot[id] < 0) return;
      const angle = e.subVectors(v[(k + 1) % 3], v[k]).angleTo(f.subVectors(v[(k + 2) % 3], v[k]));
      sums[slot[id]].addScaledVector(n, angle);
    });
  }
  for (let i = 0; i < p.count; i++) {
    if (slot[i] < 0 || (p.getZ(i) < 1.49 && !draped[i])) continue;
    n.copy(sums[slot[i]]).normalize();
    if (n.lengthSq()) normal.setXYZ(i, n.x, n.y, n.z);
  }
}

// One cheek triangle is folded over its neighbour. Settle its corners between theirs.
function unfold(g, slot, count) {
  const { position: p } = g.attributes,
    index = g.index;
  const points = Array.from({ length: count }, () => new T.Vector3()),
    near = points.map(() => new Set());
  slot.forEach((n, i) => n >= 0 && points[n].fromBufferAttribute(p, i));
  const edges = new Map(),
    settle = new Set();
  const a = new T.Vector3(),
    b = new T.Vector3();
  for (let i = 0; i < index.count; i += 3) {
    const f = [0, 1, 2].map((k) => slot[index.getX(i + k)]);
    const cheek = f.every(
      (n) => n >= 0 && Math.abs(points[n].x) > 0.026 && points[n].y < -0.085 && points[n].z > 1.51 && points[n].z < 1.597,
    );
    if (!cheek) continue;
    const n = new T.Vector3()
      .crossVectors(a.subVectors(points[f[1]], points[f[0]]), b.subVectors(points[f[2]], points[f[0]]))
      .normalize();
    for (let k = 0; k < 3; k++) {
      const [u, w] = [f[k], f[(k + 1) % 3]];
      near[u].add(w);
      near[w].add(u);
      const key = Math.min(u, w) * count + Math.max(u, w);
      const other = edges.get(key);
      if (other && other.dot(n) < 0.5) settle.add(u).add(w);
      else edges.set(key, n);
    }
  }
  for (let pass = 0; pass < 4; pass++)
    for (const n of settle) {
      a.set(0, 0, 0);
      for (const k of near[n]) a.add(points[k]);
      points[n].copy(a.divideScalar(near[n].size));
    }
  slot.forEach((n, i) => settle.has(n) && p.setXYZ(i, points[n].x, points[n].y, points[n].z));
}

// The skull is modelled with few faces because hair covers it. Shaved, those faces show as
// flat patches, so split them and lift each new point onto the curve between its ends.
function roundSkull(g) {
  const sizes = Object.entries(g.attributes).map(([name, { itemSize }]) => [name, itemSize]),
    data = Object.fromEntries(sizes.map(([name]) => [name, Array.from(g.attributes[name].array)]));
  let count = g.attributes.position.count,
    index = Array.from(g.index.array),
    middles;
  const [a, b, na, nb, along] = Array.from({ length: 5 }, () => new T.Vector3());
  const bare = (i) => {
    const [x, y, z] = data.position.slice(3 * i, 3 * i + 3);
    const ear = Math.abs(x) > 0.07 && y < 0.03 && z < 1.67;
    return !ear && z > (y < -0.02 ? 1.64 : 1.55);
  };
  // Only edges where the surface visibly turns are worth more faces.
  const turns = (i, j) => {
    na.fromArray(data.normal, 3 * i);
    return na.dot(nb.fromArray(data.normal, 3 * j)) < 0.9945;
  };
  function middle(i, j) {
    const key = Math.min(i, j) * 65536 + Math.max(i, j);
    if (middles.has(key)) return middles.get(key);
    for (const [name, n] of sizes)
      for (let k = 0; k < n; k++) data[name].push((data[name][i * n + k] + data[name][j * n + k]) / 2);
    a.fromArray(data.position, 3 * i);
    b.fromArray(data.position, 3 * j);
    na.fromArray(data.normal, 3 * i);
    nb.fromArray(data.normal, 3 * j);
    along.subVectors(b, a);
    const [da, db] = [na.dot(along), nb.dot(along)];
    a.add(b).multiplyScalar(0.5).addScaledVector(nb, db / 8).addScaledVector(na, -da / 8);
    a.toArray(data.position, 3 * count);
    na.add(nb).addScaledVector(along, (-1.5 * (da + db)) / Math.max(along.lengthSq(), 1e-12));
    na.normalize().toArray(data.normal, 3 * count);
    // Bone numbers cannot be averaged. Merge both lists and keep the four strongest.
    const bones = new Map();
    for (let k = 0; k < 8; k++) {
      const from = 4 * (k < 4 ? i : j) + (k % 4),
        bone = data.skinIndex[from];
      bones.set(bone, (bones.get(bone) ?? 0) + data.skinWeight[from]);
    }
    const top = [...bones].sort((x, y) => y[1] - x[1]).slice(0, 4),
      sum = top.reduce((total, [, weight]) => total + weight, 0);
    for (let k = 0; k < 4; k++) {
      data.skinIndex[4 * count + k] = top[k]?.[0] ?? 0;
      data.skinWeight[4 * count + k] = (top[k]?.[1] ?? 0) / sum;
    }
    middles.set(key, count);
    return count++;
  }
  for (let pass = 0; pass < 2; pass++) {
    middles = new Map();
    const next = [];
    for (let i = 0; i < index.length; i += 3) {
      const v = index.slice(i, i + 3),
        inside = v.map(bare),
        // Both faces of an edge agree on whether it splits, so no gap opens between them.
        m = v.map((id, k) => {
          const to = (k + 1) % 3;
          return inside[k] && inside[to] && turns(id, v[to]) ? middle(id, v[to]) : -1;
        }),
        split = m.filter((id) => id >= 0).length;
      if (split === 3) next.push(v[0], m[0], m[2], m[0], v[1], m[1], m[2], m[1], v[2], ...m);
      else if (split) {
        // Start at the split edge that comes first, or at the only one.
        const k = [0, 1, 2].find((n) => m[n] >= 0 && (split === 1 || m[(n + 1) % 3] >= 0)),
          [from, to, far] = [0, 1, 2].map((n) => v[(k + n) % 3]),
          second = m[(k + 1) % 3];
        if (split === 1) next.push(from, m[k], far, m[k], to, far);
        else next.push(m[k], to, second, from, m[k], second, from, second, far);
      } else next.push(...v);
    }
    index = next;
  }
  settleLight();
  // Uneven faces still leave ripples in the light. Even them out between neighbours.
  function settleLight() {
    const ids = new Map(),
      slot = Array.from({ length: count }, (_, i) => {
        const key = data.position.slice(3 * i, 3 * i + 3).map((v) => Math.round(v * 1e5)).join();
        if (!ids.has(key)) ids.set(key, ids.size);
        return ids.get(key);
      });
    const light = [],
      near = Array.from({ length: ids.size }, () => new Set());
    slot.forEach((n, i) => (light[n] ??= new T.Vector3().fromArray(data.normal, 3 * i)));
    for (let i = 0; i < index.length; i += 3)
      for (let k = 0; k < 3; k++) {
        const [u, v] = [index[i + k], index[i + ((k + 1) % 3)]];
        if (bare(u)) near[slot[u]].add(slot[v]);
        if (bare(v)) near[slot[v]].add(slot[u]);
      }
    for (let pass = 0; pass < 12; pass++) {
      const next = light.map((n, i) => {
        if (!near[i].size) return n;
        const mean = n.clone();
        for (const k of near[i]) mean.add(light[k]);
        return mean.normalize();
      });
      next.forEach((n, i) => (light[i] = n));
    }
    slot.forEach((n, i) => near[n].size && light[n].toArray(data.normal, 3 * i));
  }
  for (const [name, n] of sizes) {
    const { array, normalized } = g.attributes[name];
    g.setAttribute(name, new T.BufferAttribute(new array.constructor(data[name]), n, normalized));
  }
  g.setIndex(index);
}

// Where the chosen face shape moves a point of the skull. The eyeballs use the same fit.
export function fitSkull(style) {
  const face = style.face ?? 0;
  const temple = [1, 1.04, 0.94, 1.105][face],
    lift = face === 2 ? 0.012 : face === 3 ? -0.004 : 0;
  return (x, z) => ({ x: x * temple, z: z + lift * T.MathUtils.smoothstep(z, 1.49, 1.7) });
}

function shape(source, style) {
  const g = source.clone();
  const { position: p, color, normal } = g.attributes;
  const skin = new T.Color(style.skin);
  const hair = new T.Color(style.hair || '#35201a');
  const uv = new Float32Array(p.count * 3);
  const face = style.face ?? 0;
  const jaw = [1, 1.18, 0.89, 1.22][face],
    temple = [1, 1.04, 0.94, 1.105][face];
  const tint = new T.Color(),
    hide = new T.Color('#543126');
  const fabric = new Float32Array(p.count),
    scalp = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      ax = Math.abs(x);
    // Keep projected coordinates continuous across the temples. Fade the
    // projection independently so no triangle stretches an eye onto an ear.
    uv[3 * i] = 0.5 + x * 5;
    uv[3 * i + 1] = 0.5 + (z - 1.6) * 5;
    uv[3 * i + 2] = T.MathUtils.smoothstep(-y, 0.018, 0.047);
    tint.copy(skin);
    if (z > 1.49) {
      const jawWeight = T.MathUtils.smoothstep(z, 1.48, 1.525) * (1 - T.MathUtils.smoothstep(z, 1.54, 1.614));
      p.setX(i, x * (temple + (jaw - temple) * jawWeight));
      p.setZ(i, z + (face === 2 ? 0.012 : face === 3 ? -0.004 : 0) * T.MathUtils.smoothstep(z, 1.49, 1.7));
      const lip = style.woman ? 1.552 : 1.545;
      if (style.beard) {
        // Fade every edge, so the beard thins out towards the ear, cheek and throat.
        const top = lip - 0.018 + Math.min(0.07, ax * ax * 15);
        const cover =
          T.MathUtils.smoothstep(-y, 0.044, 0.088) *
          (1 - T.MathUtils.smoothstep(z, top - 0.012, top + 0.008)) *
          T.MathUtils.smoothstep(z, 1.486, 1.508);
        tint.lerp(hair, cover * (style.beard === 2 ? 0.91 : 0.46));
      }
    } else if (z < 0.1) tint.copy(hide);
    // Distance above the hairline. The fragment shader breaks it into short roots.
    scalp[i] = z - 1.58 + 0.54 * (y + 0.009) - 0.017 * T.MathUtils.smoothstep(-y, 0.06, 0.125);
    // Interpolate distance to the neckline, armholes and hem before drawing the trim.
    fabric[i] = Math.min(1.435 - z, z - 0.707, 0.212 - ax, y + 0.207);
    if (z > 0.91 && z < 1.25 && ax < 0.22) {
      const strength = Math.sin(((z - 0.91) / 0.34) * Math.PI);
      p.setX(i, x * (1 + 0.38 * (style.waist - 1) * strength));
      p.setY(i, y * (1 + 0.32 * (style.waist - 1) * strength));
    }
    if (z > 1.1 && z < 1.48 && ax > 0.214) {
      const bulge = 0.004 + 0.008 * (style.muscle || 0);
      p.setXYZ(i, x + normal.getX(i) * bulge, y + normal.getY(i) * bulge, z + normal.getZ(i) * bulge);
    }
    tint.multiplyScalar(1.14 + 0.125 * normal.getZ(i) + 0.027 * Math.sin(x * 91 + z * 55));
    // Colours are stored as bytes. Anything above one would wrap around to black.
    // Leave headroom too, or the arena light bleaches the fairest skin to white.
    tint.multiplyScalar(0.93 / Math.max(0.93, tint.r, tint.g, tint.b));
    color.setXYZ(i, tint.r, tint.g, tint.b);
  }
  smoothSurface(g, fabric, !!style.woman, seams(source));
  const canvas = complexion(style);
  if (canvas) {
    g.setAttribute('fabric', new T.BufferAttribute(fabric, 1));
    g.setAttribute('scalp', new T.BufferAttribute(scalp, 1));
    g.setAttribute('portraitUV', new T.BufferAttribute(uv, 3));
  }
  if (style.cut === 3) roundSkull(g);
  return { geometry: g, canvas };
}

// Mail has no shoulder plates, so the tunic under it needs real sleeves.
export const sleeveLength = (style) => (style.gear?.[1] === 2 ? 0.115 : 0);
// Distance runs down the upper arm from the shoulder joint, in bind space.
const sleeveVertex = `
  if(sleeve>0.&&position.z>1.1){
    float away=abs(position.x);
    float cover=min(min(sleeve-(away-.185)*.66-(1.377-position.z)*.75,away-.07),1.51-position.z);
    cloth=max(cloth,cover);
    transformed+=objectNormal*.007*smoothstep(0.,.012,cover)*smoothstep(.18,.21,away);
  }`;

export function fitBody(mesh, style, expression) {
  const { geometry, canvas } = fitted('body', style, () => shape(mesh.geometry, style));
  mesh.geometry = geometry.clone();
  const dye = new T.Color(style.dye);
  const root = new T.Color(style.hair || '#35201a').multiplyScalar(0.55);
  // A shaved head keeps the shadow of its roots. Longer cuts cover fully coloured ones.
  const shaved = style.cut === 3;
  let portrait = null;
  if (canvas) {
    portrait = new T.CanvasTexture(canvas);
    portrait.colorSpace = T.SRGBColorSpace;
    portrait.anisotropy = 4;
    if (shaved) mesh.material.customProgramCacheKey = () => 'shaved';
    mesh.material.onBeforeCompile = (shader) => {
      ink(shader);
      // A thinner, warmer contour. The full black one cut the jaw off from the neck.
      shader.fragmentShader = shader.fragmentShader
        .replace('smoothstep(.045,.3,edge)', 'smoothstep(.02,.2,edge)')
        .replace('vec3(.012,.005,.008)', 'vec3(.05,.016,.012)');
      shader.uniforms.expression = { value: expression };
      shader.uniforms.dye = { value: dye };
      shader.uniforms.root = { value: root };
      shader.uniforms.sleeve = { value: sleeveLength(style) };
      shader.uniforms.rooted = { value: shaved ? 0.5 : 0.93 };
      shader.uniforms.fade = { value: shaved ? 0.034 : 0.012 };
      shader.uniforms.portrait = { value: portrait };
      shader.vertexShader =
        'uniform vec4 expression; uniform float sleeve; attribute float fabric; attribute float scalp; varying float cloth; varying float crown; varying vec3 bindPoint; attribute vec3 portraitUV; varying vec3 faceUV;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ncrown=scalp; bindPoint=position;\n' + faceVertex + sleeveVertex);
      shader.fragmentShader =
        'varying float cloth; varying float crown; varying vec3 bindPoint; uniform vec3 dye; uniform vec3 root; uniform float rooted; uniform float fade; varying vec3 faceUV; uniform sampler2D portrait;\n' +
        skinShader +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          vec4 paint=texture2D(portrait,faceUV.xy);
          diffuseColor.rgb=mix(diffuseColor.rgb,paint.rgb,paint.a*faceUV.z);
          float blotch=grain(bindPoint*70.)*.6+grain(bindPoint*190.)*.4;
          diffuseColor.rgb*=mix(vec3(.97,.93,.92),vec3(1.02,1.03,1.03),blotch);
          float roots=.011*(grain(vec3(bindPoint.x*1500.,bindPoint.y*260.,bindPoint.z*130.))-.5)+.012*(grain(bindPoint*120.)-.5);
          diffuseColor.rgb=mix(diffuseColor.rgb,root,rooted*smoothstep(-.006,fade,crown+roots));
          if (cloth>0.) {
            vec3 linen=cloth<.005 || (cloth>.009 && cloth<.012) ? vec3(.77,.36,.065) : dye;
            #ifdef USE_NORMALMAP
            float weave=.97+.03*sin(bindPoint.z*2600.)*sin(bindPoint.x*2600.);
            diffuseColor.rgb=linen*(.78+.2*sin(cloth*105.)*exp(-cloth*31.))*sampledDiffuseColor.g*sampledDiffuseColor.g*1.5*weave;
            #else
            diffuseColor.rgb=linen*(.68+.28*sin(cloth*105.)*exp(-cloth*31.));
            #endif
          }`,
        )
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (shaved ? bareRelief : '') + skinRelief);
    };
  }
  return portrait;
}
