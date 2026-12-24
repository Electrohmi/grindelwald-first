"""The mountains round the Bachalpsee: x -5100..-300, z -4450..-1250, between the finely surveyed squares and the coarse terrain. near.py RAW web/data
Fetches swissALTI3D 2 m and SWISSIMAGE into RAW if they are missing. Writes near.png (heights every 2.5 m, on the points of the terrain grid) and n0..n4.webp (1600 m, 2048 px each; the sixth tile would lie wholly inside the core)."""
import json,os,sys,urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np,tifffile
from PIL import Image
from scipy import ndimage as nd
RAW,OUT=sys.argv[1:3]; X0,Z0,TS,S=-5100,-4450,1600,2.5
get=lambda u:urllib.request.urlopen(u,timeout=60).read()
def dem(a):
    e,n=a; f=f'{RAW}/{e}_{n}.tif'
    if os.path.exists(f): return
    E,N=(e*1000+500-2.6e6)/1e6,(n*1000+500-1.2e6)/1e6
    lon=(2.6779094+4.728982*E+.791484*E*N+.1306*E*N*N-.0436*E**3)*100/36; lat=(16.9023892+3.238272*N-.270978*E*E-.002528*N*N-.0447*E*E*N-.0140*N**3)*100/36
    j=json.loads(get(f'https://data.geo.admin.ch/api/stac/v0.9/collections/ch.swisstopo.swissalti3d/items?bbox={lon-.001},{lat-.001},{lon+.001},{lat+.001}'))
    open(f,'wb').write(get(sorted(v['href'] for i in j['features'] if f'{e}-{n}' in i['id'] for k,v in i['assets'].items() if k.endswith('.tif') and '_2_' in k)[-1]))
def pic(a):
    i,j=a; f=f'{RAW}/p{i}_{j}.jpg'; e,n=2647000+X0+i*TS,1166000-Z0-j*TS
    if not os.path.exists(f): open(f,'wb').write(get(f'https://wms.geo.admin.ch/?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ch.swisstopo.swissimage&STYLES=&CRS=EPSG:2056&BBOX={e},{n-TS},{e+TS},{n}&WIDTH=2048&HEIGHT=2048&FORMAT=image/jpeg'))
KM=[(e,n) for e in range(2641,2648) for n in range(1167,1171)]; T=[(0,0),(1,0),(2,0),(0,1),(1,1)]
with ThreadPoolExecutor(8) as x: list(x.map(dem,KM)); list(x.map(pic,T))
A=np.zeros((2000,3500)) # 2 m cells, north up, from E 2641000 N 1171000
for e,n in KM: A[(1170-n)*500:(1171-n)*500,(e-2641)*500:(e-2640)*500]=tifffile.imread(f'{RAW}/{e}_{n}.tif')
assert A.min()>800
w,h=1921,1281; gx,gz=np.meshgrid(X0+np.arange(w)*S,Z0+np.arange(h)*S)
H=nd.map_coordinates(nd.gaussian_filter(A,.55),[(gz+5000)/2-.5,(gx+6000)/2-.5],order=1,mode='nearest')
u=np.round((H-1000)*20).astype(np.int64); d=u.copy(); d[:,1:]-=u[:,:-1]; e=d.copy(); e[1:]-=d[:-1]; z=np.where(e>=0,2*e,-2*e-1)&0xffff; z[0,0]=u[0,0]
Image.fromarray(np.dstack([z>>8&255,z&255,0*z]).astype('u1')).save(OUT+'/near.png',optimize=True)
B=Image.new('RGB',(6144,4096))
for i,j in T: B.paste(Image.open(f'{RAW}/p{i}_{j}.jpg').convert('RGB'),(i*2048,j*2048))
P=np.asarray(B).astype(np.float32)
# the game casts its own shadows: lift the ones in the photo, else they are counted twice and the cliffs go black
Y=P@np.array([.3,.59,.11],np.float32); L=nd.gaussian_filter(Y,2.5); k=np.clip((70-L)/50,0,1); k=nd.gaussian_filter(k*k*(3-2*k),1.5)
k[int((-3080-Z0)*1.28):int((-2590-Z0)*1.28),int((-2660-X0)*1.28):int((-2130-X0)*1.28)]=0 # the lakes are dark by themselves
F=(P[...,1]>P[...,0]*1.12)&(P[...,1]>P[...,2]*1.05); k*=1-.6*nd.gaussian_filter(F.astype(np.float32),2) # so are the firs
P=(P+(Y[...,None]*np.array([1.03,1.,.95],np.float32)-P)*(.8*k)[...,None])*(1+1.5*k)[...,None] # skylight is blue: back to grey stone
B=Image.fromarray(np.clip(P,0,255).astype('u1'))
for q,(i,j) in enumerate(T): B.crop((i*2048,j*2048,i*2048+2048,j*2048+2048)).save(f'{OUT}/n{q}.webp',quality=70,method=6)
print('heights',H.min().round(),H.max().round(),{f:os.path.getsize(f'{OUT}/{f}')//1000 for f in ['near.png']+[f'n{q}.webp' for q in range(5)]})
