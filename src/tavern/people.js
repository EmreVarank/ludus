import { keeper } from '../shops/keeper.js';
import { carve, fineness, group, tau } from '../shops/form.js';

const ease = (t, a, b) => {
  const p = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return p * p * (3 - 2 * p);
};
const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);

// One look per guest, in the order of patrons.ts: costume, colours and, for most, a face of their own.
export const looks = [
  ['train', '#b87850', '#c6bab0', '#6b3a2c', '#c9a05a'],
  ['barber', '#c98a5e', '#33201a', '#5f3560', '#e0c28a'],
  ['bath', '#d99268', '#2a1716', '#a13a34', '#ecd3a0', true],
  ['barber', '#d39468', '#6b3a20', '#4f6b3a', '#c9a05a', false, { face: 0, cut: 0, beard: 0 }],
  ['barber', '#a86742', '#3a2118', '#8a6a3c', '#5b4a2c', false, { face: 3, cut: 3, beard: 2 }],
  ['bath', '#8a4f33', '#1c1215', '#c98a35', '#6d2348', true, { face: 1, cut: 2, beard: 0 }],
  ['train', '#b8754e', '#1f1515', '#2f5d66', '#d2a552', false, { face: 1, cut: 2, beard: 1 }],
  ['barber', '#9c5c3c', '#d8d0c4', '#40587a', '#d9b26a', false, { face: 2, cut: 0, beard: 2 }],
  ['tavern', '#dc9a70', '#8a3b1c', '#365f86', '#e2c48c', true],
  ['train', '#cf9068', '#5a4a40', '#d9cba8', '#8c2f26', false, { face: 2, cut: 0, beard: 0 }],
  ['barber', '#c48a63', '#17131a', '#3b3f4a', '#b5443a', false, { face: 1, cut: 0, beard: 1 }],
  ['tavern', '#cf9a78', '#a39a92', '#7d8f5a', '#e6d6b4', true],
];

