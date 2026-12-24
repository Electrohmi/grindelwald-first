"""First Cliff Walk from survey data: real TLM alignment + deck heights and rock face from the 0.5 m swisstopo surface model.
usage: cliff.py RAW web/data [preview.jpg]
Writes web/data/cliff.json (rock face as a true 3D strip, so it may overhang) and replaces routes.walk in world.json."""
import json,sys,base64,numpy as np,tifffile
from scipy import ndimage as nd
RAW,OUT=sys.argv[1:3]
S=np.full((4000,4000),np.nan,np.float32)
for i,e in enumerate((2646,2647)):
    for j,n in enumerate((1168,1167)): S[j*2000:(j+1)*2000,i*2000:(i+1)*2000]=tifffile.imread(f'{RAW}/dsm/{e}_{n}.tif')
G=np.full((4000,4000),np.nan,np.float32) # bare ground (no buildings, terrace or deck), 0.5 m
for i,e in enumerate((2646,2647)):
    for j,n in enumerate((1168,1167)): G[j*2000:(j+1)*2000,i*2000:(i+1)*2000]=tifffile.imread(f'{RAW}/dtm05/{e}_{n}.tif')
dtm=lambda x,z:nd.map_coordinates(G,[(3000+np.asarray(z,float))/.5-.5,(1000+np.asarray(x,float))/.5-.5],order=1)
dsm=lambda x,z:nd.map_coordinates(S,[(3000+np.asarray(z,float))/.5-.5,(1000+np.asarray(x,float))/.5-.5],order=1)
# --- alignment: trail, cliff, spiral, platform
P=[(31.5,-1911.8),(39.4,-1902.3),(43.2,-1896),(43.0,-1888),(41.8,-1880),(40.2,-1875.2),(34.9,-1872.2),(29.2,-1868),(26.2,-1864),(25.6,-1858),(29.1,-1839.6),(31.6,-1833.4),(36.0,-1826.0),(37.8,-1815.9),(38.8,-1802.0),(38.2,-1796.3),(32.2,-1790.7),(29.6,-1786.8),(31.7,-1781.6),(42.2,-1769.2),(46.0,-1762.3),(46.6,-1757),(45.4,-1752.6)]
c=np.array([50.7,-1748.4]);R=5.5
a0=np.radians(218);a1=a0-np.radians(292)              # spiral: down the west side, round the south, up the east, to the north
ang=np.linspace(a0,a1,40);SP=[(c[0]+R*np.cos(a),c[1]-R*np.sin(a)*-1) for a in ang]
def rs(q,st):
    q=np.array(q,float);d=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))];n=int(round(d[-1]/st));t=np.linspace(0,d[-1],n+1);return np.c_[np.interp(t,d,q[:,0]),np.interp(t,d,q[:,1])]
def sm(A,sg):
    n=int(sg*4);B=np.r_[2*A[0]-A[n:0:-1],A,2*A[-1]-A[-2:-n-2:-1]];Q=nd.gaussian_filter1d(B,sg,axis=0)[n:-n];Q[0],Q[-1]=A[0],A[-1];return Q
