import type { Scene, TurnEffect } from '../model';
import { s, seats, fightHour } from '../rules';
import { playerOutfit, rivalOutfit } from '../appearance';
import { loaded } from './bodies.js';
import { mount } from './scene.js';
import { drills } from './motion';
import { exchange, type Beat, type Shot } from './exchange';
import { tremor } from './impact.js';
import { closeness, feat, gloom, landing, pace, roar } from './finale';
import { stamp } from '../stamp';
import { applyBeat } from './bars';
import { air, moods } from './mood';
import { resumeCanvasTurn } from './fallback';
import { soundBlow, soundLead } from '../music/player';

let stage: ReturnType<typeof mount>;
let screen: HTMLCanvasElement;
let styleKey = '';
let unavailable = false;
let active:
  | { scene: Scene; play: (i: number, plan: string, fx: TurnEffect) => void; lost: () => void }
  | undefined;
function loseArena() {
  unavailable = true;
  const current = active;
  active = undefined;
  screen.remove();
  stage.backdrop.remove();
  try {
    stage.dispose();
  } finally {
    current?.lost();
  }
}
function updateBars(state: Scene, b: Beat) {
  applyBeat(state, b.target, b.amount, b.type === 'heal');
}
function accent(state: Scene, b: Beat, dt: number, top: number, plain = false) {
  const { c, w, h, floor } = state;
  const x = w / 2 + (b.target ? 1 : -1) * Math.min(0.26 * w, 0.29 * h);
  const m = Math.min(w / 4.25, h / 3.95);
  const y = floor - 1.13 * m,
    dust = b.type === 'sand',
    magic = b.type === 'magic' || dust,
    heal = b.type === 'heal';
  const color = dust ? '#d9a860' : magic ? '#86eaff' : heal ? '#7ff2ae' : b.type === 'block' ? '#b4e8ff' : '#ffc068';
  c.save();
  if (magic || heal) {
    if (!dust) c.globalCompositeOperation = 'lighter';
    if (magic && dt < 0 && dt > -0.42) {
      for (let i = 0; i < 12; i++) {
        const f = Math.max(0, 1 + (dt - i * 0.009) / 0.42);
        const xx = w - x + (2 * x - w) * f;
        ball(xx, y - 0.67 * m * Math.sin(Math.PI * f), m * (0.22 - i * 0.014));
      }
    }
    if (dt >= 0 && dt < 0.52) {
      c.globalAlpha = 1 - dt / 0.52;
      ball(x, y, m * 0.59);
      for (let i = 0; i < 19; i++) {
        const angle = i * 2.39,
          r = (0.23 + 0.83 * dt) * m;
        ball(x + Math.cos(angle) * r, y + m * (Math.sin(angle) * 0.59 + 0.37 - 1.73 * dt), m * 0.082);
      }
    }
    c.globalCompositeOperation = 'source-over';
  }
  function ball(px: number, py: number, r: number) {
    const g = c.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, dust ? '#f6e2b4' : '#faffff');
    g.addColorStop(0.27, color);
    g.addColorStop(1, color + '00');
    c.fillStyle = g;
    c.fillRect(px - r, py - r, 2 * r, 2 * r);
  }
  // The seal of the last blow hangs where the number would.
  if (!plain && dt >= 0 && dt < 0.55) {
    c.globalAlpha = Math.min(1, (0.55 - dt) / 0.18);
    const amount = (b.critical ? 'Kritik  ' : '') + (b.amount ? (heal ? '+' : '−') + b.amount : dust ? 'Kum!' : 'Blok');
    const ty = Math.max(top + 25, floor - m * (1.95 + dt * 0.82));
    c.font = 'bold ' + Math.max(21, m * (b.critical ? 0.27 : 0.21)) + 'px Cinzel, Georgia';
    c.textAlign = 'center';
    c.lineWidth = 5;
    c.lineJoin = 'round';
    c.strokeStyle = '#2a110b';
    c.fillStyle = color;
    c.strokeText(amount, x, ty);
    c.fillText(amount, x, ty);
  }
  c.restore();
}
function ready(
  look: Parameters<typeof mount>[1] & {},
  key: string,
  attach?: (canvas: HTMLCanvasElement) => void,
) {
  if (!stage) {
    const canvas = document.createElement('canvas');
    canvas.className = 'combatants';
    canvas.setAttribute('aria-hidden', 'true');
    attach?.(canvas);
    stage = mount(canvas, look);
    screen = canvas;
    canvas.addEventListener('webglcontextlost', loseArena, { once: true });
  } else if (key !== styleKey) stage.dress(look);
  styleKey = key;
}
/** Build the coming fight while its card is open. A failure here is left to `startLive`. */
export function warmLive(enemy: number) {
  if (unavailable || active) return;
  const look = [playerOutfit(s), rivalOutfit(enemy)],
    key = JSON.stringify(look);
  if (key === styleKey || !look.every(loaded)) return;
  try {
    ready(look, key);
    stage.warm(document.getElementById('world')).catch(() => {});
  } catch (error) {
    console.warn('Arena önceden hazırlanamadı.', error);
  }
}
/** Darius fights on without the shield once it is broken. */
function looks(enemy: number) {
  const foe = rivalOutfit(enemy);
  if ((s.fight?.cracks ?? 0) >= 2) foe.gear = foe.gear!.map((v, i) => (i === 5 ? 0 : v));
  return [playerOutfit(s), foe];
}
export function startLive(state: Scene, finish: () => void, resume: () => void) {
  active = undefined;
  if (unavailable) return false;
  const { el, c, calm } = state;
  const arena = el.parentElement!;
  const look = looks(state.enemy - 3),
    key = JSON.stringify(look);
  if (!look.every(loaded)) return false;
  try {
    if (stage) el.before(stage.backdrop, screen);
    ready(look, key, (canvas) => el.before(canvas));
    stage.resize();
  } catch (error) {
    console.warn('Arena 2D görünümde açıldı.', error);
    unavailable = true;
    screen?.remove();
    el.parentElement?.querySelector('.terraces')?.remove();
    return false;
  }
  // A shade between the stands and the fighters. Only the last blow darkens the arena.
  const shade = document.createElement('div');
  shade.className = 'gloom';
  const mood = air(state.enemy - 3, calm);
  screen.before(mood, shade);
  let great: { at: number; name: string; last: boolean; shown?: boolean } | undefined,
    dark = 0;
  let seq: ReturnType<typeof exchange> | undefined;
  let turn: { index: number; plan: string; fx: TurnEffect; won: boolean } | undefined;
  let elapsed = 0,
    cursor = 0,
    heard = 0,
    prev = 0,
    lastDraw = 0,
    loser = -1,
    top = 0;
  let frame = 0,
    marked = true;
  // Seconds in the air for each lost helmet. A restored fight finds them on the ground.
  const shed = [0, 1].map((i) => (s.fight?.bare?.[i] ? 99 : undefined)) as (number | undefined)[];
  const last = () => (loser >= 0 && seq ? elapsed - seq.beats.at(-1)!.at : -9);
  const crowd = seats() / 100,
    hour = fightHour();
  const ob = new ResizeObserver(() => {
    if (el.isConnected && active?.scene === state) {
      rattle();
      stage.resize();
      lastDraw = 0;
      if (calm) draw(0);
    }
  });
  ob.observe(el);
  // The whole picture shakes together, so the feet never slide over the painted sand.
  function rattle(shot?: Shot, time = 0) {
    const { x, y, scale } = tremor(shot?.move ?? 'quick', time, { shot }, calm || !shot);
    const size = Math.min(state.w, state.h);
    const near = calm || !shot ? 0 : closeness(last());
    const zoom = scale * (1 + 0.24 * near);
    // Lean toward the fighters. The whole picture grows, so nothing slides over the painted sand.
    const rise = near * 0.24 * (0.5 - state.floor / state.h + 0.2) * state.h;
    const next = zoom === 1 ? '' : `translate(${x * size}px, ${y * size + rise}px) scale(${zoom})`;
    if (arena.style.transform !== next) arena.style.transform = next;
  }
  function stop() {
    cancelAnimationFrame(frame);
    rattle();
    ob.disconnect();
    state.ob?.disconnect();
  }
  /** Shows gear lost in the last turn. */
  function redress() {
    const next = looks(state.enemy - 3),
      key = JSON.stringify(next);
    if (key === styleKey) return false;
    stage.dress(next);
    styleKey = key;
    return true;
  }
  function play(index: number, plan: string, fx: TurnEffect) {
    if (calm) {
      if (s.result) {
        stop();
        active = undefined;
      } else {
        const changed = redress();
        for (const side of fx.bared ?? []) shed[side] = 99;
        if (changed || fx.bared?.length) draw(0);
      }
      window.setTimeout(finish, 100);
      return;
    }
    el.parentElement!.classList.add('busy');
    turn = { index, plan, fx, won: !!s.result?.win };
    seq = exchange(index, plan, fx, turn.won);
    loser = s.result ? (s.result.win ? 1 : 0) : -1;
    great = undefined;
    for (const b of seq.beats) {
      const end = turn.won && b === seq.beats.at(-1),
        name = feat(b, index, plan, fx.finisher, end);
      if (name) great = { at: b.at, name, last: end };
    }
    if (loser >= 0) seq.duration = Math.max(seq.duration, seq.beats.at(-1)!.at + 2.2 + landing);
    prev = performance.now();
  }
  function draw(now: number) {
    // Measure the layout at rest. Reading it during a shake would lay the page out twice a frame.
    if (!arena.style.transform) top = state.tip.getBoundingClientRect().bottom;
    const shot = seq?.shots.find((a) => elapsed < a.start + a.length) ?? seq?.shots.at(-1);
    const move = shot?.move ?? 'quick';
    const time = shot ? Math.min(1, (elapsed - shot.start) / shot.length) * drills[move].duration : 0;
    const floor = Math.min(0.806, state.floor / state.h - 0.021);
    if (!lastDraw) {
      // On short phones the second row of actions pushes both feet above the painted sand.
      el.parentElement!.style.setProperty('--arena-height', Math.max(1, (1.068 - floor) / 0.326) * 100 + '%');
    }
    const crown = Math.min(floor - 0.28, top / state.h - 0.025);
    const since = elapsed - (seq?.beats.at(-1)?.at ?? 0);
    stage.paint(move, time, now / 1000, 0, calm, {
      ...shot,
      floor,
      crown,
      occupancy: crowd,
      hour,
      tone: moods[state.enemy - 3].rim,
      exposed: shot?.exposed,
      flip: shot?.flip,
      action: shot?.action,
      strike: shot?.strike,
      guard: shot?.guard,
      shot,
      loser,
      shed,
      cheer: Math.max(roar(last()), 0.13 * Math.max(0, (s.fight?.crowd ?? 0) - 2)),
      fall: loser < 0 ? 0 : Math.min(1, Math.max(0, since / 1.35)),
    });
    // Touching the layer makes the browser upload it again, so an empty one is left alone.
    if (marked) c.clearRect(0, 0, state.w, state.h);
    marked = false;
    if (seq)
      for (const beat of seq.beats) {
        const dt = elapsed - beat.at;
        if (dt < -0.42 || dt > 0.55) continue;
        accent(state, beat, dt, top, great?.last && beat.at === great.at);
        marked = true;
      }
    // Only the opacity changes, so the browser never paints these layers again.
    const wanted = great?.last ? gloom(elapsed - great.at) : 0;
    if (wanted !== dark) {
      dark = wanted;
      shade.style.opacity = String(dark);
    }
    if (great && !great.shown && elapsed >= great.at) {
      great.shown = true;
      // It fades on its own clock, so the end of the turn cannot cut it short.
      stamp(arena, great.name, great.last ? { kind: 'last', seconds: 2.5 } : { seconds: 1.15 });
    }
    rattle(shot, time);
  }
  function loop(now: number) {
    if (!el.isConnected || active?.scene !== state) {
      stop();
      return;
    }
    const jump = Math.max(0, (now - prev) / 1000);
    const step = Math.min(0.095, jump) * (calm ? 1 : pace(last()));
    // A turn can end while the helmet is still in the air.
    for (const i of [0, 1]) if (shed[i] !== undefined) shed[i]! += step;
    if (seq) {
      elapsed += step;
      if (loser >= 0 && last() > -0.34) arena.classList.add('finale');
      // Ask for the sound early by the delay of the sound card, so it lands with the picture.
      // On a stalled frame the fight runs slower than the clock and an early sound would run ahead.
      const lead = jump > 0.095 ? 0 : soundLead();
      for (let b; (b = seq.beats[heard]) && elapsed + lead >= b.at; heard++)
        soundBlow(b, state.kits, b.at - elapsed - lead);
      const beat = seq.beats[cursor];
      if (beat && elapsed >= beat.at) {
        elapsed = beat.at;
        updateBars(state, beat);
        cursor++;
        if (beat.amount && beat.type !== 'heal' && turn?.fx.bared?.includes(beat.target)) shed[beat.target] ??= 0;
      }
      if (elapsed >= seq.duration) {
        if (s.result) {
          stop();
          active = undefined;
          finish();
          return;
        }
        seq = turn = great = undefined;
        redress();
        elapsed = cursor = heard = lastDraw = 0;
        rattle();
        finish();
      }
    }
    prev = now;
    if (!lastDraw || now - lastDraw >= 30 || seq || shed.some((t) => t! < 2)) {
      draw(calm ? 0 : now);
      lastDraw = now;
    }
    if (!calm) frame = requestAnimationFrame(loop);
  }
  function lost() {
    cancelAnimationFrame(frame);
    ob.disconnect();
    rattle();
    arena.style.removeProperty('--arena-height');
    shade.remove();
    mood.remove();
    if (!el.isConnected) return;
    if (turn && seq) {
      state.turn = resumeCanvasTurn(
        turn.index,
        turn.plan,
        turn.fx,
        turn.won,
        seq,
        elapsed,
        cursor,
        performance.now(),
      );
    }
    resume();
  }
  active = { scene: state, play, lost };
  loop(performance.now());
  return true;
}
export function liveTurn(scene: Scene, index: number, plan: string, fx: TurnEffect) {
  if (!active || active.scene !== scene) return false;
  active.play(index, plan, fx);
  return true;
}
