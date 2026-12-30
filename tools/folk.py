"""The other travellers: ten toy people of different sex, age, build, hair and dress, from the same clay as the hero (hiker_shape.py) but light: no pictures, only a colour and a shade per point, one drawing call each.
python tools/folk.py out/people.glb  (pip: bpy scikit-image scipy; about a minute)   then   gltfpack -i out/people.glb -o web/models/people.glb -kn -km -kv -vc 12   and tools/pack.py"""
import sys,os,json,struct; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np, hiker_shape as S
from hiker_shape import V,ss,smin,smax,ell,cone,rbox,chain,mir,c,SH,EL,WR,F2,KN,EY,G
from skimage.measure import marching_cubes
from concurrent.futures import ProcessPoolExecutor
bell=lambda a,b,s:np.exp(-((a-b)/s)**2)
torus=lambda p,o,R,r,sy=1.:np.sqrt((np.sqrt((p[...,0]-o[0])**2+(p[...,2]-o[2])**2)-R)**2+((p[...,1]-o[1])/sy)**2)-r
# ---- cloth
def trunk(p,g=0.,hem=.648,belly=0.,her=0.,flare=0.):
    x,y,z=p[...,0],p[...,1],p[...,2]; a=np.arctan2(x,z); Y=np.clip(y,.6,1.14); w=1-her*.13*bell(y,.835,.075)
    rx=(S.RX(Y).astype('f4')-.007+g+flare*ss(.80,.60,y))*w; rz=(S.RZ(Y).astype('f4')-.007+g+flare*ss(.80,.60,y))*w; q=np.sqrt((x/rx)**2+(z/rz)**2); d=(q-1)*np.minimum(rx,rz)*.96
    if belly: d=smin(d,ell(p,(0,.795,.030+.05*belly),(.150+.03*belly,.150,.120+.03*belly)),.07)
    if her: d=smin(d,ell(mir(p),(.058,.945,.088),(.060,.055,.045)),.05)
    d-=.0022*np.sin(y*62+2.2*np.sin(a*2+1))*bell(y,.76,.08); return smax(smax(d,hem-y,.012),y-1.115,.02)
def sleeve(p,g=0.):
    p=mir(p); t=(p-EL)@F2.astype('f4'); d=smin(cone(p,SH,EL,.060+g,.050+g),cone(p,EL,WR-F2*.008,.050+g,.041+g),.03); return d-.0022*np.sin(t*150)*bell(t,.0,.06)
cuff=lambda p,g=0.:smax(cone(mir(p),EL,WR,.054+g,.047+g),np.abs((mir(p)-EL)@F2.astype('f4')-.152)-.013,.007)
def hem_(T,y0,h=.018,g=.004): return lambda p:smax(T(p*V(1,0,1)+V(0,1,0)*np.maximum(p[...,1:2],y0+.02))-g,np.abs(p[...,1]-y0-h)-h,.008)
def opened(d,p,w=.030): x,y,z=np.abs(p[...,0]),p[...,1],p[...,2]; return smax(d,-smax(x-w-.05*ss(.80,1.10,y),.02-z,.004),.006) # worn open in front
def hood(p): y=p[...,1]-1.105+.10*p[...,2]; z=p[...,2]+.030; r=np.sqrt(p[...,0]**2+z*z); k=ss(.06,-.12,p[...,2]); return np.sqrt((r-.100-.014*k)**2+((y+.012*k)/(1+.45*k))**2)-.024-.017*k
def scarf(p): d=torus(p,(0,1.112,-.002),.104,.036,1.15)-.003*np.sin(np.arctan2(p[...,0],p[...,2])*9+p[...,1]*60); e=rbox(p,(.040,1.000,.146),(.027,.095,.012),.010); return smin(d,e,.012)
def lapel(p): # the turned-down collar of a jacket
    q=mir(p); return smax(S.collar(p+V(0,.022,0))-.004,-smax(q[...,0]-.030,-p[...,2],.004),.006)
def skirt(y1,r1):
    def f(p):
        x,y,z=p[...,0],p[...,1],p[...,2]; a=np.arctan2(x,z); k=ss(.74,y1,y); q=np.sqrt((x/(.147+r1*k))**2+(z/(.122+r1*k))**2); d=(q-1)*(.122+r1*k)*.9-.006*k*ss(.60,.54,y)*np.sin(a*9); return smax(smax(d,y1-y,.012),y-.74,.02)
    return f
