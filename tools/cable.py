"""Firstbahn: navy barrel cabin with hanger, grip, benches and ski rack; lattice pylon; First Flyer seat; timber station."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from bl import *
out,which,shot=sys.argv[1:4]; reset()
NAVY=mat('navy',0x0e1c38,.22,.25); ALU=mat('alu',0xb9c0c4,.38,.7); GAL=mat('galv',0x8b9496,.55,.55); BK=mat('black',0x16181b,.6); FL=mat('floor',0x3a3f45,.8); BEN=mat('bench',0x59636d,.75); LIN=mat('liner',0xb6bcc0,.6); YE=mat('yellow',0xf0b41c,.5); GL=mat('glass',0x7f9fae,.06,.0,.17); RB=mat('rubber',0x1b1b1c,.9)
F=-4.35 # floor height below the rope
def cab(lo=False):
    NU,NV=(64,26) if not lo else (24,9); y0,y1=F-.16,F+2.06; hx,hz=.92,1.0
    pr=[(0,.70),(.06,.80),(.16,.90),(.30,.975),(.42,1.0),(.55,.985),(.70,.93),(.84,.845),(.94,.75),(1,.60)]
    def w(v):
        i=max(j for j in range(len(pr)-1) if pr[j][0]<=v+1e-9); t=(v-pr[i][0])/(pr[i+1][0]-pr[i][0]); t=t*t*(3-2*t)*.35+t*.65; return pr[i][1]*(1-t)+pr[i+1][1]*t
    def pt(u,v,g=1.):
        a=u*2*math.pi+math.pi/4; se=lambda t:math.copysign(abs(t)**.40,t); k=w(v); return (hx*k*g*se(math.cos(a)),y0+(y1-y0)*v,hz*(.45*k+.55*(.90+.10*k))*g*se(math.sin(a)))
    bm=bmesh.new(); V=[[bm.verts.new(P(*pt(u/NU,v/(NV-1)))) for v in range(NV)] for u in range(NU)]; me=bpy.data.meshes.new('s')
    for u in range(NU):
        for v in range(NV-1): bm.faces.new([V[(u+1)%NU][v],V[u][v],V[u][v+1],V[(u+1)%NU][v+1]])
    me.materials.append(NAVY); me.materials.append(GL); bm.faces.ensure_lookup_table()
    if not lo:
        for co,no in [((s*.66,0,0),(1,0,0)) for s in(1,-1)]+[((0,s*.74,0),(0,1,0)) for s in(1,-1)]+[((0,0,y0+(y1-y0)*t),(0,0,1)) for t in(.17,.40,.86,.87)]: bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=co,plane_no=no)
    # windows: door sides (left/right) reach low, end windows start above the bench backs
    for f in bm.faces:
        c=f.calc_center_median(); x,y,z=c.x,c.z,-c.y; v=(y-y0)/(y1-y0); side=abs(x)/hx>abs(z)/hz
        if side: win=.17<v<.87 and abs(z)<.74 
        else: win=.40<v<.86 and abs(x)<.66
        f.material_index=1 if win else 0
    bm.normal_update(); fr=bm.copy(); bmesh.ops.delete(fr,geom=[f for f in fr.faces if f.material_index==1],context='FACES'); bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.material_index==0],context='FACES')
    a=bpy.data.meshes.new('frame'); fr.to_mesh(a); a.materials.append(NAVY); a.materials.append(LIN); a.materials.append(BK); g=bpy.data.meshes.new('gl'); bm.to_mesh(g); g.materials.append(GL)
    for p in g.polygons: p.material_index=0
    fo=obj(a,None); go=obj(g,None)
    if not lo:
        s=fo.modifiers.new('s','SOLIDIFY'); s.thickness=.045; s.offset=-1; s.material_offset=1; s.material_offset_rim=2; fo=apply(fo)
    smooth(fo,50); smooth(go,80); body=[fo]
    if lo:
        body+=[box(1.2,.05,1.3,0,F-.02,0,FL,0),box(1.4,.10,.40,0,F+.45,.62,BEN,0),box(1.4,.10,.40,0,F+.45,-.62,BEN,0),box(1.45,.02,1.5,0,F+2.045,0,NAVY,0)]
        body+=[tube([(0,F+2.05,0),(0,F+2.45,0),(.34,F+2.75,0),(.34,F+3.55,0),(.05,F+4.05,0),(0,-.10,0)],.045,GAL,2,1),box(.22,.26,.80,0,-.05,0,BK,0),box(1.1,.07,.10,0,F+2.14,0,GAL,0)]
        return group('cabin_lo',body),group('glass_lo',[go])
    # floor, ceiling, benches with rounded cushions, hand rails
    body+=[box(1.50,.05,1.62,0,F-.025,0,FL,.02),box(1.16,.03,1.34,0,F+1.985,0,LIN,.01),box(1.24,.05,1.40,0,F+2.05,0,NAVY,.02)]
    for s in(1,-1):
        body+=[box(1.36,.09,.40,0,F+.44,s*.64,BEN,.035,seg=4),box(1.32,.34,.06,0,F+.68,s*.855,BEN,.028,rx=s*.10,seg=4),box(1.30,.36,.05,0,F+.20,s*.52,LIN,.01),bar((-.55,F+1.93,s*.42),(.55,F+1.93,s*.42),.012,ALU)]
        for x in(-.225,.225): body.append(box(.008,.012,.36,x,F+.488,s*.64,BK,0))
        # sliding door: seam, gaskets, guide rail, step, handle
        body+=[tube([tuple(pt((.125 if s>0 else .625)*0+(0 if 0 else (.875 if s>0 else .375)),.13+.78*i/12,1.004)) for i in range(13)],.007,BK,2,1),tube([(s*.66,F-.03,-.80),(s*.70,F-.03,0),(s*.66,F-.03,.80)],.014,ALU,6,2),box(.10,.025,1.05,s*.70,F-.10,0,GAL,.006),tube([(s*.80,F+1.90,-.80),(s*.845,F+1.905,0),(s*.80,F+1.90,.80)],.013,ALU,6,2)]
        for z in(-.09,.09): body.append(tube([(s*.945,F+.95,z),(s*.965,F+1.05,z),(s*.945,F+1.15,z)],.010,ALU,5,2))
        # ski rack on the outside
        for z in(-.46,.46): body+=[tube([(s*.88,F+.50,z-.20),(s*1.01,F+.47,z-.20),(s*1.01,F+.47,z+.20),(s*.88,F+.50,z+.20)],.010,GAL,5,2),box(.10,.02,.42,s*.955,F+.38,z,BK,.004)]
        body+=[text('FIRST',.17,0,F+.42,s*.984,YE,0 if s>0 else math.pi)]
        for x in(-.62,.62): body.append(box(.05,.03,.62,x,F+2.085,s*.30,GAL,.006))
    for i in range(6): body.append(box(.20,.012,.02,0,F+1.99,-.20+i*.08,BK,0))
    # number, bottom bumper loop, roof cradle, J arm, damper, detachable grip with rollers
    body+=[text('151',.085,.52,F+.27,.968,LIN,0),tube([(-.32,F-.14,-.35),(-.32,F-.34,-.30),(-.32,F-.34,.30),(-.32,F-.14,.35)],.016,GAL,6,2),tube([(.32,F-.14,-.35),(.32,F-.34,-.30),(.32,F-.34,.30),(.32,F-.14,.35)],.016,GAL,6,2),bar((-.32,F-.335,0),(.32,F-.335,0),.012,GAL)]
    body+=[box(1.36,.075,.11,0,F+2.13,.28,GAL,.012),box(1.36,.075,.11,0,F+2.13,-.28,GAL,.012),box(.16,.10,.72,0,F+2.17,0,GAL,.015)]
    for z in(-.05,.05): body.append(tube([(0,F+2.18,z),(0,F+2.40,z),(.10,F+2.60,z),(.33,F+2.76,z),(.40,F+2.98,z),(.40,F+3.45,z),(.34,F+3.80,z),(.14,F+4.02,z),(.06,-.16,z)],.034,GAL,8,4))
    body+=[box(.09,.05,.15,.40,F+3.15,0,GAL,.01),box(.09,.05,.15,.40,F+3.45,0,GAL,.01),bar((.02,F+2.25,.13),(.36,F+3.10,.13),.020,ALU),bar((.02,F+2.25,.13),(.20,F+2.70,.13),.030,BK)]
    body+=[box(.16,.20,.58,.07,-.16,0,GAL,.03),box(.10,.16,.30,.0,-.02,0,BK,.02),box(.30,.05,.12,.16,.04,.16,GAL,.01),box(.30,.05,.12,.16,.04,-.16,GAL,.01),tube([(.10,-.05,-.30),(.18,.10,0),(.10,-.05,.30)],.022,ALU,6,3)]
    for z in(-.24,.24): body.append(lathe([(-.03,0),(-.03,.075),(-.02,.085),(.02,.085),(.03,.075),(.03,0)],RB,.20,-.12,z,20))
    for z in(-.13,.13): body.append(lathe([(-.025,0),(-.025,.05),(.025,.05),(.025,0)],ALU,.24,.09,z,16))
    return group('cabin',body),group('glass',[go])
if which=='cabin':
    a,g=cab(); ao([a],32,.45,.40); L=cab(True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(out[:-4]+'.blend')); [setattr(o,'hide_render',True) for o in L]
    render(shot+'_a.jpg',P(4.2,F+.6,5.0),P(0,F+1.9,0),620,900,55,24); render(shot+'_b.jpg',P(-.05,F+1.45,-.62),P(.15,F+1.1,2),760,560,22,24); render(shot+'_c.jpg',P(1.8,.8,1.6),P(.1,-.5,0),620,560,45,20)
    for o in L: o.hide_render=False
    if 'AO' not in L[0].data.color_attributes:
        c=L[0].data.color_attributes.new('AO','BYTE_COLOR','CORNER'); [setattr(e,'color',(1,1,1,1)) for e in c.data]
if which=='pylon':
    def shaft(h,n,name):
        o=[]; b0,b1=1.75,.52; W=lambda t:b0*(1-t)+b1*t; zs=[ (1-(1-i/n)**1.0) for i in range(n+1)]
        ang=lambda a,b,r:box_bar(a,b,r)
        def box_bar(a,b,r): return tube([a,b],r,GAL,1,0,bez=False,cap=False)
        for sx in(1,-1):
            for sz in(1,-1): o.append(box_bar((sx*b0,-.6/h*h*0-.6,sz*b0),(sx*b1,h,sz*b1),.085)); o.append(box(1.0,1.2,1.0,sx*b0,-.75,sz*b0,mat('concrete',0x9d9b94,.9),.05,seg=1))
        for i in range(n):
            t0,t1=zs[i],zs[i+1]; w0,w1,y0,y1=W(t0),W(t1),t0*h,t1*h
            for f in range(4):
                c=lambda k,w,y,f=f:[(k*w,y,w),(w,y,k*w),(k*w,y,-w),(-w,y,k*w)][f]
                o+=[box_bar(c(-1,w0,y0),c(1,w1,y1),.036),box_bar(c(1,w0,y0),c(-1,w1,y1),.036)]
                if i%2==0 and i: o.append(box_bar(c(-1,w0,y0),c(1,w0,y0),.036))
        for z in(-.18,.18): o.append(box_bar((b0+.06,.2,z),(b1+.06,h,z),.022))
        for i in range(int(h/.4)): t=(i*.4+.3)/h; x=b0*(1-t)+b1*t+.06; o.append(box_bar((x,i*.4+.3,-.18),(x,i*.4+.3,.18),.014))
        return group(name,o)
    s1=shaft(12,9,'shaft12'); s2=shaft(20,13,'shaft20')
    # truss crossarm, sheave trains, catwalks; origin = rope height on the centre line
    LN=2.7; h=[]; B=lambda a,b,r=.05:h.append(tube([a,b],r,GAL,1,0,bez=False,cap=False))
    for z in(.5,-.5):
        B((-LN-.5,.85,z),(LN+.5,.85,z),.075); B((-LN-.5,1.65,z*.7),(LN+.5,1.65,z*.7),.06); X=[-LN-.5+i*(2*LN+1)/10 for i in range(11)]
        for i in range(10): B((X[i],.85,z) if i%2==0 else (X[i],1.65,z*.7),(X[i+1],1.65,z*.7) if i%2==0 else (X[i+1],.85,z),.04)
        for s in(1,-1): B((s*.52,-.9,z),(s*1.7,.85,z),.055); B((s*.52,-.9,z),(s*.52,.85,z),.07)
    for x in(-LN-.5,-LN/2,0,LN/2,LN+.5): B((x,.85,.5),(x,.85,-.5),.04); B((x,1.65,.35),(x,1.65,-.35),.04)
    for s in(1,-1):
        X=s*LN; h+=[box(.10,.24,3.6,X+s*.24,-.10,0,GAL,.02),box(.12,1.0,.14,X+s*.24,.40,.5,GAL,.01),box(.12,1.0,.14,X+s*.24,.40,-.5,GAL,.01)]
        for i in range(8): z=-1.575+i*.45; h+=[lathe([(-.045,.0),(-.05,.20),(-.028,.20),(-.022,.172),(.022,.172),(.028,.20),(.05,.20),(.045,0)],RB if i%1 else BK,X,-.225,z,14),bar((X,-.225,z),(X+s*.24,-.225,z),.028,ALU,1)]
        h+=[box(.62,.03,3.9,X+s*.78,-.35,0,GAL,.0)]
        for z in(-1.9,0,1.9): B((X+s*1.06,-.35,z),(X+s*1.06,.70,z),.022); B((X+s*.24,-.15,z),(X+s*1.06,-.35,z),.025)
        B((X+s*1.06,.70,-1.9),(X+s*1.06,.70,1.9),.022); B((X+s*1.06,.20,-1.9),(X+s*1.06,.20,1.9),.018)
    hd=group('head',h); ao([hd],16,.6,.5)
    for o in(s1,s2):
        c=o.data.color_attributes.new('AO','BYTE_COLOR','CORNER'); [setattr(e,'color',(1,1,1,1)) for e in c.data]
    hd.location=P(0,20.9,0); s1.location=P(8,0,0); render(shot+'_a.jpg',P(16,9,30),P(3,11,0),620,900,45,16); hd.location=(0,0,0); s1.location=(0,0,0)
if which=='flyer':
    # the First Flyer rider hangs in a canvas sling seat under a two-wheel trolley
    CV=mat('canvas',0x8f1c1c,.85); ST=mat('strap',0x14171b,.9); R=mat('red',0x2a2d31,.4,.4); g=[]
    def sl(u,v):
        x=(u*2-1); pth=[(.30,-.06),(.16,-.115),(0,-.125),(-.13,-.09),(-.20,.05),(-.235,.24),(-.25,.42)]; t=v*6; i=min(5,int(t)); f=t-i; z=pth[i][0]*(1-f)+pth[i+1][0]*f; y=pth[i][1]*(1-f)+pth[i+1][1]*f; return (x*(.215-.03*v),y+.07*abs(x)**2.5,z+.05*abs(x)**2.5*(v>.5))
    g.append(grid(sl,9,15,CV,.014,1))
    for s in(1,-1): g+=[tube([(s*.21,-.02,.27),(s*.20,.55,.14),(s*.17,1.38,0)],.010,ST,6,1),tube([(s*.18,.38,-.22),(s*.185,.80,-.12),(s*.17,1.38,0)],.010,ST,6,1),tube([(s*.19,.02,-.12),(s*.19,.65,-.03),(s*.17,1.38,0)],.008,ST,6,1),lathe([(-.012,.03),(.012,.03),(.012,.018),(-.012,.018),(-.012,.03)],ALU,s*.17,1.40,0,16),tube([(s*.10,1.18,.02),(s*.10,1.02,.05),(s*.10,1.00,.05)],.009,ST,4,1)]
    g+=[bar((-.27,1.43,0),(.27,1.43,0),.021,ALU,4),bar((-.14,1.0,.05),(.14,1.0,.05),.016,BK,3),bar((-.02,1.43,0),(-.02,1.92,0),.016,ALU),bar((.02,1.43,0),(.02,1.92,0),.016,ALU),box(.26,.05,.05,0,.12,.17,ST,.01)]
    for s in(1,-1): g.append(box(.014,.20,.62,s*.045,2.02,0,R,.02))
    for z in(-.20,.20): g.append(lathe([(-.03,0),(-.03,.075),(-.012,.058),(.012,.058),(.03,.075),(.03,0)],ALU,0,2.10,z,24))
    g.append(box(.07,.06,.10,0,1.99,.34,BK,.015)); q=group('seat',g); ao([q],32,.25,.45); empty('grip_l',(.10,1.0,.05)); empty('grip_r',(-.10,1.0,.05)); render(shot+'_a.jpg',P(2.2,1.2,2.6),P(0,.95,0),500,760,50,20)
if which=='station':
    WD=mat('timber',0x7a5638,.75); WL=mat('larch',0x9a7048,.8); RF=mat('roof',0x45494d,.7,.3); CO=mat('concrete',0xa7a59d,.9); YL=mat('yellowline',0xe9b81a,.7); L,W=26,13; g=[]; B=lambda w,h,d,x,y,z,m,**k:g.append(box(w,h,d,x,y,z,m,k.pop('bev',.03),seg=1,**k))
    for s in(1,-1):
        B(3.1,.5,L,s*5.0,.85,0,CO); B(.12,.012,L,s*3.62,1.106,0,YL,bev=0); g.append(grid(lambda u,v,s=s:(s*(8.6*u),11.2-3.1*u,(v-.5)*(L+5)),2,2,RF,.22)); g.append(grid(lambda u,v,s=s:(s*(8.4*u),11.0-3.1*u,(v-.5)*(L+4.6)),2,2,WL,.06))
        for i in range(9):
            z=-L/2+1+i*(L-2)/8; B(.34,7.4,.34,s*6.2,4.8,z,WD); B(.22,.34,.22,s*6.2,1.25,z,GAL); g.append(tube([(s*6.2,6.6,z),(s*4.9,9.0,z)],.12,WD,1,0,bez=False)); g.append(tube([(s*6.2,8.55,z),(0,10.75,z)],.14,WD,1,0,bez=False))
            if i<8: B(.05,2.2,(L-2)/8-.4,s*6.2,2.5,z+(L-2)/16,GL,bev=0); B(.10,.10,(L-2)/8-.34,s*6.2,3.65,z+(L-2)/16,WD,bev=.01); B(.10,.10,(L-2)/8-.34,s*6.2,1.35,z+(L-2)/16,WD,bev=.01)
        # overhead rail with drive tyres that carry the cabins through
        B(.16,.30,L+3,s*2.7+s*.55,6.05,0,GAL); B(.09,.09,L+3,s*2.7+s*.18,5.62,0,ALU)
        for i in range(24): g.append(lathe([(-.06,0),(-.06,.21),(.06,.21),(.06,0)],BK,s*2.7+s*.36,6.0,-L/2+.6+i*(L-1.2)/23,14))
        for z in(-9,-3,3,9): B(.18,3.4,.18,s*2.7+s*.55,7.9,z,GAL); g.append(bar((s*4.2,7.2,z-1.2),(s*4.2,7.2,z+1.2),.05,LIN,2))
        for z in(-L/2+.2,L/2-.2):
            for y in(1.6,2.1): g.append(bar((s*3.7,y,z),(s*6.2,y,z),.03,ALU,2))
        for z in(-6,2,8): B(.42,.06,1.7,s*5.75,1.55,z,WL,bev=.015); B(.34,.42,.08,s*5.75,1.32,z-.7,GAL,bev=.01); B(.34,.42,.08,s*5.75,1.32,z+.7,GAL,bev=.01)
    for i in range(9): z=-L/2+1+i*(L-2)/8; g.append(tube([(-6.2,8.55,z),(6.2,8.55,z)],.12,WD,1,0,bez=False)); g.append(tube([(0,8.55,z),(0,10.8,z)],.10,WD,1,0,bez=False))
    B(.30,.36,L+5,0,11.05,0,WD); B(2.0,2.5,2.6,5.0,2.3,-10.2,WL); B(1.5,1.0,.06,5.0,2.75,-8.87,GL,bev=0); B(2.3,.12,2.9,5.0,3.62,-10.2,RF)
    q=group('station',g); ao([q],12,2.5,.45); render(shot+'_a.jpg',P(17,6,30),P(0,5.5,0),900,620,40,16)

if which=='glider':
    # the First Glider: a spread eagle on the rope (origin), four riders lying side by side on a bar below
    BR=mat('ebrown',0x8a4518,.8); DB=mat('edark',0x4c2510,.85); TN=mat('etan',0xc79a5c,.8); CR=mat('ecream',0xf0e4c4,.8); YE=mat('ebeak',0xf2b61a,.5); EY=mat('eeye',0x101010,.15); WT=mat('ewhite',0xf3f3ee,.5); SG=mat('esteel',0x8d959b,.4,.7); ST=mat('strap',0x14171b,.9)
    def feather(p,d,up,L,W,cols,curl=.10):
        """a cambered blade from p along d; cols = colour at root, middle, tip"""
        d=Vector(d).normalized(); up=Vector(up); s=d.cross(up).normalized(); n=s.cross(d).normalized(); NU,NV=5,9
        def f(u,v):
            a=u*2-1; w=W*(.55+.45*min(1,v*3))*(1-max(0,(v-.62)/.38)**2.2)**.5; q=Vector(p)+d*(L*v)+s*(a*w/2)-n*(curl*L*v*v)-n*(abs(a)*w*.16); return tuple(q)
        o=grid(f,NU,NV,cols[0],.006); 
        for m in cols[1:]: o.data.materials.append(m)
        P0=P(*p); D=P(*d)
        for pl in o.data.polygons:
            t=(pl.center-P0).dot(D)/L; pl.material_index=0 if t<.40 else 1 if t<.72 else 2
        return o
    def loft(secs,m,n=22):
        return grid(lambda u,v:(lambda i,f:(lambda A,B:(( A[2]*(1-f)+B[2]*f)*math.cos(u*2*math.pi),(A[1]*(1-f)+B[1]*f)+(A[3]*(1-f)+B[3]*f)*math.sin(u*2*math.pi),A[0]*(1-f)+B[0]*f))(secs[i],secs[i+1]))(min(len(secs)-2,int(v*(len(secs)-1))),v*(len(secs)-1)-min(len(secs)-2,int(v*(len(secs)-1)))),n,(len(secs)-1)*2+1,m,0,1,cyc=True)
    g=[loft([(-1.15,.30,.05,.04),(-.8,.30,.20,.15),(-.3,.32,.32,.25),(.25,.36,.34,.28),(.70,.42,.25,.23),(1.0,.46,.19,.19)],BR)]
    # head: white face, brown crown, hooked beak
    g+=[loft([(.92,.45,.19,.19),(1.10,.49,.205,.20),(1.30,.50,.185,.18),(1.45,.47,.13,.13),(1.52,.45,.05,.06)],WT),loft([(.90,.53,.185,.14),(1.10,.58,.19,.135),(1.28,.585,.155,.115),(1.42,.56,.07,.05)],BR)]
    g+=[loft([(1.40,.45,.085,.080),(1.54,.44,.070,.075),(1.66,.40,.045,.060),(1.73,.33,.020,.040),(1.74,.27,.004,.008)],YE,14),loft([(1.40,.38,.060,.030),(1.55,.365,.040,.022),(1.62,.355,.008,.008)],YE,12)]
    for q in(1,-1): g+=[lathe([(-.012,0),(-.012,.034),(.012,.026),(.016,0)],EY,q*.142,.52,1.36,16),box(.03,.022,.15,q*.145,.565,1.36,DB,.008,rx=.25)]
    for r in range(4):
        for k in range(9):
            a=(k-4)*.36+(.18 if r%2 else 0); z=.70-r*.36; R=(.30,.36,.36,.30)[r]; g.append(feather((R*math.sin(a),.36+R*.78*math.cos(a),z),(math.sin(a)*.22,-.05,-1),(math.sin(a),math.cos(a),0),.36,.20,(DB,BR,TN) if (r+k)%3 else (BR,BR,TN),.05))
    for k in range(11): a=(k-5)*.105; g.append(feather((math.sin(a)*.12,.31-abs(k-5)*.006,-.85),(math.sin(a)*1.3,-.02,-1),(0,1,0),1.02-.03*abs(k-5),.21,(BR,TN,CR),.03))
    body=[*g]
    # wings: spar to the wrist, then fingered primaries
    W={}
    for q,n in((1,'wing_l'),(-1,'wing_r')):
        root=Vector((q*.24,.46,.42)); wr=Vector((q*1.62,1.06,.62)); tip=Vector((q*2.05,1.16,.28)); w=[tube([tuple(root),tuple(root*.45+wr*.55+Vector((0,.04,.05))),tuple(wr),tuple(tip)],[.060,.052,.042,.022],WT,6,4)]
        up=Vector((-q*.38,1,0)).normalized(); E=lambda t:root*(1-t)+wr*t
        w.append(grid(lambda u,v:tuple(E(u)+Vector((0,-.035*math.sin(u*3.1),0))+Vector((q*.10*v,-.05*v,-1.02*v*(.86+.14*u)))),9,6,BR,.02))
        for k in range(13): t=(k+.3)/13; w.append(feather(tuple(E(t)+Vector((0,-.012-.001*k,-.42))),(q*(.10+.28*t),-.05,-1),tuple(up),.92+.16*t,.19,(BR,TN,CR),.09))
        for r in range(3):
            for k in range(12-r): t=(k+.5+.3*(r%2))/(12-r); w.append(feather(tuple(E(t)+Vector((0,.035-.006*r,.0-.17*r))),(q*(.12+.22*t),-.03,-1),tuple(up),.36,.17,((DB,BR,BR),(BR,BR,TN),(BR,TN,CR))[r],.06))
        for k in range(9):
            t=k/8; a=.30+1.12*t; b=wr*(1-t)+tip*t; w.append(feather(tuple(b+Vector((0,-.010*k,-.05))),(q*math.sin(a),.16+.26*t,-math.cos(a)),tuple(up),1.25+.35*math.sin(t*2.6),.20,(BR,TN,CR),.10+.03*t))
        for k in range(6): t=k/5; a=.25+1.0*t; b=wr*(1-t)+tip*t; w.append(feather(tuple(b+Vector((0,.03,.02))),(q*math.sin(a),.12,-math.cos(a)),tuple(up),.55,.19,(DB,BR,TN),.06))
        W[n]=group(n,w,tuple(root))
    # trolley, mast, rider bar
    f=[box(.11,.16,1.7,0,.10,-.05,SG,.02)]
    for z in(.55,-.62):
        f.append(lathe([(-.045,0),(-.045,.115),(-.016,.085),(.016,.085),(.045,.115),(.045,0)],ALU,0,.095,z,28)); f+=[box(.015,.24,.24,q*.062,.06,z,SG,.01) for q in(1,-1)]
    f+=[tube([(0,.05,.10),(0,-.55,-.05),(0,-1.12,-.10)],[.075,.065,.055],SG,5,4),tube([(0,.02,-.60),(0,-.55,-.42),(0,-1.08,-.14)],.035,SG,5),bar((-1.78,-1.14,-.02),(1.78,-1.14,-.02),.040,SG,4),bar((-1.70,-1.14,-.42),(1.70,-1.14,-.42),.028,SG,4),tube([(0,-1.12,-.10),(0,-1.75,-.55),(0,-2.25,-.80)],[.045,.045,.055],WT,5,4),lathe([(-.05,0),(-.05,.07),(.05,.07),(.05,0)],BK,0,-2.27,-.81,18)]
    for q in(1,-1): f+=[bar((q*.05,-.10,.05),(q*1.72,-1.12,-.02),.016,SG),bar((q*.05,-.10,-.45),(q*1.66,-1.12,-.42),.014,SG),bar((q*1.70,-1.14,-.02),(q*1.70,-1.14,-.42),.025,SG),bar((q*.8,-1.14,-.02),(q*.8,-1.14,-.42),.02,SG)]
    COL=[mat('vest0',0x1f5fc4,.85),mat('vest1',0xf2b01e,.85),mat('vest2',0xf2b01e,.85),mat('vest3',0xc8202a,.85)]; TILT=.24
    for i,x in enumerate((1.32,.46,-.46,-1.32)):
        hy=-1.86; at=lambda z,y=0:(hy+y+z*TILT)
        f.append(grid(lambda u,v,x=x:(lambda a,z:(x+(.215+.02*math.sin(v*3))*math.sin(a),at(z)-.165*math.cos(a)+.01,z))((u-.5)*2.7,-.16+.62*v),13,8,COL[i],.022,1))
        for z in(-.02,.20,.38): f.append(tube([(x+.222*math.sin(a),at(z)-.176*math.cos(a)+.01,z) for a in[-1.5+k*.3 for k in range(11)]],.013,ST,2,1))
        for q in(1,-1): f+=[tube([(x+q*.20,at(.40,.03),.40),(x+q*.19,-1.35,.14),(x+q*.15,-1.14,-.02)],.013,ST,5,1),tube([(x+q*.20,at(-.10,.03),-.10),(x+q*.19,-1.50,-.30),(x+q*.15,-1.14,-.42)],.013,ST,5,1),lathe([(-.012,.035),(.012,.035),(.012,.020),(-.012,.020),(-.012,.035)],ALU,x+q*.15,-1.16,-.02,14)]
    fr=group('frame',f); b=group('eagle',body); ao([fr,b,W['wing_l'],W['wing_r']],24,.35,.45)
    for i,x in enumerate((1.32,.46,-.46,-1.32)): empty(f'slot{i}',(x,-1.86,0))
    render(shot+'_a.jpg',P(4.2,-.6,6.2),P(0,-.35,0),900,640,45,20); render(shot+'_b.jpg',P(-3.6,2.2,-5.8),P(0,-.2,0),900,640,45,20)
export(out)
