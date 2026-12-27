import * as T from 'three';
import { playable } from './bodies.js';
import { lighting } from './gladiator.js';
import { duel } from './choreography.js';
import { drills } from './motion';
import { impacts } from './impact.js';
import { portico } from './portico.js';
import { aim, home } from './eye.js';
import { terraces } from './terraces';
import { inker } from './ink.js';
import { tumble } from './finale';
// Only the light changes with the hour. Every light stays in the scene, so no shader compiles again.
const hours = {
  day: { sun: [0xffd7a8, 3.35], sky: [0xe9e6f2, 0xa87458, 1.6], rim: [0x8ecaff, 4.1], fire: 1, stone: [1, 1, 1], shadow: 0.49 },
  evening: { sun: [0xffb469, 3.3], sky: [0xf3d3c4, 0xa8623c, 1.45], rim: [0x8ecaff, 4.1], fire: 1.1, stone: [1.03, 0.84, 0.68], shadow: 0.52 },
  night: { sun: [0xd3d8f8, 1.8], sky: [0xa6aeda, 0x8a6048, 1.5], rim: [0xb9c6e4, 2.7], fire: 1.3, stone: [0.36, 0.38, 0.56], shadow: 0.42 },
};
export function mount(canvas, styles = []) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: false,
    powerPreference: 'high-performance',
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.VSMShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.07;
  const pen = inker(renderer);
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-3, 3, 2, -1, 0.1, 25);
  const actors = [];
  let stage;
  // Helmets lying on the sand. Their pose depends only on the seconds since the blow.
  const lost = [];
  function dress(next) {
    const pair = next.map((style, i) => playable({ ...style, loose: true }, i));
    if (pair.some((a) => !a)) {
      pair.forEach((a) => a?.release());
      throw new Error('Eksik arena modeli');
    }
    lost.splice(0).forEach((o) => o?.removeFromParent());
    actors.forEach((a) => a.release());
    actors.splice(0, actors.length, ...pair);
    actors.forEach((a) => scene.add(a.root));
    stage = duel(actors);
  }
  const at = new T.Vector3(),
    turn = new T.Quaternion(),
    axis = new T.Vector3(0, 0, 1);
  function shed(times) {
    actors.forEach((actor, i) => {
      const t = times?.[i];
      if (t === undefined) {
        lost[i]?.removeFromParent();
        lost[i] = undefined;
        actor.bare(false);
        return;
      }
      if (!lost[i]) {
        if (!actor.helmet.visible) return;
        // A copy shares geometry and materials, so nothing compiles or uploads at the blow.
        actor.root.updateMatrixWorld(true);
        const copy = actor.helmet.clone();
        actor.helmet.matrixWorld.decompose(copy.position, copy.quaternion, copy.scale);
        copy.userData = { from: copy.position.clone(), turn: copy.quaternion.clone() };
        scene.add(copy);
        lost[i] = copy;
        actor.bare(true);
      }
      const { from, turn: start } = lost[i].userData;
      const { x, y, z, spin } = tumble(t, from.y, i ? 1 : -1);
      lost[i].position.copy(from).add(at.set(x, y, z));
      lost[i].quaternion.copy(turn.setFromAxisAngle(axis, spin)).multiply(start);
    });
  }
  dress(styles);
  const tint = { value: new T.Color() };
  const frame = portico(scene, tint);
  const arena = terraces(canvas);
  const sun = lighting(scene);
  sun.castShadow = true;
  sun.shadow.mapSize.set(512, 512);
  Object.assign(sun.shadow.camera, { left: -3, right: 3, bottom: -3, top: 3, near: 0.5, far: 14 });
  sun.shadow.normalBias = 0.006;
  sun.shadow.radius = 1.5;

  const sky = scene.children.find((o) => o.isHemisphereLight);
  const rim = scene.children.find((o) => o.isDirectionalLight && o !== sun);
  // The two braziers behind the fighters edge them with fire. The right one stays low:
  // it meets the player's face and chest, and would flatten the brow and turn steel to skin.
  const torches = [-1, 1].map((side) => {
    const light = new T.DirectionalLight(0xffbe72, 0);
    light.position.set(4 * side, 1.7, -1.5);
    scene.add(light);
    return light;
  });
  let light, lit;
  const edge = new T.Color();
  function shine(hour, tone) {
    if (hour + tone === lit) return;
    lit = hour + tone;
    light = hours[hour];
    sun.color.set(light.sun[0]);
    sun.intensity = light.sun[1];
    sky.color.set(light.sky[0]);
    sky.groundColor.set(light.sky[1]);
    sky.intensity = light.sky[2];
    rim.color.set(light.rim[0]);
    if (tone !== undefined) rim.color.lerp(edge.set(tone), 0.75);
    rim.intensity = light.rim[1];
    tint.value.setRGB(...light.stone);
    ground.material.opacity = light.shadow;
  }

  const ground = new T.Mesh(
    new T.PlaneGeometry(16, 10),
    new T.ShadowMaterial({ color: 0x30150d, opacity: 0.49, depthWrite: false }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const impact = impacts(scene);
  const above = new T.Scene();
  above.add(impact.trail, impact.mark, impact.sparks);
  let span = 0,
    aspect = 0;
  let width = 0, height = 0, ratio = 0;
  function resize(bounds = canvas) {
    const { clientWidth: w, clientHeight: h } = bounds;
    if (!w || !h) return;
    const scale = Math.min(1.65, window.devicePixelRatio, Math.sqrt(1050000 / (w * h)));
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
      hour = 'day',
      cheer = 0,
      tone,
    } = options;
    shine(hour, tone);
    const drill = drills[name];
    const blow = impact.pose(stage, actors, name, time, clock, options, reduced);
    shed(options.shed);
    const { dt, force } = blow ?? { dt: 1, force: 0 };
    const push = reduced ? 0 : Math.sin((Math.PI * time) / drill.duration) ** 2;
    const rest = floor ? Math.max(2.58 / (floor - crown), 3.98 / aspect) : span;
    const view = rest * (1 - 0.038 * push);
    const middle = (height) => (floor ? (floor - 0.5) * height : aspect <= 1 ? 0.217 * span : 0.96);
    const side = blow?.from ? -1 : 1;
    arena.draw(clock, dt, force, occupancy, reduced, floor || 0.77, side, view, hour, cheer);
    const rot = angle + (reduced ? 0 : push * 0.065 + 0.018 * Math.sin(clock * 0.52));
    frame(rest * aspect, rest, angle);
    aim(camera, rest, aspect, middle(rest), angle);
    home(frame.pillars, camera);
    aim(camera, view, aspect, middle(view), rot);
    frame.hold(camera, view / rest);
    torches.forEach((torch, i) => {
      const flicker = reduced ? 0 : 0.13 * Math.sin(clock * 9.1 + i * 4) + 0.09 * Math.sin(clock * 16.7 + i * 7);
      torch.intensity = (i ? 1.2 : 6) * light.fire * (1 + flicker);
    });
    pen.render(scene, above, camera);
  }
  // Compile while the player reads the rival's card. The first blow must not wait for a shader.
  let disposed = false;
  async function warm(bounds) {
    await new Promise(requestAnimationFrame);
    if (disposed || canvas.isConnected) return;
    await pen.compile(scene, above, camera);
    if (disposed || canvas.isConnected) return;
    // A thumbnail also uploads the buffers and compiles the shadow pass.
    width = height = 0;
    renderer.setSize(64, 36, false);
    pen.render(scene, above, camera);
    await new Promise(requestAnimationFrame);
    if (!disposed && !canvas.isConnected && bounds?.isConnected) resize(bounds);
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    // Fallen helmets borrow their geometry.
    lost.splice(0).forEach((o) => o?.removeFromParent());
    actors.forEach((a) => a.release());
    for (const part of [scene, above])
      part.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
      });
    sun.shadow.dispose();
    pen.dispose();
    renderer.dispose();
  }
  return { paint, resize, dispose, dress, warm, backdrop: arena.el };
}
