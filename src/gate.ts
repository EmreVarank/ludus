/** The iron gate at the end of the tunnel, painted once for the size of the screen. */
const surface = (w: number, h: number) => {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w);
  canvas.height = Math.round(h);
  return [canvas, canvas.getContext('2d')!] as const;
};
/** Grain of three sizes. Patches keep only its densest parts, as rust does. */
function grain(seed: number, patches = false) {
  const n = 256,
    [out, c] = surface(n, n);
  let r = seed;
  for (const size of [16, 64, 256]) {
    const [tile, t] = surface(size, size),
      data = t.createImageData(size, size);
    for (let i = 0; i < size * size; i++) {
      r = (r * 16807) % 2147483647;
      data.data.set([0, 0, 0, (r / 2147483647) * 150], i * 4);
    }
    t.putImageData(data, 0, 0);
    c.imageSmoothingQuality = 'high';
    c.drawImage(tile, 0, 0, n, n);
  }
  if (patches) {
    const data = c.getImageData(0, 0, n, n);
    for (let i = 3; i < data.data.length; i += 4) {
      const t = Math.min(1, Math.max(0, (data.data[i] - 150) / 55));
      data.data[i] = 255 * t * t * (3 - 2 * t);
    }
    c.putImageData(data, 0, 0);
  }
  return out;
}
/** Lays colour and grain over what is already painted and nowhere else. */
function weather(c: CanvasRenderingContext2D, w: number, h: number, seed: number, scale: number, rust: string, amount: number) {
  c.save();
  c.globalCompositeOperation = 'source-atop';
  const [tint, t] = surface(256, 256);
  t.drawImage(grain(seed, true), 0, 0);
  t.globalCompositeOperation = 'source-in';
  t.fillStyle = rust;
  t.fillRect(0, 0, 256, 256);
  for (const [picture, size, alpha] of [
    [tint, scale * 2.7, amount],
    [grain(seed + 5), scale, 0.3],
  ] as const) {
    const pattern = c.createPattern(picture, 'repeat')!;
    pattern.setTransform(new DOMMatrix().scale(size));
    c.globalAlpha = alpha;
    c.fillStyle = pattern;
    c.fillRect(0, 0, w, h);
  }
  c.restore();
}

/** Upright bars through flat straps, a rivet at every crossing and points that bite into the sand. */
export function portcullis(w: number, h: number) {
  const [canvas, c] = surface(w, h);
  const bar = h * 0.036,
    n = Math.max(5, Math.round(w / (h * 0.135))),
    gap = w / n,
    foot = h * 0.9;
  const straps = [0.03, 0.19, 0.35, 0.51, 0.67, 0.83].map((y) => y * h);
  const round = (x: number, y: number, width: number, height: number, upright: boolean) => {
    const g = upright ? c.createLinearGradient(x, 0, x + width, 0) : c.createLinearGradient(0, y, 0, y + height);
    // Daylight from the arena catches one edge, the torch in the tunnel the other.
    for (const [at, color] of [[0, '#0d0b0d'], [0.12, '#b3b8c2'], [0.24, '#7d828d'], [0.5, '#474a54'], [0.8, '#1c1d23'], [0.93, '#a8673a'], [1, '#1b0f0b']] as const)
      g.addColorStop(at, color);
    c.fillStyle = g;
    c.fillRect(x, y, width, height);
  };
  for (const y of straps) {
    round(0, y, w, bar * 0.92, false);
    c.fillStyle = '#00000080';
    c.fillRect(0, y + bar * 0.92, w, bar * 0.12);
  }
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * gap - bar / 2;
    // The bar throws its shadow on the straps behind it.
    c.fillStyle = '#00000075';
    for (const y of straps) c.fillRect(x + bar, y, bar * 0.4, bar * 0.92);
    round(x, 0, bar, foot, true);
    // A forged point: one lit face, one dark.
    const tip = h * 0.995,
      neck = foot - bar * 0.35,
      mid = x + bar / 2,
      wide = bar * 0.86;
    for (const [side, color] of [[-1, '#8d929d'], [1, '#24252b']] as const) {
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(mid, neck);
      c.lineTo(mid + side * wide, neck + bar * 0.9);
      c.lineTo(mid, tip);
      c.fill();
    }
    for (const y of straps) {
      const cy = y + bar * 0.46,
        r = bar * 0.31;
      c.fillStyle = '#000000a0';
      c.beginPath();
      c.arc(mid + r * 0.25, cy + r * 0.35, r * 1.12, 0, 7);
      c.fill();
      const g = c.createRadialGradient(mid - r * 0.4, cy - r * 0.45, 0, mid, cy, r);
      for (const [at, color] of [[0, '#e4e6ec'], [0.35, '#7c808a'], [1, '#191a1f']] as const) g.addColorStop(at, color);
      c.fillStyle = g;
      c.beginPath();
      c.arc(mid, cy, r, 0, 7);
      c.fill();
    }
  }
  weather(c, w, h, 11, h / 1500, '#8a3c17', 0.6);
  return canvas;
}

