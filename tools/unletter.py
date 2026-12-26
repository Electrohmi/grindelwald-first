"""Take the real hotel and shop names off web/models/grindelwald.json, and the company stickers off cabin.json: python3 tools/unletter.py
Every letter is a connected piece of its own. Its triangles are folded to a point, so sizes and offsets in the file stay as they are.
The names shown instead are boards in web/js/center.js (`hotels`). gstation.py already writes the new names: after a rebuild with it, neither is needed."""
import base64,json,os,struct
from collections import defaultdict
import numpy as np
F=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../web/models/grindelwald.json')
# material, x from, x to, y from, y to, letters expected
SIGNS=[('red',-1481.3,-1475.9,1045.5,1046.7,10),('red',-1374.7,-1368.9,1038.2,1039.1,14),('red',-1364.6,-1361.0,1038.1,1039.0,9),
 ('plasterwhite',-1447.6,-1443.1,1046.8,1047.9,6),('brown',-1401.0,-1394.7,1038.1,1038.7,20),('brown',-1391.5,-1381.0,1038.1,1038.7,45)]
d=json.load(open(F));g=bytearray(base64.b64decode(d['glb']));n=struct.unpack('<I',g[12:16])[0];j=json.loads(g[20:20+n]);base=28+n
nd=j['nodes'][0];T=np.array(nd['translation'])+[-1460,1034,2140];S=nd['scale'][0]
for p in j['meshes'][0]['primitives']:
    name=j['materials'][p['material']]['name'];todo=[s for s in SIGNS if s[0]==name]
    if not todo: continue
    A=j['accessors'][p['attributes']['POSITION']];v=j['bufferViews'][A['bufferView']]
    P=np.ndarray((A['count'],3),'<u2',g,base+v.get('byteOffset',0)+A.get('byteOffset',0),(v['byteStride'],2)).astype(float)*S+T
    I=j['accessors'][p['indices']];iv=j['bufferViews'][I['bufferView']]
    ix=np.ndarray((I['count']//3,3),'<u2' if I['componentType']==5123 else '<u4',g,base+iv.get('byteOffset',0)+I.get('byteOffset',0))
    k=np.unique(np.round(P/.012).astype(int),axis=0,return_inverse=True)[1].ravel();par=list(range(k.max()+1))
    def root(x):
        while par[x]!=x: par[x]=par[par[x]];x=par[x]
        return x
    for q in k[ix]: a=root(q[0]);par[root(q[1])]=a;par[root(q[2])]=a
    C=defaultdict(list)
    for t,q in enumerate(k[ix]): C[root(q[0])].append(t)
    hit=defaultdict(list)
    for c in C.values():
        V=P[ix[c].ravel()];lo,hi=V.min(0),V.max(0)
        if (hi-lo).max()>1.2 or (hi-lo).max()<.01: continue
        for i,s in enumerate(todo):
            if lo[0]>s[1] and hi[0]<s[2] and lo[1]>s[3] and hi[1]<s[4]: hit[i].append((c,(lo+hi)/2,hi-lo))
    for i,s in enumerate(todo):
        print(s,len(hit[i]),[len(c[0]) for c in hit[i]])
        for c,_,_ in hit[i]: ix[c]=ix[c[0]][0]
d['glb']=base64.b64encode(bytes(g)).decode();json.dump(d,open(F,'w'))

# the two company stickers on the ends of the gondola cabin; cable.py no longer makes them
F=os.path.join(os.path.dirname(F),'cabin.json');d=json.load(open(F));g=bytearray(base64.b64decode(d['glb']));n=struct.unpack('<I',g[12:16])[0];j=json.loads(g[20:20+n]);base=28+n
for p in j['meshes'][0]['primitives']:
    name=j['materials'][p['material']]['name']
    if name=='plate': # the shade the stickers left in the baked light
        def at(k,t,w): A=j['accessors'][p['attributes'][k]];v=j['bufferViews'][A['bufferView']];return np.ndarray((A['count'],w),t,g,base+v.get('byteOffset',0)+A.get('byteOffset',0),(v.get('byteStride',np.dtype(t).itemsize*w),np.dtype(t).itemsize))
        P=at('POSITION','<f4',3);m=(abs(P[:,0])<.45)&(abs(P[:,2])>.9)&(P[:,1]>-4.2)&(P[:,1]<-3.85);at('COLOR_0','u1',4)[m,:3]=255;print('plate, lightened',m.sum())
    if name not in('lime','orangeband','black'): continue
    A=j['accessors'][p['attributes']['POSITION']];v=j['bufferViews'][A['bufferView']];P=np.ndarray((A['count'],3),'<f4',g,base+v.get('byteOffset',0)+A.get('byteOffset',0),(v.get('byteStride',12),4))
    I=j['accessors'][p['indices']];iv=j['bufferViews'][I['bufferView']];ix=np.ndarray((I['count']//3,3),'<u2',g,base+iv.get('byteOffset',0)+I.get('byteOffset',0))
    k=np.unique(np.round(P/.0005).astype(int),axis=0,return_inverse=True)[1].ravel();par=list(range(k.max()+1))
    def root(x):
        while par[x]!=x: par[x]=par[par[x]];x=par[x]
        return x
    for q in k[ix]: a=root(q[0]);par[root(q[1])]=a;par[root(q[2])]=a
    C=defaultdict(list)
    for t,q in enumerate(k[ix]): C[root(q[0])].append(t)
    m=0
    for c in C.values():
        V=P[ix[c].ravel()];lo,hi=V.min(0),V.max(0)
        if (hi-lo).max()>.6 or (hi-lo).max()==0 or lo[1]<-4.18 or hi[1]>-3.86 or max(abs(lo[0]),abs(hi[0]))>.36 or min(abs(lo[2]),abs(hi[2]))<.9: continue
        ix[c]=ix[c[0]][0];m+=1
    print(name,len(C),'pieces, removed',m)
d['glb']=base64.b64encode(bytes(g)).decode();json.dump(d,open(F,'w'))
