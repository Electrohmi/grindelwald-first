"""The hero of the game, a traveller as a toy: every part is a distance field (game space: x left, y up, z forward, metres), so that forms melt into each other like clay."""
import numpy as np
SIZE=1.08 # the forms below are drawn a little small; tools/hiker.py enlarges the finished model by this, which puts the ankle joint at .075 m, where the gait wants it
from skimage.measure import marching_cubes
V=lambda *a:np.array(a,'f4')
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
def ell(p,c,r): q=(p-V(*c))/V(*r); k0=np.sqrt((q*q).sum(-1)); k1=np.sqrt(((q/V(*r))**2).sum(-1)); return k0*(k0-1)/np.maximum(k1,1e-6)
def cone(p,a,b,ra,rb):
    a,b=V(*a),V(*b); d=b-a; t=np.clip(((p-a)@d)/max(float(d@d),1e-9),0,1); return np.sqrt(((p-a-t[...,None]*d)**2).sum(-1))-(ra+(rb-ra)*t)
def rbox(p,c,h,r): q=np.abs(p-V(*c))-(V(*h)-r); return np.sqrt((np.maximum(q,0)**2).sum(-1))+np.minimum(q.max(-1),0)-r
def chain(p,pts,rs,k=.004):
    d=cone(p,pts[0],pts[1],rs[0],rs[1])
    for i in range(1,len(pts)-1): d=smin(d,cone(p,pts[i],pts[i+1],rs[i],rs[i+1]),k)
    return d
mir=lambda p:np.concatenate([np.abs(p[...,:1]),p[...,1:]],-1)
# ---- joints (left side; the right one mirrors)
SH=np.array([.148,1.030,-.004]); F=np.array([.60,-.80,0.]); F/=np.linalg.norm(F); EL=SH+F*.180; F2=np.array([.55,-.82,.16]); F2/=np.linalg.norm(F2); WR=EL+F2*.165
HIP=np.array([.074,.665,-.004]); KN=np.array([.080,.372,.012]); AN=np.array([.086,.0694,0.])
L_=np.array([0,0,1.]); L_-=F2*(L_@F2); L_/=np.linalg.norm(L_); PN=np.cross(F2,L_); PN*=np.sign(PN@np.array([-1,-.3,0])) # hand: along, towards the thumb, out of the palm
H=lambda f,l,n:WR+F2*f+L_*l+PN*n
FG={}
for n,l,s in(('index',.031,.97),('middle',.0105,1.04),('ring',-.0105,1.),('pinky',-.031,.86)): FG[n]=[H(.073,l,0),H(.073+.026*s,l*1.04,.003),H(.073+.045*s,l*1.06,.010),H(.073+.060*s,l*1.06,.019)]
FG['thumb']=[H(.020,.030,.006),H(.037,.051,.012),H(.051,.066,.016),H(.062,.077,.020)] # stands off, or its skin would hang on the forefinger
# ---- skin
def head(p):
    q=mir(p); d=ell(p,(0,1.350,-.010),(.194,.205,.190)); d=smin(d,ell(p,(0,1.258,.012),(.178,.138,.170)),.07)
    d=smin(d,ell(q,(.085,1.222,.085),(.074,.060,.075)),.05)                     # cheeks
    e=ell(q,(.198,1.266,-.018),(.024,.045,.035)); e=smax(e,-ell(q,(.227,1.268,-.008),(.018,.030,.021)),.010); d=smin(d,e,.012)
    d=smin(d,ell(p,(0,1.247,.186),(.019,.016,.017)),.014)
    d=smin(d,cone(p,(0,1.02,-.012),(0,1.18,-.008),.070,.066),.03)
    m=.0032*np.exp(-((q[...,0]-.041)/.009)**2-((p[...,1]-1.208)/.009)**2)*(p[...,2]>0) # corners of the smile
    return d+m
def hands(p):
    p=mir(p); T=lambda a:tuple(a)
    d=chain(p,[H(-.03,0,0),H(.012,0,0)],[.025,.025]); q=np.stack([(p-WR)@F2,(p-WR)@L_,(p-WR)@PN],-1).astype('f4')
    d=smin(d,rbox(q,(.044,0,.001),(.042,.045,.0195),.019),.018)
    for n in('index','middle','ring','pinky'):
        r=.0142 if n!='pinky' else .0128; d=smin(d,chain(p,FG[n],[r,r,r*.98,r*.93]),.0075)
    return smin(d,chain(p,FG['thumb'],[.0200,.0172,.0158,.0138]),.012)
