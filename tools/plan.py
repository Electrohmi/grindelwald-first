"""The plan of the valley floor and the ground graded to it, as a civil engineer would: plan.py RAW web/data   (after rail.py, ground.py and town.py)
1. Everything built is a clean outline: streets of even width with rounded corners at the junctions, pavements beside them, yards, the ballast, platforms, the river.
2. Each has a height of its own. The meadows between follow the survey, but beside a street or the track they rise or fall no steeper than a mown bank.
   Where there is no room for a bank (a house or another street stands above) the edge is a retaining wall with an even top.
3. The ground is a mesh of triangles whose edges run along those outlines, fine beside the railway and coarse far from it. No outline ever cuts across a triangle.
Writes valley.png (the mesh), valley_a/b.webp (distance to the outlines, for the paint), walls.json."""
import json,os,sys,math,time
import numpy as np,cv2,shapely,triangle,tifffile
from numba import njit
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from shapely.geometry import LineString,Polygon,Point,MultiPolygon,box
from shapely.ops import unary_union
RAW,OUT=sys.argv[1:3];X0,Z0,W,H=-3950,1330,2944,1152;t0=time.time();say=lambda *a:print(f'{time.time()-t0:5.1f}',*a,flush=True)
XE,ZE=X0+2942,Z0+1150;SITE=box(X0,Z0,XE,ZE)
def dem(k):
    A=np.zeros((4000,6000),'f4')
    for f in os.listdir(RAW+'/rail'):
        if f.startswith(k): e,n=map(int,f[2:-4].split('_'));A[(1164-n)*2000:(1165-n)*2000,(e-2643)*2000:(e-2642)*2000]=tifffile.imread(f'{RAW}/rail/{f}')
    y,x=(Z0-1000)*2,(X0+4000)*2;return A[y:y+H*2,x:x+W*2]
T=dem('d_');h,w=T.shape;
def at(F,x,z):
    u=np.clip((np.asarray(x)-X0)*2-.5,0,w-1.001);v=np.clip((np.asarray(z)-Z0)*2-.5,0,h-1.001);i,j=u.astype(int),v.astype(int);u=u-i;v=v-j;return (F[j,i]*(1-u)+F[j,i+1]*u)*(1-v)+(F[j+1,i]*(1-u)+F[j+1,i+1]*u)*v
J=lambda n:json.load(open(f'{OUT}/{n}.json'))
R,TOWN,HO=J('rail'),J('town'),J('houses');RV=json.load(open(RAW+'/rivers.json'))['rivers'];K=np.load(RAW+'/classes.npz')
rx,rz,ry=(np.array(R[k]) for k in'xzy');N=len(rx);a,b=np.maximum(np.arange(N)-2,0),np.minimum(np.arange(N)+2,N-1);nx,nz=-(rz[b]-rz[a]),rx[b]-rx[a];l=np.hypot(nx,nz);nx/=l;nz/=l;LINE=R['line']
def side(s,d): s=np.asarray(s,float);i=np.clip(s,0,N-1);q=np.arange(N);f=lambda v:np.interp(i,q,v);return np.stack([f(rx)+f(nx)*d,f(rz)+f(nz)*d],-1)
smooth=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
strip=lambda a,b,d0,d1:Polygon(np.r_[side(np.arange(a,b+.1,2),d0),side(np.arange(a,b+.1,2)[::-1],d1)]).buffer(0)
polys=lambda g:[p for p in getattr(g,'geoms',[g]) if p.geom_type=='Polygon' and p.area>.3] if not g.is_empty else []
def mask(g,s=2): # cells of 0.5 m whose middle lies inside
    m=np.zeros((H*s,W*s),'u1')
    for p in polys(g):
        q=lambda c:((np.array(c.coords)-[X0,Z0])*s*16-8).round().astype('i4');cv2.fillPoly(m,[q(p.exterior)]+[q(i) for i in p.interiors],1,cv2.LINE_8,4)
    return m>0
def outline(m,s): # the outlines of a picture of 1/s m
    c,hr=cv2.findContours(np.pad(m.astype('u1'),1),cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE);o=[]
    if hr is None: return Polygon()
    ring=lambda q:(q[:,0].astype(float)-.5)/s+[X0,Z0]
    for i,q in enumerate(c):
        if hr[0][i][3]>=0 or len(q)<4: continue
        holes=[];j=hr[0][i][2]
        while j>=0:
            if len(c[j])>3: holes.append(ring(c[j]))
            j=hr[0][j][0]
        o.append(Polygon(ring(q),holes).buffer(0))
    return unary_union(o)
