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
        out+=r[::-1][1 if out else 0:]
    i=1 # a way point on a side street makes the route run in and back out again: cut such dead ends off
    while i<len(out)-1:
        if out[i-1]==out[i+1]: del out[i:i+2];i=max(1,i-1)
        else: i+=1
    return np.array([geo[k] for k in out])
def resample(P,step):
    s=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))];n=max(2,int(round(s[-1]/step)));t=np.linspace(0,s[-1],n+1)
    return np.c_[np.interp(t,s,P[:,0]),np.interp(t,s,P[:,1])]
def smooth(P,sig):
    e=P[[0,-1]].copy();n=int(sig*4);A=np.r_[2*P[0]-P[n:0:-1],P,2*P[-1]-P[-2:-n-2:-1]]
    Q=nd.gaussian_filter1d(A,sig,axis=0)[n:-n];Q[0],Q[-1]=e;return Q
# house walls as surveyed (houses.py): the course keeps clear of them
from scipy.spatial import cKDTree
WL=[q for h in json.load(open(RAW+"/walls.json")) for q in h["w"]]
wp=[];wz=[]
for a,b,c,d,z0,z1 in WL:
    n=max(2,int(math.hypot(a-c,b-d)/.4)+1);t=np.linspace(0,1,n)[:,None];wp.append(np.array([a+CX,CN-b])+(np.array([c-a,b-d]))*t);wz+=[(z0,z1)]*n
wp=np.concatenate(wp);wz=np.array(wz);wt=cKDTree(wp)
def clear(P,need): # only walls that stand between the road and head height count
    Q=P.copy();ok=(wz[:,1]>h_at(wp[:,0],wp[:,1])+.5)&(wz[:,0]<h_at(wp[:,0],wp[:,1])+2.5);wt=cKDTree(wp[ok]);wp_=wp[ok]
    for it in range(40): # sideways only, and midway between two walls where the lane is too narrow
        T_=np.gradient(Q,axis=0);T_/=np.hypot(*T_.T)[:,None];nn=np.c_[T_[:,1],-T_[:,0]];e=np.zeros(len(Q))
        for q,js in enumerate(wt.query_ball_point(Q,need+1)):
            if not js: continue
            v=wp_[js]-Q[q];a=v@T_[q];c=(v@nn[q])[abs(a)<1.6]
            for sd in(1,-1):
                m=c[c*sd>0]
                if len(m) and abs(m).min()<need: e[q]-=sd*(need-abs(m).min())
        if abs(e).max()<.05: break
        Q=Q+nn*(nd.gaussian_filter1d(e,3.)*.8)[:,None]
    d=wt.query(Q)[0];print("  moved off walls: max",np.hypot(*(Q-P).T).max().round(2),"m, closest wall now",d.min().round(2));return Q