# ---- jacket: down in quilted rings
puff=lambda x:np.sqrt(np.abs(np.sin(np.pi*x))+.02)
def prof(y,K): return np.interp(y,[k[0] for k in K],[k[1] for k in K]).astype('f4')
from scipy.interpolate import PchipInterpolator as PI
RX=PI([.60,.655,.70,.80,.92,1.01,1.06,1.10,1.14],[.168,.172,.172,.165,.162,.152,.120,.082,.060]); RZ=PI([.60,.655,.70,.80,.92,1.01,1.06,1.10,1.14],[.138,.143,.143,.140,.137,.122,.100,.078,.060])
def torso(p):
    x,y,z=p[...,0],p[...,1],p[...,2]; a=np.arctan2(x,z); rx,rz=RX(np.clip(y,.6,1.14)).astype('f4'),RZ(np.clip(y,.6,1.14)).astype('f4')
    k=(y-.690)/.071; pu=puff(k)*ss(.688,.70,y); seam=np.exp(-((k-np.round(k))/.16)**2)*(y>.70)
    off=.0135*(pu-.75)+.0022*seam*np.sin(a*31+3*np.sin(y*40+a*3)); hem=(y<.690)*(.0045*puff((y-.648)/.042)-.004); q=np.sqrt((x/rx)**2+(z/rz)**2)
    d=(q-1)*np.minimum(rx,rz)*.96-off*ss(1.11,1.05,y)-hem; return smax(smax(d,.648-y,.012),y-1.115,.02)
def collar(p):
    x,y,z=p[...,0],p[...,1],p[...,2]; r=np.sqrt((x/1.05)**2+(z+.006)**2); y0=1.122-.10*np.maximum(z,0)*.6
    d=np.sqrt(np.maximum(np.abs(y-y0)-.030,0)**2+(np.abs(r-.093-.10*(y-1.10))-.0)**2)-.0185-.003*(puff((y-y0+.045)/.045)-.7); return d
def sleeve(p):
    p=mir(p); d1=cone(p,SH,EL,.066,.054); d2=cone(p,EL,WR-F2*.008,.054,.043); t1=(p-SH)@F.astype('f4'); t2=(p-EL)@F2.astype('f4')
    t=np.where(d1<d2,t1,.180+t2); k=t/.058; b=(p-SH)[...,2]; pu=puff(k)*(t<.322); seam=np.exp(-((k-np.round(k))/.18)**2)*(t<.31)
    d=smin(d1,d2,.03)-.011*(pu-.72)-.0016*seam*np.sin(b*210+6*np.sin(t*50)); cu=(t>.322)*.0055; return d+cu
arms=sleeve
coat=lambda p:smin(torso(p),sleeve(p),.026)
jacket=lambda p:smin(smin(torso(p),sleeve(p),.026),collar(p),.012)
# ---- trousers
def legs(p):
    q=mir(p); d=smin(cone(q,HIP,KN,.080,.067),cone(q,KN,(AN[0],.150,-.002),.067,.064),.03); x,y,z=q[...,0],q[...,1],q[...,2]
    d=smin(d,ell(p,(0,.690,-.004),(.150,.090,.120)),.05); a=np.arctan2(q[...,0]-.08,z)
    f=lambda y0,w,n,s:np.exp(-((y-y0)/w)**2)*np.sin((y-y0)*n+s*np.sin(a*1.+.6)+.8*np.sin(a*2+s))
    d-=(.0030*f(.375,.050,130,2.6)*(.35+.65*np.sin(a*1.5+2)**2)+.0050*f(.170,.036,150,2.0)*(.5+.5*np.sin(a+1)**2)+.0024*f(.60,.05,95,3.2)*np.cos(a*.5)**2)
    d=smax(d,.128-y,.012); d=smax(d,-(cone(q,(AN[0],.05,0),(AN[0],.150,0),.052,.050)),.006)
    u=p.copy(); u[...,1]=np.maximum(y,.672); d=np.where(y>.630,smax(d,torso(u)+.005+.05*np.maximum(.655-y,0)*-6,.006),d) # the waist stays inside the hem
    return d
# ---- boots
def last(q,y0=0,g=0.): # outline of a foot seen from above
    x,z=q[...,0]-.090-.010*ss(0,.12,q[...,2]),q[...,2]-.034; w=.050+.012*ss(-.06,.07,z)+g; l=.128+g; return (np.power(np.abs(x/w)**2.5+np.abs(z/l)**2.6,1/2.5)-1)*.05
