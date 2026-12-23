"""Peaks 10 to 22 km away on a 100 m grid (web/data/ring.png) from Mapzen zoom 12. Usage: ring.py RAW OUT"""
import sys,glob,re,numpy as np,scipy.ndimage as nd
from PIL import Image
from pyproj import Transformer
RAW,OUT=sys.argv[1:3];fs=[(int(a),int(b),p) for p in glob.glob(RAW+"/far12/12_*.png") for a,b in[re.search(r"12_(\d+)_(\d+)",p).groups()]]
x0=min(f[0] for f in fs);y0=min(f[1] for f in fs);Z=np.zeros(((max(f[1] for f in fs)-y0+1)*256,(max(f[0] for f in fs)-x0+1)*256))
for x,y,p in fs:
    a=np.array(Image.open(p).convert("RGB")).astype(float);Z[(y-y0)*256:(y-y0+1)*256,(x-x0)*256:(x-x0+1)*256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
n=446;E,N=np.meshgrid(2624000+np.arange(n)*100.,1184000-np.arange(n)*100.);X,Y=Transformer.from_crs(2056,3857,always_xy=True).transform(E,N);M=20037508.342789244
px=(X+M)/(2*M)*4096*256-x0*256-.5;py=(M-Y)/(2*M)*4096*256-y0*256-.5;assert px.min()>0 and py.min()>0 and px.max()<Z.shape[1] and py.max()<Z.shape[0]
H=nd.map_coordinates(nd.uniform_filter(Z,3),[py,px],order=1);H=np.maximum(H,0)
u=np.round(H*8).astype(np.int64);d=u.copy();d[:,1:]-=u[:,:-1];e=d.copy();e[1:]-=d[:-1];z=np.where(e>=0,2*e,-2*e-1)&0xffff;z[0,0]=u[0,0]
a=np.zeros(H.shape+(3,),np.uint8);a[...,0]=z>>8;a[...,1]=z&255;Image.fromarray(a).save(OUT+"/ring.png",optimize=True);print(H.min(),H.max())
