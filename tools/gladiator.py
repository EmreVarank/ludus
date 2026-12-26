"""MPFB2 mesh and Quaternius retargeting. Run through build_gladiator.py."""
import bpy, bmesh, os, hashlib, json, struct, math, zlib
from pathlib import Path
from mathutils import Matrix, Quaternion, Vector
from math import sin, cos, radians, pi, sqrt
import numpy as np

root = Path(__file__).resolve().parents[1]
folder = Path(os.environ['LAB'])
ual = folder / 'Animation Library[Standard]/Godot/AnimationLibrary_Godot_Standard.glb'
assert hashlib.sha256(ual.read_bytes()).hexdigest() == '1b7bf67866360665426bb99e4c71bd619f19b408453c24e30f0c3071601eee5c'
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete()
import bl_ext.user_default as local, addon_utils
local.__path__.insert(0,os.path.dirname(os.environ['MPFB_PATH']))
addon_utils.enable('bl_ext.user_default.mpfb', default_set=True)
from bl_ext.user_default.mpfb.services import HumanService, TargetService
d = TargetService.get_default_macro_info_dict()
d.update(gender=1.0, age=.55, muscle=.88, weight=.58)
human = HumanService.create_human(macro_detail_dict=d)
rig = HumanService.add_builtin_rig(human,'game_engine')
human.name, rig.name = 'Athlete', 'Gladiator'
bpy.context.view_layer.update()
deps = bpy.context.evaluated_depsgraph_get()
mesh = bpy.data.meshes.new_from_object(human.evaluated_get(deps),preserve_all_data_layers=True,depsgraph=deps)
human.modifiers.clear()
human.data = mesh
body_name=os.environ['BODY']
if body_name=='valeria':
    # A second MPFB body, fitted to the shared rest skeleton before decimation.
    d.update(gender=0.0, age=.48, muscle=.69, weight=.48)
    female=HumanService.create_human(macro_detail_dict=d)
    female_rig=HumanService.add_builtin_rig(female,'game_engine')
    bpy.context.view_layer.update()
    surface=bpy.data.meshes.new_from_object(female.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    assert len(surface.vertices)==len(mesh.vertices)
    delta={g.index:rig.data.bones[g.name].head_local-female_rig.data.bones[g.name].head_local
           for g in human.vertex_groups if g.name in rig.data.bones}
    for vertex,src_vertex in zip(mesh.vertices,surface.vertices):
        vertex.co=src_vertex.co+sum((delta[g.group]*g.weight for g in vertex.groups if g.group in delta),Vector())
    mesh.update()
    bpy.data.objects.remove(female,do_unlink=True)
    bpy.data.objects.remove(female_rig,do_unlink=True)
bpy.context.scene.render.fps=30
bpy.ops.import_scene.gltf(filepath=str(ual),import_pack_images=False)
for a in bpy.data.actions: a.use_fake_user=True
body,rig = bpy.data.objects['Athlete'],bpy.data.objects['Gladiator']
src = next(o for o in bpy.data.objects if o.type=='ARMATURE' and o!=rig)

# Only keep the connected body surface. Remove disjoint mouth and helper islands.
bm=bmesh.new()
bm.from_mesh(body.data)
seed=max(bm.verts,key=lambda v:v.co.z)
seen={seed}
stack=[seed]
while stack:
    v=stack.pop()
    for e in v.link_edges:
        w=e.other_vert(v)
        if w not in seen:
            stack.append(w)
            seen.add(w)
bmesh.ops.delete(bm,geom=[v for v in bm.verts if v not in seen],context='VERTS')
bm.to_mesh(body.data)
bm.free()
assert len(body.data.vertices)>9000
dec=body.modifiers.new('Budget','DECIMATE')
dec.ratio=.61
dec.use_collapse_triangulate=True
bpy.context.view_layer.update()
mesh=body.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
mesh.calc_loop_triangles()
bones=list(rig.data.bones)
names=[b.name for b in bones]
B={b.name:b for b in bones}
V=Vector
Q=Quaternion
I=Q()
X,Y,Z=V((1,0,0)),V((0,1,0)),V((0,0,1))
def frame(axis,side):
    i=V(axis).normalized()
    k=i.cross(V(side)).normalized()
    return Matrix((i,k.cross(i),k)).transposed().to_quaternion()
def xyz(p):return [float(a) for a in p]
def quat(q):return [q.x,q.y,q.z,q.w]

# Pack skinned vertices and rigid sockets separately. Blender Z-up, one conversion at the root.
blob=bytearray()
doc=dict(asset=dict(version='2.0',generator='Ludus / Blender MPFB2',copyright='MakeHuman core, Quaternius UAL Standard (CC0), Ludus'),
    scene=0,scenes=[dict(nodes=[0])],nodes=[dict(name='Arena',rotation=quat(Q(X,-pi/2)),children=[1])],
    meshes=[],materials=[],buffers=[],bufferViews=[],accessors=[],animations=[],skins=[])
def view(data):
    blob.extend(bytes((-len(blob))%4))
    doc['bufferViews'].append(dict(buffer=0,byteOffset=len(blob),byteLength=len(data)))
    blob.extend(data)
    return len(doc['bufferViews'])-1
def acc(data,kind='VEC3',fmt='f',norm=False):
    a=np.asarray(data,dtype=fmt)
    info=dict(bufferView=view(a.tobytes()),componentType={'f':5126,'B':5121,'H':5123}[fmt],count=len(a),type=kind)
    if norm:info['normalized']=True
    if kind in ('VEC3','SCALAR') and fmt=='f':
        info.update(min=np.atleast_1d(a.min(0)).tolist(),max=np.atleast_1d(a.max(0)).tolist())
    doc['accessors'].append(info)
    return len(doc['accessors'])-1

def texture():
    # Seeded pigment and brushed highlights, baked into the GLB. No external texture files.
    rng=np.random.default_rng(731)
    n=1024
    def field(size):
        v=rng.standard_normal((size,size))
        p=np.arange(n)*size/n
        def interp(arr):
            a=p.astype(int)
            return arr[:,a]*(1-(p-a))+arr[:,(a+1)%size]*(p-a)
        return interp(interp(v).T)
    y,x=np.indices((n,n))
    lum=222+field(9)*7+field(36)*8+field(180)*6+field(512)*4+4*np.sin(x*.18+y*2.1)
    lum=np.clip(lum,130,255).astype('uint8')
    def chunk(k,b):
        return struct.pack('>I',len(b))+k+b+struct.pack('>I',zlib.crc32(k+b))
    png=b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',n,n,8,0,0,0,0))
    png+=chunk(b'IDAT',zlib.compress(b''.join(b'\0'+r.tobytes() for r in lum),9))+chunk(b'IEND',b'')
    doc.update(images=[dict(bufferView=view(png),mimeType='image/png',name='Tempera')],textures=[dict(source=0)])
texture()
for name,metal,rough in [('Skin',0,.84),('Bronze',.57,.37),('Leather',.04,.72),('Vermilion',.02,.84),('Steel',.66,.27)]:
    doc['materials'].append(dict(name=name,doubleSided=True,pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),metallicFactor=metal,roughnessFactor=rough)))

