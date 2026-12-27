import * as T from 'three';
import { drills } from './motion.ts';
import { blockedTime } from './athlete.js';

const ease = T.MathUtils.smoothstep;
export function bladePoint(actor, d = 0.771) {
  return actor.blade.localToWorld(new T.Vector3(0, 0, d));
}

// The thrust runs level through the chest. Testing only the triangles there, in bind
// space, saves posing the whole skinned body for every ray.
const chests = new WeakMap();
function chestOf(geometry) {
  if (!chests.has(geometry)) {
    const { index, attributes } = geometry,
      p = attributes.position,
      near = [];
    for (let i = 0; i < index.count; i += 3) {
      const v = [0, 1, 2].map((k) => index.getX(i + k));
      const x = v.map((n) => p.getX(n)),
        z = v.map((n) => p.getZ(n));
      if (Math.min(...x) < 0.17 && Math.max(...x) > -0.17 && Math.min(...z) < 1.56 && Math.max(...z) > 0.9)
        near.push(...v);
    }
    const cut = new T.BufferGeometry();
    cut.attributes = attributes;
    cut.setIndex(near);
    chests.set(geometry, cut);
  }
  return chests.get(geometry);
}
function strikeChest(ray, layers) {
  const skins = [];
  for (const layer of layers) layer.traverse((o) => o.isSkinnedMesh && skins.push([o, o.geometry]));
  for (const [mesh, geometry] of skins) mesh.geometry = chestOf(geometry);
  const hit = ray.intersectObjects(layers, true)[0];
  for (const [mesh, geometry] of skins) mesh.geometry = geometry;
  return hit;
}

// In the parent frame, turn the spine toward the mark, then turn the whole hand.
// Never stretch an arm, move a planted foot or displace the weapon relative to the palm.
function alignment(attacker, target, guarded) {
  const hand = attacker.blade.parent,
    spine = attacker.root.getObjectByName('spine_01');
  const point = new T.Vector3();
  const direction = Math.sign(target.root.position.x);
  const { height } = target.style;
  if (guarded) {
    point.copy(
      target.shield.visible
        ? target.shield.localToWorld(new T.Vector3(0, -0.138, 0))
        : bladePoint(target, 0.56),
    );
  } else {
    const y = T.MathUtils.clamp(1.22 * attacker.style.height, 1.13 * height, 1.31 * height);
    const ray = new T.Raycaster(new T.Vector3(0, y, 0), new T.Vector3(direction, 0, 0));
    const torso = target.chest.visible ? target.chest : target.body;
    if (torso.isSkinnedMesh) torso.skeleton.update();
    const harness = target.root.getObjectByName('Harness');
    const hit = strikeChest(ray, harness ? [torso, harness] : [torso]);
    point.copy(hit?.point ?? new T.Vector3(target.root.position.x - direction * 0.174, y, 0));
  }
  const initial = spine.quaternion.clone();
  const up = new T.Vector3(0, 1, 0),
    forward = new T.Vector3(direction, 0, 0);
  const inv = spine.parent.matrixWorld.clone().invert();
  const axis = up.transformDirection(inv).cross(forward.transformDirection(inv)).normalize();
  const lean = new T.Quaternion();
  const tip = hand.worldToLocal(bladePoint(attacker));
  let angle = 0;
  if (!guarded) {
    for (let j = 0; j < 8; j++) {
      const distance = hand.worldToLocal(point.clone()).length() - tip.length();
      angle = T.MathUtils.clamp(angle + distance * 1.8, -0.19, 0.19);
      lean.setFromAxisAngle(axis, angle);
      spine.quaternion.copy(initial).premultiply(lean);
      spine.updateMatrixWorld(true);
    }
  }
  const local = hand.worldToLocal(point.clone());
  // Use the edge of the weapon for a parry, its point for a thrust.
  const start = hand.worldToLocal(bladePoint(attacker, 0));
  const along = tip.clone().sub(start).divideScalar(0.771);
  const proj = start.dot(along);
  const depth = guarded
    ? T.MathUtils.clamp(
        Math.sqrt(Math.max(0, proj * proj + local.lengthSq() - start.lengthSq())) - proj,
        0.14,
        0.771,
      )
    : 0.771;
  const turn = new T.Quaternion().setFromUnitVectors(
    start.addScaledVector(along, depth).normalize(),
    local.normalize(),
  );
  spine.quaternion.copy(initial);
  spine.updateMatrixWorld(true);
  return { turn, lean, hand, spine, point };
}

