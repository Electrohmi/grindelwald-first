"""Rider: MPFB / MakeHuman body, rig and clothes (CC0 assets), recoloured; helmet and backpack modelled here."""
import sys,os,glob; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from bl import *
import numpy as np
A,out,shot=os.path.abspath(sys.argv[1]),sys.argv[2],sys.argv[3]
bpy.ops.preferences.addon_enable(module='bl_ext.user_default.mpfb')
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
from bl_ext.user_default.mpfb.services.humanservice import HumanService as H
from bl_ext.user_default.mpfb.services.targetservice import TargetService as T
d=T.get_default_macro_info_dict(); d.update(gender=1.0,age=.52,muscle=.60,weight=.47,height=.55,proportions=.8); d['race']={'asian':.55,'caucasian':.45,'african':0.}
b=H.create_human(macro_detail_dict=d,scale=.1); f=lambda p:glob.glob(A+'/'+p)[0]; rig=H.add_builtin_rig(b,'game_engine')
for p,t in [('clothes/male_casualsuit05/*.mhclo','Clothes'),('clothes/shoes01/*.mhclo','Clothes'),('hair/short02/*.mhclo','Hair'),('eyes/low-poly/*.mhclo','Eyes'),('eyebrows/eyebrow001/*.mhclo','Eyebrows')]: H.add_mhclo_asset(f(p),b,asset_type=t,subdiv_levels=0,material_type='MAKESKIN')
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
M={'suit':tmat('suit',img(c+'diffuse.png',1024,suit,'suit'),.82,nor=img(c+'normal.png',512,None,'suitn')),
 'shoes':tmat('shoes',img(f('clothes/shoes01/*diffuse.png'),256,lambda a:np.concatenate([a[...,:3]*[.62,.55,.5],a[...,3:]],-1),'shoes'),.7),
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
h=[grid(lambda u,v:sph(u,v*.98+.02),48,14,HC,.010,0,True)]
from mathutils.bvhtree import BVHTree
hb=BVHTree.FromPolygons([v.co for v in h[0].data.vertices],[q.vertices[:] for q in h[0].data.polygons])
for k in range(-2,3):
    if k==0: spans=((.26,.42),(.48,.66)) 
    else: spans=((.30,.47),(.53,.72))
    for a0,a1 in spans:
        def sl(u,v,k=k,a0=a0,a1=a1):
            z=(cy*-1)+RY*1.012*math.cos(math.pi*(a0+(a1-a0)*v)); y=0; x=cx+(k*.034+(u-.5)*.013*math.sin(math.pi*v)); r=hb.ray_cast(Vector((x,-z,3)),Vector((0,0,-1))); return (x,(r[0].z if r[0] else base)+.0012,z)
        h.append(grid(sl,3,9,HK))
rim=[sph(i/36,1,1.012) for i in range(36)]; h.append(tube(rim,.0055,HK,2,2,True))
for s in(1,-1): h+=[tube([(s*(RX-.004),base-.004,-cy+.035),(s*(RX-.018),base-.075,-cy+.030),(s*.045,base-.150,-cy+.055),(0,base-.160,-cy+.062)],.0042,HK,8,1),tube([(s*(RX-.004),base-.006,-cy-.045),(s*(RX-.016),base-.066,-cy+.020)],.0042,HK,5,1)]
hel=group('helmet',h)
# day pack: lofted shell, lid, pockets, straps hugging the jacket
B=max(v.y for v in bk); PK=mat('pack',0x26364a,.85); PD=mat('packd',0x151b24,.9); PA=mat('packa',0xd8a01c,.7)
def pk(u,v):
    a=u*2*math.pi; pr=[(0,.80,.70),(.10,.97,.95),(.45,1,1),(.80,.93,.86),(1,.72,.55)]; i=max(j for j in range(4) if pr[j][0]<=v+1e-9); q=(v-pr[i][0])/(pr[i+1][0]-pr[i][0]); w=pr[i][1]*(1-q)+pr[i+1][1]*q; dd=pr[i][2]*(1-q)+pr[i+1][2]*q
    se=lambda t:math.copysign(abs(t)**.62,t); return (.142*w*se(math.sin(a)),1.00+.44*v,-B-.012-.085*(1+se(math.cos(a)-0)*1)*dd)
p=[grid(pk,28,14,PK,0,1,True)]
def cap(v,y): return grid(lambda u,w:(lambda q:(q[0]*w,q[1]+(1-w)*y,(q[2]+B+.09)*w-B-.09))(pk(u,v)),28,4,PK,0,0,True)
p+=[cap(1,.03),cap(0,-.01)]
p.append(grid(lambda u,v:(.128*(u*2-1)*(1-.12*v),1.05+.20*v,-B-.178-.030*math.sin(math.pi*u)**.5*math.sin(math.pi*min(1,v*.9+.08))**.6),13,9,PD,.004,1)); p.append(tube([(-.11,1.245,-B-.186),(0,1.255,-B-.196),(.11,1.245,-B-.186)],.004,PA,8,1)); p.append(tube([(-.10,1.375,-B-.155),(0,1.385,-B-.172),(.10,1.375,-B-.155)],.004,PA,8,1)); p.append(tube([(-.03,1.44,-B-.05),(0,1.475,-B-.045),(.03,1.44,-B-.05)],.006,PD,8,2))
for s in(1,-1): p.append(tube([(s*.135,1.10,-B-.08),(s*.150,1.18,-B-.09),(s*.135,1.27,-B-.08)],[.02,.036,.02],PD,6,3))
# straps: cast against the jacket so they lie on the cloth
from mathutils.bvhtree import BVHTree
sm=W['suit'].data; bv=BVHTree.FromPolygons([W['suit'].matrix_world@v.co for v in sm.vertices],[q.vertices[:] for q in sm.polygons])
def snap(x,z,front,off=.010):
    r=bv.ray_cast(Vector((x,-1 if front else 1,z)),Vector((0,1 if front else -1,0))); return (x,z,-(r[0].y+(-off if front else off))) if r[0] else None
for s in(1,-1):
    P1=[(s*.075,1.36,-B-.02)]+[snap(s*x,z,0) for x,z in((.085,1.395),)]
    r=bv.ray_cast(Vector((s*.098,-.02,2)),Vector((0,0,-1))); P1.append((s*.098,r[0].z+.010,.02))
    P1+=[snap(s*x,z,1) for x,z in((.104,1.385),(.112,1.32),(.120,1.24),(.132,1.16),(.150,1.09))]+[(s*.150,1.06,-B-.03)]
    P1=[q for q in P1 if q]
    def ribbon(u,v,P1=P1):
        t=v*(len(P1)-1); i=min(int(t),len(P1)-2); f=t-i; g=lambda k:P1[max(0,min(len(P1)-1,k))]; c=[.5*((2*g(i)[a])+(-g(i-1)[a]+g(i+1)[a])*f+(2*g(i-1)[a]-5*g(i)[a]+4*g(i+1)[a]-g(i+2)[a])*f*f+(-g(i-1)[a]+3*g(i)[a]-3*g(i+1)[a]+g(i+2)[a])*f**3) for a in range(3)]; return (c[0]+(u-.5)*.042,c[1],c[2])
    p.append(grid(ribbon,3,34,PD,.009,1))
pack=group('pack',p); ao([hel,pack],32,.12,.45)
def bind(o,bone):
    mw=o.matrix_world.copy(); o.parent=rig; o.parent_type='BONE'; o.parent_bone=bone; bpy.context.view_layer.update(); o.matrix_world=mw
bind(hel,'head'); bind(pack,'spine_03'); bpy.context.view_layer.update()
# curl the fingers a little so the hands can hold a bar
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(out[:-4]+'.blend'))
render(shot+'_a.jpg',Vector((1.5,-3.2,1.5)),Vector((0,0,.90)),480,760,55,20); render(shot+'_b.jpg',Vector((-1.6,3.0,1.6)),Vector((0,0,.90)),480,760,55,20); render(shot+'_c.jpg',Vector((.55,-1.1,1.72)),Vector((0,-.02,1.60)),480,760,55,20)
export(out,export_image_format='WEBP',export_image_quality=82,export_skins=True,export_def_bones=False,export_rest_position_armature=True)
