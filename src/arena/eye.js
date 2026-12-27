import * as T from 'three';

/** Frame `view` metres of height around `center`, seen from `rot` around the fighters. */
export function aim(camera, view, aspect, center, rot) {
  camera.top = view / 2;
  camera.bottom = -view / 2;
  camera.left = (-view * aspect) / 2;
  camera.right = -camera.left;
  camera.updateProjectionMatrix();
  camera.position.set(7 * Math.sin(rot), center + 1.07, 7 * Math.cos(rot));
  camera.lookAt(0, center, 0);
  camera.updateMatrixWorld();
}

const homes = new WeakMap();
const scale = new T.Matrix4();
/** Remember where the resting camera sees the group. */
export function home(group, camera) {
  if (!homes.has(group)) homes.set(group, new T.Matrix4());
  homes.get(group).copy(camera.matrixWorldInverse);
}
/** Keep the group on the same pixels as at rest. `zoom` is the height seen now over the height at rest. */
export function pin(group, camera, zoom) {
  group.matrixAutoUpdate = false;
  group.matrix.copy(camera.matrixWorld).multiply(scale.makeScale(zoom, zoom, zoom)).multiply(homes.get(group));
  group.matrixWorldNeedsUpdate = true;
}