export function duel(actors) {
  const alignments = new Map(),
    contacts = new Map();
  const changed = [];
  for (const [i, a] of actors.entries()) a.root.position.x = (i - 0.5) * 1.745;
  function adjust(bone, q, weight, pre) {
    changed.push([bone, bone.quaternion.clone()]);
    const delta = new T.Quaternion().slerp(q, weight);
    if (pre) bone.quaternion.premultiply(delta);
    else bone.quaternion.multiply(delta);
  }
  // Build axes in the joint parent's frame, including the reflected opponent rig.
  // The hand and equipment inherit the movement without moving their sockets.
  function swing(actor, joint, angle, outward = false) {
    if (!angle) return;
    const bone = actor.root.getObjectByName(joint);
    const inverse = bone.parent.matrixWorld.clone().invert();
    const forward = new T.Vector3(-Math.sign(actor.root.position.x), 0, 0);
    const toward = outward ? new T.Vector3(0, 0, -1) : new T.Vector3(0, 1, 0);
    const axis = forward.transformDirection(inverse).cross(toward.transformDirection(inverse)).normalize();
    adjust(bone, new T.Quaternion().setFromAxisAngle(axis, angle), 1, true);
    bone.updateMatrixWorld(true);
  }
  // Aim a joint from one world point at another, inside its parent's frame. That frame
  // carries the mirrored rig and the body's proportions.
  function aim(bone, from, to) {
    const local = (v) => bone.parent.worldToLocal(v.clone()).sub(bone.position).normalize();
    bone.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(local(from), local(to)));
    bone.updateMatrixWorld(true);
  }
  // Put a hand on a mark. The elbow bends toward `pole`, no bone changes its length.
  function reach(actor, side, mark, pole, weight, edge) {
    const joints = ['upperarm_', 'lowerarm_', 'hand_'].map((n) => actor.root.getObjectByName(n + side));
    const [upper, lower, hand] = joints;
    const before = joints.map((o) => o.quaternion.clone());
    const at = (o) => o.getWorldPosition(new T.Vector3());
    for (let i = 0; i < 2; i++) {
      const shoulder = at(upper),
        elbow = at(lower);
      const a = shoulder.distanceTo(elbow),
        b = elbow.distanceTo(at(hand));
      const line = mark.clone().sub(shoulder);
      const d = T.MathUtils.clamp(line.length(), Math.abs(a - b) + 0.02, (a + b) * 0.99);
      line.normalize();
      const along = (a * a + d * d - b * b) / (2 * a * d);
      const bend = pole.clone().addScaledVector(line, -pole.dot(line)).normalize();
      const goal = shoulder
        .clone()
        .addScaledVector(line, a * along)
        .addScaledVector(bend, a * Math.sqrt(1 - along * along));
      aim(upper, elbow, goal);
      aim(lower, at(hand), shoulder.addScaledVector(line, d));
    }
    if (edge) {
      const palm = at(hand);
      const blade = bladePoint(actor).sub(bladePoint(actor, 0));
      aim(hand, palm.clone().add(blade), palm.add(edge));
    }
    joints.forEach((o, i) => {
      changed.push([o, before[i]]);
      o.quaternion.copy(before[i].clone().slerp(o.quaternion, weight));
    });
    upper.updateMatrixWorld(true);
  }
  // The block clip lifts the shield arm. Without a shield the sword crosses the chest
  // instead, and the free hand waits at the ribs.
  function swordGuard(actor, weight) {
    if (actor.shield.visible || weight <= 0) return;
    const { x, z } = actor.root.position,
      { height } = actor.style;
    const forward = -Math.sign(x);
    const right = Math.sign(actor.root.getObjectByName('upperarm_r').getWorldPosition(new T.Vector3()).z - z);
    reach(
      actor,
      'r',
      new T.Vector3(x + forward * 0.45, 1.05 * height, z + right * 0.12),
      new T.Vector3(-forward * 0.2, -1, right * 0.55),
      weight,
      new T.Vector3(forward * 0.74, 0.9, -right * 0.28),
    );
    reach(
      actor,
      'l',
      new T.Vector3(x + forward * 0.2, 1.12 * height, z - right * 0.13),
      new T.Vector3(-forward * 0.4, -1, -right * 0.6),
      weight,
    );
  }
  // Follow the block clip: up before the contact at 0.4, down again with the shield arm.
  const raised = (t) => ease(t, 0.03, 0.31) * (1 - ease(t, 0.55, 0.84));
  // Fade to the same breathing phase on either side of a shot boundary.
  // Full clip weight is restored well before the contact solver takes over.
  let phaseClock = 0, blend = 1;
  function play(actor, clip, time, weight = 1) {
    const clock = phaseClock + (actor === actors[1] ? 0.83 : 0);
    const rest = clock % 2.4;
    if (clip === 'Idle') actor.pose('Idle', rest, 1, clock);
    else actor.pose(clip, time, weight * blend, time, rest);
  }
  function guardPose(actor, t, weight = 1) {
    play(actor, 'Block', t, weight);
    swordGuard(actor, raised(t) * weight * blend);
  }
  function failedGuard(actor, delta, broken) {
    // A braced guard gives way at impact. A mistimed parry sweeps past the
    // attack line earlier, leaving the chest open before the blade arrives.
    const start = broken ? -0.61 : -0.44;
    const peak = broken ? -0.17 : -0.27;
    if (delta < 0) {
      const brace = ease(delta, start, peak) * (1 - ease(delta, peak, 0));
      play(actor, 'Block', 0.4 * ease(delta, start, peak), brace);
    } else play(actor, 'Hit', delta);
    swordGuard(actor, ease(delta, start, peak) * (1 - ease(delta, 0.12, 0.5)));
    const recoil =
      ease(delta, broken ? -0.12 : -0.27, broken ? 0.095 : -0.045) * (1 - ease(delta, 0.11, 0.55));
    if (actor.shield.visible) {
      swing(actor, 'upperarm_l', (broken ? -0.64 : 0.58) * recoil);
      swing(actor, 'upperarm_l', (broken ? 0.22 : 0.38) * recoil, true);
    } else {
      // Without a shield the weapon is the guard. Deflect it at the elbow.
      swing(actor, 'lowerarm_r', (broken ? -0.56 : 0.53) * recoil);
      swing(actor, 'hand_r', (broken ? -0.23 : 0.24) * recoil);
    }
  }
  function pose(
    name,
    t,
    clock,
    { flip = false, exposed = false, action = '', guard, strike, loser = -1, fall = 0 } = {},
  ) {
    while (changed.length) {
      const [bone, rotation] = changed.pop();
      bone.quaternion.copy(rotation);
    }
    const seq = drills[name],
      block = guard === undefined ? !exposed : guard === 'held';
    phaseClock = clock;
    blend = ease(t, 0, 0.16) * (1 - ease(t, seq.duration - 0.28, seq.duration));
    const active = Number(flip);
    const a = actors[active],
      b = actors[1 - active];
    if (action) {
      const f = t / seq.duration;
      // Healing and magic keep the free hand, only a mutual guard raises the sword.
      if (action === 'brace') guardPose(a, 0.86 * f);
      else play(a, 'Block', 0.86 * f, action === 'salve' ? 0.48 : 1);
      if (action === 'moon' && f >= 0.64 / 1.04) play(b, 'Hit', f * 1.04 - 0.64);
      else if (action === 'moon' && guard === 'missed') {
        const phase = (f * 1.04) / 0.64;
        guardPose(b, 0.4 * Math.min(1, phase * 2), 1 - ease(phase, 0.79, 1));
      } else if (guard === 'held' || (action === 'brace' && guard !== 'none')) guardPose(b, 0.86 * f);
      else play(b, 'Idle', 0);
    } else if (t <= 0 || t >= seq.duration) {
      actors.forEach((actor, i) => actor.pose('Idle', (clock + i * 0.83) % 2.4, 1, clock + i * 0.83));
    } else if (name === 'parry') {
      if (t < 1.09) guardPose(a, t <= 0.84 ? t - 0.44 : 0.4 + ((t - 0.84) * 0.46) / 0.25);
      else play(a, 'Quick', t - 1.09);
      if (t < 1.57) play(b, 'Heavy', blockedTime(t), 1 - ease(t, 1.02, 1.5));
      else play(b, 'Hit', t - 1.57);
    } else {
      const delta = t - seq.strikes[0].hit;
      const stop = name === 'quick' ? 0.395 : 0.775;
      let clipTime = block
        ? delta < 0
          ? (t * stop) / seq.strikes[0].hit
          : stop - 0.12 * ease(delta, 0, 0.32)
        : t;
      const pierce = strike === 'pierce' && !block;
      if (pierce) {
        // Hold the point low, then drive through the same contact frame.
        // Delay withdrawal without changing the length of the exchange.
        clipTime -=
          0.075 * ease(t, 0, 0.26) * (1 - ease(delta, -0.15, 0)) +
          0.085 * ease(delta, 0, 0.16) * (1 - ease(delta, 0.16, 0.65));
      }
      play(
        a,
        name === 'quick' ? 'Quick' : 'Heavy',
        clipTime,
        block ? 1 - ease(delta, 0.05, seq.duration - seq.strikes[0].hit) : 1,
      );
      if (pierce) {
        const windup = ease(t, 0, 0.22) * (1 - ease(delta, -0.14, 0));
        swing(a, 'lowerarm_r', -0.39 * windup);
        swing(a, 'hand_r', -0.49 * windup);
      }
      if (guard === 'broken' || guard === 'missed') failedGuard(b, delta, guard === 'broken');
      else if (block) guardPose(b, delta + 0.4);
      else if (delta < 0) play(b, 'Idle', 0);
      else play(b, 'Hit', delta);
    }
    if (loser >= 0 && fall > 0) actors[loser].pose('Fall', fall * 2.4);
    if (action) return;
    for (const strike of seq.strikes) {
      const dt = t - strike.hit;
      if (dt < -0.3 || dt > 0.31) continue;
      const i = strike.side ^ active;
      const attacker = actors[i],
        target = actors[1 - i];
      const guarded = block && strike.kind !== 'riposte';
      const key = [name, i, guarded].join('/');
      if (!alignments.has(key)) alignments.set(key, alignment(attacker, target, guarded));
      const { turn, lean, hand, spine, point } = alignments.get(key);
      const weight = ease(dt, -0.3, -0.012) * (1 - ease(dt, 0.05, 0.31));
      adjust(spine, lean, weight, true);
      adjust(hand, turn, weight, false);
      spine.updateMatrixWorld(true);
      if (Math.abs(dt) < 0.00001) {
        contacts.set(strike, guarded && target.shield.visible ? attacker.contact(target.shield) : point);
      }
    }
  }
  for (const [name, seq] of Object.entries(drills)) {
    for (const flip of [false, true]) {
      for (const exposed of name === 'parry' ? [false] : [false, true]) {
        for (const strike of seq.strikes) pose(name, strike.hit, 0, { flip, exposed });
      }
    }
  }
  contacts.clear();
  pose('quick', 0, 0);
  return { pose, contacts };
}
