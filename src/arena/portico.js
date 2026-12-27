import * as T from 'three';
import { pin } from './eye.js';
import { sculpt } from './forge.js';

// The stone has its own painted light, so the hour tints the finished colour.
function tinted(mesh, tint) {
  const material = mesh.material.clone();
  material.uniforms.hour = tint;
  material.fragmentShader =
    'uniform vec3 hour;' + material.fragmentShader.replace('gl_FragColor=vec4(outColor,1.);', 'gl_FragColor=vec4(outColor*hour,1.);');
  mesh.material = material;
}

// The viewer stands in the shade of the entrance, in front of the fighting floor.
export function portico(scene, tint) {
  const stand = new T.Group();
  scene.add(stand);
  const pillars = [-1, 1].map((side) => {
    const marble = '#96654b',
      light = '#cd9560',
      brass = '#a86a34',
      shade = '#43272a';
    const column = sculpt(stand, ({ shape, band, relief, bead }) => {
      shape(marble, [
        [0, 0.41],
        [0.09, 0.41],
        [0.12, 0.34],
        [0.18, 0.33],
        [0.21, 0.295],
        [0.27, 0.29],
        [0.32, 0.257],
        [4.45, 0.219],
      ]);
      for (const [y, r, h, c] of [
        [0.098, 0.419, 0.041, shade],
        [0.132, 0.383, 0.039, light],
        [0.216, 0.35, 0.031, brass],
        [0.274, 0.325, 0.057, light],
        [0.36, 0.3, 0.063, shade],
        [0.404, 0.301, 0.03, brass],
        [0.617, 0.298, 0.021, brass],
        [0.658, 0.286, 0.039, shade],
        [2.95, 0.255, 0.045, brass],
        [3.12, 0.313, 0.087, light],
        [3.22, 0.386, 0.117, marble],
      ])
        band(c, y, r, r, h);
      for (let i = 0; i < 20; i++) {
        const a = (Math.PI * 2 * i) / 20;
        const at = (h, r, offset = 0) => [r * Math.cos(a + offset), h, r * Math.sin(a + offset)];
        for (const s of [-1, 1]) {
          relief(s < 0 ? '#724131' : '#b88156', [
            at(0.69, 0.261),
            at(0.79, 0.283, s * 0.11),
            at(2.8, 0.259, s * 0.11),
            at(2.91, 0.24),
          ]);
          relief(brass, [at(0.43, 0.277), at(0.51, 0.281, s * 0.14), at(0.595, 0.28), at(0.51, 0.286)]);
        }
        bead('#d3a052', at(0.51, 0.283), [0.017, 0.02, 0.017]);
      }
      // Folded wool wraps around the upper shaft, brocade follows the folds.
      const point = (j, q) => {
        const u = j / 24,
          a = u * 2.1 - 0.46;
        const r = 0.29 + 0.024 * Math.cos(u * 31) + q * 0.058;
        return [-side * r * Math.cos(a), 3.095 - q * (1.36 - 0.36 * Math.abs(u * 2 - 1)), r * Math.sin(a)];
      };
      for (let i = 0; i < 24; i++)
        for (const [a, b, c] of [
          [0, 0.87, '#74111c'],
          [0.87, 0.89, brass],
          [0.89, 0.95, '#480f21'],
          [0.95, 1, '#d3a052'],
        ]) {
          relief(c, [point(i, a), point(i + 1, a), point(i + 1, b), point(i, b)]);
        }
    });
    column.castShadow = false;
    tinted(column, tint);
    return column;
  });
  const grit = sculpt(stand, ({ relief }) => {
    for (let j = 0; j < 310; j++) {
      const a = j * 2.39996,
        r = 0.95 + (j % 113) / 58;
      const x = r * Math.cos(a),
        z = r * 0.69 * Math.sin(a);
      const size = 0.004 + ((j * 37) % 49) * 0.00058;
      const v = [x, 0.001, z],
        w = [x + 0.7 * size, 0.001, z - 0.94 * size],
        top = [x, 0.59 * size, z];
      relief(j % 3 === 1 ? '#a06336' : '#e6a455', [v, w, top]);
      relief('#85512e', [v, top, [x - 1.5 * size, 0.001, z + 0.25 * size]]);
    }
  });
  grit.castShadow = false;
  // Pebbles leave no depth, so they get no contour. Drawn last, they still hide behind the feet.
  tinted(grit, tint);
  grit.material.depthWrite = false;
  grit.renderOrder = 1;
  function frame(width, view, angle) {
    pillars.forEach((o, i) => {
      o.visible = width > 5.05 && width / view > 1.25;
      if (!o.visible) return;
      const scale = view / 3.74;
      o.scale.setScalar(scale);
      // Keep the opening in view when rotating the practice camera.
      const a = angle * 0.76,
        x = (i ? 1 : -1) * width * 0.493,
        z = 1.36 * scale;
      o.position.set(x * Math.cos(a) + z * Math.sin(a), 0, z * Math.cos(a) - x * Math.sin(a));
      o.rotation.y = a;
    });
  }
  // The columns and pebbles belong to the painted arena. They hold still while the camera leans into a blow.
  frame.pillars = stand;
  frame.hold = (camera, zoom) => pin(stand, camera, zoom);
  return frame;
}
