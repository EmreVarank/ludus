import * as T from 'three';
import { drills } from './motion.ts';
import { bladePoint } from './choreography.js';
import { slash } from './steel.js';

// Presentation of a blow: weight, recoil, flash, sparks and shake.
// Everything is a function of the shot, the time and the contact. The last painted frame never matters.
const weight = { quick: 0.6, riposte: 0.7, pierce: 0.75, magic: 0.8, heavy: 1 };
// Shares the numbers of the blow, but a cut with the whole body behind it reads differently.
const heavyBlow = (blow) => blow.type === 'heavy' && !blow.guarded;
const magicHit = (0.64 / 1.04) * drills.quick.duration;
const ease = T.MathUtils.smoothstep;
const still = Object.freeze({ x: 0, y: 0, scale: 1 });
const noise = (i, k = 0) => {
  const n = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return n - Math.floor(n);
};

/** The latest blow that has landed at `time`, in drill seconds. */
export function blowAt(name, time, { shot, flip = false, exposed = false, action = '', critical = false } = {}) {
  if (shot) ({ flip, exposed, action = '' } = shot);
  const { strikes, duration } = drills[name];
  if (action && (action !== 'moon' || time < magicHit - 1e-7)) return;
  const index = action ? 0 : strikes.findLastIndex((s) => s.hit <= time + 1e-7);
  if (index < 0) return;
  const { hit, side, kind } = action ? { hit: magicHit, side: 0, kind: 'magic' } : strikes[index];
  const guarded = !action && !exposed && kind !== 'riposte';
  const type = weight[kind] ? kind : (shot?.strike ?? (kind === 'cut' ? 'heavy' : 'quick'));
  // Each strike has its own beat, only a heal has no blow.
  if (shot) critical = !!shot.beats.filter((b) => b.type !== 'heal')[index]?.critical;
  let force = weight[type];
  if (guarded) force *= 0.45;
  else if (critical) force = Math.max(1.25, force * 1.4);
  const from = side ^ Number(flip);
  return { index, hit, dt: Math.max(0, time - hit), left: duration - hit, type, guarded, critical, force, from };
}

export const flare = ({ dt, force }) =>
  (0.3 + 0.7 * force) * Math.max(0, 1 - dt / (0.1 + 0.05 * force)) ** 2;

/** Quick give, slower return. It ends before the shot does. */
export function recoil({ dt, force, left }) {
  const x = dt / 0.085,
    end = Math.min(0.62, left);
  return dt >= end ? 0 : force * x * Math.exp(1 - x) * (1 - ease(dt, 0.22, end));
}

/** Offset of the whole picture as a share of its shorter side. */
export function tremor(name, time, options, calm = false) {
  const blow = calm ? undefined : blowAt(name, time, options);
  if (!blow) return still;
  const { dt, force, from } = blow;
  const span = 0.13 + 0.19 * Math.min(1.4, force) ** 1.5;
  if (dt >= span) return still;
  const power = Math.min(0.027, 0.0195 * force ** 1.87) * (1 - dt / span) ** 2;
  // A heavy blow rolls slower than a quick rap.
  const rate = force >= 1 ? 0.78 : 1;
  // The slight zoom keeps the edges covered while the picture moves.
  return {
    x: (from ? -1 : 1) * power * Math.sin(dt * 62 * rate),
    y: 0.6 * power * Math.sin(dt * 85 * rate),
    scale: 1 + 2.2 * power * Math.min(1, dt * 40),
  };
}

/** The bodies bite for a moment at contact and catch up in the recovery. Beats keep their time. */
export function heldTime(name, time, options) {
  const blow = blowAt(name, time, options);
  if (!blow || blow.type === 'magic') return time;
  const { dt, force, hit } = blow;
  const stop = 0.02 + 0.045 * Math.min(1.3, force),
    end = 0.25;
  if (dt >= end) return time;
  const crawl = 0.12 * stop;
  return hit + (dt < stop ? dt * 0.12 : crawl + ((dt - stop) * (end - crawl)) / (end - stop));
}

const a = new T.Vector3(),
  b = new T.Vector3(),
  c = new T.Vector3(),
  d = new T.Vector3(),
  q = new T.Quaternion(),
  r = new T.Quaternion();
const side = new T.Vector3(1, 0, 0),
  up = new T.Vector3(0, 1, 0);

// Work inside the root: +z faces the opponent on both sides and body scale does not skew rotations.
function facing(bone, root, out) {
  out.identity();
  for (let o = bone; o !== root; o = o.parent) out.premultiply(o.quaternion);
  return out;
}
const place = (bone, root, out) => root.worldToLocal(bone.getWorldPosition(out));
function turn(bone, root, axis, angle) {
  facing(bone.parent, root, q);
  r.setFromAxisAngle(axis, angle);
  bone.quaternion.premultiply(r.multiply(q)).premultiply(q.invert());
}
function between(bone, root, from, to) {
  facing(bone.parent, root, q);
  r.setFromUnitVectors(from.normalize(), to.normalize());
  bone.quaternion.premultiply(r.multiply(q)).premultiply(q.invert());
}

