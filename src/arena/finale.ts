// The last blow alone gets slow time and a closer picture. The result is already saved.
const smooth = (x: number) => {
  x = Math.max(0, Math.min(1, x));
  return x * x * (3 - 2 * x);
};
/** Share of normal speed, `since` seconds of the shot after the last contact. */
export const pace = (since: number) => (since < 0 ? 1 : 0.24 + 0.76 * smooth((since - 0.12) / 0.3));
/** 0 at rest, 1 when the picture is closest. It leans in before the contact. */
export const closeness = (since: number) => smooth((since + 0.34) / 0.4) * (1 - 0.35 * smooth((since - 0.6) / 0.7));
/** The stands hold their breath at the contact and then burst out. */
export const roar = (since: number) => (since < 0.16 ? 0 : 2.1 * smooth((since - 0.16) / 0.15));
/** The arena falls dark around a great blow, `since` seconds after its contact. */
export const gloom = (since: number) => smooth((since + 0.24) / 0.2) * (1 - smooth((since - 0.34) / 0.36));
/** The name of a blow worth stopping for. Ordinary ones have none, or the effect would wear out. */
export function feat(
  beat: { target: number; type: string; critical: boolean; amount: number },
  index: number,
  plan: string,
  finisher = false,
  last = false,
) {
  if (!beat.target || !beat.amount || beat.type === 'heal' || beat.type === 'block') return '';
  if (last) return 'Son darbe';
  if (finisher) return 'Bitirici';
  if (index === 2) return 'Karşı saldırı';
  if (index === 5) return 'Kalkan darbesi';
  if (index === 6) return 'Kasırga';
  if (index === 1 && plan === 'g') return 'Gard kırıldı';
  return beat.critical ? 'Kritik vuruş' : '';
}
/** Extra seconds the slow part takes. */
export const landing = 0.1;

/** Flight of a lost helmet, `t` seconds after the blow. Offsets from the head, the ground ends it. */
export function tumble(t: number, height: number, away: number) {
  const up = 1.9,
    g = 7.4,
    rest = 0.1;
  const drop = Math.max(0, height - rest);
  const land = (up + Math.sqrt(up * up + 2 * g * drop)) / g;
  // One low bounce, then it rolls out.
  const hop = 0.34,
    after = Math.min(hop, Math.max(0, t - land));
  const y = t < land ? up * t - (g * t * t) / 2 : -drop + 0.09 * Math.sin((Math.PI * after) / hop);
  const run = Math.min(t, land) / land + 0.28 * smooth((t - land) / 0.6);
  return { x: away * 0.5 * run, y, z: 0.95 * run, spin: away * -(5.1 * Math.min(1, t / land) + 0.75 * smooth((t - land) / 0.6)) };
}
