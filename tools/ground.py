"""The floor of the valley, drawn instead of photographed: ground.py RAW web/data [draw]
draw: the maps are already read (RAW/ground.npz). The order: rail.py, ground.py, town.py, plan.py, parked.py.
What lies where comes from the official cadastral map (roads, pavements, houses, railway, water, forest: ch.kantone.cadastralwebmap-farbe), and only what that
map leaves open (is it paved or green?) and the colour of the meadows from the aerial photo (SWISSIMAGE). Heights: swissALTI3D 0.5 m, bridges: swissSURFACE3D.
Writes RAW/classes.npz (what lies where, as read), RAW/rivers.json (the water: middle, level, width) and valley_c.webp (colour of the meadows, 4 m). plan.py draws the plan from them."""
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
# ---------- colour of the meadows: only what is grass and lies in the sun
ok=free&~yard&(veg>.05)&(tall<.7)&(L>70);ok=nd.binary_erosion(ok,iterations=2).astype('f4');C=np.zeros((H//4,W//4,3));w=1e-6
for s,k in((6,1.),(20,.02),(50,.0004)):
    o=nd.gaussian_filter(ok,s);w=w+o*k;C+=np.stack([nd.gaussian_filter(im[...,q]*ok,s)[4::8,4::8] for q in range(3)],-1)*k
C/=w[4::8,4::8,None]+0;Image.fromarray(np.clip(C,0,255).astype('u1')).save(OUT+'/valley_c.webp',quality=88,method=6)
def along(P,x,z):
    best=np.full(x.shape,1e9);yy=np.zeros(x.shape);at=np.zeros(x.shape)
    for n in range(len(P)-1):
        p,q=P[n],P[n+1];dx,dz=q[0]-p[0],q[1]-p[1];t=np.clip(((x-p[0])*dx+(z-p[1])*dz)/(dx*dx+dz*dz+1e-9),0,1);e=np.hypot(x-p[0]-dx*t,z-p[1]-dz*t);m=e<best;best[m]=e[m];yy[m]=(p[2]+(q[2]-p[2])*t)[m];at[m]=(n+t)[m]
    return best,yy,at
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
    wd=np.maximum(wd,1.)
    RV.append([round(float(a),2) for t in zip(x,z,hh,wd) for a in t]);nb and print('water',round(x[0]),round(z[0]),'->',round(x[-1]),round(z[-1]),'m',nb*4,'wide',round(wd.mean(),1),'falls',round(float(np.ptp(hh)),1))
# two pieces of the river that a bridge separates: one line
RV.sort(key=lambda r:-len(r)*np.mean(r[3::4]))
for i in range(1,len(RV)):
    if RV[i] and np.hypot(RV[i][0]-RV[0][-4],RV[i][1]-RV[0][-3])<34 and np.mean(RV[i][3::4])>6: RV[0]+=RV[i];RV[i]=None
RV=[r for r in RV if r];json.dump(dict(rivers=RV),open(RAW+'/rivers.json','w'))
np.savez_compressed(RAW+'/classes.npz',yard=yard,road=road,pave=pave,rail=rail,water=water,wood=wood,house=house)
