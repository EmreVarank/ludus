import * as T from 'three';
import { bladePoint } from './choreography.js';
import { ink } from './forge.js';

// Live trail follows the two world-space blade endpoints across rendered frames.
export function bladeLight(scene, actors) {
  const n = 22;
  const mesh = new T.PlaneGeometry(1, 1, 1, n);
  const pos = mesh.attributes.position;
  pos.setUsage(T.DynamicDrawUsage);
  const uniforms = { power: { value: 0 }, tint: { value: new T.Color() } };
  const ribbon = new T.Mesh(
    mesh,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 coord;
      void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 coord; uniform vec3 tint; uniform float power;
      void main(){
        float u=coord.x,v=coord.y;
        float edge=smoothstep(.91,1.,u);
        float streak=smoothstep(.88,1.,v);
        float fade=pow(v,1.6)*smoothstep(.03,.56,u);
        gl_FragColor=vec4(mix(tint,vec3(1.),edge*.64+streak*.31),power*fade*(.62+.8*edge+streak));
      }`,
    }),
  );
  ribbon.frustumCulled = false;
  ribbon.renderOrder = 1;
  scene.add(ribbon);
  const edge = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      vertexShader: `varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 p; uniform vec3 tint; uniform float power;
      void main(){
        float d=abs(p.y-.5);
        float f=exp(-8.*d)+.67*exp(-46.*d);
        gl_FragColor=vec4(mix(tint,vec3(1.),exp(-22.*d)),f*power*smoothstep(0.,.36,p.x)*(1.-smoothstep(.83,1.,p.x)));
      }`,
    }),
  );
  edge.renderOrder = 2;
  scene.add(edge);
  const history = [];
  let last;
  return (move, t, drill, flip, exposed, critical, calm) => {
    const event = drill.strikes.find((s) => t > s.hit - 0.39 && t < s.hit + 0.29);
    edge.visible = ribbon.visible = !calm && !!event;
    ink.uniforms.heat.value = 0;
    if (!edge.visible) {
      history.length = 0;
      return;
    }
    const dt = t - event.hit,
      dir = event.side === Number(flip) ? 1 : -1;
    const fade = T.MathUtils.smoothstep(dt, -0.39, -0.11) * (1 - T.MathUtils.smoothstep(dt, 0.045, 0.285));
    uniforms.power.value = fade * (critical ? 1.72 : 1.25);
    uniforms.tint.value.set(critical ? '#ff8624' : dir > 0 ? '#ffbd47' : '#89ddff');
    const actor = actors[dir > 0 ? 0 : 1];
    const start = bladePoint(actor, 0.13),
      end = bladePoint(actor);
    if (last !== event || history[0]?.t >= t) history.length = 0;
    last = event;
    history.unshift({ start, end, t });
    while (history.length > 1 && (history.length > n + 1 || history.at(-1).t < t - 0.122)) history.pop();
    for (let k = 0; k <= n; k++) {
      const frame = history[Math.min(k, history.length - 1)];
      pos.setXYZ(2 * k, frame.start.x, frame.start.y, frame.start.z);
      pos.setXYZ(2 * k + 1, frame.end.x, frame.end.y, frame.end.z);
    }
    edge.position.lerpVectors(start, end, 0.5);
    edge.rotation.z = Math.atan2(end.y - start.y, end.x - start.x);
    edge.scale.set(start.distanceTo(end), 0.23, 1);
    ink.uniforms.hotPoint.value.lerpVectors(start, end, 0.86);
    ink.uniforms.heat.value = fade * (0.45 + 1.65 * Math.exp(-Math.abs(dt) * 17));
    ink.uniforms.fireColor.value.copy(uniforms.tint.value);
    pos.needsUpdate = true;
  };
}
