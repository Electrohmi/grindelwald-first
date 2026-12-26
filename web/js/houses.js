// Every house in the valley from the 3D survey (swissBUILDINGS3D 3.0): true roofs, walls and heights. Dressed as along the road from Bort:
// white plaster or stone below, sun-burnt timber above, wide eaves, carved balconies, shutters, geraniums, mossy tiles.
import * as THREE from 'three';
import {W,V3,mulberry,lam,height} from './world.js';
import {cull} from './veg.js';
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
const ctex=(c,rep)=>{const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.flipY=false;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t};
function wood(){const[c,g]=cv(512,512),r=mulberry(5); // 2.72 m square: sixteen squared logs, grain, end joints; v runs up
  for(let y=0;y<512;y+=32){const l=190+r()*44;g.fillStyle=`rgb(${l},${l*.97|0},${l*.93|0})`;g.fillRect(0,y,512,32);
    for(let i=0;i<60;i++){g.fillStyle=r()<.7?`rgba(60,35,15,${r()*.20})`:`rgba(255,240,215,${r()*.16})`;g.fillRect(r()*560-60,y+2+r()*27,40+r()*190,1+r()*1.4)}
    for(let i=0;i<2;i++){g.fillStyle='rgba(40,20,8,.4)';g.beginPath();g.ellipse(r()*512,y+8+r()*16,3+r()*3,2+r()*1.5,0,0,7);g.fill()}
    g.fillStyle='rgba(12,6,2,.78)';g.fillRect(0,y,512,3);g.fillStyle='rgba(12,6,2,.28)';g.fillRect(0,y+3,512,3);g.fillStyle='rgba(255,245,225,.20)';g.fillRect(0,y+28,512,3);
    const j=r()*512|0;g.fillStyle='rgba(12,6,2,.6)';g.fillRect(j,y,2,32)}
  return ctex(c,1)}
function tiles(){const[c,g]=cv(512,512),r=mulberry(9); // 3.2 m square: ten courses of sixteen flat tiles
  g.fillStyle='#555';g.fillRect(0,0,512,512);const h=51.2;for(let y=0;y<10;y++)for(let x=-1;x<17;x++){const l=165+r()*70,X=x*32+(y&1?16:0);g.fillStyle=`rgb(${l},${l},${l})`;g.fillRect(X+1,y*h+4,30,h-3);g.fillStyle=`rgba(0,0,0,${.05+r()*.14})`;g.fillRect(X+1+r()*20,y*h+4,3+r()*8,h-4);g.fillStyle='rgba(0,0,0,.55)';g.fillRect(X+1,y*h,31,5);g.fillStyle='rgba(255,255,255,.22)';g.fillRect(X+2,y*h+5,28,2)}
  return ctex(c,1)}
