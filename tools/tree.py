"""Alpine spruces, unit height, built from whole boughs (bough.py). Each bough is a drooping folded card with a curtain of branchlets under it. near and mid have every bough in the same place, mid with fewer folds. tree.py OUT.json"""
import sys,math,random,json,struct,base64
import numpy as np
A=[(4/1024,396/1024,.004,.996),(404/1024,796/1024,.004,.996)]; CU=(806/1024,1018/1024,.995,.50); LD=(804/1024,1020/1024,.004,.370) # u0,u1,v foot,v tip (v up)
def rot(ax,a):
    c,s=math.cos(a),math.sin(a); return np.array({'x':[[1,0,0],[0,c,-s],[0,s,c]],'y':[[c,0,s],[0,1,0],[-s,0,c]],'z':[[c,-s,0],[s,c,0],[0,0,1]]}[ax])
def build(base,rad,whorls,per,near,seed,thin=0.):
    V,N,C,UV,F=[],[],[],[],[]
    def grid(P,uv,h,shade): # P[i][j] points, y up
        b=len(V); m=len(P[0])
        for i,row in enumerate(P):
            for j,p in enumerate(row):
                x,z,y=p; d=math.hypot(x,z); n=np.array((x*3.,.55+.4*h,z*3.)); n/=np.linalg.norm(n); s=(.30+.70*min(1,(d/(rad*max(.10,(1-h))**.85+.004)))**.9)*shade*(.86+.22*h)
                V.append((x,y,z)); N.append(n); C.append((s,s,s)); UV.append(uv[i][j])
        for i in range(len(P)-1):
            for j in range(m-1): a=b+i*m+j; F.extend((a,a+1,a+m+1,a,a+m+1,a+m))
    for w in range(whorls):
        f=w/(whorls-1); y=base+(1-base-.045)*f**.90; L=rad*(max(0.,1-f)**.82*.95+.06)*(1. if f>.10 else .76+2.4*f)
        n=per if f<.80 else max(4,per-2)
        for k in range(n):
            r=random.Random(seed*7919+w*131+k)
            if r.random()<thin*(1-f): continue
            a=k/n*2*math.pi+w*2.4+r.uniform(-.32,.32); l=L*r.uniform(.80,1.15); yy=y+r.uniform(-.55,.55)*(1-base)/whorls; pit=(-.34+.95*f+r.uniform(-.12,.12)) if f<.88 else .72+r.uniform(-.1,.2) # low limbs hang, the top reaches up
            M=rot('z',a)@rot('x',pit)@rot('y',r.uniform(-.22,.22)); u0,u1,v0,v1=A[r.random()<.5]; W=l*(.36 if f<.8 else .42); ns=4 if near else 2; dr=.30*(1-f); up=.13
            path=lambda t:np.array((0,l*t,l*(up*t-dr*t*t+.16*max(0,t-.6)))) # sags, then the tip lifts again
            P=[]; uv=[]
            for i in range(ns+1):
                t=i/ns; q=path(t); row=[]
                for j in(-1,0,1): row.append(M@(q+np.array((j*W,0,-abs(j)*W*.55)))+np.array((0,0,yy)))
                P.append(row); uv.append([(u0+(u1-u0)*(j*.5+.5),v0+(v1-v0)*t) for j in(-1,0,1)])
            grid(P,uv,f,1.)
            if f<.90: # the curtain hangs straight down, whatever the limb does
                P=[[],[]]; uv=[[],[]]; m=(3 if near else 1); hh=l*.40*(1-.35*f); c0=r.uniform(0,.35); T0,T1=.12,.93
                for i in range(m+1): t=T0+(T1-T0)*i/m; q=M@path(t)+np.array((0,0,yy)); s=CU[0]+(CU[1]-CU[0])*(i/m); P[0].append(q+np.array((0,0,.012*l))); P[1].append(q-np.array((0,0,hh*(1-.45*abs(2*t-1))))); uv[0].append((s,CU[2])); uv[1].append((s,CU[2]+(CU[3]-CU[2])*(1-.45*abs(2*t-1))))
                grid(P,uv,f,.80)
    for k in range(3 if near else 2):
        a=k*math.pi/(3 if near else 2); u0,u1,v0,v1=LD; grid([[(-.019*math.cos(a),-.019*math.sin(a),.915),(.019*math.cos(a),.030*math.sin(a),.915)],[(-.019*math.cos(a),-.019*math.sin(a),1.),(.019*math.cos(a),.030*math.sin(a),1.)]],[[(u0,v0),(u1,v0)],[(u0,v1),(u1,v1)]],1,1.)
    return [np.array(q,'f4') for q in(V,N,UV,C)]+[np.array(F,'u2')]
# name: base of the crown, radius, whorls, limbs per whorl, seed, missing limbs
KIND={'full':(.045,.198,24,6,3,.0),'tall':(.27,.152,21,5,5,.10),'slim':(.075,.150,27,5,11,.05)}
out={}
for k,(b,ra,w,p,s,t) in KIND.items():
    for lod in(1,0):
        V,N,U,C,F=build(b,ra,w,p,lod,s,t); lo=V.min(0); e=(V.max(0)-lo).max(); name=f'{k}_{"near" if lod else "mid"}'
        q=np.concatenate([np.round((V-lo)/e*65535).astype('<u2').tobytes() and np.frombuffer(np.round((V-lo)/e*65535).astype('<u2').tobytes(),'u1'),np.frombuffer(np.round(N*127).astype('i1').tobytes(),'u1'),np.frombuffer(np.round(U*65535).astype('<u2').tobytes(),'u1'),np.frombuffer(np.round(np.clip(C[:,0],0,1.1)/1.1*255).astype('u1').tobytes(),'u1')])
        out[name]={'n':len(V),'lo':[round(float(v),6) for v in lo],'e':round(float(e),6),'v':base64.b64encode(q.tobytes()).decode(),'i':base64.b64encode(F.astype('<u2').tobytes()).decode()}; print(name,len(V),'points',len(F)//3,'triangles','radius',round(float(np.hypot(V[:,0],V[:,2]).max()),3))
open(sys.argv[1],'w').write(json.dumps(out)); print(len(json.dumps(out)))
