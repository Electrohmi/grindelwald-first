"""The floor of the valley, drawn instead of photographed: ground.py RAW web/data [draw]
draw: the maps are already read (RAW/ground.npz). Needs rail.json and the track of the rack railway in town.json; town.py comes after it.
What lies where comes from the official cadastral map (roads, pavements, houses, railway, water, forest: ch.kantone.cadastralwebmap-farbe), and only what that
map leaves open (is it paved or green?) and the colour of the meadows from the aerial photo (SWISSIMAGE). Heights: swissALTI3D 0.5 m, bridges: swissSURFACE3D.
Writes valley_h.png (heights, 2 m), valley_a/b.webp (outlines as distances: road, pavement, paved at 1 m; water, railway, wood at 2 m), valley_c.webp (colour of the meadows, 4 m)."""
import json,os,sys,time,urllib.request,math
from concurrent.futures import ThreadPoolExecutor
import numpy as np,tifffile,cv2
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial import cKDTree
RAW,OUT=sys.argv[1:3];X0,Z0,W,H=-3950,1330,2944,1152;E0,N1=2647000+X0,1166000-Z0;TMP=RAW+'/ground.npz'
def get(a):
    f,l,e,n,w,px,fmt=a
    if os.path.exists(f) and os.path.getsize(f)>300: return
    for t in range(4):
        try:
            d=urllib.request.urlopen(f'https://wms.geo.admin.ch/?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&STYLES=&CRS=EPSG:2056&LAYERS={l}&BBOX={e},{n},{e+w},{n+w}&WIDTH={px}&HEIGHT={px}&FORMAT=image/{fmt}',timeout=60).read()
            if d[:4]==b'\x89PNG' or d[:2]==b'\xff\xd8': open(f,'wb').write(d);return
        except OSError: pass
        time.sleep(1.5*(t+1))
    raise SystemExit('no '+f)
def dem(k):
    A=np.zeros((4000,6000),'f4')
    for f in os.listdir(RAW+'/rail'):
        if f.startswith(k): e,n=map(int,f[2:-4].split('_'));A[(1164-n)*2000:(1165-n)*2000,(e-2643)*2000:(e-2642)*2000]=tifffile.imread(f'{RAW}/rail/{f}')
    y,x=(Z0-1000)*2,(X0+4000)*2;return A[y:y+H*2,x:x+W*2]
big=lambda m,k=2:np.repeat(np.repeat(m,k,0),k,1)
def clean(m,least,hole,s=0):
    if s: m=nd.gaussian_filter(m.astype('f4'),s)>.5
    l,n=nd.label(m);a=np.bincount(l.ravel());a[0]=0;m=(a>=least)[l]
    l,n=nd.label(~m);a=np.bincount(l.ravel());a[0]=0;return m|(((a<hole)&(a>0))[l]&~m)
