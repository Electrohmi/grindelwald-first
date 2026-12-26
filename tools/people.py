"""The other travellers: ten people of different sex, age, build and dress, from the MakeHuman body, shapes, clothes and hair (all CC0; npm package ara3d-data 1.4.0 carries them).
Each is one skin over the bones the rider has, with two drawn sheets: what is solid (cloth, skin, shoes, bag) and what is cut out (hair, brows).
python people.py <ara3d-data>/assets out.glb   then   gltfpack -kn -km"""
import sys,os,io,gzip,json,struct,math
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
A,OUT=sys.argv[1]+'/',sys.argv[2]
def pack(f):
    b=open(A+f,'rb').read(); b=gzip.decompress(b) if b[:2]==b'\x1f\x8b' else b; n=struct.unpack('<I',b[4:8])[0]; h=json.loads(b[8:8+n]); o=8+n
    T={'Float32Array':'<f4','Uint32Array':'<u4','Uint16Array':'<u2','Int16Array':'<i2','Uint8Array':'u1'}
    return h['meta'],{a['name']:np.frombuffer(b,T[a['type']],a['length'],o+a['offset']) for a in h['arrays']}
BM,BA=pack('base.pack'); TM,TA=pack('targets.pack'); CAT=json.load(open(A+'catalog.json')); BASE=BA['positions'].reshape(-1,3).astype('f8')
def delta(n):
    o,c,q=TM['targets'][n]; f=lambda k:np.cumsum(TA[k+'lo'][o:o+c].astype('i8')|TA[k+'hi'][o:o+c].astype('i8')<<8).astype('i2'); return np.cumsum(TA['idx'][o:o+c].astype('i8')),np.stack([f(k) for k in'xyz'],1)*q
# ---- the shape of a body: MakeHuman's own mixing of its macro targets
def shape(p):
    v=BASE.copy(); a=p['age']; age={'child':a/.1875 if a<.1875 else max(0,1-(a-.1875)/.3125),'young':0 if a<.1875 else (a-.1875)/.3125 if a<.5 else 2-2*a,'old':max(0,2*a-1)}
    g={'female':1-p['male'],'male':p['male']}; tri=lambda k,n:{'min'+n:max(0,1-2*p[k]),'average'+n:1-abs(2*p[k]-1),'max'+n:max(0,2*p[k]-1)}; mu,we=tri('muscle','muscle'),tri('weight','weight')
    W={}
    for G,x in g.items():
        for Y,y in age.items():
            if x*y<=0: continue
            for R,r in p['race'].items(): W[f'macrodetails/{R}-{G}-{Y}']=x*y*r
            for M,m in mu.items():
                for K,k in we.items():
                    q=x*y*m*k; s=f'{G}-{Y}-{M}-{K}'
                    if q<=0: continue
                    W[f'macrodetails/universal-{s}']=q
                    for n,h in(('minheight',max(0,1-2*p['height'])),('maxheight',max(0,2*p['height']-1))): W[f'macrodetails/height/{s}-{n}']=q*h
                    W[f'macrodetails/proportions/{s}-idealproportions']=q*.5
                    if G=='female' and p.get('cup'): W[f'breast/{s}-maxcup-averagefirmness']=q*p['cup']
    W.update(p.get('face',{}))
    for n,w in W.items():
        if w and n in TM['targets']: i,d=delta(n); v[i]+=d*w
        elif w and 'macrodetails/univ' in n: print('no',n)
    return v
