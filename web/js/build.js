// Man-made things: chalets on real footprints, cableway, cliff walk, zip line, fences, cows.
import * as THREE from 'three';
import {W,V3,U,height,roadDist,mulberry,lam,std} from './world.js';
import {parts,MODELS} from './models.js';
import {merge,cull} from './veg.js';
const C=(h)=>new THREE.Color(h);
/** give a geometry a flat vertex colour and strip uv */
export function tint(g,hex){const c=C(hex),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b}g.setAttribute('color',new THREE.BufferAttribute(a,3));g.deleteAttribute('uv');return g}
export const box=(w,h,d,x,y,z,c,ry=0)=>tint(new THREE.BoxGeometry(w,h,d).rotateY(ry).translate(x,y,z),c);
export function bar(a,b,r,c,seg=6){const d=new V3().subVectors(b,a),l=d.length(),g=new THREE.CylinderGeometry(r,r,l,seg);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0,1,0),d.normalize()));g.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);return tint(g,c)}
export const v3=(x,y,z)=>new V3(x,y,z);

function facade(){ // two-storey tile: plaster ground floor band + timber with windows
  const c=document.createElement('canvas');c.width=512;c.height=512;const g=c.getContext('2d'),r=mulberry(5);
  const wood=(x,w)=>{for(let y=0;y<512;y+=16){const l=120+r()*22;g.fillStyle=`rgb(${l},${l*.70|0},${l*.44|0})`;g.fillRect(x,y,w,16);g.fillStyle='rgba(20,10,0,.38)';g.fillRect(x,y,w,2);for(let i=0;i<14;i++){g.fillStyle=`rgba(40,20,5,${r()*.16})`;g.fillRect(x+r()*w,y+2+r()*12,20+r()*90,1)}}};
  wood(0,512);
  // window bays, each tile is 3.2 m x 2.8 m : left half = with window, right half = plain
  g.fillStyle='#e9e2d2';g.fillRect(66,130,124,196);g.fillStyle='#1d2a35';g.fillRect(76,140,104,176);const gr=g.createLinearGradient(70,140,180,316);gr.addColorStop?.(0,'#5d7d95');gr.addColorStop(0,'#6d8290');gr.addColorStop(.5,'#2b3b49');gr.addColorStop(1,'#1c2730');g.fillStyle=gr;g.fillRect(76,140,104,176);
  g.fillStyle='#efe9da';g.fillRect(124,140,8,176);g.fillRect(76,222,104,7);
  for(const x of[14,194]){g.fillStyle='#3f6b46';g.fillRect(x,130,48,196);g.fillStyle='rgba(0,0,0,.25)';for(let y=138;y<320;y+=12)g.fillRect(x+6,y,36,4)}
  g.fillStyle='#5b3a22';g.fillRect(58,326,140,20);for(let i=0;i<46;i++){g.fillStyle=['#c22330','#e2495a','#d8323f','#3c7a34','#4c8f3b'][r()*5|0];g.beginPath();g.arc(62+r()*132,318+r()*16,6+r()*4,0,7);g.fill()}
  for(let y=462;y<512;y+=10)for(let x=280;x<500;x+=14){const l=146+r()*18|0;g.fillStyle=`rgb(${l},${l},${l})`;g.fillRect(x,y,14,10)}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t}
