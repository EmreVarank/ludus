import * as T from 'three';
import { blade, spacing, sample, gripHeight } from './motion';
import { ink } from './forge.js';

// Re-sample the previous 120 ms, including when the training timeline is scrubbed.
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
  return (move, t, drill, flip, exposed, critical, calm) => {
    const event = drill.strikes.find((s) => t > s.hit - 0.39 && t < s.hit + 0.29);
    edge.visible = ribbon.visible = !calm && !!event;
    ink.uniforms.heat.value = 0;
    if (!edge.visible) return;
    const dt = t - event.hit,
      dir = event.side === Number(flip) ? 1 : -1;
    const fade = T.MathUtils.smoothstep(dt, -0.39, -0.11) * (1 - T.MathUtils.smoothstep(dt, 0.045, 0.285));
    uniforms.power.value = fade * (critical ? 1.72 : 1.25);
    uniforms.tint.value.set(critical ? '#ff8624' : dir > 0 ? '#ffbd47' : '#89ddff');
    const height = actors[dir > 0 ? 0 : 1].root.scale.y;
    for (let k = 0; k <= n; k++) {
      const p = sample(move, t - (0.122 * k) / n, event.side, 0, exposed);
      const y = gripHeight(p, height);
      const cos = Math.cos(p.pitch),
        sin = Math.sin(p.pitch);
      for (let j = 0; j < 2; j++) {
        const d = j ? blade : 0.155;
        pos.setXYZ(2 * k + j, dir * (p.handX - spacing / 2 + d * cos), y + d * sin, p.handZ + 0.028);
      }
      if (!k) {
        edge.position.set(dir * (p.handX - spacing / 2 + 0.449 * cos), y + 0.449 * sin, p.handZ + 0.05);
        edge.rotation.z = dir > 0 ? p.pitch : Math.PI - p.pitch;
        edge.scale.set(0.777, 0.23, 1);
        ink.uniforms.hotPoint.value.set(
          dir * (p.handX - spacing / 2 + 0.674 * cos),
          y + 0.674 * sin,
          p.handZ,
        );
        ink.uniforms.heat.value = fade * (0.45 + 1.65 * Math.exp(-Math.abs(dt) * 17));
        ink.uniforms.fireColor.value.copy(uniforms.tint.value);
      }
    }
    pos.needsUpdate = true;
  };
}