def trousers(T,g=0.): return lambda p:np.where(p[...,1]>.62,smax(S.legs(p)-g,T(p*V(1,0,1)+V(0,1,0)*np.maximum(p[...,1:2],.70))+.007,.006),np.minimum(S.legs(p)-g,cone(mir(p),(S.AN[0],.172,-.001),(S.AN[0],.200,-.001),.054,.054)))
sockleg=lambda p:smin(cone(mir(p),S.HIP,KN,.070,.057),cone(mir(p),KN,(S.AN[0],.105,-.002),.057,.049),.03)
# ---- hair, drawn for the head at its full size
def scalp(p,h,line=1.45,y0=1.282,low=1.215): return smax(smax(ell(p,(0,1.350,-.014),(.194+h,.205+h,.192+h)),(p[...,2]+.012-line*(p[...,1]-y0))*.6,.018),low-p[...,1],.03)
sph=S.sph
def locks(L,k=.0045):
    M=[]
    for t0,y0,t1,y1,r,*h in L: h=h[0] if h else .010; M.append(([sph(t0+(t1-t0)*u,y0+(y1-y0)*u,h*(1-.35*u)+.009*np.sin(np.pi*u)) for u in(0,.35,.7,1)],[r,r*.98,r*.70,r*.18]))
    def f(p):
        d=np.full(p.shape[:-1],9.,'f4')
        for P,R in M: d=smin(d,chain(p,P,R,.012),k)
        return d
    return f
SIDES=[(s*a,1.44,s*b,y,r) for s in(1,-1) for a,b,y,r in((78,80,1.275,.024),(104,104,1.235,.026),(126,124,1.205,.029),(148,146,1.190,.030),(168,166,1.182,.030))]
def swept(side=1,low=1.352): # parted at one side, combed over
    f=locks([(side*28-side*x*.25,1.535,side*28-side*x,low+.016*abs(x-45)/45,.036) for x in(0,20,40,60,80,98)]+[(side*40,1.53,side*58,1.335,.032)]+SIDES); return lambda p:smin(scalp(p,.014),f(p),.012)
def tousled():
    f=locks([(x*.5,1.54,x+9*(-1)**i,1.375+.012*(i%3),.033,.016) for i,x in enumerate(range(-66,67,19))]+SIDES); T=[((.09*np.sin(a),1.525,.09*np.cos(a)-.02),(.150*np.sin(a+.3),1.590-.012*(i%2),.145*np.cos(a+.3)-.02)) for i,a in enumerate(np.arange(0,6.2,.78))]
    def g(p):
        d=smin(scalp(p,.016),f(p),.012)
        for a,b in T: d=smin(d,cone(p,a,b,.042,.012),.014)
        return d
    return g
buzz=lambda p:scalp(p,.007,2.1,1.302,1.235)
def curls(r,h,n=150,low=1.20):
    i=np.arange(n)+.5; ph=np.arccos(1-2*i/n); th=np.pi*(1+5**.5)*i; D=np.stack([np.cos(th)*np.sin(ph),np.cos(ph),np.sin(th)*np.sin(ph)],1); Q=V(0,1.350,-.014)+D*(V(.194,.205,.192)+h); Q=Q[(Q[:,2]+.03<1.35*(Q[:,1]-1.292))&(Q[:,1]>low)]
    def f(p):
        d=scalp(p,h*.7)
        for q in Q: d=smin(d,np.sqrt(((p-q.astype('f4'))**2).sum(-1))-r,.006)
        return d
    return f
FRINGE=[(x*.8,1.535,x,1.352+.010*(abs(x)>40),.031) for x in(-73,-56,-37,-18.5,0,18.5,37,56,73)]
def bob(low=1.165):
    f=locks(FRINGE,.003)
    def g(p):
        x,y,z=p[...,0],p[...,1],p[...,2]; a=np.arctan2(x,z+.02); d=ell(p,(0,1.325,-.022),(.226,.236,.214))-.0022*np.sin(a*30)*ss(1.45,1.3,y); k=ss(1.36,1.20,y); d=smin(d,ell(mir(p),(.200,1.262,-.018),(.040,.075,.058)),.03); d=np.minimum(d,smax(np.sqrt((x/1.05)**2+(z+.022)**2)-.212+.012*k,np.abs(y-1.27)-.13,.03)); d=smax(d,-smax(.052-z,y-1.39,.02),.014); return smin(smax(d,low-y,.018),f(p),.008)
    return g
