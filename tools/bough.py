"""Whole spruce boughs, put together from the scanned twigs of Poly Haven's fir_tree_01 (CC0). bough.py TEXTURE_DIR OUT.webp
Atlas 1024x1024: two flat boughs seen from above (0..400, 400..800), a hanging curtain of branchlets (800..1024, upper 640) and a leader (800..1024, lower 384)."""
import sys,math,random
from PIL import Image,ImageEnhance,ImageFilter
import numpy as np
T,out=sys.argv[1:3]; im=Image.open(T+'/fir_tree_01_twig_diff_1k.png').convert('RGB'); im.putalpha(Image.open(T+'/fir_tree_01_twig_alpha_1k.png').convert('L').resize(im.size))
# twig pictures: box, foot
CUT={'a':((312,406,664,796),(494,792)),'c':((646,460,984,852),(808,849)),'d':((664,38,964,380),(828,376)),'b':((190,44,442,320),(313,317)),'e':((500,262,648,410),(554,407)),'f':((548,98,606,236),(573,233))}
TW={k:(im.crop(b),(f[0]-b[0],f[1]-b[1])) for k,(b,f) in CUT.items()}
def lay(cv,k,x,y,ang,size,lum,warm=0.):
    """twig k with its foot at x,y pointing along ang (0 = up, clockwise), size = height in pixels"""
    p,f=TW[k]; s=size/p.height; q=p.resize((max(2,int(p.width*s)),max(2,int(size))),Image.LANCZOS); a=np.asarray(q).astype('f').copy()
    a[...,:3]=a[...,:3]*lum*np.array([1+.30*warm,1+.16*warm,1-.10*warm]); q=Image.fromarray(np.clip(a,0,255).astype('u1'),'RGBA')
    R=int(math.hypot(*q.size))+2; big=Image.new('RGBA',(2*R,2*R)); big.paste(q,(int(R-f[0]*s),int(R-f[1]*s))); big=big.rotate(-math.degrees(ang),Image.BICUBIC); cv.alpha_composite(big,(max(0,int(x-R)),max(0,int(y-R))),(max(0,int(R-x)),max(0,int(R-y))))
def bough(w,h,seed):
    r=random.Random(seed); cv=Image.new('RGBA',(w,h)); L=h-16; todo=[]
    n=27
    for i in range(n):
        t=.03+.93*i/n
        for sd in(-1,1):
            tt=t+r.uniform(-.012,.012)+.015*sd; prof=min(1,.42+2.6*tt)*(1-tt)**.62; l=w*.55*prof*r.uniform(.80,1.12)+14; a=sd*(1.02-.35*tt+r.uniform(-.12,.12)); x=w/2+math.sin(tt*5+seed)*5; y=h-6-tt*L; m=max(1,int(l/34))
            for j in range(m,-1,-1):
                u=j/max(1,m); bend=a-sd*.38*u; px=x+math.sin(a-sd*.19*u)*l*u*.72; py=y-math.cos(a-sd*.19*u)*l*u*.72
                todo.append((r.random()*.55+.30*u+.15*tt,px,py,bend+r.uniform(-.22,.22),r.uniform(66,96)*(1-.30*tt),u))
    for j in range(15): t=j/15; todo.append((.5+.4*r.random(),w/2+r.uniform(-4,4),h-6-t*L*.93,r.uniform(-.25,.25),84*(1-.25*t),t))
    todo.sort(key=lambda q:q[0])
    for z,x,y,a,s,u in todo: lay(cv,r.choice('aaccdb'),x,y,a,s,.52+.62*z+.10*u,max(0,u-.55)*r.random()*1.5)
    return cv
def curtain(w,h,seed):
    r=random.Random(seed); cv=Image.new('RGBA',(w,h)); todo=[] # hangs from the top edge
    for i in range(30):
        x=w*(i+.5)/30+r.uniform(-5,5); l=h*r.uniform(.45,.97)*(1-.22*abs(x/w-.5)*2); m=int(l/38)
        for j in range(m): u=j/m; todo.append((r.random()*.7+.3*u,x+math.sin(u*2+i)*7,u*l*.90,math.pi+r.uniform(-.38,.38),r.uniform(58,86)*(1-.25*u),u))
    todo.sort(key=lambda q:q[0])
    for z,x,y,a,s,u in todo: lay(cv,r.choice('aacdb'),min(w-12,max(12,x)),y,a,s,.46+.62*z,max(0,u-.6)*r.random())
    return cv
def leader(w,h,seed):
    r=random.Random(seed); cv=Image.new('RGBA',(w,h)); todo=[]
    for i in range(22):
        t=i/22; l=(1-t)**.8*w*.42
        for sd in(-1,1): todo+=[(r.random(),w/2+sd*l*u*.8,h-6-t*h*.86-l*u*.45,sd*(1.0-.5*t)+r.uniform(-.2,.2),62*(1-.35*t),u) for u in(0,.5)]
        todo.append((r.random(),w/2,h-6-t*h*.80,r.uniform(-.1,.1),64,.5))
    todo.sort(key=lambda q:q[0])
    for z,x,y,a,s,u in todo: lay(cv,r.choice('acdb'),x,y,a,s,.62+.50*z)
    return cv
A=Image.new('RGBA',(1024,1024)); A.paste(bough(396,1020,2),(2,2)); A.paste(bough(396,1020,7),(402,2)); A.paste(curtain(220,634,4),(802,2)); A.paste(leader(220,380,5),(802,642))
a=np.asarray(A).astype('f'); m=a[...,3:]/255; c=a[...,:3]/255*m; col,w=c.copy(),m.copy() # colour bleeds under the cut edge, so mip levels do not go white
for k in(2,5,12,30,80):
    f=lambda z:np.asarray(Image.fromarray((np.clip(z,0,1)*255).astype('u1')).filter(ImageFilter.GaussianBlur(k))).astype('f')/255; bw=f(m[...,0]); bc=np.stack([f(c[...,i]) for i in range(3)],-1); q=np.clip(1-w,0,1)*(bw[...,None]>1e-3); col+=q*bc/np.maximum(bw[...,None],1e-3); w=np.minimum(1,w+q)
Image.fromarray(np.dstack([np.clip(col/np.maximum(w,1e-3),0,1)*255,a[...,3]]).astype('u1'),'RGBA').save(out,quality=68,alpha_quality=70,exact=True); print('cover',(a[2:1022,2:398,3]>80).mean(),(a[2:640,802:1022,3]>80).mean())
bg=Image.new('RGB',(1024,1024),(120,160,215)); bg.paste(A,(0,0),A); bg.save(out.replace('.webp','_view.jpg'))
