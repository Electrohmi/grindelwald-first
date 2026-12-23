"""Shared helpers for the Blender asset scripts. Game space: x left, y up, z forward; blender = (x,-z,y)."""
import bpy,math,os
from mathutils import Vector,Matrix
def P(x,y,z): return Vector((x,-z,y))
def reset(): bpy.ops.wm.read_factory_settings(use_empty=True)
def render(path,cam,look,w=700,h=700,lens=50,samples=24,bg=.75):
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=samples; s.cycles.use_denoising=False; s.cycles.device='CPU'
    s.render.resolution_x=w; s.render.resolution_y=h; s.view_settings.view_transform='AgX'
    if not s.world: s.world=bpy.data.worlds.new('w')
    s.world.use_nodes=True; n=s.world.node_tree.nodes.get('Background') or s.world.node_tree.nodes.new('ShaderNodeBackground'); n.inputs[0].default_value=(.55,.65,.8,1); n.inputs[1].default_value=bg
    if not n.outputs[0].links:
        o=s.world.node_tree.nodes.get('World Output') or s.world.node_tree.nodes.new('ShaderNodeOutputWorld'); s.world.node_tree.links.new(n.outputs[0],o.inputs[0])
    if 'sun' not in bpy.data.objects:
        l=bpy.data.objects.new('sun',bpy.data.lights.new('sun','SUN')); l.data.energy=3.5; l.data.angle=.05; l.rotation_euler=(.75,.35,.6); s.collection.objects.link(l)
    c=bpy.data.objects.get('cam')
    if not c: c=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); s.collection.objects.link(c)
    c.data.lens=lens; c.location=cam; c.rotation_euler=(look-cam).to_track_quat('-Z','Y').to_euler(); s.camera=c
    s.render.image_settings.file_format='JPEG'; s.render.filepath=os.path.abspath(path); bpy.ops.render.render(write_still=True)
import bmesh
MAT={}
def mat(n,c,rough=.5,metal=0.,alpha=1.,emit=None):
    if n in MAT: return MAT[n]
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes.get('Principled BSDF'); c=tuple(((c>>s&255)/255)**2.2 for s in(16,8,0))
    b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; b.inputs['Alpha'].default_value=alpha
    if alpha<1: m.surface_render_method='BLENDED'
    MAT[n]=m; return m
def obj(me,m,name='o'):
    o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o)
    if m: me.materials.append(m)
    return o
def smooth(o,ang=40):
    for p in o.data.polygons: p.use_smooth=True
    try: o.data.set_sharp_from_angle(angle=math.radians(ang))
    except Exception: pass
    return o
def apply(o):
    dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg),depsgraph=dg); mw=o.matrix_world.copy(); n=o.name; ms=[s for s in o.data.materials]; bpy.data.objects.remove(o)
    q=bpy.data.objects.new(n,me); bpy.context.scene.collection.objects.link(q); q.matrix_world=mw
    if not me.materials:
        for x in ms: me.materials.append(x)
    return q
def tube(pts,r,m,seg=5,res=4,cyc=False,bez=True,cap=True):
    """bent tube through game-space points; r may be one radius or one per point"""
    cu=bpy.data.curves.new('t','CURVE'); cu.dimensions='3D'; cu.bevel_resolution=res; cu.resolution_u=seg; cu.bevel_depth=1; cu.use_fill_caps=cap
    s=cu.splines.new('BEZIER' if bez else 'POLY'); pp=s.bezier_points if bez else s.points; pp.add(len(pts)-1)
    for i,(q,p) in enumerate(zip(pp,pts)):
        if bez: q.co=P(*p); q.handle_left_type=q.handle_right_type='AUTO'
        else: q.co=(*P(*p),1)
        q.radius=r[i] if isinstance(r,(list,tuple)) else r
    s.use_cyclic_u=cyc; o=bpy.data.objects.new('t',cu); bpy.context.scene.collection.objects.link(o); cu.materials.append(m); return smooth(apply(o))
def bar(a,b,r,m,res=3): return tube([a,b],r,m,1,res,bez=False)
def box(w,h,d,x,y,z,m,bev=.006,rx=0,ry=0,rz=0,seg=2):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); me=bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); o=obj(me,m); o.scale=(w,d,h)
    # game rotations: rx about left axis, ry about up, rz about forward
    G=Matrix(((1,0,0),(0,0,-1),(0,1,0))); R=G@(Matrix.Rotation(ry,3,'Y')@Matrix.Rotation(rx,3,'X')@Matrix.Rotation(rz,3,'Z'))@G.inverted()
    o.matrix_world=Matrix.Translation(P(x,y,z))@R.to_4x4()@Matrix.Diagonal((w,d,h,1)); bpy.context.view_layer.update(); me.transform(o.matrix_world); o.matrix_world=Matrix.Identity(4)
    if bev: q=o.modifiers.new('b','BEVEL'); q.width=min(bev,w*.45,h*.45,d*.45); q.segments=seg; o=apply(o)
    return smooth(o,35)