def long_():
    f=locks([(18,1.54,76,1.320,.038),(20,1.54,62,1.345,.036),(10,1.54,48,1.375,.036),(10,1.54,-78,1.320,.038),(14,1.54,-40,1.372,.038),(12,1.54,-60,1.340,.038),(12,1.54,-14,1.395,.036)]); b=bob(1.15)
    A=[[(s*.185,1.32,.035),(s*.205,1.20,.030),(s*.175,1.09,.070),(s*.140,.985,.128)] for s in(1,-1)]+[[(x,1.32,-.18),(x*1.05,1.18,-.200),(x*1.05,1.06,-.190),(x*.9,.955,-.178)] for x in(-.135,-.07,0,.07,.135)]
    def g(p):
        d=smin(b(p),f(p),.010)
        for a in A: d=smin(d,chain(p,a,[.045,.046,.040,.014],.02),.010)
        return d
    return g
def tied(p): a=np.arctan2(p[...,0],p[...,1]-1.38); return scalp(p,.012,1.55,1.285,1.205)-.0024*np.sin(a*24)*ss(-.19,-.05,p[...,2])
TAIL=[(0,1.440,-.195),(0,1.445,-.262),(.004,1.36,-.300),(.010,1.25,-.290),(.004,1.14,-.262)]
ponytail=lambda p:smin(tied(p),chain(p,TAIL,[.028,.046,.056,.046,.012],.02)-.0025*np.sin(np.arctan2(p[...,0],p[...,2]+.29)*8),.006)
tailband=lambda p:np.sqrt((np.sqrt(p[...,0]**2+(p[...,1]-1.440)**2)-.027)**2+(p[...,2]+.222)**2)-.011
bun=lambda p:smin(tied(p),ell(p,(0,1.525,-.150),(.074,.066,.070))-.003*np.sin(np.arctan2(p[...,0],p[...,2]+.15)*7+p[...,1]*50),.004)
def braids():
    f=locks(FRINGE,.003); B=[]
    for s in(1,-1):
        P=np.array([(s*.196,1.245,.012),(s*.222,1.185,.024),(s*.215,1.125,.055),(s*.192,1.070,.092),(s*.172,1.012,.122)]); t=np.linspace(0,1,9); Q=S.PI(np.linspace(0,1,5),P)(t); B+=[(tuple(q+np.array([.009*(-1)**i,0,.006*(-1)**i])),.032-.010*u) for i,(q,u) in enumerate(zip(Q,t))]
    def g(p):
        d=smin(scalp(p,.014),f(p),.010)
        for q,r in B: d=smin(d,ell(p,q,(r,r*.86,r)),.005)
        return d
    return g
braidband=lambda p:np.minimum(*[np.sqrt(((p-V(s*.170,1.000,.124))**2).sum(-1))-.0215 for s in(1,-1)])
def flatcap(p): q=p-V(0,1.462,-.004); y=q[...,1]-.20*q[...,2]*-1.; d=ell(np.stack([q[...,0],q[...,1]+.16*q[...,2],q[...,2]],-1),(0,.030,-.004),(.222,.082,.226)); b=ell(np.stack([q[...,0],q[...,1]+.30*(q[...,2]-.19)+1.2*q[...,0]**2,q[...,2]],-1),(0,-.022,.190),(.140,.014,.085)); return smin(d,b,.010)
fringe_old=lambda p:scalp(p,.013,1.2,1.300,1.215)
def headband(p): y=p[...,1]-1.435-.42*p[...,2]*-1.; return smax(np.abs(ell(p,(0,1.350,-.014),(.224,.235,.222)))-.007,np.abs(p[...,2]-.018)-.017,.006)
# ---- the face
def beard(p): q=mir(p); d=S.head(p)+.003-.018*ss(-.005,.060,p[...,2])-.0022*np.sin(p[...,1]*150+3*np.sin(p[...,0]*70)); m=ell(p,(0,1.1965,.19),(.050,.0165,.09)); up=p[...,1]-(1.193+.75*np.maximum(np.abs(p[...,0])-.075,0)+.020*bell(p[...,0],0,.03)*0); d=smax(smax(d,up,.012),-m,.006); return smax(d,-.012-p[...,2],.02)
tache=lambda p:chain(mir(p),[S.onhead(0.,1.2265,.004),S.onhead(.026,1.2245,.004),S.onhead(.052,1.212,.001)],[.0125,.0125,.004],.004)
def glasses(p):
    q=mir(p); e=V(G[0]+.002,G[1]-.002,G[2]+.012); r=np.sqrt((q[...,0]-e[0])**2+((q[...,1]-e[1])*1.06)**2); d=np.sqrt((r-.045)**2+(q[...,2]-e[2]+.10*(q[...,0]-e[0]))**2)-.0044; d=np.minimum(d,cone(q,(0,G[1]+.008,e[2]+.004),(e[0]-.043,G[1]+.006,e[2]+.002),.0040,.0040)); return np.minimum(d,chain(q,[(e[0]+.045,G[1]+.008,e[2]-.004),(.188,1.286,.078),(.206,1.290,-.005)],[.0040]*3))
