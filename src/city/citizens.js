import * as T from 'three';
import { fighter } from '../arena/fighter';
import { sample } from '../arena/motion';
import { sculpt, ink } from '../arena/forge.js';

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
      knee = pivot(hip, 0, -0.403, 0);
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
      shape(leather, [
        [-0.478, 0.125, 0.064, 0.053],
        [-0.435, 0.129, 0.064, 0.049],
        [-0.413, 0.089, 0.052, 0.037],
        [-0.377, 0.048, 0.053],
      ]);
      for (const h of [-0.35, -0.29]) band(leather, h, 0.062, 0.062, 0.026);
      if (guard)
        shape('#a86a34', [
          [-0.37, 0.061],
          [-0.112, 0.089],
          [0.03, 0.043, 0.067, 0.045],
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
    return { hip, knee, shoulder, elbow, side };
  });
  function pose(t, phase, activity, chat) {
    const sway = Math.sin(phase) * activity;
    body.position.y = 0.871 + 0.027 * Math.abs(sway) + 0.007 * Math.sin(t * 3);
    body.rotation.set(0.033 * sway, 0.119 * sway, -0.038 - 0.037 * activity);
    head.rotation.set(
      0,
      0.22 * Math.sin(0.92 * t + kind) + chat * 0.19,
      0.051 * Math.sin(t * 3.3) - chat * 0.124,
    );
    for (const { hip, knee, shoulder, elbow, side } of joints) {
      const step = side * sway;
      hip.rotation.z = 0.408 * step + 0.087 * activity;
      knee.rotation.z = -0.073 - 0.594 * Math.max(0, side * Math.cos(phase)) * activity;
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
export function population() {
  const scene = new T.Scene();
  const cam = new T.OrthographicCamera(-793, 793, 496, -496, 1, 2100);
  cam.position.z = 1050;
  const people = [];
  let renderer;
  const canvas = document.createElement('canvas');
  canvas.className = 'residents';
  canvas.setAttribute('aria-hidden', 'true');
  renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  const cache = new Map();
  // Keep identical outfits on shared geometry even when the plaza fills up.
  function get(kind, index) {
    if (people[index]?.kind === kind) return people[index];
    if (people[index]) scene.remove(people[index].node);
    if (!cache.has(kind)) cache.set(kind, citizen(kind));
    const model = cache.get(kind);
    const node = new T.Group();
    const clone = model.root.clone();
    const source = [],
      target = [];
    model.root.traverse((x) => source.push(x));
    clone.traverse((x) => target.push(x));
    node.add(clone);
    scene.add(node);
    return (people[index] = {
      node,
      clone,
      kind,
      pose(t, phase, activity, chat) {
        model.pose(t, phase, activity, chat);
        for (let i = 1; i < source.length; i++) {
          target[i].position.copy(source[i].position);
          target[i].quaternion.copy(source[i].quaternion);
        }
      },
    });
  }
  let width = 0,
    height = 0;
  let champion,
    identity = '';
  function roadHero(hero, t) {
    const id = [hero.look, hero.hair, hero.helmet].join(':');
    if (id !== identity) {
      if (champion) {
        scene.remove(champion.root);
        champion.root.traverse((o) => o.geometry?.dispose());
      }
      const skin = hero.look === 2 ? '#955033' : '#cc7748';
      champion = fighter(scene, 0, 0, {
        dye: ['#b52220', '#18837f', '#214d94', '#7b3590'][hero.look],
        skin,
        gold: hero.helmet === 2 ? '#f4c870' : '#d3a052',
      });
      if (!hero.helmet) {
        const helmet = champion.helm;
        helmet.geometry.dispose();
        const hair = ['#3b2117', '#2b1816', '#ad3917'][hero.hair];
        const head = portrait(
          champion.root,
          skin,
          hair,
          hero.look === 1 || hero.look === 3 || hero.hair === 1 ? 1 : 0,
        );
        helmet.geometry = head.geometry;
        champion.root.remove(head);
      }
      identity = id;
    }
    const node = champion.root;
    const p = sample('quick', 0, 0, t);
    p.stride = hero.walking ? hero.stride : null;
    if (hero.walking) {
      p.hipY = 0.932 + Math.abs(Math.sin(hero.stride)) * 0.042;
      p.handY -= 0.097;
      p.pitch = -0.16;
      p.handX += 0.126 * Math.sin(hero.stride);
      p.twist += 0.14 * Math.sin(hero.stride);
      p.shieldY += 0.044 * Math.cos(hero.stride);
    }
    champion(p, t);
    node.position.set(hero.x - 793, 496 - hero.y, 2 * (hero.y - 550) + 8);
    const scale = (hero.y + 245) * 0.063;
    const ratio = (1.6 * height) / width;
    node.scale.set(hero.dir * scale * Math.min(1.68, ratio), scale * Math.min(1, 1.68 / ratio), scale);
    node.rotation.set(0.235, -0.17 * hero.dir, 0);
  }
  return function paint(layer, walkers, clock, hero) {
    if (canvas.parentNode !== layer.parentNode) layer.after(canvas);
    const w = layer.clientWidth,
      h = layer.clientHeight;
    if (!w || !h) return;
    if (w !== width || h !== height) {
      width = w;
      height = h;
      const d = Math.min(2, window.devicePixelRatio * 1.4, Math.sqrt(2350000 / (w * h)));
      renderer.setSize(w * d, h * d, false);
    }
    ink.uniforms.heat.value = 0;
    for (let i = 0; i < walkers.length; i++) {
      const { kind, x, y, angle, size, phase, activity, chat } = walkers[i],
        actor = get(kind, i);
      actor.node.visible = true;
      actor.node.position.set(x - 793, 496 - y, 2 * (y - 550));
      actor.node.rotation.x = 0.29;
      const scale = size / 1.69;
      const aspect = (1.6 * h) / w;
      actor.node.scale.set(scale * Math.min(1.76, aspect), scale * Math.min(1, 1.76 / aspect), scale);
      actor.clone.rotation.y = -angle;
      actor.pose(clock + i * 1.49, phase, activity, chat);
    }
    for (let i = walkers.length; i < people.length; i++) people[i].node.visible = false;
    roadHero(hero, clock);
    renderer.render(scene, cam);
  };
}
