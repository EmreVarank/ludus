import * as T from 'three';
import { eyeShader, faceVertex } from './expression.js';
import { ink } from './athlete.js';

// Paint on the undeformed face in MPFB coordinates. The skin carries the paint through every pose.
function complexion(style) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const c = canvas.getContext('2d');
  c.translate(256, 256);
  c.scale(2.56, -2.56);
  const woman = style.woman;
  const hair = style.hair || '#321d16';
  const brow = new T.Color(hair).multiplyScalar(0.42).lerp(new T.Color('#361912'), 0.33);
  const line = (d, color) => {
    c.fillStyle = color;
    c.fill(new Path2D(d));
  };
  function wash(x, y, w, h, color) {
    c.save();
    c.translate(x, y);
    c.scale(w, h);
    const grad = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    grad.addColorStop(0, color);
    grad.addColorStop(1, color.slice(0, 7) + '00');
    c.fillStyle = grad;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  wash(0, 34, 43, 24, '#ffba6821');
  for (const sign of [-1, 1]) {
    c.save();
    c.scale(sign, 1);
    wash(32, 11, 28, 14, '#4d1c1396');
    wash(36, -10, 22, 10, '#ffb47a32');
    wash(44, -20, 25, 16, '#ae321e29');
    wash(14, -28, 7, 21, '#6a2f192b');
    line('M16 8 Q26 19 48 12 Q29 17 16 8', '#3a100d77');
    line('M20 3 Q32 -5 46 6 Q33 -2 20 3', '#601c1792');
    line('M21 2 Q32 -6 43 2 Q32 -4 21 2', '#ffc68157');
    c.translate(0, (woman ? 2 : 0) + sign * [1, 0.4, 1.7, -0.5][style.face ?? 0]);
    line(
      woman
        ? 'M12 19 Q28 24 39 26 Q46 26 56 19 Q43 25 39 23 L15 16 Z'
        : 'M11 19 Q17 18 35 24 Q45 26 56 18 L43 20 Q21 14 13 14 Z',
      brow.getStyle(),
    );
    for (let j = 0; j < 21; j++) {
      const x = 13 + j * 1.67,
        y = 15 + Math.sin(0.09 * j) * 5;
      c.strokeStyle = j % 3 ? '#28110ea3' : '#ffbb7b55';
      c.lineWidth = 0.55;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + 2, y + 3, x + 4, y + 4 - j * 0.2);
      c.stroke();
    }
    c.restore();
  }
  c.translate(0, woman ? 7 : 0);
  wash(0, -36, 16, 5, '#55241c60');
  wash(0, -27, 6, 4, '#ffbc8644');
  line('M-15 -33 Q-10 -29 -6 -34 Q-10 -33 -15 -33 M15 -33 Q10 -29 6 -34 Q10 -33 15 -33', '#461b1199');
  wash(0, -65, 18, 5, '#3b140ea0');
  if (style.beard) {
    for (let i = 0; i < 680; i++) {
      const x = 50 * Math.sin(i * 73.34),
        y = -47 - 47 * ((i * 0.61803) % 1) + x * x * 0.012;
      if (Math.abs(x) < 24 && y > -66 && y < -47) continue;
      c.fillStyle = i % 4 ? '#2816156b' : '#ffd3933b';
      c.fillRect(x, y, 0.57, 1.38);
    }
  }
  if (style.beard === 2) {
    line(
      'M-27 -58 Q-15 -40 -1 -43 L-2 -47 Q-17 -48 -27 -58 M27 -58 Q15 -40 1 -43 L2 -47 Q17 -48 27 -58',
      hair,
    );
  }
  line(
    'M-25 -54 Q-17 -55 -5 -50 L0 -51.8 L5 -50 Q14 -54 25 -52 Q1 -69 -25 -54',
    woman ? '#8c302cc9' : '#83392b80',
  );
  line('M-26 -53 Q-14 -56 -5 -54 Q0 -55 4 -54 Q17 -55 26 -52 Q17 -56 5 -56 Q-8 -57 -26 -53', '#341510da');
  wash(0, -58, 13, 2.8, '#ffb38b66');
  wash(23, -54, 4, 3, '#44190e8c');
  wash(-23, -55, 4, 3, '#44190e8c');
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