/** The mouth of the tunnel: dressed blocks, a round arch and the slot the gate runs in. */
export function archway(w: number, h: number) {
  const [canvas, c] = surface(w, h);
  const row = h / 8;
  c.fillStyle = '#2a211d';
  c.fillRect(0, 0, w, h);
  const block = (x: number, y: number, bw: number, bh: number, tone: number) => {
    const p = h * 0.004;
    c.fillStyle = `hsl(24 ${14 + tone * 5}% ${17 + tone * 7}%)`;
    c.fillRect(x + p, y + p, bw - 2 * p, bh - 2 * p);
    c.fillStyle = '#c7a98130';
    c.fillRect(x + p, y + p, bw - 2 * p, p * 1.2);
    c.fillStyle = '#00000070';
    c.fillRect(x + p, y + bh - 2.4 * p, bw - 2 * p, p * 1.4);
  };
  for (let j = 0; j < 8; j++)
    for (let i = -1; i < w / (row * 1.7); i++)
      block((i + (j % 2) * 0.5) * row * 1.7, j * row, row * 1.7, row, ((i * 7 + j * 5 + 21) % 9) / 9);
  // A flat arch fits every shape of window.
  const rx = w * 0.445,
    ry = h * 0.3,
    top = h * 0.07,
    cx = w / 2,
    spring = top + ry;
  const mouth = (grow: number) => {
    c.beginPath();
    c.moveTo(cx - rx - grow, h + 9);
    c.lineTo(cx - rx - grow, spring);
    c.ellipse(cx, spring, rx + grow, ry + grow, 0, Math.PI, 0);
    c.lineTo(cx + rx + grow, h + 9);
    c.closePath();
  };
  const ring = h * 0.085;
  mouth(ring);
  c.fillStyle = '#4b3b30';
  c.fill();
  c.lineWidth = h * 0.006;
  c.strokeStyle = '#120b09';
  c.stroke();
  for (let i = 1; i < 15; i++) {
    const a = Math.PI + (i * Math.PI) / 15;
    c.beginPath();
    c.moveTo(cx + rx * Math.cos(a), spring + ry * Math.sin(a));
    c.lineTo(cx + (rx + ring) * Math.cos(a), spring + (ry + ring) * Math.sin(a));
    c.stroke();
  }
  for (let y = spring + row * 0.7; y < h; y += row)
    for (const side of [-1, 1]) c.strokeRect(cx + side * (rx + ring / 2) - ring / 2, y, ring, row);
  weather(c, w, h, 29, h / 1100, '#6b4a2c', 0.4);
  // The torches behind leave the corners in the dark.
  const g = c.createRadialGradient(cx, h * 0.55, h * 0.4, cx, h * 0.55, w * 0.62);
  g.addColorStop(0, '#00000010');
  g.addColorStop(1, '#050203c8');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = 'destination-out';
  c.fillStyle = '#000';
  mouth(0);
  c.fill();
  c.globalCompositeOperation = 'source-over';
  mouth(0);
  c.lineWidth = h * 0.018;
  c.strokeStyle = '#070304d0';
  c.stroke();
  return canvas;
}

/** Height of the gate while a winch hauls it, 0 shut to 1 clear. Heavy start, then one pull after another. */
export function hoist(t: number) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const pulls = 5,
    p = t * pulls,
    k = Math.floor(p),
    f = p - k;
  // Each pull is longer than the one before. Between them the chain gives back a little.
  const reach = (i: number) => (i / pulls) ** 1.55;
  const move = Math.min(1, f / 0.72);
  const eased = move * move * (3 - 2 * move);
  const slip = f > 0.72 ? 0.012 * Math.sin(((f - 0.72) / 0.28) * Math.PI) : 0;
  return Math.max(0, reach(k) + (reach(k + 1) - reach(k)) * eased - slip);
}
