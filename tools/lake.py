"""Bachalpsee: 1 km square x -2900..-1900, z -3350..-2350 next to the core. lake.py RAW web/data
RAW holds H.npy (swissALTI3D on the 2.5 m grid) and tile.jpg (SWISSIMAGE, 2048 px). Writes lake.png (heights, bed carved below the water), lakem.png (R distance to the trail x16, G signed distance to the shore x4 + 128), c_lake.webp, lake.json (outlines, trail)."""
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
# the trail: way points read off the aerial photo, then pulled onto the pale gravel between them
px=[(1503,1230),(1469,1137),(1423,1060),(1350,1008),(1295,992),(1265,955),(1248,900),(1220,870),(1150,825),(1105,785),(1050,732),(1025,670),(1020,615),(990,570),(950,560),(850,548)]
Q=np.array(px,float); seg=np.r_[0,np.cumsum(np.hypot(*np.diff(Q,axis=0).T))]; t=np.arange(0,seg[-1],6.); C=np.c_[np.interp(t,seg,Q[:,0]),np.interp(t,seg,Q[:,1])]
g=nd.gaussian_filter(P.min(2),1.5); d=np.gradient(C,axis=0); d/=np.linalg.norm(d,axis=1)[:,None]; nrm=np.c_[-d[:,1],d[:,0]]; of=np.arange(-14,15); val=np.array([nd.map_coordinates(g,[C[:,1]+nrm[:,1]*o,C[:,0]+nrm[:,0]*o],order=1) for o in of]).T-np.abs(of)*.5
best=of[val.argmax(1)].astype(float); best=nd.gaussian_filter1d(nd.median_filter(best,9),3); C+=nrm*best[:,None]
full=np.vstack([C,[(836,585),(829,618),(825,651)]])*K+[X0,Z0] # and down through the grass to the water's edge
seg=np.r_[0,np.cumsum(np.hypot(*np.diff(full,axis=0).T))]; t=np.arange(0,seg[-1],1.5); T=np.c_[np.interp(t,seg,full[:,0]),np.interp(t,seg,full[:,1])]; T=np.c_[nd.gaussian_filter1d(T[:,0],2.5,mode='nearest'),nd.gaussian_filter1d(T[:,1],2.5,mode='nearest')]
gx,gz=np.meshgrid(X0+np.arange(401)*S,Z0+np.arange(401)*S); trail=C*K+[X0,Z0]; east=np.array([(-2166,-2750),(-2100,-2742.5),(-2040,-2727.5),(-1950,-2697)]); pts=np.vstack([np.c_[np.interp(np.arange(0,len(q)-1,.05),range(len(q)),q[:,0]),np.interp(np.arange(0,len(q)-1,.05),range(len(q)),q[:,1])] for q in(trail,east)])
from scipy.spatial import cKDTree
dp=cKDTree(pts).query(np.c_[gx.ravel(),gz.ravel()])[0].reshape(gx.shape)
# the gravel path runs right along the water, at its level: the survey counts parts of it as lake
dry=W&(dp<3.2); W&=~dry; H=np.where(dp<3.2,np.maximum(H,np.where(H<2262,2258.4,2266.1)+.32),H); lakes=[(lv,m&W) for lv,m in lakes]
out=nd.distance_transform_edt(~W)*S; inn=nd.distance_transform_edt(W)*S; sd=np.where(W,-inn+S/2,out-S/2)
bed=H.copy()
for lv,m in lakes: d=inn[m]; bed[m]=lv-.10-np.minimum(9.,.02*d+.0035*d*d)
Image.fromarray(np.dstack([np.clip(dp*16,0,255),np.clip(128+sd*4,0,255),np.zeros_like(dp)]).astype('u1')).save(OUT+'/lakem.png',optimize=True)
def hpng(H,off,sc,name):
    u=np.round((H-off)*sc).astype(np.int64); d=u.copy();d[:,1:]-=u[:,:-1];e=d.copy();e[1:]-=d[:-1]; z=np.where(e>=0,2*e,-2*e-1)&0xffff;z[0,0]=u[0,0]; a=np.zeros(H.shape+(3,),np.uint8);a[...,0]=z>>8&255;a[...,1]=z&255;Image.fromarray(a).save(f"{OUT}/{name}.png",optimize=True); return dict(w=H.shape[1],h=H.shape[0],off=off,sc=sc)
