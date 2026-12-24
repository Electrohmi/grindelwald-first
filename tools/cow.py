"""The grazing cow (web/models/cow.json, web/data/t_cow.webp). The animal is "Cow" by Josue Boisvert, textures updated by Thunder,
CC BY 4.0, https://sketchfab.com/3d-models/cow-99d333e3b4e4470a8d7d38436489c001 (GLB from the Objaverse dataset). Here it is scaled, its tail
hung down, weighted for grazing, given a far version, and fitted with a collar, a bell and ear tags of our own.
Metres, x right, y up, z forward, neck level. Usage: cow.py COW.glb OUT.json OUT.webp
w per vertex: [neck, tail, head, open sky] 0..1; k: 0 hide 3 collar 4 bell 5 tail 7 ear tag"""
import sys,os,json,math; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from bl import *
import bmesh,random
import numpy as np
from mathutils.bvhtree import BVHTree
reset(); B=lambda x,y,z:Vector((x,-z,y)) # game -> blender
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(1,max(0,(x-a)/(b-a))))
link=bpy.context.collection.objects.link
bpy.ops.import_scene.gltf(filepath=sys.argv[1]); src=[o for o in bpy.data.objects if o.type=='MESH'][0]; mat=src.data.materials[0]
def base(n): # follow the base colour input back to its picture
    while n.type!='TEX_IMAGE': n=[l.from_node for i in n.inputs for l in i.links][0]
    return n.image
