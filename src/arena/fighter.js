import * as T from 'three';
import { gripHeight } from './motion.ts';
import { regalia, sculpt, V } from './forge.js';

const leather = '#502720',
  edge = '#f4c870',
  steel = '#536471';
function limb(root, kit, near, leg) {
  const { skin, metal, gold, dye } = kit;
  const upper = sculpt(root, ({ shape, band, bead }) => {
    if (leg) {
      shape(skin, [
        [-0.072, 0],
        [-0.03, 0.105, 0.099],
        [0.107, 0.134, 0.124],
        [0.222, 0.12, 0.114, 0.013],
        [0.321, 0.086, 0.088, 0.009],
        [0.405, 0.079, 0.08],
        [0.432, 0.071, 0.074, 0.012],
        [0.467, 0.042, 0.044],
      ]);
      band(leather, 0.174, 0.139, 0.129, 0.048, 0.006);
      band(gold, 0.198, 0.137, 0.127, 0.009, 0.009);
    } else {
      shape(skin, [
        [-0.105, 0.026, 0.032],
        [-0.069, 0.091, 0.094],
        [0.012, 0.105, 0.114],
        [0.069, 0.105, 0.107],
        [0.121, 0.091, 0.093],
        [0.186, 0.096, 0.092, 0.009],
        [0.218, 0.086, 0.08, 0.012],
        [0.25, 0.063, 0.066],
        [0.316, 0.059, 0.057],
        [0.344, 0.032, 0.038],
      ]);
      band(leather, 0.159, 0.102, 0.102, 0.047);
      band(gold, 0.182, 0.1, 0.102, 0.012);
      if (!kit.armor || (kit.armor === 1 && !near)) return;
      if (kit.armor === 4)
        for (const sign of [-1, 1])
          shape(gold, [
            [-0.067, 0.057, 0.048, 0, sign * 0.057],
            [-0.12, 0.04, 0.03, 0, sign * 0.093],
            [-0.198, 0, 0, -0.03, sign * 0.159],
          ]);
      for (let i = 0; i < 3; i++) {
        const y = -0.119 + i * 0.066,
          w = 0.092 + i * 0.022;
        shape(i === 0 ? gold : metal, [
          [y, w * 0.56],
          [y + 0.024, w],
          [y + 0.082, w + 0.009],
        ]);
        band(gold, y + 0.075, w + 0.012, w + 0.012, 0.013);
      }
      for (const s of [-1, 1]) bead(edge, [0, 0.03, s * 0.14], [0.036, 0.034, 0.014]);
    }
  });
  const lower = sculpt(root, ({ shape, band, trim, bead }) => {
    if (leg) {
      shape(skin, [
        [-0.077, 0.024],
        [-0.046, 0.059, 0.063],
        [-0.018, 0.074, 0.076],
        [0.009, 0.085, 0.081, 0.008],
        [0.05, 0.076, 0.079],
        [0.136, 0.088, 0.081, -0.023],
        [0.191, 0.086, 0.081, -0.026],
        [0.242, 0.072, 0.066, -0.015],
        [0.364, 0.046, 0.051],
        [0.422, 0.055, 0.061],
      ]);
      if (!kit.boots) {
        band(leather, 0.365, 0.058, 0.067, 0.044);
        return;
      }
      if (kit.boots === 2)
        for (const sign of [-1, 1])
          for (let j = 0; j < 3; j++)
            trim(
              gold,
              [
                [-0.015, 0.33, sign * 0.057],
                [-0.067, 0.31 + j * 0.023, sign * 0.075],
                [-0.133 - j * 0.028, 0.213 + j * 0.039, sign * 0.09],
              ],
              0.013,
            );
      shape(kit.boots === 2 ? gold : steel, [
        [-0.06, 0.007, 0.008, 0.076],
        [-0.027, 0.05, 0.074, 0.049],
        [0.047, 0.078, 0.089, 0.024],
        [0.13, 0.078, 0.092, 0.016],
        [0.281, 0.064, 0.072, 0.011],
        [0.38, 0.057, 0.063, 0.009],
      ]);
      for (const [y, r] of [
        [0.063, 0.102],
        [0.113, 0.101],
        [0.31, 0.077],
        [0.37, 0.073],
      ])
        band(y === 0.113 ? leather : gold, y, r, r, 0.021, 0.004);
      trim(
        gold,
        [
          [0.126, 0.016, 0],
          [0.103, 0.084, 0],
          [0.076, 0.29, 0],
          [0.065, 0.373, 0],
        ],
        0.008,
      );
      bead(gold, [0.107, 0.026, 0], [0.028, 0.056, 0.048]);
    } else {
      shape(skin, [
        [-0.056, 0.022],
        [-0.023, 0.064],
        [0.036, 0.075, 0.071],
        [0.08, 0.081, 0.079, -0.006],
        [0.151, 0.069],
        [0.285, 0.045],
        [0.316, 0.049],
      ]);
      if (!kit.wrist) return;
      if (kit.wrist === 1) {
        band(leather, 0.21, 0.073, 0.073, 0.117);
        band(gold, 0.247, 0.076, 0.076, 0.009);
        return;
      }
      for (const s of [-1, 1]) bead('#bc1e1b', [0.01, 0.184, 0.079 * s], [0.032, 0.04, 0.018]);
      shape(leather, [
        [0.051, 0.084],
        [0.138, 0.079],
        [0.267, 0.058],
        [0.282, 0.061],
      ]);
      for (let i = 0; i < 6; i++) {
        const y = 0.054 + i * 0.039,
          r = 0.09 - 0.0052 * i;
        band(i === 0 || i === 5 ? gold : near ? metal : steel, y, r, r, 0.037);
        band(edge, y + 0.014, r + 0.001, r + 0.001, 0.005);
      }
    }
  });
  const end = leg
    ? sculpt(root, ({ shape, band, trim }) => {
        shape('#2a1614', [
          [0, 0, 0, 0.052],
          [0.004, 0.16, 0.078, 0.063],
          [0.037, 0.164, 0.077, 0.066],
          [0.045, 0.15, 0.069, 0.063],
        ]);
        shape(leather, [
          [0.032, 0.156, 0.073, 0.06],
          [0.071, 0.149, 0.071, 0.058],
          [0.081, 0.106, 0.069, 0.026],
          [0.124, 0.072, 0.067],
          [0.168, 0.058, 0.054],
          [0.169, 0],
        ]);
        for (const x of [0.08, 0.136, 0.178])
          trim(
            kit.boots ? gold : '#a77049',
            [
              [x, 0.031, -0.065],
              [x, 0.078, -0.052],
              [x, 0.092, 0],
              [x, 0.078, 0.052],
              [x, 0.031, 0.065],
            ],
            0.008,
          );
        if (!kit.boots) return;
        band(dye, 0.129, 0.073, 0.07, 0.041);
        band(gold, 0.15, 0.071, 0.07, 0.014);
      })
    : null;
  return { upper, lower, end };
}

