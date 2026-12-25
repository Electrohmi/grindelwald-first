"""Roads, cableways and building footprints from the swisstopo identify API (LV95)."""
import json,urllib.request,urllib.parse,sys
from concurrent.futures import ThreadPoolExecutor
out=sys.argv[1]
def ident(layer,box):
    r=[];off=0
    while True:
        b=",".join(map(str,box))
        q=dict(geometry=b,geometryType="esriGeometryEnvelope",layers="all:"+layer,mapExtent=b,imageDisplay="1000,1000,96",tolerance=0,sr=2056,geometryFormat="geojson",returnGeometry="true",limit=200,offset=off)
        for t in range(4):
            try: x=json.load(urllib.request.urlopen("https://api3.geo.admin.ch/rest/services/all/MapServer/identify?"+urllib.parse.urlencode(q),timeout=60))["results"];break
            except Exception as e:
                if t==3:print(layer,box,e);x=[]
        r+=x
        if len(x)<200:return r
        off+=200
for l,n in[("ch.swisstopo.swisstlm3d-strassen","roads"),("ch.swisstopo.swisstlm3d-uebrigerverkehr","cables"),("ch.swisstopo.vec25-gebaeude","buildings"),("ch.swisstopo.swisstlm3d-eisenbahnnetz","rail"),("ch.swisstopo.vec25-einzelobjekte","objs")]:
    boxes=[(x,y,x+500,y+500) for x in range(2643000,2650000,500) for y in range(1161000,1169000,500)]
    d={}
    with ThreadPoolExecutor(12) as ex:
        for r in ex.map(lambda b:ident(l,b),boxes):
            for f in r:d[f["id"]]=dict(p=f["properties"],g=f["geometry"])
    json.dump(d,open(f"{out}/{n}.json","w"));print(n,len(d),str(next(iter(d.values()),""))[:300])
