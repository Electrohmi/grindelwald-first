"""The First Glider's stations. usage: glider_station.py out.glb [preview_prefix]
Schreckfeld: plan from the 10 cm aerial photo (membrane 10 x 9 m, stairs to the east, drive container to the south-east, rope past the south side of the hut),
look and proportions from photos: concrete base, larch slats, white membrane on steel arches, galvanised stair, pale container with a leaning mast.
First: only the leaning mast, its base and the loading platform with railings (aerial photo).
Origin = on the rope's plan line at the deck's level; x = north, y = up, z = east, down the line."""
import sys,os,math,tempfile,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy;from bl import *
from PIL import Image,ImageDraw,ImageFont
OUT=sys.argv[1];reset();rng=np.random.default_rng(3)
CONC=mat('concrete',0xb7b5ad,.95);STEEL=mat('steel',0x9aa1a5,.45,.55);DARK=mat('dark',0x4a5157,.55,.35);GRAT=mat('grating',0x6b7175,.6,.4);DOOR=mat('door',0x5a636b,.6);PANE=mat('pane',0x27323a,.08,.6)
BACK=mat('backing',0x3a2a20,.95);LARCH=[mat('larch%d'%i,c,.85) for i,c in enumerate((0xa9764f,0x8d5f42,0xb98a63,0x9b7d66))];TENT=mat('membrane',0xf6f5f1,.55);TENT.use_backface_culling=False
BOX=mat('container',0xd3d7da,.55,.1);BOXS=mat('container_side',0xaab0b5,.6,.1);TREAD=mat('tread',0x565c60,.8);YEL=mat('yellow',0xe8c21c,.6);RED=mat('redwheel',0xd1401f,.5);WOOD=mat('post',0xa87b4a,.9);RAILW=mat('raillog',0x7d6a55,.95);BLUE=mat('binblue',0x2456a0,.5)
def tex(n,w,h,draw):
    k=Image.new('RGB',(w,h));draw(ImageDraw.Draw(k));p=os.path.join(tempfile.gettempdir(),n+'.png');k.save(p);m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;b=t.nodes['Principled BSDF'];i=t.nodes.new('ShaderNodeTexImage');i.image=bpy.data.images.load(p);t.links.new(i.outputs[0],b.inputs['Base Color']);b.inputs['Roughness'].default_value=.6
    return m
F=lambda s,b=True:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf'%('-Bold' if b else ''),s)
def quad(p,m,uv=((0,0),(1,0),(1,1),(0,1))):
    me=bpy.data.meshes.new('q');me.from_pydata([P(*a) for a in p],[],[(0,1,2,3)]);l=me.uv_layers.new();[setattr(l.data[i],'uv',uv[i]) for i in range(4)];me.update();return obj(me,m,'q')
def led(d):
    d.rectangle((0,0,1024,128),fill=(38,48,44))
    for x in range(0,1024,8): d.line((x,0,x,128),fill=(30,38,35))
    d.text((120,22),'OPEN 10:00 - 16:30',font=F(74),fill=(60,235,120))
def board(d):
    d.rectangle((0,0,512,700),fill=(248,248,246));d.rectangle((0,0,512,92),fill=(35,66,140));d.text((24,24),'First Glider',font=F(42),fill=(255,255,255))
    for i,c in enumerate(((255,255,255),(255,255,255),(33,92,190),(33,92,190))): d.rounded_rectangle((24+i*120,112,124+i*120,226),8,fill=c,outline=(60,70,80),width=3)
    for i in(0,1): d.ellipse((60+i*120,130,84+i*120,154),fill=(20,20,20));d.rectangle((62+i*120,158,82+i*120,212),fill=(20,20,20))
    d.text((290,122),'i',font=F(80),fill='white');d.text((408,122),'!',font=F(80),fill='white')
    ban=lambda x,y,r:(d.ellipse((x-r,y-r,x+r,y+r),outline=(205,30,35),width=8),d.rectangle((x-5,y-14,x+5,y+16),fill=(25,25,25)),d.line((x-r*.68,y-r*.68,x+r*.68,y+r*.68),fill=(205,30,35),width=7))
    for i in range(6): ban(56+i*80,276,32)
    for j in range(3):
        for i in range(3): ban(290+i*82,420+j*88,36)
    for y in range(330,650,16):
        if y%80>12: d.line((24,y,200 if y%48 else 150,y),fill=(120,124,130),width=4)
    d.text((24,662),'83 km/h',font=F(24),fill=(35,66,140))