if len(sys.argv)<4:
    os.makedirs(RAW+'/cad',exist_ok=True);os.makedirs(RAW+'/air',exist_ok=True)
    J=[(f'{RAW}/air/{i}_{j}.jpg','ch.swisstopo.swissimage',E0+i*250-20,N1-(j+1)*250+20,250,1250,'jpeg') for i in range(12) for j in range(6)]
    J+=[(f'{RAW}/cad/{k}_{i}_{j}.png','ch.kantone.cadastralwebmap-farbe',E0+i*290+o,N1-(j+1)*290-o,290,1450,'png') for k,o in enumerate((0,-97,-181)) for i in range(12) for j in range(6)]
    with ThreadPoolExecutor(8) as x: list(x.map(get,J))
    P=4;rgb=np.zeros((H*P,W*P,3),'u1')
    def paste(dst,im,e,n,w,P):
        a=np.asarray(im);x=(e-E0)*P;y=(N1-n-w)*P;x0,y0=max(0,x),max(0,y);x1,y1=min(W*P,x+w*P),min(H*P,y+w*P)
        if x1>x0 and y1>y0: dst[y0:y1,x0:x1]=a[y0-y:y1-y,x0-x:x1-x]
    for i in range(12):
        for j in range(6): paste(rgb,Image.open(f'{RAW}/air/{i}_{j}.jpg').convert('RGB').resize((1000,1000),Image.BILINEAR),E0+i*250-20,N1-(j+1)*250+20,250,P)
    # the names on the map stand somewhere else in every one of the three sets of squares: what two of them say holds
    V=[]
    for k,o in enumerate((0,-97,-181)):
        s=np.full((H*5,W*5),9,'u1')
        for i in range(12):
            for j in range(6):
                c=np.asarray(Image.open(f'{RAW}/cad/{k}_{i}_{j}.png').convert('RGB')).astype('i2');r,g,b=c[...,0],c[...,1],c[...,2];t=np.zeros(r.shape,'u1')
                t[(r>250)&(g>250)&(b>250)]=1;t[(abs(r-g)<4)&(abs(g-b)<4)&(r>205)&(r<235)]=2;t[(r>240)&(g>180)&(g<220)&(b>180)&(b<220)]=3
                t[(r>220)&(b<r-20)&(b>150)&(g>b+8)]=4;t[(b>r+15)&(b>150)]=5;t[(g>r+30)&(g>b+30)]=6;paste(s,Image.fromarray(t),E0+i*290+o,N1-(j+1)*290-o,290,5)
        V.append(s)
    a,b,c=V;m=np.where((a==b)|(a==c),a,np.where(b==c,b,0));m[m==9]=0
    # pavements: the strips that a thin line cuts off a road. A wide piece is the carriageway
    l,n=nd.label(m==2);d=nd.distance_transform_edt(m==2)/5;ar=np.bincount(l.ravel())/25;wd=nd.maximum(d,l,np.arange(n+1));wd[0]=0;wide=(wd>1.75)[l]&(m==2)
    near=nd.binary_dilation(wide,iterations=4);edge=(m==2)&(d<.35)&~wide;ec=np.bincount(l[edge],minlength=n+1);en=np.bincount(l[edge&near],minlength=n+1)
    pav=((wd<=1.75)&(ar>3)&(en>ec*.22))[l]&(m==2);print('pavement m2',pav.sum()/25,'road m2',(m==2).sum()/25)
    f=lambda q:Image.fromarray(q.astype('u1')*255).resize((W*4,H*4),Image.BILINEAR)
    m[pav]=7;i=nd.distance_transform_edt(m==0,return_distances=False,return_indices=True);m=m[tuple(i)] # the lines themselves go to their neighbours
    cad=np.asarray(Image.fromarray(m).resize((W*2,H*2),Image.NEAREST));fine=np.stack([np.asarray(f(m==k))>127 for k in(2,3,4,5,6,7)]);np.savez(TMP,cad=cad,fine=np.packbits(fine),rgb=rgb)