rounded=lambda g,r:g.buffer(-r).buffer(2*r).buffer(-r)
def scrap(g,least,hole): return unary_union([Polygon(p.exterior,[i for i in p.interiors if Polygon(i).area>hole]) for p in polys(g) if p.area>least])
# ---------- 1. outlines
RO=[]
for q in TOWN['roads']:
    p=np.array(q['p']).reshape(-1,3);RO.append(dict(q,p=p,i=len(RO)))
C0=np.array([-2512.4,1995.8]);parts=[];deg={}
for r in RO:
    for n in(r['a'],r['b']): deg.setdefault(n,[]).append(r)
def even(c,n): p=np.array(c.coords)[:,:2];s=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))];t=np.linspace(0,s[-1],n+1);return np.stack([np.interp(t,s,p[:,0]),np.interp(t,s,p[:,1])],1)
def spans(r): # what of a road lies on the ground
    up=set(r['up']);o=[];c=[]
    for i in range(len(r['p'])):
        if i in up:
            if len(c)>1: o.append(c)
            c=[]
        else: c.append(i)
    if len(c)>1: o.append(c)
    return o
curve=lambda p:LineString(np.stack([np.interp(np.linspace(0,len(p)-1,(len(p)-1)*3+1),np.arange(len(p)),nd.gaussian_filter1d(p[:,k],.6,mode='nearest') if len(p)>4 else p[:,k]) for k in(0,1)],1)) if len(p)>2 else LineString(p[:,:2])
PATH=2.0;wide=lambda r:PATH if r['c']>11 else r['w'];line={}
for r in RO:
    for c in spans(r): g=curve(r['p'][c]);line.setdefault(r['i'],[]).append((g,c[0]==0,c[-1]==len(r['p'])-1))
def ribbon(r): # round where it meets another road or simply ends, square where a bridge begins
    o=[]
    for g,a,b in line.get(r['i'],[]):
        o.append(g.buffer(wide(r)/2,cap_style='flat',join_style='round'));e=g.coords
        for on,p in((a,e[0]),(b,e[-1])):
            if on: o.append(Point(p).buffer(wide(r)/2))
    return unary_union(o)
rib=[ribbon(r) for r in RO];big=unary_union([rib[r['i']] for r in RO if r['c']<12]+[Point(C0).buffer(10.9)]);small=unary_union([rib[r['i']] for r in RO if r['c']>11])
def corners(g,rad,who): # rounded corners, but only at junctions
    zone=unary_union([Point(r['p'][0 if r['a']==n else -1][:2]).buffer(max(wide(q) for q in v)*.5+rad*1.6) for n,v in deg.items() if len([q for q in v if who(q)])>1 for r in v[:1]]);return unary_union([g,g.buffer(rad).buffer(-rad).intersection(zone)])
big=corners(big,5.,lambda q:q['c']<12);big=unary_union([big,corners(big,8.,lambda q:q['ring']).intersection(Point(C0).buffer(30))]);allr=unary_union([big,small]);allr=corners(allr,1.8,lambda q:True).union(big)
# pavements: where the map shows one beside a main street, an even strip
pv=K['pave'];look=lambda x,z:pv[np.clip(((z-Z0)*4).astype(int),0,H*4-1),np.clip(((x-X0)*4).astype(int),0,W*4-1)];strips=[];WALKW=1.8
for r in RO:
    if r['c']>10 or r['ring']: continue
    for g,_,_ in line.get(r['i'],[]):
        n=max(4,int(g.length));q=even(g,n);d=np.gradient(q,axis=0);d/=np.hypot(*d.T)[:,None]
        for k in(1,-1):
            f=np.mean([look(q[:,0]-d[:,1]*k*o,q[:,1]+d[:,0]*k*o) for o in(r['w']/2+.7,r['w']/2+1.2,r['w']/2+1.7)],0);ok=nd.gaussian_filter1d(f,3)>.45;ok=nd.binary_closing(np.pad(ok,12),iterations=6)[12:-12];l,c=nd.label(ok)
            for j in range(1,c+1):
                i=np.nonzero(l==j)[0]
                if len(i)<14 and len(i)<n-1: continue
                e=q[i[0]:i[-1]+1];m=d[i[0]:i[-1]+1];off=lambda o:np.c_[e[:,0]-m[:,1]*k*o,e[:,1]+m[:,0]*k*o];strips.append(Polygon(np.r_[off(r['w']/2-.4),off(r['w']/2+WALKW)[::-1]]).buffer(0))
