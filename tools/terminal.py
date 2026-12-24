"""The valley station in Grindelwald at true scale. usage: terminal.py RAW out.glb [preview_prefix [which]]
Roofs, outer walls and the round forecourt are the surveyed polygons of swissBUILDINGS3D 3.0 (RAW/term.pkl); cladding, windows, lettering, stairs and
the blue conveyor inside follow photos taken in September 2022 (not in the repository). The two picture panels show the game itself (img/terminal_panels.jpg)."""
import sys,os,pickle,math,numpy as np,tempfile
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE)
import bpy;from bl import *
from PIL import Image
from scipy.ndimage import gaussian_filter
RAW,OUT=sys.argv[1:3];O=np.array([-812.,1056.,2075.]);reset();rng=np.random.default_rng(4)
S=[s for i,a,s in pickle.load(open(RAW+'/term.pkl','rb')) if i.endswith('0E29B1')][0]
M=lambda q:np.c_[q[:,0],q[:,2],q[:,1]]-O # survey (x,z,y) -> model (x,y,z)
V3=lambda x,y,z:np.array([x,y,z])-O       # game coordinates -> model
FL=1062.2   # floor level of the surveyed walls
PF=1062.35  # platform, level with the floor of a cabin (PLAT in web/js/build.js)
LF_=1061.62 # bottom of the lane: a cabin's under-frame hangs 0.65 m below its floor
RY=1066.70  # rope (web/js/build.js)
# ---------- textures and materials
def tmat(n,a,rough,scale):
    p=a if isinstance(a,str) else os.path.join(tempfile.gettempdir(),n+'.jpg')
    if not isinstance(a,str): Image.fromarray(np.clip(a*255,0,255).astype(np.uint8)).save(p,quality=88)
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;b=t.nodes['Principled BSDF'];i=t.nodes.new('ShaderNodeTexImage');i.image=bpy.data.images.load(p);t.links.new(i.outputs[0],b.inputs['Base Color']);b.inputs['Roughness'].default_value=rough;m['s']=scale;return m
N=512;yy,xx=np.mgrid[0:N,0:N]/N
def noise(sy,sx): a=gaussian_filter(rng.normal(size=(N,N)),(sy,sx),mode='wrap');return (a/a.std())[...,None]
def boards(c,n=16):
    k=(xx*n).astype(int);t=(xx*n)%1;v=rng.uniform(.78,1.16,n)[k]*np.clip(np.minimum(t,1-t)/.09,.35,1);return v[...,None]*np.array(c)*(1+.12*noise(50,1.2)+.05*noise(3,1))
def cast(): # board-marked concrete with rain streaks
    t=(xx*8)%1;return np.array([.60,.59,.55])*(np.clip(np.minimum(t,1-t)/.03,.90,1)[...,None])*(1+.045*noise(2,2)+.05*noise(60,5)+.035*noise(26,26))
def sheet(): q=(xx*5)%1;return (np.clip(np.minimum(q,1-q)*22,.62,1))[...,None]*np.array([.40,.405,.40])*(1+.05*noise(40,4)+.07*noise(22,22))
BOARD=tmat('tboards',boards((.265,.150,.105)),.85,2.4);CONC=tmat('tconcrete',cast(),.95,3.2);ROOF=tmat('troof',sheet(),.8,3.);INNER=tmat('tblock',boards((.74,.73,.70),4),.9,4.);PIC=tmat('tpanels',HERE+'/img/terminal_panels.jpg',.5,1.)
PIC.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=0
BEAM=tmat('tsoffit',boards((.50,.335,.20)),.85,2.4);LOG=mat('tlog',0x7d5534,.8);DK=mat('tdark',0x2f211a,.85);YEL=mat('tyellow',0xe6c23a,.55);PANE=mat('pane',0x2c3740,.08,.75);WHITE=mat('white',0xf2f0ea,.7);BLUE=mat('tblue',0x1c4fa3,.45,.25);DBL=mat('tdeepblue',0x14336e,.5);GAL=mat('galv',0x8b9496,.5,.55);MAT_=mat('trubber',0x1c1d1f,.95);FLOOR=mat('tfloor',0x5b5a55,.95);RED=mat('red',0xc8202a,.6);LEAF=mat('leaf',0x3f6a2a,1.);PINK=mat('pink',0xd23a6e,.8);LIME=mat('tlime',0xc9cf2e,.6);ORG=mat('torange',0xe2873a,.6);STEP=mat('tstep',0x35373b,.85);SCR=mat('tscreen',0x1f8f86,.4);WOODW=mat('twheel',0xb5651f,.6)
for m in(SCR,): b=m.node_tree.nodes['Principled BSDF'];b.inputs['Emission Color'].default_value=(.05,.45,.42,1);b.inputs['Emission Strength'].default_value=.5
C={}
def face(m,p,uv=None):
    c=C.setdefault(m.name,(m,[],[],[]));k=len(c[1]);c[1].extend(tuple(P(*q)) for q in p);c[2].append(list(range(k,k+len(p))))
    if uv is None:
        n=np.cross(np.subtract(p[1],p[0]),np.subtract(p[2],p[0]));h=np.array([n[2],0,-n[0]]);l=np.linalg.norm(h);n1=np.linalg.norm(n) or 1
        if abs(n[1])>.8*n1 and l<.25*n1: uv=[(q[0],q[2]) for q in p]
        else: h=h/l;v=np.cross(n/n1,h);uv=[(float(h@q),float(v@q)) for q in p]
        s=m.get('s',1);uv=[(a/s,b/s) for a,b in uv]
    c[3].extend(uv)
