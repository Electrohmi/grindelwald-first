"""Rider: MPFB / MakeHuman body, rig and clothes (CC0 assets), recoloured, with folds and seams baked into the cloth; helmet, gloves and trekking pack modelled here."""
import sys,os,glob; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from bl import *
import numpy as np
A,out,shot=os.path.abspath(sys.argv[1]),sys.argv[2],sys.argv[3]
bpy.ops.preferences.addon_enable(module='bl_ext.user_default.mpfb')
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
from bl_ext.user_default.mpfb.services.humanservice import HumanService as H
from bl_ext.user_default.mpfb.services.targetservice import TargetService as T
d=T.get_default_macro_info_dict(); d.update(gender=1.0,age=.52,muscle=.60,weight=.47,height=.55,proportions=.8); d['race']={'asian':.55,'caucasian':.45,'african':0.}
b=H.create_human(macro_detail_dict=d,scale=.1); f=lambda p:glob.glob(A+'/'+p)[0]; rig=H.add_builtin_rig(b,'game_engine')
for p,t in [('clothes/male_casualsuit05/*.mhclo','Clothes'),('clothes/shoes02/*.mhclo','Clothes'),('hair/short02/*.mhclo','Hair'),('eyes/low-poly/*.mhclo','Eyes'),('eyebrows/eyebrow001/*.mhclo','Eyebrows')]: H.add_mhclo_asset(f(p),b,asset_type=t,subdiv_levels=0,material_type='MAKESKIN')
def img(path,size,fn=None,name='t',alpha=False):
    im=bpy.data.images.load(path); im.scale(size,size); a=np.array(im.pixels[:],'f').reshape(size,size,4)
    if fn: a=fn(a)
    if not alpha: a[...,3]=1
    q=bpy.data.images.new(name,size,size,alpha=alpha); q.pixels=a.ravel(); q.file_format='PNG'; q.pack(); return q