h1=lambda p:round(float(h_at([p[0]],[p[1]])[0]),1)
# below Klusi the ride follows the public road: Obere Gletscherstrasse, then the main street (Dorfstrasse), then the ramp up to the station. ex = how much wider than the lane, each side
RC=[(q[:2],1.4 if v["p"]["strassenname"]=="Dorfstrasse" else .5 if v["p"]["objektart"]==10 else 0.) for v in roads.values() if v["p"]["objektart"] in(8,9,10,11,12,15) for l in v["g"]["coordinates"] for a,b in zip(l,l[1:]) for q in np.linspace(a,b,max(2,int(math.dist(a[:2],b[:2])/2)+1))]
rct=cKDTree(np.array([q for q,_ in RC]));rcw=np.array([w for _,w in RC])
def wider(P): return nd.gaussian_filter1d(nd.median_filter(rcw[rct.query(P)[1]],15),4)
routes={}
for name,pts,hw in[("cart",[(2647890,1167612),(2646975,1166395)],2.0),("bike",[(2646975,1166300),(2647283,1166000),(2647217,1165600),(2647630,1165300),(2647780,1165130),(2647160,1164630),(2646863,1164420),(2646692,1164212),(2646480,1163955),(2646275,1163849),(2646200,1163905)],2.0)]:
    P=resample(smooth(resample(path(pts),1.),4),2.);P=resample(P,2.)
    if name!="walk": P=resample(clear(P,3.1),2.)
    y=smooth(np.c_[h_at(P[:,0],P[:,1])]*1.0,9)[:,0]
    lim=[] # room to either side where a wall stands closer than the verge: [index, +1/-1, metres]
    T_=np.gradient(P,axis=0);T_/=np.hypot(*T_.T)[:,None];near_=wt.query_ball_point(P,6.5)
    for i,js in enumerate(near_):
        for sd in(1,-1):
            m=[abs(c) for j in js for v in[wp[j]-P[i]] for c in[v@np.array([T_[i,1],-T_[i,0]])] if c*sd>0 and abs(v@T_[i])<1.6 and wz[j,1]>y[i]+.4 and wz[j,0]<y[i]+2.3]
            if m and min(m)<4.6: lim.append([i,sd,round(min(m),2)])
    routes[name]=dict(P=P,y=y,hw=hw,lim=lim,ex=wider(P) if name=="bike" else np.zeros(len(P)))
    # a corner that still reaches into the lane: that house steps back by the few decimetres that are missing
    HS=globals().get("HS") or [json.load(open(RAW+"/walls.json")),json.load(open(OUT+"/houses.json"))]
    tr=cKDTree(P)
    for hw_,hh in zip(*HS):
        q=np.array([[a+(c-a)*t,b+(d-b)*t] for a,b,c,d,z0,z1 in hw_["w"] for t in np.linspace(0,1,max(2,int(math.hypot(a-c,b-d)/.4))) if z0<hh["o"][2]+4 and z1>hh["o"][2]+1.2])
        if not len(q) or abs(q[0,0]+CX-P[:,0]).min()>40: continue
        q=np.c_[q[:,0]+CX,CN-q[:,1]]
        v_=np.array(hh["v"]).reshape(-1,3)/100+hh["o"];e_=np.concatenate([np.linspace(v_[hh["r"][i+a]],v_[hh["r"][i+(a+1)%3]],12) for i in range(0,len(hh["r"]),3) for a in range(3)]);e_[:,0]+=CX;e_[:,1]=CN-e_[:,1]
        i_=tr.query(e_[:,:2])[1];e_=e_[(e_[:,2]>y[i_]+.3)&(e_[:,2]<y[i_]+2.5)] # eaves low enough to hit a rider
        q=np.concatenate([q,e_[:,:2]]);d_,i_=tr.query(q);w_=d_.argmin()
        if d_[w_]<2.75:
            u=(q[w_]-P[i_[w_]])/d_[w_]*min(1.6,2.75-d_[w_]);hh["o"]=[round(hh["o"][0]+u[0],2),round(hh["o"][1]-u[1],2),hh["o"][2]];print("  house",hw_["id"][-6:],"at",i_[w_]*2,"m steps back",np.hypot(*u).round(2))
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
EE,NN=np.meshgrid(cE,cN);best=np.full(core.shape,99.)
for r in routes.values():
    fine=resample(r["P"],.25);yy=np.interp(np.linspace(0,1,len(fine)),np.linspace(0,1,len(r["y"])),r["y"])
    m=np.zeros(core.shape,bool);m[np.clip(((1169000-fine[:,1])/2.5).round().astype(int),0,2400),np.clip(((fine[:,0]-2645000)/2.5).round().astype(int),0,1600)]=1
    m=nd.binary_dilation(m,iterations=9);d,i=cKDTree(fine).query(np.c_[EE[m],NN[m]])
    ex=np.interp(np.linspace(0,1,len(fine)),np.linspace(0,1,len(r["ex"])),r["ex"])[i]
    b=best[m];best[m]=np.minimum(b,np.where(d<1.92+ex,d*1.92/(1.92+ex),d-ex));w=np.clip((9.5+ex*2-d)/(9.5+ex*2-(r["hw"]+3.1+ex*1.6)),0,1);w=w*w*(3-2*w)
    core[m]=core[m]*(1-w)+(yy[i]-.02)*w