SPd=np.array(SP)
PL=[(47.0,-1752.7),(44.3,-1749.4),(42.6,-1746.2),(42.0,-1742),(41.9,-1735.0),(41.5,-1731),(40.5,-1728),(39.2,-1724.5),(38.3,-1721.5)]
raw=np.r_[np.array(P),SPd,np.array(PL)]
W=rs(sm(rs(raw,.25),7),1.);n=len(W);s=np.r_[0,np.cumsum(np.hypot(*np.diff(W,axis=0).T))]
at=lambda x,z,lo=0,hi=1e9:float(s[min((i for i in range(n) if lo<=s[i]<=hi),key=lambda i:np.hypot(W[i,0]-x,W[i,1]-z))])
sD=at(39.4,-1902.3);sA=at(29.1,-1839.6);sB=at(38.8,-1801);sC=at(46.6,-1757,0,180);sE=at(47.,-1752.7,sC+12);sJ=at(55.3,-1751.,sC+18,sE);sT=s[-1]
print('len',sT,'deck from',sD,'bridge',sA,sB,'spiral',sC,sE)
gy=dsm(W[:,0],W[:,1])
Y=np.interp(s,[0,sD,sD+8,sD+40,sA,(sA+sB)/2,sB,sB+18,sC-12,sC,sJ-1.5,sJ+1.5,sE,sT],[0,2166.05,2165.7,2165.1,2164.4,2163.5,2164.4,2164.8,2165.8,2166.9,2170.45,2170.5,2170.62,2170.7])
Y=np.where(s<sD,gy+.05,Y);Y=sm(Y[:,None],3)[:,0]
D=np.gradient(W,axis=0);D/=np.hypot(*D.T)[:,None];Nn=np.c_[-D[:,1],D[:,0]] # outward (valley side)
# --- rock face, one column every 0.75 m
kC=int(np.argmin(np.abs(s-(sC-5))));ext=np.array([(43.9,-1750.5),(42.4,-1744),(41.9,-1735),(40.8,-1728),(38.6,-1721),(37.4,-1712),(37,-1704),(37.5,-1694)])
BC=np.r_[W[:kC+1],rs(np.r_[W[kC:kC+1],ext],1.)[1:]];BC=np.r_[W[:kC-8],sm(BC,3)[kC-8:]];sb=np.r_[0,np.cumsum(np.hypot(*np.diff(BC,axis=0).T))];NB=18;d0=(W[1]-W[0])/np.hypot(*(W[1]-W[0]));BC=np.r_[W[0]-d0*np.arange(NB,0,-1)[:,None],BC];sb=np.r_[np.arange(-NB,0),sb];D=np.gradient(BC,axis=0);D/=np.hypot(*D.T)[:,None]
YC=np.where(np.arange(len(BC)-NB)<=kC,Y[np.minimum(np.arange(len(BC)-NB),len(Y)-1)],Y[kC]);YC=np.r_[dsm(*BC[:NB].T),YC];YC[:NB+4]=sm(YC[:NB+4,None],2)[:,0];uN=sC-1
u0,u1=-15.,sC+1.;cs=np.arange(u0,u1,.75);Ds=sm(D,5);Ds/=np.hypot(*Ds.T)[:,None];NC=len(cs);NR=72
f=lambda A:np.interp(cs,sb,A)
cx,cz,cy=f(BC[:,0]),f(BC[:,1]),f(YC);nx,nz=f(-Ds[:,1]),f(Ds[:,0]);l=np.hypot(nx,nz);nx/=l;nz/=l
o=np.arange(12,-26.01,-.25)
# Straight sections cross each other on the inner side of a bend and fold the rock into thin fins. So the sections are grown outwards step by step,
# each row square to the row before it, and rows that crowd together are relaxed: neighbours never cross.
X=np.zeros((NC,len(o)));Z=X.copy();_c=np.c_[cx,cz];_n=np.c_[nx,nz];_z0=int(np.argmin(np.abs(o)))
for sg in(1,-1):
    P_=_c.copy();n_s=_n.copy();k=_z0;X[:,k],Z[:,k]=P_.T
    while 0<=k-sg<len(o):
        k-=sg;P_=P_+n_s*.25*sg
        if abs(o[k])>1.4:
            for _ in range(80):
                g_=np.hypot(*np.diff(P_,axis=0).T);g_=np.minimum(np.r_[g_[0],g_],np.r_[g_,g_[-1]]);w_=np.clip((.42-g_)/.15,0,1)
                if w_.max()<.4: break
                w_=nd.gaussian_filter1d(nd.maximum_filter1d(w_,9),2)[:,None]
                Q_=P_.copy();Q_[1:-1]=(P_[:-2]+P_[2:])/2;P_=P_+(Q_-P_)*w_*.5
            t_=np.gradient(sm(P_,3),axis=0);t_/=np.hypot(*t_.T)[:,None]+1e-9;nn_=np.c_[-t_[:,1],t_[:,0]];n_s=n_s*.7+nn_*.3;n_s/=np.hypot(*n_s.T)[:,None]
        X[:,k],Z[:,k]=P_.T
