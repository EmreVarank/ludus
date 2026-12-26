"""Sculpts the head of Cassius, bakes his skin and tunic folds, and grafts them into
arena/cassius.glb. Run through build_gladiator.py, after gladiator.py.
Skeleton, clips and armour are copied unchanged."""
import bpy,bmesh,os,json,struct,math,time
import numpy as np
from pathlib import Path
from mathutils import Vector,noise
t0=time.time()
def log(*a):print('##',round(time.time()-t0,1),*a,flush=True)
work=Path(os.environ['WORK'])
TARGET=Path(__file__).resolve().parents[1]/'arena/cassius.glb'

# MakeHuman shape targets. The lids and lips must stay in step with `landmarks.man` in eyes.js.
SHAPE = {
    'head/head-oval': 0.25,
    'head/head-fat-decr': 0.25,
    'head/head-age-incr': 0.15,
    'chin/chin-bones-incr': 0.3,
    'chin/chin-width-incr': 0.12,
    'chin/chin-prominent-incr': 0.3,
    'cheek/cheek-bones-incr': 0.45,
    'cheek/cheek-volume-decr': 0.3,
    'nose/nose-hump-incr': 0.3,
    'nose/nose-scale-depth-incr': 0.15,
    'nose/nose-point-width-decr': 0.25,
    'nose/nose-width2-decr': 0.2,
    'eyebrows/eyebrows-trans-forward': 0.22,
    'eyes/eye-height2-decr': 0.75,
    'mouth/mouth-laugh-lines-in': 0.2,
    'neck/neck-scale-horiz-incr': 0.3,
    'eyes/eye-height1-decr': 0.3,
    'eyes/eye-height3-decr': 0.45,
    'eyebrows/eyebrows-angle-down': 0.25,
    'eyebrows/eyebrows-trans-down': 0.2,
    'mouth/mouth-lowerlip-middle-up': 0.6,
    'mouth/mouth-upperlip-middle-down': 0.25,
    'mouth/mouth-lowerlip-volume-incr': 0.2,
}
# All drawing below is in face millimetres: x from the middle, z from 1.6 m, mirrored.
# Creases sculpted into the high surface: points, width, depth in metres.
CREASES = [
    [[[0, 58], [14, 59.5], [30, 57]], 1.5, 0.0004],
    [[[0, 49], [16, 50.5], [34, 47]], 1.3, 0.0003],
    [[[4.5, 26], [5.5, 33], [4.5, 40]], 1.3, 0.0006],
    [[[17, -20], [25, -32], [30, -46], [32, -56]], 2.6, 0.0005],
    [[[23, 7], [30, 3], [38, 4.5]], 1.3, 0.0005],
    [[[46, 16], [53, 19], [58, 21]], 1.0, 0.0004],
    [[[46, 12.5], [53, 11.5], [58, 9]], 1.0, 0.0004],
    [[[0, -73], [9, -73.5], [17, -71]], 1.8, 0.0006],
]
# Painted strokes: points, width, strength. Then soft shade and light: x, z, width, height, strength.
STROKES = [
    [[[17, -21], [21, -27], [24, -34]], 0.7, 0.2],
    [[[4.5, 27], [5.5, 33], [4.6, 38]], 0.6, 0.22],
    [[[22, 6.5], [29, 3], [37, 4]], 0.5, 0.25],
    [[[47, 13], [54, 12], [59, 9]], 0.4, 0.2],
]
SHADE = [
    [49, -38, 15, 13, 0.2],
    [15, 17, 6, 8, 0.28],
    [31, 23, 15, 4, 0.25],
    [13, -8, 4, 16, 0.18],
    [64, -58, 12, 18, 0.16],
    [60, 28, 10, 18, 0.12],
]
LIGHT = [
    [43, -9, 13, 7, 0.1],
    [0, 2, 4, 24, 0.12],
    [0, 46, 24, 10, 0.06],
    [0, -84, 11, 7, 0.07],
]
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete()
import bl_ext.user_default as local,addon_utils
local.__path__.insert(0,os.path.dirname(os.environ['MPFB_PATH']))
addon_utils.enable('bl_ext.user_default.mpfb',default_set=True)
from bl_ext.user_default.mpfb.services import HumanService,TargetService
d=TargetService.get_default_macro_info_dict()
d.update(gender=1.0,age=.55,muscle=.88,weight=.58)
human=HumanService.create_human(macro_detail_dict=d)
rig=HumanService.add_builtin_rig(human,'game_engine')
bpy.context.view_layer.update()
def flat():
    ev=human.evaluated_get(bpy.context.evaluated_depsgraph_get())
    return bpy.data.meshes.new_from_object(ev,preserve_all_data_layers=True,depsgraph=bpy.context.evaluated_depsgraph_get())
