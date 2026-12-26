import * as T from 'three';
import { extent, zones, lamps, hearths, scatter, palette } from '../../src/city/grounds.ts';

// Paints the evening's light, the wear and the moss into the city painting, once per time of
// day. The game only ships the three finished pictures. To renew them run `npm run dev`, open
// /tools/city/ and save each picture over the file of the same name in src/art/.
const [W, H] = extent;
const screen = `varying vec2 at;void main(){at=vec2(uv.x,1.-uv.y);gl_Position=vec4(position.xy,0.,1.);}`;
const common = `
  varying vec2 at;
  uniform sampler2D grain;
  const vec2 size=vec2(1586.,992.);
  float noise(vec2 p){return texture2D(grain,p/64.).r;}
  float luma(vec3 c){return dot(c,vec3(.3,.59,.11));}`;

const reliefShader = `
  ${common}
  uniform sampler2D paint,masks;
  uniform float relief;
  float tone(vec2 p,float level){return luma(textureLod(paint,p,level).rgb);}
  void main(){
    vec2 px=1./size,p=at*size;
    vec3 c=texture2D(paint,at).rgb;
    float ground=texture2D(masks,at).r;
    // Painted joints are dark, so tone doubles as height once broad shadows are removed.
    vec2 slope=vec2(tone(at+vec2(px.x,0.),0.)-tone(at-vec2(px.x,0.),0.),
                    tone(at+vec2(0.,px.y),0.)-tone(at-vec2(0.,px.y),0.));
    vec2 broad=vec2(tone(at+vec2(px.x*8.,0.),4.)-tone(at-vec2(px.x*8.,0.),4.),
                    tone(at+vec2(0.,px.y*8.),4.)-tone(at-vec2(0.,px.y*8.),4.))/8.;
    float lit=dot(slope-broad,normalize(vec2(.8,.6)));
    float land=smoothstep(.2,.32,at.y);
    vec3 v=c*c;
    v*=1.+clamp(lit*relief*mix(.2*land,.85,ground),-.3,.34);
    // Exaggerate the shade each slab already has, then add wear, damp and dust.
    float slab=clamp(tone(at,3.)-tone(at,5.5),-.1,.1);
    float wear=noise(p*vec2(.052,.11)),stain=noise(p*vec2(.0091,.02)+7.3),dust=noise(p*vec2(.6,1.1));
    float joint=min(0.,tone(at,0.)-tone(at,2.5));
    v*=1.+ground*(slab*1.5+(wear-.5)*.16+(stain-.5)*.3+(dust-.5)*.09+joint*.9);
    v=mix(v,v*mix(vec3(.93,.97,1.07),vec3(1.06,1.,.9),stain),ground*.8);
    float water=texture2D(masks,at).g*smoothstep(.03,.17,c.b-c.r);
    gl_FragColor=vec4(sqrt(v),water);
  }`;

const count = lamps.length + hearths.length;
const poolShader = `
  ${common}
  uniform sampler2D paint,masks;
  uniform vec4 lights[${count}];
  uniform vec2 power[${count}];
  uniform float night;
  void main(){
    vec2 p=at*size,px=1./size;
    float ground=texture2D(masks,at).r;
    vec2 slope=vec2(luma(texture2D(paint,at+vec2(px.x,0.)).rgb)-luma(texture2D(paint,at-vec2(px.x,0.)).rgb),
                    luma(texture2D(paint,at+vec2(0.,px.y)).rgb)-luma(texture2D(paint,at-vec2(0.,px.y)).rgb));
    float polish=smoothstep(.42,.72,noise(p*vec2(.021,.05)+3.)*.65+noise(p*vec2(.12,.23))*.35);
    float glow=0.,halo=0.;
    for(int i=0;i<${count};i++){
      vec4 l=lights[i];
      float strength=power[i].x;
      vec2 d=(p-l.xz)*vec2(1.,2.5);
      float far=length(d)+.1,fall=1./(1.+dot(d,d)/(l.w*l.w));
      fall*=fall;
      float side=clamp(1.-dot(slope,d/far)*3.4,.35,1.8);
      glow+=strength*fall*mix(.32,side,ground);
      // Oiled and worn slabs return a long reflection. Dry ones do not.
      float below=p.y-l.z;
      glow+=night*ground*strength*polish*1.5*exp(-abs(p.x-l.x)/11.)*exp(-abs(below-26.)/42.);
      vec2 h=p-l.xy;
      halo+=power[i].x*exp(-dot(h,h)/2100.);
    }
    vec3 c=texture2D(paint,at).rgb;
    float ember=halo*smoothstep(.55,.95,c.r)*smoothstep(.12,.45,c.r-c.b);
    gl_FragColor=vec4(sqrt(clamp(glow/3.,0.,1.)),ember,0.,1.);
  }`;

