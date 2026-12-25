"""Roads of Grindelwald along the railway, from Schwendi to the main street (swissTLM3D lines, swissALTI3D 0.5 m heights), the track of the Wengernalpbahn, and the squares.
town.py RAW web/data   (after tools/ground.py) writes web/data/town.json: nodes, roads {w width, c class, a, b node, p [x,z,y..] every 4 m}, wab [x,z,y..], cross [road, metres]"""
import sys,json,math,collections,os,numpy as np,tifffile
from scipy import ndimage as nd
RAW,OUT=sys.argv[1:3];R=RAW+'/rail';H=np.zeros((4000,6000),'f4');D=H.copy()
for f in os.listdir(R):
    if f[:2] in('d_','s_') and f.endswith('.tif'): e,n=map(int,f[2:-4].split('_'));(H if f[0]=='d' else D)[(1164-n)*2000:(1165-n)*2000,(e-2643)*2000:(e-2642)*2000]=tifffile.imread(f'{R}/{f}')
H=nd.gaussian_filter(H,.8);at=lambda M,x,z:nd.map_coordinates(M,[(np.asarray(z)-1000)*2-.5,(np.asarray(x)+4000)*2-.5],order=1)
L=json.load(open(OUT+'/rail.json'));RX,RZ,RY=map(np.array,(L['x'],L['z'],L['y']))
W={9:6.6,10:5.4,11:3.8,15:2.8}
def game(l): return [(round(p[0]-2647000,2),round(1166000-p[1],2)) for p in l]
F=[]
for k,r in json.load(open(RAW+'/roads.json')).items():
    c={8:9,20:9}.get(r['p']['objektart'],r['p']['objektart'])
    if c not in W or r['p']['belagsart']!=100: continue
    for l in r['g']['coordinates'] if r['g']['type']=='MultiLineString' else [r['g']['coordinates']]:
        P=game(l);q=np.array(P);far=np.hypot(q[:,0][:,None]-RX[::20],q[:,1][:,None]-RZ[::20]).min(1);x,z=q.mean(0)
        if q[:,0].min()<-3985 or q[:,0].max()>-1035: continue
        if far.min()>(330 if c<11 else 130) and not(c<11 and -2420<x and z<2480): continue
        if k[-4:] in('8055','4395','0600'): continue # the lane behind the platform is part of the promenade
        P=[p for p in P if p[0]>-3942 and p[1]>1336] # as far as the drawn ground goes
        if len(P)>1: F.append([c,P])
# the survey cuts a road at every small thing: join the pieces where only two of a kind meet
def join(F):
    while 1:
        E=collections.defaultdict(list)
        for i,(c,P) in enumerate(F): E[P[0]].append((i,0));E[P[-1]].append((i,1))
        for n,v in E.items():
            if len(v)==2 and v[0][0]!=v[1][0] and F[v[0][0]][0]==F[v[1][0]][0]:
                (i,a),(j,b)=v;A,B=F[i][1],F[j][1];A=A if a else A[::-1];B=B if not b else B[::-1];F=[f for k,f in enumerate(F) if k not in(i,j)]+[[F[i][0],A+B[1:]]];break
        else: return F
F=join(F);nodes=[];idx={}
def node(p):
    if p not in idx: idx[p]=len(nodes);nodes.append(p)
    return idx[p]
def even(P,step=4.):
    P=np.array(P);d=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))];n=max(1,round(d[-1]/step));s=np.linspace(0,d[-1],n+1)
    fine=np.linspace(0,d[-1],max(4,int(d[-1]*2)+1));q=np.stack([np.interp(fine,d,P[:,k]) for k in(0,1)],1);g=min(5,len(fine)/8)
    pad=int(4*g)+1;pad=min(pad,len(fine)-1);e=np.r_[2*q[0]-q[pad:0:-1],q,2*q[-1]-q[-2:-pad-2:-1]];q=nd.gaussian_filter1d(e,g,axis=0)[pad:pad+len(fine)];return np.stack([np.interp(s,fine,q[:,k]) for k in(0,1)],1)