function limbs(actor) {
  const get = (n) => actor.root.getObjectByName(n);
  const legs = ['l', 'r'].map((s) => ({
    thigh: get('thigh_' + s),
    calf: get('calf_' + s),
    foot: get('foot_' + s),
    mark: new T.Vector3(),
    sole: new T.Quaternion(),
  }));
  const arm = get('upperarm_' + (actor.shield.visible ? 'l' : 'r'));
  const body = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01'].map(get);
  return { root: actor.root, legs, arm, body };
}

// Weight goes onto the back leg, the trunk gives and the head follows late. Knees absorb it, soles stay.
function flinch({ root, legs, arm, body }, blow, power, falling, keep) {
  const [pelvis, low, mid, high, neck] = body;
  const { guarded } = blow;
  for (const o of [pelvis, low, mid, high, neck, arm]) keep(o);
  if (!falling) {
    for (const leg of legs) {
      keep(leg.thigh);
      keep(leg.calf);
      keep(leg.foot);
      place(leg.foot, root, leg.mark);
      facing(leg.foot, root, leg.sole);
    }
    a.set(0, -(guarded ? 0.07 : 0.026) * power, -(guarded ? 0.1 : 0.05) * power);
    pelvis.position.add(a.applyQuaternion(facing(pelvis.parent, root, q).invert()));
  }
  const bend = (guarded ? 0.16 : 0.15) * power,
    twist = (guarded ? 0.2 : 0.17) * power;
  for (const o of [low, mid, high]) {
    turn(o, root, side, -bend / 3);
    turn(o, root, up, twist / 3);
  }
  // The neck resists first, then whips.
  turn(neck, root, side, (blow.dt < 0.24 ? Math.cos((blow.dt / 0.24) * Math.PI) : -1) * 0.13 * power);
  if (guarded) turn(arm, root, side, 0.26 * power);
  root.updateMatrixWorld(true);
  if (falling) return;
  for (const { thigh, calf, foot, mark, sole } of legs) {
    place(thigh, root, a);
    place(calf, root, b);
    place(foot, root, c);
    const upper = a.distanceTo(b),
      lower = b.distanceTo(c);
    const reach = Math.min(a.distanceTo(mark), (upper + lower) * 0.9995);
    const inner = (length) =>
      Math.acos(T.MathUtils.clamp((upper * upper + lower * lower - length * length) / (2 * upper * lower), -1, 1));
    const change = inner(a.distanceTo(c)) - inner(reach);
    d.crossVectors(b.clone().sub(a), c.clone().sub(b)).normalize();
    turn(calf, root, d, change);
    root.updateMatrixWorld(true);
    place(foot, root, c);
    between(thigh, root, c.sub(a), b.copy(mark).sub(a));
    foot.quaternion.copy(facing(calf, root, q).invert()).multiply(sole);
  }
  root.updateMatrixWorld(true);
}

const embers = 84;
const palette = ['#ffeeb0', '#ffb02e', '#ee5413', '#6e1c0e'].map((x) => new T.Color(x));
const chips = ['#c79a68', '#8d5a37', '#dcb98a'].map((x) => new T.Color(x));
const pitch = new T.Color('#1d0b09');
const tone = new T.Color();

