"""ABDeh 8/8 of the Berner Oberland-Bahn, three cars, 50 m: outside, passenger room and cab. Built after the maker's side drawing and photographs of the real thing.
python3 tools/train.py out.glb [shot]     x left, y up from the top of the rails, z towards Grindelwald, 0 = middle of the train"""
import sys,os,math;sys.path.insert(0,os.path.dirname(__file__))
from bl import *
import bpy
out=sys.argv[1];shot=sys.argv[2] if len(sys.argv)>2 else None;reset()
BLUE=mat('blue',0x16306f,.32);YEL=mat('yellow',0xf2c31a,.35);GREY=mat('grey',0x7d8184,.5);LG=mat('door',0xb9c4cb,.4);WHITE=mat('white',0xe9edef,.45);BLK=mat('black',0x0d0f11,.55);DARK=mat('under',0x23262a,.8);STEEL=mat('steel',0x8b8f91,.45,.6)
TINT=mat('tint',0x10161b,.06,0,.60);TINT.use_backface_culling=True;CAB=mat('tintcab',0x0c1115,.06,0,.80);CAB.use_backface_culling=True
LINE=mat('lining',0xd3d6d4,.7);CEIL=mat('ceiling',0xeceeed,.7);FLOOR=mat('floor',0x3c4146,.85);SEAT=mat('fabric',0x24498c,.95);SEAT2=mat('fabric2',0x17305f,.95);SHELL=mat('shell',0x8d9296,.6);RUB=mat('rubber',0x17191b,.8);POLE=mat('pole',0xe3b71c,.4);TABLE=mat('table',0xa98457,.5);LAMP=mat('lamp',0xfff6dc,.3);LED=mat('led',0xff7a1a,.4);RED=mat('first',0xb02a2a,.9)
W=1.325;WI=1.215
def mesh(v,f,m,sm=False):
    me=bpy.data.meshes.new('m');me.from_pydata([P(*p) for p in v],[],f);me.update();o=obj(me,m)
    return smooth(o,30) if sm else o
def quad(a,b,c,d,m): return mesh([a,b,c,d],[(0,1,2,3)],m)
def facing(o,n):
    """turn the faces of a flat piece so that they look along n (game space)"""
    N=P(*n)
    for p in o.data.polygons:
        if p.normal.dot(N)<0: p.flip()
    o.data.update();return o
def sheet(x,z0,z1,cols,holes,q,extra=()):
    """a side wall at x: cols = [(y0,y1,material)], left open at the holes (z0,z1,y0,y1)"""
    zs=sorted({z0,z1,*[v for h in holes for v in h[:2] if z0<v<z1]});ys=sorted({v for c in cols for v in c[:2]}|{v for h in holes for v in h[2:4]});by={}
    for a,b in zip(zs,zs[1:]):
        for c,d in zip(ys,ys[1:]):
            m=(a+b)/2,(c+d)/2
            if any(h[0]<m[0]<h[1] and h[2]<m[1]<h[3] for h in holes): continue
            k=[t[2] for t in cols if t[0]<m[1]<t[1]]
            if k: by.setdefault(k[0],[]).append((a,b,c,d))
    r=[]
    for m,L in by.items():
        v=[];f=[]
        for a,b,c,d in L: n=len(v);v+=[(x,c,a),(x,c,b),(x,d,b),(x,d,a)];f.append((n,n+1,n+2,n+3))
        r.append(facing(mesh(v,f,m),(q,0,0)))
    return r
def rr(z0,z1,y0,y1,r,n=5):
    p=[]
    for cz,cy,a in((z1-r,y1-r,0),(z0+r,y1-r,90),(z0+r,y0+r,180),(z1-r,y0+r,270)):
        for k in range(n+1): t=math.radians(a+90*k/n);p.append((cz+r*math.cos(t),cy+r*math.sin(t)))
    return p
def ring(x,o,i,m,q): 
    n=len(o);return facing(mesh([(x,y,z) for z,y in o]+[(x,y,z) for z,y in i],[(k,(k+1)%n,n+(k+1)%n,n+k) for k in range(n)],m),(q,0,0))
