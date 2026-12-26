import { carve, group, metal, gold, coal, tau, tint, between, v } from './form.js';
import { portrait } from './portrait.js';

const outfits = {
  tavern: ['#cd7849', '#32191b', '#0f624e', '#154038', true],
  bath: ['#d98d66', '#652719', '#199492', '#efc783', true],
  armor: ['#ae5636', '#87351a', '#a17d5c', '#642814'],
  weapon: ['#a95a35', '#231718', '#60342b', '#351f1a'],
  train: ['#b66543', '#988275', '#4b342e', '#af251d'],
  barber: ['#b8754e', '#ac9480', '#551a25', '#d49553'],
};
function costume(body, id, { skin, cloth, sash, woman }) {
  const smith = id === 'armor' || id === 'weapon';
  const wide = woman ? 0.201 : id === 'weapon' ? 0.265 : 0.242;
  carve(body, ({ surface, oval, lathe, line, ring, strand }) => {
    lathe(
      skin,
      [
        [0.06, 0.118, 0.11],
        [0.27, 0.152, 0.104],
        [0.302, 0.15, 0.096],
        [0.319, 0.11, 0.085],
        [0.34, 0.074, 0.066],
        [0.406, 0.069, 0.061],
        [0.446, 0.093, 0.075],
      ],
      [0, 0, 0],
      (c, x, y, z) => c.multiplyScalar(0.49 + 0.47 * Math.max(0, Math.min(1, (0.399 - y) * 14))),
    );
    function fold(u, t) {
      const a = tau * u,
        dx = Math.sin(a),
        f = Math.cos(a),
        side = Math.abs(dx),
        ft = Math.max(0, f);
      const y =
        -0.18 +
        t * (0.495 + (woman ? 0.011 : 0.004) - ft * (woman ? 0.126 : 0.072) + 0.013 * Math.sin(a + 2) * ft);
      const wrinkle = (0.007 * Math.sin(18 * a + 3 * t) + 0.003 * Math.cos(37 * a - 4 * t)) * (1 - 0.5 * t);
      const w = wide * (0.73 + 0.27 * t + 0.043 * Math.cos(t * 7)) + wrinkle;
      const d =
        (woman ? 0.119 : smith ? 0.133 : 0.15) +
        wrinkle +
        0.03 * Math.sin(t * 2) +
        (smith ? 0.002 : 0.024) * Math.exp(-(((y - 0.154) / 0.073) ** 2)) * ft;
      return [dx * w, y, f * d + 0.012 * side * t];
    }
    surface(
      cloth,
      110,
      35,
      fold,
      (c, x, y, z, i) => c.multiplyScalar(0.78 + 0.2 * Math.cos((((i % 110) * tau) / 110) * 18 + y * 6)),
      true,
    );
    for (let j = 0; j < 2; j++)
      line(
        j ? gold : coal,
        Array.from({ length: 71 }, (_, i) => fold(i / 70, 1 - 0.016 * j)),
        j ? 0.0024 : 0.006,
      );
    if (woman) {
      for (const s of [-1, 1]) {
        for (let n = 0; n < 4; n++) {
          const end = s * (0.15 + n * 0.013);
          const path = [
            [s * 0.13, 0.295, -0.06],
            [end, 0.325, 0.02],
            [end, 0.285, 0.091],
            [s * 0.095, 0.18 + n * 0.008, 0.164],
            [s * 0.036, 0.113 + n * 0.011, s > 0 ? 0.197 : 0.176],
            [-s * 0.144, 0.006 + n * 0.013, 0.144],
          ];
          strand(tint(s > 0 ? cloth : sash, 1.04 + n * 0.13), path, 0.022);
          if (n === 3)
            line(
              gold,
              path.map(([x, y, z]) => [x, y, z + 0.018]),
              0.0027,
            );
        }
      }
      line(
        metal,
        [
          [-0.077, 0.323, 0.034],
          [-0.058, 0.278, 0.102],
          [0.003, 0.245, 0.119],
          [0.059, 0.278, 0.102],
          [0.08, 0.323, 0.03],
        ],
        0.003,
      );
      oval(gold, [0, 0.233, 0.122], [0.014, 0.022, 0.008]);
      oval('#0e756a', [0, 0.234, 0.13], [0.009, 0.014, 0.005]);
    } else if (smith) {
      surface(sash, 38, 16, (u, t) => {
        const x = (u * 2 - 1) * (0.21 - 0.062 * t);
        return [x, -0.15 + 0.34 * t, 0.193 - 0.07 * (x / 0.22) ** 2 + 0.005 * Math.cos(18 * u)];
      });
      for (const s of [-1, 1]) {
        const path = [
          [s * 0.176, 0.303, -0.114],
          [s * 0.17, 0.322, 0],
          [s * 0.145, 0.283, 0.132],
          [s * 0.136, 0.177, 0.172],
          [s * 0.116, 0.12, 0.195],
        ];
        line(sash, path, 0.022);
        ring(metal, [s * 0.137, 0.215, 0.174], 0.026, 0.006, [0, 0, 0]);
        for (let i = 0; i < 3; i++)
          oval(gold, [s * (0.116 + i * 0.005), 0.128 + i * 0.023, 0.21 - i * 0.006], [0.005, 0.005, 0.004]);
      }
      line(
        metal,
        [
          [-0.138, 0.181, 0.17],
          [0, 0.184, 0.197],
          [0.138, 0.181, 0.17],
        ],
        0.002,
      );
    } else {
      for (let j = 0; j < 6; j++) {
        const q = j * 0.017;
        const path = [
          [-0.205, 0.292 - q, 0.043],
          [-0.157, 0.204 - q, 0.156],
          [-0.035, 0.186 - q, 0.205],
          [0.111, 0.217 - q, 0.183],
          [0.198, 0.314 - q, 0.03],
        ];
        strand(tint(sash, 1.4 - 0.12 * j), path, 0.032);
        if (!j || j === 5)
          line(
            gold,
            path.map(([x, y, z]) => [x, y, z + 0.027]),
            0.003,
          );
      }
    }
    for (const s of [-1, 1]) {
      const x = wide * s * 0.83,
        z = woman ? 0.114 : 0.132;
      if (smith) continue;
      oval(metal, [x, 0.265, z], [0.036, 0.036, 0.013]);
      ring(gold, [x, 0.265, z + 0.01], 0.031, 0.0035, [0, 0, 0]);
      for (let j = 0; j < 8; j++) {
        const a = (tau * j) / 8;
        oval(
          gold,
          [x + 0.016 * Math.cos(a), 0.265 + 0.016 * Math.sin(a), z + 0.013],
          [0.009, 0.004, 0.004],
          [0, 0, a],
        );
      }
      oval(sash, [x, 0.265, z + 0.016], [0.008, 0.008, 0.005]);
    }
  });
  return wide;
}