export function fitBody(mesh, style, expression) {
  const g = (mesh.geometry = mesh.geometry.clone());
  const { position: p, color, normal } = g.attributes;
  const skin = new T.Color(style.skin);
  const hair = new T.Color(style.hair || '#35201a');
  const dye = new T.Color(style.dye);
  const uv = new Float32Array(p.count * 3);
  const face = style.face ?? 0;
  const jaw = [1, 1.18, 0.89, 1.22][face],
    temple = [1, 1.04, 0.94, 1.105][face];
  const tint = new T.Color(),
    hide = new T.Color('#543126');
  const fabric = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      ax = Math.abs(x);
    // Keep projected coordinates continuous across the temples. Fade the
    // projection independently so no triangle stretches an eye onto an ear.
    uv[3 * i] = 0.5 + x * 5;
    uv[3 * i + 1] = 0.5 + (z - 1.6) * 5;
    uv[3 * i + 2] = T.MathUtils.smoothstep(-y, 0.018, 0.047);
    tint.copy(skin);
    if (z > 1.49) {
      const jawWeight = T.MathUtils.smoothstep(z, 1.48, 1.525) * (1 - T.MathUtils.smoothstep(z, 1.54, 1.614));
      p.setX(i, x * (temple + (jaw - temple) * jawWeight));
      p.setZ(i, z + (face === 2 ? 0.012 : face === 3 ? -0.004 : 0) * T.MathUtils.smoothstep(z, 1.49, 1.7));
      const lip = style.woman ? 1.552 : 1.545;
      if (
        style.beard &&
        y < -0.048 &&
        z < lip - 0.018 + Math.min(0.07, ax * ax * 15) &&
        z > 1.492 &&
        !(z > lip - 0.009 && ax < 0.024)
      ) {
        tint.lerp(hair, style.beard === 2 ? 0.91 : 0.46);
      }
      if ((style.cut ?? 0) !== 3 && z > 1.58 - 0.54 * (y + 0.009) + 0.003 * Math.sin(134 * x))
        tint.copy(hair);
    } else if (z < 0.1) tint.copy(hide);
    // Interpolate distance to the neckline, armholes and hem before drawing the trim.
    fabric[i] = Math.min(1.435 - z, z - 0.707, 0.212 - ax, y + 0.207);
    if (z > 0.91 && z < 1.25 && ax < 0.22) {
      const strength = Math.sin(((z - 0.91) / 0.34) * Math.PI);
      p.setX(i, x * (1 + 0.38 * (style.waist - 1) * strength));
      p.setY(i, y * (1 + 0.32 * (style.waist - 1) * strength));
    }
    if (z > 1.1 && z < 1.48 && ax > 0.214) {
      const bulge = 0.004 + 0.008 * (style.muscle || 0);
      p.setXYZ(i, x + normal.getX(i) * bulge, y + normal.getY(i) * bulge, z + normal.getZ(i) * bulge);
    }
    tint.multiplyScalar(1.14 + 0.125 * normal.getZ(i) + 0.027 * Math.sin(x * 91 + z * 55));
    color.setXYZ(i, tint.r, tint.g, tint.b);
  }
  const portrait = complexion(style);
  if (portrait) {
    g.setAttribute('fabric', new T.BufferAttribute(fabric, 1));
    g.setAttribute('portraitUV', new T.BufferAttribute(uv, 3));
    mesh.material.onBeforeCompile = (shader) => {
      ink(shader);
      shader.uniforms.expression = { value: expression };
      shader.uniforms.dye = { value: dye };
      shader.uniforms.portrait = { value: portrait };
      shader.vertexShader =
        'uniform vec4 expression; attribute float fabric; varying float cloth; attribute vec3 portraitUV; varying vec3 faceUV;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + faceVertex);
      shader.fragmentShader =
        'varying float cloth; uniform vec3 dye; varying vec3 faceUV; uniform sampler2D portrait;uniform vec4 expression;\n' +
        eyeShader +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          vec4 paint=texture2D(portrait,faceUV.xy);
          diffuseColor.rgb=mix(diffuseColor.rgb,paint.rgb,paint.a*faceUV.z);
          vec2 mm=(faceUV.xy-.5)*200.;
          float aa=clamp(fwidth(mm.y)*.55,.33,1.45);
          if(faceUV.z>.99 && abs(mm.y-7.)<11.) diffuseColor.rgb=eyeColor(diffuseColor.rgb,mm,aa);
          if (cloth>0.) {
            vec3 linen=cloth<.005 || (cloth>.009 && cloth<.012) ? vec3(.77,.36,.065) : dye;
            diffuseColor.rgb=linen*(.68+.28*sin(cloth*105.)*exp(-cloth*31.));
          }`,
        );
    };
  }
  return portrait;
}
