"""Bachalpsee: 1 km square x -2900..-1900, z -3350..-2350 next to the core. lake.py RAW web/data
RAW holds H.npy (swissALTI3D on the 2.5 m grid) and tile.jpg (SWISSIMAGE, 2048 px). Writes lake.png (heights, bed carved below the water), lakem.png (R distance to the edge of the gravel, 1.75 m at the edge, x16, G signed distance to the shore x4 + 128), c_lake.webp, lake.json (outlines, trail)."""
import os,sys,json
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from skimage import measure
RAW,OUT=sys.argv[1:3]; X0,Z0,S=-2900.,-3350.,2.5
H=np.load(RAW+'/H.npy').astype(float); ph=Image.open(RAW+'/tile.jpg').convert('RGB'); P=np.asarray(ph).astype(float); K=1000/2048
W=np.zeros(H.shape,bool); lakes=[]
F=4; big=nd.zoom(H,F,order=1,grid_mode=False); 
for lv in(2266.1,2258.4):
    lab,n=nd.label(np.abs(H-lv)<.12); k=np.bincount(lab.ravel())[1:].argmax()+1; m=nd.binary_fill_holes(nd.binary_closing(lab==k,iterations=1)); W|=m; lakes.append((lv,m))
# the gravel path as it is in the aerial photo: pale colourless ground; its middle line is found between rough way points, walked from First to the north-west
g=nd.gaussian_filter(P.min(2),.8); M=nd.binary_opening((g>118)&(nd.gaussian_filter(P[...,1]-P[...,2],.8)<16))
px=[(1866,1318),(1843,1310),(1758,1268),(1700,1246),(1653,1235),(1590,1238),(1528,1230),(1503,1212),(1469,1137),(1423,1060),(1350,1008),(1295,992),(1265,955),(1248,900),(1220,870),(1150,825),(1105,785),(1050,732),(1025,670),(1020,615),(990,570),(950,555),(850,545),(800,541)]
def along(q,st): e=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))]; t=np.arange(0,e[-1],st); return np.c_[np.interp(t,e,q[:,0]),np.interp(t,e,q[:,1])]
C=along(np.array(px,float),2.); of=np.arange(-16,16.1,.5)
for _ in range(3):
    d=np.gradient(nd.gaussian_filter1d(C,3,axis=0,mode='nearest'),axis=0); d/=np.linalg.norm(d,axis=1)[:,None]; nrm=np.c_[-d[:,1],d[:,0]]; v=np.array([nd.map_coordinates(M.astype(float),[C[:,1]+nrm[:,1]*o,C[:,0]+nrm[:,0]*o],order=1) for o in of]).T>.5; mv=np.zeros(len(C))
    for i,r in enumerate(v): # middle of the stretch of gravel nearest to the line
        lab,n=nd.label(r); c=[of[lab==k+1] for k in range(n)]; c=[k for k in c if 3<=np.ptp(k)<=13]; mv[i]=min((k.mean() for k in c),key=abs) if c else np.nan
    ok=~np.isnan(mv); mv=np.interp(np.arange(len(mv)),np.flatnonzero(ok),mv[ok]); C=along(C+nrm*nd.gaussian_filter1d(nd.median_filter(mv,9),3)[:,None],2.)
C=np.c_[nd.gaussian_filter1d(C[:,0],3,mode='nearest'),nd.gaussian_filter1d(C[:,1],3,mode='nearest')]; T=along(C,3.)*K+[X0,Z0]; trail=C*K+[X0,Z0]
print('gravel under the path',round(float(M[C[:,1].round().astype(int),C[:,0].round().astype(int)].mean()),3))
gx,gz=np.meshgrid(X0+np.arange(401)*S,Z0+np.arange(401)*S); pts=along(C,.5)*K+[X0,Z0]
from scipy.spatial import cKDTree
dc=cKDTree(pts).query(np.c_[gx.ravel(),gz.ravel()])[0].reshape(gx.shape)
# gravel within 16 m of that line, forecourt of the hut and the turning to the south included; at least 1.1 m to either side so that it never breaks. Edge = 1.75, as the shader has it
pyx=np.mgrid[0:2048,0:2048]; E=np.vstack([C[::-1],along(np.array([C[0],(1900,1328),(1950,1328),(2000,1337),(2047,1318)]),2.)]); near=cKDTree(E); y,x=np.nonzero(nd.binary_closing(M,iterations=2)); q=near.query(np.c_[x,y])[0]; lim=np.where(x>1400,45,16)/K; Gm=np.zeros(M.shape,bool); Gm[y[q<lim],x[q<lim]]=True
Gm|=near.query(np.c_[pyx[1].ravel(),pyx[0].ravel()])[0].reshape(M.shape)<1.3/K; lab,n=nd.label(Gm,np.ones((3,3))); Gm=lab==lab[int(C[50,1]),int(C[50,0])] # only what joins the path: no rocks
B=along((np.array([(-2161.4, -2747.5), (-2165.1, -2743.8), (-2168.9, -2738.9), (-2174.0, -2734.7), (-2181.0, -2732.4), (-2188.0, -2731.9), (-2195.0, -2730.7), (-2204, -2728.5), (-2214, -2726)])-[X0,Z0])/K,2.); Gm|=cKDTree(B).query(np.c_[pyx[1].ravel(),pyx[0].ravel()])[0].reshape(M.shape)<1.25/K # the turning to the south shore
Gm|=((pyx[1]*K+X0+2149.4)**2+(pyx[0]*K+Z0+2754)**2)<3.0**2; Gm|=((pyx[1]*K+X0+2174.6)**2/2.2**2+(pyx[0]*K+Z0+2746.)**2/3.2**2)<1 # floor of the hut, trodden ground at the old bench
dg=(nd.distance_transform_edt(~Gm)-nd.distance_transform_edt(Gm))*K; dg=nd.gaussian_filter(dg,1.2)
def edge(x,z,dc): # 1.75 at the edge, falling fast inside so that no grass grows on the gravel
    e=np.minimum(nd.map_coordinates(dg,[(z-Z0)/K-.5,(x-X0)/K-.5],order=1,mode='nearest'),dc-1.3); return np.clip(1.75+np.where(e>0,e,2.4*e),0,15.9)