# ---- bones: the names and joints the rider has
SIDE=lambda n:n.replace('_l','.L').replace('_r','.R')
J=lambda v,b,e='head':v[BM['joints'][f'{b}____{e}']].mean(0)
BONES=[('pelvis',None,'root'),('spine_01','pelvis','spine04'),('spine_02','spine_01','spine02'),('spine_03','spine_02','spine01'),('neck_01','spine_03','neck01'),('head','neck_01','head')]
for s in'lr':
    S=s.upper(); BONES+=[(f'clavicle_{s}','spine_03',f'clavicle.{S}'),(f'upperarm_{s}',f'clavicle_{s}',f'upperarm01.{S}'),(f'lowerarm_{s}',f'upperarm_{s}',f'lowerarm01.{S}'),(f'hand_{s}',f'lowerarm_{s}',f'wrist.{S}'),
      (f'thigh_{s}','pelvis',f'upperleg01.{S}'),(f'calf_{s}',f'thigh_{s}',f'lowerleg01.{S}'),(f'foot_{s}',f'calf_{s}',f'foot.{S}'),(f'ball_{s}',f'foot_{s}',f'toe2-1.{S}')]
    for i,f in enumerate(['thumb','index','middle','ring','pinky']):
        for k in(1,2,3): BONES.append((f'{f}_0{k}_{s}',f'hand_{s}' if k==1 else f'{f}_0{k-1}_{s}',f'finger{i+1}-{k}.{S}'))
BI={b[0]:i for i,b in enumerate(BONES)}
PAR={b['name']:b['parent'] for b in BM['bones']}
def to(n):
    s='_'+n[-1].lower() if n[-2:] in('.L','.R') else ''; r=n[:-2] if s else n
    for a,b in(('clavicle','clavicle'),('shoulder','clavicle'),('upperarm','upperarm'),('lowerarm','lowerarm'),('wrist','hand'),('metacarpal','hand'),('upperleg','thigh'),('lowerleg','calf'),('foot','foot'),('toe','ball')):
        if r.startswith(a): return b+s
    if r.startswith('finger'): return ['thumb','index','middle','ring','pinky'][int(r[6])-1]+'_0'+r[8]+s
    if r in('root','spine05') or r=='pelvis': return 'pelvis'
    if r in('spine04','spine03'): return 'spine_01'
    if r=='spine02': return 'spine_02'
    if r in('spine01','breast'): return 'spine_03'
    if r.startswith('neck'): return 'neck_01'
    return 'head'
MAP=np.array([BI[to(b['name'])] for b in BM['bones']]); NB=len(BONES)
WB=np.zeros((len(BASE),NB),'f4'); np.add.at(WB,(np.repeat(np.arange(len(BASE)),np.diff(BA['wOff'].astype('i8'))),MAP[BA['wBone']]),BA['wVal'].astype('f4') if BA['wVal'].dtype.kind=='f' else BA['wVal']/65535.); WB/=np.maximum(WB.sum(1,keepdims=True),1e-6)
# ---- what is worn lies on the body: every point hangs on three of its points
def fit(f,v):
    m,a=pack(f); r=a['refs'].reshape(-1,3); w=a['weights'].reshape(-1,3); sc=[abs(v[s[0]][k]-v[s[1]][k])/s[2] if s else 1 for k,s in enumerate(m['scale'])]
    P=(v[r]*w[...,None]).sum(1)+a['offsets'].reshape(-1,3)*sc; W=np.maximum((WB[r]*w[...,None]).sum(1),0); W/=np.maximum(W.sum(1,keepdims=True),1e-6); return P,W,tris(a['faceSizes'],a['faceVerts']),tris(a['faceSizes'],a['faceUVs']),a['uvs'].reshape(-1,2),a['deleteVerts']
def tris(S,F):
    o=np.concatenate([[0],np.cumsum(S.astype('i8'))]); t=[]
    for i,n in enumerate(S):
        for k in range(1,n-1): t.append((F[o[i]],F[o[i]+k],F[o[i]+k+1]))
    return np.array(t,'i8')
BT=tris(np.full(13378,4),BA['faceVerts']); BU=tris(np.full(13378,4),BA['faceUVs']); BUV=BA['uvs'].reshape(-1,2)
item=lambda k,i:next(x for x in CAT[k] if x['id']==i)
tex=lambda n:Image.open(A+'textures/'+n)
rgb=lambda c:np.array([c>>16&255,c>>8&255,c&255])/255.
def dyed(im,c,gain=1.,mid=.62):
    a=np.asarray(im.convert('RGB'),'f4')/255; l=a@np.array([.3,.59,.11]); return np.clip((l/mid)[...,None]**gain*rgb(c),0,1)