def sole(p): q=mir(p); y=q[...,1]; n=.004*(np.abs(((q[...,2]*42)%1)-.5)<.22)*(y<.016); return smax(last(q)+n,np.abs(y-.0165)-.0165,.010)
def boots(p):
    q=mir(p); d=smax(last(q,0,-.004),np.abs(q[...,1]-.045)-.045,.05); d=smin(d,ell(q,(.099,.044,.098),(.055,.046,.058)),.03)
    d=smin(d,cone(q,(.088,.06,-.012),(.087,.150,-.006),.056,.055),.045); d=smax(d,.020-q[...,1],.006); d=smax(d,q[...,1]-.158,.012); return d-.0035*np.exp(-((q[...,1]-.148)/.012)**2)
def laces(p):
    q=mir(p); d=np.full(q.shape[:-1],9.,'f4')
    for y,z in((.082,.0),(.100,.0),(.119,0),(.136,0)):
        g=ray(boots,(.089,y+.03,.25),(0,-.30,-1)) if y<.09 else ray(boots,(.088,y,.2),(0,0,-1)); w=.024
        for s in(1,-1): d=np.minimum(d,cone(q,(.088-w*s,y-.004,g[2]-.004),(.088+w*s,y+.008,g[2]-.003),.0042,.0042))
    return d
def ray(f,o,d,n=600,L=.4):
    d=np.array(d,'f8'); d/=np.linalg.norm(d); P=np.array(o)+np.linspace(0,L,n)[:,None]*d; v=f(P.astype('f4')); i=int(np.argmax(v<0)); return P[max(i,0)]
sock=lambda p:smax(np.abs(cone(mir(p),(.087,.10,-.005),(.087,.166,-.005),.054,.054))-.007,np.abs(p[...,1]-.160)-.016,.008)
# ---- face
def onhead(x,y,h=0.): g=ray(head,(x,y,.4),(0,0,-1)); return (x,y,g[2]+h)
EY=(.071,1.272); G=onhead(*EY)
_n=np.array([.30,.02,.95])
eyes=lambda p:ell(mir(p),(G[0],G[1],G[2]-.004),(.0225,.0345,.0125))
def glint(p):
    return np.minimum(*[ell(p,(s*G[0]+.0075,G[1]+.0125,G[2]+.0050),(.0068,.0080,.0052)) for s in(1,-1)])
def brows(p): B=[onhead(.050,1.3375,.002),onhead(.073,1.3425,.002),onhead(.096,1.329,.002)]; return chain(mir(p),B,[.0062,.0075,.0050])
def mouth(p): M=[onhead(x,1.2075-.0135*(1-(x/.038)**2),-.0004) for x in np.linspace(-.038,.038,13)]; return chain(p,M,list(.0030+.0016*(1-np.linspace(-1,1,13)**2)))
# ---- hair: thick locks from under the cap
def sph(th,y,h=0.): a=np.radians(th); d=(np.sin(a),0,np.cos(a)); g=ray(lambda P:ell(P,(0,1.350,-.010),(.194,.205,.190)) if y>1.3 else np.minimum(ell(P,(0,1.262,.012),(.178,.138,.170)),ell(P,(0,1.350,-.010),(.194,.205,.190))),(d[0]*.4,y,d[2]*.4),(-d[0],0,-d[2])); return np.array([g[0]+d[0]*h,y,g[2]+d[2]*h])
LK=[]
def lock(t0,y0,t1,y1,r=.026,h=.010,bend=0.): LK.append(([sph(t0+(t1-t0)*k+bend*np.sin(np.pi*k),y0+(y1-y0)*k,h*(1-.35*k)+(.010*np.sin(np.pi*k))) for k in(0,.35,.7,1)],[r,r*.98,r*.68,r*.14]))
for a in((-52,1.42,-60,1.310,.029),(-34,1.44,-47,1.338,.030),(-15,1.44,-32,1.350,.031),(3,1.44,-14,1.357,.031),(20,1.44,5,1.358,.028),(27,1.44,39,1.346,.030),(43,1.43,55,1.322,.029),(60,1.42,67,1.298,.026)): lock(*a)
for s in(1,-1):
    for a in((70,1.42,73,1.262,.024),(112,1.41,108,1.225,.026),(127,1.41,122,1.200,.029),(143,1.41,140,1.185,.030),(160,1.41,156,1.176,.030)): lock(s*a[0],a[1],s*a[2],a[3],a[4])
lock(178,1.41,177,1.170,.031)
def hair(p):
    d=np.full(p.shape[:-1],9.,'f4')
    for P,R in LK: d=smin(d,chain(p,P,R,.012),.0035)
    b=smax(ell(p,(0,1.345,-.018),(.203,.200,.196)),(p[...,2]+.030-.55*(p[...,1]-1.27)),.02); b=smax(b,1.215-p[...,1],.03); return smin(d,b,.01)