lashes=lambda p:chain(mir(p),[(G[0]-.014,G[1]+.0325,G[2]+.003),(G[0]+.008,G[1]+.0355,G[2]+.001),(G[0]+.024,G[1]+.031,G[2]-.004),(G[0]+.036,G[1]+.035,G[2]-.011)],[.0026,.0042,.0042,.0020],.002)
# ---- a mesh and its points
HEAD_BOX=((-.30,.90,-.36),(.30,1.68,.29)); BODY=((-.47,.50,-.24),(.47,1.20,.30))
def grid(f,b,h):
    ax=[np.arange(b[0][i],b[1][i]+h,h,dtype='f4') for i in range(3)]; D=np.empty([len(a) for a in ax],'f4'); Y=np.stack(np.meshgrid(ax[1],ax[2],indexing='ij'),-1)
    for i in range(0,len(ax[0]),12): x=ax[0][i:i+12]; P=np.empty((len(x),)+Y.shape[:2]+(3,),'f4'); P[...,0]=x[:,None,None]; P[...,1:]=Y; D[i:i+12]=f(P)
    for k in range(3): i=[slice(None)]*3; i[k]=[0,-1]; D[tuple(i)]=np.maximum(D[tuple(i)],1e-4)
    v,t,_,_=marching_cubes(D,0.,spacing=(h,)*3); v+=np.array(b[0]); a=v[t]; return v,(t if (a[:,0]*np.cross(a[:,1],a[:,2])).sum()>0 else t[:,::-1])
