"""Grindelwald Terminal, the valley station of the V-Bahn: the halls of the Eiger Express and of the Männlichen gondola, the glazed hall between them under its grass roof, the glass bridge to the car park, and the houses beside it.
usage: vbahn.py out.glb [preview_prefix]   Corners and heights: swissBUILDINGS3D 3.0; what the fronts are made of was laid out by eye after published photographs (none of them is used)."""
import sys,os,math,numpy as np,tempfile
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy;from bl import *
from PIL import Image
OUT=sys.argv[1];O=np.array([-2500.,936.,2150.]);reset();rng=np.random.default_rng(8);gnd=lambda x,z:0.
_s=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'summit.py')).read();exec(_s[_s.index('# ---------- small tiling'):_s.index('\nhd=np')]);EXTRA=[]
def seams():
    q=(xx*3)%1;return (np.clip(np.minimum(q,1-q)*34,.70,1)*(1+.012*noise(N,N,30,20)))[...,None]*np.array([.80,.81,.82])
def boards():
    r=(xx*16).astype(int);t=(xx*16)%1;v=rng.uniform(.8,1.12,16)[r]*(1+.07*noise(N,N,60,2));return v[...,None]*np.array([.50,.37,.24])*np.clip(np.minimum(t,1-t)*9,.45,1)[...,None]
SEAM=tmat('whitesheet',seams(),.6,5.4);LARCH=tmat('larch',boards(),.85,3.);FIN=mat('fin',0xc49a6c,.85);GLASS=mat('glassfront',0x24414a,.06,.6);MUL=mat('mullion',0x30383c,.5,.4);CC=mat('fairface',0xb9b7b0,.95);BLACK=mat('blackletter',0x15171a,.6);SHADE=mat('hollow',0x1d1f22,.95);GLOW=mat('warmwood',0xb98a55,.8);PLA=mat('plasterwhite',0xe9e7e0,.9);ZINC=mat('zinc',0x7d868b,.5,.5);SOIL=mat('roofsoil',0x7a6a47,1.);PV=mat('paving',0x6d6f72,.95)
V=lambda x,y,z:np.array([x-O[0],y-O[1],z-O[2]])
def side(a,b): # a wall seen from outside with a on the left: unit along, outward, length
    a=np.array(a,float);b=np.array(b,float);d=b-a;L=np.hypot(*d);u=np.array([d[0]/L,0,d[1]/L]);n=np.cross(u,Y);return u,n,L
def quad(m,a,b,y0,y1,z0=None,z1=None,out=0.,s=(0,1)):
    """a wall panel between plan points a and b; y0 y1 the lower edge, z0 z1 the upper at both ends"""
    u,n,L=side(a,b);z0=y1 if z0 is None else z0;z1=y1 if z1 is None else z1;A=V(a[0],O[1],a[1])+n*out;l=lambda t:np.array([0,z0+(z1-z0)*t,0]);p=[A+u*L*s[0]+Y*y0,A+u*L*s[1]+Y*y0,A+u*L*s[1]+l(s[1]),A+u*L*s[0]+l(s[0])];face(m,p,[(L*s[0],y0),(L*s[1],y0),(L*s[1],p[2][1]),(L*s[0],p[3][1])])
def fins(a,b,y0,top,step=.62,m=FIN,w=.12,d=.20,skip=lambda t:False):
    u,n,L=side(a,b);k=int(L/step)
    for i in range(k):
        t=(i+.5)/k
        if skip(t): continue
        c=V(a[0],O[1],a[1])+u*L*t;y1=top(t);q=[c+u*(-w/2),c+u*(w/2)];lo,hi=Y*y0,Y*y1;f=n*d
        face(m,[q[0]+f+lo,q[1]+f+lo,q[1]+f+hi,q[0]+f+hi]);face(m,[q[0]+lo,q[0]+f+lo,q[0]+f+hi,q[0]+hi]);face(m,[q[1]+f+lo,q[1]+lo,q[1]+hi,q[1]+f+hi])
