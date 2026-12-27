"""ABDeh 8/8 of the Berner Oberland-Bahn, three cars, 50 m: outside, passenger room and cab. Built after the maker's side drawing and photographs of the real thing.
python3 tools/train.py out.glb [shot]     x left, y up from the top of the rails, z towards Grindelwald, 0 = middle of the train"""
import sys,os,math;sys.path.insert(0,os.path.dirname(__file__))
from bl import *
import bpy
out=sys.argv[1];shot=sys.argv[2] if len(sys.argv)>2 else None;reset()
BLUE=mat('blue',0x16306f,.32);YEL=mat('yellow',0xf2c31a,.35);GREY=mat('grey',0x7d8184,.5);LG=mat('door',0xb9c4cb,.4);WHITE=mat('white',0xe9edef,.45);BLK=mat('black',0x0d0f11,.55);DARK=mat('under',0x23262a,.8);STEEL=mat('steel',0x8b8f91,.45,.6)
TINT=mat('tint',0x10161b,.06,0,.60);TINT.use_backface_culling=True;CAB=mat('tintcab',0x0c1115,.06,0,.80);CAB.use_backface_culling=True
LINE=mat('lining',0xd3d6d4,.7);CEIL=mat('ceiling',0xeceeed,.7);FLOOR=mat('floor',0x3c4146,.85);SEAT=mat('fabric',0x24498c,.95);SEAT2=mat('fabric2',0x1c3f8f,.95);SHELL=mat('shell',0x8d9296,.6);RUB=mat('rubber',0x17191b,.8);POLE=mat('pole',0xe3b71c,.4);TABLE=mat('table',0xa98457,.5);LAMP=mat('lamp',0xfff6dc,.3);LED=mat('led',0xff7a1a,.4);RED=mat('first',0x8f2327,.9);RED2=mat('firstin',0xa93034,.9);LEATH=mat('leather',0x22262d,.55);DADO=mat('dado',0x6f7b84,.75);CEIL2=mat('ceilpanel',0xf4f5f4,.6);GO=mat('ledgo',0x39d353,.4);REDS=mat('alarm',0xc8161d,.5);GLASSD=mat('tintdoor',0x35424a,.08,0,.42)
W=1.325;WI=1.215
BOXG=mat('roofbox',0x979b9c,.55);SEAM=mat('seam',0x0b1330,.7);VENT=mat('vent',0x4c5053,.8)
ROOF=[(W,3.10),(1.313,3.16),(1.283,3.225),(1.232,3.295),(1.155,3.362),(1.05,3.42),(.91,3.465),(.72,3.500),(.48,3.524),(.24,3.536),(0,3.54)] # the edge of the roof to its middle
def across(y):
    """half the width of the body at this height"""
    if y<=ROOF[0][1]: return W
    for (a,b),(c,d) in zip(ROOF,ROOF[1:]):
        if y<=d: return a+(c-a)*(y-b)/(d-b)
    return 0
def over(z0,z1,m,up=0,n=(0,1,0)):
    """a skin over the roof from z0 to z1, up above it"""
    pr=[(x,y+up) for x,y in ROOF]+[(-x,y+up) for x,y in ROOF[-2::-1]];k=len(pr);return smooth(facing(mesh([(x*(1+up*.6),y,z) for z in(z0,z1) for x,y in pr],[(i,i+1,k+i+1,k+i) for i in range(k-1)],m),n),50)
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
    """an upholstered seat with bolsters, a leather head piece and a hard shell; the one on the aisle has an arm rest and a handle to hold on to"""
    m,m2=(RED,LEATH) if first else(SEAT,LEATH);b=lambda w,h,dd,X,Y,Z,mt,r=.03,rx=0,sg=2: box(w,h,dd,x+X,y+Y,z+d*Z,mt,r,rx=-d*rx,seg=sg)
    g=[b(.43,.10,.45,0,.425,.03,m,.04,-.05),b(.31,.05,.36,0,.475,.05,SEAT2 if not first else RED2,.024,-.05),          # cushion and its inset
       b(.42,.58,.09,0,.77,-.25,m,.04,.14),b(.27,.50,.05,0,.77,-.208,SEAT2 if not first else RED2,.024,.14),            # back
       b(.30,.18,.085,0,1.155,-.31,m2,.04,.14),b(.44,.74,.04,0,.77,-.31,SHELL,.018,.14),b(.42,.06,.42,0,.345,.02,SHELL,.02),b(.10,.32,.26,0,.16,-.02,STEEL,.02,0,1)]
    g+=[b(.045,.15,.10,q*.165,1.15,-.275,m2,.02,.14) for q in(1,-1)]                                                   # wings of the head piece
    if abs(x)<.7:
        q=-1 if x>0 else 1;X=x+q*.232;g+=[box(.045,.045,.34,X,y+.665,z+d*.0,RUB,.018,seg=2),box(.03,.20,.05,X,y+.56,z-d*.15,SHELL,.008,seg=1)]
        g.append(tube([(x+q*.20,y+1.02,z-d*.335),(x+q*.245,y+1.10,z-d*.35),(x+q*.235,y+1.22,z-d*.365),(x+q*.16,y+1.245,z-d*.365)],.014,POLE,3,2))
    return g
