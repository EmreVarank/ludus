import * as T from 'three';
import { playable } from '../arena/bodies.js';
import { breath, compiled, shared } from './shared.ts';
import { furnish, flames } from './furniture.js';
import { strider } from '../arena/stride.js';
import { resting, rounded, walker } from '../gait.ts';
import { bar, blocked, eye, seats } from './layout.ts';
import { guest, host, looks } from './people.js';
import morning from '../art/city-morning.webp';
import afternoon from '../art/city-afternoon.webp';
import midnight from '../art/city-night.webp';

const hours = {
  day: {
    exposure: 1.05, sky: 0xffe9cf, ground: 0x9a6a4c, ambient: 1.15, sun: 0xffe2b0, power: 95,
    lamp: 1.2, fire: 6, front: 0.9, view: 1.25, haze: 0.4,
  },
  evening: {
    exposure: 1.06, sky: 0xffd9b8, ground: 0x94583c, ambient: 0.95, sun: 0xffb469, power: 90,
    lamp: 2.6, fire: 8, front: 0.85, view: 1.15, haze: 0.6,
  },
  night: {
    exposure: 1.1, sky: 0xa8a6cc, ground: 0x8a6048, ambient: 0.85, sun: 0x9fb2ff, power: 30,
    lamp: 7, fire: 13, front: 0.85, view: 0.95, haze: 1,
  },
};
const still = 0,
  moving = 1;

function glowMaterial(size) {
  return new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    uniforms: { power: { value: 1 }, size: { value: size }, tone: { value: new T.Color('#ff9a3c') } },
    vertexShader:
      'varying vec2 p;uniform float size;void main(){p=uv-.5;vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.);v.xy+=position.xy*size;v.z+=.12;gl_Position=projectionMatrix*v;}',
    fragmentShader:
      'varying vec2 p;uniform float power;uniform vec3 tone;void main(){float d=length(p)*2.;float a=pow(max(0.,1.-d),2.6);gl_FragColor=vec4(tone*a*power,a);}',
  });
}
function flame(scene, at, size, halo) {
  const body = new T.Sprite(
    new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      uniforms: { clock: { value: 0 }, size: { value: size } },
      vertexShader:
        'varying vec2 p;uniform float size;void main(){p=uv;vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.);v.xy+=(uv-vec2(.5,.0))*vec2(size*.72,size);gl_Position=projectionMatrix*v;}',
      fragmentShader: `varying vec2 p;uniform float clock;
        void main(){
          float x=(p.x-.5)*2.,y=p.y;
          x+=.22*y*sin(9.*y-9.*clock)+.09*y*sin(21.*y-15.*clock);
          float w=.62*sqrt(max(0.,y*1.3))*(1.-y)*1.7+.02;
          float a=smoothstep(w,w*.35,abs(x));
          vec3 c=mix(vec3(1.9,.42,.05),vec3(2.4,1.65,.6),smoothstep(w*.75,w*.15,abs(x))*(1.-y*.7));
          gl_FragColor=vec4(c*a,a);
        }`,
    }),
  );
  body.position.set(...at);
  body.layers.set(moving);
  scene.add(body);
  let glow;
  if (halo) {
    glow = new T.Sprite(glowMaterial(halo));
    glow.position.set(at[0], at[1] + size * 0.4, at[2]);
    glow.layers.set(moving);
    scene.add(glow);
  }
  return { body, glow };
}
function free(node) {
  node.traverse((o) => {
    o.geometry?.dispose();
    o.material?.dispose();
  });
  node.removeFromParent();
}
const screenVertex = 'varying vec2 p;void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}';

