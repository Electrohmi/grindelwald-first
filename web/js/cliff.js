// First Cliff Walk: surveyed route and deck heights; the rock face is a real 3D strip (it overhangs the walkway), made by tools/cliff.py.
import * as THREE from 'three';
import {W,V3,U,height,lam,SLATE} from './world.js';
import {COL} from './roof.js';
import {merge,tuft} from './veg.js';
import {bar,box,paint,Track,v3,signpost,tint} from './build.js';
const STEEL=0x868f95,RAIL=0xc9d0d3,ZINC=0xa7afb4;
let F=null;
export function cliffWalk(scene,T3,Q0){const R=W.routes.walk,C=W.cliff,p=R.x.map((x,i)=>v3(x,R.y[i],R.z[i])),T=new Track(p),n=p.length,hw=.8,[sD,sA,sB,sC,sE,sT,sJ]=C.sec;T.cables=[];
  const nrm=s=>{const d=T.dir(Math.max(1.5,Math.min(T.len-1.5,s)),new V3(),1.5);return v3(-d.z,0,d.x).normalize()}; // points to the valley
  const pt=(s,o,h=0)=>{const q=T.at(s);q.addScaledVector(nrm(s),o);q.y+=h;return q},col=s=>C.wall[Math.max(0,Math.min(C.nc-1,Math.round((s-C.s0)/C.ds)))];
  F={T,nrm,col,C};const bedY=s=>{const f=Math.max(0,Math.min(C.bed.length-1.01,(s-C.s0)/C.ds)),i=f|0;return C.bed[i]+(C.bed[i+1]-C.bed[i])*(f-i)};
  const G=Q0.grass,cut=G>30000?[3,5]:G>15000?[3,4]:[2,3],sod=[],rm=rock(scene,C,T3,null,cut,sod);rock(scene,C.head,T3,rm,[cut[0],cut[0]],sod);sods(scene,sod,G/2.6|0);
  const out=[],k0=Math.round(sD/T.len*(n-1)),S=[];for(let i=k0;i<n;i++)S.push(T.s[i]);const L=S.map(s=>pt(s,hw)),Q=S.map(s=>pt(s,-hw)),up=(v,h)=>v3(v.x,v.y+h,v.z),m=S.length;
  // ribbons: grating deck and wire-mesh balustrades
  const open=i=>Math.abs((S[i]+S[Math.min(m-1,i+1)])/2-sJ)<1.05; // the way out to the restaurant terrace
  const strip=(A,ha,B,hb,vx,mat,shadow=1)=>{const pos=[],uv=[],nn=[],ix=[];for(let i=0;i<m;i++){const a=up(A[i],ha),b=up(B[i],hb),e=B[i].clone().sub(A[i]);const N=ha===hb?v3(0,1,0):nrm(S[i]);pos.push(a.x,a.y,a.z,b.x,b.y,b.z);uv.push(0,(S[i])/vx[1],vx[0],S[i]/vx[1]);nn.push(...N.toArray(),...N.toArray());if(i<m-1&&!(A===B&&A===L&&open(i))){const k=i*2;ix.push(k,k+2,k+1,k+1,k+2,k+3)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3));g.setIndex(ix);const q=new THREE.Mesh(g,mat);q.receiveShadow=true;q.castShadow=!!shadow;scene.add(q);return q};
  const tex=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t};
  const grate=tex(128,128,g=>{g.fillStyle='#a4adb1';g.fillRect(0,0,128,128);for(let i=0;i<8;i++)for(let j=0;j<4;j++)g.clearRect(i*16+3,j*32+3,11,26)});
  strip(L,0,Q,0,[2.9,.55],lam({map:grate,alphaTest:.45,side:2},{key:'grate',fn:'normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);'}));
  const net=tex(64,64,g=>{g.clearRect(0,0,64,64);g.strokeStyle='rgba(205,212,216,.95)';g.lineWidth=5;for(const o of[-64,0,64]){g.beginPath();g.moveTo(o,0);g.lineTo(o+64,64);g.moveTo(o+64,0);g.lineTo(o,64);g.stroke()}}),nm=lam({map:net,transparent:true,depthWrite:false,side:2},{key:'net',fn:'normal=normalize((viewMatrix*vec4(0.,.8,0.,0.)).xyz)*.6+normal*.4;'});
  const net2=(A)=>{const q=strip(A,.06,A,1.04,[12,.085],nm,0);q.renderOrder=3};net2(L);net2(Q);
  for(let i=0;i<m-1;i++){for(const E of[L,Q]){if(E===L&&open(i)){out.push(bar(up(E[i],-.11),up(E[i+1],-.11),.085,ZINC,5));continue}out.push(bar(up(E[i],1.12),up(E[i+1],1.12),.030,RAIL,7),bar(up(E[i],1.04),up(E[i+1],1.04),.008,STEEL,3),bar(up(E[i],.06),up(E[i+1],.06),.010,STEEL,3),bar(up(E[i],-.11),up(E[i+1],-.11),.085,ZINC,5));if(i%2===0)out.push(bar(up(E[i],-.14),up(E[i],1.12),.021,STEEL,5))}
    if(i%2===0)out.push(bar(up(L[i],-.13),up(Q[i],-.13),.045,STEEL,4))}
  // steel brackets bolted to the rock
  for(let s=sD+3;s<sC-1.5;s+=3){if(s>sA+1&&s<sB-1)continue;const[w0,w1]=col(s),a=Math.min(-.8,w0);out.push(bar(pt(s,.8,-.18),pt(s,a-.35,-.18),.055,ZINC,6),box(.30,.34,.10,0,0,0,STEEL));const g=out.pop(),q=pt(s,Math.max(-1.6,a-.02),-.18),d=nrm(s);g.applyMatrix4(new THREE.Matrix4().makeRotationY(Math.atan2(d.x,d.z)).setPosition(q));out.push(g);
    if(w1<.45){out.push(bar(pt(s,.62,-.2),pt(s,w1-.3,-2.2),.045,ZINC,6))}else out.push(bar(pt(s,.6,-.2),pt(s,.6,-1.1),.05,ZINC,6))}
  // the 40 m suspension bridge: load cables under the deck, anchored in concrete blocks on the rock
  const cab=(o,h)=>{for(let i=0;i<20;i++){const a=i/20,b=(i+1)/20,sg=t=>-h*4*t*(1-t)-.16;out.push(bar(pt(sA+(sB-sA)*a,o,sg(a)),pt(sA+(sB-sA)*b,o,sg(b)),.028,0x4a5054,5))}};cab(.55,.55);cab(-.55,.55);
  for(let s=sA+2;s<sB-1;s+=2){const t=(s-sA)/(sB-sA),h=.55*4*t*(1-t)+.16;for(const o of[.55,-.55])out.push(bar(pt(s,o,-.12),pt(s,o,-h),.012,STEEL,4))}
  for(const[a,b,e,j]of[[sA-9,sA-1,1,sA-1.5],[sB+1,sB+11,-1,sB+1.5]]){let s=a,o=-9;for(let q=a;q<=b;q+=.5){const f=face(q,2.35)-.06*Math.abs(q-j);if(f>o){o=f;s=q}}o=face(s,2.35);const d=nrm(s),q=pt(s,o-.16,2.35),g=box(.46,.42,.62,0,0,0,0xb9b8b2);g.applyMatrix4(new THREE.Matrix4().makeRotationY(Math.atan2(d.x,d.z)).setPosition(q));out.push(g); // small footings let into the rock above the railing
    const c=pt(s,o+.12,2.35);// taut, straight cables: each runs to the furthest point of the railing that it reaches without crossing the walkway
    const off=q=>{let b=1e9,o=0;for(let a=Math.min(s,j)-10;a<Math.max(s,j)+10;a+=.25){const p=T.at(a),k=(p.x-q.x)**2+(p.z-q.z)**2;if(k<b){b=k;const m=nrm(a);o=(q.x-p.x)*m.x+(q.z-p.z)*m.z}}return o},free=w=>{for(let f=0;f<=1;f+=.05)if(off(c.clone().lerp(w,f))>-.80)return false;return true};
    let g0=j+e*7;while((g0-s)*e>1.5&&!free(pt(g0,-.84,1.12)))g0-=e*.25;for(const[u,r]of[[g0,.018],[g0-e*Math.min(2.5,Math.abs(g0-s)*.35),.014]]){const w=pt(u,-.84,1.12);out.push(bar(c,w,r,0x4a5054,5));T.cables.push([c,w])}
    out.push(bar(pt(j,.55,-.16),pt(j-e*1.5,col(j)[1]-.4,-1.6),.03,0x4a5054,5),bar(pt(j,-.55,-.16),pt(j-e*1.5,col(j)[1]-.4,-1.2),.03,0x4a5054,5))}
  // the way in from the sun terrace: a plate that runs from the edge of the grating onto the terrace floor, railings joined to both
  {const k=[];for(let i=0;i<m-1;i++)if(open(i))k.push(i);const f=2170.5,a0=L[k[0]],a1=L[k.at(-1)+1],b0=v3(57.85,f,-1750.35),b1=v3(56.8,f,-1752.6),inn=v3(.9,0,-.43).multiplyScalar(.35),mix=(a,b,t)=>a.clone().lerp(b,t),n0=nrm(sJ).multiplyScalar(-.12);
    const g=new THREE.BoxGeometry(1,1,1,1,1,8),A=g.attributes.position,c=[a0.clone().add(n0),a1.clone().add(n0),b0.clone().add(inn),b1.clone().add(inn)];for(let i=0;i<A.count;i++){const u=A.getX(i)+.5,v=A.getZ(i)+.5,q=mix(mix(c[0],c[1],v),mix(c[2],c[3],v),u);A.setXYZ(i,q.x,q.y+.022+(A.getY(i)-.5)*.09,q.z)}g.computeVertexNormals();out.push(tint(g,0x9aa3a8));
    for(const[a,b]of[[a0,b0],[a1,b1]]){for(const h of[1.12,.78,.45,.12])out.push(bar(up(a,h),up(b,h),h>1?.03:.012,h>1?RAIL:STEEL,6));for(const t of[0,.5,1])out.push(bar(up(mix(a,b,t),-.12),up(mix(a,b,t),1.12),.024,STEEL,6));out.push(bar(up(a,-.12),up(b,-.12),.07,ZINC,5))}}
  // spiral and viewing platform stand on round columns
  const gnd=(q)=>height(q.x,q.z)-.4;const post=(s,o,r=.075)=>{const a=pt(s,o,-.14),g=gnd(a);if(a.y-g>.3)out.push(bar(a,v3(a.x,g,a.z),r,ZINC,10),tint(new THREE.CylinderGeometry(.24,.24,.5,12).translate(a.x,g+.45,a.z),0xb4b3ad))};
  for(let s=sC+4;s<sE-3;s+=5.6)post(s,0);
  // the long deck: single columns, then a braced trestle on the grassy knoll with the last metres in the air
  for(const s of[sE+3,sE+11,sE+18]){post(s,0,.12);out.push(bar(pt(s,.75,-.24),pt(s,-.75,-.24),.08,ZINC,8))}
  {const a=sT-3.2,b=sT-10.5,fa=sT-6.6,fb=sT-10.2;for(const o of[.55,-.55]){const g=(s,k)=>{const q=pt(s,o*k);q.y=gnd(q)+.25;return q},A=g(fa,1.5),B=g(fb,1.5);out.push(bar(pt(a,o,-.2),A,.09,ZINC,10),bar(pt(b,o,-.2),B,.09,ZINC,10),bar(pt(a-.3,o*.7,-.25),B,.055,ZINC,8),bar(pt(b+.3,o*.7,-.25),A,.055,ZINC,8));for(const q of[A,B])out.push(tint(new THREE.CylinderGeometry(.3,.34,.7,12).translate(q.x,q.y-.05,q.z),0xb4b3ad))}
    for(const s of[a,b])out.push(bar(pt(s,.75,-.24),pt(s,-.75,-.24),.08,ZINC,8));
    for(let i=m-15;i<m-1;i++)for(const E of[L,Q])out.push(bar(up(E[i],-.30),up(E[i+1],-.30),.075,ZINC,5))}
  const e0=L[m-1],e1=Q[m-1];out.push(bar(up(e0,1.12),up(e1,1.12),.03,RAIL,8));for(let k=1;k<10;k++){const a=e0.clone().lerp(e1,k/10);out.push(bar(up(a,-.1),up(a,1.12),.008,STEEL,4))}
  // concrete landing where the trail meets the steel
  {const d=T.dir(sD,new V3(),1),q=T.at(sD-.25),g=box(1.9,.5,.7,0,-.235,0,0xb7b5ae);g.applyMatrix4(new THREE.Matrix4().makeRotationY(Math.atan2(d.x,d.z)).setPosition(q));out.push(g)}
  {const a=[],P=[];for(let s=-5;s<=sD-1.1;s+=(sD+3.9)/7-1e-6){const d=T.dir(Math.max(1,s),new V3(),1),q=s<0?T.at(0).addScaledVector(d,s):T.at(s),n=v3(-d.z,0,d.x).normalize();q.addScaledVector(n,1.75-.95*Math.max(0,1-(sD-s)/3));q.y=bedY(s)-.05;P.push(q)}const e=pt(sD,hw);e.y+=0;P.push(e);
   P.forEach((q,i)=>{a.push(bar(v3(q.x,q.y-.4,q.z),v3(q.x,q.y+1.08,q.z),.045,0x7d6245,8));if(i)for(const h of[.55,1.0])a.push(bar(up(P[i-1],h),up(q,h),.032,0x8a6d4d,7))});out.push(...a)}
  for(let i=0;i<out.length;i+=900){const q=new THREE.Mesh(merge(out.slice(i,i+900)),paint({roughness:.45,metalness:.35}));q.castShadow=q.receiveShadow=true;scene.add(q)}
  trail(scene,T,sD,T3,bedY);

  const sp=T.at(8.5),sd=nrm(8.5);signpost(scene,sp.x-sd.x*2.3,sp.z-sd.z*2.3,Math.atan2(-T.dir(3).x,-T.dir(3).z),'First Cliff Walk','Felsenweg · 2168 m ü. M.');
  // the short path: from the sun terrace through the gap in the railing straight to the viewing deck
  const J=T.at(sJ),q=[[72.9,-1744.4],[71.4,-1743.9],[69.6,-1743.1],[67.6,-1742.4],[65.8,-1742.4],[63.8,-1744.0],[62.0,-1745.4],[60.7,-1747.2],[59.8,-1749.2],[58.7,-1750.9]].map(([x,z])=>v3(x,2170.52,z));q.push(v3(57.0,2170.53,-1751.5));
  const c=new THREE.CatmullRomCurve3([...q,...[1.2,2.6].map(d=>T.at(sJ+d))]),w=c.getSpacedPoints(Math.round(c.getLength()/.8));for(let s=sJ+3.4;s<T.len;s+=.8)w.push(T.at(s));w.push(T.at(T.len));T.short=new Track(w);T.short.deck=c.getLength()-4.2;T.short.turn=T.short.deck-7.5;
  return T}

