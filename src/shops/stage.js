import * as T from 'three';
import { keeper } from './keeper.js';
import { bench } from './bench.js';
import { action, contact } from './action.js';

let renderer;
let failed = false;

export function theater(id, host, quiet) {
  if (failed) return;
  let frame = 0,
    scene = new T.Scene();
  const camera = new T.PerspectiveCamera(24, 16 / 9, 0.1, 12);
  const smith = id === 'armor' || id === 'weapon';
  const intro = () => {
    start = performance.now();
    last = 0;
    cancelAnimationFrame(frame);
    draw(start);
    // The first frame can compile shaders. Count the entrance from the first visible pose.
    start = last = performance.now();
  };
  let start = performance.now(),
    last = 0;
  let lastShadow = -Infinity;
  function stop() {
    cancelAnimationFrame(frame);
    scene.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
      o.shadow?.dispose();
    });
    if (renderer?.domElement.parentNode === host) {
      renderer.domElement.removeEventListener('webglcontextlost', problem);
      renderer.domElement.remove();
    }
    renderer?.renderLists.dispose();
    host.classList.remove('live');
  }
  function problem(e) {
    stop();
    failed = true;
    console.warn('Dükkân sabit resimle açıldı.', e);
  }
  let actor, work, fire, sun, embers, mist;
  try {
    if (!renderer) {
      renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = T.VSMShadowMap;
      renderer.toneMapping = T.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.07;
      renderer.domElement.setAttribute('aria-hidden', 'true');
    }
    const width = Math.min(
      960,
      Math.max(544, 16 * Math.ceil((host.clientWidth * Math.max(1.3, devicePixelRatio)) / 16)),
    );
    if (renderer.domElement.width !== width) renderer.setSize(width, (width * 9) / 16, false);
    host.append(renderer.domElement);
    renderer.domElement.addEventListener('webglcontextlost', problem);
    const world = new T.Group();
    scene.add(world);
    world.position.x = id === 'barber' || id === 'weapon' ? 0.036 : id === 'tavern' ? -0.054 : 0;
    // Keep the counter and performer in the same coordinate system.
    actor = keeper(world, id);
    work = bench(world, id, actor.arms);
    scene.add(new T.HemisphereLight(0xffeddf, 0x996277, 0.88));
    sun = new T.DirectionalLight(0xffd1a0, 2.4);
    sun.position.set(-1.31, 1.8, 1.74);
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, {
      left: -0.86,
      right: 0.86,
      bottom: -0.75,
      top: 1.01,
      near: 0.25,
      far: 5,
    });
    sun.shadow.mapSize.set(768, 768);
    sun.shadow.autoUpdate = false;
    sun.shadow.normalBias = 0.0014;
    sun.shadow.bias = -0.00023;
    sun.shadow.radius = 2;
    const edge = new T.DirectionalLight(id === 'bath' ? 0x78eaff : 0xffad59, 3.4);
    edge.position.set(0.8, 0.97, -1.13);
    scene.add(sun, edge);
    const fill = new T.DirectionalLight(0x7fa7ff, 0.61);
    fill.position.set(1, 0.4, 0.51);
    scene.add(fill);
    fire = new T.PointLight(0xff7024, 0, 2);
    fire.position.set(0.038, 0.139, 0.456);
    if (smith) scene.add(fire);
    if (id === 'bath') {
      // One translucent plume for the bowl, composited against the attendant.
      mist = new T.Sprite(
        new T.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          uniforms: { clock: { value: 0 } },
          vertexShader:
            'varying vec2 p;void main(){p=uv;vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.);mv.xy+=(uv-.5)*vec2(.39,.28);gl_Position=projectionMatrix*mv;}',
          fragmentShader: `varying vec2 p;uniform float clock;
        void main(){
          float h=p.y,x=p.x-.5+.04*sin(8.*h-2.*clock)+.04*sin(13.*h-3.*clock);
          float steam=.58+.24*cos(31.*x+clock)+.18*cos(48.*x-2.*clock);
          float a=smoothstep(0.,.18,h)*(1.-smoothstep(.1,.99,h))*exp(-x*x*19.);
          gl_FragColor=vec4(.93,.94,1.,steam*a*.37);
        }`,
        }),
      );
      scene.add(mist);
    }
    if (id === 'armor') {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(144), 3));
      embers = new T.Points(
        g,
        new T.PointsMaterial({
          size: 0.011,
          color: 0xffc362,
          blending: T.AdditiveBlending,
          transparent: true,
          depthWrite: false,
        }),
      );
      embers.frustumCulled = false;
      scene.add(embers);
    }
  } catch (e) {
    problem(e);
    return;
  }
  function draw(now) {
    if (!host.isConnected) return;
    if (!quiet) frame = requestAnimationFrame(draw);
    if ((document.hidden && !quiet) || (last && now - last < 1000 / (now - start < 3100 ? 60 : 30) - 1))
      return;
    last = now;
    const t = quiet ? 3.2 : (now - start) / 1000;
    const p = action(id, t);
    actor.pose(t, p);
    work(p, t);
    if (mist) {
      mist.position.set(0, p.left[1] + 0.14, p.left[2]);
      mist.material.uniforms.clock.value = t;
    }
    const f = Math.min(1, t / 3),
      d = (1 - f) ** 3;
    camera.position.set(-0.122 * d + 0.012 * Math.sin(t * 0.65), 0.588 + 0.035 * d, 2.14 + 0.126 * d);
    camera.lookAt(0, 0.29, 0);
    const flicker = 0.045 * Math.sin(t * 13) + 0.03 * Math.sin(t * 8.77);
    sun.intensity = 2.16 + flicker;
    fire.intensity = smith ? 0.087 + flicker * 0.36 + p.heat * 0.64 : 0;
    if (embers) {
      const dt = t - contact;
      embers.visible = dt >= 0 && dt < 0.67;
      if (embers.visible) {
        const coords = embers.geometry.attributes.position;
        for (let i = 0; i < coords.count; i++) {
          const a = i * 2.39,
            speed = 0.37 + ((0.618 * i) % 1) * 1.23;
          const y = 0.06 + speed * dt - 2.8 * dt * dt;
          coords.setXYZ(i, 0.046 + Math.sin(a) * dt * 0.73, y > 0 ? y : -3, 0.36 + Math.cos(a) * dt * 0.53);
        }
        coords.needsUpdate = true;
        embers.material.opacity = 1 - dt / 0.67;
      }
    }
    // Update the shadow with the action. Breathing needs fewer shadow passes.
    sun.shadow.needsUpdate = t <= 3 || now - lastShadow >= 100;
    if (sun.shadow.needsUpdate) lastShadow = now;
    try {
      renderer.render(scene, camera);
      if (!host.classList.contains('live')) host.classList.add('live');
    } catch (e) {
      problem(e);
    }
  }
  intro();
  if (failed) return;
  return { stop, replay: intro };
}