other=[[p[:2] for p in l] for v in roads.values() if v["p"]["objektart"] in(8,9,10,11,12,15) for l in v["g"]["coordinates"]]
cab=json.load(open(RAW+"/cables.json"))
# the valley station: ground cut for the hall and the stairs down to the ramp (terminal.py), yards paved as on the 10 cm aerial photo; game x,z
YARD=[[(-809.5,2019),(-779.5,2021),(-782,2038),(-789,2037),(-791.5,2049),(-815,2047),(-815,2042)],[(-840,2053),(-830,2053),(-829,2068),(-823,2070),(-825,2092),(-829,2094),(-836,2075)],[(-817,2105.5),(-802.5,2105.5),(-801.5,2113),(-801.5,2119),(-812.6,2119),(-817,2114)],[(-812.6,2117),(-805,2117),(-801.5,2128),(-801.5,2150),(-812.6,2138)]]
zs=CN-NN
def inside(q): im=Image.new("L",(1601,2401));ImageDraw.Draw(im).polygon([((x+2000)/2.5,(z+3000)/2.5) for x,z in q],fill=1);return np.array(im)>0
def cut(q,y): m=inside(q);core[m]=np.minimum(core[m],y(zs[m]) if callable(y) else y) # no higher than y (a number or a function of z)
cut([(-822,2048),(-795,2051),(-799,2081),(-808,2081),(-809,2097),(-822,2095)],1061.4)
cut([(-814.5,2094),(-806,2094),(-805.4,2108),(-813.6,2108)],lambda z:np.interp(z,[2099.4,2106.6],[1058.4,1054.8]))
paths=[[p[:2] for p in l] for v in roads.values() if v["p"]["objektart"]==16 for l in v["g"]["coordinates"] if not(l[0][0]>2647000 and l[0][0]<2647090 and 1167725<l[0][1]<1167899)]
# every other road at its own width (half): 10 m, 6 m, 4 m, 3 m, 2 m classes; the shader paints asphalt up to 1.92
do=np.full(core.shape,99.);dp=dist_field(paths)
for ks,hw_ in(((8,),4.),((9,),3.5),((10,),2.3),((11,12,15),1.92)):
    L_=[[p[:2] for p in l] for v in roads.values() if v["p"]["objektart"] in ks for l in v["g"]["coordinates"]]
    if L_: d_=dist_field(L_);do=np.minimum(do,np.where(d_<hw_,d_*1.92/hw_,d_-hw_+1.92))
# the village centre: forecourts, car parks and squares as on the aerial photo (pixels of 2646000,1163740..2646320,1163920 at 7.5 px/m)
PX=[[(1040,700),(1050,655),(1108,590),(1235,590),(1240,562),(1335,562),(1345,545),(1470,540),(1540,545),(1690,560),(1870,560),(1905,538),(2035,515),(2060,490),(2190,440),(2215,436),(2275,398),(2360,372),(2440,330),(2440,392),(2330,440),(2255,482),(2215,520),(2190,560),(2000,640),(1960,690),(1800,690),(1500,690),(1452,660),(1372,668),(1300,683),(1250,703),(1216,726),(1203,752),(1190,790),(1150,786),(1098,846),(1048,901),(998,941),(930,996),(860,1041),(790,1076),(800,1040),(920,961),(976,905),(1070,810),(1060,780)],
 [(1480,650),(1955,635),(1955,712),(1480,722)],[(900,690),(1110,650),(1100,725),(960,750),(700,770),(450,790),(430,600),(490,560),(560,560),(545,680),(700,700)],
 [(1185,775),(1265,728),(1455,728),(1505,790),(1400,860),(1330,850),(1230,825)],[(1950,635),(2060,560),(2175,530),(2400,545),(2480,565),(2480,585),(2230,592),(2200,640),(2200,800),(2245,1000),(2030,1000),(1950,940)],
 [(1060,370),(1150,350),(1300,270),(1330,300),(1325,485),(1110,490),(1060,440)],[(1465,300),(1500,300),(1520,490),(1690,440),(1690,590),(1480,590)]]
