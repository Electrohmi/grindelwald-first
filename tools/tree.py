"""Alpine spruces, unit height, built from about a thousand branchlets each (bough.py), not from whole boughs: a bough as one card shows its own straight outline. tree.py OUT.json
Every branchlet is one quad, four points in a row. They are written in random order, so that any first part of the list is a thinner version of the same tree (veg.js thins it with distance and widens what is left)."""
import sys,math,random,json,base64
import numpy as np
CELL=[(i%4*256/1024,1-(i//4+1)*512/1024) for i in range(8)]
def unit(v): return v/max(1e-9,np.linalg.norm(v))
def build(base,rad,whorls,per,seed,thin,want):
    R=random.Random(seed); out=[]
    crown=lambda h:rad*(max(0.,1-(h-base)/(1-base))**.84*.95+.05)
    def card(p,d,side,l,w,cell,shade): # foot, direction, across
        side=unit(side-d*np.dot(side,d)); n=np.cross(d,side); n=n if n[1]>0 else -n; u,v=CELL[cell]; q=[]
        for a,b in((-.5,0),(.5,0),(.5,1),(-.5,1)):
            x=p+side*(a*w)+d*(b*l); h=min(1,max(0,x[1])); c=unit(np.array((x[0]*3.2,.50+.40*h,x[2]*3.2)))
            f=math.hypot(x[0],x[2])/max(.02,crown(h)); s=(.26+.74*min(1,f)**.95)*shade*(.84+.22*h); q.append((x,unit(c+.38*n),(u+(a+.5)*.246+.002,v+b*.496+.002),s))
        return q
    up=np.array((0.,1,0))
    for w in range(whorls):
        f=w/(whorls-1); y=base+(1-base-.05)*f**.92; n=per if f<.8 else max(4,per-1)
        for k in range(n):
            if R.random()<thin*(1-f): continue
            a=k/n*2*math.pi+w*2.4+R.uniform(-.35,.35); yy=y+R.uniform(-.55,.55)*(1-base)/whorls; l=crown(yy)*R.uniform(.72,1.14); pit=-.30+.90*f+R.uniform(-.14,.14) if f<.9 else .7
            o=np.array((math.sin(a),0,math.cos(a))); s=np.array((math.cos(a),0,-math.sin(a))); dr=.34*(1-f)
            path=lambda t:np.array((0,yy,0))+o*(l*t*math.cos(pit))+up*(l*(math.sin(pit)*t-dr*t*t+.22*max(0,t-.55)))
            m=max(2,round(l/rad*8.2)); size=.030+l*.36
            for i in range(m):
                t=.10+.84*(i+R.uniform(.1,.9))/m; p=path(t); fw=unit(path(min(1.05,t+.1))-path(t-.05)); sd=1 if (i+k)%2 else -1; hang=R.random()<.30*(1-f*.8)
                if hang: d=unit(-up+fw*.35+s*sd*R.uniform(-.5,.5)); c=R.choice((5,6)); ax=unit(fw+s*R.uniform(-.8,.8)); L=size*R.uniform(.70,1.05)
                else: d=unit(fw*R.uniform(.45,1.)+s*sd*R.uniform(.35,.95)-up*R.uniform(.05,.40)*(1-f)); c=R.randrange(5); ax=unit(np.cross(d,up)+up*R.uniform(-.75,.75)); L=size*(1.12-.45*t)*R.uniform(.80,1.2)
                out.append(card(p,d,ax,L,L*(.60 if hang else .66),c,R.uniform(.84,1.12)*(.86 if hang else 1)))
            t=.80; d=unit(path(1.)-path(.7)); out.append(card(path(t),d,s+up*R.uniform(-.5,.5),size*.95,size*.62,R.randrange(5),1.06)) # the tip of the limb
    R.shuffle(out)
    top=[card(np.array((0,.905,0)),up,np.array((math.cos(a),0,math.sin(a))),.105,.050,7,1.) for a in(0,math.pi/3,2*math.pi/3)]
    return top+out[:want-3]
# name: base of the crown, radius, whorls, limbs per whorl, seed, missing limbs, branchlets
KIND={'full':(.085,.200,25,7,3,.0,1150),'tall':(.27,.150,21,6,5,.08,820),'slim':(.095,.150,28,6,11,.04,1050)}
out={}
for k,(b,ra,w,p,s,t,want) in KIND.items():
    Q=[v for c in build(b,ra,w,p,s,t,want) for v in c]; V=np.array([v[0] for v in Q]); N=np.array([v[1] for v in Q]); U=np.array([v[2] for v in Q]); C=np.array([v[3] for v in Q]); lo=V.min(0); e=(V.max(0)-lo).max(); by=lambda a:np.frombuffer(a.tobytes(),'u1')
    q=np.concatenate([by(np.round((V-lo)/e*65535).astype('<u2')),by(np.round(N*127).astype('i1')),by(np.round(U*65535).astype('<u2')),np.round(np.clip(C,0,1.1)/1.1*255).astype('u1')])
    out[k]={'n':len(V),'lo':[round(float(v),6) for v in lo],'e':round(float(e),6),'v':base64.b64encode(q.tobytes()).decode()}; print(k,len(V)//4,'branchlets, radius',round(float(np.hypot(V[:,0],V[:,2]).max()),3),'low',lo[1].round(3),'top',V.max(0)[1].round(3))
open(sys.argv[1],'w').write(json.dumps(out)); print(len(json.dumps(out)))