def blk(m,c,u,su,sy,sn,rise=0.):
    """box centred at c, long side along the horizontal direction u; rise lifts its far end"""
    c=np.asarray(c,float);u=np.array([u[0],0,u[2]],float);u/=np.linalg.norm(u);v=np.array([0,1.,0]);n=np.cross(u,v);a,b,d=u*su/2+v*rise/2,v*sy/2,n*sn/2
    for s,p,q,r in((1,a,b,d),(-1,a,b,d),(1,b,d,a),(-1,b,d,a),(1,d,a,b),(-1,d,a,b)):
        e=c+r*s;o=[e-p-q,e+p-q,e+p+q,e-p+q];face(m,o if s>0 else o[::-1])
def beam(m,a,b,w,h=None):
    a,b=np.asarray(a,float),np.asarray(b,float);d=b-a;L=np.linalg.norm(d);d/=L;s=np.cross(d,[0,1.,0]) if abs(d[1])<.95 else np.array([1.,0,0]);s/=np.linalg.norm(s);v=np.cross(s,d);h=h or w;c=(a+b)/2
    A,B_,D=d*L/2,v*h/2,s*w/2
    for sg,p,q,r in((1,A,B_,D),(-1,A,B_,D),(1,B_,D,A),(-1,B_,D,A),(1,D,A,B_),(-1,D,A,B_)):
        e=c+r*sg;o=[e-p-q,e+p-q,e+p+q,e-p+q];face(m,o if sg>0 else o[::-1])
# ---------- 1. roof as surveyed: sheet on top, dark boards below, fascia round the edge
T=[M(t) for t in S['R'] if not(np.ptp(t[:,2])<.05 and abs(t[0,2]-1062.3)<.3)];T=[t for t in T if np.linalg.norm(np.cross(t[1]-t[0],t[2]-t[0]))>.02]
T=[t if np.cross(t[1]-t[0],t[2]-t[0])[1]>0 else t[::-1] for t in T];key=lambda q:tuple(np.round(q,1));E={}
for t in T:
    face(ROOF,list(t));face(BEAM,[q-[0,.24,0] for q in t[::-1]])
    for i in range(3): a,b=key(t[i]),key(t[(i+1)%3]);E[(a,b)]=(t[i],t[(i+1)%3])
for (a,b),(p,q) in E.items():
    if (b,a) not in E and np.linalg.norm(p-q)>.05: face(DK,[p+[0,.03,0],p-[0,.27,0],q-[0,.27,0],q+[0,.03,0]]);face(DK,[q+[0,.03,0],q-[0,.27,0],p-[0,.27,0],p+[0,.03,0]])
def roofy(x,z): # underside of the highest roof over a point (game x,z), or None
    b=None
    for t in T:
        a=t[:,[0,2]];p=np.array([x-O[0],z-O[2]]);D=np.array([a[1]-a[0],a[2]-a[0]]).T;d=np.linalg.det(D)
        if abs(d)<1e-6: continue
        u,v=np.linalg.solve(D,p-a[0])
        if u>-.02 and v>-.02 and u+v<1.02: y=t[0,1]+u*(t[1,1]-t[0,1])+v*(t[2,1]-t[0,1]);b=y if b is None else max(b,y)
    return None if b is None else b-.26