_dx,_dz=np.diff(X,axis=0),np.diff(Z,axis=0);_f=(_dx[1:]*_dx[:-1]+_dz[1:]*_dz[:-1])<0;print('folded cells',int(_f.sum()),'narrowest row step',round(float(np.hypot(_dx,_dz).min()),2))
XZ=lambda i,q:(np.interp(-np.asarray(q,float),-o,X[i]),np.interp(-np.asarray(q,float),-o,Z[i]))
H=dsm(X,Z)
for i in range(NC):  # take the steel deck itself out of the surface model
    m=(np.abs(o)<1.9)&(H[i]>cy[i]-1.2)&(H[i]<cy[i]+1.7)
    if cs[i]>sD+2 and H[i][(o<-1.5)&(o>-3)].min()<cy[i]-.4 or (m.any() and not (H[i][np.abs(o)<1.9]>cy[i]+2.2).any()):
        k=~m;H[i]=np.interp(-o,-o[k],H[i][k])
    if sA+1<cs[i]<sB-1:  # under the bridge the survey joins deck and gully with false walls
        k=(o<-3.2)|(o>4.5);H[i]=np.interp(-o,-o[k],H[i][k])
_h=np.clip((cs-(sC-26))/8,0,1)[:,None];_f=np.clip((9-np.hypot(X-27,Z+1860.5))/2,0,1)*(np.abs(H-dtm(X,Z))<3.5)*(H>cy[:,None]+6);_h=np.maximum(_h,_f);H=H*(1-_h)+dtm(X,Z)*_h # headland: bare ground, or the building and its terrace turn into rock humps
H=nd.median_filter(H,(3,3))
# --- entrance: a level path bed with soft shoulders cut into the real slope, and an outer rim that meets the coarse terrain exactly
from PIL import Image as I_
J0=json.load(open(OUT+'/world.json'))['core'];_d=np.asarray(I_.open(OUT+'/core.png').convert('RGB')).astype(np.int64);_z=_d[...,2]<<16|_d[...,0]<<8|_d[...,1]
_e=np.where(_z&1,-((_z+1)>>1),_z>>1);_e[0,0]=_z[0,0];CO=((np.cumsum(np.cumsum(_e,0),1)&0xffffff)/J0['sc']+J0['off']).astype(float) # coarse terrain as the game decodes it
coarse=lambda x,z:nd.map_coordinates(CO,[(np.asarray(z,float)+3000)/2.5,(np.asarray(x,float)+2000)/2.5],order=1)
for i in range(NC):
    k=np.clip((sD+7-cs[i])/6,0,1)
    if k<=0: continue
    a=np.abs(o);bedh=cy[i]-.05;up=bedh+np.maximum(a-1.9,0)*.95;dn=bedh-np.maximum(a-2.3,0)*.72
    t=np.where(o<0,np.minimum(H[i],up),np.maximum(H[i],dn));t=np.where(a<1.7,bedh,t)
    t=nd.gaussian_filter1d(t,1.6)
    rim=np.clip(np.minimum(np.minimum((o+26)/6,(12-o)/5),(cs[i]-u0)/5),0,1);rim=rim*rim*(3-2*rim)
    t=t*rim+(coarse(X[i],Z[i])+.02)*(1-rim)
    H[i]=t*k+H[i]*(1-k)
for i in range(NC): # the valley edge runs out into the coarse terrain everywhere
    if sD+1<cs[i]<74:
        t=coarse(X[i],Z[i])+.02;k=np.clip((o-7.5)/4,0,1);k=k*k*(3-2*k);k=k*np.clip((cy[i]-4-H[i])/2,0,1)*np.clip((cy[i]-3-t)/2,0,1)*np.clip((3.2-np.abs(t-H[i]))/1.6,0,1);H[i]=H[i]*(1-k)+t*k
H-=.45*np.clip((o-10.6)/1.2,0,1)[None]*(H<cy[:,None]-3)*(cs<74)[:,None] # the very edge dives under the meadow
ends=np.clip(np.minimum((cs-sD-2)/3,(uN-cs)/6),0,1);body=np.clip(np.minimum((cs-sD-3)/5,(u1-cs)/8),0,1)
onb=(cs>sA+2)&(cs<sB-2)
for i in range(NC): # keep the slope clear of the steel deck
    if sD+.2<cs[i]<sD+11: # only the low bank at the start; further on the rock overhangs and limit() shapes it (a cut from above would leave a trench)
        f=max(0,(cs[i]-sD-3)/8);c=cy[i]-.05-min(.55,(cs[i]-sD-.2)*.7)+np.maximum(np.abs(o)-1.55,0)*2.4+(12+5*np.sin(o*1.3+cs[i]*.8)+3*np.sin(o*2.9-cs[i]*1.7))*f**1.5
        H[i]=np.minimum(H[i],c)
