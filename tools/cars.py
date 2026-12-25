"""The vehicles on the streets, prepared from free models (all CC BY 4.0; authors in the README): real size, colours kept in the corners instead of pictures, paint as a material of its own, a detailed and a simple version.
usage: python3 -I cars.py folder_with_glbs out.glb [preview.jpg]"""
import sys,os,math,colorsys,numpy as np
import bpy,bmesh
from mathutils import Vector,Matrix
SRC,OUT=sys.argv[1:3]
# name: which way the front looks in the file, size in metres [length, width without mirrors or None, height or None], painted materials, thrown away, triangles near and far
# glass: extra names; waist: height of the window line, for the simple version
CARS={'kiri':('-x',(4.55,),['solar_body'],['solar_void'],[],.92),'ace':('-x',(4.05,),['MODERNHATCH_body*'],['INTERIOR'],[],.95),'sigil':('-y',(4.55,),['body'],['void'],[],.88),'wagon':('+y',(4.78,),['.001','.002'],[],[],.92),
 'van':('-y',(4.95,),['Material.001*'],[],['Material.003'],1.05),'sprinter':('-y',(5.95,),['material'],[],['.012'],1.25),'lct':('-x',(6.6,),['PLASTIC*','BODY*'],['VOID'],[],9),'bus':('+x',(11.8,2.95,3.15),['PlasticWhite','LightOrange'],[],[],1.15)}
FILE={'bus':'busB'};NEAR,FAR=3600,420
bpy.ops.wm.read_factory_settings(use_empty=True)
M={n:bpy.data.materials.new(n) for n in('paint','rest','shine')}
for m in M.values(): m.use_fake_user=True
def look(m): # base colour of a material: picture or plain
    if not m.node_tree: return None,(.5,.5,.5)
    for n in m.node_tree.nodes:
        if n.type=='BSDF_PRINCIPLED':
            i=n.inputs['Base Color'];f=tuple(i.default_value[:3])
            if i.is_linked:
                q=[i.links[0].from_node];seen=[]
                while q:
                    k=q.pop(0);seen.append(k)
                    if k.type=='TEX_IMAGE' and k.image: a=np.array(k.image.pixels[:],'f').reshape(k.image.size[1],k.image.size[0],-1)[:,:,:3];return a,(1,1,1)
                    for j in k.inputs:
                        if j.is_linked and j.links[0].from_node not in seen: q.append(j.links[0].from_node)
            return None,f
    return None,(.5,.5,.5)