def bay(z0,z1,y,sides=(1,-1),first=False,aisle=True):
    """four seats face to face on either side of the aisle, a little table at the window with a socket and a bin below, a rack above"""
    r=[];zm=(z0+z1)/2
    for q in sides:
        for x in((.96,.50) if aisle and not first else (.90,)): r+=seat(q*x,y,z0+.33,1,first)+seat(q*x,y,z1-.33,-1,first)
        r+=[box(.27,.022,.46,q*1.075,y+.72,zm,TABLE,.010,seg=2),box(.275,.012,.465,q*1.075,y+.704,zm,STEEL,.004,seg=1),box(.05,.12,.10,q*1.19,y+.64,zm,STEEL,0)]
        r+=[box(.10,.22,.20,q*1.155,y+.36,zm,SHELL,.02,seg=1),box(.012,.05,.16,q*1.100,y+.43,zm,RUB,0),box(.014,.07,.13,q*1.205,y+.60,zm+.16,WHITE,.004,seg=1),box(.010,.030,.030,q*1.195,y+.60,zm+.135,RUB,0),box(.010,.018,.03,q*1.195,y+.60,zm+.185,RUB,0)]
    return r
def fittings(z0,z1,y,wins,sides=(1,-1)):
    """along the walls: a darker panel with a heater grille below the windows, sills, coat hooks between them"""
    g=[]
    for q in sides:
        g+=[box(.012,.46,z1-z0,q*1.206,y+.33,(z0+z1)/2,DADO,0),box(.02,.014,z1-z0,q*1.204,y+.565,(z0+z1)/2,STEEL,0),box(.07,.13,z1-z0,q*1.18,y+.075,(z0+z1)/2,SHELL,.012,seg=1)]
        g+=[box(.008,.012,z1-z0-.1,q*1.143,y+.05+.028*k,(z0+z1)/2,RUB,0) for k in range(3)]
        W_=sorted((a,b,c,d) for a,b,c,d in wins if a>=z0-.2 and b<=z1+.2)
        for a,b,c,d in W_: g.append(box(.05,.018,b-a+.06,q*1.185,c-.062,(a+b)/2,LINE,.006,seg=1))
        for (a,b,c,d),(e,_,_,_) in zip(W_,W_[1:]):
            z=(b+e)/2
            if e-b<.5: g+=[box(.03,.03,.03,q*1.195,d-.25,z,STEEL,.006,seg=1),bar((q*1.19,d-.25,z),(q*1.15,d-.22,z),.008,STEEL,2)]
    return g
def bag(x,y,z,c,w=.26,h=.24,d=.42): m=mat('bag%06x'%c,c,.9);return[box(w,h,d,x,y+h/2,z,m,.06,seg=2),box(w*.6,.03,.04,x,y+h+.01,z,RUB,.01,seg=1),box(w*1.02,.02,d*.9,x,y+h*.55,z,RUB,0)]
def portal(z,y,q=1):
    """a wall across the car that follows the ceiling, with a sliding glass door in the middle"""
    top=min(y+2.0,2.94);g=[]
    for f in(-1,1):
        for s in(1,-1): g.append(facing(mesh([(s*.44,y,z+f*.022),(s*WI,y,z+f*.022),(s*WI,2.93,z+f*.022),(s*1.0,3.085,z+f*.022),(s*.75,3.145,z+f*.022),(s*.44,3.145,z+f*.022)],[(0,1,2,3,4,5)],LINE),(0,0,f)))
        g.append(facing(quad((-.44,top,z+f*.022),(.44,top,z+f*.022),(.44,3.145,z+f*.022),(-.44,3.145,z+f*.022),LINE),(0,0,f)))
        g+=[facing(quad((s*.44,y,z+f*.026),(s*WI,y,z+f*.026),(s*WI,y+.56,z+f*.026),(s*.44,y+.56,z+f*.026),DADO),(0,0,f)) for s in(1,-1)]
    g+=[box(.05,top-y,.09,s*.455,(top+y)/2,z,STEEL,.01,seg=1) for s in(1,-1)]+[box(.96,.05,.09,0,top+.02,z,STEEL,.01,seg=1)]
    g+=[box(.86,top-y-.03,.014,0,(top+y)/2,z,GLASSD,0),box(.86,.10,.03,0,y+.06,z,STEEL,.006,seg=1),box(.86,.05,.03,0,top-.03,z,STEEL,.006,seg=1)]+[box(.04,top-y,.032,s*.41,(top+y)/2,z,STEEL,.006,seg=1) for s in(1,-1)]
    g+=[box(.03,.34,.07,-.33,y+1.02,z,POLE,.012,seg=2)]+[box(.80,.035,.018,0,y+h,z,WHITE,0) for h in(.92,1.42)]
    return g
