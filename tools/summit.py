"""The buildings on First at true scale. usage: summit.py RAW out.glb [preview_prefix]
Roofs and walls are the surveyed polygons of swissBUILDINGS3D 3.0; terrace, loop landing and umbrellas follow the 10 cm aerial photo;
cladding, windows and lettering follow photos of the Bergrestaurant (the gondola hall's cladding is an assumption). Ground heights: swissALTI3D 0.5 m."""
import sys,os,pickle,math,numpy as np,tifffile,tempfile
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy;from bl import *
from PIL import Image
RAW,OUT=sys.argv[1:3];O=np.array([75.,2165.,-1785.]);reset();rng=np.random.default_rng(5)
G=np.concatenate([tifffile.imread(f'{RAW}/dtm05/2647_{n}.tif') for n in(1168,1167)],0).astype(float)
gnd=lambda x,z:float(G[int((3000+z)/.5),int(x/.5)])-O[1]           # world x,z -> height in model space
B=[[(t,np.c_[a[:-1,0]-2647000,a[:-1,2],1166000-a[:-1,1]]-O) for t,a in ps] for ps,_ in pickle.load(open(RAW+'/summit.pkl','rb')).values()]
F=2170.5-O[1] # restaurant floor and terrace
# ---------- small tiling textures
def tex(n,a):
    p=os.path.join(tempfile.gettempdir(),n+'.jpg');Image.fromarray(np.clip(a*255,0,255).astype(np.uint8)).save(p,quality=88);return p
def noise(h,w,sy,sx):
    from scipy.ndimage import gaussian_filter as g
    a=g(rng.normal(size=(h,w)),(sy,sx),mode='wrap');return a/a.std()
N=512;yy,xx=np.mgrid[0:N,0:N]/N
def timber(c0,c1,rows=14):
    r=(yy*rows).astype(int);t=(yy*rows)%1;tone=rng.uniform(-.5,.5,rows)[r]+noise(N,N,1.2,40)*.22+noise(N,N,14,30)*.18
    a=np.array(c0)[None,None]*(1-np.clip(tone+.5,0,1)[...,None])+np.array(c1)[None,None]*np.clip(tone+.5,0,1)[...,None]
    gap=np.clip(np.minimum(t,1-t)/.07,.25,1);gap*=1-.18*(t>.8);return a*gap[...,None]
def stone():
    rows=9;a=np.zeros((N,N,3));r=(yy*rows).astype(int)
    for i in range(rows):
        m=r==i;cuts=np.sort(rng.choice(np.arange(8),4,replace=False))/8+rng.uniform(0,.1);k=np.searchsorted(cuts,xx[m]);base=rng.uniform(.42,.66,6)[k%5];d=np.min(np.abs((xx[m][:,None]-cuts+.5)%1-.5),1);t=(yy[m]*rows)%1
        e=np.clip(np.minimum(d*N/5,np.minimum(t,1-t)*N/rows/4),.35,1);a[m]=(base*e)[:,None]*np.array([1,.965,.90])
    return a*(1+.09*noise(N,N,2,2))[...,None]
def slate():
    rows=16;cols=10;r=(yy*rows).astype(int);x=xx*cols+(r%2)*.5;c=x.astype(int)%cols;t=(yy*rows)%1;q=x%1;v=rng.uniform(.86,1.1,(rows,cols))[r,c]*np.clip((1-t)*8,.6,1)*np.clip(np.minimum(q,1-q)*14,.72,1)
    return (v*(1+.05*noise(N,N,5,5)))[...,None]*np.array([.47,.475,.47])
def pavers():
    rows=20;r=(yy*rows).astype(int);x=xx*10+(r%2)*.5+.06*np.sin(yy*rows*2*np.pi);q=x%1;t=(yy*rows)%1;c=x.astype(int)%10;v=rng.uniform(.88,1.08,(rows,10))[r,c]*np.clip(np.minimum(np.minimum(q,1-q)*16,np.minimum(t,1-t)*9),.62,1);return v[...,None]*np.array([.60,.585,.55])
def sheet():
    q=(xx*5)%1;return (np.clip(np.minimum(q,1-q)*22,.55,1)*(1+.04*noise(N,N,30,3)))[...,None]*np.array([.36,.375,.39])
def tmat(n,a,rough,scale):
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;b=t.nodes['Principled BSDF'];i=t.nodes.new('ShaderNodeTexImage');i.image=bpy.data.images.load(tex(n,a));t.links.new(i.outputs[0],b.inputs['Base Color']);b.inputs['Roughness'].default_value=rough;m['s']=scale;return m
WOOD=tmat('timber',timber((.29,.155,.075),(.47,.28,.145)),.85,2.1);BARN=tmat('barnwood',timber((.30,.23,.17),(.45,.36,.27),11),.9,2.2);STONE=tmat('stonewall',stone(),.95,2.4);ROOF=tmat('slate',slate(),.8,3.2);PAVE=tmat('pavers',pavers(),.95,2.4);SHEET=tmat('sheet',sheet(),.6,3.)
CONC=mat('concrete',0xb3b1a9,.95);BEAM=mat('beam',0x5a3a22,.8);FRAME=mat('winframe',0x8a5a34,.7);PANE=mat('pane',0x2c3740,.08,.75);WHITE=mat('white',0xf2f0ea,.8);STEEL=mat('steel',0x59646e,.5,.5);BLUE=mat('blue',0x2f5f9e,.5,.2);ORANGE=mat('orange',0xc9693a,.7);TURF=mat('turf',0x54702c,1.);RED=mat('red',0xd4121f,.7);DARK=mat('dark',0x2b2d30,.8);TABLE=mat('table',0xa8703f,.6);PLASTER=mat('plaster',0xd9d5ca,.9);GRAVEL=mat('roofgravel',0x7d766a,1.)
CANVAS=mat('canvas',0xf2f0ea,.9);CANVAS.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value=(1,.97,.9,1);CANVAS.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=.22 # sunlit cloth glows from below
# ---------- mesh collector: one mesh per material
C={}
def face(m,pts,uv=None):
    c=C.setdefault(m.name,(m,[],[],[]));k=len(c[1]);c[1].extend(tuple(P(*p)) for p in pts);c[2].append(list(range(k,k+len(pts))))
    if uv is None:
        n=np.cross(np.subtract(pts[1],pts[0]),np.subtract(pts[2],pts[0]));uv=[(p[0],p[2]) if abs(n[1])>max(abs(n[0]),abs(n[2])) else ((p[2],p[1]) if abs(n[0])>abs(n[2]) else (p[0],p[1])) for p in pts]
    s=m.get('s',1);c[3].extend((u/s,v/s) for u,v in uv)