Q=np.load(TMP);cad,rgb=Q['cad'],Q['rgb'];road,house,rail,water,wood,pave=np.unpackbits(Q['fine']).reshape(6,H*4,W*4).astype(bool)
T,D=dem('d_'),dem('s_');tall=D-T
# ---------- paved or green, where the map is white
im=rgb.reshape(H*2,2,W*2,2,3).astype('f4').mean((1,3));g1=np.stack([nd.gaussian_filter(im[...,k],1) for k in range(3)],-1);L=g1.mean(-1);r,g,b=(g1[...,k] for k in range(3));veg=(g-np.maximum(r,b*1.02))/(L+8);sat=(g1.max(-1)-g1.min(-1))/(g1.max(-1)+1)
hard=(veg<.035)&(sat<.24)&(L>62);dark=(L<=62)&(veg<-.01)&(tall<.6);free=cad==1
hard|=dark&(nd.uniform_filter((hard|(cad==2)|(cad==3)|(cad==7)).astype('f4'),21)>.45)
hard=nd.binary_closing(hard,iterations=3)&free
warm=(r-b)/(L+8)
hard&=warm<.15;yard=clean(hard|~free&np.isin(cad,(2,3,7)),60,90,1.8)&free;yard=nd.binary_opening(yard,iterations=2)
l,n=nd.label(yard);ar=np.bincount(l.ravel(),minlength=n+1);per=np.bincount(l[yard&~nd.binary_erosion(yard)],minlength=n+1);touch=np.bincount(l[yard&nd.binary_dilation(np.isin(cad,(2,3,7)),iterations=3)],minlength=n+1);keep=(ar>70)&(touch>4)&((per*per/np.maximum(ar,1)<260)|(touch>per*.09));keep[0]=False;yard=keep[l] # scraps of dry meadow are ragged and lie on their own
print('yards m2',yard.sum()/4)
# the island of the bus station is paved too
gz,gx=np.mgrid[0:H*2,0:W*2]/2.;yard|=(((gx+X0+1374.7)/7)**2+((gz+Z0-2181.7)/21)**2<1)&free
# under a bridge the ground is the river, not the road
wt=cad==5;l,n=nd.label(wt);a=np.bincount(l.ravel());a[0]=0;wide_=(a>14000)[l];pad=lambda m,i:nd.binary_closing(np.pad(m,40),iterations=i)[40:-40,40:-40]
join=(pad(wt,11)|pad(wide_,17)|(np.hypot(gx+X0+2284,gz+Z0-2320)<17)&pad(wt,32))&(np.isin(cad,(2,7))|wt);over=nd.binary_dilation(join&~wt,iterations=1);o4=big(over);road&=~o4;pave&=~o4;water|=o4
# private drives the cadastral map leaves out: along the line of swissTLM3D (town.json of the last run)
if os.path.exists(OUT+'/town.json'):
    m=np.zeros(road.shape,'u1')
    for q in json.load(open(OUT+'/town.json'))['roads']:
        P=(np.array(q['p']).reshape(-1,3)[:,:2]-[X0,Z0])*4
        for a,b in zip(P[:-1],P[1:]):
            j,i=((a+b)/2).astype(int)[::-1]
            if q['c']<12 and 0<=j<H*4 and 0<=i<W*4 and not road[j,i] and not water[j,i]: cv2.line(m,tuple(int(v) for v in a.round()),tuple(int(v) for v in b.round()),1,int(q['w']*4))
    m=(m>0)&~house&~water&~pave;print('drives m2',(m&~road).sum()/16);road|=m
# the ballast as laid in the game
R=json.load(open(OUT+'/rail.json'));m=np.zeros(rail.shape,'u1');cv2.polylines(m,[np.c_[(np.array(R['x'][:R['line']+3])-X0)*4,(np.array(R['z'][:R['line']+3])-Z0)*4].round().astype('i4')],False,1,25);rail|=(m>0)&~road&~pave
# ---------- outlines as distances
yard4=big(yard);hs=yard4|road|pave|house;pv=pave|road
def sdf(m,s=1.6,c=4.):
    m=(cv2.GaussianBlur(m.astype('f4'),(0,0),s)>.5).astype('u1');d=(cv2.distanceTransform(m,cv2.DIST_L2,5)-cv2.distanceTransform(1-m,cv2.DIST_L2,5))/4;d=np.clip(d,-c,c).reshape(H,4,W,4)[:,1:3,:,1:3].mean((1,3));return np.clip(np.round(128+d*127/c),1,255).astype('u1')