def ceiling(z0,z1):
    """a panel down the middle between the lamps, with slots for the air and loudspeakers"""
    g=[box(.74,.018,z1-z0-.1,0,3.128,(z0+z1)/2,CEIL2,.004,seg=1)]
    for q in(1,-1): g+=[box(.020,.006,z1-z0-.3,q*.30,3.117,(z0+z1)/2,RUB,0),box(.012,.03,z1-z0-.3,q*.54,3.122,(z0+z1)/2,STEEL,0),box(.012,.03,z1-z0-.3,q*.70,3.122,(z0+z1)/2,STEEL,0)]
    n=max(1,round((z1-z0)/2.4))
    for k in range(n):
        z=z0+(k+.5)*(z1-z0)/n;g+=[box(.74,.008,.012,0,3.116,z+1.1,RUB,0),lathe([(0,0),(.0,.085)],mat('vent',0x4c5053,.8),0,0,0,14)]
        o=g[-1];o.data.transform(Matrix.Translation(P(0,3.115,z))@Matrix.Rotation(math.pi/2,4,'Y'))
    return g
def vestibule(z,q,y=.42):
    """beside a door: the button in its ring, the red emergency handle, a rail, the notice"""
    g=[]
    for k in(-1,1):
        Z=z+k*.80;g+=[box(.014,.16,.10,q*1.207,y+1.02,Z,RUB,.01,seg=1),box(.02,.055,.055,q*1.20,y+1.04,Z,GO,.02,seg=2),bar((q*1.15,y+.55,z+k*.76),(q*1.15,y+1.75,z+k*.76),.016,POLE,3)]
    g+=[box(.03,.17,.12,q*1.20,y+1.62,z+.86,REDS,.008,seg=1),box(.04,.03,.09,q*1.19,y+1.62,z+.86,WHITE,.006,seg=1),box(.05,.05,1.30,q*1.17,y+.02,z,POLE,0)]
    return g
def rack(z0,z1,q,y):
    return [box(.36,.012,z1-z0,q*1.02,y,(z0+z1)/2,mat('glass',0xd8e4e8,.1,0,.35),0),bar((q*.84,y+.02,z0),(q*.84,y+.02,z1),.016,STEEL,2)]+[box(.36,.03,.02,q*1.02,y-.02,z,STEEL,0) for z in(z0+.02,(z0+z1)/2,z1-.02)]
PR=ROOF+[(-x,y) for x,y in ROOF[-2::-1]]
def closing(z,f):
    """the end of a car towards the next one: a wall behind the bellows, up to the roof"""
    n=len(PR);g=[facing(mesh([(x,y,z) for x,y in PR],[tuple(range(n))],GREY),(0,0,f))]
    for q in(1,-1): g+=[box(.33,2.78,.03,q*(W-.165),1.71,z-f*.005,BLUE,0),bar((q*1.20,1.0,z+f*.05),(q*1.20,2.3,z+f*.05),.013,STEEL,2)]
    return g
