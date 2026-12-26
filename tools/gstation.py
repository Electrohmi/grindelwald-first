"""Grindelwald station and the hotels in front of it. usage: gstation.py RAW out.glb [preview_prefix]
Walls and roofs are the surveyed polygons of swissBUILDINGS3D 3.0, platform and canopy follow the 10 cm aerial photo; colours, balconies, windows and lettering were laid out by eye after photographs."""
import sys,os,pickle,math,numpy as np,tifffile,tempfile
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy;from bl import *
from PIL import Image
RAW,OUT=sys.argv[1:3];O=np.array([-1460.,1034.,2140.]);reset();rng=np.random.default_rng(5)
T_={(e,n):tifffile.imread(f'{RAW}/rail/d_{e}_{n}.tif') for e in(2645,) for n in(1163,)}
gnd=lambda x,z:float(T_[2645,1163][min(1999,max(0,int((z-2000)*2))),min(1999,max(0,int((x+2000)*2)))])-O[1]
# textures, mesh collector, walls and roofs are those of the summit buildings
_s=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'summit.py')).read();exec(_s[_s.index('# ---------- small tiling'):_s.index('\nhd=np')]);EXTRA=[]
def load():
    r={}
    for i,a,s in pickle.load(open(RAW+'/grindelwald.pkl','rb')):
        r[i[-6:]]=[(n,p[:,[0,2,1]]-O) for k,n in(('R','Roof'),('W','Wall'),('G','Ground')) for p in s[k]]
    return r
B=load()
if len(sys.argv)<4 and OUT=='list':
    for k in sys.argv[3:] or('95763B','480BBB','E4673D','F6E3F3','441580','BAD6E6','A87FA3','C68526'):
        print(k)
        for w in walls(B[k]):
            if (w.u1-w.u0)*(w.y1-w.y0)>14: c=w.at((w.u0+w.u1)/2,0)+O;print('   to',{(0,-1):'N',(1,0):'E',(0,1):'S',(-1,0):'W'}.get((round(w.n[0]*.8),round(w.n[2]*.8)),'?'),np.round(w.n[[0,2]],2),'at',c[[0,2]].round(1),'len',round(w.u1-w.u0,1),'y',round(w.y0+O[1],1),round(w.y1+O[1],1),'ground',round(gnd(c[0]+w.n[0],c[2]+w.n[2])+O[1],1))
    sys.exit()
CREAM=mat('cream',0xe9dcb8,.9);CHAL=mat('chalet',0xe8dfc8,.9);YELL=mat('regina',0xe0b983,.9);YELL2=mat('reginatrim',0xf0dfbd,.9);WHT=mat('plasterwhite',0xeceae4,.9);GRY=mat('plastergrey',0xc9c8c2,.9);MINT=mat('mint',0xc3cdb0,.9)
DKT=tmat('darktimber',timber((.13,.085,.06),(.22,.145,.10)),.85,2.1);OX=mat('oxblood',0x5b2a25,.7);BROWN=mat('brown',0x4c3024,.8);ORAN=mat('honey',0xb0702f,.7);IRON=mat('iron',0x1d1f21,.6);GREEN=mat('shutgreen',0x3f6b4a,.7);REDS=mat('shutred',0xa02b25,.7);WF=mat('whiteframe',0xeeeeea,.6);STN=mat('sandstone',0xa58b70,.9);AWN=mat('awning',0x2f7d64,.8);SIGN=mat('signblue',0x12408a,.5);LEAF=mat('leaf',0x3e6a2c,.95);FLO=[mat('flower'+str(i),c,.9) for i,c in enumerate((0xc4262c,0xd9548f,0xe8e2e6))]
TILE=tmat('tiles',np.clip(slate()*np.array([1.05,.72,.56])/.475*.47,0,1),.85,2.6);BRT=tmat('browntiles',np.clip(slate()*np.array([.80,.60,.50]),0,1),.85,2.6);GRT=ROOF
A=lambda y:y-O[1]
def near(w,x,z,r=2.): c=w.c+O;return math.hypot(c[0]-x,c[2]-z)<r
def slat(m,c,w,a,b,t):
    """an upright seen from the front and the back only"""
    for k in(1,-1):
        o=c+w.n*t/2*k;q=[o-w.u*a/2-Y*b/2,o+w.u*a/2-Y*b/2,o+w.u*a/2+Y*b/2,o-w.u*a/2+Y*b/2];face(m,q[::k])
