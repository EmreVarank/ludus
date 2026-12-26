import * as T from 'three';
import { ink } from './athlete.js';

// The starting outfit is cut from the fitted body. Every point is cast onto the
// torso in bind space, lifted by the thickness of its layer and given the skin
// weights found there, so cloth and leather follow the same bones as the body.
const centre = new T.Vector3(0, -0.03, 1.3);
const { sin, cos, PI, max, min, abs } = Math;
const tau = 2 * PI;
const ease = T.MathUtils.smoothstep;
const mix = T.MathUtils.lerp;

const wedges = 96;
function torso(geometry) {
  const { position: p, skinIndex, skinWeight } = geometry.attributes,
    index = geometry.index;
  // Sort the triangles by bearing. A cast then only visits a narrow wedge of the torso.
  const bins = Array.from({ length: wedges }, () => []);
  const wedge = (x, y) => Math.floor(((Math.atan2(x, -(y - centre.y)) + PI) / tau) * wedges) % wedges;
  for (let i = 0; i < index.count; i += 3) {
    const face = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    if (
      face.some((v) => {
        const z = p.getZ(v);
        // Leave out the arms, the legs and the underside of the chin.
        return z < 0.96 || z > 1.54 || (z > 1.475 && p.getY(v) < -0.1) || abs(p.getX(v)) > (z > 1.36 ? 0.25 : 0.222);
      })
    )
      continue;
    const points = face.map((v) => new T.Vector3().fromBufferAttribute(p, v));
    const at = points.map((v) => wedge(v.x, v.y));
    // Triangles across the spine wrap from the last wedge to the first.
    const turn = max(...at) - min(...at) > wedges / 2 ? at.map((b) => (b < wedges / 2 ? b + wedges : b)) : at;
    // Rays start at the centre or run level, so height and slope rule out most of a wedge.
    const heights = points.map((v) => v.z),
      slopes = points.map((v) => (v.z - centre.z) / v.distanceTo(centre));
    const entry = {
      face,
      points,
      low: min(...heights),
      high: max(...heights),
      flat: min(...slopes) - 0.03,
      steep: max(...slopes) + 0.03,
    };
    for (let b = min(...turn); b <= max(...turn); b++) bins[b % wedges].push(entry);
  }
  const hit = new T.Vector3(),
    ray = new T.Ray(),
    bary = new T.Vector3();
  function probe(origin, target) {
    ray.origin.copy(origin);
    ray.direction.copy(target).sub(origin).normalize();
    let distance = 0,
      best;
    const slope = ray.direction.z,
      level = abs(slope) < 1e-9;
    for (const entry of bins[wedge(ray.direction.x, ray.direction.y + centre.y)]) {
      if (level ? origin.z < entry.low || origin.z > entry.high : slope < entry.flat || slope > entry.steep)
        continue;
      if (!ray.intersectTriangle(...entry.points, false, hit)) continue;
      const d = hit.distanceTo(origin);
      if (d > distance) {
        distance = d;
        best = entry;
      }
    }
    return { distance, best, direction: ray.direction.clone() };
  }
  // The mesh is mirrored, so a ray along the middle can slip between two edges.
  function cast(origin, target) {
    const direct = probe(origin, target);
    for (let k = 1; k <= 6 && !direct.best; k++) {
      const shift = 0.0004 * k * (k % 2 ? 1 : -1);
      const near = probe(origin, new T.Vector3(target.x + shift, target.y, target.z));
      Object.assign(direct, { best: near.best, distance: near.distance });
    }
    return direct;
  }
  function weights(point, entry) {
    T.Triangle.getBarycoord(point, ...entry.points, bary);
    const sum = new Map();
    entry.face.forEach((v, k) => {
      const share = max(0, bary.getComponent(k));
      for (let j = 0; j < 4; j++) {
        const bone = skinIndex.getComponent(v, j);
        sum.set(bone, (sum.get(bone) ?? 0) + share * skinWeight.getComponent(v, j));
      }
    });
    const top = [...sum].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const total = top.reduce((s, [, w]) => s + w, 0);
    while (top.length < 4) top.push([0, 0]);
    return top.map(([bone, w]) => [bone, w / total]);
  }
  return { cast, weights };
}

