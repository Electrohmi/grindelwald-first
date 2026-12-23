"""One clean cycle of walking and running from CMU motion capture (mocap.cs.cmu.edu, free to use) -> web/data/gait.json
usage: gait.py WALK.bvh RUN.bvh OUT.json"""
import sys,json,re,numpy as np
NF=32
def load(f):
    L=open(f).read().split('\n');J=[];st=[];i=0;ch=0
    while 'MOTION' not in L[i]:
        t=L[i].split()
        if t and t[0] in('ROOT','JOINT'): J.append(dict(n=t[1],p=st[-1] if st else -1,c=None));cur=len(J)-1
        elif t and t[0]=='End': cur=None
        elif t and t[0]=='{': st.append(cur)
        elif t and t[0]=='}': st.pop()
        elif t and t[0]=='OFFSET' and st[-1] is not None: J[st[-1]]['o']=np.array(t[1:4],float)
        elif t and t[0]=='CHANNELS': J[st[-1]]['c']=(ch,int(t[1]));ch+=int(t[1])
        i+=1
    n=int(L[i+1].split()[1]);M=np.array([l.split() for l in L[i+3:i+3+n]],float)
    def rot(a,k):
        a=np.radians(a);c,s=np.cos(a),np.sin(a);R=np.zeros((len(a),3,3));x,y={0:(1,2),1:(2,0),2:(0,1)}[k];R[:,k,k]=1;R[:,x,x]=R[:,y,y]=c;R[:,x,y]=-s;R[:,y,x]=s;return R
    W={}
    P={}
    for j,q in enumerate(J):
        a,k=q['c'];r=M[:,a+k-3:a+k];R=rot(r[:,0],2)@rot(r[:,1],1)@rot(r[:,2],0)
        if q['p']<0: W[j]=R;P[j]=M[:,:3]
        else: W[j]=W[q['p']]@R;P[j]=P[q['p']]+W[q['p']]@q['o']
    return {q['n']:P[j] for j,q in enumerate(J)}
def cycle(f):
    P=load(f);h=P['Hips'];n=len(h);d=h[int(n*.85)]-h[int(n*.15)];d[1]=0;d/=np.linalg.norm(d);left=np.cross([0,1,0],d);B=np.stack([left,[0,1,0],d])
    P={k:v@B.T for k,v in P.items()};h=P['Hips'];fz=(P['LeftFoot']-h)[:,2];from_=[i for i in range(4,n-4) if fz[i]==fz[max(0,i-20):i+21].max()]
    best=min(((a,b) for a in from_ for b in from_ if b-a>50),key=lambda ab:sum(np.abs((P[k][ab[0]]-h[ab[0]])-(P[k][ab[1]]-h[ab[1]])).sum() for k in P));a,b=best
    if b-a>190: b=next(x for x in from_ if x>a+50)
    leg=np.linalg.norm(P['LeftUpLeg'][0]-P['LeftLeg'][0])+np.linalg.norm(P['LeftLeg'][0]-P['LeftFoot'][0]);T=(b-a)/120
    adv=h[b]-h[a];t=np.linspace(0,1,NF+1)[:-1]
    def S(v):  # sample, closing the loop
        x=np.arange(n);o=np.stack([np.interp(a+t*(b-a),x,v[:,k]) for k in range(3)],-1);gap=v[b]-v[a];return o-gap*(t[:,None]-.0)
    H=S(h);mz=H.mean(0);D={k:S(P[k]-h)+H for k in P};D={k:(v-[mz[0],0,mz[2]])/leg for k,v in D.items()}
    fl=min(np.minimum(D['LeftFoot'][:,1],D['RightFoot'][:,1]));U=lambda v:v/np.linalg.norm(v,axis=-1,keepdims=True)
    toe=min(min(D['LeftToeBase'][:,1]),min(D['RightToeBase'][:,1]))
    o={}
    o['hip']=(D['LeftUpLeg']+D['RightUpLeg'])/2-[0,fl,0]
    for s,c in(('Left','l'),('Right','r')):
        o['ank_'+c]=D[s+'Foot']-[0,fl,0];o['knee_'+c]=U(D[s+'Leg']-(D[s+'UpLeg']+D[s+'Foot'])/2);o['toe_'+c]=U(D[s+'ToeBase']-D[s+'Foot']);o['ua_'+c]=U(D[s+'ForeArm']-D[s+'Arm']);o['fa_'+c]=U(D[s+'Hand']-D[s+'ForeArm'])
    o['pl']=U(D['LeftUpLeg']-D['RightUpLeg']);o['pu']=U(D['Spine']-D['Hips']);o['cl']=U(D['LeftArm']-D['RightArm']);o['cu']=U(D['Neck']-D['Spine'])
    print(f,'frames',a,b,'T',round(T,2),'stride/leg',round(adv[2]/leg,2),'~m/s',round(adv[2]/leg*.86/T,2),'hip y',o['hip'][:,1].min().round(3),o['hip'][:,1].max().round(3),'close',np.abs(P['RightHand'][a]-h[a]-P['RightHand'][b]+h[b]).max()/leg)
    print('  ank_l y',o['ank_l'][:,1].round(2)[::4],'z',(o['ank_l'][:,2]).round(2)[::4],'toe y',o['toe_l'][:,1].round(2)[::4],'fa',o['fa_l'][::8].round(2).tolist())
    return dict(T=round(T,3),L=round(float(adv[2]/leg),4),**{k:np.round(v,3).tolist() for k,v in o.items()})
json.dump(dict(n=NF,walk=cycle(sys.argv[1]),run=cycle(sys.argv[2])),open(sys.argv[3],'w'),separators=(',',':'))