Y=np.array([0,1.,0])
def blk(m,c,u,su,sy,sn,v=None,skip=''):
    """box centred at c; u = horizontal unit axis (length su), sy height, sn thickness; v overrides the up axis"""
    c=np.asarray(c,float);u=np.asarray(u,float);u=u/np.linalg.norm(u);v=Y if v is None else np.asarray(v,float)/np.linalg.norm(v);n=np.cross(u,v);a,b,d=u*su/2,v*sy/2,n*sn/2
    for s,(p,q,r),(l,h) in(((1),(a,b,d),(su,sy)),((-1),(a,b,d),(su,sy)),(1,(b,d,a),(sy,sn)),(-1,(b,d,a),(sy,sn)),(1,(d,a,b),(sn,su)),(-1,(d,a,b),(sn,su))):
        e=c+r*s;o=[e-p-q,e+p-q,e+p+q,e-p+q];w=[(0,0),(l,0),(l,h),(0,h)]
        if s<0:o=o[::-1];w=w[::-1]
        face(m,o,w)
def beam(m,a,b,w,h=None):
    a=np.asarray(a,float);b=np.asarray(b,float);d=b-a;L=np.linalg.norm(d);d/=L
    s=np.cross(d,Y) if abs(d[1])<.95 else np.array([1.,0,0]);v=np.cross(s,d);blk(m,(a+b)/2,d,L,h or w,w,v)
W_=lambda x,z,y=0.:np.array([x-O[0],y,z-O[2]]) # world plan position -> model
def poly_top(m,P2,y,th=0,side=None,down=None):
    """horizontal polygon (world x,z), optionally with a skirt down to a height"""
    from mathutils.geometry import tessellate_polygon
    V=[W_(x,z,y) for x,z in P2];area=sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(P2,P2[1:]+P2[:1]))
    for t in tessellate_polygon([[Vector((v[0],v[2],0)) for v in V]]):
        q=[V[i] for i in t];n=np.cross(q[1]-q[0],q[2]-q[0]);face(m,q if n[1]>0 else q[::-1])
    if side is not None:
        d=0
        for a,b in zip(V,V[1:]+V[:1]):
            L=np.linalg.norm(b-a);lo=np.array([0,down-y,0]);q=[a,b,b+lo,a+lo];w=[(d,0),(d+L,0),(d+L,down-y),(d,down-y)]
            if area<0: q=q[::-1];w=w[::-1]
            face(side,q,w);d+=L
def rail(pts,y,gaps=(),m=STEEL,glass=False):
    """steel balustrade with upright bars; gaps = [(x,z,half width)] in world coordinates"""
    for (x0,z0),(x1,z1) in zip(pts,pts[1:]):
        L=math.hypot(x1-x0,z1-z0);u=np.array([(x1-x0)/L,0,(z1-z0)/L]);n=max(1,round(L/1.6));ok=lambda t:all(math.hypot(x0+(x1-x0)*t-gx,z0+(z1-z0)*t-gz)>w for gx,gz,w in gaps);q=lambda t,h=0:W_(x0+(x1-x0)*t,z0+(z1-z0)*t,y+h)
        for i in range(n+1):
            if ok(i/n): blk(m,q(i/n,.52),u,.05,1.06,.05)
        k=max(2,round(L/.14))
        for i in range(k):
            t=(i+.5)/k
            if not ok(t):continue
            blk(m,q(t,1.07),u,L/k,.045,.06);blk(m,q(t,.1),u,L/k,.03,.03)
            if i%1==0: blk(m,q(t,.58),u,.014,.94,.014)
# ---------- surveyed walls: grouped by plane, split by height, windows only where wall is free above ground
def clip(p,i,v,keep): # half-plane clip of (u,y) polygon
    out=[]
    for a,b in zip(p,p[1:]+p[:1]):
        ia,ib=(a[i]-v)*keep>=0,(b[i]-v)*keep>=0
        if ia: out.append(a)
        if ia!=ib: t=(v-a[i])/(b[i]-a[i]);out.append((a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t))
    return out if len(out)>2 else []
def intri(p,q):
    s=[(b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0]) for a,b in zip(p,p[1:]+p[:1])];return all(v>=-1e-6 for v in s) or all(v<=1e-6 for v in s)
