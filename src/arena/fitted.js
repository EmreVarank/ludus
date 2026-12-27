import * as T from 'three';

// Fitting clothes, hair and a face to a body takes tens of milliseconds, and the same
// fighter is built again for the city, every portrait and the arena. Keep the last few.
const kept = new Map();
const limit = 14;

/** Result of `build` for this look. Equipment does not change the body under it. */
export function fitted(kind, style, build) {
  const key = kind + JSON.stringify({ ...style, gear: 0, loose: undefined });
  const found = kept.has(key) ? kept.get(key) : build();
  kept.delete(key);
  kept.set(key, found);
  const group = [...kept.keys()].filter((k) => k.startsWith(kind));
  if (group.length > limit) kept.delete(group[0]);
  return found;
}

// Each actor owns its buffers and materials, so releasing one never touches another.
// Shader callbacks do not survive Material.clone().
function copy(mesh, body) {
  const material = mesh.material.clone();
  material.onBeforeCompile = mesh.material.onBeforeCompile;
  material.customProgramCacheKey = mesh.material.customProgramCacheKey;
  const twin = new mesh.constructor(undefined, material).copy(mesh, false);
  twin.geometry = mesh.geometry.clone();
  twin.material = material;
  if (twin.isSkinnedMesh) twin.bind(body.skeleton, body.bindMatrix);
  return twin;
}

/** A mesh, or a group of meshes, built once per look and copied for every actor. */
export function tailored(kind, style, body, build) {
  const pattern = fitted(kind, style, () => {
    const made = build();
    // The pattern must not keep the first actor alive.
    made?.traverse((o) => o.isSkinnedMesh && (o.skeleton = null));
    return made;
  });
  if (!pattern) return pattern;
  if (pattern.isMesh) return copy(pattern, body);
  const group = new T.Group();
  group.name = pattern.name;
  group.add(...pattern.children.map((mesh) => copy(mesh, body)));
  return group;
}
