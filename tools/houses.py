"""Every house as surveyed: swissBUILDINGS3D 3.0 (CityGML) -> web/data/houses.json
usage: houses.py RAW web/data      needs RAW/b3d/*.zip and RAW/dtm; run it before build.py (which keeps the courses clear of the walls)
Per house: true roof planes and outer walls, plus windows, doors and balconies laid out inside the real wall outlines."""
import sys,os,json,math,zipfile,glob,collections,numpy as np,tifffile
from multiprocessing import Pool
from lxml import etree
from scipy import ndimage as nd
from shapely.geometry import Polygon,Point,box
from shapely.ops import unary_union
from shapely.prepared import prep
RAW,OUT=sys.argv[1:3];CX,CN=2647000,1166000
B='{http://www.opengis.net/citygml/building/2.0}';G='{http://www.opengis.net/gml}';N='{http://www.opengis.net/citygml/generics/2.0}'
SKIP={'Gebaeude unsichtbar','Unterirdisches Gebaeude','Hochkamin'}
def read(f):
    o=[];z=zipfile.ZipFile(f)
    for _,e in etree.iterparse(z.open(z.namelist()[0]),tag=B+'Building',huge_tree=True,resolve_entities=False,no_network=True):
        art=next((a[0].text for a in e.iter(N+'stringAttribute') if a.get('name')=='OBJEKTART'),'');s={}
        for k in('RoofSurface','WallSurface','GroundSurface'):
            s[k[0]]=[np.array(p.find('.//'+G+'posList').text.split(),float).reshape(-1,3)[:-1]*[1,-1,1]+[-CX,CN,0] for q in e.iter(B+k) for p in q.iter(G+'exterior')]
        if art not in SKIP and s['R'] and s['W']: o.append((e.get(G+'id'),art,s))
        e.clear()
        while e.getprevious() is not None: del e.getparent()[0]
    return o
def dtm():
    H=np.full((9*500,8*500),np.nan,np.float32) # E 2643..2651, N 1160..1169
    for e in range(2643,2651):
        for n in range(1160,1169):
            p=f'{RAW}/dtm/{e}_{n}.tif'
            if os.path.exists(p): H[(1168-n)*500:(1169-n)*500,(e-2643)*500:(e-2642)*500]=tifffile.imread(p)
    H[H<-100]=np.nan;return H
