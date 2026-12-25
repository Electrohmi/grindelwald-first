"""The last 2.6 km of the Berner Oberland-Bahn, Schwendi to Grindelwald: a ribbon of ground 100 m wide laid along the track. rail.py RAW web/data [check.jpg]
Track: swissTLM3D (RAW/rail.json) and the federal railway network (RAW/rail/bav.json); ground: swissALTI3D 0.5 m; picture: SWISSIMAGE 10 cm. Coordinates of the ribbon: s along the track, d across it (+ is right, seen towards Grindelwald).
Writes rail.json (track, heights of the ribbon in cm) and rail0..3.webp (4096 x 512, 0.195 m a pixel)."""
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
# ---------- picture
W=512;PX=100/W;n=int(np.ceil(len(S)/PX/4096));os.makedirs(R+'/img',exist_ok=True);G=250
sq=sorted({(int((q[0]+a)//G*G),int((q[1]+b)//G*G)) for q in P[::20] for a in(-55,0,55) for b in(-55,0,55)})
def pic(a):
    f=f'{R}/img/{a[0]}_{a[1]}.jpg'
    if not os.path.exists(f): open(f,'wb').write(get(f'https://wms.geo.admin.ch/?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ch.swisstopo.swissimage&STYLES=&CRS=EPSG:2056&BBOX={a[0]},{a[1]},{a[0]+G},{a[1]+G}&WIDTH=1500&HEIGHT=1500&FORMAT=image/jpeg'))
with ThreadPoolExecutor(8) as x: list(x.map(pic,sq))
x0,y1=min(a[0] for a in sq),max(a[1] for a in sq)+G;C=np.zeros(((y1-min(a[1] for a in sq))*6,(max(a[0] for a in sq)+G-x0)*6,3),'u1')
for a in sq: j,i=(y1-a[1]-G)*6,(a[0]-x0)*6;C[j:j+G*6,i:i+G*6]=np.asarray(Image.open(f'{R}/img/{a[0]}_{a[1]}.jpg').convert('RGB'))
s_=(np.arange(n*4096)+.5)*PX;d_=(np.arange(W)+.5)*PX-50;ii=np.clip(s_,0,len(S)-1.001);cl=lambda a:np.interp(ii,S,a)
X=cl(P[:,0])[None]+cl(nr[:,0])[None]*d_[:,None];Y=cl(P[:,1])[None]+cl(nr[:,1])[None]*d_[:,None]
I=np.stack([nd.map_coordinates(C[...,k],[(y1-Y)*6-.5,(X-x0)*6-.5],order=1) for k in range(3)],-1)
if len(sys.argv)>3: Image.fromarray(np.concatenate([I[:,k*2048:(k+1)*2048] for k in range(2*n) if k*2048*PX<len(S)])).save(sys.argv[3],quality=88)
Image.MAX_IMAGE_PIXELS=None
# the ground may not show the shadows of the photo too strongly: the game casts its own
def lift(P):
    P=P.astype('f4');Y=P@np.array([.3,.59,.11],'f4');L=nd.gaussian_filter(Y,2.5);k=np.clip((62-L)/45,0,1);k=nd.gaussian_filter(k*k*(3-2*k),1.5);return np.clip(P*(1+.9*k)[...,None],0,255).astype('u1')
I=lift(I)
for i in range(n): Image.fromarray(I[:,i*4096:i*4096+4096]).save(f'{OUT}/rail{i}.webp',quality=84,method=6)
Image.fromarray(I).resize((n*512,64),Image.LANCZOS).save(f'{OUT}/rail_lo.webp',quality=70,method=6)
# ---------- heights
from scipy.spatial import cKDTree
y=smooth(np.maximum(raw,smooth(raw,20)-.1),7);y[-190:]=smooth(np.minimum(raw,np.median(raw[-150:])),12)[-190:] if False else y[-190:]
y[2546:2598]=np.interp(np.arange(2546,2598),[2546,2598],y[[2546,2598]]) # on the bridge over Spillstattstrasse the survey sees the road below
y[2452:2498]=np.interp(np.arange(2452,2498),[2452,2498],y[[2452,2498]]) # and a hollow of 30 cm before it, which a railway would not have
D=[-50,-44,-38,-32,-26,-21,-17,-13.5,-10.5,-8,-6,-4.6,-3.4,-2.4,-1.5,0,1.5,2.4,3.4,4.6,6,8,10.5,13.5,17,21,26,32,38,44,50]
M=nd.gaussian_filter(H,.8);k=np.arange(0,len(S)+.1,2);k=np.minimum(k,len(S)-1).astype(int)
Z=np.stack([at(M,P[k,0]+nr[k,0]*d,P[k,1]+nr[k,1]*d) for d in D],1);assert Z.min()>850
assert np.abs(Z-y[k][:,None]).max()<900
# ---------- what the surface model (with trees, masts) knows
DS=np.zeros_like(H)
for f in os.listdir(R):
    if f.startswith('s_'): e,nn=map(int,f[2:-4].split('_'));DS[(1164-nn)*2000:(1165-nn)*2000,(e-2643)*2000:(e-2642)*2000]=tifffile.imread(f'{R}/{f}')
C_=DS-H
# grass: where the photo is green and nothing tall stands; one letter a square metre, 14 m to either side
sg=np.arange(0,len(S));dg=np.r_[np.arange(-14.5,0),np.arange(.5,15)];GX=P[sg,0][:,None]+nr[sg,0][:,None]*dg;GY=P[sg,1][:,None]+nr[sg,1][:,None]*dg
rgb=np.stack([nd.map_coordinates(nd.uniform_filter(C[...,q],5),[(y1-GY)*6-.5,(GX-x0)*6-.5],order=1) for q in range(3)],-1).astype(int);green=(rgb[...,1]>rgb[...,0]*1.10)&(rgb[...,1]>rgb[...,2]*1.12)&(rgb[...,1]>45);green&=at(C_,GX.ravel(),GY.ravel()).reshape(GX.shape)<2.5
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
print('\ntrees',len(TR),'grass',int(green.sum()),'masts',mast)
json.dump(dict(n=len(S),line=NL,x=[round(float(v)-2647000,2) for v in P[:,0]],z=[round(1166000-float(v),2) for v in P[:,1]],y=[round(float(v),2) for v in y],d=D,
    h=[int(v) for v in np.round((Z-y[k][:,None])*100).ravel()],trees=[int(round(v*10)) for t_ in TR for v in t_],grass=[''.join('%x'%int(''.join('1' if b else '0' for b in r[q:q+4]).ljust(4,'0'),2) for q in range(0,30,4)) for r in green]),open(OUT+'/rail.json','w'),separators=(',',':'))
print({f:os.path.getsize(f'{OUT}/{f}')//1000 for f in ['rail.json','rail_lo.webp']+[f'rail{i}.webp' for i in range(n)]},'grade max',np.abs(np.gradient(y)).max().round(3))