const blurShader = `
  ${common}
  uniform sampler2D paint;
  uniform vec2 stride;
  void main(){
    float sum=0.;
    for(int i=-6;i<=6;i++)sum+=texture2D(paint,vec2(at.x,1.-at.y)+stride*float(i)).g*exp(-float(i*i)/14.);
    gl_FragColor=vec4(0.,sum/6.4,0.,1.);
  }`;

const mossShader = {
  vertexShader: `
    attribute vec4 clump;
    varying vec2 local;varying float tone;
    void main(){
      local=position.xy;tone=clump.w;
      vec2 p=clump.xy+position.xy*clump.z*vec2(1.7,.95);
      gl_Position=vec4(p.x/${W / 2}.-1.,1.-p.y/${H / 2}.,0.,1.);
    }`,
  fragmentShader: `
    varying vec2 local;varying float tone;
    uniform vec3 light;
    void main(){
      float a=atan(local.y,local.x),r=length(local);
      float leaf=.68+.2*sin(a*5.+tone*40.)+.1*sin(a*9.+tone*17.);
      float cover=1.-smoothstep(leaf-.16,leaf,r);
      if(cover<.02)discard;
      vec3 c=mix(vec3(.2,.26,.08),vec3(.5,.53,.17),clamp(.45-local.y*.55-local.x*.3+(tone-.5)*.6,0.,1.));
      c*=mix(.5,1.,1.-smoothstep(leaf-.42,leaf-.1,r)*.7);
      gl_FragColor=vec4(c*light,cover*.7);
    }`,
};

const frameShader = `
  ${common}
  uniform sampler2D base,pools,bloom;
  uniform vec3 gain;
  uniform float lamp,shafts,bloomGain,saturation,night;
  void main(){
    vec2 q=at,p=at*size;
    vec4 c=texture2D(base,vec2(q.x,1.-q.y));
    vec3 stone=c.rgb*c.rgb;
    vec2 pool=texture2D(pools,vec2(at.x,1.-at.y)).rg;
    float glow=pool.r*pool.r*3.*lamp;
    vec3 v=stone*gain;
    v+=glow*vec3(1.,.5,.17)*(v*1.15+.012+luma(v)*.5);
    if(night<.5){
      float cloud=noise(p*vec2(.0052,.0105)+.3);
      v*=1.-.17*smoothstep(.5,.78,cloud)*smoothstep(300.,430.,p.y);
    }
    if(shafts>0.){
      float across=p.x-p.y*.42;
      float beam=smoothstep(.42,.86,noise(vec2(across*.021+.1,2.5)))*(.65+.35*noise(p*.03+1.4));
      float reach=(1.-smoothstep(120.,900.,p.x-p.y*.35))*(1.-smoothstep(60.,700.,p.y));
      v+=shafts*reach*(beam*.42+.06)*vec3(1.,.7,.34);
    }
    v+=texture2D(bloom,vec2(at.x,1.-at.y)).g*bloomGain*vec3(1.,.46,.14);
    float edge=length((at-.5)*vec2(1.35,1.28));
    v*=1.-.3*smoothstep(.6,1.,edge);
    v*=1.-.5*(1.-smoothstep(0.,.13,at.y))*mix(1.,.5,night)-.6*smoothstep(.8,1.,at.y);
    v=mix(vec3(luma(v)),v,saturation);
    gl_FragColor=vec4(sqrt(max(v,0.)),1.);
  }`;