class Wall:
    def __init__(w,n,tris):
        w.n=np.array([n[0],0,n[2]]);w.n/=np.linalg.norm(w.n);w.u=np.array([w.n[2],0,-w.n[0]]);w.o=tris[0][0]*[1,0,1];w.o=w.n*(w.o@w.n)
        w.t=[[(float(p@w.u),float(p[1])) for p in t] for t in tris];a=np.array([p for t in w.t for p in t]);w.u0,w.y0=a.min(0);w.u1,w.y1=a.max(0);w.c=w.at((w.u0+w.u1)/2,(w.y0+w.y1)/2)
    def at(w,u,y,d=0): return w.o+w.u*u+Y*y+w.n*d
    def has(w,u,y): return any(intri(t,(u,y)) for t in w.t)
    def full(w,a,b,c,d): return all(w.has(u,y) for u in np.linspace(a,b,4) for y in np.linspace(c,d,4))
    def ground(w,u): p=w.at(u,0,1.2)+O;return gnd(p[0],p[2])
    def draw(w,bands,holes=()):
        """bands: [(top, material)] from the bottom up"""
        for t in w.t:
            lo=-99
            for hi,m in bands:
                p=clip(clip(t,1,lo,1),1,hi,-1) if t else [];lo=hi
                if not p: continue
                P_=[p]
                for a,b,c,d in holes:
                    N_=[]
                    for q in P_:
                        N_+=[clip(q,0,a,-1),clip(q,0,b,1)];mid=clip(clip(q,0,a,1),0,b,-1) if q else []
                        if mid: N_+=[clip(mid,1,c,-1),clip(mid,1,d,1)]
                    P_=[q for q in N_ if q]
                for q in P_: face(m,[w.at(*v) for v in q],q)
    def win(w,a,b,c,d,bars=1,cross=0,fr=.09,m=FRAME,shut=None):
        u=w.u;cu,cy=(a+b)/2,(c+d)/2;blk(PANE,w.at(cu,cy,.03),u,b-a,d-c,.03)
        for y in(c,d): blk(m,w.at(cu,y,.06),u,b-a+fr,fr,.13)
        for x in[a,b]+[a+(b-a)*(i+1)/(bars+1) for i in range(bars)]: blk(m,w.at(x,cy,.06),u,fr*(1 if x in(a,b) else .7),d-c,.11)
        for i in range(cross): blk(m,w.at(cu,c+(d-c)*(i+1)/(cross+1),.055),u,b-a,fr*.6,.09)
        if shut:
            for x in(a-.32,b+.32): blk(shut,w.at(x,cy,.05),u,.46,d-c+.08,.05)
def walls(b):
    g={}
    for t,p in b:
        if not t.startswith('Wall'): continue
        n=np.cross(p[1]-p[0],p[2]-p[0]);l=np.linalg.norm(n)
        if l<1e-4: continue
        n/=l;k=(round(math.atan2(n[2],n[0])/math.radians(4)),round(float(n@p[0])/.5));g.setdefault(k,[n,[]])[1].append(p)
    return [Wall(n,t) for n,t in g.values()]
foot=lambda b:[p for t,p in b if t.startswith('Ground')]
def inside(b,q): return any(intri([(v[0],v[2]) for v in p],(q[0],q[2])) for p in foot(b))
def roofs(b,m,th=.3,fascia=BEAM,flat=None,under=WOOD):
    """each roof plane becomes a slab with a fascia board along its free edges"""
    T=[p if np.cross(p[1]-p[0],p[2]-p[0])[1]>0 else p[::-1] for t,p in b if t.startswith('Roof')];E={};key=lambda v:tuple(np.round(v*20).astype(int))
    for p in T:
        n=np.cross(p[1]-p[0],p[2]-p[0]);n/=np.linalg.norm(n)
        if n[1]<.05: continue
        mm=flat(p) if flat and n[1]>.995 else m;h=np.array([n[0],0,n[2]]);l=np.linalg.norm(h);dn=h/l if l>.03 else np.array([0,0,1.]);ac=np.array([dn[2],0,-dn[0]])
        face(mm,list(p),[(float(v@ac),-float(v@dn)/max(.3,n[1])) for v in p]);face(under,[v-Y*th for v in p[::-1]])
        for a,c in zip(p,np.roll(p,-1,0)):
            e=(key(a),key(c));E[e]=(a,c,mm if mm is TURF else fascia) # the meadow runs on over the edge of the roof that carries it
    for (i,j),(a,c,edge) in E.items():
        if (j,i) in E or np.linalg.norm(a-c)<.05: continue
        face(edge,[a,a-Y*th,c-Y*th,c])
def lettering(s,size,w,u,y,m=WHITE,d=.12):
    o=text(s,size,0,0,0,m);o.data.transform(Matrix.Identity(4)) # text lies in the game x/y plane facing +z
    R=np.array([w.u,Y,w.n]);ctr=w.at(u,y,d)
    for v in o.data.vertices:
        g=np.array([v.co.x,v.co.z,-v.co.y]);q=g@R+ctr;v.co=P(*q)
    if sum(p.normal@Vector(P(*w.n)) for p in o.data.polygons)<0: o.data.flip_normals()
    EXTRA.append(o)