LED=tex('ledboard',1024,128,led);BOARD=tex('infoboard',512,700,board);YB=tex('yellowposter',128,160,lambda d:(d.rectangle((0,0,128,160),fill=(230,232,232)),d.rectangle((9,9,119,151),fill=(238,186,60)),[d.line((22,y,106,y),fill=(120,90,30),width=3) for y in range(30,140,14)]))
node=lambda n,obs:(lambda e:[setattr(o,'parent',e) for o in obs])(bpy.data.objects.new(n,None))
def join(n):
    obs=[o for o in bpy.data.objects if o.type=='MESH' and not o.name.startswith('NODE_')]
    for o in obs: # one shared UV layer, or the joined mesh loses the lettering
        if o.data.uv_layers: o.data.uv_layers[0].name='UVMap'
        else: o.data.uv_layers.new(name='UVMap')
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs:o.select_set(True)
    bpy.context.view_layer.objects.active=obs[0];bpy.ops.object.join();o=bpy.context.view_layer.objects.active;o.name='NODE_'+n;return o
# ---------------- leaning mast with ladder, sheave, service basket; foot at a, head at b, side = toward the ladder
def mast(a,b,basket=1):
    a=np.array(a,float);b=np.array(b,float);d=b-a;L=np.linalg.norm(d);u=d/L;q=np.array([1.,0,0]);q-=u*q.dot(u);q/=np.linalg.norm(q);w=np.cross(u,q)
    # box section, tapering
    vs=[];n=2
    for t,h in((0,.30),(1,.17)):
        for i,j in((-1,-1),(1,-1),(1,1),(-1,1)): vs.append(P(*(a+d*t+q*h*i*.8+w*h*j)))
    me=bpy.data.meshes.new('m');me.from_pydata(vs,[],[(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7),(0,3,2,1)]);obj(me,STEEL)
    for s in(-.2,.2): bar(tuple(a+q*(.62)+w*s+u*.3),tuple(a+q*.52+w*s+u*(L-.5)),.025,STEEL,2)
    for i in range(int((L-1)/.3)): t=.5+i*.3;bar(tuple(a+q*.6+w*-.2+u*t),tuple(a+q*.6+w*.2+u*t),.014,STEEL,1)
    for t in np.arange(1.,L-.5,1.6): bar(tuple(a+q*.2+u*t),tuple(a+q*.6+u*t),.018,STEEL,1)
    # sheave: rim, spokes, black cheek plates
    c=b+u*.35;R=.55;ring=[tuple(c+(q*0+np.array([0,1,0])*math.sin(k/28*2*math.pi)+np.array([0,0,1])*math.cos(k/28*2*math.pi))*R) for k in range(28)];tube(ring,.045,DARK,1,2,cyc=True,bez=False)
    for k in range(6):
        e=np.array([0,math.sin(k/6*2*math.pi),math.cos(k/6*2*math.pi)]);bar(tuple(c),tuple(c+e*R),.05,RED,1)
    for s in(-.12,.16): box(.03,1.25,.42,c[0]+s,c[1]+.12,c[2],DARK,.01,rx=.25)
    if basket:
        o=b+q*.95+np.array([0,-.35,0])
        box(.8,.05,.8,o[0],o[1],o[2],GRAT,0)
        for i in(-1,1):
            for j in(-1,1): bar((o[0]+i*.38,o[1],o[2]+j*.38),(o[0]+i*.38,o[1]+1.1,o[2]+j*.38),.02,STEEL,1)
        for h in(.55,1.1): tube([(o[0]+i*.38,o[1]+h,o[2]+j*.38) for i,j in((-1,-1),(1,-1),(1,1),(-1,1))],.02,STEEL,1,1,cyc=True,bez=False)