walk=unary_union(strips).buffer(.8).buffer(-1.4).buffer(.6)
square=scrap(outline(nd.binary_opening(pv,iterations=9),4).simplify(.4),60,20);square=rounded(square,1.2)
# the ballast, with the second track where there is one
bed=[strip(0,LINE+3,-3.05,3.05)]
def loop(a,b,o,r_):
    s=np.arange(a,b+.1,2);d=o*smooth(a,a+r_,s)*(1 if b>2600 else 1-smooth(b-r_,b,s));return Polygon(np.r_[side(s,d-3.05),side(s[::-1],d[::-1]+3.05)]).buffer(0)
bed+=[loop(34,262,4.1,26),loop(2500,2690,-4.25,44)];UP=np.array([[-1611.6,2063.4],[-1606.2,2067.1],[-1601.7,2071.9],[-1598.3,2076.9],[-1594.9,2084.4],[-1594,2088],[-1594.3,2092.2],[-1595.6,2099.6],[-1597,2104.7],[-1599.6,2111.5]]);ul=LineString(UP);under=ul.buffer(4.15,cap_style='flat')
bed=unary_union(bed).buffer(1).buffer(-1).difference(under.buffer(.4))
# platforms: models of their own stand on them
term=strip(1322,1470,1.75,8.6);plat=unary_union([strip(2596,2640,1.75,6),strip(2640,2731,1.75,18.4)]);prom=unary_union([strip(2594,2734,-16.5,-7.6),strip(2692,2734,-10.8,-1.75)])
wab=np.array(TOWN['wab']).reshape(-1,3);rack=unary_union([LineString(wab[a:b,:2]).buffer(2.3,cap_style='flat') for a,b in zip([0]+[b+1 for _,b in TOWN['bridge']],[a for a,_ in TOWN['bridge']]+[len(wab)])])
# the water, its width changing slowly
riv=[]
for r in RV:
    p=np.array(r).reshape(-1,4);riv.append(p);hw=p[:,3]/2
rib_=lambda p,k:unary_union([Polygon(np.r_[q[:,:2]+m*v[:,None],(q[:,:2]-m*v[:,None])[::-1]]).buffer(.05) for i in range(0,len(p)-1,1) for q,m,v in[(p[i:i+2],nr_[i:i+2],np.maximum(p[i:i+2,3]/2+k,.3))]])
wet=[]
for p in riv:
    d=np.gradient(p[:,:2],axis=0);d/=np.hypot(*d.T)[:,None];nr_=np.c_[-d[:,1],d[:,0]];wet.append(rib_(p,0).buffer(.8).buffer(-.8))
wet=unary_union(wet)
yard=outline(nd.binary_opening(nd.binary_closing(K['yard'],iterations=2),np.hypot(*np.mgrid[-4:5,-4:5])<4.3),2).simplify(.5);yard=scrap(rounded(yard,1.5),70,60)
# houses
hs_=[]
for q in HO:
    if not(X0-20<q['o'][0]<XE+20 and Z0-20<q['o'][1]<ZE+20): continue
    v=np.array(q['v']).reshape(-1,3);v=v[:,:2]/100+q['o'][:2];i=sorted(set(q['w']));g=shapely.MultiPoint(v[i]).convex_hull if len(i)>5 else None;tri=[Polygon(v[q['r'][k:k+3]]) for k in range(0,len(q['r']),3)];g2=unary_union([t.buffer(.02) for t in tri if t.area>.05]);hs_.append((g.intersection(g2.buffer(.1)) if g is not None else g2).buffer(-.25))