hd=np.array([60.1,0,10.3]);hd/=np.linalg.norm(hd);hs=np.array([-hd[2],0,hd[0]]);hc=W_(84.9,-1810.1);DOORS=[]
EXTRA=[];size=lambda b:np.concatenate([p for _,p in b]);rep=[]
main=max(B,key=len)
# ---------- 1. Bergrestaurant First + connecting gallery + gondola hall (one surveyed complex)
roof_hall=[(t,p) for t,p in main if t.startswith('Roof') and p[:,2].mean()+O[2]<-1797.3 and np.ptp(p[:,1])>.02 or (t.startswith('Roof') and p[:,1].min()+O[1]>2172.4 and p[:,2].mean()+O[2]<-1797.3)]
ids={id(p) for _,p in roof_hall};roof_rest=[(t,p) for t,p in main if t.startswith('Roof') and id(p) not in ids]
roofs(roof_hall,SHEET,.35,DARK);turf=lambda p:TURF if p[:,1].mean()+O[1]>2171.9 and p[:,2].mean()+O[2]<-1788.5 else GRAVEL
roofs(roof_rest,ROOF,.32,BEAM,turf)
for w in walls(main):
    x,z=w.c[0]+O[0],w.c[2]+O[2];L=w.u1-w.u0
    if L<.1: continue
    hall=x>75.5 and z<-1797.2 and w.y1+O[1]>2172.5;gal=not hall and z<-1788.5 and x<80.5 and w.y1+O[1]<2172.3
    if gal: w.draw([(99,CONC)]);continue
    if hall:
        east=w.n[0]>.9 and x>90 and L>12;holes=[]
        if east:
            uo=lambda x_,z_:float((W_(x_,z_))@w.u);c=uo(95.6,-1808.2);holes=[(c-6.0,c+6.0,2165.6-O[1],2173.15-O[1])]
        front=L>10 and w.n[2]<-.8
        if front:
            g=2166.05-O[1];bay=[(w.u0+1.1+i*(L-2.2)/6+.12,w.u0+1.1+(i+1)*(L-2.2)/6-.12) for i in range(6)];eo=lambda u:float((w.at(u,0)-hc)@hd)
            holes=[(q[0],q[1],g+.05,g+2.75) for q in bay if eo(sum(q)/2)>.6]
        w.draw([(2169.4-O[1],CONC),(99,BARN)],holes)
        if east:
            a,b,c_,d=holes[0]
            for u in(a,b): blk(BLUE,w.at(u,(c_+d)/2,.05),w.u,.3,d-c_,.4)
            blk(BLUE,w.at((a+b)/2,d,.05),w.u,b-a+.3,.35,.4);lettering('FIRST  2168 m',1.05,w,(a+b)/2,d+1.75)
        elif L>10 and w.n[2]<-.8: # plaza side: entrance
            m_=(w.u0+w.u1)/2;g=2166.05-O[1]
            for q in bay:
                e_=eo(sum(q)/2)
                if e_<1.2 or e_>5.4: w.win(*q,g+.05,g+2.75,1,1,.1,STEEL);continue
                DOORS.append(e_)
                for u in q: blk(STEEL,w.at(u,g+1.4,.03),w.u,.1,2.7,.16)
                blk(STEEL,w.at(sum(q)/2,g+2.75,.03),w.u,q[1]-q[0]+.1,.12,.2)
            for d_ in(-1,1): # the two leaves, slid aside in front of the bays next to them
                c_=max(DOORS)+1.86 if d_>0 else min(DOORS)-1.86;u=min(np.linspace(w.u0,w.u1,400),key=lambda u:abs(eo(u)-c_));u=float(np.clip(u,w.u0+.9,w.u1-.9));w_=w.o;w.o=w.o+w.n*.12;w.win(u-.84,u+.84,g+.05,g+2.6,1,0,.07,STEEL);w.o=w_
            blk(DARK,w.at(m_,g+3.15,.9),w.u,L-1.6,.16,1.9);lettering('FIRSTBAHN',.95,w,m_,g+4.6)
            n_=int(L/2.4)
            for i in range(n_):
                a=w.u0+(i+.5)*L/n_-.7
                if w.full(a,a+1.4,2171.4-O[1],2172.4-O[1]): w.win(a,a+1.4,2171.4-O[1],2172.4-O[1],1)
        elif L>10:
            n_=int(L/2.6)
            for i in range(n_):
                a=w.u0+(i+.5)*L/n_-.75;c_=2170.3-O[1]
                if w.full(a,a+1.5,c_,c_+1.3) and not inside(main,w.at(a+.7,0,.7)): w.win(a,a+1.5,c_,c_+1.3,1)
        continue
    south=w.n[2]>.5 and w.n[0]>.2 and z>-1768 # terrace fronts, facing the Eiger
    if south and L>2: w.o=w.o-w.n*1.25 # the survey drops walls from the eaves; on the photo the gable stands back under a deep roof
    w.draw([(F-.05,STONE),(99,WOOD)])
    # corner posts and floor band
    if L>2:
        for u in(w.u0+.1,w.u1-.1):
            top=max([y for y in np.arange(F,w.y1,.1) if w.has(u,y)],default=F)
            if top>F+1 and not inside(main,w.at(u,0,.5)): blk(BEAM,w.at(u,(F+top)/2,.05),w.u,.24,top-F,.2)
        if not inside(main,w.at((w.u0+w.u1)/2,0,.5)): blk(BEAM,w.at((w.u0+w.u1)/2,F-.02,.04),w.u,L,.22,.14)
    step=2.9 if south else 3.0;n_=max(1,int((L-.5)/step))
    for i in range(n_):
        a=w.u0+(i+.5)*L/n_;half=(L/n_-.42)/2 if south else .72
        if inside(main,w.at(a,0,2.0 if south else .6)): continue
        if south:
            if w.full(a-half,a+half,F+.1,F+2.0): w.win(a-half,a+half,F+.12,F+2.05,2,0,.1)
            if w.full(a-half,a+half,F+3.0,F+3.9) : w.win(a-half*.8,a+half*.8,F+3.05,F+3.95,1)
        else:
            top=F+2.05 if w.full(a-half,a+half,F+.9,F+2.05) else None
            if top and w.ground(a)<F+.6: w.win(a-half,a+half,F+.9,top,1,0,.09)
            elif w.full(a-.55,a+.55,F+3.1,F+4.1): w.win(a-.55,a+.55,F+3.1,F+4.1,1)
        y=2168.6-O[1]
        if w.ground(a)<y-.5 and w.full(a-.6,a+.6,y,y+1.0) and not(south): w.win(a-.6,a+.6,y,y+1.0,1,0,.08,WHITE)
        if south and i: # posts between the bays run up to the roof, as on the photo
            u=w.u0+i*L/n_;top=max([y for y in np.arange(F,w.y1,.1) if w.has(u,y)],default=F)
            if top>F+1: blk(BEAM,w.at(u,(F+top)/2,.09),w.u,.24,top-F,.2)
    if south: rep.append((round(L,1),round(w.y1-F,1),round(x),round(z)));w.kind='s'
    if south and L>12 and w.y1-F>5:
        u=max(np.arange(w.u0+1,w.u1-1,.25),key=lambda u:sum(w.has(u,y) for y in np.arange(F,w.y1,.1)));lettering('Bergrestaurant First',1.15,w,u,F+2.55);SIGN=w
        for k in range(-2,3): # brackets under the gable
            uu=u+k*2.9;top=max([y for y in np.arange(F,w.y1,.1) if w.has(uu,y)],default=0)
            if top>F+2.2: beam(BEAM,w.at(uu,top-1.15,.05),w.at(uu,top-.42,1.1),.16,.2)