const CELL=256,CW=4,CH=3;
function atlas(){const[c,g]=cv(CELL*CW,CELL*CH),r=mulberry(31),at=(i,f)=>{g.save();g.translate(i%CW*CELL,(i/CW|0)*CELL);g.beginPath();g.rect(0,0,CELL,CELL);g.clip();f();g.restore()},R=(k,x,y,w,h)=>{g.fillStyle=k;g.fillRect(x,y,w,h)};
  const boards=(k,x,y,w,h,n)=>{for(let i=0;i<n;i++){R(k,x+i*w/n,y,w/n,h);R(`rgba(0,0,0,${r()*.2})`,x+i*w/n,y,w/n,h);R('rgba(0,0,0,.5)',x+i*w/n,y,2,h)}};
  const glass=(x,y,w,h)=>{const q=g.createLinearGradient(x,y,x+w*.6,y+h);q.addColorStop(0,'#8aa0ae');q.addColorStop(.35,'#46596a');q.addColorStop(1,'#141b22');g.fillStyle=q;g.fillRect(x,y,w,h);g.fillStyle='rgba(240,236,226,.55)';g.beginPath();g.moveTo(x,y);g.lineTo(x+w*.42,y);g.quadraticCurveTo(x+w*.2,y+h*.5,x,y+h*.72);g.fill();g.beginPath();g.moveTo(x+w,y);g.lineTo(x+w*.58,y);g.quadraticCurveTo(x+w*.8,y+h*.5,x+w,y+h*.72);g.fill()};
  const flowers=(x,y,w,h,n)=>{R('#2f4a1e',x,y,w,h);for(let i=0;i<n;i++){g.fillStyle=['#c81e2b','#e23b48','#d62a50','#b5121f','#4f7f35','#3c6a2a','#74a04a'][r()*7|0];g.beginPath();g.arc(x+r()*w,y+r()*h,3+r()*5,0,7);g.fill()}};
  // 0-3: windows, 1.79 m x 1.44 m, shutters green / red / brown / none with a gable frame
  [['#3f6b46','#2e5236'],['#9c2f26','#7a221c'],['#6b4526','#4e301a'],0].forEach((k,i)=>at(i,()=>{R(k?'#2a190e':'#3a2414',0,0,256,256);const x=k?62:30,w=k?132:196;R('#efe8d8',x-6,8,w+12,k?206:236);glass(x,16,w,k?190:222);R('#efe8d8',x+w/2-5,16,10,k?190:222);R('#efe8d8',x,k?78:90,w,6);R('rgba(0,0,0,.45)',x,16,w,6);
    if(k){for(const X of[2,202]){R(k[0],X,6,52,208);R(k[1],X+5,14,42,90);R(k[1],X+5,114,42,92);for(let y=18;y<204;y+=8)if(y<100||y>116)R('rgba(255,255,255,.14)',X+7,y,38,3)}R('#4a2d18',44,214,168,10);flowers(48,206,160,30,150);R('#5a3820',46,234,164,22)}}));
  // 4 front door, 5 double garage or barn door, 6 carved railing (1 m), 7 stacked firewood
  at(4,()=>{R('#2a190e',0,0,256,256);boards('#7a4a26',18,10,220,246,6);R('#3a2414',18,10,220,10);R('#e9e2d2',70,34,116,92);glass(78,42,100,76);R('#d7c9a0',206,140,14,22)});
  at(5,()=>{R('#24160c',0,0,256,256);boards('#6a4526',10,12,236,240,14);R('#2b190d',126,12,5,240);for(const y of[52,190])for(const x of[14,136])R('#1c120a',x,y,86,8);R('#c9c0ae',30,30,70,34);R('#c9c0ae',156,30,70,34);R('#1f2a33',35,35,60,24);R('#1f2a33',161,35,60,24)});
  at(6,()=>{R('#20130a',0,0,256,256);for(let x=0;x<256;x+=32){R('#8a5a33',x+3,0,26,256);R(`rgba(0,0,0,${r()*.2})`,x+3,0,26,256);g.fillStyle='#1c1009';for(const y of[74,150]){g.beginPath();g.ellipse(x+32,y,7,17,0,0,7);g.fill();g.beginPath();g.ellipse(x,y,7,17,0,0,7);g.fill()}g.beginPath();g.arc(x+16,112,5,0,7);g.fill()}R('#6d4425',0,0,256,24);R('#54331b',0,24,256,4);R('#6d4425',0,226,256,30)});
  at(7,()=>{R('#1d130b',0,0,256,256);for(let y=0;y<13;y++)for(let x=0;x<13;x++){const X=x*21+(y&1?10:0)+r()*4,Y=y*20.5+8+r()*4,q=8+r()*4,l=150+r()*70;g.fillStyle=`rgb(${l},${l*.76|0},${l*.48|0})`;g.beginPath();if(r()<.6){g.moveTo(X-q,Y+q*.7);g.lineTo(X+q,Y+q*.7);g.lineTo(X+(r()-.5)*q,Y-q)}else g.arc(X,Y,q,0,7);g.fill();g.strokeStyle='rgba(70,40,18,.8)';g.lineWidth=1.5;g.stroke()}});
  at(8,()=>flowers(0,0,256,256,900));
  return ctex(c,0)}
