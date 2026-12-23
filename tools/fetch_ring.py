"""Download the Mapzen terrarium tiles (zoom 12) for the peaks just outside the swisstopo area. O=RAW/far12"""
import math,os,urllib.request
from concurrent.futures import ThreadPoolExecutor
from pyproj import Transformer
o=os.environ['O'];os.makedirs(o,exist_ok=True);T=Transformer.from_crs(2056,3857,always_xy=True);M=20037508.342789244;f=lambda e,n:[ (v+M)/(2*M)*4096 if i==0 else (M-v)/(2*M)*4096 for i,v in enumerate(T.transform(e,n))]
c=[f(e,n) for e in(2623500,2669000) for n in(1139000,1184500)];x0,x1=int(min(p[0] for p in c)),int(max(p[0] for p in c));y0,y1=int(min(p[1] for p in c)),int(max(p[1] for p in c));print(x0,x1,y0,y1)
def g(a):
    x,y=a;p=f"{o}/12_{x}_{y}.png"
    for _ in range(4):
        try:
            if not os.path.exists(p):
                b=urllib.request.urlopen(f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/{x}/{y}.png",timeout=60).read();open(p,'wb').write(b)
            return 1
        except Exception as e:err=e
    print(a,err);return 0
with ThreadPoolExecutor(12) as ex:print(sum(ex.map(g,[(x,y) for x in range(x0,x1+1) for y in range(y0,y1+1)])))