house=unary_union([g for g in hs_ if not g.is_empty]);say('outlines')
# who gives way to whom: no two of them touch. At a level crossing the track goes through, and a deck of the street's shape lies over it (web/js/roads.js)
G_=.3;clear=lambda g,*o:rounded(g.difference(unary_union(o).buffer(G_)),.12)
plat_=rounded(unary_union([term,plat,prom]).difference(rack.buffer(G_)),.12);bed=bed.difference(plat_.buffer(G_));street=unary_union([allr,walk]).buffer(.15).buffer(-.15)
street=unary_union([street.difference(unary_union([plat_,rack,bed]).buffer(G_))]);street=scrap(rounded(street,.12),3,.0)
rack=rack.difference(unary_union([street,plat_,bed]).buffer(G_))
wet=wet.difference(unary_union([street,bed,plat_,rack]).buffer(G_));wet=scrap(rounded(wet,.2),12,0)
house=house.difference(unary_union([street,bed,plat_,rack,wet]).buffer(G_));house=scrap(house.simplify(.1),4,0)
KIND=dict(street=street,bed=bed,plat=plat_,rack=rack,wet=wet)
# ---------- 2. heights
def field(L,reach): # L: (points [x,z,y], half the width, how heavy). The height of the nearest one, eased into its neighbours where two meet
    near=np.full((h,w),99,'f4');Y=np.zeros((h,w),'f4')
    def each(f):
        for p,hw in L:
            for k in range(0,len(p)-1,10):
                q=p[k:k+11];m=hw+reach;i0,i1=int((q[:,0].min()-m-X0)*2),int((q[:,0].max()+m-X0)*2)+2;j0,j1=int((q[:,1].min()-m-Z0)*2),int((q[:,1].max()+m-Z0)*2)+2;i0,j0=max(i0,0),max(j0,0);i1,j1=min(i1,w),min(j1,h)
                if i1<=i0 or j1<=j0: continue
                zz,xx=np.mgrid[j0:j1,i0:i1]*.5+.25;e,y=along(q,xx+X0,zz+Z0);f((slice(j0,j1),slice(i0,i1)),e-hw,y)
    def one(s,d,y): m=d<near[s];near[s]=np.where(m,d,near[s]);Y[s]=np.where(m,y,Y[s])
    each(one);A=np.zeros((h,w),'f4');B=np.zeros((h,w),'f4')
    def two(s,d,y): k=np.maximum(0,reach-d)**2*(np.abs(y-Y[s])<.9);A[s]+=k*y;B[s]+=k
    each(two);return np.where(B>0,A/np.maximum(B,1e-9),Y),near
@njit(cache=True)
def along(P,x,z):
    a,b=x.shape;E=np.empty((a,b));Y=np.empty((a,b))
    for j in range(a):
        for i in range(b):
            m=1e9;yy=0.
            for n in range(len(P)-1):
                dx=P[n+1,0]-P[n,0];dz=P[n+1,1]-P[n,1];t=((x[j,i]-P[n,0])*dx+(z[j,i]-P[n,1])*dz)/(dx*dx+dz*dz+1e-9);t=min(1.,max(0.,t));e=math.hypot(x[j,i]-P[n,0]-dx*t,z[j,i]-P[n,1]-dz*t)
                if e<m: m=e;yy=P[n,2]+(P[n+1,2]-P[n,2])*t
            E[j,i]=m;Y[j,i]=yy
    return E,Y
hr,_=field([(r['p'][c],wide(r)/2) for r in RO for c in spans(r)],2.5)
rp=np.c_[rx,rz,ry][:LINE+8:2];rl,rd=field([(rp,3.0)],24.)
# the promenade and the platforms lie 11 cm under the floors that stand on them, the ballast a little over its bed
zz,xx=np.mgrid[0:h,0:w]*.5+.25;disc=np.hypot(xx+X0-C0[0],zz+Z0-C0[1]);pl=TOWN['plane'];hr=np.where(disc<13,pl[0]+pl[1]*(xx+X0-C0[0])+pl[2]*(zz+Z0-C0[1]),hr).astype('f4');del zz,xx,disc
hw_,_=field([(wab,2.)],3.);wy,wd=field([(np.c_[p[:,0],p[:,1],p[:,2]],0.) for p in riv],9.);hwid,_=field([(np.c_[p[:,0],p[:,1],p[:,3]/2],0.) for p in riv],9.);inw=hwid-wd
hv=wy-np.minimum(1.1,.3+hwid*.12)*np.clip(inw/2.2,.18,1)
hv=np.where(wd<8.9,hv,nd.gaussian_filter(T,.8)-.4)
F=dict(street=hr,bed=rl-.52,plat=rl+.47,rack=hw_-.62,wet=hv.astype('f4'));M={k:mask(g) for k,g in KIND.items()};hm=mask(house);hard=np.logical_or.reduce(list(M.values()));say('heights of what is built')
Hd=np.zeros((h,w),'f4')
for k in F: Hd[M[k]]=F[k][M[k]]
Ts=nd.gaussian_filter(T,.8);Hd[hm&~hard]=Ts[hm&~hard];stop=hard|hm
ym=mask(yard);S2=nd.gaussian_filter(T,3.);S5=nd.gaussian_filter(T,7.);gz,gx=np.gradient(S5,.5);lean=np.hypot(gx,gz);nat=np.where(ym,S5*.5+S2*.5,S2).astype('f4');nat=nd.gaussian_filter(nat,1.5)
slope=np.where(ym,np.clip(lean*1.35,.14,.6),np.clip(nd.maximum_filter(lean[::4,::4],9).repeat(4,0).repeat(4,1)*1.2,.60,2.5)).astype('f4');slope=nd.gaussian_filter(slope,2)
@njit(cache=True)
def cones(v,stop,slope,sgn): # the highest (+1) or lowest (-1) ground a bank of that slope can reach from what is built; it does not reach across a street
    H,W=v.shape;ST=[(0,1),(1,0),(1,1),(1,-1),(1,2),(2,1),(1,-2),(2,-1)]
    for it in range(3):
        for back in(0,1):
            for jj in range(2,H-2):
                j=H-1-jj if back else jj
                for ii in range(2,W-2):
                    i=W-1-ii if back else ii
                    if stop[j,i]: continue
                    b=v[j,i]*sgn;s=slope[j,i]*.5
                    for dj,di in ST:
                        L=math.sqrt(dj*dj+di*di)*s
                        for q in(-1,1):
                            c=v[j+dj*q,i+di*q]*sgn-L
                            if c>b: b=c
                    v[j,i]=b*sgn
    return v