function trail(scene,T,sD,T3,bedY){const pos=[],uv=[],ix=[],col=[];let k=0;for(let s=-13;s<=sD+.3;s+=.75){const d=T.dir(Math.max(1,s),new V3(),1),q=s<0?T.at(0).addScaledVector(d,s):T.at(s),n=v3(-d.z,0,d.x).normalize();for(let j=0;j<=6;j++){const o=(j/6-.5)*2.9*(1+.12*Math.sin(s*1.7+j)),a=q.clone().addScaledVector(n,o),e=Math.abs(j/3-1),in0=Math.min(1,(s+13)/4);a.y=bedY(s)-.012-.09*e**4-.1*(1-in0);pos.push(a.x,a.y,a.z);uv.push(a.x,a.z);const c=e>.95?.72:1;col.push(c,c,c*.95)}
    if(k++){const a=(k-2)*7;for(let j=0;j<6;j++)ix.push(a+j,a+j+7,a+j+1,a+j+1,a+j+7,a+j+8)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(ix);g.computeVertexNormals();
  const m=new THREE.Mesh(g,lam({vertexColors:true,side:2},{key:'trail',uniforms:{tGravel:{value:T3.gravel}},fp:'uniform sampler2D tGravel;',fc:`{float a=texture2D(tGravel,vW.xz/1.9).b,b=texture2D(tGravel,vW.zx/3.7+.37).b,n=texture2D(uNoise,vW.xz/9.).g;diffuseColor.rgb*=mix(vec3(.24,.215,.18),vec3(.33,.31,.27),n)*(.3+.95*(a+b)*.8);}`}));m.receiveShadow=true;scene.add(m)}

const hash=(a,b)=>{let h=Math.imul(a|0,374761393)+Math.imul(b|0,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const wave=(x,y)=>Math.sin(x*.31+Math.sin(y*.23)*1.7)*.5+Math.sin(x*.13-y*.19+2.)*.5;
/** how far the broken edge of the beds stands back (m): beds of uneven thickness, split into blocks of uneven length */
function broken(x,y,z){const a=x*.5+z*.9,ly=y+x*.12+z*.22+wave(a*.35,y*.3)*.9;let d=0;
  for(const[t,len,k,q]of[[1.55,3.6,1.05,1],[.62,1.5,.62,2],[.27,.7,.26,3]]){const v=ly/t+wave(a*.2,q*9)*.4,i=Math.floor(v),f=v-i,u=a/len+hash(i,q*77)*17,j=Math.floor(u),r=hash(j+q*1000,i);
    d+=k*(r*.8+.2*(1-f)*hash(i,j+q*31))} // the lower edge of a bed is undercut
  return d}
const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);return(hash(i,j)*(1-f)+hash(i+1,j)*f)*(1-g)+(hash(i,j+1)*(1-f)+hash(i+1,j+1)*f)*g},ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
/** clumps of grass that sit on the ledges */
function sods(scene,L,max){const g=tuft(9,5,2.1),n=Math.min(max,L.length),q=new THREE.InstancedMesh(g,lam({side:2,color:0xffffff},{key:'sod',vp:'varying float vH;',vb:'vH=position.y;',vn:'objectNormal=vec3(0.,1.,0.);',fp:'varying float vH;',fc:'diffuseColor.rgb*=.30+.95*vH;'}),n),M=new THREE.Matrix4(),R=new THREE.Quaternion(),E=new THREE.Euler(),o=new V3(),z=new V3(),c=new THREE.Color();
  for(let i=0;i<n;i++){const k=i+Math.floor(hash(i,91)*(L.length-i)),t=L[k];L[k]=L[i];const r=hash(i,7),h=.10+.17*hash(i,8);M.compose(o.set(t[0],t[1]-.04,t[2]),R.setFromEuler(E.set((r-.5)*.7,r*40,(hash(i,9)-.5)*.7)),z.set(h*1.25,h,h*1.25));q.setMatrixAt(i,M);const d=t[3]*.55+hash(i,3)*.45;c.setRGB(.085+.150*d,.120+.020*d,.024+.040*d);q.setColorAt(i,c)}
  q.receiveShadow=true;q.computeBoundingSphere();LOD.push([q,null]);scene.add(q)}
const LOD=[];
/** full slate within 330 m; from the roads further down every surveyed vertex is enough */
export function cliffLod(c){const d=Math.hypot(c.x-35,c.y-2165,c.z+1810),n=d<330;for(const[a,b]of LOD){a.visible=b?n:d<150;if(b)b.visible=!n}}
/** the turf above a face that has broken back goes with it: otherwise it would stand out as a sheet as thin as paper */
function lip(D,sw,nc,nr){const R=5,n=nc*nr;
  const pass=(A,m,st,cnt,oth)=>{const B=new Float32Array(A.length);for(let i=0;i<oth;i++)for(let e=0;e<m;e++){const at=j=>(st===1?i*nr+j:j*nr+i)*m+e;let q=0,c=0;for(let j=0;j<Math.min(R,cnt);j++){q+=A[at(j)];c++}for(let j=0;j<cnt;j++){if(j+R<cnt){q+=A[at(j+R)];c++}if(j-R-1>=0){q-=A[at(j-R-1)];c--}B[at(j)]=q/c}}return B};
  const E=pass(pass(D,3,1,nr,nc),3,nr,nc,nr),w=pass(pass(sw,1,1,nr,nc),1,nr,nc,nr);
  for(let i=0;i<n;i++){if(w[i]<.01||w[i]>.985)continue;const k=i*3,x=E[k]/w[i],z=E[k+2]/w[i],c=Math.min(1,(.985-w[i])/.3),a=Math.min(1,w[i]*2.6); // towards the lip the single blocks give way to one common retreat, without splinters
    D[k]+=(x*a-D[k])*c;D[k+2]+=(z*a-D[k+2])*c;D[k+1]+=(-Math.hypot(x,z)*.38*(1-sw[i])*a-D[k+1])*c}}
/** nothing solid may stand in the corridor of the walkway: rock found there is moved back to the wall or below the steel.
 *  Points are projected from the upper valley corner of the corridor, so a sheet that crossed it ends up wrapped around it. */
const IN0=-1.38,OUT=1.3,TOP=2.5,ROOF=5.2,LOW0=-.55;let WAY=null;
function clear(pos,n,wide){const IN=IN0-wide,LOW=LOW0-wide; // coarser cells cut corners, so they keep further away
  const{T,nrm,C}=F;if(!WAY){WAY=new Map();const p=new V3();for(let s=C.sec[0]+.6;s<T.len;s+=.25){T.at(s,p);const d=nrm(s),e=[p.x,p.y,p.z,d.x,d.z,s];for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const k=(Math.floor(p.x/2)+a)*4096+Math.floor(p.z/2)+b;WAY.has(k)||WAY.set(k,[]);WAY.get(k).push(e)}}}
  for(let it=0;it<3;it++)for(let i=0;i<n;i++){const k=i*3,x=pos[k],y=pos[k+1],z=pos[k+2],L=WAY.get(Math.floor(x/2)*4096+Math.floor(z/2));if(!L)continue;let b=null,bd=9;for(const e of L){const h=y-e[1];if(h<LOW||h>ROOF)continue;const d=(e[0]-x)**2+(e[2]-z)**2;if(d<bd){bd=d;b=e}}
    if(!b)continue;const f=Math.min(1,(b[5]-C.sec[0]-.5)/2),low=LOW*f-.1*(1-f),o=(x-b[0])*b[3]+(z-b[2])*b[4],h=y-b[1];if(h>TOP){const w=IN+(h-TOP)*.95;if(o>w&&o<OUT+.6){const m=-.3*broken(x*1.3,y,z*1.3)*Math.min(1,(ROOF-h)/.8);pos[k]+=b[3]*(w-o+m);pos[k+2]+=b[4]*(w-o+m)}continue} // the roof leans out, it has no flat cut
    if(o<=IN||o>=OUT||h<=low)continue;
    const u=Math.min(o-OUT,-.02),v=Math.min(h-TOP,-.02),tx=(IN-OUT)/u,ty=(low-TOP)/v,t=Math.min(tx,ty),no=OUT+u*t,nh=TOP+v*t,back=tx<ty?-.32*broken(x*1.3,y+b[5]*.02,z*1.3):0;
    pos[k]+=b[3]*(no-o+back);pos[k+2]+=b[4]*(no-o+back);pos[k+1]=b[1]+nh}}
/** where the rock face stands at stretch s, h metres above the deck: distance from the axis (negative: mountain side) */
let FACE=null;export const ROCK={};const face=(s,h)=>{const p=F.T.at(s),d=F.nrm(s);let m=-9;for(let k=0;k<FACE.length;k+=3){const x=FACE[k]-p.x,z=FACE[k+2]-p.z;if(Math.abs(FACE[k+1]-p.y-h)>.3||Math.abs(x)>7||Math.abs(z)>7)continue;const o=x*d.x+z*d.z;if(o<-.6&&o>m&&Math.abs(-x*d.z+z*d.x)<.3)m=o}return m};
/** cut: subdivisions of the surveyed 0.75 m mesh; the extra vertices carry the broken slate */
function rock(scene,C,T3,mat,cut,sod){const b=atob(C.pos),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);const q=new Int16Array(u.buffer),[ka,kb]=cut,n0=C.nc,m0=C.nr,nc=(n0-1)*ka+1,nr=(m0-1)*kb+1,n=nc*nr,pos=new Float32Array(n*3),ad=new Float32Array(n),gd=new Float32Array(n),far=new Float32Array(n).fill(1e9);
  for(let i=0;i<nc;i++){const a=Math.min(n0-2,i/ka|0),s=i/ka-a;for(let j=0;j<nr;j++){const c=Math.min(m0-2,j/kb|0),t=j/kb-c,k=(i*nr+j)*3,o=(a*m0+c)*3;for(let e=0;e<3;e++)pos[k+e]=((q[o+e]*(1-t)+q[o+3+e]*t)*(1-s)+(q[o+m0*3+e]*(1-t)+q[o+m0*3+3+e]*t)*s)/100+[0,2150,-1830][e]}}
  const ix=new Uint32Array((nc-1)*(nr-1)*6);let w=0;for(let i=0;i<nc-1;i++)for(let j=0;j<nr-1;j++){const a=i*nr+j;ix[w++]=a;ix[w++]=a+nr;ix[w++]=a+1;ix[w++]=a+1;ix[w++]=a+nr;ix[w++]=a+nr+1}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setIndex(new THREE.BufferAttribute(ix,1));g.computeVertexNormals();
  {const N=g.attributes.normal.array;let up=0;for(let i=1;i<n*3;i+=3)up+=N[i];const sg=up<0?-1:1,W3=[],P=new V3(),D=new Float32Array(n*3),sw=new Float32Array(n),P0=pos;for(let s=0;s<F.T.len;s+=1.5){F.T.at(s,P);W3.push([P.x,P.y,P.z])}
  for(let i=0;i<nc;i++)for(let j=0;j<nr;j++){const k=(i*nr+j)*3,x=pos[k],y=pos[k+1],z=pos[k+2],ny=N[k+1]*sg,e=Math.min(1,Math.min(i/ka,(nc-1-i)/ka,j/kb,(nr-1-j)/kb)/3),st=Math.min(1,Math.max(0,(.86-ny)/.22))*e;if(st<=0)continue;
    let dm=1e9;for(const p of W3){const d=(p[0]-x)**2+(p[1]-y)**2+(p[2]-z)**2;if(d<dm)dm=d}far[k/3]=dm;const a0=Math.max(0,i-ka)*nr+j,a1=Math.min(nc-1,i+ka)*nr+j,sp=Math.hypot(P0[a1*3]-P0[a0*3],P0[a1*3+1]-P0[a0*3+1],P0[a1*3+2]-P0[a0*3+2])/1.5,f=st*Math.min(1,Math.max(.12,(sp-.2)/.5))*(.55+.45*Math.min(1,Math.max(0,(Math.sqrt(dm)-1.5)/3))),d=broken(x,y,z),o=-(d*f)*sg;ad[k/3]=d*st;D[k]=N[k]*o;D[k+1]=N[k+1]*o*.35;D[k+2]=N[k+2]*o;sw[k/3]=st}
  lip(D,sw,nc,nr);for(let k=0;k<n*3;k++)pos[k]+=D[k];
  clear(pos,n,ka<3?.2:0);
  // under the First View platform, which brings its own finer rock (places.js)
  {const K=W.lake.knob;for(let k=0;k<n*3;k+=3)if(pos[k+1]>2181){const x=pos[k],z=pos[k+2],r=Math.hypot(x-26.8,z+1861.6);if(r<6.6)pos[k+1]=Math.min(pos[k+1],2182.3+Math.max(0,r-(x>27.5?4.1:5.2))*1.6);
    const i=Math.round((x-K.x)/K.d),j=Math.round((z-K.z)/K.d),e=Math.min(i,j,K.w-1-i,K.h-1-j);if(e>=2){let h=1e9;for(let b=-1;b<2;b++)for(let a=-1;a<2;a++)h=Math.min(h,2150+K.y[(j+b)*K.w+i+a]/100);if(h>2181)pos[k+1]=Math.min(pos[k+1],h-.35+Math.max(0,6-e)*.07)}}}
  const old=N.slice();g.computeVertexNormals();const N2=g.attributes.normal.array;
  for(let i=0;i<n;i++){const k=i*3,x=pos[k],y=pos[k+1],z=pos[k+2],a=x*.5+z*.9,mc=old[k+1]*sg,ny=N2[k+1]*sg,big=vn(a/9+50,y/7+90),e=ss(.50,.66,ny*.42+Math.max(0,mc)*.40+(big-.5)*.62+(vn(a/1.6,y/.8+40)-.5)*.42+.045);gd[i]=e;
    if(e>.42&&mc<.90&&far[i]<700&&!(y>2182&&Math.hypot(x-26.8,z+1861.6)<6))sod.push([x+(hash(i,1)-.5)*.3,y,z+(hash(i,2)-.5)*.3,vn(a/5,y/4)])}
  g.setAttribute('aD',new THREE.BufferAttribute(ad,1));g.setAttribute('aS',new THREE.BufferAttribute(gd,1))}
  if(!FACE)FACE=pos;const m=new THREE.Mesh(g,ROCK.m=mat||lam({side:2},{key:'cliff',uniforms:{tRock:{value:T3.rock},tGrass:{value:T3.grass}},vp:'attribute float aD,aS;varying float vD,vS;',vb:'vD=aD;vS=aS;',fp:COL+`uniform sampler2D tRock,tGrass;varying float vD,vS;vec3 nW;`+SLATE,
    fc:`{nW=normalize(transpose(mat3(viewMatrix))*normalize(vNormal));if(!gl_FrontFacing)nW=-nW;vec2 p=vW.xz;
     vec3 fl=normalize(cross(dFdx(vW),dFdy(vW)));if(dot(fl,cameraPosition-vW)<0.)fl=-fl; // facets: the breaks stay sharp
     vec4 w1=texture2D(uNoise,vec2(p.x+p.y,vW.y*1.6)/61.),w2=texture2D(uNoise,vec2(p.x-p.y,vW.y*1.3)/14.),w3=texture2D(uNoise,vec2(p.x+p.y*.6,vW.y+p.y*.5)/4.3);
     float grit=texture2D(tRock,vec2(p.x*.6+p.y*.9,vW.y)/2.9).b;vec2 nn;vec3 r=slate(vW,p.x*.5+p.y*.9,w1,w2,grit,nn)*mix(1.18,.50,smoothstep(.25,1.15,vD));
     vec3 pc=coreCol(p,2.6);float wall=smoothstep(.94,.76,nW.y);vec2 gp=mix(p,vec2(p.x*.5+p.y*.9,vW.y),wall);float gt=texture2D(tGrass,gp/1.3).b*.6+texture2D(tGrass,gp.yx/4.1).b*.4;
     gt=clamp(.5+(gt-.5)*2.4,.05,1.)*(.62+.76*w3.r);vec3 gr=mix(pc*1.05*gt*2.,mix(vec3(.060,.092,.016),vec3(.150,.125,.040),smoothstep(.3,.7,w2.b*.5+w3.g*.5))*(.35+1.5*gt),.7),moss=mix(vec3(.050,.066,.018),vec3(.150,.118,.050),smoothstep(.32,.62,w3.g*.6+w2.b*.4))*(.2+1.6*gt);gr=mix(roofCol(vW)*(.52+.96*gt),mix(gr,moss,wall),smoothstep(0.,.5,wall));
     // as in the photographs: a dark, weathered face with rust and lichen, seams of white quartz, and grass wherever it finds a hold
     {float ru=smoothstep(.52,.68,w2.g*.55+w3.a*.45),qz=smoothstep(.60,.70,w2.r*.5+w3.g*.5)*smoothstep(.45,.75,grit);r*=mix(.30,.54,w1.b);r=mix(r,r*vec3(1.75,1.0,.42),ru*.7);r=mix(r,vec3(.46,.45,.43)*(.55+.7*grit),qz*.55);}
     float hold=smoothstep(.50,.62,w1.g*.5+w2.b*.3+w3.r*.2+(gt-.5)*.10+.07*smoothstep(.1,.8,-nW.z)*smoothstep(2181.,2176.,vW.y))*smoothstep(-.34,.0,nW.y);
     float gk=max(max(smoothstep(.35,.62,vS+(w3.r-.5)*.9+(gt-.5)*1.5),hold*.92),1.-wall);{float od=maskAt(p).g*15.94,tr=smoothstep(2.0,1.1,od+(w3.g-.5)*.9)*(1.-wall);gr=mix(gr,vec3(.236,.226,.202)*(.62+.34*(texture2D(uNoise,p/1.3).g+texture2D(uNoise,p.yx/.47).r)),tr);}diffuseColor.rgb=mix(r,gr,gk);
     nW=normalize(mix(nW,fl,.75*(1.-gk)));vec3 T=normalize(vec3(-nW.z,0.,nW.x)+1e-4);nW=normalize(nW+(T*nn.x+vec3(0.,1.,0.)*nn.y)*(1.-gk)+vec3(w3.b-.5,gt-.3,w3.a-.5)*.9*gk*wall);}`,
    fn:'normal=normalize((viewMatrix*vec4(nW,0.)).xyz);'}));m.castShadow=m.receiveShadow=true;scene.add(m);
  const jx=[];for(let i=0;i+ka<nc;i+=ka)for(let j=0;j+kb<nr;j+=kb){const a=i*nr+j,b=a+ka*nr;jx.push(a,b,a+kb,a+kb,b,b+kb)}const g2=new THREE.BufferGeometry();for(const k in g.attributes)g2.setAttribute(k,g.attributes[k]);g2.setIndex(jx);const m2=new THREE.Mesh(g2,m.material);m2.receiveShadow=true;m2.visible=false;scene.add(m2);LOD.push([m,m2]);return m.material}