# ---------- 2. walls as surveyed; the north gable is opened for the cabins
A=np.array([-821.9,2092.7]);B=np.array([-808.5,2094.6]);LF=np.linalg.norm(B-A);e=(B-A)/LF;n=np.array([-e[1],e[0]]);ex=np.array([e[0],0,e[1]]);nx=np.array([n[0],0,n[1]])
F=lambda u,y,o=0.:V3(*(lambda q:(q[0],y,q[1]))(A+e*u+n*o)) # on the front: metres from its west corner, height, metres outwards
for t in S['W']:
    g=np.cross(t[1]-t[0],t[2]-t[0]);l=np.linalg.norm(g)
    if l<.01: continue
    g=g/l;c=t.mean(0)
    if abs(g[1])>.9 and t[:,1].max()<2050.2 and t[:,0].min()>-812.3: continue # north gable, rebuilt below
    if t[:,2].max()<1062.5 and t[:,1].min()>2091.8 and t[:,0].min()>-823: continue # forecourt wall, below
    q=M(t);lo=q[:,1].max()<FL-O[1]+.2;face(CONC if lo else BOARD,list(q[::-1]));face(INNER,[k+np.array([g[0],0,g[1]])*.12 for k in q])
nl=lambda x:2047.35+(x+812)*(2049.9-2047.35)/18.4 # the north wall's line
X0,X1=-810.9,-795.3
def nwall(x0,x1,y0,y1,k=1):
    xs=np.linspace(x0,x1,k+1)
    for a,b in zip(xs,xs[1:]):
        ya,yb=[(roofy(x,nl(x)+.3) or 12)+.05 if y1 is None else y1-O[1] for x in(a,b)];p=[V3(b,y0,nl(b)),V3(a,y0,nl(a)),V3(a,0,nl(a)),V3(b,0,nl(b))];p[2][1]=ya;p[3][1]=yb;m=CONC if y1 is not None and y1<FL+.3 else BOARD
        face(m,p);face(INNER,[q+[0,0,.14] for q in p[::-1]])
nwall(-812,X0,1056.5,FL);nwall(X0,X1,1056.5,LF_);nwall(X1,-793.6,1056.5,FL);nwall(-812,X0,FL,None);nwall(X1,-793.6,FL,None);nwall(X0,X1,1069.3,None,8)
beam(DK,V3(X0-.2,1069.2,nl(X0)-.05),V3(X1+.2,1069.2,nl(X1)-.05),.32,.4)
for x in(X0,X1): beam(DK,V3(x,LF_,nl(x)-.05),V3(x,1069.2,nl(x)-.05),.34)
# rafters under the front eaves and the gable's bargeboards
for q in range(13):
    u=-1.6+q*1.42;a=F(u,0,-.2);b=F(u,0,1.15);ya,yb=[roofy(p[0]+O[0],p[2]+O[2]) for p in(a,b)]
    if ya and yb: a[1]=ya-.09;b[1]=yb-.09;beam(DK,a,b,.14,.18)
# ---------- 3. front: pictures, yellow windows, lettering
def window(u0,u1,y0,y1,nu,nv,o=0.,at=F,ax=ex,fr=.085):
    q=[at(u0,y0,o+.02),at(u1,y0,o+.02),at(u1,y1,o+.02),at(u0,y1,o+.02)];face(PANE,q)
    for i in range(nu+1): u=u0+(u1-u0)*i/nu;blk(YEL,at(u,(y0+y1)/2,o+.05),ax,fr*(1.5 if i in(0,nu) else 1),y1-y0+fr,.09)
    for j in range(nv+1): blk(YEL,at((u0+u1)/2,y0+(y1-y0)*j/nv,o+.055),ax,u1-u0,fr*(1.5 if j in(0,nv) else 1),.09)
def picture(u0,u1,y0,y1,a):
    face(PIC,[F(u0,y0,.10),F(u1,y0,.10),F(u1,y1,.10),F(u0,y1,.10)],[(a,0),(a+.5,0),(a+.5,1),(a,1)]);blk(DK,F((u0+u1)/2,(y0+y1)/2,.03),ex,u1-u0+.12,y1-y0+.12,.10)