def pane(x,p,m,q): return facing(mesh([(x,y,z) for z,y in p],[tuple(range(len(p)))],m),(q,0,0))
def window(q,z0,z1,y0,y1,slide=True):
    r=[ring(q*(W+.006),rr(z0-.045,z1+.045,y0-.045,y1+.045,.09),rr(z0+.03,z1-.03,y0+.03,y1-.03,.09),RUB,q),pane(q*(W-.02),rr(z0,z1,y0,y1,.05),TINT,q)]
    v=[];f=[];a=rr(z0-.01,z1+.01,y0-.01,y1+.01,.05);b=rr(z0+.03,z1-.03,y0+.03,y1-.03,.09);n=len(a)
    r.append(mesh([(q*W,y,z) for z,y in b]+[(q*(WI-.01),y,z) for z,y in b],[(k,(k+1)%n,n+(k+1)%n,n+k) for k in range(n)],RUB))
    r.append(ring(q*(WI-.012),rr(z0-.07,z1+.07,y0-.07,y1+.07,.10),b,LINE,-q))
    if slide: r+=[box(.022,.024,z1-z0-.04,q*(W-.06),y1-.20,(z0+z1)/2,RUB,0),box(.02,.016,.12,q*(W-.078),y1-.185,(z0+z1)/2,STEEL,0)] # the upper part slides open for photographs
    return r
def door(q,zc,w,y0,y1,wins,name,h=2.0):
    """two leaves; on the right side of the train they are pieces of their own"""
    for k in(-1,1):
        z=zc+k*w/4;hw=w/4-.006;wy=(y0+wins[0],y1-wins[1]);ho=[(z-hw+.11,z+hw-.11,*wy)]
        g=sheet(q*(W+.004),z-hw,z+hw,[(y0,y1,LG)],ho,q)+sheet(q*(W-.045),z-hw,z+hw,[(y0,y1,LG)],ho,-q)
        o,i=rr(z-hw+.09,z+hw-.09,wy[0]-.02,wy[1]+.02,.09),rr(z-hw+.125,z+hw-.125,wy[0]+.015,wy[1]-.015,.08)
        g+=[ring(q*(W+.010),o,i,RUB,q),ring(q*(W-.051),o,i,RUB,-q),pane(q*(W-.004),i,TINT,q),box(.05,y1-y0,.018,q*(W-.02),(y0+y1)/2,z-k*(hw+.0),RUB,0),box(.03,.07,.07,q*(W-.06),y0+1.0,z-k*(hw-.08),POLE,.01)]
        if name: group(f'{name}{"ab"[k>0]}',g,(0,0,zc))
        else: STAT.extend(g)
def seat(x,y,z,d,first=False):
    m,m2=(RED,SEAT2) if first else(SEAT,SEAT2)
    return[box(.44,.11,.46,x,y+.43,z+d*.02,m,.03,seg=1),box(.43,.62,.10,x,y+.78,z-d*.25,m,.03,rx=-d*.14,seg=1),box(.30,.17,.09,x,y+1.16,z-d*.305,m2,.03,rx=-d*.14,seg=1),box(.45,.72,.035,x,y+.78,z-d*.305,SHELL,.01,rx=-d*.14,seg=1),box(.40,.07,.30,x,y+.33,z,SHELL,0)]
def bay(z0,z1,y,sides=(1,-1),first=False,aisle=True):
    """four seats face to face on either side of the aisle, a little table at the window, a rack above"""
    r=[]
    for q in sides:
        for x in((.96,.50) if aisle and not first else (.90,)): r+=seat(q*x,y,z0+.33,1,first)+seat(q*x,y,z1-.33,-1,first)
        r+=[box(.26,.025,.46,q*1.08,y+.72,(z0+z1)/2,TABLE,.01,seg=1),box(.05,.10,.10,q*1.19,y+.66,(z0+z1)/2,STEEL,0)]
    return r
def rack(z0,z1,q,y):
    return [box(.36,.012,z1-z0,q*1.02,y,(z0+z1)/2,mat('glass',0xd8e4e8,.1,0,.35),0),bar((q*.84,y+.02,z0),(q*.84,y+.02,z1),.016,STEEL,2)]+[box(.36,.03,.02,q*1.02,y-.02,z,STEEL,0) for z in(z0+.02,(z0+z1)/2,z1-.02)]
