// The city square as data, in the painting's 1586 x 992 space. No DOM and no GPU here,
// so the placement, timing and colour decisions can be tested on their own.
export type Area = number[][];
export const extent = [1586, 992];

const oval = (x: number, y: number, rx: number, ry: number, steps = 32): Area =>
  Array.from({ length: steps }, (_, i) => {
    const a = (i * 2 * Math.PI) / steps;
    return [x + rx * Math.cos(a), y + ry * Math.sin(a)];
  });

export const zones = {
  // Paving that receives people's shadows. The holes are painted over it afterwards.
  ground: [
    [
      [470, 508], [580, 478], [690, 464], [895, 464], [1050, 480], [1060, 505], [1088, 520],
      [1082, 645], [1018, 648], [985, 622], [900, 660], [880, 700], [812, 735], [815, 780],
      [850, 820], [850, 885], [862, 905], [1195, 962], [1240, 940], [1250, 992], [400, 992],
      [330, 940], [560, 915], [708, 880], [708, 690], [520, 652], [508, 640], [470, 640], [478, 540],
    ],
    [[145, 700], [300, 676], [508, 640], [520, 652], [430, 662], [290, 690], [240, 712], [160, 745]],
    [
      [1018, 648], [1082, 645], [1160, 672], [1380, 692], [1586, 665], [1586, 705], [1400, 765],
      [1300, 700], [1240, 684], [1030, 655],
    ],
    [[735, 320], [862, 320], [890, 466], [702, 466]],
  ] as Area[],
  raised: [oval(795, 556, 158, 58)] as Area[],
  // The shader also asks for a blue pixel, so columns, boats and stone stay still.
  water: [
    oval(795, 548, 97, 19),
    [[732, 430], [858, 430], [858, 552], [732, 552]],
    [[160, 372], [520, 372], [512, 408], [165, 414]],
    [[1290, 182], [1586, 182], [1586, 262], [1460, 256], [1290, 236]],
  ] as Area[],
};

// Stone edges where dirt collects: kerbs, plinths and the sides of the stairs.
const edges: Area[] = [
  oval(795, 566, 163, 50, 40).filter((p) => p[1] > 560),
  [[340, 944], [470, 930], [600, 908], [706, 886]],
  [[862, 908], [1000, 932], [1195, 964], [1240, 944]],
  [[150, 702], [300, 680], [470, 649], [506, 641]],
  [[165, 748], [238, 716]],
  [[1090, 660], [1160, 675], [1290, 690], [1400, 692], [1560, 674]],
  [[700, 466], [735, 330]],
  [[890, 466], [860, 330]],
  [[545, 462], [585, 457], [640, 468], [694, 467]],
  [[898, 467], [960, 474], [1020, 478], [1056, 466]],
  [[478, 497], [530, 487], [575, 473]],
  [[1052, 502], [1110, 510]],
];
// Walking ring and entrances from plaza.ts, and the two lanes in life.ts.
const ring = [
  [497, 564], [552, 511], [675, 478], [790, 465], [905, 478], [1020, 510],
  [1060, 579], [1018, 620], [923, 648], [792, 666], [650, 646], [529, 615],
];
export const doors = [
  [792, 447], [512, 490], [1030, 469], [510, 610], [670, 660], [1050, 607], [907, 673], [941, 632], [790, 693],
];

export function inside(area: Area, x: number, y: number) {
  let hit = false;
  for (let i = 0, j = area.length - 1; i < area.length; j = i++) {
    const [ax, ay] = area[i],
      [bx, by] = area[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit;
  }
  return hit;
}
function reach(a: number[], b: number[], x: number, y: number) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1];
  const u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - a[0] - u * dx, y - a[1] - u * dy);
}
export function onPath(x: number, y: number) {
  if (ring.some((p, i) => reach(p, ring[(i + 1) % ring.length], x, y) < 9)) return true;
  if (doors.some((p) => Math.hypot(p[0] - x, p[1] - y) < 31)) return true;
  // Both lanes together form one oval band around the fountain.
  const a = Math.atan2((y - 552) / 98, (x - 792) / 250),
    lift = Math.max(0, -Math.sin(a)) ** 6 * 62;
  const r = Math.hypot((x - 792) / 250, (y - 552 + lift) / 98);
  return r > 0.8 && r < 1.2;
}