picture(.35,4.35,1062.75,1065.85,0);picture(8.75,13.0,1062.75,1065.85,.5)
window(4.75,6.35,1062.45,1065.85,3,4);window(6.75,8.35,1062.45,1065.85,3,4)
ang=math.atan2(-e[1],e[0]) # lettering turned with the front
EXTRA=[]
def letter(s,size,u,y,m,o=.10,at=F,a=None): p=at(u,y,o);EXTRA.append(text(s,size,*p,m,-(ang if a is None else a)*-1))
letter('GRINDELWALD - FIRST',.80,6.55,1067.05,WHITE);letter('TOP OF ADVENTURE',.47,6.55,1066.35,WHITE)
def ribbon(m,u0,y0,u1,y1,h,o): face(m,[F(u0,y0,o),F(u1,y1,o),F(u1,y1+h,o),F(u0,y0+h,o)])
ribbon(LIME,5.75,1068.35,7.25,1068.72,.52,.09);ribbon(ORG,5.95,1067.78,7.15,1068.02,.42,.08);ribbon(YEL,5.95,1068.2,7.25,1068.55,.17,.07)
# ---------- 4. round forecourt wall in concrete, with yellow glazing, flower boxes on the parapet, the entrance and its stairs
PL=1058.95;arc=[(-821.8,2092.6),(-822.2,2094.9),(-820.5,2095.3),(-820.45,2096.2),(-818.9,2097.0),(-817.2,2097.6),(-815.5,2097.7),(-813.8,2097.6),(-812.1,2097.1),(-811.2,2096.6),(-808.7,2096.9),(-808.5,2094.6)]
for i,(a,b) in enumerate(zip(arc,arc[1:])):
    a,b=np.array(a),np.array(b);L=np.linalg.norm(b-a);d=(b-a)/L;o=np.array([-d[1],d[0]]);at=lambda u,y,k=0.,a=a,d=d,o=o:V3(*(lambda q:(q[0],y,q[1]))(a+d*u+o*k));ax=np.array([d[0],0,d[1]])
    if i==9: # entrance portal, dark and open
        w0,w1=.42,L-.42;face(CONC,[at(0,1056,0),at(w0,1056,0),at(w0,1062.3,0),at(0,1062.3,0)]);face(CONC,[at(w1,1056,0),at(L,1056,0),at(L,1062.3,0),at(w1,1062.3,0)]);face(CONC,[at(w0,1061.35,0),at(w1,1061.35,0),at(w1,1062.3,0),at(w0,1062.3,0)]);face(CONC,[at(w0,1056,0),at(w1,1056,0),at(w1,PL,0),at(w0,PL,0)])
        face(MAT_,[at(w0,PL,-1.9),at(w1,PL,-1.9),at(w1,1061.35,-1.9),at(w0,1061.35,-1.9)]);face(CONC,[at(w0,PL,0),at(w0,PL,-1.9),at(w0,1061.35,-1.9),at(w0,1061.35,0)]);face(CONC,[at(w1,PL,-1.9),at(w1,PL,0),at(w1,1061.35,0),at(w1,1061.35,-1.9)]);face(FLOOR,[at(w0,PL,0),at(w1,PL,0),at(w1,PL,-1.9),at(w0,PL,-1.9)]);face(DK,[at(w0,1061.35,-1.9),at(w1,1061.35,-1.9),at(w1,1061.35,0),at(w0,1061.35,0)])
    else:
        face(CONC,[at(0,1056,0),at(L,1056,0),at(L,1062.3,0),at(0,1062.3,0)])
        if 3<=i<=7: window(.16,L-.16,PL+.25,1061.35,2 if L<1.75 else 3,4,0,at,ax)
        if i==3: pass
    blk(CONC,at(L/2,1062.28,-.10),ax,L+.12,.16,.42) # coping
    if L>.8 and i not in(10,):
        for k in range(max(1,int(L/.85))): # geraniums hanging over the parapet
            nk=max(1,int(L/.85));u=(k+.5)*L/nk
            blk(DK,at(u,1062.46,.02),ax,L/nk*.86,.20,.26)
            for _ in range(26):
                r=rng.uniform(-1,1,3);s=rng.uniform(.10,.17);c=at(u+r[0]*L/nk*.44,1062.58+r[1]*.17,.10+r[2]*.17);h=rng.uniform(0,6.28);u_=np.array([math.cos(h),rng.uniform(-.5,.5),math.sin(h)]);w_=np.cross(u_,rng.normal(size=3));w_/=np.linalg.norm(w_);face(LEAF if rng.random()<.42 else PINK,[c-u_*s-w_*s,c+u_*s-w_*s,c+u_*s+w_*s,c-u_*s+w_*s])
