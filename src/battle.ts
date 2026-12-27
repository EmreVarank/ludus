import type { Scene, Pose, TurnEffect } from './model';
import { fallbackEvents } from './arena/fallback';
import { startLive, liveTurn } from './arena/live';
import { exchange } from './arena/exchange';
import { playerOutfit, rivalOutfit } from './appearance';
import { soundBlow, soundLead } from './music/player';
import { blowOf, kitOf } from './sound/blows';
import { art } from './art';
import { s, rival, maxHp } from './rules';
import { spriteBox, $, world, finishBattle } from './game';

const artCache: Record<string, HTMLImageElement> = {};
if (typeof Image !== 'undefined') {
  for (const key of ['skins', 'fighters', 'items', 'relics'] as const) {
    const im = (artCache[key] = new Image());
    im.src = art[key];
    im.decode?.().catch(() => {});
  }
}
const ease = (x: number) => {
  x = Math.max(0, Math.min(1, x));
  return x * x * (3 - 2 * x);
};
const betweenTime = (v: number, a: number, b: number) => ease((v - a) / (b - a));
const TAU = Math.PI * 2;
const headBoxes = [
  [182, 13, 292, 116],
  [574, 0, 714, 116],
  [1004, 0, 1146, 116],
  [184, 424, 311, 533],
  [566, 416, 742, 545],
  [1033, 423, 1150, 514],
  [62, 822, 297, 940],
  [566, 822, 703, 934],
  [965, 804, 1144, 946],
  [158, 4, 283, 100],
  [505, 0, 691, 98],
  [935, 4, 1102, 105],
  [185, 420, 274, 514],
  [548, 400, 696, 515],
  [995, 406, 1115, 515],
  [145, 828, 280, 930],
  [532, 815, 697, 933],
  [975, 814, 1115, 934],
];
const heroIndex = () => (s.look === 0 ? 0 : 6 + s.look * 3) + Math.min(s.hair, 2);
const robes = [
  '#c3291c',
  '#c3291c',
  '#c3291c',
  '#739636',
  '#8e4b2c',
  '#194db6',
  '#c1262d',
  '#653188',
  '#ad1816',
  '#0d898c',
  '#0d898c',
  '#0d898c',
  '#244caf',
  '#244caf',
  '#244caf',
  '#662c86',
  '#662c86',
  '#662c86',
];
const swordBoxes = [
  [48, 32, 292, 293],
  [367, 34, 277, 292],
  [665, 25, 298, 301],
  [980, 13, 300, 313],
  [1294, 0, 325, 326],
];
const plateBoxes = [
  [60, 343, 225, 285],
  [323, 338, 296, 288],
  [645, 344, 321, 284],
  [966, 345, 311, 281],
  [1277, 339, 342, 294],
];
function cut(
  c: CanvasRenderingContext2D,
  im: string,
  src: number[],
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const a = artCache[im];
  if (!a || !a.width) return;
  c.drawImage(a, src[0], src[1], src[2], src[3], x, y, w, h);
}
function heroOnRoad(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  d: number,
  pace: number,
  walking: boolean,
  time: number,
) {
  const id = heroIndex(),
    a = artCache[id < 9 ? 'fighters' : 'skins'];
  if (!a?.width) return;
  const [l, top, r, base] = spriteBox(Math.min(s.hair, 2), s.look),
    h = (y + 245) * 0.121,
    w = (h * (r - l)) / (base - top);
  c.save();
  c.translate(x, y);
  c.scale(d, 1);
  c.fillStyle = '#35180770';
  c.beginPath();
  c.ellipse(0, -1, w * 0.44, 6, 0, 0, TAU);
  c.fill();
  c.strokeStyle = '#ffe599cc';
  c.lineWidth = 2;
  c.beginPath();
  c.ellipse(0, -2, w * 0.52, h * 0.084, 0, 0, TAU);
  c.stroke();
  const bounce = walking ? Math.abs(Math.sin(pace)) * h * 0.064 : Math.sin(time * 3) * 1.1;
  if (!walking) c.drawImage(a, l, top, r - l, base - top, -w * 0.5, -h - bounce, w, h);
  else {
    const skin = s.look === 2 ? '#955033' : '#d38646';
    c.lineCap = 'round';
    for (const side of [-1, 1]) {
      const stride = Math.sin(pace) * side,
        up = Math.max(0, Math.cos(pace) * side);
      const knee = (0.12 + stride * 0.18) * w,
        ky = -h * (0.18 + up * 0.1) - bounce * 0.5;
      const foot = stride * w * 0.27,
        fy = -4 - h * up * 0.16;
      const stroke = (color: string, size: number, x1: number, y1: number, x2: number, y2: number) => {
        c.lineWidth = size;
        c.strokeStyle = color;
        c.beginPath();
        c.moveTo(x1, y1);
        c.lineTo(x2, y2);
        c.stroke();
      };
      stroke('#411e10', h * 0.15, side * 6, -h * 0.34 - bounce, knee, ky);
      stroke(skin, h * 0.115, side * 6, -h * 0.34 - bounce, knee, ky);
      stroke('#422419', h * 0.105, knee, ky, foot, fy);
      stroke('#c07a2f', h * 0.064, knee, ky, foot, fy);
      stroke('#4c2010', h * 0.081, foot, fy, foot + h * 0.094, fy);
    }
    c.drawImage(a, l, top, r - l, (base - top) * 0.694, -w * 0.5, -h - bounce, w, h * 0.694);
  }
  c.restore();
  c.save();
  c.translate(x, y - h - 13 - bounce);
  c.font = 'bold 19px Georgia';
  c.textAlign = 'center';
  c.lineJoin = 'round';
  c.lineWidth = 5;
  c.strokeStyle = '#2c1209';
  c.strokeText(s.name, 0, 0);
  c.fillStyle = '#ffe7a0';
  c.fillText(s.name, 0, 0);
  c.restore();
}
function actorRig(c: CanvasRenderingContext2D, id: number, p: Pose, npc: boolean, split = false) {
  const robe = robes[id],
    dark = id === 5 || (id >= 12 && id <= 14);
  const skin = dark ? '#a6542a' : '#dc8241',
    shine = dark ? '#d3945a' : '#ffce89',
    shade = dark ? '#492019' : '#773620',
    ink = '#321609';
  const plate = npc ? [0, 0, 0, 0, 1, 3, 1, 2, 4][id] : s.gear[1],
    weapon = npc ? [0, 0, 0, 0, 1, 1, 2, 2, 4][id] : s.gear[0];
  const gauntlet = npc ? +(id >= 5) : s.gear[3],
    boot = npc ? +(id >= 5) : s.gear[4],
    gilt = plate === 4 || id === 6 || id === 8 || gauntlet === 2;
  const metal = gilt ? '#dfa531' : '#ab7546',
    rim = gilt ? '#fff0aa' : '#ffe2a0';
  const step = p.step || 0,
    guard = p.guard || 0,
    w = p.swing || 0,
    prep = p.prep || 0,
    hurt = p.hurt || 0,
    breath = p.breath || 0;
  const hipX = step * 19 + 22 * w - 12 * prep,
    hipY = -157 + 14 * prep + 10 * guard + hurt * 12 + breath * 1.4;
  function ellipse(
    x: number,
    y: number,
    rx: number,
    ry: number,
    col: string | CanvasGradient,
    line = 0,
    edge = ink,
  ) {
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, TAU);
    c.fill();
    if (line) {
      c.lineWidth = line;
      c.strokeStyle = edge;
      c.stroke();
    }
  }
  function gradient(x: number, y: number, xx: number, yy: number, ...cols: string[]) {
    let g = c.createLinearGradient(x, y, xx, yy);
    cols.forEach((col, i) => g.addColorStop(i / (cols.length - 1), col));
    return g;
  }
  function poly(col: string | CanvasGradient, line: number, ...xy: number[]) {
    c.beginPath();
    c.moveTo(xy[0], xy[1]);
    for (let i = 2; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1]);
    c.closePath();
    c.fillStyle = col;
    c.fill();
    if (line) {
      c.lineWidth = line;
      c.strokeStyle = ink;
      c.stroke();
    }
  }
  function line(col: string | CanvasGradient, width: number, x: number, y: number, X: number, Y: number) {
    c.strokeStyle = col;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(X, Y);
    c.stroke();
  }
  function bone(x: number, y: number, X: number, Y: number, r: number, R: number, cover: number) {
    const len = Math.hypot(X - x, Y - y);
    c.save();
    c.translate(x, y);
    c.rotate(Math.atan2(Y - y, X - x));
    const fill = gradient(0, -r, 0, r, shade, shine, skin, skin, shade);
    line(ink, 2 * R + 5, 0, 0, len, 0);
    line(fill, 2 * R, 0, 0, len, 0);
    c.beginPath();
    c.moveTo(-r * 0.4, -r * 0.65);
    c.bezierCurveTo(len * 0.29, -r * 1.29, len * 0.59, -r, len, -R * 0.85);
    c.lineTo(len, R * 0.88);
    c.bezierCurveTo(len * 0.58, r * 1.1, len * 0.32, r * 1.29, -r * 0.33, r * 0.66);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    line('#fff1ae65', 3, len * 0.22, -r * 0.68, len * 0.57, -r * 0.62);
    if (cover) {
      let edge = cover === 2 ? '#fcbe58' : '#7b4223';
      poly(
        gradient(0, -r, 0, r, '#46200e', edge, cover === 2 ? '#fff39c' : '#b97d43', edge, '#3c1b11'),
        3,
        len * 0.19,
        -r * 1.04,
        len * 0.91,
        -R * 1.14,
        len * 0.93,
        R * 1.07,
        len * 0.21,
        r,
      );
      for (let u of [0.24, 0.84]) {
        let R2 = r * (1 - u) + u * R;
        line(ink, 6, len * u, -R2, len * u, R2);
        line(metal, 4, len * u, -R2, len * u, R2);
        line(rim, 2, len * u, -R2 * 0.75, len * u, -R2 * 0.1);
      }
      for (let i = 0; i < 3; i++) ellipse(len * (0.37 + i * 0.17), -1, 2.5, 2.5, rim, 1);
    }
    c.restore();
  }
  c.save();
  c.lineJoin = c.lineCap = 'round';
  const walk = p.walk || 0;
  for (const d of [1, -1]) {
    let toe = d * 105 + step * (d === 1 ? 29 : -12) - 14 * w,
      ty = -16 - 24 * Math.max(0, d * walk);
    let x = hipX + d * 33,
      y = hipY + 12;
    const len = Math.hypot(toe - x, ty - y),
      bend = Math.sqrt(Math.max(0, 101 * 101 - (len * len) / 4));
    let kx = (x + toe) / 2 + (d * bend * (ty - y)) / len,
      ky = (y + ty) / 2 - (d * bend * (toe - x)) / len;
    bone(x, y, kx, ky, 38, 24, 0);
    bone(kx, ky, toe, ty, 29, 16, boot === 2 ? 2 : 1);
    ellipse(
      kx,
      ky,
      24,
      21,
      gradient(kx - 10, ky - 21, kx + 12, ky + 21, shine, boot ? metal : skin, shade),
      2,
    );
    poly(
      gradient(0, ty - 5, 0, ty + 16, metal, shade, ink),
      3,
      toe - 18,
      ty - 5,
      toe + 15,
      ty - 8,
      toe + 43,
      ty + 4,
      toe + 44,
      ty + 14,
      toe - 21,
      ty + 14,
    );
    line(rim, 2, toe - 16, ty + 10, toe + 40, ty + 10);
    line(metal, 5, toe + 12, ty - 1, toe + 6, ty + 8);
  }
  c.translate(hipX, hipY);
  c.rotate(0.06 + 0.19 * w - 0.14 * prep - 0.31 * hurt + 0.07 * guard);
  const wind = p.wind || 0;
  poly(
    gradient(-120, -90, 20, -40, robe, '#2a1218', robe),
    3,
    -38,
    -139,
    -125,
    -98,
    -159 - 24 * wind,
    -30 - 42 * w,
    -136 - 12 * wind,
    -35 - 43 * w,
    -162 - 21 * wind,
    9 - 43 * w,
    -68,
    -13,
    -27,
    -33,
  );
  const sx = 123 + guard * 27 - w * 45 - 42 * hurt,
    sy = -38 - 58 * guard - 16 * prep + 24 * hurt;
  bone(37, -105, sx, sy, 30, 19, 1);
  poly(
    gradient(-60, -85, 65, -80, shade, skin, shine, skin, shade),
    4,
    -63,
    -123,
    -24,
    -150,
    35,
    -142,
    72,
    -113,
    65,
    -75,
    43,
    -15,
    53,
    6,
    -59,
    6,
    -49,
    -46,
    -75,
    -98,
  );
  for (let side of [-1, 1]) {
    ellipse(9 + side * 28, -95, 31, 21, gradient(0, -119, 0, -74, shine, skin, shade), 1.5);
    for (let i = 0; i < 3; i++)
      ellipse(9 + side * 15, -65 + i * 16, 15, 8, gradient(0, -73 + i * 16, 0, -56 + i * 16, skin, shade));
  }
  for (let j = -3; j <= 3; j++) {
    let u = j * 17,
      v = j * 26 - 13 * w,
      z = 69 - 3 * j * j;
    poly(
      gradient(u, -5, v, z, ink, robe, robe, '#491414'),
      2,
      u - 12,
      -6,
      u + 9,
      -6,
      v + 11,
      z - 4,
      v,
      z + 2,
      v - 13,
      z - 2,
    );
    ellipse(v, z - 10, 3, 3, rim);
  }
  const armorLook = !plate && [6, 9, 10, 11, 15, 16, 17].includes(id) ? 1 : plate;
  cut(c, 'items', plateBoxes[armorLook], -80, -157, 163, 172);
  line(ink, 17, -51, -4, 50, -4);
  line('#8f562c', 10, -51, -4, 50, -4);
  ellipse(5, -5, 19, 18, metal, 3);
  ellipse(5, -5, 13, 13, ink, 2);
  ellipse(5, -5, 9, 9, rim);
  bone(11, -146, 16, -174, 26, 24, 0);
  const [x0, y0, x1, y1] = headBoxes[id],
    h = id === 8 ? 145 : id === 6 ? 112 : id === 4 ? 124 : 111,
    width = (h * (x1 - x0)) / (y1 - y0);
  c.save();
  c.translate(14, -142);
  c.rotate(0.045 * breath - 0.13 * w - 0.14 * hurt);
  const center = [
    0.45, 0.56, 0.46, 0.5, 0.54, 0.55, 0.72, 0.5, 0.59, 0.5, 0.61, 0.57, 0.5, 0.64, 0.51, 0.55, 0.58, 0.51,
  ][id];
  // Keep the base of each portrait tucked inside the collar.
  const back = -width * center,
    front = width + back;
  c.beginPath();
  c.moveTo(back, -h);
  c.lineTo(front, -h);
  c.lineTo(front, -h * 0.24);
  c.lineTo(33, 10);
  c.lineTo(-33, 10);
  c.lineTo(back, id === 6 ? 9 : -h * 0.32);
  c.closePath();
  c.clip();
  cut(c, id < 9 ? 'fighters' : 'skins', [x0, y0, x1 - x0, y1 - y0], -width * center, -h + 10, width, h);
  c.restore();
  line(ink, 28, -40, -144, 39, -128);
  line(robe, 23, -40, -144, 39, -128);
  c.save();
  c.translate(sx, sy);
  c.rotate(-0.23 + guard * 0.22);
  const shield = npc ? Number(id === 6 || id === 8) + 1 : s.gear[5];
  if (split) {
    // The broken shield is gone.
  } else if (shield) {
    cut(c, 'relics', [1331, (shield - 1) * 444, 441, 442], -69, -94, 138, 188);
  } else {
    ellipse(0, 0, 63, 95, gradient(-43, -89, 39, 70, rim, metal, '#713517'), 4);
    ellipse(0, 0, 54, 85, gradient(-21, -78, 24, 65, robe, robe, '#271318'), 3);
    for (let a = 0; a < TAU; a += TAU / 14) ellipse(58 * Math.cos(a), 90 * Math.sin(a), 2.3, 3, sunGold);
    for (let j of [-1, 1])
      for (let i = -3; i <= 3; i++) {
        c.save();
        c.translate(j * (41 - i * i * 2), i * 16);
        c.rotate(j * 0.56 - i * 0.1);
        ellipse(0, 0, 4, 11, rim, 1);
        c.restore();
      }
    ellipse(6, 0, 23, 30, gradient(0, -30, 0, 22, rim, metal, shade), 3);
    ellipse(7, -3, 14, 21, gradient(0, -22, 0, 15, sunGold, metal, shade), 2);
  }
  c.restore();
  const pierce = p.pierce || 0;
  const hx = -94 + 202 * w + 42 * guard + prep * (p.heavy ? 59 : -30) + p.casting * 122 + 12 * pierce;
  const hy =
    -15 -
    62 * w -
    40 * guard -
    prep * (p.heavy ? 190 : 20) -
    p.casting * 132 -
    29 * pierce -
    (p.heavy ? 18 : 0) * w;
  const ax = -54,
    ay = -112,
    l = Math.max(1, Math.hypot(hx - ax, hy - ay)),
    bend = Math.sqrt(Math.max(0, 94 * 94 - l * l * 0.25));
  const ex = (hx + ax) * 0.5 - ((hy - ay) * bend) / l - 66 * prep * (p.heavy ? 1 : 0),
    ey = (hy + ay) * 0.5 + ((hx - ax) * bend) / l + 25;
  bone(ax, ay, ex, ey, 32, 24, 0);
  bone(ex, ey, hx, hy, 28, 17, gauntlet === 2 ? 2 : 1);
  ellipse(ax, ay, 37, 27, gradient(ax - 6, ay - 28, ax, ay + 23, rim, metal, shade), 3);
  line(sunGold, 4, ax - 28, ay + 11, ax + 23, ay + 13);
  const angle =
    -0.26 +
    breath * 0.044 +
    prep * (p.heavy ? -2.12 : -0.3) +
    w * (p.heavy ? 0.18 : 0.05) -
    guard * 0.56 -
    pierce * 0.06;
  c.save();
  c.translate(hx, hy);
  c.rotate(angle);
  if (id === 4 && npc) {
    line(ink, 22, -39, 0, 170, 0);
    line('#9b5f2f', 15, -39, 0, 170, 0);
    poly(
      gradient(124, -59, 165, 66, '#fef3d9', '#7f7c80', '#faf7f4'),
      4,
      132,
      -50,
      180,
      -69,
      165,
      -8,
      195,
      59,
      115,
      60,
      139,
      12,
    );
  } else if (id === 6 && npc) {
    line(ink, 13, -57, 0, 215, 0);
    line('#814827', 8, -57, 0, 215, 0);
    poly('#c6ccd6', 3, 171, -14, 244, 0, 171, 14);
  } else {
    c.rotate(Math.PI / 4);
    cut(c, 'items', swordBoxes[weapon], -19, -146, 165, 165);
  }
  c.restore();
  ellipse(hx, hy, 25, 21, gradient(hx, hy - 24, hx, hy + 17, shine, skin, shade), 3);
  for (let j = -2; j < 2; j++)
    ellipse(
      hx + 4 + j * 10,
      hy + 4,
      5.6,
      12 - Math.abs(j),
      gradient(hx, hy - 9, hx, hy + 17, shine, skin, shade),
      1.7,
    );
  c.restore();
}
const sunGold = '#ffe99a';
let fightScene: Scene;
function startBattle() {
  const el = $('battlefx');
  if (!el?.getContext) return;
  const c = el.getContext('2d');
  if (!c) return;
  const r = rival();
  const scene: Scene = (fightScene = {
    el,
    c,
    enemy: 3 + r.i,
    hero: heroIndex(),
    hp: [s.hp, s.fight.hp],
    caps: [maxHp(), r.hp],
    bars: world.querySelectorAll('.duelHUD .bar'),
    actions: world.querySelector('.actions'),
    tip: world.querySelector('.tip'),
    calm: s.calm || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    kits: [playerOutfit(s), rivalOutfit(r.i)].map(kitOf),
  });
  scene.split = (s.fight.cracks ?? 0) >= 2;
  const resize = () => {
    const { width: w, height: h, top } = el.getBoundingClientRect(),
      d = Math.min(2, globalThis.devicePixelRatio || 1);
    if (!w || !h) return;
    if (el.width !== Math.round(w * d)) el.width = Math.round(w * d);
    if (el.height !== Math.round(h * d)) el.height = Math.round(h * d);
    c.setTransform(d, 0, 0, d, 0, 0);
    const floor = Math.min(0.79 * h, scene.actions.getBoundingClientRect().top - top - 9);
    const space = floor - scene.tip.getBoundingClientRect().bottom + top;
    Object.assign(scene, {
      w,
      h,
      floor,
      size: Math.min(w * 0.43, h * 0.43, Math.max(h * 0.28, space * 0.91)),
    });
  };
  resize();
  if (typeof ResizeObserver !== 'undefined') {
    const ob = (scene.ob = new ResizeObserver(() => {
      if (el.isConnected) {
        resize();
        if (scene.calm && !el.parentElement?.querySelector('.combatants')) drawBattle(scene, 0);
      }
    }));
    ob.observe(el);
    ob.observe(scene.actions);
  }
  if (startLive(scene, () => completeTurn(scene), startCanvas)) return;
  function loop(now: number) {
    if (fightScene !== scene || !el.isConnected) {
      scene.ob?.disconnect();
      return;
    }
    const turn = scene.turn;
    if (turn && now - turn.start >= turn.duration * 1000) {
      completeTurn(scene);
      if (fightScene !== scene) return;
    }
    if (scene.w && (!scene.tick || now - scene.tick >= 12 || turn)) {
      drawBattle(scene, scene.calm ? 0 : now);
      scene.tick = now;
    }
    if (!scene.calm) requestAnimationFrame(loop);
  }
  function startCanvas() {
    if (fightScene !== scene || !el.isConnected) return;
    resize();
    loop(performance.now());
    if (scene.calm)
      for (const im of Object.values(artCache))
        if (!im.width) im.addEventListener('load', () => loop(0), { once: true });
  }
  startCanvas();
}
function completeTurn(scene: Scene) {
  if (scene !== fightScene) return;
  scene.turn = undefined;
  if (s.result || !s.fight) {
    scene.ob?.disconnect();
    fightScene = null;
  } else {
    scene.split = (s.fight.cracks ?? 0) >= 2;
    // Calm mode and suspended tabs can skip the frame that moved a bar.
    const hp = [s.hp, s.fight.hp];
    hp.forEach((value, i) => {
      if (scene.hp[i] === value) return;
      scene.hp[i] = value;
      const bar = scene.bars[i], cap = scene.caps[i];
      bar.querySelector('div').style.width = (100 * value) / cap + '%';
      bar.querySelector('b').textContent = value + ' / ' + cap;
      bar.setAttribute('aria-label', 'Can ' + value + ' / ' + cap);
    });
  }
  finishBattle();
}
function playTurn(i: number, plan: string, fx: TurnEffect) {
  const scene = fightScene;
  if (scene?.calm) {
    // Without the animation the blows still sound in order.
    const { beats } = exchange(i, plan, fx, !!s.result?.win);
    for (const b of beats) soundBlow(b, scene.kits, b.at - beats[0].at);
  }
  if (liveTurn(scene, i, plan, fx)) return;
  if (!scene?.el.isConnected || scene.calm) {
    setTimeout(() => scene ? completeTurn(scene) : finishBattle(), 100);
    return;
  }
  world.classList.add('busy');
  const events = fallbackEvents(i, plan, fx, !!s.result?.win);
  scene.turn = {
    start: performance.now(),
    events,
    i,
    plan,
    duration: (events.at(-1)?.t ?? 0.23) + (s.result ? 0.73 : 0.44),
  };
}
function drawBattle(scene: Scene, now: number) {
  const { w, h, c, floor, size, turn } = scene,
    unit = size / 400;
  const time = turn ? (now - turn.start) / 1000 : -2;
  const events = turn?.events || [];
  const gap = Math.min(w * 0.54, size * 1.47);
  const pose: Pose[] = [0, 1].map((side) => ({
    casting: 0,
    step: 0,
    swing: 0,
    walk: 0,
    hurt: 0,
    guard: 0,
    prep: 0,
    wind: Math.sin(now * 0.004 + side) * 0.28,
    breath: Math.sin(now * 0.0037 + side * 2),
    advance: 0,
  }));
  let top = 0,
    shock = 0;
  const pulse = (dt: number, a: number, b: number, end: number, out: number) =>
    betweenTime(dt, a, b) * (1 - betweenTime(dt, end, out));
  if (turn?.plan === 'g') {
    const blow = events.find(e => e.kind !== 'heal');
    // The arm gives way just before the heavy blow reaches the torso.
    pose[1].guard = blow && !blow.guard
      ? pulse(time, 0, 0.16, blow.t - 0.13, blow.t)
      : pulse(time, 0, 0.16, 0.22, 0.57);
  }
  if (turn?.i === 2) {
    const incoming = events[0];
    pose[0].guard = incoming && !incoming.guard
      ? pulse(time, 0, 0.1, 0.13, incoming.t - 0.04)
      : pulse(time, 0, 0.15, 0.27, 0.52);
  }
  for (const e of events) {
    const dt = time - e.t,
      att = pose[e.side],
      def = pose[1 - e.side],
      hard = e.kind === 'heavy';
    const lead = soundLead();
    if (dt + lead >= 0 && !e.heard) {
      e.heard = true;
      soundBlow(blowOf(e), scene.kits, -dt - lead);
    }
    if (dt >= 0 && !e.done) {
      e.done = true;
      const idx = e.kind === 'heal' ? 0 : 1 - e.side;
      const val = (scene.hp[idx] += e.amount * (e.kind === 'heal' ? 1 : -1)),
        cap = scene.caps[idx],
        bar = scene.bars[idx];
      bar.querySelector('div').style.width = (100 * val) / cap + '%';
      bar.querySelector('b').textContent = val + ' / ' + cap;
      bar.setAttribute('aria-label', 'Can ' + val + ' / ' + cap);
    }
    if (e.kind === 'heal') {
      att.casting = pulse(dt, -0.26, -0.04, 0.02, 0.26);
      continue;
    }
    if (e.kind === 'magic') att.casting = Math.max(att.casting, pulse(dt, -0.48, -0.24, 0.01, 0.22));
    else {
      if (dt > -(hard ? 0.44 : 0.28) && dt < 0.36) {
        top = e.side;
        att.heavy = hard;
        att.prep = pulse(dt, hard ? -0.44 : -0.28, hard ? -0.19 : -0.13, hard ? -0.17 : -0.11, 0.002);
        att.swing = pulse(dt, hard ? -0.16 : -0.13, -0.008, 0.054, 0.273);
        att.step = pulse(dt, hard ? -0.27 : -0.22, -0.015, 0.069, 0.36);
        const reach = e.side && scene.enemy === 6 ? 51 : 0;
        att.advance = att.step * (gap - unit * ((e.guard ? 525 : 432) + reach)) - 21 * unit * att.prep;
        att.walk = Math.sin(att.step * Math.PI) * (dt > 0.06 ? -1 : 1);
        att.wind += att.step;
        if (e.kind === 'pierce') att.pierce = att.swing;
      }
    }
    if (e.guard) def.guard = Math.max(def.guard, pulse(dt, -0.25, -0.065, 0.105, 0.31));
    const impact = pulse(dt, -0.003, 0.056, 0.096, 0.32);
    def.hurt = impact * (e.guard ? 0.36 : hard ? 1 : 0.72);
    def.advance -= unit * impact * (e.guard ? 15 : hard ? 60 : 40);
    if (dt >= 0 && dt < 0.18) shock = (1 - dt / 0.18) ** 2 * (hard || e.critical ? 9 : 3);
  }
  c.clearRect(0, 0, w, h);
  c.save();
  c.translate(unit * shock * Math.sin(time * 128), unit * shock * Math.cos(time * 83));
  const base = (side: number) => w * 0.5 + (side ? 1 : -1) * gap * 0.5;
  const dir = (side: number) => (side ? -1 : 1);
  const xx = (side: number) => base(side) + dir(side) * pose[side].advance;
  function orb(x: number, y: number, r: number, rgb: string, a: number) {
    c.save();
    c.globalAlpha = a;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, '#fffde3');
    g.addColorStop(0.23, rgb);
    g.addColorStop(1, rgb + '00');
    c.fillStyle = g;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
    c.restore();
  }
  for (let side of [0, 1]) {
    c.save();
    c.translate(xx(side), floor);
    c.scale(unit, unit * 0.14);
    const g = c.createRadialGradient(0, 0, 1, 0, 0, 184);
    g.addColorStop(0, '#341804ac');
    g.addColorStop(0.64, '#47210e77');
    g.addColorStop(1, '#47210e00');
    c.fillStyle = g;
    c.fillRect(-185, -185, 370, 370);
    c.restore();
  }
  for (let side of [1 - top, top]) {
    let p = pose[side];
    c.save();
    c.translate(xx(side), floor);
    c.scale(dir(side) * unit, unit);
    if (scene.hp[side] <= 0) {
      const t = betweenTime(time, events.at(-1).t + 0.08, events.at(-1).t + 0.54);
      c.translate(-t * 47, -t * 24);
      c.rotate(-1.29 * t);
      c.globalAlpha = 1 - t * 0.38;
    }
    if (p.step > 0) {
      for (let j = 0; j < 13; j++) {
        c.fillStyle = '#ffdda0';
        c.globalAlpha = 0.54 * Math.sin(Math.PI * p.step);
        c.beginPath();
        c.arc(-99 - ((j * 23) % 140) * p.step, -9 - ((j * 17) % 57) * p.step, 3 + (j % 6), 0, TAU);
        c.fill();
      }
      c.globalAlpha = 1;
    }
    actorRig(c, side ? scene.enemy : scene.hero, p, !!side, !!side && scene.split);
    c.restore();
  }

  for (const e of events) {
    const dt = time - e.t,
      d = dir(e.side),
      heal = e.kind === 'heal',
      magic = e.kind === 'magic',
      hard = e.kind === 'heavy',
      target = heal ? 0 : 1 - e.side;
    const x = base(target) - d * unit * (e.guard ? 183 : 105),
      y = floor - unit * (e.guard ? 225 : 185);
    const tint = heal ? '#72f295' : magic ? '#7fecff' : e.guard ? '#caeaff' : '#ffbc46';
    if (magic && dt > -0.42 && dt < 0) {
      for (let j = 7; j >= 0; j--) {
        const q = betweenTime(dt - 0.009 * j, -0.32, 0);
        orb(
          (base(0) + 89 * unit) * (1 - q) + x * q,
          (floor - unit * 310) * (1 - q) + y * q - Math.sin(q * Math.PI) * size * 0.21,
          unit * (57 - j * 6),
          tint,
          (1 - j / 9) * betweenTime(dt, -0.42, -0.24),
        );
      }
    }
    if (!heal && !magic && dt > -0.12 && dt < 0.1) {
      const a = betweenTime(dt, -0.12, 0.035);
      c.save();
      c.translate(x, y);
      c.scale(unit * d, unit);
      c.globalAlpha = Math.sin(Math.PI * betweenTime(dt, -0.12, 0.1));
      c.fillStyle = e.critical ? '#ffdb66c9' : '#fff6dca3';
      c.beginPath();
      if (hard) {
        c.moveTo(-202, -240);
        c.quadraticCurveTo(-24, -223, 6, 50 * a);
        c.quadraticCurveTo(-47, -205, -202, -240);
      } else {
        c.moveTo(-259, -57);
        c.lineTo(-15 + 49 * a, -18);
        c.lineTo(-185, -15);
        c.lineTo(-41, -23);
      }
      c.fill();
      c.restore();
    }
    if (dt < 0 || dt > 0.52) continue;
    if (heal) {
      for (let j = 0; j < 14; j++) {
        const q = (dt * 1.6 + j / 14) % 1;
        orb(
          base(0) + Math.sin(1.9 * j + dt * 7) * size * 0.33,
          floor - size * q,
          unit * 15,
          tint,
          Math.sin(q * Math.PI) * (1 - dt / 0.52),
        );
      }
    } else if (dt < 0.31) {
      const f = dt / 0.31;
      orb(x, y, unit * (hard || e.critical ? 132 : 90) * (1 - f * 0.55), tint, (1 - f) ** 2);
      c.save();
      c.translate(x, y);
      c.scale(unit, unit);
      c.lineCap = 'round';
      for (let j = 0; j < (hard || magic ? 22 : 13); j++) {
        const a = j * 2.399,
          travel = 14 + (1 - (1 - f) ** 2) * (50 + ((j * 43) % 127)),
          l = travel - 32 * (1 - f),
          dy = 72 * f * f;
        c.globalAlpha = 1 - f;
        c.lineWidth = 2 + (j % 5);
        c.strokeStyle = j % 3 ? tint : '#fffdf2';
        c.beginPath();
        c.moveTo(l * Math.cos(a), l * Math.sin(a) + dy);
        c.lineTo(travel * Math.cos(a), travel * Math.sin(a) + dy);
        c.stroke();
      }
      c.restore();
    }
    if (heal && !e.amount) continue;
    const label = e.amount
      ? (e.critical ? 'Kritik  ' : '') + (heal ? '+' : '−') + e.amount
      : e.guard
        ? 'Blok'
        : '';
    c.save();
    c.textAlign = 'center';
    c.lineJoin = 'round';
    c.globalAlpha = 1 - betweenTime(dt, 0.33, 0.52);
    c.font =
      'bold ' +
      Math.max(
        19,
        size * (e.critical ? 0.16 : 0.13) * (1 + 0.19 * Math.sin(Math.PI * betweenTime(dt, 0, 0.19))),
      ) +
      'px Georgia';
    c.strokeStyle = '#34130a';
    c.lineWidth = 5;
    c.fillStyle = heal || magic || e.guard ? tint : e.critical ? '#ffde5f' : '#fff6dc';
    let tx = base(target),
      ty = floor - size * (0.91 + 0.26 * betweenTime(dt, 0, 0.52));
    c.strokeText(label, tx, ty);
    c.fillText(label, tx, ty);
    c.restore();
  }
  c.restore();
}

export { heroOnRoad, ease, artCache, startBattle, playTurn };