def img(a): return Image.fromarray((np.clip(a,0,1)*255).astype('u1'))
W_,H_=1536,1024
def person(n,p):
    v=shape(p); P0=[];  # ---- body and clothes
    O=item('outfits',p['outfit']); of=fit(O['file'],v); sh=fit(item('shoes',p['shoes'])['file'],v); hr=fit(item('hair',p['hair'])['file'],v); ey=fit('proxies/eyes_low-poly.pack',v); br=fit(item('eyebrows',p['brow'])['file'],v); la=fit(item('eyelashes','eyelashes01')['file'],v) if p['male']<.5 else None
    gone=set(of[5].tolist())|set(sh[5].tolist())|set(hr[5].tolist()); g=np.zeros(len(v),bool); g[list(gone)]=True
    keep=(BT<13380).all(1)&~g[BT].all(1); bt,bu=BT[keep],BU[keep]
    jo=np.array([J(v,b[2]) for b in BONES]); s=.1
    # soles on the ground and the ankle where the gait wants it
    an=(jo[BI['foot_l']][1]+jo[BI['foot_r']][1])/2; lo=sh[0][:,1].min(); q=.75/(an-lo)
    def drop(P):
        P=P.copy(); m=P[:,1]<an; P[m,1]=an-(an-P[m,1])*q; P[:,1]-=an-.75; return P*s
    V=drop(v); jo=drop(jo); C=drop(of[0])
    # ---- the two sheets
    solid=Image.new('RGB',(W_,H_),(128,128,128)); d=O['material']
    raw=np.asarray(tex(d['diffuse']).convert('RGB').resize((1024,1024),Image.LANCZOS),'f4')/255; top=Image.new('L',(1024,1024)); dr=ImageDraw.Draw(top)
    # each garment is a piece of its own: what reaches the chest is a top, the rest is trousers or a skirt
    pc=pieces(of[2],len(C)); ymax=np.full(len(C),-9.); np.maximum.at(ymax,pc,C[:,1]); high=ymax[pc[of[2][:,0]]]>jo[BI['spine_03']][1]-.02
    lw=Image.new('L',(1024,1024)); dl=ImageDraw.Draw(lw)
    for t,h in zip(of[3],high): x=of[4][t]*[1,-1]+[0,1]; (dr if h else dl).polygon([tuple(k*1024) for k in x],fill=255)
    top=top.filter(ImageFilter.MaxFilter(9)); T=(np.asarray(top,'f4')/255)[...,None]
    src=tex(d.get('solid' if p.get('plain',1) else 'dye',d['diffuse'])).convert('RGB').resize((1024,1024),Image.LANCZOS); sm=np.asarray(src,'f4').max(-1)/255; mask=T[...,0]>.5; mid=np.median(sm[mask]) if mask.any() else .6
    up=raw if p.get('top') is None else dyed(src,p['top'],1.,max(mid,.12)); low=raw if p.get('legs') is None else dyed(img(raw),p['legs'],.8,max(.10,np.median((raw@np.array([.3,.59,.11]))[np.asarray(lw)>127])))
    solid.paste(img(up*T+low*(1-T)),(0,0)); veil=Image.new('L',(W_,H_),150); veil.paste(top.point(lambda x:255 if x>127 else 150),(0,0)) # alpha says which cloth is the top, for another colour in the game
    sk=tex(item('skins',p['skin'])['material']['bare' if p.get('bare') else 'diffuse']).convert('RGB'); hw=WB[:,[BI['head'],BI['neck_01']]].sum(1); ishead=(hw[bt]>.5).all(1); u=BUV[np.unique(bu[ishead])]; b0,b1=u.min(0)-.004,u.max(0)+.004; N=sk.size[0]
    tone=np.array(p.get('tone',(1,1,1))); lit=lambda im:img(np.asarray(im,'f4')/255*tone)
    solid.paste(lit(sk.crop((int(b0[0]*N),int((1-b1[1])*N),int(b1[0]*N),int((1-b0[1])*N))).resize((512,512),Image.LANCZOS)),(1024,0)); solid.paste(lit(sk.resize((256,256),Image.LANCZOS)),(1024,512))
    solid.paste(img(np.asarray(tex(item('shoes',p['shoes'])['material']['diffuse']).convert('RGB').resize((256,256)),'f4')/255*np.array(p.get('shoe',(1,1,1)))),(1280,512)); solid.paste(tex(item('eyes',p['eye'])['material']['diffuse']).convert('RGB').resize((128,128)),(1024,768))
    bag=p.get('bag') or 0x22262b; f=np.random.default_rng(n)
    for i,(c,x) in enumerate(((bag,0),(None,1),(0x16181b,2))): c=rgb(c) if c is not None else rgb(bag)*.62; w=np.add.outer(np.arange(112)%4<2,np.arange(112)%4<2)*.05; solid.paste(img(np.clip(c*(.92+w[...,None]+f.random((112,112,1))*.08),0,1)),(1160+x*120,776))
    M=lambda U,box:np.stack([(box[0]+U[:,0]*box[2])/W_,(box[1]+(1-U[:,1])*box[3])/H_],1); mesh=[]
    def add(P,W,t,U,tu): # one point per place and picture coordinate, normals from the welded shape
        N=normals(P,t); k,ix=np.unique(np.stack([t.ravel(),tu.ravel()],1),axis=0,return_inverse=True); return P[k[:,0]],N[k[:,0]],U[k[:,1]],W[k[:,0]],ix.reshape(-1,3)
    clip=np.clip
    mesh.append(add(C,of[1],of[2],M(clip(of[4],0,1),(0,0,1024,1024)),of[3])); U=BUV.copy(); h=np.unique(bu[ishead]); Uh=M((U-b0)/(b1-b0),(1024,0,512,512)); mesh.append(add(V,WB,bt[ishead],Uh,bu[ishead])); bn=normals(V,BT); lg=WB[:,[BI[k] for k in BI if k.split('_')[0] in('calf','thigh','foot','ball')]].sum(1)*(0 if p.get('bare_legs') else 1); V=V-bn*lg[:,None]*.014 # legs inside trousers do not show through them
    mesh.append(add(V,WB,bt[~ishead],M(U,(1024,512,256,256)),bu[~ishead]))
    mesh.append(add(drop(sh[0]),sh[1],sh[2],M(clip(sh[4],0,1),(1280,512,256,256)),sh[3])); mesh.append(add(drop(ey[0]),ey[1],ey[2],M(clip(ey[4],0,1),(1024,768,128,128)),ey[3]))
    # ---- hair and brows
    HM=item('hair',p['hair'])['material']; cut=Image.new('RGBA',(1024,1024)); hi=tex(HM['dye' if p.get('hairc') is not None and 'dye' in HM else 'diffuse']).convert('RGBA').resize((896,896),Image.LANCZOS); ha=np.asarray(hi,'f4')/255
    if p.get('hairc') is not None: l=ha[...,:3]@np.array([.3,.59,.11]); md=np.median(l[ha[...,3]>.6]); ha=np.concatenate([clip(((l/max(md,.05))**.8)[...,None]*rgb(p['hairc']),0,1),ha[...,3:]],-1)
    # colour runs out under the cut edge, so that no dark rim shows
    c_=ha[...,:3]*(ha[...,3:]>.3); a_=(ha[...,3]>.3).astype('f4'); mean=c_.sum((0,1))/max(a_.sum(),1); ha[...,:3]=np.where(ha[...,3:]>.3,ha[...,:3],mean); cut=Image.new('RGBA',(1024,1024),tuple(int(x*255) for x in mean)+(0,)); cut.paste(Image.fromarray((ha*255).astype('u1'),'RGBA'),(0,0))
    bi=np.asarray(tex(item('eyebrows',p['brow'])['material']['diffuse']).convert('RGBA').resize((128,128)),'f4')/255; bi=np.concatenate([np.ones((128,128,3))*rgb(p.get('hairc') if p.get('hairc') is not None else 0x2a1c14)*.75,clip(bi[...,3:]*1.5,0,1)],-1); cut.paste(Image.fromarray((bi*255).astype('u1'),'RGBA'),(896,0)); H1=1024
    li=np.asarray(tex('eyelashes_eyelashes01.png').convert('RGBA').resize((128,128)),'f4')/255; cut.paste(Image.fromarray((np.concatenate([li[...,:3]*.15,clip(li[...,3:]*1.4,0,1)],-1)*255).astype('u1'),'RGBA'),(896,128)); Mh=lambda U,b:np.stack([(b[0]+U[:,0]*b[2])/1024,(b[1]+(1-U[:,1])*b[3])/1024],1)
    hu=hr[4]-np.floor(hr[4].min(0)) if hr[4].max()>1.02 or hr[4].min()<-.02 else hr[4]; hm=[add(drop(hr[0]),hr[1],hr[2],Mh(clip(hu,0,1),(0,0,896,896)),hr[3]),add(drop(br[0]),br[1],br[2],Mh(clip(br[4],0,1),(896,0,128,128)),br[3])]
    if la: hm.append(add(drop(la[0]),la[1],la[2],Mh(clip(la[4],0,1),(896,128,128,128)),la[3]))
    out={'body':(join(mesh),0),'hair':(join(hm),1)}
    if p.get('bag'): out['pack'],out['straps']=[(x,0) for x in rucksack(C,of[1],of[2],jo,p)]
    print(n,p['outfit'],p['hair'],'height %.2f'%V[:13380,1].max(),{k:len(x[0][4]) for k,x in out.items()}); solid.putalpha(veil); return jo,out,solid,cut
