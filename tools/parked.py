"""Where cars stand: found on the aerial photo as small bright, dark or coloured oblongs on paved ground, and the stalls drawn round them.
parked.py RAW web/data [check.jpg x z width]   (after ground.py) writes valley.json: rivers, cars [x,z,yaw,colour,kind], stalls [x,z,yaw,length] (lines), all in metres"""
import json,math,os,sys
import numpy as np,cv2
from PIL import Image,ImageDraw
from scipy import ndimage as nd
RAW,OUT=sys.argv[1:3];X0,Z0,P,N=-3950,1330,4,18
q=np.load(RAW+'/ground.npz');cad,rgb=q['cad'],q['rgb'];yard=np.load(RAW+'/classes.npz')['yard'];up=lambda m,k:np.repeat(np.repeat(m,k,0),k,1)
I=cv2.GaussianBlur(rgb,(0,0),.6).astype('f4');L=I.mean(-1);sat=I.max(-1)-I.min(-1);green=(I[...,1]-np.maximum(I[...,0],I[...,2]))>9
# room to park: paved, or its edge; not a road
ok=nd.binary_dilation(yard,iterations=3)&(cad==1);small=cv2.medianBlur(np.where(up(ok,2),L,125).astype('u1')[::4,::4],13);base=cv2.resize(small,L.shape[::-1]).astype('f4')
# the long shadows of houses: dark patches much larger than a car
sh=cv2.morphologyEx((L<66).astype('u1'),cv2.MORPH_OPEN,np.ones((9,9),'u1'));n,l,st,_=cv2.connectedComponentsWithStats(sh);big=(st[:,4]>16*17)&(np.maximum(st[:,2],st[:,3])>26);big[0]=False;shade=cv2.dilate(big[l].astype('u1'),np.ones((5,5),'u1'))>0
E=np.maximum(np.maximum(np.clip((L-base-28)/30,0,1),np.clip((base-L-30)/28,0,1)*~shade),np.clip((sat-42)/30,0,1)*~green);E[green]=0
best=np.full(L.shape,-9.,'f4');arg=np.zeros(L.shape,'u1');y,x=np.mgrid[-17:18,-17:18]/P
for k in range(N):
    a=k*np.pi/N;u=x*math.cos(a)+y*math.sin(a);v=-x*math.sin(a)+y*math.cos(a);i=((abs(u)<2.15)&(abs(v)<.88)).astype('f4');o1=((abs(u)<1.95)&(abs(v)>.98)&(abs(v)<1.43)).astype('f4');o2=((abs(u)>2.25)&(abs(u)<2.85)&(abs(v)<.88)).astype('f4')
    r=cv2.filter2D(E,-1,i/i.sum()-.75*(.6*o1/o1.sum()+.4*o2/o2.sum()));m=r>best;best[m]=r[m];arg[m]=k
best[~up(ok,2)]=-1;pk=(best==cv2.dilate(best,np.ones((5,5))))&(best>.42);ys,xs=np.nonzero(pk);od=np.argsort(-best[ys,xs])
def corners(x,z,a,l=4.3,w=1.8):
    d=np.array([math.cos(a),math.sin(a)]);n=np.array([-d[1],d[0]]);p=np.array([x,z]);return [p+d*l/2*i+n*w/2*j for i,j in((1,1),(1,-1),(-1,-1),(-1,1))]
def hit(A,B):
    for Q in(A,B):
        for i in range(2):
            e=Q[i+1]-Q[i];n=np.array([-e[1],e[0]]);pa=[p@n for p in A];pb=[p@n for p in B]
            if max(pa)<min(pb)+.12 or max(pb)<min(pa)+.12: return False
    return True
