// Shared atmospheric effects in the local coordinates of each scene.
export function radiance(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(255,128,35,0)');
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}
export function flame(c: CanvasRenderingContext2D, x: number, y: number, size: number, time: number) {
  const t = time + x * 1.52;
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  c.globalCompositeOperation = 'lighter';
  radiance(c, 0, -0.51, 2.25 + 0.14 * Math.sin(t * 13), '#ff741270');
  for (let i = 0; i < 8; i++) {
    const f = t * (6 + (i % 4)) + i * 13.71,
      a = Math.sin(i * 18.3) * 0.34;
    const h = 0.68 + 0.42 * Math.sin(f * 0.85) + 0.45 * (1 - Math.abs(a) * 2),
      w = 0.13 + 0.06 * Math.sin(f),
      d = Math.cos(f) * 0.19;
    c.fillStyle = i % 2 ? '#ff9f1cac' : '#ff4200a1';
    c.beginPath();
    c.moveTo(a - w, 0);
    c.bezierCurveTo(a - 0.3, -0.45 * h, a + 0.14, -h * 0.7, a + d, -h);
    c.quadraticCurveTo(a + 0.3 + d, -0.21 * h, a + w, 0);
    c.fill();
  }
  for (let i = 0; i < 13; i++) {
    const f = (time * (0.47 + i * 0.022) + i * 0.741) % 1;
    c.fillStyle = 'rgba(255,182,51,' + (1 - f) + ')';
    c.fillRect(Math.sin(i * 12 + f * 4) * 0.41 + 0.48 * f, -f * 2.9, 0.038, 0.05 + f * 0.044);
  }
  c.restore();
}
export function pennant(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  length: number,
  t: number,
  red = true,
) {
  c.save();
  c.translate(x, y);
  c.scale(length, length);
  const wave = (u: number) => u * (0.083 * Math.sin(8 * u - 4 * t) + 0.031 * Math.sin(14 * u - 6 * t) + 0.07);
  const hem = (u: number) =>
    wave(u) + 0.49 - 0.1 * u - (u > 0.62 ? 0.14 * (1 - Math.abs(u - 0.81) / 0.19) : 0);
  const edge = (fn: (u: number) => number, back = false) => {
    for (let k = 0; k <= 40; k++) {
      const u = back ? 1 - k / 40 : k / 40;
      c.lineTo(u, fn(u));
    }
  };
  c.strokeStyle = '#391611';
  c.lineWidth = 0.063;
  c.beginPath();
  c.moveTo(0, -0.09);
  c.lineTo(0, 1.16);
  c.stroke();
  c.strokeStyle = '#da9040';
  c.lineWidth = 0.023;
  c.stroke();
  c.fillStyle = '#f8cb75';
  c.beginPath();
  c.arc(0, -0.075, 0.051, 0, Math.PI * 2);
  c.fill();
  const g = c.createLinearGradient(0, 0, 1, 0);
  for (let j = 0; j <= 18; j++) {
    const u = j / 18;
    g.addColorStop(
      u,
      'hsl(' +
        (red ? '5 78% ' : '353 64% ') +
        (32 + 10 * Math.sin(8 * u - t * 4) + 4 * Math.sin(14 * u - 6 * t)) +
        '%)',
    );
  }
  c.fillStyle = g;
  c.strokeStyle = '#552113';
  c.lineWidth = 0.019;
  c.beginPath();
  c.moveTo(0, 0);
  edge(wave);
  edge(hem, true);
  c.closePath();
  c.fill();
  c.stroke();
  c.strokeStyle = '#ffbb58';
  c.lineWidth = 0.022;
  c.beginPath();
  edge((u) => wave(u) + 0.037);
  c.stroke();
  c.beginPath();
  edge((u) => hem(u) - 0.046);
  c.stroke();
  c.translate(0.313, wave(0.313) + 0.22);
  c.rotate(Math.PI / 4);
  c.lineWidth = 0.028;
  c.strokeRect(-0.07, -0.07, 0.14, 0.14);
  c.restore();
}