def coords(m):
    a=np.empty(len(m.vertices)*3); m.vertices.foreach_get('co',a); return a.reshape(-1,3)
plain=coords(flat())
root=Path(os.environ['MPFB_PATH'])/'data/targets'
for name,w in SHAPE.items():
    group,n=name.split('/')
    for side in (['l-','r-'] if group in('eyes','cheek','ears') else ['']):
        TargetService.load_target(human,str(root/group/f'{side}{n}.target.gz'),weight=w,name=f't-{side}{n}')
bpy.context.view_layer.update()
mesh=flat(); now=coords(mesh)
human.modifiers.clear(); human.shape_key_clear(); human.data=mesh
bm=bmesh.new(); bm.from_mesh(mesh)
seed=max(bm.verts,key=lambda v:v.co.z); seen={seed}; stack=[seed]
while stack:
    for e in stack.pop().link_edges:
        for w in e.verts:
            if w not in seen: seen.add(w); stack.append(w)
keep=np.array(sorted(v.index for v in seen))
# How far the lids and the mouth moved: the painted eyes and lips rely on them.
for label,lo,hi in [('eye',(.017,1.606),(.045,1.621)),('mouth',(0,1.534),(.027,1.555))]:
    p=plain[keep]; m=(p[:,0]>=lo[0])&(p[:,0]<=hi[0])&(p[:,2]>=lo[1])&(p[:,2]<=hi[1])&(p[:,1]<-.1)
    dd=(now-plain)[keep][m]*1000
    log(label,m.sum(),'mean',dd.mean(0).round(1),'max',np.abs(dd).max(0).round(1))
bmesh.ops.delete(bm,geom=[v for v in bm.verts if v not in seen],context='VERTS')
bm.to_mesh(mesh); bm.free()
uvl=mesh.uv_layers.active.data
headf=set()
for p in mesh.polygons:
    c=np.mean([mesh.vertices[i].co for i in p.vertices],0)
    if np.mean([uvl[l].uv[0] for l in p.loop_indices])>.63 and np.mean([uvl[l].uv[1] for l in p.loop_indices])<.875 and c[2]>1.4:headf.add(p.index)
for i in headf:
    for l in mesh.polygons[i].loop_indices:uvl[l].uv=uvl[l].uv*1.75
