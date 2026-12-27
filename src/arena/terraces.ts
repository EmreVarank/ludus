import type { Hour } from '../model';
import { flame, pennant, radiance } from '../air';
function brazier(c: CanvasRenderingContext2D, x: number, y: number, d: number, t: number) {
  c.save();
  c.translate(x, y);
  c.scale(d, d);
  c.fillStyle = '#471b0c80';
  c.beginPath();
  c.ellipse(6, 0, 36, 5, 0, 0, Math.PI * 2);
  c.fill();
  const g = c.createLinearGradient(-18, 0, 18, 0);
  for (const [u, color] of [
    [0, '#271519'],
    [0.28, '#6b3b21'],
    [0.45, '#df9748'],
    [0.59, '#874724'],
    [0.83, '#391a13'],
    [1, '#ae6830'],
  ] as const)
    g.addColorStop(u, color);
  c.fillStyle = g;
  c.strokeStyle = '#361915';
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(-22, -78);
  c.quadraticCurveTo(-19, -61, -7, -56);
  c.lineTo(-6, -14);
  c.lineTo(-16, -4);
  c.lineTo(-16, 0);
  c.lineTo(16, 0);
  c.lineTo(16, -4);
  c.lineTo(6, -14);
  c.lineTo(7, -56);
  c.quadraticCurveTo(19, -61, 22, -78);
  c.closePath();
  c.fill();
  c.stroke();
  for (const [y, w] of [
    [-78, 24],
    [-70, 20],
    [-57, 11],
    [-51, 10],
    [-17, 10],
    [-5, 18],
  ]) {
    c.fillStyle = g;
    c.fillRect(-w, y, 2 * w, 4);
    c.fillStyle = '#edb460';
    c.fillRect(-w, y, 2 * w, 1);
  }
  c.restore();
  flame(c, x, y - 78 * d, 36 * d, t);
}
export function terraces(canvas: HTMLCanvasElement) {
  const el = document.createElement('canvas');
  el.className = 'terraces';
  el.setAttribute('aria-hidden', 'true');
  Object.assign(el.style, {
    position: 'absolute',
    inset: '0',
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
    // Lies under the drawing. As a style it costs nothing when the crowd moves.
    background: 'linear-gradient(#140c1a89, #33191c55 46%, #ed883412 72%, #150601af)',
  });
  canvas.before(el);
  const c = el.getContext('2d')!;
  let w = 0,
    h = 0,
    previous = -1,
    cheer = 0;
  function resize(width: number, height: number) {
    const scale = Math.min(1.25, devicePixelRatio, Math.sqrt(700000 / (width * height)));
    w = width;
    h = height;
    el.width = Math.round(w * scale);
    el.height = Math.round(h * scale);
    c.setTransform(scale, 0, 0, scale, 0, 0);
    previous = -1;
  }
  function draw(
    t: number,
    dt: number,
    force: number,
    occupancy: number,
    calm: boolean,
    floor: number,
    side: number,
    view: number,
    hour: Hour = 'day',
    roar = 0,
  ) {
    // The crowd costs as much as the fighters. It moves 30 times a second, also at the blow.
    if (previous >= 0 && t >= previous && t - previous < 0.03) return;
    const elapsed = Math.max(0, t - previous);
    previous = t;
    if (calm) {
      t = 0;
      cheer = 0;
    } else cheer = Math.max(cheer * Math.exp(-elapsed * 2.7), dt < 0.09 ? force : 0, roar);
    c.clearRect(0, 0, w, h);
    const unit = Math.min(w / 1060, h / 700);
    if (w > h) {
      // The painted crowd remains tied to fame. The front rows move in small groups.
      // One path per colour. Hundreds of separate ones took longer than the fighters.
      const rows = Math.round(occupancy * 54);
      const arms = new Path2D(),
        hair = new Path2D(),
        faces = new Path2D(),
        tunics = Array.from({ length: 5 }, () => new Path2D());
      for (const sign of [-1, 1]) {
        for (let j = 0; j < rows; j++) {
          const phase = j * 17.85 + sign * 83;
          const u = ((j * 71) % 61) / 61;
          const f = 0.215 + u * (0.265 * occupancy);
          if ((f < 0.241 && f > 0.226) || (f > 0.339 && f < 0.361) || (f > 0.43 && f < 0.45)) continue;
          const x = w * (0.5 + sign * f),
            y = h * ((j % 2 === 0 ? 0.312 : 0.479) - 0.78 * (f - 0.215) ** 2);
          const r = unit * (4.3 + Math.sin(phase));
          const a = t * 2.5 + phase,
            jump = Math.max(0, Math.sin(a * 2)) * cheer;
          const lift = r * (0.45 + 0.37 * Math.sin(a) + jump * 1.95);
          const foot = y - jump * 3;
          for (const side of [-1, 1]) {
            arms.moveTo(x + side * r * 0.6, foot - r * 0.46);
            arms.lineTo(x + side * r * 1.41, foot - lift);
            arms.lineTo(x + side * r * 1.83, foot - lift - r * 0.61);
          }
          const tunic = tunics[j % 5];
          tunic.moveTo(x - r * 1.17, foot);
          tunic.ellipse(x, foot, r * 1.17, r * 1.38, 0, Math.PI, Math.PI * 2);
          hair.moveTo(x + r * 0.73, foot - r * 1.62);
          hair.arc(x, foot - r * 1.62, r * 0.73, 0, Math.PI * 2);
          faces.moveTo(x + r * 0.54, foot - r * 1.48);
          faces.arc(x, foot - r * 1.48, r * 0.54, 0, Math.PI * 2);
        }
      }
      c.lineWidth = unit * 2.5;
      c.lineCap = 'round';
      c.strokeStyle = '#ab6539';
      c.stroke(arms);
      tunics.forEach((path, i) => {
        c.fillStyle = ['#a13f25', '#c89d6a', '#825438', '#684537', '#ceab85'][i];
        c.fill(path);
      });
      c.fillStyle = '#462822';
      c.fill(hair);
      c.fillStyle = '#c5895b';
      c.fill(faces);
      for (const sign of [-1, 1])
        for (let j = 0; j < 2; j++) {
          const offset = 0.267 + j * 0.133;
          const px = w * (0.5 + sign * offset);
          const len = unit * (58 + j * 6);
          const foot = h * (0.46 - j * 0.033);
          pennant(c, px, foot - len * 1.14, len, t + j * 1.6 + sign * 0.57, sign < 0);
        }
    }
    // Waving arms and banners take the light of the hour. The shade goes under them, the fires stay bright.
    const shade = { day: '', evening: '#a83a0c2e', night: '#10122f7a' }[hour];
    if (shade) {
      c.globalCompositeOperation = 'source-atop';
      c.fillStyle = shade;
      c.fillRect(0, 0, w, h);
    }
    c.globalCompositeOperation = 'source-over';
    if (w > h) {
      for (const f of [0.118, 0.882]) brazier(c, w * f, h * Math.max(0.69, floor - 0.046), unit, t);
    }
    // A low fan of sand follows the planted front foot.
    if (!calm && dt < 0.58) {
      const m = h / view;
      c.save();
      c.translate(w * 0.5 - side * 0.42 * m, h * floor - 0.015 * m);
      c.scale(side * m, m);
      for (let i = 0; i < 22; i++) {
        const k = dt * (0.87 + 0.29 * Math.sin(i * 43));
        const x = (0.42 * Math.cos(i * 14.9) + 0.21) * k * force;
        const y = -Math.max(0, (0.33 + 0.34 * Math.sin(i * 8.21)) * k - 0.85 * k * k);
        c.globalAlpha = Math.max(0, 1 - dt / 0.58);
        if (i % 3 === 0) radiance(c, x, y, 0.048 + k * 0.16, '#ffe5b071');
        else if (y < 0) {
          c.fillStyle = i % 2 ? '#754527' : '#ffde94';
          c.fillRect(x, y, 0.009, 0.012);
        }
      }
      c.restore();
    }
    c.save();
    c.globalCompositeOperation = 'lighter';
    radiance(c, w * (0.22 + 0.07 * Math.sin(t * 0.42)), h * 0.33, h * 0.62, '#ffbd591b');
    const embers = Array.from({ length: 6 }, () => new Path2D());
    for (let i = 0; i < 86; i++) {
      const a = (t * (0.051 + (i % 5) * 0.012) + i * 0.319) % 1;
      const x = ((i * 0.371 + 0.017 * t + 0.015 * Math.sin(i + t)) % 1) * w;
      const y = h * (0.86 - a * 0.69 + 0.03 * Math.sin(i + t * 0.6));
      const r = (0.5 + (i % 6) * 0.29) * unit,
        path = embers[Math.round(Math.sin(a * Math.PI) ** 2 * 5)];
      path.moveTo(x + r, y);
      path.arc(x, y, r, 0, Math.PI * 2);
    }
    embers.forEach((path, i) => {
      if (!i) return;
      c.fillStyle = 'rgba(255,200,101,' + 0.47 * (i / 5) + ')';
      c.fill(path);
    });
    for (let i = 0; i < 8; i++) {
      const x = w * ((i * 0.347 + t * 0.039) % 1),
        y = h * (floor + 0.03 * Math.cos(i + 0.8 * t));
      c.save();
      c.translate(x, y);
      c.scale(1, 0.16);
      radiance(c, 0, 0, unit * (80 + i * 9), '#ffbc6813');
      c.restore();
    }
    c.restore();
  }
  return { el, resize, draw };
}
