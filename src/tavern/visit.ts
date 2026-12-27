import './tavern.css';
import { tie, s, isNight, maxEnergy, period, save } from '../rules';
import { active, badge, btn, openPanel, panel, town, world } from '../game';
import { playerOutfit } from '../appearance';
import { loaded } from '../arena/bodies.js';
import { musicScene } from '../music/player';
import { counter, door, route, seats, spotBy, type Point } from './layout';
import { answer, idle, mealPrice, taxDay, patrons, scene, guestsOfDay, type Guest } from './patrons';
import { openRoom, type Room } from './room.js';
import { breath } from './shared';

let root: HTMLElement | undefined,
  room: Room | undefined,
  guests: Guest[] = [],
  today = 0,
  person = 0,
  reply: ReturnType<typeof answer> = null,
  unavailable = false,
  frame = 0;

export const inTavern = () => !!root?.isConnected;
const quiet = () => s.calm || matchMedia('(prefers-reduced-motion:reduce)').matches;

/** Shows the room. Returns false when only the painted panel can be used. */
export function enterTavern() {
  if (inTavern()) {
    if (panel.open) closeTalk();
    return true;
  }
  const outfit = playerOutfit(s);
  if (unavailable || !window.WebGL2RenderingContext || !loaded(outfit)) return false;
  if (panel.open) panel.close();
  const visit = document.createElement('section');
  visit.className = 'room';
  visit.setAttribute('aria-label', 'Kızıl Amfora tavernası');
  visit.innerHTML =
    '<p class="opening" role="status">Taverna açılıyor…</p><div class="folk"></div><div class="hud"></div>';
  root = visit;
  world.className = 'tavern';
  world.replaceChildren(visit);
  guests = guestsOfDay(crowd());
  today = s.day;
  refreshTavern();
  // Let the message appear before the room is built.
  setTimeout(async () => {
    try {
      const opened = await openRoom(() => fail(visit, 'WebGL bağlantısı koptu'));
      if (root !== visit || !visit.isConnected) return;
      // Short steps, so the page keeps answering while the room is set up.
      const steps: (() => unknown)[] = [
        () => opened.setHour(hour()),
        () => opened.setGuests(guests),
        () => opened.enter(outfit, door, quiet()),
        () => opened.ready(),
      ];
      for (const step of steps) {
        await breath();
        if (root === visit && visit.isConnected) await step();
        // The player left meanwhile. A newer visit takes the room over as it is.
        if (root !== visit || !visit.isConnected) {
          if (!root) opened.leave();
          return;
        }
      }
      room = opened;
      visit.prepend(room.canvas);
      refreshTavern();
      room.draw(performance.now());
      visit.querySelector('.opening').remove();
      room.canvas.onclick = (e) => stroll(e);
      walk({ x: 1.05, z: 0.85 }, { x: counter.x, z: -2 }, () => {});
      frame = requestAnimationFrame(loop);
    } catch (error) {
      fail(visit, error);
    }
  }, 30);
  return true;
}
function fail(visit: HTMLElement, reason: unknown) {
  console.warn('Taverna panel olarak açıldı.', reason);
  // A loss between two visits is harmless. The next one builds the room again.
  if (root !== visit || !visit.isConnected) return;
  unavailable = true;
  leaveTavern();
  town();
  openPanel('tavern');
}
export function leaveTavern() {
  if (!root) return;
  cancelAnimationFrame(frame);
  room?.leave();
  room = undefined;
  root.remove();
  root = undefined;
  guests = [];
}
const crowd = () => (isNight() ? 9 : 5);
const hour = () => (isNight() ? 'night' : period() === 'İkindi' ? 'evening' : 'day');

let drawn = 0,
  walking = false,
  seen = '';
