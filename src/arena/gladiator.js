import * as T from 'three';
import { athlete, ink } from './athlete.js';
import { expressionAt } from './expression.js';
import { tailored } from './fitted.js';
import { fitBody, fitSkull } from './features.js';
import { eyes } from './eyes.js';
import { harness } from './garment.js';
import { locks } from './locks.js';
import { burnish } from './burnish.js';
import { helmet as closedHelmet } from './helmets.js';
import { tierOf } from '../tiers.ts';
import { weaponMesh, insignia, sculpt } from './forge.js';

export function lighting(scene, intensity = 1) {
  const key = new T.DirectionalLight(0xffd7a8, 3.35 * intensity);
  key.position.set(-3, 4, 4);
  const rim = new T.DirectionalLight(0x8ecaff, 4.1 * intensity);
  rim.position.set(3, 2, -3);
  scene.add(key, rim, new T.HemisphereLight(0xffedd8, 0xa06955, 1.58 * intensity));
  return key;
}

const grip = [-0.026, 0, -0.03];
const curl = [
  ...['index', 'middle', 'ring', 'pinky'].flatMap((f) => [
    [f + '_01', 0.3, 0, 0],
    [f + '_02', 0.45, 0, 0],
    [f + '_03', 0.35, 0, 0],
  ]),
  ['thumb_02', 0.4, 0, 0],
  ['thumb_03', 0.4, 0, 0],
];

// Metres in the bind pose, like the helmet itself. Only the skull above the brow band moves,
// and the bowl hides all of it. Left alone, a tall head would come out through the bronze.
const brow = 1.63,
  roof = 1.688;
function tuck(geometry) {
  const p = geometry.attributes.position;
  let crown = roof;
  for (let i = 0; i < p.count; i++) crown = Math.max(crown, p.getZ(i));
  const press = (roof - brow) / (crown - brow);
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i);
    if (z > brow) p.setZ(i, brow + (z - brow) * press);
  }
}

/** The painted light and dark of a part stays, its bronze gives way to the metal of the level. */
const plated = (shader) => {
  ink(shader);
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <color_fragment>',
    `#include <color_fragment>
    #ifdef USE_COLOR
    float value = max(vColor.r, max(vColor.g, vColor.b));
    diffuseColor.rgb *= 1.15 * pow(value, .6) / max(vColor.rgb, vec3(.004));
    #endif`,
  );
};
/** A closed helmet hides the skull. Keep the skin around the eyes and everything from the jaw down. */
function hollow(geometry) {
  const p = geometry.attributes.position,
    all = geometry.index.array;
  const seen = (i) => {
    const x = Math.abs(p.getX(i)), y = p.getY(i) + 0.061, z = p.getZ(i) - 1.602;
    return z < -0.085 || (y < -0.045 && x < 0.075 && z > -0.03 && z < 0.045);
  };
  const kept = [];
  for (let i = 0; i < all.length; i += 3)
    if (seen(all[i]) || seen(all[i + 1]) || seen(all[i + 2])) kept.push(all[i], all[i + 1], all[i + 2]);
  geometry.setIndex(kept);
}

