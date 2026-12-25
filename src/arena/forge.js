import { portrait } from '../shops/portrait.js';
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export function projectToShell(point, rows, clearance = 0) {
  const [x, y, z] = point;
  let i = 0;
  while (i + 2 < rows.length && y > rows[i + 1][0]) i++;
  const a = rows[i],
    b = rows[i + 1],
    t = T.MathUtils.clamp((y - a[0]) / (b[0] - a[0]), 0, 1),
    rx = T.MathUtils.lerp(a[1], b[1], t),
    rz = T.MathUtils.lerp(a[2], b[2], t),
    side = Math.sign(x) || 1;
  if (!rz || Math.abs(z) >= rz) return [x + side * clearance, y, z];
  return [side * (rx * Math.sqrt(1 - (z / rz) ** 2) + clearance), y, z];
}
const sunsteel = '#ffae28';
const alloy = new Set([
  '#b16a2c',
  '#d3a052',
  '#f4c870',
  '#a86a34',
  '#536471',
  '#342e31',
  '#b0c8d2',
  '#e6edf0',
  '#765041',
  '#7795a1',
]);
export const ink = new T.ShaderMaterial({
  uniforms: { heat: { value: 0 }, hotPoint: { value: V() }, fireColor: { value: new T.Color() } },
  vertexColors: true,
  side: T.DoubleSide,
  vertexShader: `
    attribute float polish;
    varying vec3 pigment, n, local, worldPoint, viewPoint;
    varying float metal;
    void main(){
      pigment=color; metal=polish; local=position;
      worldPoint=(modelMatrix*vec4(position,1.)).xyz;
      viewPoint=(modelViewMatrix*vec4(position,1.)).xyz;
      n=normalMatrix*normal;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader: `
    varying vec3 pigment, n, local, worldPoint, viewPoint;
    uniform vec3 hotPoint,fireColor;
    uniform float heat;
    varying float metal;
    float noise(vec3 p) {
      p=fract(p*.1031);p+=dot(p,p.yzx+33.33);
      return fract((p.x+p.y)*p.z);
    }
    float smoothNoise(vec3 p) {
      vec3 cell=floor(p), f=fract(p);
      f=f*f*(3.-2.*f);
      return mix(
        mix(mix(noise(cell),noise(cell+vec3(1.,0.,0.)),f.x),
            mix(noise(cell+vec3(0.,1.,0.)),noise(cell+vec3(1.,1.,0.)),f.x),f.y),
        mix(mix(noise(cell+vec3(0.,0.,1.)),noise(cell+vec3(1.,0.,1.)),f.x),
            mix(noise(cell+vec3(0.,1.,1.)),noise(cell+vec3(1.,1.,1.)),f.x),f.y),f.z);
    }
    void main(){
      vec3 N=normalize(n);
      if (N.z<0.) N=-N;
      vec3 grain=local*vec3(68.,94.,78.);
      float detail=1.-smoothstep(.45,1.2,length(fwidth(grain)));
      float wear=smoothNoise(grain);
      float bump=(wear-.5)*.00045*detail;
      vec3 dx=dFdx(viewPoint),dy=dFdy(viewPoint);
      vec3 r1=cross(dy,N),r2=cross(N,dx);
      float det=dot(dx,r1);
      N=normalize(abs(det)*N-sign(det)*(dFdx(bump)*r1+dFdy(bump)*r2));
      vec3 key=normalize(vec3(-.56,.84,.44));
      float l=dot(N,key);
      float band=.14+.24*smoothstep(-.18,-.115,l)+.38*smoothstep(.26,.33,l)+.36*smoothstep(.73,.83,l);
      band=mix(band,.21+.96*smoothstep(-.43,.98,l),.56*(1.-min(1.,metal)));
      vec3 light=mix(vec3(.64,.67,.91),vec3(1.14,1.,.86),smoothstep(-.35,.55,l));
      float roughness=.48+.38*smoothNoise(local*31.);
      float rim=pow(1.-max(N.z,0.),2.);
      vec3 outColor=pigment*light*band*(.99+.026*(wear-.5)*detail);
      float spec=max(dot(N,normalize(key+vec3(0.,0.,1.))),0.);
      outColor+=vec3(1.,.86,.59)*(.055+metal*.87)*(.24*pow(spec,mix(8.,18.,roughness))+.85*pow(spec,mix(92.,38.,roughness)));
      outColor+=vec3(1.,.54,.19)*rim*max(.0,N.y+.34-N.x*.65)*(.35+.53*metal);
      outColor+=vec3(.38,.56,.71)*pow(max(dot(N,normalize(vec3(1.,.35,.05))),0.),8.)*metal*.53;
      float fresnel=pow(1.-max(dot(N,normalize(-viewPoint)),0.),3.);
      outColor+=vec3(.23,.34,.47)*fresnel*(.045+.085*metal);
      outColor*=.095+.905*smoothstep(.07,.24,N.z);
      vec3 delta=hotPoint-worldPoint;
      outColor+=fireColor*heat*(.26+.61*metal)/(1.+dot(delta,delta)*15.);
      if(metal>1.5){
        float vein=1.-smoothstep(.004,.032,abs(local.x+.009*sin(local.y*47.)));
        outColor=.26*outColor+vec3(1.,.154,.008)+vein*vec3(1.,.72,.22);
      }
      gl_FragColor=vec4(outColor,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});

// Sections run bottom to top. Each section specifies height, front and side radii,
// and optional offsets. Merge the sculpted layers once per moving bone.
export function sculpt(parent, build) {
  const parts = [];
  function add(g, color, pos = [], rot = []) {
    const data = g.index ? g.toNonIndexed() : g;
    data.deleteAttribute('uv');
    data.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)));
    data.translate(...[0, 1, 2].map((i) => pos[i] || 0));
    const count = data.attributes.position.count;
    const paint = new Float32Array(count * 3),
      c = new T.Color(color);
    for (let i = 0; i < count; i++) c.toArray(paint, 3 * i);
    data.setAttribute('color', new T.BufferAttribute(paint, 3));
    data.setAttribute(
      'polish',
      new T.BufferAttribute(
        new Float32Array(count).fill(color === sunsteel ? 2 : alloy.has(color) ? 1 : 0),
        1,
      ),
    );
    parts.push(data);
  }
  function shape(color, rows, pos, rot, steps = 16, profile) {
    const points = [],
      index = [];
    for (const [y, rx, rz = rx, dx = 0, dz = 0] of rows) {
      for (let i = 0; i < steps; i++) {
        const a = (i * 2 * Math.PI) / steps;
        const z = dz + rz * Math.sin(a);
        points.push(dx + rx * Math.cos(a) + (profile ? profile(y, z, Math.cos(a)) : 0), y, z);
      }
    }
    for (let j = 0; j < rows.length - 1; j++)
      for (let i = 0; i < steps; i++) {
        const a = j * steps + i,
          b = j * steps + ((i + 1) % steps);
        index.push(a, a + steps, b, b, a + steps, b + steps);
      }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    add(g, color, pos, rot);
  }
  function trim(color, path, thickness) {
    const curve = new T.CatmullRomCurve3(path.map((p) => V(...p)));
    add(new T.TubeGeometry(curve, Math.max(4, path.length * 2), thickness, 5, false), color);
  }
  function relief(color, points) {
    const g = new T.BufferGeometry().setFromPoints(points.map((p) => V(...p)));
    const faces = [];
    for (let i = 2; i < points.length; i++) faces.push(0, i - 1, i);
    g.setIndex(faces);
    g.computeVertexNormals();
    add(g, color);
  }
  function bead(color, at, radii, rot) {
    add(new T.SphereGeometry(1, 10, 7).scale(...radii), color, at, rot);
  }
  function band(color, y, rx, rz, h, dx = 0) {
    shape(color, [
      [y - h / 2, rx * 0.96, rz * 0.96, dx],
      [y - h * 0.34, rx, rz, dx],
      [y + h * 0.34, rx, rz, dx],
      [y + h / 2, rx * 0.96, rz * 0.96, dx],
    ]);
  }
  build({ shape, trim, bead, relief, band });
  const mesh = new T.Mesh(mergeGeometries(parts), ink);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

