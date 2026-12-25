import * as T from 'three';
import { fighter } from './fighter.js';
import { sample } from './motion';
import { ink } from './forge.js';

let renderer,
  unavailable = false;
const cache = new Map();

// Reuse one WebGL context for all the inspection views and roster thumbnails.
// An open wardrobe or creator owns a single live rig. Thumbnails hold only pixels.
let active;
function poseForInspection(actor, t, style) {
  const p = sample('quick', 0, 0, t);
  const weight = Math.sin(0.93 * t),
    breath = Math.sin(2.16 * t - 0.54);
  const inspect = Math.pow(Math.max(0, Math.cos(0.73 * t + 1.9)), 5);
  p.hipX = 0.025 * weight;
  p.hipY = 0.91 + 0.009 * breath;
  p.lean = -0.024 + 0.026 * weight;
  p.twist = -0.115 + 0.065 * Math.sin(0.94 * t) + 0.16 * inspect;
  p.handX = 0.22 + 0.04 * weight + 0.155 * inspect;
  p.handY = 0.85 + 0.018 * breath + 0.26 * inspect;
  p.handZ = 0.375 * style.build + 0.073;
  p.pitch = -0.78 + 0.04 * Math.sin(2.2 * t) + 1.78 * inspect;
  p.shieldX = 0.22 + 0.03 * weight;
  p.shieldY = (style.gear[5] ? 1 : 0.876) + 0.019 * breath - 0.036 * inspect;
  p.shieldZ = -0.39 * style.build;
  p.yaw = -0.39 + 0.09 * weight;
  actor(p, t);
  actor.kit.sword.rotation.y = -1.17 + 0.5 * inspect;
  actor.kit.sword.rotateY(0.18 - 0.17 * inspect);
  actor.helm.rotation.y = -0.17 + 0.12 * Math.sin(t * 0.93) - 0.41 * inspect;
  actor.helm.rotation.z = -0.026 + 0.016 * breath - 0.15 * inspect;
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
  if (!host || unavailable) return;
  const wardrobe = mode === 'wardrobe',
    interactive = wardrobe || mode === 'body' || mode === 'face';
  if (active && (interactive || !active.canvas.isConnected)) active.dispose();
  const face = mode === 'face',
    small = mode === 'icon',
    close = face || small;
  const key = JSON.stringify([style, mode, angle]);
  const canvas = document.createElement('canvas');
  canvas.className = 'model-view';
  canvas.setAttribute('aria-hidden', 'true');
  const size = wardrobe ? 576 : interactive ? 760 : small ? 196 : mode === 'mini' ? 176 : 420;
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d');
  if (!interactive && cache.has(key)) {
    c.putImageData(cache.get(key), 0, 0);
    host.replaceChildren(canvas);
    return;
  }
  const scene = new T.Scene();
  let frame, observer;
  const dialog = host.closest('dialog');
  function dispose() {
    cancelAnimationFrame(frame);
    observer?.disconnect();
    dialog?.removeEventListener('close', dispose);
    if (active?.canvas === canvas) active = undefined;
    scene.traverse((o) => o.geometry?.dispose());
  }
  try {
    if (!renderer) {
      renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
      renderer.toneMapping = T.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.07;
    }
    const actor = fighter(scene, 0, 0, style);
    const h = style.height;
    let aim = angle + (close ? 0.23 : 0.46);
    const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 12);
    const span = close
      ? style.gear[2] === 2
        ? 0.85
        : 0.59
      : mode === 'mini'
        ? 2.21 * h
        : wardrobe
          ? (style.gear[2] === 2 ? 2.13 : 1.92) * h
          : 2.34;
    cam.zoom = 2 / span;
    cam.updateProjectionMatrix();
    const t0 = performance.now();
    let last = -100,
      visible = true;
    function draw(now) {
      last = now;
      const t = animated ? (now - t0) / 1000 : 0;
      poseForInspection(actor, t, style);
      const y = close ? (actor.helm.position.y - 0.035) * h : span * 0.465;
      cam.position.set(5 * Math.cos(aim), y + (close ? 0.16 : 0.36), 5 * Math.sin(aim));
      cam.lookAt(0, y, 0);
      if (renderer.domElement.width !== size) renderer.setSize(size, size, false);
      const heat = ink.uniforms.heat.value;
      ink.uniforms.heat.value = 0;
      try {
        renderer.render(scene, cam);
      } finally {
        ink.uniforms.heat.value = heat;
      }
      c.clearRect(0, 0, size, size);
      c.drawImage(renderer.domElement, 0, 0);
    }
    draw(t0);
    host.replaceChildren(canvas);
    if (!interactive) {
      dispose();
      if (cache.size >= 24) cache.delete(cache.keys().next().value);
      cache.set(key, c.getImageData(0, 0, size, size));
      return;
    }
    if (!wardrobe && !animated) return dispose();
    active = { canvas, dispose };
    dialog?.addEventListener('close', dispose);
    if (wardrobe)
      controls(host, canvas, (delta) => {
        aim += delta;
        dialog.dataset.angle = String(aim - 0.46);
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
    unavailable = true;
    console.warn('Karakterin çizimi kullanılıyor.', e);
  }
}
