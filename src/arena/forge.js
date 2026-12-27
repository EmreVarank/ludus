import * as T from 'three';
import { tiers, tierOf } from '../tiers.ts';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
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
  ...tiers.flatMap((t) => [t.metal, t.trim]),
]);
// Beaten bronze shines less than steel. A full highlight would bleach the broad blade to wood.
const bronze = ['#8f4a1a', '#b9702c'];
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
        new Float32Array(count).fill(color === sunsteel ? 2 : bronze.includes(color) ? 0.22 : alloy.has(color) ? 1 : 0),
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
    add(new T.TubeGeometry(curve, Math.max(4, path.length * 2), thickness, thickness < 0.005 ? 3 : 5, false), color);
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
    add(new T.SphereGeometry(1, ...(Math.max(...radii) < 0.02 ? [6, 4] : Math.max(...radii) < 0.06 ? [8, 6] : [10, 7])).scale(...radii), color, at, rot);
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
  hide = '#502720';
// Adapt the original weapon catalogue to the GLB palm. Hands now belong to the skin.
export function weaponMesh(root, style) {
  const { dye, metal } = style;
  const [weapon] = style.gear;
  // Rivals keep their own colours. The player's weapon shows its level.
  const tier = style.rival === undefined ? tierOf(weapon) : undefined;
  const gold = tier?.trim ?? style.gold,
    pommel = tier?.metal ?? brass;
  const sword = sculpt(root, ({ shape, band, bead, relief, trim }) => {
    shape(hide, [
      [-0.17, 0.018],
      [-0.136, 0.024],
      [0.087, 0.022],
      [0.108, 0.03],
    ]);
    bead(pommel, [0, -0.146, 0], [0.047, 0.04, 0.042]);
    bead(gold, [0, 0.101, 0], [0.096, 0.039, 0.043]);
    band(dark, 0.127, 0.077, 0.03, 0.022);
    const foreign = style.rival !== undefined;
    if (foreign && weapon === 7) {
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
    } else if (foreign && weapon === 5) {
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
    } else if (foreign && weapon === 6) {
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
      const edge = tier ? tier.trim : weapon === 1 ? '#d3a052' : weapon === 4 ? '#f4c870' : '#e6edf0';
      const width = [0.035, 0.068, 0.047, 0.058, 0.075, 0.064, 0.058, 0.08][weapon];
      const curve = weapon === 1 ? 0.089 : weapon === 3 ? -0.046 : weapon === 5 ? 0.07 : 0;
      for (const s of [-1, 1]) {
        for (const k of [-1, 1]) {
          const ridge = [0, 0.134, s * 0.017];
          relief(
            weapon === 1
              ? k === 1
                ? bronze[0]
                : bronze[1]
              : weapon === 4
                ? sunsteel
                : tier
                  ? k === 1
                    ? tier.trim
                    : tier.metal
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
      // Crystal shards grow out of the ice blade, tongues of gold fire out of Jupiter's.
      if (weapon === 6 || weapon === 7)
        for (const d of [-1, 1])
          for (let j = 0; j < 5; j++) {
            const y = 0.17 + j * 0.088,
              out = (weapon === 6 ? 0.034 : 0.046) * (1 - j * 0.11),
              root = width * (0.92 - j * 0.03);
            relief(weapon === 7 ? sunsteel : j % 2 ? tier.trim : tier.metal, [
              [d * root * 0.7, y, 0.004],
              [d * (root + out), y + (weapon === 6 ? 0.075 : 0.1), 0],
              [d * root * 0.7, y + 0.066, -0.004],
            ]);
          }
      if (weapon === 5) {
        // A crescent moon holds the blade.
        for (const d of [-1, 1])
          relief(d > 0 ? tier.trim : tier.metal, [
            [d * 0.03, 0.09, 0.012],
            [d * 0.13, 0.1, 0.006],
            [d * 0.172, 0.215, 0],
            [d * 0.115, 0.15, 0.008],
            [d * 0.03, 0.142, 0.012],
          ]);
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
          bead({ 4: '#d42115', 5: '#2f9d8d', 6: '#1d5fd1', 7: '#fff0a0' }[weapon] ?? '#006d86', [0, 0.104, 0.044 * sign], [0.03, 0.028, 0.014]);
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
  });
  sword.geometry.rotateX(Math.PI / 2);
  sword.geometry.scale(1, 1, 0.771 / 0.735);
  return sword;
}
export function insignia(parent, gold, radius, tier) {
  const light = tier?.trim ?? '#f4c870',
    brass = tier?.metal ?? '#d3a052';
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
  const badge = sculpt(parent, ({ bead, relief }) => lion(0, 0, radius, bead, relief));
  // The head is modelled facing x with y up. Armour and shields face -y with z up.
  badge.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(V(0, -1, 0), V(0, 0, 1), V(-1, 0, 0)));
  return badge;
}