export function buildings(scene,skip){
  const mat=lam({map:facade(),vertexColors:true,side:2},{key:'house'}),cells=new Map(),r=mulberry(77);
  const wk=W.routes.walk;for(const b of W.buildings){let[x,z,y0,L,D,H,t,slope]=b;
    if(Math.hypot(x-40,z+1780)<90){const c=Math.cos(t),s=-Math.sin(t);for(let it=0;it<24;it++){let hit=0;for(let i=0;i<wk.x.length;i+=2){const dx=wk.x[i]-x,dz=wk.z[i]-z,a=dx*c+dz*s,q=-dx*s+dz*c;if(Math.abs(a)<L/2+2.6&&Math.abs(q)<D/2+2.6){hit=1;x-=Math.sign(dx)*.35;z-=Math.sign(dz)*.2;break}}if(!hit)break;L*=.94;D*=.95}}
    if(skip.some(s=>Math.hypot(x-s.x,z-s.z)<s.r))continue;
    const k=Math.floor(x/500)+','+Math.floor(z/500);let c=cells.get(k);if(!c)cells.set(k,c={p:[],n:[],u:[],c:[],i:[]});
    const ca=Math.cos(t),sa=-Math.sin(t),barn=L*D<75&&y0>1150,big=L*D>420,wall=Math.max(2.2,big?H*.86:H*.68),rh=Math.max(.8,H-wall),base=y0-.6;
    const wc=barn?[.36,.25,.17]:r()<.3?[1.45,1.38,1.25]:[[.95,.80,.62],[.72,.55,.40],[1.15,.95,.75]][r()*3|0],rc=[[.20,.24,.30],[.24,.24,.27],[.30,.40,.52],[.36,.29,.27],[.25,.29,.35]][r()*5|0];
    const P=(a,h,d)=>[x+ca*a-sa*d,base+h,z+sa*a+ca*d],q=(a,b,d,e,uv,col)=>{const i=c.p.length/3,u=new V3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),v=new V3(e[0]-a[0],e[1]-a[1],e[2]-a[2]),n=u.cross(v).normalize();for(const w of[a,b,d,e]){c.p.push(...w);c.n.push(n.x,n.y,n.z);c.c.push(...col)}c.u.push(...uv);c.i.push(i,i+1,i+2,i,i+2,i+3)};
    const h=L/2,d=D/2,nw=(l)=>Math.max(1,Math.round(l/3.2)),nh=Math.max(1,Math.round(wall/2.8)),blank=[.56,.4,.94,.4,.94,.9,.56,.9];
    const face=(ax,az,bx,bz,l)=>{const n=nw(l);for(let j=0;j<nh;j++)for(let i=0;i<n;i++){const f0=i/n,f1=(i+1)/n,y1=.6*(j>0)+j*(wall)/nh+(j?0:-.6),y2=.6+(j+1)*wall/nh-(j===nh-1?.6:0);const X=f=>ax+(bx-ax)*f,Z=f=>az+(bz-az)*f;const win=!barn&&r()<.78;
        const col=(j===0&&!barn&&wc[0]<1.2)?[1.5,1.6,1.75].map((v,k)=>v*(win?1:1)):wc;q(P(X(f0),y1,Z(f0)),P(X(f1),y1,Z(f1)),P(X(f1),y2,Z(f1)),P(X(f0),y2,Z(f0)),win?[0,.0,.5,.0,.5,1,0,1]:blank,col)}};
    face(-h,d,h,d,L);face(h,d,h,-d,D);face(h,-d,-h,-d,L);face(-h,-d,-h,d,D);
    // gable triangles, roof with overhang and thickness (ridge along the long side)
    for(const s of[1,-1]){const i=c.p.length/3;for(const w of[P(s*h,wall,s*d),P(s*h,wall,-s*d),P(s*h,wall+rh,0)]){c.p.push(...w);c.n.push(s*ca,0,s*sa);c.c.push(...wc)}c.u.push(.56,.4,.94,.4,.75,.9);c.i.push(i,i+1,i+2)}
    const o=barn?.5:1.15,sl=rh/d,ry=wall+rh+.12,ey=wall-o*sl+.12,H2=h+o*.9,E=d+o,tl=[.6,.02,.9,.02,.9,.07,.6,.07];
    for(const s of[1,-1]){q(P(-s*H2,ey,s*E),P(s*H2,ey,s*E),P(s*H2,ry,0),P(-s*H2,ry,0),tl,rc.map(v=>v*1.5));q(P(-s*H2,ey-.22,s*E),P(s*H2,ey-.22,s*E),P(s*H2,ey,s*E),P(-s*H2,ey,s*E),tl,[.5,.38,.25])}
    if(!barn&&L*D>60){const m=v3(...P(h*.35,wall+rh+.4,d*.3));const cc=[1,.95,.9];const w=.4;for(const[a,b]of[[1,0],[0,1],[-1,0],[0,-1]]){const tx=-b,tz=a;q([m.x+a*w+tx*w,m.y-1.6,m.z+b*w+tz*w],[m.x+a*w-tx*w,m.y-1.6,m.z+b*w-tz*w],[m.x+a*w-tx*w,m.y+.5,m.z+b*w-tz*w],[m.x+a*w+tx*w,m.y+.5,m.z+b*w+tz*w],tl,cc)}
      // balcony on the valley gable
      if(wall>4){const s=1,y=wall*.55,w=d*.9;q(P(h+1.1,y,w),P(h+1.1,y,-w),P(h+1.1,y+.95,-w),P(h+1.1,y+.95,w),blank,[.55,.38,.24]);q(P(h,y,w),P(h+1.1,y,w),P(h+1.1,y,-w),P(h,y,-w),tl,[.5,.35,.22])}}
  }
  for(const c of cells.values()){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(c.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(c.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(c.u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(c.c,3));g.setIndex(c.i);const m=new THREE.Mesh(g,mat);m.castShadow=m.receiveShadow=true;scene.add(m)}}

/** polyline with arc-length lookup */
export class Track{constructor(p){this.p=p;this.s=[0];for(let i=1;i<p.length;i++)this.s.push(this.s[i-1]+p[i].distanceTo(p[i-1]));this.len=this.s.at(-1)}
  at(s,o=new V3()){const S=this.s;s=Math.max(0,Math.min(this.len-1e-4,s));let a=0,b=S.length-1;while(b-a>1){const m=a+b>>1;S[m]<=s?a=m:b=m}return o.lerpVectors(this.p[a],this.p[b],(s-S[a])/(S[b]-S[a]))}
  dir(s,o=new V3(),e=1){const a=this.at(s-e),b=this.at(s+e,o);return b.sub(a).normalize()}}

export const paint=o=>std({vertexColors:true,roughness:.7,...o},{key:'paint'});
export const LANE=2.7;
export function cableway(scene){
  const N=['Firstbahn Grindelwald-Bort','Firstbahn Bort-Grindel','Firstbahn Grindel-First'],A=W.cables[N[0]].slice().reverse(),B=W.cables[N[1]].slice().reverse(),D=W.cables[N[2]].slice().reverse();
  const nodes=[...A.map((p,i)=>({p,st:i===0?'Grindelwald':i===A.length-1?'Bort':0})),...B.slice(1).map((p,i,a)=>({p,st:i===a.length-1?'Schreckfeld':0})),...D.slice(1).map((p,i,a)=>({p,st:i===a.length-1?'First':0}))];
  // drop near-duplicate pylons, then raise tops until the rope clears ground and trees
  const n=nodes.filter((q,i)=>q.st||!nodes.some((o,j)=>(o.st&&Math.hypot(o.p[0]-q.p[0],o.p[1]-q.p[1])<34)||(j<i&&!o.st&&Math.hypot(o.p[0]-q.p[0],o.p[1]-q.p[1])<16)));
  for(const q of n){q.g=height(q.p[0],q.p[1]);q.y=q.g+(q.st?5.4:13)}
  const sag=l=>l*l*.00016;for(let it=0;it<30;it++)for(let i=0;i<n.length-1;i++){const a=n[i],b=n[i+1],l=Math.hypot(a.p[0]-b.p[0],a.p[1]-b.p[1]);let need=0;for(let k=1;k<20;k++){const t=k/20,x=a.p[0]+(b.p[0]-a.p[0])*t,z=a.p[1]+(b.p[1]-a.p[1])*t,y=a.y+(b.y-a.y)*t-4*sag(l)*t*(1-t),lim=Math.min(t*l,(1-t)*l)<30&&(a.st||b.st)?5:9.5;need=Math.max(need,height(x,z)+lim-y)}if(need>0){if(!a.st)a.y+=need*.6;if(!b.st)b.y+=need*.6}}
  const pts=[];n.forEach((a,i)=>{const b=n[i+1];if(!b){pts.push(v3(a.p[0],a.y,a.p[1]));return}const l=Math.hypot(a.p[0]-b.p[0],a.p[1]-b.p[1]),m=Math.max(2,Math.round(l/8));for(let k=0;k<m;k++){const t=k/m;pts.push(v3(a.p[0]+(b.p[0]-a.p[0])*t,a.y+(b.y-a.y)*t-4*sag(l)*t*(1-t),a.p[1]+(b.p[1]-a.p[1])*t))}});
  const line=new Track(pts),side=(s,k)=>{const p=line.at(s),d=line.dir(s,new V3(),6);return p.add(v3(-d.z,0,d.x).normalize().multiplyScalar(k*LANE))};
  // ropes
  const mr=new THREE.LineBasicMaterial({color:0x15181b,transparent:true,opacity:.85});
  for(const k of[1,-1]){const q=[];for(let s=0;s<=line.len;s+=6)q.push(side(s,k));const g=[];for(let i=0;i<q.length-1;i+=1)g.push(bar(q[i],q[i+1],.028,0x24282c,4));for(let i=0;i<g.length;i+=60){const m=new THREE.Mesh(merge(g.slice(i,i+60)),paint());m.geometry.computeBoundingSphere();scene.add(m)}scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(q),mr))}
  // pylons
  const pyl=[];const stations=[];let sAcc=0;
  n.forEach((q,i)=>{const x=q.p[0],z=q.p[1],pr=n[Math.max(0,i-1)].p,nx=n[Math.min(n.length-1,i+1)].p,yaw=Math.atan2(nx[0]-pr[0],nx[1]-pr[1]);const T=new THREE.Matrix4().makeRotationY(yaw).setPosition(x,0,z);
    // arclength of node
    let best=1e9;for(let s=sAcc;s<line.len+1;s+=2){const p=line.at(s),d=Math.hypot(p.x-x,p.z-z);if(d<best){best=d;sAcc=s}else if(d>best+40)break}q.s=sAcc;
    if(q.st){stations.push({name:q.st,x,z,y:q.g,s:sAcc,yaw,r:26});return}
    pyl.push({T:new THREE.Matrix4().makeRotationY(yaw).setPosition(x,q.y,z),h:q.y-.9-q.g,x,z,g:q.g,yaw})});
  const I=(list,pairs,cb,far)=>{for(const[g,m]of pairs){const o=new THREE.InstancedMesh(g,m,list.length);list.forEach((p,i)=>o.setMatrixAt(i,cb(p)));o.castShadow=o.receiveShadow=true;o.computeBoundingSphere();if(far&&m.name!=='galv'&&m.name!=='concrete'){o.userData.range=far;cull.push(o)}scene.add(o)}};
  for(let i=0;i<pyl.length;i+=6){const L=pyl.slice(i,i+6);I(L,parts('pylon','head'),p=>p.T,650);for(const[n,h0,f]of[['shaft12',12,p=>p.h<15.5],['shaft20',20,p=>p.h>=15.5]]){const S=L.filter(f);if(S.length)I(S,parts('pylon',n),p=>new THREE.Matrix4().makeRotationY(p.yaw).scale(v3(1,p.h/h0,1)).setPosition(p.x,p.g,p.z))}}
  // stations: timber hall on a concrete base that follows the slope
  const plain=stations.filter(s=>s.name!=='First'); // First has its own surveyed buildings
  I(plain,parts('station','station'),s=>new THREE.Matrix4().makeRotationY(s.yaw).setPosition(s.x,s.y,s.z));
  for(const s of plain){const T=new THREE.Matrix4().makeRotationY(s.yaw).setPosition(s.x,s.y,s.z),L=26,w=13;const low=Math.min(...[-1,1].flatMap(a=>[-1,1].map(b=>{const p=v3(a*w/2,0,b*L/2).applyMatrix4(T);return height(p.x,p.z)})))-s.y;
    const m=new THREE.Mesh(merge([box(w+.2,1.6-low,L+.2,0,.62-(1.6-low)/2,0,0x99978f)].map(v=>v.applyMatrix4(T))),paint());m.castShadow=m.receiveShadow=true;scene.add(m);
    for(const e of[1,-1]){const sg=sign(s.name,`${Math.round(s.y)} m ü. M.`);sg.scale.setScalar(1.5);sg.position.set(0,7.9,e*(L/2+.1));const o=new THREE.Group();o.add(sg);if(e<0)sg.rotation.y=Math.PI;o.position.set(s.x,s.y,s.z);o.rotation.y=s.yaw;scene.add(o)}}
  // cabins on both ropes
  const n2=Math.floor(line.len/150),NEAR=8,mk=(p,n)=>p.map(([g,m])=>{const q=new THREE.InstancedMesh(g,m,n);q.frustumCulled=false;q.instanceMatrix.setUsage(THREE.DynamicDrawUsage);q.castShadow=!m.transparent;scene.add(q);return q});
  const lo=mk([...parts('cabin','cabin_lo'),...parts('cabin','glass_lo')],n2*2),hi=mk([...parts('cabin','cabin'),...parts('cabin','glass')],NEAR);for(const m of lo)m.castShadow=false;
  const M=new THREE.Matrix4(),q=new THREE.Quaternion(),one=v3(1,1,1),up=v3(0,1,0);
  const update=(t,hide,cam)=>{let a=0,b=0;for(let i=0;i<n2*2;i++){const d=i%2?-1:1,s=((i>>1)*150+d*t*5+1e5*line.len)%line.len,p=side(s,d);if(hide!=null&&d>0&&Math.abs(s-hide)<45)continue;const f=line.dir(s,new V3(),4);M.compose(p,q.setFromAxisAngle(up,Math.atan2(f.x*d,f.z*d)),one);if(cam&&p.distanceToSquared(cam)<8100&&a<NEAR){for(const c of hi)c.setMatrixAt(a,M);a++}else{for(const c of lo)c.setMatrixAt(b,M);b++}}
    for(const c of hi){c.count=a;c.visible=a>0;c.instanceMatrix.needsUpdate=true}for(const c of lo){c.count=b;c.instanceMatrix.needsUpdate=true}};
  return{line,side,stations,update}}
