import { test } from 'node:test';
import assert from 'node:assert/strict';
import { street, streetFoot } from '../src/city/life.ts';
import { stroller, scaleAt, tilt, roadContact } from '../src/city/stroll.ts';
import { Vector3 } from 'three';
import { model } from './glb-fixture.mjs';
import { playerOutfit } from '../src/appearance.ts';
import { newGame } from '../src/rules.ts';
import { strider } from '../src/arena/stride.js';

test('City contacts stay on the painting through turns and changes in depth', () => {
  let worst = 0, count = 0;
  for (const dt of [1 / 30, 1 / 60]) {
    const w = stroller();
    for (const end of [0, 2, 5, 3, 7]) {
      w.go(end, () => {});
      const last = [];
      for (let i = 0; i < 600 && w.state.active; i++) {
        w.step(dt);
        const [x, y] = w.at(), scale = scaleAt(y);
        w.state.feet.forEach((foot, k) => {
          const d = roadContact(w.state, foot);
          const px = x + d.x * scale, py = y + d.z * scale * Math.sin(tilt);
          if (foot.planted && last[k]?.steps === foot.steps) {
            worst = Math.max(worst, Math.hypot(px - last[k].px, py - last[k].py));
            count++;
          }
          last[k] = foot.planted ? { px, py, steps: foot.steps } : null;
        });
      }
    }
  }
  assert.ok(count > 500 && worst < 1e-6, String(worst));
});

test('Pedestrians cover their actual ground distance in both lanes', (t) => {
  let worst = 0, total = 0, n = 0;
  for (const aspect of [0.8, 1, 1.3]) {
    const planted = new Map();
    for (let frame = 0; frame < 46 * 30; frame++) {
      street(frame / 30, true, 160, false, aspect).forEach((p, i) => {
        if (!p.activity) return;
        for (const side of [-1, 1]) {
          const foot = streetFoot(p.phase, side, p.activity), key = 2 * i + side / 2;
          if (foot.lift > 0) { planted.delete(key); continue; }
          const scale = p.size / 1.69;
          const x = p.x / aspect + scale * (foot.forward * Math.cos(p.angle) - side * 0.091 * Math.sin(p.angle));
          const z = p.y / Math.sin(tilt) + scale * (foot.forward * Math.sin(p.angle) + side * 0.091 * Math.cos(p.angle));
          const start = planted.get(key);
          if (!start) planted.set(key, { x, z });
          else {
            const drift = Math.hypot(x - start.x, z - start.z) / scale;
            total += drift;
            n++;
            worst = Math.max(worst, drift);
          }
        }
      });
    }
  }
  t.diagnostic(JSON.stringify({ worst, mean: total / n, n }));
  assert.ok(n > 10000 && total / n < 0.015 && worst < 0.1);
});

test('Actual city boots hold through a planted step on both rigs', (t) => {
  let worst = 0, count = 0;
  for (const look of [0, 1]) {
    const outfit = playerOutfit({ ...newGame(), look });
    const actor = model(outfit), node = actor.root, rig = strider(actor);
    const w = stroller(outfit.build), feet = ['foot_l', 'foot_r'].map(n => node.getObjectByName(n));
    node.rotation.set(0, 0, 0);
    rig.pose(w.state, 0);
    const tips = feet.map((bone, i) => {
      const a = bone.getWorldPosition(new Vector3()), yaw = rig.stance[i].yaw;
      return bone.worldToLocal(new Vector3(a.x + 0.205 * Math.sin(yaw), 0, a.z + 0.205 * Math.cos(yaw)));
    });
    for (const [end, width] of [[0, 0.85], [5, 1], [3, 1.2]]) {
      w.go(end, () => {});
      const last = [];
      for (let i = 0; i < 500 && w.state.active; i++) {
        w.step(1/60);
        const [x, y] = w.at(), scale = scaleAt(y);
        rig.pose(w.state, i/60, roadContact, width);
        node.position.set(x, -y, 0);
        node.scale.set(scale * outfit.build * width, scale * outfit.height * Math.cos(0.235) / Math.cos(tilt), scale);
        node.rotation.set(tilt, w.state.heading, 0);
        node.updateMatrixWorld(true);
        w.state.feet.forEach((f, k) => {
          const tip = feet[k].localToWorld(tips[k].clone());
          if (!f.planted || f.pitch < 0) { last[k] = null; return; }
          if (!last[k] || last[k].steps !== f.steps) last[k] = { tip, steps: f.steps };
          else {
            worst = Math.max(worst, Math.hypot(tip.x-last[k].tip.x, tip.y-last[k].tip.y) / scale);
            count++;
          }
        });
      }
    }
  }
  t.diagnostic(JSON.stringify({ worst, count }));
  assert.ok(count > 300 && worst < 0.04);
});