meta=hpng(bed,2190,120,'lake')
# the photo shows deep blue water: under it goes the brown gravel of the bank, darker with depth
w=np.asarray(Image.fromarray(np.clip(128+sd*8,0,255).astype('u1')).resize((2050,2050),Image.BICUBIC)).astype(float)[1:2049,1:2049]; w=(w-128)/8; k=np.clip((1.5-w)/3,0,1)[...,None]; r=np.random.default_rng(1); n=nd.gaussian_filter(r.random((2048,2048)),2); n=(n-n.mean())/n.std()
bedc=np.array([104,96,78])*(1+.10*n[...,None])*np.clip(1+w/60,.45,1)[...,None]; im=Image.fromarray(np.clip(P*(1-k)+bedc*k,0,255).astype('u1')).resize((1024,1024),Image.LANCZOS); im.save(OUT+'/c_lake.webp',quality=82)
polys=[]
for lv,m in lakes:
    f=np.where(m,-1.,1.); q=max(measure.find_contours(nd.gaussian_filter(nd.distance_transform_edt(~m)*S,1),4.),key=len)[::2]; polys.append({'y':lv,'p':[[round(X0+b*S,1),round(Z0+a*S,1)] for a,b in q]})
json.dump({'h':meta,'x':X0,'z':Z0,'lakes':polys,'trail':[[round(a,2),round(b,2)] for a,b in T]},open(OUT+'/lake.json','w')); print(meta,[len(p['p']) for p in polys],'trail',round(seg[-1]),'m, end',T[-1],'area ha',[round(m.sum()*6.25/1e4,1) for _,m in lakes])
v=im.copy(); from PIL import ImageDraw; dd=ImageDraw.Draw(v); s=1024/1000; dd.line([((a-X0)*s,(b-Z0)*s) for a,b in T],fill=(255,0,0),width=2)
for p in polys: dd.line([((a-X0)*s,(b-Z0)*s) for a,b in p['p']],fill=(255,255,0))
v.save(RAW+'/check.jpg')

# the rock under the First View platform: 0.5 m survey, x 18.75.., z -1870.75.. (needs dtm05/2647_1167.tif next to RAW: see fetch_dem.py)
f=RAW+'/../raw/dtm05/2647_1167.tif'
if os.path.exists(f):
    import tifffile
    a=np.maximum(tifffile.imread(f)[258:292,37:70].astype(float),2150); L=json.load(open(OUT+'/lake.json')); L['knob']={'x':18.75,'z':-1870.75,'d':.5,'w':33,'h':34,'y':[int(round((v-2150)*100)) for v in a.ravel()]}; json.dump(L,open(OUT+'/lake.json','w'),separators=(',',':'))

# gravel (no grass) from the lake path to the stone shelter, on its forecourt and inside it
m=np.array(Image.open(OUT+'/lakem.png')); zz,xx=np.mgrid[0:m.shape[0],0:m.shape[1]]*S; xx=xx+X0; zz=zz+Z0; d=np.full(xx.shape,99.)
P=[(-2163.6,-2751.9),(-2161.6,-2750.4),(-2158,-2749),(-2153.6,-2748),(-2149.2,-2747.4),(-2143,-2746)]
for (a,b),(e,f) in zip(P,P[1:]):
    t=np.clip(((xx-a)*(e-a)+(zz-b)*(f-b))/((e-a)**2+(f-b)**2),0,1); d=np.minimum(d,np.hypot(xx-a-t*(e-a),zz-b-t*(f-b)))
d=np.minimum(d,np.maximum(np.hypot(xx+2149.4,zz+2754)-3.2,0)); m[...,0]=np.minimum(m[...,0],np.clip(d*16,0,255)).astype('u1'); Image.fromarray(m).save(OUT+'/lakem.png',optimize=True)