/** the rider's own cabin, hanging from the rope at its origin; floor at y=-4.35 */
export function cabin(){const g=new THREE.Group();for(const n of['cabin','glass'])for(const[a,m]of parts('cabin',n)){const q=new THREE.Mesh(a,m);q.castShadow=!m.transparent;q.receiveShadow=true;g.add(q)}return g}
export function sign(a,b,o={}){const c=document.createElement('canvas');c.width=512;c.height=160;const g=c.getContext('2d');g.fillStyle=o.bg||'#f4c20d';g.fillRect(0,0,512,160);g.fillStyle=o.ink||'#111';g.font='700 74px "Fira Sans",Inter,sans-serif';g.textBaseline='middle';g.fillText(a,26,b?62:82,460);if(b){g.font='500 38px "Fira Sans",Inter,sans-serif';g.fillText(b,28,122,460)}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const pg=new THREE.PlaneGeometry(2.56,.8),pm=lam({map:t},{key:'sign'}),f=new THREE.Mesh(pg,pm),r=new THREE.Mesh(pg,pm);r.rotation.y=Math.PI;r.position.z=-.03;f.add(r);return f} // lettered on both faces
export function signpost(scene,x,z,yaw,a,b,o){const y=height(x,z),g=new THREE.Group(),p=new THREE.Mesh(merge([bar(v3(0,-.4,0),v3(0,2.6,0),.045,0x8f979a,8)]),paint());p.castShadow=true;const s=sign(a,b,o);s.position.set(0,2.2,.06);s.scale.setScalar(.62);const s2=sign(a,b,o);s2.position.set(0,2.2,-.06);s2.scale.setScalar(.62);s2.rotation.y=Math.PI;g.add(p,s,s2);g.position.set(x,y,z);g.rotation.y=yaw;scene.add(g)}