# terrace floor behind the parapet
top=[V3(x,1061.75,z) for x,z in arc];cen=V3(-815.5,1061.75,2094.2)
for a,b in zip(top,top[1:]): face(CONC,[a,b,cen] if np.cross(b-a,cen-a)[1]>0 else [a,cen,b])
# the forecourt: a paved bow in front of the glazing, retaining wall and tube railing, then the lawn down to the road
bow=[(-823.6,2096.0),(-822.6,2098.6),(-820.4,2100.7),(-817.4,2101.8),(-814.6,2101.6),(-812.35,2100.4)];inn=[(-822.2,2094.9),(-820.45,2096.2),(-818.9,2097.0),(-816.3,2097.7),(-813.8,2097.6),(-812.1,2097.1)]
for (a,b),(c,d) in zip(zip(bow,bow[1:]),zip(inn,inn[1:])):
    face(CONC,[V3(a[0],PL,a[1]),V3(b[0],PL,b[1]),V3(d[0],PL,d[1]),V3(c[0],PL,c[1])]);v=np.array([b[0]-a[0],0,b[1]-a[1]]);m=V3((a[0]+b[0])/2,PL-1.4,(a[1]+b[1])/2);blk(CONC,m,v,np.linalg.norm(v)+.16,3.1,.26)
    for h in(.55,1.05): EXTRA.append(bar(tuple(V3(a[0],PL+h,a[1])),tuple(V3(b[0],PL+h,b[1])),.022,GAL,1))
    EXTRA.append(bar(tuple(V3(a[0],PL,a[1])),tuple(V3(a[0],PL+1.05,a[1])),.026,GAL,1))
face(CONC,[V3(-812.35,PL,2100.4),V3(-808.6,PL,2098.9),V3(-808.7,PL,2096.9),V3(-812.1,PL,2097.1)]);face(CONC,[V3(-812.35,PL,2100.4),V3(-811.6,PL,2100.0),V3(-808.6,PL,2098.9),V3(-812.1,PL,2097.1)])
# stairs: from the forecourt down to the top of the ramp
sa,sb=np.array([-810.35,2099.4]),np.array([-809.75,2106.6]);d=(sb-sa);LS=np.linalg.norm(d);d/=LS;o=np.array([-d[1],d[0]]);SY0,SY1=PL,1055.05;NS=25;W=3.1;ds=np.array([d[0],0,d[1]]);os_=np.array([o[0],0,o[1]])
for i in range(NS):
    y=SY0-(SY0-SY1)*i/NS;c=sa+d*(LS*(i+.5)/NS);blk(STEP,V3(c[0],y-1.0,c[1]),os_,W,2.0,LS/NS+.02)
    q=sa+d*(LS*(i+1)/NS);blk(GAL,V3(q[0],y-.03,q[1]),os_,W,.05,.04)
for s in(-1,1): # flank walls and handrails
    a=sa+o*s*(W/2+.16);b=sb+o*s*(W/2+.16);pa,pb=V3(a[0],SY0-1.15,a[1]),V3(b[0],SY1-1.15,b[1]);c=(pa+pb)/2;blk(CONC,c,pb-pa,LS+.3,3.0,.30,(SY1-SY0)*(LS+.3)/LS)
    for h in(.95,): EXTRA.append(bar(tuple(V3(a[0],SY0+.35+h,a[1])),tuple(V3(b[0],SY1+.35+h,b[1])),.026,GAL,1))
    for k in range(5): p=a+(b-a)*k/4;y=SY0+(SY1-SY0)*k/4;EXTRA.append(bar(tuple(V3(p[0],y+.2,p[1])),tuple(V3(p[0],y+1.3,p[1])),.024,GAL,1))
p=(sa+sb)/2;EXTRA.append(bar(tuple(V3(sa[0],SY0+.95,sa[1])),tuple(V3(sb[0],SY1+.95,sb[1])),.026,GAL,1))
# ---------- 5. signs, screen, kiosk, flags
def board(x,z,y,w,h,yaw,bg,lines,ink=WHITE,post=None,th=.06):
    u=np.array([math.cos(yaw),0,-math.sin(yaw)]);q=np.array([math.sin(yaw),0,math.cos(yaw)]);c=V3(x,y,z);blk(bg,c,u,w,h,th)
    for s,sz,dy in lines: p=c+q*(th/2+.004)+[0,dy,0];EXTRA.append(text(s,sz,*p,ink,yaw))
    if post:
        for k in post: b=c+u*k*w;EXTRA.append(bar((b[0],post_y-O[1],b[2]),(b[0],c[1]+h/2,b[2]),.045,GAL,2))
