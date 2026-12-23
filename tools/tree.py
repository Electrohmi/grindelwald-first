"""Alpine spruces, unit height, assembled from the scanned twigs of Poly Haven's fir_tree_01 (CC0). near = scanned twig meshes, mid = folded cards."""
import sys,os,random; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from bl import *
import numpy as np
src,out,shot=sys.argv[1:4]; bpy.ops.wm.open_mainfile(filepath=src)
TW={}
for n in('main_a','main_b','main_c','tip_b','tip_d'):
    o=bpy.data.objects[f'fir_tree_01_twig_{n}_LOD2']; me=o.data; me.calc_loop_triangles(); uv=me.uv_layers[0].data
    TW[n]=(np.array([v.co[:] for v in me.vertices]),[(t.vertices[:],[uv[l].uv[:] for l in t.loops]) for t in me.loop_triangles])
tex=os.path.join(os.path.dirname(src),'textures'); reset()
CELL={'a':(.315,.645,.225,.60),'c':(.635,.96,.17,.545),'d':(.545,.945,.63,.96)}
def build(name,base,rad,whorls,per,mid,seed):
    r=random.Random(seed); V,N,C,F,UV=[],[],[],[],[]
    def put(co,uv,tri,h,outer):
        for a,q in zip(co,uv):
            x,y,z=a; d=math.hypot(x,y); n=Vector((x*3.0,y*3.0,.55+.4*h)).normalized(); V.append((x,y,z)); N.append(n); s=.34+.66*min(1,(d/(rad*max(.10,(1-h))**.85+.004)))**.9; C.append((s*(.86+.22*h),)*3+(1,)); UV.append(q)
    for w in range(whorls):
        f=w/(whorls-1); y=base+(1-base-.035)*f**.93; L=rad*(max(.0,1-f)**.80*.93+.07)*(1.0 if f>.10 else .72+2.8*f)
        for k in range(per if f<.86 else max(3,per-2)):
            a=k/per*2*math.pi+w*2.4+r.uniform(-.35,.35); l=L*r.uniform(.78,1.16); yy=y+r.uniform(-.5,.5)*(1-base)/whorls; pit=.40-.95*f+r.uniform(-.14,.14) if f<.9 else -.75 # low limbs hang, the top reaches up
            M=Matrix.Translation((0,0,yy))@Matrix.Rotation(a,4,'Z')@Matrix.Rotation(-pit,4,'X')@Matrix.Rotation(r.uniform(-.25,.25),4,'Y')
            if mid:
                u0,u1,v0,v1=CELL[r.choice('acd')]; W=l*.86*(1.2 if f<.8 else 1.); g=[[None]*3 for _ in range(3)]
                for i in range(3):
                    t=i/2
                    for j in range(3): s=j-1; g[i][j]=(M@Vector((s*W,l*(t*1.12+.02),l*(.14*t-.24*t*t*(1 if pit>0 else .3))-abs(s)*W*.42)),(u0+(u1-u0)*(s*.5+.5),v0+(v1-v0)*t))
                for i in range(2):
                    for j in(0,1):
                        q=[g[i][j],g[i][j+1],g[i+1][j+1],g[i+1][j]]
                        for t in((0,1,2),(0,2,3)): put([q[e][0] for e in t],[q[e][1] for e in t],0,f,1)
            else:
                n=r.choice(('main_a','main_c','tip_d')) if l>.06 else r.choice(('main_b','tip_b')); co,T=TW[n]; s=l/co[:,1].max()*1.06; dr=.10 if pit>0 else .02
                P_=[M@Vector((c[0]*s*1.34,c[1]*s,c[2]*s*.9-dr*l*(c[1]*s/l)**2)) for c in co]
                for t,uvs in T: put([P_[e] for e in t],uvs,0,f,1)
    # leader
    for k in range(2):
        u0,u1,v0,v1=CELL['d']; M=Matrix.Translation((0,0,.93))@Matrix.Rotation(k*math.pi/2,4,'Z'); q=[(M@Vector((x*.028,0,z*.085)),(u0+(u1-u0)*(x*.5+.5),v0+(v1-v0)*z)) for x,z in((-1,0),(1,0),(1,1),(-1,1))]
        for t in((0,1,2),(0,2,3)): put([q[e][0] for e in t],[q[e][1] for e in t],0,1,1)
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V],[],[(i,i+1,i+2) for i in range(0,len(V),3)]); u=me.uv_layers.new(name='UVMap'); u.data.foreach_set('uv',np.array(UV,'f').ravel()); c=me.color_attributes.new('AO','FLOAT_COLOR','POINT'); c.data.foreach_set('color',np.array(C,'f').ravel()); me.color_attributes.active_color=c
    me.normals_split_custom_set_from_vertices([tuple(n) for n in N]); return obj(me,TM,name)
from PIL import Image
a=Image.open(tex+'/fir_tree_01_twig_diff_1k.png').convert('RGB'); b=Image.open(tex+'/fir_tree_01_twig_alpha_1k.png').convert('L').resize(a.size); a.putalpha(b); a.save(os.path.join(os.path.dirname(out),'t_fir.png')); a.save(os.path.join(os.path.dirname(out),'t_fir.webp'),quality=88,exact=True)
TM=bpy.data.materials.new('twig'); TM.use_nodes=True; nt=TM.node_tree; bs=nt.nodes['Principled BSDF']; t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(os.path.join(os.path.dirname(out),'t_fir.png')); nt.links.new(t.outputs[0],bs.inputs['Base Color']); nt.links.new(t.outputs[1],bs.inputs['Alpha'])
O=[build('full_near',.09,.200,29,7,0,3),build('full_mid',.09,.200,23,7,1,4),build('tall_near',.30,.165,25,7,0,5),build('tall_mid',.30,.165,20,7,1,6)]
export(out,export_materials='NONE')
if shot!='-':
    for i,o in enumerate(O):
        o.location=(i*.55,0,0); o.scale=(1,1,1); tr=obj(tube([(0,0,0),(0,.95,0)],[.013,.002],mat('tr',0x4a382b,.9),1,2,bez=False).data,None); tr.location=o.location
    render(shot,Vector((.8,-3.4,.7)),Vector((.8,0,.5)),1100,640,50,20)