export function zipline(scene){const [a,b]=W.cables['First Flyer'],A=v3(a[0],height(a[0],a[1])+11,a[1]),B=v3(b[0],height(b[0],b[1])+7.5,b[1]),L=A.distanceTo(B),p=[];
  for(let i=0;i<=120;i++){const t=i/120;p.push(v3().lerpVectors(A,B,t).setY(A.y+(B.y-A.y)*t-4*16*t*(1-t)))}const T=new Track(p),d=v3(B.x-A.x,0,B.z-A.z).normalize(),s=v3(-d.z,0,d.x),yaw=Math.atan2(d.x,d.z),g=[];
  for(let k=0;k<4;k++){const o=s.clone().multiplyScalar((k-1.5)*2.1);for(let i=0;i<120;i++)g.push(bar(p[i].clone().add(o),p[i+1].clone().add(o),.022,0x2a2f33,4))}
  const m=new THREE.Mesh(merge(g),paint());m.frustumCulled=false;scene.add(m);
  for(const[q,h,n]of[[A,11,'First Flyer'],[B,7.5,'Schreckfeld']]){const gy=q.y-h,z=q===A?-3:3,M=new THREE.Matrix4().makeRotationY(yaw).setPosition(q.x,gy,q.z),t=[];
    for(const x of[-5,5])for(const zz of[z,z*2.4])t.push(bar(v3(x,-3,zz),v3(x,h+1.2,zz),.16,0x6d777c,8));t.push(box(11,.5,.5,0,h+.9,z,0x6d777c),box(11,.4,.4,0,h+.9,z*2.4,0x6d777c),box(10.6,.25,7.4,0,h-3.9,z*1.75,0x8a6a4a));
    for(const x of[-5,5])t.push(bar(v3(x,h-3.8,z),v3(x,h+1,z*2.4),.08,0x6d777c,6));for(let i=0;i<14;i++)t.push(box(1.2,.12,.5,3.6,h-4.2-i*.5,z*2.4+Math.sign(z)*(i*.5+.6),0x8a6a4a));
    const c=new THREE.Mesh(merge(t.map(v=>v.applyMatrix4(M))),paint());c.castShadow=c.receiveShadow=true;scene.add(c);const sg=sign(n,q===A?'800 m · 84 km/h':'1955 m ü. M.',{bg:'#c8102e',ink:'#fff'});sg.position.set(0,h+1.9,z);sg.scale.setScalar(1.5);const o=new THREE.Group();o.add(sg);o.position.set(q.x,gy,q.z);o.rotation.y=yaw+Math.PI;scene.add(o);sg.position.z=-z}
  return{T,side:s,yaw}}

