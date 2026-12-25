"""The last 2.6 km of the Berner Oberland-Bahn, Schwendi to Grindelwald. rail.py RAW web/data [check]
Track: swissTLM3D (RAW/rail.json) and the federal railway network (RAW/rail/bav.json); heights: swissALTI3D 0.5 m. s runs along the track, d across it (+ is right, seen towards Grindelwald).
Writes rail.json: the track, the trees beside it that build.py does not cover."""
import json,os,sys,urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np,tifffile
from PIL import Image
from scipy import ndimage as nd
RAW,OUT=sys.argv[1:3];R=RAW+'/rail'
get=lambda u:urllib.request.urlopen(u,timeout=60).read()
# ---------- the line
T=json.load(open(RAW+'/rail.json'));tl=lambda k,rev=0:[tuple(p[:2]) for l in T[k]['g']['coordinates'] for p in (l if T[k]['g']['type']=='MultiLineString' else [l])][::-1 if rev else 1]
B=[r for r in json.load(open(R+'/bav.json'))['results'] if len(r['geometry']['coordinates'])==90][0]['geometry']['coordinates']
if B[0][0]>B[-1][0]: B=B[::-1]
A=tl('695331')+tl('695313',1)+tl('712997',1)+tl('712996',1)+tl('695311')
G_=[r for r in json.load(open(R+'/bav.json'))['results'] if len(r['geometry']['coordinates'])==25][0]['geometry']['coordinates'];G_=G_ if G_[-1][0]>G_[0][0] else G_[::-1];G_=np.array([p[:2] for p in G_]);u_=np.r_[0,np.cumsum(np.hypot(*np.diff(G_,axis=0).T))];G_=[(float(np.interp(v,u_,G_[:,0])),float(np.interp(v,u_,G_[:,1]))) for v in np.arange(max(0,u_[-1]-150),u_[-1],10.)]+[tuple(G_[-1])];g_=np.cumsum([0]+[np.hypot(a[0]-b[0],a[1]-b[1]) for a,b in zip(G_[::-1],G_[-2::-1])])[::-1]
L=[p for p,d in zip(G_[:-1],g_) if d<150]+[tuple(p[:2]) for p in B if p[0]<A[0][0]-8]+A # with the 150 m before Schwendi;L=[p for i,p in enumerate(L) if i==0 or np.hypot(p[0]-L[i-1][0],p[1]-L[i-1][1])>.3]
L=np.array(L);c=np.r_[0,np.cumsum(np.hypot(*np.diff(L,axis=0).T))];S=np.arange(0,c[-1],1.);P=np.stack([np.interp(S,c,L[:,k]) for k in(0,1)],1)
def smooth(a,s): # keeps the ends
    n=int(4*s);q=np.r_[2*a[0]-a[n:0:-1],a,2*a[-1]-a[-2:-n-2:-1]];return nd.gaussian_filter1d(q,s)[n:-n]
P=np.stack([smooth(P[:,k],5) for k in(0,1)],1);NL=len(P);u=P[-1]-P[-20];u/=np.hypot(*u);P=np.r_[P,P[-1]+u*np.arange(1,161)[:,None]];S=np.arange(len(P),dtype=float) # the ribbon runs on past the buffers, over the station square
t=np.gradient(P,axis=0);t/=np.hypot(*t.T)[:,None];nr=np.stack([t[:,1],-t[:,0]],1) # right hand side
curv=np.abs(np.gradient(np.unwrap(np.arctan2(t[:,1],t[:,0]))));print('length',len(S),'tightest curve',round(1/curv.max()),'m, ends',P[0],P[-1])
# ---------- ground
E0,N1=2643000,1165000;H=np.zeros((4000,6000),'f4')
for f in os.listdir(R):
    if f.startswith('d_'): e,n=map(int,f[2:-4].split('_'));H[(1164-n)*2000:(1165-n)*2000,(e-2643)*2000:(e-2642)*2000]=tifffile.imread(f'{R}/{f}')
