import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const alloy = new Set([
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
    varying vec3 pigment, n, local, worldPoint;
    varying float metal;
    void main(){
      pigment=color; metal=polish; local=position;
      worldPoint=(modelMatrix*vec4(position,1.)).xyz;
      n=normalMatrix*normal;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader: `
    varying vec3 pigment, n, local, worldPoint;
    uniform vec3 hotPoint,fireColor;
    uniform float heat;
    varying float metal;
    float noise(vec3 p) {
      p=fract(p*.1031);p+=dot(p,p.yzx+33.33);
      return fract((p.x+p.y)*p.z);
    }
    void main(){
      vec3 N=normalize(n);
      if (N.z<0.) N=-N;
      vec3 key=normalize(vec3(-.56,.84,.44));
      float l=dot(N,key);
      float band=.14+.24*smoothstep(-.18,-.115,l)+.38*smoothstep(.26,.33,l)+.36*smoothstep(.73,.83,l);
      vec3 light=mix(vec3(.64,.67,.91),vec3(1.14,1.,.86),smoothstep(-.35,.55,l));
      float wear=noise(floor(local*vec3(190.,530.,270.)));
      float rim=pow(1.-max(N.z,0.),2.);
      vec3 outColor=pigment*light*band*(.95+.085*wear);
      float spec=max(dot(N,normalize(key+vec3(0.,0.,1.))),0.);
      outColor+=vec3(1.,.86,.59)*(.055+metal*.87)*(.24*pow(spec,12.)+.85*pow(spec,68.));
      outColor+=vec3(1.,.54,.19)*rim*max(.0,N.y+.34-N.x*.65)*(.35+.53*metal);
      outColor+=vec3(.38,.56,.71)*pow(max(dot(N,normalize(vec3(1.,.35,.05))),0.),8.)*metal*.53;
      outColor*=.095+.905*smoothstep(.07,.24,N.z);
      vec3 delta=hotPoint-worldPoint;
      outColor+=fireColor*heat*(.26+.61*metal)/(1.+dot(delta,delta)*15.);
      gl_FragColor=vec4(outColor,1.);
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
      new T.BufferAttribute(new Float32Array(count).fill(alloy.has(color) ? 1 : 0), 1),
    );
    parts.push(data);
  }
  function shape(color, rows, pos, rot, steps = 16) {
    const points = [],
      index = [];
    for (const [y, rx, rz = rx, dx = 0, dz = 0] of rows) {
      for (let i = 0; i < steps; i++) {
        const a = (i * 2 * Math.PI) / steps;
        points.push(dx + rx * Math.cos(a), y, dz + rz * Math.sin(a));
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
  const helm = sculpt(root, ({ shape, bead, trim, relief, band }) => {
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
    const arch = (a, r, z) => [-0.016 + r * Math.cos(a), 0.034 + r * Math.sin(a), z];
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
    shape(dark, [
      [0.015, 0.151, 0.18],
      [0.12, 0.142, 0.171],
      [0.24, 0.15, 0.19],
      [0.377, 0.184, 0.243],
      [0.477, 0.149, 0.234],
      [0.54, 0.089, 0.113],
      [0.56, 0],
    ]);
    shape(skin, [
      [0.463, 0.097, 0.109],
      [0.586, 0.078, 0.085, 0.02],
      [0.632, 0.09, 0.086, 0.028],
    ]);
    for (let j = 0; j < 3; j++) {
      const y = 0.097 + j * 0.067,
        r = 0.145 + j * 0.006,
        w = 0.18 + j * 0.012;
      shape(metal, [
        [y, r + 0.01, w],
        [y + 0.018, r + 0.012, w + 0.002],
        [y + 0.083, r, w + 0.015],
      ]);
      band(gold, y + 0.011, r + 0.014, w + 0.003, 0.01);
    }
    shape(metal, [
      [0.276, 0.16, 0.211],
      [0.337, 0.197, 0.241],
      [0.415, 0.193, 0.258],
      [0.486, 0.158, 0.24],
      [0.52, 0.117, 0.189],
      [0.54, 0.096, 0.129],
    ]);
    for (const s of [-1, 1]) {
      trim(
        gold,
        [
          [0.17, 0.301, 0],
          [0.165, 0.298, s * 0.089],
          [0.118, 0.329, s * 0.194],
          [0.031, 0.412, s * 0.25],
        ],
        0.012,
      );
      trim(
        hide,
        [
          [0.177, 0.388, s * 0.124],
          [0.119, 0.49, s * 0.163],
          [0, 0.535, s * 0.177],
          [-0.111, 0.482, s * 0.16],
        ],
        0.03,
      );
      bead(light, [0.174, 0.423, s * 0.134], [0.016, 0.034, 0.034]);
      for (let j = 0; j < 4; j++) {
        const y = 0.349 + j * 0.021;
        relief(gold, [
          [0.202, y, 0],
          [0.193, y + 0.012, s * 0.065],
          [0.171, y + 0.056, s * 0.124],
          [0.198, y + 0.025, s * 0.025],
        ]);
      }
    }
    band(hide, 0.09, 0.172, 0.202, 0.095);
    for (const y of [0.049, 0.132]) band(gold, y, 0.172, 0.204, 0.013);
    for (let i = 0; i < 16; i++)
      bead(
        brass,
        [0.172 * Math.cos((i * Math.PI) / 8), 0.093, 0.202 * Math.sin((i * Math.PI) / 8)],
        [0.012, 0.012, 0.012],
      );
    bead(light, [0.177, 0.09, 0], [0.02, 0.051, 0.055]);
    band(dye, 0.513, 0.175, 0.22, 0.05);
    band(bright, 0.535, 0.14, 0.182, 0.019);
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
      bead(gold, pt(0, edge + 0.014, 0.247), [0.009, 0.011, 0.009]);
    }
  });
  const shield = sculpt(root, ({ shape, trim, bead, relief }) => {
    const face = (c, rows) => shape(c, rows, [], [0, 0, -Math.PI / 2], 48);
    const polar = (a, r, x) => [x, r * Math.cos(a), r * Math.sin(a)];
    face(hide, [
      [-0.088, 0],
      [-0.068, 0.316],
      [-0.048, 0.367],
      [0.012, 0.369],
    ]);
    face(dye, [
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
    for (const s of [-1, 1]) {
      for (const k of [-1, 1]) {
        const ridge = [0, 0.134, s * 0.017];
        relief(k === 1 ? '#b0c8d2' : '#7795a1', [
          ridge,
          [k * 0.055, 0.134, 0],
          [k * 0.044, 0.42, 0],
          [k * 0.049, 0.584, 0],
          [0, 0.735, 0],
          [0, 0.451, s * 0.015],
        ]);
        trim(
          '#e6edf0',
          [
            [k * 0.055, 0.134, 0],
            [k * 0.044, 0.42, 0],
            [k * 0.049, 0.584, 0],
            [0, 0.735, 0],
          ],
          0.0024,
        );
      }
    }
    bead(hide, [0, -0.005, 0], [0.073, 0.088, 0.059]);
    for (let j = 0; j < 4; j++) bead(skin, [0.035, -0.064 + j * 0.036, 0.023], [0.047, 0.021, 0.046]);
    bead(skin, [-0.018, 0.038, 0.046], [0.053, 0.028, 0.025], [0, 0, 0.42]);
  });
  return { helm, chest, skirt, shield, sword, skin, dye, gold, metal };
}