function builder() {
  const position = [],
    color = [],
    uv = [],
    bones = [],
    weight = [],
    index = [];
  const add = (p, tint, u, v, skin) => {
    position.push(p.x, p.y, p.z);
    color.push(tint.r, tint.g, tint.b);
    uv.push(u, v);
    for (const [b, w] of skin) {
      bones.push(b);
      weight.push(w);
    }
    return position.length / 3 - 1;
  };
  const quad = (a, b, c, d) => index.push(a, b, c, a, c, d);
  function mesh(name, body, material) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(position, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(color, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(bones, 4));
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(weight, 4));
    g.setIndex(index);
    g.computeVertexNormals();
    const m = new T.SkinnedMesh(g, material);
    m.name = name;
    m.position.copy(body.position);
    m.quaternion.copy(body.quaternion);
    m.scale.copy(body.scale);
    m.bind(body.skeleton, body.bindMatrix);
    m.frustumCulled = false;
    m.castShadow = m.receiveShadow = true;
    // Three caches these from the first pose. Keep them wide enough for the whole fight.
    m.boundingSphere = new T.Sphere(new T.Vector3(0, 0, 0.9), 4);
    m.boundingBox = new T.Box3(new T.Vector3(-4, -4, -4), new T.Vector3(4, 4, 4));
    return m;
  }
  return { add, quad, mesh, position };
}

