import * as T from 'three';

const { sin, cos, PI } = Math;
const tau = 2 * PI;
const vec = (...v) => new T.Vector3(...v);

// Galea hangs on the head bone. This is where it sits in the bind space of the skin.
const socket = vec(0, -0.061, 1.602);
// Hair is measured from the middle of the skull, by bearing (0 is the face) and polar angle.
const pivot = vec(0, 0.011, 0.035);

// A small distance map of the fitted head. Without a body it falls back to an ellipsoid.
export function skullMap(geometry) {
  const columns = 40,
    rows = 24;
  const far = new Float32Array(columns * (rows + 1));
  const p = geometry?.attributes.position;
  const ellipsoid = (a, phi) => 1 / Math.hypot((sin(phi) * sin(a)) / 0.076, (sin(phi) * cos(a)) / 0.1, cos(phi) / 0.09);
  if (p) {
    const index = geometry.index;
    const corner = [vec(), vec(), vec()],
      q = vec();
    for (let i = 0; i < index.count; i += 3) {
      if (p.getZ(index.getX(i)) < 1.53) continue;
      let skip = false;
      for (let k = 0; k < 3; k++) {
        const v = corner[k].fromBufferAttribute(p, index.getX(i + k));
        // Leave the ears out. Hair lies on the skull behind them.
        skip ||= v.z < 1.53 || (Math.abs(v.x) > 0.0745 && v.z < 1.632 && v.y > -0.075);
        v.sub(socket).sub(pivot);
      }
      if (skip) continue;
      // Sample each face, because the decimated crown has only a few vertices.
      for (let u = 0; u <= 6; u++)
        for (let w = 0; w <= 6 - u; w++) {
          q.set(0, 0, 0)
            .addScaledVector(corner[0], u / 6)
            .addScaledVector(corner[1], w / 6)
            .addScaledVector(corner[2], (6 - u - w) / 6);
          const d = q.length();
          const column = Math.round(((Math.atan2(q.x, -q.y) + PI) / tau) * columns) % columns;
          const n = Math.round((Math.acos(q.z / d) / PI) * rows) * columns + column;
          far[n] = Math.max(far[n], d);
        }
    }
  }
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i < columns; i++) {
      const n = j * columns + i;
      if (far[n]) continue;
      let sum = 0,
        count = 0;
      if (p)
        for (let dj = -2; dj <= 2; dj++)
          for (let di = -2; di <= 2; di++) {
            const m = far[T.MathUtils.clamp(j + dj, 0, rows) * columns + ((i + di + columns) % columns)];
            if (m) {
              sum += m;
              count++;
            }
          }
      far[n] = count ? sum / count : ellipsoid((i / columns) * tau - PI, (j / rows) * PI);
    }
  // Every bearing meets at the crown, so it needs one shared height.
  far.fill(Math.max(...far.subarray(0, columns)), 0, columns);
  return (a, phi) => {
    const x = ((((a + PI) / tau) % 1) + 1) % 1 * columns,
      y = T.MathUtils.clamp((phi / PI) * rows, 0, rows - 0.0001);
    const i = Math.floor(x) % columns,
      j = Math.floor(y),
      k = (i + 1) % columns;
    const row = (m) => T.MathUtils.lerp(far[m * columns + i], far[m * columns + k], x - Math.floor(x));
    return T.MathUtils.lerp(row(j), row(j + 1), y - j);
  };
}