/** on the terrace: pull the camera in when it would stand inside the restaurant */
const HOUSE=[[49,-1768],[61.6,-1746.9],[69.3,-1750.6],[84.6,-1759.6],[91.5,-1764.5],[76,-1790],[50,-1777]];
export function terraceCam(c,p){const inn=(x,z)=>{let k=false;for(let i=0,j=HOUSE.length-1;i<HOUSE.length;j=i++){const[a,b]=HOUSE[i],[e,f]=HOUSE[j];if(b>z!==f>z&&x<(e-a)*(z-b)/(f-b)+a)k=!k}return k};if(c.y>2177.5)return;let t=1;while(t>.2&&inn(p.x+(c.x-p.x)*(t+.12),p.z+(c.z-p.z)*(t+.12)))t-=.04;if(t<1){c.x=p.x+(c.x-p.x)*t;c.z=p.z+(c.z-p.z)*t}}
/** keep the chase camera out of the rock: under the overhang and on the valley side of the wall */
const A=new V3();export function walkCam(c,pos,st){const{T,nrm,C}=F,[sD,sA,sB,sC]=C.sec;let b=st.s,bd=1e9;for(let s=Math.max(0,st.s-16);s<Math.min(T.len,st.s+16);s+=.5){T.at(s,A);const d=(A.x-c.x)**2+(A.z-c.z)**2;if(d<bd){bd=d;b=s}}
  if(b<sD||b>sC-2)return;const n=nrm(b);T.at(b,A);const o=(c.x-A.x)*n.x+(c.z-A.z)*n.z,w=F.col(b),bridge=b>sA+2&&b<sB-2;let lo=bridge?-3.5:-.55+1.15*Math.max(0,Math.min(1,(28-b)/5));const h=c.y-A.y;if(o<Math.max(1.2,w[2]+.8)&&(w[2]>-1.2||b<34)&&h>2.2)c.y=A.y+2.2;if(o<lo){c.x+=n.x*(lo-o);c.z+=n.z*(lo-o)}}
