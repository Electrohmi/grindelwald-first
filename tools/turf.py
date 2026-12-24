"""Clumps of meadow grass drawn as cut-out pictures for the middle distance (web/data/t_turf.webp, 4 clumps side by side).
R brightness, G how straw-like, B unused, A cover. Usage: turf.py OUT.webp"""
import sys,math,random
from PIL import Image,ImageDraw
import numpy as np
from scipy.ndimage import gaussian_filter
S=4;w,h=512,256;R=Image.new('L',(w*4*S//2,h*S//2),0);sz=(w*4*S//2,h*S//2);lum=Image.new('L',sz,120);dry=Image.new('L',sz,40);cov=Image.new('L',sz,0)
dl,dd,dc=[ImageDraw.Draw(i) for i in(lum,dry,cov)];W=sz[0]/4;H=sz[1]
for c in range(4):
    r=random.Random(c*7+3);n=250+c*20;B=[]
    for i in range(n):
        back=i/n;x=r.gauss(.5,.21) if r.random()<.55 else r.uniform(.07,.93);e=max(0,1-(abs(x-.5)*2.05)**2.2);B.append((x,(r.uniform(.30,.82)+.16*(r.random()**4))*(.16+.84*e),r.gauss(0,.16),r.uniform(.0040,.0078),r.uniform(95,200)*(.62+.38*back),r.random()**2.2,back))
    for x,t,le,wd,l,q,back in B:
        P=[];K=9
        for k in range(K+1):
            u=k/K;X=(x+le*u**1.9*t)*W;Y=H*(1-t*u*(1-.10*abs(le)*u))+1;P.append((X,Y,max(.35,wd*W*(1-u**2.4)*.5)))
        for k in range(K):
            (a,b,s),(a2,b2,s2)=P[k],P[k+1];g=(k+.5)/K;poly=[(a-s,b),(a+s,b),(a2+s2,b2),(a2-s2,b2)]
            # keep every clump inside its own quarter
            poly=[(min(W-3,max(3,X))+c*W,Y) for X,Y in poly];dl.polygon(poly,fill=int(min(255,l*(.55+.5*g))));dd.polygon(poly,fill=int(190*q*(.3+.7*g)));dc.polygon(poly,fill=255)
        if r.random()<.035: # a loose flowering head
            X,Y,_=P[-1]
            for k in range(9):
                f=k/9;a=X+math.sin(k*2.4)*W*.010*(1.2-f)+c*W;b=Y+f*H*.10;dl.ellipse((a-3,b-6,a+3,b+6),fill=150);dd.ellipse((a-3,b-6,a+3,b+6),fill=200);dc.ellipse((a-3,b-6,a+3,b+6),fill=255)
A=np.asarray(cov.resize((w*4//2,h//2),Image.BOX)).astype(float)/255
def fill(im): # colour bleeds into the gaps, so smaller mip levels keep the colour of the blades
    a=np.asarray(im).astype(float);k=np.asarray(cov).astype(float)/255;o=np.zeros_like(a);wt=np.zeros_like(a)
    for rad,g in((0,1),(6,1e-2),(30,1e-4),(120,1e-6)):
        f=lambda z:gaussian_filter(z,rad,truncate=2.5) if rad else z
        o+=g*f(a*k);wt+=g*f(k)
    return Image.fromarray(np.clip(o/np.maximum(wt,1e-9),0,255).astype(np.uint8)).resize((w*4//2,h//2),Image.BOX)
L,D=fill(lum),fill(dry);im=Image.merge('RGBA',(L,D,Image.new('L',L.size,128),Image.fromarray((A*255).astype(np.uint8))));im.save(sys.argv[1],lossless=True,quality=100,method=6,exact=True)
print(im.size,'cover by height',[round(float(A[i:i+16].mean()),2) for i in range(0,A.shape[0],16)])
if len(sys.argv)>2: Image.composite(Image.merge('RGB',(L,L,D)),Image.new('RGB',L.size,(20,40,90)),im.split()[3]).save(sys.argv[2])