// Coordinates are relative to Galea in the MPFB rest frame, in metres.
// Across follows the strand width, along follows the root-to-tip direction.
export function locks(style, body) {
  const cut = style.cut ?? 0;
  if (cut === 3 && style.beard !== 2) return;
  const pos = [],
    colors = [],
    uv = [],
    indices = [];
  const pigment = new T.Color(style.hair || '#35201a');
  function surface(across, along, value, point, frequency = 1) {
    for (let j = 0; j <= along; j++)
      for (let i = 0; i <= across; i++) {
        const u = i / across,
          v = j / along;
        const p = point(u, v);
        pos.push(p.x, p.y, p.z);
        const l = value * (0.76 + 0.24 * sin(PI * v));
        colors.push(pigment.r * l, pigment.g * l, pigment.b * l);
        uv.push(u * frequency, v);
        const n = pos.length / 3 - 1,
          prev = n - across - 1;
        if (i && j) indices.push(prev - 1, prev, n, prev - 1, n, n - 1);
      }
  }

  // The ribbons are arched over the underlying scalp. A stable outward vector
  // avoids twisting the surface when a wave crosses an inflection point.
  function wave(points, width, depth, shade, normal, steps = 8) {
    const path = new T.CatmullRomCurve3(points.map((p) => vec(...p)));
    const outward = vec(...normal).normalize();
    const sections = Array.from({ length: steps + 1 }, (_, i) => {
      const v = i / steps,
        tangent = path.getTangent(v);
      const lateral = tangent.clone().cross(outward).normalize();
      return { center: path.getPoint(v), lateral, up: lateral.clone().cross(tangent) };
    });
    surface(4, steps, shade, (u, v) => {
      const { center, lateral, up } = sections[Math.round(v * steps)];
      const widthFactor = 0.015 + Math.pow(Math.max(0, sin(PI * v)), 0.62);
      return center
        .clone()
        .addScaledVector(lateral, (u * 2 - 1) * width * widthFactor)
        .addScaledVector(up, depth * (sin(PI * u) - 0.26) * widthFactor);
    });
  }
  const tips = [];
  // Braids, bun and beard are drawn on a neutral head. Match them to the chosen face.
  const fit = [
    [1, 1.035, 0.95, 1.09][style.face ?? 0],
    style.woman ? 0.94 : 1,
    (style.woman ? 0.93 : 1) * (style.face === 2 ? 1.065 : 1),
  ];
  function scaled(draw) {
    const from = pos.length;
    draw();
    for (let i = from; i < pos.length; i++) pos[i] *= fit[i % 3];
  }
  if (cut !== 3) {
    const skull = skullMap(body);
    const ray = (a, phi) => vec(sin(phi) * sin(a), -sin(phi) * cos(a), cos(phi));
    const place = (dir, lift) => {
      const phi = Math.acos(T.MathUtils.clamp(dir.z, -1, 1));
      const a = phi < 0.001 ? 0 : Math.atan2(dir.x, -dir.y);
      return dir.clone().multiplyScalar(skull(a, phi) + lift).add(pivot);
    };
    // The skin paints short roots along the same line, so the edge of the cap never shows.
    const rim = (a) => {
      let low = 0.3,
        high = 2.4;
      for (let i = 0; i < 14; i++) {
        const phi = (low + high) / 2,
          p = place(ray(a, phi), 0).add(socket);
        const forehead = 0.017 * T.MathUtils.smoothstep(-p.y, 0.06, 0.125);
        if (p.z - 1.58 + 0.54 * (p.y + 0.009) - forehead > 0.006) low = phi;
        else high = phi;
      }
      return low;
    };
    const line = Array.from({ length: 73 }, (_, i) => rim((i / 72) * tau - PI));
    const hairline = (a) => {
      const x = ((((a + PI) / tau) % 1) + 1) % 1 * 72;
      return T.MathUtils.lerp(line[Math.floor(x)], line[Math.floor(x) + 1], x % 1);
    };
    surface(
      36,
      9,
      0.5,
      (u, v) => {
        const a = u * tau - PI;
        return place(ray(a, 0.0001 + v * hairline(a)), 0.0045 * (1 - 0.7 * v ** 4));
      },
      16,
    );
    // One lock: an arched ribbon that leaves the scalp, overlaps the lock below and
    // narrows to a point. Its path is a list of bearings on the skull with a lift.
    const lock = (path, width, body, shade, steps = 5, blunt = 0) => {
      const points = Array.from({ length: steps + 1 }, (_, j) => {
        const { dir, lift } = path(j / steps);
        return { p: place(dir, lift), up: dir };
      });
      const base = pos.length / 3;
      points.forEach(({ p, up }, j) => {
        const v = j / steps;
        const along = points[Math.min(steps, j + 1)].p.clone().sub(points[Math.max(0, j - 1)].p).normalize();
        const across = along.clone().cross(up).normalize();
        const w = width * Math.max(0.09, blunt + (1 - blunt) * Math.min(1, 0.55 + 1.8 * v) * (1 - v ** 2.4));
        if (j === steps) tips.push(w);
        for (const k of [-1, 0, 1]) {
          const q = p
            .clone()
            .addScaledVector(across, k * w)
            .addScaledVector(up, k ? -body * 0.55 * (1 - v) : body * (1 - 0.6 * v));
          pos.push(q.x, q.y, q.z);
          // Roots sit in the shade of the lock above, tips catch the light.
          const l = shade * (0.68 + 0.4 * v) * (k ? 0.88 : 1.08);
          colors.push(pigment.r * l, pigment.g * l, pigment.b * l);
          uv.push((k + 1) / 2 + base * 0.37, v);
        }
        if (j)
          for (const k of [0, 1]) {
            const m = base + j * 3 + k;
            indices.push(m - 3, m - 2, m + 1, m - 3, m + 1, m);
          }
      });
    };
    const chance = (n) => {
      const x = sin(n * 127.1 + 11.7) * 43758.5453;
      return x - Math.floor(x);
    };
    if (cut === 0) {
      // A cropped Roman cut. Rows run from the hairline up to the crown, each lying over
      // the one below it, and fall forward from the crown on both sides alike.
      const rowsOf = [49, 49, 46, 42, 36, 27, 17, 9];
      rowsOf.forEach((count, row) => {
        const height = 1 - row / rowsOf.length;
        for (let i = 0; i < count; i++) {
          const n = row * 53 + i;
          const a = ((i + 0.5 * (row % 2) + 0.8 * (chance(n) - 0.5)) / count) * tau - PI;
          const front = Math.max(0, cos(a)),
            back = Math.max(0, -cos(a)),
            side = Math.abs(sin(a));
          const edge = hairline(a);
          const from = edge * Math.max(0.05, height * 0.95 - 0.05 + 0.1 * (chance(n + 7) - 0.5));
          const length = (0.31 + 0.1 * front - 0.05 * side) * (0.75 + 0.5 * chance(n + 3));
          const to = Math.min(edge + 0.03 * back - 0.035 + 0.05 * chance(n + 5) + 0.035 * front, from + length);
          // The sides are drawn towards the face. Clumps part and meet, none runs right round the head.
          const sweep = -0.3 * sin(a) * (0.4 + 0.6 * height) + 0.13 * sin(6 * a + 1.9 * row) + 0.2 * (chance(n + 9) - 0.5);
          const top = 0.0024 + 0.0062 * (1 - height) + 0.0042 * front * (1 - Math.abs(height - 0.7));
          lock(
            (v) => {
              const bend = v * v * (3 - 2 * v);
              return {
                dir: ray(a + sweep * bend, from + (to - from) * v),
                lift: 0.0026 + top * (0.35 + 0.85 * sin(PI * Math.min(1, 0.12 + 0.74 * v))) * (1 - 0.35 * v),
              };
            },
            0.0061 + 0.0032 * chance(n + 13),
            0.0021,
            0.86 + 0.12 * sin(6 * a + row) + 0.26 * chance(n + 17),
            4,
          );
        }
      });
    } else {
      // Combed back into the bun, or parted in the middle and drawn down to the braids.
      const gather = (dir, target, lift, from = 0) => (v) => {
        const t = from + (1 - from) * v;
        const angle = dir.angleTo(target),
          d = Math.max(0.0001, sin(angle));
        return {
          dir: dir
            .clone()
            .multiplyScalar(sin((1 - t) * angle) / d)
            .addScaledVector(target, sin(t * angle) / d)
            .normalize(),
          lift: 0.0022 + lift * sin(PI * Math.min(1, 0.1 + 0.8 * v)),
        };
      };
      if (cut === 1) {
        const knot = vec(0, 0.052, 0.078).normalize();
        for (let i = 0; i < 58; i++) {
          const a = ((i + 0.3 * chance(i)) / 58) * tau - PI;
          const root = ray(a, hairline(a) * (0.985 - 0.05 * chance(i + 5)));
          lock(gather(root, knot, 0.0055 + 0.003 * chance(i + 2)), 0.0098, 0.0032, 0.9 + 0.45 * chance(i + 9), 8, 0.55);
        }
        for (const s of [-1, 1])
          lock(
            (v) => ({ dir: ray(s * (1.02 + 0.1 * v), hairline(s * 1.02) * (0.96 + 0.3 * v)), lift: 0.004 + 0.004 * sin(PI * v) }),
            0.0042,
            0.0016,
            1.1,
            6,
          );
      } else {
        for (const s of [-1, 1]) {
          const ear = vec(s * 0.06, 0.03, 0.028).normalize();
          for (let i = 0; i < 36; i++) {
            // Roots follow the parting from the brow to the nape, then the front hairline and the nape.
            const v = i / 29,
              a = i < 29 ? 0.12 + (i - 22) * 0.18 : 1.75 + (i - 29) * 0.2;
            const root =
              i < 22
                ? ray(s * (v * 1.32 < 0.5 ? 0.05 : PI - 0.05), Math.abs(v * 1.32 - 0.5) * 2 * hairline(v * 1.32 < 0.5 ? 0 : PI) * 0.97)
                : ray(s * a, hairline(s * a) * 0.98);
            lock(gather(root, ear, 0.006 + 0.003 * chance(i + 4)), 0.0102, 0.0032, 0.88 + 0.45 * chance(i + 9), 5, 0.5);
          }
        }
      }
    }
    scaled(() => {
      if (cut === 1) {
      // Fold the bun back into the crown with a spiral seam.
      surface(
        32,
        13,
        1.08,
        (u, v) => {
          const a = u * tau + v * 3.2;
          const r = 0.05 * sin(v * PI) ** 0.8 * (0.97 + 0.045 * cos(9 * tau * u));
          return vec(r * sin(a), 0.062 + r * cos(a) - v * 0.012, 0.118 - 0.036 * cos(v * PI));
        },
        12,
      );
      } else if (cut === 2) {
      for (const s of [-1, 1]) {
        for (let n = 0; n < 3; n++) {
          surface(
            5,
            44,
            1 + 0.17 * n,
            (u, v) => {
              const a = tau * (v * 3.4 + n / 3),
                t = tau * u;
              const root = 1 - (1 - Math.min(1, v * 7)) ** 2;
              const r = 0.011 * (1 - 0.41 * v) * root;
              return vec(
                s * (0.043 + 0.021 * root + 0.018 * sin(v * PI) + r * (1.05 * cos(a) + cos(t))),
                0.048 + 0.009 * root - 0.049 * v + r * (0.65 * sin(2 * a) + sin(t)),
                0.083 - 0.243 * v,
              );
            },
            3,
          );
        }
        wave(
          [
            [s * 0.06, 0.008, -0.149],
            [s * 0.066, 0.006, -0.166],
            [s * 0.065, 0, -0.194],
          ],
          0.013,
          0.009,
          1,
          [0, -1, 0],
          5,
        );
      }
      }
    });
  }
  if (style.beard === 2)
    scaled(() => {
    surface(
      34,
      9,
      0.99,
      (u, v) => {
        const a = (u - 0.5) * 2.87;
        const r = 1 - 0.14 * v + 0.06 * sin(PI * v) + 0.03 * cos(15 * a) * sin(PI * v);
        return vec(
          0.064 * sin(a) * r,
          -0.007 - 0.087 * cos(a) * r + 0.012 * v,
          -0.069 + 0.035 * (1 - cos(a)) - v * (0.049 + 0.009 * cos(a)) + 0.002 * sin(16 * a) * v,
        );
      },
      14,
    );
    });
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, side: T.DoubleSide });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 fiber;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfiber=uv;');
    shader.fragmentShader =
      'varying vec2 fiber;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float u=fiber.x+.067*sin(fiber.x*4.+fiber.y*5.)+.035*sin(15.*fiber.y+fiber.x*7.);
      float fade=1.-smoothstep(.018,.09,fwidth(u));
      float thread=sin(67.*u+.7*sin(35.*u))*.16+.12*cos(96.*u);
      float wave=.86+.1*sin(6.283*u)+.07*cos(19.*u)+fade*thread;
      float glint=exp(-pow(abs(fiber.y-.44+.098*sin(3.*u))*8.,2.));
      float rim=abs(dot(normal,normalize(vViewPosition)));
      outgoingLight=outgoingLight*wave+vec3(.042,.021,.009)*glint*wave;
      outgoingLight*=.48+.52*smoothstep(.05,.36,rim);
      #include <opaque_fragment>
    `,
      );
  };
  const mesh = new T.Mesh(geometry, material);
  mesh.name = 'Locks';
  mesh.userData.tips = tips;
  return mesh;
}