def skin(z0,z1,wins,dh,bog,first=False):
    """what breaks up the painted sides: joints between the sheets, hatches with their catches, buttons and rails beside the doors, signs"""
    g=[]
    for q in(1,-1):
        X=q*(W+.004);busy=[(a-.06,b+.06) for a,b,_,_ in wins]+[(a-.10,b+.10) for a,b,_,_ in dh]
        flat=lambda a,b,c,d,m,x=X: facing(quad((x,c,a),(x,c,b),(x,d,b),(x,d,a),m),(q,0,0))
        z=z0+.9
        while z<z1-.3:
            t=next((z+d for d in(0,.15,-.15,.3,-.3,.45,-.45,.6,-.6) if z0+.1<z+d<z1-.1 and not any(a<z+d<b for a,b in busy)),None)
            if t is not None: g.append(flat(t-.005,t+.005,.82 if any(abs(t-b)<1.75 for b in bog) else .33,3.08,SEAM))
            z+=1.75
        free=[];p=z0+.1
        for a,b in sorted([(a-.12,b+.12) for a,b,_,_ in dh]+[(b-1.80,b+1.80) for b in bog])+[(z1-.1,0)]:
            while a-p>.75:
                e=min(a,p+1.25);free.append((p,e));p=e+.10
            p=max(p,b)
        for a,b in free: # hatches in the skirt
            for c,d,u,v in((a,b,.415,.423),(a,b,.772,.780),(a,a+.008,.415,.78),(b-.008,b,.415,.78)): g.append(flat(c,d,u,v,SEAM))
            g+=[box(.014,.028,.050,q*(W+.006),.735,z,STEEL,.004,seg=1) for z in(a+.14,b-.14)]
            if (b-a)>.9 and int(a*7)%2: g+=[box(.016,.014,(b-a)*.5,q*(W+.005),.50+.035*k,(a+b)/2,VENT,0) for k in range(6)]
        for a,b,y0,y1 in dh:
            c=b+.19;g+=[box(.020,.135,.085,q*(W+.006),1.36,c,RUB,.012,seg=1),box(.022,.050,.050,q*(W+.014),1.375,c,GO,.018,seg=2)]
            g+=[tube([(q*(W+.002),.98,a-.12),(q*(W+.055),1.03,a-.12),(q*(W+.055),1.70,a-.12),(q*(W+.002),1.75,a-.12)],.013,STEEL,2,2)]
            g+=[box(.05,.028,b-a-.04,q*(W+.018),y0-.035,(a+b)/2,STEEL,.006,seg=1)]                                    # the step plate
            g.append(text('1' if first and b<z0+7.5 else '2',.24,q*(W+.010),2.52,a-.17,BLUE,ry=q*math.pi/2))
        for a,b in zip([z0]+[x+1.8 for x in bog],[x-1.8 for x in bog]+[z1]): # what hangs below the floor
            p=a+.15
            while b-p>.7:
                l=min(b-p-.1,.9+.5*((int(p*10)%5)/5));g+=[box(.30,.24,l,q*1.06,.235,p+l/2,DARK,.02,seg=1),box(.02,.13,.035,q*1.215,.235,p+.12,STEEL,0),box(.02,.13,.035,q*1.215,.235,p+l-.12,STEEL,0)];p+=l+.16
    return g
def shellcar(z0,z1,high,wins,doors,bog,first=False):
    """z0..z1 the straight part; high: stretches with the raised floor; doors (centre, width, y0, y1, windows, animated)"""
    g=[];ho=[(a,b,c,d) for a,b,c,d in wins];dh=[(c-w/2,c+w/2,y0,y1) for c,w,y0,y1,_,_ in doors]
    for q in(1,-1):
        cut=[(b-1.72,b+1.72,.0,.82) for b in bog]
        g+=sheet(q*W,z0,z1,[(.32,1.60,BLUE),(1.60,2.76,YEL),(2.76,3.10,BLUE)],ho+dh+cut,q)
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
    g.append(over(z0,z1,GREY))
    for q in(1,-1): g+=[box(.035,.030,z1-z0,q*(W+.012),3.112,(z0+z1)/2,GREY,.008,seg=1),box(.012,.012,z1-z0,q*(W+.004),3.088,(z0+z1)/2,SEAM,0)] # the gutter
    k=max(2,round((z1-z0)/1.5))
    for a in range(1,k): z=z0+(z1-z0)*a/k;g+=[over(z-.028,z+.028,GREY,.012)]+[facing(mesh([(x*(1+u*.6),y+u,z+f*.028) for u in(0,.012) for x,y in PR],[(b,b+1,len(PR)+b+1,len(PR)+b) for b in range(len(PR)-1)],GREY),(0,0,f)) for f in(1,-1)] # the sheets overlap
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
        if b-a>.5: g.append(box(1.9,.24,b-a,0,.28,(a+b)/2,DARK,.02,seg=1))
    return g+skin(z0,z1,wins,dh,bog,first)