// houses whose real look is known: t timber, r roof, w wall style (4: plaster all the way up), s shutters
const DKW=[.075,.042,.026],GRY=[.125,.120,.110],ORG=[.40,.150,.062],LOOK={'-1568,2095':{t:[.17,.18,.185],r:[.24,.26,.275],w:1,all:1},'-1552,2103':{t:[.17,.18,.185],r:[.24,.26,.275],w:1,all:1},'-844,2155':{t:DKW,r:GRY,w:1,all:1},'-830,2146':{w:2,white:1,s:2,r:GRY},'-816,2137':{t:DKW,r:GRY},'-766,2147':{r:ORG,w:2,white:1},'-739,2146':{t:DKW,r:GRY},'-773,2202':{t:DKW,r:GRY,s:3,w:1,all:1},'-834,2221':{t:DKW,r:GRY,s:3,w:1,all:1}};
export function houses(scene,skip){
  const near=(x,z)=>skip.some(s=>Math.hypot(x-s.x,z-s.z)<s.r);
  const mat=lam({side:2},{key:'houses',uniforms:{tWood:{value:wood()},tTiles:{value:tiles()},tAtlas:{value:atlas()}},
    vp:'attribute vec3 aU,aC;varying vec3 vU,vK;',vb:'vU=aU;vK=aC;',fp:'uniform sampler2D tWood,tTiles,tAtlas;varying vec3 vU,vK;',
    fc:`{vec3 k=vK;vec4 nz=texture2D(uNoise,(vW.xz+vW.y*.7)/23.);
     if(vU.z<.5){ // roof
       if(!gl_FrontFacing)diffuseColor.rgb=vec3(.115,.062,.034);
       else{float t=texture2D(tTiles,vU.xy/3.2).g;vec4 n2=texture2D(uNoise,vU.xy/7.);diffuseColor.rgb=k*(.45+.95*t)*(.80+.40*nz.g);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.115,.045)*(.6+.6*t),smoothstep(.54,.72,n2.r*.6+nz.b*.4)*.6);}
     }else if(vU.z<3.5){float w=texture2D(tWood,vU.xy/2.72).g;vec3 tb=k*(.24+1.02*w*w)*(.82+.36*nz.r),pl;
       pl=vec3(.70,.67,.60)*(.88+.20*nz.g)*(1.-.25*smoothstep(.5,.75,texture2D(uNoise,vU.xy/vec2(3.,9.)).b));
       if(vU.z>2.5){vec4 s=texture2D(uNoise,vU.xy/vec2(2.2,1.5));vec2 q=vU.xy*vec2(2.1,3.4)+(s.rg-.5)*1.2;q.x+=floor(q.y)*.37;vec2 f=abs(fract(q)-.5);float jn=smoothstep(.5,.40,max(f.x,f.y));pl=mix(vec3(.23,.215,.19),vec3(.34,.325,.30),s.b)*mix(.45,1.,jn);} // field stone
       float up=vU.z>1.5&&vU.z<2.5?smoothstep(2.58,2.62,vU.y):step(0.,vU.y);diffuseColor.rgb=mix(pl,tb,up);
       diffuseColor.rgb*=mix(1.,.62,step(abs(vU.y+.06),.07)*step(vU.z,1.5));
     }else if(vU.z<4.5)diffuseColor.rgb=texture2D(tAtlas,vU.xy).rgb*k;else diffuseColor.rgb=k*(.75+.5*nz.r);}`});
  const cells=new Map(),cell=(x,z,s,d)=>{const k=d+','+Math.floor(x/s)+','+Math.floor(z/s);let c=cells.get(k);if(!c)cells.set(k,c={d,p:[],n:[],u:[],c:[],i:[]});return c};
  const TB=[[.215,.098,.048],[.150,.075,.040],[.27,.118,.052],[.36,.19,.085],[.175,.112,.072]],BN=[[.115,.066,.040],[.165,.105,.066],[.20,.155,.120]],RF=[[.215,.168,.118],[.180,.157,.120],[.25,.140,.080],[.148,.140,.122],[.265,.245,.200],[.205,.150,.098]],DK=[.120,.064,.034];
  let nH=0;for(const h of W.houses){const[x0,z0,y0]=h.o;if(near(x0,z0))continue;nH++;
    if(x0<-1000&&z0>1300&&h.w.length>5){const v=h.v;let lo=1e9,g=1e9;for(const i of h.w){lo=Math.min(lo,v[i*3+2]);g=Math.min(g,height(x0+v[i*3]/100,z0+v[i*3+1]/100))}g=(g-y0)*100;if(lo>g)for(const i of new Set(h.w))if(v[i*3+2]<lo+5)v[i*3+2]=g-10} // the walls reach the graded ground
    const r=mulberry(h.g*7919+13),R1=r(),R2=r(),R3=r(),pick=(a,q)=>a[q*a.length|0],m=.85+R1*.3,LK=LOOK[Math.round(h.o[0])+','+Math.round(h.o[1])]||{},tc=LK.t||pick(h.k===1?BN:TB,R2).map(v=>v*m),rc0=pick(RF,R3).map(v=>v*(.85+r()*.3)),rc=LK.r||rc0;
    const S=cell(x0,z0,500,0),D=cell(x0,z0,250,1),v=h.v,P=i=>[x0+v[i*3]/100,y0+v[i*3+2]/100,z0+v[i*3+1]/100],yt=y0+(LK.white?90:LK.all?-90:0)+h.yt/100;
    // wall style: 1 plaster below and timber above, 2 plaster up to the second floor, 3 stone below
    const ws0=h.k===3?5:(a=>a<.22||h.k===1&&a<.6?3:a<.36||h.k===2&&a<.7?2:1)(r()),ws=LK.w||ws0,sh0=r()*3|0,sh=LK.s??sh0;
    const tri=(c,a,b,d,u,col)=>{const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;const i=c.p.length/3;for(const q of[a,b,d]){c.p.push(q[0],q[1],q[2]);c.n.push(nx*127,ny*127,nz*127);const t=u(q,nx,ny,nz);c.u.push(t[0],t[1],t[2]);c.c.push(col[0]*255,col[1]*255,col[2]*255)}c.i.push(i,i+1,i+2)};
    const uR=(q,nx,ny,nz)=>{const l=Math.hypot(nx,nz);if(l<.03)return[q[0]-x0,q[2]-z0,0];const tx=nz/l,tz=-nx/l;return[(q[0]-x0)*tx+(q[2]-z0)*tz,(q[1]-y0)/l,0]},uW=(q,nx,ny,nz)=>[(q[0]-x0)*nz-(q[2]-z0)*nx,q[1]-yt,ws];
    for(let i=0;i<h.w.length;i+=3)tri(S,P(h.w[i]),P(h.w[i+2]),P(h.w[i+1]),uW,tc);
    const E=new Map();for(let i=0;i<h.r.length;i+=3){const t=[h.r[i],h.r[i+2],h.r[i+1]];tri(S,P(t[0]),P(t[1]),P(t[2]),uR,rc);for(let e=0;e<3;e++){const a=t[e],b=t[(e+1)%3],k=a<b?a*1e4+b:b*1e4+a;E.has(k)?E.set(k,0):E.set(k,[a,b])}}
    const quad=(c,a,b,d,e,n,uv,kind,col)=>{const i=c.p.length/3;[a,b,d,e].forEach((q,j)=>{c.p.push(q[0],q[1],q[2]);c.n.push(n[0]*127,n[1]*127,n[2]*127);c.u.push(uv[j*2],uv[j*2+1],kind);c.c.push(col[0]*255,col[1]*255,col[2]*255)});c.i.push(i,i+1,i+2,i,i+2,i+3)},U0=[0,0,0,0,0,0,0,0];
    for(const e of E.values())if(e){const a=P(e[0]),b=P(e[1]),dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz);if(l<.05)continue;const f=.20;quad(D,[a[0],a[1]-f,a[2]],[b[0],b[1]-f,b[2]],b,a,[-dz/l,0,dx/l],U0,5,DK)}
    const uvc=(i,a=0,b=1,t=0,q=1)=>{const x=i%CW,y=i/CW|0,e=.012,A=(x+e+(1-2*e)*a)/CW,B=(x+e+(1-2*e)*b)/CW,T=(y+e+(1-2*e)*t)/CH,Q=(y+e+(1-2*e)*q)/CH;return[A,Q,B,Q,B,T,A,T]},one=[1,1,1];
    const face=(c,x,y,z,s,k,w,hh,uv,col=one,off=0)=>{const px=x+s*off,pz=z+k*off,a=k*w/2,b=-s*w/2;quad(c,[px-a,y-hh/2,pz-b],[px+a,y-hh/2,pz+b],[px+a,y+hh/2,pz+b],[px-a,y+hh/2,pz-b],[s,0,k],uv,4,col)};
    for(const[qx,qz,qy,an,t,w,hh]of h.p){if(LK.r&&t===6)continue;const s=Math.sin(an*Math.PI/180),k=Math.cos(an*Math.PI/180),x=x0+qx/100,z=z0+qz/100,y=y0+qy/100;
      if(t===0)w<90?face(D,x,y,z,s,k,.95,1.12,uvc(3),one,.035):face(D,x,y-.04,z,s,k,1.79,1.44,uvc(sh),one,.035);else face(D,x,y,z,s,k,w/100,hh/100,uvc(t===6?7:t===4?4:5),one,t===6?.38:.03)}
    for(const[qx,qz,qy,an,w,d]of h.b){const s=Math.sin(an*Math.PI/180),k=Math.cos(an*Math.PI/180),x=x0+qx/100,z=z0+qz/100,y=y0+qy/100,L=w/100,dd=d/100,T=(a,h,o)=>[x+k*a+s*o,y+h,z-s*a+k*o],H=L/2,n=[s,0,k],q=[k,0,-s],up=[0,1,0],dn=[0,-1,0],bc=[.86*m,.76*m,.70*m];
      quad(D,T(-H,0,0),T(H,0,0),T(H,0,dd),T(-H,0,dd),up,U0,5,TB[4]);quad(D,T(-H,-.16,0),T(H,-.16,0),T(H,-.16,dd),T(-H,-.16,dd),dn,U0,5,DK);quad(D,T(-H,-.16,dd),T(H,-.16,dd),T(H,0,dd),T(-H,0,dd),n,U0,5,DK);
      const c=Math.max(1,Math.round(L/1.1));for(let i=0;i<c;i++){const a=-H+L*i/c,b=-H+L*(i+1)/c;quad(D,T(a,0,dd),T(b,0,dd),T(b,1,dd),T(a,1,dd),n,uvc(6),4,bc);if(sh<2&&(i*7+nH)%3<2)quad(D,T(a+.08,.80,dd+.12),T(b-.08,.80,dd+.12),T(b-.08,1.06,dd+.10),T(a+.08,1.06,dd+.10),n,uvc(8,.02,.98,(i%4)*.22,(i%4)*.22+.22),4,one)}
      for(const e of[-1,1])quad(D,T(e*H,0,0),T(e*H,0,dd),T(e*H,1,dd),T(e*H,1,0),[q[0]*e,0,q[2]*e],uvc(6),4,bc)}
  }
  const out=[];for(const c of cells.values()){if(!c.i.length)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(c.p,3));g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(c.n),3,true));g.setAttribute('aU',new THREE.Float32BufferAttribute(c.u,3));g.setAttribute('aC',new THREE.BufferAttribute(new Uint8Array(c.c),3,true));g.setIndex(c.i);g.computeBoundingSphere();
    const m=new THREE.Mesh(g,mat);m.receiveShadow=true;m.castShadow=!c.d;if(c.d){m.userData.range=850;cull.push(m)}scene.add(m);out.push(m);c.p=c.n=c.u=c.c=c.i=0}
  return out}