def shellcar(z0,z1,high,wins,doors,bog,roofz=None):
    """z0..z1 the straight part; high: stretches with the raised floor; doors (centre, width, y0, y1, windows, animated)"""
    g=[];ho=[(a,b,c,d) for a,b,c,d in wins];dh=[(c-w/2,c+w/2,y0,y1) for c,w,y0,y1,_,_ in doors]
    for q in(1,-1):
        cut=[(b-1.72,b+1.72,.0,.82) for b in bog]
        g+=sheet(q*W,z0,z1,[(.32,1.60,BLUE),(1.60,2.76,YEL),(2.76,3.13,BLUE)],ho+dh+cut,q)
        for a,b,c,d in wins: g+=window(q,a,b,c,d)
        g+=[box(.03,.66,3.44,q*(W-.075),.72,b,DARK,0) for b in bog]
        # two white lines low on the side, broken in places as on the real cars
        ex=sorted([(a-.03,b+.03) for a,b,_,_ in dh]);p=z0+.02;runs=[]
        for a,b in ex+[(z1-.02,0)]:
            if a-p>.3: runs.append((p,a))
            p=b
        if TXT: runs=[r for a,b in runs for r in([(a,TXT[0]),(TXT[1],b)] if a<TXT[0]<b else [(a,b)])]
        for a,b in runs:
            for s,e in([(a,b)] if b-a<3 else [(a,b-1.15),(b-1.02,b-.70),(b-.60,b)]): g+=[facing(quad(*[(q*(W+.008),y,z) for y,z in((.93,s),(.93,e),(1.05,e),(1.05,s))],WHITE),(q,0,0)),facing(quad(*[(q*(W+.008),y,z) for y,z in((.84,s),(.84,e),(.875,e),(.875,s))],WHITE),(q,0,0))]
        # inside lining with the floor it stands on
        g+=sheet(q*WI,z0,z1,[(.42,2.98,LINE)],ho+dh,-q);g.append(box(.03,.10,z1-z0,q*1.19,2.95,(z0+z1)/2,CEIL,0))
        for a,b,c,d in dh: g+=[box(.12,d-c,.03,q*1.27,(c+d)/2,z,LINE,0) for z in(a-.012,b+.012)]+[box(.14,.03,b-a,q*1.26,d+.01,(a+b)/2,LINE,0),box(.05,.05,b-a+.1,q*(W+.01),d+.05,(a+b)/2,RUB,0)]
    # roof, ceiling, floor
    cr=[(W,2.95),(W,3.13),(1.27,3.20),(1.03,3.46),(.8,3.52),(0,3.54)];pr=[(x,y) for x,y in cr[1:]]+[(-x,y) for x,y in cr[-2:0:-1]];n=len(pr)
    v=[(x,y,z) for z in(z0,z1) for x,y in pr];g.append(facing(mesh(v,[(k,k+1,n+k+1,n+k) for k in range(n-1)],GREY),(0,1,0)))
    for q in(1,-1): g.append(bar((q*(W-.01),3.13,z0),(q*(W-.01),3.13,z1),.035,BLUE,2))
    cl=[(WI,2.92),(1.0,3.08),(.75,3.14),(-.75,3.14),(-1.0,3.08),(-WI,2.92)];v=[(x,y,z) for z in(z0,z1) for x,y in cl];g.append(facing(mesh(v,[(k,k+1,6+k+1,6+k) for k in range(5)],CEIL),(0,-1,0)))
    for q in(1,-1): g.append(box(.14,.02,z1-z0-.3,q*.62,3.13,(z0+z1)/2,LAMP,0))
    p=z0
    for a,b in sorted(high)+[(z1,z1)]:
        if a>p: g+=[box(2.44,.04,a-p,0,.40,(a+p)/2,FLOOR,0)]
        if b>a: g+=[box(2.44,.04,b-a,0,1.08,(a+b)/2,FLOOR,0)]
        for e,s in((a,-1),(b,1)):
            if z0<e<z1 and b>a:
                g+=[box(.72,.68,.03,q*.86,.74,e-s*.0,LINE,0) for q in(1,-1)]
                for k in range(3): g+=[box(1.0,.17,.26,0,.42+.17*k+.085-.0,e+s*(.13+.26*(2-k)),FLOOR,0),box(1.0,.012,.03,0,.42+.17*(k+1)+.004,e+s*(.245+.26*(2-k)),POLE,0)]
                for q in(1,-1): g+=[bar((q*.52,1.08,e),(q*.52,2.95,e),.018,POLE,3),box(.66,1.0,.012,q*.87,1.62,e,mat('glass',0xd8e4e8,.1,0,.35),0)]
        p=b
    for a,b in zip([z0]+[x+1.8 for x in bog],[x-1.8 for x in bog]+[z1]):
        if b-a>.5: g.append(box(2.3,.26,b-a,0,.27,(a+b)/2,DARK,.02,seg=1))
    return g