def curtain(a,b,y0,y1,bay=2.6,rows_=3,out=.05):
    """a glass front"""
    quad(GLASS,a,b,y0,y1,out=out);u,n,L=side(a,b);k=max(1,round(L/bay));A=V(a[0],O[1],a[1])+n*(out+.06)
    for i in range(k+1): blk(MUL,A+u*L*i/k+Y*(y0+y1)/2,u,.11,y1-y0,.16)
    for i in range(rows_+1): blk(MUL,A+u*L/2+Y*(y0+(y1-y0)*i/rows_),u,L,.12,.14)
A_=lambda y:y-O[1]
def fold(m,pts,c):
    """a roof folded towards its middle: pts [(x,z,y)] round the edge, c the low point"""
    R=[V(x,y,z) for x,z,y in pts];M=V(c[0],c[2],c[1])
    for p,q in zip(R,R[1:]+R[:1]):
        n=np.cross(q-p,M-p);t=[p,q,M] if n[1]>0 else [q,p,M];e=q-p;e=e/np.linalg.norm(e);f=np.array([e[2],0,-e[0]]);face(m,t,[(float(v@e),float(v@f)) for v in t]);face(CC,[v-Y*.35 for v in t[::-1]])
        w=[p,p-Y*.75,q-Y*.75,q];n=np.cross(w[1]-w[0],w[2]-w[0]);o=(p+q)/2-M;face(ZINC,w if n@o>0 else w[::-1])
def hall(P4,mids,c,y0,yb,open_,name,doors=()):
    """a cable car hall: concrete below, larch above, one side open for the cabins. P4: corners [x,z,y] clockwise seen from above (north up)"""
    ring=[]
    for i,p in enumerate(P4):
        ring.append(p)
        if mids.get(i): ring.append(mids[i])
    fold(SEAM,ring,c)
    for i in range(4):
        # seen from outside the clockwise neighbour is on the left
        a,b=P4[(i+1)%4],P4[i];top=lambda t:A_(a[2]+(b[2]-a[2])*t)-.4;m=mids.get(i)
        if m: # follow the fold in the middle of the side
            L=math.dist(a[:2],b[:2]);tm=math.dist(a[:2],m[:2])/L;top=lambda t,tm=tm,m=m,a=a,b=b:A_(np.interp(t,[0,tm,1],[a[2],m[2],b[2]]))-.4
        ap,bp=a[:2],b[:2];cut=[0,1]
        if m: cut=[0,tm,1]
        if i==open_:
            f0,f1=.20,.86;yo=A_(yb)+.2;yt=min(top(f0),top(f1),A_(c[2]))-1.1
            for s0,s1 in((0,f0),(f1,1)): quad(CC,ap,bp,A_(y0),A_(yb),s=(s0,s1));quad(LARCH,ap,bp,A_(yb),0,top(0),top(1),s=(s0,s1))
            quad(CC,ap,bp,A_(y0),A_(yb),s=(f0,f1));u,n,L=side(ap,bp);base=V(ap[0],O[1],ap[1])
            for s0,s1 in zip(np.linspace(f0,f1,7)[:-1],np.linspace(f0,f1,7)[1:]): # board above the mouth
                p=[base+u*L*s0+Y*yt,base+u*L*s1+Y*yt,base+u*L*s1+Y*top(s1),base+u*L*s0+Y*top(s0)];face(LARCH,p,[(L*s0,yt),(L*s1,yt),(L*s1,top(s1)),(L*s0,top(s0))])
            D=26;q=lambda s,y,d:base+u*L*s+Y*y-n*d
            face(CC,[q(f0,yo,0),q(f1,yo,0),q(f1,yo,D),q(f0,yo,D)]);face(GLOW,[q(f0,yt,0),q(f0,yt,D),q(f1,yt,D),q(f1,yt,0)]);face(GLOW,[q(f0,yo,D),q(f1,yo,D),q(f1,yt,D),q(f0,yt,D)]);face(GLOW,[q(f0,yo,0),q(f0,yo,D),q(f0,yt,D),q(f0,yt,0)]);face(GLOW,[q(f1,yo,D),q(f1,yo,0),q(f1,yt,0),q(f1,yt,D)])
            for k in range(6): blk(BEAM,q((f0+f1)/2,yt-.3,2+k*4.2),u,L*(f1-f0),.6,.35)
            # the turning wheel and its steelwork
            w=q((f0+f1)/2,yt-2.3,13)
            for k in range(20):
                t0,t1=k/20*2*math.pi,(k+1)/20*2*math.pi;r=3.6;beam(STEEL,w+r*(u*math.cos(t0)+n*math.sin(t0)),w+r*(u*math.cos(t1)+n*math.sin(t1)),.35,.5)
            for k in range(5): t=k/5*math.pi;beam(STEEL,w+3.6*(u*math.cos(t)+n*math.sin(t)),w-3.6*(u*math.cos(t)+n*math.sin(t)),.22)
            blk(STEEL,w-Y*1.7,u,1.3,(yt-yo)-1,1.3)
            for k in(-1,1): beam(STEEL,w+u*3.6*k+Y*.6,w+u*3.6*k+n*20+Y*.6,.45,.7);beam(STEEL,w+u*3.6*k+n*15+Y*.6,q((f0+f1)/2,A_(yb)-3.2,-.3)+u*3.6*k,.35);beam(STEEL,w+u*3.6*k+n*20+Y*.6,q((f0+f1)/2,A_(yb)-2.2,-.3)+u*3.6*k,.28)
            fins(ap,bp,A_(yb),top,skip=lambda t:f0-.005<t<f1+.005)
        else:
            quad(CC,ap,bp,A_(y0),A_(yb))
            for s0,s1 in zip(cut[:-1],cut[1:]):
                u,n,L=side(ap,bp);base=V(ap[0],O[1],ap[1]);p=[base+u*L*s0+Y*A_(yb),base+u*L*s1+Y*A_(yb),base+u*L*s1+Y*top(s1),base+u*L*s0+Y*top(s0)];face(LARCH,p,[(L*s0,A_(yb)),(L*s1,A_(yb)),(L*s1,top(s1)),(L*s0,top(s0))])
            fins(ap,bp,A_(yb),top)
