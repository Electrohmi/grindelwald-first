"""Whole spruce boughs, put together from the scanned twigs of Poly Haven's fir_tree_01 (CC0). bough.py TEXTURE_DIR OUT.webp
Atlas 1024x1024, eight cells of 256 x 512: branchlets, seen from above and hanging, and a leader."""
import sys,math,random
from PIL import Image,ImageEnhance,ImageFilter
import numpy as np
from scipy import ndimage
T,out=sys.argv[1:3]; im=Image.open(T+'/fir_tree_01_twig_diff_1k.png').convert('RGB'); im.putalpha(Image.open(T+'/fir_tree_01_twig_alpha_1k.png').convert('L').resize(im.size))
# twig pictures: box, foot
CUT={'a':((312,406,664,796),(494,792)),'c':((646,460,984,852),(808,849)),'d':((664,38,964,380),(828,376)),'b':((190,44,442,320),(313,317)),'e':((500,262,648,410),(554,407)),'f':((548,98,606,236),(573,233))}
def alone(p): # only the twig itself, not the bits of its neighbours in the scan
    a=np.asarray(p).copy(); l,n=ndimage.label(ndimage.binary_dilation(a[...,3]>40,iterations=2)); a[l!=1+np.argmax(ndimage.sum(a[...,3]>40,l,range(1,n+1))),3]=0; return Image.fromarray(a,'RGBA')
TW={k:(alone(im.crop(b)),(f[0]-b[0],f[1]-b[1])) for k,(b,f) in CUT.items()}
def lay(cv,k,x,y,ang,size,lum,warm=0.):
    """twig k with its foot at x,y pointing along ang (0 = up, clockwise), size = height in pixels"""
    p,f=TW[k]; s=size/p.height; q=p.resize((max(2,int(p.width*s)),max(2,int(size))),Image.LANCZOS); a=np.asarray(q).astype('f').copy()
    a[...,:3]=a[...,:3]*lum*np.array([1+.30*warm,1+.16*warm,1-.10*warm]); q=Image.fromarray(np.clip(a,0,255).astype('u1'),'RGBA')
    R=int(math.hypot(*q.size))+2; big=Image.new('RGBA',(2*R,2*R)); big.paste(q,(int(R-f[0]*s),int(R-f[1]*s))); big=big.rotate(-math.degrees(ang),Image.BICUBIC); cv.alpha_composite(big,(max(0,int(x-R)),max(0,int(y-R))),(max(0,int(R-x)),max(0,int(R-y))))
def spray(w,h,seed,hang=False):
    """one branchlet with its side shoots, foot at the bottom: open and ragged, never a solid leaf"""
    r=random.Random(seed); cv=Image.new('RGBA',(w,h)); L=h-26; todo=[]; bow=r.uniform(-.10,.10)*w; n=11
    for i in range(n):
        t=.05+.86*i/n
        for sd in(-1,1):
            if r.random()<.10: continue
            tt=t+r.uniform(-.02,.02)+.03*(sd>0); prof=min(1,.45+2.4*tt)*(1-tt)**.7; l=w*(.40 if hang else .50)*prof*r.uniform(.62,1.15); a=sd*((.55 if hang else .95)-.30*tt+r.uniform(-.16,.16)); x=w/2+bow*tt*tt; y=h-8-tt*L; m=max(1,round(l/38))
            for j in range(m,-1,-1):
                u=j/m; todo.append((r.random()*.55+.35*u+.1*tt,x+math.sin(a)*l*u*.74,y-math.cos(a)*l*u*.74,a-sd*.34*u+r.uniform(-.2,.2),r.uniform(74,100)*(1-.22*tt),u))
    for j in range(8): t=j/8; todo.append((.4+.4*r.random(),w/2+bow*t*t,h-8-t*L*.88,r.uniform(-.2,.2),98*(1-.15*t),t))
    todo.sort(key=lambda q:q[0])
    for z,x,y,a,s,u in todo: lay(cv,r.choice('aaccdb'),x,y,a,s,.60+.55*z+.12*u,max(0,u-.5)*r.random()*1.5)
    return cv
def leader(w,h,seed):
    r=random.Random(seed); cv=Image.new('RGBA',(w,h)); todo=[]
    for i in range(20):
        t=i/20; l=(1-t)**.8*w*.44
        for sd in(-1,1): todo+=[(r.random(),w/2+sd*l*u*.8,h-6-t*h*.86-l*u*.45,sd*(1.0-.5*t)+r.uniform(-.2,.2),78*(1-.35*t),u) for u in(0,.5)]
        todo.append((r.random(),w/2,h-6-t*h*.80,r.uniform(-.1,.1),80,.5))
    todo.sort(key=lambda q:q[0])
    for z,x,y,a,s,u in todo: lay(cv,r.choice('acdb'),x,y,a,s,.62+.50*z)
    return cv
A=Image.new('RGBA',(1024,1024)) # eight cells of 256 x 512: five flat branchlets, two hanging ones, the leader
for i in range(8): A.paste(leader(252,508,5) if i==7 else spray(252,508,11+i*3,i in(5,6)),(i%4*256+2,i//4*512+2))
a=np.asarray(A).astype('f'); m=a[...,3:]/255; c=a[...,:3]/255*m; col,w=c.copy(),m.copy() # colour bleeds under the cut edge, so mip levels do not go white
for k in(2,5,12,30,80):
    f=lambda z:np.asarray(Image.fromarray((np.clip(z,0,1)*255).astype('u1')).filter(ImageFilter.GaussianBlur(k))).astype('f')/255; bw=f(m[...,0]); bc=np.stack([f(c[...,i]) for i in range(3)],-1); q=np.clip(1-w,0,1)*(bw[...,None]>1e-3); col+=q*bc/np.maximum(bw[...,None],1e-3); w=np.minimum(1,w+q)
Image.fromarray(np.dstack([np.clip(col/np.maximum(w,1e-3),0,1)*255,a[...,3]]).astype('u1'),'RGBA').save(out,quality=68,alpha_quality=70,exact=True); print('cover',(a[...,3]>80).mean())
bg=Image.new('RGB',(1024,1024),(120,160,215)); bg.paste(A,(0,0),A); bg.save(out.replace('.webp','_view.jpg'))