def lathe(prof,m,x=0,y=0,z=0,n=40,ang=40):
    """profile [(axial,radius)] spun round the left-right axis"""
    bm=bmesh.new(); R=[[bm.verts.new(P(x+a,y+r*math.cos(t),z+r*math.sin(t))) for a,r in prof] for t in [i/n*2*math.pi for i in range(n)]]
    for i in range(n):
        for j in range(len(prof)-1):
            q=[R[i][j],R[i][j+1],R[(i+1)%n][j+1],R[(i+1)%n][j]]
            try: bm.faces.new(q)
            except ValueError: pass
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new('l'); bm.to_mesh(me); bm.free(); return smooth(obj(me,m),ang)
def grid(fn,nu,nv,m,thick=0,sub=0,cyc=False):
    bm=bmesh.new(); V=[[bm.verts.new(P(*fn(u/(nu if cyc else nu-1),v/(nv-1)))) for v in range(nv)] for u in range(nu)]
    for u in range(nu if cyc else nu-1):
        for v in range(nv-1): bm.faces.new([V[u][v],V[(u+1)%nu][v],V[(u+1)%nu][v+1],V[u][v+1]])
    me=bpy.data.meshes.new('g'); bm.to_mesh(me); bm.free(); o=obj(me,m)
    if thick: q=o.modifiers.new('s','SOLIDIFY'); q.thickness=thick; q.offset=0
    if sub: q=o.modifiers.new('u','SUBSURF'); q.levels=q.render_levels=sub
    return smooth(apply(o) if thick or sub else o,50)
def text(s,size,x,y,z,m,ry=0,rx=0):
    cu=bpy.data.curves.new('x','FONT'); cu.body=s; cu.size=size; cu.align_x='CENTER'; cu.align_y='CENTER'; cu.extrude=.001; cu.resolution_u=3; o=bpy.data.objects.new('x',cu); bpy.context.scene.collection.objects.link(o); cu.materials.append(m)
    o.rotation_euler=(math.pi/2+rx,0,ry); o.location=P(x,y,z); bpy.context.view_layer.update(); o=apply(o); o.data.transform(o.matrix_world); o.matrix_world=Matrix.Identity(4); return o
def group(name,objs,pivot=(0,0,0)):
    objs=[o for o in objs if o]; bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]; bpy.ops.object.join(); o=bpy.context.view_layer.objects.active; o.name=o.data.name=name; p=P(*pivot); o.data.transform(Matrix.Translation(-p)); o.location=p; return o
def empty(name,p,parent=None):
    e=bpy.data.objects.new(name,None); bpy.context.scene.collection.objects.link(e); e.location=P(*p)
    if parent: bpy.context.view_layer.update(); e.parent=parent; e.matrix_parent_inverse=parent.matrix_world.inverted()
    return e
def child(o,parent): bpy.context.view_layer.update(); o.parent=parent; o.matrix_parent_inverse=parent.matrix_world.inverted()
def ao(objs,samples=48,dist=.5,floor=.35):
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=samples; s.cycles.device='CPU'
    if not s.world: s.world=bpy.data.worlds.new('w')
    s.world.light_settings.distance=dist; bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        a=o.data.color_attributes.get('AO') or o.data.color_attributes.new('AO','BYTE_COLOR','CORNER'); o.data.color_attributes.active_color=a; o.data.color_attributes.render_color_index=o.data.color_attributes.find('AO'); o.select_set(True); bpy.context.view_layer.objects.active=o
        bpy.ops.object.bake(type='AO',target='VERTEX_COLORS'); o.select_set(False); n=len(a.data)
        import numpy as np
        c=np.empty(n*4,'f'); a.data.foreach_get('color',c); c=c.reshape(-1,4); c[:,:3]=floor+(1-floor)*c[:,:3]; a.data.foreach_set('color',c.ravel())
def tris(): return {o.name:sum(len(p.vertices)-2 for p in o.data.polygons) for o in bpy.data.objects if o.type=='MESH'}
def export(path,**k):
    for n in('cam','sun'):
        if n in bpy.data.objects: bpy.data.objects.remove(bpy.data.objects[n])
    a=dict(filepath=os.path.abspath(path),export_format='GLB',export_yup=True,export_apply=False,export_animations=False,export_vertex_color='ACTIVE',export_cameras=False,export_lights=False); a.update(k); bpy.ops.export_scene.gltf(**a); print('EXPORT',path,os.path.getsize(path),tris())