function loop(now: number) {
  if (!room || !inTavern()) return;
  frame = requestAnimationFrame(loop);
  // Other panels cover the room. A talk keeps it alive behind the words.
  if (document.hidden || (panel.open && !panel.classList.contains('speech'))) return;
  const size = innerWidth + 'x' + innerHeight;
  if (size !== seen) {
    seen = size;
    signs();
  } else if (!walking && (quiet() ? now - drawn < 500 : now - drawn < 30)) return;
  drawn = now;
  room.draw(now);
  root.querySelector<HTMLElement>('.folk').style.transform = 'translateX(' + -room.pan() + 'px)';
}
/** Puts a button over Livia and every guest, so they can also be reached by keyboard. */
function signs() {
  if (!room) return;
  const folk = root.querySelector('.folk'),
    focus = folk.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.do : '';
  folk.innerHTML = [...room.anchors()]
    .sort(([, a], [, b]) => a.x - b.x)
    .map(([i, { x, y, width, height }]) => {
      const name = i < 0 ? 'Livia' : patrons[i].name,
        news = i >= 0 && scene(i);
      return (
        '<button class="person' + (i < 0 ? ' keeper' : news ? ' news' : '') +
        '" data-do="approach:' + i + '" aria-label="' + name + ' ile konuş' + (news ? ', anlatacağı var' : '') +
        '" style="left:' + Math.round(x) + 'px;top:' + Math.round(y) + 'px;width:' + Math.round(Math.max(44, width)) +
        'px;height:' + Math.round(Math.max(44, height)) + 'px"><span>' + name + '</span>' + (news ? '<em>!</em>' : '') + '</button>'
      );
    })
    .join('');
  if (focus) folk.querySelector<HTMLElement>('[data-do="' + focus + '"]')?.focus();
}
/** Updates the money, the hour and the guests after anything changes in the save. */
export function refreshTavern() {
  musicScene(isNight() ? 'night' : 'city');
  root.querySelector('.hud').innerHTML =
    '<button class="badge exit" data-do="leave"><b aria-hidden="true">‹</b>Şehre çık</button><div class="resources">' +
    badge(isNight() ? 'moon' : 14, period(), 'sleep', 'Günü bitir') +
    '<span class="badge" title="Enerji"><b class="bolt">ϟ</b>' + s.energy + ' / ' + maxEnergy() + '</span>' +
    badge(12, s.gold, 'bag', 'Altın') +
    '</div>';
  if (!room) return;
  // People arrive in the evening. Those who already sit stay where they are.
  if (guests.length < crowd() || today !== s.day) {
    guests = guestsOfDay(crowd());
    today = s.day;
    room.setGuests(guests);
  }
  room.setHour(hour());
  if (!panel.open) room.listen(null);
  drawn = 0;
  signs();
}
function walk(to: Point, face: Point | null, done: () => void) {
  walking = true;
  room.walk(route(room.where(), to), face, () => {
    walking = false;
    done();
  });
}
function stroll(e: MouseEvent) {
  if (!room || panel.open) return;
  const box = room.canvas.getBoundingClientRect();
  const to = room.floorAt(e.clientX - box.left, e.clientY - box.top);
  if (to) walk(to, null, () => {});
}
export function approach(i: number) {
  if (!room) return;
  const guest = guests.find((g) => g.patron === i);
  if (i >= 0 && !guest) return;
  const seat = guest && seats[guest.seat];
  walk(seat ? spotBy(seat) : counter, seat ?? { x: counter.x, z: -2.2 }, () => {
    if (!inTavern()) return;
    person = i;
    reply = null;
    if (seat) room.listen(i);
    openPanel(seat ? 'guest' : 'livia');
  });
}
function closeTalk() {
  panel.querySelector<HTMLButtonElement>('.close')?.click();
}
export function guestPanel() {
  const { name, job } = patrons[person],
    now = reply ? null : scene(person);
  const html = reply
    ? '<p class="quote">' + reply.outcome + '</p><h3>' + reply.change + '</h3>' +
      (reply.felt ? '<p class="tie-change">' + reply.felt + '</p>' : '') +
      (reply.leveled ? '<p>Seviye atladın!</p>' : '') +
      '<footer>' + btn('Salona dön', 'city') + '</footer>'
    : now
      ? '<p class="quote">“' + now.text + '”</p><div class="tiles">' +
        now.choices
          .map(
            (c, i) =>
              '<button class="tile" data-do="answer:' + i + '" ' + (c.possible ? '' : 'disabled') + '><strong>' +
              c.label + '</strong><small>' + c.cost + '</small></button>',
          )
          .join('') +
        '</div>'
      : '<p class="quote">“' + idle(person) + '”</p><footer>' + btn('Salona dön', 'city') + '</footer>';
  return { head: name, lead: job, html };
}
export function answerGuest(i: number) {
  if (active !== 'guest' || reply) return;
  reply = answer(person, i);
  if (!reply) return;
  save();
  town();
  openPanel('guest');
}
export function liviaLine() {
  const price = mealPrice();
  if (taxDay() < 0) return 'Tullus’a ne söylediğini biliyorum. Sofra sana ' + price + ' altın.';
  if (tie('livia') < 0) return 'Yüzüme bakma öyle, kırgınım. Sofra sana ' + price + ' altın.';
  if (taxDay() > 0) return 'Tullus’a karşı arkamda durdun. Sofra sana ' + price + ' altın.';
  if (tie('livia') > 0) return 'Sen bizdensin. Sofra sana ' + price + ' altın.';
  if (s.love <= -8) return 'Salonda herkes senden söz ediyor. İyi şeyler değil.';
  if (s.fame >= 80) return s.name + '! Seni görmek için gelenler masaları doldurdu.';
  return isNight() ? 'Gecenin en kalabalık saati. Bir tabak ayırayım mı?' : 'Hoş geldin. Ocak yeni yandı, otur biraz.';
}