out=[]
def simple(name,V,F,waist):
    """the same outline in about a hundred triangles: a loft through 14 cross-sections with the windows as a dark band"""
    # heights of the outline from points spread over all triangles near the middle
    rg=np.random.default_rng(1);ar=np.linalg.norm(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]),axis=1);F=F[rg.choice(len(F),60000,p=ar/ar.sum())];a=rg.random((len(F),1,2));a=np.where(a.sum(2,keepdims=True)>1,1-a,a);T=V[F];Q=(T[:,None,0]+a[:,:,:1]*(T[:,None,1]-T[:,None,0])+a[:,:,1:]*(T[:,None,2]-T[:,None,0])).reshape(-1,3)
    L=Q;y0,y1=L[:,1].min(),L[:,1].max();body=Q[(Q[:,2]>.5)&(Q[:,2]<.85)];w=np.percentile(np.abs(body[:,0]),97);n=15;ys=np.linspace(y0,y1,n);tops=[]
    for i,y in enumerate(ys):
        q=Q[(np.abs(Q[:,1]-np.clip(y,y0+.12,y1-.12))<(y1-y0)/n*.45)&(np.abs(Q[:,0])<.45)];tops.append(np.percentile(q[:,2],99))
    H=max(tops);P=[];F2=[];K2=[];C2=[];wa=min(waist,H-.05);lean=.80 if H<1.7 else .95
    for y,t in zip(ys,tops):
        b=min(t,wa);e=0 if t<=wa+.02 else 1;x=w*(1-(1-lean)*max(0,t-wa)/(H-wa)) if e else w*.96;P+=[(-w*.97,y,.24),(-w,y,b),(-x,y,t),(x,y,t),(w,y,b),(w*.97,y,.24)]
    dark=(.035,.05,.06)
    def put(f,k,c): F2.append(f);K2.append(k);C2.append(c)
    for i in range(n-1):
        a,b=i*6,i*6+6;up=max(tops[i],tops[i+1])>wa+.05;steep=abs(tops[i]-tops[i+1])>(y1-y0)/n*.33 and up and waist<9
        put([a+1,a+0,b+0,b+1],0,(1,1,1));put([a+4,b+4,b+5,a+5],0,(1,1,1));put([a+2,a+3,b+3,b+2][::-1],*((1,dark) if steep else (1,(.05,.05,.055)) if name=='bus' else (0,(1,1,1))))
        if up:
            g=(1,dark) if waist<9 or i<2 else (0,(1,1,1));put([a+2,a+1,b+1,b+2],*g);put([a+3,b+3,b+4,a+4],*g)
    e=(n-1)*6;put([0,1,4,5],1,(.05,.05,.055));put([1,2,3,4],1,dark);put([e+5,e+4,e+1,e][:],0,(1,1,1));put([e+4,e+3,e+2,e+1],1,dark)
    r=.33 if H<2.2 else .42 if H<3 else .5
    for yc in(y0+(.19 if H<2 else .2)*(y1-y0),y1-(.19 if H<2 else .24)*(y1-y0)):
        for sx in(-1,1):
            k=len(P);xo=sx*(w+.015)
            for j in range(8): t=j/8*2*math.pi;P.append((xo,yc+r*math.cos(t),r+r*math.sin(t)))
            put([k+j for j in range(8)][::sx],1,(.02,.02,.022))
    # every face looks outward: away from the line down the middle of the car (wheels: away from the car's side)
    A_=np.array(P,float)
    for j,f in enumerate(F2):
        v=A_[f];nn=sum(np.cross(v[q],v[(q+1)%len(f)]) for q in range(len(f)));c=v.mean(0);ax=np.array([0,np.clip(c[1],y0+.5,y1-.5),min(c[2],.7) if len(f)==4 and abs(c[0])>.3 else .5]) if len(f)==4 else np.array([0,c[1],c[2]])
        if nn@(c-ax)<0: F2[j]=f[::-1]
    me=bpy.data.meshes.new(name+'_far');me.from_pydata([tuple(map(float,p)) for p in P],[],F2)
    for m in M.values(): me.materials.append(m)
    me.polygons.foreach_set('material_index',K2);bm=bmesh.new();bm.from_mesh(me);cl=bm.loops.layers.float_color.new('Color')
    for f,c in zip(bm.faces,C2):
        for l in f.loops: l[cl]=(*c,1)
    bm.to_mesh(me);bm.free();me.set_sharp_from_angle(angle=.6);me.color_attributes.active_color_index=0;me.color_attributes.render_color_index=0;o=bpy.data.objects.new(me.name,me);bpy.context.scene.collection.objects.link(o);out.append(o);print('    far',sum(len(f)-2 for f in F2))
