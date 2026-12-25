import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { athlete, span, blockFrame, blockedTime } from './athlete.js';
import { portico } from './portico.js';
import { terraces } from './terraces';
import { drills } from './motion';
import modelURL from '../../arena/cassius.glb?url';

export const sequences = {
  ...drills,
  fall: { duration: 3.28, strikes: drills.heavy.strikes },
};
export async function mount(canvas) {
  const asset = await new GLTFLoader().loadAsync(modelURL);
  const actors = [athlete(asset,0),athlete(asset,1)];
  const renderer = new T.WebGLRenderer({ canvas, antialias:true, alpha:true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  const camera = new T.OrthographicCamera(-3,3,2,-1,.1,24);
  const scene = new T.Scene();
  const arena = terraces(canvas);
  const frameGroup = new T.Group();
  scene.add(frameGroup);
  const frame = portico(frameGroup);
  scene.add(...actors.map(a=>a.root),new T.HemisphereLight(0xffedda,0xb76749,1.36));
  const key = new T.DirectionalLight(0xffdbab,3.85);
  key.position.set(-3,5,3);
  key.castShadow = true;
  key.shadow.mapSize.set(1024,1024);
  key.shadow.normalBias = .009;
  key.shadow.bias = -.00035;
  Object.assign(key.shadow.camera,{left:-3,right:3,bottom:-3,top:3,near:.1,far:14});
  const rim = new T.DirectionalLight(0x8bc5ff,4.4);
  rim.position.set(2,2,-3);
  const fill = new T.DirectionalLight(0xffba77,1.3);
  fill.position.set(3,1,2);
  const floor = new T.Mesh(new T.PlaneGeometry(15,12),new T.ShadowMaterial({opacity:.54,color:0x34130d}));
  floor.rotation.x = -Math.PI/2;
  floor.receiveShadow = true;
  scene.add(key,rim,fill,floor);

  const contact = document.createElement('canvas');
  contact.width = contact.height = 64;
  const ctx = contact.getContext('2d');
  const g = ctx.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'#240a04e0');
  g.addColorStop(1,'#1f080100');
  ctx.fillStyle = g;
  ctx.fillRect(0,0,64,64);
  const shade = new T.MeshBasicMaterial({map:new T.CanvasTexture(contact),transparent:true,depthWrite:false});
  const shadows = actors.flatMap(({root})=>['foot_l','foot_r','pelvis'].map(name=>{
    const obj = new T.Mesh(new T.PlaneGeometry(...(name==='pelvis'?[1.4,.75]:[.52,.26])),shade);
    obj.rotation.x = -Math.PI/2;
    scene.add(obj);
    return {obj,joint:root.getObjectByName(name)};
  }));
  const flash = new T.PointLight(0xffbc56,0,.9);
  const rays = new T.BufferGeometry();
  const points = new T.BufferAttribute(new Float32Array(6*28),3);
  rays.setAttribute('position',points);
  const sparks = new T.LineSegments(rays,new T.LineBasicMaterial({color:0xffe69b,transparent:true,depthWrite:false}));
  sparks.frustumCulled=false;
  scene.add(sparks,flash);
  const anchors = new Map();
  // Cache a short history of actual sword positions. Seeking does not depend on the last painted frame.
  const slices = 12;
  const ribbon = new T.PlaneGeometry(1,1,1,slices);
  const trail = new T.Mesh(ribbon,new T.ShaderMaterial({
    transparent:true, depthWrite:false, side:T.DoubleSide, blending:T.AdditiveBlending,
    vertexShader:'varying vec2 st; void main(){ st=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:'varying vec2 st; void main(){ gl_FragColor=vec4(1.,.64,.23,.56*st.y*st.y*st.x); }'
  }));
  trail.frustumCulled=false;
  scene.add(trail);
  const paths = new Map();
  let aspect;
  function resize() {
    const w = Math.max(1,canvas.clientWidth), h = Math.max(1,canvas.clientHeight);
    aspect = w/h;
    renderer.setPixelRatio(Math.min(1.6,devicePixelRatio,Math.sqrt(2700000/(w*h))));
    renderer.setSize(w,h,false);
    arena.resize(w,h);
  }
  resize();
  function paint(name,t,clock,angle,calm,inspect=0) {
    const {duration,strikes} = sequences[name];
    const rest = name!=='fall' && (t===0 || t>=duration);
    const [a,b] = actors;
    if (rest || (name==='fall' && t===0)) {
      actors.forEach((actor,i)=>actor.pose('Idle',(clock+.9*i)%2.4));
    } else if (name==='parry') {
      // Recover the shield from contact (.40) to rest (.86) before the riposte.
      if (t<1.09) a.pose('Block', t <= .84 ? t-.44 : .4 + (t-.84)*.46/.25);
      else a.pose('Quick',t-1.09);
      if (t<1.57) b.pose('Heavy',blockedTime(t),1-T.MathUtils.smoothstep(t,1.02,1.5));
      else b.pose('Hit',t-1.57);
    } else {
      a.pose(name==='quick'?'Quick':'Heavy',t);
      const dt=t-strikes[0].hit;
      if (dt<0) b.pose('Idle',0);
      else b.pose(name==='fall'?'Fall':'Hit',dt);
    }
    const swing = strikes.find(s=>t>s.hit-.24 && t<s.hit+.13);
    trail.visible = !!swing && !calm && inspect===0;
    if (trail.visible) {
      const samples=paths.get(swing);
      const index=Math.round((t-swing.hit+.24)*100)+slices;
      const positions=ribbon.attributes.position;
      for(let i=0;i<=slices;i++){
        const [base,end]=samples[index-i];
        positions.setXYZ(2*i,base.x,base.y,base.z);
        positions.setXYZ(2*i+1,end.x,end.y,end.z);
      }
      positions.needsUpdate=true;
    }
    const last=strikes.findLast(s=>s.hit<=t+1e-7);
    const dt=last ? Math.max(0,t-last.hit) : 1;
    const force=name==='quick' ? .72 : 1;
    const single=inspect!==0;
    b.root.visible=!single;
    shadows.forEach(({obj,joint},i)=>{
      joint.getWorldPosition(obj.position);
      obj.position.y=.002;
      obj.visible=!single || i<3;
    });
    const close=single ? Math.max(2.96,2/aspect) : Math.max(3.12,(name==='fall'?4.82:3.42)/aspect);
    const center=aspect<1 ? .14*close : Math.min(.94,.259*close);
    const target=single ? -span/2 : name==='fall' ? .56 : 0;
    const theta=angle+(single ? [0,Math.PI/2,0,Math.PI/4][inspect] : 0);
    frameGroup.visible=!single;
    frame(close*aspect,close,theta);
    camera.position.set(target+7*Math.sin(theta),center+.71,7*Math.cos(theta));
    camera.lookAt(target,center,0);
    Object.assign(camera,{top:close/2,bottom:-close/2,left:-close*aspect/2,right:close*aspect/2});
    camera.updateProjectionMatrix();
    arena.draw(clock,dt,force,.45,calm,.5+center/close,last?.side?-1:1,close);
    sparks.visible=flash.visible=!!last && dt<.32 && !calm && !single;
    if(sparks.visible){
      const point=anchors.get(last);
      sparks.position.copy(point);
      flash.position.copy(point);
      flash.intensity=1.7*Math.exp(-24*dt);
      sparks.material.opacity=1-dt/.32;
      for(let i=0;i<56;i++){
        const k=i>>1, angle=k*2.4, age=Math.max(0,dt-(i%2)*.021);
        const r=age*(.84+(k*17%13)*.17);
        points.setXYZ(i,Math.cos(angle)*r,Math.sin(angle)*r+age-5*age*age,Math.sin(k*7)*r*.45);
      }
      points.needsUpdate=true;
    }
    renderer.render(scene,camera);
  }
  for(const [key,seq] of Object.entries(sequences)){
    for(const event of seq.strikes){
      const who=actors[event.side];
      const target = actors[1-event.side];
      const blocked = key==='parry' && event.side===1;
      who.pose(event.kind==='cut'?'Heavy':'Quick',blocked ? blockFrame : event.kind==='cut' ? .88 : .48);
      target.pose(blocked?'Block':'Idle',blocked ? .4 : 0);
      anchors.set(event,who.contact(target.root.getObjectByName(blocked?'Clipeus':'Lorica')));
      const history=[];
      for(let i=-24-slices;i<=13;i++){
        const u=event.hit+i*.01;
        if(blocked) who.pose('Heavy',blockedTime(u));
        else if(event.kind==='cut') who.pose('Heavy',u);
        else who.pose('Quick',.48+i*.01);
        history.push([.132,.766].map(z=>who.blade.localToWorld(new T.Vector3(0,0,z))));
      }
      paths.set(event,history);
    }
  }
  function dispose(){
    actors.forEach(({mixer,root})=>{mixer.stopAllAction();mixer.uncacheRoot(root)});
    const used = new Set();
    scene.traverse(o=>{
      for (const part of [o.material?.map,o.material,o.geometry,o.skeleton,o.shadow]){
        if (part && !used.has(part)) { used.add(part);part.dispose(); }
      }
    });
    arena.el.remove();
    renderer.dispose();
  }
  return {paint,resize,dispose};
}