full=S.full; onto=lambda f:(lambda p:f(full(p).astype('f4'))*S.HK)
def parts(P):
    """[name, field, box, step, colour, triangles, kind of weights, object, is the top]"""
    L=[]; add=lambda n,f,b,h,col,tri,w,o='body',top=False:L.append((n,f,b,h,col,tri,w,o,top)); H=lambda n,f,col,tri,h=.0036,b=HEAD_BOX:add(n,onto(f),b,h,col,tri,'head')
    sk,hr=P['skin'],P['hairc']; her=P.get('her',0); T0=lambda p,**k:trunk(p,belly=P.get('belly',0),her=her,**k); k=P['top']; tc=P['topc']; t2=P.get('top2',tc)
    add('head',S.PARTS['head'][0],S.PARTS['head'][1],.0036,('skin',sk),1000,'skull'); add('hands',S.PARTS['hands'][0],S.PARTS['hands'][1],.0026,('skin',sk),640,'hands')
    for n,tri,col in(('eyes',150,0x1d1410),('glint',28,0xffffff),('brows',72,P.get('browc',hr)),('mouth',72,P.get('lips',0x9c4238))):
        q=S.PARTS[n]; add(n,q[0],q[1],q[2],col,tri,'head')
    fb=((-.16,1.20,.02),(.16,1.37,.25))
    if her: H('lashes',lashes,0x1d1410,56,.0014,((-.13,1.27,.10),(.13,1.33,.24)))
    if P.get('glasses'): H('glasses',glasses,P['glasses'],420,.0017,((-.22,1.21,-.03),(.22,1.36,.25)))
    if P.get('beard'): H('beard',beard,hr,420,.0034)
    if P.get('tache'): H('tache',tache,hr,110,.002,((-.08,1.17,.10),(.08,1.26,.25)))
    H('hair',P['hair'],hr,P.get('hairt',1100))
    for n,f,col,tri in P.get('extra',[]): H(n,f,col,tri,.0030)
    # above the hips
    if k=='vest': top=S.torso; add('top',top,BODY,.0034,tc,1500,'jacket',top=True); add('sleeves',sleeve,BODY,.0034,t2,440,'jacket'); add('collar',S.collar,((-.16,1.02,-.16),(.16,1.20,.16)),.003,tc,240,'jacket',top=True); add('zip',lambda p:smax(np.minimum(S.torso(p),S.collar(p))-.0055,np.abs(p[...,0])-.0065+np.where(p[...,2]>0,0,9),.002),((-.02,.63,.05),(.02,1.19,.20)),.0018,0xf0e6d0,130,'jacket')
    elif k=='hoodie': top=lambda p:T0(p); add('top',lambda p:smin(smin(top(p),sleeve(p),.026),smax(top(p)-.007,smax(np.abs(p[...,0])-.085+.35*np.maximum(p[...,1]-.76,0),np.maximum(np.abs(p[...,1]-.765)-.050,-p[...,2]),.006),.003),.003),BODY,.0034,tc,1000,'jacket',top=True); add('hood',hood,((-.19,.98,-.22),(.19,1.20,.14)),.0034,tc,360,'jacket',top=True); add('hem',hem_(top,.640),BODY,.0034,t2,150,'jacket',top=True); add('strings',lambda p:cone(mir(p),(.030,1.085,.118),(.034,.985,.136),.0045,.0045),((-.05,.96,.08),(.05,1.11,.16)),.0018,0xf3efe4,44,'jacket')
    elif k=='sweater': top=lambda p:T0(p); add('top',lambda p:smin(top(p),sleeve(p),.026),BODY,.0034,tc,900,'jacket',top=True); add('collar',lambda p:S.collar(p+V(0,.010,0)),((-.16,1.0,-.16),(.16,1.20,.16)),.003,tc,240,'jacket',top=True); add('hem',hem_(top,.640),BODY,.0034,t2,150,'jacket',top=True); add('stripe',lambda p:smax(np.minimum(top(p),sleeve(p))-.0045,np.abs(p[...,1]-.955)-.020,.003),BODY,.0030,P.get('stripe',t2),520,'jacket')
    elif k in('coat','blazer'):
        lo=.585 if k=='coat' else .635; top=lambda p:T0(p,g=.006,hem=lo,flare=.022 if k=='coat' else .004); inner=lambda p:T0(p,g=-.012,hem=.66)
        add('shirt',lambda p:smax(smin(inner(p),S.collar(p+V(0,.012,0))+.004,.01),smax(np.abs(p[...,0])-.10,-p[...,2],.004),.004),((-.13,.63,-.02),(.13,1.20,.30)),.0034,t2,260,'jacket')
        add('top',lambda p:smin(opened(top(p),p,.012 if k=='coat' else .024),sleeve(p,.002),.020),BODY,.0034,tc,1000,'jacket',top=True); add('lapel',lapel,((-.17,.98,-.17),(.17,1.18,.17)),.003,P.get('lapelc',tc),220,'jacket',top='lapelc' not in P)
        add('buttons',lambda p:np.minimum(*[ell(p,(.050,y,S.ray(top,(.050,y,.4),(0,0,-1))[2]),(.010,.010,.006)) for y in(.86,.77)]),((.03,.74,.08),(.07,.89,.27)),.0016,P.get('buttonc',0x2a2622),44,'jacket')
    add('cuffs',lambda p:cuff(p,.002 if k in('coat','blazer') else 0),((-.47,.62,-.08),(.47,.86,.13)),.0032,t2 if k not in('coat','blazer') else tc,150,'jacket',top=k!='vest')
    if P.get('scarf'): add('scarf',scarf,((-.17,.88,-.17),(.17,1.20,.19)),.0032,P['scarf'],420,'jacket')
    # below them
    if P.get('skirt'): add('legs',sockleg,((-.18,.11,-.15),(.18,.80,.15)),.0036,P.get('tights',0x3a3540),520,'legs'); add('skirt',skirt(P['skirt'],P.get('swing',.045)),((-.26,.40,-.24),(.26,.76,.24)),.0036,P['legc'],420,'skirt')
    else: add('legs',trousers(top,P.get('wide',0.)),((-.19,.11,-.16),(.19,.80,.17)),.0036,P['legc'],720,'legs')
    add('boots',lambda p:smax(S.boots(p),p[...,1]-(.1393 if not P.get('skirt') else .2),.008),S.PARTS['boots'][1],.0030,P['shoe'],460,'boots'); add('sole',lambda p:last_sole(p),S.PARTS['sole'][1],.0030,P.get('sole',0xefeae0),220,'boots')
    if P.get('bag'):
        d=lambda h,k_:tuple(int(((h>>s)&255)*k_) for s in(16,8,0)); h2=lambda h,k_:(lambda r:r[0]<<16|r[1]<<8|r[2])(d(h,k_)); B=P['bag']
        for n,col,tri in(('pack',B,460),('lid',h2(B,.78),240),('leather',P.get('trim',0xe2cfa4),170),('pad',h2(B,.6),70)): q=S.PARTS[n]; add(n,q[0],q[1],q[2]*1.2,col,tri,'pack','pack')
        q=S.PARTS['straps']; add('straps',S.straps,q[1],.0028,h2(B,.78),620,'straps','straps')
    return L,top