roads=[dict(c=c,w=W[c],a=node(P[0]),b=node(P[-1]),p=even(P)) for c,P in F if len(P)>1]
RING=[i for i,r in enumerate(roads) if np.hypot(*(r['p']-[-2513,1995]).T).max()<14 and r['c']==9 or (r['c']==10 and np.hypot(*(r['p']-[-2513,1995]).T).max()<14)]
# the rack railway to Grund
T=json.load(open(RAW+'/rail.json'));tl=lambda k:game([p for l in(T[k]['g']['coordinates'] if T[k]['g']['type']=='MultiLineString' else [T[k]['g']['coordinates']]) for p in l])
wab=[]
for k in('695310','703012','703013','711442','711443','695309'):
    q=tl(k);end=wab[-1] if wab else None
    if k=='695310' and q[0][0]<q[-1][0]: q=q[::-1]
    if end and math.dist(q[-1],end)<math.dist(q[0],end): q=q[::-1]
    wab+=q if not wab else q[1:]
wab=even(wab,3.);wy=at(H,*wab.T);ws=np.r_[0,np.cumsum(np.hypot(*np.diff(wab,axis=0).T))];i=[k for k in range(len(wab)) if -1609<wab[k,0]<-1588];a,b=i[0]-1,i[-1]+1;wy[a:b+1]=np.interp(ws[a:b+1],ws[[a,b]],wy[[a,b]]);WB=[a,b];wy=nd.gaussian_filter1d(wy,2.5,mode='nearest')
# heights of the roads
def base(p):
    y=at(H,*p.T);d=np.hypot(p[:,0]+2556,p[:,1]-1992.5);k=np.clip((34-d)/20,0,1);k=k*k*(3-2*k);top=np.interp(1537,np.arange(len(RY)),RY)+.26+6.12;y=np.where((d<12),top,y)*k+y*(1-k) # over the railway at the Terminal
    s=at(D,*p.T);r=(np.hypot(p[:,0]+2283,p[:,1]-2318)<34);r|=(np.hypot(p[:,0]+3758,p[:,1]-1570)<17)|(np.hypot(p[:,0]+3485,p[:,1]-1968)<7);return np.where(r&(s-y>.5),s,y) # over the river at Grund and Schwendi, over the brook
for r in roads: r['y']=base(r['p'])
def side(p):
    t=np.gradient(p,axis=0);t/=np.hypot(*t.T)[:,None]+1e-9;return np.stack([-t[:,1],t[:,0]],1)
