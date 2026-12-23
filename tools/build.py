"""Bake raw swisstopo data into compact game assets (web/data).
World frame: x = E-2647000, z = -(N-1166000), y = metres above sea level."""
import json,sys,os,heapq,math,numpy as np,tifffile
from PIL import Image,ImageDraw
from scipy import ndimage as nd
RAW,OUT,STAGE=sys.argv[1:4]; os.makedirs(OUT,exist_ok=True)
CX,CN=2647000,1166000
W=lambda p:(p[0]-CX,CN-p[1])
def mosaic(tag,e0,n0,e1,n1,res):
    k=int(1000/res);H=np.full(((n1-n0)*k,(e1-e0)*k),np.nan,np.float32)
    for e in range(e0,e1):
        for n in range(n0,n1):
            p=f"{RAW}/{tag}/{e}_{n}.tif"
            if os.path.exists(p):
                a=tifffile.imread(p).astype(np.float32);a[a<-100]=np.nan
                H[(n1-1-n)*k:(n1-n)*k,(e-e0)*k:(e-e0+1)*k]=a
    return H
def sample(H,e0,n1,res,E,N):
    return nd.map_coordinates(H,[(n1*1000-N)/res-.5,(E-e0*1000)/res-.5],order=1,mode="nearest")
# ---------- heights
D=mosaic("dtm",2636,1151,2657,1172,2.0)
bad=np.isnan(D)
if bad.any():
    print("dtm holes",bad.mean()); idx=nd.distance_transform_edt(bad,return_distances=False,return_indices=True); D=D[tuple(idx)]
h_at=lambda E,N:sample(D,2636,1172,2.0,np.asarray(E,float),np.asarray(N,float))
Ds=nd.uniform_filter(D,5)
gE=2636000+np.arange(2049)*10.; gN=1171980-np.arange(2049)*10.
mid=sample(Ds,2636,1172,2.0,*np.meshgrid(gE,gN))
cE=2645000+np.arange(1601)*2.5; cN=1169000-np.arange(2401)*2.5
core=sample(D,2636,1172,2.0,*np.meshgrid(cE,cN)).astype(np.float64)
print("mid",mid.min(),mid.max(),"core",core.min(),core.max())
# ---------- routes
roads=json.load(open(RAW+"/roads.json")); G={};geo={}
key=lambda p:(round(p[0]/1.5),round(p[1]/1.5))
def cost(o): return {16:6.,15:1.,11:1.1,10:1.3,9:2.}.get(o,4.)
for v in roads.values():
    for l in v["g"]["coordinates"]:
        for a,b in zip(l,l[1:]):
            d=math.dist(a,b)*cost(v["p"]["objektart"]);A,B=key(a),key(b);geo[A]=a[:2];geo[B]=b[:2]
            G.setdefault(A,[]).append((B,d));G.setdefault(B,[]).append((A,d))
def near(p): return min(G,key=lambda k:math.dist(geo[k],p))
def path(pts):
    out=[]
    for s,t in zip(pts,pts[1:]):
        s,t=near(s),near(t);Q=[(0,s)];dist={s:0};prev={}
        while Q:
            d,u=heapq.heappop(Q)
            if u==t:break
            if d>dist[u]:continue
            for v,w in G[u]:
                if d+w<dist.get(v,1e18):dist[v]=d+w;prev[v]=u;heapq.heappush(Q,(d+w,v))
        assert t in dist,(s,t)
        r=[t]
        while r[-1]!=s:r.append(prev[r[-1]])
        out+=[geo[k] for k in r[::-1]][1 if out else 0:]
    return np.array(out)
def resample(P,step):
    s=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))];n=max(2,int(round(s[-1]/step)));t=np.linspace(0,s[-1],n+1)
    return np.c_[np.interp(t,s,P[:,0]),np.interp(t,s,P[:,1])]
def smooth(P,sig):
    e=P[[0,-1]].copy();n=int(sig*4);A=np.r_[2*P[0]-P[n:0:-1],P,2*P[-1]-P[-2:-n-2:-1]]
    Q=nd.gaussian_filter1d(A,sig,axis=0)[n:-n];Q[0],Q[-1]=e;return Q
