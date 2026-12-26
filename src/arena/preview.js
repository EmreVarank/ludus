import * as T from 'three';
import { playable, loaded } from './bodies.js';
import { lighting } from './gladiator.js';
import { turns } from './turns.js';

let renderer,
  unavailable = false;
const cache = new Map();
const line = turns();
/** Work that can wait until the portraits on screen are drawn. */
export const afterPortraits = (job) => line(line, job);

// Reuse one WebGL context for all the inspection views and roster thumbnails.
// An open wardrobe or creator owns a single live rig. Thumbnails hold only pixels.
let active;
// The visible canvases are 2D copies. The shared offscreen renderer is the
// only one that receives context loss, including while portraits are queued.
const originals = new WeakMap();
function disablePreviews() {
  unavailable = true;
  active?.dispose();
  cache.clear();
  for (const canvas of document.querySelectorAll('canvas.model-view')) {
    const fallback = originals.get(canvas);
    if (fallback) canvas.parentElement.replaceChildren(...fallback);
  }
  renderer?.dispose();
  renderer = undefined;
}
function controls(host, canvas, rotate) {
  const nav = document.createElement('div');
  nav.className = 'orbit';
  for (const [sign, label] of [
    [-1, 'Sola döndür'],
    [1, 'Sağa döndür'],
  ]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = sign < 0 ? '‹' : '›';
    button.setAttribute('aria-label', label);
    button.onclick = () => rotate((sign * Math.PI) / 5);
    nav.append(button);
  }
  host.append(nav);
  let origin;
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    origin = e.clientX;
  };
  canvas.onpointermove = (e) => {
    if (!canvas.hasPointerCapture(e.pointerId)) return;
    rotate(((origin - e.clientX) * 5) / canvas.clientWidth);
    origin = e.clientX;
  };
}
export function preview(host, style, mode = 'body', angle = 0, animated = false) {
  if (!host || unavailable || !loaded(style)) return;
  const wardrobe = mode === 'wardrobe',
    interactive = wardrobe || mode === 'body' || mode === 'face';
  if (active && (interactive || !active.canvas.isConnected)) active.dispose();
  const face = mode === 'face',
    small = mode === 'icon',
    close = face || small;
  const key = JSON.stringify([style, mode, angle]);
  const canvas = document.createElement('canvas');
  const fallback = originals.get(host.querySelector('canvas.model-view')) ?? [...host.childNodes];
  originals.set(canvas, fallback);
  canvas.className = 'model-view';
  canvas.setAttribute('aria-hidden', 'true');
  const size = wardrobe ? 576 : interactive ? 760 : small ? 196 : mode === 'mini' ? 176 : 420;
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d');
  if (!interactive && cache.has(key)) {
    c.drawImage(cache.get(key), 0, 0);
    host.replaceChildren(canvas);
    return;
  }
  if (interactive) return render();
  // Hold the place now and draw in turn. The illustration comes back if WebGL fails.
  host.replaceChildren(canvas);
  line(host, () => {
    if (!host.isConnected || !host.contains(canvas)) return;
    if (host.closest('dialog:not([open])')) return;
    // The featured rival is also in the ladder. Both jobs can be queued
    // before either portrait has reached the cache.
    if (cache.has(key)) {
      c.drawImage(cache.get(key), 0, 0);
      return;
    }
    if (!unavailable) render();
    if (unavailable) host.replaceChildren(...fallback);
  });

  function render() {
    const scene = new T.Scene();
    let frame, observer, actor;
    const dialog = host.closest('dialog');
    function dispose() {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      dialog?.removeEventListener('close', dispose);
      if (active?.canvas === canvas) active = undefined;
      actor?.release();
      actor = undefined;
    }
    try {
      if (!renderer) {
        renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
        renderer.domElement.addEventListener('webglcontextlost', disablePreviews, { once: true });
        renderer.toneMapping = T.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.07;
      }
      actor = playable(style);
      if (!actor) return;
      actor.root.position.x = 0;
      scene.add(actor.root);
      lighting(scene);
      const h = style.height;
      const startAngle = close ? 0.14 : 0.34;
      let aim = angle + startAngle;
      const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 12);
      const span = close
        ? (style.gear[2] ? 0.65 : small ? 0.442 : 0.51) * h
        : wardrobe || mode === 'mini'
          ? (style.gear[2] === 2 ? 2.08 : 1.88) * h
          : 2.09;
      cam.zoom = 2 / span;
      cam.updateProjectionMatrix();
      const t0 = performance.now();
      let last = -100,
        visible = true;
      const socket = new T.Vector3();
      function draw(now) {
        last = now;
        const t = animated ? (now - t0) / 1000 : 0;
        actor.pose('Display', t % 3.6, 1, t);
        actor.helmet.getWorldPosition(socket);
        const y = close ? socket.y - (style.gear[2] ? -0.012 : 0.042) * h : span * 0.465;
        const x = close ? socket.x : 0.027;
        cam.position.set(x + 5 * Math.cos(aim), y + (close ? 0.09 : 0.31), 5 * Math.sin(aim));
        cam.lookAt(x, y, 0);
        if (renderer.domElement.width !== size) renderer.setSize(size, size, false);
        renderer.render(scene, cam);
        c.clearRect(0, 0, size, size);
        c.drawImage(renderer.domElement, 0, 0);
      }
      draw(t0);
      host.replaceChildren(canvas);
      if (!interactive) {
        dispose();
        if (cache.size >= 24) cache.delete(cache.keys().next().value);
        cache.set(key, canvas);
        return;
      }
      if (!wardrobe && !animated) return dispose();
      active = { canvas, dispose };
      dialog?.addEventListener('close', dispose);
      if (wardrobe)
        controls(host, canvas, (delta) => {
          aim += delta;
          dialog.dataset.angle = String(aim - startAngle);
          draw(performance.now());
        });
      if (animated) {
        observer = new IntersectionObserver(([entry]) => {
          visible = entry.isIntersecting;
        });
        observer.observe(host);
        function tick(now) {
          if (!host.isConnected || !host.contains(canvas)) return dispose();
          if (visible && now - last >= 30) draw(now);
          frame = requestAnimationFrame(tick);
        }
        frame = requestAnimationFrame(tick);
      }
    } catch (e) {
      dispose();
      disablePreviews();
      console.warn('Karakterin çizimi kullanılıyor.', e);
    }
  }
}