post_y=1055.;board(-812.6,2104.6,1058.35,2.7,.52,.02,DBL,[('Zugang nur mit Ticket',.22,.09),('Entry only with valid ticket',.15,-.13)],post=(-.47,.47))
board(-815.0,2104.4,1058.75,1.5,.42,.35,DBL,[('Kasse / Ticket desk',.13,0)],post=(-.45,))
post_y=PL;board(-821.3,2097.2,PL+2.2,1.5,.62,-.15,RED,[('MEETING',.21,.12),('POINT',.21,-.13)],post=(-.4,.4))
post_y=1056.;board(-806.6,2102.4,1058.6,2.1,1.6,-.12,MAT_,[],post=(-.42,.42));board(-806.61,2102.44,1058.55,1.94,1.35,-.12,SCR,[],th=.07);board(-806.6,2102.43,1059.23,1.94,.14,-.12,ORG,[],th=.075)
blk(DBL,V3(-814.9,1056.6,2105.2),[1,0,.05],1.7,2.3,.9);blk(GAL,V3(-814.9,1057.8,2105.3),[1,0,.05],2.2,.12,1.5);blk(PANE,V3(-814.9,1056.7,2105.67),[1,0,.05],1.1,.9,.03);board(-814.9,2105.72,1057.45,1.5,.34,-.05,DBL,[('TICKETS',.24,0)])
def flag(x,z,y,h,cols,ph):
    b=V3(x,y,z);EXTRA.append(bar(tuple(b-[0,1.5,0]),tuple(b+[0,h,0]),.045,WHITE,2));L,Wd=2.3,.75;f=lambda a,t:b+[.05+t*Wd,h-.15-a*L,.10*math.sin(a*7+t*2+ph)*(.3+t)]
    for i in range(24):
        for m,t0,t1,a0,a1 in cols:
            if a0<=(i+.5)/24<a1: q=[f(i/24,t0),f((i+1)/24,t0),f((i+1)/24,t1),f(i/24,t1)];face(m,q);face(m,q[::-1])
sw=[(RED,0,1,0,.375),(RED,0,1,.625,1.01)]+[k for a,b in((.375,.458),(.542,.625)) for k in((RED,0,.40,a,b),(WHITE,.40,.60,a,b),(RED,.60,1,a,b))]+[(RED,0,.16,.458,.542),(WHITE,.16,.84,.458,.542),(RED,.84,1,.458,.542)]
flag(-808.0,2104.0,1056.2,7.6,[(YEL,0,1,0,.34),(MAT_,0,1,.34,.67),(YEL,0,1,.67,1.01)],0.);flag(-806.4,2100.4,1057.2,8.8,sw,1.);flag(-804.9,2099.4,1057.4,8.2,[(WHITE,0,1,0,.5),(RED,0,1,.5,1.01)],2.)
# ---------- 6. the hall inside: floor, blue conveyor, bull wheel, guide rails, edge mats
hx=[(-820.4,2047.0),(-794.0,2050.2),(-798.2,2081.4),(-814.6,2079.3),(-820.2,2067.6)];E0=np.array([-805.1,2075.4]);dr=np.array([-800.4,2040.9])-E0;dr/=np.linalg.norm(dr);sd=np.array([-dr[1],dr[0]]);R3=lambda a,k,y:V3(*(lambda q:(q[0],y,q[1]))(E0+dr*a+sd*k));D3=np.array([dr[0],0,dr[1]]);S3=np.array([sd[0],0,sd[1]]);LN=2.7
HX=[np.array([(np.array(q)-E0)@dr,(np.array(q)-E0)@sd]) for q in hx]
def wall_at(p,n): # metres from p along n to the wall of the hall
    b=20.
    for u,v in zip(HX,HX[1:]+HX[:1]):
        A_=np.array([n,u-v]).T
        if abs(np.linalg.det(A_))<1e-6: continue
        t,q=np.linalg.solve(A_,u-p)
        if t>0 and -.001<=q<=1.001: b=min(b,t)
    return b