# ---------- the hall inside, laid out like the valley station: the cabins roll round the wheel along a platform; four steps lead down to the doors
PF,LF_,RY,LN=2167.32-O[1],2166.6-O[1],2171.67-O[1],2.7 # platform (level with the floor of a cabin), hall floor, rope (web/js/build.js), half the gauge
R3=lambda e,k,y:hc+hd*e+hs*k+Y*y
HX=[np.array(q) for q in((-7.75,-6.35),(-7.75,8.1),(-6.45,8.1),(-6.45,10.6),(9.2,10.5),(8.95,-9.55),(-6.45,-9.35),(-6.45,-6.35))]
YEL=mat('hyellow',0xe6c23a,.55);MAT_=mat('hrubber',0x1c1d1f,.95);FLOOR=mat('hfloor',0x6a6962,.95);GAL=mat('galv',0x8b9496,.5,.55);WHEEL=mat('hwheel',0xb5651f,.6);PANEL=tmat('hpanel',timber((.55,.42,.28),(.68,.54,.38),10),.85,2.6);STEP=mat('hstep',0x9a988f,.95)
LAMP=mat('hlamp',0xffffff,.5);b_=LAMP.node_tree.nodes['Principled BSDF'];b_.inputs['Emission Color'].default_value=(1,.97,.9,1);b_.inputs['Emission Strength'].default_value=2.2
def wall_at(p,n):
    b=20.
    for u,v in zip(HX,HX[1:]+HX[:1]):
        A_=np.array([n,u-v]).T
        if abs(np.linalg.det(A_))<1e-6: continue
        t,q=np.linalg.solve(A_,u-p)
        if t>0 and -.001<=q<=1.001: b=min(b,t)
    return b
up=lambda m,q:face(m,q if np.cross(np.subtract(q[1],q[0]),np.subtract(q[2],q[0]))[1]>0 else q[::-1])
def both(m,q): face(m,q);face(m,q[::-1])
from mathutils.geometry import tessellate_polygon
for t in tessellate_polygon([[Vector((*q,0)) for q in HX]]): up(FLOOR,[R3(*HX[i],LF_) for i in t])
RO,RI,AE,NW=LN+1.16,LN-1.06,12.9,2.5 # edge of the platform, of the island, end of both; width on the side where one gets off
E0,E1=0.,sorted(DOORS)[0]-1.0
def edge(r,k=16): return [((a,-r),(0,-1)) for a in np.linspace(AE,0,k)]+[((-r*math.sin(t),-r*math.cos(t)),(-math.sin(t),-math.cos(t))) for t in np.linspace(0,math.pi,25)[1:-1]]+[((a,r),(0,1)) for a in np.linspace(0,AE,k)]
q=edge(RO)
for (p0,n0),(p1,n1) in zip(q,q[1:]):
    f=lambda p,n,d,y:R3(p[0]+n[0]*d,p[1]+n[1]*d,y);w=[wall_at(np.array(p),np.array(n)) if p[0]<8.9 else 1.9 for p,n in((p0,n0),(p1,n1))]
    if p0[1]<0 and p0[0]>=0 and p1[0]>=0: w=[NW if p[0]<8.9 else 1.9 for p in(p0,p1)];w=[max(w)]*2 if max(p0[0],p1[0])<9.6 else [1.9]*2;both(CONC,[f(p0,n0,w[0],LF_-.7),f(p1,n1,w[1],LF_-.7),f(p1,n1,w[1],PF),f(p0,n0,w[0],PF)])
    a,b=min(1.7,w[0]-.2),min(1.7,w[1]-.2) # strips side by side, not on top of each other: positions are stored to about 6 mm
    for m,u,v in((YEL,(0,0),(.17,.17)),(MAT_,(.17,.17),(a,b)),(FLOOR,(a,b),w)): up(m,[f(p0,n0,u[0],PF),f(p1,n1,u[1],PF),f(p1,n1,v[1],PF),f(p0,n0,v[0],PF)])
    both(CONC,[f(p0,n0,0,LF_-.7),f(p1,n1,0,LF_-.7),f(p1,n1,0,PF),f(p0,n0,0,PF)])
both(CONC,[R3(0,-RO,LF_),R3(0,-9.5,LF_),R3(0,-9.5,PF),R3(0,-RO,PF)])
for s_ in(-1,1): both(CONC,[R3(AE,s_*RO,LF_-.7),R3(AE,s_*(RO+1.9),LF_-.7),R3(AE,s_*(RO+1.9),PF),R3(AE,s_*RO,PF)])
q=edge(RI,8);AI=8.8
q=[((min(p[0],AI),p[1]),n) for p,n in q]
for (p0,n0),(p1,n1) in zip(q,q[1:]):
    if p0==p1: continue
    a,b=R3(*p0,PF),R3(*p1,PF)
    up(FLOOR,[a,b,R3(max(p1[0],0),0,PF),R3(max(p0[0],0),0,PF)] if p0[0]!=p1[0] and max(p0[0],p1[0])>0 else [a,b,R3(0,0,PF)])
    both(CONC,[R3(*p0,LF_),R3(*p1,LF_),b,a])