def last_sole(p): return smax(S.last(mir(p)),np.abs(p[...,1]-.0165)-.0165,.010)
def tint(spec,v,n):
    if not isinstance(spec,tuple): return np.ones((len(v),3))*c(spec)
    base=spec[1]; C=np.ones((len(v),3))*c(base); lum=sum(C[0])/3; red=np.array([min(1.,C[0][0]*1.02+.02),C[0][1]*.50,C[0][2]*.48]); mix=lambda C,w:C*(1-w[:,None])+red*w[:,None]
    if n=='head': x,y,z=full(v).T; C=mix(C,.55*bell(abs(x),.112,.034)*bell(y,1.226,.026)*(z>0)); C=mix(C,.40*bell(x,0,.022)*bell(y,1.247,.018)*(z>.17)); C=mix(C,.45*(abs(x)>.195)*bell(y,1.27,.04))
    if n=='hands': C=mix(C,.30*ss(.055,.13,(np.stack([abs(v[:,0]),v[:,1],v[:,2]],1)-WR)@F2))
    return C
def weigh(kind,v):
    if kind=='head': return {'head':np.ones(len(v))}
    if kind=='skull': return S.weights('head',v)
    if kind=='pack': return {'spine_03':np.ones(len(v))}
    if kind=='skirt': x,y,z=v.T; up=ss(.735,.60,y); l=ss(-.05,.05,x); return {'pelvis':1-up,'thigh_l':up*l,'thigh_r':up*(1-l)}
    return S.weights(kind,v)
# ---- from the shared body to this one: taller or smaller, broad or slim, long or short in the leg, another shape of head
def warp(P,v,head):
    v=np.array(v,'f8').reshape(-1,3); s=P.get('size',1.)*S.SIZE; w=P.get('broad',1.); d=P.get('deep',w); kl=P.get('leg',1.); hw,hh=P.get('head',(1.,1.)); big=P.get('bighead',1.); x,y,z=v.T; o=np.empty_like(v)
    if head is None: k=ss(1.10,1.16,y)
    else: k=np.ones(len(v))*head
    b=ss(1.14,1.02,y)*(1-k); X=x*(1+(w-1)*b); Z=z*(1+(d-1)*b); Y=np.where(y<.665,y*kl,y-.665*(1-kl)); nk=1.135-.665*(1-kl); X=X*(1+(hw*big-1)*k); Z=Z*(1+(big-1)*k); Y=nk+(Y-nk)*(1+(hh*big-1)*k); Y=Y*s
    a=S.AN[1]; A=a*kl*s; Y=np.where(y<a,y*.075/a,Y+(.075-A)*ss(.30,a,y)); o[:,0],o[:,1],o[:,2]=X*s,Y,Z*s; return o
def normal(f,v,e=.0016): n=np.stack([f((v+d).astype('f4'))-f((v-d).astype('f4')) for d in np.eye(3)*e],1); return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
def thin(v,t,k):
    import bpy
    me=bpy.data.meshes.new('m'); me.from_pydata(v,[],t); o=bpy.data.objects.new('m',me); bpy.context.scene.collection.objects.link(o); q=o.modifiers.new('d','DECIMATE'); q.ratio=min(1,k/len(t)); dg=bpy.context.evaluated_depsgraph_get(); m=o.evaluated_get(dg).to_mesh(); m.calc_loop_triangles()
    V_=np.empty(len(m.vertices)*3,'f4'); m.vertices.foreach_get('co',V_); T=np.empty(len(m.loop_triangles)*3,'i4'); m.loop_triangles.foreach_get('vertices',T); bpy.data.objects.remove(o); return V_.reshape(-1,3).astype('f8'),T.reshape(-1,3)
