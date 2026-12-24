"""Grass tussocks and limestone boulders modelled in Blender, written as plain vertex lists (web/models/nature.json).
Usage: nature.py OUT.json [preview.jpg]"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from bl import *
import json,random
from mathutils import noise
import numpy as np
out=sys.argv[1]; shot=sys.argv[2] if len(sys.argv)>2 else None; reset(); res={}
# ---------- grass: every blade is a tapered, arching ribbon that droops under its own weight; heights 0..1
def tussock(name,seed,blades,spread,seg,wide,seeds=0,herbs=0):
    r=random.Random(seed); V=[];N=[];B=[];F=[];W={} # W: half a blade's width as a vector, so that the shader can widen far blades
    def ribbon(x,z,a,h,lean,w,tint,fold,tip=0.):
        b=len(V); ca,sa=math.cos(a),math.sin(a); py=0.;pl=0.;th=.05+lean*.30; pts=[]
        for i in range(seg+1): pts.append((pl,py,th)); th+=lean*(1.25/seg)*(.5+i/seg*1.3); pl+=math.sin(min(th,2.3))/seg; py+=math.cos(min(th,2.3))/seg
        k=h/max(p[1] for p in pts)
        for i,(l,y,t) in enumerate(pts):
            u=i/seg; ww=w*(1.-u**2.2*.98)*(.75+.5*math.sin(min(1,u*2.2)*1.57)*.5); tw=fold*u; sx=-sa*math.cos(tw)+ca*math.sin(tw)*.5; sz=ca*math.cos(tw)+sa*math.sin(tw)*.5
            n=(-ca*math.cos(t)*.8,.55+.45*math.sin(t),-sa*math.cos(t)*.8)
            for s in((-1,1) if i<seg else (0,)):
                W[len(V)]=(sx*ww*s,sz*ww*s); V.append((x+ca*l*k+sx*ww*s,y*k,z+sa*l*k+sz*ww*s)); N.append((n[0]+sx*s*.35,n[1],n[2]+sz*s*.35)); B.append(tint)
        for i in range(seg-1): q=b+i*2; F.extend([(q,q+1,q+2),(q+1,q+3,q+2)])
        q=b+(seg-1)*2; F.append((q,q+1,q+2)); return pts[-1],k
    for i in range(blades):
        a=r.random()*6.283; d=spread*math.sqrt(r.random()); x,z=math.cos(a)*d,math.sin(a)*d; q=d/spread
        ribbon(x,z,a+r.uniform(-.9,.9),r.uniform(.50,1.)*(1-.35*q),r.uniform(.10,.50)+.45*q,wide*r.uniform(.7,1.25),r.random()**1.5,r.uniform(-.9,.9))
    for i in range(seeds): # flowering stems with a loose panicle
        a=r.random()*6.283; d=spread*.5*r.random(); x,z=math.cos(a)*d,math.sin(a)*d; h=r.uniform(1.15,1.45)
        (l,y,t),k=ribbon(x,z,a,h,.32,wide*.32,.92,0); 
        for j in range(5):
            u=.74+j*.055; c=a+j*2.4; b=len(V); px=x+math.cos(a)*l*k*u**1.6; pz=z+math.sin(a)*l*k*u**1.6; py=h*u; e=.045*(1.3-u*.5)
            for q in((0,0),(.5,-.24),(.5,.24),(1,0)): V.append((px+math.cos(c)*e*q[0]-math.sin(c)*e*q[1],py+e*q[0]*1.1,pz+math.sin(c)*e*q[0]+math.cos(c)*e*q[1])); N.append((0,1,0)); B.append(1.)
            F.extend([(b,b+1,b+2),(b+1,b+3,b+2)])
    for i in range(herbs): # broad leaves low in the turf (plantain, dandelion)
        a=i*2.4+r.random(); b=len(V); L=r.uniform(.22,.38); w=wide*r.uniform(1.7,2.4); ca,sa=math.cos(a),math.sin(a); ox,oz=spread*.6*math.cos(seed*2.),spread*.6*math.sin(seed*2.)
        for u,s,y in((0,0,.02),(.45,-1,.15),(.45,1,.15),(.42,0,.12),(1,0,.13)): V.append((ox+ca*L*u-sa*w*s,y,oz+sa*L*u+ca*w*s)); N.append((-ca*.2-sa*s*.3,1,-sa*.2+ca*s*.3)); B.append(.05)
        F.extend([(b,b+1,b+3),(b,b+3,b+2),(b+1,b+4,b+3),(b+3,b+4,b+2)])
    N=np.array(N);N/=np.linalg.norm(N,axis=1)[:,None]
    res[name]=dict(p=[round(float(c),4) for v in V for c in v],n=[round(float(c),3) for v in N for c in v],w=[round(float(c),4) for i in range(len(V)) for c in W.get(i,(0,0))],b=[round(b,2) for b in B],i=[int(c) for f in F for c in f]); print(name,'tris',len(F),'verts',len(V))
    me=bpy.data.meshes.new(name); me.from_pydata([P(*v) for v in V],[],F); return obj(me,mat('grass',0x7d9a34,.6),name)
# *_l: the same clump with straight blades, for everything more than a few metres away
O=[tussock('turf',41,46,.95,2,.0125),tussock('turf_l',41,46,.95,1,.0145),tussock('meadow',8,24,.30,2,.024,2,3),tussock('meadow_l',8,18,.30,1,.032),tussock('verge',31,13,.30,2,.022,1),tussock('verge_l',33,12,.34,1,.030)]
# ---------- boulders: a block split along random joints, weathered edges, pitted faces; unit size, about a third sits in the ground
def boulder(name,seed,flat,cuts,tris):
    r=random.Random(seed); bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=5,radius=1.)
    for v in bm.verts: v.co*=1.25
    for i in range(cuts):
        n=Vector((r.gauss(0,1),r.gauss(0,1),r.gauss(0,.8))).normalized(); d=r.uniform(.62,.95)
        for v in bm.verts:
            e=v.co.dot(n)-d
            if e>0: v.co-=n*e*(.93 if e<.5 else .97)
    o3=Vector((seed*7.1,seed*3.3,1.7))
    for _ in range(3): bmesh.ops.smooth_vert(bm,verts=bm.verts,factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
    bm.normal_update(); D=[]
    for v in bm.verts:
        c=v.co; a=noise.fractal(c*1.3+o3,.9,2.,4)*.085; b=noise.fractal(c*4.2+o3,1.,2.1,4)*.030; q=noise.voronoi(c*2.3+o3)[0]; crack=-max(0.,.07-(q[1]-q[0]))*.9; lay=math.sin((c.z+c.x*.2)*17+noise.noise(c*2+o3)*3)*.007; D.append(v.normal*(a+b+crack+lay))
    for v,d in zip(bm.verts,D): v.co+=d
    for v in bm.verts: v.co.z*=flat
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o=obj(me,mat('rock',0x8d897f,.9),name)
    m=o.modifiers.new('d','DECIMATE'); m.ratio=tris/len(me.polygons); o=apply(o); o.name=name
    m=o.data; m.calc_loop_triangles(); V=np.array([v.co[:] for v in m.vertices]); V-= [(V[:,0].max()+V[:,0].min())/2,(V[:,1].max()+V[:,1].min())/2,0]; V/=max(np.ptp(V[:,0]),np.ptp(V[:,1]))/2
    T=[t.vertices[:] for t in m.loop_triangles]; N=np.zeros_like(V)
    for a,b,c in T:
        n=np.cross(V[b]-V[a],V[c]-V[a]); n/=max(1e-9,np.linalg.norm(n))**.5
        for k in(a,b,c): N[k]+=n
    N/=np.linalg.norm(N,axis=1)[:,None]
    # hollows and the foot of the block are darker
    from mathutils.bvhtree import BVHTree
    bv=BVHTree.FromPolygons([Vector(v) for v in V],T); rr=random.Random(1); A=[]
    dirs=[Vector((rr.gauss(0,1),rr.gauss(0,1),rr.gauss(0,1))).normalized() for _ in range(64)]
    for v,n in zip(V,N):
        n=Vector(n); h=c=0
        for d in dirs:
            if d.dot(n)<.1: continue
            c+=1; h+= bv.ray_cast(Vector(v)+n*.01,d,1.)[0] is not None or (d.z<0 and (v[2]+.18)/-d.z<.6)
        A.append(round(1-h/max(1,c)*.85,2))
    res[name]=dict(p=[round(float(x),4) for v in V for x in(v[0],v[2],-v[1])],n=[round(float(x),3) for v in N for x in(v[0],v[2],-v[1])],b=A,i=[int(x) for t in T for x in t]); print(name,'tris',len(T),'height',round(float(np.ptp(V[:,2])),2)); return o
R=[boulder('rock0',2,.60,9,400),boulder('rock1',5,.50,12,400),boulder('rock2',11,.62,8,400),boulder('rock3',17,.42,14,400),boulder('rock4',23,.56,16,400)]
json.dump(res,open(out,'w'),separators=(',',':'))
if shot:
    for i,o in enumerate(O): o.location=(i*1.6-4,-1.6,0)
    for i,o in enumerate(R):
        o.location=(i*2.3-4.6,1.6,.3)
    render(shot,Vector((0,-9,3.6)),Vector((0,.4,.3)),1300,620,52,24)