function dice(seed: number) {
  let a = (seed * 0x9e3779b1) | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export interface Clump {
  x: number;
  y: number;
  size: number;
  tone: number;
}
export function scatter(count: number, seed = 1): Clump[] {
  const next = dice(seed),
    result: Clump[] = [];
  const pieces = edges.flatMap((line) => line.slice(1).map((b, i) => [line[i], b]));
  const lengths = pieces.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]));
  const total = lengths.reduce((a, b) => a + b, 0);
  for (let tries = 0; result.length < count && tries < count * 60; tries++) {
    let u = next() * total,
      i = 0;
    while (i < pieces.length - 1 && u > lengths[i]) u -= lengths[i++];
    const [a, b] = pieces[i],
      k = Math.min(1, u / lengths[i]);
    const along = u + i * 71;
    const drop = (next() + next() - 1) * 4.5;
    // Patches, not an even border.
    const density = 0.5 + 0.5 * Math.sin(along * 0.061 + i * 2.4) * Math.sin(along * 0.023 + i);
    const roll = next(),
      grow = next(),
      tone = next();
    if (roll > density ** 2) continue;
    const x = a[0] + (b[0] - a[0]) * k + drop,
      y = a[1] + (b[1] - a[1]) * k + drop * 0.35;
    if (onPath(x, y) || zones.water.some((w) => inside(w, x, y))) continue;
    result.push({ x, y, size: (1.3 + 2.4 * grow * density) * (0.45 + y / 1250), tone });
  }
  return result;
}

// x, flame height, ground height, reach, strength. Lamps are lit at night only.
export const lamps = [
  [493, 463, 554, 95, 1], [617, 380, 472, 80, 0.9], [986, 379, 473, 80, 0.9], [1066, 446, 522, 90, 1],
  [1044, 576, 651, 100, 1], [679, 650, 700, 105, 1], [881, 761, 905, 120, 1], [540, 329, 387, 50, 0.6],
  [1078, 335, 389, 55, 0.6], [698, 410, 462, 60, 0.7], [901, 410, 462, 60, 0.7],
];
// Hearths and windows also glow in daylight and take over as the sun drops.
export const hearths = [
  [264, 575, 655, 120, 1], [1234, 490, 660, 70, 0.5], [1327, 590, 672, 110, 0.9], [1465, 590, 668, 110, 0.9],
  [672, 294, 330, 60, 0.6], [927, 294, 330, 60, 0.6], [800, 290, 325, 60, 0.6], [455, 750, 895, 110, 0.6],
  [1010, 765, 925, 110, 0.6],
];

export interface Palette {
  key: string;
  gain: number[];
  sun: number[];
  relief: number;
  lamp: number;
  shafts: number;
  bloom: number;
  saturation: number;
  key3: number[];
  ambient: number[];
  rim: number[];
}
const looks: Record<string, Palette> = {
  Sabah: {
    key: 'Sabah',
    gain: [1.03, 1, 0.95],
    sun: [0.78, -0.2],
    relief: 1,
    lamp: 0.12,
    shafts: 0.5,
    bloom: 0.2,
    saturation: 0.97,
    key3: [1.08, 0.98, 0.82],
    ambient: [0.9, 0.92, 1],
    rim: [0.75, 0.55, 0.28],
  },
  İkindi: {
    key: 'İkindi',
    gain: [1.12, 0.74, 0.48],
    sun: [1.3, -0.34],
    relief: 1.35,
    lamp: 0.5,
    shafts: 1,
    bloom: 0.42,
    saturation: 1.04,
    key3: [1.1, 0.8, 0.52],
    ambient: [0.84, 0.72, 0.78],
    rim: [1.25, 0.6, 0.2],
  },
  Gece: {
    key: 'Gece',
    gain: [0.95, 0.97, 1.08],
    sun: [0.35, -0.12],
    relief: 0.9,
    lamp: 1,
    shafts: 0,
    bloom: 0.6,
    saturation: 1,
    key3: [0.3, 0.38, 0.62],
    ambient: [0.42, 0.48, 0.72],
    rim: [0.24, 0.42, 0.8],
  },
};
export const palette = (time: string) => looks[time] ?? looks.Sabah;

export const flicker = (t: number, i: number, calm: boolean) =>
  calm ? 1 : 1 + 0.09 * Math.sin(t * 7.3 + i * 2.1) + 0.06 * Math.sin(t * 13.7 + i * 5.3) + 0.04 * Math.sin(t * 2.9 + i);

// Direction and strength of the flames around a pair of feet. Ground depth is foreshortened.
const depth = 2.5;
export function glowAt(x: number, y: number, look: Palette) {
  let dx = 0,
    dy = 0,
    power = 0;
  const lit = look.key === 'Gece' ? [...lamps, ...hearths] : hearths;
  for (const [lx, , ly, r, s] of lit) {
    const ax = x - lx,
      ay = (y - ly) * depth,
      d = Math.hypot(ax, ay) + 1;
    const w = s / (1 + (d / r) ** 2) ** 2;
    dx += (ax / d) * w;
    dy += (ay / d) * w;
    power += w;
  }
  power = Math.min(1, power) * look.lamp;
  const n = Math.hypot(dx, dy) + 0.05;
  const night = look.key === 'Gece' ? Math.min(1, power * 2.4) : 0;
  const cast = [(dx / n) * 0.95, (-dy / n / depth) * 0.95];
  return {
    power,
    dir: [-dx / n, -dy / n],
    shadow: night ? look.sun.map((v, i) => v + (cast[i] - v) * night) : look.sun,
  };
}