lo=cones(np.where(stop,Hd,-1e4).astype('f4'),stop,slope,1);hi=cones(np.where(stop,Hd,1e4).astype('f4'),stop,slope,-1)
g=np.maximum(np.minimum(nat,hi),lo);need=(lo-hi) # >0: no room for a bank
def nearest(m): # for every cell the number of the nearest one that is not in m
    d,l=cv2.distanceTransformWithLabels(m.astype('u1'),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL);z=np.nonzero(~m.ravel())[0];t=np.zeros(l.max()+1,'i8');t[l.ravel()[z]]=z;return t[l]
fill=lambda F_,ok,s:nd.gaussian_filter(np.where(ok,F_,0).astype('f4'),s)/np.maximum(nd.gaussian_filter(ok.astype('f4'),s),1e-6)
soft=fill(g,~stop,1.6);near=cv2.distanceTransform((~hard).astype('u1'),cv2.DIST_L2,5)*.5;k=np.clip((near-.6)/2.5,0,1);g=np.where(stop,g,g*(1-k)+soft*k);cliff=np.clip((nd.gaussian_filter(lean,4)-.62)/.2,0,1)*(~stop);g=g*(1-cliff)+np.clip(g,S2-2.5,S2+2.5)*cliff;say('banks')
# ---------- walls: where the ground beside an edge stands higher than a bank would allow
free=~hard;gout=g.ravel()[nearest(hard)].astype('f4') # the ground carried on under what is built
WL=[];rings=[];tree=shapely.STRtree(polys(unary_union(list(KIND.values()))))
def height_at(k,x,z): return at(F[k],x,z)
for k,G in KIND.items():
    if k=='plat': continue
    for p in polys(G):
        shapely.prepare(p)
        for c in[p.exterior,*p.interiors]:
            n=int(c.length)
            if n<8: continue
            q=even(c,n)[:-1];sm=nd.gaussian_filter1d(q,1.,axis=0,mode='wrap');d=np.roll(sm,-1,0)-np.roll(sm,1,0);d/=np.hypot(*d.T)[:,None]+1e-9;o=np.c_[d[:,1],-d[:,0]] # to one side
            t=shapely.contains_xy(p,*(q+o*.12).T);o[t]*=-1;y=height_at(k,*q.T);up=np.max([at(gout,*(q+o*e).T) for e in(.6,1.)],0);e=near[np.clip(((q[:,1]+o[:,1]*1.-Z0)*2).astype(int),0,h-1),np.clip(((q[:,0]+o[:,0]*1.-X0)*2).astype(int),0,w-1)]
            v=up-y-(.75 if k!='wet' else 1.2);ok=(v>-.15)&(e>.45);m=20;ok=np.pad(ok,m,mode='wrap');ok=nd.binary_closing(ok,iterations=3);l,cnt=nd.label(ok);ok=(np.bincount(l.ravel())>=6)[l]&ok;ok=ok[m:-m]
            if not ok.any(): continue
            top=nd.maximum_filter1d(np.where(ok,up,-1e4),3,mode='wrap');st=0 if ok.all() else int(np.nonzero(~ok)[0][0]);r_=np.roll(np.arange(n),-st);l,cnt=nd.label(ok[r_])
            for j in range(1,cnt+1):
                i=r_[np.nonzero(l==j)[0]]
                if len(i)<6: continue
                hgt=np.maximum(up[i],y[i]+.2);s=len(i);hgt=nd.gaussian_filter1d(hgt,2.5,mode='nearest');a_=np.minimum(np.arange(s),np.arange(s)[::-1]);hgt=np.minimum(hgt,y[i]+.12+a_*.55)
                if (hgt-y[i]).max()<1.05: continue
                WL.append(dict(k=k,q=q[i],o=o[i],y=y[i],t=hgt))
