import * as T from 'three';
import { playable } from '../arena/bodies.js';
import { lighting } from '../arena/gladiator.js';
import { sculpt, ink } from '../arena/forge.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { strider } from '../arena/stride.js';
import { streetFoot } from './life.ts';
import { scaleAt, tilt, roadContact } from './stroll.ts';
import { castShadow, aim } from './shadow.js';
import { glowAt, palette } from './grounds.ts';

const leather = '#542617',
  trimGold = '#f4c870';
const robes = [
  ['#efe3c5', '#a42921', '#bd7149', '#392018'],
  ['#499294', '#e6bd62', '#d89160', '#40201b'],
  ['#bd442a', '#ead2a8', '#88431e', '#21151a'],
  ['#ebcd8c', '#236a6e', '#b76c3c', '#653421'],
  ['#f5e8cc', '#603855', '#de985d', '#e8d8b9'],
  ['#963548', '#eb953e', '#995934', '#1c1612'],
  ['#687343', '#eed3aa', '#e1a771', '#834022'],
  ['#c74b26', '#74412c', '#a95832', '#33201a'],
];
function pivot(parent, ...xyz) {
  const part = new T.Group();
  parent.add(part);
  part.position.set(...xyz);
  return part;
}
function portrait(parent, skin, hair, kind) {
  const woman = kind === 1 || kind === 3 || kind === 5;
  return sculpt(parent, ({ shape, bead, trim, band }) => {
    shape(skin, [
      [-0.135, 0.046, 0.054, 0.019],
      [-0.096, 0.087, 0.092, 0.018],
      [-0.033, 0.118, 0.114],
      [0.056, 0.125, 0.118, -0.014],
      [0.123, 0.076, 0.079, -0.015],
      [0.14, 0],
    ]);
    bead(skin, [0.115, -0.018, 0], [0.036, 0.034, 0.023], [0, 0, 0.36]);
    shape(hair, [
      [0.032, 0.144, 0.125, -0.023],
      [0.09, 0.136, 0.12, -0.029],
      [0.15, 0.084, 0.095, -0.035],
      [0.177, 0.018, 0.03, -0.042],
    ]);
    bead(hair, [-0.089, 0.005, 0], [0.078, 0.115, 0.114]);
    for (let side of [-1, 1]) {
      bead(skin, [-0.017, -0.028, 0.111 * side], [0.023, 0.036, 0.013]);
      bead('#2d1811', [0.111, 0.004, 0.05 * side], [0.008, 0.011, 0.013]);
      trim(
        hair,
        [
          [0.116, 0.026, 0.03 * side],
          [0.108, 0.033, 0.065 * side],
          [0.092, 0.031, 0.083 * side],
        ],
        0.009,
      );
      if (woman) bead(trimGold, [-0.012, -0.063, 0.121 * side], [0.012, 0.021, 0.011]);
    }
    if (woman) {
      bead(hair, [-0.174, 0.075, 0], [0.079, 0.082, 0.082]);
      band(trimGold, 0.066, 0.148, 0.132, 0.014, -0.022);
    } else if (kind === 2 || kind === 4 || kind === 7) {
      shape(hair, [
        [-0.173, 0.033, 0.058, 0.046],
        [-0.125, 0.077, 0.085, 0.039],
        [-0.071, 0.106, 0.105, 0.018],
        [-0.052, 0.105, 0.109, 0.012],
      ]);
    }
    if (kind === 7) {
      shape('#a86a34', [
        [0.021, 0.174, 0.149, -0.012],
        [0.089, 0.15, 0.138, -0.021],
        [0.153, 0.107, 0.108, -0.02],
        [0.19, 0],
      ]);
      band(trimGold, 0.037, 0.176, 0.152, 0.018, -0.012);
      bead('#922821', [-0.064, 0.174, 0], [0.175, 0.071, 0.043]);
    }
  });
}
function citizen(kind) {
  const root = new T.Group(),
    body = pivot(root, 0, 0.87, 0);
  const [cloth, sash, skin, hair] = robes[kind];
  const long = [1, 3, 4, 5].includes(kind),
    cargo = kind === 2 || kind === 6,
    guard = kind === 7;
  const hem = long ? -0.606 : -0.248;
  sculpt(body, ({ shape, band, bead, trim, relief }) => {
    shape(cloth, [
      [hem, 0.205, 0.264],
      [hem + 0.14, 0.185, 0.23],
      [-0.02, 0.157, 0.208],
      [0.12, 0.14, 0.17],
      [0.27, 0.174, 0.195, 0.01],
      [0.407, 0.143, 0.216],
      [0.468, 0.115, 0.159],
      [0.505, 0.08, 0.099],
    ]);
    for (let j = 0; j < 14; j++) {
      const a = (j * Math.PI) / 7,
        pt = (r, y, delta = 0) => [Math.cos(a + delta) * r, y, Math.sin(a + delta) * (r + 0.052)];
      relief(new T.Color(cloth).multiplyScalar(0.67 + 0.17 * (j % 3)), [
        pt(0.144, 0.088),
        pt(0.212, hem, -0.12),
        pt(0.21, hem, 0.05),
      ]);
    }
    band(sash, hem + 0.056, 0.209, 0.268, 0.048);
    band(trimGold, hem + 0.092, 0.207, 0.267, 0.011);
    band(leather, 0.11, 0.154, 0.189, 0.071);
    band(trimGold, 0.141, 0.154, 0.19, 0.014);
    bead(trimGold, [0.157, 0.107, 0], [0.012, 0.028, 0.047]);
    shape(skin, [
      [0.446, 0.078],
      [0.562, 0.071],
    ]);
    if (guard) {
      for (let i = 0; i < 4; i++) band('#536471', 0.18 + i * 0.079, 0.187, 0.221, 0.075);
      band(trimGold, 0.156, 0.186, 0.223, 0.025);
    }
    for (let i = 0; i < 3; i++) {
      trim(
        sash,
        [
          [0.025, 0.183 + i * 0.033, -0.195],
          [0.175, 0.201 + i * 0.052, -0.043],
          [0.137, 0.294 + i * 0.045, 0.107],
          [0.028, 0.461, 0.168 - 0.02 * i],
          [-0.125, 0.361, 0.135],
          [-0.158, 0.208, -0.024],
          [-0.058, 0.15, -0.18],
        ],
        0.035,
      );
    }
    bead(trimGold, [0.125, 0.415, 0.142], [0.033, 0.038, 0.033]);
    if (kind === 0 || kind === 4 || guard) {
      shape(sash, [
        [-0.326, 0.051, 0.174, -0.227],
        [-0.183, 0.053, 0.192, -0.216],
        [0.351, 0.041, 0.192, -0.139],
        [0.462, 0.019, 0.113, -0.068],
      ]);
    }
    if (cargo) {
      if (kind === 2) {
        shape(
          '#bf6431',
          [
            [-0.174, 0.062],
            [-0.1, 0.122],
            [0.042, 0.139],
            [0.118, 0.077],
            [0.205, 0.053],
            [0.225, 0.071],
            [0.239, 0],
          ],
          [0.292, 0.117, 0],
        );
        for (let s of [-1, 1])
          trim(
            '#e49552',
            [
              [0.293, 0.323, 0.047 * s],
              [0.293, 0.286, 0.162 * s],
              [0.293, 0.168, 0.137 * s],
            ],
            0.018,
          );
        for (let y of [0.123, 0.18])
          trim(
            '#5e2e22',
            Array.from({ length: 14 }, (_, i) => [
              0.292 + 0.138 * Math.cos((i * Math.PI) / 6.5),
              y,
              0.138 * Math.sin((i * Math.PI) / 6.5),
            ]),
            0.013,
          );
      } else {
        shape(
          '#a3612d',
          [
            [0.009, 0.126, 0.146],
            [0.183, 0.198, 0.241],
            [0.201, 0.194, 0.24],
            [0.207, 0],
          ],
          [0.331, 0, 0],
        );
        for (let y of [0.046, 0.103, 0.167])
          trim(
            '#ecaf57',
            Array.from({ length: 15 }, (_, i) => [
              0.33 + (0.126 + y * 0.43) * Math.cos((i * Math.PI) / 7),
              y,
              (0.157 + y * 0.54) * Math.sin((i * Math.PI) / 7),
            ]),
            0.009,
          );
        for (let i = 0; i < 12; i++)
          bead(
            ['#ae3015', '#f28e21', '#78982b'][i % 3],
            [0.344 + 0.117 * Math.sin(i * 5), 0.219 + 0.02 * (i % 3), 0.144 * Math.cos(i * 5)],
            [0.049, 0.042, 0.046],
          );
      }
    }
  });
  const head = portrait(body, skin, hair, kind);
  head.position.set(0.027, 0.631, 0);
  const joints = [-1, 1].map((side) => {
    const hip = pivot(root, 0, 0.879, 0.091 * side),
      knee = pivot(hip, 0, -0.403, 0),
      ankle = pivot(knee, 0, -0.405, 0),
      shoe = pivot(ankle, 0, 0.405, 0);
    const shoulder = pivot(body, 0, 0.408, side * 0.201);
    const elbow = pivot(shoulder, 0, -0.275, 0);
    if (!long)
      sculpt(hip, ({ shape }) =>
        shape(skin, [
          [-0.447, 0.057],
          [-0.375, 0.076],
          [-0.237, 0.091],
          [-0.095, 0.104],
        ]),
      );
    sculpt(knee, ({ shape, band }) => {
      shape(skin, [
        [-0.416, 0.049],
        [-0.275, 0.057],
        [-0.114, 0.08, 0.071, -0.015],
        [0.025, 0.062],
      ]);
      for (const h of [-0.35, -0.29]) band(leather, h, 0.062, 0.062, 0.026);
      if (guard)
        shape('#a86a34', [
          [-0.37, 0.061],
          [-0.112, 0.089],
          [0.03, 0.043, 0.067, 0.045],
        ]);
    });
    sculpt(shoe, ({ shape }) => {
      shape(leather, [
        [-0.478, 0.125, 0.064, 0.053],
        [-0.435, 0.129, 0.064, 0.049],
        [-0.413, 0.089, 0.052, 0.037],
        [-0.377, 0.048, 0.053],
      ]);
    });
    sculpt(shoulder, ({ shape, band }) => {
      shape(skin, [
        [-0.304, 0.044],
        [-0.193, 0.059],
        [-0.069, 0.071],
        [0.014, 0.061],
      ]);
      shape(guard ? '#a86a34' : cloth, [
        [-0.163, 0.089],
        [-0.043, 0.099],
        [0.032, 0.073],
        [0.055, 0],
      ]);
      band(sash, -0.151, 0.093, 0.093, 0.028);
    });
    sculpt(elbow, ({ shape, bead }) => {
      shape(skin, [
        [-0.254, 0.033],
        [-0.162, 0.044],
        [-0.069, 0.058],
        [0.031, 0.046],
      ]);
      bead(skin, [0.008, -0.262, 0], [0.046, 0.063, 0.038]);
      if (guard && side === 1) {
        shape(
          '#67361b',
          [
            [-0.012, 0.016],
            [2.01, 0.016],
          ],
          [-0.984, -0.262, 0],
          [0, 0, -Math.PI / 2],
        );
        shape(
          '#b0c8d2',
          [
            [1.96, 0.032],
            [2.022, 0.056],
            [2.22, 0],
          ],
          [-0.984, -0.262, 0],
          [0, 0, -Math.PI / 2],
        );
      }
    });
    return { hip, knee, ankle, shoulder, elbow, side };
  });
  function pose(t, phase, activity, chat) {
    const sway = Math.cos(phase - 0.125) * activity;
    const height = activity ? 0.812 + 0.055 * (1 - Math.cos(2 * phase - 0.25)) / 2 : 0.87;
    body.position.y = height + 0.007 * Math.sin(t * 3);
    body.rotation.set(0.033 * sway, 0.119 * sway, -0.038 - 0.037 * activity);
    head.rotation.set(
      0,
      0.22 * Math.sin(0.92 * t + kind) + chat * 0.19,
      0.051 * Math.sin(t * 3.3) - chat * 0.124,
    );
    for (const { hip, knee, ankle, shoulder, elbow, side } of joints) {
      const step = side * sway;
      const { forward, lift } = streetFoot(phase, side, activity);
      const down = height - 0.073 - lift;
      hip.position.y = height;
      const bend = Math.acos(T.MathUtils.clamp((forward ** 2 + down ** 2 - 0.403 ** 2 - 0.405 ** 2) / (2 * 0.403 * 0.405), -1, 1));
      hip.rotation.z = Math.atan2(forward, down) + Math.atan2(0.405 * Math.sin(bend), 0.403 + 0.405 * Math.cos(bend));
      knee.rotation.z = -bend;
      ankle.rotation.z = bend - hip.rotation.z;
      shoulder.rotation.z = cargo ? 0.367 : guard && side === 1 ? 0.46 : -0.31 * step - 0.09 + 0.27 * chat;
      shoulder.rotation.x = -side * 0.133;
      elbow.rotation.z = cargo
        ? 1.52
        : guard && side === 1
          ? 1.11
          : 0.235 + 0.11 * activity + chat * (0.75 + side * 0.38);
    }
  }
  return { root, pose };
}
// The same inked cloth and skin, lit by the hour and by the nearest flame. Each citizen is one
// skinned mesh, so a crowd costs one draw per person in the picture and one in the shadow map.
function streetMaterial() {
  const lit = ink.fragmentShader
    .replace(
      'vec3 light=mix(vec3(.64,.67,.91),vec3(1.14,1.,.86),smoothstep(-.35,.55,l));',
      'vec3 light=mix(ambient*vec3(.71,.73,.93),keyColor*vec3(1.05,1.02,1.),smoothstep(-.35,.55,l));',
    )
    .replace(
      '#include <tonemapping_fragment>',
      `float warm=max(0.,dot(N,normalize(vec3(flame.xy,.55)))*.75+.25);
      outColor+=pigment*vec3(1.,.5,.19)*flame.z*warm*warm*1.5;
      float back=pow(1.-max(N.z,0.),2.4)*max(0.,dot(N.xy,rimSide));
      outColor+=(pigment*.6+.16)*rimColor*back;
      #include <tonemapping_fragment>`,
    );
  const value = (value) => ({ value });
  return new T.ShaderMaterial({
    uniforms: {
      heat: value(0),
      hotPoint: value(new T.Vector3()),
      fireColor: value(new T.Color()),
      keyColor: value(new T.Vector3(1, 1, 1)),
      ambient: value(new T.Vector3(1, 1, 1)),
      rimColor: value(new T.Vector3()),
      rimSide: value(new T.Vector2(-0.8, 0.6)),
      flame: value(new T.Vector3()),
    },
    vertexColors: true,
    side: T.DoubleSide,
    vertexShader: `
      #include <common>
      #include <skinning_pars_vertex>
      attribute float polish;
      varying vec3 pigment, n, local, worldPoint, viewPoint;
      varying float metal;
      void main(){
        pigment=color; metal=polish; local=position;
        vec3 transformed=position, objectNormal=normal;
        mat4 joint=bindMatrixInverse*getBoneMatrix(skinIndex.x);
        transformed=(joint*vec4(transformed,1.)).xyz;
        objectNormal=mat3(joint)*objectNormal;
        worldPoint=(modelMatrix*vec4(transformed,1.)).xyz;
        viewPoint=(modelViewMatrix*vec4(transformed,1.)).xyz;
        n=normalMatrix*objectNormal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.);
      }`,
    fragmentShader: 'uniform vec3 keyColor,ambient,rimColor,flame;uniform vec2 rimSide;' + lit,
  });
}
// Every sculpted part follows one joint. Merge the parts and keep the joint number as its bone.
function merge(root) {
  const parts = [],
    bones = [];
  root.traverse((node) => {
    if (!node.isMesh) return;
    const joint = node.parent.isGroup ? node : node.parent;
    let bone = bones.indexOf(joint);
    if (bone < 0) bone = bones.push(joint) - 1;
    const count = node.geometry.attributes.position.count;
    const index = new Uint16Array(count * 4),
      weight = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      index[i * 4] = bone;
      weight[i * 4] = 1;
    }
    node.geometry.setAttribute('skinIndex', new T.BufferAttribute(index, 4));
    node.geometry.setAttribute('skinWeight', new T.BufferAttribute(weight, 4));
    parts.push(node.geometry);
  });
  const geometry = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  const nodes = [];
  root.traverse((node) => nodes.push(node));
  return { geometry, bones: bones.map((bone) => nodes.indexOf(bone)) };
}
// Build each distinct citizen once. The creator can lend the city idle frames
// before entry. Going straight to the city still uses the same model builder.
const cache = new Map();
export function prepareCitizen(kind) {
  if (!cache.has(kind)) {
    const model = citizen(kind);
    cache.set(kind, { ...model, ...merge(model.root) });
  }
}
export function population(lost) {
  const scene = new T.Scene();
  lighting(scene);
  const [key, back, sky] = scene.children;
  const cam = new T.OrthographicCamera(-793, 793, 496, -496, 1, 2100);
  cam.position.z = 1050;
  const people = [];
  let renderer;
  const canvas = document.createElement('canvas');
  canvas.className = 'residents';
  canvas.setAttribute('aria-hidden', 'true');
  renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, stencil: true });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.07;
  canvas.addEventListener('webglcontextlost', () => {
    canvas.remove();
    lost?.();
  });
  const cloth = streetMaterial(),
    shadow = castShadow(),
    heroShadow = castShadow();
  // Keep identical outfits on shared geometry even when the plaza fills up.
  function get(kind, index) {
    if (people[index]?.kind === kind) return people[index];
    if (people[index]) {
      scene.remove(people[index].node);
      people[index].skeleton.dispose();
    }
    prepareCitizen(kind);
    const model = cache.get(kind);
    const node = new T.Group(),
      figure = new T.Group();
    const source = [],
      target = [];
    model.root.traverse((x) => source.push(x));
    // Only the joints are copied. The merged mesh replaces the separate parts.
    const twins = new Map([[model.root, figure]]);
    target.push(figure);
    for (const part of source.slice(1)) {
      const twin = new T.Object3D();
      twins.get(part.parent).add(twin);
      twins.set(part, twin);
      target.push(twin);
    }
    const skeleton = new T.Skeleton(
      model.bones.map((i) => target[i]),
      model.bones.map(() => new T.Matrix4()),
    );
    const mesh = new T.SkinnedMesh(model.geometry, cloth);
    mesh.bind(skeleton, new T.Matrix4());
    mesh.frustumCulled = false;
    mesh.layers.set(1);
    node.add(figure, mesh);
    scene.add(node);
    const person = {
      node,
      clone: figure,
      kind,
      skeleton,
      glow: null,
      pose(t, phase, activity, chat) {
        model.pose(t, phase, activity, chat);
        for (let i = 1; i < source.length; i++) {
          target[i].position.copy(source[i].position);
          target[i].quaternion.copy(source[i].quaternion);
        }
      },
    };
    mesh.onBeforeRender = (_, __, ___, ____, material) => {
      if (material === shadow) aim(shadow, node, person.glow.shadow);
      else {
        const { dir, power } = person.glow;
        cloth.uniforms.flame.value.set(dir[0], dir[1], power);
        cloth.uniformsNeedUpdate = true;
      }
    };
    return (people[index] = person);
  }
  let width = 0,
    height = 0;
  let champion,
    rig,
    identity = '';
  function roadHero(hero, t, glow, look) {
    const id = hero.key;
    if (id !== identity) {
      champion?.release();
      champion=playable(hero.outfit);
      if(!champion)throw new Error('Şehir modeli yüklenemedi');
      rig = strider(champion);
      scene.add(champion.root);
      champion.root.traverse((part) => part.layers.set(2));
      identity = id;
    }
    const node = champion.root;

    node.position.set(hero.x - 793, 496 - hero.y, 2 * (hero.y - 550) + 8);
    const scale = scaleAt(hero.y);
    const ratio = (1.6 * height) / width;
    const widthFactor = T.MathUtils.clamp(ratio, 0.72, 1.68);
    rig.pose(hero.state, t, roadContact, widthFactor);
    node.scale.set(
      scale * hero.outfit.build * widthFactor,
      scale * hero.outfit.height * Math.min(1, 1.68 / ratio) * Math.cos(0.235) / Math.cos(tilt),
      scale,
    );
    node.rotation.set(tilt, hero.state.heading, 0);
    // By day the sun leads. At night the closest flames take its place.
    const night = look.key === 'Gece' ? 1 : 0;
    key.color.setRGB(1, night ? 0.62 : 0.84 * look.key3[1], night ? 0.3 : 0.66 * look.key3[2]);
    key.intensity = night ? 0.9 + 4.2 * glow.power : 3.5;
    if (night) key.position.set(glow.dir[0] * 4, 1.5 + glow.dir[1] * 2, 3);
    else key.position.set(-3, 4, 4);
    back.color.setRGB(...look.rim.map((v) => Math.min(1, v)));
    back.position.set(night ? 3 : -3, 2.5, -3);
    back.intensity = night ? 2.2 : 3.6;
    sky.intensity = night ? 0.8 : 1.45;
    sky.color.setRGB(...look.ambient.map((v) => Math.min(1, v * (night ? 1.6 : 1))));
  }
  return function paint(layer, walkers, clock, hero, time) {
    if (layer && canvas.previousSibling !== layer) layer.after(canvas);
    // The creator's idle pass uploads buffers at thumbnail size, off screen.
    const w = layer?.clientWidth ?? 64,
      h = layer?.clientHeight ?? 40;
    if (!w || !h) return;
    if (w !== width || h !== height) {
      width = w;
      height = h;
      const d = Math.min(2, window.devicePixelRatio * 1.4, Math.sqrt(2350000 / (w * h)));
      renderer.setSize(w * d, h * d, false);
    }
    const look = palette(time);
    cloth.uniforms.keyColor.value.set(...look.key3);
    cloth.uniforms.ambient.value.set(...look.ambient);
    cloth.uniforms.rimColor.value.set(...look.rim);
    cloth.uniforms.rimSide.value.set(look.key === 'Gece' ? 0.7 : -0.8, 0.6);
    for (let i = 0; i < walkers.length; i++) {
      const { kind, x, y, angle, size, phase, activity, chat } = walkers[i],
        actor = get(kind, i);
      actor.node.visible = true;
      actor.node.position.set(x - 793, 496 - y, 2 * (y - 550));
      actor.node.rotation.x = tilt;
      const scale = size / 1.69;
      const aspect = (1.6 * h) / w;
      actor.node.scale.set(scale * Math.min(1.76, aspect), scale * Math.min(1, 1.76 / aspect) * Math.cos(0.29) / Math.cos(tilt), scale);
      actor.clone.rotation.y = -angle;
      actor.pose(clock + i * 1.49, phase, activity, chat);
      actor.glow = glowAt(x, y, look);
    }
    for (let i = walkers.length; i < people.length; i++) people[i].node.visible = false;
    const glow = glowAt(hero.x, hero.y, look);
    roadHero(hero, clock, glow, look);
    scene.updateMatrixWorld();
    aim(heroShadow, champion.root, glow.shadow);
    // Every pixel is darkened once, however many limbs fall on it.
    for (const [layer, material] of [
      [1, shadow],
      [2, heroShadow],
    ]) {
      cam.layers.set(layer);
      scene.overrideMaterial = material;
      renderer.render(scene, cam);
      renderer.autoClear = false;
    }
    scene.overrideMaterial = null;
    cam.layers.enableAll();
    renderer.render(scene, cam);
    renderer.autoClear = true;
  };
}
