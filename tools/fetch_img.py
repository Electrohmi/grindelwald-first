"""SWISSIMAGE orthophoto via WMS: core at 1 m/px (1 km tiles), wide region at 5 m/px."""
import urllib.request,os,sys
from concurrent.futures import ThreadPoolExecutor
out=sys.argv[1]+"/img";os.makedirs(out,exist_ok=True)
def g(a):
    e,n,sz,px=a;p=f"{out}/{sz}_{e}_{n}.jpg"
    if os.path.exists(p):return
    u=f"https://wms.geo.admin.ch/?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ch.swisstopo.swissimage&STYLES=&CRS=EPSG:2056&BBOX={e},{n},{e+sz},{n+sz}&WIDTH={px}&HEIGHT={px}&FORMAT=image/jpeg"
    for t in range(4):
        try:
            r=urllib.request.urlopen(u,timeout=90);b=r.read()
            assert b[:2]==b"\xff\xd8",b[:200]
            open(p,"wb").write(b);return
        except Exception as ex:err=ex
    print("FAIL",a,err)
jobs=[(e,n,1000,1024) for e in range(2644000,2650000,1000) for n in range(1162000,1169000,1000)]
jobs+=[(2636000+i*2560,1151500+j*2560,2560,512) for i in range(8) for j in range(8)]
with ThreadPoolExecutor(12) as ex:list(ex.map(g,jobs))
print(len(os.listdir(out)))
