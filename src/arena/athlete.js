import * as T from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

export const span = 1.81;
export const blockFrame = 0.789;
export const blockedTime = (t) =>
  t <= 0.84 ? (t * blockFrame) / 0.84 : blockFrame - 0.22 * T.MathUtils.smoothstep(t, 0.84, 1.21);
export const ink = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `
    float edge = abs(dot(normal,normalize(vViewPosition)));
    float bands = .81 + .19 * smoothstep(.12,.3,dot(normal,normalize(vec3(-.55,.74,.45))));
    outgoingLight *= bands;
    outgoingLight = mix(vec3(.012,.005,.008), outgoingLight, smoothstep(.045,.3,edge));
    #include <opaque_fragment>
  `,
  );
};
export function athlete(asset, side, custom = false) {
  const root = clone(asset.scene);
  if (side) root.scale.x = -1;
  root.position.x = (side - 0.5) * span;
  root.rotation.y = side ? -Math.PI / 2 : Math.PI / 2;
  const materials = new Map();
  root.traverse((o) => {
    if (!o.isMesh) return;
    const source = o.material;
    if (!materials.has(source)) {
      const m = source.clone();
      if (!custom && side && m.name === 'Vermilion') {
        m.onBeforeCompile = (shader) => {
          ink(shader);
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <color_fragment>',
            `
            #include <color_fragment>
            diffuseColor.rgb = diffuseColor.r * vec3(.034,.49,.51);
          `,
          );
        };
      } else m.onBeforeCompile = ink;
      if (!custom && side && m.name === 'Bronze') m.color.setRGB(0.44, 0.73, 1.1);
      o.material = m;
      materials.set(source, m);
    }
    o.material = materials.get(source);
    o.castShadow = true;
    o.receiveShadow = true;
    o.frustumCulled = false;
  });
  const mixer = new T.AnimationMixer(root);
  const actions = {};
  for (const clip of asset.animations) {
    const action = mixer.clipAction(clip);
    action.setLoop(T.LoopOnce, 1);
    action.clampWhenFinished = true;
    action.play();
    action.paused = true;
    actions[clip.name] = action;
  }
  const blade = root.getObjectByName('Gladius');
  /** `rest` is the moment of the Idle clip that shows through a lighter pose. */
  function pose(name, t, weight = 1, rest = 0) {
    for (const [id, a] of Object.entries(actions)) {
      a.time = id === 'Idle' && name !== 'Idle' ? rest : T.MathUtils.clamp(t, 0, a.getClip().duration);
      a.setEffectiveWeight(id === name ? weight : id === 'Idle' ? 1 - weight : 0);
    }
    mixer.update(0);
    root.updateMatrixWorld(true);
  }
  function contact(target) {
    const origin = blade.getWorldPosition(new T.Vector3());
    const point = blade.localToWorld(new T.Vector3(0, 0, 0.771));
    const ray = new T.Raycaster(origin, point.clone().sub(origin).normalize(), 0, 0.78);
    return ray.intersectObject(target, true)[0]?.point ?? point;
  }
  return { root, pose, contact, mixer, blade, materials };
}