function cloth(roughness, metalness, weave) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness, metalness, side: T.DoubleSide });
  m.onBeforeCompile = (shader) => {
    ink(shader);
    if (!weave) return;
    shader.vertexShader =
      'varying vec2 thread;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nthread=uv;');
    shader.fragmentShader =
      'varying vec2 thread;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec2 yarn=thread*vec2(520.,150.);
        float fine=1.-smoothstep(.5,1.6,max(fwidth(yarn.x),fwidth(yarn.y)));
        diffuseColor.rgb*=1.+fine*.09*sin(yarn.x)*sin(yarn.y);
        diffuseColor.rgb*=.95+.07*sin(thread.x*61.+3.*sin(thread.y*9.))*sin(thread.y*23.);`,
      );
  };
  m.customProgramCacheKey = () => (weave ? 'ludus-wool' : 'ludus-leather');
  return m;
}

export function harness(body, style) {
  const { cast, weights } = torso(body.geometry);
  const group = new T.Group();
  group.name = 'Harness';
  const wool = new T.Color(style.dye),
    gold = new T.Color(style.gold);

  // Mantle. `a` runs around the neck from the front, `t` from the collar to the hem.
  const around = 60,
    down = 16;
  const guide = (a, t) => {
    const front = max(0, cos(a)),
      back = max(0, -cos(a));
    const collar = new T.Vector3(0.071 * sin(a), centre.y - 0.066 * cos(a), 1.474 - 0.012 * front + 0.006 * back);
    const hem = new T.Vector3(
      0.176 * sin(a),
      centre.y - 0.112 * cos(a),
      1.405 - 0.105 * front ** 1.5 - 0.05 * back ** 1.5 + 0.004 * sin(3 * a + 1),
    );
    return collar.lerp(hem, t);
  };
  let radius = [];
  const rays = [];
  for (let j = 0; j <= down; j++)
    for (let i = 0; i < around; i++) {
      let r = cast(centre, guide((i / around) * tau, j / down));
      // Past the edge of the shoulder there is no torso. Continue the row above.
      if (!r.best) r = { ...rays[(j - 1) * around + i], direction: r.direction };
      rays.push(r);
      radius.push(r.distance);
    }
  // Wool spans the hollows of the collarbones. Blur the surface, but never below the skin.
  const skin = [...radius];
  const at = (j, i) => T.MathUtils.clamp(j, 0, down) * around + ((i + around) % around);
  for (let pass = 0; pass < 5; pass++)
    radius = radius.map((_, n) => {
      const j = Math.floor(n / around),
        i = n % around;
      const mean =
        (radius[at(j, i - 1)] + radius[at(j, i + 1)] + radius[at(j - 1, i)] + radius[at(j + 1, i)]) / 4;
      return max(skin[n], mean);
    });
  const mantle = builder();
  const pigment = new T.Color();
  const point = new T.Vector3();
  const folds = (a, t) => {
    // Swagged folds hang from the shoulders and gather on the chest.
    const swag = t * 4.6 + 0.62 * cos(a) + 0.16 * sin(2 * a + 0.6);
    const ridge = 0.5 + 0.5 * sin(tau * swag);
    return ridge ** 1.4 * ease(t, 0.02, 0.22) * (1 - 0.65 * ease(t, 0.84, 1));
  };
  const rows = [];
  const emit = (j, lift, tone, trim) => {
    const row = [];
    for (let i = 0; i <= around; i++) {
      const n = at(j, i),
        a = ((i % around) / around) * tau;
      const { direction, best } = rays[n];
      const surface = point.copy(centre).addScaledVector(direction, skin[n]);
      const bind = weights(surface, best);
      const f = folds(a, j / down);
      // Heavy wool hangs free of the chest instead of clinging to it.
      const hang = 0.013 * max(0, cos(a)) ** 0.7 * ease(j / down, 0.35, 0.95);
      const r = radius[n] + lift + hang + (trim ? 0 : 0.0085 * f);
      if (trim) pigment.copy(gold).multiplyScalar(tone);
      else pigment.copy(wool).multiplyScalar(tone * (0.62 + 0.5 * f));
      const p = centre.clone().addScaledVector(direction, r);
      row.push(mantle.add(p, pigment, i / around, j / down, bind));
    }
    rows.push(row);
  };
  // The collar rolls over itself, the hem carries a woven border and turns under.
  emit(0, 0.003, 0.5);
  emit(0, 0.012, 0.95);
  for (let j = 1; j <= down - 2; j++) emit(j, 0.0135 + 0.006 * (1 - ease(j / down, 0, 0.2)), 1.1);
  emit(down - 2, 0.0145, 0.95, true);
  emit(down - 1, 0.0148, 1.12, true);
  emit(down, 0.0135, 0.9, true);
  emit(down, 0.009, 0.45, true);
  for (let j = 1; j < rows.length; j++)
    for (let i = 0; i < around; i++)
      mantle.quad(rows[j - 1][i], rows[j][i], rows[j][i + 1], rows[j - 1][i + 1]);
  const mantleMesh = mantle.mesh('Mantle', body, cloth(0.92, 0, true));
  // Join the shading across the seam at the back of the ring.
  const normal = mantleMesh.geometry.attributes.normal;
  for (const row of rows) {
    const [a, b] = [row[0], row[around]].map((n) => new T.Vector3().fromBufferAttribute(normal, n));
    a.add(b).normalize();
    for (const n of [row[0], row[around]]) normal.setXYZ(n, a.x, a.y, a.z);
  }

  // Straps. Each runs from under the mantle through the centre to the opposite hip.
  const straps = builder();
  const axis = (z) => new T.Vector3(0, centre.y, z);
  function lay(a, z, lift) {
    const origin = axis(z);
    const r = cast(origin, new T.Vector3(sin(a), centre.y - cos(a), z));
    const surface = origin.clone().addScaledVector(r.direction, r.distance);
    return { p: surface.clone().addScaledVector(r.direction, lift), skin: weights(surface, r.best), out: r.direction };
  }
  const hide = new T.Color('#5d2f1e'),
    stitch = new T.Color('#d39a4a');
  // Offset across the strap in metres, lift above the body, tint.
  const profile = [
    [-0.0185, 0.0005, hide, 0.5],
    [-0.0172, 0.0066, hide, 0.95],
    [-0.0128, 0.0078, hide, 1.05],
    [-0.0112, 0.0084, stitch, 1.1],
    [-0.0094, 0.0078, hide, 1.1],
    [0.0094, 0.0078, hide, 1.1],
    [0.0112, 0.0084, stitch, 1.1],
    [0.0128, 0.0078, hide, 1.05],
    [0.0172, 0.0066, hide, 0.95],
    [0.0185, 0.0005, hide, 0.5],
  ];
  function strap(path, extra) {
    const steps = 18;
    const curve = new T.CatmullRomCurve3(path.map(([a, z]) => new T.Vector3(a, z, 0)));
    let last;
    for (let j = 0; j <= steps; j++) {
      const v = j / steps,
        { x: a, y: z } = curve.getPoint(v),
        along = curve.getTangent(v);
      // Bearings are radians. Scale them by the local girth to keep an even width.
      const girth = 0.14;
      const side = new T.Vector2(-along.y, along.x * girth).normalize();
      const row = profile.map(([w, lift, tint, tone], k) => {
        const { p, skin: s } = lay(a + (side.x * w) / girth, z + side.y * w, lift + extra);
        return straps.add(p, pigment.copy(tint).multiplyScalar(tone), k / 9, v * 9, s);
      });
      if (last)
        for (let k = 1; k < row.length; k++) straps.quad(last[k - 1], row[k - 1], row[k], last[k]);
      last = row;
    }
  }
  for (const s of [-1, 1]) {
    const over = s > 0 ? 0.004 : 0;
    strap(
      [
        [0.72 * s, 1.365],
        [0.42 * s, 1.305],
        [0, 1.225],
        [-0.55 * s, 1.135],
        [-0.98 * s, 1.06],
      ],
      over,
    );
    strap(
      [
        [PI - 0.72 * s, 1.385],
        [PI - 0.42 * s, 1.31],
        [PI, 1.215],
        [PI + 0.55 * s, 1.13],
        [PI + 0.98 * s, 1.06],
      ],
      over,
    );
  }
  const strapMesh = straps.mesh('Straps', body, cloth(0.66, 0.02));

  // Bosses sit on their layer and move rigidly with the skin beneath them.
  const metal = builder();
  function boss(anchor, size, tint) {
    const out = anchor.out;
    const u = new T.Vector3(0, 0, 1).cross(out).normalize(),
      w = out.clone().cross(u);
    const rings = [
      [1, -0.006, gold, 0.55],
      [1, 0.0035, gold, 0.95],
      [0.87, 0.0065, gold, 1.25],
      [0.72, 0.0044, tint, 0.7],
      [0.48, 0.0056, tint, 1.15],
      [0.42, 0.0092, gold, 1],
      [0.22, 0.0125, gold, 1.3],
      [0.001, 0.0137, gold, 1.4],
    ];
    let last;
    for (const [r, lift, c, tone] of rings) {
      const row = Array.from({ length: 23 }, (_, i) => {
        const a = (i / 22) * tau;
        const p = anchor.p
          .clone()
          .addScaledVector(u, cos(a) * r * size)
          .addScaledVector(w, sin(a) * r * size)
          .addScaledVector(out, lift);
        return metal.add(p, pigment.copy(c).multiplyScalar(tone), r, a, anchor.skin);
      });
      if (last) for (let i = 1; i < 23; i++) metal.quad(last[i - 1], row[i - 1], row[i], last[i]);
      last = row;
    }
  }
  const garnet = new T.Color('#8f2a18');
  boss(lay(0, 1.225, 0.022), 0.027, garnet);
  boss(lay(PI, 1.215, 0.017), 0.021, garnet);
  // The brooch pins the mantle over the right collarbone and lies flat on the wool.
  const [row, column] = [7, Math.round(((tau - 0.8) / tau) * around)];
  const knot = rows[row + 1][column];
  const under = centre.clone().addScaledVector(rays[at(row, column)].direction, skin[at(row, column)]);
  const out = new T.Vector3();
  for (const j of [-2, 0, 2])
    for (const i of [-3, 0, 3]) out.add(point.fromBufferAttribute(normal, rows[row + 1 + j][column + i]));
  out.normalize();
  boss(
    {
      p: new T.Vector3().fromBufferAttribute(mantleMesh.geometry.attributes.position, knot).addScaledVector(out, 0.004),
      skin: weights(under, rays[at(row, column)].best),
      out,
    },
    0.024,
    garnet,
  );
  const metalMesh = metal.mesh('Bosses', body, cloth(0.34, 0.6));

  group.add(mantleMesh, strapMesh, metalMesh);
  return group;
}
