"""Meadow beside the rides: over-exposed gravel and bare strips next to the road on the aerial photo become grass of the surrounding colour.
usage: verge.py RAW web/data [preview.jpg]   (rewrites c*_*.webp from the original photos)"""
import sys,json,numpy as np
from PIL import Image
from scipy import ndimage as nd
RAW,OUT=sys.argv[1:3]; w,h=4096,6144
A=np.zeros((h,w,3),'f4')
for x in range(4):
    for y in range(6): A[y*1024:y*1024+1024,x*1024:x*1024+1024]=np.asarray(Image.open(f"{RAW}/img/1000_{(2645+x)*1000}_{(1168-y)*1000}.jpg").convert('RGB'),'f4')/255
L=A**2.2; r,g,b=L[...,0],L[...,1],L[...,2]; ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
Y,X=np.mgrid[0:h,0:w].astype('f4'); mx,my=(X+.5)*1000/1024/2.5,(Y+.5)*1000/1024/2.5; at=lambda q:nd.map_coordinates(q,[my,mx],order=1,mode='nearest')
mask=np.asarray(Image.open(OUT+'/mask.png'),'f4'); J=json.load(open(OUT+'/world.json'))
ride=np.ones(mask.shape[:2],bool)
for n in('cart','bike'):
    P=J['routes'][n]; px,pz=np.array(P['x']),np.array(P['z'])
    for q in np.linspace(0,1,8,endpoint=False):
        i=np.round((pz[:-1]*(1-q)+pz[1:]*q+3000)/2.5).astype(int); j=np.round((px[:-1]*(1-q)+px[1:]*q+2000)/2.5).astype(int); ok=(i>=0)&(i<2401)&(j>=0)&(j<1601); ride[i[ok],j[ok]]=0
d=at((nd.distance_transform_edt(ride)*2.5).astype('f4')); od=at(mask[...,1])/16
lum=.3*r+.59*g+.11*b; green=ss(-.004,.022,g-np.maximum(r*.96,b*1.12))
k=(1-green)*ss(.05,.09,lum)*(1-ss(34,48,d))*ss(1.6,2.6,np.where(d<14,99,od))
# the village centre: everything between the paved squares is lawn, however bright the photo
wx,wz=X*1000/1024-2000,Y*1000/1024-3000; vb=(wx>-1040)&(wx<-690)&(wz>2060)&(wz<2270); k=np.where(vb,(1-green)*ss(.05,.09,lum)*ss(.9,1.9,np.minimum(od,99)),k)
# leave the real squares alone: the stations, and the cliff
for x,z,R in((89,-1838,60),(41,-1886,130),(875,-1612,45)): wx,wz=X*1000/1024-2000,Y*1000/1024-3000; k*=ss(R*.8,R,np.hypot(wx-x,wz-z))
k=nd.gaussian_filter(nd.maximum_filter(k,3),.8)
wt=green*ss(.02,.05,lum)+1e-5; B=np.stack([nd.gaussian_filter(L[...,c]*wt,14) for c in range(3)],-1)/nd.gaussian_filter(wt,14)[...,None]
det=np.clip((lum/np.maximum(nd.gaussian_filter(lum,3),.01)),.6,1.5)**.7; G=B*det[...,None]
G[...,1]=np.maximum(G[...,1],np.maximum(G[...,0]*1.02,G[...,2]*1.3)); O=L*(1-k[...,None])+G*k[...,None]; O=(np.clip(O,0,1)**(1/2.2)*255+.5).astype('u1'); n=0
for x in range(4):
    for y in range(6):
        s=np.s_[y*1024:y*1024+1024,x*1024:x*1024+1024]
        if k[s].max()>.05: Image.fromarray(O[s]).save(f"{OUT}/c{x}_{y}.webp",quality=74,method=6); n+=1
print('tiles rewritten',n,'pixels',int((k>.5).sum()))
if len(sys.argv)>3:
    P=J['routes']['bike']; x,z=np.array(P['x'])[-1]*.0,0
    i=int((-1)*len(P['x'])*.16); cx,cy=int((P['x'][i]+2000)*1.024),int((P['z'][i]+3000)*1.024); s=np.s_[max(0,cy-250):cy+250,max(0,cx-300):cx+300]
    Image.fromarray(np.vstack([(A[s]*255).astype('u1'),O[s]])).save(sys.argv[3])