const light = '#f4c870',
  brass = '#d3a052',
  dark = '#342e31',
  iron = '#536471',
  hide = '#502720';
export function regalia(root, rival, style = {}) {
  const dye = style.dye ?? (rival ? '#13656a' : '#af2024'),
    bright = new T.Color(dye).multiplyScalar(1.85);
  const metal = style.metal ?? (rival ? '#7795a1' : '#a86a34'),
    gold = style.gold ?? (rival ? '#b0c8d2' : brass);
  const skin = style.skin ?? (rival ? '#a65836' : '#cc7748');
  const [weapon, armor, helmet, wrist, boots, guard] = style.gear ?? [2, 3, 2, 2, 2, 2];
  const helm = new T.Group();
  root.add(helm);
  if (helmet < 2) {
    const { head, blink } = portrait(helm, 'gladiator', { ...style, skin });
    head.rotation.y = Math.PI / 2;
    head.position.x = 0.026;
    head.scale.set([1.01, 1.05, 0.935, 1.12][style.face], [1, 1, 1.09, 0.965][style.face], 1.09);
    helm.userData.blink = blink;
    head.traverse((o) => {
      if (!o.isMesh) return;
      const n = o.geometry.attributes.position.count;
      o.geometry.setAttribute('polish', new T.BufferAttribute(new Float32Array(n), 1));
      o.material.dispose();
      o.material = ink;
    });
  }
  if (helmet)
    sculpt(helm, ({ shape, bead, trim, relief, band }) => {
      const metal =
        helmet === 1 ? '#a86a34' : helmet === 3 ? '#342e31' : style.rival === 5 ? '#d3a052' : '#536471';
      if (helmet !== 1)
        shape(dark, [
          [-0.11, 0.082, 0.09],
          [-0.045, 0.143, 0.134, 0.013],
          [0.092, 0.144, 0.137],
          [0.16, 0.09, 0.085],
          [0.18, 0],
        ]);
      shape(metal, [
        [0.044, 0.188, 0.158, -0.009],
        [0.062, 0.176, 0.163],
        [0.096, 0.157, 0.146],
        [0.144, 0.14, 0.128, -0.011],
        [0.184, 0.09, 0.092, -0.016],
        [0.201, 0.026, 0.032],
        [0.202, 0],
      ]);
      band(gold, 0.059, 0.19, 0.166, 0.017, -0.008);
      if (helmet === 1) {
        for (const side of [-1, 1]) {
          relief(metal, [
            [-0.112, 0.054, side * 0.115],
            [0.027, 0.054, side * 0.15],
            [0.054, -0.104, side * 0.111],
            [-0.032, -0.108, side * 0.119],
          ]);
          bead(gold, [0, 0.019, side * 0.15], [0.024, 0.024, 0.009]);
        }
        return;
      }
      shape(gold, [
        [-0.104, 0.094, 0.086, 0.05],
        [-0.055, 0.16, 0.134, 0.024],
        [-0.007, 0.17, 0.141, 0.021],
        [0.018, 0.156, 0.139, 0.014],
      ]);
      for (const s of [-1, 1]) {
        relief(metal, [
          [0.011, 0.05, s * 0.149],
          [0.086, 0.025, s * 0.143],
          [0.128, -0.024, s * 0.117],
          [0.059, -0.126, s * 0.097],
          [-0.015, -0.09, s * 0.114],
          [-0.071, 0.036, s * 0.136],
        ]);
        trim(
          light,
          [
            [0.011, 0.048, s * 0.15],
            [0.097, 0.011, s * 0.143],
            [0.125, -0.024, s * 0.121],
            [0.059, -0.126, s * 0.1],
          ],
          0.005,
        );
        bead(gold, [-0.027, -0.006, s * 0.14], [0.034, 0.035, 0.012]);
        bead(dark, [-0.027, -0.006, s * 0.15], [0.019, 0.021, 0.007]);
        for (let i = 0; i < 4; i++) {
          const a = 0.16 + i * 0.19;
          trim(
            dark,
            [
              [0.024 + 0.168 * Math.cos(a), 0.009, s * 0.142 * Math.sin(a)],
              [0.032 + 0.158 * Math.cos(a), -0.039, s * 0.144 * Math.sin(a)],
              [0.039 + 0.131 * Math.cos(a), -0.073, s * 0.118 * Math.sin(a)],
            ],
            0.006,
          );
        }
      }
      trim(
        gold,
        [
          [0.154, 0.092, 0],
          [0.196, 0.009, 0],
          [0.187, -0.056, 0],
          [0.144, -0.1, 0],
        ],
        0.012,
      );
      if (helmet === 3) {
        for (const s of [-1, 1]) {
          for (let j = 0; j < 4; j++) {
            relief(j % 2 ? dark : metal, [
              [0.08, 0.11 - j * 0.04, s * 0.145],
              [-0.095, 0.14 - j * 0.047, s * 0.117],
              [-0.314 + j * 0.022, 0.223 - j * 0.086, s * 0.051],
              [-0.11, 0.092 - j * 0.044, s * 0.134],
            ]);
          }
          trim(
            sunsteel,
            [
              [0.184, 0.033, s * 0.026],
              [0.155, 0.037, s * 0.085],
              [0.11, 0.046, s * 0.132],
            ],
            0.008,
          );
        }
        return;
      }
      if (style.rival === 5)
        for (const s of [-1, 1]) {
          shape(gold, [
            [0.05, 0.055, 0.048, 0, s * 0.122],
            [0.144, 0.056, 0.046, -0.023, s * 0.172],
            [0.225, 0.032, 0.025, -0.071, s * 0.232],
            [0.304, 0, 0, 0.015, s * 0.252],
          ]);
        }
      const arch = (a, r, z) => [-0.016 + r * Math.cos(a), 0.034 + r * Math.sin(a), z];
      if (style.rival === 5) {
        for (let j = 0; j < 11; j++) {
          const a = 0.27 + j * 0.255,
            r = 0.312 + 0.111 * Math.sin(a) + (j % 2 ? -0.045 : 0);
          for (const sign of [-1, 1]) {
            relief(j % 2 ? brass : light, [
              arch(a - 0.105, 0.16, sign * 0.042),
              arch(a, 0.239, sign * 0.068),
              arch(a + 0.17, r, sign * 0.036),
              arch(a + 0.136, 0.163, sign * 0.042),
            ]);
            bead(dye, arch(a, 0.216, sign * 0.067), [0.018, 0.018, 0.012]);
          }
        }
        return;
      }
      const start = rival ? 0.96 : 0.68,
        end = rival ? 2.57 : 2.91;
      const rail = Array.from({ length: 16 }, (_, i) => arch(start + (i * (end - start)) / 15, 0.19, 0));
      trim(dark, rail, 0.037);
      trim(gold, rail, 0.029);
      for (let i = 0; i < 36; i++) {
        const a = start + (i * (end - start)) / 36,
          h = (style.crest ?? (rival ? 0.295 : 0.348)) + 0.013 * Math.sin(i * 43) + 0.036 * Math.cos(a);
        const c = i % 5 === 2 ? bright : i % 3 ? dye : new T.Color(dye).multiplyScalar(0.42);
        for (const s of [-1, 1]) {
          relief(c, [
            arch(a, 0.2, s * 0.025),
            arch(a + 0.08, 0.2, s * 0.024),
            arch(a + 0.17, h, s * 0.046),
            arch(a + 0.074, h - 0.006, s * 0.04),
          ]);
          relief(c, [
            arch(a, 0.2, s * 0.025),
            arch(a + 0.074, h - 0.006, s * 0.04),
            arch(a + 0.085, h, -s * 0.04),
            arch(a, 0.2, -s * 0.025),
          ]);
        }
      }
    });
  const chest = sculpt(root, ({ shape, band, bead, trim, relief }) => {
    const belly = style.waist ?? 1;
    // Continuous sections keep the rib cage, sternum and abdomen on one surface.
    const torso = [
      [0.015, 0.151, 0.18],
      [0.12, 0.157 * belly, 0.181 * belly],
      [0.208, 0.162 * belly, 0.192 * belly],
      [0.284, 0.167 * (0.55 + 0.45 * belly), 0.212 * (0.6 + 0.4 * belly)],
      [0.36, 0.182, 0.246],
      [0.413, 0.177, 0.25],
      [0.479, 0.139, 0.229],
      [0.526, 0.096, 0.151],
      [0.559, 0.073, 0.084],
      [0.56, 0, 0],
    ];
    const shellRows =
      armor === 2
        ? [
            [0.096, 0.174 * belly, 0.206 * belly],
            [0.24, 0.178 * belly, 0.217 * belly],
            [0.393, 0.2, 0.26],
            [0.5, 0.166, 0.222],
            [0.531, 0.113, 0.126],
          ]
        : armor >= 3
          ? [
              [0.276, 0.16, 0.211],
              [0.337, 0.197, 0.241],
              [0.415, 0.193, 0.258],
              [0.486, 0.158, 0.24],
              [0.52, 0.117, 0.189],
              [0.54, 0.096, 0.129],
            ]
          : torso;
    const muscle = 1 + (style.muscle ?? 0) * 0.36;
    const curve = (x, w) => Math.exp(-((x / w) ** 2));
    const bodyProfile = (y, z, f) => {
      const d = Math.abs(z);
      if (f < 0) return f * 0.015 * curve(d - 0.11, 0.086) * curve(y - 0.39, 0.149);
      const pec = curve(d - 0.102, 0.093) * curve(y - 0.376 - 0.1 * d, 0.062);
      const abs =
        curve(d - 0.055, 0.043) *
        (0.8 * curve(y - 0.172, 0.029) + curve(y - 0.232, 0.03) + curve(y - 0.292, 0.027));
      const seam = curve(z, 0.014) * curve(y - 0.336, 0.135);
      return f * muscle * (0.033 * pec - 0.012 * seam + (style.woman ? 0.006 : 0.018) * abs);
    };
    // Seat rounded leather partly in the cloth to avoid a gap in profile.
    const strapOffset = (radius) => armor < 2 ? 0.018 + radius * 0.55 : radius + 0.003;
    const onShell = (point, clearance) => {
      const projected = projectToShell(point, shellRows, clearance);
      if (armor >= 2) return projected;
      const [, y, z] = point;
      let i = 0;
      while (i + 2 < torso.length && y > torso[i + 1][0]) i++;
      const a = torso[i],
        b = torso[i + 1],
        t = T.MathUtils.clamp((y - a[0]) / (b[0] - a[0]), 0, 1),
        rz = T.MathUtils.lerp(a[2], b[2], t),
        f =
          Math.abs(z) < rz
            ? (Math.sign(point[0]) || 1) * Math.sqrt(Math.max(0, 1 - (z / rz) ** 2))
            : 0;
      projected[0] += bodyProfile(y, z, f);
      return projected;
    };
    const shellTrim = (color, points, radius) =>
      trim(
        color,
        points.map((point) => onShell(point, strapOffset(radius))),
        radius,
      );
    const shellRelief = (color, points) =>
      relief(
        color,
        points.map((point) => onShell(point, 0.006)),
      );
    const shellBead = (color, point, radii, rot) =>
      bead(color, onShell(point, radii[0] + 0.002), radii, rot);
    if (armor < 2) {
      const rows = [];
      for (let i = 1; i < torso.length; i++) {
        const a = torso[i - 1],
          b = torso[i];
        for (let j = 0; j < 7; j++) rows.push(a.map((v, k) => v + ((b[k] - v) * j) / 7));
      }
      rows.push(torso.at(-1));
      shape(style.woman ? dye : skin, rows, [], [], 48, bodyProfile);
      const clothRows = rows
        .filter(([y]) => y <= 0.526)
        .map(([y, rx, rz, dx = 0, dz = 0]) => [y, rx + 0.01, rz + 0.01, dx, dz]);
      shape(
        dye,
        clothRows,
        [],
        [],
        48,
        (y, z, f) => bodyProfile(y, z, f) + Math.sign(f) * 0.008,
      );
    } else shape(dark, torso);
    shape(skin, [
      [0.463, 0.097, 0.109],
      [0.586, 0.078, 0.085, 0.02],
      [0.632, 0.09, 0.086, 0.028],
    ]);
    if (armor < 2) {
      const r = 0.174 * belly;
      const radius = 0.033;
      // Attach fittings to the outer edge of the same strap path, even on broader builds.
      const fitting = (y, z) => onShell([1, y, z], strapOffset(radius) + radius);
      const buckleY = 0.315;
      for (const s of [-1, 1]) {
        shellTrim(
          hide,
          [
            [0.018, 0.498, 0.156 * s],
            [0.134, 0.462, 0.153 * s],
            [0.205, 0.385, 0.087 * s],
            [0.2, buckleY, 0],
            [r + 0.008, 0.238, -0.061 * s],
            [r * 0.82, 0.11, -0.128 * s],
          ],
          radius,
        );
        bead(brass, fitting(0.385, 0.087 * s), [0.016, 0.028, 0.028]);
        shellTrim(
          hide,
          [
            [-0.005, 0.494, 0.154 * s],
            [-0.157, 0.402, 0.107 * s],
            [-0.17 * belly, 0.232, 0],
            [-0.132 * belly, 0.12, -0.09 * s],
          ],
          0.032,
        );
      }
      const [x] = fitting(buckleY, 0);
      bead(gold, [x, buckleY, 0], [0.018, 0.044, 0.044]);
      bead(hide, [x + 0.014, buckleY, 0], [0.009, 0.032, 0.032]);
      bead(light, [x + 0.022, buckleY, 0], [0.008, 0.019, 0.019]);
    } else if (armor === 2) {
      shape('#536471', shellRows);
      for (let j = 0; j < 12; j++) {
        const f = Math.max(0, (j / 11 - 0.62) / 0.38);
        band(
          j % 3 === 0 ? '#b0c8d2' : metal,
          0.139 + j * 0.028,
          0.18 * belly * (1 - f) + 0.2 * f,
          0.22 * belly * (1 - f) + 0.264 * f,
          0.014,
        );
      }
    } else {
      for (let j = 0; j < 3; j++) {
        const y = 0.097 + j * 0.067,
          r = (0.156 + j * 0.006) * belly,
          w = (0.185 + j * 0.012) * belly;
        shape(metal, [
          [y, r + 0.01, w],
          [y + 0.018, r + 0.012, w + 0.002],
          [y + 0.083, r, w + 0.015],
        ]);
        band(gold, y + 0.011, r + 0.014, w + 0.003, 0.01);
      }
      shape(metal, shellRows);
      for (const s of [-1, 1]) {
        shellTrim(
          gold,
          [
            [0.17, 0.301, 0],
            [0.165, 0.298, s * 0.089],
            [0.118, 0.329, s * 0.194],
            [0.031, 0.412, s * 0.25],
          ],
          0.012,
        );
        shellTrim(
          hide,
          [
            [0.177, 0.388, s * 0.124],
            [0.119, 0.49, s * 0.163],
            [0, 0.535, s * 0.177],
            [-0.111, 0.482, s * 0.16],
          ],
          0.03,
        );
        shellBead(light, [0.174, 0.423, s * 0.134], [0.016, 0.034, 0.034]);
        for (let j = 0; j < 4; j++) {
          const y = 0.349 + j * 0.021;
          shellRelief(gold, [
            [0.202, y, 0],
            [0.193, y + 0.012, s * 0.065],
            [0.171, y + 0.056, s * 0.124],
            [0.198, y + 0.025, s * 0.025],
          ]);
        }
      }
      if (armor === 4) {
        // Anchor the whole relief once so eyes and muzzle retain their sculpted depth.
        const [x, y] = onShell([1, 0.387, 0], 0.016);
        lion(x, y, 0.105, bead, relief);
      }
    }
    const belt = Math.max(1, belly);
    band(hide, 0.09, 0.177 * belt, 0.207 * belt, 0.095);
    for (const y of [0.049, 0.132]) band(gold, y, 0.179 * belt, 0.209 * belt, 0.013);
    for (let i = 0; i < 16; i++)
      bead(
        brass,
        [0.177 * belt * Math.cos((i * Math.PI) / 8), 0.093, 0.207 * belt * Math.sin((i * Math.PI) / 8)],
        [0.012, 0.012, 0.012],
      );
    bead(light, [0.179 * belt, 0.09, 0], [0.02, 0.051, 0.055]);
    if (armor >= 3) band(dye, 0.513, 0.175, 0.22, 0.05);
    if (armor >= 3) band(bright, 0.535, 0.14, 0.182, 0.019);
  });
  const skirt = sculpt(root, ({ shape, relief, bead }) => {
    shape(dye, [
      [-0.191, 0.241, 0.269],
      [-0.126, 0.216, 0.257],
      [0.066, 0.158, 0.194],
    ]);
    for (let j = 0; j < 22; j++) {
      const a = (j * 2 * Math.PI) / 22;
      const pt = (da, y, r) => [Math.cos(a + da) * r, y, Math.sin(a + da) * (r + 0.031)];
      const edge = -0.166 + 0.018 * Math.sin(j * 2.7);
      relief(j % 2 ? hide : '#753820', [
        pt(-0.128, 0.055, 0.169),
        pt(0.128, 0.055, 0.169),
        pt(0.119, edge, 0.247),
        pt(0, edge - 0.035, 0.255),
        pt(-0.119, edge, 0.247),
      ]);
      if (armor > 0) bead(gold, pt(0, edge + 0.014, 0.247), [0.009, 0.011, 0.009]);
    }
  });
  function lion(x, y, size, bead, relief) {
    for (let j = 0; j < 16; j++) {
      const a = (j * Math.PI) / 8;
      const p = (r, d) => [x + 0.012, y + r * size * Math.cos(a + d), size * r * Math.sin(a + d)];
      relief(j % 2 ? light : brass, [p(0.49, -0.3), p(1.25, 0), p(0.49, 0.3)]);
    }
    bead(brass, [x + 0.02, y, 0], [0.035, size * 0.78, size * 0.64]);
    for (const side of [-1, 1]) {
      const panel = (depth, v, w) => [x + depth, y + v * size, side * w * size];
      relief(light, [panel(0.026, 0.34, 0.23), panel(0.031, 0.81, 0.63), panel(0.027, 0.08, 0.62)]);
      relief(gold, [
        panel(0.067, 0.01, 0.06),
        panel(0.051, 0.41, 0.17),
        panel(0.048, 0.54, 0.63),
        panel(0.052, 0.24, 0.52),
      ]);
      relief(brass, [
        panel(0.044, -0.23, 0.33),
        panel(0.046, 0.04, 0.6),
        panel(0.027, -0.57, 0.52),
        panel(0.044, -0.8, 0.27),
      ]);
      relief(light, [panel(0.064, -0.38, 0.23), panel(0.071, -0.38, 0.13), panel(0.063, -0.64, 0.18)]);
    }
    for (const s of [-1, 1]) {
      bead(
        '#331410',
        [x + 0.052, y + 0.19 * size, s * size * 0.29],
        [0.009, 0.09 * size, 0.155 * size],
        [-s * 0.38, 0, 0],
      );
      bead(light, [x + 0.048, y - 0.23 * size, s * 0.18 * size], [0.019, size * 0.245, size * 0.246]);
    }
    bead(dark, [x + 0.065, y - 0.081 * size, 0], [0.01, 0.118 * size, 0.176 * size]);
  }
  const shield = sculpt(root, ({ shape, trim, bead, relief }) => {
    if (!guard) {
      bead(skin, [-0.058, 0, 0], [0.077, 0.078, 0.064]);
      for (let j = 0; j < 4; j++) bead(skin, [0.004, 0.047 - j * 0.031, 0.014], [0.034, 0.019, 0.043]);
      bead(skin, [-0.012, 0.032, 0.044], [0.022, 0.038, 0.028]);
      return;
    }
    const face = (c, rows) => shape(c, rows, [], [0, 0, -Math.PI / 2], 48);
    const polar = (a, r, x) => [x, r * Math.cos(a), r * Math.sin(a)];
    face(hide, [
      [-0.088, 0],
      [-0.068, 0.316],
      [-0.048, 0.367],
      [0.012, 0.369],
    ]);
    face(guard === 1 ? '#864527' : dye, [
      [0.008, 0.357],
      [0.03, 0.298],
      [0.046, 0.22],
      [0.056, 0],
    ]);
    for (const [r, w, c] of [
      [0.37, 0.017, gold],
      [0.346, 0.006, light],
      [0.295, 0.005, brass],
      [0.109, 0.009, gold],
    ]) {
      trim(
        c,
        Array.from({ length: 49 }, (_, j) => polar((j * Math.PI) / 24, r, 0.075 - r * 0.165)),
        w,
      );
    }
    for (let j = 0; j < 28; j++) {
      const a = (Math.PI * j) / 14;
      bead(light, polar(a, 0.324, 0.031), [0.008, 0.009, 0.009]);
    }
    if (guard === 1) {
      for (let j = -3; j <= 3; j++) {
        const z = j * 0.085,
          y = Math.sqrt(0.33 ** 2 - z * z);
        trim(
          hide,
          [
            [0.023, -y, z],
            [0.059 - 0.36 * z * z, 0, z],
            [0.023, y, z],
          ],
          0.006,
        );
      }
    } else
      for (let j = 0; j < 12; j++) {
        const a = (j * Math.PI) / 6 + 0.135;
        relief(j % 2 ? gold : light, [
          polar(a - 0.205, 0.112, 0.061),
          polar(a + 0.02, 0.279, 0.043),
          polar(a + 0.19, 0.112, 0.062),
          polar(a, 0.146, 0.065),
        ]);
        relief(dark, [polar(a - 0.04, 0.113, 0.066), polar(a, 0.232, 0.055), polar(a + 0.06, 0.113, 0.065)]);
      }
    if (guard === 2 && style.gear) lion(0.054, 0, 0.137, bead, relief);
    else
      face(gold, [
        [0.056, 0.105],
        [0.069, 0.098],
        [0.09, 0.071],
        [0.102, 0.039],
        [0.103, 0],
      ]);
  });
  const sword = sculpt(root, ({ shape, band, bead, relief, trim }) => {
    shape(hide, [
      [-0.17, 0.018],
      [-0.136, 0.024],
      [0.087, 0.022],
      [0.108, 0.03],
    ]);
    bead(brass, [0, -0.146, 0], [0.047, 0.04, 0.042]);
    bead(gold, [0, 0.101, 0], [0.096, 0.039, 0.043]);
    band(dark, 0.127, 0.077, 0.03, 0.022);
    if (weapon === 7) {
      // Aurelius carries a ceremonial falx with a garnet fuller and gilded quillons.
      for (const s of [-1, 1]) {
        const ridge = [
          [0, 0.128, 0.021 * s],
          [0.018, 0.312, 0.027 * s],
          [0.089, 0.486, 0.026 * s],
          [0.084, 0.614, 0.018 * s],
          [0, 0.735, 0],
        ];
        const back = [
          [0.042, 0.128, 0],
          [0.087, 0.304, 0],
          [0.176, 0.488, 0],
          [0.151, 0.635, 0],
          [0, 0.735, 0],
        ];
        const edge = [
          [-0.039, 0.128, 0],
          [-0.042, 0.313, 0],
          [0.004, 0.474, 0],
          [0.028, 0.59, 0],
          [0, 0.735, 0],
        ];
        for (let i = 0; i < 4; i++) {
          relief(brass, [ridge[i], back[i], back[i + 1], ridge[i + 1]]);
          relief(light, [ridge[i], edge[i], edge[i + 1], ridge[i + 1]]);
        }
        trim(dye, ridge, 0.008);
        trim('#e6edf0', edge, 0.008);
        trim(
          gold,
          [
            [0, 0.095, 0],
            [s * 0.108, 0.122, 0],
            [s * 0.164, 0.209, 0],
          ],
          0.019,
        );
        bead('#a41625', [0, 0.113, s * 0.049], [0.04, 0.051, 0.022]);
      }
    } else if (weapon === 5) {
      shape(hide, [
        [0.13, 0.033],
        [0.6, 0.031],
        [0.658, 0],
      ]);
      for (const s of [-1, 1]) {
        relief(metal, [
          [0, 0.349, 0],
          [s * 0.172, 0.49, 0],
          [s * 0.226, 0.41, 0],
          [s * 0.217, 0.629, 0],
          [s * 0.154, 0.718, 0],
          [0, 0.59, 0],
        ]);
        trim(
          light,
          [
            [s * 0.226, 0.41, 0],
            [s * 0.217, 0.629, 0],
            [s * 0.154, 0.718, 0],
          ],
          0.009,
        );
      }
      shape(gold, [
        [0.47, 0.06],
        [0.63, 0.05],
        [0.735, 0],
      ]);
    } else if (weapon === 6) {
      shape(hide, [
        [-0.51, 0.016],
        [0.52, 0.019],
      ]);
      shape(light, [
        [0.464, 0.028],
        [0.515, 0.043, 0.017],
        [0.735, 0],
      ]);
      for (const s of [-1, 1])
        trim(
          gold,
          [
            [0, 0.492, 0],
            [s * 0.059, 0.515, 0],
            [s * 0.077, 0.657, 0],
          ],
          0.009,
        );
    } else {
      const edge = weapon === 1 ? '#d3a052' : weapon === 4 ? '#f4c870' : '#e6edf0';
      const width = [0.035, 0.068, 0.047, 0.058, 0.075][weapon];
      const curve = weapon === 1 ? 0.089 : weapon === 3 ? -0.046 : 0;
      for (const s of [-1, 1]) {
        for (const k of [-1, 1]) {
          const ridge = [0, 0.134, s * 0.017];
          relief(
            weapon === 1
              ? k === 1
                ? '#a86a34'
                : '#d3a052'
              : weapon === 4
                ? sunsteel
                : k === 1
                  ? '#b0c8d2'
                  : '#7795a1',
            [
              ridge,
              [k * width, 0.134, 0],
              [k * width * 0.8 + curve * 0.5, 0.42, 0],
              [k * width * 0.91 + curve, 0.584, 0],
              [0, 0.735, 0],
              [0, 0.451, s * 0.015],
            ],
          );
          trim(
            edge,
            [
              [k * width, 0.134, 0],
              [k * width * 0.8 + curve * 0.5, 0.42, 0],
              [k * width * 0.91 + curve, 0.584, 0],
              [0, 0.735, 0],
            ],
            0.0024,
          );
        }
      }
      if (weapon === 4) {
        for (const d of [-1, 1]) {
          for (let j = 0; j < 4; j++) {
            const y = 0.189 + j * 0.095;
            relief(sunsteel, [
              [d * 0.051, y, 0],
              [d * (0.091 + 0.012 * Math.sin(j * 8)), y + 0.085, 0],
              [d * 0.074, y + 0.11, 0],
              [d * 0.1, y + 0.162, 0],
              [d * 0.044, y + 0.116, 0],
            ]);
          }
        }
      }
      if (weapon >= 3) {
        for (const sign of [-1, 1]) {
          trim(
            gold,
            [
              [sign * 0.034, 0.082, 0],
              [sign * 0.125, 0.123, 0],
              [sign * 0.148, 0.201, 0],
            ],
            0.014,
          );
          bead(weapon === 4 ? '#d42115' : '#006d86', [0, 0.104, 0.044 * sign], [0.03, 0.028, 0.014]);
        }
        trim(
          gold,
          [
            [0, 0.142, 0.02],
            [curve * 0.4, 0.34, 0.02],
            [curve * 0.5, 0.52, 0.02],
          ],
          0.004,
        );
      }
    }
    bead(wrist === 2 ? '#812215' : hide, [0, -0.005, 0], [0.073, 0.088, 0.059]);
    for (let j = 0; j < 4; j++) bead(skin, [0.035, -0.064 + j * 0.036, 0.023], [0.047, 0.021, 0.046]);
    bead(skin, [-0.018, 0.038, 0.046], [0.053, 0.028, 0.025], [0, 0, 0.42]);
  });
  if (guard === 1) shield.scale.set(1, 0.78, 0.78);
  if (guard === 3) shield.scale.set(1, 1.48, 0.94);
  if (style.rival === 5) shield.scale.set(1, 1.15, 1.15);
  return { helm, chest, skirt, shield, sword, skin, dye, gold, metal, armor, wrist, boots, guard };
}