/** The room is built once. Later visits reuse the furniture and the WebGL context. */
export const openRoom = shared(build);
async function build(lost) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const renderer = new T.WebGLRenderer({ canvas, antialias: false });
  canvas.addEventListener('webglcontextlost', lost);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.setClearColor('#150c12');
  renderer.autoClear = false;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(36, 1.6, 1, 24);
  camera.position.set(eye.x, 2.35, eye.z);
  camera.lookAt(0.05, 1.28, -0.6);
  await breath();
  furnish(scene);
  await breath();

  // The arena stands outside the arches.
  const loader = new T.TextureLoader();
  const [day, evening, night] = await Promise.all([morning, afternoon, midnight].map((url) => loader.loadAsync(url)));
  const views = { day, evening, night };
  for (const map of Object.values(views)) {
    map.colorSpace = T.SRGBColorSpace;
    map.repeat.set(0.5, 0.43);
    map.offset.set(0.245, 0.57);
  }
  const view = new T.Mesh(new T.PlaneGeometry(4.5, 2.42), new T.MeshBasicMaterial({ map: day }));
  view.position.set(3.25, 1.86, -5);
  scene.add(view);

  const hemi = new T.HemisphereLight(0xffffff, 0xffffff, 1);
  const sun = new T.SpotLight(0xffffff, 1, 22, 0.62, 0.5, 1.4);
  sun.position.set(5.2, 5.6, 7.4);
  sun.target.position.set(-0.4, 0.4, -0.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { near: 3, far: 18 });
  Object.assign(sun.shadow, { bias: -0.0004, normalBias: 0.012, radius: 4, autoUpdate: false });
  // A warm glow from the open side keeps faces and the near vine readable.
  const front = new T.DirectionalLight(0xffcf9c, 1);
  front.position.set(-1.5, 2.2, 6);
  scene.add(sun.target);
  const point = (color, at, reach) => {
    const light = new T.PointLight(color, 1, reach, 1.7);
    light.position.set(...at);
    return light;
  };
  const lamps = flames.lamps.map(([x, y, z]) => ({
    light: point(0xffb978, [x, y - 0.05, z + 0.1], 6),
    ...flame(scene, [x, y - 0.09, z], 0.17, 1.5),
  }));
  const candles = flames.candles.map(([x, y, z]) => flame(scene, [x, y - 0.015, z], 0.095, 0.9));
  const [hx, hy, hz] = flames.hearth;
  const fire = {
    light: point(0xff8b48, [hx + 0.55, hy + 0.25, hz], 6),
    ...flame(scene, [hx + 0.06, hy - 0.16, hz], 0.62, 2.4),
  };
  const embers = [-0.2, 0.2].map((d) => flame(scene, [hx + 0.08, hy - 0.16, hz + d], 0.44));
  const steady = [hemi, sun, front, ...lamps.map((l) => l.light)];
  for (const light of [...steady, fire.light]) {
    light.layers.enableAll();
    scene.add(light);
  }

  await breath();
  const livia = host(scene, -1.3, bar.top, bar.z - 0.64);
  livia.root.traverse((o) => o.layers.set(moving));
  // Only the contact under the feet. The furniture's own shadows are part of the still picture.
  const contact = new T.Mesh(
    new T.PlaneGeometry(1, 0.8).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true, depthWrite: false, vertexShader:
        'varying vec2 p;void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 p;void main(){gl_FragColor=vec4(.05,.02,.03,.62*pow(max(0.,1.-length(p)*2.),1.3));}',
    }),
  );
  contact.position.y = 0.02;
  contact.layers.set(moving);
  scene.add(contact);

  // Furniture never moves, so it is drawn once with its depth. Each frame adds people and flames.
  const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const sheet = (options) => {
    const target = new T.WebGLRenderTarget(4, 4, { samples: 4, type: T.HalfFloatType, ...options });
    target.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType);
    return target;
  };
  const backdrop = sheet(),
    firelight = new T.WebGLRenderTarget(4, 4, { samples: 4, type: T.HalfFloatType }),
    // Redrawn every frame. Multisampling here doubled the GPU time, so `finish` smooths the edges instead.
    picture = sheet({ samples: 0 });
  const value = (value) => ({ value });
  const quad = (material) => {
    const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), material),
      stage = new T.Scene();
    mesh.frustumCulled = false;
    stage.add(mesh);
    return stage;
  };
  const paste = new T.ShaderMaterial({
    depthFunc: T.AlwaysDepth,
    uniforms: {
      base: value(backdrop.texture), glow: value(firelight.texture), depth: value(backdrop.depthTexture),
      pulse: value(1), part: value(new T.Vector4(0, 0, 1, 1)),
    },
    vertexShader: screenVertex,
    fragmentShader: `varying vec2 p;uniform sampler2D base,glow,depth;uniform float pulse;uniform vec4 part;
      void main(){
        vec2 q=part.xy+p*part.zw;
        gl_FragColor=vec4(texture2D(base,q).rgb+texture2D(glow,q).rgb*pulse,0.);
        gl_FragDepth=texture2D(depth,q).x;
      }`,
  });
  const finish = new T.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: {
      picture: value(picture.texture), depth: value(picture.depthTexture), texel: value(new T.Vector2()),
      planes: value(new T.Vector2(camera.near, camera.far)),
    },
    vertexShader: screenVertex,
    fragmentShader: `varying vec2 p;uniform sampler2D picture,depth;uniform vec2 texel,planes;
      // 1/z is linear across a flat surface, so its second difference marks only folds and outlines.
      float inv(vec2 q){float d=texture2D(depth,q).x;return mix(1./planes.x,1./planes.y,d);}
      float fold(vec2 d,float c){float k=inv(p+d)+inv(p-d)-2.*c;return max(max(0.,-k),.6*max(0.,k))/c;}
      // Only people and flames leave alpha. The room's own edges were smoothed when it was baked.
      vec4 tap(vec2 q){vec4 t=texture2D(picture,q);return vec4(t.rgb/(1.+max(t.r,max(t.g,t.b))),t.a);}
      float grey(vec3 t){return dot(t,vec3(.299,.587,.114));}
      vec3 smoothed(){
        vec4 m=tap(p),nw=tap(p-texel*.5),ne=tap(p+texel*vec2(.5,-.5)),sw=tap(p+texel*vec2(-.5,.5)),se=tap(p+texel*.5);
        vec3 col=m.rgb;
        float a=grey(nw.rgb),b=grey(ne.rgb),c=grey(sw.rgb),d=grey(se.rgb),e=grey(col);
        float low=min(e,min(min(a,b),min(c,d))),high=max(e,max(max(a,b),max(c,d)));
        if(nw.a+ne.a+sw.a+se.a>0.&&high-low>max(.02,high*.1)){
          // Blend along the edge, never across it.
          vec2 dir=vec2(c+d-a-b,a+c-b-d);
          dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+max((a+b+c+d)*.03,.008)),-8.,8.)*texel;
          vec3 near=.5*(tap(p-dir/6.).rgb+tap(p+dir/6.).rgb);
          vec3 far=.5*near+.25*(tap(p-dir*.5).rgb+tap(p+dir*.5).rgb);
          float g=grey(far);
          col=g<low||g>high?near:far;
        }
        return col/max(1.-max(col.r,max(col.g,col.b)),1e-3);
      }
      void main(){
        float c=inv(p);
        float e=max(fold(vec2(texel.x,0.),c),fold(vec2(0.,texel.y),c));
        e=max(e,.8*max(fold(texel,c),fold(vec2(texel.x,-texel.y),c)));
        float line=smoothstep(.0035,.016,e)*.86*smoothstep(.07,.16,c);
        vec3 col=smoothed();
        col=mix(col,col*vec3(.1,.055,.07),line);
        col*=1.-.62*smoothstep(.32,.86,length((p-vec2(.5,.52))*vec2(1.,.9)));
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const pasteStage = quad(paste),
    finishStage = quad(finish);

  let hour = hours.day,
    current = '',
    guests = [],
    hero,
    rig,
    body = walker(),
    calm = false,
    stale = true;
  // The full picture is always wide. A narrow screen looks at the part around the player.
  let width = 0, height = 0, wide = 0, ratio = 1, shift = 0;
  function measure() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return false;
    if (w === width && h === height) return true;
    width = w;
    height = h;
    wide = Math.max(w, Math.round(h * 1.5));
    ratio = Math.min(devicePixelRatio, 1.5, Math.sqrt(1050000 / (w * h)));
    renderer.setSize(Math.round(w * ratio), Math.round(h * ratio), false);
    const size = renderer.getDrawingBufferSize(new T.Vector2());
    picture.setSize(size.x, size.y);
    const full = Math.round(size.x * (wide / w));
    backdrop.setSize(full, size.y);
    firelight.setSize(full, size.y);
    finish.uniforms.texel.value.set(1 / size.x, 1 / size.y);
    camera.aspect = wide / h;
    const slope = Math.tan((29 * Math.PI) / 180) / Math.min(camera.aspect, 1.78);
    camera.fov = (Math.atan(slope) * 360) / Math.PI;
    camera.clearViewOffset();
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    shift = target();
    stale = true;
    return true;
  }
  const at = new T.Vector3();
  function project(x, y, z) {
    // Always in the wide picture, whichever part is on screen.
    at.set(x, y, z).applyMatrix4(camera.matrixWorldInverse);
    const f = height / 2 / Math.tan((camera.fov * Math.PI) / 360);
    return [wide / 2 - (at.x * f) / at.z, height / 2 + (at.y * f) / at.z, -f / at.z];
  }
  const target = () =>
    Math.max(0, Math.min(wide - width, project(body.state.x, 1, body.state.z)[0] - width / 2));
  function bake() {
    stale = false;
    camera.clearViewOffset();
    // Dimmed, not hidden: a different number of lights would compile every material again.
    fire.light.intensity = 0;
    // The first pass includes the guests, only to let them cast their shadows.
    sun.shadow.needsUpdate = true;
    if (hero) hero.root.visible = false;
    camera.layers.enableAll();
    renderer.setRenderTarget(backdrop);
    renderer.clear();
    renderer.render(scene, camera);
    camera.layers.set(still);
    renderer.clear();
    renderer.render(scene, camera);
    // The hearth is kept apart, so its light can breathe.
    const lit = steady.map((light) => light.intensity);
    for (const light of steady) light.intensity = 0;
    fire.light.intensity = hour.fire;
    view.material.color.setScalar(0);
    renderer.setRenderTarget(firelight);
    renderer.setClearColor(0x000000);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setClearColor('#150c12');
    view.material.color.setScalar(hour.view);
    steady.forEach((light, i) => (light.intensity = lit[i]));
    camera.layers.set(moving);
    if (hero) hero.root.visible = true;
  }
  let last = 0;
  function draw(now) {
    if (!measure()) return;
    const dt = Math.min(0.1, last ? (now - last) / 1000 : 0),
      t = calm ? 3 : now / 1000;
    last = now;
    if (calm && body.state.active) body.finish();
    body.step(dt);
    livia.pose(t);
    for (const g of guests) g.pose(t);
    if (hero) {
      const { x, z, heading } = body.state;
      hero.root.position.set(x, 0, z);
      hero.root.rotation.y = heading;
      contact.position.x = x;
      contact.position.z = z;
      rig.pose(body.state, t);
    }
    if (stale) bake();
    const pulse = (i) => (calm ? 1 : 0.93 + 0.05 * Math.sin(t * 11 + i * 4) + 0.045 * Math.sin(t * 19.3 + i * 7));
    lamps.forEach((l, i) => (l.glow.material.uniforms.power.value = 0.62 * hour.haze * pulse(i)));
    candles.forEach((l, i) => (l.glow.material.uniforms.power.value = 0.7 * hour.haze * pulse(i + 5)));
    fire.light.intensity = hour.fire * pulse(9);
    fire.glow.material.uniforms.power.value = 0.6 * hour.haze * pulse(9);
    [...lamps, ...candles, fire, ...embers].forEach((f, i) => (f.body.material.uniforms.clock.value = t + i * 1.7));

    shift += (target() - shift) * (calm ? 1 : 1 - Math.exp(-dt * 5));
    const left = Math.round(shift * ratio) / ratio;
    paste.uniforms.pulse.value = pulse(9);
    paste.uniforms.part.value.set(left / wide, 0, width / wide, 1);
    camera.setViewOffset(wide, height, left, 0, width, height);
    renderer.setRenderTarget(picture);
    renderer.clear();
    renderer.render(pasteStage, flat);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(finishStage, flat);
  }
  return {
    canvas,
    draw,
    /** Compiles everything on show. Drawing right away would freeze the game until the driver is done. */
    async ready() {
      renderer.initTexture(view.material.map);
      await breath();
      camera.layers.enableAll();
      renderer.setRenderTarget(picture);
      renderer.compile(scene, camera);
      renderer.compile(pasteStage, flat);
      renderer.setRenderTarget(null);
      renderer.compile(finishStage, flat);
      return compiled(renderer.info.programs, () => renderer.getContext().isContextLost());
    },
    enter(outfit, place, quiet) {
      calm = quiet;
      if (hero) {
        hero.root.removeFromParent();
        hero.release();
      }
      hero = playable(outfit);
      if (!hero) throw new Error('Gladyatör modeli yok');
      // Weapons stay at the door.
      hero.blade.visible = false;
      const shield = hero.root.getObjectByName('Clipeus');
      if (shield) shield.visible = false;
      hero.root.traverse((o) => {
        o.layers.set(moving);
        o.castShadow = false;
      });
      scene.add(hero.root);
      // Nobody waits for a drink with raised fists.
      rig = strider(hero, { relaxed: true });
      body = walker({ stance: resting(outfit.build) });
      body.place(place, -Math.PI / 2);
      last = 0;
      stale = true;
      if (width) shift = target();
    },
    setHour(name) {
      if (current === name) return;
      current = name;
      hour = hours[name];
      renderer.toneMappingExposure = hour.exposure;
      hemi.color.set(hour.sky);
      hemi.groundColor.set(hour.ground);
      hemi.intensity = hour.ambient;
      front.intensity = hour.front;
      sun.color.set(hour.sun);
      sun.intensity = hour.power;
      for (const l of lamps) l.light.intensity = hour.lamp;
      view.material.map = views[name];
      view.material.color.setScalar(hour.view);
      stale = true;
    },
    setGuests(list) {
      const kept = [];
      for (const g of guests) {
        if (list.some((x) => x.patron === g.patron && x.seat === g.seat)) kept.push(g);
        else free(g.root);
      }
      guests = list.map(({ patron, seat }, i) => {
        const old = kept.find((g) => g.patron === patron);
        if (old) return old;
        const place = seats[seat];
        // Look towards the closest neighbour.
        const near = list
          .filter((x) => x.seat !== seat)
          .map((x) => seats[x.seat])
          .sort((a, b) => Math.hypot(a.x - place.x, a.z - place.z) - Math.hypot(b.x - place.x, b.z - place.z))[0];
        const angle = near ? Math.atan2(near.x - place.x, near.z - place.z) - place.turn : 0;
        const person = guest(scene, place, looks[patron], {
          offset: (patron * 0.37 + seat * 0.23) % 1,
          pace: (patron * 0.61) % 1,
          look: Math.max(-0.75, Math.min(0.75, Math.atan2(Math.sin(angle), Math.cos(angle)))),
          color: ['#b9562f', '#cf7a43', '#39777a'][i % 3],
        });
        person.root.traverse((o) => o.layers.set(moving));
        return Object.assign(person, { patron, seat });
      });
      stale = true;
    },
    walk(path, face, done) {
      body.go(rounded(path, (x, z) => !blocked(x, z)), face, { done });
    },
    // A new route starts where the player can stop, not in the middle of a step.
    where: () => body.where(),
    listen(patron) {
      for (const g of guests) {
        g.listen = 0;
        if (g.patron !== patron) continue;
        const angle = Math.atan2(body.state.x - seats[g.seat].x, body.state.z - seats[g.seat].z) - seats[g.seat].turn;
        g.listen = Math.max(-1, Math.min(1, Math.atan2(Math.sin(angle), Math.cos(angle)))) || 0.01;
      }
    },
    anchors() {
      measure();
      const box = (x, plane, z) => {
        const [cx, top, scale] = project(x, plane + 0.72, z);
        return { x: cx, y: top, width: 0.62 * scale, height: 0.86 * scale };
      };
      const places = new Map([[-1, box(-1.3, bar.top, bar.z - 0.64)]]);
      for (const g of guests) places.set(g.patron, box(seats[g.seat].x, seats[g.seat].plane, seats[g.seat].z));
      return places;
    },
    pan: () => shift,
    floorAt(x, y) {
      const f = height / 2 / Math.tan((camera.fov * Math.PI) / 360);
      at.set(x + shift - wide / 2, height / 2 - y, -f).transformDirection(camera.matrixWorld);
      if (at.y > -0.02) return null;
      const k = -camera.position.y / at.y;
      return { x: camera.position.x + at.x * k, z: camera.position.z + at.z * k };
    },
    leave() {
      for (const g of guests) free(g.root);
      guests = [];
      hero?.root.removeFromParent();
      hero?.release();
      hero = rig = undefined;
      for (const x of [backdrop, firelight, picture]) x.dispose();
      width = height = 0;
    },
  };
}
