"""Close the top of the gondola cabin in web/models/cabin.json: python3 tools/lid.py
The shell was open there, and the ceiling panel and the plate on the roof are smaller than the opening: from inside, the sky showed all round them.
Also mends the window frame where it came through the lining, and smudges in the baked shade.
Adds a lid (material silver) and a ceiling below it (liner) to the meshes that already have these materials. cable.py makes both itself: after a rebuild with it, this is not needed."""
import base64,json,math,os,struct
import numpy as np
F=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../web/models/cabin.json')
d=json.load(open(F));b=base64.b64decode(d['glb']);n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);base=28+n
if j['asset'].get('extras',{}).get('lid'): raise SystemExit('already closed')
KIND={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'};WIDTH={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def read(a):
    v=j['bufferViews'][a['bufferView']];t=np.dtype(KIND[a['componentType']]);w=WIDTH[a['type']]
    return np.ndarray((a['count'],w),t,b,base+v.get('byteOffset',0)+a.get('byteOffset',0),(v.get('byteStride',t.itemsize*w),t.itemsize)).copy()
data=[read(a) for a in j['accessors']]
def ring(share,k,n): # half widths of the shell at that height, as in cable.py
    out=[]
    for i in range(n):
        a=i/n*2*math.pi;s=lambda t:math.copysign(abs(t)**.34,t);out.append((.92*k*share*s(math.cos(a)),1.*(.45*k+.55*(.90+.10*k))*share*s(math.sin(a))))
    return np.array(out)
def plate(y,k,share,n,up,shade):
    R=ring(share,k,n);P=[];C=[];I=[]
    for q,c in shade: P+=[(x*q,y,z*q) for x,z in R];C+=[(c,c,c,255)]*n
    for r in range(len(shade)-1):
        for i in range(n):
            a,e=r*n+i,r*n+(i+1)%n;t=[(a,e,a+n),(e,e+n,a+n)] # seen from below
            I+=[(x,z,y) if up else (x,y,z) for x,y,z in t]
    return np.array(P,'<f4'),np.array(C,'u1'),np.array(I)
def add(node,mat,*arg):
    m=next(x for x in j['nodes'] if x.get('name')==node)['mesh'];p=next(p for p in j['meshes'][m]['primitives'] if j['materials'][p['material']]['name']==mat)
    P,C,I=plate(*arg);A=p['attributes'];o=len(data[A['POSITION']]);up=arg[4]
    for k,i in A.items():
        w=data[i].shape[1];new={'POSITION':P,'NORMAL':np.tile([0,1 if up else -1,0],(len(P),1)),'COLOR_0':C}.get(k);new=np.zeros((len(P),w)) if new is None else new
        data[i]=np.vstack([data[i],new[:,:w].astype(data[i].dtype)])
    data[p['indices']]=np.vstack([data[p['indices']],(I.reshape(-1,1)+o).astype(data[p['indices']].dtype)]);assert o+len(P)<65536
add('cabin','silver',-2.291,.70,1.,64,True,[(1.,235),(.6,200),(0.,200)])
add('cabin','liner',-2.366,.756,.976,64,False,[(1.,188),(.955,214),(.80,205),(0.,190)])
add('cabin_lo','silver',-2.291,.70,1.,24,True,[(1.,235),(0.,200)])
# the black frame over the end windows was bent too straight and came through the lining near the corners: out to the skin with it
def part(mat): return next(p for p in j['meshes'][0]['primitives'] if j['materials'][p['material']]['name']==mat)['attributes']
P=data[part('black')['POSITION']];x=abs(P[:,0]);m=(P[:,1]>-2.603)&(P[:,1]<-2.576)&(abs(P[:,2])>.8)
for at,by in((.411,.022),(.542,.036)): q=m&(abs(x-at)<.0045);P[q,2]+=np.sign(P[q,2])*by;print('frame',q.sum())
# two grab rails hung in the air right under the ceiling and read as a stray line across it: gone
q=next(p for p in j['meshes'][0]['primitives'] if j['materials'][p['material']]['name']=='alu');P=data[q['attributes']['POSITION']];I=data[q['indices']].reshape(-1,3);m=((abs(P[:,1]+2.42)<.014)&(abs(abs(P[:,2])-.42)<.014))[I].all(1);data[q['indices']]=I[~m].reshape(-1,1);print('rails',m.sum())
# baked shade: single points of the lining that lay inside a neighbour came out as smudges
A=part('liner');P=data[A['POSITION']];C=data[A['COLOR_0']];m=(P[:,1]>-3.45)&(P[:,1]<-2.39)&(C[:,0]<205);C[m,:3]=205;print('smudges',m.sum())
# write everything back, each kind of value in a block of its own
used={a['bufferView'] for a in j['accessors']};views=[];out=bytearray();move={}
for i,v in enumerate(j['bufferViews']):
    if i in used: continue
    move[i]=len(views);out+=bytes(-len(out)%4);s=v.get('byteOffset',0);views.append({**v,'byteOffset':len(out)});out+=b[base+s:base+s+v['byteLength']]
for im in j.get('images',[]):
    if 'bufferView' in im: im['bufferView']=move[im['bufferView']]
for a,x in zip(j['accessors'],data):
    out+=bytes(-len(out)%4);ix=a['type']=='SCALAR';v={'buffer':0,'byteOffset':len(out),'byteLength':x.nbytes,'target':34963 if ix else 34962}
    if not ix: v['byteStride']=x.shape[1]*x.dtype.itemsize
    a.pop('byteOffset',None);a.update(bufferView=len(views),count=len(x));views.append(v);out+=x.tobytes()
    if 'min' in a: a['min']=[float(q) for q in x.min(0)];a['max']=[float(q) for q in x.max(0)]
out+=bytes(-len(out)%4);j['bufferViews']=views;j['buffers']=[{'byteLength':len(out)}];j['asset'].setdefault('extras',{})['lid']=1
h=json.dumps(j,separators=(',',':')).encode();h+=b' '*(-len(h)%4)
g=struct.pack('<4sII',b'glTF',2,28+len(h)+len(out))+struct.pack('<I4s',len(h),b'JSON')+h+struct.pack('<I4s',len(out),b'BIN\0')+bytes(out)
json.dump({'glb':base64.b64encode(g).decode()},open(F,'w'));print('closed',len(b),'->',len(g),'bytes')
