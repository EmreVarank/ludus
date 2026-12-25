import type { Scene, TurnEffect } from '../model';
import { s, seats } from '../rules';
import { mount, type Outfit } from './scene.js';
import { drills } from './motion';
import { exchange, type Beat } from './exchange';

let stage: ReturnType<typeof mount>;
let screen: HTMLCanvasElement;
let styleKey = '';
let unavailable = false;
let active: { scene: Scene; play: (i: number, plan: string, fx: TurnEffect) => void } | undefined;
function uniforms(id: number): Outfit[] {
  const palettes = ['#a9221c', '#167d81', '#305595', '#693c92'];
  const teams = ['#19594f', '#97421f', '#183b87', '#a81832', '#422863', '#852318'];
  const alloys = ['#7795a1', '#a86a34', '#536471', '#d3a052', '#342e31', '#d3a052'];
  return [
    {
      dye: palettes[s.look],
      metal: ['#a86a34', '#a86a34', '#7795a1', '#536471', '#d3a052'][s.gear[1]],
      gold: s.gear[2] === 2 ? '#f4c870' : '#d3a052',
      skin: s.look === 2 ? '#955033' : '#cc7748',
    },
    {
      dye: teams[id],
      build: [0.9, 1.14, 1.01, 0.96, 1.08, 1.16][id],
      crest: [0.242, 0.325, 0.266, 0.35, 0.295, 0.384][id],
      metal: alloys[id],
      gold: id === 5 || id === 1 ? '#f4c870' : '#b0c8d2',
      skin: id === 2 ? '#874a33' : '#b26a42',
    },
  ];
}
function updateBars(state: Scene, b: Beat) {
  const target = b.target;
  const hp = (state.hp[target] += b.type === 'heal' ? b.amount : -b.amount);
  const max = state.caps[target];
  const bar = state.bars[target];
  bar.querySelector('div')!.style.width = (hp * 100) / max + '%';
  bar.querySelector('b')!.textContent = hp + ' / ' + max;
  bar.setAttribute('aria-label', 'Can ' + hp + ' / ' + max);
}
function accent(state: Scene, b: Beat, dt: number) {
  const { c, w, h, floor } = state;
  const x = w / 2 + (b.target ? 1 : -1) * Math.min(0.26 * w, 0.29 * h);
  const m = Math.min(w / 4.25, h / 3.95);
  const y = floor - 1.13 * m,
    magic = b.type === 'magic',
    heal = b.type === 'heal';
  const color = magic ? '#86eaff' : heal ? '#7ff2ae' : b.type === 'block' ? '#b4e8ff' : '#ffc068';
  c.save();
  if (magic || heal) {
    c.globalCompositeOperation = 'lighter';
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
    g.addColorStop(0, '#faffff');
    g.addColorStop(0.27, color);
    g.addColorStop(1, color + '00');
    c.fillStyle = g;
    c.fillRect(px - r, py - r, 2 * r, 2 * r);
  }
  if (dt >= 0 && dt < 0.55) {
    c.globalAlpha = Math.min(1, (0.55 - dt) / 0.18);
    const amount = (b.critical ? 'Kritik  ' : '') + (b.amount ? (heal ? '+' : '−') + b.amount : 'Blok');
    const ty = Math.max(state.tip.getBoundingClientRect().bottom + 25, floor - m * (1.95 + dt * 0.82));
    c.font = 'bold ' + Math.max(21, m * (b.critical ? 0.27 : 0.21)) + 'px Georgia';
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
export function startLive(state: Scene, finish: () => void) {
  active = undefined;
  if (unavailable) return false;
  const { el, c, calm } = state;
  const look = uniforms(state.enemy - 3),
    key = JSON.stringify(look);
  try {
    if (!stage) {
      screen = document.createElement('canvas');
      screen.className = 'combatants';
      screen.setAttribute('aria-hidden', 'true');
      el.before(screen);
      stage = mount(screen, look);
      styleKey = key;
    } else {
      el.before(stage.backdrop, screen);
      if (key !== styleKey) {
        stage.dress(look);
        styleKey = key;
      }
    }
    stage.resize();
  } catch (error) {
    console.warn('Arena 2D görünümde açıldı.', error);
    unavailable = true;
    screen?.remove();
    el.parentElement?.querySelector('.terraces')?.remove();
    return false;
  }
  let seq: ReturnType<typeof exchange> | undefined;
  let elapsed = 0,
    cursor = 0,
    prev = 0,
    lastDraw = 0,
    loser = -1;
  const crowd = seats() / 100;
  const ob = new ResizeObserver(() => {
    if (el.isConnected) {
      stage.resize();
      lastDraw = 0;
      if (calm) draw(0);
    }
  });
  ob.observe(el);
  function stop() {
    ob.disconnect();
    state.ob?.disconnect();
  }
  function play(index: number, plan: string, fx: TurnEffect) {
    if (calm) {
      stop();
      window.setTimeout(finish, 100);
      return;
    }
    el.parentElement!.classList.add('busy');
    seq = exchange(index, plan, fx, !!s.result?.win);
    loser = s.result ? (s.result.win ? 1 : 0) : -1;
    prev = performance.now();
  }
  function draw(now: number) {
    const shot = seq?.shots.find((a) => elapsed < a.start + a.length) ?? seq?.shots.at(-1);
    const move = shot?.move ?? 'quick';
    const time = shot ? Math.min(1, (elapsed - shot.start) / shot.length) * drills[move].duration : 0;
    const floor = Math.min(0.806, state.floor / state.h - 0.021);
    if (!lastDraw) {
      // On short phones the second row of actions pushes both feet above the painted sand.
      el.parentElement!.style.setProperty('--arena-height', Math.max(1, (1.068 - floor) / 0.326) * 100 + '%');
    }
    const crown = Math.min(floor - 0.28, state.tip.getBoundingClientRect().bottom / state.h - 0.025);
    const since = elapsed - (seq?.beats.at(-1)?.at ?? 0);
    stage.paint(move, time, now / 1000, 0, calm, {
      floor,
      crown,
      occupancy: crowd,
      exposed: shot?.exposed,
      flip: shot?.flip,
      action: shot?.action,
      critical: shot?.beats.some((b) => b.critical && Math.abs(elapsed - b.at) < 0.32),
      loser,
      fall: loser < 0 ? 0 : Math.sin((Math.min(1, Math.max(0, (since - 0.08) / 0.49)) * Math.PI) / 2) ** 2,
    });
    c.clearRect(0, 0, state.w, state.h);
    if (seq)
      for (const beat of seq.beats) {
        const dt = elapsed - beat.at;
        if (dt >= -0.42 && dt <= 0.55) accent(state, beat, dt);
      }
  }
  function loop(now: number) {
    if (!el.isConnected || active?.scene !== state) {
      stop();
      return;
    }
    if (seq) {
      const jump = Math.max(0, (now - prev) / 1000);
      elapsed += Math.min(0.095, jump);
      const beat = seq.beats[cursor];
      if (beat && elapsed >= beat.at) {
        elapsed = beat.at;
        updateBars(state, beat);
        cursor++;
      }
      if (elapsed >= seq.duration + (loser < 0 ? 0 : 0.47)) {
        stop();
        active = undefined;
        finish();
        return;
      }
    }
    prev = now;
    if (!lastDraw || now - lastDraw >= 30 || seq) {
      draw(calm ? 0 : now);
      lastDraw = now;
    }
    if (!calm) requestAnimationFrame(loop);
  }
  active = { scene: state, play };
  loop(performance.now());
  return true;
}
export function liveTurn(scene: Scene, index: number, plan: string, fx: TurnEffect) {
  if (!active || active.scene !== scene) return false;
  active.play(index, plan, fx);
  return true;
}
