import * as T from 'three';
import { fighter } from './fighter.js';
import { sample, spacing, drills, blade } from './motion';

import { bladeLight } from './steel';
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
  const actors = [fighter(scene, 0, spacing, styles[0]), fighter(scene, 1, spacing, styles[1])];
  const frame = portico(scene);
  const illuminate = bladeLight(scene, actors);
  const arena = terraces(canvas);
  function dress(next) {
    actors.forEach((actor, i) => {
      scene.remove(actor.root);
      actor.root.traverse((o) => o.geometry?.dispose());
      actors[i] = fighter(scene, i, spacing, next[i]);
    });
  }
  const sun = new T.DirectionalLight(0xffddb0, 2);
  sun.position.set(-3, 6, -2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -3, right: 3, bottom: -3, top: 3, near: 0.5, far: 14 });
  sun.shadow.normalBias = 0.006;
  sun.shadow.radius = 3;
  scene.add(sun);
  const ground = new T.Mesh(
    new T.PlaneGeometry(16, 10),
    new T.ShadowMaterial({ color: 0x30150d, opacity: 0.49 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const sparks = new T.BufferGeometry();
  const flecks = 34;
  const lines = new T.BufferAttribute(new Float32Array(flecks * 9), 3).setUsage(T.DynamicDrawUsage);
  sparks.setAttribute('position', lines);
  const flash = new T.Mesh(
    sparks,
    new T.MeshBasicMaterial({
      color: 0xffe590,
      transparent: true,
      side: T.DoubleSide,
      depthTest: false,
      depthWrite: false,
      blending: T.AdditiveBlending,
      forceSinglePass: true,
    }),
  );
  flash.frustumCulled = false;
  flash.renderOrder = 3;
  scene.add(flash);
  const glow = new T.Sprite(
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: T.AdditiveBlending,
      uniforms: { power: { value: 0 } },
      vertexShader: `varying vec2 p;
      void main(){p=uv-.5;vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.);mv.xy+=position.xy;
      gl_Position=projectionMatrix*mv;}`,
      fragmentShader: `varying vec2 p;uniform float power;
      void main(){float d=length(p);
      gl_FragColor=vec4(1.,.54+.44*exp(-d*24.),.22+.74*exp(-d*27.),power*(exp(-d*10.)+exp(-abs(p.y)*167.-abs(p.x)*8.)));}`,
    }),
  );
  glow.renderOrder = 2;
  scene.add(glow);
  let span = 0,
    aspect = 0;
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    arena.resize(w, h);
    renderer.setPixelRatio(Math.min(1.65, window.devicePixelRatio, Math.sqrt(2250000 / (w * h))));
    renderer.setSize(w, h, false);
    aspect = w / h;
    span = Math.max(3.53, 3.89 / aspect);
  }
  resize();
  function paint(name, time, clock, angle, reduced, options = {}) {
    const {
      flip = false,
      exposed = false,
      critical = false,
      action = '',
      loser = -1,
      fall = 0,
      floor = 0,
      crown = 0,
      occupancy = 1,
    } = options;
    const drill = drills[name];
    actors.forEach((pose, i) => {
      const p = sample(name, action ? 0 : time, i ^ Number(flip), clock, exposed);
      if (action) {
        const strength = Math.sin((Math.PI * time) / drill.duration) ** 2;
        if (!i) {
          p.handY += strength * (action === 'moon' ? 0.74 : 0.22);
          p.pitch += strength * (action === 'moon' ? 0.67 : 0.46);
          p.shieldY += strength * (action === 'brace' ? 0.26 : -0.18);
          p.hipY -= strength * 0.08;
          p.lean -= strength * 0.11;
        } else if (action === 'moon') {
          p.recoil = T.MathUtils.smoothstep(time, 0.77, 0.87) * (1 - T.MathUtils.smoothstep(time, 0.9, 1.29));
          p.lean += p.recoil * 0.33;
          p.hipX -= p.recoil * 0.117;
        } else if (action === 'brace') p.shieldY += strength * 0.15;
      }
      pose(p, clock, i === loser ? fall : 0);
    });
    illuminate(name, time, drill, flip, exposed, critical, reduced || !!action);
    const last = !action && drill.strikes.findLast((s) => s.hit <= time + 1e-7);
    const dt = last ? Math.max(0, time - last.hit) : 1;
    const force = (last?.kind === 'cut' ? 1 : 0.79) * (critical ? 1.34 : 1);
    const shake = reduced ? 0 : force * Math.max(0, 1 - dt / 0.159) ** 2;
    const push = reduced ? 0 : Math.sin((Math.PI * time) / drill.duration) ** 2;
    const view = (floor ? Math.max(2.58 / (floor - crown), 3.98 / aspect) : span) * (1 - 0.038 * push);
    const center = floor ? (floor - 0.5) * view : aspect <= 1 ? 0.217 * span : 0.96;
    const side = last?.side === Number(flip) ? 1 : -1;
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
    camera.position.x += shake * 0.039 * Math.sin(dt * 178);
    camera.position.y += shake * 0.023 * Math.cos(dt * 132);
    flash.visible = glow.visible = !!last && dt < 0.43 && !reduced;
    if (flash.visible) {
      const hit = sample(name, last.hit, last.side, 0, exposed);
      const x = (hit.handX + blade * Math.cos(hit.pitch) - spacing / 2) * side;
      const y = hit.handY + blade * Math.sin(hit.pitch);
      glow.position.set(x, y, 0);
      glow.material.uniforms.power.value = 2.6 * Math.exp(-dt * 17) * force;
      flash.material.opacity = Math.sqrt(1 - dt / 0.43);
      flash.material.color.set(critical ? '#ff9827' : '#ffd358');
      // Each ember tapers along its previous trajectory. WebGL lines stay one pixel wide.
      for (let i = 0; i < flecks; i++) {
        const a = i * 2.399,
          velocity = (1.8 + ((i * 71) % 37) / 8) * force;
        for (let j = 0; j < 3; j++) {
          const t = Math.max(0, dt + 0.014 - (j === 2 ? 0.028 + 0.011 * (i % 4) : 0));
          const r = (1 - Math.exp(-t * 4)) * 0.25 * velocity;
          const width = j === 2 ? 0 : (j ? 1 : -1) * (0.005 + (i % 3) * 0.002);
          lines.setXYZ(
            i * 3 + j,
            x + Math.cos(a) * r - Math.sin(a) * width,
            y + Math.sin(a) * r + Math.cos(a) * width + 1.17 * t - 6 * t * t,
            Math.sin(i * 17) * r,
          );
        }
      }
      lines.needsUpdate = true;
    }
    renderer.render(scene, camera);
  }
  function dispose() {
    scene.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
    });
    sun.shadow.dispose();
    renderer.dispose();
  }
  return { paint, resize, dispose, dress, backdrop: arena.el };
}
