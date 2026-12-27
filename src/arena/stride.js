import * as T from 'three';

// Puts a gladiator on the feet that src/gait.ts plants. The Walk clip swings the arms. Hips, chest
// and legs are solved here, with bones of constant length and no stretching.
const breath = 2.4;
const up = new T.Vector3(0, 1, 0);
// The boot is stiff. These are the ends of its sole, measured from the ankle.
const tip = 0.205,
  heel = -0.07;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const degrees = Math.PI / 180;
// The clip turns the hips against the leading leg. These are its angles for the four spine bones.
const clipYaw = [10, 4, -2, -8];

/** With `relaxed` the body waits with its arms down. Without it, it waits in the guard of the Idle clip. */
export function strider(actor, { relaxed = false } = {}) {
  const { root } = actor,
    breadth = actor.style.build;
  const bone = (name) => root.getObjectByName(name);
  const spine = ['pelvis', 'spine_01', 'spine_02', 'spine_03'].map(bone),
    [pelvis] = spine,
    neck = [bone('neck_01'), bone('head')];
  const base = new T.Matrix4();
  for (let o = pelvis.parent; o !== root; o = o.parent) {
    o.updateMatrix();
    base.premultiply(o.matrix);
  }
  const unbase = base.clone().invert(),
    baseTurn = new T.Quaternion().setFromRotationMatrix(base);
  /** Rotation of a bone in the model, before the root turns it. */
  const turned = (o) => {
    const q = new T.Quaternion();
    for (; o !== root; o = o.parent) q.premultiply(o.quaternion);
    return q;
  };
  const placed = (o) => {
    const p = new T.Vector3();
    for (; o !== root; o = o.parent) p.applyQuaternion(o.quaternion).add(o.position);
    return p;
  };
  const yawOf = (from, to) => {
    const d = to.clone().multiply(from.clone().invert());
    return wrap(2 * Math.atan2(d.y, d.w));
  };
  const sides = ['l', 'r'].map((s) => ({
    thigh: bone('thigh_' + s), calf: bone('calf_' + s), foot: bone('foot_' + s),
    arm: bone('upperarm_' + s), forearm: bone('lowerarm_' + s), clavicle: bone('clavicle_' + s), sign: s === 'l' ? 1 : -1,
  }));
  // Learn the rest of the skeleton from the two clips: hinge axes, flat feet and the standing place.
  actor.pose('Walk', 0);
  for (const s of sides) {
    s.flat = new T.Quaternion().setFromAxisAngle(up, -0.105 * s.sign).multiply(turned(s.foot));
  }
  actor.pose('Idle', 0);
  const stance = sides.map((s) => {
    const hip = placed(s.thigh),
      knee = placed(s.calf),
      ankle = placed(s.foot);
    const hinge = ankle.clone().sub(hip).cross(knee.clone().sub(hip)).normalize();
    s.long = hip.distanceTo(knee);
    s.short = knee.distanceTo(ankle);
    // Rotations that carry a bone from "along x, hinge on z" to its own axes.
    const own = (o, tip) => {
      const back = turned(o).invert();
      return frame(tip.clone().applyQuaternion(back), hinge.clone().applyQuaternion(back), new T.Quaternion()).invert();
    };
    s.thighAxes = own(s.thigh, knee.clone().sub(hip));
    s.calfAxes = own(s.calf, ankle.clone().sub(knee));
    s.ankle = ankle.y;
    s.turnOut = yawOf(s.flat, turned(s.foot));
    return { x: ankle.x * breadth, z: ankle.z, yaw: s.turnOut };
  });

  const touched = [...spine, ...neck, ...sides.flatMap((s) => [s.arm, s.thigh, s.calf, s.foot])];
  // At ease the arms hang as they do when they pass the body in the middle of a step.
  const eased = [],
    ease = [],
    limb = [],
    easePlace = new T.Vector3();
  if (relaxed) {
    root.traverse((o) => o.isBone && eased.push(o));
    touched.push(...eased.filter((o) => !touched.includes(o)));
    actor.pose('Walk', 0.25);
    ease.push(...eased.map((o) => o.quaternion.clone()));
    easePlace.copy(pelvis.position);
    // The clip carries a sword and a shield. Empty hands follow the bare model: a straight wrist
    // and fingers that are half open.
    const { bones, boneInverses } = skeletonOf(root);
    eased.forEach((o, i) => {
      limb[i] = /^(clavicle|upperarm|lowerarm|hand|thumb|index|middle|ring|pinky)_/.test(o.name);
      if (!/^(hand|index|middle|ring|pinky)_/.test(o.name)) return;
      const own = boneInverses[bones.indexOf(o)].clone().invert();
      own.premultiply(boneInverses[bones.indexOf(o.parent)]);
      ease[i].slerp(new T.Quaternion().setFromRotationMatrix(own), o.name.startsWith('hand') ? 1 : 0.6);
    });
    for (const s of sides) s.turnOut = 0.105 * s.sign;
  }
  const kept = touched.map(() => new T.Quaternion()),
    keptPlace = new T.Vector3();
  let changed = false;
  // The mixer writes only values that differ from its last frame, so it must find its own again.
  function restore() {
    if (!changed) return;
    touched.forEach((o, i) => o.quaternion.copy(kept[i]));
    pelvis.position.copy(keptPlace);
    changed = false;
  }

  const q = new T.Quaternion(),
    r = new T.Quaternion(),
    parent = new T.Quaternion(),
    chest = new T.Quaternion(),
    hips = new T.Quaternion(),
    centre = new T.Vector3();
  const goal = new T.Vector3(),
    axis = new T.Vector3(),
    hinge = new T.Vector3(),
    knee = new T.Vector3(),
    pole = new T.Vector3();
  const hipAt = [new T.Vector3(), new T.Vector3()],
    ankles = [new T.Vector3(), new T.Vector3()];
  /** Turns a bone by `turn`, given in the model's axes, and moves `parent` on to it. */
  function twist(o, turn) {
    q.copy(parent).multiply(o.quaternion).premultiply(turn);
    o.quaternion.copy(parent).invert().multiply(q);
    parent.copy(q);
  }
  /** Gives a bone an absolute rotation in the model. */
  const set = (o, above, value) => o.quaternion.copy(above).invert().multiply(value);
  const euler = new T.Euler(0, 0, 0, 'YXZ');
  const turn = (pitch, yaw, roll = 0) => r.setFromEuler(euler.set(pitch, yaw, roll));

  function pose(state, t, ground = null, width = 1) {
    restore();
    if (state.home && !relaxed) return actor.pose('Idle', t % breath, 1, t);
    actor.pose('Walk', state.clip, relaxed ? 1 : state.swing, t, t % breath);
    touched.forEach((o, i) => kept[i].copy(o.quaternion));
    keptPlace.copy(pelvis.position);
    changed = true;

    const { swing, run, lean } = state;
    // Slow breath and a little weight from side to side, gone in a full walk.
    const still = relaxed ? 1 - swing : 0,
      air = still * Math.sin(t * 1.7),
      drift = still * Math.sin(t * 0.55);
    if (relaxed) {
      eased.forEach((o, i) => (limb[i] ? o.quaternion.copy(ease[i]) : o.quaternion.slerp(ease[i], still)));
      pelvis.position.lerp(easePlace, still);
    }
    const beat = Math.cos(2 * Math.PI * state.clip) * swing,
      over = Math.sin(2 * Math.PI * state.clip) * swing;
    // Hips lead with the front leg and drop over the free one. The chest answers the other way.
    parent.copy(baseTurn);
    const yaws = [-5 - 3 * run, -1, 3, 7 + 3 * run];
    let before = 0;
    spine.forEach((o, k) => {
      const wanted = (yaws[k] - clipYaw[k]) * degrees * beat;
      twist(o, turn(lean * (k ? 0.22 : 0.34) - (k > 1 ? 0.009 * air : 0), wanted - before, (k ? -1.1 : 3.4) * degrees * over));
      before = wanted;
      if (!k) hips.copy(parent);
    });
    chest.copy(parent);
    neck.forEach((o) => twist(o, turn(-lean * 0.4, state.look * 0.34 - before / 2)));
    if (relaxed)
      for (const s of sides) {
        // Loose arms swing from the shoulder against the legs. The elbow gives way on the way forward.
        const ahead = -s.sign * beat;
        parent.copy(chest).multiply(s.clavicle.quaternion);
        twist(s.arm, turn(0.2 - 0.25 * ahead, 0, (0.06 * ahead - 0.1) * s.sign));
        twist(s.forearm, turn(-0.04 * swing - 0.07 * Math.max(0, ahead + 0.4 * swing), 0));
      }
    if (run > 0.001)
      for (const s of sides) {
        parent.copy(chest).multiply(s.clavicle.quaternion);
        twist(s.arm, turn(0.5 * s.sign * beat * run, 0));
      }

    // The feet are fixed in the world. Bring them into the model.
    const sin = Math.sin(state.heading),
      cos = Math.cos(state.heading);
    sides.forEach((s, i) => {
      const f = state.feet[i],
        offset = ground?.(state, f),
        dx = offset ? offset.x : f.x - state.x,
        dz = offset ? offset.z : f.z - state.z,
        yaw = f.yaw - state.heading;
      // The boot rolls over its tip when it leaves and over its heel when it lands.
      const pivot = f.pitch > 0 ? tip : heel,
        c = Math.cos(f.pitch),
        n = Math.sin(f.pitch);
      const along = pivot - pivot * c + s.ankle * n;
      ankles[i].set(
        (dx * cos - dz * sin) / (breadth * width) + Math.sin(yaw) * along,
        s.ankle * c + pivot * n + f.lift,
        dx * sin + dz * cos + Math.cos(yaw) * along,
      );
    });

    // The clip rises and sinks for a walk. A run is lowest over the planted foot.
    centre.copy(pelvis.position).applyMatrix4(base);
    const twice = Math.cos(4 * Math.PI * state.clip) * swing;
    centre.x += state.sway / breadth - 0.023 * over + 0.007 * drift;
    // Standing at ease the legs are nearly straight. The limit below keeps the feet down.
    centre.y += 0.09 * still + 0.018 * swing + twice * (0.006 + 0.045 * run) - 0.053 * run;
    // Sink as far as the legs need, so a planted foot is never pulled along.
    let sink = 0;
    sides.forEach((s, i) => {
      const hip = hipAt[i].copy(s.thigh.position).applyQuaternion(hips).add(centre),
        a = ankles[i];
      const far = Math.hypot(a.x - hip.x, a.z - hip.z),
        leg = (s.long + s.short) * 0.99;
      const high = a.y + Math.sqrt(Math.max(0, leg * leg - far * far));
      sink = Math.max(sink, (hip.y - high) * T.MathUtils.clamp(1 - state.feet[i].lift / 0.04, 0, 1));
    });
    centre.y -= sink;
    pelvis.position.copy(centre).applyMatrix4(unbase);

    sides.forEach((s, i) => {
      const hip = hipAt[i],
        f = state.feet[i];
      hip.y -= sink;
      goal.copy(ankles[i]).sub(hip);
      const length = Math.min(goal.length(), (s.long + s.short) * 0.999);
      axis.copy(goal).normalize();
      const along = (s.long ** 2 - s.short ** 2 + length ** 2) / (2 * length);
      // The knee points ahead and follows half of the foot's turn.
      const yaw = wrap(f.yaw - state.heading - T.MathUtils.lerp(s.turnOut, 0.105 * s.sign, swing)) / 2;
      pole.set(s.sign * 0.4, 0.08, 1).applyAxisAngle(up, yaw);
      hinge.crossVectors(axis, pole).normalize();
      knee.crossVectors(hinge, axis).multiplyScalar(Math.sqrt(Math.max(0, s.long ** 2 - along ** 2)));
      knee.addScaledVector(axis, along);
      frame(knee, hinge, q).multiply(s.thighAxes);
      set(s.thigh, hips, q);
      parent.copy(q);
      goal.copy(axis).multiplyScalar(length).sub(knee);
      frame(goal, hinge, q).multiply(s.calfAxes);
      set(s.calf, parent, q);
      parent.copy(q);
      turn(f.pitch, f.yaw - state.heading);
      q.copy(r).multiply(s.flat);
      set(s.foot, parent, q);
    });
  }
  return { stance, pose };
}
function skeletonOf(root) {
  let found;
  root.traverse((o) => o.isSkinnedMesh && (found ??= o.skeleton));
  return found;
}
const x = new T.Vector3(),
  y = new T.Vector3(),
  z = new T.Vector3(),
  basis = new T.Matrix4();
/** A rotation whose x axis runs along the bone and whose z axis is the hinge. */
function frame(along, hinge, result) {
  x.copy(along).normalize();
  z.copy(hinge).addScaledVector(x, -hinge.dot(x)).normalize();
  y.crossVectors(z, x);
  return result.setFromRotationMatrix(basis.makeBasis(x, y, z));
}