def pieces(t,n):
    r=np.arange(n)
    while True:
        m=r[t].min(1); q=r.copy(); [np.minimum.at(q,t[:,k],m) for k in range(3)]; q=q[q]
        if (q==r).all(): return r
        r=q
def normals(P,t):
    N=np.zeros_like(P); f=np.cross(P[t[:,1]]-P[t[:,0]],P[t[:,2]]-P[t[:,0]]); [np.add.at(N,t[:,k],f) for k in range(3)]; return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
def join(L):
    o=0; r=[[],[],[],[],[]]
    for m in L:
        for k in range(4): r[k].append(m[k])
        r[4].append(m[4]+o); o+=len(m[0])
    return [np.concatenate(x) for x in r]
# ---- a day pack that fits the back it is on, and its straps over the shoulders
def rucksack(C,CW,t,jo,p):
    k=(jo[BI['neck_01']][1]-jo[BI['pelvis']][1])/.52; y1=jo[BI['neck_01']][1]-.035*k; y0=y1-.44*k; near=(abs(C[:,0])<.13*k)&(C[:,1]>y0)&(C[:,1]<y1); zb=np.percentile(C[near,2],4); X=.145*k; D=.085*k
    se=lambda a,e=.62:np.sign(a)*np.abs(a)**e
    def sw(i): return np.stack([np.full(len(i),0),i],1)
    def lump(x0,X,y0,y1,z0,D,sw,nu=28,nv=14,e=.62):
        a=np.linspace(0,2*np.pi,nu+1); b=np.linspace(-1,1,nv+1); A_,B_=np.meshgrid(a,b); r=(1-np.abs(B_)**3.6)**.42; P=np.stack([x0+X*r*se(np.sin(A_),e)*(1-.10*B_),(y0+y1)/2+(y1-y0)/2*B_,z0-D*(1+r*se(np.cos(A_),e)*(1-.12*B_))],-1).reshape(-1,3)
        i=np.arange((nu+1)*nv).reshape(nv,nu+1)[:,:-1].ravel(); T_=np.concatenate([np.stack([i,i+nu+1,i+1],1),np.stack([i+1,i+nu+1,i+nu+2],1)]); U=np.stack([(1160+sw*120+6+100*A_/(2*np.pi))/W_,(776+6+100*(B_+1)/2)/H_],-1).reshape(-1,2); Wt=np.zeros((len(P),NB),'f4'); Wt[:,BI['spine_03']]=1
        N=normals(P,T_); c=P.mean(0); 
        if ((P-c)*N).sum()<0: T_=T_[:,::-1]; N=-N
        return P,N,U,Wt,T_
    z=zb+.03; L=[lump(0,X,y0,y1,z,D,0),lump(0,X*1.03,y1-.085*k,y1+.035*k,z-.004,D*1.04,1),lump(0,X*.72,y0+.03*k,y0+.25*k,z-D*1.25,D*.55,1)]+[lump(s*X*.98,.032*k,y0+.03*k,y0+.20*k,z-D*.55,.036*k,2,14,8,.9) for s in(1,-1)]
    # straps: from the top of the bag over the shoulder, down the chest and back under the arm, laid on the cloth
    S=[]
    for s in(1,-1):
        x=s*.075*k; col=abs(C[:,0]-x)<.022*k; ys=C[col&(C[:,1]>y1-.25*k)&(C[:,1]<y1+.12*k)]; tp=ys[ys[:,1].argmax()]; path=[]
        def surf(x,y,front): # outermost cloth at that height
            m=(abs(C[:,0]-x)<.03*k)&(abs(C[:,1]-y)<.03*k); q=C[m,2]; return (q.max() if front else q.min()) if len(q) else tp[2]
        for y in np.linspace(y1-.05*k,tp[1]-.02*k,4): path.append((x,y,surf(x,y,False)-.004))
        path.append((x,tp[1]+.008,tp[2]))
        for i,y in enumerate(np.linspace(tp[1]-.02*k,y0+.13*k,10)): q=x+s*.055*k*(i/9)**1.6; path.append((q,y,surf(q,y,True)+.006))
        q=path[-1]; yb=y0+.09*k; path+= [(s*(abs(q[0])+.022*k),q[1]-.02*k,q[2]-.03*k),(s*.150*k,yb,(q[2]+z)/2),(s*X*.9,yb,z-.01)]
        path=np.array(path); path[1:-1]=(path[:-2]+2*path[1:-1]+path[2:])/4; d=np.gradient(path,axis=0); d/=np.linalg.norm(d,axis=1,keepdims=True); cx,cz=0,(zb+C[near,2].max())/2; o=np.stack([(path[:,0]-cx)*.35,np.where(path[:,1]>tp[1]-.03*k,.6,0),path[:,2]-cz],1); o-=d*(o*d).sum(1,keepdims=True); o/=np.linalg.norm(o,axis=1,keepdims=True); w=np.cross(d,o); n=len(path); h=.019*k; e=.006
        P=np.concatenate([path-w*h,path-w*h+o*e,path+w*h+o*e,path+w*h]); T_=[]
        for i in range(n-1):
            for a in range(3): u0,u1=a*n+i,(a+1)*n+i; T_+=[(u0,u0+1,u1),(u1,u0+1,u1+1)]
        T_=np.array(T_); N=normals(P,T_)
        if (N*np.concatenate([o]*4)).sum()<0: T_=T_[:,::-1]; N=-N
        U=np.stack([(1400+10+90*np.repeat(np.arange(4)/3,n))/W_,(776+10+90*np.tile(np.arange(n)/n,4))/H_],1); nn=((P[:,None]-C[None])**2).sum(-1).argmin(1); Wt=CW[nn].copy(); a_=[BI[b+'_l'] for b in('upperarm','lowerarm')]+[BI[b+'_r'] for b in('upperarm','lowerarm')]; ex=Wt[:,a_].sum(1); Wt[:,a_]=0; Wt[:,BI['spine_03']]+=ex; Wt[[j*n+n-1 for j in range(4)]]=0; Wt[[j*n+n-1 for j in range(4)],BI['spine_03']]=1; S.append((P,N,U,Wt,T_))
    return join(L),join(S)