def bogie(z,n):
    g=[]
    for a in(-1.27,1.27):
        for q in(1,-1): g+=[lathe([(-.05,0),(-.05,.42),(.05,.42),(.05,.12),(.09,.10),(.09,0)] if q>0 else[(.05,0),(.05,.42),(-.05,.42),(-.05,.12),(-.09,.10),(-.09,0)],STEEL,q*.535,.42,z+a,24)]
        g+=[bar((-.8,.42,z+a),(.8,.42,z+a),.07,DARK,2),lathe([(-.06,0),(-.06,.33),(.06,.33),(.06,0)],DARK,0,.42,z+a,18)]
        for q in(1,-1): g+=[box(.16,.24,.30,q*.84,.42,z+a,DARK,.02,seg=1),box(.12,.10,.30,q*.86,.60,z+a,STEEL,.02,seg=1)]
    for q in(1,-1): g+=[box(.12,.20,2.2,q*.84,.62,z,DARK,.03,seg=1),lathe([(-.12,0),(-.12,.17),(.12,.17),(.12,0)],RUB,q*.80,.80,z,14),box(.08,.10,.7,q*.80,.20,z,STEEL,.01,seg=1)]
    g.append(box(1.5,.18,.5,0,.66,z,DARK,.03,seg=1));group(n,g,(0,0,z))
def boxes(L):
    """what stands on the roof: cases with louvres along the sides and fans or a grating on top, cables between them, a plank to walk on"""
    g=[]
    for n,(a,b,w,h) in enumerate(L):
        l=b-a;m=(a+b)/2;g+=[box(w-.10,.08,l-.10,0,3.53,m,DARK,.01,seg=1),box(w,h-.05,l,0,3.55+(h-.05)/2,m,BOXG,.035,seg=2),box(w+.03,.022,l+.03,0,3.52+h,m,BOXG,.008,seg=1)]
        k=max(2,int(l/.55))
        for q in(1,-1):
            for i in range(k):
                z=a+l*(i+.5)/k;d=l/k-.12
                if (i+n)%3: g+=[box(.012,h-.16,d,q*(w/2+.001),3.55+(h-.05)/2,z,VENT,0)]+[box(.022,.012,d,q*(w/2+.008),3.60+.045*t,z,BOXG,0,rz=-q*.6) for t in range(max(2,int((h-.15)/.045)))]
                else: g+=[box(.010,h-.18,.012,q*(w/2+.002),3.55+(h-.05)/2,z+e*d/2,SEAM,0) for e in(1,-1)]+[box(.016,.03,.06,q*(w/2+.004),3.60,z,STEEL,.004,seg=1)]
            g+=[box(.03,.05,.05,q*(w/2-.10),3.545+h,z,STEEL,.008,seg=1) for z in(a+.12,b-.12)]
        if n%2: # fans
            for i in range(max(1,int(l/.85))):
                z=a+l*(i+.5)/max(1,int(l/.85));o=lathe([(0,0),(.012,.05),(.012,.30),(.035,.31),(.035,.345),(0,.35)],VENT,0,0,0,20);o.data.transform(Matrix.Translation(P(0,3.532+h,z))@Matrix.Rotation(-math.pi/2,4,'Y'));g.append(o)
                g+=[box(.62,.010,.016,0,3.556+h,z,BOXG,0,ry=t*math.pi/3) for t in range(3)]
        else: g+=[box(w-.36,.014,.05,0,3.536+h,a+.2+.13*i,VENT,0) for i in range(int((l-.35)/.13))]
        for q in(1,-1): g.append(box(.06,.035,.12,q*(w/2+.05),3.50,m,STEEL,.006,seg=1))
    for (a,b,w,h),(c,d,e,f) in zip(sorted(L),sorted(L)[1:]):
        if c-b<3: g+=[tube([(x,3.60,b-.03),(x*1.02,3.565,b+(c-b)*.3),(x*.98,3.565,b+(c-b)*.7),(x,3.60,c+.03)],r,RUB,2,2) for x,r in((.42,.026),(.34,.018),(-.40,.022))]
    return g
def panto(z,d,up):
    g=[box(1.2,.10,1.3,0,3.62,z,DARK,.02,seg=1)]+[lathe([(-.03,.0),(-.03,.05),(.18,.05),(.18,0)],RED,q*.45,3.57,z+e,8) for q in(1,-1) for e in(-.5,.5)]
    y=5.27 if up else 3.95;k=(z-d*.85,3.72+(y-3.72)*.48) if up else(z-d*1.0,3.80)
    g+=[bar((q*.30,3.70,z+d*.4),(q*.18,k[1],k[0]),.028,STEEL,3) for q in(1,-1)]+[bar((q*.16,k[1],k[0]),(q*.42,y-.05,z+d*.12),.020,STEEL,3) for q in(1,-1)]+[bar((-.2,k[1],k[0]),(.2,k[1],k[0]),.03,STEEL,3)]
    for e in(-.14,.14): g+=[tube([(-.82,y-.16,z+d*.12+e),(-.62,y-.01,z+d*.12+e),(0,y,z+d*.12+e),(.62,y-.01,z+d*.12+e),(.82,y-.16,z+d*.12+e)],.022,DARK,4,2)]
    g+=[bar((q*.42,y-.05,z+d*.12-.16),(q*.42,y-.05,z+d*.12+.16),.016,STEEL,2) for q in(1,-1)];return g