up=lambda m,q:face(m,q if np.cross(np.subtract(q[1],q[0]),np.subtract(q[2],q[0]))[1]>0 else q[::-1])
RO,RI,AE=LN+1.16,LN-1.06,26.3 # edges of the platform and of the island in the middle, end of both
def edge(r,k=14): return [((a,-r),(0,-1)) for a in np.linspace(AE,0,k)]+[((-r*math.sin(t),-r*math.cos(t)),(-math.sin(t),-math.cos(t))) for t in np.linspace(0,math.pi,25)[1:-1]]+[((a,r),(0,1)) for a in np.linspace(0,AE,k)]
up(FLOOR,[V3(x,LF_,z) for x,z in hx])
q=edge(RO)
for (p0,n0),(p1,n1) in zip(q,q[1:]):
    f=lambda p,n,d,y:R3(p[0]+n[0]*d,p[1]+n[1]*d,y);w0,w1=wall_at(np.array(p0),np.array(n0)),wall_at(np.array(p1),np.array(n1))
    up(FLOOR,[f(p0,n0,0,PF),f(p1,n1,0,PF),f(p1,n1,w1,PF),f(p0,n0,w0,PF)]);up(YEL,[f(p0,n0,.03,PF+.012),f(p1,n1,.03,PF+.012),f(p1,n1,.17,PF+.012),f(p0,n0,.17,PF+.012)])
    a,b=min(1.9,w0-.2),min(1.9,w1-.2);up(MAT_,[f(p0,n0,.17,PF+.008),f(p1,n1,.17,PF+.008),f(p1,n1,b,PF+.008),f(p0,n0,a,PF+.008)])
    g=[f(p0,n0,0,LF_),f(p1,n1,0,LF_),f(p1,n1,0,PF),f(p0,n0,0,PF)];face(CONC,g);face(CONC,g[::-1])
q=edge(RI)
for (p0,n0),(p1,n1) in zip(q,q[1:]):
    a,b=R3(*p0,PF),R3(*p1,PF);up(FLOOR,[a,b,R3(max(p1[0],0),0,PF),R3(max(p0[0],0),0,PF)]) if p0[0]!=p1[0] and max(p0[0],p1[0])>0 else up(FLOOR,[a,b,R3(0,0,PF)])
    g=[R3(*p0,LF_),R3(*p1,LF_),b,a];face(CONC,g);face(CONC,g[::-1])
for r0,r1 in((-RI,RI),): g=[R3(AE,r0,LF_),R3(AE,r1,LF_),R3(AE,r1,PF),R3(AE,r0,PF)];face(CONC,g);face(CONC,g[::-1])
loop=lambda r,y,m=9:[R3(26.5,-r,y),R3(0.,-r,y)]+[R3(-r*math.sin(t),-r*math.cos(t),y) for t in np.linspace(0,math.pi,m)[1:-1]]+[R3(0.,r,y),R3(26.5,r,y)]
for r,y,w,h in((LN+.55,RY+.62,.22,.34),(LN-.55,RY+.62,.22,.34)):
    q=loop(r,y)
    for a,b in zip(q,q[1:]): beam(BLUE,a,b,w,h)
for i in range(52): # drive tyres, on the outer side of the grip
    a=.6+i*1.0;s=1 if a<26 else -1;a=a if a<26 else a-26;c=R3(a,s*(LN+.28),RY+.40);EXTRA.append(lathe([(-.055,.05),(-.06,.145),(-.035,.17),(.035,.17),(.06,.145),(.055,.05)],MAT_,*c,20));EXTRA.append(lathe([(-.045,0),(-.045,.075),(.045,.075),(.045,0)],GAL,*c,12))
    a=.6+i*1.0;s=1 if a<26 else -1;a=a if a<26 else a-26;c=R3(a,s*(LN+.28),RY+.36);EXTRA.append(lathe([(-.06,0),(-.06,.17),(.06,.17),(.06,0)],MAT_,*c,10))
for a in np.arange(-3.5,27.5,3.4):
    beam(BLUE,R3(a,-7.2,RY+1.25),R3(a,7.2,RY+1.25),.24,.38)
    for k in(-LN-.55,LN+.55,-LN+.55,LN-.55): beam(BLUE,R3(a,k,RY+.75),R3(a,k,RY+1.1),.12)