# ---- who they are
cau,asi,afr={'caucasian':1.},{'asian':1.},{'african':1.}
F=lambda **k:k
def face(**k): # shorthand for details of the face
    r={}
    for n,w in k.items():
        for t in SHORT[n]: r[t+('incr' if w>0 else 'decr')]=abs(w)
    return r
SHORT={'nose':['nose/nose-scale-vert-'],'width':['nose/nose-scale-horiz-'],'chin':['chin/chin-height-'],'jaw':['chin/chin-width-'],'fat':['head/head-fat-'],'mouth':['mouth/mouth-scale-horiz-'],'lips':['mouth/mouth-lowerlip-volume-','mouth/mouth-upperlip-volume-'],'cheek':['cheek/l-cheek-volume-','cheek/r-cheek-volume-'],'long':['head/head-scale-vert-']}
PEOPLE=[
 dict(male=0,age=.50,muscle=.5,weight=.42,height=.52,race=cau,cup=.2,skin='young_caucasian_female',outfit='female_casualsuit01',top=0x3f7d6b,legs=None,shoes='shoes04',hair='ponytail01',hairc=0xb98a4e,eye='blue',brow='eyebrow009',bag=0xc7772b,face=face(nose=-.3,mouth=.2)),
 dict(male=0,age=.47,muscle=.45,weight=.38,height=.45,race=asi,cup=.1,skin='young_asian_female',bare_legs=1,outfit='toigo_female_suit',top=0xc8b08a,legs=0x2a2d33,shoes='shoes03',hair='toigo_blunt_bob_with_bangs',hairc=0x1d1614,eye='darkbrown',brow='eyebrow010',face=face(jaw=-.3,lips=.3)),
 dict(male=0,age=.84,muscle=.42,weight=.62,height=.42,race=cau,cup=.4,skin='old_caucasian_female',outfit='toigo_female_double-breasted_suit',top=0x6d5a7e,legs=0x4a4550,shoes='shoes05',hair='rehmanpolanski_hair_bun_brown',hairc=0xb9b6b0,eye='grey',brow='eyebrow006',face=face(cheek=.3,nose=.2)),
 dict(male=0,age=.50,muscle=.58,weight=.48,height=.56,race=afr,cup=.2,skin='young_african_female',outfit='male_casualsuit05',top=0xd9a032,legs=0x39424e,shoes='shoes04',hair='braid01',hairc=0x231712,eye='darkbrown',brow='eyebrow009',bag=0x2d6a86,face=face(mouth=.2)),
 dict(male=1,age=.88,muscle=.45,weight=.52,height=.50,race=cau,skin='old_caucasian_male',outfit='male_casualsuit03',top=0x7d8d9c,legs=0x574d40,shoes='shoes01',hair='short02',hairc=0xd6d4cf,eye='lightblue',brow='eyebrow007',face=face(nose=.4,long=.3)),
 dict(male=1,age=.66,muscle=.45,weight=.86,height=.52,race=cau,skin='middleage_caucasian_male',outfit='male_casualsuit02',top=0x8f3b32,legs=None,shoes='shoes02',hair='short01',hairc=0x4a3020,eye='brown',brow='eyebrow001',face=face(fat=.5,jaw=.4)),
 dict(male=1,age=.48,muscle=.66,weight=.45,height=.57,race=afr,skin='young_african_male',outfit='male_casualsuit04',top=0xe6e2d8,legs=0x39465a,shoes='shoes04',hair='short01',hairc=0x17110f,eye='darkbrown',brow='eyebrow002',bag=0x4c5a3a,face=face(jaw=.3)),
 dict(male=1,age=.49,muscle=.5,weight=.36,height=.52,race=asi,skin='young_asian_male',outfit='male_casualsuit06',top=0x33508a,legs=0x8a7a5c,shoes='shoes06',hair='short03',hairc=0x2a1d17,eye='brown',brow='eyebrow004',bag=0x8a2f3a,face=face(jaw=-.4,nose=-.2)),
 dict(male=0,age=.235,muscle=.5,weight=.45,height=.5,race=cau,skin='young_caucasian_female2',bare_legs=1,outfit='female_casualsuit02',top=0xd9587c,legs=None,shoes='shoes04',hair='elvs_double_mh_braid',hairc=0x8a5a30,eye='green',brow='eyebrow010',bag=0x6f4fa0,face={}),
 dict(male=0,age=.64,muscle=.5,weight=.55,height=.58,race={'caucasian':.6,'african':.4},cup=.3,skin='middleage_caucasian_female',tone=(.90,.80,.72),bare_legs=1,outfit='female_elegantsuit01',top=None,legs=None,shoes='shoes05',hair='long01',hairc=0x3b2418,eye='brown',brow='eyebrow009',face=face(nose=.3,lips=.4))]