bpy.context.view_layer.objects.active=human
for o in bpy.data.objects:o.select_set(o==human)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT')
bpy.ops.uv.pack_islands(rotate=True,scale=True,margin=.006,shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
log('surface',len(mesh.vertices),'headfaces',len(headf))
# High surface: smooth subdivision plus sculpted detail.
high=human.copy(); high.data=mesh.copy(); bpy.context.collection.objects.link(high)
sub=high.modifiers.new('s','SUBSURF'); sub.levels=sub.render_levels=2; sub.subdivision_type='CATMULL_CLARK'
hm=bpy.data.meshes.new_from_object(high.evaluated_get(bpy.context.evaluated_depsgraph_get()))
high.modifiers.clear(); high.data=hm; high.vertex_groups.clear()
co=coords(hm); nr=np.empty(len(co)*3); hm.vertices.foreach_get('normal',nr); nr=nr.reshape(-1,3)
x,y,z=co.T; ax=np.abs(x); mx,mz=x*1000,(z-1.6)*1000
def st(v,a,b):
    t=np.clip((v-a)/(b-a),0,1); return t*t*(3-2*t)
front=st(-y,.045,.09)*st(z,1.49,1.51)
h=np.zeros(len(co))
def crease(pts,width,depth,taper=True):
    """Groove along a polyline in face millimetres, mirrored."""
    global h
    pts=np.array(pts,float); best=np.full(len(co),1e9); along=np.zeros(len(co)); L=len(pts)-1
    q=np.stack([np.abs(mx),mz],1)
    for i in range(L):
        a,b=pts[i],pts[i+1]; v=b-a
        t=np.clip(((q-a)@v)/(v@v),0,1); dist=np.linalg.norm(q-(a+t[:,None]*v),axis=1)
        k=dist<best; best=np.where(k,dist,best); along=np.where(k,(i+t)/L,along)
    fade=np.sin(np.pi*np.clip(along*.84+.08,0,1))**.7 if taper else 1
    # A soft lip beside the groove makes it read as folded skin.
    h+=front*fade*depth*(-np.exp(-(best/width)**2)+.35*np.exp(-((best-1.9*width)/width)**2))
for c in CREASES:crease(*c)
near=np.where((z>1.44)|(ax>.3))[0]
pore=np.zeros(len(co)); lump=np.zeros(len(co))
for i in near:
    v=Vector(co[i]); pore[i]=noise.noise(v*520); lump[i]=noise.noise(v*95)
cloth=st(np.minimum.reduce([1.435-z,z-.707,.212-ax,y+.207]),0,.018)
where=np.where(cloth>0)[0]; n1=np.zeros(len(co)); n2=np.zeros(len(co)); th=np.arctan2(x,-(y+.02))
for i in where:
    n1[i]=noise.noise(Vector((th[i]*2.1,z[i]*3.2,3.7))); n2[i]=noise.noise(Vector((th[i]*5.,z[i]*5.,9.1)))
def ridge(p):return (1-np.abs(np.sin(p)))**1.6
gather=.35+.65*(1-st(z,1.12,1.36)); hang=ridge(th*7.5+2.6*n1+.6*np.sin(z*9))*(.55+.9*n2)
pull=ridge((z*1.0+ax*1.35)*24+2.2*n1)*st(z,1.17,1.33)*st(ax,.02,.09)
h+=cloth*(.0092*gather*np.clip(hang,0,1.2)+.0052*pull)
h+=(1-cloth)*.00016*pore; h+=(1-cloth)*.0002*lump*st(z,1.44,1.5)
co+=nr*h[:,None]; hm.vertices.foreach_set('co',co.ravel()); hm.update()
log('high',len(co))
# Game surface: keep every triangle of the face. Thin out the ears and the clothed body.
low=human
ramp=lambda t:min(1,max(0,t))
def thin(name,weight,remaining):
    g=low.vertex_groups.new(name=name)
    for v in mesh.vertices:
        k=weight(*v.co)
        if k>0:g.add([v.index],k,'REPLACE')
    dec=low.modifiers.new(name,'DECIMATE'); dec.ratio=remaining; dec.use_collapse_triangulate=True
    dec.vertex_group=name; dec.vertex_group_factor=10
# The lips are closed and the eyeballs sit in front of the sockets, so what lies behind them never shows.
bm=bmesh.new(); bm.from_mesh(mesh); hidden=[]
for f in bm.faces:
    X,Y,Z=f.calc_center_median(); X=abs(X)
    mouth=X<.034 and 1.515<Z<1.575 and Y>-.1512
    socket=.014<X<.05 and 1.6<Z<1.63 and Y>-.127
    if Y<-.06 and f.normal.y>.15 and (mouth or socket):hidden.append(f)
bmesh.ops.delete(bm,geom=hidden,context='FACES'); bm.to_mesh(mesh); bm.free()
full=sum(len(p.vertices)-2 for p in mesh.polygons); ears=800
thin('ears',lambda X,Y,Z:1 if abs(X)>.068 and 1.56<Z<1.67 and -.07<Y<.03 else 0,1-ears/full)
thin('clothed',lambda X,Y,Z:1-ramp((Z-1.45)/.05),16250/(full-ears))
log('hidden',len(hidden),'full',full)
lm=bpy.data.meshes.new_from_object(low.evaluated_get(bpy.context.evaluated_depsgraph_get()),preserve_all_data_layers=True,depsgraph=bpy.context.evaluated_depsgraph_get())
low.modifiers.clear(); low.data=lm; low.parent=None
for p in lm.polygons:p.use_smooth=True
for p in hm.polygons:p.use_smooth=True
lm.calc_loop_triangles()
head=sum(1 for t in lm.loop_triangles if sum(lm.vertices[i].co.z for i in t.vertices)/3>1.49)
log('low tris',len(lm.loop_triangles),'head',head)
# Bake
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'
N=1024
mat=bpy.data.materials.new('bake'); mat.use_nodes=True; lm.materials.clear(); lm.materials.append(mat)
hm.materials.clear(); hm.materials.append(bpy.data.materials.new('hi'))
rig.hide_render=True
def bake(kind,samples):
    im=bpy.data.images.new(kind,N,N,float_buffer=True); im.colorspace_settings.name='Non-Color'
    n=mat.node_tree.nodes.new('ShaderNodeTexImage'); n.image=im; mat.node_tree.nodes.active=n
    sc.cycles.samples=samples; sc.render.bake.margin=12
    for o in bpy.data.objects:o.select_set(o in(low,high))
    bpy.context.view_layer.objects.active=low
    bpy.ops.object.bake(type=kind,use_selected_to_active=True,cage_extrusion=.006,max_ray_distance=.014,normal_space='TANGENT')
    a=np.empty(N*N*4,'f'); im.pixels.foreach_get(a); log('baked',kind); return a.reshape(N,N,4)[:,:,:3]
sc.world=sc.world or bpy.data.worlds.new('w'); sc.world.light_settings.distance=.09
nm=bake('NORMAL',1); ao=bake('AO',48)[:,:,0]
# Rest-space position per texel, for painted pigment.
def raster():
    P=np.zeros((N,N,3)); NZ=np.zeros((N,N)); hit=np.zeros((N,N),bool); uv=lm.uv_layers.active.data
    for t in lm.loop_triangles:
        c=np.array([uv[l].uv for l in t.loops])*N-.5; p=np.array([lm.vertices[i].co for i in t.vertices]); nz=[lm.vertices[i].normal.z for i in t.vertices]
        lo=np.maximum(np.floor(c.min(0)).astype(int)-1,0); hi=np.minimum(np.ceil(c.max(0)).astype(int)+2,N)
        if (hi<=lo).any():continue
        X,Y=np.meshgrid(np.arange(lo[0],hi[0]),np.arange(lo[1],hi[1]))
        a,b,e=c; D=(b[0]-a[0])*(e[1]-a[1])-(e[0]-a[0])*(b[1]-a[1])
        if abs(D)<1e-9:continue
        u=((X-a[0])*(e[1]-a[1])-(e[0]-a[0])*(Y-a[1]))/D; v=((b[0]-a[0])*(Y-a[1])-(X-a[0])*(b[1]-a[1]))/D
        k=(u>-.6)&(v>-.6)&(u+v<1.6)&~hit[Y,X]; ins=(u>=-.02)&(v>=-.02)&(u+v<=1.02)
        q=p[0]+u[...,None]*(p[1]-p[0])+v[...,None]*(p[2]-p[0])
        P[Y[k|ins],X[k|ins]]=q[k|ins]; NZ[Y[k|ins],X[k|ins]]=(nz[0]+u*(nz[1]-nz[0])+v*(nz[2]-nz[0]))[k|ins]; hit[Y[ins],X[ins]]=True
    return P,NZ,hit
P,NZ,painted=raster(); log('raster')
X,Yy,Z=np.moveaxis(P,2,0); AX=np.abs(X); FX,FZ=AX*1000,(Z-1.6)*1000; F=st(-Yy,.03,.07)*(Z>1.49)
def spot(cx,cz,rx,rz):return np.exp(-((FX-cx)/rx)**2-((FZ-cz)/rz)**2)*F
warm=np.clip(.75*spot(43,-20,20,16)+.8*spot(0,-14,11,15)+.6*spot(0,-60,22,9)+.35*spot(0,48,40,12),0,1)
warm=np.maximum(warm,.5*(AX>.62)*1.)  # hands
cool=np.clip(.9*st(-FZ,40,62)*F*(FZ>-105)*(1-spot(0,-60,24,8)),0,1)
occ=np.clip(ao,0,1)**1.7
lips=np.exp(-(FX/30)**4-((FZ+55)/11)**4)*F; occ=np.maximum(occ,.6*np.minimum(1,lips*1.2))
shade=np.array([.36,.15,.13]); base=np.ones((N,N,3))*.84
base*=1-warm[...,None]*np.array([.02,.17,.2]); base*=1-cool[...,None]*np.array([.26,.2,.12])
col=base*(shade+(1-shade)*occ[...,None])
def save(a,name,q):
    im=bpy.data.images.new(name,N,N,float_buffer=False); im.colorspace_settings.name='Non-Color'
    rgba=np.ones((N,N,4),'f'); rgba[:,:,:3]=np.clip(a,0,1)[::-1]; im.pixels.foreach_set(rgba.ravel())
    im.filepath_raw=str(work/name); im.file_format='JPEG'; sc.render.image_settings.quality=q
    im.save(filepath=str(work/name),quality=q); return (work/name).read_bytes()
n2=nm.copy(); n2[:,:,1]=1-n2[:,:,1]
# Painted strokes, as in the Rufus illustration: they deepen the modelled folds.
def stroke(pts,width,dark):
    global col
    pts=np.array(pts,float); best=np.full(FX.shape,1e9); al=np.zeros(FX.shape); L=len(pts)-1
    for i in range(L):
        a,b=pts[i],pts[i+1]; v=b-a; t=np.clip(((FX-a[0])*v[0]+(FZ-a[1])*v[1])/(v@v),0,1)
        dist=np.hypot(FX-a[0]-t*v[0],FZ-a[1]-t*v[1]); k=dist<best; best=np.where(k,dist,best); al=np.where(k,(i+t)/L,al)
    w=width*np.sin(np.pi*np.clip(al*.9+.05,0,1)); m=dark*F*(1-st(best,w*.35,w+.5)); col*=1-m[...,None]*np.array([.62,.8,.84])
for s in STROKES:stroke(*s)
for cx,cz,rx,rz,k in SHADE:
    col*=1-(k*spot(cx,cz,rx,rz))[...,None]*np.array([.72,.86,.85])
for cx,cz,rx,rz,k in LIGHT:
    col*=1+(k*spot(cx,cz,rx,rz))[...,None]*np.array([1,.86,.66])
# The lips meet in a groove. Its upturned floor would catch the key light as a bright line.
groove=(FX<27)*(FZ>-57)*(FZ<-51)*st(-Yy,.144,.146)*st(np.abs(NZ),.5,.8)*st(Yy,-.1548,-.1535)
col*=1-.45*groove[...,None]*np.array([.9,1,1])
# Empty space gets plain skin. A dark filling would bleed over the seams of a small, distant figure.
near=painted.copy()
for _ in range(6):
    for axis in (0,1):
        for step in (-1,1):near|=np.roll(near,step,axis)
col[~near]=.84
col=np.clip(col,0,1)
srgb=np.where(col<.0031308,col*12.92,1.055*np.clip(col,1e-6,1)**(1/2.4)-.055)
cj,nj=save(srgb,'renk.jpg',88),save(n2,'normal.jpg',90); log('jpg',len(cj),len(nj))
# Graft into the shipped file.
raw=TARGET.read_bytes(); jl=struct.unpack_from('<I',raw,12)[0]; doc=json.loads(raw[20:20+jl]); old=raw[28+jl:]
assert len(doc['images'])==1,'Build the plain body first'
node_names={n['name']:i for i,n in enumerate(doc['nodes'])}; joints=doc['skins'][0]['joints']
slot={n.name:joints.index(node_names[n.name]) for n in rig.data.bones}
groups={g.index:slot[g.name] for g in low.vertex_groups if g.name in slot}
pos,nor,uvs,jo,we,idx,look=[],[],[],[],[],[],{}
uv=lm.uv_layers.active.data
for t in lm.loop_triangles:
    for li in t.loops:
        vi=lm.loops[li].vertex_index; s=tuple(uv[li].uv); key=(vi,s)
        if key not in look:
            look[key]=len(pos); v=lm.vertices[vi]; pos.append(tuple(v.co)); nor.append(tuple(v.normal)); uvs.append(s)
            pr=sorted([(g.weight,groups[g.group]) for g in v.groups if g.group in groups],reverse=True)[:4]
            tot=sum(w for w,_ in pr); pr+=[(0,0)]*(4-len(pr)); jo.append([i for _,i in pr]); we.append([w/tot for w,_ in pr])
        idx.append(look[key])
prim=next(m for m in doc['meshes'] if m['name']=='Athlete')['primitives'][0]
new={}
def put(arr,fmt,kind):
    a=np.asarray(arr,fmt); return dict(data=a.tobytes(),n=len(a),t=kind,f=fmt,a=a)
cols=np.full((len(pos),3),200,'B')
fresh={prim['attributes']['POSITION']:put(pos,'f','VEC3'),prim['attributes']['NORMAL']:put(nor,'f','VEC3'),prim['attributes']['TEXCOORD_0']:put(uvs,'f','VEC2'),
 prim['attributes']['COLOR_0']:put(cols,'B','VEC3'),prim['attributes']['JOINTS_0']:put(jo,'B','VEC4'),prim['attributes']['WEIGHTS_0']:put(we,'f','VEC4'),prim['indices']:put(idx,'H','SCALAR')}
views={doc['accessors'][k]['bufferView']:v for k,v in fresh.items()}
for k,v in fresh.items():
    doc['accessors'][k]['count']=v['n']
    if 'min' in doc['accessors'][k]:doc['accessors'][k].update(min=np.atleast_1d(v['a'].min(0)).tolist(),max=np.atleast_1d(v['a'].max(0)).tolist())
blob=bytearray()
for i,b in enumerate(doc['bufferViews']):
    data=views[i]['data'] if i in views else old[b['byteOffset']:b['byteOffset']+b['byteLength']]
    blob.extend(bytes(-len(blob)%4)); b.update(byteOffset=len(blob),byteLength=len(data)); blob.extend(data)
def image(data,name):
    blob.extend(bytes(-len(blob)%4)); doc['bufferViews'].append(dict(buffer=0,byteOffset=len(blob),byteLength=len(data))); blob.extend(data)
    doc['images'].append(dict(bufferView=len(doc['bufferViews'])-1,mimeType='image/jpeg',name=name)); doc['textures'].append(dict(source=len(doc['images'])-1)); return len(doc['textures'])-1
skin=doc['materials'][0]; assert skin['name']=='Skin'
skin['pbrMetallicRoughness']['baseColorTexture']=dict(index=image(cj,'Skin')); skin['normalTexture']=dict(index=image(nj,'SkinNormal'),scale=1)
blob.extend(bytes(-len(blob)%4)); doc['buffers'][0]['byteLength']=len(blob)
meta=json.dumps(doc,separators=(',',':')).encode(); meta+=b' '*(-len(meta)%4)
out=struct.pack('<4s4I',b'glTF',2,28+len(meta)+len(blob),len(meta),0x4E4F534A)+meta+struct.pack('<I4s',len(blob),b'BIN\0')+blob
assert len(out)<3000000
TARGET.write_bytes(out); log('GLB',len(out),'verts',len(pos),'tris',len(idx)//3)