pos=np.zeros((NC,NR,3));wall=np.zeros((NC,3));oin=np.zeros(NC)
for i in range(NC):
    h=H[i];best=-22.
    for k,q in enumerate(o):
        if q>-5: continue
        w=h[k:k+16]
        if len(w)<16: break
        if np.abs(np.diff(w)).max()<.33 and w[0]>cy[i]+1: best=q;break
    oin[i]=best
oin=sm(nd.minimum_filter1d(oin,7)[:,None],3)[:,0].clip(-20);_g=np.clip((sD+9-cs)/6,0,1);oin=oin*(1-_g)-22*_g
rng=np.random.default_rng(3);fb=sum(nd.gaussian_filter(rng.normal(size=(NC,200)),(sg*1.6,sg*.7),mode='nearest')*sg for sg in(1.,2.2,4.5));fb/=fb.std()
prof=[]
from scipy.spatial import cKDTree
_kb=cKDTree(np.c_[cx,cz]);cut=np.full(NC,99.)
for i in range(NC): # where the path bends, a section must not run on into the rock on the far side of the bend
    for q in np.arange(1.5,12.3,.25):
        x,z=map(float,XZ(i,q));j=int(_kb.query((x,z))[1]);qj=(x-cx[j])*nx[j]+(z-cz[j])*nz[j]
        if abs(j-i)>8 and qj<1.2: cut[i]=q-.25;break
print('sections cut at bends',int((cut<99).sum()),[(round(float(cs[i])),round(float(cut[i]),1)) for i in range(NC) if cut[i]<99][::4])
oin=np.maximum(oin,-22+13*np.clip((cs-(sC-30))/12,0,1)) # towards the building the headland grid takes over
for i in range(NC):
    k=(o>=oin[i]-4)&(o<=cut[i]);q=o[k].copy();h=np.maximum.accumulate(H[i][k]) if False else H[i][k].copy();yd=cy[i]
    # walk the section by arc length
    d=np.r_[0,np.cumsum(np.hypot(np.diff(q),np.diff(h)))];w=np.linspace(0,d[-1],600);q=np.interp(w,d,q);h=np.interp(w,d,h);e=ends[i]
    def limit(q,h):
        lo=np.where(h<yd-.7,-.15+(yd-.7-h)*.42,np.where(h<yd+2.75,-1.05,-1.05+(h-yd-2.75)*.95));L=np.minimum(q,lo)
        if cs[i]<sD+20: L=np.where(h>yd-.2,np.minimum(L,-1.15+max(0,cs[i]-sD-6)*.8),L) # the overhang grows out of the wall step by step
        steep=(h>yd-5)&(h<yd+2.75)
        if not onb[i] and h.max()>yd+1.5: L=np.where(steep&(L<np.where(h<yd-.7,-.35,-1.15)),np.where(h<yd-.7,-.35,-1.15),L)
        w=np.clip((yd-4.5-h)/2.5,0,1);w=w*w*(3-2*w);w=w*np.clip((74-cs[i])/14,0,1);L=L*(1-w)+q*w # lower down the surveyed bank takes over again
        return q*(1-e)+L*e
    q=limit(q,h);_ds=max(d[-1]/600,.02);_q,_h=nd.gaussian_filter1d(q,.55/_ds,mode='nearest'),nd.gaussian_filter1d(h,.55/_ds,mode='nearest');_w=np.clip((h-yd-1.5)/1.5,0,1)*body[i];q=q+(_q-q)*_w;h=h+(_h-h)*_w # weathered, rounded lip
    d=np.r_[0,np.cumsum(np.hypot(np.diff(q),np.diff(h)))];w=np.linspace(0,d[-1],NR);q=np.interp(w,d,q);h=np.interp(w,d,h)
    tq,th=np.gradient(q),np.gradient(h);sl=np.hypot(tq,th)+1e-6;st=np.clip((np.abs(th/sl)-.45)*2.6,0,1)*body[i]
    amp=fb[i,np.clip(((h-2120)*2).astype(int),0,199)]*.30*st
    q2=q+(th/sl)*amp;h2=h-(tq/sl)*amp;near=(h2>yd-.9)&(h2<yd+2.9);q2=np.where(near&(e>.2),np.minimum(q2,q+.02),q2)
    q,h=q2,h2+.07*(1-np.clip((sD+7-cs[i])/6,0,1))
    g=float(np.clip((sD+7-cs[i])/6,0,1));h[0]-=3*(1-g)+.5*g;h[1]-=.9*(1-g);h[-1]-=.8;h[-2]-=.12*(1-g)
    if i==0: h-=.4
    pos[i,:,0],pos[i,:,2]=XZ(i,q);pos[i,:,1]=h;prof.append((q,h))
    j=np.argmin(np.abs(h-(yd-2.2))+np.maximum(0,q-2)*9);wall[i]=[max(np.interp(0,[0,1],[q[k],q[k]]) for k in [np.argmin(np.abs(h-(yd-.3))+(np.abs(q)>9)*9)]),q[j],np.max(np.where((h>yd+2.6)&(h<yd+6.5),q,-9.))]