def letters(s,size,a,b,t,y,m=BLACK,out=.34):
    u,n,L=side(a,b);o=text(s,size,0,0,0,m);o.data.transform(Matrix.Identity(4));R=np.array([u,Y,n]);c=V(a[0],O[1],a[1])+u*L*t+n*out+Y*A_(y)
    for v in o.data.vertices: g=np.array([v.co.x,v.co.z,-v.co.y]);v.co=P(*(g@R+c))
    if sum(p.normal@Vector(P(*n)) for p in o.data.polygons)<0: o.data.flip_normals()
    EXTRA.append(o)
# ---------- the two halls. corners clockwise on the map: north-west, north-east, south-east, south-west
M=[(-2605.,2100.,953.6),(-2562.5,2094.1,953.6),(-2558.5,2123.3,954.2),(-2601.5,2129.2,953.2)]
E=[(-2514.4,2121.3,957.),(-2473.8,2145.8,957.5),(-2497.1,2184.8,957.4),(-2537.9,2160.3,957.8)]
hall(M,{0:(-2582.1,2096.7,952.9),2:(-2578.,2125.9,952.7)},(-2579.4,2108.1,952.2),933.4,942.6,3,'M')
hall(E,{0:(-2496.5,2132.1,955.8),1:(-2485.1,2164.6,956.3)},(-2503.5,2150.,955.3),933.4,944.4,2,'E')
letters('TERMINAL',3.0,M[1][:2],M[0][:2],.5,949.2);letters('MÄNNLICHEN',1.5,M[0][:2],M[3][:2],.5,951.4);letters('EIGER EXPRESS',2.0,E[3][:2],E[2][:2],.5,954.3);letters('TERMINAL',2.6,E[1][:2],E[0][:2],.52,951.6)
# ---------- the hall between them: grass roof, the "glacier crevasse" of glass, fronts towards the river
RF=[(-2593.6,2079.7),(-2581,2081.1),(-2568.,2088.2),(-2553.6,2090.3),(-2530.9,2111.3),(-2506.4,2107.),(-2477.,2125.7),(-2485.,2139.),(-2514.4,2121.3),(-2537.9,2160.3),(-2534.8,2155.2),(-2555.3,2139.7),(-2565.1,2147.5),(-2582.3,2126.6),(-2558.5,2123.3),(-2562.5,2094.1),(-2591.2,2097.9)]
yr=A_(949.4);poly_top(TURF,RF,yr)
def edge(a,b,y0=933.,m=CC): quad(m,a,b,A_(y0),yr+.25);u,n,L=side(a,b);blk(ZINC,V(a[0],O[1],a[1])+u*L/2+Y*(yr+.25)-n*.15,u,L+.1,.14,.5)
NW=[(-2477.,2125.7),(-2506.4,2107.),(-2530.9,2111.3),(-2553.6,2090.3),(-2568.,2088.2),(-2581,2081.1),(-2593.6,2079.7),(-2591.2,2097.9)]
for a,b in zip(NW,NW[1:]): edge(a,b)
edge((-2485.,2139.),(-2477.,2125.7))
G1,G2,G3,G4=(-2582.3,2126.6),(-2565.1,2147.5),(-2555.3,2139.7),(-2534.8,2155.2)
edge(G1,G2);edge(G2,G3);edge(G3,G4)
u,n,L=side(G1,G2);curtain((G1[0]+u[0]*1.2,G1[1]+u[2]*1.2),(G2[0]-u[0]*3.4,G2[1]-u[2]*3.4),A_(937.2),A_(947.9),2.7,3,.12);curtain((G3[0]+.8,G3[1]+.6),(G4[0]-.8,G4[1]-.6),A_(936.6),A_(947.9),2.7,3,.12)
quad(PLA,G2,G3,A_(933.),A_(949.5),out=.06)
# the crevasse: a low ridge of glass zigzagging over the grass
CR=[(-2580.,2084.6),(-2558.5,2091.8),(-2532.5,2114.6),(-2516.5,2112.2)]
for (a,b) in zip(CR,CR[1:]):
    d=np.array(b)-np.array(a);L=np.hypot(*d);d/=L;s=np.array([-d[1],d[0]]);w=1.5
    for k in(1,-1):
        p=[np.array(a)+s*w*k,np.array(b)+s*w*k,np.array(b),np.array(a)];q=[V(p[0][0],O[1]+yr+.05,p[0][1]),V(p[1][0],O[1]+yr+.05,p[1][1]),V(p[2][0],O[1]+yr+1.0,p[2][1]),V(p[3][0],O[1]+yr+1.0,p[3][1])];nn=np.cross(q[1]-q[0],q[2]-q[0]);face(GLASS,q if nn[1]>0 else q[::-1])
        for i in range(int(L/2.2)+1): c=np.array(a)+d*min(L,i*2.2);beam(MUL,V(c[0]+s[0]*w*k,O[1]+yr+.08,c[1]+s[1]*w*k),V(c[0],O[1]+yr+1.03,c[1]),.09)
