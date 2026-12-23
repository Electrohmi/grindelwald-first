"""Which roads are paved: swissTLM3D 'belagsart' (100 hard surface, 200 natural) of the nearest road or path, on the 2.5 m mask grid.
usage: pave.py RAW web/data"""
import sys,json,numpy as np
from scipy.spatial import cKDTree
from PIL import Image
RAW,OUT=sys.argv[1:3];P=[];V=[]
for r in json.load(open(RAW+'/roads.json')).values():
    if r['p']['objektart'] not in(8,9,10,11,12,15,16): continue
    for l in r['g']['coordinates']:
        a=np.array(l)[:,:2]
        for p,q in zip(a,a[1:]):
            n=max(2,int(np.hypot(*(q-p))/1.5)+1);P.append(p+(q-p)*np.linspace(0,1,n)[:,None]);V+=[r['p']['belagsart']==100]*n
d,i=cKDTree(np.concatenate(P)).query(np.stack(np.meshgrid(2645000+np.arange(1601)*2.5,1169000-np.arange(2401)*2.5),-1).reshape(-1,2),distance_upper_bound=14)
v=np.append(np.array(V),False);Image.fromarray((v[i].reshape(2401,1601)*255).astype(np.uint8)).convert('RGB').save(OUT+'/pave.png',optimize=True)