im=base([n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED'][0].inputs['Base Color'].links[0].from_node); im.file_format='PNG'; im.filepath_raw=sys.argv[3]+'.png'; im.save()
from PIL import Image
Image.open(sys.argv[3]+'.png').convert('RGB').save(sys.argv[3],quality=86,method=6); os.remove(sys.argv[3]+'.png')
me=src.data.copy(); me.transform(src.matrix_world); lo=min(v.co.z for v in me.vertices); K,SH=.100,.45
for v in me.vertices: v.co=Vector((v.co.x*K,v.co.y*K-SH,(v.co.z-lo)*K))
body=bpy.data.objects.new('cow',me); link(body)
g=lambda v:(v.co.x,v.co.z,-v.co.y)
# the tail: everything thin that can be reached from its tip, then hung down
pos={}; same={}
for v in me.vertices: same[v.index]=pos.setdefault(tuple(round(c,4) for c in v.co),v.index)
nb={}
for e in me.edges:
    a,b=(same[i] for i in e.vertices); nb.setdefault(a,set()).add(b); nb.setdefault(b,set()).add(a)
tip=same[min(me.vertices,key=lambda v:g(v)[2]).index]; T={tip}; Q=[tip]
while Q:
    for j in nb[Q.pop()]:
        x,y,z=g(me.vertices[j])
        if j not in T and abs(x)<.045 and z<-.768 and y<1.21: T.add(j); Q.append(j)
top=max((g(me.vertices[i]) for i in T),key=lambda p:p[1]); ROOT=(top[1]-.02,-.78); tail={v.index for v in me.vertices if same[v.index] in T}
tw={}
for i in tail:
    v=me.vertices[i];x,y,z=g(v);d=math.hypot(y-ROOT[0],z-ROOT[1]);tw[i]=sm(.02,.45,d);a=.62*sm(.08,.62,d);dy,dz=y-ROOT[0],z-ROOT[1];v.co=B(x,ROOT[0]+dy*math.cos(a)+dz*math.sin(a),ROOT[1]-dy*math.sin(a)+dz*math.cos(a))
print('tail',len(tail),'root',ROOT,'tip',min((g(me.vertices[i]) for i in tail),key=lambda p:p[1]))
nkw=lambda y,z:sm(.66,1.20,z+(y-1.10)*.30)
hdw=lambda y,z:sm(1.17,1.33,z-(y-1.15)*.30)
# collar: cut the neck with a tilted plane, take the outline and lay a strap round it
C0,TI=(1.15,1.12),.42; n=B(0,math.sin(TI),math.cos(TI)).normalized(); bm=bmesh.new(); bm.from_mesh(me)
cut=[v.co.copy() for v in bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=B(0,*C0),plane_no=n)['geom_cut'] if isinstance(v,bmesh.types.BMVert)]; bm.free()
upv=B(0,math.cos(TI),-math.sin(TI)); pl=[(p.x,(p-B(0,*C0)).dot(upv)) for p in cut if abs(p.x)<.24]
def hull(P):
    P=sorted(set((round(a,4),round(b,4)) for a,b in P)); H=[]
    for S in(P,P[::-1]):
        L=[]
        for p in S:
            while len(L)>1 and (L[-1][0]-L[-2][0])*(p[1]-L[-2][1])-(L[-1][1]-L[-2][1])*(p[0]-L[-2][0])<=0: L.pop()
            L.append(p)
        H+=L[:-1]
    return H
H=hull(pl); LO=min(b for a,b in H); HI=max(b for a,b in H); mid=(LO+HI)/2; print('collar outline',len(H),'height',round(HI-LO,3),'width',round(2*max(a for a,b in H),3))
def ray(a): # distance from the middle to the outline
    d=(math.sin(a),math.cos(a)); best=0
    for (x,y),(X,Y) in zip(H,H[1:]+H[:1]):
        y-=mid;q=Y-mid; ex,ey=X-x,q-y; det=d[0]*-ey+d[1]*ex
        if abs(det)<1e-9: continue
        t=(x*-ey+y*ex)/det; s=(d[0]*y-d[1]*x)/det
        if t>0 and -1e-6<=s<=1.000001: best=max(best,t)
    return best
at=lambda x,h,w:B(0,*C0)+Vector((1,0,0))*x+upv*(h+mid)+n*w
def mesh(V,F,name,uv=None):
    m=bpy.data.meshes.new(name); m.from_pydata(V,[],F); o=bpy.data.objects.new(name,m); link(o)
    if uv:
        l=m.uv_layers.new()
        for p in m.polygons:
            for li,vi in zip(p.loop_indices,p.vertices): l.data[li].uv=uv[vi]
    b=bmesh.new(); b.from_mesh(m); bmesh.ops.recalc_face_normals(b,faces=b.faces); b.to_mesh(m); b.free(); return o
def collar(N):
    V=[];F=[];U=[]
    for i in range(N):
        a=i/N*2*math.pi; r=sum(ray(a+k*.12) for k in(-1,0,1))/3
        for d,w in((.002,-.034),(.015,-.034),(.015,.034),(.002,.034)): V.append(at(math.sin(a)*(r+d),math.cos(a)*(r+d),w)); U.append((i*24/N,w))
    for i in range(N):
        q=i*4;e=(i+1)%N*4
        for j in range(3): F.append((q+j,q+j+1,e+j+1,e+j))
    return mesh(V,F,'collar',U)
low=at(0,-ray(math.pi)-.012,0); BY,BZ=low.z,-low.y; A=(BY-.035,BZ)
def bell(N): # forged bell: domed shoulder, waist, flared lip, dark inside, hung from a loop
    P=[(.004,0),(.034,-.004),(.050,-.022),(.056,-.055),(.064,-.105),(.082,-.150),(.090,-.168),(.082,-.166),(.050,-.09),(.004,-.05)];V=[];F=[]
    for r,y in P:
        for i in range(N): a=i/N*2*math.pi; V.append(B(math.cos(a)*r*1.12,A[0]+y,A[1]+math.sin(a)*r*.80))
    for j in range(len(P)-1):
        for i in range(N): F.append((j*N+i,j*N+(i+1)%N,(j+1)*N+(i+1)%N,(j+1)*N+i))
    b=len(V); V+=[B(x,y,A[1]+z) for x in(-.022,.022) for y in(A[0]+.040,A[0]-.012) for z in(-.012,.012)]
    F+=[(b,b+1,b+5,b+4),(b+2,b+6,b+7,b+3),(b,b+4,b+6,b+2),(b+1,b+3,b+7,b+5),(b,b+2,b+3,b+1),(b+4,b+5,b+7,b+6)]
    return mesh(V,F,'bell')
def clap():
    m=bpy.data.meshes.new('c'); b=bmesh.new(); bmesh.ops.create_uvsphere(b,u_segments=8,v_segments=6,radius=.021)
    for v in b.verts: v.co+=B(0,A[0]-.172,A[1])
    b.to_mesh(m); b.free(); o=bpy.data.objects.new('c',m); link(o); return o
ear=[g(v) for v in me.vertices if v.co.z>1.05 and -v.co.y>1.1 and abs(v.co.x)>.12]; ex=max(abs(p[0]) for p in ear); E0=np.mean([p for p in ear if .55*ex<abs(p[0])<.85*ex and p[0]>0],axis=0); fz=max(p[2] for p in ear if .55*ex<p[0]<.85*ex); print('ear',ex,E0,fz)
def tags():
    V=[];F=[]
    for s in(-1,1):
        b=len(V); V+=[B(s*(E0[0]+x),E0[1]+y,fz+z) for x in(-.022,.022) for y in(-.070,.0) for z in(.002,.007)]; F+=[tuple(b+i for i in f) for f in((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3))]
    return mesh(V,F,'tag')
# how much sky each point of the hide sees (soft contact shading)
random.seed(4); DIR=[]
while len(DIR)<72:
    v=Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1)))
    if v.length>.1: DIR.append(v.normalized())
