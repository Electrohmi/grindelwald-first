"""Mountain cart (three wheels, chopper bar, foot rests on the fork) and Trottibike, modelled from reference photos."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from bl import *
out=sys.argv[1]; which=sys.argv[2]; shot=sys.argv[3] if len(sys.argv)>3 else None; reset()
AL=mat('alu',0xc9ced1,.32,.85); ST=mat('steel',0x8f979b,.38,.8); BK=mat('black',0x17181a,.55); RB=mat('rubber',0x1d1d1e,.92); RED=mat('seat',0xc21a1a,.35); GR=mat('grip',0x111112,.8); WH=mat('plate',0xe9ebec,.45); NV=mat('ink',0x10233f,.6); DK=mat('disc',0xb4babd,.3,.9)
def tyre(r,w,x,y,z,knobs,rows,h,rim):
    s=w/2; o=[lathe([(-s*.62,rim),(-s*.86,rim+.012),(-s,(r+rim)/2),(-s*.93,r-.028),(-s*.66,r-.010),(0,r-.004),(s*.66,r-.010),(s*.93,r-.028),(s,(r+rim)/2),(s*.86,rim+.012),(s*.62,rim)],RB,x,y,z,56,60)]
    bm=bmesh.new()
    for k in range(rows):
        f=(k-(rows-1)/2)/((rows-1)/2); drop=.004+abs(f)**3*.022
        for i in range(knobs):
            t=(i+(.5 if k%2 else 0))/knobs*2*math.pi; L=2*math.pi*r/knobs*.62; g=bmesh.ops.create_cube(bm,size=1)['verts']; W=w*.8/rows*.82; sk=(.55 if f<0 else -.55) if abs(f)>.05 else 0
            for v in g:
                a=v.co.x*W+f*w*.40; b=v.co.y*L+v.co.x*W*sk; c=r-drop+v.co.z*h*2-(.003 if v.co.z>0 else .0)*0
                if v.co.z>0: a-=v.co.x*W*.18; b*=.88
                c-=abs(f)*(v.co.x*f>0)*.006; v.co=P(x+a,y+c*math.cos(t)-b*math.sin(t),z+c*math.sin(t)+b*math.cos(t))
    me=bpy.data.meshes.new('k'); bm.normal_update(); bm.to_mesh(me); bm.free(); o.append(obj(me,RB)); return o
if which=='cart':
    # rear wheels: fat turf tyre on a dished alloy rim, brake disc inboard
    W={}
    for s,n in((1,'wheel_l'),(-1,'wheel_r')):
        x=s*.50; o=tyre(.255,.20,x,.255,-.52,30,5,.006,.135)
        o+=[lathe([(-.075,.137),(-.082,.146),(-.070,.128),(-.03,.118),(.02,.118),(.070,.128),(.082,.146),(.075,.137)],AL,x,.255,-.52,40),lathe([(s*.012,.119),(s*.030,.095),(s*.018,.060),(s*.050,.050),(s*.058,.030),(s*.058,0)],AL,x,.255,-.52,40)]
        for i in range(4):
            a=i*math.pi/2+.4; o.append(lathe([(s*.022,.009),(s*.034,.008),(s*.036,0)],ST,x,.255+.077*math.cos(a),-.52+.077*math.sin(a),6))
        o.append(lathe([(-s*.098,.050),(-s*.098,.088),(-s*.103,.088),(-s*.103,.050)],DK,x,.255,-.52,32,20)); W[n]=group(n,o,(x,.255,-.52))
    o=tyre(.195,.105,0,.195,.80,28,4,.005,.105); o+=[lathe([(-.042,.107),(-.046,.114),(-.036,.098),(0,.090),(.036,.098),(.046,.114),(.042,.107)],AL,0,.195,.80,36),lathe([(-.028,.092),(-.016,.05),(-.030,.026),(-.052,.022),(-.052,0)],AL,0,.195,.80,28),lathe([(.028,.092),(.016,.05),(.030,.026),(.052,.022),(.052,0)],AL,0,.195,.80,28)]; wf=group('wheel_f',o,(0,.195,.80))
    # chassis
    b=[bar((-.40,.255,-.52),(.40,.255,-.52),.026,ST),bar((-.42,.255,-.52),(.42,.255,-.52),.012,DK)]
    for s in(1,-1):
        b+=[tube([(s*.21,.262,-.55),(s*.215,.262,-.25),(s*.17,.285,.12),(s*.06,.385,.42),(s*.02,.43,.50)],.021,AL,8),box(.035,.09,.10,s*.21,.262,-.52,ST),box(.018,.075,.05,s*.385,.30,-.50,BK),tube([(s*.385,.33,-.49),(s*.28,.33,-.36),(s*.16,.31,.05),(s*.05,.42,.42)],.0045,GR,6,2)]
        b+=[tube([(s*.21,.27,-.36),(s*.205,.40,-.355),(s*.185,.545,-.372)],.014,ST,6)]
    for z,w in((-.30,.215),(-.12,.21),(.06,.185)): b.append(bar((-w,.270 if z<0 else .282,z),(w,.270 if z<0 else .282,z),.013,AL))
    b+=[tube([(-.185,.545,-.372),(0,.550,-.380),(.185,.545,-.372)],.014,ST)]
    # head tube along the steering axis
    ax=(0,.64,-.545); L=math.hypot(*ax); ax=tuple(a/L for a in ax); H=(0,.445,.515); q=lambda t,x=0:(x,H[1]+ax[1]*t,H[2]+ax[2]*t)
    b.append(bar(q(-.075),q(.075),.034,AL,5))
    # bucket seat: one moulded shell, red, with rolled edge and dark pads
    def seat(u,v,off=0):
        x=(u-.5)*2; pth=[(.17,.325),(.08,.300),(-.06,.292),(-.18,.300),(-.265,.345),(-.315,.43),(-.350,.53),(-.375,.625)]; t=v*(len(pth)-1); i=min(int(t),len(pth)-2); f=t-i; z=pth[i][0]*(1-f)+pth[i+1][0]*f; y=pth[i][1]*(1-f)+pth[i+1][1]*f
        w=.205+.02*math.sin(v*3.1)-.05*max(0,v-.75)*4*.6; side=abs(x)**3; return (x*w,y+side*(.105 if v<.6 else .03)*(1-.5*v)+off,z+side*(.075 if v>.5 else 0))
    b.append(grid(lambda u,v:seat(u,v),11,14,RED,.012,1))
    for s in(-1,1): b.append(grid(lambda u,v:(lambda p:(p[0],p[1]+.018,p[2]))(seat(.5+s*(.06+u*.26),.10+v*.38)),4,6,BK,.010,1)); b.append(grid(lambda u,v:(lambda p:(p[0],p[1]+.005,p[2]+.020))(seat(.5+s*(.06+u*.22),.66+v*.27)),4,5,BK,.010,1))
    b+=[box(.50,.105,.006,0,.335,-.80,WH,.002),text('FIRST',.075,0,.335,-.8045,NV,math.pi)]
    for s in(1,-1): b+=[tube([(s*.19,.262,-.55),(s*.19,.285,-.68),(s*.19,.33,-.79)],.011,ST)]
    b=group('body',b)
    # steering unit: twin tubes from axle plates to the wide bar, foot rests either side of the wheel
    f=[bar(q(-.105),q(.105),.020,ST,4)]
    for s in(1,-1):
        f+=[tube([(s*.075,.262,.700),(s*.075,.40,.582),(s*.075,.60,.412),(s*.080,.735,.300),(s*.125,.835,.235),(s*.215,.885,.205),(s*.36,.890,.165)],.0165,AL,8),box(.012,.15,.055,s*.074,.225,.755,AL,.004,rx=.88),bar((s*.30,.888,.182),(s*.415,.892,.150),.0195,GR,4)]
        # foot rest: a long ribbed plate lying in the plane of the sole (AN: ankle, tilted by SO), with a heel stop and two struts to the fork
        SO=.62; pl=lambda d,n,x=.163:(s*x,.332+d*math.sin(SO)-n*math.cos(SO),.647+d*math.cos(SO)+n*math.sin(SO))
        f+=[box(.126,.007,.262,*pl(.058,.0835),AL,.003,rx=-SO)]+[box(.112,.005,.007,*pl(-.045+k*.030,.0785),ST,.001,rx=-SO) for k in range(8)]+[box(.126,.030,.007,*pl(-.071,.071),AL,.003,rx=-SO)]
        f+=[bar((s*.080,.262,.715),pl(.075,.094,.215),.011,ST),bar((s*.080,.330,.642),pl(-.030,.094,.205),.009,ST)]
        f+=[tube([(s*.245,.880,.215),(s*.30,.862,.235),(s*.385,.868,.205)],.0055,ST,5,2),box(.03,.03,.035,s*.25,.888,.200,BK,.006),tube([(s*.25,.885,.21),(s*.14,.80,.29),(s*.10,.55,.47),(s*.045,.42,.55)],.004,GR,6,2)]
    f+=[box(.19,.012,.045,*q(-.085),AL,.004,rx=-.705),box(.19,.012,.045,*q(.085),AL,.004,rx=-.705),box(.15,.085,.007,0,.640,.402,WH,.003,rx=-.705),text('27',.06,0,.6435,.4065,NV,0,-.705),bar((-.08,.735,.300),(.08,.735,.300),.011,AL)]
    f+=[grid(lambda u,v:(.055*(u*2-1),.195+.222*math.sin(.75+v*1.25),.80-.222*math.cos(.75+v*1.25)-.0),5,9,BK,.004)]
    f=group('fork',f,H); child(wf,f)
    for s,n in((1,'l'),(-1,'r')): empty('grip_'+n,(s*.350,.892,.166),f); empty('peg_'+n,(s*.163,.332,.647),f)
    e=empty('axis',tuple(H[i]+ax[i] for i in range(3)),f); empty('seat',(0,.305,-.16)); cam=(P(1.9,1.25,1.9),P(0,.42,.1)); cam2=(P(-1.4,1.0,-2.1),P(0,.4,0))
else:
    OR=mat('frame',0x1b2a86,.32,.25); SP=mat('spoke',0xc3c8ca,.3,.8)
    def wheel(n,r,y,z):
        H_=.030 if z<0 else .016
        o=tyre(r,.056,0,y,z,46 if r>.3 else 36,3,.0035,r-.052); R=r-.052
        o+=[lathe([(-.017,R+.004),(-.019,R-.004),(-.013,R-.017),(0,R-.021),(.013,R-.017),(.019,R-.004),(.017,R+.004)],BK,0,y,z,48),lathe([(-.05,0),(-.05,.012),(-.034,.015),(-.036,.040),(-.030,.040),(-.027,H_),(.027,H_),(.030,.040),(.036,.040),(.034,.015),(.05,.012),(.05,0)],SP,0,y,z,20)]
        for i in range(28):
            a=i/28*2*math.pi; s=1 if i%2 else -1; h=a+(.42 if i%4<2 else -.42); o.append(bar((s*.033,y+.036*math.cos(h),z+.036*math.sin(h)),(0,y+(R-.016)*math.cos(a),z+(R-.016)*math.sin(a)),.0011,SP,0))
        return group(n,o,(0,y,z))
    RF,RR=.335,.300; ZF,ZR=.735,-.735; wf=wheel('wheel_f',RF,RF,ZF); wr=wheel('wheel_r',RR,RR,ZR)
    th=.30; ax=(0,math.cos(th),-math.sin(th)); H=(0,.735,.505); q=lambda t,x=0,f=0:(x,H[1]+ax[1]*t+f*math.sin(th),H[2]+ax[2]*t+f*math.cos(th))
    b=[bar(q(-.075),q(.075),.026,OR,5),tube([q(-.01),(0,.60,.425),(0,.44,.325),(0,.28,.275),(0,.155,.215),(0,.118,.10)],[.026,.026,.026,.026,.025,.020],OR,8,5),tube([q(.045),(0,.62,.375),(0,.46,.295)],.012,OR,6)]
    for s in(1,-1): b+=[tube([(s*.026,.150,.245),(s*.068,.122,.17),(s*.078,.120,.02),(s*.078,.120,-.30),(s*.072,.150,-.42),(s*.066,RR,ZR)],.0165,OR,8),box(.010,.075,.06,s*.066,RR,ZR,OR,.006),tube([(s*.060,.125,-.325),(s*.056,.36,-.355),(s*.050,.64,-.415)],.0125,OR,6),tube([(s*.050,.64,-.415),(s*.058,.47,-.575),(s*.066,RR+.02,ZR+.01)],.0125,OR,6)]
    b+=[box(.115,.34,.006,0,.275,-.342,OR,.003,rx=-.12),bar((-.052,.64,-.415),(.052,.64,-.415),.0125,OR),bar((-.050,.628,-.43),(.050,.628,-.43),.010,OR),box(.150,.012,.44,0,.136,-.075,DK,.004)]
    b+=[box(.010,.0035,.020,(i-3.5)*.0185+(.004 if j%2 else -.004),.1425,-.275+j*.0245,DK,0,ry=.7 if (i+j)%2 else -.7) for i in range(8) for j in range(17)]
    b+=[grid(lambda u,v:((u*2-1)*.036,RR+(RR+.022)*math.sin(.75+v*1.9)-.01*(u*2-1)**2,ZR+(RR+.022)*math.cos(.75+v*1.9)),5,16,BK,.003)]
    for s in(1,-1): b+=[box(.012,.075,.014,s*.030,.590,-.452,ST,.004),box(.012,.014,.05,s*.024,.560,-.468,GR,.003)]
    b+=[tube([(.029,.70,.500),(.030,.60,.405),(.030,.44,.300),(.030,.28,.255),(.034,.16,.20),(.055,.10,.0),(.055,.10,-.3),(.03,.55,-.40)],.0035,GR,8,2)]
    b=group('body',b)
    f=[bar(q(-.10),q(.12),.017,BK,4),tube([q(.10),q(.24),q(.33,0,.015)],.0155,BK,4),lathe([(-.028,.022),(.028,.022)],BK,*q(.33,0,.02),n=16),box(.13,.040,.050,*q(-.105,0,.012),BK,.012,rx=-th)]
    f+=[tube([(x,q(.33,0,.02)[1]+dy,q(.33,0,.02)[2]+dz) for x,dy,dz in((-.32,.055,-.075),(-.21,.055,-.045),(-.12,.030,-.005),(-.05,0,0),(.05,0,0),(.12,.030,-.005),(.21,.055,-.045),(.32,.055,-.075))],.0115,AL,6)]
    gy,gz=q(.33,0,.02)[1:]
    for s in(1,-1):
        p=q(-.11,s*.052,.015); d=(s*.055,RF,ZF); mid=tuple(p[i]*.52+d[i]*.48 for i in range(3)); f+=[bar(p,mid,.0145,AL,4),bar(mid,d,.0185,BK,4),box(.010,.045,.03,*d,BK,.004),bar((s*.212,gy+.055,gz-.046),(s*.325,gy+.055,gz-.077),.0165,GR,4)]
        f+=[tube([(s*.195,gy+.050,gz-.025),(s*.235,gy+.036,gz+.012),(s*.305,gy+.036,gz-.006)],.0045,ST,5,2),tube([(s*.19,gy+.05,gz-.03),(s*.10,gy+.02,gz+.09),(s*.03,gy-.12,gz+.09),(0,.70,.60)],.003,GR,8,2),box(.012,.075,.014,s*.030,p[1]-.066,p[2]+.030,ST,.004,rx=-th),box(.012,.014,.05,s*.0262,RF+.2157,ZF-.1654,GR,.003,rx=-th)]
    f+=[grid(lambda u,v:((u*2-1)*.036,RF+(RF+.02)*math.sin(.98+v*1.2)-.01*(u*2-1)**2,ZF-(RF+.02)*math.cos(.98+v*1.2)),5,14,BK,.003),lathe([(-.02,0),(-.02,.022),(.02,.022),(.02,0)],ST,.09,gy+.05,gz-.015,14)]
    f=group('fork',f,H); child(wf,f)
    for s,n in((1,'l'),(-1,'r')): empty('grip_'+n,(s*.268,gy+.055,gz-.061),f)
    empty('axis',tuple(H[i]+ax[i] for i in range(3)),f); empty('deck_f',(.030,.145,.060)); empty('deck_r',(-.034,.145,-.185)); cam=(P(2.3,1.15,1.5),P(0,.5,0)); cam2=(P(-1.5,1.1,-2.1),P(0,.45,0))
from mathutils.bvhtree import BVHTree
def bvh(o,X=Matrix.Identity(4)): m=X@o.matrix_world; return BVHTree.FromPolygons([m@v.co for v in o.data.vertices],[p.vertices[:] for p in o.data.polygons])
bpy.context.view_layer.update(); piv=P(*H); av=(P(*[H[i]+ax[i] for i in range(3)])-piv).normalized()
BB=bvh(b)
for st in(-.5,-.25,0,.25,.5):
    X=Matrix.Translation(piv)@Matrix.Rotation(st,4,av)@Matrix.Translation(-piv); print('CLASH',which,'steer',st,'front wheel/frame',len(bvh(wf,X).overlap(bvh(b))),'gap mm',round(1000*min(BB.find_nearest(X@wf.matrix_world@v.co)[3] for v in wf.data.vertices),1))
FB=bvh(f); print('CLASH',which,'front tyre/fork',round(1000*min(FB.find_nearest(wf.matrix_world@v.co)[3] for v in wf.data.vertices if (wf.matrix_world@v.co-wf.matrix_world.translation).length>.1),1),'mm')
for n in('wheel_r','wheel_l'):
    if n in bpy.data.objects: w_=bpy.data.objects[n]; print('CLASH',which,n,'/frame',sum(1 for i,j in bvh(w_).overlap(bvh(b)) if (w_.matrix_world@w_.data.polygons[i].center-w_.matrix_world.translation).length>.16))
M=[o for o in bpy.data.objects if o.type=='MESH']; ao(M,32,.35)
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(out[:-4]+'.blend'))
if shot: render(shot+'_a.jpg',*cam,760,640,55,20); render(shot+'_b.jpg',*cam2,760,640,55,20)
export(out)