DEEP={'legs':.016,'skirt':.020,'hands':.008,'boots':.010,'head':.012,'hair':.010}
def person(a):
    i,P=a; L,top=parts(P); names=list(S.JO); out={}; solid=[(n,f) for n,f,b,h,col,tri,w,o,tp in L if o=='body' and n not in('eyes','glint','lashes','strings','buttons','zip','mouth','brows')]; total={}
    for n,f,b,h,col,tri,w,o,tp in L:
        v,t=grid(f,b,h) if n!='hands' else S.mesh('hands')
        v,t=thin(v,t,tri); ce=v[t].mean(1).astype('f4'); vf=v.astype('f4'); gone=np.zeros(len(t),bool)
        if n not in('eyes','glint','brows','mouth'):
            for m,g in solid:
                if m!=n and not(n=='legs' and m in('boots','skirt')) and not (o!='body' and m in('hair','head')): gone|=(g(ce)<-DEEP.get(n,.007))&(g(vf)<-.003)[t].all(1)
        t=t[~gone]; u,ix=np.unique(t,return_inverse=True); v=v[u]; t=ix.reshape(-1,3); N=normal(f,v)
        # shade: how near the other forms are, looked for along the normal
        sh=np.ones(len(v))
        if n not in('eyes','glint'):
            for r,k in((.012,.30),(.03,.30),(.06,.25),(.11,.20)):
                q=(v+N*(r+.002)).astype('f4'); D=np.full(len(v),9.)
                for m,g in solid: D=np.minimum(D,g(q))
                if o!='body': D=np.minimum(D,f(q))
                sh-=k*np.clip(1-D/r,0,1)*.80
        C=np.clip(tint(col,v,n),0,1)*np.clip(sh,.25,1)[:,None]; hd={'head':1.,'skull':None}.get(w,0.); e=1e-4
        J=np.stack([(warp(P,v+d*e,hd)-warp(P,v-d*e,hd))/(2*e) for d in np.eye(3)],2); M=np.einsum('nji,nj->ni',np.linalg.inv(J),N); M/=np.linalg.norm(M,axis=1,keepdims=True)
        W=np.zeros((len(v),len(names))); [W.__setitem__((slice(None),names.index(b_)),q) for b_,q in weigh(w,v).items()]
        out.setdefault(o,[]).append((warp(P,v,hd),M,np.c_[C,np.full(len(v),1. if tp else .5)],W,t)); total[n]=len(t)
    jo=np.array([warp(P,[S.JO[n][1]],1. if n=='head' else 0.)[0] for n in names]); res={}
    for o,q in out.items():
        k=np.cumsum([0]+[len(m[0]) for m in q]); res[o]=[np.concatenate([m[j] for m in q]) for j in range(4)]+[np.concatenate([m[4]+k[j] for j,m in enumerate(q)])]
    print(i,sum(total.values()),'height %.2f'%res['body'][0][:,1].max(),total,flush=True); return names,jo,res
# ---- who they are
PEOPLE=[
 dict(her=1,size=.97,skin=0xf7d0b5,hair=ponytail,hairc=0xc79a55,browc=0x9a7038,extra=[('band',tailband,0xe8674e,90)],top='vest',topc=0x3f8f79,top2=0xf1e9da,legc=0x46536b,shoe=0xe9e3d6,sole=0xe0785a,bag=0xd07f30,broad=.93),
 dict(her=1,size=.93,skin=0xf3cda8,hair=bob(),hairc=0x231a1a,top='coat',topc=0xcfb58a,top2=0xf4f0e6,skirt=.50,legc=0x3a3f4a,tights=0x2e2b33,shoe=0x5a3a2c,sole=0x2f2a28,broad=.90),
 dict(her=1,size=.89,skin=0xf3cbb2,hair=bun,hairc=0xd2cec8,browc=0xa9a49d,glasses=0x8a4a5a,top='coat',topc=0x7a6590,top2=0xefe6dc,scarf=0xe6b84a,skirt=.44,swing=.05,legc=0x544c60,tights=0x6a6070,shoe=0x4a3a44,sole=0x2f2a28,broad=1.05,deep=1.10,belly=.25),
 dict(her=1,size=1.02,skin=0x8a5638,lips=0x7a2f33,hair=curls(.040,.034),hairc=0x2a1a16,hairt=1500,top='hoodie',topc=0xe2a531,top2=0xc78a20,legc=0x3f5f86,shoe=0xf0ece4,sole=0xd9d3c8,bag=0x2f7390,broad=.95),
 dict(size=.95,skin=0xf2c6ab,hair=fringe_old,hairc=0xe0deda,browc=0xc9c6c0,hairt=600,extra=[('hat',flatcap,0x6d6455,520)],tache=1,glasses=0x3a3330,top='sweater',topc=0x7f95a8,top2=0x647a8e,stripe=0xeee9dd,legc=0x6b5d49,shoe=0x5d4030,sole=0x2f2a28,belly=.3),
 dict(size=1.03,skin=0xf0bfa2,hair=swept(-1),hairc=0x5a3a26,beard=1,top='hoodie',topc=0x9c4036,top2=0x7f3029,legc=0x4c5a70,shoe=0x6f757d,broad=1.16,deep=1.18,belly=.9),
 dict(size=1.07,skin=0x7a4a32,lips=0x6e3431,hair=buzz,hairc=0x1b1412,hairt=520,top='vest',topc=0xe9e4d8,top2=0x4f6b8f,legc=0x3c4659,shoe=0xc9583a,bag=0x5c6d46,broad=1.04,leg=1.05),
 dict(size=1.0,skin=0xf1c9a3,hair=tousled(),hairc=0x33231c,hairt=1300,glasses=0x2a2a2e,top='sweater',topc=0x3d62a8,top2=0x2f4c86,stripe=0xe8c34a,legc=0xa8946e,shoe=0x3e4048,bag=0xa23a45,broad=.96),
 dict(her=.0001,size=.70,bighead=1.16,skin=0xf8d3ba,hair=braids(),hairc=0x9a6535,hairt=1500,extra=[('band',braidband,0xf2c84b,80),('hoop',headband,0xf2c84b,220)],top='hoodie',topc=0xe26a8c,top2=0xc4506f,skirt=.52,legc=0x7a63b5,tights=0xf2eee6,shoe=0xe26a8c),
 dict(her=1,size=1.01,skin=0xc68a62,lips=0xa83a3a,hair=long_(),hairc=0x442a1e,hairt=1500,top='blazer',topc=0x2f5d62,top2=0xf3eee4,legc=0x2c3440,shoe=0xb5563c,sole=0x2f2a28,broad=.96)]