def railing(a,b,h=1.08,slats=True,step=.125):
    a=np.array(a,float);b=np.array(b,float);L=np.linalg.norm(b-a);n=max(1,round(L/1.6));up=np.array([0,1,0])
    bar(tuple(a+up*h),tuple(b+up*h),.024,STEEL,2);bar(tuple(a+up*.12),tuple(b+up*.12),.016,STEEL,1)
    for i in range(n+1): p=a+(b-a)*i/n;bar(tuple(p-up*.15),tuple(p+up*h),.026,STEEL,1)
    if slats:
        for i in range(1,int(L/step)): p=a+(b-a)*i*step/L;bar(tuple(p+up*.12),tuple(p+up*h),.008,STEEL,0)
# ================= Schreckfeld
# base: concrete, open grating to the west where the glider comes in
box(9.0,6.0,7.6,2.45,-3.13,.2,CONC,.02);box(9.1,.13,7.8,2.45,-.065,.2,GRAT,.01);box(9.0,.12,4.9,2.45,-.07,-6.05,GRAT,.01)
for x in(-1.9,6.8): bar((x,-6,-8.2),(x,-.1,-8.2),.08,STEEL,3);bar((x,-3.6,-3.6),(x,-.12,-7.6),.06,STEEL,2);bar((x,-.2,-3.6),(x,-.2,-8.4),.09,STEEL,2)
railing((6.9,0,3.9),(6.9,0,-8.4));railing((-1.95,0,3.9),(-1.95,0,-8.4));railing((-1.95,0,3.95),(1.6,0,3.95));railing((6.9,0,-8.4),(3.9,0,-8.4))
# hut: x 1.75..6.85, z .7..3.75, 2.75 high
x0,x1,z0,z1,H=1.75,6.85,.7,3.75,2.75
box(x1-x0-.10,H,z1-z0-.10,(x0+x1)/2,H/2,(z0+z1)/2,BACK,0);box(x1-x0+.16,.07,z1-z0+.16,(x0+x1)/2,H+.03,(z0+z1)/2,DARK,.01)
# openings: (wall, from, to, y0, y1, kind); the stair front is z1
front=[(2.35,3.45,1.05,2.15,'win'),(3.85,4.85,0.,2.18,'door'),(5.55,6.45,0.,2.18,'open')]
side=[(1.75,2.75,1.0,2.1,'win')]
def slats(axis,lo,hi,at,out,ops):
    n=int((hi-lo)/.098)
    for i in range(n):
        c=lo+.05+i*(hi-lo-.1)/(n-1);seg=[(.02,H-.02)]
        for a,b,y0,y1,_ in ops:
            if a-.05<c<b+.05: seg=[s for s in((.02,y0-.05),(y1+.05,H-.02)) if s[1]-s[0]>.1]
        for y0,y1 in seg:
            m=LARCH[rng.integers(4)];w,d=.052,.045
            box(w,y1-y0,d,c,(y0+y1)/2,at+out*.02,m,0) if axis=='x' else box(d,y1-y0,w,at+out*.02,(y0+y1)/2,c,m,0)
slats('x',x0,x1,z1,1,front);slats('x',x0,x1,z0,-1,[(3.0,4.1,0.,2.18,'')]);slats('z',z0,z1,x1,1,side);slats('z',z0,z1,x0,-1,[])
for a,b,y0,y1,k in front:
    c=(a+b)/2;w=b-a;h=y1-y0;y=(y0+y1)/2;box(w+.08,h+.08,.05,c,y,z1-.03,DARK,.01)
    if k=='win': box(w-.1,h-.1,.03,c,y,z1+.005,PANE,0);box(.05,h,.05,c,y,z1+.01,DARK,0)
    if k=='door': box(w-.08,h-.06,.05,c,y,z1+.005,DOOR,.01);box(w-.34,.95,.03,c,1.52,z1+.03,PANE,.0);box(.03,.14,.06,a+.14,1.05,z1+.06,STEEL,.005)
    if k=='open': box(w-.04,h-.04,.02,c,y,z1+.0,BACK,0);box(.05,h-.04,.85,b+.0,y,z1+.45,DOOR,.01);box(.02,.95,.6,b-.03,1.52,z1+.45,PANE,0)
