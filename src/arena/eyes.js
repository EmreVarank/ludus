import * as T from 'three';

// Measured on the two shipped heads, in bind-pose millimetres above z = 1.6 m.
// `rim` lists the visible eyelid edge from the inner to the outer corner.
export const landmarks = {
  man: {
    eye: [31, 15.1],
    depth: -0.1279,
    brow: 0,
    nose: 0,
    mouth: 0,
    upper: [[19.6, 13.7], [23.7, 16.2], [28.1, 17.5], [32.5, 17.9], [37.2, 16.7], [42.4, 14.9]],
    lower: [[19.6, 13.7], [22.5, 12.8], [28, 12.3], [33, 12.7], [38, 13.5], [42.4, 14.9]],
  },
  woman: {
    eye: [28.8, 11.8],
    depth: -0.1166,
    brow: -6.5,
    nose: 4,
    mouth: 7.5,
    upper: [[17.6, 10.8], [21, 14], [25, 15.3], [30, 15.6], [35, 15.1], [40, 12.6]],
    lower: [[17.6, 10.8], [20.5, 8.6], [26, 7.9], [31, 7.9], [36, 9], [40, 12.6]],
  },
};
const radius = 0.0118;

// Two real eyeballs behind the modelled lids. They ride on the head bone and share the
// body's bind space. The lid slides over the ball, so a blink hides the iris and its glint.
export function eyes(body, style, expression, fit) {
  const mark = landmarks[style.woman ? 'woman' : 'man'];
  const head = body.skeleton.bones.findIndex((b) => b.name === 'head');
  const position = [],
    normal = [],
    local = [],
    index = [];
  const ball = new T.SphereGeometry(1, 14, 8, 0, Math.PI, 0, Math.PI).rotateX(Math.PI / 2);
  // Only the front half can ever show.
  const p = ball.attributes.position;
  for (const side of [-1, 1]) {
    const at = fit(side * mark.eye[0] * 0.001, 1.6 + mark.eye[1] * 0.001);
    const base = position.length / 3;
    for (let i = 0; i < p.count; i++) {
      const n = [p.getX(i), p.getY(i), p.getZ(i)];
      position.push(at.x + n[0] * radius, mark.depth + n[1] * radius, at.z + n[2] * radius);
      normal.push(...n);
      local.push(...n.map((v) => v * radius * 1000), side);
    }
    for (const i of ball.index.array) index.push(base + i);
  }
  ball.dispose();
  const count = position.length / 3;
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3));
  g.setAttribute('globe', new T.Float32BufferAttribute(local, 4));
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(new Uint16Array(count * 4).fill(head), 4));
  g.setAttribute(
    'skinWeight',
    new T.Float32BufferAttribute(
      Float32Array.from({ length: count * 4 }, (_, i) => Number(i % 4 === 0)),
      4,
    ),
  );
  g.setIndex(index);
  const material = new T.MeshStandardMaterial({ roughness: 0.16, metalness: 0 });
  const lid = new T.Color(style.skin).multiplyScalar(0.6).lerp(new T.Color('#5a2016'), 0.2);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.expression = { value: expression };
    shader.uniforms.lidColor = { value: lid };
    shader.vertexShader =
      'attribute vec4 globe; varying vec4 eye;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\neye=globe;');
    shader.fragmentShader =
      'varying vec4 eye; uniform vec4 expression; uniform vec3 lidColor;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
          vec2 c=vec2(eye.x-expression.y+.35*eye.w,eye.z-.15);
          float r=length(c), aa=max(fwidth(r),.05), angle=atan(c.y,c.x);
          float fibre=.5+.5*sin(angle*23.+3.*sin(angle*7.));
          vec3 iris=mix(vec3(.12,.046,.015),vec3(.045,.015,.006),smoothstep(2.6,5.2,r));
          iris*=.78+.4*fibre*smoothstep(1.9,3.,r);
          iris*=1.+.75*smoothstep(1.,-3.6,c.y);
          iris=mix(vec3(.006,.004,.004),iris,smoothstep(1.95-aa,2.15+aa,r));
          iris*=1.-.82*smoothstep(4.3,5.35,r);
          vec3 white=mix(vec3(.47,.41,.36),vec3(.33,.15,.1),smoothstep(6.4,10.6,abs(eye.x)));
          vec3 globeColor=mix(iris,white,smoothstep(5.15-aa,5.55+aa,r));
          // The upper lid and the lashes keep the top of the ball in shade.
          globeColor*=.22+.78*smoothstep(4.,.2,eye.z);
          float edge=mix(5.2-1.5*expression.w,-4.4,expression.x)-.012*eye.x*eye.x*(1.-2.*expression.x);
          float closed=smoothstep(edge-.12,edge+.12,eye.z);
          float lash=(1.-smoothstep(.2,.75,abs(eye.z-edge)))*smoothstep(.03,.3,expression.x+.3*expression.w);
          diffuseColor.rgb=mix(mix(globeColor,lidColor,closed),vec3(.02,.008,.006),lash);`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.8,closed);',
        )
        .replace(
          '#include <opaque_fragment>',
          `float glint=1.-smoothstep(.45,.95,length(c-vec2(-1.5,1.55)));
          outgoingLight+=vec3(.95,.88,.78)*glint*(1.-closed);
          #include <opaque_fragment>`,
        );
  };
  const mesh = new T.SkinnedMesh(g, material);
  mesh.name = 'Eyes';
  mesh.position.copy(body.position);
  mesh.quaternion.copy(body.quaternion);
  mesh.scale.copy(body.scale);
  mesh.bind(body.skeleton, body.bindMatrix);
  mesh.frustumCulled = false;
  return mesh;
}
