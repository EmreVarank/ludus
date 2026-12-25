// The flock feeds beside the fountain. Only a passing player interrupts it.
export function pigeons() {
  const flock = [
    [692, 678],
    [716, 661],
    [670, 692],
    [868, 672],
    [894, 658],
  ].map(([x, y], i) => ({ x, y, i, start: -10 }));
  return (c: CanvasRenderingContext2D, t: number, hero: number[], walking: boolean) => {
    for (const bird of flock) {
      const { x, y, i } = bird;
      if (walking && t - bird.start > 3 && Math.hypot(hero[0] - x, hero[1] - y) < 103) bird.start = t;
      const u = Math.max(0, Math.min(1, (t - bird.start) / (2.42 + i * 0.12)));
      const flight = Math.sin(Math.PI * u);
      const px = x + flight * (x > 790 ? 1 : -1) * (117 + i * 12),
        py = y - flight * (41 + i * 8);
      const flap = Math.sin(35 * t + i);
      c.save();
      c.fillStyle = 'rgba(47,25,14,' + 0.36 * (1 - flight) + ')';
      c.beginPath();
      c.ellipse(px, py, 10, 2.4, 0, 0, Math.PI * 2);
      c.fill();
      c.translate(px, py - 6 - flight * (103 + i * 16 + 3 * flap));
      c.scale((x > 790 ? 1 : -1) * (u < 0.51 ? 1 : -1), 1);
      const peck = Math.max(0, Math.cos(t * 4.6 + i * 2.6)) ** 5 * (1 - flight);
      const plumage = i % 3 ? '#615b60' : '#aaa3a0';
      if (flight < 0.02) {
        c.fillStyle = '#91402a';
        c.fillRect(-1, 1, 1.7, 5);
        c.fillRect(2, 1, 1.7, 5);
      }
      c.rotate(peck * 0.49 - 0.25 * flight);
      c.fillStyle = '#403941';
      c.beginPath();
      c.moveTo(-3, 2);
      c.lineTo(-14, -1);
      c.lineTo(-13, -4);
      c.lineTo(0, -1);
      c.fill();
      c.fillStyle = plumage;
      c.beginPath();
      c.ellipse(0, 0, 7.3, 4.3, -0.17, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#30464a';
      c.beginPath();
      c.ellipse(5.4, -3.5 + peck * 3, 3.2, 5, 0.24, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#ffc879';
      c.fillRect(7, -6 + peck * 3, 1.3, 1.25);
      c.fillRect(8, -4 + peck * 3, 3, 1.2);
      const wing = flight > 0.028 ? flap * 14 - 4 : -3;
      c.fillStyle = i % 3 ? '#9c989a' : '#e4ded2';
      c.strokeStyle = '#423840';
      c.lineWidth = 0.9;
      c.beginPath();
      c.moveTo(3, -1);
      c.quadraticCurveTo(3, wing, -11, wing - 1);
      c.quadraticCurveTo(-6, 4, 3, -1);
      c.fill();
      c.stroke();
      c.restore();
    }
  };
}
