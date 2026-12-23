"""Download swissALTI3D 2 m tiles + swissSURFACE3D raster tiles (latest year per km tile)."""
import json,urllib.request,os,re,sys
from concurrent.futures import ThreadPoolExecutor
from pyproj import Transformer
out=sys.argv[1]
T=Transformer.from_crs(2056,4326,always_xy=True)
def items(coll,E0,N0,E1,N1):
    ps=[T.transform(x,y) for x in(E0,E1) for y in(N0,N1)]
    b=[min(p[0] for p in ps),min(p[1] for p in ps),max(p[0] for p in ps),max(p[1] for p in ps)]
    u=f"https://data.geo.admin.ch/api/stac/v0.9/collections/{coll}/items?limit=100&bbox="+",".join(map(str,b))
    best={}
    while u:
        d=json.load(urllib.request.urlopen(u,timeout=60))
        for f in d["features"]:
            m=re.search(r"_(\d{4})_(\d{4})-(\d{4})$",f["id"])
            y,e,n=map(int,m.groups())
            if not(E0<=e*1000<E1 and N0<=n*1000<N1):continue
            for k,v in f["assets"].items():
                if not k.endswith(".tif"):continue
                if "alti3d" in coll and "_2_2056" not in k:continue
                if (e,n) not in best or best[e,n][0]<y: best[e,n]=(y,v["href"])
        u=next((l["href"] for l in d.get("links",[]) if l["rel"]=="next"),None)
    return best
def dl(a):
    p,u=a
    if os.path.exists(p):return os.path.getsize(p)
    for _ in range(4):
        try:
            b=urllib.request.urlopen(u,timeout=180).read();open(p,"wb").write(b);return len(b)
        except Exception as ex:e=ex
    print("FAIL",u,e);return 0
for coll,box,tag in[("ch.swisstopo.swissalti3d",(2636000,1151000,2657000,1172000),"dtm"),("ch.swisstopo.swisssurface3d-raster",(2644000,1161000,2650000,1169000),"dsm")]:
    b=items(coll,*box);os.makedirs(f"{out}/{tag}",exist_ok=True)
    with ThreadPoolExecutor(16) as ex: s=sum(ex.map(dl,[(f"{out}/{tag}/{e}_{n}.tif",u) for (e,n),(y,u) in b.items()]))
    print(tag,len(b),"tiles",s/1e6,"MB")
