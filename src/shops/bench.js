import * as T from 'three';
import { carve, group, tau, metal, gold, tint } from './form.js';
const steel = '#a5b6ba',
  iron = '#353239',
  timber = '#753817',
  clay = '#994223';
function jar(parent, x, z, s, col) {
  const vessel = carve(parent, ({ lathe, ring, line }) => {
    lathe(col, [
      [0, 0.043],
      [0.014, 0.051],
      [0.06, 0.076],
      [0.107, 0.082],
      [0.144, 0.066],
      [0.175, 0.031],
      [0.211, 0.031],
      [0.218, 0.039],
      [0.23, 0.038],
      [0.23, 0.028],
      [0.186, 0.019],
    ]);
    for (const h of [0.087, 0.115, 0.219]) ring(gold, [0, h, 0], h > 0.2 ? 0.039 : 0.081, 0.0035);
    for (const d of [-1, 1])
      line(
        col,
        [
          [d * 0.03, 0.204, 0],
          [d * 0.083, 0.192, 0],
          [d * 0.084, 0.166, 0],
          [d * 0.055, 0.146, 0],
        ],
        0.009,
      );
  });
  vessel.position.set(x, 0, z);
  vessel.scale.setScalar(s);
}
function lamp(parent) {
  const base = carve(parent, ({ lathe, ring }) => {
    lathe(metal, [
      [0, 0.066],
      [0.008, 0.069],
      [0.017, 0.047],
      [0.027, 0.023],
      [0.09, 0.02],
      [0.11, 0.042],
      [0.132, 0.058],
      [0.142, 0.059],
      [0.143, 0.001],
    ]);
    lathe('#ebae5b', [
      [0.142, 0.036],
      [0.232, 0.035],
      [0.236, 0.024],
      [0.22, 0.001],
    ]);
    for (const h of [0.028, 0.081, 0.135]) ring(gold, [0, h, 0], h > 0.11 ? 0.06 : 0.024, 0.004);
  });
  base.position.set(-0.497, 0, 0.437);
  const fire = group(base, 0, 0.238, 0);
  const shape = new T.LatheGeometry([
    new T.Vector2(0, 0),
    new T.Vector2(0.013, 0.01),
    new T.Vector2(0.015, 0.032),
    new T.Vector2(0.008, 0.06),
    new T.Vector2(0, 0.085),
  ]);
  const flame = new T.Mesh(shape, new T.MeshBasicMaterial({ color: '#ffef9a', side: T.DoubleSide }));
  fire.add(flame);
  const light = new T.PointLight(0xff912e, 0.25, 1.58);
  light.position.y = 0.055;
  fire.add(light);
  const glow = new T.Sprite(
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader:
        'varying vec2 p;void main(){p=uv-.5;vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.);mv.xy+=position.xy*.47;gl_Position=projectionMatrix*mv;}',
      fragmentShader:
        'varying vec2 p;void main(){float d=length(p);gl_FragColor=vec4(1.,.46,.1,exp(-d*10.));}',
    }),
  );
  glow.position.set(0, 0.038, 0.017);
  fire.add(glow);
  return (t) => {
    const strength = 0.93 + 0.093 * Math.sin(t * 13) + 0.087 * Math.sin(t * 21);
    flame.scale.y = strength;
    flame.rotation.z = 0.125 * Math.sin(8 * t);
    light.intensity = 0.23 * strength;
  };
}
export function bench(parent, id, arms) {
  const left = arms[0].hand,
    right = arms[1].hand;
  const smith = id === 'armor' || id === 'weapon',
    spa = id === 'bath',
    train = id === 'train';
  const candle = train || smith ? null : lamp(parent);
  if (!train)
    carve(parent, ({ block, line }) => {
      for (let i = 0; i < 6; i++) {
        const z = 0.222 + i * 0.101;
        block(
          spa ? '#ad9980' : tint(timber, 0.62 + 0.18 * Math.sin(i * 7)),
          [0, -0.064, z],
          [1.95, 0.128, 0.1],
        );
        if (!spa)
          for (let j = 0; j < 7; j++) {
            line(
              j % 2 ? '#4d2414' : '#875136',
              Array.from({ length: 9 }, (_, k) => [
                k * 0.21 - 0.84,
                0.0002,
                z - 0.044 + 0.013 * j + 0.006 * Math.sin(k * 3 + i + j),
              ]),
              0.0008 + (j % 3) * 0.0004,
            );
          }
      }
    });
  if (id === 'tavern') {
    jar(parent, 0.465, 0.216, 1.27, clay);
    carve(parent, ({ oval, lathe, line }) => {
      lathe(
        metal,
        [
          [0, 0.075],
          [0.014, 0.073],
          [0.05, 0.121],
          [0.061, 0.131],
          [0.055, 0.004],
        ],
        [0.414, 0, 0.436],
      );
      for (let i = 0; i < 33; i++) {
        const a = i * 2.4,
          r = 0.096 * Math.sqrt(i / 33);
        oval(
          i % 4 ? '#53253a' : '#873452',
          [0.419 + r * Math.cos(a), 0.143 - i * 0.0028, 0.438 + r * Math.sin(a)],
          [0.022, 0.022, 0.023],
        );
      }
      line(
        '#687431',
        [
          [0.426, 0.14, 0.455],
          [0.435, 0.176, 0.448],
          [0.47, 0.18, 0.441],
        ],
        0.005,
      );
    });
    carve(right, ({ lathe, ring, line }) => {
      const pos = [-0.089, -0.072, 0];
      lathe(
        '#aa4a28',
        [
          [0, 0.043],
          [0.008, 0.053],
          [0.022, 0.048],
          [0.099, 0.068],
          [0.143, 0.067],
          [0.152, 0.073],
          [0.153, 0.062],
          [0.128, 0.06],
          [0.119, 0.0001],
        ],
        pos,
      );
      for (const y of [0.008, 0.104, 0.119, 0.15])
        ring(gold, [-0.089, y - 0.072, 0], y < 0.01 ? 0.052 : 0.069, 0.003);
      line(
        metal,
        [
          [-0.026, 0.05, 0],
          [0.013, 0.047, 0],
          [0.018, 0.025, 0],
          [0.009, -0.023, 0],
          [-0.04, -0.04, 0],
        ],
        0.008,
      );
      lathe(
        '#5d1321',
        [
          [0.134, 0.061],
          [0.135, 0.001],
        ],
        pos,
      );
    });
  }
  if (spa) {
    jar(parent, 0.434, 0.295, 1, '#18655c');
    jar(parent, 0.521, 0.332, 0.68, metal);
    carve(left, ({ lathe, ring, oval }) => {
      lathe(
        '#2e8179',
        [
          [0, 0.076],
          [0.012, 0.083],
          [0.055, 0.144],
          [0.082, 0.161],
          [0.083, 0.149],
          [0.051, 0.087],
        ],
        [0.148, -0.065, 0],
      );
      ring(gold, [0.148, 0.018, 0], 0.156, 0.006);
      oval('#61c9bb', [0.148, 0.006, 0], [0.148, 0.004, 0.148]);
      for (let i = 0; i < 12; i++)
        oval(
          i % 2 ? '#edaca5' : '#a41932',
          [0.148 + Math.cos(i * 2.4) * 0.094, 0.014, Math.sin(i * 2.4) * 0.108],
          [0.019, 0.005, 0.012],
          [0, i, 0.31],
        );
    });
  }
  let blades;
  if (id === 'barber') {
    jar(parent, 0.414, 0.34, 0.56, '#14666b');
    jar(parent, 0.486, 0.268, 0.92, metal);
    blades = [-1, 1].map((s) =>
      carve(left, ({ ring, line, lathe, oval }) => {
        ring(gold, [0, 0.034, 0.006 * s], 0.029, 0.005, [0, 0, 0]);
        line(
          metal,
          [
            [0, 0.061, 0.006 * s],
            [0, 0.086, 0.006 * s],
            [0, 0.127, 0.006 * s],
          ],
          0.006,
        );
        lathe(
          steel,
          [
            [0.108, 0.011, 0.004],
            [0.14, 0.012, 0.004],
            [0.22, 0.006, 0.003],
            [0.259, 0, 0],
          ],
          [0, 0, 0.006 * s],
        );
        oval(gold, [0, 0.116, 0.008 * s], [0.008, 0.008, 0.008]);
      }),
    );
  }
  if (id === 'weapon') {
    carve(left, ({ lathe, ring, block, oval }) => {
      lathe(steel, [
        [0.08, 0.037, 0.006],
        [0.11, 0.048, 0.009],
        [0.27, 0.039, 0.012],
        [0.4, 0.042, 0.009],
        [0.503, 0, 0],
      ]);
      lathe('#643417', [
        [-0.118, 0.019],
        [0.082, 0.017],
      ]);
      oval(gold, [0, 0.072, 0], [0.083, 0.023, 0.031]);
      oval(metal, [0, -0.091, 0], [0.037, 0.036, 0.036]);
      block(gold, [0, 0.195, 0.012], [0.004, 0.213, 0.003]);
      for (let i = 0; i < 4; i++) ring(metal, [0, -0.077 + i * 0.045, 0], 0.019, 0.003);
    });
  }
  if (train) {
    carve(right, ({ lathe, ring, oval, block }) => {
      const center = [0, 0, 0.085];
      oval('#8f2617', center, [0.294, 0.294, 0.055]);
      for (const r of [0.286, 0.274, 0.246, 0.074])
        ring(
          gold,
          [0, 0, 0.086 + 0.055 * Math.sqrt(1 - (r / 0.294) ** 2)],
          r,
          r > 0.28 ? 0.012 : 0.004,
          [0, 0, 0],
        );
      for (let i = 0; i < 24; i++) {
        const a = (i * tau) / 24;
        oval(gold, [0.26 * Math.sin(a), 0.26 * Math.cos(a), 0.115], [0.006, 0.006, 0.006]);
        if (i % 2 === 0)
          oval(metal, [0.151 * Math.sin(a), 0.151 * Math.cos(a), 0.136], [0.015, 0.077, 0.007], [0, 0, -a]);
      }
      oval(metal, [0, 0, 0.138], [0.072, 0.072, 0.043]);
      block('#56321c', [0, 0, 0], [0.034, 0.27, 0.03]);
    });
    carve(left, ({ lathe, oval }) => {
      lathe('#af662a', [
        [-0.107, 0.02],
        [0.064, 0.02],
        [0.084, 0.039, 0.012],
        [0.447, 0.036, 0.013],
        [0.51, 0.006, 0.006],
      ]);
      oval('#673019', [0, 0.071, 0], [0.076, 0.024, 0.036]);
    });
    left.rotation.z = 0.24;
  }
  let hot;
  if (id === 'armor') {
    carve(left, ({ lathe, block }) => {
      lathe('#71361b', [
        [-0.094, 0.021],
        [0.291, 0.019],
        [0.333, 0.022],
      ]);
      block(iron, [0, 0.292, 0], [0.147, 0.075, 0.074]);
      for (const s of [-1, 1]) block(steel, [s * 0.063, 0.292, 0], [0.018, 0.076, 0.075]);
    });
    carve(parent, ({ block }) => {
      block(iron, [0.022, 0.014, 0.354], [0.505, 0.031, 0.208]);
      block('#683529', [0.02, 0.04, 0.355], [0.376, 0.02, 0.06]);
    });
    carve(right, ({ line, oval }) => {
      for (const s of [-1, 1])
        line(
          iron,
          [
            [0.084, 0.022 * s, 0],
            [0, 0.013 * s, 0],
            [-0.091, -0.021, 0],
            [-0.155, -0.057 + 0.011 * s, 0],
          ],
          0.009,
        );
      oval(gold, [-0.091, -0.021, 0.009], [0.014, 0.014, 0.01]);
    });
    hot = new T.Mesh(new T.BoxGeometry(0.187, 0.023, 0.063), new T.MeshBasicMaterial({ color: '#ff9023' }));
    hot.position.set(0.037, 0.043, 0.355);
    parent.add(hot);
  }
  return (p, t) => {
    candle?.(t);
    if (smith) left.rotation.set(0, p.roll, p.angle, 'ZXY');
    if (hot) hot.material.color.setRGB(1, 0.225 + 0.55 * p.heat, 0.018 + 0.16 * p.heat);
    if (train) right.rotation.set(0, p.roll, p.angle);
    if (blades)
      blades.forEach((b, i) => {
        const a = p.angle + (i ? 0.5 : -0.5) * p.open;
        b.rotation.z = a;
        b.position.set(Math.sin(a) * 0.116, 0.116 * (1 - Math.cos(a)), 0);
      });
  };
}