function noiseTexture() {
  const data = new Uint8Array(64 * 64 * 4);
  let a = 9176;
  for (let i = 0; i < 64 * 64; i++) {
    a = (Math.imul(a, 48271) >>> 0) % 2147483647;
    data[i * 4] = (a >>> 8) & 255;
    data[i * 4 + 3] = 255;
  }
  const texture = new T.DataTexture(data, 64, 64);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.magFilter = texture.minFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
function maskTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = W / 2;
  canvas.height = H / 2;
  const c = canvas.getContext('2d');
  c.fillStyle = '#000';
  c.fillRect(0, 0, W, H);
  c.scale(0.5, 0.5);
  function fill(areas, color, soft, mode = 'lighter') {
    c.globalCompositeOperation = mode;
    c.filter = 'blur(' + soft + 'px)';
    c.fillStyle = color;
    for (const area of areas) {
      c.beginPath();
      for (const [x, y] of area) c.lineTo(x, y);
      c.fill();
    }
  }
  fill(zones.ground, '#f00', 1);
  fill(zones.raised, '#0ff', 1, 'multiply');
  fill(zones.water, '#0f0', 1);
  const texture = new T.CanvasTexture(canvas);
  texture.flipY = false;
  return texture;
}
async function openPainting(urls) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  for (const url of urls) {
    const image = new Image();
    image.src = url;
    await image.decode();
    canvas.getContext('2d').drawImage(image, 0, 0, W, H);
  }
  const texture = new T.CanvasTexture(canvas);
  texture.flipY = false;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/** The finished square as a WebP blob. `urls` are painted over each other in order. */
export async function bake(urls, time) {
  const paint = await openPainting(urls),
    look = palette(time),
    night = time === 'Gece' ? 1 : 0;
  const renderer = new T.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
  renderer.setSize(W, H, false);
  const quad = new T.PlaneGeometry(2, 2),
    flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const grain = noiseTexture(),
    masks = maskTexture();
  const slot = (value = null) => ({ value });
  const pass = (fragmentShader, uniforms) => {
    const mesh = new T.Mesh(
      quad,
      new T.ShaderMaterial({
        vertexShader: screen,
        fragmentShader,
        uniforms: { grain: slot(grain), ...uniforms },
        depthTest: false,
        depthWrite: false,
      }),
    );
    mesh.frustumCulled = false;
    const scene = new T.Scene();
    scene.add(mesh);
    return scene;
  };
  const target = (w, h, more) =>
    new T.WebGLRenderTarget(w, h, {
      depthBuffer: false, magFilter: T.LinearFilter, minFilter: T.LinearFilter, ...more,
    });
  const run = (scene, to = null) => {
    renderer.setRenderTarget(to);
    renderer.render(scene, flat);
  };
  const fires = [...lamps, ...hearths];
  const relief = pass(reliefShader, {
    paint: slot(paint), masks: slot(masks), relief: slot(look.relief),
  });
  const mossGeometry = new T.InstancedBufferGeometry();
  mossGeometry.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  mossGeometry.setIndex([0, 1, 2, 0, 2, 3]);
  const clumps = scatter(520, 3).sort((a, b) => a.y - b.y);
  mossGeometry.setAttribute(
    'clump',
    new T.InstancedBufferAttribute(new Float32Array(clumps.flatMap((m) => [m.x, m.y, m.size, m.tone])), 4),
  );
  mossGeometry.instanceCount = clumps.length;
  const moss = new T.Mesh(
    mossGeometry,
    new T.ShaderMaterial({
      ...mossShader, uniforms: { light: slot(new T.Vector3().setScalar(night ? 0.4 : 1)) },
      transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide,
    }),
  );
  moss.frustumCulled = false;
  moss.renderOrder = 1;
  relief.add(moss);

  const base = target(1904, 1190, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }),
    pools = target(W / 2, H / 2),
    swap = target(256, 160),
    bloom = target(256, 160);
  run(relief, base);
  run(
    pass(poolShader, {
      paint: slot(paint),
      masks: slot(masks),
      night: slot(night),
      lights: slot(fires.map(([x, y, ground, reach]) => new T.Vector4(x, y, ground, reach))),
      power: slot(fires.map((l, i) => new T.Vector2(i < lamps.length && !night ? 0 : l[4], 0))),
    }),
    pools,
  );
  run(pass(blurShader, { paint: slot(pools.texture), stride: slot(new T.Vector2(1 / 170, 0)) }), swap);
  run(pass(blurShader, { paint: slot(swap.texture), stride: slot(new T.Vector2(0, 1 / 110)) }), bloom);
  run(
    pass(frameShader, {
      base: slot(base.texture),
      pools: slot(pools.texture),
      bloom: slot(bloom.texture),
      gain: slot(new T.Vector3(...look.gain)),
      lamp: slot(look.lamp),
      shafts: slot(look.shafts),
      bloomGain: slot(look.bloom),
      saturation: slot(look.saturation),
      night: slot(night),
    }),
  );
  const blob = await new Promise((done) => renderer.domElement.toBlob(done, 'image/webp', 0.86));
  renderer.dispose();
  renderer.forceContextLoss();
  return blob;
}