# ---------- the glass bridge from the car park
B=[(-2480.3,2131.),(-2452.8,2147.6),(-2456.6,2154.6),(-2484.6,2137.7)];y0,y1=A_(942.6),A_(947.6);poly_top(ZINC,B,y1,1,ZINC,y1-.7);poly_top(CC,B,y0+.02,1,ZINC,y0-.6);face(CC,[V(x,O[1]+y0-.6,z) for x,z in B])
for a,b in((B[1],B[0]),(B[3],B[2])):
    curtain(a,b,y0,y1-.7,3.2,1,.02);u,n,L=side(a,b);k=round(L/3.2);c=V(a[0],O[1],a[1])+n*.2
    for i in range(k): beam(STEEL,c+u*L*i/k+Y*(y0 if i%2 else y1-.7),c+u*L*(i+1)/k+Y*(y1-.7 if i%2 else y0),.16)
for t in(.12,.5,.88):
    for k in(0,1): x,z=np.array(B[0 if k==0 else 3])*(1-t)+np.array(B[1 if k==0 else 2])*t;beam(CC,V(x,935.5,z),V(x,O[1]+y0-.5,z),.55)
letters('TERMINAL',1.7,B[1],B[0],.5,941.0,out=.2)
# ---------- the car park: open decks, uprights of larch in groups, a field on the roof
K=[(-2452.2,2146.4),(-2337.5,2207.6),(-2362.9,2255.2),(-2477.7,2194.2)];top=A_(948.2);poly_top(SOIL,K,top-.75);inset=[tuple(np.array(p)*.965+np.array([-2407.6,2200.8])*.035) for p in K];poly_top(TURF,inset,top-.1)
for i in range(4):
    a,b=K[(i+1)%4],K[i];u,n,L=side(a,b);c=V(a[0],O[1],a[1]);quad(SHADE,a,b,A_(933.5),top-.3,out=-1.6)
    for y in(A_(936.4),A_(940.3),A_(944.2),top-.45): blk(CC,c+u*L/2+Y*y-n*.8,u,L,1.05 if y<top-1 else .9,1.7)
    k=round(L/7.6)
    for j in range(k+1): blk(CC,c+u*L*j/k+Y*(A_(933.5)+top)/2-n*.5,u,.55,top-A_(933.5),.8)
    grp=lambda t,L=L:(int(t*L/7.6)*7919%5)>1
    fins(a,b,A_(935.4),lambda t:top+.05,.55,FIN,.14,.26,skip=lambda t:not grp(t))
    quad(CC,a,b,A_(931.),A_(935.6),out=.02)