def one(a):
    i,(id,art,s)=a;gh=lambda x,z:nd.map_coordinates(DT,[(np.atleast_1d(z)+3000)/2-.5,(np.atleast_1d(x)+4000)/2-.5],order=1,mode='nearest')
    F=unary_union([p for p in(Polygon(t[:,:2]).buffer(0) for t in s['G']) if p.area>.01]) if s['G'] else unary_union([Polygon(t[:,:2]).buffer(0) for t in s['R']]).buffer(-.6)
    if F.is_empty or F.area<6: return None
    F=F.buffer(.02);w=np.concatenate(s['W']);g=gh(w[:,0],w[:,1]);
    if np.isnan(g).any(): return None
    lo,hi=float(g.min()),float(g.max());bot=w[:,2].min();r=np.concatenate(s['R']);area=F.area;eave=float(np.percentile(r[:,2],8));top=r[:,2].max()
    if top-lo<1.2: return None
    # outer walls by plane; walls between two parts of one house are dropped
    P=collections.defaultdict(list);cx,cz=F.centroid.x,F.centroid.y
    RT=np.stack([t[:3] for t in s['R']]);e1,e2=RT[:,1]-RT[:,0],RT[:,2]-RT[:,0];dt=e1[:,0]*e2[:,1]-e1[:,1]*e2[:,0];dt[abs(dt)<1e-6]=1e9
    def over(q): # highest roof above a point: a tower standing on a lower wing keeps its walls
        d=q-RT[:,0,:2];u=(d[:,0]*e2[:,1]-d[:,1]*e2[:,0])/dt;v=(e1[:,0]*d[:,1]-e1[:,1]*d[:,0])/dt;k=(u>-.01)&(v>-.01)&(u+v<1.01);return (RT[k,0,2]+u[k]*e1[k,2]+v[k]*e2[k,2]).max() if k.any() else 1e9
    for t in s['W']:
        n=np.cross(t[1]-t[0],t[2]-t[0]);l=math.hypot(n[0],n[1]);A=np.linalg.norm(n)
        if A<.02 or l<.5*A: continue
        n=n[:2]/l;c=t[:,:2].mean(0);mid=(t[:,2].min()+t[:,2].max())/2;out=lambda d:not F.contains(Point(*(c+n*d))) or over(c+n*d)<mid-.2
        a,b=out(.35),out(-.35)
        if not a and not b: continue
        if not a: n=-n;a,b=b,a
        P[(round(math.atan2(n[1],n[0])*28)%176,round(float(c@n)*5))].append((t,n))
    V={};vl=[];R_=[];W_=[];win=[];bal=[];o=np.array([round(cx),round(cz),round(lo)])
    def vid(q):
        k=tuple(int(round(v*100)) for v in q-o)
        if k not in V: V[k]=len(vl);vl.append(k)
        return V[k]
    for t in s['R']:
        n=np.cross(t[1]-t[0],t[2]-t[0])
        if np.linalg.norm(n)<.01: continue
        if n[2]<0: t=t[::-1]
        k=[vid(q) for q in t]
        if len(set(k))==3: R_+=k
    H=eave-lo;rnd=np.random.default_rng(int(id[3:11],16) if id[3:11].isalnum() else i)
    tank=art in('Lagertank','Treibhaus');barn=not tank and ((area<85 and (hi+lo)/2>1090 and rnd.random()<.8) or area<42);big=area>380
    yt=lo+2.55 if H>4.3 else hi+.35
    yt=min(max(yt,hi+.3),max(eave-2.1,lo+.4)) if not barn else hi+.35
    dn=np.array([gh(cx-6,cz)-gh(cx+6,cz),gh(cx,cz-6)-gh(cx,cz+6)],float)[:,0];dn/=np.linalg.norm(dn)+1e-6;faces=[]
    for L in P.values():
        n=np.mean([q[1] for q in L],0);n/=np.linalg.norm(n);u=np.array([-n[1],n[0]]);pol=[];pb=min(q[0][:,2].min() for q in L);pb=pb if pb<lo+4 else -1e9
        for t,_ in L:
            t=t.copy();k=t[:,2]<max(bot,pb)+.2;t[k,2]=np.minimum(t[k,2],lo-1.6)
            m=np.cross(t[1]-t[0],t[2]-t[0])
            if m[:2]@n<0: t=t[::-1]
            k=[vid(q) for q in t]
            if len(set(k))==3: W_+=k
            q=Polygon(np.c_[t[:,:2]@u,t[:,2]]);
            if q.is_valid: pol.append(q.buffer(.01))
        U=unary_union(pol);off=float(np.mean([q[0][:,:2].mean(0)@n for q in L]))
        if U.area>5 and not U.is_empty: faces.append((U,n,u,off))
    ang=lambda n:round(math.degrees(math.atan2(n[0],n[1])))
    put=lambda L,U,n,u,off,a,y,*x:L.append([*(int(round(v*100)) for v in np.r_[n*off+u*a,y]-o),ang(n),*x])
    def logs(U,pu,n,u,off,a,d): # firewood stacked beside the door
        if rnd.random()>.4: return
        for q in(a+d,a-d):
            y=float(gh(*(n*(off+.4)+u*q))[0])
            if pu.contains(box(q-1,y+.2,q+1,y+1.5)): put(win,U,n,u,off,q,y+.7,6,190,150);return
    if not tank:
        faces.sort(key=lambda f:-(f[1]@dn+.25*f[1][1]+min(f[0].area,90)/90));door=0
        for fi,(U,n,u,off) in enumerate(faces):
            a0,y0,a1,y1=U.bounds;pu=prep(U);w=a1-a0;gl=lambda a:float(gh(*(n*(off+.4)+u*a))[0])
            if barn:
                a=(a0+a1)/2;y=gl(a)
                if not door and w>3 and pu.contains(box(a-1.3,y+.15,a+1.3,y+2.2)): put(win,U,n,u,off,a,max(y,lo)+1.15,5,240,220);door=1;logs(U,pu,n,u,off,a,2.4)
                continue
            step=2.55 if not big else 2.35;m=max(1,int((w-.8)//step));front=fi<2 and w>5.5
            for lev in range(-1,7):
                ys=yt+.85+2.6*lev;yc=ys+.62
                if ys>y1-1: break
                for j in range(m):
                    a=(a0+a1)/2+(j-(m-1)/2)*min(step,(w-1.2)/m if m>1 else step);y=gl(a);sty=rnd.random()
                    if lev==-1:
                        if ys<y-.15: # half-buried storey: a door or garage where the ground is low enough, else nothing
                            continue
                        if not door and fi<3 and ys-y<1.5 and pu.contains(box(a-.5,y+.1,a+.5,y+2.05)): put(win,U,n,u,off,a,y+1.06,4,100,205);door=1;logs(U,pu,n,u,off,a,1.7) if not big else 0;continue
                        if fi<2 and j==m-1 and m>2 and ys-y<1.4 and not big and pu.contains(box(a-1.2,y+.1,a+1.2,y+2.1)): put(win,U,n,u,off,a,y+1.1,5,235,210);continue
                    if ys<y+.25 or (sty>.86 and not front): continue
                    g3=lev>=1 and y1-yt>4 and ys>eave-.6;ww=.95 if not g3 else .8
                    if pu.contains(box(a-ww/2-.42,ys-.1,a+ww/2+.42,ys+1.34)): put(win,U,n,u,off,a,yc,0,round(ww*100),124)
            if not door and fi==0:
                a=(a0+a1)/2+w*.28;y=gl(a)
                if pu.contains(box(a-.5,y+.1,a+.5,y+2.05)): put(win,U,n,u,off,a,y+1.06,4,100,205);door=1
            if front and area>55:
                for lev in range(0,4):
                    yf=yt+2.6*lev;ok=[a for a in np.arange(a0+.3,a1-.25,.25) if pu.contains(box(a-.1,yf+.1,a+.1,yf+1.9))]
                    if yf-max(gl(a0+.3),gl(a1-.3))<1.9 or len(ok)<18: continue
                    if fi and (lev or rnd.random()<.6): continue
                    put(bal,U,n,u,off,(ok[0]+ok[-1])/2,yf,round((ok[-1]-ok[0])*100)-10,110)
    if len(R_)<3 or not W_: return None
    return dict(o=[int(v) for v in o],k=3 if tank else 1 if barn else 2 if big else 0,a=round(area),yt=int(round((yt-o[2])*100)),v=[c for q in vl for c in q],r=R_,w=W_,p=win,b=bal),[[round(float(v),2) for v in q] for q in sum(([[*t[a][:2],*t[(a+1)%3][:2],t[:,2].min(),t[:,2].max()] for a in range(3)] for L in P.values() for t,_ in L),[]) if math.hypot(q[0]-q[2],q[1]-q[3])>.3],[[round(float(c),2) for c in q[:2]] for t in s['R'] for q in t],id
DT=dtm();
if np.isnan(DT).any():
    b=np.isnan(DT);print('dtm holes',b.mean())
if __name__=='__main__':
    with Pool(4) as p:
        raw=sum(p.map(read,sorted(glob.glob(RAW+'/b3d/*.zip'),key=lambda f:-os.path.getsize(f)),1),[])
        raw=[r for r in raw if (-3000<r[2]['R'][0][0][0]<3000 and -2990<r[2]['R'][0][0][1]<4800) or (-3950<r[2]['R'][0][0][0]<=-3000 and 1200<r[2]['R'][0][0][1]<2000)];print('read',len(raw))
    with Pool(4) as p: res=[r for r in p.map(one,list(enumerate(raw)),32) if r]
    from shapely.strtree import STRtree # parts of one building share their materials
    fp=[box(*(lambda p:(p[:,0].min(),p[:,1].min(),p[:,0].max(),p[:,1].max()))(np.array(r[2]))).buffer(0) if len(r[2])<3 else unary_union([Polygon(r[2][i:i+3]).buffer(0) for i in range(0,len(r[2]),3)]) for r in res];tr=STRtree(fp);G_=list(range(len(res)))
    def root(i):
        while G_[i]!=i: i=G_[i]
        return i
    for i,f in enumerate(fp):
        for j in tr.query(f,predicate='dwithin',distance=.3): G_[root(int(j))]=root(i)
    for i,r in enumerate(res): r[0]['g']=root(i)
    json.dump([r[0] for r in res],open(OUT+'/houses.json','w'),separators=(',',':'))
    json.dump([dict(w=r[1],r=r[2],id=r[3]) for r in res],open(RAW+'/walls.json','w'))
    h=[r[0] for r in res];print('houses',len(h),collections.Counter(q['k'] for q in h),'tris',sum(len(q['r'])+len(q['w']) for q in h)//3,'windows',sum(len(q['p']) for q in h),'balconies',sum(len(q['b']) for q in h),os.path.getsize(OUT+'/houses.json')/1e6,'MB')