def node(name,parent,**params):
    index=len(doc['nodes'])
    doc['nodes'][parent].setdefault('children',[]).append(index)
    doc['nodes'].append(dict(name=name,**params))
    return index
def bone_id(name):return names.index(name)+1
rest={}
for b in bones:
    local=b.parent.matrix_local.inverted() @ b.matrix_local if b.parent else b.matrix_local
    rest[b.name]=local.to_quaternion()
    # Tree links assembled afterwards so siblings can use the original MPFB indices.
    doc['nodes'].append(dict(name=b.name,translation=xyz(local.translation),rotation=quat(rest[b.name]),
                             children=[bone_id(c.name) for c in b.children]))
doc['skins'].append(dict(joints=list(range(1,len(bones)+1)),skeleton=1,
    inverseBindMatrices=acc([list(sum((list(row) for row in b.matrix_local.inverted().transposed()),[]))for b in bones],'MAT4')))
def model(name,prim,parent=0,**params):
    doc['meshes'].append(dict(name=name,primitives=prim))
    return node(name,parent,mesh=len(doc['meshes'])-1,**params)
def vertex_color(rgb):
    return (np.clip(np.array(rgb)/255,0,1)**2.2*255+.5).astype('uint8')
def geometry(pos,normal,uv,colors,indices,mat,joints=None,weights=None):
    attrs=dict(POSITION=acc(pos),NORMAL=acc(normal),TEXCOORD_0=acc(uv,'VEC2'),COLOR_0=acc(vertex_color(colors),'VEC3','B',True))
    if joints is not None:
        attrs.update(JOINTS_0=acc(joints,'VEC4','B'),WEIGHTS_0=acc(weights,'VEC4'))
    return dict(attributes=attrs,indices=acc(indices,'SCALAR','H'),material=mat)