function sparkle(scene) {
  // Two kites for every ember: ink below, hot metal above.
  const count = embers * 8;
  const geometry = new T.BufferGeometry();
  const position = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage);
  const color = new T.BufferAttribute(new Float32Array(count * 4), 4).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position', position);
  geometry.setAttribute('color', color);
  const index = [];
  for (let k = 0; k < embers * 2; k++) index.push(4 * k, 4 * k + 1, 4 * k + 3, 4 * k + 1, 4 * k + 2, 4 * k + 3);
  geometry.setIndex(index);
  const mesh = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      side: T.DoubleSide,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      forceSinglePass: true,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  mesh.visible = false;
  scene.add(mesh);
  const flight = (o, vx, vy, t, out) => {
    const s = (1 - Math.exp(-3.4 * t)) / 3.4;
    return out.set(o.x + vx * s, Math.max(0.012, o.y + vy * s - 2.7 * t * t), o.z);
  };
  function draw(origin, heading, blow, metal) {
    const { dt, force, guarded } = blow;
    const heavy = heavyBlow(blow);
    const plenty = metal ? (guarded ? 0.85 + force : 0.45 + 0.45 * force) : 0.36 * Math.min(1.25, force);
    const live = Math.min(embers, Math.round((heavy ? (metal ? 72 : 90) : 27) * plenty));
    let any = false;
    for (let i = 0; i < embers; i++) {
      const life = (metal ? 0.24 : 0.2) + 0.34 * noise(i, 1);
      const age = dt / life;
      const shown = i < live && age < 1;
      any ||= shown;
      const angle = heading + (noise(i, 2) + noise(i, 3) - 1) * (metal ? 1.25 : 1.5);
      const speed = (metal ? 1.3 + 4.6 * noise(i, 4) ** 2 : 0.6 + 1.3 * noise(i, 4)) * (0.75 + 0.35 * plenty) * (heavy ? 1.35 : 1);
      const vx = Math.cos(angle) * speed,
        vy = Math.sin(angle) * speed;
      flight(origin, vx, vy, dt, a);
      flight(origin, vx, vy, Math.max(0, dt - (metal ? 0.042 : 0.012)), b);
      c.subVectors(a, b);
      const length = c.length();
      if (length > 1e-6) c.divideScalar(length);
      else c.set(Math.cos(angle), Math.sin(angle), 0);
      const girth = (0.007 + (metal ? 0.006 : 0.007) * noise(i, 5)) * (heavy ? 1.4 : 1);
      const wide = Math.min(length * 0.11 + 0.0015, girth) * (1 - 0.6 * age);
      if (metal) {
        const f = Math.min(2.999, age * 3.2);
        tone.copy(palette[Math.floor(f)]).lerp(palette[Math.floor(f) + 1], f % 1);
      } else tone.copy(chips[i % 3]);
      const alpha = shown ? 1 - ease(age, 0.62, 1) : 0;
      for (let layer = 0; layer < 2; layer++) {
        const v = (layer * embers + i) * 4,
          w = shown ? wide + (layer ? 0 : 0.0032) : 0,
          tip = layer ? 0.2 : 1;
        const mx = a.x - c.x * length * 0.28,
          my = a.y - c.y * length * 0.28;
        position.setXYZ(v, b.x - c.x * w * tip, b.y - c.y * w * tip, b.z);
        position.setXYZ(v + 1, mx - c.y * w, my + c.x * w, a.z);
        position.setXYZ(v + 2, a.x + c.x * w, a.y + c.y * w, a.z);
        position.setXYZ(v + 3, mx + c.y * w, my - c.x * w, a.z);
        const shade = layer ? tone : pitch;
        for (let j = 0; j < 4; j++)
          color.setXYZW(v + j, shade.r, shade.g, shade.b, alpha * (layer ? (j ? 1 : 0.6) : 0.5));
      }
    }
    mesh.visible = any;
    position.needsUpdate = color.needsUpdate = true;
  }
  return { mesh, draw };
}

// One brush stroke across the point of contact, with the light of the forge behind it.
function stroke(scene) {
  const uniforms = {
    power: { value: 0 },
    age: { value: 0 },
    cut: { value: 1 },
    tint: { value: new T.Color() },
  };
  const mesh = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      vertexShader: `varying vec2 p;
      void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 p; uniform vec3 tint; uniform float power,age,cut;
      void main(){
        float r=length(p);
        float halo=power*.6*pow(max(0.,1.-r),2.6);
        float x=p.x*1.18, y=p.y+.13*x*x-.03;
        float body=max(0.,1.-x*x);
        float grain=.86+.14*sin(p.x*61.+sin(p.x*23.)*3.);
        float w=.075*body*body*grain*(1.-age)*cut;
        float d=abs(y);
        float ink=(1.-smoothstep(w+.012,w+.03,d))*step(.004,w);
        float core=1.-smoothstep(w*.55,w*.55+.014,d);
        vec3 light=mix(tint,vec3(1.,.95,.8),core);
        vec3 col=mix(tint,mix(vec3(.022,.006,.006),light,core),ink);
        gl_FragColor=vec4(col,max(halo,ink*(1.-age*age)));
        #include <colorspace_fragment>
      }`,
    }),
  );
  mesh.renderOrder = 3;
  mesh.visible = false;
  scene.add(mesh);
  return { mesh, uniforms };
}