letters('P',2.4,K[1],K[0],.94,945.4,PLA,.4);letters('GRINDELWALD TERMINAL',1.5,K[1],K[0],.80,946.6,BLACK,.42)
# ---------- the angled house at the corner of Grundstrasse: pale fronts, timber panels, rows of windows
H=[(-2328.4,2204.2),(-2290.7,2217.1),(-2293.5,2224.4),(-2320.,2215.3),(-2326.,2217.2),(-2345.9,2255.6),(-2352.9,2252.1)];ht=A_(951.2);poly_top(GRAVEL,H,ht-.2,1,None)
for i in range(len(H)):
    a,b=H[(i+1)%len(H)],H[i];u,n,L=side(a,b);quad(PLA,a,b,A_(934.),ht+.2);blk(ZINC,V(a[0],O[1],a[1])+u*L/2+Y*(ht+.2),u,L+.1,.16,.5)
    if L<6: continue
    k=round(L/3.6);c=V(a[0],O[1],a[1])
    for f in range(4):
        y=A_(938.6)+f*3.15
        for j in range(k): p=c+u*L*(j+.5)/k+Y*(y+1.35);blk(LARCH,p+n*.03+u*1.1,u,.8,2.1,.06);blk(PANE,p+n*.04-u*.3,u,1.7,2.0,.05);blk(MUL,p+n*.06-u*.3,u,.07,2.0,.07);blk(MUL,p+n*.08-u*.3-Y*1.03,u,1.9,.08,.16)
objs=[]
for n,(m,v,f_,uv) in C.items():
    me=bpy.data.meshes.new(n);me.from_pydata(v,[],f_);l=me.uv_layers.new(name='UV');l.data.foreach_set('uv',np.array(uv,'f').ravel());objs.append(obj(me,m,n))
print('tris',sum(len(f)-2 for c in C.values() for f in c[2]))
root=group('vbahn',objs+EXTRA)
export(OUT,export_image_format='JPEG',export_jpeg_quality=78,export_vertex_color='NONE')
if len(sys.argv)>2:
    for i,(cx,cy,cz,lx,ly,lz) in enumerate([(-2640,975,2230,-2545,942,2125),(-2690,962,2090,-2560,944,2120),(-2430,952,2110,-2480,943,2150),(-2470,1000,2300,-2450,940,2180)]):
        render(f'{sys.argv[2]}{i}.jpg',P(*(np.array([cx,cy,cz])-O)),P(*(np.array([lx,ly,lz])-O)),900,540,32,8)