def nose(s):
    """the end with the driver's cab; s=1 at the Grindelwald end"""
    ZB=21.6;kn=[(.34,24.22),(.62,24.38),(.95,24.44),(1.25,24.43),(1.74,24.34),(2.1,24.13),(2.5,23.86),(2.94,23.52),(3.12,23.33),(3.28,23.05),(3.40,22.72),(3.49,22.2),(3.54,ZB)]
    # a smooth line through these, with a row wherever a colour or the edge of the roof begins
    h=[(b[0]-a[0]) for a,b in zip(kn,kn[1:])];d=[(b[1]-a[1])/(b[0]-a[0]) for a,b in zip(kn,kn[1:])];sl=[d[0]]+[0 if a*b<=0 else 2*a*b/(a+b) for a,b in zip(d,d[1:])]+[d[-1]*1.6]
    def prof(y):
        k=max(0,min(len(h)-1,sum(1 for a in kn[1:-1] if y>=a[0])));t=(y-kn[k][0])/h[k];return kn[k][1]*(1+2*t)*(1-t)**2+h[k]*sl[k]*t*(1-t)**2+kn[k+1][1]*t*t*(3-2*t)+h[k]*sl[k+1]*t*t*(t-1)
    ys=sorted({.34,1.25,1.55,1.77,1.79,1.80,2.94,3.02,3.28,*[y for _,y in ROOF],.62,.95,1.4,1.74,1.95,2.1,2.3,2.5,2.7,2.85,3.45,3.482,3.512,3.53});pf=[(y,prof(y)) for y in ys]
    fx=[0,.2,.4,.6,.72,.775,.84,.89,.93,.96,.98,.992,1];fx=[-a for a in fx[:0:-1]]+fx;R=.85;N=3.2;wy=lambda y:max(.02,across(y))
    zz=lambda f,z:z-min(R,max(0,z-ZB))*(1-(1-abs(f)**N)**(1/N));V=[];F=[];Mt=[];MS=[BLUE,YEL,BLK,CAB,GREY]
    pt=lambda i,f:(f*wy(pf[i][0]),pf[i][0],s*zz(f,pf[i][1]))
    def put(m,*c): n=len(V);V.extend(c);F.append((n,n+1,n+2,n+3));Mt.append(MS.index(m))
    for i in range(len(pf)-1):
        y=(pf[i][0]+pf[i+1][0])/2
        for a,b in zip(fx,fx[1:]):
            f=abs(a+b)/2
            m=BLUE if y<1.25 else (YEL if y<1.77 else BLK if y<1.80 else CAB if y<2.94 else GREY if y<3.02 or y>3.28 else BLK if f<.72 else GREY) if f<.775 else GREY
            put(m,pt(i,a),pt(i,b),pt(i+1,b),pt(i+1,a))
        # and on between the rounded front and the straight side
        e=[max(ZB,p[1]-R) for p in pf[i:i+2]]
        if max(e)>ZB+1e-6:
            for q in(1,-1):
                for a,b,m in((0,1,GREY if y>1.25 else BLUE),(1,2,GREY if y>3.10 else YEL if 1.55<y<1.79 else BLUE)):
                    t=lambda k,u:(q*wy(pf[i+k][0]),pf[i+k][0],s*(e[k] if u==0 else max(ZB,e[k]-.22) if u==1 else ZB));put(m,t(0,a),t(0,b),t(1,b),t(1,a))
    me=bpy.data.meshes.new('nose');me.from_pydata([P(*p) for p in V],[],F);o=obj(me,None)
    for m in MS: me.materials.append(m)
    me.polygons.foreach_set('material_index',Mt);me.update()
    for p in me.polygons:
        c=p.center
        if p.normal.dot(P(c.x/W,.5,s))<0: p.flip()
    bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.0004);bmesh.ops.dissolve_degenerate(bm,edges=bm.edges,dist=.0002);bm.to_mesh(me);bm.free();g=[smooth(o,40)]
    for q in(1,-1):
        c=[(21.80,1.86),(23.18,1.86),(23.10,2.12),(22.86,2.48),(22.52,2.80),(22.38,2.86),(21.80,2.86)];x=q*(W+.007);g.append(facing(mesh([(x,y,s*z) for z,y in c],[tuple(range(7))],CAB),(q,0,0)))
        co=[(21.74,1.80),(23.28,1.80),(23.17,2.16),(22.91,2.54),(22.55,2.87),(22.40,2.92),(21.74,2.92)];g.append(facing(mesh([(x,y,s*z) for z,y in co]+[(x,y,s*z) for z,y in c],[(k,(k+1)%7,7+(k+1)%7,7+k) for k in range(7)],RUB),(q,0,0)))
        g+=[box(.03,1.02,.05,q*(W+.012),2.36,s*22.40,RUB,0),box(.05,.05,.30,q*(W+.10),2.42,s*22.9,RUB,.01),box(.09,.36,.20,q*(W+.18),2.36,s*22.98,RUB,.04)]
        for y0,y1 in((.93,1.05),(.84,.875)): g.append(facing(quad(*[(q*(W+.008),y,s*z) for y,z in((y0,ZB),(y0,23.2),(y1,23.2),(y1,ZB))],WHITE),(q,0,0)))
        # lamps, coupler, fenders
        for k,(x,m) in enumerate(((.84,LAMP),(.62,LAMP))): g+=[tubez(q*x,1.50,s*(zz(x/W,24.38)-.02),s,.105,.16,RUB),tubez(q*x,1.50,s*(zz(x/W,24.38)+.045),s,.080,.05,m)]
        g+=[box(.42,.30,.35,q*.80,.62,s*24.22,DARK,.05)]+[box(.40,.025,.04,q*.80,.52+.07*k,s*24.42,GREY,0) for k in range(4)]
    g+=[box(.34,.28,.55,0,.62,s*24.60,DARK,.05),box(.22,.16,.30,0,.62,s*24.92,STEEL,.03),box(2.3,.14,.3,0,.27,s*24.05,GREY,.04),box(.55,.24,.30,0,.86,s*24.30,DARK,.03)]
    for k in(-1,0,1): g.append(facing(mesh([(k*.17-.075,1.05,s*(24.45)),(k*.17+.075,1.05,s*24.45),(k*.17,1.17,s*24.45)],[(0,1,2)],WHITE),(0,0,s)))
    g.append(text('322',.17,-s*.58,1.03,s*(zz(.50,24.44)+.03),WHITE,ry=(0 if s>0 else math.pi)-.10))
    g.append(text('R61  Grindelwald',.13,0,3.09,s*23.42,LED,ry=0 if s>0 else math.pi,rx=0))
    # wipers at rest, a rail for the shunter, hoses
    F2=lambda x,y,u=0:(x,y,s*(zz(x/wy(y),prof(y))+u))
    for q in(1,-1): g+=[bar(F2(q*.10,1.83,.03),F2(q*.62,1.99,.035),.011,RUB,2),bar(F2(q*.28,1.86,.022),F2(q*.92,2.06,.022),.014,RUB,2),bar(F2(q*.55,1.36,.05),F2(q*.98,1.36,.05),.014,STEEL,2),tube([(q*.28,.80,s*24.40),(q*.30,.52,s*24.62),(q*.27,.44,s*24.52),(q*.25,.62,s*24.36)],.022,RUB,3,2)]
    # the cab
    g+=[box(2.44,.04,2.2,0,1.08,s*22.65,FLOOR,0),box(2.42,2.02,.05,0,2.1,s*21.62,LINE,0),box(2.0,.5,.45,0,1.42,s*23.55,mat('desk',0x33373b,.8),.08,rx=-s*.12),box(2.0,.05,.95,0,1.79,s*23.62,mat('desk',0x33373b,.8),.02  ,rx=0)]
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
def ends(z,high): return closing(z+(.05 if abs(z)<9 else -.05)*(1 if z>0 else -1),1 if (abs(z)<9)==(z>0) else -1)+ portal(z,1.10 if high else .42)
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
CW=HW((-8.3,-6.95),(-6.68,-5.33),(-5.05,-3.70),(3.70,5.05),(5.33,6.68),(6.95,8.3));g+=fittings(-8.9,-3.5,1.10,CW)+fittings(3.5,8.9,1.10,CW)+ceiling(-8.9,8.9)
for q in(1,-1): g+=vestibule(0,q)
g+=bag(1.02,2.955,5.0,0x9c2f26)+bag(1.0,2.955,7.2,0x2f4a3a,.28,.15,.5)+bag(-1.02,2.955,8.0,0x2b2f38,.25,.14,.45)+bag(-1.02,2.955,-5.2,0xb07a2a,.24,.14,.4)+bag(1.02,2.955,-7.3,0x31567f,.26,.14,.5)
for e in(1,-1): # screens for the journey, hung over the steps, and one on the wall at the end (the picture: web/js/train.js)
    g+=[box(1.10,.34,.05,0,2.90,e*3.12,RUB,.012,seg=1)]+[box(.03,.08,.03,q*.4,3.09,e*3.12,STEEL,0) for q in(1,-1)]+[box(.60,.36,.03,-.86,2.52,e*8.915,RUB,.012,seg=1),box(.62,.44,.012,.86,2.50,e*8.918,STEEL,.004,seg=1)]