def tuft(m,c,r):
    a=rng.uniform(0,2);p=[c+np.array([math.cos(a+k*2.094)*r,-r*.5,math.sin(a+k*2.094)*r]) for k in range(3)]+[c+Y*r*.9]
    for i in range(3): face(m,[p[i],p[3],p[(i+1)%3]])
def flowers(w,u,y,l,d):
    blk(BROWN,w.at(u,y,d),w.u,l,.18,.22)
    for i in range(max(2,int(l/.24))): tuft(FLO[rng.integers(3)] if rng.random()<.45 else LEAF,w.at(u-l/2+(i+.5)*.24+rng.uniform(-.04,.04),y+.14+rng.uniform(-.10,.12),d+rng.uniform(-.06,.14)),rng.uniform(.13,.20))
def rows(w,y0,fh,n,bay,ww,wh,sill,lo=0,frame=WF,bars=1,cross=0,shut=None,pane=None,margin=.5,off=0.,skip=None):
    """windows in rows wherever the surveyed wall has room; returns the free bays of every storey"""
    L=w.u1-w.u0-2*margin;k=max(1,int(L/bay+.12));b=L/k if L/k<bay*1.35 else bay;s=w.u0+margin+(L-b*k)/2+off;out=[]
    for f in range(lo,n):
        y=y0+f*fh+sill;r=[]
        for i in range(k):
            u=s+(i+.5)*b
            if w.full(u-ww/2-.12,u+ww/2+.12,y-.15,y+wh+.12) and (skip is None or not skip(u,f)): w.win(u-ww/2,u+ww/2,y,y+wh,bars,cross,.08,frame,shut);r.append(i)
        out.append((f,r,s,b))
    return out
def balconies(w,B_,y0,fh,m,depth=1.25,floors=None,style='solid',fin=None,flow=0.,slab=WHT,join=True):
    for f,r,s,b in B_:
        if floors is not None and f not in floors or not r: continue
        y=y0+f*fh;run=[];g=[]
        for i in r:
            if g and i==g[-1]+1 and join: g.append(i)
            else: g=[i];run.append(g)
        for g in run:
            a,c=s+g[0]*b+(0 if join else .12),s+(g[-1]+1)*b-(0 if join else .12);u=(a+c)/2;l=c-a
            blk(slab,w.at(u,y-.09,depth/2),w.u,l,.18,depth)
            if style=='solid': blk(m,w.at(u,y+.46,depth),w.u,l,.86,.07);[blk(m,w.at(q,y+.46,depth/2),w.n,depth,.86,.06) for q in(a+.04,c-.04)]
            if style=='slats':
                for h in(.12,.32,.52,.72,.94): blk(m,w.at(u,y+h,depth),w.u,l,.13,.05);[blk(m,w.at(q,y+h,depth/2),w.n,depth,.13,.05) for q in(a+.04,c-.04)]
            if style=='iron':
                blk(m,w.at(u,y+1.0,depth),w.u,l,.05,.05);blk(m,w.at(u,y+.12,depth),w.u,l,.04,.04)
                for q in np.arange(a+.06,c,.17): slat(m,w.at(q,y+.55,depth),w,.045,.86,.02)
                for q in(a+.04,c-.04): blk(m,w.at(q,y+.55,depth/2),w.n,depth,.86,.02)
            if style=='carved':
                blk(m,w.at(u,y+.95,depth),w.u,l,.09,.10);blk(m,w.at(u,y+.14,depth),w.u,l,.09,.07)
                for q in np.arange(a+.1,c,.19): slat(m,w.at(q,y+.52,depth),w,.13,.78,.035)
                for q in(a+.04,c-.04): blk(m,w.at(q,y+.52,depth/2),w.n,depth,.8,.05)
            if flow:
                for i in g:
                    if rng.random()<flow: flowers(w,s+(i+.5)*b,y+.98,b*.62,depth+.14)
