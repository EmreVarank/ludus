import { s, rival, audience, seats } from './rules';
import { quirks } from './tactics';
import { archway, hoist, portcullis } from './gate';

let close: (() => void) | undefined;
/** Ends the entrance at once. Returns true when there was one to skip. */
export function skipEntrance() {
  const open = close;
  open?.();
  return !!open;
}
function welcome() {
  const p = seats(),
    many = audience().toLocaleString('tr-TR');
  return p < 10
    ? 'Tribünler neredeyse boş. Adını kimse bilmiyor.'
    : p < 60
      ? many + ' kişi seni merakla izliyor.'
      : many + ' kişi adını haykırıyor!';
}
// Milliseconds: the rival is announced, the gate goes up, the player steps out.
const read = 2000,
  haul = 1500,
  step = 450;
/** The iron gate rises on the arena behind it. Any click or key skips it. */
export function entrance(world: HTMLElement, done: () => void) {
  const r = rival();
  const el = document.createElement('div');
  el.className = 'entrance';
  el.innerHTML =
    '<div class="dusk"></div>' +
    Array.from({ length: 16 }, (_, i) => '<i class="grit" style="left:' + (9 + ((i * 37) % 83)) + '%"></i>').join('') +
    '<div class="herald"><h2>' +
    r.name +
    '</h2><b>' +
    r.title +
    '</b><p>“' +
    (['', 'Bana elini uzatmıştın. Yine de kolay olmayacak.', 'Beni tribüne güldürdün. Bugün sıra sende.'][s.fates?.[r.i] ?? 0] ||
      r.quote) +
    '”</p><p>' +
    quirks[r.i] +
    '</p><small>' +
    welcome() +
    '</small></div>';
  const timer = window.setTimeout(() => close?.(), read + haul + step);
  close = () => {
    close = undefined;
    clearTimeout(timer);
    el.remove();
    done();
  };
  el.addEventListener('click', (e) => {
    e.stopPropagation();
    skipEntrance();
  });
  world.append(el);
  const { width, height } = el.getBoundingClientRect(),
    gate = portcullis(width, height),
    arch = archway(width, height),
    [dusk, herald] = el.querySelectorAll<HTMLElement>('.dusk, .herald');
  dusk.after(gate, arch);
  const hold = { fill: 'both' } as const;
  gate.animate(
    Array.from({ length: 61 }, (_, i) => ({ transform: `translateY(${-hoist(i / 60) * 101}%)` })),
    { ...hold, delay: read, duration: haul },
  );
  dusk.animate([{ opacity: 1 }, { opacity: 0 }], { ...hold, delay: read + 200, duration: haul - 200, easing: 'ease-in' });
  herald.animate(
    [
      { opacity: 0, transform: 'scale(1.12)' },
      { opacity: 1, transform: 'none', offset: 0.13, easing: 'linear' },
      { opacity: 1, transform: 'none', offset: 0.88 },
      { opacity: 0, transform: 'none' },
    ],
    { ...hold, duration: read + 150, easing: 'ease-out' },
  );
  // Walking out: the arch passes by on both sides.
  arch.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(1.5)', opacity: 1, offset: 0.7 }, { transform: 'scale(1.75)', opacity: 0 }], {
    ...hold,
    delay: read + haul - 150,
    duration: step + 150,
    easing: 'ease-in',
  });
  // Every pull shakes some dust out of the slot.
  el.querySelectorAll('.grit').forEach((bit, i) =>
    bit.animate(
      [{ opacity: 0.9, transform: 'none' }, { opacity: 0.7, transform: `translate(${((i % 5) - 2) * 6}px, ${height * 0.5}px)`, offset: 0.8 }, { opacity: 0, transform: `translateY(${height * 0.8}px)` }],
      { delay: read + (i % 5) * (haul / 5), duration: 700 + 40 * (i % 7), easing: 'cubic-bezier(.4,0,1,.7)' },
    ),
  );
}