# --- headland under the loop and the viewing deck: a plain 0.75 m grid of the bare ground (sections across the bends would fold over each other)
hx=np.arange(24,77.01,.75);hz=np.arange(-1772,-1693.9,.75);HX,HZ=np.meshgrid(hx,hz);HY=dtm(HX,HZ).astype(float)
_e=np.minimum(np.minimum(HX-hx[0],hx[-1]-HX),np.minimum(HZ-hz[0],hz[-1]-HZ));rim=np.clip(_e/5,0,1);rim=rim*rim*(3-2*rim)
_r=nd.gaussian_filter(rng.normal(size=HY.shape),1.1);_r/=_r.std();gz_,gx_=np.gradient(HY,.75);_sl=np.hypot(gx_,gz_);HY=HY+_r*.22*np.clip((_sl-1)/1.5,0,1) # a little relief on bare rock
HY=(HY+.05)*rim+(coarse(HX,HZ)+.03)*(1-rim)
from scipy.spatial import cKDTree as _K
_d,_i=_K(np.c_[cx,cz]).query(np.c_[HX.ravel(),HZ.ravel()]);_qi=((HX.ravel()-cx[_i])*nx[_i]+(HZ.ravel()-cz[_i])*nz[_i]) # dives under the cliff strip where that covers it
_alf=lambda c_,q_:np.clip((sC-1.5-7*np.clip((-1.5-q_)/3,0,1)-c_)/3.5,0,1);HY0=HY.copy();_al=_alf(cs[_i],_qi);_in=np.clip((_qi-(oin[_i]-2.5))/2,0,1)*np.clip((11-_qi)/2,0,1);HY-=(1.6*_al*_in).reshape(HY.shape)
_wd,_wk=_K(W).query(np.c_[HX.ravel(),HZ.ravel()],k=6) # and stays below the steel
for a_ in range(6): HY=np.minimum(HY,np.where(_wd[:,a_]<2.5,Y[_wk[:,a_]]-.6+np.maximum(0,_wd[:,a_]-1.2)*2,1e9).reshape(HY.shape))
# --- push the coarse 2.5 m terrain back inside the rock so it never shows in front of it
T=[]
from scipy.spatial import cKDTree
fine=np.c_[cx,cz];kd=cKDTree(fine);gx=np.arange(-30,90.1,2.5);gz=np.arange(-1920,-1735.1,2.5)
rw=cKDTree(W)
for z in gz:
    for x in gx:
        v=None
        for i in kd.query_ball_point((x,z),27):
            if body[i]<=.35: continue
            q=(x-cx[i])*nx[i]+(z-cz[i])*nz[i]
            if abs((x-cx[i])*-nz[i]+(z-cz[i])*nx[i])>2.6: continue
            pq,ph=prof[i];outer=pq[0]
            if q<outer-1 and q>oin[i]-.4:
                near=ph[np.abs(pq-q)<2.8] if q>-1 else ph[pq>-1.5]
                u=float((near.min() if len(near) else cy[i]-9)-1.4)
                if q<=-1: u=min(u,cy[i]-6)
                v=u if v is None else min(v,u)
            elif outer-1<=q<13 and float(max(dsm([x,x+2,x,x-2,x],[z,z,z+2,z,z-2])))>ph[2]+1.5: u=float(ph[2]-.8);v=u if v is None else min(v,u) # lip of the overhang
            elif oin[i]-3.2<q<=oin[i]-.4: u=float(dsm([x],[z])[0]-.45);v=u if v is None else min(v,u)
        dw,k=rw.query((x,z))
        if v is None and dw<4.4 and sC+2<s[k]<sE and float(dsm([x],[z])[0])>Y[k]-.7: v=float(min(Y[k]-.9,2166.4))
        if v is not None: T.append([int(round((x+2000)/2.5)),int(round((z+3000)/2.5)),round(v,2)])
