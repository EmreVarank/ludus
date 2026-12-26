import * as T from 'three';
import { athlete, ink } from './athlete.js';
import { expressionAt } from './expression.js';
import { fitBody } from './features.js';
import { locks } from './locks.js';
import { weaponMesh, insignia, sculpt } from './forge.js';

export function lighting(scene, intensity = 1) {
  const key = new T.DirectionalLight(0xffd7a8, 3.35 * intensity);
  key.position.set(-3, 4, 4);
  const rim = new T.DirectionalLight(0x8ecaff, 4.1 * intensity);
  rim.position.set(3, 2, -3);
  scene.add(key, rim, new T.HemisphereLight(0xffedd8, 0xa06955, 1.58 * intensity));
  return key;
}

export function gladiator(asset, style, side = 0) {
  const actor = athlete(asset, side, true);
  const { root, blade, materials } = actor;
  const get = (name) => root.getObjectByName(name);
  const [weapon, armor, helm, wrist, boots, guard] = style.gear;
  const body = get('Athlete'),
    helmet = get('Galea'),
    chest = get('Lorica'),
    shield = get('Clipeus');
  const owned = new Set();
  const expression = new T.Vector4(0, 0, 0, 0);
  const portrait = fitBody(body, style, expression);
  function pose(name, t, weight = 1, clock = t) {
    actor.pose(name, t, weight);
    expressionAt(name, t, clock, style.face ?? 0, expression);
  }
  owned.add(body.geometry);
  const add = (mesh) => {
    if (mesh) {
      owned.add(mesh.geometry);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
    return mesh;
  };
  const shade = (node, color) => {
    node.traverse((o) => {
      if (!o.isMesh) return;
      // clone() drops shader callbacks. Reapply ink only: equipment keeps
      // its painted vertex colors instead of inheriting the tunic dye.
      o.material = o.material.clone();
      o.material.onBeforeCompile = ink;
      o.material.color.set(color);
      owned.add(o.material);
    });
  };
  for (const m of materials.values()) {
    if (m.name === 'Vermilion') {
      m.color.set(style.dye).multiplyScalar(2.4);
      m.onBeforeCompile = (shader) => {
        ink(shader);
        // Use the hand-painted red channel as a value map, even for blue and green cloth.
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <color_fragment>',
          '#ifdef USE_COLOR\ndiffuseColor.rgb *= vColor.rrr;\n#endif',
        );
      };
    }
  }
  const breadth = style.build;
  root.scale.set(side ? -breadth : breadth, style.height, 1);
  get('Cingulum').scale.set(style.waist / breadth, 0.8 + 0.2 * style.waist, 1);
  if (weapon !== 2) {
    for (const o of [...blade.children]) blade.remove(o);
    const weaponPart = add(weaponMesh(blade, style));
    weaponPart.name = 'Weapon' + weapon;
  }
  shield.visible = !!guard;
  if (guard === 1) {
    shield.scale.set(0.95, 1, 0.97);
    shade(shield, '#b97a42');
  }
  if (guard === 2) {
    const lion = add(insignia(shield, style.gold, 0.113));
    lion.rotation.z = -Math.PI / 2;
    lion.position.y = -0.16;
  }
  if (guard === 3) shield.scale.set(1, 1, 1.41);
  helmet.visible = !!helm;
  if (!helm) {
    const hair = add(locks(style));
    if (hair) {
      owned.add(hair.material);
      hair.position.copy(helmet.position);
      hair.quaternion.copy(helmet.quaternion);
      helmet.parent.add(hair);
    }
  } else if (helm === 1) {
    helmet.traverse((o) => {
      if (!o.isMesh) return;
      if (o.material.name !== 'Bronze') o.visible = false;
      else {
        // Remove the plume mount above the bronze cap.
        const g = (o.geometry = o.geometry.clone());
        owned.add(g);
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0.12) p.setZ(i, 0.12);
      }
    });
    helmet.scale.set(0.97, 0.97, 0.95);
  } else if (helm === 3) {
    shade(helmet, '#626083');
    helmet.scale.set(0.95, 1.15, 0.9);
  } else if (style.crest) helmet.scale.z = 1.17;

  // The Lorica and limb guards are rigid sockets in bind space.
  chest.visible = armor >= 2;
  if (armor === 2) {
    shade(chest, '#769bc0');
    chest.scale.set(1, 0.97, 1);
  } else if (armor === 3) shade(chest, '#abcbea');
  if (armor === 4) {
    const lion = add(insignia(chest, style.gold, 0.084));
    lion.position.set(0, -0.209, 1.308);
    lion.rotation.z = -Math.PI / 2;
  }
  if (armor < 2) {
    const straps = add(
      sculpt(chest.parent, ({ trim, bead, relief }) => {
        for (const s of [-1, 1]) {
          const path = [
            [0.116 * s, -0.053, 1.421],
            [0.118 * s, -0.121, 1.36],
            [0.067 * s, -0.16, 1.3],
            [0, -0.163, 1.235],
            [-0.089 * s, -0.137, 1.152],
            [-0.132 * s, -0.116, 1.085],
          ];
          trim('#623323', path, 0.023);
          trim(
            '#f0ad54',
            path.map(([x, y, z]) => [x, y - 0.022, z]),
            0.002,
          );
          bead('#e9ac53', path[1], [0.022, 0.029, 0.022]);
          trim(
            '#44221a',
            [
              [s * 0.124, -0.034, 1.424],
              [s * 0.134, 0.044, 1.388],
              [s * 0.065, 0.091, 1.231],
              [0, 0.099, 1.115],
            ],
            0.021,
          );
        }
        // A short, folded wool mantle ties the shoulder straps into the neckline.
        const wool = new T.Color(style.dye);
        const loop = (a, t) => [
          (0.079 + 0.113 * t) * Math.sin(a),
          -0.043 - (0.076 + 0.069 * t) * Math.cos(a),
          1.482 -
            0.106 * t -
            0.063 * t * Math.cos(a) -
            0.015 * Math.sin(a) * t +
            0.005 * Math.sin(t * 15 + a * 2),
        ];
        const colors = [1.14, 0.9, 0.69, 1.1, 0.9, 0.66, 1.08, 0.81, 0.64];
        for (let j = 0; j < 10; j++) {
          for (let k = 0; k < 32; k++) {
            const a = (Math.PI * k) / 16,
              b = (Math.PI * (k + 1)) / 16;
            const tint = j === 9 ? style.gold : wool.clone().multiplyScalar(colors[j]);
            relief(tint, [loop(a, j / 10), loop(a, (j + 1) / 10), loop(b, (j + 1) / 10), loop(b, j / 10)]);
          }
        }
        bead(style.gold, [-0.133, -0.136, 1.39], [0.048, 0.022, 0.048]);
        bead('#9c4622', [-0.133, -0.152, 1.39], [0.037, 0.013, 0.037]);
        bead('#ffd579', [-0.133, -0.165, 1.39], [0.024, 0.009, 0.024]);
        bead(style.gold, [0, -0.19, 1.235], [0.036, 0.016, 0.036]);
        bead('#862c17', [0, -0.204, 1.235], [0.021, 0.008, 0.021]);
      }),
    );
    straps.name = 'Harness';
    straps.position.copy(chest.position);
    straps.quaternion.copy(chest.quaternion);
  }
  for (const s of ['l', 'r']) {
    const arm = get('Manica_' + s),
      leg = get('Ocrea_' + s),
      shoulder = get('Pauldron_' + s);
    shoulder.visible = armor >= 3 || (s === 'r' && armor === 1);
    if (armor === 3) shade(shoulder, '#abcbea');
    arm.visible = !!wrist;
    if (wrist === 1) shade(arm, '#af7347');
    if (wrist === 2) {
      const jewel = add(
        sculpt(arm.parent, ({ bead }) => {
          bead(style.gold, [0, 0.19, 0.072], [0.032, 0.039, 0.019]);
          bead('#bd1c13', [0, 0.19, 0.085], [0.022, 0.029, 0.014]);
        }),
      );
      jewel.name = 'Ruby';
    }
    leg.visible = !!boots;
    if (boots === 1) shade(leg, '#a79887');
    if (boots === 2) {
      const wing = add(
        sculpt(leg, ({ relief }) => {
          const x = s === 'l' ? 0.248 : -0.248;
          for (let j = 0; j < 4; j++) {
            const z = 0.236 + j * 0.026;
            relief(j % 2 ? style.gold : '#fff2bd', [
              [x, -0.031, z],
              [x, 0.075, z + 0.016],
              [x, 0.131 + j * 0.01, z + 0.096],
              [x, 0.018, z + 0.046],
            ]);
          }
        }),
      );
      wing.name = 'Wing';
    }
  }
  const release = () => {
    actor.mixer.stopAllAction();
    actor.mixer.uncacheRoot(root);
    body.skeleton.dispose();
    portrait?.dispose();
    for (const obj of owned) obj.dispose();
    for (const m of materials.values()) m.dispose();
    root.removeFromParent();
  };
  return { ...actor, pose, expression, body, helmet, chest, shield, style, release };
}