h1=lambda p:round(float(h_at([p[0]],[p[1]])[0]),1)
routes={}
for name,pts,hw in[("cart",[(2647890,1167612),(2646975,1166395)],2.0),("bike",[(2646975,1166300),(2647283,1166000),(2647217,1165600),(2647630,1165300),(2647780,1165130),(2647160,1164630),(2646200,1163905)],2.0)]:
    P=resample(smooth(resample(path(pts),1.),4),2.);P=resample(P,2.)
    y=smooth(np.c_[h_at(P[:,0],P[:,1])]*1.0,9)[:,0]
    routes[name]=dict(P=P,y=y,hw=hw)
    g=np.diff(y)/2; print(name,len(P)*2,"m",y[0],y[-1],"grade",g.min(),g.max(),"uphill m",(g>0.01).sum()*2)
# cliff walk: real TLM alignment (summit loop -> cliff side -> viewing platform)
CW=[(66,-1803),(57,-1812),(56.5,-1826),(48,-1842),(38,-1851),(34.5,-1857),(43,-1865.5),(42,-1874),(35,-1873),(27,-1866),(25,-1857),(28,-1840),(32,-1831),(36,-1822),(37.5,-1808),(37.5,-1797),(31,-1789),(30.5,-1781.5),(41,-1769),(46,-1761),(46,-1752),(42.5,-1743),(41,-1733),(38,-1722),(34,-1706)]
P=np.array([(x+CX,CN-z) for x,z in CW]);P=resample(smooth(resample(P,.5),4),1.)
rr=np.linspace(0,1.3,3);tt=np.linspace(0,6.283,9)
hi=np.max([h_at(P[:,0]+r*math.cos(t),P[:,1]+r*math.sin(t)) for r in rr for t in tt],axis=0)
L=len(P);env=np.interp(np.arange(L),[0,L*.28,L*.42,L-47,L-1],[2172,2182,2181.8,2168.4,2168.4])
y=np.maximum(env,hi+.12);y[:12]=np.maximum(hi[:12]+.1,2100);y=nd.maximum_filter1d(y,5);y=smooth(y[:,None],5)[:,0]
walk=dict(P=P,y=y,hw=.8);print("walk",L,"m; max above ground",(y-h_at(P[:,0],P[:,1])).max(), y[::20].round(1))
# ---------- road masks + burn
def dist_field(lines,sc=2):
    im=Image.new("L",(1601*sc,2401*sc),255);d=ImageDraw.Draw(im)
    for l in lines:d.line([((x-2645000)/2.5*sc+sc/2,(1169000-y)/2.5*sc+sc/2) for x,y in l],fill=0)
    return (nd.distance_transform_edt(np.array(im)>0)*2.5/sc)[sc//2::sc,sc//2::sc][:2401,:1601]
from scipy.spatial import cKDTree
EE,NN=np.meshgrid(cE,cN);best=np.full(core.shape,99.)
for r in routes.values():
    fine=resample(r["P"],.25);yy=np.interp(np.linspace(0,1,len(fine)),np.linspace(0,1,len(r["y"])),r["y"])
    m=np.zeros(core.shape,bool);m[np.clip(((1169000-fine[:,1])/2.5).round().astype(int),0,2400),np.clip(((fine[:,0]-2645000)/2.5).round().astype(int),0,1600)]=1
    m=nd.binary_dilation(m,iterations=8);d,i=cKDTree(fine).query(np.c_[EE[m],NN[m]])
    b=best[m];best[m]=np.minimum(b,d);w=np.clip((9-d)/(9-(r["hw"]+2.6)),0,1);w=w*w*(3-2*w)
    core[m]=core[m]*(1-w)+(yy[i]-.02)*w
other=[[p[:2] for p in l] for v in roads.values() if v["p"]["objektart"] in(8,9,10,11,12,15) for l in v["g"]["coordinates"]]
cab=json.load(open(RAW+"/cables.json"))
paths=[[p[:2] for p in l] for v in roads.values() if v["p"]["objektart"]==16 for l in v["g"]["coordinates"] if not(l[0][0]>2647000 and l[0][0]<2647090 and 1167725<l[0][1]<1167899)]
do=dist_field(other);dp=dist_field(paths)
if STAGE=="cover":
    # ---------- buildings
    B0=mosaic("dsm",2644,1161,2650,1169,.5);print("dsm nan",np.isnan(B0).mean())
    yy,xx=np.mgrid[0:16000,0:12000].astype(np.float32)
    gnd=np.empty_like(B0)
    for i in range(0,16000,1000): gnd[i:i+1000]=sample(D,2636,1172,2.0,2644000+(xx[i:i+1000]+.5)*.5,1169000-(yy[i:i+1000]+.5)*.5)
    del xx,yy
    chm=np.nan_to_num(B0-gnd,nan=0).clip(0,60);del B0,gnd
    bl=json.load(open(RAW+"/buildings.json"));bimg=Image.new("L",(12000,16000));bd=ImageDraw.Draw(bimg);blds=[]
    for v in bl.values():
        for poly in v["g"]["coordinates"]:
            P=np.array(poly[0])[:,:2]
            if len(P)<4:continue
            q=[((x-2644000)*2,(1169000-y)*2) for x,y in P];bd.polygon(q,fill=1)
            bestA=None
            for a,b in zip(P,P[1:]):
                t=math.atan2(b[1]-a[1],b[0]-a[0]);R=np.array([[math.cos(t),math.sin(t)],[-math.sin(t),math.cos(t)]]);Q=P@R.T
                lo,hi=Q.min(0),Q.max(0);A=np.prod(hi-lo)
                if bestA is None or A<bestA[0]:bestA=(A,((lo+hi)/2)@R,hi-lo,t)
            A,c,sz,t=bestA
            x0,y0=int((c[0]-2644000)*2),int((1169000-c[1])*2);r=int(max(4,min(sz)*.7))
            w=chm[max(0,y0-r):y0+r,max(0,x0-r):x0+r]
            if not w.size or A<12:continue
            top=float(np.percentile(w,85))
            if top<2: continue
            if sz[0]<sz[1]: sz=sz[::-1];t+=math.pi/2
            t=(t+math.pi/2)%math.pi-math.pi/2
            rad=np.array([[sz[0]/2*math.cos(t)*i-sz[1]/2*math.sin(t)*j,sz[0]/2*math.sin(t)*i+sz[1]/2*math.cos(t)*j] for i in(-1,1) for j in(-1,1)])+c
            g=h_at(rad[:,0],rad[:,1])
            if min(cKDTree(r_["P"]).query(c)[0]-r_["hw"]-1.2-sz[1]/2 for r_ in routes.values())<0: continue
            x,z=W(c);blds.append([round(x,1),round(z,1),round(float(g.min()),1),round(sz[0],1),round(sz[1],1),round(min(top,18),1),round(t,2),round(float(g.max()-g.min()),1)])
    print("buildings",len(blds))
    # ---------- trees
    bm=nd.binary_dilation(np.array(bimg)>0,iterations=4)
    c2=chm.copy();c2[bm]=0;sm=nd.gaussian_filter(c2,1.2)
    mx=(nd.maximum_filter(sm,size=9)==sm)&(sm>3.0)
    r,c=np.nonzero(mx);E=2644000+(c+.5)*.5;N=1169000-(r+.5)*.5;h=chm[r,c].clip(3,42)
    # drop spikes (cables, masts): need canopy mass around
    mass=nd.uniform_filter((c2>1.5).astype(np.float32),7)[r,c];k=mass>.45
    for ro in routes.values(): k&=cKDTree(ro["P"]).query(np.c_[E,N])[0]>ro["hw"]+1.9
    cab=json.load(open(RAW+"/cables.json"));cl=np.concatenate([resample(np.array(l)[:,:2],3.) for v in cab.values() if (v["p"]["name"] or"").startswith("First") for l in v["g"]["coordinates"]])
    k&=cKDTree(cl).query(np.c_[E,N])[0]>7
    E,N,h=E[k],N[k],h[k];print("trees",len(E),np.percentile(h,[5,50,95]))
    # forest far outside the DSM area is carried by the orthophoto only
    def pack(cols,name):
        n=len(cols[0]);w=1024;H=math.ceil(n/w);a=np.zeros((H*len(cols),w,3),np.uint8)
        for i,cc in enumerate(cols):
            u=np.zeros(H*w,np.uint32);u[:n]=np.round(cc).astype(np.uint32);u=u.reshape(H,w);a[i*H:(i+1)*H,:,0]=u>>8;a[i*H:(i+1)*H,:,1]=u&255
        Image.fromarray(a).save(f"{OUT}/{name}.png",optimize=True)
    o=np.lexsort((E,(N//250),(E//250)))
    pack([(E[o]-2644000)*10,(1169000-N[o])*8,h[o]*100],"trees")
    # canopy / building cover on the core grid
    cov=nd.uniform_filter((chm>2).astype(np.float32),7);ii=((1169000-NN)*2).clip(0,15999).astype(int);jj=((EE-2644000)*2).clip(0,11999).astype(int);cov=cov[ii,jj]
    np.save(RAW+"/cov.npy",cov);json.dump(blds,open(RAW+"/blds.json","w"))
    sys.exit()
cov=np.load(RAW+"/cov.npy");blds=json.load(open(RAW+"/blds.json"))
mask=np.dstack([np.clip(best*16,0,255),np.clip(np.minimum(do,dp+1.6)*16,0,255),cov*255]).astype(np.uint8)
Image.fromarray(mask).save(f"{OUT}/mask.png",optimize=True)
if STAGE=="mask":sys.exit()
# ---------- heights to PNG: 2-D delta, zigzag, split bytes
def hpng(H,off,sc,name):
    u=np.round((H-off)*sc).astype(np.int64);d=u.copy();d[:,1:]-=u[:,:-1];e=d.copy();e[1:]-=d[:-1]
    z=np.where(e>=0,2*e,-2*e-1)&0xffff;z[0,0]=u[0,0]
    e2=e.copy();assert (np.abs(e2.ravel()[1:])<32767).all()
    a=np.zeros(H.shape+(3,),np.uint8);a[...,0]=z>>8;a[...,1]=z&255;Image.fromarray(a).save(f"{OUT}/{name}.png",optimize=True)
    return dict(w=H.shape[1],h=H.shape[0],off=off,sc=sc)
meta=dict(core=hpng(core,800,20,"core"),mid=hpng(mid,400,8,"mid"))
# ---------- far ring (Mapzen terrarium), 400 m grid
z10=np.zeros((8*256,8*256))
for x in range(531,539):
    for y in range(358,366):
        a=np.array(Image.open(f"{RAW}/far/10_{x}_{y}.png").convert("RGB")).astype(float);z10[(y-358)*256:(y-357)*256,(x-531)*256:(x-530)*256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
from pyproj import Transformer
T=Transformer.from_crs(2056,3857,always_xy=True);fE=2596000+np.arange(251)*400.;fN=1212000-np.arange(251)*400.
X,Y=T.transform(*np.meshgrid(fE,fN));M=20037508.342789244;px=(X+M)/(2*M)*1024*256-531*256;py=(M-Y)/(2*M)*1024*256-358*256
print("far px",px.min(),px.max(),py.min(),py.max())
meta["far"]=hpng(nd.map_coordinates(nd.uniform_filter(z10,3),[py,px],order=1,mode="nearest"),0,8,"far")
# ---------- lines
R2=lambda a,n=2:[round(float(v),n) for v in a]
meta["routes"]={k:dict(x=R2(r["P"][:,0]-CX),z=R2(CN-r["P"][:,1]),y=R2(r["y"]),hw=r["hw"]) for k,r in {**routes,"walk":walk}.items()}
meta["cables"]={v["p"]["name"]:[R2(W(p),1)+[h1(p)] for l in v["g"]["coordinates"] for p in l] for v in cab.values() if v["p"]["name"]}
meta["buildings"]=blds
near1=[[R2(W(p),1)+[h1(p)] for p in l] for l in paths if min(math.dist(p,(2647030,1167760)) for p in l)<90]
json.dump(near1,open(RAW+"/firstpaths.json","w"))
json.dump(meta,open(f"{OUT}/world.json","w"),separators=(",",":"))
# ---------- imagery
if STAGE!="all":sys.exit()
for e in range(2645,2649):
    for n in range(1163,1169):
        Image.open(f"{RAW}/img/1000_{e*1000}_{n*1000}.jpg").save(f"{OUT}/c{e-2645}_{1168-n}.webp",quality=72,method=6)
A=Image.new("RGB",(4096,4096))
for i in range(8):
    for j in range(8):A.paste(Image.open(f"{RAW}/img/2560_{2636000+i*2560}_{1151500+j*2560}.jpg"),(i*512,(7-j)*512))
for i in range(2):
    for j in range(2):A.crop((i*2048,j*2048,i*2048+2048,j*2048+2048)).save(f"{OUT}/m{i}_{j}.webp",quality=74,method=6)