both(CONC,[R3(AI,-RI,LF_),R3(AI,RI,LF_),R3(AI,RI,PF),R3(AI,-RI,PF)])
# steps down to the doors, as wide as both of them; railings elsewhere
S0,S1=min(DOORS)-1.,max(DOORS)+1.
for i in range(3): blk(STEP,R3((S0+S1)/2,-RO-NW-.15-i*.3,LF_+.27-i*.09),hd,S1-S0,.54-i*.18,.3)
def handrail(P_,m=STEEL):
    for a,b in zip(P_,P_[1:]):
        L=np.linalg.norm(np.subtract(b,a));n=max(1,round(L/1.3))
        for h in(.5,1.02): beam(m,np.add(a,Y*h),np.add(b,Y*h),.045)
        for i in range(n+1): c=np.array(a)+(np.array(b)-a)*i/n;blk(m,c+Y*.51,hd,.045,1.02,.045)
k_=-RO-NW+.06
handrail([R3(.06,-9.3,PF),R3(.06,k_,PF),R3(S0,k_,PF)]);handrail([R3(S1,k_,PF),R3(12.8,k_,PF)] if S1<8 else [])
for e_ in(S0,S1): handrail([R3(e_,k_,PF),R3(e_,k_-.95,LF_)])
# the west side of the hall is dug into the slope: panelled walls
for a,b in zip(HX,HX[1:]+HX[:1]):
    if max(a[0],b[0])>-6: continue
    both(PANEL,[R3(*a,LF_),R3(*b,LF_),R3(*b,2172.6-O[1]),R3(*a,2172.6-O[1])])
# rails, tyres and beams that carry the cabins
loop=lambda r,y,m=11,e=9.4:[R3(e,-r,y),R3(0.,-r,y)]+[R3(-r*math.sin(t),-r*math.cos(t),y) for t in np.linspace(0,math.pi,m)[1:-1]]+[R3(0.,r,y),R3(e,r,y)]
for r in(LN+.55,LN-.55):
    q=loop(r,RY+.62)
    for a,b in zip(q,q[1:]): beam(BLUE,a,b,.2,.3)
for s_ in(-1,1):
    for i in range(12): c=R3(.5+i*.78,s_*(LN+.28),RY+.40);EXTRA.append(lathe([(-.06,0),(-.06,.15),(-.035,.17),(.035,.17),(.06,.15),(.06,0)],MAT_,*c,14))
for e_ in(-3.4,1.6,6.6):
    beam(BLUE,R3(e_,-6.2,RY+1.2),R3(e_,6.2,RY+1.2),.24,.36)
    for k in(-LN-.55,LN+.55,-LN+.55,LN-.55): beam(BLUE,R3(e_,k,RY+.7),R3(e_,k,RY+1.1),.12)
for e_ in(-3.4,8.2):
    for k in(-6.05,6.05): beam(BLUE,R3(e_,k,PF),R3(e_,k,RY+1.1),.34)
beam(BLUE,R3(8.2,-6.2,RY+1.2),R3(8.2,6.2,RY+1.2),.24,.36);beam(BLUE,R3(-3.6,0,RY+1.2),R3(8.4,0,RY+1.2),.3,.36);blk(GAL,R3(0,0,RY+.85),hd,1.1,.5,1.1)
beam(BLUE,R3(9.2,-4.5,2172.9-O[1]),R3(10.4,-4.5,2172.9-O[1]),.3,.35);beam(BLUE,R3(9.2,4.5,2172.9-O[1]),R3(10.4,4.5,2172.9-O[1]),.3,.35)
for e_ in(-1,4.2):
    for k in(-5.4,0,5.4): beam(LAMP,R3(e_-1.2,k,RY+1.0),R3(e_+1.2,k,RY+1.0),.14,.06)
beam(LAMP,R3(1.,-8.3,2170.6-O[1]),R3(6.,-8.3,2170.6-O[1]),.14,.06)
# the way out: a sign over the doors, one hanging over the platform
import types
def board(c,n,L,H,s1,m=mat('signblue',0x12408a,.5),size=.34):
    n=n/np.linalg.norm(n);w=types.SimpleNamespace(u=np.array([n[2],0,-n[0]]),n=n);w.at=lambda u,y,d=0:c+w.u*u+Y*y+n*d;blk(m,c,w.u,L,H,.07);lettering(s1,size,w,0,0,WHITE,.045)