function cup(hand, color = '#b9562f') {
  const holder = group(hand, -0.022, 0, 0.004);
  carve(holder, ({ lathe, ring }) => {
    lathe(color, [
      [-0.05, 0.001], [-0.05, 0.031], [-0.02, 0.035], [0.05, 0.042], [0.05, 0.036], [0.028, 0.034], [0.026, 0.001],
    ]);
    ring('#e4ab6c', [0, 0.03, 0], 0.0405, 0.003);
  });
  return holder;
}
/** Hips, knees and sandals of a seated guest. The surface in front is at y = 0. */
function lap(parent, [skin, , cloth, sash]) {
  carve(parent, ({ surface, oval, lathe }) => {
    oval(cloth, [0, -0.23, -0.015], [0.205, 0.13, 0.155]);
    lathe(sash, [[-0.165, 0.176, 0.137], [-0.15, 0.187, 0.146], [-0.115, 0.187, 0.146], [-0.1, 0.176, 0.138]]);
    // One tunic lies over both thighs and sags between them.
    surface(
      cloth,
      48,
      14,
      (u, t) => {
        const a = tau * u,
          x = Math.sin(a) * (0.198 + 0.02 * t),
          top = Math.cos(a);
        const dip = 0.03 * t * Math.exp(-((x / 0.055) ** 2)) * Math.max(0, top);
        const fold = 0.005 * Math.sin(a * 13 + t * 5);
        return [x + fold, -0.26 + top * (0.105 - 0.02 * t) - dip + fold, -0.02 + 0.43 * t];
      },
      (c, x, y, z) => c.multiplyScalar(0.72 + 0.28 * Math.cos(x * 60 + z * 9) ** 2),
      true,
    );
    surface(sash, 48, 2, (u, t) => {
      const a = tau * u,
        x = Math.sin(a) * 0.222;
      return [x, -0.26 + Math.cos(a) * 0.088 - 0.03 * Math.exp(-((x / 0.055) ** 2)) * Math.max(0, Math.cos(a)), 0.385 + 0.03 * t];
    }, undefined, true);
    for (const s of [-1, 1]) {
      oval(skin, [s * 0.112, -0.268, 0.412], [0.066, 0.068, 0.072]);
      lathe(skin, [[-0.66, 0.036], [-0.55, 0.042], [-0.42, 0.058], [-0.33, 0.055], [-0.27, 0.058]], [s * 0.112, 0, 0.415]);
      oval(skin, [s * 0.116, -0.668, 0.462], [0.043, 0.031, 0.1]);
      oval('#4a2419', [s * 0.116, -0.688, 0.464], [0.05, 0.014, 0.112]);
      for (const y of [-0.62, -0.57, -0.52]) lathe('#4a2419', [[y, 0.041], [y + 0.004, 0.046], [y + 0.016, 0.046], [y + 0.02, 0.041]], [s * 0.112, 0, 0.415]);
    }
  });
}
export function guest(parent, seat, [id, ...look], habit) {
  const root = group(parent, seat.x, seat.plane, seat.z);
  root.rotation.y = seat.turn;
  fineness.value = 0.5;
  const person = keeper(root, id, look);
  lap(root, look);
  const mug = cup(person.arms[1].hand, habit.color);
  // The shop figures are only seen from the front. Guests also need hair at the back.
  if (look[5]?.cut !== 3) carve(person.head, ({ oval }) => oval(look[1], [0, 0.026, -0.052], [0.121, 0.122, 0.106]));
  fineness.value = 1;
  const rest = [0.2, 0.052, 0.335],
    free = [-0.2, 0.045, 0.325];
  return {
    root,
    /** Turns to the player while they talk. */
    listen: 0,
    pose(t) {
      // Each guest drinks, listens and talks to a private rhythm.
      const cycle = 9 + habit.pace * 5,
        k = (t + habit.offset * cycle) % cycle;
      const drink = ease(k, 1, 1.9) - ease(k, 2.8, 3.7),
        tilt = ease(k, 1.7, 2.1) - ease(k, 2.6, 2.95);
      const talk = ease(k, 4.6, 5.3) - ease(k, 7.6, 8.4);
      const wave = Math.sin(t * 3.1 + habit.offset * 9);
      person.pose(t + habit.offset * 20, {
        left: mix(free, [-0.23 + 0.03 * wave, 0.17 + 0.035 * wave, 0.36], talk),
        right: mix(rest, [0.085, 0.36, 0.225], drink),
        lean: 0.35 + 0.4 * talk - 0.3 * tilt,
        turn: this.listen || habit.look * (0.35 + 0.65 * talk) * (1 - drink),
        nod: 0.07 - 0.24 * tilt + 0.05 * talk * wave,
        tilt: 0.05 * habit.look + 0.04 * talk * wave,
      });
      mug.rotation.x = -0.95 * tilt;
    },
  };
}
export function host(parent, x, plane, z) {
  const root = group(parent, x, plane, z);
  const person = keeper(root, 'tavern');
  // She polishes a cup and looks up at whoever walks in.
  const held = cup(person.arms[0].hand, '#d8b27a');
  held.position.set(0.05, 0.045, 0.02);
  const cloth = group(person.arms[1].hand, 0, 0, 0);
  carve(cloth, ({ surface }) =>
    surface('#efe0c4', 22, 10, (u, t) => [
      -0.07 + 0.13 * u, 0.035 - 0.13 * t + 0.008 * Math.sin(u * 14), 0.045 + 0.02 * Math.sin(u * 9 + t * 4),
    ], (c, px) => c.multiplyScalar(0.86 + 0.14 * Math.cos(px * 90))),
  );
  return {
    root,
    pose(t) {
      const k = t % 11,
        greet = ease(k, 5, 6) - ease(k, 9.6, 10.6),
        rub = (1 - greet) * Math.sin(t * 5.2);
      person.pose(t, {
        left: [-0.075, 0.125, 0.29],
        right: [0.085 + 0.014 * rub, 0.135 + 0.022 * Math.cos(t * 5.2) * (1 - greet), 0.3],
        lean: 0.4 - 0.2 * greet,
        turn: 0.22 * greet - 0.12 * (1 - greet),
        nod: 0.24 * (1 - greet) + 0.02 * Math.sin(t),
        tilt: 0.06 * greet,
      });
    },
  };
}