np.savez_compressed(RAW+'/dbg.npz',g=g[::2,::2],Hd=Hd[::2,::2],hard=hard[::2,::2],hm=hm[::2,::2],need=need[::2,::2],T=T[::2,::2]);import pickle;pickle.dump((WL,KIND,house,yard),open(RAW+'/dbg.pkl','wb'));say(len(WL),'walls,',sum(len(q['q']) for q in WL),'m, highest',max((q['t']-q['y']).max() for q in WL).round(1))
wl=unary_union([LineString(q['q'][1:-1]) for q in WL if len(q['q'])>3]);atwall=mask(wl.buffer(1.6))
# away from walls an edge has no step at all: a bank begins right there
hx=np.where(hard,Hd,0);he=Hd.ravel()[nearest(~hard)]
m=free&~atwall&(near<4);lim=(near-.2)*.95+.02;g=np.where(m,np.clip(g,he-lim,he+lim),g).astype('f4');g=np.where(free&atwall,np.maximum(g,he),g)
gs=g.copy()
# ---------- 3. the mesh
hardall=unary_union(list(KIND.values())).intersection(SITE);edge=[]
def pts(c,step): # even points along a ring, closer in bends
    c=c.simplify(.03);q=np.array(c.coords);o=[q[0]]
    for a,b in zip(q[:-1],q[1:]):
        L=np.hypot(*(b-a));n=max(1,math.ceil(L/step(a)));o+=[a+(b-a)*i/n for i in range(1,n+1)]
    return o
tr=cKDTree(np.c_[rx[:LINE],rz[:LINE]]);main=cKDTree(np.concatenate([r['p'][:,:2] for r in RO if r['c']<11]))
def spacing(p): d=tr.query(p)[0];s=np.interp(d,[14,60,200,420],[2.6,5.2,10.,14.]);m=main.query(p)[0];return np.minimum(s,np.interp(m,[5,30],[5.2,14]))
L=[LineString(pts(SITE.exterior.segmentize(4),lambda a:4))]
for k,G in KIND.items():
    for p in polys(G.intersection(SITE)):
        for c in[p.exterior,*p.interiors]: L.append(LineString(pts(c,lambda a:max(2.4,min(5,float(spacing(a))*1.2)))))
inner=polys(wet.buffer(-1.7));L+=[LineString(pts(p.exterior,lambda a:4)) for p in inner]
WT=.32;fat=polys(hardall.buffer(WT-.08,quad_segs=3));ft=shapely.STRtree(fat)
for q in WL: # the back of a wall
    e=LineString(q['q']);back=(LineString(q['q']+q['o']*WT)).simplify(.03);back=back.segmentize(3);back=back.difference(unary_union([fat[i] for i in ft.query(back)]))
    for g_ in getattr(back,'geoms',[back]):
        if g_.length>2: L.append(g_)
net=shapely.set_precision(unary_union(shapely.set_precision(L,.02)),.02);net=unary_union(net);say('lines',round(net.length))
seg=[];ids={};V=[]
def vid(p):
    k=(round(p[0]*50),round(p[1]*50))
    if k not in ids: ids[k]=len(V);V.append((k[0]/50,k[1]/50))
    return ids[k]
for g_ in net.geoms:
    c=[vid(p) for p in g_.coords];seg+=[(a,b) for a,b in zip(c[:-1],c[1:]) if a!=b]
nl=len(V);segT=cKDTree(np.concatenate([np.linspace(V[a],V[b],max(2,int(math.dist(V[a],V[b])/1.)+1)) for a,b in seg]));I=[];LV=[2.4*1.42**i for i in range(6)]
for i,s in enumerate(LV):
    j,k=np.mgrid[0:int(1152/(s*.866))+1,0:int(2944/s)+1];p=np.c_[(k*s+(j%2)*s/2).ravel()+X0,(j*s*.866).ravel()+Z0];p=np.round((p+np.random.default_rng(i).uniform(-.14,.14,p.shape)*s)*4)/4;want=spacing(p);z=(want>=s*(0 if i==0 else 1))&(want<s*1.42 if i<5 else True);p=p[z&(p[:,0]>X0+1)&(p[:,0]<XE-1)&(p[:,1]>Z0+1)&(p[:,1]<ZE-1)];I.append(p)