dp=edge(gx,gz,dc); fx,fz=np.meshgrid(X0+np.arange(801)*S/2,Z0+np.arange(801)*S/2); df=edge(fx,fz,near.query(np.c_[((fx-X0)/K).ravel(),((fz-Z0)/K).ravel()])[0].reshape(fx.shape)*K)
# the gravel path runs right along the water, at its level: the survey counts parts of it as lake
dry=W&(dp<3.0); W&=~dry; H=np.where(dp<3.0,np.maximum(H,np.where(H<2262,2258.4,2266.1)+.32),H); lakes=[(lv,m&W) for lv,m in lakes]
out=nd.distance_transform_edt(~W)*S; inn=nd.distance_transform_edt(W)*S; sd=np.where(W,-inn+S/2,out-S/2)
bed=H.copy()
for lv,m in lakes: d=inn[m]; bed[m]=lv-.10-np.minimum(9.,.02*d+.0035*d*d)
sf=nd.map_coordinates(sd,np.mgrid[0:801,0:801]/2,order=1); Image.fromarray(np.dstack([np.clip(df*16,0,255),np.clip(128+sf*4,0,255),np.zeros_like(df)]).astype('u1')).save(OUT+'/lakem.png',optimize=True) # every 1.25 m
def hpng(H,off,sc,name):
    u=np.round((H-off)*sc).astype(np.int64); d=u.copy();d[:,1:]-=u[:,:-1];e=d.copy();e[1:]-=d[:-1]; z=np.where(e>=0,2*e,-2*e-1)&0xffff;z[0,0]=u[0,0]; a=np.zeros(H.shape+(3,),np.uint8);a[...,0]=z>>8&255;a[...,1]=z&255;Image.fromarray(a).save(f"{OUT}/{name}.png",optimize=True); return dict(w=H.shape[1],h=H.shape[0],off=off,sc=sc)
meta=hpng(bed,2190,120,'lake')
# the photo shows deep blue water: under it goes the brown gravel of the bank, darker with depth
w=np.asarray(Image.fromarray(np.clip(128+sd*8,0,255).astype('u1')).resize((2050,2050),Image.BICUBIC)).astype(float)[1:2049,1:2049]; w=(w-128)/8; k=np.clip((1.5-w)/3,0,1)[...,None]; r=np.random.default_rng(1); n=nd.gaussian_filter(r.random((2048,2048)),2); n=(n-n.mean())/n.std()
bedc=np.array([104,96,78])*(1+.10*n[...,None])*np.clip(1+w/60,.45,1)[...,None]; im=Image.fromarray(np.clip(P*(1-k)+bedc*k,0,255).astype('u1')); im.save(OUT+'/c_lake.webp',quality=76,method=6); im=im.resize((1024,1024),Image.LANCZOS)
polys=[]
for lv,m in lakes:
    f=np.where(m,-1.,1.); q=max(measure.find_contours(nd.gaussian_filter(nd.distance_transform_edt(~m)*S,1),4.),key=len)[::2]; polys.append({'y':lv,'p':[[round(X0+b*S,1),round(Z0+a*S,1)] for a,b in q]})
json.dump({'h':meta,'x':X0,'z':Z0,'lakes':polys,'trail':[[round(a,2),round(b,2)] for a,b in T]},open(OUT+'/lake.json','w')); print(meta,[len(p['p']) for p in polys],'trail',len(T)*3*K,'m, end',T[-1],'area ha',[round(m.sum()*6.25/1e4,1) for _,m in lakes])
v=im.copy(); from PIL import ImageDraw; dd=ImageDraw.Draw(v); s=1024/1000; dd.line([((a-X0)*s,(b-Z0)*s) for a,b in T],fill=(255,0,0),width=2)
for p in polys: dd.line([((a-X0)*s,(b-Z0)*s) for a,b in p['p']],fill=(255,255,0))
v.save(RAW+'/check.jpg')

# the rock under the First View platform: 0.5 m survey, x 18.75.., z -1870.75.. (needs dtm05/2647_1167.tif next to RAW: see fetch_dem.py)
f=RAW+'/../raw/dtm05/2647_1167.tif'
if os.path.exists(f):
    import tifffile
    a=np.maximum(tifffile.imread(f)[258:292,37:70].astype(float),2150); L=json.load(open(OUT+'/lake.json')); L['knob']={'x':18.75,'z':-1870.75,'d':.5,'w':33,'h':34,'y':[int(round((v-2150)*100)) for v in a.ravel()]}; json.dump(L,open(OUT+'/lake.json','w'),separators=(',',':'))