pos,normal,uv,col,idx,joints,weights=[],[],[],[],[],[],[]
lookup={}
groups={g.index:names.index(g.name) for g in body.vertex_groups if g.name in names}
for tri in mesh.loop_triangles:
    for li in tri.loops:
        vi=mesh.loops[li].vertex_index
        st=tuple(mesh.uv_layers.active.data[li].uv)
        key=(vi,st)
        if key not in lookup:
            lookup[key]=len(pos)
            v=mesh.vertices[vi]
            pos.append(xyz(v.co))
            normal.append(xyz(v.normal))
            uv.append(st)
            pairs=sorted([(g.weight,groups[g.group]) for g in v.groups if g.group in groups],reverse=True)[:4]
            assert pairs and pairs[0][0]>0,(vi,v.co)
            pairs.extend([(0,0)]*(4-len(pairs)))
            joints.append([i for w,i in pairs])
            total=sum(w for w,i in pairs)
            weights.append([w/total for w,i in pairs])
            x,y,z=v.co
            ax=abs(x)
            tone=np.array([199,119,78])
            if z<.105 or (.145<z<.42 and ax<.27):tone=np.array([79,41,30])
            if .69<z<1.04 and ax<.215:tone=np.array([110,27,23])
            if 1.04<=z<1.44 and ax<.231:tone=np.array([110,27,23])
            if ax>.389 and z<1.155:tone=np.array([91,48,34])
            col.append(tone*(.91+.11*v.normal.z+.05*math.sin(z*49+x*24)))
        idx.append(lookup[key])
