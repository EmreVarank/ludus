import { s, isNight, period } from './rules';
import { $, openPanel, places, panel } from './game';
import { heroOnRoad, ease, artCache } from './battle';

import { loaded } from './arena/bodies.js';
import { population } from './city/citizens.js';
import { street, type Citizen } from './city/life';
import { pigeons } from './city/pigeons';
import { flame, pennant, radiance } from './air';
let drawPeople: ReturnType<typeof population> | undefined,
  unavailable = false;
const quiet = () => s.calm || matchMedia('(prefers-reduced-motion: reduce)').matches;

// Coordinates are in the original town painting's 1586 x 992 space.
const stops = [
  [792, 447],
  [512, 490],
  [1030, 469],
  [510, 610],
  [670, 660],
  [1050, 607],
  [907, 673],
  [941, 632],
  [790, 693],
];
let at = 8,
  frame = 0,
  clock = 0,
  lastFrame = 0,
  trip: { path: number[][]; dist: number[]; dest: number; start: number; duration: number } | null = null;
const route = [
  [497, 564],
  [552, 511],
  [675, 478],
  [790, 465],
  [905, 478],
  [1020, 510],
  [1060, 579],
  [1018, 620],
  [923, 648],
  [792, 666],
  [650, 646],
  [529, 615],
];
const road = (n: number) => {
  let r = ((n % 12) + 12) % 12,
    i = Math.floor(r),
    p = route[i],
    q = route[(i + 1) % 12];
  return p.map((x, j) => x + (q[j] - x) * (r - i));
};
function startWalk(dest: number) {
  if (
    quiet() ||
    !$('life') ||
    at === dest ||
    typeof requestAnimationFrame === 'undefined' ||
    document.hidden
  ) {
    at = dest;
    openPanel(places[dest][0]);
    return;
  }
  const anchors = [3, 1, 5, 11, 10, 7, 8, 8, 9];
  const a = anchors[at],
    b = anchors[dest],
    delta = ((b - a + 18) % 12) - 6;
  const path = [stops[at], road(a)];
  for (let i = 1; i <= Math.abs(delta); i++) path.push(road(a + i * Math.sign(delta)));
  path.push(stops[dest]);
  const dist = [0];
  for (let i = 1; i < path.length; i++)
    dist.push(dist[i - 1] + Math.hypot(...path[i].map((x, j) => x - path[i - 1][j])));
  trip = { path, dist, dest, start: performance.now(), duration: Math.min(1430, 260 + dist.at(-1) * 1.52) };
}
import { playerOutfit } from './appearance';
function livingTown() {
  const outfit = playerOutfit(s),
    key = JSON.stringify(outfit);
  cancelAnimationFrame(frame);
  trip = null;
  const canvas = $('life');
  if (!canvas) return;
  const c = canvas.getContext('2d');
  if (!c) return;
  canvas.width = 1586;
  canvas.height = 992;
  const dusk = isNight(),
    sunset = period() === 'İkindi';
  const color = (a: string, b: string) => (dusk ? b : a);
  function dot(x: number, y: number, r: number, fill: string | CanvasGradient, ry = r) {
    c.fillStyle = fill;
    c.beginPath();
    c.ellipse(x, y, r, ry, 0, 0, 2 * Math.PI);
    c.fill();
  }
  function line(x: number, y: number, x2: number, y2: number, w: number, col: string) {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x2, y2);
    c.stroke();
  }
  function glow(x: number, y: number, r: number, col: string) {
    let g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(255,130,10,0)');
    dot(x, y, r, g);
  }
  // The same paths and pacing also work on browsers without WebGL 2.
  function pedestrian({ x, y, angle, kind, phase, size, activity, chat }: Citizen) {
    const step = Math.sin(phase) * activity,
      side = Math.cos(angle) < 0 ? -1 : 1;
    const long = [1, 3, 4, 5].includes(kind),
      hem = long ? -9 : -21;
    const skin = kind % 3 ? '#cf8856' : '#aa6039';
    c.save();
    c.translate(x, y);
    c.scale((side * size) / 72, size / 72);
    if (dusk) c.globalAlpha = 0.8;
    dot(2, 0, 17, '#3b171054', 4);
    for (const d of [-1, 1]) {
      const foot = step * d * 10,
        ankle = -4 - 5 * activity * Math.max(0, d * Math.cos(phase));
      line(d * 3, -26, foot, ankle, 5, skin);
      line(foot - 1, ankle + 2, foot + 4, ankle + 1, 3, '#40261d');
    }
    c.translate(0, -Math.abs(step) * 1.5);
    c.fillStyle = ['#eee0be', '#388787', '#aa3b25', '#c8954d', '#ebdab8', '#943247', '#79784a', '#7a3824'][
      kind
    ];
    c.strokeStyle = '#472010';
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(-12, hem);
    c.bezierCurveTo(-7, hem - 9, -8, -31, -8, -42);
    c.quadraticCurveTo(-11, -55, 2, -55);
    c.bezierCurveTo(16, -52, 5, -36, 12, hem);
    c.quadraticCurveTo(0, hem + 3, -12, hem);
    c.fill();
    c.stroke();
    line(-8, -36, 8, -36, 3, '#723821');
    line(-4, -50, 7, -40, 5, kind % 2 ? '#f5c775' : '#883622');
    line(-4, -46, -5 - step * 4, -35, 5, skin);
    line(-5 - step * 4, -35, 1 - step * 7 + chat * 7, -26 - chat * 13, 4, skin);
    dot(2, -60, 6.3, skin, 7.4);
    dot(8, -60, 1.4, skin);
    dot(0, -64, 7, kind === 7 ? '#995825' : '#452718', 4);
    dot(-5, -61, 3.7, '#422319', 5);
    dot(6, -61, 0.82, '#351908');
    c.restore();
  }
  const calm = quiet();
  const birds = pigeons();
  if (!unavailable && !drawPeople && loaded(outfit)) {
    try {
      drawPeople = population();
    } catch (e) {
      unavailable = true;
      console.warn('Şehir 2D olarak açıldı.', e);
    }
  }
  function draw(now: number) {
    if (!canvas.isConnected) return;
    if (!calm) frame = requestAnimationFrame(draw);
    if (!trip && lastFrame && (panel.open || document.hidden || now - lastFrame < 12)) return;
    clock += Math.min(0.06, (now - lastFrame) / 1000);
    lastFrame = now;
    const t = clock;
    c.clearRect(0, 0, 1586, 992);
    // Steam, flying embers and torch light
    for (let i = 0; i < 36; i++) {
      const a = (i * 0.731 + t * 0.31) % 1,
        x = i < 16 ? 93 : 191 + (i % 4) * 44,
        y = i < 16 ? 415 : 393;
      dot(
        x + Math.sin(a * 5 + i) * 9 - a * 19,
        y - 74 * a,
        6 + a * 19,
        'rgba(255,248,236,' + 0.095 * (1 - a) + ')',
      );
    }
    for (let i = 0; i < 22; i++) {
      const a = (i * 0.413 + t * (0.51 + i * 0.016)) % 1;
      dot(266 + Math.sin(12 * i + a * 3) * (10 + a * 25), 588 - 78 * a, 1.9 * (1 - a), '#ffdb56');
    }
    glow(264, 575, 70 + 6 * Math.sin(t * 13), '#ff9b0080');
    // Fountain jets, ripples and highlights
    for (let i = 0; i < 74; i++) {
      let f = (i * 0.618 + t * 1.3) % 1,
        m = i % 2 === 0 ? -1 : 1;
      let x = 793 + m * (i % 3 ? 38 + f * 10 : 17 + f * 18),
        y = i % 3 ? 499 + f * f * 52 : 477 + f * f * 22;
      line(x + Math.sin(i), y, x + 1, y + 3, 1.8, '#d8ffffa6');
      dot(794 + Math.sin(i * 4 + t * 0.45) * 85, 549 + Math.cos(i * 11) * 8, 1 + f * 2, '#ccffffa1', 0.8);
    }
    if (!dusk)
      for (let i = 0; i < 9; i++) {
        let x = ((t * (20 + i * 1.5) + i * 86) % 1630) - 20,
          y = 92 + (i % 3) * 16 + 10 * Math.sin(i + t * 0.6),
          wing = 4 * Math.sin(t * 5 + i);
        for (let d of [-1, 1]) line(x, y, x + d * 6, y - wing - 2, 1.7, '#523e36');
      }
    const crowd = street(t, dusk, s.fame, s.met !== s.day);
    let loc = stops[at],
      dir = at === 5 || at === 6 ? -1 : 1,
      stride = 0;
    if (trip) {
      const { dist, path, start, duration, dest } = trip,
        q = Math.min(1, (now - start) / duration),
        length = dist.at(-1) * (0.32 * q + 0.68 * ease(q));
      if (q >= 1) {
        at = dest;
        trip = null;
        loc = stops[at];
        openPanel(places[at][0]);
      } else {
        stride = length * 0.054;
        let k = dist.findIndex((x) => x > length);
        if (k > 0) {
          let p = path[k - 1],
            end = path[k];
          dir = Math.sign(end[0] - p[0]) || 1;
          loc = p.map((x, j) => x + ((end[j] - x) * (length - dist[k - 1])) / (dist[k] - dist[k - 1]));
        }
      }
    }
    // Small changing reflections on the harbour, and wind along the arena steps.
    if (!dusk) {
      for (let i = 0; i < 53; i++) {
        const x = 1362 + ((i * 47) % 214),
          y = 159 + ((i * 19) % 42);
        const f = Math.sin(t * 2.5 + i * 71);
        if (y > 181 && x > 1388 && x < 1490) continue;
        line(x, y, x + 4 + f * 4, y, 1.2, 'rgba(255,249,207,' + (0.26 + f * 0.25) + ')');
      }
      pennant(c, 668, 346, 37, t);
      pennant(c, 894, 346, 37, t + 0.7);
    }
    for (const x of [676, 915]) flame(c, x, 296, 15, t);
    flame(c, 263, 580, 24, t);
    if (!dusk) birds(c, t, loc, !!trip);
    if (drawPeople && loaded(outfit)) {
      for (const { x, y, size } of crowd) {
        dot(x + size * 0.077, y + 1, size * 0.273, dusk ? '#0c081a8f' : '#43182950', size * 0.07);
        dot(x, y, size * 0.13, '#2e110f64', size * 0.035);
      }
      const [x, y] = loc;
      const scale = (y + 245) * 0.063;
      dot(x + 6, y + 2, scale * 0.88, '#1f0e1788', scale * 0.15);
      c.strokeStyle = '#ffdd83';
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(x, y, scale * 0.86, scale * 0.19, 0, 0, Math.PI * 2);
      c.stroke();
      drawPeople(canvas, crowd, t, {
        x,
        y,
        dir,
        stride,
        walking: !!trip,
        outfit,
        key,
      });
      const textY = y - 2.04 * outfit.height * scale - 5;
      c.font = 'bold 19px Georgia';
      c.textAlign = 'center';
      c.lineJoin = 'round';
      c.lineWidth = 5;
      c.strokeStyle = '#2c1209';
      c.strokeText(s.name, x, textY);
      c.fillStyle = '#ffe7a0';
      c.fillText(s.name, x, textY);
    } else {
      crowd.sort((a, b) => a.y - b.y).forEach(pedestrian);
      heroOnRoad(c, loc[0], loc[1], dir, stride, !!trip, t);
    }
    if (!dusk) {
      for (let j = 0; j < 4; j++) {
        const x = 300 + j * 73 + Math.sin(t * 0.31 + j) * 47;
        const ray = c.createLinearGradient(x, 0, x + 206, 588);
        ray.addColorStop(0, '#ffefa026');
        ray.addColorStop(1, '#ffec8900');
        c.fillStyle = ray;
        c.beginPath();
        c.moveTo(x, 0);
        c.lineTo(x + 35, 0);
        c.lineTo(x + 310, 616);
        c.lineTo(x + 158, 616);
        c.fill();
      }
      radiance(c, 413 + 74 * Math.sin(t * 0.21), 41, 325, '#ffd37838');
    }
    // Petals on the wind; only the gardens and the near edge of the square.
    for (let i = 0; i < (dusk ? 8 : 27); i++) {
      const f = (i * 0.379 + t * (0.043 + 0.008 * (i % 6))) % 1;
      const x = ((i * 291) % 1408) + 154 * f + 34 * Math.sin(7 * f + i),
        y = 343 + ((i * 67) % 310) + 241 * f;
      c.save();
      c.translate(x, y);
      c.rotate(i + t * 1.19);
      c.globalAlpha = Math.sin(Math.PI * f) * 0.92;
      dot(
        0,
        0,
        3.6,
        dusk ? '#ffc268' : i % 3 ? '#d84c47' : '#ffc265',
        0.42 + Math.abs(1.67 * Math.cos(i + t * 2.71)),
      );
      c.restore();
    }
    if (sunset) {
      c.fillStyle = '#e253162b';
      c.fillRect(0, 0, 1586, 992);
      glow(435, 100, 390, '#ffb63755');
    }
    if (dusk) {
      c.save();
      c.globalCompositeOperation = 'screen';
      for (let [x, y, ground] of [
        [493, 463, 554],
        [617, 380, 472],
        [986, 379, 473],
        [1066, 446, 522],
        [1044, 576, 651],
        [679, 650, 698],
        [881, 761, 905],
        [540, 329, 387],
        [712, 311, 373],
        [876, 314, 378],
        [1078, 335, 389],
      ]) {
        const flame = 0.92 + 0.045 * Math.sin(8 * t + x) + 0.044 * Math.sin(t * 17 + y);
        glow(x, y, flame * 53, '#ff9a206e');
        glow(x, y, flame * 17, '#ffd16699');
        c.save();
        c.translate(x, ground);
        c.scale(1, 0.35);
        glow(0, 0, flame * 71, '#ffa42c59');
        c.restore();
      }
      glow(352, 103, 87 + Math.sin(t) * 8, '#abcaff37');
      for (let i = 0; i < 33; i++) {
        let x = 304 + i * 38,
          y = 6 + ((i * 31) % 111);
        if (x > 486 && x < 1070) continue;
        dot(x, y, 0.4 + 0.8 * Math.abs(Math.sin(t * 1.6 + i)), '#eaf3ff');
      }
      for (let i = 0; i < 14; i++) {
        const x = 790 + Math.sin(t + i * 3) * 17,
          y = 611 + i * 6;
        line(x, y, x + 5 + 5 * Math.sin(t * 2 + i), y, 1.3, '#86e7ff77');
      }
      for (let [x, y] of [
        [264, 578],
        [1234, 491],
        [1307, 488],
        [1440, 487],
        [1468, 595],
        [1216, 597],
        [797, 305],
        [672, 294],
        [927, 294],
      ])
        glow(x, y, 42 + Math.sin(5 * t + x) * 6, '#ff94134e');
      c.restore();
    }
    for (let i = 0; i < 26; i++) {
      let a = (t * 0.095 + i * 0.237) % 1;
      dot(
        (i * 173 + Math.sin(i + t) * 16 + 120 * a) % 1586,
        270 + ((i * 59) % 340) + a * 310,
        1.4 + Math.sin(i),
        color('#ffe58aaa', '#ffde67'),
        1.65,
      );
    }
  }
  lastFrame = 0;
  draw(performance.now());
  const portrait = artCache[s.look ? 'skins' : 'fighters'];
  if (calm && portrait && !portrait.width)
    portrait.addEventListener(
      'load',
      () => {
        lastFrame = 0;
        draw(performance.now());
      },
      { once: true },
    );
}

function stopTrip(home = false) {
  trip = null;
  if (home) at = 8;
}
export { stopTrip, livingTown, startWalk, trip };