export function impacts(scene) {
  const trail = slash(scene),
    sparks = sparkle(scene),
    mark = stroke(scene);
  // Always in the scene, so the first blow does not compile new shaders.
  const light = new T.PointLight('#ffbd78', 0, 1.25, 1.6);
  scene.add(light);
  const origin = new T.Vector3();
  const kept = [];
  let tracks = new Map(),
    rig = [],
    current;
  function keep(bone) {
    kept.push([bone, bone.quaternion.clone(), bone.position.clone()]);
  }
  function undo() {
    for (const [bone, rotation, position] of kept) {
      bone.quaternion.copy(rotation);
      bone.position.copy(position);
    }
    kept.length = 0;
  }
  // Follow the real blade through the swing once, then every frame reads the same path.
  function track(stage, actors, name, index, options) {
    const strike = drills[name].strikes[index];
    const key = [name, index, !!options.flip, !!options.exposed, options.strike, options.guard].join('/');
    if (tracks.has(key)) return tracks.get(key);
    const staging = { ...options, loser: -1, fall: 0 };
    const attacker = actors[strike.side ^ Number(!!options.flip)],
      target = actors[1 - (strike.side ^ Number(!!options.flip))];
    const path = trail.record(strike.hit, (t) => {
      stage.pose(name, t, 0, staging);
      return [bladePoint(attacker, 0.13), bladePoint(attacker)];
    });
    stage.pose(name, strike.hit, 0, staging);
    const point = (stage.contacts.get(strike) ?? bladePoint(attacker)).clone();
    const guarded = !options.exposed && strike.kind !== 'riposte';
    const swing = path.heading(strike.hit);
    const found = { path, point, swing, metal: guarded || target.chest.visible };
    tracks.set(key, found);
    return found;
  }
  function rest() {
    light.intensity = 0;
    sparks.mesh.visible = mark.mesh.visible = false;
    trail.hide();
  }
  /** Pose both fighters and dress the blow. Returns the blow that has landed, if any. */
  function pose(stage, actors, name, time, clock, options = {}, calm = false) {
    undo();
    if (current !== stage) {
      current = stage;
      tracks = new Map();
      rig = actors.map(limbs);
    }
    const { shot } = options;
    const blow = blowAt(name, time, options);
    const playing = !calm && time > 0;
    const swings =
      playing && !options.action ? drills[name].strikes.map((_, i) => track(stage, actors, name, i, options)) : [];
    const held = calm ? time : heldTime(name, time, options);
    stage.pose(name, held, clock, options);
    rest();
    out.metal = false;
    if (!playing) return blow;
    const next = drills[name].strikes.findIndex((s) => time > s.hit - 0.34 && time < s.hit + 0.26);
    if (swings[next]) {
      const { hit, side: hand } = drills[name].strikes[next];
      const coming = blowAt(name, hit, options);
      trail.draw(swings[next].path, held, time - hit, coming, hand === Number(!!options.flip));
    }
    if (!blow) return blow;
    const { dt, force, from, type } = blow;
    const toward = from ? -1 : 1;
    const dust = !!shot?.dust;
    const cool = type === 'magic' && !dust;
    const swing = swings[blow.index];
    if (swing) origin.copy(swing.point);
    else {
      rig[1 - from].body[3].getWorldPosition(origin);
      origin.y += 0.16;
    }
    const power = recoil(blow);
    if (power) flinch(rig[1 - from], blow, power, options.fall > 0 && options.loser === 1 - from, keep);
    const glow = flare(blow);
    light.intensity = glow * (cool ? 4 : 4.6);
    light.color.set(cool ? '#9fd4ff' : '#ffbd78');
    light.position.set(origin.x - toward * 0.15, origin.y + 0.07, origin.z + 0.33);
    const span = 0.11 + 0.05 * force;
    mark.mesh.visible = dt < span;
    if (mark.mesh.visible) {
      mark.mesh.position.set(origin.x, origin.y, origin.z + 0.02);
      // A cut leaves its stroke along the edge, a thrust across the point.
      const angle = swing ? swing.swing + (blow.type === 'heavy' ? 0 : Math.PI / 2 - toward * 0.35) : 0;
      mark.mesh.rotation.z = angle;
      mark.mesh.scale.setScalar((blow.guarded ? 0.62 : heavyBlow(blow) ? 0.72 : 0.5) * (0.62 + 0.5 * force));
      const u = mark.uniforms;
      u.age.value = dt / span;
      u.power.value = glow;
      u.cut.value = swing ? 1 : 0;
      u.tint.value.set(cool ? '#7fb9e6' : blow.critical ? '#ff8a2e' : '#ffab4f');
    }
    if (swing && dt < 0.6) {
      out.metal = swing.metal;
      // Steel throws its sparks back along the glancing blade, cloth only sheds dust.
      const vx = 0.55 * Math.cos(swing.swing) - toward * (swing.metal ? 0.6 : 0.1),
        vy = 0.4 * Math.sin(swing.swing) + 0.5;
      sparks.draw(origin, Math.atan2(vy, vx), blow, swing.metal);
    }
    return blow;
  }
  const out = {
    pose,
    undo,
    origin,
    light,
    metal: false,
    sparks: sparks.mesh,
    mark: mark.mesh,
    trail: trail.mesh,
  };
  return out;
}