def write(L,OUT):
    B=bytearray(); g=dict(asset={'version':'2.0'},scene=0,scenes=[{'nodes':[]}],nodes=[],meshes=[],skins=[],materials=[{'name':'folk','pbrMetallicRoughness':{'metallicFactor':0,'roughnessFactor':.72}}],accessors=[],bufferViews=[])
    def acc(a,ty,ct,mm=False,**k):
        while len(B)%4: B.append(0)
        b=a.tobytes(); g['bufferViews'].append({'buffer':0,'byteOffset':len(B),'byteLength':len(b)}); B.extend(b); d=dict(bufferView=len(g['bufferViews'])-1,componentType=ct,count=len(a),type=ty,**k)
        if mm: d['min'],d['max']=a.min(0).tolist(),a.max(0).tolist()
        g['accessors'].append(d); return len(g['accessors'])-1
    for n,(names,jo,out) in enumerate(L):
        ix=names.index; b0=len(g['nodes']); par=[S.JO[b][0] for b in names]; g['nodes']+=[{'name':f'p{n}_{b}','translation':(jo[i]-(jo[ix(par[i])] if par[i] else 0)).tolist()} for i,b in enumerate(names)]
        for i,q in enumerate(par):
            if q: g['nodes'][b0+ix(q)].setdefault('children',[]).append(b0+i)
        I=np.tile(np.eye(4,dtype='f4'),(len(names),1,1)); I[:,3,:3]=-jo; g['skins'].append({'joints':list(range(b0,b0+len(names))),'skeleton':b0,'inverseBindMatrices':acc(I.reshape(-1,16).astype('<f4'),'MAT4',5126)}); kids=[b0]
        for k,(P,N,C,W,t) in out.items():
            j=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,j,1); w/=w.sum(1,keepdims=True); w=np.round(w*255).astype('i4'); w[:,0]+=255-w.sum(1); j=np.where(w>0,j,0)
            at={'POSITION':acc(P.astype('<f4'),'VEC3',5126,True),'NORMAL':acc(N.astype('<f4'),'VEC3',5126),'COLOR_0':acc(C.astype('<f4'),'VEC4',5126),'JOINTS_0':acc(j.astype('u1'),'VEC4',5121),'WEIGHTS_0':acc(w.astype('u1'),'VEC4',5121,normalized=True)}
            g['meshes'].append({'name':f'p{n}_{k}','primitives':[{'attributes':at,'indices':acc(t.astype('<u4').ravel(),'SCALAR',5125),'material':0}]}); kids.append(len(g['nodes'])); g['nodes'].append({'name':f'p{n}_{k}','mesh':len(g['meshes'])-1,'skin':n})
        g['nodes'].append({'name':f'p{n}','children':kids}); g['scenes'][0]['nodes'].append(len(g['nodes'])-1)
    g['buffers']=[{'byteLength':len(B)}]; j=json.dumps(g).encode(); j+=b' '*(-len(j)%4); B+=b'\0'*(-len(B)%4); open(OUT,'wb').write(struct.pack('<III',0x46546C67,2,28+len(j)+len(B))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(B),0x004E4942)+bytes(B))
def one(i): return person((i,PEOPLE[i]))
if __name__=='__main__':
    who=[int(x) for x in os.environ.get('WHO','').split(',') if x] or range(len(PEOPLE))
    with ProcessPoolExecutor(4) as x: write(list(x.map(one,who)),sys.argv[1])