print('MPFB surface',len(pos),len(idx)//3)
model('Athlete',[geometry(pos,normal,uv,col,idx,0,joints,weights)],skin=0)

# Hand-built Roman equipment. Coordinates are metres in the bind pose.
gold=(250,183,77)
edge=(255,218,135)
brass=(178,98,38)
bronze=(122,58,26)
ink=(36,19,22)
hide=(82,40,28)
red=(175,32,24)
wine=(86,13,18)
steel=(190,195,198)
blue=(68,80,96)
def kit(name,bone,origin=(0,0,0),rotation=I):
    global pieces,socket
    pieces={}
    socket=(name,bone,V(origin),rotation)
def panel(mat,c,*vs):
    vs=[V(p) for p in vs]
    n=(vs[1]-vs[0]).cross(vs[2]-vs[0]).normalized()
    if n.length<.5:return
    P,N,U,C,F=pieces.setdefault(mat,([],[],[],[],[]))
    base=len(P)
    for p in vs:
        P.append(xyz(p)); N.append(xyz(n))
        U.append(((p.x+p.y*.67)*2,(p.z-p.y*.31)*2))
        C.append(c)
    for i in range(1,len(vs)-1):F.extend([base,base+i,base+i+1])
def finish():
    name,bone,org,q=socket
    m=B[bone].matrix_local.inverted()
    return model(name,[geometry(*args,k) for k,args in pieces.items()],bone_id(bone),
                 translation=xyz(m@org),rotation=quat(m.to_quaternion()@q))
def lathe(mat,c,rows,n=16,axis=Z,org=V((0,0,0)),arc=(-pi,pi)):
    # (height, horizontal radius, depth, front offset)
    def at(r,a):
        z,w,d,*offset=r
        return V(org)+Z.rotation_difference(axis)@V((w*sin(a),-d*cos(a)+(offset or [0])[0],z))
    for i in range(n):
        a=arc[0]+(arc[1]-arc[0])*i/n
        b=a+(arc[1]-arc[0])/n
        for lo,hi in zip(rows,rows[1:]):
            panel(mat,c,at(lo,a),at(lo,b),at(hi,b),at(hi,a))
def pin(pos,r=.01):
    lathe(1,edge,[(0,r,r),(.006,.002,.002)],6,-Y,pos)
def band(z,w,d,h,color=gold,y=0,mat=1):
    lathe(mat,color,[(z,w,d,y),(z+h,w,d,y)],20)
def strip(mat,c,a,b,w):
    a,b=V(a),V(b)
    v=(b-a).cross(Y).normalized()*w*.5
    panel(mat,c,a+v,b+v,b-v,a-v)

# Cassis with a flared neck guard, cheek flaps and a swept horsehair crest.
kit('Galea','head',(0,-.061,1.602))
lathe(1,brass,[(-.042,.105,.13),(.024,.109,.133),(.071,.097,.115),(.112,.068,.083),(.128,.004,.004)],24)
lathe(1,bronze,[(-.109,.141,.156,.019),(-.064,.113,.137),(.008,.11,.128)],18,arc=(.93,2*pi-.93))
band(.012,.112,.136,.014,edge)
lathe(1,gold,[(.008,.115,.155),(.021,.112,.138)],22)
lathe(2,ink,[(-.111,.092,.125),(.01,.105,.139)],16,arc=(-1.26,1.26))
for s in [-1,1]:
    def cheek(x,y,z):return (s*x,y,z)
    def plate(c,*p): panel(1,c,*[cheek(*v) for v in (p if s>0 else reversed(p))])
    plate(brass,(.093,-.069,.01),(.108,-.021,-.02),(.092,-.052,-.108),(.042,-.12,-.135))
    plate(gold,(.093,-.069,.01),(.042,-.12,-.135),(.017,-.145,-.09),(.026,-.141,-.044))
    plate(bronze,(.069,-.101,-.033),(.044,-.127,-.108),(.025,-.146,-.082),(.031,-.145,-.051))
    plate(edge,(.003,-.145,-.015),(.076,-.101,.008),(.096,-.076,.012),(.01,-.147,.014))
    plate(gold,(0,-.165,-.071),(.013,-.144,-.055),(.012,-.147,.012),(0,-.157,.016))
    for i in range(3):
        x=.035+i*.009
        strip(2,ink,cheek(x,-.153+.65*(x-.035),-.057),cheek(x-.003,-.15+.6*(x-.035),-.083),.004)
    for i in range(5):
        a=(i+.5)*.34*s
        pin((.111*sin(a),-.137*cos(a),.038),.006)
for i in range(26):
    a=-1.2+i*.132
    def crest(t,r,x):return (x,sin(t)*r,.049+cos(t)*r)
    end=.221+.013*sin(i*2.4)-.028*max(0,a)
    for s in [-1,1]:
        panel(3,[red,wine,(219,44,24),(138,20,25)][i%4],crest(a,.086,.013*s),crest(a+.135,.086,.013*s),
              crest(a+.153,end,.028*s),crest(a+.019,end,.024*s))
        panel(1,gold,crest(a,.064,.017*s),crest(a+.135,.064,.017*s),crest(a+.135,.098,.017*s),crest(a,.098,.017*s))
    panel(3,red,crest(a+.019,end,.024),crest(a+.153,end,.028),crest(a+.153,end,-.028),crest(a+.019,end,-.024))
finish()

kit('Lorica','spine_03')
lathe(1,bronze,[(1.113,.17,.134,-.03),(1.22,.194,.145,-.031),(1.321,.213,.154,-.027),(1.4,.181,.123,-.016),(1.462,.084,.087,-.015)],22)
for i in range(4):
    z=1.077+i*.046
    w=.17+i*.007
    band(z,w,.144,.044,brass if i%2 else bronze,-.034)
    band(z,w+.003,.147,.008,gold,-.034)
    for s in [-1,1]:pin((s*.046,-.18,z+.027),.007)
for s in [-1,1]:
    for j in range(4):
        z=1.341-j*.021
        panel(1,gold,(s*.016,-.19,z-.039),(s*(.159-j*.019),-.145,z+.014),
              (s*(.122-j*.021),-.157,z-.009),(s*.027,-.189,z-.049))
    strip(2,hide,(s*.106,-.178,1.329),(s*.151,-.087,1.438),.049)
    pin((s*.115,-.174,1.356),.014)
lathe(1,gold,[(0,.042,.042),(.013,.033,.033),(.024,.002,.002)],12,-Y,(0,-.18,1.308))
lathe(3,red,[(1.403,.123,.116,-.022),(1.45,.108,.105,-.03),(1.49,.085,.092,-.043)],18)
finish()
kit('Cingulum','pelvis')
lathe(2,hide,[(.92,.20,.153,-.024),(1.011,.188,.151,-.024),(1.115,.17,.135,-.03)])
for z in [.932,1.002,1.058]:band(z,.201 if z<.96 else .19,.159,.012,brass,-.026)
for i in range(11):
    a=(i-5)*.26
    pin((.198*sin(a),-.159*cos(a)-.03,.975))
lathe(1,gold,[(0,.045,.045),(.016,.039,.039),(.021,.002,.002)],12,-Y,(0,-.187,.974))
finish()
kit('Balteus','pelvis')
for i in range(-2,3):
    w=.019
    x=i*.041
    base=.684+.023*abs(i)
    def tabpoint(u,t):return (x+u,-.198-.048*(.94-t)+abs(x)*.14,t)
    panel(3,red,tabpoint(-w,base),tabpoint(w,base),tabpoint(w,.942),tabpoint(-w,.942))
    panel(1,gold,tabpoint(-w,base),tabpoint(w,base),tabpoint(0,base-.022))
    for z in [base+.023,.91]:
        pin(tabpoint(0,z),.006)
finish()
for side,s in [('l',1),('r',-1)]:
    kit('Apron_'+side,'thigh_'+side)
    for i in range(10):
        a=i*pi/10
        def tab(t,h,r):return (s*(.047+.157*r*sin(t)),-.026-.159*r*cos(t),h)
        end=.712+.031*(i%2)
        for mat,c,z0,z1,r0,r1 in [(3,wine if i%2 else red,end-.04,.97,1.18,1),(2,hide,end,.956,1.2,1.03),(1,brass,end,end+.013,1.21,1.199)]:
            w=.33 if mat==3 else .257
            panel(mat,c,tab(a,z0,r0),tab(a+w,z0,r0),tab(a+w,z1,r1),tab(a,z1,r1))
        if i<5:pin(tab(a+.13,end+.035,1.18),.008)
    finish()
    kit('Ocrea_'+side,'calf_'+side)
    lathe(1,brass,[(.105,.062,.068),(.295,.086,.09),(.415,.075,.086),(.473,.067,.073,-.031)],12,
          V((s*-.1,0,1)).normalized(),(s*.207,-.006,0),(-2.19,2.19))
    for z,r in [(.112,.067),(.178,.08),(.394,.083)]:
        lathe(1,gold,[(0,r,r),(.015,r,r)],12,org=(s*(.207-.1*z),-.01,z),arc=(-1.66,1.66))
    strip(1,edge,(s*.194,-.075,.12),(s*.164,-.119,.461),.012)
    lathe(1,gold,[(.398,.072,.091,-.02),(.471,.071,.098,-.03),(.522,.046,.085,-.022)],10,
          V((s*-.1,0,1)).normalized(),(s*.207,-.006,0),(-1.12,1.12))
    finish()
    kit('Caliga_'+side,'foot_'+side)
    lathe(2,hide,[(-.005,.069,.152,-.089),(.038,.068,.153,-.089),(.074,.051,.126,-.074),(.13,.054,.057,-.006)],12,org=(s*.197,0,0))
    for z,r,y in [(.057,.128,-.068),(.097,.083,-.027)]:
        lathe(1,brass,[(z,.066,r,y),(z+.014,.062,r-.008,y)],12,org=(s*.197,0,0))
    finish()
    # Overlapping shoulder scales ride the upper arm, with a narrow gold lip.
    arm=B['upperarm_'+side]
    axis=(arm.tail_local-arm.head_local).normalized()
    kit('Pauldron_'+side,'upperarm_'+side,arm.head_local,Z.rotation_difference(axis))
    lathe(3,wine,[(-.065,.038,.038),(-.014,.09,.09),(.14,.079,.079)])
    for k in range(3):
        z=-.014+k*.045
        r=.109-.008*k
        arc=(-pi,pi)
        lathe(1,brass,[(z-.068,.044 if not k else r*.87,.045 if not k else r*.87),
            (z-.032,r*.86,r*.86),(z,r,r),(z+.04,r,r)],14,arc=arc)
        lathe(1,edge,[(z+.034,r+.002,r+.002),(z+.044,r+.001,r+.001)],14,arc=arc)
        for j in range(3):pin((s*(j*.034),-sqrt(r*r-(j*.034)**2),z+.013),.005)
    finish()
    kit('Manica_'+side,'lowerarm_'+side)
    a,b=B['lowerarm_'+side].head_local,B['hand_'+side].head_local
    for k in range(4):
        r=.051+.008*k
        lathe(2,hide,[(0,r,r),(.049,r+.006,r+.006)],12,(a-b).normalized(),b.lerp(a,.018+.172*k))
        lathe(1,gold,[(0,r+.004,r+.004),(.009,r+.005,r+.005)],12,(a-b).normalized(),b.lerp(a,.018+.172*k))
    finish()

# A grip frame follows the palm, while the blade and shield stay distinct removable meshes.
def palm(side):
    w=B['hand_'+side].head_local
    i=B['index_01_'+side].head_local
    p=B['pinky_01_'+side].head_local
    return frame((i+p)*.5-w,i-p)
def grip(side):
    return B['hand_'+side].head_local+V((.021 if side=='l' else -.021,-.088,-.038))
swordAxis=palm('r')@frame(-Y,Z).inverted() @ Q(X,radians(33))
kit('Gladius','hand_r',grip('r'),swordAxis @ Q(Z,1.18))
lathe(2,hide,[(-.108,.021,.021),(.094,.021,.021)],10)
for z,r in [(-.127,.043),(.079,.06)]:
    lathe(1,gold,[(z-.025,.018,.018),(z,r,.036),(z+.028,r*.84,.027),(z+.031,.005,.005)],12)
for s in [-1,1]:
    for j in [-1,1]:
        a=(0,j*.013,.103)
        b=(s*.044,0,.103)
        c=(s*.036,0,.599)
        d=(0,j*.011,.60)
        panel(4,steel if s>0 else (132,153,177),a,b,c,d)
        panel(4,steel,d,c,(0,0,.771))
        strip(1,gold,(0,j*.014,.121),(0,j*.012,.507),.006)
finish()
kit('Clipeus','hand_l',grip('l'),palm('l')@frame(-Y,Z).inverted())
def disk(a,r,d):return (.87*r*sin(a),d,.87*r*cos(a))
for i in range(32):
    a=i*pi/16
    b=a+pi/16
    for mat,c,r,t,d,e in [(3,red,.001,.322,-.159,-.077),(1,gold,.313,.33,-.082,-.079),
                           (1,brass,.33,.333,-.079,-.045),(2,hide,.333,.001,-.045,-.135),
                           (1,edge,.273,.279,-.094,-.091),(1,brass,.11,.309,-.131,-.08),
                           (1,gold,.115,.09,-.142,-.168),(1,brass,.09,.054,-.168,-.204),
                           (1,edge,.054,.001,-.204,-.219)]:
        panel(mat,c,disk(a,r,d),disk(b,r,d),disk(b,t,e),disk(a,t,e))
    if i%2==0:
        pin(disk(a,.297,-.087),.008)
        tip=disk(a,.268 if i%4==0 else .215,-.098 if i%4==0 else -.112)
        panel(1,edge,disk(a-.16,.101,-.14),disk(a,.119,-.15),tip)
        panel(1,gold,disk(a,.119,-.15),disk(a+.16,.101,-.14),tip)
lathe(2,hide,[(-.14,.024,.024),(.14,.024,.024)],8)
for s in [-1,1]:lathe(1,brass,[(0,.022,.022),(.139,.022,.022)],8,-Y,(0,0,.122*s))
finish()
print('EQUIPMENT',len(blob))

# Retarget in armature space, preserving rotation deltas rather than copying Euler channels.
scene=bpy.context.scene
src.animation_data.use_nla=False
for pb in rig.pose.bones:pb.rotation_mode='QUATERNION'
def choose(name):
    act=bpy.data.actions[name]
    src.animation_data.action=act
    src.animation_data.action_slot=act.slots[0]
    return int(act.frame_range[1])
def sample(t):
    scene.frame_set(int(t),subframe=t%1)
    bones=src.pose.bones
    return {p:bones[p].matrix.to_quaternion() @ bones[p].bone.matrix_local.to_quaternion().inverted()
            for p in ['DEF-hips','DEF-spine.001','DEF-spine.002','DEF-spine.003','DEF-neck','DEF-head']}
def ramp(x):
    x=max(0,min(1,x))
    return x*x*(3-2*x)
def pose(kind,t,duration,hit,frames):
    attack=kind in ['Quick','Heavy']
    heavy=kind=='Heavy'
    fall=kind=='Fall'
    block=kind=='Block'
    idle=kind=='Idle'
    hurt=kind=='Hit'
    progress=t/duration
    walk=kind=='Walk'
    display=kind=='Display'
    if display:breath=sin(2*pi*progress)
    phase=2*pi*progress
    if attack:
        # Map source contact and follow-through separately so the rendered hit is frame exact.
        strike=.35 if heavy else .41
        u=strike*t/hit if t<hit else strike+(1-strike)*(t-hit)/(duration-hit)
    elif hurt:u=min(1,t/.26)
    else:u=progress
    source=sample((0 if walk else u)*frames)
    hip=src.pose.bones['DEF-hips'].head
    breath=sin(2*pi*progress) if idle else 0
    drive=ramp((t-hit+(.32 if heavy else .227))/(.32 if heavy else .227))*(1-ramp((t-hit-.046)/(.59 if heavy else .42))) if attack else 0
    load=ramp(t/(hit*.6))*(1-drive)*(1-ramp((t-hit+.08)/.08)) if attack else 0
    recoil=ramp(t/.15)*(1-ramp((t-.17)/.47)) if hurt else 0
    stop=ramp(t/.32)*(1-ramp((t-.5)/.32)) if block else 0
    drop=ramp((u-.12)/.46) if fall else 0
    weight=1 if idle else ramp(t/.18)*(1 if fall else 1-ramp((progress-.68)/.32))
    pelvis=V((.012*breath,-.102*drive+.06*load+.079*recoil,.833-.05*drive-.024*load-.037*stop-.026*recoil+.006*breath))
    if display:
        weight=0
        pelvis=V((.017+.008*sin(phase),0,.863+.005*breath))
    elif walk:
        weight=0
        pelvis=V((.023*sin(phase),0,.862-.024*cos(2*phase)))
    elif fall:
        pelvis=pelvis.lerp(V((hip.x,min(.58,hip.y),max(.145,hip.z+.05))),weight)
    else:
        pelvis.z+=max(-.023,min(.018,hip.z-(.74 if heavy or idle else .83)))*weight*.62
    D={}
    H={}
    def place(n,q):
        b=B[n]
        H[n]=pelvis if n=='pelvis' else H[b.parent.name]+D[b.parent.name]@(b.head_local-b.parent.head_local)
        D[n]=q
    H['Root']=B['Root'].head_local
    D['Root']=I
    for k,(n,other) in enumerate(zip(['pelvis','spine_01','spine_02','spine_03','neck_01','head'],source)):
        f=min(1,k/3)
        yaw=(-14-11*f)+(32+23*f)*drive-15*load-7*stop
        pitch=4+5*f+drive*8+stop*6-recoil*23
        if k>=4:
            yaw*=.42 if k==4 else .12
            pitch*=.58
        if walk:yaw=cos(phase)*(10-18*f)
        if display:
            pitch=1.4+1.5*f+1.1*breath
            yaw=-11+f*5 if k<4 else 4+5*sin(phase-.74)
        target=Q(Z,radians(yaw))@Q(X,radians(pitch))
        if fall:
            target=target.slerp(source[other],weight*.88)
            target=target.slerp(Q(X,radians(-86)),drop*.82)
        else:
            rel=source[other]
            if kind=='Quick':
                rel=Q((rel.w,rel.x,-rel.y,-rel.z))
            target=target.slerp(rel,weight*(.28 if attack else .52 if hurt else .1))
        place(n,target)
    def limb(a,b,c,goal,pole,end):
        # Two-link IK with a stable elbow/knee plane. Do not scale bone lengths.
        place(a,I)
        p=H[a]
        A=B[a].head_local; M=B[b].head_local; E=B[c].head_local
        l=(M-A).length; m=(E-M).length
        axis=(goal-p).normalized()
        length=min((goal-p).length,l+m-.001)
        h=(l*l-m*m+length*length)/(2*length)
        normal=axis.cross(V(pole)).normalized()
        mid=axis*h+normal.cross(axis)*sqrt(max(0,l*l-h*h))
        bind=(E-A).cross(M-A).normalized()
        place(a,frame(mid,normal)@frame(M-A,bind).inverted())
        place(b,frame(axis*length-mid,normal)@frame(E-M,bind).inverted())
        place(c,end)
    for side,s in [('l',1),('r',-1)]:
        knee=V((s*.4,-1,.08))
        ankle=V((s*.211,-.212 if s>0 else .184,.079))
        foot=Q(Z,radians(9 if s>0 else -34))
        if display:
            ankle=V((s*.202,-.124 if s>0 else .142,.079))
            foot=Q(Z,radians(12 if s>0 else -27))
        if walk:
            v=(progress+(.5 if s<0 else 0))%1
            ankle=V((s*.118,.48*((2*v if v<.5 else 1-ramp(2*v-1))-.5),
                     .079+.094*max(0,-sin(v*2*pi))**2))
            foot=Q(Z,s*.105)
        if fall:
            foot=foot.slerp(Q(X,radians(-65))@Q(Z,s*.19),drop)
            # Roll around the heel instead of letting the boot pass through the floor.
            sole = [V((s*.197+.069*sin(a*pi/6),-.089-.152*cos(a*pi/6),-.005)) for a in range(12)]
            ankle.z=.002-min((foot@(p-B['foot_'+side].head_local)).z for p in sole)
        limb('thigh_'+side,'calf_'+side,'foot_'+side,ankle,knee,foot)
        place('ball_'+side,foot)
        place('clavicle_'+side,D['spine_03'])
        if s<0:
            wrist=V((-.315,.012,1.015+.007*breath))
            wrist+=V((-.052,.14 if heavy else .015,.574 if heavy else .061))*load
            wrist=wrist.lerp(V((-.052,-.746,1.332 if heavy else 1.184)),drive)
            wrist+=V((-.075,.075,.028))*recoil
            angle=64+2*breath-(119 if heavy else 37)*load+(29 if heavy else 24)*drive
            facing=Q(Z,radians(5-drive-20*load))@Q(X,radians(angle))
            if fall:
                wrist=wrist.lerp(V((-.54,.72,.129)),drop)
                facing=facing.slerp(Q(Z,-.78)@Q(X,1.55),drop)
            hand=facing@swordAxis.inverted()
        else:
            wrist=V((.337,-.39,1.178+.009*breath))
            wrist+=V((.102,.285,-.07))*drive+V((.04,.026,-.042))*load+V((.08,.09,-.087))*recoil
            wrist=wrist.lerp(V((.085,-.46,1.267)),stop)
            facing=Q(Z,radians(26+36*drive-21*stop))@Q(X,-.13)
            if fall:
                wrist=wrist.lerp(V((.52,.69,.143)),drop)
                facing=facing.slerp(Q(X,-pi/2),drop)
            hand=facing@frame(-Y,Z)@palm('l').inverted()
        if display:
            if s<0:
                wrist=V((-.338,-.143,.888+.009*breath))
                hand=Q(Z,-1.13)@Q(X,2.37+.052*breath)@swordAxis.inverted()
            else:
                wrist=V((.282,-.213,.979+.008*breath))
                hand=Q(Z,-.39)@Q(X,.52)@frame(-Y,Z)@palm('l').inverted()
        if walk:
            wrist=V((s*.314,-.196+.164*s*cos(phase),.868+.026*cos(phase*2)))
            if s<0:hand=Q(X,1.94)@swordAxis.inverted()
        limb('upperarm_'+side,'lowerarm_'+side,'hand_'+side,wrist,(s*.62,.45,-1) if s>0 else (-.65,1.15,-.58),hand)
        across=palm(side)@Y
        for digit in ['index','middle','ring','pinky','thumb']:
            for j,degrees in enumerate([40,108,166] if digit!='thumb' else [-5,-15,-25]):
                place(f'{digit}_0{j+1}_'+side,hand@Q(across,radians(-degrees*s)))
    for n in names:
        b=B[n]
        if b.parent:
            diff=D[b.parent.name].inverted()@D[n]
            # Convert into this MPFB bone's local rest frame.
            basis=b.matrix_local.to_quaternion()
            rig.pose.bones[n].rotation_quaternion=basis.inverted()@diff@basis
    rig.pose.bones['pelvis'].location=B['pelvis'].matrix_local.to_quaternion().inverted()@(pelvis-B['pelvis'].head_local)
    bpy.context.view_layer.update()
    return {n:rig.pose.bones[n].matrix.copy() for n in names}

for kind,clip,duration,hit in [('Idle','Sword_Idle',2.4,0),('Quick','Punch_Jab',1.32,.48),
        ('Heavy','Sword_Attack',1.96,.88),('Block','Push_Loop',.86,.4),
        ('Hit','Hit_Chest',.66,0),('Fall','Death01',2.4,0),('Walk','Sword_Idle',1,0),
        ('Display','Sword_Idle',3.6,0)]:
    frames=choose(clip)
    # Sample the heel roll more closely to keep the foot planted between IK keys.
    fps=96 if kind=='Fall' else 20 if kind=='Display' else 48
    times=sorted(set([round(i/fps,6)for i in range(math.ceil(duration*fps))]+[duration,hit]))
    anim=dict(name=kind,samplers=[],channels=[],extras=dict(source='Ludus IK' if kind in ('Walk','Display') else clip,contact=hit))
    doc['animations'].append(anim)
    timeline=acc(times,'SCALAR')
    samples=[pose(kind,t,duration,hit,frames)for t in times]
    for b in bones:
        n=b.name
        transforms=[(s[b.parent.name].inverted()@s[n] if b.parent else s[n])for s in samples]
        for path in ['rotation','translation'] if n=='pelvis' else ['rotation']:
            if path=='rotation':
                values=[]
                for mat in transforms:
                    q=mat.to_quaternion()
                    if values and q.dot(values[-1])<0:q.negate()
                    values.append(q)
                if all(abs(q.dot(rest[n]))>.9999998 for q in values):continue
                data=acc([quat(q) for q in values],'VEC4')
            else:data=acc([xyz(m.translation)for m in transforms])
            anim['channels'].append(dict(sampler=len(anim['samplers']),target=dict(node=bone_id(n),path=path)))
            anim['samplers'].append(dict(input=timeline,output=data))
    for i in [times.index(hit)]:
        s=samples[i]
        def socket_pose(b,p):
            return s[b]@B[b].matrix_local.inverted()@p
        print(kind,'tip',socket_pose('hand_r',grip('r')+swordAxis@(Z*.771)),'ankle',s['foot_r'].translation)
for item in doc['nodes']:
    if item.get('children')==[]:del item['children']
doc['buffers']=[dict(byteLength=len(blob))]
meta=json.dumps(doc,separators=(',',':')).encode()
meta+=b' '*((-len(meta))%4)
blob.extend(bytes((-len(blob))%4))
total=28+len(meta)+len(blob)
tris=sum(doc['accessors'][p['indices']]['count']//3 for m in doc['meshes']for p in m['primitives'])
assert tris<=30000 and total<3000000
out=root/'arena'/(body_name+'.glb')
out.write_bytes(struct.pack('<4s4I',b'glTF',2,total,len(meta),0x4E4F534A)+meta+struct.pack('<I4s',len(blob),b'BIN\0')+blob)
print(out,total,tris)