function arm(parent, side, width, { skin, cloth, woman, id }) {
  const strong = woman ? 0.81 : 1;
  const upper = carve(parent, ({ lathe }) => {
    lathe(skin, [
      [-0.21, 0.005],
      [-0.14, 0.061],
      [0.09, 0.085],
      [0.42, 0.078],
      [0.58, 0.082],
      [0.84, 0.059],
      [1, 0.051],
      [1.14, 0.035],
      [1.18, 0],
    ]);
    lathe(cloth, [
      [-0.25, 0.006],
      [-0.21, 0.056],
      [-0.1, 0.086],
      [0.096, 0.101],
      [0.23, 0.097],
      [0.37, 0.094],
      [0.38, 0.083],
    ]);
    lathe(gold, [
      [0.313, 0.097],
      [0.325, 0.098],
      [0.356, 0.096],
      [0.363, 0.094],
    ]);
  });
  const lower = carve(parent, ({ lathe }) => {
    lathe(skin, [
      [-0.15, 0.006],
      [-0.066, 0.049],
      [0.08, 0.062],
      [0.29, 0.068],
      [0.45, 0.058],
      [0.76, 0.04],
      [0.97, 0.035],
      [1.08, 0.031],
      [1.12, 0.003],
    ]);
    const trim = woman ? metal : '#44221a';
    lathe(trim, [
      [0.59, 0.053],
      [0.62, 0.056],
      [0.82, 0.049],
      [0.89, 0.044],
      [0.9, 0.039],
    ]);
    for (const t of [0.615, 0.655, 0.846])
      lathe(gold, [
        [t, 0.074 - t * 0.026],
        [t + 0.028, 0.074 - t * 0.026],
      ]);
  });
  for (const part of [lower, upper]) part.scale.x = part.scale.z = strong;
  const hand = group(parent);
  const resting = side < 0 ? id === 'tavern' : id === 'barber' || id === 'weapon';
  const palm = carve(hand, ({ oval, line }) => {
    if (resting) {
      oval(skin, [0.006, -0.017, -0.007], [0.051, 0.029, 0.059], [0.26, 0, -0.08]);
      for (let n = 0; n < 4; n++) {
        const x = 0.036 - 0.022 * n,
          z = 0.097 - 0.007 * (n - 1) ** 2;
        const tip = x * 1.18 + 0.019;
        line(
          skin,
          [
            [x, -0.012, 0.003],
            [x + 0.01, -0.017, 0.043],
            [tip, -0.028, z - 0.014],
            [tip + 0.002, -0.04, z],
          ],
          0.011,
        );
        oval(tint(skin, 1.33), [tip, -0.028, z - 0.001], [0.007, 0.004, 0.009], [0.45, 0, 0]);
      }
      line(
        skin,
        [
          [0.02, -0.012, -0.017],
          [0.052, -0.027, -0.007],
          [0.074, -0.04, 0.033],
        ],
        0.015,
      );
      return;
    }
    oval(skin, [0.014, 0, -0.023], [0.047, 0.056, 0.033]);
    for (let n = 0; n < 4; n++) {
      const y = 0.032 - n * 0.022;
      line(
        skin,
        [
          [0.018, y, -0.032],
          [0.047, y, -0.021],
          [0.053, y, 0.011],
          [0.037, y, 0.033],
          [0.005 + n * 0.004, y, 0.028],
        ],
        0.0116,
      );
      oval(tint(skin, 1.32), [0.01 + n * 0.004, y, 0.037], [0.007, 0.006, 0.0015]);
    }
    line(
      skin,
      [
        [-0.011, 0.004, -0.018],
        [-0.016, 0.035, -0.003],
        [-0.009, 0.045, 0.023],
        [0.014, 0.034, 0.036],
      ],
      0.015,
    );
  });
  palm.scale.set(side < 0 ? strong : -strong, strong, strong);
  function reach(target, breath) {
    const shoulder = v(side * width, 0.245 + breath, 0.0),
      wrist = target.clone().add(v(side * 0.019, 0, -0.039));
    const dir = wrist.clone().sub(shoulder),
      dist = dir.length();
    dir.normalize();
    const pole = v(side * 0.82, -1, -0.38);
    pole.addScaledVector(dir, -pole.dot(dir)).normalize();
    const len = woman ? 0.265 : 0.303;
    const mid = shoulder
      .clone()
      .lerp(wrist, 0.53)
      .addScaledVector(pole, Math.sqrt(Math.max(0.001, len * len - 0.25 * dist * dist)));
    between(upper, shoulder, mid);
    between(lower, mid, wrist);
    hand.position.copy(target);
  }
  return { hand, reach };
}
export function keeper(parent, id, look = outfits[id]) {
  const [skin, hair, cloth, sash, woman = false, face] = look;
  const style = { skin, hair, cloth, sash, woman, id };
  const body = group(parent);
  const width = costume(body, id, style);
  const { head, blink } = portrait(body, face ? 'gladiator' : id, { ...style, ...face });
  const arms = [-1, 1].map((s) => arm(parent, s, width, style));
  head.scale.set(woman ? 0.96 : 1, woman ? 0.98 : 1, 1);
  return {
    arms,
    head,
    pose(clock, beat) {
      const rise = 0.006 * Math.sin(clock * 2.57) - beat.lean * 0.017;
      body.position.y = rise;
      head.position.set(0.006 * Math.sin(clock * 1.5) + beat.turn * 0.053, 0.49, 0.026 + beat.lean * 0.048);
      head.rotation.set(
        beat.nod + 0.019 * Math.sin(clock * 1.74),
        beat.turn + 0.033 * Math.cos(clock * 1.18),
        beat.tilt + 0.012 * Math.sin(clock * 1.63),
        'YXZ',
      );
      const k = (clock + 1.57) % 3.74;
      blink(Math.exp(-(((k - 0.14) / 0.055) ** 2)));
      arms[0].reach(v(...beat.left), rise);
      arms[1].reach(v(...beat.right), rise);
    },
  };
}