export function gladiator(asset, style, side = 0) {
  const actor = athlete(asset, side, true);
  const { root, blade, materials } = actor;
  const get = (name) => root.getObjectByName(name);
  const [weapon, armor, helm, wrist, boots, guard] = style.gear;
  const body = get('Athlete'),
    helmet = get('Galea'),
    chest = get('Lorica'),
    shield = get('Clipeus'),
    hand = get('hand_l');
  const owned = new Set();
  const expression = new T.Vector4(0, 0, 0, 0);
  const portrait = fitBody(body, style, expression);
  // Wide enough for every pose. Otherwise Three skins the whole body to measure it.
  body.boundingSphere = new T.Sphere(new T.Vector3(0, 0, 0.9), 4);
  const gaze = eyes(body, style, expression, fitSkull(style));
  body.parent.add(gaze);
  function pose(name, t, weight = 1, clock = t, rest = 0) {
    actor.pose(name, t, weight, rest);
    for (const [bone, turn] of fist) bone.quaternion.copy(turn);
    if (fist.length) hand.updateMatrixWorld(true);
    expressionAt(name, t, clock, style.face ?? 0, expression);
  }
  owned.add(body.geometry).add(gaze.geometry).add(gaze.material);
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
  // Rivals keep the colours of their own story. The player's gear shows its level.
  const ranked = style.rival === undefined;
  const plate = (node, level) => {
    const tier = ranked && tierOf(level);
    if (!tier) return;
    node.traverse((o) => {
      if (!o.isMesh || o.material.name !== 'Bronze') return;
      o.geometry = burnish(o.geometry);
      o.material = o.material.clone();
      o.material.onBeforeCompile = plated;
      o.material.color.set(tier.metal);
      o.material.metalness = tier.metalness;
      o.material.roughness = tier.roughness;
      owned.add(o.material);
    });
  };
  for (const m of materials.values()) {
    // The painted steel is already blue. Under the night sky it would glow like a spell.
    if (m.name === 'Steel') m.color.setRGB(1.05, 1, 0.9);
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
  if (weapon === 2) plate(blade, 2);
  else {
    for (const o of [...blade.children]) blade.remove(o);
    const weaponPart = add(weaponMesh(blade, style));
    weaponPart.name = 'Weapon' + weapon;
  }
  shield.visible = !!guard;
  // The bar belongs in the hollow of the hand. The shipped pose leaves the fingers half open.
  const fist = [];
  if (guard) {
    actor.pose('Idle', 0);
    shield.position.add(new T.Vector3(...grip).applyQuaternion(shield.quaternion));
    for (const [name, x, y, z] of curl) {
      const bone = get(name + '_l');
      fist.push([bone, bone.quaternion.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(x, y, z)))]);
    }
  }
  if (guard === 1) {
    shield.scale.set(0.95, 1, 0.97);
    shade(shield, '#b97a42');
    plate(shield, 1);
  }
  if (guard === 2) {
    plate(shield, 2);
    const lion = add(insignia(shield, ranked ? tierOf(2).trim : style.gold, 0.113, ranked ? tierOf(2) : undefined));
    lion.position.y = -0.16;
  }
  if (guard === 3) shield.scale.set(1, 1, 1.41);
  helmet.visible = !!helm;
  // In the arena a hard blow can knock the helmet off, so the head under it is kept ready.
  const whole = style.loose &&
    helm && { index: body.geometry.index.clone(), position: body.geometry.attributes.position.clone() };
  let hair;
  if (!helm || whole) {
    hair = add(tailored('locks', style, body, () => locks(style, body.geometry)));
    if (hair) {
      owned.add(hair.material);
      hair.position.copy(helmet.position);
      hair.quaternion.copy(helmet.quaternion);
      hair.visible = !helm;
      helmet.parent.add(hair);
    }
  }
  const closed = ranked && helm > 0;
  if (closed) {
    helmet.traverse((o) => {
      if (o.isMesh) o.visible = false;
    });
    const mesh = closedHelmet(helm === 1 ? 'secutor' : 'spaniard', helm);
    owned.add(mesh.material);
    helmet.add(mesh);
  } else if (helm) {
    helmet.traverse((o) => {
      if (o.isMesh && o.material.name === 'Bronze') o.geometry = burnish(o.geometry);
    });
    tuck(body.geometry);
  }
  if (!helm || closed) {
    // Already dressed above.
  } else if (helm === 1) {
    helmet.traverse((o) => {
      if (!o.isMesh) return;
      if (o.material.name !== 'Bronze') o.visible = false;
      else {
        // Without a crest its two gilded rails, 17 mm off the centre line, have nothing to hold.
        const g = (o.geometry = o.geometry.clone());
        owned.add(g);
        const p = g.attributes.position,
          all = [...g.index.array],
          rail = (i) => Math.abs(Math.abs(p.getX(i)) - 0.017) < 1e-5;
        g.setIndex(all.filter((_, i) => !all.slice(i - (i % 3), i - (i % 3) + 3).every(rail)));
      }
    });
    helmet.scale.set(0.97, 0.97, 0.95);
  } else if (helm === 3) {
    shade(helmet, '#626083');
    helmet.scale.set(0.95, 1.15, 0.9);
  } else if (style.crest) helmet.scale.z = 1.17;

  // The Lorica and limb guards are rigid sockets in bind space.
  chest.visible = armor >= 2;
  if (armor === 2) chest.scale.set(1, 0.97, 1);
  if (ranked) for (const name of ['Lorica', 'Cingulum', 'Balteus', 'Apron_l', 'Apron_r']) plate(get(name), armor);
  else if (armor === 2) shade(chest, '#769bc0');
  else if (armor === 3) shade(chest, '#abcbea');
  if (armor === 4) {
    const lion = add(insignia(chest, style.gold, 0.084, ranked ? tierOf(4) : undefined));
    lion.position.set(0, -0.209, 1.308);
  }
  if (armor < 2) {
    const outfit = tailored('harness', style, body, () => harness(body, style));
    for (const layer of outfit.children) owned.add(layer.geometry).add(layer.material);
    body.parent.add(outfit);
  }
  for (const s of ['l', 'r']) {
    const arm = get('Manica_' + s),
      leg = get('Ocrea_' + s),
      shoulder = get('Pauldron_' + s);
    shoulder.visible = armor >= 3 || (s === 'r' && armor === 1);
    if (ranked) plate(shoulder, armor);
    else if (armor === 3) shade(shoulder, '#abcbea');
    arm.visible = !!wrist;
    if (ranked) plate(arm, wrist);
    else if (wrist === 1) shade(arm, '#af7347');
    if (wrist === 2) {
      const jewel = add(
        sculpt(arm.parent, ({ bead }) => {
          bead((ranked && tierOf(wrist)?.trim) || style.gold, [0, 0.19, 0.072], [0.032, 0.039, 0.019]);
          bead('#bd1c13', [0, 0.19, 0.085], [0.022, 0.029, 0.014]);
        }),
      );
      jewel.name = 'Ruby';
    }
    leg.visible = !!boots;
    if (ranked) {
      plate(leg, boots);
      plate(get('Caliga_' + s), boots);
    } else if (boots === 1) shade(leg, '#a79887');
    if (boots === 2) {
      const wing = add(
        sculpt(leg, ({ relief }) => {
          const x = s === 'l' ? 0.248 : -0.248;
          for (let j = 0; j < 4; j++) {
            const z = 0.236 + j * 0.026;
            const feather = ranked ? tierOf(boots) : { metal: style.gold, trim: '#fff2bd' };
            relief(j % 2 ? feather.metal : feather.trim, [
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
  if (closed) hollow(body.geometry);
  const worn = whole && { index: body.geometry.index, position: body.geometry.attributes.position };
  function bare(off) {
    if (!whole || helmet.visible === !off) return;
    const head = off ? whole : worn;
    body.geometry.setIndex(head.index);
    body.geometry.setAttribute('position', head.position);
    helmet.visible = !off;
    if (hair) hair.visible = off;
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
  return { ...actor, pose, expression, body, helmet, chest, shield, style, release, bare };
}
