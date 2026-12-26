import * as T from 'three';
import { drills } from './motion.ts';
import { blockedTime } from './athlete.js';

const ease = T.MathUtils.smoothstep;
export function bladePoint(actor, d = 0.771) {
  return actor.blade.localToWorld(new T.Vector3(0, 0, d));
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
    const hit = ray.intersectObjects(harness ? [torso, harness] : [torso], true)[0];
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
  function pose(name, t, clock, { flip = false, exposed = false, action = '', loser = -1, fall = 0 } = {}) {
    for (const [bone, rotation] of changed) bone.quaternion.copy(rotation);
    changed.length = 0;
    const seq = drills[name],
      block = !exposed;
    const active = Number(flip);
    const a = actors[active],
      b = actors[1 - active];
    if (action) {
      const f = t / seq.duration;
      a.pose('Block', 0.86 * f, action === 'salve' ? 0.48 : 1);
      if (action === 'moon' && f >= 0.64 / 1.04) b.pose('Hit', f * 1.04 - 0.64);
      else if (action === 'brace') b.pose('Block', 0.86 * f);
      else b.pose('Idle', clock % 2.4);
    } else if (t <= 0 || t >= seq.duration) {
      actors.forEach((actor, i) => actor.pose('Idle', (clock + i * 0.83) % 2.4, 1, clock + i * 0.83));
    } else if (name === 'parry') {
      if (t < 1.09) a.pose('Block', t <= 0.84 ? t - 0.44 : 0.4 + ((t - 0.84) * 0.46) / 0.25);
      else a.pose('Quick', t - 1.09);
      if (t < 1.57) b.pose('Heavy', blockedTime(t), 1 - ease(t, 1.02, 1.5));
      else b.pose('Hit', t - 1.57);
    } else {
      const delta = t - seq.strikes[0].hit;
      const stop = name === 'quick' ? 0.395 : 0.775;
      const clipTime = block
        ? delta < 0
          ? (t * stop) / seq.strikes[0].hit
          : stop - 0.12 * ease(delta, 0, 0.32)
        : t;
      a.pose(
        name === 'quick' ? 'Quick' : 'Heavy',
        clipTime,
        block ? 1 - ease(delta, 0.05, seq.duration - seq.strikes[0].hit) : 1,
      );
      if (block) b.pose('Block', delta + 0.4);
      else if (delta < 0) b.pose('Idle', 0);
      else b.pose('Hit', delta);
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