A=np.stack([sdf(road),sdf(pv),sdf(hs)],-1);B=np.stack([sdf(water),sdf(rail,2.5),sdf(nd.binary_opening(wood,iterations=4),6)],-1)
B=np.round(B.reshape(H//2,2,W//2,2,3).mean((1,3))).astype('u1') # 2 m will do for these
for n,a in(('a',A),('b',B)): Image.fromarray(a).save(f'{OUT}/valley_{n}.webp',lossless=True,quality=100,method=6,exact=True)
# ---------- colour of the meadows: only what is grass and lies in the sun
ok=free&~yard&(veg>.05)&(tall<.7)&(L>70);ok=nd.binary_erosion(ok,iterations=2).astype('f4');C=np.zeros((H//4,W//4,3));w=1e-6
for s,k in((6,1.),(20,.02),(50,.0004)):
    o=nd.gaussian_filter(ok,s);w=w+o*k;C+=np.stack([nd.gaussian_filter(im[...,q]*ok,s)[4::8,4::8] for q in range(3)],-1)*k
C/=w[4::8,4::8,None]+0;Image.fromarray(np.clip(C,0,255).astype('u1')).save(OUT+'/valley_c.webp',quality=88,method=6)
# ---------- heights every 2 m
Hs=nd.gaussian_filter(T,1.0);rm=np.isin(cad,(2,7)).astype('f4');q=nd.gaussian_filter(rm,3);Hr=nd.gaussian_filter(T*rm,3)/np.maximum(q,1e-4);k=np.clip(q*2-.5,0,1)*(np.abs(Hr-T)<.5);k=nd.gaussian_filter(k,1);Hs=Hs*(1-k)+np.where(q>.05,Hr,T)*k
G=nd.map_coordinates(Hs,np.mgrid[0:H//2,0:W//2]*4.-.5,order=1,mode='nearest');zz,xx=np.mgrid[0:H//2,0:W//2]*2.;zz+=Z0;xx+=X0
R=json.load(open(OUT+'/rail.json'));town=json.load(open(OUT+'/town.json'));rx,rz,ry=(np.array(R[k]) for k in'xzy');tr=cKDTree(np.c_[rx,rz]);d,i=tr.query(np.c_[xx.ravel(),zz.ravel()],distance_upper_bound=60);i=np.minimum(i,len(rx)-1);d=d.reshape(xx.shape);s=i.reshape(xx.shape)
a,b=np.maximum(np.arange(len(rx))-2,0),np.minimum(np.arange(len(rx))+2,len(rx)-1);nx,nz=-(rz[b]-rz[a]),rx[b]-rx[a];l=np.hypot(nx,nz);nx/=l;nz/=l
o=(xx-rx[s])*nx[s]+(zz-rz[s])*nz[s];ok=np.isfinite(d)&(s>0)&(s<len(rx)-1);y=ry[s]-.03
ok0,o0,y0=ok,o,y
lo=np.where((s>2500)&(s<2700),-7,-3.1);hi=np.where((s>34)&(s<262),6.8,3.1);bed=ok&(o>=lo)&(o<=hi)&(s<R['line']+6);G=np.where(bed,np.minimum(y-.08,np.maximum(G,y-np.where(np.abs(o)<2.6,.12,.45))),G)
for e in(-1,1): # and the slope beside it begins behind the ballast
    q=np.where(e<0,-lo,hi);m=ok&(s<R['line']+6)&(o*e>q)&(o*e<q+1.6);G[m]=np.minimum(G[m],(y+.15+(o*e-q)*.8)[m])
# a wall beside a road stands behind its edge, or the 2 m grid would lean it out over the asphalt: the ground a metre and a half inside sets the level
rin=nd.binary_erosion(road,iterations=4);q=np.where(rin[::4,::4],nd.map_coordinates(Hs,np.mgrid[0:H,0:W]*2.,order=1,mode='nearest'),1e5).astype('f4');lv=nd.minimum_filter(q,footprint=np.hypot(*np.mgrid[-2:3,-2:3])<2.3)[::2,::2];m=~rin[::8,::8]&(G>lv+.35);SET=m;G[m]=lv[m]+.12;print('walls set back',int(m.sum()))
# Spillstattstrasse passes beneath: there the ground is the road
U=np.array([[-1611.6,2063.4,1030.5],[-1606.2,2067.1,1030.1],[-1601.7,2071.9,1029.5],[-1598.3,2076.9,1029],[-1594.9,2084.4,1028.2],[-1594,2088,1027.9],[-1594.3,2092.2,1027.5],[-1595.6,2099.6,1026.7],[-1597,2104.7,1026.1],[-1599.6,2111.5,1025.4]])
def along(P,x,z):
    best=np.full(x.shape,1e9);yy=np.zeros(x.shape);at=np.zeros(x.shape)
    for n in range(len(P)-1):
        p,q=P[n],P[n+1];dx,dz=q[0]-p[0],q[1]-p[1];t=np.clip(((x-p[0])*dx+(z-p[1])*dz)/(dx*dx+dz*dz+1e-9),0,1);e=np.hypot(x-p[0]-dx*t,z-p[1]-dz*t);m=e<best;best[m]=e[m];yy[m]=(p[2]+(q[2]-p[2])*t)[m];at[m]=(n+t)[m]
    return best,yy,at
for q in town['roads']: # no slope on a street: level across, where the survey's line cuts into a bank
    P=np.array(q['p']).reshape(-1,3)
    if q['c']>11: continue
    for k in range(0,len(P)-1,8):
        p=P[k:k+9];w=(xx>p[:,0].min()-4)&(xx<p[:,0].max()+4)&(zz>p[:,1].min()-4)&(zz<p[:,1].max()+4)
        if w.any(): e,yy_,_=along(p,xx[w],zz[w]);v=G[w];G[w]=np.where(e<q['w']/2+.3,np.minimum(v,yy_+.10),v)
w=(abs(xx+1600)<30)&(abs(zz-2088)<36);e,uy,_=along(U,xx[w],zz[w]);v=G[w];z=(s[w]>2540)&(s[w]<2606)&ok[w];v=np.where(z&((e<4.6)|(e<6.6)&(abs(o[w]+2)<5.5)),uy-.02,v);v=np.where(~z&(e<4.2),uy-.02,v);G[w]=v
# below the platforms, which are models of their own
for a,b,p,q in((1322,1470,1.2,8.2),(2596,2640,1.2,6),(2640,2731,1.2,18.4),(2598,2692,-12.6,-5),(2692,2729,-10.8,-1.2)):
    m=ok&(s>a)&(s<b)&(o>=p)&(o<=q);G[m]=np.minimum(G[m],ry[s[m]]+.25)
wb=np.array(town['wab']).reshape(-1,3);ww=(xx>wb[:,0].min()-6)&(xx<wb[:,0].max()+6)&(zz>wb[:,1].min()-6)&(zz<wb[:,1].max()+6);e,wy,at=along(wb,xx[ww],zz[ww]);v=G[ww];ba,bb=town['bridge'];z=(e<2.9)&((at<ba-1)|(at>bb+1));G[ww]=np.where(z,np.minimum(v,wy-.10),v)
# ---------- the river and its brooks: a line down the middle with width and level of the water. The survey saw the water's face: the bed goes below it
import scipy.sparse as sp;from scipy.sparse.csgraph import dijkstra
m1=join[::2,::2];RV=[];Hw=nd.gaussian_filter(T,1.5)[::2,::2];mouth=[]
l,n=nd.label(m1,np.ones((3,3)));todo=[l==k for k in range(1,n+1) if (l==k).sum()>=150]
while todo:
    m2=todo.pop(0);q=np.argwhere(m2);ix=np.full(m1.shape,-1);ix[q[:,0],q[:,1]]=np.arange(len(q));I,J_,w=[],[],[]
    for dy,dx in((0,1),(1,0),(1,1),(1,-1)):
        a=np.pad(ix,1,constant_values=-1);b=a[1+dy:a.shape[0]-1+dy or None,1+dx:a.shape[1]-1+dx or None][:ix.shape[0],:ix.shape[1]];z=(ix>=0)&(b>=0);I.append(ix[z]);J_.append(b[z]);w.append(np.full(z.sum(),math.hypot(dx,dy)))
    M=sp.coo_matrix((np.concatenate(w),(np.concatenate(I),np.concatenate(J_))),(len(q),)*2).tocsr();h=Hw[q[:,0],q[:,1]];st=int(np.argmin(h+q[:,1]*(.01 if len(q)>9000 else 0)));d,pre=dijkstra(M,False,st,return_predecessors=True)
    fin=np.isfinite(d);t=int(np.argmax(np.where(fin,d,-1)));path=[]
    while t>=0 and t!=st: path.append(t);t=pre[t]
    if len(path)<30: continue
    dd,_=cKDTree(q[path]).query(q);body=nd.binary_dilation(nd.binary_opening(np.pad(m2,9),iterations=4),iterations=2)[9:-9,9:-9]&m2;mine=(dd<=30)&body[q[:,0],q[:,1]] if len(q)>5000 else dd<=5 # a brook that flows in is a line of its own
    rest=np.zeros(m1.shape,bool);o_=q[~mine];rest[o_[:,0],o_[:,1]]=True;l2,n2=nd.label(rest,np.ones((3,3)));todo+=[l2==u for u in range(1,n2+1) if (l2==u).sum()>=150];q=q[mine];h=h[mine];d=d[mine]
    s_=(d/4).astype(int);nb=s_.max()+1;c=np.bincount(s_,minlength=nb).astype(float)
    if nb<9 or np.ptp(h)<2: continue
    f=lambda v:np.bincount(s_,v,nb)/np.maximum(c,1);x=X0+f(q[:,1])+.5;z=Z0+f(q[:,0])+.5;hh=np.array([np.percentile(h[s_==i],25) if c[i] else np.nan for i in range(nb)]);ok=c>0;ii=np.arange(nb);x,z,hh=(np.interp(ii,ii[ok],v[ok]) for v in(x,z,hh))
    g=lambda v,s:nd.gaussian_filter1d(np.r_[2*v[0]-v[12:0:-1],v,2*v[-1]-v[-2:-14:-1]],s)[12:-12];x,z=g(x,2.),g(z,2.);wd=nd.gaussian_filter1d(nd.median_filter(c/4,7,mode='nearest'),2.5,mode='nearest');hh=np.maximum.accumulate(g(hh,1.5));P=np.stack([x,z,hh],1)
    if wd.mean()<.9: continue
    wd=np.maximum(wd,1.)*1.0;r=int(wd.max()/2+9);w=(xx>x.min()-r)&(xx<x.max()+r)&(zz>z.min()-r)&(zz<z.max()+r);e,yy,at=along(P,xx[w],zz[w]);hw=np.interp(at,ii,wd)/2;o=e-hw # metres outside the water
    v=G[w];deep=np.minimum(1.1,.25+hw*.12);big_=hw>1.2;bridge=np.isin(cad[::4,::4],(2,7))[w]&(o<0)
    v=np.where(o<.5,np.minimum(v,yy-deep*np.clip((.5-o)/2.2,.25,1)),v);v=np.where((o>=.5)&(o<4),np.maximum(v,yy+.22+np.minimum(o,2.5)*.10),v);G[w]=v
    RV.append([round(float(a),2) for t in zip(x,z,hh,wd) for a in t]);nb and print('water',round(x[0]),round(z[0]),'->',round(x[-1]),round(z[-1]),'m',nb*4,'wide',round(wd.mean(),1),'falls',round(float(np.ptp(hh)),1))
# two pieces of the river that a bridge separates: one line
RV.sort(key=lambda r:-len(r)*np.mean(r[3::4]))
for i in range(1,len(RV)):
    if RV[i] and np.hypot(RV[i][0]-RV[0][-4],RV[i][1]-RV[0][-3])<34 and np.mean(RV[i][3::4])>6: RV[0]+=RV[i];RV[i]=None
RV=[r for r in RV if r];json.dump(dict(rivers=RV),open(RAW+'/rivers.json','w'))
# the lane behind the platforms of Grindelwald runs level with them
k=np.clip((20+o0)/6,0,1)*np.clip((s-2590)/8,0,1)*np.clip((2745-s)/14,0,1)*np.clip((-o0-4)/2,0,1);m=ok0&(k>0)&(G-ry[s]<1.2)&~np.isclose(G,ry[s]+.25);G[m]-=(k*np.clip(G-ry[s]-.36,0,.3))[m]
# ---------- walls. Points either side of one are moved onto its line, so that it stands upright and runs smoothly instead of in steps of 2 m
Ts=nd.gaussian_filter(T,.8);disk=np.hypot(*np.mgrid[-3:4,-3:4])<3.3;mx=nd.maximum_filter(Ts,footprint=disk);mn=nd.minimum_filter(Ts,footprint=disk);gz_,gx_=np.gradient(Ts,.5);steep=nd.maximum_filter(np.hypot(gx_,gz_),3)
near=lambda m,r:cv2.distanceTransform((~m).astype('u1'),cv2.DIST_L2,5)*.5<r
small=lambda m:m[1::2,1::2]
zone=(steep>1.15)&(mx-mn>1.15)&near(small(road|pave|rail)|yard,3.5)&~near(small(water),3.2);l,n=nd.label(nd.binary_dilation(zone,iterations=2));ar=np.bincount(l.ravel());ar[0]=0;zone&=(ar>120)[l]
hi=Ts>nd.gaussian_filter((mx+mn)/2,2);hi=nd.gaussian_filter(hi.astype('f4'),1.6)>.5;D=(cv2.distanceTransform(hi.astype('u1'),cv2.DIST_L2,5)-cv2.distanceTransform((~hi).astype('u1'),cv2.DIST_L2,5))*.5;D=nd.gaussian_filter(D,1.5);dz_,dx_=np.gradient(D,.5);l=np.hypot(dx_,dz_)+1e-6;dx_/=l;dz_/=l
P=lambda F,x,z:nd.map_coordinates(F,[(z-Z0)*2-.5,(x-X0)*2-.5],order=1,mode='nearest')
dv=P(D,xx,zz);ux=P(dx_,xx,zz);uz=P(dz_,xx,zz);l=np.hypot(ux,uz)+1e-6;ux/=l;uz/=l;lx,lz=xx-ux*dv,zz-uz*dv;zf=nd.gaussian_filter(zone.astype('f4'),1)
free_=(P(zf,lx,lz)>.35)&(np.abs(dv)<5)&~(ok0&(np.abs((lx-rx[s])*nx[s]+(lz-rz[s])*nz[s])<np.where((s>1896)&(s<1916),6,1.6)))&~((abs(xx+1600)<34)&(abs(zz-2088)<40))&~((abs(xx+1580)<24)&(abs(zz-1960)<24)) # not at the underpass, nor under the big house by the brook
need=np.full((H*2,W*2),-9.,'f4');deep_=need.copy() # and beside a street it stands at the edge: metres that a point lies inside one
for w_ in sorted({q['w'] for q in town['roads'] if q['c']<12}):
    c=np.zeros((H*2,W*2),'u1')
    for q in town['roads']:
        if q['c']<12 and q['w']==w_: cv2.polylines(c,[((np.array(q['p']).reshape(-1,3)[:,:2]-[X0,Z0])*2).round().astype('i4')],False,1,1)
    c=cv2.distanceTransform(1-c,cv2.DIST_L2,5)*.5;need=np.maximum(need,w_/2+.4-c);deep_=np.maximum(deep_,1.0-c)
sh=np.clip(P(need,lx,lz),0,2.6)*np.where(P(need,lx-ux*.6,lz-uz*.6)>P(need,lx+ux*.6,lz+uz*.6),1,-1)
free_&=P(deep_,lx,lz)<0 # but never across it
free_&=np.abs(dv-sh)<2.7;M=np.zeros(G.shape,bool);h_=dv>sh
for a,b in(((slice(None),slice(None,-1)),(slice(None),slice(1,None))),((slice(None,-1),slice(None)),(slice(1,None),slice(None))),((slice(None,-1),slice(1,None)),(slice(1,None),slice(None,-1)))):
    c=(h_[a]!=h_[b])&free_[a]&free_[b];M[a]|=c;M[b]|=c
sg=np.where(h_,1,-1);q=sh+sg*.10;px,pz=lx+ux*q,lz+uz*q;q=np.where(h_,np.maximum(sh,0)+1.2,np.minimum(sh,0)-1.2);level=P(Ts,lx+ux*q,lz+uz*q);low=M&~h_;G=np.where(M&h_,level,G);G[low]=np.minimum(G[low],level[low])
m=nd.binary_dilation(M,iterations=2)&~M&h_&SET&(P(need,xx,zz)<0);G[m]=np.maximum(G[m],P(Ts,xx,zz)[m]) # what was set back stands again behind its wall
m=ok0&(s<R['line']+6)&(np.abs(np.where(M,(px-rx[s])*nx[s]+(pz-rz[s])*nz[s],o0))<3.1);G[m]=np.minimum(G[m],y0[m]-.08)
off=np.stack([np.where(M,px-xx,0),np.where(M,pz-zz,0),0*xx],-1);a_=np.where(M,np.round((np.arctan2(-uz,-ux)/2/np.pi%1)*250)+1,0);print('wall points',int(M.sum()),'moved at most',np.abs(off).max().round(2));q=np.clip(np.round(128+off*42),1,255);q[...,2]=a_;Image.fromarray(q.astype('u1')).save(OUT+'/valley_d.webp',lossless=True,quality=100,method=6,exact=True)
u=np.round(G*32).astype(np.int64);d=u.copy();d[:,1:]-=u[:,:-1];e=d.copy();e[1:]-=d[:-1];z=np.where(e>=0,2*e,-2*e-1)&0xffff;z[0,0]=u[0,0];a=np.zeros(u.shape+(3,),'u1');a[...,0]=z>>8;a[...,1]=z&255;Image.fromarray(a).save(OUT+'/valley_h.png',optimize=True)
np.savez(RAW+'/ground2.npz',yard=yard,G=G,off=np.round(off[...,:2],3))
print({f:os.path.getsize(f'{OUT}/{f}')//1000 for f in os.listdir(OUT) if f.startswith('valley')})