// Two-link inverse kinematics. The pole defines the knee or elbow plane.
// Targets are authored in character space, so the feet remain planted on recoil.
function align(part, a, b, rest) {
  const dir = b.clone().sub(a);
  part.position.copy(a);
  part.scale.y = dir.length() / rest;
  // A downward bone would flip with a shortest-arc quaternion near -Y.
  const y = dir.normalize();
  const z = V(1, 0, 0).cross(y);
  if (z.lengthSq() < 0.001) z.set(0, 0, -1);
  z.normalize();
  const x = y.clone().cross(z).normalize();
  part.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z));
}
function bend(parts, a, b, pole, l1, l2) {
  const delta = b.clone().sub(a),
    distance = delta.length();
  const dir = delta.normalize();
  const along = (distance * distance + l1 * l1 - l2 * l2) / (2 * distance);
  const height = Math.sqrt(Math.max(0, l1 * l1 - along * along));
  pole.addScaledVector(dir, -dir.dot(pole)).normalize();
  const joint = a.clone().addScaledVector(dir, along).addScaledVector(pole, height);
  align(parts.upper, a, joint, l1);
  align(parts.lower, joint, b, l2);
}
export function fighter(scene, side, distance, style = {}) {
  const root = new T.Group();
  root.position.x = side ? distance / 2 : -distance / 2;
  root.scale.x = side ? -1 : 1;
  scene.add(root);
  const kit = regalia(root, side, style);
  const build = style.build ?? 1,
    height = style.height ?? 1;
  root.scale.y = height;
  kit.chest.scale.set(1 + (build - 1) * 0.67, 1, build);
  kit.skirt.scale.set(1 + (build - 1) * 0.48, 1, 1 + (build - 1) * 0.68);
  const { chest, helm, skirt, shield, sword } = kit;
  const legs = [limb(root, kit, true, true), limb(root, kit, false, true)];
  const arms = [limb(root, kit, true, false), limb(root, kit, false, false)];
  for (const { upper, lower } of [...arms, ...legs]) {
    upper.scale.x = upper.scale.z = build * (1 + (style.muscle ?? 0) * 0.11);
    lower.scale.x = lower.scale.z = 1 + (build - 1) * 0.54;
  }
  const cape = sculpt(root, ({ relief, trim }) => {
    const pt = (t, j) => [
      -0.075 - 0.335 * t - 0.045 * Math.sin(t * 4) + 0.025 * Math.cos(j * 1.6),
      -0.69 * t - 0.06 * Math.sin(j * 0.74) * t,
      (j / 6 - 1) * (0.128 + 0.139 * t),
    ];
    for (let j = 0; j < 12; j++) {
      for (let k = 0; k < 6; k++) {
        const a = k / 6,
          b = (k + 1) / 6;
        relief(j % 3 === 0 ? new T.Color(kit.dye).multiplyScalar(0.46) : kit.dye, [
          pt(a, j),
          pt(a, j + 1),
          pt(b, j + 1),
          pt(b, j),
        ]);
      }
      trim(kit.gold, [pt(0.956, j), pt(0.956, j + 1)], 0.005);
    }
  });
  cape.visible = kit.armor >= 3 || style.rival === 1;
  const fabric = cape.geometry.attributes.position;
  fabric.setUsage(T.DynamicDrawUsage);
  const rest = fabric.array.slice();
  const pose = (p, clock, fall = 0) => {
    // Scale the skeleton about its feet. Keep weapon and shield contact in world space.
    p = { ...p };
    if (p.block && !kit.guard) {
      const blend = p.block;
      const angle = 1.22;
      p.handX += (p.shieldX + 0.102 - 0.39 * Math.cos(angle) - p.handX) * blend;
      p.handY += (p.shieldY - 0.39 * Math.sin(angle) - p.handY) * blend;
      p.handZ *= 1 - blend;
      p.pitch += (angle - p.pitch) * blend;
      p.shieldX -= 0.23 * blend;
    }
    p.handY = gripHeight(p, height) / height;
    p.shieldY *= 1 + (1 / height - 1) * p.block;
    p.lean -= (style.agility ?? 0) * 0.066 * (1 - p.reach);
    if (fall) {
      p.hipY -= 0.43 * fall;
      p.hipX -= 0.11 * fall;
      p.lean -= fall * 0.68;
      p.handY -= fall * 0.78;
      p.shieldY -= fall * 0.7;
      p.pitch -= fall * 0.67;
    }
    chest.position.set(p.hipX, p.hipY, 0);
    chest.rotation.set(0, p.twist, p.lean, 'ZYX');
    const at = (x, y, z) => V(x, y, z).applyQuaternion(chest.quaternion).add(chest.position);
    helm.userData.blink?.(Math.exp(-(((((clock + side * 1.26) % 4.17) - 0.3) / 0.06) ** 2)));
    helm.position.copy(at(0.04, 0.675, 0));
    helm.rotation.set(
      0,
      -0.17 + p.twist * 0.19,
      -0.105 + 0.01 * p.breath - 0.105 * p.drive + 0.149 * p.recoil,
      'ZYX',
    );
    skirt.position.copy(chest.position);
    skirt.rotation.set(0, p.twist * 0.43, p.lean * 0.37);
    cape.position.copy(at(-0.067, 0.5, 0));
    cape.rotation.set(0.07, p.twist * 0.42, -0.092 - 0.42 * p.drive + 0.06 * Math.sin(clock * 3.7 + side));
    // A travelling fold lags the shoulder. Keep the fastening fixed.
    const wind = clock * 4.8 + side;
    if (cape.visible) {
      for (let i = 0; i < fabric.count; i++) {
        const x = rest[3 * i],
          y = rest[3 * i + 1],
          z = rest[3 * i + 2],
          drop = Math.max(0, -y / 0.75);
        const wave = Math.sin(wind - 6 * drop + z * 9) * drop * drop;
        fabric.setXYZ(
          i,
          x - 0.045 * wave,
          y + 0.032 * wave + 0.086 * p.drive * drop * drop,
          z * build + 0.028 * wave,
        );
      }
      fabric.needsUpdate = true;
      cape.geometry.computeVertexNormals();
    }
    for (const [i, leg] of legs.entries()) {
      const near = i === 0;
      const ankle = near
        ? V(-0.356 + 0.052 * p.drive, 0.112 + 0.067 * p.drive, 0.172)
        : V(0.321 + 0.352 * p.plant, 0.112 + p.lift, -0.163);
      if (near) {
        // Roll onto the rear toes when the pelvis travels beyond the short lunge.
        const roll = T.MathUtils.smoothstep(p.hipX, 0.234, 0.405);
        ankle.x += 0.061 * roll;
        ankle.y += 0.048 * roll;
      }
      if (p.stride != null) {
        const phase = p.stride + (near ? Math.PI : 0);
        ankle.set(
          0.34 * Math.sin(phase),
          0.112 + 0.159 * Math.max(0, Math.cos(phase)),
          near ? 0.101 : -0.101,
        );
      }
      leg.end.position.copy(ankle);
      leg.end.position.y -= 0.112;
      leg.end.rotation.set(
        0,
        near ? -0.49 : 0.13,
        near
          ? -0.37 * p.drive - 0.26 * T.MathUtils.smoothstep(p.hipX, 0.234, 0.405)
          : 0.16 * Math.sin(p.plant * Math.PI),
        'YXZ',
      );
      if (p.stride != null) leg.end.rotation.set(0, near ? -0.15 : 0.09, 0);
      bend(
        leg,
        V(p.hipX + (near ? -0.063 : 0.063), p.hipY, near ? 0.113 : -0.113),
        ankle,
        V(1, 0, near ? 0.45 : -0.36),
        0.426,
        0.423,
      );
    }
    shield.position.set(p.shieldX, p.shieldY, p.shieldZ);
    shield.rotation.set(0, p.yaw, 0.08 * (1 - p.block) + p.recoil * 0.14, 'ZYX');
    sword.scale.y = Math.hypot(Math.cos(p.pitch), Math.sin(p.pitch) / height);
    const localPitch = Math.atan2(Math.sin(p.pitch) / height, Math.cos(p.pitch));
    sword.position.set(p.handX, p.handY, p.handZ);
    sword.rotation.set(0, 0, localPitch - Math.PI / 2);
    const grip = V(-0.093, 0, 0).applyQuaternion(shield.quaternion).add(shield.position);
    // Move the clavicle toward a high or fully extended grip before solving the elbow.
    const shoulder = at(0, 0.428, 0.221 * build);
    const line = sword.position.clone().sub(shoulder),
      reach = line.length();
    line.normalize();
    const wrist = sword.position.clone().addScaledVector(line, -0.043);
    shoulder.addScaledVector(line, Math.max(0, reach - 0.647));
    bend(arms[0], shoulder, wrist, V(-0.68, -1, 0.41 + 0.47 * p.high), 0.314, 0.305);
    bend(arms[1], at(0, 0.428, -0.221 * build), grip, V(-0.53, -1, -0.36), 0.314, 0.305);
  };
  return Object.assign(pose, { root, helm, arms, legs, kit });
}