I=np.concatenate(I);I=I[segT.query(I)[0]>.42*spacing(I)+.2];say(nl,'on lines',len(I),'between')
fatk={k:G.buffer(.03) for k,G in KIND.items()};[shapely.prepare(G) for G in fatk.values()]
wt=cKDTree(np.concatenate([q['q']+q['o']*WT for q in WL]));wtop=np.concatenate([q['t'] for q in WL])
whole=np.where(hard,gout,g).astype('f4')
def lift(p): # the height of a point of the mesh
    y=at(whole,*p.T);d,i=wt.query(p,k=2,distance_upper_bound=.75);z=np.isfinite(d[:,1]);k=1/np.maximum(d[z],1e-3);y[z]=(wtop[np.minimum(i[z],len(wtop)-1)]*k).sum(1)/k.sum(1);z1=np.isfinite(d[:,0])&~z;y[z1]=wtop[i[z1,0]]
    b=np.zeros(len(p),bool)
    for k,G in fatk.items(): z=shapely.contains_xy(G,*p.T);y[z]=at(F[k],*p[z].T);b|=z
    return y,b
@njit(cache=True)
def raster(V,Y,T,H,W,s,x0,z0): # heights every s metres, as the mesh has them
    O=np.full((H,W),np.nan,'f4');I=np.full((H,W),-1,'i4')
    for t in range(len(T)):
        a,b,c=T[t];ax,az=V[a];bx,bz=V[b];cx,cz=V[c];d=(bx-ax)*(cz-az)-(cx-ax)*(bz-az)
        if abs(d)<1e-9: continue
        for j in range(max(0,int(math.ceil((min(az,bz,cz)-z0)/s-1e-6))),min(H-1,int((max(az,bz,cz)-z0)/s+1e-6))+1):
            for i in range(max(0,int(math.ceil((min(ax,bx,cx)-x0)/s-1e-6))),min(W-1,int((max(ax,bx,cx)-x0)/s+1e-6))+1):
                x=i*s+x0-ax;z=j*s+z0-az;u=(x*(cz-az)-(cx-ax)*z)/d;v=((bx-ax)*z-x*(bz-az))/d
                if u>=-1e-6 and v>=-1e-6 and u+v<=1.000001: O[j,i]=Y[a]+(Y[b]-Y[a])*u+(Y[c]-Y[a])*v;I[j,i]=t
    return O,I
V=np.array(V);tgt=np.where(M['street'],Hd,np.where(hard|atwall,np.nan,g))[1::2,1::2];fine=np.where(M['street'],.09,9)[1::2,1::2][:1151,:2942] # a carriageway follows its road to 9 cm
for it in range(3):
    P=np.r_[V[:nl],I];_,u=np.unique(np.round(P*50).astype('i8'),axis=0,return_index=True);keep=np.sort(u);keep=np.r_[np.arange(nl),keep[keep>=nl]];P=P[keep]
    D=triangle.triangulate(dict(vertices=P,segments=np.array(seg)),'pQ');P,TR=D['vertices'],D['triangles'].astype('i4');Y,built=lift(P);O,Q=raster(P,Y,TR,1151,2942,1.,X0+.75,Z0+.75);say(len(P),'points',len(TR),'triangles')
    if it==2: break
    e=np.abs(O-tgt[:1151,:2942]);e=np.nan_to_num(e)/np.minimum(fine,np.interp(np.sqrt(spacing(np.stack(np.meshgrid(np.arange(0,2942,8.)+X0,np.arange(0,1151,8.)+Z0),-1).reshape(-1,2))).reshape(144,-1),[1.5,3.4],[.16,.55]).repeat(8,0).repeat(8,1)[:1151,:2942]);pk=(e>1)&(e==nd.maximum_filter(e,5));j,i=np.nonzero(pk);n=np.c_[i+X0+.75,j+Z0+.75];I=np.r_[I,n[segT.query(n)[0]>.9]]
