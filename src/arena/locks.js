import * as T from 'three';

const { sin, cos, PI } = Math;
const tau = 2 * PI;
const vec = (...v) => new T.Vector3(...v);

// Coordinates are relative to Galea in the MPFB rest frame, in metres.
// Across follows the strand width, along follows the root-to-tip direction.
export function locks(style) {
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
  const short = cut === 0;
  if (cut !== 3) {
    // One continuous hairline with a higher temple, a dipped nape and an off-centre part.
    surface(
      58,
      17,
      1.08,
      (u, v) => {
        const a = u * tau - PI;
        const theta = a + (short ? 0.51 : -0.19) * (1 - v) + 0.033 * sin(5 * a + 7 * v) * (1 - v);
        const temple = Math.exp(-((Math.abs(a) - 1.1) ** 2) / 0.058);
        const end = 1.79 - 0.73 * cos(a) - 0.126 * temple + 0.034 * sin(5 * a) + 0.024 * cos(11 * a);
        const phi = 0.0001 + v * end;
        const furrow =
          sin(PI * v) * (0.0024 * sin(18 * a + 2 * sin(6 * v + a)) + 0.0017 * cos(9 * a - 6 * v));
        const lift = short ? 0.012 * sin(PI * v) * (0.65 + 0.35 * cos(theta + 0.72)) : 0;
        return vec(
          (0.083 + furrow + lift * 0.54) * sin(theta) * sin(phi) - 0.008 * (1 - v),
          0.009 - (0.108 + furrow + lift) * cos(theta) * sin(phi),
          0.021 + (0.109 + lift) * cos(phi) + lift,
        );
      },
      19,
    );
    for (const s of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const y = -0.047 + j * 0.019;
        wave(
          [
            [s * 0.054, y - 0.002, 0.099],
            [s * 0.071, y - 0.014, 0.071],
            [s * 0.08, y + 0.007, 0.045],
            [s * 0.077, y + 0.022, 0.025 - 0.006 * j],
            [s * 0.072, y + 0.03, 0.022 - 0.007 * j],
          ],
          0.014,
          0.006,
          0.85 + 0.22 * j,
          [s, -0.4, 0],
          8,
        );
      }
    }
    if (short) {
      // Stagger overlapping curls rather than ending them on a straight fringe.
      for (let i = 0; i < 9; i++) {
        const x = -0.056 + i * 0.013;
        const z = 0.084 + 0.008 * sin(i * 2.6) - (0.017 * Math.abs(i - 5)) / 5;
        const sweep = 0.017 + 0.008 * cos(i * 2.1);
        const y = 0.00095 * (i - 4) ** 2;
        wave(
          [
            [x - 0.012, -0.005, 0.119],
            [x - 0.016, -0.046 + y, 0.136 - 0.0014 * (i - 4) ** 2],
            [x + 0.006, -0.088 + y, 0.116 - 0.0009 * (i - 4) ** 2],
            [x + sweep, -0.098 + y, z + 0.007],
            [x + sweep - 0.006, -0.09 + y, z - 0.012],
          ],
          0.018 + 0.003 * cos(i),
          0.011,
          1 + 0.39 * cos(3 * i),
          [0, -1, 0.6],
          9,
        );
      }
      for (let j = 0; j < 6; j++) {
        const x = -0.051 + 0.016 * j;
        wave(
          [
            [x + 0.014, 0.074, 0.073],
            [x - 0.004, 0.037, 0.12],
            [x - 0.011, -0.011, 0.144 - 0.0016 * (j - 2) ** 2],
            [x + 0.014, -0.063, 0.125],
            [x + 0.034, -0.068, 0.1],
          ],
          0.019,
          0.009,
          0.92 + 0.34 * sin(2 * j),
          [0, -0.25, 1],
          8,
        );
      }
    } else if (cut === 1) {
      // Fold the bun back into the crown with a spiral seam.
      surface(
        32,
        13,
        1.08,
        (u, v) => {
          const a = u * tau + v * 3.2;
          const r = 0.055 * sin(v * PI) * (0.97 + 0.045 * cos(9 * tau * u));
          return vec(r * sin(a), 0.062 + r * cos(a) - v * 0.022, 0.087 + v * 0.083);
        },
        12,
      );
    } else {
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
  }
  if (style.beard === 2) {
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
  }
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
      float wave=.82+.21*sin(6.283*u)+.09*cos(19.*u)+fade*thread;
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
  mesh.scale.set(
    [1, 1.035, 0.95, 1.09][style.face ?? 0],
    style.woman ? 0.94 : 1,
    (style.woman ? 0.93 : 1) * (style.face === 2 ? 1.065 : 1),
  );
  return mesh;
}
