import * as T from 'three';

const burnished = new WeakMap();

/**
 * Same surfaces, but light flows across the shallow joints between them.
 * Joints steeper than `crease` stay sharp, and so does the border between two paints.
 * The result is shared like the loaded model, so an actor must not dispose it.
 */
export function burnish(source, crease = Math.PI / 3.6) {
  if (burnished.has(source)) return burnished.get(source);
  const { position, normal, color, index } = { ...source.attributes, index: source.index };
  const count = position.count,
    limit = Math.cos(crease);
  const corner = [0, 1, 2].map(() => new T.Vector3());
  // Every corner carries the normal of its flat panel. Weigh it by the area it stands for.
  const weight = new Float32Array(count);
  for (let i = 0; i < index.count; i += 3) {
    const ids = [0, 1, 2].map((k) => index.getX(i + k));
    ids.forEach((id, k) => corner[k].fromBufferAttribute(position, id));
    const area = corner[1].sub(corner[0]).cross(corner[2].sub(corner[0])).length() / 2;
    for (const id of ids) weight[id] += area;
  }
  const joints = new Map();
  const flat = [];
  for (let i = 0; i < count; i++) {
    flat.push(new T.Vector3().fromBufferAttribute(normal, i));
    const spot = [position.getX(i), position.getY(i), position.getZ(i)].map((v) => Math.round(v * 1e4));
    const key = [...spot, color.getX(i), color.getY(i), color.getZ(i)].join();
    if (!joints.has(key)) joints.set(key, []);
    joints.get(key).push(i);
  }
  const soft = new Float32Array(count * 3),
    sum = new T.Vector3();
  for (const group of joints.values())
    for (const i of group) {
      sum.set(0, 0, 0);
      for (const j of group) if (flat[i].dot(flat[j]) >= limit) sum.addScaledVector(flat[j], weight[j]);
      (sum.lengthSq() > 0 ? sum.normalize() : sum.copy(flat[i])).toArray(soft, i * 3);
    }
  const result = source.clone();
  result.setAttribute('normal', new T.BufferAttribute(soft, 3));
  burnished.set(source, result);
  return result;
}