def bogie(z,n):
    g=[]
    for a in(-1.27,1.27):
        for q in(1,-1): g+=[lathe([(-.05,0),(-.05,.42),(.05,.42),(.05,.12),(.09,.10),(.09,0)] if q>0 else[(.05,0),(.05,.42),(-.05,.42),(-.05,.12),(-.09,.10),(-.09,0)],STEEL,q*.535,.42,z+a,24)]
        g+=[bar((-.8,.42,z+a),(.8,.42,z+a),.07,DARK,2),lathe([(-.06,0),(-.06,.33),(.06,.33),(.06,0)],DARK,0,.42,z+a,18)]
        for q in(1,-1): g+=[box(.16,.24,.30,q*.84,.42,z+a,DARK,.02,seg=1),box(.12,.10,.30,q*.86,.60,z+a,STEEL,.02,seg=1)]
    for q in(1,-1): g+=[box(.12,.20,2.2,q*.84,.62,z,DARK,.03,seg=1),lathe([(-.12,0),(-.12,.17),(.12,.17),(.12,0)],RUB,q*.80,.80,z,14),box(.08,.10,.7,q*.80,.20,z,STEEL,.01,seg=1)]
    g.append(box(1.5,.18,.5,0,.66,z,DARK,.03,seg=1));group(n,g,(0,0,z))
def boxes(L): 
    g=[]
    for a,b,w,h in L: g+=[box(w,h,b-a,0,3.50+h/2,(a+b)/2,GREY,.06),box(w-.3,.02,b-a-.3,0,3.51+h,(a+b)/2,mat('vent',0x4c5053,.8),0)]
    return g
def panto(z,d,up):
    g=[box(1.2,.10,1.3,0,3.62,z,DARK,.02,seg=1)]+[lathe([(-.03,.0),(-.03,.05),(.18,.05),(.18,0)],RED,q*.45,3.57,z+e,8) for q in(1,-1) for e in(-.5,.5)]
    y=5.27 if up else 3.95;k=(z-d*.85,3.72+(y-3.72)*.48) if up else(z-d*1.0,3.80)
    g+=[bar((q*.30,3.70,z+d*.4),(q*.18,k[1],k[0]),.028,STEEL,3) for q in(1,-1)]+[bar((q*.16,k[1],k[0]),(q*.42,y-.05,z+d*.12),.020,STEEL,3) for q in(1,-1)]+[bar((-.2,k[1],k[0]),(.2,k[1],k[0]),.03,STEEL,3)]
    for e in(-.14,.14): g+=[tube([(-.82,y-.16,z+d*.12+e),(-.62,y-.01,z+d*.12+e),(0,y,z+d*.12+e),(.62,y-.01,z+d*.12+e),(.82,y-.16,z+d*.12+e)],.022,DARK,4,2)]
    g+=[bar((q*.42,y-.05,z+d*.12-.16),(q*.42,y-.05,z+d*.12+.16),.016,STEEL,2) for q in(1,-1)];return g