R=json.load(open(OUT+'/rail.json'));rl=np.c_[R['x'],R['z']][::3];T=json.load(open(OUT+'/town.json'));lanes=np.array([(p[j],p[j+1],r['w']/2) for r in T['roads'] if r['c']<11 for p in[r['p']] for j in range(0,len(p),3)]);wab=np.array(T['wab']).reshape(-1,3)[:,:2]
kin=lambda M,x,z,a,A:[M[int((p[1]-Z0)*2),int((p[0]-X0)*2)] for u in(-.42,0,.42) for v in(-.4,0,.4) for p in[np.array([x,z])+(A[0]-A[3])*u+(A[0]-A[1])*v]]
cars=[];grid={};pave=ok|(cad==1)&nd.binary_dilation(yard,iterations=6)
for t in od:
    yy,xx=ys[t],xs[t];a=arg[yy,xx]*np.pi/N;x=X0+(xx+.5)/P;z=Z0+(yy+.5)/P
    if not(X0+6<x<-1012 and Z0+6<z<Z0+1146) or np.hypot(*(rl-[x,z]).T).min()<5 or np.hypot(*(wab-[x,z]).T).min()<3.6 or (np.hypot(lanes[:,0]-x,lanes[:,1]-z)-lanes[:,2]).min()<.9: continue
    A=corners(x,z,a);g=(int(x//8),int(z//8))
    if sum(kin(pave,x,z,a,A))<8 or any(hit(A,o['A']) for i in(-1,0,1) for j in(-1,0,1) for o in grid.get((g[0]+i,g[1]+j),[])): continue
    pt=np.array([rgb[int((p[1]-Z0)*P),int((p[0]-X0)*P)] for u in np.linspace(-.35,.35,7) for v in(-.3,0,.3) for p in[np.array([x,z])+(A[0]-A[3])*u+(A[0]-A[1])*v]],float);c=pt[np.argsort(pt.mean(1))[len(pt)//2:]].mean(0)
    o=dict(x=x,z=z,a=a,s=float(best[yy,xx]),c=c,A=A,n=0);grid.setdefault(g,[]).append(o);cars.append(o)
# neighbours in a row face the same way; one that stands alone must be plain to see
turn=lambda a,b:(a-b+np.pi/2)%np.pi-np.pi/2
near=lambda o,r=7:[q for i in(-1,0,1) for j in(-1,0,1) for q in grid.get((int(o['x']//8)+i,int(o['z']//8)+j),[]) if q is not o and math.hypot(q['x']-o['x'],q['z']-o['z'])<r]
for o in cars:
    v=[turn(q['a'],o['a']) for q in near(o)];v=[d for d in v if abs(d)<.42];o['n']=len(v);o['b']=o['a']+(np.median(v+[0]) if v else 0)
wall=nd.binary_dilation(cad==3,iterations=3)
cars=[o for o in cars if not(o['c'].mean()<75 and o['n']<3 and sum(kin(wall,o['x'],o['z'],o['a'],corners(o['x'],o['z'],o['a'],5.2,2.6)))>=2)] # what is left of a house's shadow
import pickle,shapely;PL=pickle.load(open(RAW+'/plan.pkl','rb'));rs=np.hypot(rl[:,0][None]-np.array([o['x'] for o in cars])[:,None],rl[:,1][None]-np.array([o['z'] for o in cars])[:,None]);no=shapely.unary_union([PL['big'],PL['walk'],PL['KIND']['plat'],PL['KIND']['bed'],PL['KIND']['wet'],PL['house']]);shapely.prepare(no)
box=lambda o:shapely.Polygon(corners(o['x'],o['z'],o['b'],4.7,1.95));cars=[o for o,j,d in zip(cars,rs.argmin(1)*3,rs.min(1)) if not(2580<j<2760 and d<34) and not no.intersects(box(o)) and box(o).intersection(PL['pav']).area>7.5]
hold=[]
for o in sorted(cars,key=lambda o:-o['s']-o['n']*.05): # nor half inside another
    b=box(o).buffer(.12)
    if not any(b.intersects(q) for q in hold): hold.append(b);o['keep']=1
cars=[o for o in cars if o.get('keep')]
cars=[o for o in cars if o['s']>(.44 if o['n']>1 else .52 if o['n'] else .66)]
# stalls: from every car the line on both sides, and one more place where a row has a gap
lines=[];seen=set()
for o in cars:
    if o['n']<1: continue
    a=o['b'];n=(-math.sin(a),math.cos(a));side=[]
    for q in near(o,11):
        dx,dz=q['x']-o['x'],q['z']-o['z'];u=dx*math.cos(a)+dz*math.sin(a);w=dx*n[0]+dz*n[1]
        if abs(turn(q['b'],a))<.2 and abs(u)<1.4 and 2<abs(w)<10.6: side.append(w)
    if not side: continue
    for k in(-1,1):
        m=[abs(w) for w in side if w*k>0];reach=min(m) if m else 2.5;c=max(1,round(reach/2.55))
        for j in range(c):
            w=k*(reach/c)*(j+.5);x,z=o['x']+n[0]*w,o['z']+n[1]*w;key=(round(x/1.1),round(z/1.1));M=int((z-Z0)*2),int((x-X0)*2)
            if any((key[0]+i,key[1]+j2) in seen for i in(-1,0,1) for j2 in(-1,0,1)) or not pave[M]: continue
            seen.add(key);lines.append([round(x,2),round(z,2),round(float(-a+np.pi/2),3),5.0])
out=[];rnd=np.random.default_rng(5)
for o in cars:
    r,g_,b=o['c'];k='white' if min(o['c'])>150 else '';hexc=int(min(255,r*1.12))<<16|int(min(255,g_*1.12))<<8|int(min(255,b*1.12));out.append([round(o['x'],2),round(o['z'],2),round(float(-o['b']+np.pi/2+(np.pi if rnd.random()<.4 else 0)),3),hexc])
def thin(q): # points of a wall that a straight piece would miss
    q=np.array(q).reshape(-1,6);keep=[0];i=0
    while i<len(q)-1:
        j=min(len(q)-1,i+6)
        while j>i+1:
            t=np.linspace(0,1,j-i+1)[:,None]
            if np.abs(q[i:j+1]-(q[i]*(1-t)+q[j]*t))[:,[0,1,4,5]].max()<.05: break
            j-=1
        keep.append(j);i=j
    return [round(float(v),2) for v in q[keep].ravel()]
json.dump(dict(walls=[thin(q['p']) for q in json.load(open(RAW+'/walls_plan.json'))],rivers=json.load(open(RAW+'/rivers.json'))['rivers'],cars=out,stalls=lines),open(OUT+'/valley.json','w'),separators=(',',':'));print(len(out),'cars',len(lines),'lines',os.path.getsize(OUT+'/valley.json'))
if len(sys.argv)>3:
    W=[]
    for i in range(4,len(sys.argv),2):
        x0,z0=map(int,sys.argv[i:i+2]);w=110;im=Image.fromarray(rgb[(z0-Z0)*P:(z0-Z0+w)*P,(x0-X0)*P:(x0-X0+w)*P]).resize((900,900));d=ImageDraw.Draw(im);k=900/w
        for o in cars: d.polygon([((p[0]-x0)*k,(p[1]-z0)*k) for p in corners(o['x'],o['z'],o['b'])],outline=(255,40,40))
        for x,z,a,l in lines: d.line([((x-x0+math.sin(a)*l/2*e)*k,(z-z0+math.cos(a)*l/2*e)*k) for e in(-1,1)],fill=(0,255,255),width=2)
        W.append(np.asarray(im))
    Image.fromarray(np.concatenate([np.concatenate(W[:2],1),np.concatenate(W[2:4],1)])).save(sys.argv[3])