for a,b,y0,y1,k in side: box(.05,y1-y0+.08,b-a+.08,x1-.03,(y0+y1)/2,(a+b)/2,DARK,.01);box(.03,y1-y0-.1,b-a-.1,x1+.005,(y0+y1)/2,(a+b)/2,PANE,0);box(.05,y1-y0,.05,x1+.01,(y0+y1)/2,(a+b)/2,DARK,0)
box(1.1,2.18,.05,3.55,1.09,z0,DOOR,.01)
box(2.35,.34,.12,4.85,2.52,z1+.12,DARK,.01);quad([(3.7,2.37,z1+.185),(6.0,2.37,z1+.185),(6.0,2.67,z1+.185),(3.7,2.67,z1+.185)],LED)
quad([(5.0,1.25,z1+.06),(5.4,1.25,z1+.06),(5.4,1.8,z1+.06),(5.0,1.8,z1+.06)],YB)
# stair: 12 risers, 3.3 m wide, open treads, handrails left, middle, right
sx0,sx1,zt,n,rise,run=2.5,5.8,3.95,13,.17,.285
for i in range(n):
    y=-(i+1)*rise+.0;z=zt+run*(i+.5);box(sx1-sx0,.045,.29,(sx0+sx1)/2,y,z,TREAD,.004);box(sx1-sx0,.05,.02,(sx0+sx1)/2,y,z+.145,STEEL,0)
    if i in(3,9): box((sx1-sx0)/2-.1,.052,.024,(sx0*3+sx1)/4,y,z+.148,YEL,0)
yb,zb=-n*rise,zt+run*n
for x in(sx0,(sx0+sx1)/2,sx1): box(.03,.24,math.hypot(yb,run*n)+.1,x,yb/2-.08,(zt+zb)/2,STEEL,0,rx=math.atan2(-yb,run*n))
for x in(sx0-.03,sx1+.03):
    a=np.array([x,0,zt]);b=np.array([x,yb+.05,zb-.1]);railing(a,b,1.0)
    bar((x,yb-.8,zb-.1),(x,yb+1.05,zb-.1),.035,STEEL,2);bar((x,-.2,zt),(x,1.0,zt),.03,STEEL,2)
mx=(sx0+sx1)/2;tube([(mx,yb,zb-.15),(mx,yb+1.0,zb-.15),(mx,.98,zt),(mx,.98,zt-.12),(mx,0,zt-.12)],.024,STEEL,2,2,bez=False)
for t in(.35,.7): bar((mx,yb*t,zt+run*n*t),(mx,yb*t+1.0,zt+run*n*t),.022,STEEL,1)
# information board on two posts at the foot, on the right hand of whoever arrives
bx=5.75
for x in(bx-.35,bx+.35): bar((x,-3.2,zb+.25),(x,-.45,zb+.25),.035,WOOD,2)
box(1.0,1.37,.03,bx,-1.05,zb+.29,STEEL,.004);quad([(bx-.49,-1.72,zb+.31),(bx+.49,-1.72,zb+.31),(bx+.49,-.38,zb+.31),(bx-.49,-.38,zb+.31)],BOARD)
# ---- membrane: corners from the aerial photo, arches front and back, taut hollow edges
Hc=3.02;F2,F1,N1,B1,L2,L1=[np.array(p,float) for p in((1.55,Hc,4.35),(7.2,Hc,4.15),(7.4,Hc+.05,-2.4),(.6,Hc+.95,-5.4),(-2.75,Hc+.35,-4.8),(-2.35,Hc+.05,1.2))]
arch=lambda a,b,r,t,bow=0:a+(b-a)*t+np.array([0,r*4*t*(1-t),bow*4*t*(1-t)])
def back(t): # north corner to south-west corner, over the incoming rope
    return arch(N1,L2,1.75,t,-.75)