def nose(s):
    """the end with the driver's cab; s=1 at the Grindelwald end"""
    ZB=21.6;pf=[(.34,24.22),(.62,24.38),(.95,24.44),(1.25,24.43),(1.74,24.34),(1.80,24.31),(2.1,24.13),(2.5,23.86),(2.94,23.52),(3.02,23.45),(3.12,23.33),(3.28,23.05),(3.40,22.72),(3.49,22.2),(3.53,ZB)]
    fx=[0,.2,.4,.6,.72,.775,.84,.90,.95,.985,1];fx=[-a for a in fx[:0:-1]]+fx;R=.85;N=3.2
    wy=lambda y:W if y<=2.95 else W-.055*(y-2.95)/.25 if y<3.2 else 1.27-.24*(y-3.2)/.26 if y<3.46 else 1.03-.23*(y-3.46)/.07
    zz=lambda f,z:z-min(R,max(0,z-ZB))*(1-(1-abs(f)**N)**(1/N));by={}
    pt=lambda i,f:(f*wy(pf[i][0]),pf[i][0],s*zz(f,pf[i][1]))
    for i in range(len(pf)-1):
        y=(pf[i][0]+pf[i+1][0])/2
        for a,b in zip(fx,fx[1:]):
            f=abs(a+b)/2
            m=BLUE if y<1.25 else (YEL if y<1.77 else BLK if y<1.80 else CAB if y<2.94 else GREY if y<3.02 or y>3.28 else BLK if f<.72 else GREY) if f<.775 else GREY
            L=by.setdefault(m,([],[]));n=len(L[0]);L[0].extend([pt(i,a),pt(i,b),pt(i+1,b),pt(i+1,a)]);L[1].append((n,n+1,n+2,n+3))
    g=[]
    for m,(v,f) in by.items():
        o=facing(mesh(v,f,m),(0,.35,s));bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.0004);bm.to_mesh(o.data);bm.free();g.append(smooth(o,35))
    # the cheeks between the rounded front and the straight side
    for q in(1,-1):
        by={}
        for i in range(len(pf)-1):
            (y0,z0),(y1,z1)=pf[i],pf[i+1];ym=(y0+y1)/2;e0,e1=max(ZB,z0-R),max(ZB,z1-R)
            for a,b,m in((0,.16,GREY if ym>1.25 else BLUE),(.16,1,GREY if ym>3.13 else YEL if 1.55<ym<1.79 else BLUE)):
                if e0==ZB and e1==ZB: continue
                t=lambda e,k:e+(ZB-e)*(k if k!=.16 else min(1,.22/max(.01,e-ZB)));L=by.setdefault(m,([],[]));n=len(L[0]);L[0].extend([(q*wy(y0),y0,s*t(e0,a)),(q*wy(y0),y0,s*t(e0,b)),(q*wy(y1),y1,s*t(e1,b)),(q*wy(y1),y1,s*t(e1,a))]);L[1].append((n,n+1,n+2,n+3))
        g+=[facing(mesh(v,f,m),(q,0,0)) for m,(v,f) in by.items()]
        c=[(21.80,1.86),(23.18,1.86),(23.10,2.12),(22.86,2.48),(22.52,2.80),(22.38,2.86),(21.80,2.86)];x=q*(W+.007);g.append(facing(mesh([(x,y,s*z) for z,y in c],[tuple(range(7))],CAB),(q,0,0)))
        co=[(21.74,1.80),(23.28,1.80),(23.17,2.16),(22.91,2.54),(22.55,2.87),(22.40,2.92),(21.74,2.92)];g.append(facing(mesh([(x,y,s*z) for z,y in co]+[(x,y,s*z) for z,y in c],[(k,(k+1)%7,7+(k+1)%7,7+k) for k in range(7)],RUB),(q,0,0)))
        g+=[box(.03,1.02,.05,q*(W+.012),2.36,s*22.40,RUB,0),box(.05,.05,.30,q*(W+.10),2.42,s*22.9,RUB,.01),box(.09,.36,.20,q*(W+.18),2.36,s*22.98,RUB,.04)]
        for y0,y1 in((.93,1.05),(.84,.875)): g.append(facing(quad(*[(q*(W+.008),y,s*z) for y,z in((y0,ZB),(y0,23.2),(y1,23.2),(y1,ZB))],WHITE),(q,0,0)))
        # lamps, coupler, fenders
        for k,(x,m) in enumerate(((.84,LAMP),(.62,LAMP))): g+=[tubez(q*x,1.50,s*(zz(x/W,24.38)-.05),s,.105,.10,RUB),tubez(q*x,1.50,s*(zz(x/W,24.38)+.0),s,.075,.06,m)]
        g+=[box(.42,.30,.35,q*.80,.62,s*24.22,DARK,.05)]+[box(.40,.025,.04,q*.80,.52+.07*k,s*24.42,GREY,0) for k in range(4)]
    g+=[box(.34,.28,.55,0,.62,s*24.60,DARK,.05),box(.22,.16,.30,0,.62,s*24.92,STEEL,.03),box(2.3,.14,.3,0,.27,s*24.05,GREY,.04),box(.55,.24,.30,0,.86,s*24.30,DARK,.03)]
    for k in(-1,0,1): g.append(facing(mesh([(k*.17-.075,1.05,s*(24.45)),(k*.17+.075,1.05,s*24.45),(k*.17,1.17,s*24.45)],[(0,1,2)],WHITE),(0,0,s)))
    g.append(text('322',.17,-s*.58,1.03,s*(zz(.50,24.44)+.03),WHITE,ry=(0 if s>0 else math.pi)-.10))
    g.append(text('R61  Grindelwald',.13,0,3.09,s*23.42,LED,ry=0 if s>0 else math.pi,rx=0))
    # the cab
    g+=[box(2.44,.04,3.0,0,1.08,s*22.9,FLOOR,0),box(2.42,2.02,.05,0,2.1,s*21.62,LINE,0),box(2.0,.5,.45,0,1.42,s*23.55,mat('desk',0x33373b,.8),.08,rx=-s*.12),box(2.0,.05,.95,0,1.79,s*23.62,mat('desk',0x33373b,.8),.02  ,rx=0)]
    SC=mat('screen',0x1d4a63,.3)
    for x in(-.42,0,.42): g+=[box(.32,.22,.03,x,1.91,s*23.66,RUB,.01,rx=-s*.5),box(.27,.17,.01,x,1.915,s*23.635,SC,0,rx=-s*.5)]
    g+=[box(.05,.16,.05,q*.72,1.86,s*23.35,RUB,.01) for q in(1,-1)]+[box(2.2,.05,1.3,0,3.0,s*22.25,CEIL,0)]
    return g
