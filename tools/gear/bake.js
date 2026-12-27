import * as T from 'three';
import { prepareBodies, playable } from '../../src/arena/bodies.js';
import { lighting } from '../../src/arena/gladiator.js';
import { playerOutfit } from '../../src/appearance.ts';
import { newGame, gear } from '../../src/rules.ts';

const cell = 240;
// The nodes of each slot, and the side the picture is taken from.
const views = [
  { show: /^Weapon/, turn: 0.35, tilt: 0.7 },
  { show: /^(Lorica|Pauldron_|Cingulum|Apron_)/, turn: 0.3 },
  { show: /^Galea/, turn: 0.55 },
  { show: /^(Manica_l|Ruby|Fins)/, turn: 0.4 },
  { show: /^(Ocrea_|Caliga_)/, turn: 0.6 },
  { show: /^Clipeus/, turn: 0.25 },
];
export const levels = [3, 4, 5, 6, 7];

const ready = prepareBodies();
function stage(width, height) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.setSize(width, height, false);
  const scene = new T.Scene();
  lighting(scene, 1.1);
  return { renderer, scene };
}
const outfit = (worn) => playerOutfit({ ...newGame(), look: 0, gear: worn });
const blob = (canvas) => new Promise((ok) => canvas.toBlob(ok, 'image/webp', 0.9));

/** One row for each level, one column for each slot. */
export async function atlas() {
  await ready;
  const { renderer, scene } = stage(cell * 2, cell * 2);
  const sheet = document.createElement('canvas');
  sheet.width = cell * views.length;
  sheet.height = cell * levels.length;
  const c = sheet.getContext('2d');
  for (const [row, level] of levels.entries())
    for (const [slot, view] of views.entries()) {
      if (!gear[slot][level]) continue;
      const worn = [0, 0, 0, 0, 0, 0];
      worn[slot] = level;
      const actor = playable(outfit(worn));
      scene.add(actor.root);
      actor.pose('Display', 0);
      actor.root.updateMatrixWorld(true);
      const kept = new Set();
      actor.root.traverse((o) => {
        // Both arms wear the same.
        if (view.show.test(o.name) && (slot !== 3 || o.parent.name === 'lowerarm_l')) o.traverse((x) => kept.add(x));
      });
      const box = new T.Box3(),
        p = new T.Vector3(),
        points = [];
      actor.root.traverseVisible((o) => {
        if (!o.isMesh) return;
        if (!kept.has(o)) return void o.layers.set(5);
        const at = o.geometry.attributes.position;
        for (let i = 0; i < at.count; i += 2) {
          o.getVertexPosition(i, p);
          points.push(p.applyMatrix4(o.matrixWorld).clone());
        }
      });
      if (!points.length) throw Error('Parça yok ' + slot + ' ' + level);
      box.setFromPoints(points);
      const mid = box.getCenter(new T.Vector3());
      // The body faces +x.
      let dir = new T.Vector3(Math.cos(view.turn), 0.16, Math.sin(view.turn)),
        up = new T.Vector3(0, 1, 0);
      if (slot === 3) {
        const gem = actor.root.getObjectByName('Manica_l').parent;
        const q = gem.getWorldQuaternion(new T.Quaternion());
        dir = new T.Vector3(0.75, 0.1, 0.7).applyQuaternion(q);
        up = new T.Vector3(0.25, -1, 0).applyQuaternion(q);
      }
      if (!slot || slot === 5) {
        // A blade or shield shows its broad face, whatever the pose does with it.
        const node = [...kept][0];
        const q = node.getWorldQuaternion(new T.Quaternion());
        const face = (v) => new T.Vector3(...v).applyQuaternion(q).normalize();
        dir = slot ? face([0.25, -1, 0.12]) : face([0.1, -1, 0]);
        up = slot ? face([0, 0, 1]) : face([0.75, 0, 1]);
      }
      const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 12);
      cam.up.copy(up);
      cam.position.copy(mid).addScaledVector(dir.normalize(), 5);
      cam.lookAt(mid);
      cam.updateMatrixWorld();
      const seen = new T.Box3().setFromPoints(points.map((v) => v.clone().applyMatrix4(cam.matrixWorldInverse)));
      const half = (Math.max(seen.max.x - seen.min.x, seen.max.y - seen.min.y) / 2) * 1.06,
        x = (seen.max.x + seen.min.x) / 2,
        y = (seen.max.y + seen.min.y) / 2;
      Object.assign(cam, { left: x - half, right: x + half, top: y + half, bottom: y - half });
      cam.updateProjectionMatrix();
      renderer.render(scene, cam);
      c.imageSmoothingQuality = 'high';
      c.drawImage(renderer.domElement, slot * cell, row * cell, cell, cell);
      actor.release();
    }
  renderer.dispose();
  return blob(sheet);
}

/** The full set of every level side by side, to judge the silhouettes. */
export async function lineup() {
  await ready;
  const w = 480, h = 620;
  const { renderer, scene } = stage(w, h);
  const sheet = document.createElement('canvas');
  sheet.width = w * 7;
  sheet.height = h * 2;
  const c = sheet.getContext('2d');
  c.fillStyle = '#4a3428';
  c.fillRect(0, 0, sheet.width, sheet.height);
  for (let level = 1; level < 8; level++) {
    const actor = playable(outfit(gear.map((slot) => Math.min(level, slot.length - 1))));
    scene.add(actor.root);
    actor.pose('Display', 0);
    for (const [row, turn] of [0.35, -0.75].entries()) {
      const tall = 2.35,
        wide = (tall * w) / h;
      const cam = new T.OrthographicCamera(-wide / 2, wide / 2, tall / 2, -tall / 2, 0.01, 12);
      cam.position.set(5 * Math.cos(turn), 1.35, 5 * Math.sin(turn));
      cam.lookAt(0, 1.05, 0);
      renderer.render(scene, cam);
      c.drawImage(renderer.domElement, (level - 1) * w, row * h);
    }
    actor.release();
  }
  renderer.dispose();
  return blob(sheet);
}
