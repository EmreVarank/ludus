export const rooms = ['tavern', 'barber', 'bath', 'train', 'weapon', 'armor'];
const ease = (t, a, b) => {
  const p = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return p * p * (3 - 2 * p);
};
export const contact = 1.08;
export function action(id, time) {
  const t = Math.min(3, time);
  const welcome = ease(t, 1.46, 2.47),
    nod = ease(t, 2.16, 2.54) - ease(t, 2.54, 2.98);
  const lean = Math.sin(Math.PI * ease(t, 0, 2.08));
  const p = {
    left: [-0.25, 0.051 * 0.81, 0.313],
    right: [0.255, 0.051, 0.323],
    lean,
    turn: -0.28 * (1 - welcome),
    nod: 0.22 * (1 - welcome) + 0.122 * nod,
    tilt: -0.047,
    angle: 0,
    open: 0,
    roll: 0,
    heat: 0,
  };
  if (id === 'tavern') {
    const serve = ease(t, 0.25, 1.37),
      lift = Math.sin(serve * Math.PI);
    p.right = [0.275 - 0.145 * serve, 0.072 + 0.065 * lift, 0.256 + 0.207 * serve];
    p.turn = 0.35 * (1 - welcome);
    p.tilt = 0.073 * welcome;
  } else if (id === 'bath') {
    const offer = ease(t, 0.1, 1.68),
      up = 0.127 * (1 - ease(t, 0.89, 1.68)) + 0.03 * Math.sin(offer * Math.PI);
    p.left = [-0.148, 0.065 + up, 0.262 + 0.163 * offer];
    p.right = [0.148, p.left[1], p.left[2]];
    p.turn = 0.1 * (1 - welcome);
    p.nod += 0.09 * lean;
  } else if (id === 'barber') {
    const cut = ease(t, 0, 0.54) - ease(t, 1.45, 2.28);
    p.left = [-0.292 - 0.036 * cut, 0.122 + 0.223 * cut, 0.32 + 0.018 * cut];
    p.angle = 0.45 - 0.34 * cut;
    p.open =
      0.13 +
      0.55 * (1 - (ease(t, 0.52, 0.7) - ease(t, 0.7, 0.91)) - (ease(t, 1.02, 1.18) - ease(t, 1.18, 1.43)));
    p.nod -= 0.14 * cut;
  } else if (id === 'weapon') {
    const lift = ease(t, 0.03, 0.78),
      show = ease(t, 1.12, 2.29);
    p.left = [-0.351 + 0.075 * lift, 0.104 + 0.091 * lift - 0.081 * show, 0.281 + 0.09 * show];
    p.angle = -1.45 + 1.12 * lift - 0.95 * show;
    p.roll = 0.92 * Math.sin(t * 3) * lean;
    p.nod -= 0.19 * (lift - show);
  } else if (id === 'train') {
    const guard = ease(t, 0.11, 0.79) - ease(t, 1.28, 2.17);
    const recoil = ease(t, 0.76, 0.86) - ease(t, 0.86, 1.26);
    p.right = [
      0.309 - 0.115 * guard,
      0.034 + 0.199 * guard - 0.023 * recoil,
      0.297 + 0.135 * guard - 0.082 * recoil,
    ];
    p.roll = -0.58 + 0.56 * guard;
    p.angle = -0.16 + 0.17 * guard;
    p.nod -= 0.17 * guard;
    p.turn = 0.2 * (1 - welcome);
  } else {
    const raise = ease(t, 0, 0.7),
      swing = ease(t, 0.7, contact),
      bounce = ease(t, contact, 1.22) - ease(t, 1.22, 1.59);
    p.left = [
      -0.306 - 0.029 * raise + 0.091 * swing,
      0.201 + 0.189 * raise - 0.291 * swing + 0.046 * bounce,
      0.298 + 0.057 * swing,
    ];
    p.angle = -0.73 + 1.02 * raise - 1.765 * swing + 0.224 * bounce;
    p.right = [0.302, 0.097, 0.352];
    p.turn = 0.075 * (1 - welcome);
    p.heat = time >= contact ? Math.exp(-(time - contact) * 4.6) : 0;
  }
  return p;
}