# entrance: the coarse terrain hides just below the fine surface (shallow, so the grass blades that stand on it still show)
CP=CO.copy()
for i,j,h in T: CP[j,i]=h
gi=[i for i in range(1,NC) if cs[i]<sD+8];Px=[];Ph=[]
for i in gi:
    q,h=prof[i];k=(q<10.4)&(np.arange(NR)>1)&(np.arange(NR)<NR-2);q=q[k];h=h[k];Px.append(np.c_[XZ(i,q)]);Ph.append(h)
_m=_e>1.2;Px.append(np.c_[HX[_m],HZ[_m]]);Ph.append(HY[_m]);Px=np.concatenate(Px);Ph=np.concatenate(Ph);U=(Px[:,0]+2000)/2.5;V=(Px[:,1]+3000)/2.5;iu=U.astype(int);iv=V.astype(int);fu=U-iu;fv=V-iv
kp=cKDTree(Px);nodes=set(zip(np.r_[iu,iu+1,iu,iu+1],np.r_[iv,iv,iv+1,iv+1]));old={(i,j) for i,j,_ in T}
for i,j in nodes:
    if (i,j) in old: continue
    dd,kk=kp.query((i*2.5-2000,j*2.5-3000))
    if dd<1: CP[j,i]=min(CP[j,i],Ph[kk]-.05) if Ph[kk]<CP[j,i] else Ph[kk]-.12
for it in range(60):
    b=CP[iv,iu]*(1-fu)*(1-fv)+CP[iv,iu+1]*fu*(1-fv)+CP[iv+1,iu]*(1-fu)*fv+CP[iv+1,iu+1]*fu*fv;ex=b-(Ph-.07);m=ex>0
    if not m.any(): break
    for a_,b_,w_ in((0,0,(1-fu)*(1-fv)),(1,0,fu*(1-fv)),(0,1,(1-fu)*fv),(1,1,fu*fv)):
        dl=np.zeros_like(CP);np.maximum.at(dl,(iv[m]+b_,iu[m]+a_),ex[m]*w_[m]*1.2);CP-=dl
print('entrance: terrain above surface by',round(float(ex.max()),3),'after',it,'rounds; median depth',round(float(np.median(-ex)),2))
Tn={(i,j):h for i,j,h in T}
for i,j in nodes: Tn[(int(i),int(j))]=round(float(CP[j,i]),2)
_in=[(prof[i][0]<10.4)&(np.arange(NR)>1)&(np.arange(NR)<NR-2) for i in range(NC)]
Pa=np.concatenate([np.c_[(*XZ(i,prof[i][0][_in[i]]),prof[i][1][_in[i]])] for i in range(1,NC)]);Ua=(Pa[:,0]+2000)/2.5;Va=(Pa[:,1]+3000)/2.5;Ia=Ua.astype(int);Ja=Va.astype(int);wall_low={}
Xs=coarse(Pa[:,0],Pa[:,1])-Pa[:,2]+.1 # how far the terrain has to come down at each point of the rock
for a_ in(0,1):
    for b_ in(0,1):
        for i,j,h in zip(Ia+a_,Ja+b_,-Xs): wall_low[(int(i),int(j))]=min(wall_low.get((int(i),int(j)),1e9),h)
up=0
for (i,j),h in list(Tn.items()):
    if s[min(len(s)-1,int(rw.query((i*2.5-2000,j*2.5-3000))[1]))]>70: continue # only around the entrance
    x_=max(0,-wall_low.get((i,j),0))
    if x_>3: continue # inside or right against the wall: stays well back
    nb=CO[j-1:j+2,i-1:i+2];lim=CO[j,i]-x_-(.3*max(0,float(np.ptp(nb))-5))
    if h<lim-.05: Tn[(i,j)]=round(float(lim),2);CP[j,i]=lim;up+=1