/** First Glider: Schreckfeld up to First on a real 700 m line; the eagle is hauled up backwards and let go */
export function gliderLine(scene){const [a,b]=W.cables['First Glider'],A=v3(a[0],height(a[0],a[1])+10.5,a[1]),d=v3(b[0]-a[0],0,b[1]-a[1]).normalize(),side=v3(-d.z,0,d.x),yaw=Math.atan2(d.x,d.z),p=[],g=[];
  // Schreckfeld station: origin on the rope's plan line, z along the rope; the riders board 6.6 m before it and the rope ends in the drive container 7.9 m behind it
  const DECK=1946.2,O=v3(a[0],DECK,a[1]).addScaledVector(d,(881.5-a[0])/d.x),B=O.clone().addScaledVector(d,7.9),L=Math.hypot(B.x-A.x,B.z-A.z),tb=1-14.5/L;let sag=30;
  const make=()=>{p.length=0;B.y=(DECK+2.85-A.y*(1-tb)+4*sag*tb*(1-tb))/tb;for(let i=0;i<=140;i++){const t=i/140;p.push(v3().lerpVectors(A,B,t).setY(A.y+(B.y-A.y)*t-4*sag*t*(1-t)))}return p.every((q,i)=>i<9||i>131||q.y-height(q.x,q.z)>9)};while(!make()&&sag>2)sag-=1;
  const T=new Track(p),at=(o,x,y,z)=>v3(x,y,z).applyAxisAngle(v3(0,1,0),yaw).add(o),A0=v3(A.x,height(A.x,A.z),A.z),h0=at(A0,.55,11.8,-.4),h1=at(O,1.75,9.4,7.3),u=v3(),w=v3();
  for(let i=0;i<140;i++){g.push(bar(p[i],p[i+1],.020,0x2a2f33,5),bar(p[i].clone().setY(p[i].y-.42),p[i+1].clone().setY(p[i+1].y-.42),.011,0x3a3f43,4));const hr=(t,o)=>{o.lerpVectors(h0,h1,t);o.y-=4*sag*.92*t*(1-t);return o};g.push(bar(hr(i/140,u),hr((i+1)/140,w),.012,0x33383c,4))}
  {const q=at(A0,0,0,-9.6);q.y=height(q.x,q.z);g.push(bar(A,q.clone().setY(q.y+.5),.020,0x2a2f33,5),box(1.7,.9,1.1,0,.35,0,0xb7b5ad).rotateY(yaw).translate(q.x,q.y,q.z))}
  // log fences along the gravel in front of the station
  for(const F of[[[894.5,-1607.6],[896.6,-1610.2],[898.6,-1612.6],[901.2,-1614.7],[903.9,-1616.3],[906.8,-1617.5]],[[890.9,-1618.9],[893.2,-1619.9],[895.6,-1620.9],[898.2,-1621.9]]])F.forEach(([x,z],i)=>{const y=height(x,z);g.push(bar(v3(x,y-.4,z),v3(x+.05,y+1.25,z+.04),.06,0xa87b4a,7));const n=F[i+1];if(n)for(const h of[.5,.95])g.push(bar(v3(x,y+h,z),v3(n[0],height(n[0],n[1])+h,n[1]),.05,0x7d6a55,7))});
  const m=new THREE.Mesh(merge(g),paint());m.frustumCulled=false;m.castShadow=true;scene.add(m);
  for(const[n,o]of[['NODE_lower',O],['NODE_upper',A0]]){const s=MODELS.glide_station.getObjectByName(n);s.removeFromParent();const G=new THREE.Group();G.add(s);G.position.copy(o);G.rotation.y=yaw;G.updateMatrixWorld(true);scene.add(G)}
  let clear=1e9;for(let i=20;i<=128;i++)clear=Math.min(clear,p[i].y-height(p[i].x,p[i].z));
  return{T,side,yaw,sag,clear,O,top:9,bot:T.len-14.5}}