# a fire extinguisher and a bin by the steps
g+=[lathe([(-.17,0),(-.17,.055),(.13,.055),(.17,.02),(.17,0)],REDS,0,0,0,14)];o=g[-1];o.data.transform(Matrix.Translation(P(1.12,.80,-2.35))@Matrix.Rotation(math.pi/2,4,'Y'))
g+=[box(.16,.42,.24,-1.12,.80,-2.35,STEEL,.02,seg=1),box(.10,.02,.16,-1.12,1.015,-2.35,RUB,0)]
g+=ends(-8.95,1)+ends(8.95,1)+boxes([(-6.3,-4.4,1.5,.36),(-3.9,-1.6,1.7,.42),(-1.2,1.2,1.5,.34),(1.6,3.9,1.7,.42),(4.4,6.3,1.5,.36)])+panto(7.7,1,True)+panto(-7.7,-1,False)
doors(L);g+=STAT;STAT.clear();group('car2',g)
TXT=(10.9,13.75)
# ---- front car, with the wide doors of the luggage room
g=shellcar(9.5,21.6,[(17.55,21.6)],LW((9.95,11.4),(11.65,13.1),(13.35,14.8)),L:=[D(16.05,'d3'),(19.35,2.3,1.02,2.86,(.62,.30),'l3')],[20.3])
for a in(10.0,11.55,13.1): g+=bay(a,a+1.46,.42)
for q in(1,-1): g+=rack(9.7,14.8,q,2.62)+peaks(q,17.72)+[bar((q*.55,.42,z),(q*.55,3.1,z),.018,POLE,3) for z in(15.3,16.8)]+name(q,12.3 if q<0 else 12.3,'Berner Oberland-Bahn')
g+=fittings(9.6,14.9,.42,LW((9.95,11.4),(11.65,13.1),(13.35,14.8)))+ceiling(9.6,21.5)+vestibule(16.05,1)+vestibule(16.05,-1)
g+=ends(9.55,0)+boxes([(10.2,12.3,1.7,.40),(12.8,14.2,1.4,.30),(14.6,16.9,1.7,.36),(17.5,20.1,1.7,.42)])+bellows(9.25)+nose(1);doors(L);g+=STAT;STAT.clear();group('car3',g,(0,0,9.25))
TXT=None
# ---- rear car, first class behind the cab
g=shellcar(-21.6,-9.5,[(-21.6,-17.35)],HW((-21.35,-19.75),(-19.45,-17.85))+LW((-13.1,-11.65),(-11.4,-9.95)),L:=[D(-14.6,'d1')],[-20.3],first=True)
for a in(-21.4,-19.6): g+=bay(a,a+1.6,1.10,first=True)
for a in(-13.1,-11.45): g+=bay(a,a+1.46,.42)
for q in(1,-1): g+=rack(-13.1,-9.8,q,2.62)+peaks(q,-16.6)+[box(.012,.055,3.75,q*(W+.006),2.93,-19.6,YEL,0)]+[bar((q*.55,.42,z),(q*.55,3.1,z),.018,POLE,3) for z in(-13.85,-15.35)]
g+=fittings(-13.2,-9.6,.42,LW((-13.1,-11.65),(-11.4,-9.95)))+ceiling(-21.5,-9.6)+vestibule(-14.6,1)+vestibule(-14.6,-1)
g+=ends(-9.55,0)+boxes([(-12.3,-10.2,1.7,.40),(-14.2,-12.8,1.4,.30),(-16.9,-14.6,1.7,.36),(-20.1,-17.5,1.7,.42)])+bellows(-9.25)+nose(-1)+[box(1.0,2.3,1.6,.68,1.57,-16.35,LINE,.05)];doors(L);g+=STAT;STAT.clear();group('car1',g,(0,0,-9.25))
for i,z in enumerate((-20.3,-6.2,6.2,20.3)): bogie(z,f'b{i}')
if shot:
    render(shot+'_a.jpg',P(-9.5,3.6,33),P(0,1.8,14),1100,640,38,16);render(shot+'_b.jpg',P(-14,2.6,2),P(0,1.9,3.5),1100,500,30,16);render(shot+'_c.jpg',P(-.82,2.35,5.62),P(-1.0,2.1,12),1100,640,18,48,1.6)
export(out)
