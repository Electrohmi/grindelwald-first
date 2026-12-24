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
v=np.append(np.array(V),False)[i].reshape(2401,1601)
# seen on the ground (2022): the cart track is gravel down to the forest and tarmac from there to Bort
W=json.load(open(OUT+'/world.json'))['routes']['cart'];x,z=np.array(W['x']),np.array(W['z']);X,Z=np.meshgrid(-2000+np.arange(1601)*2.5,-3000+np.arange(2401)*2.5)
d,j=cKDTree(np.c_[x,z]).query(np.c_[X.ravel(),Z.ravel()],distance_upper_bound=7);k=np.isfinite(d).reshape(v.shape);j=j.reshape(v.shape);v[k]=j[k]>=618
# green: distance to the middle of the main street (16 steps a metre), so that the shader can draw one unbroken carriageway
sys.path.insert(0,__file__.rsplit('/',1)[0]);from mainstreet import line
L=line(OUT);S=np.concatenate([a+(b-a)*np.arange(0,1,.2/np.hypot(*(b-a)))[:,None] for a,b in zip(L,L[1:])])
g=(cKDTree(S).query(np.c_[X.ravel(),Z.ravel()])[0].clip(0,15.9)*16).reshape(v.shape).round().astype(np.uint8);v|=g<16*7
v=(v*255).astype(np.uint8);Image.fromarray(np.dstack([v,g,v])).save(OUT+'/pave.png',optimize=True)