export const FENCE=3.6,guard={},edge={}; // edge[route][side][i]: how far out the vehicle may reach, easing in before a fence starts
 // guard[route][i]: bit 1 = fence on +d side, bit 2 = on -d side
export function fences(scene){const post=new THREE.CylinderGeometry(.075,.085,1.35,7).translate(0,.45,0),wood=lam({color:0x6b4e36},{key:'fence',fc:'diffuseColor.rgb*=.7+.6*texture2D(uNoise,vec2(vW.x+vW.z,vW.y*6.)*.21).r;'}),rail=new THREE.CylinderGeometry(.045,.05,1,6).rotateX(Math.PI/2).translate(0,0,.5);
  for(const n of['cart','bike']){const R=W.routes[n],N=R.x.length,runs=[],gd=guard[n]=new Uint8Array(N);
    for(let i=2;i<N-6;i++){const dx=R.x[i+1]-R.x[i-1],dz=R.z[i+1]-R.z[i-1],l=Math.hypot(dx,dz),nx=-dz/l,nz=dx/l;for(const s of[1,-1]){const x=R.x[i]+nx*s*FENCE,z=R.z[i]+nz*s*FENCE,drop=R.y[i]-height(R.x[i]+nx*s*11,R.z[i]+nz*s*11);const j=Math.floor(i/9);const on=drop>2.4&&((j*7+(s>0?3:0))%5<3);runs.push(on&&roadDist(x,z)>FENCE-.5?[x,z,s,i]:null)}}
    const P=[],Q=[];for(const s of[0,1])for(let i=s;i<runs.length;i+=2){const a=runs[i],b=runs[i+2],ok=(a,b)=>a&&b&&Math.hypot(a[0]-b[0],a[1]-b[1])<4;if(a&&(ok(a,b)||ok(runs[i-2],a)))P.push([a[0],height(a[0],a[1]),a[1]]);if(ok(a,b)){Q.push([a,b]);for(let k=a[3]-1;k<=b[3]+1;k++)gd[k]|=s?1:2}}
    edge[n]=[1,2].map(b=>{const a=new Float32Array(N);for(let i=0;i<N;i++)a[i]=[0,1,-1,2,-2,3,-3].some(k=>gd[i+k]&b)?FENCE-.16:4.3;for(let i=1;i<N;i++)a[i]=Math.min(a[i],a[i-1]+.10);for(let i=N-2;i>=0;i--)a[i]=Math.min(a[i],a[i+1]+.10);return a});
    const ch=140;const mk=(geo,list,f)=>{for(let k=0;k<list.length;k+=ch){const q=list.slice(k,k+ch),m=new THREE.InstancedMesh(geo,wood,q.length*f.n),M=new THREE.Matrix4();let c=0;for(const e of q)for(const w of f(e,M))m.setMatrixAt(c++,w);m.castShadow=m.receiveShadow=true;m.computeBoundingSphere();m.userData.range=420;cull.push(m);scene.add(m)}};
    const f1=(e,M)=>[M.makeTranslation(e[0],e[1],e[2])];f1.n=1;mk(post,P,f1);
    const f2=function*([a,b],M){for(const h of[.52,.98]){const A=v3(a[0],height(a[0],a[1])+h,a[1]),B=v3(b[0],height(b[0],b[1])+h,b[1]),d=B.clone().sub(A),l=d.length();yield M.compose(A,new THREE.Quaternion().setFromUnitVectors(v3(0,0,1),d.normalize()),v3(1,1,l))}};f2.n=2;mk(rail,Q,f2)}}

