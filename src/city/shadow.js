import * as T from 'three';

/** Lays a posed figure flat along the light. The feet stay attached to the paving.
 * The stencil lets every pixel darken once, so crossing limbs do not add up. */
export const castShadow = () =>
  new T.ShaderMaterial({
    side: T.DoubleSide,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    stencilWrite: true,
    stencilRef: 0,
    stencilFunc: T.EqualStencilFunc,
    stencilZPass: T.IncrementStencilOp,
    uniforms: {
      back: { value: new T.Matrix4() },
      foot: { value: new T.Vector3() },
      up: { value: new T.Vector3() },
      drop: { value: new T.Vector2() },
    },
    vertexShader: `
      #include <common>
      #include <skinning_pars_vertex>
      uniform mat4 back;uniform vec3 foot,up;uniform vec2 drop;
      varying float height;
      void main(){
        vec3 transformed=position;
        #include <skinbase_vertex>
        #include <skinning_vertex>
        vec4 world=modelMatrix*vec4(transformed,1.);
        height=max(0.,(back*world).y);
        vec3 spread=world.xyz-foot-up*height;
        // The paving is seen from above, so the depth of the body becomes height on screen.
        vec2 ground=foot.xy+vec2(spread.x,spread.y*.5-spread.z*.7)+drop*height;
        gl_Position=projectionMatrix*viewMatrix*vec4(ground,0.,1.);
      }`,
    fragmentShader: `
      varying float height;
      void main(){gl_FragColor=vec4(.09,.05,.13,.52*(1.-.55*min(1.,height/1.8)));}`,
  });
export function aim(material, root, cast) {
  const u = material.uniforms;
  u.back.value.copy(root.matrixWorld).invert();
  u.foot.value.setFromMatrixPosition(root.matrixWorld);
  u.up.value.setFromMatrixColumn(root.matrixWorld, 1);
  const e = root.matrixWorld.elements;
  u.drop.value.set(cast[0] * Math.hypot(e[0], e[1], e[2]), cast[1] * Math.hypot(e[4], e[5], e[6]));
  material.uniformsNeedUpdate = true;
}