print('trough nodes raised',up)
T=[[i,j,h] for (i,j),h in Tn.items() if abs(h-CO[j,i])>.01]
# spiral and platform: rock and turf stay under the steel wherever the walkway passes over the headland
_sp=np.where(s>sC-8)[0];_kw=cKDTree(W[_sp]);n_=0
for i in np.where(cs>sC-30)[0]:
    for j in range(NR):
        for m in _kw.query_ball_point((pos[i,j,0],pos[i,j,2]),3.6):
            k=_sp[m];d=np.hypot(W[k,0]-pos[i,j,0],W[k,1]-pos[i,j,2]);lim=Y[k]-.75+max(0,d-1.3)*(1.6+9*max(0,1-(s[k]-sC+8)/9)**2)
            if pos[i,j,1]>lim: pos[i,j,1]=lim;n_+=1
print('kept below the steel:',n_)
# the last columns sink into the headland, so that the strip has no free edge
pos[:,:,1]-=(2.2*np.clip((cs-(sC-4.5))/5.5,0,1)**1.5)[:,None]
_hy=nd.map_coordinates(HY0,[(pos[:,:,2]-hz[0])/.75,(pos[:,:,0]-hx[0])/.75],order=1,mode='nearest');_qq=np.array([p_[0] for p_ in prof]);_k=(cs[:,None]>sC-13)&(_qq<-1)&(pos[:,:,0]>hx[0]+4)
pos[:,:,1]-=np.where(_k,(1-_alf(cs[:,None],_qq))*np.maximum(0,pos[:,:,1]-_hy+.4),0) # on top the headland grid takes over, step by step
# close the foot: the outermost row of the rock goes down into the ground, wherever that is
_g0=lambda P:nd.map_coordinates(CP,[(P[:,2]+3000)/2.5,(P[:,0]+2000)/2.5],order=1)
gap=pos[:,1,1]-_g0(pos[:,1]);pos[:,0,[0,2]]=pos[:,1][:,[0,2]]*.9+pos[:,0][:,[0,2]]*.1
pos[:,0,1]=np.minimum(pos[:,0,1],np.minimum.reduce([_g0(pos[:,0]+np.array([dx,0,dz])) for dx in(-1.5,0,1.5) for dz in(-1.5,0,1.5)])-.5)
print('foot gap closed: columns',int((gap>.1).sum()),'max',round(float(gap.max()),1))
q16=np.round((pos-np.array([0,2150,-1830]))*100).astype('<i2')
_hp=np.round((np.stack([HX,HY,HZ],-1)-np.array([0,2150,-1830]))*100).astype('<i2')
J=dict(head=dict(nc=len(hz),nr=len(hx),pos=base64.b64encode(_hp.tobytes()).decode()),nc=NC,nr=NR,s0=round(float(cs[0]),2),ds=.75,pos=base64.b64encode(q16.tobytes()).decode(),wall=np.round(wall,2).tolist(),bed=np.round(cy[cs<sD+2],2).tolist(),post=T,sec=[round(float(v),1) for v in(sD,sA,sB,sC,sE,sT,sJ)])
json.dump(J,open(OUT+'/cliff.json','w'),separators=(',',':'))
w=json.load(open(OUT+'/world.json'));w['routes']['walk']=dict(x=np.round(W[:,0],2).tolist(),z=np.round(W[:,1],2).tolist(),y=np.round(Y,2).tolist(),hw=.8);json.dump(w,open(OUT+'/world.json','w'),separators=(',',':'),ensure_ascii=False)
print('strip',NC,NR,'posts',len(T),'slope max',np.abs(np.diff(Y)).max(),'wall gap at deck off bridge',(-wall[~onb,0]).max(),'x range',W[:,0].min(),W[:,0].max(),'end',W[-1])
if len(sys.argv)>3:
    from PIL import Image,ImageDraw
    im=Image.new('RGB',(1600,900),'white');d=ImageDraw.Draw(im)
    for m,i in enumerate(np.linspace(0,NC-1,15).astype(int)):
        ox,oy=m%5*320+200,m//5*300+130;q,h=prof[i];g=lambda a,b:(ox-a*8,oy-(b-cy[i])*8)
        d.line([g(a,b) for a,b in zip(o,H[i])],fill=(160,190,255));d.line([g(a,b) for a,b in zip(q,h)],fill=(0,0,0),width=2);d.line([g(-.8,cy[i]),g(.8,cy[i])],fill=(255,0,0),width=3);d.text((ox-150,oy-120),f's={cs[i]:.0f}',fill=(0,0,0))
    im.save(sys.argv[3])
