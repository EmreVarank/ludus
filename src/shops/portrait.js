import { carve, group, tau, metal, gold, coal, tint, ramp, sample } from './form.js';

// The eye sockets, cheekbones and planes of the nose belong to one continuous face.
export function portrait(parent, id, style) {
  const { skin, hair, woman } = style;
  const head = group(parent),
    eyes = group(head);
  const gladiator = id === 'gladiator';
  const jaw = [0.084, 0.098, 0.076, 0.109][style.face] ?? 0.095;
  const nose = gladiator ? [0.027, 0.039, 0.033, 0.036][style.face] : undefined;
  const eyesApart = gladiator ? [0.046, 0.043, 0.042, 0.049][style.face] : 0.046;
  const browHeight = gladiator ? [0.023, 0.012, 0.018, 0.015][style.face] : 0.025;
  const older = id === 'barber' || id === 'train',
    bald = id === 'weapon' || style.cut === 3 || style.gear?.[2] === 1,
    red = id === 'armor';
  const contour = [
    [-0.151, 0.005, 0.024, 0.065],
    [-0.142, 0.037, 0.055, 0.043],
    [-0.12, gladiator ? jaw * 0.72 : 0.067, 0.081, 0.021],
    [-0.088, gladiator ? jaw : woman ? 0.085 : 0.102, 0.099, 0.006],
    [-0.046, 0.108, 0.113, -0.005],
    [-0.018, 0.114, 0.116, -0.006],
    [0.026, 0.112, 0.122, -0.012],
    [0.078, 0.115, 0.12, -0.012],
    [0.114, 0.098, 0.098, -0.01],
    [0.144, 0.066, 0.072, -0.02],
    [0.155, 0.001, 0.01, -0.016],
  ];
  const gauss = (p, s) => Math.exp(-((p / s) ** 2));
  function sculpt(x, y) {
    const d = Math.abs(x);
    return (
      0.013 * gauss(d - 0.06, 0.037) * gauss(y + 0.034, 0.032) -
      0.015 * gauss(d - 0.048, 0.034) * gauss(y, 0.018) +
      0.008 * gauss(d - 0.04, 0.039) * gauss(y - 0.025, 0.014) +
      0.023 * gauss(x, 0.014) * gauss(y + 0.017, 0.051) +
      (nose ?? (woman ? 0.028 : 0.038)) *
        gauss(x, style.face === 3 ? 0.021 : 0.016) *
        gauss(y + 0.047, 0.014) +
      0.012 * gauss(d - 0.015, 0.009) * gauss(y + 0.051, 0.01) +
      0.008 * gauss(x, 0.046) * gauss(y + 0.085, 0.028) +
      0.009 * gauss(x, 0.039) * gauss(y + 0.126, 0.019)
    );
  }
  function front(x, y) {
    const [, rx, rz, cz] = sample(contour, y);
    return cz + rz * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)) + sculpt(x, y);
  }
  const point = (x, y, bias = 0) => [x, y, front(x, y) + bias];
  const lock = tint(hair, 1.7);
  const lips = woman ? '#9e3432' : '#8e4636';
  carve(head, ({ surface, oval, strand, line, ring }) => {
    surface(
      skin,
      112,
      90,
      (u, t) => {
        const y = -0.151 + 0.306 * t,
          [, rx, rz, cz] = sample(contour, y),
          a = u * tau,
          x = Math.sin(a) * rx;
        return [x, y, cz + rz * Math.cos(a) + Math.max(0, Math.cos(a)) ** 2 * sculpt(x, y)];
      },
      (c, x, y, z) => {
        const d = Math.abs(x),
          rosy = gauss(d - 0.065, 0.037) * gauss(y + 0.043, 0.023);
        c.lerp(c.clone().set('#b84129'), rosy * 0.32);
        return c.multiplyScalar(
          (1 -
            0.45 * gauss(d - 0.044, 0.04) * gauss(y - 0.006, 0.018) -
            0.36 * gauss(y + 0.059, 0.005) * gauss(d, 0.026)) *
            (0.76 + 0.24 * ramp(z, 0, 0.08)),
        );
      },
      true,
    );
    for (const s of [-1, 1]) {
      oval(skin, [s * 0.111, -0.034, -0.009], [0.019, 0.037, 0.019], [0, 0, -s * 0.17]);
      oval(tint(skin, 0.51), [s * 0.118, -0.034, 0.004], [0.011, 0.023, 0.009]);
      if (woman || id === 'barber') {
        oval(gold, [s * 0.119, -0.061, 0.013], [0.007, 0.008, 0.005]);
        ring(gold, [s * 0.121, -0.086, 0.012], 0.023, 0.0036, [0, 0.3 * s, 0]);
        oval(metal, [s * 0.121, -0.112, 0.012], [0.005, 0.009, 0.005]);
      }
      oval('#5d261c', point(s * 0.012, -0.056, 0.001), [0.005, 0.002, 0.003], [0.37, 0, 0.19 * s]);
      const brow = older ? tint(hair, 0.43) : hair;
      strand(
        brow,
        [
          point(s * 0.016, browHeight, 0.003),
          point(s * 0.041, 0.018 + 0.6 * browHeight, 0.004),
          point(s * 0.065, 0.036, 0.003),
          point(s * 0.088, 0.026, 0.002),
        ],
        woman ? 0.006 : 0.011,
        0.72,
      );
      if (older || red) {
        line(
          tint(skin, 0.56),
          [point(0.024 * s, -0.02, 0.001), point(0.049 * s, -0.024, 0.002), point(0.076 * s, -0.018, 0.001)],
          0.0012,
        );
        strand(
          tint(skin, 0.62),
          [point(0.078 * s, -0.003), point(0.09 * s, -0.004, 0.002), point(0.095 * s, -0.009)],
          0.0016,
        );
      }
    }
    const smile = gladiator ? [0.008, -0.004, 0.004, -0.003][style.face] : woman || bald ? 0.011 : 0.004;
    const w = gladiator ? [0.042, 0.044, 0.035, 0.047][style.face] : woman ? 0.043 : 0.038;
    function lip(u, side) {
      const x = 2 * u - 1,
        y = -0.088 + smile * x * x;
      return point(x * w, y + (1 - x * x) * side, 0.002 + 0.003 * (1 - x * x));
    }
    surface(lips, 32, 7, (u, t) =>
      lip(u, 0.002 + t * (0.006 + 0.004 * gauss(Math.abs(2 * u - 1) - 0.28, 0.21))),
    );
    surface('#48151d', 32, 7, (u, t) => lip(u, 0.003 - t * (woman ? 0.012 : 0.006)));
    if (woman)
      surface('#ffe1c5', 32, 4, (u, t) => {
        const [x, y, z] = lip(0.09 + 0.82 * u, 0.001 - t * 0.005);
        return [x, y, z + 0.001];
      });
    surface(tint(lips, 1.26), 32, 7, (u, t) => lip(u, -(woman ? 0.008 : 0.003) - t * 0.009));
    if (id === 'train' || (gladiator && style.face === 1)) {
      strand(
        '#9d4c39',
        [point(-0.06, 0.06, 0.001), point(-0.054, 0.04, 0.004), point(-0.053, 0.014, 0.002)],
        0.0026,
      );
      strand(
        '#8f422f',
        [point(-0.052, -0.014, 0.002), point(-0.045, -0.035, 0.002), point(-0.035, -0.047, 0.001)],
        0.002,
      );
    }
    if (!bald) {
      oval(hair, [0, 0.071, -0.044], [0.134, 0.116, 0.151]);
      if (gladiator ? style.cut === 1 : woman || red) {
        oval(hair, [0.066, 0.087, -0.166], [0.105, 0.1, 0.092]);
        ring(gold, [0.065, 0.102, -0.142], 0.082, 0.005, [0, 0, 0.1]);
      }
      const cropped = id === 'train' || (gladiator && style.cut === 0);
      const count = woman ? 21 : cropped ? 25 : 16;
      for (let j = 0; j < count; j++) {
        const f = j / (count - 1),
          a = -1.74 + 3.48 * f,
          k = Math.sin(a),
          x = 0.119 * k;
        const z = 0.123 * Math.cos(a) - 0.009;
        const y = 0.111 - 0.078 * Math.abs(k) ** 3 + 0.01 * Math.sin(j * 1.51);
        const curve = cropped
          ? [
              [x * 0.72, 0.145, -0.065],
              [x * 0.89, y + 0.044, z * 0.6],
              [x, y + 0.022, z - 0.003],
              [x - 0.007, y + 0.012, z],
            ]
          : [
              [0.015, 0.135, -0.102],
              [x * 0.76, 0.163 - 0.014 * Math.cos(j), z * 0.46],
              [x, y + 0.039, z],
              [x + 0.02 * (red ? 1 : -1), y - 0.024, z + 0.014],
              [x - 0.014, y - 0.033, z - 0.012],
            ];
        strand(tint(hair, 0.81 + 0.27 * (j % 3)), curve, woman ? 0.033 : cropped ? 0.018 : 0.026);
        if (!cropped)
          line(
            lock,
            curve.slice(1, 4).map(([x, y, z]) => [x, y + 0.009, z + 0.022]),
            0.0019,
          );
      }
      for (const s of [-1, 1]) {
        strand(
          hair,
          [
            [s * 0.075, 0.112, 0.048],
            [0.117 * s, 0.052, 0.04],
            [0.111 * s, 0.004, 0.036],
            [0.101 * s, -0.034, 0.036],
          ],
          0.021,
        );
        if (woman) {
          const trail = [
            [s * 0.104, 0.045, 0.077],
            [s * 0.092, 0.009, 0.084],
            [s * 0.115, -0.034, 0.059],
            [s * 0.098, -0.085, 0.058],
            [s * 0.108, -0.134, 0.05],
            [s * 0.099, -0.154, 0.053],
          ];
          strand(hair, trail, 0.008);
          line(
            lock,
            trail.map(([x, y, z]) => [x, y, z + 0.005]),
            0.001,
          );
        }
      }
      if (gladiator && style.cut === 2) {
        for (const s of [-1, 1])
          for (let j = 0; j < 12; j++) {
            const t = j / 11;
            oval(
              tint(hair, 0.8 + 0.48 * (j % 2)),
              [s * (0.106 + 0.011 * Math.sin(j * 2)), 0.054 - t * 0.293, -0.077 - t * 0.068],
              [0.043 - 0.018 * t, 0.043 - 0.018 * t, 0.036],
              [0.24, 0, s * 0.55 * Math.cos(j)],
            );
          }
        ring(gold, [0, 0.093, 0], 0.135, 0.006, [0, 0, 0]);
      }
      if (woman && !gladiator) {
        const arc = Array.from({ length: 25 }, (_, i) => {
          const a = (i / 24 - 0.5) * 3.15;
          return [0.147 * Math.sin(a), 0.091 + 0.054 * Math.cos(a), 0.145 * Math.cos(a)];
        });
        line(metal, arc, 0.004);
        for (let i = 1; i < 24; i += 2) {
          const [x, y, z] = arc[i];
          oval(gold, [x, y, z], [0.017, 0.006, 0.004], [0, (i - 12) * 0.13, 0.59 * Math.sign(12 - i)]);
        }
      }
    }
    if (gladiator ? style.beard : !woman) {
      const length = gladiator
        ? style.beard === 2
          ? 0.084
          : -0.012
        : red
          ? 0.054
          : id === 'barber'
            ? 0.028
            : bald
              ? 0.047
              : 0.016;
      for (let j = 0; j < 37; j++) {
        const a = (j / 36 - 0.5) * 2.9,
          k = Math.sin(a),
          x = 0.106 * k,
          z = 0.114 * Math.cos(a);
        const y = -0.108 + 0.096 * Math.abs(k) ** 3;
        strand(
          tint(hair, 0.67 + 0.24 * (j % 4)),
          [
            [x, y + 0.011, z - 0.009],
            [x, y, z],
            [x * 0.79, -0.139 + 0.051 * k * k, z + 0.008],
            [x * 0.63, -0.152 - length + 0.077 * k * k, z * 0.8],
          ],
          (style.beard === 1 ? 0.008 : 0.014) + 0.004 * Math.cos(j * 14),
        );
      }
      for (const s of [-1, 1])
        strand(
          hair,
          [
            [0, -0.07, 0.119],
            [s * 0.021, -0.071, 0.12],
            [s * 0.042, -0.081, 0.111],
            [s * 0.059, -0.106, 0.091],
          ],
          0.014,
        );
    }
  });
  for (const s of [-1, 1]) {
    const x = eyesApart * s;
    const eye = group(eyes, x, 0, 0);
    carve(eye, ({ surface, oval, line, strand }) => {
      const rim = (u, k) => {
        const dx = 0.028 * (2 * u - 1) * s;
        const y = 0.005 * (u - 0.5) + Math.sin(Math.PI * u) ** 0.85 * k;
        return [dx, y, front(x + dx, y) + 0.006 + 0.006 * Math.sin(Math.PI * u)];
      };
      const curve = (h) => Array.from({ length: 17 }, (_, j) => rim(j / 16, h));
      surface('#f4d6b3', 28, 7, (u, t) => rim(u, -0.009 + 0.021 * t));
      const z = front(x, 0) + 0.012,
        focus = -s * 0.002;
      oval('#3d1b12', [focus, 0.001, z], [0.0108, 0.011, 0.004]);
      oval('#160f14', [focus, 0.002, z + 0.003], [0.006, 0.007, 0.003]);
      oval('#fff1c1', [focus - 0.003, 0.005, z + 0.006], [0.0028, 0.0028, 0.0013]);
      line('#552820', curve(-0.009), 0.0013);
      strand(tint(skin, 0.68), curve(0.016), 0.004);
      line(
        coal,
        curve(0.012).map(([x, y, z]) => [x, y, z + 0.003]),
        woman ? 0.0029 : 0.0022,
      );
    });
  }
  return {
    head,
    blink(value) {
      eyes.scale.y = 1 - value * 0.94;
    },
  };
}