def left(t): # south-west corner, south corner, hollow edge to the front arch
    if t<.6: return arch(L2,L1,-.12,t/.6)+np.array([.25*math.sin(t/.6*math.pi),0,0])
    q=(t-.6)/.4;return arch(L1,F2,-.10,q)+np.array([.35*math.sin(q*math.pi),0,-.35*math.sin(q*math.pi)])
right=lambda t:arch(N1,F1,-.10,t)-np.array([.30*math.sin(t*math.pi),0,0])
front_=lambda t:arch(F1,F2,1.35,t,.12)
nu,nv=28,20;V=[];uvs=[]
for j in range(nv+1):
    v=j/nv
    for i in range(nu+1):
        u=i/nu;c=(1-v)*back(u)+v*front_(u)+(1-u)*right(v)+u*left(v)-((1-u)*(1-v)*N1+u*(1-v)*L2+(1-u)*v*F1+u*v*F2);c=c+np.array([0,.38*math.sin(math.pi*u)*math.sin(math.pi*v),0]);V.append(P(*c))
me=bpy.data.meshes.new('tent');me.from_pydata(V,[],[(j*(nu+1)+i,j*(nu+1)+i+1,(j+1)*(nu+1)+i+1,(j+1)*(nu+1)+i) for j in range(nv) for i in range(nu)]);o=smooth(obj(me,TENT,'tent'),60);q=o.modifiers.new('s','SOLIDIFY');q.thickness=.03;o=apply(o);smooth(o,50)
gv=lambda i,j:tuple((lambda c:(c.x,c.z,-c.y))(V[j*(nu+1)+i]))
for j in(0,nv//2,nv): tube([tuple(np.array(gv(i,j))-(0,.07,0)) for i in range(0,nu+1,2)],.055,DARK,1,2,bez=False)
hem=[gv(i,nv) for i in range(nu+1)];tube(hem,.05,TENT,1,2,bez=False)
for j in(0,nv//2,nv): a,b=gv(0,j),gv(nu,j);bar((a[0]-.1,a[1]-.1,a[2]),(b[0]+.1,b[1]-.1,b[2]),.022,STEEL,1)
for p,f in((L2,-.1),(L1,-.1),(N1,-.1)): 
    x=min(max(p[0],-1.98),6.92);bar((x,f-(0 if p is not L2 else .1),p[2]),(p[0],p[1]-.05,p[2]),.06,STEEL,3)
for p in(F2,F1): bar((min(p[0],6.7) if p is F1 else 1.85,H,3.6),tuple(p-(0,.04,0)),.045,STEEL,2)
for i in(5,11,17,23): p=np.array(gv(i,nv));bar(tuple(p-(0,.06,.05)),(p[0],H+.05,3.5),.035,DARK,1);box(.09,.24,.22,p[0],p[1]-.12,p[2]-.05,STEEL,.01)
bar((-1.95,.1,1.1),(-2.3,Hc,-4.5),.008,DARK,0);bar((-2.0,.1,-4.6),(-2.3,Hc,1.1),.008,DARK,0)
# ---- drive container with pleated cover and mast, x -2.0..2.3, z 6.7..11
cx,cz,cw,cd,ct=.15,8.95,4.3,4.4,.95;cb=ct-3.3
box(cw,3.3,cd,cx,ct-1.65,cz,BOX,.02);box(cw+.02,.08,cd+.02,cx,ct-.02,cz,STEEL,.01)
for s in(-.17,.17): box(.012,3.1,.012,cx+cw*s,ct-1.65,cz+cd/2+.004,BOXS,0);box(.012,3.1,.012,cx-cw/2-.004,ct-1.65,cz+cd*s,BOXS,0)
box(.012,3.2,cd-.05,cx+cw/2+.004,ct-1.65,cz,BOXS,0)
box(1.0,2.1,.07,cx+cw/2-.62,ct-2.05,cz+cd/2+.03,BOX,.01);box(.05,.12,.06,cx+cw/2-1.0,ct-2.1,cz+cd/2+.09,DARK,.005);box(.3,.42,.01,cx+cw/2-.62,ct-1.75,cz+cd/2+.072,BLUE,0);box(.2,.3,.01,cx+cw/2-.62,ct-1.3,cz+cd/2+.072,TENT,0)
box(cw-.6,.25,cd-.6,cx,cb-.1,cz,CONC,0);box(1.1,.05,.5,cx+cw/2-.6,cb-.05,cz+cd/2+.35,STEEL,.01)
box(.30,.85,.24,cx+cw/2+.25,cb+.42,cz+cd/2-.2,RED,.03);box(.6,1.0,.6,cx+cw/2+.6,cb+.5,cz+cd/2-.8,BLUE,.03)
# pleats: a leaning bellows from the roof up to the mast's knee
m0=np.array([.55,ct+.05,8.6]);m1=np.array([1.75,ct+7.6,7.3]);k=m0+(m1-m0)*.2
nb=26;VV=[];
for i in range(nb+1):
    a=math.pi*i/nb;r=1.35 if i%2 else 1.2;VV.append((np.array([-.55,ct+.02,8.6])+np.array([-math.sin(a)*r*.9,0,-math.cos(a)*r]),k+np.array([-math.sin(a)*.30,0,-math.cos(a)*.34])))
fs=[(2*i,2*i+2,2*i+3,2*i+1) for i in range(nb)];pts=[P(*q) for ab in VV for q in ab];me=bpy.data.meshes.new('pl');me.from_pydata(pts,[],fs);o=obj(me,TENT);q=o.modifiers.new('s','SOLIDIFY');q.thickness=.02;apply(o)
quad([(-.55,ct+.03,8.6+1.35),(.75,ct+.03,8.6+1.2),tuple(k+(.3,0,.34)),tuple(k+(0,0,.36))],TENT);quad([(.75,ct+.03,8.6-1.2),(-.55,ct+.03,8.6-1.35),tuple(k+(0,0,-.36)),tuple(k+(.3,0,-.34))],TENT)
mast(m0,m1)
for s in(-.2,.2): bar((cx+cw/2+.06,cb+.3,cz-.7+s),(cx+cw/2+.06,ct+1.2,cz-.7+s),.022,STEEL,1)
for i in range(12): bar((cx+cw/2+.06,cb+.5+i*.3,cz-.9),(cx+cw/2+.06,cb+.5+i*.3,cz-.5),.013,STEEL,1)
base=join('lower')
# ================= First: mast base, mast, loading platform (origin on the rope at the mast head, ground level; x north, z down the line)
mast((7.7,1.0,-3.6),(.55,10.9,-.4));box(3.0,2.6,2.6,8.2,-.3,-3.8,BLUE,.03);box(3.05,.1,2.65,8.2,1.02,-3.8,STEEL,.01)
top=join('upper')
for o in(base,top):
    if len(o.data.polygons)==0: raise SystemExit('empty')
    print(o.name,len(o.data.polygons),[tuple(round(c,1) for c in v) for v in(o.bound_box[0],o.bound_box[6])],[m.name for m in o.data.materials])
if len(sys.argv)>2:
    top.hide_render=True
    for i,(c,l,le) in enumerate((((5,.2,22),(2.8,.6,0),32),((14,2.5,20),(2.5,0,4),32),((-9,6,-14),(1,.5,2),30),((4.1,-.4,11.5),(4,1.3,3),24))): render(f'{sys.argv[2]}{i}.jpg',P(*c),P(*l),640,560,le,8)
    top.hide_render=False
bpy.ops.object.select_all(action='SELECT');bpy.ops.export_scene.gltf(filepath=OUT,export_format='GLB',use_selection=True,export_image_format='AUTO',export_apply=True)
