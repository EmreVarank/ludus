import { MathUtils } from 'three';

const ease = MathUtils.smoothstep;
function pulse(t, a, b, c, d) {
  return ease(t, a, b) * (1 - ease(t, c, d));
}

// Separate animation time from clip time so breathing loops don't restart the blink.
export function expressionAt(name, t, clock, face, out) {
  const display = name === 'Display';
  const cycle = (clock + face * 0.61) % 12.7;
  const start = cycle < 6.83 ? 2.38 : cycle < 10.16 ? 6.83 : 10.16;
  const blink =
    display || name === 'Idle' || name === 'Walk' ? pulse(cycle - start, 0, 0.065, 0.087, 0.204) : 0;
  const glance = pulse(cycle, 1.17, 1.26, 1.83, 1.95) - 0.8 * pulse(cycle, 7.09, 7.2, 8.42, 8.55);
  const wince = name === 'Hit' ? pulse(t, 0, 0.065, 0.16, 0.52) : name === 'Fall' ? ease(t, 0.06, 0.42) : 0;
  const strain =
    name === 'Quick'
      ? pulse(t, 0.19, 0.44, 0.51, 0.95)
      : name === 'Heavy'
        ? pulse(t, 0.35, 0.79, 0.96, 1.54)
        : name === 'Block'
          ? pulse(t, 0.04, 0.32, 0.51, 0.85)
          : 0;
  const effort = Math.max(wince, strain);
  const smile = display ? [0.47, 0.24, 0.31, 0.12][face] + 0.4 * pulse(cycle, 3.3, 4.25, 4.93, 6.24) : 0;
  const gaze = display ? 1.65 * glance - 0.68 * Math.sin((t * 2 * Math.PI) / 3.6 - 0.74) : 0;
  return out.set(Math.max(blink, wince), gaze, smile, effort);
}

// Coordinates here are bind-pose millimetres. The eyelid line clips the iris,
// including the catchlight, instead of squashing the pupil during a blink.
export const eyeShader = `
vec3 eyeColor(vec3 skin,vec2 coord,float aa) {
  float side=sign(coord.x);
  float u=(abs(coord.x)-31.)/15.4;
  float width=1.-u*u;
  if(width<=0.)return skin;
  float lid=expression.x;
  float gaze=expression.y;
  float effort=expression.w;
  float y=coord.y-7.45-u*1.24;
  float open=(1.-lid)*(1.-.29*effort-.14*expression.z);
  float upper=width*(7.35*open-2.56-.91*u);
  float lower=width*(-2.56-2.15*open);
  vec2 iris=vec2(u*15.4-side*gaze+.28,y-1.1);
  float r=length(iris);
  vec3 sclera=mix(vec3(.68,.54,.368),vec3(.26,.135,.069),smoothstep(.54,1.,abs(u)));
  vec3 brown=mix(vec3(.21,.077,.018),vec3(.04,.013,.009),smoothstep(-4.,2.,iris.y));
  brown*=1.-.79*smoothstep(4.35,5.7,r);
  vec3 eye=mix(brown,sclera,smoothstep(5.65-aa,5.65+aa,r));
  eye=mix(vec3(.008,.003,.002),eye,smoothstep(2.35,3.24,r));
  eye*=.53+.47*smoothstep(0.,3.5,upper-y);
  eye+=vec3(.96,.83,.68)*(1.-smoothstep(.48,1.44,length(iris-vec2(-1.7*side,1.45))));
  float aperture=smoothstep(lower-aa,lower+aa,y)*(1.-smoothstep(upper-aa,upper+aa,y))*open;
  vec3 result=mix(skin,eye,min(1.,1.22*aperture));
  float lash=1.-smoothstep(.38,1.13+aa,abs(y-upper-.28));
  return mix(result,vec3(.028,.008,.006),lash*smoothstep(0.,.22,width));
}
`;

export const faceVertex = `
  faceUV=portraitUV;
  cloth=fabric;
  vec2 mm=(portraitUV.xy-.5)*200.;
  float x=abs(mm.x);
  float effort=expression.w;
  float smile=expression.z;
  float cheek=smoothstep(10.,36.,x)*(1.-smoothstep(40.,67.,x));
  float brow=smoothstep(9.,21.,mm.y)*(1.-smoothstep(24.,43.,mm.y));
  float mouth=smoothstep(-82.,-57.,mm.y)*(1.-smoothstep(-55.,-34.,mm.y));
  float corner=smoothstep(2.,23.,x)*(1.-smoothstep(25.,49.,x));
  transformed.z+=portraitUV.z*brow*(1.-smoothstep(31.,56.,x))*(smile*(.002+.0024*sign(mm.x))-.0031*effort);
  transformed.z+=portraitUV.z*mouth*corner*(.0057*smile*(1.+.32*sign(mm.x))-.0025*effort);
  transformed.z+=portraitUV.z*cheek*smile*.0019*smoothstep(-51.,-28.,mm.y)*(1.-smoothstep(-25.,0.,mm.y));
  transformed.y-=portraitUV.z*mouth*corner*.0014*smile;
`;
