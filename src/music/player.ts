import { ensemble } from './ensemble.ts';
import { duration, pulse, score, type Setting } from './score.ts';
import { arenaDuration, arenaScore } from './arena.ts';
import { bank } from '../sound/bank';
import { cues, type Blow, type Kit } from '../sound/blows';

const storageKey = 'ludus-music';
const initial = { volume: 32, muted: false };
function preferences() {
  try {
    const p = JSON.parse(localStorage.getItem(storageKey) || 'null');
    if (Number.isInteger(p?.volume) && p.volume >= 1 && p.volume <= 100 && typeof p.muted === 'boolean')
      return { volume: Number(p.volume), muted: Boolean(p.muted) };
  } catch {
    /* Private browsing can disable storage. */
  }
  return { ...initial };
}
const prefs = preferences();
let current: Setting = 'city';
function createPlayer() {
  const ctx = new AudioContext({ latencyHint: 'playback' });
  const band = ensemble(ctx);
  const effects = bank(ctx);
  const city = { notes: score(), length: duration };
  const arena = { notes: arenaScore(), length: arenaDuration };
  let track = current === 'arena' ? arena : city;
  let resumeBar = 0;
  let index = 0,
    origin = ctx.currentTime + 0.075,
    timer = 0,
    stop = 0;
  // The sound card clock keeps notes aligned even when rendering a slow frame.
  function schedule() {
    const now = ctx.currentTime;
    const { notes, length } = track;
    if (now - origin >= length) {
      origin += Math.floor((now - origin) / length) * length;
      index = 0;
    }
    while (origin + notes[index].at < now + 0.75) {
      const n = notes[index++];
      const at = origin + n.at;
      if (at >= now - 0.02) band.note(n, Math.max(at, now));
      if (index === notes.length) {
        origin += length;
        index = 0;
      }
    }
  }
  function mix(setting: Setting) {
    band.mix(setting);
    const next = setting === 'arena' ? arena : city;
    if (track === next) return;
    const now = ctx.currentTime;
    // Resume the city at the next downbeat. A new duel always starts with the call.
    if (track === city) {
      const bar = 6 * pulse;
      const position = (now - origin + duration) % duration;
      resumeBar = (Math.ceil(position / bar) * bar) % duration;
    }
    track = next;
    origin = now + 0.075 - (track === arena ? 0 : resumeBar);
    index = 0;
    schedule();
  }
  ctx.onstatechange = () => {
    clearInterval(timer);
    if (ctx.state === 'running') {
      schedule();
      timer = window.setInterval(schedule, 145);
    }
  };
  band.mix(current);
  function update() {
    clearTimeout(stop);
    const paused = prefs.muted || document.hidden;
    for (const gain of [band.volume, effects.volume])
      gain.setTargetAtTime(paused ? 0 : prefs.volume * 0.008, ctx.currentTime, paused ? 0.024 : 0.085);
    if (paused) {
      stop = window.setTimeout(() => {
        void ctx.suspend().catch(() => {});
      }, 160);
    } else if (ctx.state !== 'running') {
      void ctx.resume().catch(() => {});
    }
  }
  // Some browsers start running before the statechange listener is installed.
  if (ctx.state === 'running') {
    schedule();
    timer = window.setInterval(schedule, 145);
  }
  return { ctx, update, mix, effects };
}
let player: ReturnType<typeof createPlayer> | undefined;
let failed = false;
export function startMusic() {
  if (failed || prefs.muted || document.hidden || player?.ctx.state === 'running') return;
  try {
    player ??= createPlayer();
    player.update();
  } catch {
    failed = true;
  }
}
export function musicScene(setting: Setting) {
  if (setting === current) return;
  current = setting;
  player?.mix(setting);
}
/** Seconds between asking for a sound and hearing its blow. Every recording has 10 ms before the hit. */
export const soundLead = () => Math.min(0.12, player?.ctx.outputLatency || player?.ctx.baseLatency || 0) + 0.01;
/** Sound one contact of the fight. Muted, hidden or not yet started audio skips it instead of queueing it. */
export function soundBlow(blow: Blow, kits: readonly Kit[], delay = 0) {
  if (!player || prefs.muted || document.hidden || player.ctx.state !== 'running') return;
  player.effects.play(cues(blow, kits), player.ctx.currentTime + Math.max(0, delay));
}
document.addEventListener('visibilitychange', () => player?.update());

function sync() {
  const slider = document.querySelector<HTMLInputElement>('#music-volume');
  const button = document.querySelector<HTMLButtonElement>('#music-switch');
  const value = document.querySelector<HTMLOutputElement>('#music-value');
  if (!slider || !button || !value) return;
  slider.value = String(prefs.muted ? 0 : prefs.volume);
  value.value = '%' + slider.value;
  button.setAttribute('aria-pressed', String(!prefs.muted));
  button.textContent = prefs.muted ? 'Kapalı' : 'Açık';
  if (failed) {
    button.textContent = 'Ses yok';
    slider.disabled = button.disabled = true;
  }
}
function apply() {
  if (!player) startMusic();
  else player.update();
  sync();
  try {
    localStorage.setItem(storageKey, JSON.stringify(prefs));
  } catch {
    /* keep session preference */
  }
}
export function toggleMusic() {
  prefs.muted = !prefs.muted;
  apply();
  return failed ? 'Tarayıcı sesi desteklemiyor.' : prefs.muted ? 'Ses kapalı' : 'Ses açık';
}
export function musicRow() {
  return `<div class="row music-row">
    <svg width="38" height="38" viewBox="0 0 44 44" fill="none" stroke="#efbf69" stroke-width="2" aria-hidden="true">
      <path stroke-width="3.5" d="M12 6C2 11 19 20 12 27Q8 37 22 37Q36 37 32 27C25 20 42 11 32 6"/>
      <path d="M9 12H35M13 28H31M15 39H29M17 12V28M22 12V28M27 12V28"/>
    </svg>
    <div class="info"><strong>Ses</strong> <output id="music-value" for="music-volume"></output>
      <small>Müzik ve dövüş · ${current === 'arena' ? 'Kum ve Tunç' : 'Avluda Akşam'}</small>
      <input id="music-volume" type="range" min="0" max="100" aria-label="Müzik ve dövüş sesi">
    </div>
    <button class="btn" id="music-switch" aria-label="Ses" aria-keyshortcuts="M" title="Ses (M)"></button>
  </div>`;
}
export function bindMusic() {
  sync();
  document.querySelector<HTMLButtonElement>('#music-switch')!.onclick = () => toggleMusic();
  document.querySelector<HTMLInputElement>('#music-volume')!.oninput = (e) => {
    const volume = (e.target as HTMLInputElement).valueAsNumber;
    prefs.muted = !volume;
    if (volume) prefs.volume = volume;
    apply();
  };
}
