"""The mountains seen from every ride, x -5100..7188, z -4600..7688 (Schwarzhorn to Eiger and Wetterhorn): nine aerial photos of 4096 m at 2 m a pixel, w0..w8.webp. wide.py RAW web/data; RAW/dtm from fetch_dem.py"""
import os,sys,urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np,tifffile
from PIL import Image
from scipy import ndimage as nd
RAW,OUT=sys.argv[1:3]; X0,Z0,TS=-5100,-4600,4096
def get(q):
    i,j=q%3,q//3; f=f'{RAW}/w{q}.jpg'; e,n=2647000+X0+i*TS,1166000-Z0-j*TS
    if not os.path.exists(f): open(f,'wb').write(urllib.request.urlopen(f'https://wms.geo.admin.ch/?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ch.swisstopo.swissimage&STYLES=&CRS=EPSG:2056&BBOX={e},{n-TS},{e+TS},{n}&WIDTH=2048&HEIGHT=2048&FORMAT=image/jpeg',timeout=90).read())
    return np.asarray(Image.open(f).convert('RGB'))
with ThreadPoolExecutor(3) as x: T=list(x.map(get,range(9)))
A=np.concatenate([np.concatenate(T[j*3:j*3+3],1) for j in range(3)],0) # filtered as one picture, so that no seam shows between the tiles
H=np.zeros((384,384),np.float32) # heights every 32 m
Z,Xx=np.meshgrid(1166000-Z0-(np.arange(384)+.5)*32,2647000+X0+(np.arange(384)+.5)*32,indexing='ij'); KM={}
for (e,n) in {(int(b//1000),int(a//1000)) for a,b in zip(Z.ravel(),Xx.ravel())}:
    t=tifffile.imread(f'{RAW}/dtm/{e}_{n}.tif'); s=(Xx//1000==e)&(Z//1000==n); H[s]=t[499-((Z[s]-n*1000)//2).astype(int),((Xx[s]-e*1000)//2).astype(int)]
for q in range(9):
    y,x=q//3*2048,q%3*2048; m=16; a,b=max(0,y-m),max(0,x-m); P=A[a:y+2048+m,b:x+2048+m].astype(np.float32)
    h=nd.gaussian_filter(nd.zoom(H[a//16:-(-(y+2048+m)//16),b//16:-(-(x+2048+m)//16)],16,order=1),6)[a%16:,b%16:][:P.shape[0],:P.shape[1]]; up=np.clip((h-1750)/350,0,1).astype(np.float32)
    # as in near.py: the game casts its own shadows, so those in the photo are lifted and their blue taken out
    Y=P@np.array([.3,.59,.11],np.float32); L=nd.gaussian_filter(Y,1.2); k=np.clip((70-L)/50,0,1); k=nd.gaussian_filter(k*k*(3-2*k),.8)
    F=(P[...,1]>P[...,0]*1.12)&(P[...,1]>P[...,2]*1.05); k*=(1-.6*nd.gaussian_filter(F.astype(np.float32),1.2))*up # woods stay dark
    P=(P+(Y[...,None]*np.array([1.03,1.,.95],np.float32)-P)*(.95*k)[...,None])*(1+1.5*k)[...,None]
    Image.fromarray(np.clip(P[y-a:y-a+2048,x-b:x-b+2048],0,255).astype('u1')).save(f'{OUT}/w{q}.webp',quality=66,method=5)
    print(q,os.path.getsize(f'{OUT}/w{q}.webp')//1000)