# ---- knitted cap
TL=np.radians(10)
def tilt(p): y,z=p[...,1]-1.418,p[...,2]; return p[...,0],y*np.cos(TL)-z*np.sin(TL)*1.,y*np.sin(TL)+z*np.cos(TL)
def cap(p):
    x,y,z=tilt(p); a=np.arctan2(x,z); r=np.sqrt((x/1.02)**2+(z+.010)**2); rib=np.abs(np.sin(a*26))**.7
    dome=ell(np.stack([x,y,z],-1),(0,.012,-.010),(.216,.186,.211))-.0035*rib*ss(.205,.06,y); dome=smax(dome,-y,.01)
    br=np.sqrt(np.maximum(np.abs(y-.018)-.026,0)**2+np.maximum(np.abs(r-.212)-.003,0)**2)-.0150-.0042*rib; br=smax(br,-(r-.190),.004); return smin(dome,br,.004)
PO=(0,1.418+.218,-.044)
def pom(p): q=p-V(*PO); r=np.sqrt((q*q).sum(-1)); u=q/np.maximum(r,1e-5)[...,None]; n=sum(np.abs(np.sin(u@V(*w)+f)) for w,f in(((19,7,3),0),((-5,17,11),1),((8,-9,19),2),((15,13,-9),3)))/4; return r-.054-.013*(n-.6)
# ---- rucksack
ZB=-.143
def pack(p):
    d=rbox(p,(0,.875,ZB-.070),(.135,.165,.078),.055); d-=.0025*np.sin(p[...,1]*70+2*np.sin(p[...,0]*25))*np.exp(-((p[...,1]-.90)/.10)**2)
    po=rbox(p,(0,.820,ZB-.150),(.094,.074,.030),.026); d=smin(d,po,.006); q=mir(p); d=smin(d,rbox(q,(.138,.790,ZB-.066),(.028,.066,.050),.024),.006); return d
def lid(p): q=np.stack([p[...,0],p[...,1]-1.040+.10*(p[...,2]-ZB),p[...,2]],-1); return smin(rbox(q,(0,.004,ZB-.076),(.146,.040,.090),.036),rbox(q,(0,-.035,ZB-.158),(.120,.045,.011),.010),.02)
def leather(p):
    q=mir(p); base=np.minimum(pack(p),lid(p)); s=smax(base-.0055,np.abs(q[...,0]-.062)-.0115,.003); s=smax(s,np.abs(p[...,1]-.915)-.120,.003); s=smax(s,p[...,2]-ZB+.10,.003)
    tab=smax(lid(p)-.0045,smax(np.abs(p[...,0])-.017,np.abs(p[...,1]-1.055)-.013,.006),.003); return np.minimum(s,smax(tab,p[...,2]-ZB+.12,.003))
def buckle(p): q=mir(p); return rbox(q,(.062,.925,ray(lambda P:np.minimum(pack(P),lid(P)),(.062,.925,-.5),(0,0,1))[2]-.004),(.0165,.013,.0075),.005)
def mat_(p):
    y,z=p[...,1]-.668,p[...,2]-(ZB-.070); r=np.sqrt(y*y+z*z); a=np.arctan2(y,z); g=((r/.0125+a/(2*np.pi))%1); e=.0045*(np.exp(-((g-.5)/.16)**2))*(r<.046); return smax(r-.050,np.abs(p[...,0])-.150+e,.010)