def fins(w,s,b,ks,y0,top,depth,m=WHT,t=.22):
    for k in ks:
        u=s+k*b;y1=y0
        while y1<top and w.has(min(max(u,w.u0+.02),w.u1-.02),y1+.25): y1+=.25
        if y1-y0>2: blk(m,w.at(u,(y0+y1)/2,depth/2),w.u,t,y1-y0,depth)
rep=[]
# ---------- Hotel Dorfblick: two timber gables above white walls, oxblood balconies between white fins, a white middle with brown window bands
D=B['E4673D']+B['F6E3F3'];y0=A(1035.0);fh=2.85;ga=A(1034.8)
roofs(D,GRT,.34,BROWN,under=DKT,flat=lambda p:GRAVEL)
for w in walls(D):
    n=w.n;north=n[2]<-.9;big=(w.u1-w.u0)*(w.y1-w.y0)>14;mid=near(w,-1478.4,2155.3)
    top=[(A(1046.4),WHT),(99,DKT)] if not mid else [(99,WHT)]
    w.draw(top)
    if not big: continue
    if mid:
        r=rows(w,y0,fh,5,1.9,1.05,1.35,.85,1,WF)
        for f,g,s,b in r:
            if g: blk(OX,w.at((w.u0+w.u1)/2,y0+f*fh+1.5,.012),w.u,w.u1-w.u0-2.4,1.5,.02)
        lettering('dorfblick hotel',.66,w,(w.u0+w.u1)/2,y0+3.93*fh,RED,.12);rows(w,y0,fh,1,2.6,2.1,2.2,.2,0,BROWN,1);continue
    if north and w.y1>A(1047):
        east=w.c[0]+O[0]>-1480;bay=4.6 if east else 3.4;r=rows(w,y0,fh,6,bay,2.5 if east else 2.3,1.9,.25,1,WF,2,skip=(lambda u,f:False))
        balconies(w,r,y0,fh,OX,1.25,(2,3,4,5),'solid',flow=.8)
        if r: fins(w,r[0][2],r[0][3],range(0,int(round((w.u1-w.u0-1)/r[0][3]))+1),A(1034.8),A(1053),1.35)
        rows(w,y0,fh,7,2.2,1.0,1.2,.9,6,WF);rows(w,y0,fh,1,2.6,2.1,2.2,.2,0,BROWN,1)
    elif w.y1>A(1040): 
        r=rows(w,y0-fh*(1 if n[2]>.9 else 0),fh,8,3.2,1.5,1.4,.9,0,WF)
        if n[2]>.9: balconies(w,r,y0-fh,fh,OX,1.2,(2,3,4,5),'solid',flow=.5)
    else: rows(w,y0-.6,fh,2,2.6,1.8,1.9,.4,0,BROWN,2)
# ---------- Grand Hotel Edelweiss
R_=B['480BBB'];roofs(R_,TILE,.4,YELL2,flat=lambda p:GRAVEL,under=YELL2);y0=A(1030.2);fh=3.3
for w in walls(R_):
    w.draw([(A(1032.6),STN),(A(1046.2),YELL),(99,TILE)])
    if (w.u1-w.u0)*(w.y1-w.y0)<14: continue
    r=rows(w,y0,fh,7,2.9,1.15,1.85,.8,0,WF,1,1);L=w.u1-w.u0
    for f,g,s,b in r:
        for i in g:
            if f<5: u=s+(i+.5)*b;blk(YELL2,w.at(u,y0+f*fh+2.86,.07),w.u,1.65,.22,.16);blk(YELL2,w.at(u,y0+f*fh+.70,.07),w.u,1.5,.12,.18)
    balconies(w,[(f,g[1::3] if len(g)>3 else g[:1],s,b) for f,g,s,b in r],y0,fh,IRON,1.1,(2,3,4),'iron',slab=YELL2,flow=.5,join=False)
    for y in(A(1033.4),A(1046.1)):
        if w.has((w.u0+w.u1)/2,y): blk(YELL2,w.at((w.u0+w.u1)/2,y,.10),w.u,L,.3,.24)
    if near(w,-1445.2,2178.5,3): lettering('EDELWEISS',.8,w,(w.u0+w.u1)/2,A(1047.3),WHT,.2)