export function cows(scene){const r=mulberry(12),sph=(x,y,z,a,b,c,col)=>tint(new THREE.SphereGeometry(1,12,9).scale(a,b,c).translate(x,y,z),col);
  const mk=(base,pt)=>{const g=[sph(0,1.02,0,.36,.40,.80,base),sph(0,1.05,-.5,.35,.36,.38,base),sph(0,1.12,.52,.30,.36,.38,base),bar(v3(0,1.15,.75),v3(0,1.30,1.12),.19,base,10),sph(0,1.32,1.28,.155,.17,.27,base),sph(0,1.25,1.47,.12,.11,.12,0xc9a08c),sph(.23,1.40,1.16,.13,.05,.05,base),sph(-.23,1.40,1.16,.13,.05,.05,base),sph(0,.68,-.45,.15,.12,.17,0xd9a493),bar(v3(0,1.25,-.83),v3(0,.45,-.92),.025,base,5),sph(0,.42,-.92,.05,.1,.05,0x2a2019),sph(0,1.02,.98,.065,.08,.065,0xb98f2e)];
    for(const x of[-.2,.2])for(const z of[-.52,.5]){g.push(bar(v3(x,.85,z),v3(x,.05,z),.075,base,7),box(.12,.1,.14,x,.05,z,0x1f1a16))}for(const s of[-1,1])g.push(bar(v3(s*.1,1.47,1.18),v3(s*.24,1.62,1.2),.02,0xe5dcc3,5));
    const m=merge(g),p=m.attributes.position,c=m.attributes.color,q=C(pt);if(pt)for(let i=0;i<p.count;i++){const n=Math.sin(p.getX(i)*6+1)+Math.sin(p.getZ(i)*5.2+.6)+Math.sin(p.getY(i)*7);if(n>.7&&p.getY(i)>.6&&p.getZ(i)<1.1)c.setXYZ(i,q.r,q.g,q.b)}return m};
  const G=[mk(0x8c4a26,0xece4d6),mk(0xa79580,0),mk(0x6a3a20,0)],mat=lam({vertexColors:true},{key:'cow'}),herds=[[480,-1330],[690,-1395],[395,-1120],[255,-930],[420,-880],[150,-250],[340,150],[560,560],[820,960],[420,1300],[900,-1500],[230,-1700]],out=[];
  for(const[x,z]of herds)for(let i=0;i<7;i++){const a=x+(r()-.5)*70,b=z+(r()-.5)*70;if(roadDist(a,b)<6||W.mask[(Math.round((b+3000)/2.5)*1601+Math.round((a+2000)/2.5))*4+2]>40)continue;const m=new THREE.Mesh(G[r()*3|0],mat);m.position.set(a,height(a,b)-.03,b);m.rotation.y=r()*6.3;m.scale.setScalar(.95+r()*.15);m.castShadow=m.receiveShadow=true;m.geometry.computeBoundingSphere();m.boundingSphere=new THREE.Sphere(m.position,2);m.userData.range=520;cull.push(m);scene.add(m);out.push(m)}
  return out}