TREE=BVHTree.FromPolygons([v.co for v in me.vertices],[p.vertices[:] for p in me.polygons])
def sky(p,q):
    h=t=0
    for d in DIR:
        c=d.dot(q)
        if c<=.05: continue
        t+=c; hit=TREE.ray_cast(p+q*.012,d,.75); h+=c*(1 if hit[0] is None else min(1,hit[3]/.75)**.7)
    return h/max(t,1e-6)
kd=__import__('mathutils').kdtree.KDTree(len(me.vertices))
for v in me.vertices: kd.insert(v.co,v.index)
kd.balance()
def export(parts):
    P=[];N=[];KI=[];W=[];U=[];I=[]
    for o,kind,ratio in parts:
        o=o.copy();o.data=o.data.copy();link(o)
        if ratio<1: # weld the texture seams first, so that the far cow does not tear
            b=bmesh.new();b.from_mesh(o.data);bmesh.ops.remove_doubles(b,verts=b.verts,dist=1e-4);b.to_mesh(o.data);b.free();m=o.modifiers.new('d','DECIMATE');m.ratio=ratio;o=apply(o)
        m=o.data;m.calc_loop_triangles();lay=m.uv_layers.active;sn={}
        for t in m.loop_triangles: # normals smooth across texture seams
            for i in t.vertices: k=tuple(round(c,4) for c in m.vertices[i].co);sn[k]=sn.get(k,Vector())+t.normal*t.area
        seen={};idx=[]
        for t in m.loop_triangles:
            for li,vi in zip(t.loops,t.vertices):
                uv=tuple(round(c,4) for c in lay.data[li].uv) if lay else (0,0);key=(vi,uv)
                if key not in seen:
                    v=m.vertices[vi];q=sn[tuple(round(c,4) for c in v.co)].normalized();x,y,z=g(v);seen[key]=len(P);kk=kind;tl=0
                    if kind==0:
                        j=kd.find(v.co)[1]
                        if j in tail: kk,tl=5,tw[j]
                    P.append((x,y,z));N.append((q.x,q.z,-q.y));U.append((uv[0],uv[1]) if kind==0 else uv);KI.append(kk)
                    W.append((1. if kind==7 else nkw(y,z) if y>.60 else 0.,tl,1. if kind==7 else 0. if kind else hdw(y,z),sky(v.co,q) if kind==0 else 1.))
                idx.append(seen[key])
        I+=idx;bpy.data.objects.remove(o)
    r=lambda M,d:[round(float(x),d) for v in M for x in v]
    return dict(p=r(P,4),n=r(N,3),t=r(U,4),k=KI,w=r(W,3),i=idx and I)
out={'near':export([(body,0,1),(collar(32),3,1),(bell(16),4,1),(clap(),4,1),(tags(),7,1)]),'far':export([(body,0,.19),(collar(8),3,1),(bell(6),4,1)]),
 'rig':dict(bell=[A[0],A[1],nkw(BY,BZ)],tail=list(ROOT))}
for k in('near','far'): print(k,'tris',len(out[k]['i'])//3,'verts',len(out[k]['k']))
print(out['rig']); json.dump(out,open(sys.argv[2],'w'),separators=(',',':'))