de=(S0+S1)/2
board(R3(de,-9.42,2169.35-O[1]),hs,3.0,.52,'Ausgang  Exit');board(R3(de,-RO-1.2,2170.35-O[1]),hs,2.9,.5,'Ausgang  Exit');board(R3(de,-RO-1.28,2170.35-O[1]),-hs,2.9,.5,'Firstbahn  Grindelwald',size=.27);board(R3(-6.9,0,2170.6-O[1]),hd,5.2,.95,'FIRST  2168 m',size=.6)
for e_ in(-1.2,1.2): beam(STEEL,R3(de+e_,-RO-1.2,2170.6-O[1]),R3(de+e_,-RO-1.2,RY+1.3),.03)
blk(STEP,R3(de,-10.15,2166.32-O[1]-.3),hd,S1-S0+.4,.6,1.9);blk(STEP,R3(de,-9.72,2166.47-O[1]-.3),hd,S1-S0,.6,1.06) # doorstep on the plaza
print('DOORS',[round(d,2) for d in DOORS],'steps',round(S0,2),round(S1,2))
# launch frame in front of the opening: blue steel with orange catwalks
for s in(-1,1):
    beam(BLUE,hc+hd*10.4+hs*s*4.5+Y*(2172.9-O[1]),hc+hd*19.6+hs*s*4.5+Y*(2172.9-O[1]),.3,.35);blk(ORANGE,hc+hd*14.2+hs*s*3.35+Y*(2173.1-O[1]),hd,7.2,.08,.9)
    for d in(14.2,19.2):
        q=hc+hd*d+hs*s*4.5;g=gnd(q[0]+O[0],q[2]+O[2])-.5;blk(BLUE,q+Y*((g+2172.8-O[1])/2),hd,.32,2172.8-O[1]-g,.32)
    for d in(10.7,13.,15.4,17.7): blk(STEEL,hc+hd*d+hs*s*3.85+Y*(2173.62-O[1]),hd,.05,1.08,.05)
    for h in(.55,1.05): beam(STEEL,hc+hd*10.6+hs*s*3.85+Y*(2173.1+h-O[1]),hc+hd*17.8+hs*s*3.85+Y*(2173.1+h-O[1]),.04)
for d in(14.2,19.2): beam(BLUE,hc+hd*d-hs*4.5+Y*(2173.0-O[1]),hc+hd*d+hs*4.5+Y*(2173.0-O[1]),.3,.35)
# ---------- 2. sun terrace with the landing of the cliff walk loop
TER=[(49.0,-1766.6),(54.6,-1757.),(57.2,-1751.8),(59.3,-1747.),(65.,-1737.2),(70.2,-1736.),(73.8,-1738.),(78.4,-1741.6),(84.,-1745.2),(91.2,-1749.8),(85.2,-1760.5)]
poly_top(PAVE,TER+[(74.,-1765.),(56.,-1764.),(51.5,-1768.2)],F,0,STONE,2164.8-O[1])
rail(TER,F+.02,[(57.4,-1751.45,1.1),(85.9,-1759.2,1.15)],mat('railblue',0x3b4650,.5,.4))
for a,b in zip(TER,TER[1:]):
    A,B_=W_(*a,F+.02),W_(*b,F+.02);d=(B_-A)/np.linalg.norm(B_-A)
    if abs(a[0]-85.2)>.1: blk(CONC,(A+B_)/2-Y*.12,d,np.linalg.norm(B_-A),.3,.34)
# (the plate from the terrace to the loop is built in web/js/cliff.js, from the walkway's own edge)
# outside stairs down to the meadow path
su=np.array([.872,0,-.489]);st=np.array([.489,0,.872]);s0=W_(85.9,-1759.2);top=F;gy=gnd(90.6,-1762.)
ns=max(2,round((top-gy)/.17))
for i in range(ns): h=top-(i+1)*(top-gy)/ns;blk(CONC,s0+su*(.15+.29*i+.145)+Y*((h+gy-.4)/2),su,.29,h-gy+.4,2.0)
for s in(-1,1):
    a_=s0+st*s*1.0+su*.1;b_=a_+su*.29*ns;beam(STEEL,a_+Y*(top+1.05),b_+Y*(gy+1.05),.05)
    for t in(0,.25,.5,.75,1): q=a_+(b_-a_)*t;blk(STEEL,q+Y*(top+(gy-top)*t+.5),su,.05,1.1,.05)
# umbrellas and tables where the aerial photo has them
UM=[(64.3,-1747.9),(66.3,-1748.9),(68.3,-1750.1),(66.6,-1746.4),(68.4,-1747.1),(70.1,-1748.4),(72.2,-1749.2),(67.5,-1744.6),(69.5,-1745.4),(62.7,-1741.9),(65.0,-1740.3),(65.5,-1738.2),(69.8,-1741.2),(71.7,-1742.7),(76.1,-1741.4),(72.7,-1738.9),(70.1,-1737.4),(76.8,-1751.8),(78.8,-1753.),(80.8,-1754.5),(78.1,-1749.8),(80.7,-1751.6),(82.8,-1750.5),(79.1,-1747.6),(82.1,-1756.9),(85.2,-1754.6),(86.9,-1751.7)]
au=np.array([.868,0,-.496]);an=np.array([.496,0,.868])
for i,(x,z) in enumerate(UM):
    c=W_(x,z,F);r=1.28;cn=[c+au*a*r+an*b*r+Y*2.28 for a,b in((-1,-1),(1,-1),(1,1),(-1,1))];tp=c+Y*2.82
    for a,b in zip(cn,cn[1:]+cn[:1]): face(CANVAS,[b,a,tp]);face(CANVAS,[a,b,b-Y*.16,a-Y*.16])
    blk(TABLE,c+Y*1.35,au,.055,2.7,.055);blk(DARK,c+Y*.05,au,.6,.1,.6);t=c+an*.55;blk(TABLE,t+Y*.73,au,1.5,.05,.75)
    for a in(-.6,.6): blk(STEEL,t+au*a+Y*.36,au,.05,.7,.5)
    for b in(-.72,.72): blk(TABLE,t+an*b+Y*.45,au,1.4,.04,.32);blk(STEEL,t+an*b+Y*.22,au,.9,.42,.05)
# ---------- 3. low building on the plaza with a gravel roof: tickets for flyer and glider
def bbox(b): a=size(b);return a.min(0),a.max(0)
def edges(b):
    r=[p for t,p in b if t.startswith('Roof')];E={}
    for p in r:
        p=p if np.cross(p[1]-p[0],p[2]-p[0])[1]>0 else p[::-1]
        for a,c in zip(p,np.roll(p,-1,0)): E[(tuple(a.round(1)),tuple(c.round(1)))]=(a,c)
    return [v for (i,j),v in E.items() if (j,i) not in E]