# the middle of the carriageway and its width, measured across the drawn road (tools/ground.py): the line of the survey wanders by up to a metre
G2=np.load(RAW+'/ground2.npz');GH=G2['G'];X0,Z0=-3950,1330;LANE=np.unpackbits(np.load(RAW+'/ground.npz')['fine']).reshape(6,1152*4,2944*4)[0].astype(bool)
OF=G2['off'];FL=nd.binary_dilation(np.abs(OF).sum(-1)>0,iterations=3)
def tri(x,z): # beside a wall the points of the grid have been moved: as wallAt() in world.js
    I,J=int((x-X0)//2),int((z-Z0)//2);q=lambda j,i:(X0+i*2+OF[j,i,0],Z0+j*2+OF[j,i,1],GH[j,i])
    for r in range(3):
        for j in range(J-r,J+r+1):
            for i in range(I-r,I+r+1):
                if max(abs(i-I),abs(j-J))!=r or not(0<=j<GH.shape[0]-1 and 0<=i<GH.shape[1]-1): continue
                for t in(((j,i),(j+1,i),(j,i+1)),((j,i+1),(j+1,i),(j+1,i+1))):
                    a,b,c=(q(*v) for v in t);e1,f1,e2,f2=b[0]-a[0],b[1]-a[1],c[0]-a[0],c[1]-a[1];d=e1*f2-e2*f1
                    if abs(d)<1e-6: continue
                    u=((x-a[0])*f2-e2*(z-a[1]))/d;v=(e1*(z-a[1])-(x-a[0])*f1)/d
                    if u>=-1e-4 and v>=-1e-4 and u+v<=1.0001: return a[2]+(b[2]-a[2])*u+(c[2]-a[2])*v
    return GH[J,I]
def ground(x,z):
    x,z=np.asarray(x,float),np.asarray(z,float);y=np.array(nd.map_coordinates(GH,[(z-Z0)/2,(x-X0)/2],order=1,mode='nearest'));f=y.reshape(-1)
    for n,(a,b) in enumerate(zip(x.ravel(),z.ravel())):
        if 0<=(b-Z0)/2<GH.shape[0] and 0<=(a-X0)/2<GH.shape[1] and FL[int((b-Z0)/2),int((a-X0)/2)]: f[n]=tri(a,b)
    return f.reshape(y.shape)
lane=lambda x,z:LANE[np.clip(((np.asarray(z)-Z0)*4).astype(int),0,4607),np.clip(((np.asarray(x)-X0)*4).astype(int),0,11775)]
C0=np.array([-2512.4,1995.8]);u=np.arange(0,9,.25)
for i,r in enumerate(roads):
    p=r['p'];q=np.stack([p[:,0],p[:,1]],1)
    if i in RING: a=np.arctan2(*(p-C0).T[::-1]);r['p']=C0+8.1*np.stack([np.cos(a),np.sin(a)],1);continue
    if r['c']>10: continue
    n=side(p);e=[]
    for k in(1,-1):
        v=np.stack([lane(p[:,0]+n[:,0]*k*t,p[:,1]+n[:,1]*k*t) for t in u],1);e.append(np.where(v[:,:5].any(1),np.array([next((u[j] for j in range(np.argmax(w[:5]),len(u)) if not w[j]),9.) for w in v]),np.nan))
    R_,L_=e;w=R_+L_;ok=np.isfinite(w)&(w>3.2)&(w<11);off=np.where(ok,(R_-L_)/2,0)
    if ok.sum()<3: continue
    off=nd.gaussian_filter1d(nd.median_filter(np.interp(np.arange(len(p)),np.nonzero(ok)[0],off[ok]),5,mode='nearest'),1.5,mode='nearest');m=np.median(w[ok]);r['w']=round(float(np.clip(m,4.2 if r['c']>9 else 5.8,8)),1)
    r['p']=p+n*np.clip(off,-1.8,1.8)[:,None]
# ends that belong together, together again; the way there over the next 16 metres
V=collections.defaultdict(list)
for i,r in enumerate(roads): V[r['a']].append((i,0));V[r['b']].append((i,-1))
for v in V.values():
    m=np.mean([roads[i]['p'][e] for i,e in v if i in RING] or [roads[i]['p'][e] for i,e in v],0)
    for i,e in v:
        p=roads[i]['p'];d=m-p[e];k=np.arange(len(p))/4.;k=np.clip(1-k,0,1)
        if i in RING: p[e]=m
        else: p+=d*(k if e==0 else k[::-1])[:,None]*1.
for r in roads: # on the ground, but on a bridge where there is one
    p=r['p'];g=ground(*p.T);y=base(p);br=(np.hypot(p[:,0]+2556,p[:,1]-1992.5)<17)|((np.hypot(p[:,0]+2283,p[:,1]-2322)<34)|(np.hypot(p[:,0]+3758,p[:,1]-1570)<17)|(np.hypot(p[:,0]+3485,p[:,1]-1968)<7))&(y-g>.5);r['up']=br;r['y']=np.where(br,y,g+.02)
for v in V.values():
    m=max(roads[i]['y'][e] for i,e in v)
    for i,e in v: roads[i]['y'][e]=m
for r in roads:
    y=r['y']
    for _ in range(6): q=y.copy();q[1:-1]=(y[:-2]+y[1:-1]*2+y[2:])/4;y=np.where(r['up'],q,y);y[[0,-1]]=r['y'][[0,-1]]
    r['y']=y
worst=max((float(np.abs(np.diff(r['y'])/4).max()),i,r['c']) for i,r in enumerate(roads));print('steepest',worst,roads[worst[1]]['p'][0],'widths',[(r['c'],r['w']) for r in roads if r['c']<11][:40])
def cross(x,z):
    b=min(((np.hypot(*(r['p']-[x,z]).T).min(),i,int(np.hypot(*(r['p']-[x,z]).T).argmin())) for i,r in enumerate(roads) if r['c']<11));return [b[1],b[2]*4] if b[0]<8 else None
CR=[cross(*q) for q in((-2709,1961),(-2493,1992),(-2354.5,1964),(-2347.6,2188),(-2282.6,2240),(-1680.7,2109),(-1416.7,2152.7),(-1583,2143),(-1262,2206),(-1330,2150))];print(CR)
json.dump(dict(roads=[dict(w=r['w'],c=r['c'],a=r['a'],b=r['b'],ring=int(i in RING),p=[round(float(v),2) for q in zip(r['p'][:,0],r['p'][:,1],r['y']) for v in q]) for i,r in enumerate(roads)],nodes=len(nodes),wab=[round(float(v),2) for q in zip(wab[:,0],wab[:,1],wy) for v in q],bridge=WB,cross=[c for c in CR if c]),open(OUT+'/town.json','w'),separators=(',',':'))
print('ring',RING,'wab',len(wab),WB,wy[[0,*WB,-1]],os.path.getsize(OUT+'/town.json'))
