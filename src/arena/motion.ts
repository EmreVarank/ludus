// Shared choreography. Positions are in metres, in the fighter's forward frame.
export const spacing = 2.16;
export const blade = 0.735;
export type Drill = 'quick' | 'heavy' | 'parry';
export type Strike = { side: 0 | 1; kind: 'thrust' | 'cut' | 'riposte'; hit: number };
export const drills: Record<Drill, { duration: number; strikes: Strike[] }> = {
  quick: { duration: 1.32, strikes: [{ side: 0, kind: 'thrust', hit: 0.48 }] },
  heavy: { duration: 1.96, strikes: [{ side: 0, kind: 'cut', hit: 0.88 }] },
  parry: {
    duration: 2.48,
    strikes: [
      { side: 1, kind: 'cut', hit: 0.84 },
      { side: 0, kind: 'riposte', hit: 1.57 },
    ],
  },
};
const smooth = (x: number) => {
  x = Math.max(0, Math.min(1, x));
  return x * x * (3 - 2 * x);
};
const rise = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
function pulse(t: number, a: number, b: number, c: number, d: number) {
  return rise(t, a, b) * (1 - rise(t, c, d));
}
export function sample(drill: Drill, time: number, side: number, clock: number, exposed = false) {
  let load = 0,
    high = 0,
    drive = 0,
    plant = 0,
    lift = 0,
    reach = 0,
    block = 0,
    recoil = 0,
    deflect = 0;
  let pitch = 0.38,
    targetY = 1.22,
    riposte = 0,
    cutting = false;
  for (const event of drills[drill].strikes) {
    const t = time - event.hit,
      heavy = event.kind === 'cut',
      counter = event.kind === 'riposte';
    if (event.side === side) {
      load = pulse(t, heavy ? -0.83 : -0.46, heavy ? -0.34 : -0.21, heavy ? -0.27 : -0.16, 0.006);
      cutting = heavy;
      high = heavy ? pulse(t, -0.78, -0.33, -0.25, -0.014) : 0;
      drive = pulse(t, heavy ? -0.38 : -0.23, 0.005, 0.086, heavy ? 0.87 : 0.63);
      plant = pulse(t, heavy ? -0.37 : -0.23, -0.028, 0.27, heavy ? 0.84 : 0.61);
      lift = Math.sin(plant * Math.PI) * (t < 0 ? 0.087 : 0.046);
      reach = pulse(t, heavy ? -0.244 : -0.155, -0.002, 0.046, heavy ? 0.46 : 0.35);
      pitch += high * 2.03 + reach * (heavy ? -0.74 : counter ? -0.17 : -0.34) - load * (heavy ? 0 : 0.46);
      targetY = heavy ? 1.34 : counter ? 1.17 : 1.22;
      riposte = counter || exposed ? reach : 0;
    } else {
      block = Math.max(block, counter || exposed ? 0 : pulse(t, heavy ? -0.41 : -0.28, -0.06, 0.102, 0.44));
      recoil += pulse(t, 0, 0.116, 0.155, heavy ? 0.59 : 0.39) * (heavy ? 1 : counter ? 0.9 : 0.5);
      deflect = Math.max(deflect, counter || exposed ? pulse(t, -0.36, -0.065, 0.08, 0.43) : 0);
    }
  }
  const breath = Math.sin(clock * 2.9 + side * 1.87) * (1 - Math.max(block, reach, load));
  // Carry the shoulder into an unguarded hit and let the defender step into the contact.
  const hipX =
    (0.248 + 0.161 * riposte) * drive -
    0.115 * load -
    0.111 * recoil -
    0.055 * block +
    0.058 * deflect * (1 - recoil);
  const hipY = 0.881 + 0.009 * breath - 0.063 * drive - 0.051 * load - 0.061 * recoil - 0.043 * block;
  const guardY = 1.22 + 0.12 * (drills[drill].strikes[0].kind === 'cut' ? 1 : 0);
  const shieldX = 0.423 + 0.107 * block + 0.087 * drive - 0.124 * recoil - 0.185 * deflect;
  const shieldY =
    1.12 + (guardY - 1.12) * block + 0.019 * breath - 0.104 * drive - 0.075 * recoil - 0.29 * deflect;
  const shieldZ = -0.204 + 0.204 * block - 0.126 * drive - 0.157 * deflect;
  const yaw = -0.73 + 0.73 * block - 0.3 * deflect;
  // The point of the blade meets the raised boss; the riposte passes the dropped shield.
  pitch += 0.62 * block;
  const tipX = spacing - 0.632 + 0.352 * riposte;
  const contactPitch = cutting ? -0.36 : pitch;
  const handX =
    (hipX + 0.093 - 0.255 * load + 0.201 * high - 0.073 * block) * (1 - reach) +
    (tipX - blade * Math.cos(contactPitch)) * reach;
  // The cutting arm follows a high arc and drops only as the wrist rolls forward.
  const handY =
    (1.03 + 0.014 * breath + 0.086 * load + 0.626 * high + 0.065 * block - 0.064 * recoil) * (1 - reach) +
    (targetY - blade * Math.sin(contactPitch)) * reach +
    0.56 * high * reach;
  return {
    hipX,
    hipY,
    drive,
    load,
    block,
    high,
    reach,
    recoil,
    plant,
    lift,
    breath,
    handX,
    handY,
    handZ: (0.362 + 0.07 * load + 0.032 * block) * (1 - reach),
    pitch,
    shieldX,
    shieldY,
    shieldZ,
    yaw,
    lean: -0.115 - 0.209 * drive + 0.163 * load + 0.233 * recoil - 0.095 * block,
    twist: -0.49 - 0.27 * load + 0.68 * drive - 0.19 * block + 0.39 * riposte,
  };
}
export type Pose = ReturnType<typeof sample>;

// The grip follows the fighter's stature until the blade approaches the common contact plane.
export function gripHeight(p: Pose, height: number) {
  return p.handY * (height + (1 - height) * Math.max(p.reach, p.block));
}