# ---------- cream chalet with red shutters beside the hotel
C_=B['441580'];roofs(C_,TILE,.28,BROWN);y0=A(1032.6);fh=2.8
for w in walls(C_):
    w.draw([(A(1032.2),STONE),(A(1041.2),CHAL),(99,WOOD)])
    if (w.u1-w.u0)*(w.y1-w.y0)<14: continue
    r=rows(w,y0-fh,fh,5,2.5,1.0,1.45,.8,0,WF,1,1,REDS)
    if w.n[2]<-.8 and w.u1-w.u0>8: lettering('RESTAURANT',.55,w,(w.u0+w.u1)/2,y0+2.72,GREEN,.1)
# ---------- station building: two storeys, cream, green shutters, a wide roof with a small turret
S_=B['95763B'];roofs(S_,BRT,.26,BROWN);y0=A(1034.4);fh=3.3
for w in walls(S_):
    w.draw([(A(1034.9),STN),(A(1040.4),CREAM),(99,WOOD)])
    if (w.u1-w.u0)*(w.y1-w.y0)<14: continue
    rows(w,y0,fh,1,2.9,1.7,2.2,.15,0,BROWN,1,1);r=rows(w,y0,fh,2,2.5,1.05,1.45,.75,1,WF,1,1,GREEN);rows(w,y0,fh,3,2.5,.9,1.1,.6,2,WF)
    if w.u1-w.u0>9:
        L=w.u1-w.u0;u=(w.u0+w.u1)/2;blk(DARK,w.at(u,A(1037.45),1.35),w.u,L+.6,.12,2.7);blk(SIGN,w.at(u,A(1037.45),2.72),w.u,L+.6,.36,.06)
        for q in np.linspace(w.u0+.4,w.u1-.4,max(2,int(L/4.5)+1)): blk(IRON,w.at(q,A(1035.9),2.45),w.u,.14,3.0,.14)
        lettering('Grindelwald',.30,w,u,A(1037.45),WHITE,2.78)
        if w.n[0]<-.8: blk(SIGN,w.at(u,A(1040.75),.12),w.u,4.6,.72,.08);lettering('Grindelwald',.62,w,u,A(1040.75),WHITE,.2);lettering('1034 m ü. M.',.26,w,u,A(1040.2),BROWN,.14)
c=np.array([-1441.5,0,2150.])-O*[1,0,1];top=max(p[:,1].max() for t,p in S_ if t.startswith('Roof'));blk(CREAM,c+Y*(top+.3),[.99,0,.14],1.3,1.8,1.3);blk(BROWN,c+Y*(top+.7),[.99,0,.14],1.36,.5,1.36)
for q in(0,1,2,3):
    a=math.pi/4+q*math.pi/2+.14;b=a+math.pi/2;face(BRT,[c+Y*(top+1.2)+np.array([math.cos(a),0,math.sin(a)])*1.25,c+Y*(top+2.5),c+Y*(top+1.2)+np.array([math.cos(b),0,math.sin(b)])*1.25][::1]);face(BRT,[c+Y*(top+1.2)+np.array([math.cos(b),0,math.sin(b)])*1.25,c+Y*(top+2.5),c+Y*(top+1.2)+np.array([math.cos(a),0,math.sin(a)])*1.25])