at=lambda M,x,y:nd.map_coordinates(M,[(N1-y)*2-.5,(x-E0)*2-.5],order=1)
raw=np.median([at(H,*(P+nr*d).T) for d in(-.6,0,.6)],0)
if __name__=='__main__' and len(sys.argv)>3:
    D=np.zeros_like(H)
    for f in os.listdir(R):
        if f.startswith('s_'): e,n=map(int,f[2:-4].split('_'));D[(1164-n)*2000:(1165-n)*2000,(e-2643)*2000:(e-2642)*2000]=tifffile.imread(f'{R}/{f}')
    ds=np.median([at(D,*(P+nr*d).T) for d in(-.6,0,.6)],0)
    for i in range(0,len(S),25): print(i,*(P[i]-[2647000,0]).round(),round(raw[i],2),round(ds[i],2),end=' | ' if i%100 else '\n')
# ---------- heights
from scipy.spatial import cKDTree
y=smooth(np.maximum(raw,smooth(raw,20)-.1),7);y[-190:]=smooth(np.minimum(raw,np.median(raw[-150:])),12)[-190:] if False else y[-190:]
y[2546:2598]=np.interp(np.arange(2546,2598),[2546,2598],y[[2546,2598]]) # on the bridge over Spillstattstrasse the survey sees the road below
y[2700:]=y[2700] # the tracks end level; beyond the buffers the survey sees the square
y[2452:2498]=np.interp(np.arange(2452,2498),[2452,2498],y[[2452,2498]]) # and a hollow of 30 cm before it, which a railway would not have
# ---------- what the surface model (with trees, masts) knows
DS=np.zeros_like(H)
for f in os.listdir(R):
    if f.startswith('s_'): e,nn=map(int,f[2:-4].split('_'));DS[(1164-nn)*2000:(1165-nn)*2000,(e-2643)*2000:(e-2642)*2000]=tifffile.imread(f'{R}/{f}')
C_=DS-H
# trees west of the area that build.py covers, and along the river there
W0=nd.gaussian_filter(np.clip(C_[:2000,:2000],0,45),1.1);pk=(nd.maximum_filter(W0,11)==W0)&(W0>3.6)
hs=json.load(open(OUT+'/houses.json'));from PIL import ImageDraw
bm=Image.new('1',(2000,2000));dr=ImageDraw.Draw(bm)
for h in hs:
    if h['o'][0]<-2990:
        v=np.array(h['v']).reshape(-1,3)/100
        for q in range(0,len(h['r']),3): dr.polygon([((h['o'][0]+v[j][0]+4000)*2,(h['o'][1]+v[j][1]-1000)*2) for j in h['r'][q:q+3]],fill=1)
pk&=~nd.binary_dilation(np.array(bm),iterations=3);jj,ii=np.nonzero(pk);tx,tz=ii/2-4000+.25,jj/2+1000+.25;keep=(tx<-3000)&(tx>-3990);tr=cKDTree(np.c_[P[:,0]-2647000,1166000-P[:,1]]);dd,_=tr.query(np.c_[tx,tz]);keep&=dd>4.5
TR=[[round(float(a),1),round(float(b),1),round(float(c),1)] for a,b,c in zip(tx[keep],tz[keep],W0[pk][keep])]
# masts: thin tall things close to the track
mast=[]
for side in(-1,1):
    prof=np.max([at(C_,*(P+nr*d*side).T) for d in(2.0,2.4,2.8,3.2)],0);wide=nd.minimum_filter1d(prof,5)
    for i in range(3,len(S)-3):
        if prof[i]>4.5 and prof[i]==prof[i-3:i+4].max() and wide[i]<2: mast.append((i,side,round(float(prof[i]),1)))
print('\ntrees',len(TR),'masts',mast)
json.dump(dict(n=len(S),line=NL,x=[round(float(v)-2647000,2) for v in P[:,0]],z=[round(1166000-float(v),2) for v in P[:,1]],y=[round(float(v),2) for v in y],trees=[int(round(v*10)) for t_ in TR for v in t_]),open(OUT+'/rail.json','w'),separators=(',',':'))
print('grade max',np.abs(np.gradient(y)).max().round(3))