flag=[]
for b in B:
    if b is main: continue
    lo,hi=bbox(b);c=(lo+hi)/2+O;hasw=any(t.startswith('Wall') for t,_ in b)
    if not hasw and c[2]>-1900: # plaza building
        roofs(b,GRAVEL,.45,PLASTER)
        for a,q in edges(b):
            d=q-a;L=np.linalg.norm(d)
            if L<1: continue
            u=d/L;n=np.array([-u[2],0,u[0]]);m0=(a+q)/2;n=n if (m0+n-(lo+hi)/2)@n>0 and np.linalg.norm(m0+n*2-(lo+hi)/2)>np.linalg.norm(m0-(lo+hi)/2) else -n
            y1=a[1]-.45;y0=2165.9-O[1]-.4;t=[a*[1,0,1]+Y*y0-n*.5,q*[1,0,1]+Y*y0-n*.5,q*[1,0,1]+Y*y1-n*.5,a*[1,0,1]+Y*y1-n*.5];w=Wall(n,[t[:3],[t[0],t[2],t[3]]]);w.draw([(99,PLASTER)])
            if n[0]>.8:
                k=6
                for i in range(k): w.win(w.u0+.8+i*(L-1.6)/k+.1,w.u0+.8+(i+1)*(L-1.6)/k-.1,2166.2-O[1],2168.8-O[1],1,0,.1,STEEL)
                blk(WOOD,w.at((w.u0+w.u1)/2,2169.45-O[1],.05),w.u,L-1.2,.95,.08);lettering('First Flyer  ·  First Glider',.62,w,(w.u0+w.u1)/2,2169.45-O[1],d=.12)
    elif not hasw: # chairlift station Oberjoch: a roof on steel columns
        roofs(b,SHEET,.4,BLUE);g=gnd(c[0],c[2])
        for a,q in edges(b):
            for t in np.linspace(.12,.88,4 if np.linalg.norm(q-a)>10 else 2):
                p=a+(q-a)*t;p=p+((lo+hi)/2-p)*[.08,0,.08];g=gnd(p[0]+O[0],p[2]+O[2])-.3;blk(BLUE,p*[1,0,1]+Y*((g+p[1]-.3)/2),[1,0,0],.24,p[1]-.3-g,.24)
        blk(DARK,(lo+hi)/2*[1,0,1]+Y*(hi[1]-1.1),[1,0,0],3.4,.2,3.4)
    else: # small service houses: timber over a rendered base
        big=hi[1]-lo[1]>9;sm=hi[1]-lo[1]<8 and c[0]>105
        roofs(b,GRAVEL if sm else ROOF,.24,BEAM);
        for w in walls(b):
            L=w.u1-w.u0;gg=np.median([w.ground(u) for u in np.linspace(w.u0,w.u1,5)]);w.draw([(gg+(2.6 if big else .8),CONC),(99,BARN if not sm else CONC)])
            for lv in range(1 if not big else 3):
                n_=int(L/2.8)
                for i in range(n_):
                    a=w.u0+(i+.5)*L/n_;y=gg+1.15+lv*2.75
                    if w.full(a-.5,a+.5,y,y+1.05) and w.ground(a)<y-.4 and not inside(b,w.at(a,0,.5)): w.win(a-.5,a+.5,y,y+1.05,1,0,.08,WHITE if sm else FRAME)
# ---------- 4. flag on the terrace (the First View platform is built in web/js/places.js)
def swiss(x,z,y,h,ang):
    q=W_(x,z,y);blk(WHITE,q+Y*h/2,[1,0,0],.08,h,.08);u=np.array([math.cos(ang),0,math.sin(ang)]);n=np.cross(u,Y);S_=1.5;k=10
    f=lambda a,b,d=0:q+Y*(h-.1-S_+b*S_)+u*(.06+a*S_)+n*(.10*math.sin(a*6.5)*a**.5+d)
    for i in range(k): face(RED,[f(i/k,0),f((i+1)/k,0),f((i+1)/k,1),f(i/k,1)])
    for d in(-.02,.02):
        for i in range(k):
            a,b=i/k,(i+1)/k;lo_,hi_=(.4,.6) if (a<.3999 or b>.6001) else (.2,.8)
            if a<.1999 or b>.8001: continue
            face(WHITE,[f(a,lo_,d),f(b,lo_,d),f(b,hi_,d),f(a,hi_,d)])
swiss(74.6,-1739.6,F,7.,2.2)
# ---------- out
objs=[]
for n,(m,v,f_,uv) in C.items():
    me=bpy.data.meshes.new(n);me.from_pydata(v,[],f_);l=me.uv_layers.new(name='UV');l.data.foreach_set('uv',np.array(uv,'f').ravel());objs.append(obj(me,m,n))
root=group('summit',objs+EXTRA)
print('fronts',rep);print('ground at plaza',gnd(88,-1830)+O[1])
export(OUT,export_image_format='JPEG',export_jpeg_quality=85,export_vertex_color='NONE')
if len(sys.argv)>3:
    for i,(cx,cy,cz,lx,ly,lz) in enumerate([(66,2181,-1700,70,2170,-1752),(28,2176,-1722,62,2170,-1752),(135,2182,-1835,85,2169,-1808),(118,2186,-1880,80,2168,-1820),(77.8,2169.6,-1812,90,2168,-1813),(89,2169.2,-1838,87,2168.4,-1815)]):
        if len(sys.argv)>4 and str(i) not in sys.argv[4]: continue
        render(f'{sys.argv[3]}{i}.jpg',P(*(np.array([cx,cy,cz])-O)),P(*(np.array([lx,ly,lz])-O)),1000,640,30,10)
