import * as T from 'three';
import { ink } from './forge.js';

const n = 26,
  rate = 100,
  before = 0.46,
  after = 0.27,
  tail = 0.13;

// A dry brush stroke along the real path of the blade. It thins toward its tail and carries an ink edge.
export function slash(scene) {
  const geometry = new T.PlaneGeometry(1, 1, 1, n);
  const pos = geometry.attributes.position.setUsage(T.DynamicDrawUsage);
  const pace = new T.BufferAttribute(new Float32Array(2 * (n + 1)), 1).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('pace', pace);
  const uniforms = {
    power: { value: 0 },
    core: { value: new T.Color() },
    tint: { value: new T.Color() },
  };
  const mesh = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms,
      transparent: true,
      depthWrite: false,
      forceSinglePass: true,
      vertexShader: `attribute float pace; varying vec2 coord; varying float speed;
      void main(){coord=uv;speed=pace;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 coord; varying float speed; uniform vec3 tint,core; uniform float power;
      float hash(float x){return fract(sin(x*91.7)*4373.3);}
      void main(){
        float u=coord.x, age=1.-coord.y;
        float s=u*13., k=floor(s), f=smoothstep(.15,.85,fract(s));
        float bristle=mix(hash(k),hash(k+1.),f);
        float reach=mix(.3,1.,bristle)*mix(.55,1.,u);
        float dry=1.-smoothstep(reach-.22,reach,age);
        float rim=smoothstep(.93,.965,u);
        float hot=smoothstep(.45,.88,u)*(1.-age);
        vec3 col=mix(tint,core,hot);
        col=mix(col,vec3(.022,.006,.006),rim);
        float a=mix(.1,.95,pow(u,1.5))*dry;
        a=mix(a,.8*(1.-smoothstep(.55,1.,age)),rim);
        gl_FragColor=vec4(col,a*speed*power);
        #include <colorspace_fragment>
      }`,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  mesh.visible = false;
  scene.add(mesh);

  function record(hit, at) {
    const start = hit - before,
      count = Math.round((before + after) * rate);
    const frames = Array.from({ length: count + 1 }, (_, i) => at(start + i / rate));
    const speeds = frames.map(([, tip], i) => (i ? tip.distanceTo(frames[i - 1][1]) * rate : 0));
    const locate = (t) => T.MathUtils.clamp((t - start) * rate, 0, count - 1e-6);
    return {
      sample(t, base, tip) {
        const f = locate(t),
          i = Math.floor(f);
        base.lerpVectors(frames[i][0], frames[i + 1][0], f - i);
        tip.lerpVectors(frames[i][1], frames[i + 1][1], f - i);
        return T.MathUtils.lerp(speeds[i], speeds[i + 1], f - i);
      },
      /** Direction of the tip on the way in, as an angle in the picture. */
      heading(t) {
        const i = Math.floor(locate(t));
        const from = frames[Math.max(0, i - 4)][1],
          to = frames[i][1];
        return Math.atan2(to.y - from.y, to.x - from.x);
      },
    };
  }
  const base = new T.Vector3(),
    tip = new T.Vector3();
  function draw(path, now, dt, { force, critical, type }, hero) {
    const heavy = type === 'heavy';
    const fade = 1 - T.MathUtils.smoothstep(dt, 0.07, 0.25);
    mesh.visible = fade > 0;
    uniforms.power.value = fade * Math.min(1, heavy ? 1 : 0.5 + 0.3 * force);
    uniforms.core.value.set(critical ? '#fff0c2' : hero ? '#ffd488' : '#cfe6f2');
    uniforms.tint.value.set(critical ? '#e0561b' : heavy ? (hero ? '#e0561b' : '#2f63a8') : hero ? '#e2701a' : '#3a7cab');
    // A thrust leaves a thin line, a heavy cut sweeps nearly the whole blade.
    const root = heavy ? 0.06 : critical ? 0.3 : 0.55;
    const length = tail * (heavy ? 1.45 : critical ? 1.1 : 0.85);
    for (let k = 0; k <= n; k++) {
      const age = k / n;
      const speed = path.sample(now - age * length, base, tip);
      pos.setXYZ(2 * k + 1, tip.x, tip.y, tip.z);
      base.lerp(tip, root + (1 - root) * age ** 0.8 * 0.96);
      pos.setXYZ(2 * k, base.x, base.y, base.z);
      const seen = T.MathUtils.smoothstep(speed, 1.6, 4.5);
      pace.setX(2 * k, seen);
      pace.setX(2 * k + 1, seen);
    }
    pos.needsUpdate = pace.needsUpdate = true;
    // The steel only catches the light, it does not burn white.
    path.sample(now, base, tip);
    ink.uniforms.hotPoint.value.lerpVectors(base, tip, 0.86);
    ink.uniforms.fireColor.value.copy(uniforms.core.value);
    ink.uniforms.heat.value = 0.5 * force * Math.exp(-Math.abs(dt) * 24) * fade;
  }
  function hide() {
    mesh.visible = false;
    ink.uniforms.heat.value = 0;
  }
  return { mesh, record, draw, hide };
}