def matstrap(p): return smax(np.abs(np.sqrt((p[...,1]-.668)**2+(p[...,2]-(ZB-.070))**2)-.052)-.0045,np.abs(np.abs(p[...,0])-.082)-.010,.003)
bottle=lambda p:smin(cone(p,(-.150,.800,ZB-.066),(-.150,.905,ZB-.066),.031,.031),cone(p,(-.150,.92,ZB-.066),(-.150,.945,ZB-.066),.017,.017),.012)
btop=lambda p:smax(np.sqrt((p[...,0]+.150)**2+(p[...,2]-ZB+.066)**2)-.0205,np.abs(p[...,1]-.957)-.014,.006)
# webbing is a ribbon along a line of its own: laid over the highest quilts it meets, smooth, and the same all the way from the rucksack's top, over the shoulder, under the arm and back into its foot
from scipy.spatial import cKDTree
from scipy.ndimage import maximum_filter1d,gaussian_filter1d
def ribbon(ctrl,up,half,thick,n=420,body=None):
    """ctrl: [(origin, direction, field)] cast on to the body; half(t): half width"""
    C=[]
    for o,d,g in ctrl: C.append(o if d is None else ray(g,o,d,900,.5))
    C=np.array(C,'f8'); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))]; t=np.linspace(0,1,n); Q=PI(L/L[-1],C)(t); Q=gaussian_filter1d(Q,7,axis=0,mode='nearest')
    T=np.gradient(Q,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; N=np.array([up(q) for q in Q]); N-=T*(N*T).sum(1)[:,None]; N/=np.linalg.norm(N,axis=1)[:,None]; N=gaussian_filter1d(N,9,axis=0,mode='nearest'); N/=np.linalg.norm(N,axis=1)[:,None]
    W=np.cross(T,N); Qs=[Q+W*half(t)[:,None]*k for k in(-.8,0,.8)]; h=np.zeros(n); S_=np.linspace(-.02,.035,60) # how far out the cloth reaches under the ribbon
    for q in Qs:
        X=(q[:,None]+N[:,None]*S_[None,:,None]).reshape(-1,3).astype('f4'); v=(body or coat)(X).reshape(n,-1)<0; h=np.maximum(h,np.where(v.any(1),S_[v.shape[1]-1-np.argmax(v[:,::-1],1)],0))
    h=gaussian_filter1d(maximum_filter1d(np.clip(h,0,.03),15),12,mode='nearest'); Q=Q+N*(h+thick*.35)[:,None]; tr=cKDTree(Q); H_=half(t)
    def f(p,mirror):
        q=(mir(p) if mirror else p).reshape(-1,3); d,i=tr.query(q,distance_upper_bound=.045,workers=1); far=~np.isfinite(d); i=np.where(far,0,i); e=q-Q[i]; a,b,c_=[np.abs((e*M[i]).sum(1)) for M in(W,N,T)]
        k=np.maximum(np.stack([a-H_[i]+.004,b-thick+.004,c_-.004],1),0); o=np.sqrt((k*k).sum(1))-.004; o=np.maximum(o,np.maximum(a-H_[i],b-thick)); return np.where(far,.03,o).reshape(p.shape[:-1]).astype('f4')
    f.Q,f.N=Q,N; return f
def _strap():
    C=[((.078,.985,-.200),None,None),((.086,1.040,-.165),None,None)]
    for a,x in((142,.108),(120,.118),(95,.123),(70,.121),(48,.114),(28,.106)): d=np.array([0,np.sin(np.radians(a)),np.cos(np.radians(a))]); o=np.array([x,.985,-.005]); C.append((o+d*.4,-d,coat))
    for x,y in((.102,.955),(.103,.915),(.110,.875)): C.append(((x,y,.4),(0,0,-1),torso))
    for a,y in((56,.838),(78,.816),(100,.803),(122,.796)): d=np.array([np.sin(np.radians(a)),0,np.cos(np.radians(a))]); C.append((np.array([0,y,0])+d*.4,-d,torso))
    C+=[((.108,.790,-.150),None,None),((.095,.788,-.190),None,None)]
    up=lambda q:np.array([q[0]*(1.0 if q[1]<.93 else .25),max(0,q[1]-.985)*3.2,q[2]*1.15+.004])
    return ribbon(C,up,lambda t:.0235-.0120*ss(.60,.74,t),.0085)
_st=_strap(); straps=lambda p:_st(p,True)
def _chest():
    e=_st.Q[np.argmin(np.where(_st.Q[:,2]>0,np.abs(_st.Q[:,1]-.945),9))]; X=np.linspace(-e[0],e[0],9); return ribbon([((x,.945,.4),(0,0,-1),torso) for x in X],lambda q:np.array([q[0]*1.1,0,q[2]]),lambda t:.0085+0*t,.0055)
_ch=_chest(); chest=lambda p:_ch(p,False); _m=_ch.Q[len(_ch.Q)//2]
clip_=lambda p:rbox(p,(0,.945,_m[2]+.004),(.019,.0135,.0095),.005)
pad=lambda p:rbox(p,(0,.895,-.139),(.112,.145,.026),.022) # foam between back and rucksack, so that no daylight shows
zipp=lambda p:smax(np.minimum(np.abs(torso(p)+.001),np.abs(collar(p)+.003))-.0050,np.abs(p[...,0])-.0062+np.where(p[...,2]>0,0,9),.002)
# ---- a helmet for cart and scooter
def helmet(p):
    x,y,z=tilt(p); s=np.stack([x,y,z],-1).astype('f4'); o=ell(s,(0,.0,-.008),(.238,.222,.240)); d=smax(np.abs(o+.010)-.012,-(y+.012),.012); a=np.abs(x)
    for c,w in((0,.017),(.075,.016),(.145,.014)): d=smax(d,-smax(smax(np.abs(a-c-.02*np.abs(z)*(c>0))-w,.075-y,.012),np.abs(z+.02)-.15,.02),.012)
    return d
liner=lambda p:smax(ell(np.stack(tilt(p),-1).astype('f4'),(0,0,-.008),(.222,.206,.224)),-(tilt(p)[1]+.004),.01)
# its strap lies on the cheek like webbing: from under the rim, over the hair at the temple, in front of the ear and round under the chin
def _hstrap():
    def face(p): q=mir(p); d=smin(ell(p,(0,1.350,-.010),(.194,.205,.190)),ell(p,(0,1.258,.012),(.178,.138,.170)),.07); return smin(d,ell(q,(.085,1.222,.085),(.074,.060,.075)),.05) # the head without its neck
    on=lambda p:np.minimum(face(p),hair(p)); C=[]
    for a in(48,60,72,84,96,108,120,132,144,156,168,180,192): d=np.array([np.sin(np.radians(a)),np.cos(np.radians(a)),0]); C.append((np.array([0,1.262,.050-.014*ss(100,170,a)])+d*.4,-d,on if a<108 else face))
    return ribbon(C,lambda q:np.array([q[0],q[1]-1.262,0]),lambda t:.0085+0*t,.0050,body=on)
_hs=_hstrap(); hstrap=lambda p:_hs(p,True)
c=lambda h:tuple((((h>>s&255)/255+.055)/1.055)**2.4 if (h>>s&255)>10 else (h>>s&255)/255/12.92 for s in(16,8,0))
# name: field, box, step, colour, triangles, object, material
B=lambda *a:np.array(a,'f4').reshape(2,3)
PARTS={
 'head':(head,B(-.26,.99,-.24,.26,1.57,.24),.0032,0xf6cbb0,2600,'body','skin'),
 'hands':(hands,B(.27,.55,-.09,.52,.82,.15),.0022,0xf6cbb0,1000,'body','skin'),
 'eyes':(eyes,B(-.12,1.22,.10,.12,1.33,.22),.0014,0x1d1410,240,'body','eye'),
 'glint':(glint,B(-.10,1.26,.14,.11,1.31,.22),.0009,0xffffff,60,'body','glint'),
 'brows':(brows,B(-.13,1.30,.08,.13,1.37,.23),.0014,0x3a241a,160,'body','skin'),
 'mouth':(mouth,B(-.07,1.18,.10,.07,1.23,.23),.0009,0x9c4238,160,'body','skin'),
 'hair':(hair,B(-.25,1.13,-.26,.25,1.47,.25),.0028,0x3b261b,2600,'body','skin'),
 'jacket':(jacket,B(-.46,.63,-.18,.46,1.19,.20),.0030,0xc92a22,4200,'body','suit'),
 'legs':(legs,B(-.18,.11,-.15,.18,.80,.15),.0030,0x3b4250,1700,'body','suit'),
 'boots':(boots,B(-.18,.0,-.12,.18,.18,.19),.0024,0x9a6237,1300,'body','suit'),
 'sole':(sole,B(-.18,-.01,-.12,.18,.05,.19),.0024,0x2f2a28,700,'body','suit'),
 'laces':(laces,B(-.13,.06,.02,.13,.16,.16),.0014,0xe9b23c,420,'body','suit'),
 'zip':(zipp,B(-.02,.63,.05,.02,1.19,.18),.0014,0xf0d9b0,260,'body','suit'),
 'cap':(cap,B(-.27,1.33,-.27,.27,1.63,.27),.0026,0xe7a92f,3000,'cap','suit'),
 'pom':(pom,B(-.07,1.55,-.12,.07,1.72,.03),.0022,0xfff3dc,500,'cap','suit'),
 'pack':(pack,B(-.19,.68,-.36,.19,1.07,-.10),.0028,0x23706a,1500,'pack','pack'),
 'lid':(lid,B(-.17,.92,-.34,.17,1.11,-.10),.0028,0x1b5a56,700,'pack','pack'),
 'leather':(leather,B(-.09,.78,-.36,.09,1.09,-.20),.0018,0xb9783f,600,'pack','pack'),
 'buckle':(buckle,B(-.09,.90,-.37,.09,.95,-.25),.0012,0xf3e6c8,120,'pack','pack'),
 'mat':(mat_,B(-.17,.60,-.29,.17,.74,-.15),.0022,0xf08a3c,520,'pack','pack'),
 'mstrap':(matstrap,B(-.10,.60,-.29,.10,.74,-.15),.0016,0x2b2f36,320,'pack','pack'),
 'bottle':(bottle,B(-.20,.75,-.27,-.10,.98,-.16),.0020,0x8fc9dc,220,'pack','pack'),
 'btop':(btop,B(-.18,.93,-.25,-.12,.98,-.18),.0016,0xf6f1e6,120,'pack','pack'),
 'straps':(straps,B(-.21,.76,-.21,.21,1.16,.20),.0024,0x1b5a56,1500,'straps','pack'),
 'pad':(pad,B(-.13,.73,-.18,.13,1.06,-.10),.0032,0x163f40,240,'pack','pack'),
 'chest':(chest,B(-.13,.92,.05,.13,.97,.20),.0014,0x2b2f36,160,'straps','pack'),
 'clip':(clip_,B(-.03,.92,.09,.03,.97,.20),.0012,0xf3e6c8,90,'straps','pack'),
 'helmet':(helmet,B(-.26,1.33,-.29,.26,1.65,.27),.0026,0xf4f1ea,1700,'helmet','pack'),
 'liner':(liner,B(-.25,1.33,-.27,.25,1.63,.25),.0040,0x2b2f36,400,'helmet','pack'),
 'hstrap':(hstrap,B(-.25,1.08,.0,.25,1.44,.09),.0016,0x2b2f36,700,'helmet','pack')}
HK,HC=.90,V(0,1.135,0); HEADS=('head','eyes','glint','brows','mouth','hair','cap','pom','helmet','liner','hstrap'); full=lambda v:HC+(v-HC)/HK
for n_ in HEADS:
    g_=PARTS[n_]; PARTS[n_]=(lambda p,f=g_[0]:f(full(p).astype('f4'))*HK,(g_[1]-HC)*HK+HC,g_[2]*HK)+g_[3:]
def field(n,P): 
    out=np.empty(len(P),'f4')
    for i in range(0,len(P),400000): out[i:i+400000]=PARTS[n][0](P[i:i+400000].astype('f4'))
    return out
def mesh(n,coarse=1.):
    f,b,h,*_=PARTS[n]; h=h*coarse; ax=[np.arange(b[0][i],b[1][i]+h,h,dtype='f4') for i in range(3)]; D=np.empty([len(a) for a in ax],'f4'); Y=np.stack(np.meshgrid(ax[1],ax[2],indexing='ij'),-1)
    for i in range(0,len(ax[0]),12): x=ax[0][i:i+12]; P=np.empty((len(x),)+Y.shape[:2]+(3,),'f4'); P[...,0]=x[:,None,None]; P[...,1:]=Y; D[i:i+12]=f(P)
    D[[0,-1]]=np.maximum(D[[0,-1]],1e-4) if n!='hands' else D[[0,-1]]
    v,t,_,_=marching_cubes(D,0.,spacing=(h,)*3); v+=b[0]
    if n=='hands': v=np.concatenate([v,v*[-1,1,1]]); t=np.concatenate([t,t[:,::-1]+len(v)//2])
    # the field is no true distance everywhere, so the winding is checked rather than trusted
    a=v[t]; vol=(a[:,0]*np.cross(a[:,1],a[:,2])).sum(); return v,(t if vol>0 else t[:,::-1])
def paint(n,v):
    if n in HEADS: v=full(v)
    C=np.ones((len(v),3),'f4')*c(PARTS[n][3]); x,y,z=v.T; g=lambda a,b,s:np.exp(-((a-b)/s)**2); mix=lambda C,k,w:C*(1-w[:,None])+np.array(c(k))*w[:,None]
    if n=='head': C=mix(C,0xf08a72,.55*g(abs(x),.112,.034)*g(y,1.226,.026)*(z>0)); C=mix(C,0xee8f74,.45*g(x,0,.022)*g(y,1.247,.018)*(z>.17)); C=mix(C,0xe8886c,.5*(abs(x)>.195)*g(y,1.27,.04))
    if n=='hands': C=mix(C,0xee9a7a,.35*ss(.055,.13,(np.stack([abs(x),y,z],1)-WR)@F2))
    if n=='jacket':
        P=v.astype('f4'); s=sleeve(P); t=(mir(P)-EL)@F2; C=mix(C,0x8f1a17,((y<.690)&(torso(P)<s)).astype('f4')); C=mix(C,0x8f1a17,((s<torso(P))&(t>.1425)).astype('f4')); C=mix(C,0xa92019,((collar(P)<torso(P)-.002)).astype('f4')*.8)
    if n=='hair': C=mix(C,0x5a3a28,.5*ss(1.38,1.24,y))
    if n=='cap': _,q,_=tilt(v.astype('f4')); C=mix(C,0xc98a1e,((q<.062)).astype('f4')*.55)
    if n=='boots': C=mix(C,0x6e4426,ss(.128,.136,y)); C=mix(C,0x7a4a2a,((y<.052)&(z>.075)).astype('f4')*.8)
    if n=='legs': C=mix(C,0x2c313c,ss(.150,.142,y)*.9)
    if n=='mat': r=np.hypot(y-.668,z-(ZB-.070)); C=mix(C,0xb85f22,(np.cos(2*np.pi*(r/.0125+np.arctan2(y-.668,z-(ZB-.070))/(2*np.pi)))<-.6)*(abs(x)>.143)*1.)
    return C
# ---- which bone moves what
JO={'Root':(None,(0,0,0)),'pelvis':('Root',(0,.680,0)),'spine_01':('pelvis',(0,.745,-.012)),'spine_02':('spine_01',(0,.810,-.012)),'spine_03':('spine_02',(0,.880,-.012)),'neck_01':('spine_03',(0,1.085,-.008)),'head':('neck_01',(0,1.150,.0))}
for s,S in(('l',1),('r',-1)):
    m=lambda a:(S*float(a[0]),float(a[1]),float(a[2])); JO[f'clavicle_{s}']=('spine_03',m((.03,1.045,0)))
    for a,b,p in(('upperarm','clavicle',SH),('lowerarm','upperarm',EL),('hand','lowerarm',WR),('thigh','pelvis',HIP),('calf','thigh',KN),('foot','calf',AN),('ball','foot',(.092,.018,.088))): JO[f'{a}_{s}']=('pelvis' if b=='pelvis' else f'{b}_{s}',m(p))
    for f in FG:
        for k in(1,2,3): JO[f'{f}_0{k}_{s}']=(f'hand_{s}' if k==1 else f'{f}_0{k-1}_{s}',m(FG[f][k-1]))
def weights(n,v):
    W={}; x,y,z=v.T; P=v.astype('f4')
    def add(b,w): W[b]=W.get(b,0)+w
    if n in('cap','pom','eyes','glint','brows','mouth','hair','helmet','liner','hstrap'): return {'head':np.ones(len(v))}
    if n=='head': k=ss(1.10,1.16,y); return {'head':k,'neck_01':1-k}
    if PARTS[n][5]=='pack': return {'spine_03':np.ones(len(v))}
    Q=mir(P); side=lambda b,w:(add(b+'_l',w*(x>0)),add(b+'_r',w*(x<=0)))
    if n=='hands':
        U=[]; D=[]
        for f in FG:
            for k in range(3): D.append(cone(Q,FG[f][k],FG[f][k+1],.0,.0)-(f=='thumb')*(.004,.010,.012)[k]); U.append(f'{f}_0{k+1}')
        t=(Q-WR)@F2; D.append(np.where(t<.066,.0125,.0125+(t-.066)*1.2)); U.append('hand'); D=np.array(D); w=np.exp(-(D-D.min(0))/.0035); w/=w.sum(0)
        k=ss(-.02,.012,t); w*=k; side('lowerarm',1-k); [side(u,w[i]) for i,u in enumerate(U)]; return W
    if n in('legs','sock','boots','sole','laces'):
        if n=='legs': up=ss(.71,.60,y); ca=ss(KN[1]+.085,KN[1]-.085,y); fo=np.zeros(len(v)); sd=np.where(y>.60,ss(-.022,.022,x),(x>0)*1.)
        else: up=ca=np.ones(len(v)); fo=ss(.170,.095,y) if n!='sock' else ss(.20,.12,y)*.6; sd=(x>0)*1.
        ba=ss(.060,.105,z)*ss(.10,.05,y) if n in('boots','sole') else 0*y; add('pelvis',1-up)
        for s,k in(('_l',sd),('_r',1-sd)): add('thigh'+s,up*(1-ca)*k); add('calf'+s,up*ca*(1-fo)*k); add('foot'+s,up*ca*fo*(1-ba)*k); add('ball'+s,up*ca*fo*ba*k)
        return W
    K=[('pelvis',.700),('spine_01',.765),('spine_02',.830),('spine_03',.900)]; ar=0*y
    if n in('jacket','straps'):
        dt,da=torso(P),sleeve(P); t=(Q-SH)@F.astype('f4'); ar=ss(-.022,.022,dt-da)*ss(-.055,.050,t); el=ss(-.045,.045,((Q-EL)@((F+F2)/2).astype('f4'))); cl=.5*ss(.04,.12,Q[:,0])*ss(.96,1.02,y)*(1-ar)
        if n=='straps': ar=ar*ss(.96,1.04,y); cl=cl*ss(.96,1.04,y)
        side('upperarm',ar*(1-el)); side('lowerarm',ar*el); side('clavicle',cl)
    else: cl=0*y
    ys=[k[1] for k in K]
    for i,(b,_) in enumerate(K): add(b,(1-ar-cl)*np.interp(y,ys,np.eye(4)[i]))
    return W