A=P[TR[:,1]]-P[TR[:,0]];B=P[TR[:,2]]-P[TR[:,0]];fl=(A[:,0]*B[:,1]-A[:,1]*B[:,0]);TR=TR[np.abs(fl)>1e-6];fl=fl[np.abs(fl)>1e-6];TR[fl>0]=TR[fl>0][:,::-1] # seen from above, anticlockwise with z to the south
np.savez_compressed(RAW+'/mesh.npz',P=P,Y=Y,T=TR,built=built,g=gs[::2,::2])
# ---------- the file: points by squares of 128 m, centimetres from their corner; triangles by square
tile=lambda q:np.minimum((q[:,1]-Z0)//128,8).astype(int)*23+np.minimum((q[:,0]-X0)//128,22).astype(int)
mo=lambda q:(lambda x,z:sum(((x>>b&1)<<2*b)|((z>>b&1)<<2*b+1) for b in range(7)))(((q[:,0]-X0)%128).astype(int),((q[:,1]-Z0)%128).astype(int))
od=np.lexsort((mo(P),tile(P)));inv=np.empty(len(P),int);inv[od]=np.arange(len(P));P,Y=P[od],Y[od];TR=inv[TR];TR=np.stack([np.roll(t,-int(np.argmin(t))) for t in TR]);c=P[TR].mean(1);TR=TR[np.lexsort((TR[:,1],TR[:,0],tile(c)))];c=P[TR].mean(1)
nv=np.bincount(tile(P),minlength=207);nt=np.bincount(tile(c),minlength=207);tl=tile(P);xy=np.c_[np.round((P[:,0]-X0-tl%23*128)*100),np.round((P[:,1]-Z0-tl//23*128)*100),np.round((Y-900)*50)].astype('i8');assert xy.min()>=0 and xy.max()<65536
zig=lambda v:np.where(v<0,-2*v-1,2*v);ix=np.c_[zig(np.diff(np.r_[0,TR[:,0]])),TR[:,1]-TR[:,0],TR[:,2]-TR[:,0]];assert ix.min()>=0
by=lambda v,n:[(v>>8*b&255).astype('u1') for b in range(n)]
head=np.r_[len(P),len(TR),nv,nt].astype('u4').view('u1');data=np.concatenate([head]+[q for k in range(3) for q in by(xy[:,k],2)]+[q for k in range(3) for q in by(ix[:,k],3)]);n=1024*3;data=np.pad(data,(0,-len(data)%n));Image.fromarray(data.reshape(-1,1024,3)).save(OUT+'/valley.png',optimize=True);say('valley.png',os.path.getsize(OUT+'/valley.png'))
json.dump([dict(k=q['k'],p=[round(float(v),2) for a in zip(*q['q'].T,*q['o'].T,q['y'],q['t']) for v in a]) for q in WL],open(RAW+'/walls_plan.json','w'))
# ---------- the outlines as distances, exact to the centimetre
def sdf(g,s,c=4.):
    zz,xx=np.mgrid[0:H//s,0:W//s]*float(s)+s/2;xx+=X0;zz+=Z0;m=mask(g,2);d=cv2.distanceTransform(m.astype('u1'),cv2.DIST_L2,5)*.5-cv2.distanceTransform((~m).astype('u1'),cv2.DIST_L2,5)*.5;d=d.reshape(H//s,2*s,W//s,2*s).mean((1,3));z=np.abs(d)<c+1.2;b=g.boundary
    P_=shapely.points(xx[z],zz[z]);sg=[]
    for l in getattr(b,'geoms',[b]): q=np.array(l.segmentize(6).coords);sg.append(np.stack([q[:-1],q[1:]],1))
    t=shapely.STRtree(shapely.linestrings(np.concatenate(sg)));e=t.query_nearest(P_,return_distance=True,all_matches=False)[1];shapely.prepare(g);ins=shapely.contains_xy(g,xx[z],zz[z]);d[z]=np.where(ins,e,-e);return np.clip(np.round(128+np.clip(d,-c,c)*127/c),1,255).astype('u1')
gg=nd.gaussian_filter(np.where(hard,Hd,g),1.2);gz,gx=np.gradient(gg,.5);tilt=nd.maximum_filter((np.hypot(gx,gz)>.30)&~hard&~hm,3);flat=outline(nd.binary_opening(ym&~tilt,np.hypot(*np.mgrid[-4:5,-4:5])<4.3)[:h,:w],2).simplify(.4);yard=scrap(rounded(flat,1.3),60,40) # nobody paves a bank
yd=unary_union([plat_,yard.difference(unary_union([bed,rack,wet,plat_]).buffer(.3))]);walkable=unary_union([big,walk,square.difference(unary_union([bed,rack,wet]).buffer(.3))]).buffer(.02);pav=unary_union([walkable,yd,small.difference(unary_union([bed,rack,wet]).buffer(.3)),house.buffer(.6).intersection(yd.buffer(2.5))]);pav=scrap(pav.buffer(.7).buffer(-.7),2,6)
bigg=big.difference(unary_union([plat_,rack,bed]).buffer(.1));A=np.stack([sdf(bigg,1),sdf(walkable,1),sdf(pav,1)],-1);say('painted')
B=np.stack([sdf(wet,2),sdf(unary_union([bed,rack]),2),sdf(outline(nd.binary_opening(K['wood'][::2,::2],iterations=2),2).simplify(1),2)],-1)
for n,a in(('a',A),('b',B)): Image.fromarray(a).save(f'{OUT}/valley_{n}.webp',lossless=True,quality=100,method=4,exact=True)
say('done',[os.path.getsize(f'{OUT}/valley_{n}.webp') for n in'ab'])
import pickle;pickle.dump(dict(KIND=KIND,yard=yard,walk=walk,square=square,big=big,house=house,pav=pav),open(RAW+'/plan.pkl','wb'))
