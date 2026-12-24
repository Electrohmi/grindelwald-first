"""A Simmental-type dairy cow, sculpted from overlapping volumes and fused into one skin (web/models/cow.json: near and far version).
Metres, x right, y up, z forward, standing with the neck level; the game bends the neck down to graze. Usage: cow.py OUT.json [preview.png]
w per vertex: [neck, tail, head, open sky] 0..1; k: 0 body 1 ear 2 horn 3 collar 4 bell 5 tail 6 eye 7 ear tag"""
import sys,os,json,math; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from bl import *
import bmesh
import numpy as np
reset(); B=lambda x,y,z:Vector((x,-z,y)) # game -> blender
def ball(x,y,z,a,b,c,rx=0.):
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=24,v_segments=16,radius=1.); cr,sr=math.cos(rx),math.sin(rx); out=[]
    for v in bm.verts:
        X,Y,Z=v.co.x*a,v.co.y*b,v.co.z*c; Y,Z=Y*cr-Z*sr,Y*sr+Z*cr; v.co=B(x+X,y+Y,z+Z)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); return bm
def tube(P,flat=1.): # rounded limb through (x,y,z,radius)
    out=[]
    for (x,y,z,r),(X,Y,Z,R) in zip(P,P[1:]):
        L=math.dist((x,y,z),(X,Y,Z)); n=max(2,int(L/(min(r,R)*.45)))
        for i in range(n+1): t=i/n; q=r+(R-r)*t; out.append(ball(x+(X-x)*t,y+(Y-y)*t,z+(Z-z)*t,q*flat,q,q))
    return out
def fuse(L,voxel,name):
    me=bpy.data.meshes.new(name); bm=bmesh.new()
    for b in L: m=bpy.data.meshes.new('t'); b.to_mesh(m); b.free(); bm.from_mesh(m); bpy.data.meshes.remove(m)
    bm.to_mesh(me); bm.free(); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
    r=o.modifiers.new('r','REMESH'); r.mode='VOXEL'; r.voxel_size=voxel
    s=o.modifiers.new('s','SMOOTH'); s.factor=.5; s.iterations=5; return apply(o)
S=(-1,1)
skin=[ball(0,1.03,.0,.325,.365,.70),ball(0,.92,.0,.355,.33,.56),ball(0,1.10,-.56,.285,.285,.35),ball(0,1.08,.50,.255,.33,.34),ball(0,.86,.62,.165,.23,.23),ball(0,1.335,.0,.10,.055,.78),ball(0,1.33,-.52,.17,.07,.27)]
skin+=[ball(s*.19,1.235,-.50,.095,.075,.19) for s in S]+[ball(s*.12,1.17,-.83,.08,.10,.06) for s in S]+[ball(s*.185,1.02,.48,.125,.28,.21) for s in S]
skin+=tube([(0,1.15,.52,.25),(0,1.22,.80,.195),(0,1.30,1.06,.150)],.78)+tube([(0,.93,.72,.13),(0,1.03,.93,.075),(0,1.14,1.10,.05)],.40) # neck and dewlap
skin+=tube([(0,1.365,1.13,.128),(0,1.315,1.25,.128),(0,1.215,1.41,.093),(0,1.15,1.53,.088)],.84)+[ball(0,1.135,1.575,.100,.070,.058),ball(0,1.075,1.535,.070,.042,.065),ball(0,1.21,1.23,.080,.105,.115)]+[ball(s*.092,1.365,1.235,.034,.036,.055) for s in S]
skin+=[ball(0,1.475,1.13,.062,.035,.05),ball(0,1.455,1.185,.042,.045,.030),ball(.012,1.425,1.212,.026,.040,.022)] # poll and forelock
for s in S:
    skin+=tube([(s*.180,.90,.49,.125),(s*.180,.64,.49,.080),(s*.180,.52,.50,.070),(s*.180,.44,.495,.054),(s*.180,.24,.485,.045),(s*.180,.15,.49,.055),(s*.180,.10,.505,.050)])
    skin+=[ball(s*.20,.93,-.55,.125,.28,.22)]+tube([(s*.195,.82,-.56,.125),(s*.195,.64,-.70,.078),(s*.195,.55,-.765,.066),(s*.195,.44,-.745,.050),(s*.195,.25,-.72,.045),(s*.195,.15,-.71,.056),(s*.195,.10,-.695,.050)])
    for z in(.525,-.675):
        for t in S: skin+=[ball(s*.1875+t*.029,.05,z,.030,.055,.062),ball(s*.1875+t*.031,.022,z+.022,.032,.024,.062)]
skin+=[ball(0,.685,-.36,.135,.115,.18)]+[ball(sx*.06,.585,z,.018,.038,.018) for sx in S for z in(-.30,-.42)]
body=fuse(skin,.0145,'cow')
ears=[]
for s in S: ears+=[ball(s*(.115+.030*i),1.392-.004*i*i*.5,1.105-.005*i,.030,.058*math.sin(math.pi*(i+.9)/7.4)+.004,.014) for i in range(7)]
ears=fuse(ears,.0085,'ears')
horn=fuse([b for s in S for b in tube([(s*.070,1.465,1.12,.026),(s*.135,1.495,1.125,.023),(s*.190,1.545,1.15,.016),(s*.205,1.605,1.175,.008)])],.008,'horn')
tail=fuse(tube([(0,1.325,-.76,.045),(0,1.29,-.865,.036),(0,1.16,-.925,.027),(0,.90,-.94,.020),(0,.72,-.935,.018)])+tube([(0,.72,-.935,.022),(0,.60,-.935,.042),(0,.50,-.935,.036),(0,.38,-.94,.012)]),.011,'tail')
def mesh(V,F,n):
    me=bpy.data.meshes.new(n); me.from_pydata(V,[],F); o=bpy.data.objects.new(n,me); bpy.context.collection.objects.link(o)
    bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free(); return o
