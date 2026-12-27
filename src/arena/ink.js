import * as T from 'three';

// Draws the fighters, inks their outlines from the depth and smooths the result.
// Multisampling is left out on purpose: on integrated graphics it costs more than both passes here.
const screenVertex = 'varying vec2 p;void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}';

export function inker(renderer) {
  const picture = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType });
  picture.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType);
  const drawn = new T.WebGLRenderTarget(4, 4, { depthBuffer: false });
  const texel = { value: new T.Vector2() },
    reach = { value: new T.Vector2() },
    heft = { value: 1 },
    range = { value: 1 };
  const lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = (options) => {
    const mesh = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({ vertexShader: screenVertex, blending: T.NoBlending, ...options }),
    );
    mesh.frustumCulled = false;
    const stage = new T.Scene();
    stage.add(mesh);
    return { mesh, stage };
  };
  const line = quad({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      picture: { value: picture.texture },
      depth: { value: picture.depthTexture },
      toneMappingExposure: { value: renderer.toneMappingExposure },
      reach,
      heft,
      range,
    },
    // Three only tone maps on the way to the canvas, so this pass does it itself.
    fragmentShader: `#include <tonemapping_pars_fragment>
      varying vec2 p;uniform sampler2D picture,depth;uniform vec2 reach;uniform float range,heft;
      float far(vec2 q){return texture2D(depth,q).x*range;}
      // Depth is linear across a flat surface, so its second difference marks only folds and outlines.
      float fold(vec2 d,float c){float k=far(p+d)+far(p-d)-2.*c;return max(k,-.55*k);}
      float nearest(vec2 d){return min(min(far(p+vec2(d.x,0.)),far(p-vec2(d.x,0.))),min(far(p+vec2(0.,d.y)),far(p-vec2(0.,d.y))));}
      void main(){
        vec4 t=texture2D(picture,p);
        // Most of the screen is empty. Four soft taps cover everything the widest stroke can reach.
        vec2 r=reach*1.5,s=vec2(r.x,-r.y);
        if(t.a+texture2D(picture,p+r).a+texture2D(picture,p-r).a+texture2D(picture,p+s).a+texture2D(picture,p-s).a<=0.){
          gl_FragColor=vec4(0.);return;
        }
        float c=far(p);
        // The contour lies just outside the nearer shape. Drawn inside, it would swallow thin arms.
        float outer=max(smoothstep(.09,.22,c-nearest(reach)),heft*smoothstep(.09,.22,c-nearest(reach*2.)));
        float e=max(fold(vec2(reach.x,0.),c),fold(vec2(0.,reach.y),c));
        e=max(e,.8*max(fold(reach,c),fold(vec2(reach.x,-reach.y),c)));
        // A larger step is an outline, and that is already covered from the other side.
        float inner=smoothstep(.022,.085,e)*(1.-smoothstep(.1,.25,e))*.8;
        float ink=max(outer*.92,inner*step(.01,t.a));
        vec3 col=ACESFilmicToneMapping(t.rgb/max(t.a,1e-3));
        col=mix(col*t.a,vec3(.014,.005,.006),ink);
        float a=mix(t.a,1.,ink);
        gl_FragColor=vec4(sRGBTransferOETF(vec4(col/max(a,1e-3),1.)).rgb*a,a);
      }`,
  });
  const smooth = quad({
    depthFunc: T.AlwaysDepth,
    uniforms: { drawn: { value: drawn.texture }, depth: { value: picture.depthTexture }, texel, range },
    fragmentShader: `varying vec2 p;uniform sampler2D drawn,depth;uniform vec2 texel;uniform float range;
      // Dark hair against nothing is still an edge, so coverage counts as brightness.
      float grey(vec4 t){return dot(t,vec4(.299,.587,.114,.6));}
      void main(){
        vec4 m=texture2D(drawn,p),nw=texture2D(drawn,p-texel*.5),ne=texture2D(drawn,p+texel*vec2(.5,-.5)),
          sw=texture2D(drawn,p+texel*vec2(-.5,.5)),se=texture2D(drawn,p+texel*.5);
        gl_FragDepth=1.;
        gl_FragColor=vec4(0.);
        if(nw.a+ne.a+sw.a+se.a<=0.)return;
        gl_FragDepth=texture2D(depth,p).x;
        float a=grey(nw),b=grey(ne),c=grey(sw),d=grey(se),e=grey(m);
        float low=min(e,min(min(a,b),min(c,d))),high=max(e,max(max(a,b),max(c,d)));
        if(high-low>max(.03,high*.09)){
          // Blend along the edge, never across it.
          vec2 dir=vec2(c+d-a-b,a+c-b-d);
          dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+max((a+b+c+d)*.03,.008)),-8.,8.)*texel;
          vec4 near=.5*(texture2D(drawn,p-dir/6.)+texture2D(drawn,p+dir/6.));
          vec4 wide=.5*near+.25*(texture2D(drawn,p-dir*.5)+texture2D(drawn,p+dir*.5));
          float g=grey(wide);
          // Outlines are smoothed fully. Inside a shape a full blur would wipe out the eyes and the brows.
          vec2 q=vec2(texel.x,-texel.y);
          float f0=texture2D(depth,p-texel).x,f1=texture2D(depth,p+texel).x,f2=texture2D(depth,p-q).x,f3=texture2D(depth,p+q).x;
          float outline=step(.05,(max(max(f0,f1),max(f2,f3))-min(min(f0,f1),min(f2,f3)))*range);
          m=mix(m,g<low||g>high?near:wide,mix(.4,1.,outline));
        }
        gl_FragColor=m;
      }`,
  });
  const size = new T.Vector2();
  function fit() {
    renderer.getDrawingBufferSize(size);
    if (picture.width === size.x && picture.height === size.y) return;
    picture.setSize(size.x, size.y);
    drawn.setSize(size.x, size.y);
    texel.value.set(1 / size.x, 1 / size.y);
    // The stroke keeps its share of the picture on dense screens.
    const thick = Math.max(1, size.y / 900);
    reach.value.set(thick / size.x, thick / size.y);
    // Small fighters keep a single thin line.
    heft.value = 0.55 * T.MathUtils.smoothstep(size.y, 360, 720);
  }
  /** `above` holds trails and sparks. A scene of their own keeps the lights of the first one settled. */
  function render(scene, above, camera) {
    fit();
    range.value = camera.far - camera.near;
    renderer.setRenderTarget(picture);
    renderer.render(scene, camera);
    renderer.setRenderTarget(drawn);
    renderer.render(line.stage, lens);
    renderer.setRenderTarget(null);
    renderer.render(smooth.stage, lens);
    renderer.autoClear = false;
    renderer.render(above, camera);
    renderer.autoClear = true;
  }
  /** Shaders depend on where they draw, so each part compiles against its own target. */
  async function compile(scene, above, camera) {
    const jobs = [];
    const prepare = (target, ...what) => {
      renderer.setRenderTarget(target);
      jobs.push(renderer.compileAsync(...what));
    };
    prepare(picture, scene, camera);
    prepare(drawn, line.stage, lens);
    prepare(null, smooth.stage, lens);
    prepare(null, above, camera);
    await Promise.all(jobs);
  }
  function dispose() {
    for (const x of [picture.depthTexture, picture, drawn]) x.dispose();
    for (const { mesh } of [line, smooth]) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }
  return { render, compile, dispose };
}