for name,(front,size,paint,drop,glass,waist) in CARS.items():
    before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=os.path.join(SRC,FILE.get(name,name)+'.glb'));new=[o for o in bpy.data.objects if o not in before]
    V=[];F=[];Cc=[];K=[];cache={};rep={}
    for o in new:
        if o.type!='MESH': continue
        me=o.data;me.calc_loop_triangles();w=np.array(o.matrix_world);co=np.array([v.co[:] for v in me.vertices]).reshape(-1,3)@w[:3,:3].T+w[:3,3];uv=me.uv_layers.active;base=len(V);V.extend(map(tuple,co));flip=np.linalg.det(w[:3,:3])<0
        for t in me.loop_triangles:
            m=me.materials[t.material_index];n=m.name
            if any(d==n or (len(d)>4 and d in n) for d in drop): continue
            if m.name not in cache: cache[m.name]=look(m)
            tex,col=cache[m.name]
            if tex is not None and uv:
                q=np.mean([uv.data[l].uv[:] for l in t.loops],0);col=tex[int((q[1]%1)*tex.shape[0])%tex.shape[0],int((q[0]%1)*tex.shape[1])%tex.shape[1]];col=np.where(col<=.04045,col/12.92,((col+.055)/1.055)**2.4)
            lum=float(np.dot(col,[.21,.72,.07]));isp=any(p.rstrip('*')==n and (p[-1]!='*' or lum>.30 or name=='van' and min(me.vertices[i].co[2] for i in t.vertices)>-9 and np.mean([V[base+i][2] for i in t.vertices])>1.6) for p in paint);k=0 if isp else 1
            if n in glass or 'lass' in n and 'light' not in n.lower(): k=2;col=(.035,.05,.06)
            if k==1 and lum>.35: col=tuple(.62*float(x) for x in col)
            if k==0: col=(1,1,1)
            r=rep.setdefault(n,[0,0,np.zeros(3)]);r[0]+=1;r[1]+=k==0;r[2]+=np.array(col)
            f=[base+i for i in t.vertices];F.append(f[::-1] if flip else f);Cc.append(tuple(float(min(1,c)) for c in col));K.append(k)
    print('##',name,{a:(b[0],b[1],[round(float(x),2) for x in b[2]/b[0]]) for a,b in rep.items()})
    for o in new: bpy.data.objects.remove(o,do_unlink=True)
    bpy.data.orphans_purge(do_recursive=True)
    V=np.array(V);a={'+y':math.pi,'-y':0,'-x':math.pi/2,'+x':-math.pi/2}[front] # front to -y (which is +z in the game)
    V=V@np.array([[math.cos(a),-math.sin(a),0],[math.sin(a),math.cos(a),0],[0,0,1]]).T;u=np.unique(np.array(F));lo,hi=V[u].min(0),V[u].max(0);s=size[0]/(hi-lo)[1];sc=np.array([s,s,s])
    if len(size)>1: sc=np.array([size[1]/(hi-lo)[0],s,size[2]/(hi-lo)[2]])
    V=(V-[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2,lo[2]])*sc;print('   size',np.round((hi-lo)*sc,2),len(F))
    def build(kind,target):
        me=bpy.data.meshes.new(f'{name}_{kind}');me.from_pydata([tuple(v) for v in V],[],F)
        for m in M.values(): me.materials.append(m)
        me.polygons.foreach_set('material_index',K);bm=bmesh.new();bm.from_mesh(me);cl=bm.loops.layers.float_color.new('Color')
        for f,c in zip(bm.faces,Cc):
            for l in f.loops: l[cl]=(*c,1)
        bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.004 if kind=='near' else .03);bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS');bm.to_mesh(me);bm.free()
        o=bpy.data.objects.new(me.name,me);bpy.context.scene.collection.objects.link(o);n=len(me.polygons)
        if n>target:
            d=o.modifiers.new('d','DECIMATE');d.ratio=target/n;dg=bpy.context.evaluated_depsgraph_get();me2=bpy.data.meshes.new_from_object(o.evaluated_get(dg));o.modifiers.clear();o.data=me2;me=me2
        me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));
        me.set_sharp_from_angle(angle=math.radians(36));o.data.color_attributes.active_color_index=0;o.data.color_attributes.render_color_index=0;print('   ',kind,len(me.polygons));out.append(o);return o
    n_=NEAR+(1200 if name=='bus' else 0);build('near',n_)
    simple(name,V,np.array(F),waist)
for m in M.values():
    m.use_nodes=True;nt=m.node_tree;c=nt.nodes.new('ShaderNodeVertexColor');c.layer_name='Color';nt.links.new(c.outputs[0],nt.nodes['Principled BSDF'].inputs['Base Color'])
bpy.ops.object.select_all(action='SELECT');bpy.ops.export_scene.gltf(filepath=OUT,export_format='GLB',export_yup=True,export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_texcoords=False,export_animations=False)
print('EXPORT',os.path.getsize(OUT))
if len(sys.argv)>3:
    for i,o in enumerate(out): o.location=((i//2%4)*5.5-(8 if i%2 else 0)*0,(i//8)*13+(i%2)*26,0)
    s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=16;s.cycles.use_denoising=False;s.render.resolution_x=1500;s.render.resolution_y=900;w=bpy.data.worlds.new('w');w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.5,.6,.75,1);s.world=w
    l=bpy.data.objects.new('l',bpy.data.lights.new('l','SUN'));l.data.energy=3;l.rotation_euler=(.7,.3,.4);s.collection.objects.link(l);c=bpy.data.objects.new('c',bpy.data.cameras.new('c'));s.collection.objects.link(c);s.camera=c;c.data.lens=36
    for j,y in enumerate((6,32)):
        p=Vector((-9,y-24,13));c.location=p;c.rotation_euler=(Vector((8,y,0))-p).to_track_quat('-Z','Y').to_euler();s.render.filepath=sys.argv[3].replace('.jpg',f'{j}.jpg');s.render.image_settings.file_format='JPEG';bpy.ops.render.render(write_still=True)