def bell(n): # forged bell: domed shoulder, waist, flared lip, dark inside and a clapper
    P=[(.004,0),(.034,-.004),(.050,-.022),(.056,-.055),(.064,-.105),(.082,-.150),(.090,-.168),(.082,-.166),(.050,-.09),(.004,-.05)];V=[];F=[];c=(0,1.000,.93)
    for r,y in P:
        for i in range(n): a=i/n*2*math.pi; V.append(B(c[0]+math.cos(a)*r*1.12,c[1]+y,c[2]+math.sin(a)*r*.80))
    for j in range(len(P)-1):
        for i in range(n): F.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
    return mesh(V,F,'bell')
clap=lambda:mesh_of(ball(0,.828,.93,.020,.024,.020))
def mesh_of(bm): me=bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new('m',me); bpy.context.collection.objects.link(o); return o
def collar(n): # broad leather strap with thickness, and the loop the bell hangs from
    V=[];F=[]
    for i in range(n):
        a=i/n*2*math.pi; sx,cy=math.sin(a),math.cos(a)
        for r,w in((0,-.040),(.012,-.040),(.012,.040),(0,.040)):
            y=1.243+cy*(.222+r); V.append(B(sx*(.158+r),y+w*-.28*0,.93+w-(y-1.243)*.32))
    for i in range(n):
        q=i*4;e=(i+1)%n*4
        for j in range(3): F.append((q+j,q+j+1,e+j+1,e+j))
    b=len(V)
    for x in(-.030,.030):
        for y in(1.035,.985):
            for z in(.915,.945): V.append(B(x,y,z+.065*(y>1)))
    F+=[(b,b+1,b+5,b+4),(b+2,b+6,b+7,b+3),(b,b+4,b+6,b+2),(b+1,b+3,b+7,b+5),(b,b+2,b+3,b+1),(b+4,b+5,b+7,b+6)]
    return mesh(V,F,'collar')
eyes=mesh_of(ball(.099,1.348,1.262,.021,.025,.030)); _=eyes.data
def both(o):
    bm=bmesh.new(); bm.from_mesh(o.data); d=bmesh.ops.duplicate(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:])['geom']
    for v in d:
        if isinstance(v,bmesh.types.BMVert): v.co.x*=-1
    bmesh.ops.reverse_faces(bm,faces=[f for f in d if isinstance(f,bmesh.types.BMFace)]); bm.to_mesh(o.data); bm.free(); return o
both(eyes)
tag=both(mesh([B(x,y,z) for x in(.200,.246) for y in(1.30,1.375) for z in(1.092,1.100)],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],'tag'))
# how much sky each point of the hide sees (soft contact shading)
from mathutils.bvhtree import BVHTree
import random
random.seed(4); DIR=[]
while len(DIR)<72:
    v=Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1)));
    if v.length>.1: DIR.append(v.normalized())
bpy.context.view_layer.update(); TREE=BVHTree.FromPolygons([v.co for v in body.data.vertices],[p.vertices[:] for p in body.data.polygons])
def sky(p,n):
    h=t=0
    for d in DIR:
        c=d.dot(n)
        if c<=.05: continue
        t+=c; hit=TREE.ray_cast(p+n*.012,d,.75)
        h+=c*(1 if hit[0] is None else min(1,hit[3]/.75)**.7)
    return h/max(t,1e-6)
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(1,max(0,(x-a)/(b-a))))
def export(parts):
    P=[];N=[];K=[];W=[];I=[]
    for o,kind,tris in parts:
        o=o.copy();o.data=o.data.copy();bpy.context.collection.objects.link(o)
        if tris:
            m=o.modifiers.new('d','DECIMATE');o.data.calc_loop_triangles();m.ratio=min(1,tris/len(o.data.loop_triangles));o=apply(o)
        me=o.data;me.calc_loop_triangles();V=np.array([(v.co.x,v.co.z,-v.co.y) for v in me.vertices]);T=np.array([t.vertices[:] for t in me.loop_triangles]);n=np.zeros_like(V)
        c=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]])
        for k in range(3): np.add.at(n,T[:,k],c)
        n/=np.maximum(np.linalg.norm(n,axis=1)[:,None],1e-9);b=len(P)
        for v,q in zip(V,n):
            P.append(v);N.append(q);K.append(kind)
            x,y,z=v; nk=hd=tl=0.
            if kind==0 and y>.72: nk=sm(.60,1.08,z+(y-1.15)*.25); hd=sm(1.04,1.17,z)*sm(.95,1.0,y)
            elif kind in(1,2,6,7): nk=hd=1.
            elif kind==5: tl=min(1,max(0,(1.28-y)/.8))
            ao=sky(Vector((x,-z,y)),Vector((q[0],-q[2],q[1]))) if kind<2 or kind==5 else 1.
            W.append((nk,tl,hd,ao))
        I+=[(T+b).ravel().tolist()];bpy.data.objects.remove(o)
    r=lambda A,d:[round(float(x),d) for v in A for x in v]
    return dict(p=r(P,4),n=r(N,3),k=K,w=r(W,3),i=[int(x) for t in I for x in t])
out={'near':export([(body,0,4200),(ears,1,260),(horn,2,140),(tail,5,190),(collar(28),3,0),(bell(16),4,0),(clap(),4,60),(eyes,6,300),(tag,7,0)]),'far':export([(body,0,620),(ears,1,40),(tail,5,40),(collar(8),3,0),(bell(6),4,0)])}
for k,v in out.items(): print(k,'tris',len(v['i'])//3,'verts',len(v['k']))
json.dump(out,open(sys.argv[1],'w'),separators=(',',':'))
