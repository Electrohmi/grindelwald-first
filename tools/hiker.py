"""The hero: forms from hiker_shape.py, thinned out, their colour, shade and fine form baked on one sheet, on the bones the rider code expects.
SZ=2048 python tools/hiker.py out/hiker.glb  (pip: bpy scikit-image scipy pillow; 3 to 4 minutes)   then   gltfpack -i out/hiker.glb -o web/models/hiker.glb -kn -km   and tools/pack.py"""
import sys,os,time; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from bl import *; import numpy as np, hiker_shape as S
from concurrent.futures import ProcessPoolExecutor
T0=time.time(); say=lambda *a:print(round(time.time()-T0,1),*a,flush=True); SZ=int(os.environ.get('SZ',2048))
def make(n): v,t=S.mesh(n); return n,v,t,S.paint(n,v)
def put(n,v,t,mt):
    me=bpy.data.meshes.new(n); me.from_pydata(np.stack([v[:,0],-v[:,2],v[:,1]],1),[],t); return smooth(obj(me,mt,n),180)
def main():
    reset(); sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'
    with ProcessPoolExecutor(4) as x: M=list(x.map(make,S.PARTS))
    say('fields'); hm=bpy.data.materials.new('hi'); hm.use_nodes=True; nt=hm.node_tree; N,K=nt.nodes,nt.links; vc=N.new('ShaderNodeVertexColor'); vc.layer_name='C'; em=N.new('ShaderNodeEmission'); K.new(vc.outputs[0],em.inputs[0]); outn=[q for q in N if q.type=='OUTPUT_MATERIAL'][0]; bs=N['Principled BSDF']
    # weave: far too fine for the fields, so it is a bump on the way into the normal map
    tc=N.new('ShaderNodeTexCoord'); nz=N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=420; nz.inputs['Detail'].default_value=1; K.new(tc.outputs['Object'],nz.inputs['Vector']); bu=N.new('ShaderNodeBump'); K.new(nz.outputs[0],bu.inputs['Height']); K.new(bu.outputs[0],bs.inputs['Normal']); bu.inputs['Distance'].default_value=.0011
    lm={k:mat(k,0xffffff,r) for k,r in(('skin',.55),('suit',.86),('pack',.82))}; lm['eye']=mat('eye',0x1d1410,.16); lm['glint']=mat('glint',0xffffff,.4)
    HI,LO={},{}
    for n,v,t,c in M:
        h=put(n+'_h',v,t,hm); a=h.data.color_attributes.new('C','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.concatenate([c,np.ones((len(v),1))],1).astype('f').ravel()); HI[n]=h; sc.collection.objects.unlink(h)
        l=put(n,v,t,lm[S.PARTS[n][6]]); q=l.modifiers.new('d','DECIMATE'); q.ratio=min(1,S.PARTS[n][4]/len(t)); l=apply(l); smooth(l,180); LO[n]=l
    say('low')
    # what nobody can see goes: parts deep inside others
    inside={'head':[(['jacket'],.012),(['cap','helmet_'],.016),(['hair'],.010)],'hair':[(['cap'],.018),(['head'],.004)],'cap':[(['head'],.012)],'legs':[(['jacket'],.016),(['boots'],.010)],'boots':[(['legs'],.012),(['sole'],.006)],'hands':[(['jacket'],.008)],'straps':[(['jacket'],.006),(['pack'],.008)],'pad':[(['jacket'],.012),(['pack'],.010)],'zip':[(['jacket'],.003)],'eyes':[(['head'],.003)],'brows':[(['head'],.003)],'mouth':[(['head'],.003)],'laces':[(['boots'],.003)],'pom':[(['cap'],.004)],'leather':[(['pack'],.002),(['lid'],.002)],'mat':[],'jacket':[(['jacket'],9)],'lid':[(['pack'],.006)],'liner':[(['head'],.006)],'hstrap':[(['head'],.004)]}
    bmf={}
    for n,L in inside.items():
        o=LO[n]; ce=np.array([o.matrix_world@p.center for p in o.data.polygons]); Pc=np.stack([ce[:,0],ce[:,2],-ce[:,1]],1).astype('f4'); g=np.zeros(len(Pc),bool)
        for who,d in L:
            for w in who:
                if w in S.PARTS and d<9: g|=S.field(w,Pc)<-d
        if g.any():
            bm=bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm,geom=[bm.faces[i] for i in np.nonzero(g)[0]],context='FACES'); bm.to_mesh(o.data); bm.free()
    TR=tris(); say('tris',sum(TR[n] for n in LO),{n:TR[n] for n in LO})
    # one sheet for all; the face gets more of it than the sole of a boot
    sel=lambda L:(bpy.ops.object.select_all(action='DESELECT'),[o.select_set(True) for o in L],setattr(bpy.context.view_layer.objects,'active',L[0]))
    tx=[o for n,o in LO.items() if S.PARTS[n][6] in('skin','suit','pack')]
    BIG={'head':1.7,'mouth':2.2,'brows':1.5,'hair':1.1,'liner':.3,'sole':.6,'hstrap':.6,'helmet':.7,'mstrap':.7,'hands':1.25,'bottle':.8}
    for o in tx: o.data.uv_layers.new(name='UVMap')
    sel(tx); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(62),island_margin=0,scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
    for n,k in BIG.items():
        u=LO[n].data.uv_layers[0].data; a=np.empty(len(u)*2,'f'); u.foreach_get('uv',a); u.foreach_set('uv',a*k)
    sel(tx); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin=.0022,rotate=True,shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT'); say('uv')
    im={k:bpy.data.images.new(k,SZ,SZ,float_buffer=k!='nor') for k in('col','nor','ao')}
    for k in im: im[k].colorspace_settings.name='Non-Color'
    def target(k):
        for m in(lm['skin'],lm['suit'],lm['pack']):
            t=m.node_tree.nodes.get('T') or m.node_tree.nodes.new('ShaderNodeTexImage'); t.name='T'; t.image=im[k]; m.node_tree.nodes.active=t
    sc.render.bake.margin=6; sc.render.bake.use_clear=False; b=sc.render.bake; sc.cycles.samples=1
    WV={'suit':.55,'pack':.5,'skin':0}; 
    for o in list(HI.values())+list(LO.values()): o.hide_render=True
    for k in('col','nor'):
        target(k)
        if k=='col': K.new(em.outputs[0],outn.inputs[0])
        else: K.new(bs.outputs[0],outn.inputs[0])
        for n,o in LO.items():
            if o not in tx: continue
            h=HI[n]; bu.inputs['Strength'].default_value=WV[S.PARTS[n][6]]*(n not in('laces','clip','buckle','helmet','bottle','btop')); sc.collection.objects.link(h); h.hide_render=o.hide_render=False; sel([o,h]); bpy.context.view_layer.objects.active=o
            bpy.ops.object.bake(type='EMIT' if k=='col' else 'NORMAL',use_selected_to_active=True,cage_extrusion=.006,max_ray_distance=.014,margin=6,use_clear=False); o.hide_render=True; sc.collection.objects.unlink(h)
        say(k)
    target('ao'); sc.cycles.samples=24
    if not sc.world: sc.world=bpy.data.worlds.new('w')
    sc.world.light_settings.distance=.16
    # what comes off leaves no mark: rucksack, straps and helmet are shaded by the body, never the body by them. Nor by the eyes: when they blink, the skin behind them shows
    of=lambda *g:[n for n in LO if S.PARTS[n][5] in g and n not in('eyes','glint')]
    for baked,by in((of('body','cap'),[]),(of('pack','straps'),of('body')),(of('helmet'),[])):
        for n in LO: LO[n].hide_render=n not in baked+by
        sel([LO[n] for n in baked if LO[n] in tx]); bpy.ops.object.bake(type='AO',margin=6,use_clear=False)
    say('ao'); g=lambda k:(lambda a:(im[k].pixels.foreach_get(a),a.reshape(SZ,SZ,4))[1])(np.empty(SZ*SZ*4,'f'))
    A=g('ao')[...,:1]; C=g('col')[...,:3]; A=np.clip(A,0,1)**.8; C=C*(.42+.58*A)*(1-(1-A)*np.array([0,.10,.14])); s=np.where(C<.0031308,C*12.92,1.055*np.maximum(C,1e-6)**(1/2.4)-.055)
    from PIL import Image; D=os.path.dirname(os.path.abspath(sys.argv[1])); q=lambda a,f:Image.fromarray((np.clip(a[::-1],0,1)*255+.5).astype('u1')).save(f'{D}/{f}.png'); q(s,'hiker_col'); q(g('nor')[...,:3],'hiker_nor')
    ic,ino=[bpy.data.images.load(f'{D}/hiker_{k}.png') for k in('col','nor')]; ino.colorspace_settings.name='Non-Color'
    for k in('skin','suit','pack'):
        nt=lm[k].node_tree; nt.nodes.remove(nt.nodes['T']); p=nt.nodes['Principled BSDF']; a=nt.nodes.new('ShaderNodeTexImage'); a.image=ic; nt.links.new(a.outputs[0],p.inputs[0]); a=nt.nodes.new('ShaderNodeTexImage'); a.image=ino; z=nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(a.outputs[0],z.inputs[1]); nt.links.new(z.outputs[0],p.inputs['Normal'])
    # bones
    ar=bpy.data.armatures.new('rig'); rig=bpy.data.objects.new('rig',ar); sc.collection.objects.link(rig); sel([rig]); bpy.ops.object.mode_set(mode='EDIT')
    for n,(p,x) in S.JO.items():
        e=ar.edit_bones.new(n); e.head=P(*x)*S.SIZE; e.tail=e.head+Vector((0,0,.03))
        if p: e.parent=ar.edit_bones[p]
    bpy.ops.object.mode_set(mode='OBJECT'); G={}
    for n,o in LO.items():
        v=np.array([o.matrix_world@x.co for x in o.data.vertices]); v=np.stack([v[:,0],v[:,2],-v[:,1]],1); W=S.weights(n,v)
        for b_,w in W.items():
            vg=o.vertex_groups.new(name=b_)
            for i in np.nonzero(w>.003)[0]: vg.add([int(i)],float(w[i]),'REPLACE')
        o.data.transform(Matrix.Scale(S.SIZE,4)); G.setdefault(S.PARTS[n][5],[]).append(o)
    for h in HI.values(): bpy.data.objects.remove(h)
    for k,L in G.items():
        for o in L: o.hide_render=False
        o=group(k,L); o.parent=rig; o.modifiers.new('a','ARMATURE').object=rig
    say(tris())
    export(sys.argv[1],export_image_format='WEBP',export_image_quality=76,export_skins=True,export_def_bones=False,export_rest_position_armature=True,export_all_influences=False,export_vertex_color='NONE'); say('done')
if __name__=='__main__': main()
