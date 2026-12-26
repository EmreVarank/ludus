import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const v = (...args) => new T.Vector3(...args);
export const tau = Math.PI * 2;
export const metal = '#ce8732',
  gold = '#f3be58',
  coal = '#24141b',
  bone = '#ffdf98';
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}
export function between(g, from, to) {
  const d = to.clone().sub(from);
  g.position.copy(from);
  g.scale.y = d.length();
  g.quaternion.setFromUnitVectors(v(0, 1, 0), d.normalize());
}
export const tint = (color, k) => new T.Color(color).multiplyScalar(k);
export const sat = (x) => Math.max(0, Math.min(1, x));
export const ramp = (x, a, b) => {
  const p = sat((x - a) / (b - a));
  return p * p * (3 - 2 * p);
};
export function sample(rows, y) {
  let j = 0;
  while (j + 2 < rows.length && y > rows[j + 1][0]) j++;
  const a = rows[j],
    b = rows[j + 1],
    t = sat((y - a[0]) / (b[0] - a[0]));
  return a.map((x, i) => T.MathUtils.lerp(x, b[i], t));
}

// Figures seen from across a room need fewer facets than a portrait at the counter.
export const fineness = { value: 1 };

// Each rigid part gets at most two batches, independent of its carving detail.
export function carve(parent, build) {
  const fine = fineness.value;
  const batches = [[], []],
    g = group(parent);
  function add(geo, color, pos = [], rot = [], shading) {
    geo.deleteAttribute('uv');
    const p = geo.attributes.position,
      values = new Float32Array(p.count * 3),
      base = new T.Color(color);
    for (let i = 0; i < p.count; i++) {
      const c = shading ? shading(base.clone(), p.getX(i), p.getY(i), p.getZ(i), i) : base;
      c.toArray(values, 3 * i);
    }
    geo.setAttribute('color', new T.BufferAttribute(values, 3));
    geo.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)));
    geo.translate(...[0, 1, 2].map((i) => pos[i] || 0));
    batches[[metal, gold, '#a5b6ba', '#634335', '#f6ce7c'].includes(color) ? 1 : 0].push(geo);
  }
  const oval = (col, p, r, rot = [], shade) =>
    add(
      new T.SphereGeometry(
        1,
        Math.round((Math.max(...r) < 0.033 ? 12 : 20) * fine),
        Math.round((Math.max(...r) < 0.033 ? 8 : 13) * fine),
      ).scale(...r),
      col,
      p,
      rot,
      shade,
    );
  const block = (col, p, r, rot = []) => add(new T.BoxGeometry(...r), col, p, rot);
  function line(col, points, r = 0.003) {
    add(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((p) => v(...p))),
        Math.max(6, Math.round(points.length * 2 * fine)),
        r,
        fine < 1 ? 4 : 7,
        false,
      ),
      col,
    );
  }
  function surface(col, n, m, point, shade, closed = false, rows = m) {
    const columns = n;
    if (fine < 1) {
      n = Math.max(5, Math.round(n * fine));
      // A turned part keeps every ring of its profile.
      if (!closed || rows === m) m = Math.max(2, Math.round(m * fine));
    }
    const xyz = [],
      idx = [];
    const width = closed ? n : n + 1;
    for (let j = 0; j <= m; j++)
      for (let i = 0; i < width; i++) {
        xyz.push(...point(i / n, j / m));
        if (j < m && i < n) {
          const a = j * width + i,
            b = j * width + ((i + 1) % width);
          idx.push(a, b, a + width, b, b + width, a + width);
        }
      }
    const geom = new T.BufferGeometry();
    geom.setIndex(idx);
    geom.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
    geom.computeVertexNormals();
    // Shading counts columns, so give it the number the full surface would have.
    const tinted = shade && ((c, x, y, z, i) => shade(c, x, y, z, Math.round(((i % width) * columns) / n)));
    add(geom, col, [], [], fine < 1 ? tinted : shade);
  }
  function lathe(col, rows, loc = [0, 0, 0], shade) {
    surface(
      col,
      40,
      rows.length - 1,
      (u, t) => {
        const [y, x, z = x, dx = 0, dz = 0] = rows[Math.round(t * (rows.length - 1))];
        return [loc[0] + dx + x * Math.sin(u * tau), loc[1] + y, loc[2] + dz + z * Math.cos(u * tau)];
      },
      shade,
      true,
      0,
    );
  }
  const ring = (col, loc, radius, r, rot = [Math.PI / 2, 0, 0]) =>
    add(new T.TorusGeometry(radius, r, 6, radius < 0.055 ? 24 : 36), col, loc, rot);
  function strand(col, points, r, flat = 0.8) {
    const path = new T.CatmullRomCurve3(points.map((p) => v(...p)));
    const m = points.length * (r < 0.019 ? 2 : 3),
      frame = path.computeFrenetFrames(m, false);
    surface(
      col,
      r < 0.019 ? 7 : 10,
      m,
      (u, t) => {
        const j = Math.round(t * m),
          w = r * (0.025 + 0.975 * Math.sin(Math.PI * t) ** 0.52);
        return path
          .getPointAt(t)
          .addScaledVector(frame.normals[j], Math.cos(-tau * u) * w)
          .addScaledVector(frame.binormals[j], Math.sin(-tau * u) * w * flat)
          .toArray();
      },
      undefined,
      true,
    );
  }
  build({ oval, block, line, surface, lathe, ring, strand });
  batches.forEach((list, i) => {
    if (!list.length) return;
    const geometry = mergeGeometries(list);
    const material = new T.MeshStandardMaterial({
      side: T.DoubleSide,
      vertexColors: true,
      roughness: i ? 0.39 : 0.79,
      metalness: i ? 0.57 : 0,
    });
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 ludusPosition;')
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nludusPosition = transformed;',
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 ludusPosition;
          float ludusHash(vec3 p) {
            p = fract(p * 0.1031);
            p += dot(p, p.yzx + 33.33);
            return fract((p.x + p.y) * p.z);
          }
          float ludusNoise(vec3 p) {
            vec3 cell = floor(p);
            vec3 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(mix(ludusHash(cell), ludusHash(cell + vec3(1,0,0)), f.x),
                  mix(ludusHash(cell + vec3(0,1,0)), ludusHash(cell + vec3(1,1,0)), f.x), f.y),
              mix(mix(ludusHash(cell + vec3(0,0,1)), ludusHash(cell + vec3(1,0,1)), f.x),
                  mix(ludusHash(cell + vec3(0,1,1)), ludusHash(cell + vec3(1,1,1)), f.x), f.y), f.z);
          }`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float ludusGrain = ludusNoise(ludusPosition * 55.0);
          diffuseColor.rgb *= 0.988 + 0.024 * ludusGrain;`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          float ludusHeight = (ludusGrain - 0.5) * 0.00055;
          vec3 ludusDx = dFdx(-vViewPosition);
          vec3 ludusDy = dFdy(-vViewPosition);
          vec3 ludusR1 = cross(ludusDy, normal);
          vec3 ludusR2 = cross(normal, ludusDx);
          float ludusDet = dot(ludusDx, ludusR1);
          normal = normalize(abs(ludusDet) * normal - sign(ludusDet) *
            (dFdx(ludusHeight) * ludusR1 + dFdy(ludusHeight) * ludusR2));`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          roughnessFactor = clamp(roughnessFactor + (ludusNoise(ludusPosition * 30.0) - 0.5) * 0.16, 0.08, 1.0);`,
        )
        .replace(
          '#include <opaque_fragment>',
          `float ludusFresnel = pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), 3.0);
          outgoingLight += vec3(0.16, 0.075, 0.028) * ludusFresnel * 0.12;
          #include <opaque_fragment>`,
        );
    };
    const mesh = new T.Mesh(
      geometry,
      material,
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);
  });
  return g;
}