def tubez(x,y,z,s,r,l,m): return bar((x,y,z-s*l/2),(x,y,z+s*l/2),r,m,4)
def bellows(z):
    g=[]
    for k in range(5):
        w=1.24-(k&1)*.05;t=z-.24+.12*k;g+=[box(.10,2.75,.07,q*w,1.75,t,RUB,0) for q in(1,-1)]+[box(2*w,.10,.07,0,3.12,t,RUB,0),box(2*w,.08,.07,0,.38,t,RUB,0)]
    return g
STAT=[];TXT=None
def ends(z,high):
    y=1.10 if high else .42;return[box(.52,3.02-y,.05,q*.96,(3.02+y)/2,z,LINE,0) for q in(1,-1)]+[box(1.42,3.0-(y+2.0),.05,0,(3.0+y+2.0)/2,z,LINE,0)]
def name(q,z,s): return[text(s,.30,q*(W+.010),.86,z,WHITE,ry=q*math.pi/2)]
def peaks(q,z): return[facing(mesh([(q*(W+.010),.93,z+k*.24-.11),(q*(W+.010),.93,z+k*.24+.11),(q*(W+.010),1.13,z+k*.24)],[(0,1,2)],WHITE),(q,0,0)) for k in(-1,0,1)]
D=lambda c,anim:(c,1.34,.34,2.70,(.45,.22),anim)
HW=lambda *z:[(a,b,1.88,2.84) for a,b in z];LW=lambda *z:[(a,b,1.16,2.18) for a,b in z]
def doors(L):
    for i,(c,w,y0,y1,wn,an) in enumerate(L):
        door(1,c,w,y0,y1,wn,None);door(-1,c,w,y0,y1,wn,an)