# ---- one file for all
def write(L):
    B=bytearray(); g=dict(asset={'version':'2.0'},scene=0,scenes=[{'nodes':[]}],nodes=[],meshes=[],skins=[],materials=[],textures=[],images=[],accessors=[],bufferViews=[],buffers=[])
    def view(b): 
        while len(B)%4: B.append(0)
        g['bufferViews'].append({'buffer':0,'byteOffset':len(B),'byteLength':len(b)}); B.extend(b); return len(g['bufferViews'])-1
    def acc(a,ty,ct,mm=False):
        d={'bufferView':view(a.tobytes()),'componentType':ct,'count':len(a),'type':ty}
        if mm: d['min'],d['max']=a.min(0).tolist(),a.max(0).tolist()
        g['accessors'].append(d); return len(g['accessors'])-1
    for n,(jo,out,solid,cut) in enumerate(L):
        for im,nm,o in((solid,'folk',{'quality':78,'exact':True}),(cut,'hair',{'quality':76,'alpha_quality':80})):
            f=io.BytesIO(); im.save(f,'WEBP',method=6,**o); g['images'].append({'bufferView':view(f.getvalue()),'mimeType':'image/webp'}); g['textures'].append({'extensions':{'EXT_texture_webp':{'source':len(g['images'])-1}}}); g['materials'].append({'name':nm,'pbrMetallicRoughness':{'baseColorTexture':{'index':len(g['textures'])-1},'metallicFactor':0,'roughnessFactor':.78 if nm=='folk' else .6},**({'alphaMode':'MASK','alphaCutoff':.45,'doubleSided':True} if nm=='hair' else {})})
        b0=len(g['nodes']); g['nodes']+=[{'name':f'p{n}_{b[0]}','translation':(jo[i]-(jo[BI[b[1]]] if b[1] else 0)).tolist()} for i,b in enumerate(BONES)]
        for i,b in enumerate(BONES):
            if b[1]: g['nodes'][b0+BI[b[1]]].setdefault('children',[]).append(b0+i)
        I=np.tile(np.eye(4,dtype='f4'),(NB,1,1)); I[:,3,:3]=-jo; g['skins'].append({'joints':list(range(b0,b0+NB)),'skeleton':b0,'inverseBindMatrices':acc(I.reshape(-1,16).astype('<f4'),'MAT4',5126)}); kids=[b0]
        for k,((P,N,U,W,t),m) in out.items():
            ix=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,ix,1); w/=w.sum(1,keepdims=True); w=np.round(w*255).astype('i4'); w[:,0]+=255-w.sum(1); ix=np.where(w>0,ix,0)
            g['meshes'].append({'name':f'p{n}_{k}','primitives':[{'attributes':{'POSITION':acc(P.astype('<f4'),'VEC3',5126,True),'NORMAL':acc(N.astype('<f4'),'VEC3',5126),'TEXCOORD_0':acc(U.astype('<f4'),'VEC2',5126),'JOINTS_0':acc(ix.astype('u1'),'VEC4',5121),'WEIGHTS_0':acc(w.astype('u1'),'VEC4',5121)},'indices':acc(t.astype('<u4').ravel(),'SCALAR',5125),'material':2*n+m}]}); g['accessors'][g['meshes'][-1]['primitives'][0]['attributes']['WEIGHTS_0']]['normalized']=True
            kids.append(len(g['nodes'])); g['nodes'].append({'name':f'p{n}_{k}','mesh':len(g['meshes'])-1,'skin':n})
        g['nodes'].append({'name':f'p{n}','children':kids}); g['scenes'][0]['nodes'].append(len(g['nodes'])-1)
    g['extensionsUsed']=['EXT_texture_webp']; g['buffers']=[{'byteLength':len(B)}]; j=json.dumps(g).encode(); j+=b' '*(-len(j)%4); B+=b'\0'*(-len(B)%4); open(OUT,'wb').write(struct.pack('<III',0x46546C67,2,28+len(j)+len(B))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(B),0x004E4942)+bytes(B))
if __name__=='__main__':
    write([person(i,p) for i,p in enumerate(PEOPLE)])