for a in(-3.5,6.7,16.9,23.7):
    for k in(-6.6,6.6): beam(BLUE,R3(a,k,PF),R3(a,k,RY+1.1),.42)
def ring(r0,r1,y,m,nn=36,h=.12):
    for i in range(nn):
        t0,t1=i/nn*2*math.pi,(i+1)/nn*2*math.pi;q=lambda r,t,yy:R3(1.2+r*math.cos(t),r*math.sin(t),yy);face(m,[q(r0,t0,y),q(r1,t0,y),q(r1,t1,y),q(r0,t1,y)][::-1]);face(m,[q(r0,t0,y-h),q(r1,t0,y-h),q(r1,t1,y-h),q(r0,t1,y-h)]);face(m,[q(r1,t0,y-h),q(r1,t0,y),q(r1,t1,y),q(r1,t1,y-h)]);face(m,[q(r1,t1,y-h),q(r1,t1,y),q(r1,t0,y),q(r1,t0,y-h)])
ring(2.35,2.62,RY+.36,BLUE);ring(1.9,2.35,RY+.32,WOODW,36,.06);ring(0,.45,RY+.54,BLUE,14,.5)
for i in range(6): t=i*math.pi/3;beam(BLUE,R3(1.2+.4*math.cos(t),.4*math.sin(t),RY+.30),R3(1.2+2.0*math.cos(t),2.0*math.sin(t),RY+.30),.16)
for r in(LN-1.12,): # hand rail round the island
    q=loop(r,PF+.95)
    for a,b in zip(q,q[1:]): EXTRA.append(bar(tuple(a),tuple(b),.05,BLUE,2))
    for a in np.arange(.5,26,2.2):
        for s in(1,-1): EXTRA.append(bar(tuple(R3(a,s*r,PF)),tuple(R3(a,s*r,PF+.95)),.035,BLUE,1))
# timber roof seen from the platform: rafters under the boards, purlins and a tie beam at every fourth
for i,a in enumerate(np.arange(-5.,27.,1.6)):
    q=[]
    for k in np.arange(-9.5,9.6,.5):
        p=R3(a,k,0)+O;h=roofy(p[0],p[2])
        if h is not None and h>1068-O[1]: q.append(np.array([p[0]-O[0],h,p[2]-O[2]]))
    # one straight beam a side of the ridge
    if len(q)>4:
        m=max(range(len(q)),key=lambda k:q[k][1]);D=np.array([0,.11,0])
        for u,v in((q[0],q[m]),(q[-1],q[m])):
            if np.linalg.norm(u-v)>1: beam(LOG,u-D,v-D,.14,.22)
for k in(-7.6,-5.2,1.6,5.2):
    p,q=[R3(a,k,0)+O for a in(-5.,26.)];h=[roofy(c[0],c[2]) for c in(p,q)]
    if None not in h: p,q=[np.array([c[0]-O[0],y-.33,c[2]-O[2]]) for c,y in zip((p,q),h)];beam(LOG,p,q,.18,.22)
LAMP=mat('tlamp',0xffffff,.5);b=LAMP.node_tree.nodes['Principled BSDF'];b.inputs['Emission Color'].default_value=(1,.97,.9,1);b.inputs['Emission Strength'].default_value=2.2
for a in(2,9,16,23):
    for k in(-5.4,0,5.4): beam(LAMP,R3(a-1.6,k,RY+1.0),R3(a+1.6,k,RY+1.0),.14,.06)
# ---------- out
objs=[]
for k,(m,v,f_,uv) in C.items():
    me=bpy.data.meshes.new(k);me.from_pydata(v,[],f_);l=me.uv_layers.new(name='UV');l.data.foreach_set('uv',np.array(uv,'f').ravel());objs.append(obj(me,m,k))
root=group('terminal',objs+EXTRA)
export(OUT,export_image_format='JPEG',export_jpeg_quality=84,export_vertex_color='NONE')
if len(sys.argv)>3:
    for i,(c,l,f) in enumerate([((-807,1057.4,2119),(-814,1062.6,2094),28),((-787,1075,2030),(-805,1064,2060),30),((-803,1064.2,2049),(-806,1064.5,2076),20),((-840,1062,2112),(-817,1062,2090),28)]):
        if len(sys.argv)>4 and str(i) not in sys.argv[4]: continue
        render(f'{sys.argv[3]}{i}.jpg',P(*V3(*c)),P(*V3(*l)),900,600,f,8)