# ---- middle car
g=shellcar(-9.0,9.0,[(-9.0,-3.45),(3.45,9.0)],HW((-8.3,-6.95),(-6.68,-5.33),(-5.05,-3.70),(3.70,5.05),(5.33,6.68),(6.95,8.3))+LW((-3.35,-2.0),(2.0,3.35)),L:=[D(0,'d2')],[-6.2,6.2])
for a in(-8.35,-6.72,-5.08,3.65,5.28,6.92): g+=bay(a,a+1.46,1.10)
for q in(1,-1): g+=rack(-8.8,-3.6,q,2.94)+rack(3.6,8.8,q,2.94)+[bar((q*.55,.42,z),(q*.55,3.1,z),.018,POLE,3) for z in(-.75,.75)]+seat(q*.96,.42,1.5,-1)+seat(q*.96,.42,-1.5,1)
g+=ends(-8.95,1)+ends(8.95,1)+boxes([(-6.3,-4.4,1.5,.36),(-3.9,-1.6,1.7,.42),(-1.2,1.2,1.5,.34),(1.6,3.9,1.7,.42),(4.4,6.3,1.5,.36)])+panto(7.7,1,True)+panto(-7.7,-1,False)
doors(L);g+=STAT;STAT.clear();group('car2',g)
TXT=(10.9,13.75)
# ---- front car, with the wide doors of the luggage room
g=shellcar(9.5,21.6,[(17.55,21.6)],LW((9.95,11.4),(11.65,13.1),(13.35,14.8)),L:=[D(16.05,'d3'),(19.35,2.3,1.02,2.86,(.62,.30),'l3')],[20.3])
for a in(10.0,11.55,13.1): g+=bay(a,a+1.46,.42)
for q in(1,-1): g+=rack(9.7,14.8,q,2.62)+peaks(q,17.72)+[bar((q*.55,.42,z),(q*.55,3.1,z),.018,POLE,3) for z in(15.3,16.8)]+name(q,12.3 if q<0 else 12.3,'Berner Oberland-Bahn')
g+=ends(9.55,0)+boxes([(10.2,12.3,1.7,.40),(12.8,14.2,1.4,.30),(14.6,16.9,1.7,.36),(17.5,20.1,1.7,.42)])+bellows(9.25)+nose(1);doors(L);g+=STAT;STAT.clear();group('car3',g,(0,0,9.25))
TXT=None
# ---- rear car, first class behind the cab
g=shellcar(-21.6,-9.5,[(-21.6,-17.35)],HW((-21.35,-19.75),(-19.45,-17.85))+LW((-13.1,-11.65),(-11.4,-9.95)),L:=[D(-14.6,'d1')],[-20.3])
for a in(-21.4,-19.6): g+=bay(a,a+1.6,1.10,first=True)
for a in(-13.1,-11.45): g+=bay(a,a+1.46,.42)
for q in(1,-1): g+=rack(-13.1,-9.8,q,2.62)+peaks(q,-16.6)+[bar((q*.55,.42,z),(q*.55,3.1,z),.018,POLE,3) for z in(-13.85,-15.35)]
g+=ends(-9.55,0)+boxes([(-12.3,-10.2,1.7,.40),(-14.2,-12.8,1.4,.30),(-16.9,-14.6,1.7,.36),(-20.1,-17.5,1.7,.42)])+bellows(-9.25)+nose(-1)+[box(1.0,2.3,1.6,.68,1.57,-16.35,LINE,.05)];doors(L);g+=STAT;STAT.clear();group('car1',g,(0,0,-9.25))
for i,z in enumerate((-20.3,-6.2,6.2,20.3)): bogie(z,f'b{i}')
if shot:
    render(shot+'_a.jpg',P(-9.5,3.6,33),P(0,1.8,14),1100,640,38,16);render(shot+'_b.jpg',P(-14,2.6,2),P(0,1.9,3.5),1100,500,30,16);render(shot+'_c.jpg',P(-.82,2.35,5.62),P(-1.0,2.1,12),1100,640,18,48,1.6)
export(out)