YARD+=[[(x*320/2400-1000,y*180/1350+2080) for x,y in q] for q in PX]
def yard(q,k=8): # signed distance to the outline, on a fine raster, so that edges stay smooth
    a=np.array(q);i0,j0=((a.min(0)+[2000,3000])/2.5-6).astype(int);i1,j1=((a.max(0)+[2000,3000])/2.5+7).astype(int)
    im=Image.new("L",((i1-i0)*k,(j1-j0)*k));ImageDraw.Draw(im).polygon([(((x+2000)/2.5-i0+.5)*k,((z+3000)/2.5-j0+.5)*k) for x,z in q],fill=1);m=np.array(im)>0
    d=(nd.distance_transform_edt(~m)-nd.distance_transform_edt(m))*2.5/k;s_=np.s_[j0:j1,i0:i1];do[s_]=np.minimum(do[s_],np.clip(d[k//2::k,k//2::k]+1.92,0,99))
for q in YARD: yard(q)
# the main street and its kerbs: asphalt all the way across, grass only behind them
sys.path.insert(0,__file__.rsplit('/',1)[0]);from mainstreet import join
b_=routes["bike"]["P"];do=np.minimum(do,np.maximum(0,dist_field([join(b_[:,0]-2647000,1166000-b_[:,1])*[1,-1]+[2647000,1166000]])-3.1)*1.7)
# pavement before the hotel: level with the street
m_=inside([(-806,2166),(-735,2164),(-732,2178),(-806,2178)]);_,i_=cKDTree(routes["bike"]["P"]).query(np.c_[EE[m_],NN[m_]]);core[m_]=np.minimum(core[m_],routes["bike"]["y"][i_]+.08)
# pavements along the main street (village.js): no grass there
BP,BX=routes["bike"]["P"],routes["bike"]["ex"];t_=np.gradient(BP,axis=0);t_/=np.linalg.norm(t_,axis=1)[:,None]
k_=np.flatnonzero((BX>1.3)&(BP[:,1]<1163990)&(BP[:,0]>2646262))
for s_ in(1,-1): do=np.minimum(do,np.maximum(0,dist_field([BP[k_]+np.c_[t_[k_,1],-t_[k_,0]]*4.5*s_])-.9))
hs=json.load(open(RAW+"/walls.json"))
def off_houses(E,N): # keep trees out of every surveyed roof
    im=Image.new("L",(12000,16000));d=ImageDraw.Draw(im)
    for h in hs:
        for i in range(0,len(h["r"]),3): d.polygon([((x+CX-2644000)*2,(z+3000)*2) for x,z in h["r"][i:i+3]],fill=1)
    m=nd.binary_dilation(np.array(im)>0,iterations=3);return ~m[((1169000-N)*2).clip(0,15999).astype(int),((E-2644000)*2).clip(0,11999).astype(int)]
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
    for ro in routes.values(): dq,iq=cKDTree(ro["P"]).query(np.c_[E,N]);k&=dq>ro["hw"]+1.9+ro["ex"][iq]*1.7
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
def tpng(E,N,h):
    n=len(E);w=1024;H_=math.ceil(n/w);a=np.zeros((H_*3,w,3),np.uint8)
    for i,cc in enumerate([(E-2644000)*10,(1169000-N)*8,h*100]):
        u=np.zeros(H_*w,np.uint32);u[:n]=np.round(cc).astype(np.uint32);u=u.reshape(H_,w);a[i*H_:(i+1)*H_,:,0]=u>>8;a[i*H_:(i+1)*H_,:,1]=u&255
    Image.fromarray(a).save(f"{OUT}/trees.png",optimize=True)
if os.path.exists(RAW+"/trees0.png"): # trees as found by the "cover" stage
    a=np.asarray(Image.open(RAW+"/trees0.png")).astype(int);H_=a.shape[0]//3;u=(a[...,0]<<8|a[...,1]).reshape(3,-1);u=u[:,u[2]>0];E,N,h=2644000+u[0]/10,1169000-u[1]/8,u[2]/100
    k=off_houses(E,N)
    for ro in routes.values(): dq,iq=cKDTree(ro["P"]).query(np.c_[E,N]);k&=dq>ro["hw"]+1.9+ro["ex"][iq]*1.7
    print("trees",len(E),"->",k.sum());tpng(E[k],N[k],h[k])
for hh in HS[1]: # the finished ground can lie lower than the survey (road banks): walls reach down to it
    v=np.array(hh["v"]).reshape(-1,3);w=np.unique(hh["w"]);X=(v[w,0]/100+hh["o"][0]+2000)/2.5;Z=(v[w,1]/100+hh["o"][1]+3000)/2.5
    if not len(w) or X.min()<1 or Z.min()<1 or X.max()>1599 or Z.max()>2399: continue
    g=nd.map_coordinates(core,[Z,X],order=1).min();lo=v[w,2].min();dn=lo/100+hh["o"][2]-g+.3
    if dn>.25: f=w[v[w,2]<lo+10];v[f,2]-=int(dn*100);hh["v"]=v.ravel().tolist();print("  walls let down",round(dn,2),"m at",hh["o"])
json.dump(HS[1],open(OUT+"/houses.json","w"),separators=(",",":"))
mask=np.dstack([np.clip(best*16,0,255),np.clip(np.minimum(do,dp+1.6)*16,0,255),cov*255]).astype(np.uint8)
Image.fromarray(mask).save(f"{OUT}/mask.png",optimize=True)
if STAGE=="mask":sys.exit()
# ---------- heights to PNG: 2-D delta, zigzag, split bytes
def hpng(H,off,sc,name,fine=None): # fine: cells that need all the precision (24 bit); the rest is rounded to 1/16 of it
    u=np.round((H-off)*sc).astype(np.int64)
    if fine is not None: u=np.where(fine,u,(u+8)//16*16)
    d=u.copy();d[:,1:]-=u[:,:-1];e=d.copy();e[1:]-=d[:-1]
    z=np.where(e>=0,2*e,-2*e-1)&(0xffff if fine is None else 0xffffff);z[0,0]=u[0,0]
    e2=e.copy();assert (np.abs(e2.ravel()[1:])<(32767 if fine is None else 2**22)).all()
    a=np.zeros(H.shape+(3,),np.uint8);a[...,0]=z>>8&255;a[...,1]=z&255;a[...,2]=z>>16;Image.fromarray(a).save(f"{OUT}/{name}.png",optimize=True)
    return dict(w=H.shape[1],h=H.shape[0],off=off,sc=sc)
meta=dict(core=hpng(core,800,320,"core",best<11),mid=hpng(mid,400,8,"mid"))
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
meta["routes"]={k:dict(x=R2(r["P"][:,0]-CX),z=R2(CN-r["P"][:,1]),y=R2(r["y"],3),hw=r["hw"],lim=r.get("lim",[]),**({"ex":R2(r["ex"])} if "ex" in r and r["ex"].max()>0 else {})) for k,r in {**routes,"walk":walk}.items()}
if os.path.exists(OUT+"/world.json"): meta["routes"]["walk"]=json.load(open(OUT+"/world.json"))["routes"]["walk"] # the walk as refined by cliff.py
meta["cables"]={v["p"]["name"]:[R2(W(p),1)+[h1(p)] for l in v["g"]["coordinates"] for p in l] for v in cab.values() if v["p"]["name"]}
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