def tmat(n,im,rough,alpha=False,nor=None):
    m=bpy.data.materials.new(n); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; t=nt.nodes.new('ShaderNodeTexImage'); t.image=im; nt.links.new(t.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=rough
    if alpha: nt.links.new(t.outputs[1],b.inputs['Alpha'])
    if nor: k=nt.nodes.new('ShaderNodeTexImage'); k.image=nor; k.image.colorspace_settings.name='Non-Color'; z=nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(k.outputs[0],z.inputs[1]); nt.links.new(z.outputs[0],b.inputs['Normal'])
    return m
def suit(a):
    # blender rows run bottom-up; jacket = low-saturation grey green, shirt = striped, jeans = blue in the lower half
    r,g,bb=a[...,0],a[...,1],a[...,2]; mx=a[...,:3].max(-1); mn=a[...,:3].min(-1); sat=(mx-mn)/(mx+1e-4); H_=a.shape[0]; yy=np.arange(H_)[:,None]/H_; xx=np.arange(H_)[None,:]/H_
    jeans=(yy<.445)&(xx<.60)&~((xx>.355)&(yy>.36)); jac=(~jeans)&(sat<.22)&(mx<.62); shirt=(~jeans)&~jac
    lum=mx/.31; red=np.stack([.66*lum**1.15,.075*lum**1.5,.06*lum**1.5],-1); o=a.copy(); o[jac,:3]=red[jac]
    sh=np.stack([.16+.10*r,.17+.10*r,.20+.10*r],-1); o[shirt,:3]=sh[shirt]
    L=(.35*r+.45*g+.2*bb); pt=np.stack([.05+.36*L,.055+.36*L,.065+.38*L],-1); o[jeans,:3]=pt[jeans]; return np.clip(o,0,1)
c=A+'/clothes/male_casualsuit05/male_casualsuit05_'
AO_=np.array(bpy.data.images.load(c+'ao.png').pixels[:],'f'); n_=int((len(AO_)/4)**.5); AO_=AO_.reshape(n_,n_,4)[...,:1]
def suit2(a):
    o=suit(a); k=a.shape[0]; ix=(np.arange(k)*n_//k); o[...,:3]*=.35+.65*AO_[ix][:,ix]; return o
M={'suit':tmat('suit',img(c+'diffuse.png',2048,suit2,'suit'),.80,nor=img(c+'normal.png',1024,None,'suitn')),
 'shoes':tmat('shoes',img(f('clothes/shoes02/*diffuse.png'),512,lambda a:np.concatenate([a[...,:3]*[.62,.56,.50],a[...,3:]],-1),'shoes'),.7),
 'hair':tmat('hair',img(f('hair/short02/*diffuse.png'),512,lambda a:np.concatenate([a[...,:3]*[.42,.36,.33],a[...,3:]],-1),'hair',True),.6,True),
 'eye':tmat('eye',img(f('eyes/materials/brown*.png'),128,None,'eye'),.15),'brow':tmat('brow',img(f('eyebrows/eyebrow001/*.png'),128,None,'brow',True),.8,True),
 'skin':tmat('skin',img(f('skins/young_asian_male/*diffuse*.png'),1024,None,'skin'),.55)}
T.bake_targets(b)
for o in [o for o in bpy.data.objects if o.type=='MESH']:
    bpy.context.view_layer.objects.active=o
    for m in [m for m in o.modifiers if m.type=='MASK']: bpy.ops.object.modifier_apply(modifier=m.name)
    k=o.name.lower(); k='suit' if 'casual' in k else 'shoes' if 'shoes' in k else 'hair' if 'short' in k else 'eye' if 'low-poly' in k else 'brow' if 'brow' in k else 'skin'; o.data.materials.clear(); o.data.materials.append(M[k]); o.name=o.data.name=k; smooth(o,80)
    if len(o.vertex_groups):
        keep={x.name for x in rig.data.bones}
        for g in [g for g in o.vertex_groups if g.name not in keep]: o.vertex_groups.remove(g)
rig.name='rig'
for v in bpy.data.objects['shoes'].data.vertices: # same sole height as the machines expect
    w=bpy.data.objects['shoes'].matrix_world; q=w@v.co
    if q.z<.05: q.z=.05-(.05-q.z)*.79; v.co=w.inverted()@q
# ---- cloth: folds gather at elbows, knees, waist and ankles; run round sleeves and trouser legs; baked to a normal map and a little dirt in the valleys
so=bpy.data.objects['suit']; me=so.data; BP=lambda n:rig.matrix_world@rig.data.bones[n].head_local
co=np.array([so.matrix_world@v.co for v in me.vertices]); wc=np.zeros_like(co); fm=np.full(len(co),.30); W0=np.full(len(co),1e-3); acc=co*[9,9,17]*1e-3
for s in'lr':
    for a_,b_,w_,amp in(('upperarm_','lowerarm_',.13,.55),('lowerarm_','hand_',.11,.75),('thigh_','calf_',.17,.45),('calf_','foot_',.15,.60)):
        p0,p1=np.array(BP(a_+s)),np.array(BP(b_+s)); ax=(p1-p0)/np.linalg.norm(p1-p0); q=co-p0; l=q@ax; L_=np.linalg.norm(p1-p0); dd=np.linalg.norm(q-np.clip(l,0,L_)[:,None]*ax,axis=1); w=np.clip(1.25-dd/w_,0,1)**2; w[(l<-.02)&(a_ in('upperarm_','thigh_'))]*=.2
        acc+=w[:,None]*(co*7+np.outer(l,ax)*17); W0+=w; fm=fm*(1-w)+w*amp
    for n_b,R_,g_ in(('lowerarm_',.11,.75),('calf_',.14,.7),('foot_',.17,.65),('thigh_',.13,.5)):
        fm+=g_*np.exp(-(np.linalg.norm(co-np.array(BP(n_b+s)),axis=1)/R_)**2)
fm+=.55*np.exp(-((co[:,2]-1.0)/.07)**2)*(abs(co[:,0])<.24); acc/=W0[:,None]
A1=me.attributes.new('wc','FLOAT_VECTOR','POINT'); A1.data.foreach_set('vector',acc.astype('f').ravel()); A2=me.attributes.new('fm','FLOAT','POINT'); A2.data.foreach_set('value',np.clip(fm,0,1.3).astype('f'))
m=M['suit']; nt=m.node_tree; N=nt.nodes; K=nt.links; bs=N['Principled BSDF']; dif=bs.inputs['Base Color'].links[0].from_node; nm=bs.inputs['Normal'].links[0].from_node; nm.inputs[0].default_value=1.6
def nd_(t_,**k):
    q=N.new(t_)
    for a_,v_ in k.items(): setattr(q,a_,v_)
    return q
aw=nd_('ShaderNodeAttribute',attribute_name='wc'); af=nd_('ShaderNodeAttribute',attribute_name='fm')
z1=nd_('ShaderNodeTexNoise'); z1.inputs['Scale'].default_value=1.; z1.inputs['Detail'].default_value=3.; z1.inputs['Roughness'].default_value=.45; z1.inputs['Distortion'].default_value=.9; K.new(aw.outputs['Vector'],z1.inputs['Vector'])
def ma(op,a_,b_):
    q=nd_('ShaderNodeMath',operation=op)
    for i_,x in enumerate((a_,b_)):
        if hasattr(x,'links'): K.new(x,q.inputs[i_])
        elif x is not None: q.inputs[i_].default_value=x
    return q.outputs[0]
rid=ma('SUBTRACT',1.,ma('MULTIPLY',ma('ABSOLUTE',ma('SUBTRACT',z1.outputs[0],.5),None),4.6)); hh=ma('MULTIPLY',ma('POWER',ma('MAXIMUM',rid,0.),1.5),af.outputs['Fac'])
bu=nd_('ShaderNodeBump'); bu.inputs['Strength'].default_value=1.; bu.inputs['Distance'].default_value=.0085; K.new(hh,bu.inputs['Height']); K.new(nm.outputs[0],bu.inputs['Normal']); K.new(bu.outputs[0],bs.inputs['Normal'])
mx=nd_('ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY'); mx.inputs[0].default_value=1.; K.new(dif.outputs[0],mx.inputs[6]); g_=ma('ADD',ma('MULTIPLY',hh,.42),.70); cb=nd_('ShaderNodeCombineColor'); [K.new(g_,cb.inputs[i_]) for i_ in range(3)]; K.new(cb.outputs[0],mx.inputs[7]); K.new(mx.outputs[2],bs.inputs['Base Color'])
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=4; sc.render.bake.margin=8; res_={}
bpy.ops.object.select_all(action='DESELECT'); so.select_set(True); bpy.context.view_layer.objects.active=so
for t_,sz in(('NORMAL',1024),('DIFFUSE',2048)):
    im_=bpy.data.images.new('b'+t_,sz,sz); im_.colorspace_settings.name='Non-Color' if t_=='NORMAL' else 'sRGB'; q=nd_('ShaderNodeTexImage',image=im_); N.active=q; bpy.ops.object.bake(type=t_,pass_filter={'COLOR'} if t_=='DIFFUSE' else set()); im_.file_format='PNG'; im_.pack(); res_[t_]=im_; N.remove(q)
M['suit']=tmat('suit',res_['DIFFUSE'],.80,nor=res_['NORMAL']); me.materials.clear(); me.materials.append(M['suit']); m.name='old'; M['suit'].name='suit'
for a_ in('wc','fm'): me.attributes.remove(me.attributes[a_])
# riding gloves: the hands, a touch thicker, in their own material
sk_=bpy.data.objects['skin']; vg={g.index for g in sk_.vertex_groups if g.name.split('_')[0] in('hand','index','middle','ring','pinky','thumb')}; hv=np.array([sum(g.weight for g in v.groups if g.group in vg) for v in sk_.data.vertices])
GL=mat('glove',0x1b1d20,.78); sk_.data.materials.append(GL); nrm=[v.normal.copy() for v in sk_.data.vertices]
for q in sk_.data.polygons:
    if min(hv[i_] for i_ in q.vertices)>.5: q.material_index=1
for v,n_v,w in zip(sk_.data.vertices,nrm,hv):
    if w>.6: v.co+=n_v*.0014/max(1e-6,sk_.matrix_world.to_scale().x)
def low(o): return min((o.matrix_world@v.co).z for v in o.data.vertices)
print('SOLE',low(bpy.data.objects['shoes']))
W=bpy.data.objects; hd=W['hair']; vs=[hd.matrix_world@v.co for v in hd.data.vertices]; lo=[min(v[i] for v in vs) for i in range(3)]; hi=[max(v[i] for v in vs) for i in range(3)]; print('HAIR',lo,hi)
sk=[b.matrix_world@v.co for v in b.data.vertices if (b.matrix_world@v.co).z>1.60]; print('HEAD',[ (min(v[i] for v in sk),max(v[i] for v in sk)) for i in range(3)])
bk=[v for o in(W['suit'],) for v in[o.matrix_world@x.co for x in o.data.vertices] if 1.0<v.z<1.42 and abs(v.x)<.12]; print('BACK',max(v.y for v in bk),'CHEST',min(v.y for v in bk),'TOP',max((o.matrix_world@x.co).z for o in(W['suit'],) for x in o.data.vertices))
# half-shell helmet fitted round the head
cx,cy,cz=0,(lo[1]+hi[1])/2-.004,1.0; top=hi[2]+.020; RX=(hi[0]-lo[0])/2+.016; RY=(hi[1]-lo[1])/2+.018; base=top-.128
HC=mat('helmet',0xe8eaea,.28); HK=mat('hblack',0x15171a,.55)
def sph(u,v,g=1.):
    a=u*2*math.pi; t=v*math.pi/2; r=math.sin(t)**.86 if v>0 else 0; yb=base+(.014 if math.cos(a)>0 else .026)*math.cos(a)-.010*math.sin(a)**2
    return (cx+RX*g*r*math.sin(a),yb+(top+(g-1)*.12-yb)*math.cos(t)**.92,-(cy)+RY*g*r*math.cos(a))
# five long vents a side cut deep into the shell between smooth ribs, dark liner showing through
def vent(u,v):
    p=sph(u,v); z=(p[2]+cy)/RY; th=math.degrees(math.atan2((p[0]-cx)/RX,max(.02,(p[1]-base)/(top-base)))); e=0.
    for q,zc,L_ in((0,.44,.26),(0,-.14,.24),(0,-.62,.17),(27,.40,.34),(27,-.38,.36),(53,.34,.36),(53,-.42,.34)):
        a=abs(abs(th)-q)/(8.5*(1-.35*abs(z))); b=abs(z-zc)/L_; e=max(e,1-(a**2.2+b**2.6)**.5)
    return min(1.,max(0.,e/.30)) if v<.93 else 0.
def shell(u,v):
    v=v*.98+.02; e=vent(u,v); e=e*e*(3-2*e); rib=.006*max(0,1-v)**.5; p=sph(u,v,1.012+rib-.115*e); return p
sh=grid(shell,200,84,HC,0,0,True)
sh.data.materials.append(HK)
for q in sh.data.polygons:
    k=q.index; u=(k//83+.5)/200; v=(k%83+.5)/83*.98+.02; q.material_index=0 # the liner shows where the shell dips below it
m_=sh.modifiers.new('d','DECIMATE'); m_.ratio=.30; h=[smooth(apply(sh),50)]
h.append(grid(lambda u,v:sph(u,v*.98+.02,.965),40,10,HK,0,0,True))
for s in(1,-1): h.append(tube([sph(.5+s*x,.99,1.0) if x<.12 else sph(.5+s*x,1,.97) for x in(.22,.14,.05)]+[(cx+s*.012,base-.052,-cy-RY*.93)],.006,HK,6,2))
h.append(box(.05,.022,.012,cx,base-.052,-cy-RY*.95,HK,.004))
rim=[sph(i/36,1,1.012) for i in range(36)]; h.append(tube(rim,.0055,HK,2,2,True))
for s in(1,-1): h+=[tube([(s*(RX-.004),base-.004,-cy+.035),(s*(RX-.018),base-.075,-cy+.030),(s*.045,base-.150,-cy+.055),(0,base-.160,-cy+.062)],.0042,HK,8,1),tube([(s*(RX-.004),base-.006,-cy-.045),(s*(RX-.016),base-.066,-cy+.020)],.0042,HK,5,1)]
hel=group('helmet',h)
# trekking pack: stuffed body with sagging cloth, lid, front pocket, side pockets with a bottle, webbing, buckles, rolled mat
B=max(v.y for v in bk); PK=mat('pack',0x22262b,.88); PD=mat('packd',0x14171a,.92); PA=mat('packa',0xb5121a,.75); PB=mat('packb',0x3a4048,.5); PM=mat('packm',0x3d5a6b,.9)
from mathutils import noise
def wr(p,k=1.): q=Vector(p); return k*(.0045*noise.noise(q*21)+.0035*(1-abs(noise.noise(Vector((q.x*13,q.y*46,q.z*13)))*2.2)))
def pk(u,v,X=.148,Y0=.985,H_=.47,D=.105,pr=((0,.78,.66),(.08,.95,.92),(.40,1,1),(.78,.96,.90),(1,.80,.70))):
    a=u*2*math.pi; i=max(j for j in range(len(pr)-1) if pr[j][0]<=v+1e-9); q=(v-pr[i][0])/(pr[i+1][0]-pr[i][0]); q=q*q*(3-2*q); w=pr[i][1]*(1-q)+pr[i+1][1]*q; dd=pr[i][2]*(1-q)+pr[i+1][2]*q
    se=lambda t,e=.58:math.copysign(abs(t)**e,t); pz=max(0,math.cos(a)); n=wr((math.sin(a),v*.47,math.cos(a)*.2))*(1 if pz>.1 or abs(math.sin(a))>.7 else .3)
    # cinched where the two compression straps cross
    c=.010*sum(math.exp(-((v-x)/.035)**2) for x in(.33,.70)); return ((X*w-c+n)*se(math.sin(a)),Y0+H_*v,-B-.012-(D*(1+se(math.cos(a)))-c*(pz>0)+n*pz)*dd)
p=[grid(pk,56,34,PK,0,0,True)]
def cap(v,y,f=pk,m=None): return grid(lambda u,w:(lambda q:(q[0]*w,q[1]+(1-w*w)*y,(q[2]+B+.11)*w-B-.11))(f(u,v)),40,5,m or PK,0,0,True)
p+=[cap(1,.02),cap(0,-.012)]
lid=lambda u,v:pk(u,v,.150,1.462,.085,.118,((0,.90,.92),(.25,1.02,1.04),(.7,.98,.98),(1,.74,.72))); p+=[grid(lid,48,9,PK,0,0,True),cap(1,.014,lid),cap(0,-.004,lid)]
def sk2(u,v,off=0.): # the body with its front pocket stitched on
    q=pk(u%1,v); a=(u+.5)%1-.5; s_=(a+.125)/.25; t_=(v-.07)/.58; b_=.040*(math.sin(math.pi*s_)*math.sin(math.pi*t_))**.42 if 0<s_<1 and 0<t_<1 else 0.
    r_=math.hypot(q[0],.11*math.cos(a*2*math.pi))+1e-6; return (q[0]*(1+off/r_),q[1],q[2]-b_-off*max(0.,math.cos(a*2*math.pi)))
p.append(grid(lambda u,v:sk2(-.127+.254*u,.066+.588*v,.0015),34,26,PD))
p.append(tube([sk2(-.112+.224*k/14,.615,.003) for k in range(15)],.0040,PA,2,1,bez=False))
for v0 in(.33,.735):   # compression webbing lies on the pack all the way round
    p.append(grid(lambda u,v,v0=v0:sk2(-.28+.56*v,v0+(u-.5)*.038,.0045),3,60,PB,.002,0)); q=sk2(.055,v0,.006); p.append(box(.030,.024,.010,q[0],q[1],q[2]-.003,PD,.003))
for s in(1,-1):
    def sp(u,v,s=s):
        q=pk((s*(.17+.16*u))%1,.03+.36*v); return (q[0]+s*(.052*math.sin(math.pi*u)**.5*min(1.,v*3.5+.05)-.003),q[1],q[2])
    p.append(grid(sp,14,10,PD,.004,0))
    L_=[(1.505,-.215),(1.490,-.254),(1.462,-.262),(1.425,-.236),(1.385,-.214),(1.345,-.212)]
    p.append(grid(lambda u,v,s=s:(lambda k,f:(s*.055+(u-.5)*.018,L_[k][0]*(1-f)+L_[k+1][0]*f,-B+L_[k][1]*(1-f)+L_[k+1][1]*f))(min(4,int(v*5)),v*5-min(4,int(v*5))),2,21,PB,.0025,0)); p.append(box(.028,.026,.010,s*.055,1.405,-B-.228,PD,.004))
p.append(tube([(.176,1.03,-B-.11),(.176,1.20,-B-.11)],.033,PM,1,6,bez=False)); p.append(tube([(.176,1.20,-B-.11),(.176,1.232,-B-.11)],.021,PD,1,5,bez=False))
p.append(tube([(-.150,.950,-B-.118),(.150,.950,-B-.118)],.046,PM,1,8,bez=False))
for s in(1,-1): p.append(tube([(s*.085,.950+.050*math.cos(a),-B-.118+.050*math.sin(a)) for a in np.linspace(0,2*math.pi,13)[:-1]],.0045,PB,2,1,True)); p.append(tube([(s*.150,.950+.011*k*math.cos(k*2.),-B-.118+.011*k*math.sin(k*2.)) for k in np.linspace(.4,3.9,22)],.0022,PD,1,1,bez=False))
p.append(tube([(-.03,1.46,-B-.03),(0,1.50,-B-.028),(.03,1.46,-B-.03)],.006,PD,8,2))
# foam back panel: fills the space to the jacket and runs a little into it, so no daylight shows however the back bends
from mathutils.bvhtree import BVHTree
_s=W['suit']; _bv=BVHTree.FromPolygons([_s.matrix_world@v.co for v in _s.data.vertices],[q.vertices[:] for q in _s.data.polygons])
def cloth(x,z):
    r=_bv.ray_cast(Vector((x,.6,z)),Vector((0,-1,0)))[0]; return r.y if r else 0.
PZ=[1.0-.035,1.485]; CL=[[min(B,cloth(-.135+.27*i/12,min(PZ[0]+(PZ[1]-PZ[0])*k/12,1.455))) for i in range(13)] for k in range(13)]
def pad(u,v):
    a=(u-.5)*2; w=.128-.040*max(0,(v-.55)/.45)**1.5; x=w*max(-1,min(1,a*1.28)); e=min(1,(1-abs(a))/.22); e=math.sin(e*math.pi/2)*min(1,v/.06+.0)**.5*min(1,(1-v)/.05)**.5
    f=(x+.135)/.27*12; i=min(11,int(f)); f-=i; g=v*12; k=min(11,int(g)); g-=k; c=(CL[k][i]*(1-f)+CL[k][i+1]*f)*(1-g)+(CL[k+1][i]*(1-f)+CL[k+1][i+1]*f)*g
    y=B+.035; return (x,PZ[0]+(PZ[1]-PZ[0])*v,-(y+(c-.030-.020*(1-v)-y)*e))
p.append(grid(pad,26,30,PD))
pack=group('pack',p); ao([hel,pack],24,.10,.30)
# ---- shoulder straps, chest strap and hip belt: laid on the outside of the jacket and skinned with the very weights of the cloth below, so they bend with it
from mathutils.bvhtree import BVHTree
so=W['suit']; sm=so.data; SV=[so.matrix_world@v.co for v in sm.vertices]; bv=BVHTree.FromPolygons(SV,[q.vertices[:] for q in sm.polygons]); V3_=lambda *a:Vector(a)
def hit(o_,d_):
    d_=Vector(d_).normalized(); r=bv.ray_cast(Vector(o_),d_); n_=r[1]; return (r[0],n_ if n_.dot(d_)<0 else -n_) if r[0] else None
YC=(B+min(v.y for v in bk))/2
def rad(th,z,R_=.29): a=math.radians(th); return hit((R_*math.sin(a),YC-R_*math.cos(a),z),(-math.sin(a),math.cos(a),0))
SVt=[];SF=[];SK=[];SM=[]   # vertices, faces, pull towards the pack, material
def lay(path,width,thick,n,mi,pull=lambda t:0.,m_=7,free=False):
    """ribbon along path [(point,normal)], every vertex dropped on to the cloth; the edges are tucked in, the middle is padded"""
    P_=[q for q in path if q]; c=[q[0] for q in P_]; d=[0.]; [d.append(d[-1]+(c[i+1]-c[i]).length) for i in range(len(c)-1)]; b0=len(SVt)
    def at(t_):
        x=t_*d[-1]; i=max(k for k in range(len(d)-1) if d[k]<=x+1e-9); f=(x-d[i])/(d[i+1]-d[i]); g=lambda k:c[max(0,min(len(c)-1,k))]
        q=.5*((2*g(i))+(-g(i-1)+g(i+1))*f+(2*g(i-1)-5*g(i)+4*g(i+1)-g(i+2))*f*f+(-g(i-1)+3*g(i)-3*g(i+1)+g(i+2))*f**3); return q,(P_[i][1]*(1-f)+P_[i+1][1]*f).normalized()
    for k in range(n+1):
        t_=k/n; q,nn=at(t_); T_=(at(min(1,t_+.01))[0]-at(max(0,t_-.01))[0]).normalized(); sd=T_.cross(nn).normalized(); wd=width(t_) if callable(width) else width; th=thick(t_) if callable(thick) else thick
        for m in range(m_):
            e=m/(m_-1)*2-1; o_=q+sd*(e*wd/2); r=(None,) if free else bv.ray_cast(o_+nn*.07,-nn,.14); z_=r[0] if r[0] else o_; SVt.append(z_+nn*(-.004 if abs(e)>.99 else .004+th*(1-abs(e)**3))); SK.append(pull(t_))
    for k in range(n):
        for m in range(m_-1): a=b0+k*m_+m; SF.append((a,a+1,a+m_+1,a+m_)); SM.append(mi)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(1,max(0,(x-a)/(b-a))))
for s in(1,-1):
    back=[hit((s*x,.6,z),(0,-1,0)) for x,z in((.068,1.30),(.072,1.35),(.080,1.395))]; top=[hit((s*x,y,1.8),(0,0,-1)) for x,y in((.090,.035),(.096,.0),(.100,-.035))]
    front=[hit((s*x,-.6,z),(0,1,0)) for x,z in((.106,1.375),(.110,1.32),(.114,1.26),(.121,1.20))]; side=[rad(s*a,z) for a,z in((52,1.150),(72,1.115),(92,1.090),(112,1.070),(132,1.055),(150,1.045),(166,1.040))]
    lay(back+top+front+side,lambda t_:.054-.030*ss(.50,.60,t_),lambda t_:.013-.009*ss(.50,.60,t_),110,0,lambda t_:max(1-ss(.0,.14,t_),ss(.86,1.,t_)))
    lay([rad(s*a,1.005,.31) for a in range(12,181,8)],lambda t_:.026+.050*ss(.20,.36,t_),lambda t_:.003+.009*ss(.20,.36,t_),64,0)
    # load lifters: webbing from the top of the pack down to the strap on the shoulder
    q=top[2][0]; e_=Vector((s*.072,B+.045,1.475)); nn=Vector((0,.35,1)).normalized(); lay([(e_*(1-f)+(q+nn*.012)*f+nn*.010*math.sin(f*math.pi),nn) for f in(0,.25,.5,.75,1)],.022,.004,14,1,lambda t_:1-ss(.35,1.,t_),5,True)
lay([hit((x,-.6,1.285),(0,1,0)) for x in np.linspace(-.112,.112,9)],.020,.004,30,1,m_=5); lay([rad(a,1.005,.31) for a in(-16,-8,0,8,16)],.030,.004,14,1,m_=5)
lay([hit((x,-.6,1.285),(0,1,0)) for x in(-.020,0,.020)],.032,.011,6,2,m_=5); lay([rad(a,1.005,.31) for a in(-7,0,7)],.046,.013,6,2,m_=5)
me_=bpy.data.meshes.new('straps'); me_.from_pydata(SVt,[],SF); st_=bpy.data.objects.new('straps',me_); bpy.context.scene.collection.objects.link(st_)
for m in(PD,PB,HK): me_.materials.append(m)
for q,m in zip(me_.polygons,SM): q.material_index=m; q.use_smooth=True
bmx=bmesh.new(); bmx.from_mesh(me_); bmx.normal_update()
for f in bmx.faces:
    r=bv.find_nearest(f.calc_center_median())
    if f.normal.dot(f.calc_center_median()-r[0])<0: f.normal_flip()
bmx.to_mesh(me_); bmx.free()
VG={g.name:st_.vertex_groups.new(name=g.name) for g in so.vertex_groups}; GN=[g.name for g in so.vertex_groups]
if 'spine_03' not in VG: VG['spine_03']=st_.vertex_groups.new(name='spine_03')
for i,(v,k) in enumerate(zip(SVt,SK)):
    r=bv.find_nearest(v); w={}; T_=0
    for x in sm.polygons[r[2]].vertices:
        d=1/((SV[x]-r[0]).length+1e-4)**1.5; T_+=d
        for g in sm.vertices[x].groups: w[GN[g.group]]=w.get(GN[g.group],0)+g.weight*d
    S_=sum(w.values()); w={n:x/S_*(1-k) for n,x in w.items()}; w['spine_03']=w.get('spine_03',0)+k
    for n,x in w.items():
        if x>.002: VG[n].add([i],x,'REPLACE')
st_.parent=rig; st_.matrix_parent_inverse=rig.matrix_world.inverted(); st_.modifiers.new('a','ARMATURE').object=rig
print('STRAPS',len(SVt),'verts')
def bind(o,bone):
    mw=o.matrix_world.copy(); o.parent=rig; o.parent_type='BONE'; o.parent_bone=bone; bpy.context.view_layer.update(); o.matrix_world=mw
bind(hel,'head'); bind(pack,'spine_03'); bpy.context.view_layer.update()
# curl the fingers a little so the hands can hold a bar
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(out[:-4]+'.blend'))
render(shot+'_a.jpg',Vector((1.5,-3.2,1.5)),Vector((0,0,.90)),480,760,55,20); render(shot+'_b.jpg',Vector((-1.6,3.0,1.6)),Vector((0,0,.90)),480,760,55,20); render(shot+'_c.jpg',Vector((.55,-1.1,1.72)),Vector((0,-.02,1.60)),480,760,55,20)
export(out,export_image_format='WEBP',export_image_quality=82,export_skins=True,export_def_bones=False,export_rest_position_armature=True)
