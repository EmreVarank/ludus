import { mount, sequences as drills, type Sequence as Drill } from './prototype.js';
import './arena.css';

const canvas = document.querySelector('canvas')!;
const bar = document.querySelector<HTMLInputElement>('#progress')!;
const toggle = document.querySelector<HTMLButtonElement>('#play')!;
const speed = document.querySelector<HTMLButtonElement>('#speed')!;
const camera = document.querySelector<HTMLButtonElement>('#camera')!;
const buttons = document.querySelectorAll<HTMLButtonElement>('[data-move]');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

async function start() {
  const stage = await mount(canvas);
  let inspect = 0;
  let move: Drill = 'quick',
    time = 0,
    clock = 0,
    angle = 0,
    target = 0,
    previous = 0,
    handle = 0,
    lastPaint = 0;
  let playing = false,
    dirty = true,
    rate = 1;
  let pointer: { id: number; x: number; angle: number } | null = null;
  function playback(state: boolean) {
    playing = state;
    const replay = time >= drills[move].duration;
    const label = state ? 'Duraklat' : replay ? 'Tekrar oynat' : 'Oynat';
    toggle.setAttribute('aria-label', label);
    toggle.title = label + ' (Boşluk)';
    toggle.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
      (state
        ? 'M5 4h5v16H5z M14 4h5v16h-5z'
        : replay
          ? 'M5 3v5A9 9 0 1 1 3 14h3a6 6 0 1 0 2-6l4 4H2V3z'
          : 'M6 3l14 9-14 9z') +
      '"/></svg>';
    dirty = true;
  }
  function launch(choice: Drill) {
    if (choice === 'fall') {
      inspect = 0;
      camera.textContent = 'Kamera';
    }
    move = choice;
    time = 0;
    previous = performance.now();
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.move === move));
    playback(true);
  }
  function step(now: number) {
    const dt = previous ? Math.min(0.08, Math.max(0, (now - previous) / 1000)) : 0;
    previous = now;
    const duration = drills[move].duration;
    if (angle !== target) {
      angle =
        calm.matches || Math.abs(target - angle) < 0.001
          ? target
          : angle + (target - angle) * (1 - Math.exp(-10 * dt));
      dirty = true;
    }
    if (playing) {
      const next = time + dt * rate;
      const hit = drills[move].strikes.find((e) => time < e.hit && e.hit < next);
      time = hit ? hit.hit : Math.min(next, duration);
      bar.value = String(Math.round((time * 1000) / duration));
      if (time >= duration) playback(false);
    }
    const idle = time === 0 || time === duration;
    if (!calm.matches && (idle || playing)) clock += dt * (playing ? rate : 1);
    if (dirty || playing || (idle && !calm.matches && now - lastPaint >= 30)) {
      stage.paint(move, time, clock, angle, calm.matches, inspect);
      lastPaint = now;
      dirty = false;
    }
    handle = requestAnimationFrame(step);
  }
  for (const b of buttons) b.onclick = () => launch(b.dataset.move as Drill);
  toggle.onclick = () => {
    if (time === 0 || time >= drills[move].duration) launch(move);
    else playback(!playing);
  };
  bar.oninput = () => {
    time = (Number(bar.value) * drills[move].duration) / 1000;
    playback(false);
  };
  speed.onclick = () => {
    rate = rate === 1 ? 0.5 : rate === 0.5 ? 0.25 : 1;
    speed.textContent = rate.toLocaleString('tr-TR') + '×';
  };
  camera.onclick = () => {
    inspect = (inspect + 1) % 4;
    camera.textContent = ['Kamera', 'Önden', 'Yandan', '3/4'][inspect];
    angle = target = 0;
    dirty = true;
  };
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointer = { id: e.pointerId, x: e.clientX, angle };
  };
  canvas.onpointermove = (e) => {
    if (pointer?.id !== e.pointerId) return;
    angle = target = Math.max(
      -0.65,
      Math.min(0.65, pointer.angle + ((e.clientX - pointer.x) * 2) / canvas.clientWidth),
    );
    dirty = true;
  };
  canvas.onlostpointercapture = () => {
    pointer = null;
  };
  document.addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
    if (/^[1234]$/.test(e.key)) buttons[Number(e.key) - 1].click();
    if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault();
      toggle.click();
    }
  });
  const resize = new ResizeObserver(() => {
    stage.resize();
    dirty = true;
  });
  resize.observe(canvas);
  document.addEventListener('visibilitychange', () => {
    previous = 0;
  });
  window.addEventListener('pagehide', (event) => {
    if (event.persisted) return;
    cancelAnimationFrame(handle);
    resize.disconnect();
    stage.dispose();
  });
  buttons[0].setAttribute('aria-pressed', 'true');
  playback(false);
  stage.paint(move, 0, 0, 0, calm.matches);
  handle = requestAnimationFrame(step);
}
start().catch(error => {
  console.error(error);
  document.querySelector<HTMLElement>('#error')!.hidden = false;
  document.querySelector('footer')!.hidden = true;
});