# ---------- Hotel Zum Adler: long black balconies on a cream front, everything glazed at street level
def street(w,name,y0,col,size,band=WHT,ink=BROWN,awn=None,post=None,h=3.4):
    L=w.u1-w.u0;u=(w.u0+w.u1)/2;k=max(1,round(L/3));b=L/k
    for i in range(k): w.win(w.u0+b*i+.25,w.u0+b*(i+1)-.25,y0+.35,y0+2.75,1,0,.1,IRON)
    if post:
        for i in range(k+1): blk(post,w.at(w.u0+b*i,y0+1.5,.25),w.u,.5,3.1,.5)
    blk(band,w.at(u,y0+h,.75),w.u,L,.95,1.5)
    if awn: face(awn,[w.at(w.u0,y0+h-.5,1.5),w.at(w.u1,y0+h-.5,1.5),w.at(w.u1,y0+h-1.0,2.7),w.at(w.u0,y0+h-1.0,2.7)]);face(awn,[w.at(w.u0,y0+h-.5,1.5),w.at(w.u1,y0+h-.5,1.5),w.at(w.u1,y0+h-1.0,2.7),w.at(w.u0,y0+h-1.0,2.7)][::-1])
    for i,s in enumerate(name): lettering(s,size,w,w.u0+L*(i+.5)/len(name),y0+h,ink,1.56)
K_=B['BAD6E6'];roofs(K_,GRT,.3,WHT,flat=lambda p:GRAVEL,under=WHT);y0=A(1035.0);fh=2.95
for w in walls(K_):
    w.draw([(99,CREAM)])
    if (w.u1-w.u0)*(w.y1-w.y0)<14 or w.y0>A(1045): continue
    front=w.n[2]>.9 or w.n[0]<-.9;gy=y0+(0 if front else 1);r=rows(w,gy+.6,fh,7,2.7,1.5,1.75,.45,1,WF,1)
    if front: balconies(w,r,gy+.6,fh,IRON,1.15,(1,2,3,4,5),'iron',flow=.75,slab=CREAM)
    if w.n[2]>.9 and w.y0<A(1036) and w.u1-w.u0>9: street(w,['Restaurant Zum Adler','Hotel Zum Adler'] if w.u1-w.u0>18 else ['Hotel Zum Adler'],y0,CREAM,.62,WHT,BROWN)
# ---------- Hotel Firnblick: grey-white, six storeys of dark slatted balconies, red script on the white fascia; its neighbour in honey-coloured timber
for key,base in(('A87FA3',1035.0),('C68526',1035.6)):
    H_=B[key];roofs(H_,GRT,.3,WHT if key[0]=='A' else ORAN,flat=lambda p:GRAVEL,under=WHT);y0=A(base);fh=2.9;m=(BROWN,'slats') if key[0]=='A' else (ORAN,'carved')
    for w in walls(H_):
        w.draw([(99,WHT if key[0]=='A' else MINT)])
        if (w.u1-w.u0)*(w.y1-w.y0)<14 or w.y0>A(1045): continue
        r=rows(w,y0+1.1,fh,7,2.8,1.6,1.85,.3,1,WF,1);front=w.n[2]>.9
        if front or w.n[0]<-.9: balconies(w,r,y0+1.1,fh,m[0],1.3,(1,2,3,4,5),m[1],flow=.3 if key[0]=='A' else .7)
        if front and w.u1-w.u0>9: street(w,['Hotel Firnblick','Sport Brunner'] if key[0]=='A' else ['Hotel'],y0,WHT,.85,WHT,RED,AWN if key[0]=='A' else None,STN,3.6)
# ---------- out
objs=[]
for n,(m,v,f_,uv) in C.items():
    me=bpy.data.meshes.new(n);me.from_pydata(v,[],f_);l=me.uv_layers.new(name='UV');l.data.foreach_set('uv',np.array(uv,'f').ravel());objs.append(obj(me,m,n))
root=group('grindelwald',objs+EXTRA)
export(OUT,export_image_format='JPEG',export_jpeg_quality=74,export_vertex_color='NONE')
if len(sys.argv)>3:
    for i,(cx,cy,cz,lx,ly,lz) in enumerate([(-1505,1043,2104,-1478,1042,2155),(-1425,1040,2120,-1452,1040,2160),(-1408,1037,2172,-1372,1043,2130)]):
        if len(sys.argv)>4 and str(i) not in sys.argv[4]: continue
        render(f'{sys.argv[3]}{i}.jpg',P(*(np.array([cx,cy,cz])-O)),P(*(np.array([lx,ly,lz])-O)),1000,600,28,10)
