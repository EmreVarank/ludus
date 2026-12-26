import * as T from 'three';
import { playable } from './bodies.js';
import { lighting } from './gladiator.js';
import { duel } from './choreography.js';
import { drills } from './motion';
import { impacts } from './impact.js';
import { portico } from './portico.js';
import { terraces } from './terraces';
export function mount(canvas, styles = []) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.VSMShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.07;
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-3, 3, 2, -1, 0.1, 25);
  const actors = [];
  let stage;
  function dress(next) {
    const pair = next.map((style, i) => playable(style, i));
    if (pair.some((a) => !a)) {
      pair.forEach((a) => a?.release());
      throw new Error('Eksik arena modeli');
    }
    actors.forEach((a) => a.release());
    actors.splice(0, actors.length, ...pair);
    actors.forEach((a) => scene.add(a.root));
    stage = duel(actors);
  }
  dress(styles);
  const frame = portico(scene);
  const arena = terraces(canvas);
  const sun = lighting(scene);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -3, right: 3, bottom: -3, top: 3, near: 0.5, far: 14 });
  sun.shadow.normalBias = 0.006;
  sun.shadow.radius = 3;

  const ground = new T.Mesh(
    new T.PlaneGeometry(16, 10),
    new T.ShadowMaterial({ color: 0x30150d, opacity: 0.49 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const impact = impacts(scene);
  let span = 0,
    aspect = 0;
  let width = 0, height = 0, ratio = 0;
  function resize(bounds = canvas) {
    const { clientWidth: w, clientHeight: h } = bounds;
    if (!w || !h) return;
    const scale = Math.min(1.65, window.devicePixelRatio, Math.sqrt(2250000 / (w * h)));
    if (width === w && height === h && scale === ratio) return;
    width = w;
    height = h;
    ratio = scale;
    arena.resize(w, h);
    renderer.setDrawingBufferSize(w, h, scale);
    aspect = w / h;
    span = Math.max(3.53, 3.89 / aspect);
  }
  resize();
  function paint(name, time, clock, angle, reduced, options = {}) {
    const {
      floor = 0,
      crown = 0,
      occupancy = 1,
    } = options;
    const drill = drills[name];
    const blow = impact.pose(stage, actors, name, time, clock, options, reduced);
    const { dt, force } = blow ?? { dt: 1, force: 0 };
    const push = reduced ? 0 : Math.sin((Math.PI * time) / drill.duration) ** 2;
    const view = (floor ? Math.max(2.58 / (floor - crown), 3.98 / aspect) : span) * (1 - 0.038 * push);
    const center = floor ? (floor - 0.5) * view : aspect <= 1 ? 0.217 * span : 0.96;
    const side = blow?.from ? -1 : 1;
    arena.draw(clock, dt, force, occupancy, reduced, floor || 0.77, side, view);
    camera.top = view / 2;
    camera.bottom = -view / 2;
    camera.left = (-view * aspect) / 2;
    camera.right = -camera.left;
    camera.updateProjectionMatrix();
    const rot = angle + (reduced ? 0 : push * 0.065 + 0.018 * Math.sin(clock * 0.52));
    frame((view * aspect) / (1 - 0.038 * push), view, angle);
    camera.position.set(7 * Math.sin(rot), center + 1.07, 7 * Math.cos(rot));
    camera.lookAt(0, center, 0);
    renderer.render(scene, camera);
  }
  // Compile while the player reads the rival's card. The first blow must not wait for a shader.
  let disposed = false;
  async function warm(bounds) {
    await new Promise(requestAnimationFrame);
    if (disposed || canvas.isConnected) return;
    await renderer.compileAsync(scene, camera);
    if (disposed || canvas.isConnected) return;
    // A thumbnail also uploads the buffers and compiles the shadow pass.
    width = height = 0;
    renderer.setSize(64, 36, false);
    renderer.render(scene, camera);
    await new Promise(requestAnimationFrame);
    if (!disposed && !canvas.isConnected && bounds?.isConnected) resize(bounds);
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    actors.forEach((a) => a.release());
    scene.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
    });
    sun.shadow.dispose();
    renderer.dispose();
  }
  return { paint, resize, dispose, dress, warm, backdrop: arena.el };
}
