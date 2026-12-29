// Man-made things: cableway, cliff walk, zip line, fences.
import * as THREE from 'three';
import {W,V3,U,height,roadDist,built,mulberry,lam,std} from './world.js';
import {parts,MODELS} from './models.js';
import {merge,cull} from './veg.js';
const C=(h)=>new THREE.Color(h);
/** give a geometry a flat vertex colour and strip uv */
export function tint(g,hex){const c=C(hex),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b}g.setAttribute('color',new THREE.BufferAttribute(a,3));g.deleteAttribute('uv');return g}
export const box=(w,h,d,x,y,z,c,ry=0)=>tint(new THREE.BoxGeometry(w,h,d).rotateY(ry).translate(x,y,z),c);
export function bar(a,b,r,c,seg=6){const d=new V3().subVectors(b,a),l=d.length(),g=new THREE.CylinderGeometry(r,r,l,seg);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0,1,0),d.normalize()));g.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);return tint(g,c)}
export const v3=(x,y,z)=>new V3(x,y,z);

/** polyline with arc-length lookup */
export class Track{constructor(p){this.p=p;this.s=[0];for(let i=1;i<p.length;i++)this.s.push(this.s[i-1]+p[i].distanceTo(p[i-1]));this.len=this.s.at(-1)}
  at(s,o=new V3()){const S=this.s;s=Math.max(0,Math.min(this.len-1e-4,s));let a=0,b=S.length-1;while(b-a>1){const m=a+b>>1;S[m]<=s?a=m:b=m}return o.lerpVectors(this.p[a],this.p[b],(s-S[a])/(S[b]-S[a]))}
  dir(s,o=new V3(),e=1){const a=this.at(s-e),b=this.at(s+e,o);return b.sub(a).normalize()}}

export const paint=o=>std({vertexColors:true,roughness:.7,...o},{key:'paint'});
export const LANE=2.7,PLAT=1062.35; // height of the platform in the valley station
export function cableway(scene){
  const N=['Firstbahn Grindelwald-Bort','Firstbahn Bort-Grindel','Firstbahn Grindel-First'],A=W.cables[N[0]].slice().reverse(),B=W.cables[N[1]].slice().reverse(),D=W.cables[N[2]].slice().reverse();
  const nodes=[...A.map((p,i)=>({p,st:i===0?'Grindelwald':i===A.length-1?'Bort':0})),...B.slice(1).map((p,i,a)=>({p,st:i===a.length-1?'Schreckfeld':0})),...D.slice(1).map((p,i,a)=>({p,st:i===a.length-1?'First':0}))];
  // drop near-duplicate pylons, then raise tops until the rope clears ground and trees
  const n=nodes.filter((q,i)=>q.st||!nodes.some((o,j)=>(o.st&&Math.hypot(o.p[0]-q.p[0],o.p[1]-q.p[1])<34)||(j<i&&!o.st&&Math.hypot(o.p[0]-q.p[0],o.p[1]-q.p[1])<16)));
  // through a station the cabins roll level and straight: the rope keeps its height and heading for `run` metres on either side, and climbs only beyond
  const run={Grindelwald:26.5,Bort:15.5,Schreckfeld:15.5,First:20.5};
  n.forEach((q,i)=>{const a=n[Math.max(0,i-1)].p,b=n[Math.min(n.length-1,i+1)].p,h=Math.atan2(b[0]-a[0],b[1]-a[1]);q.yaw=h;if(q.st==='Bort'||q.st==='Schreckfeld'){let g=-1e9;for(let l=-13;l<=13;l+=1)for(let w=-6.5;w<=6.5;w+=1.3)g=Math.max(g,height(q.p[0]+Math.sin(h)*l+Math.cos(h)*w,q.p[1]+Math.cos(h)*l-Math.sin(h)*w)-(Math.abs(w)<4?.27:1.02));q.g=g+(q.st==='Schreckfeld'?.14:0)}else q.g=q.st==='Grindelwald'?PLAT-1.05:q.st==='First'?2166.27:height(...q.p);q.low=!q.st&&n.some(o=>o.st&&Math.hypot(o.p[0]-q.p[0],o.p[1]-q.p[1])<60);q.y=q.g+(q.st?5.4:q.low?7.6:13)}); // the pylon next to a station is low, so the rope leaves gently
  // where the line turns at a station it does so on a curve of 9 m, carried by a bent row of tyres, before it goes straight to the next pylon
  const bends=[],RB=9;
  for(let i=n.length-1;i>=0;i--){const q=n[i],R=run[q.st];if(!R)continue;for(const e of[1,-1]){const o=n[i+e];if(!o)continue;let x=q.p[0]+Math.sin(q.yaw)*R*e,z=q.p[1]+Math.cos(q.yaw)*R*e,h=q.yaw+(e<0?Math.PI:0);const add=[],put=()=>add.push({p:[x,z],y:q.y,g:q.g,st:0,hold:true}),off=()=>{const d=Math.atan2(o.p[0]-x,o.p[1]-z)-h;return Math.atan2(Math.sin(d),Math.cos(d))};put();const s0=Math.sign(off()),da=.1;let t=0;
      while(off()*s0>da/2&&t<2.4){h+=s0*da/2;x+=Math.sin(h)*RB*da;z+=Math.cos(h)*RB*da;h+=s0*da/2;t+=da;put()}
      if(t>.35)bends.push(add.map(a=>[...a.p,a.y]));if(e>0)n.splice(i+1,0,...add);else n.splice(i,0,...add.reverse())}}
  const sag=l=>l<30?0:l*l*.00016;for(let it=0;it<30;it++)for(let i=0;i<n.length-1;i++){const a=n[i],b=n[i+1],l=Math.hypot(a.p[0]-b.p[0],a.p[1]-b.p[1]);let need=0;if((a.hold||a.st)&&(b.hold||b.st))continue;for(let k=1;k<20;k++){const t=k/20,x=a.p[0]+(b.p[0]-a.p[0])*t,z=a.p[1]+(b.p[1]-a.p[1])*t,y=a.y+(b.y-a.y)*t-4*sag(l)*t*(1-t),ea=t*l,eb=(1-t)*l,lim=(ea<30&&a.hold)||(eb<30&&b.hold)?5.05:(ea<50&&a.low)||(eb<50&&b.low)?6.4:9.5;need=Math.max(need,height(x,z)+lim-y)}if(need>0){if(!a.st&&!a.hold)a.y+=need*.6;if(!b.st&&!b.hold)b.y+=need*.6}}
  const pts=[];n.forEach((a,i)=>{const b=n[i+1];if(!b){pts.push(v3(a.p[0],a.y,a.p[1]));return}const l=Math.hypot(a.p[0]-b.p[0],a.p[1]-b.p[1]),m=Math.max(2,Math.round(l/8));for(let k=0;k<m;k++){const t=k/m;pts.push(v3(a.p[0]+(b.p[0]-a.p[0])*t,a.y+(b.y-a.y)*t-4*sag(l)*t*(1-t),a.p[1]+(b.p[1]-a.p[1])*t))}});
  const ends=[],line=new Track(pts),side=(s,k)=>{const p=line.at(s),d=line.dir(s,new V3(),ends.some(e=>Math.abs(e-s)<40)?1.5:6);return p.add(v3(-d.z,0,d.x).normalize().multiplyScalar(k*LANE))};
  for(const q of n)if(q.st){let b=1e9,k=0;line.p.forEach((p,i)=>{const d=Math.hypot(p.x-q.p[0],p.z-q.p[1]);if(d<b){b=d;k=line.s[i]}});ends.push(k)}
  for(const b of bends){const g=[],G=0x8b9496,at=(i,k,y)=>{const a=b[Math.max(0,i-1)],c=b[Math.min(b.length-1,i+1)],l=Math.hypot(c[0]-a[0],c[1]-a[1]);return v3(b[i][0]-(c[1]-a[1])/l*k,b[i][2]+y,b[i][1]+(c[0]-a[0])/l*k)};
    for(const k of[1,-1])for(let i=0;i<b.length-1;i++){g.push(bar(at(i,k*(LANE+.55),.68),at(i+1,k*(LANE+.55),.68),.11,G,6));if(i%1===0)g.push(bar(at(i,k*(LANE+.24),.62),at(i,k*(LANE+.40),.62),.19,0x17191b,14))}
    for(let i=1;i<b.length;i+=Math.max(3,Math.round((b.length-2)/2))){g.push(bar(at(i,-5,1.25),at(i,5,1.25),.14,G,8));for(const k of[5,-5]){const t=at(i,k,1.35),f=t.clone();f.y=height(t.x,t.z)-.4;g.push(bar(f,t,.16,G,10))}for(const k of[1,-1])g.push(bar(at(i,k*(LANE+.55),.7),at(i,k*(LANE+.55),1.2),.06,G,6))}
    const m=new THREE.Mesh(merge(g),paint());m.name='bend';m.castShadow=true;scene.add(m)}
  // ropes
  const mr=new THREE.LineBasicMaterial({color:0x15181b,transparent:true,opacity:.85});
  for(const k of[1,-1]){const q=[];for(let s=0;s<=line.len;s+=ends.some(e=>Math.abs(e-s)<38)?1.2:6)q.push(side(s,k));const g=[];for(let i=0;i<q.length-1;i+=1)g.push(bar(q[i],q[i+1],.028,0x24282c,4));for(let i=0;i<g.length;i+=60){const m=new THREE.Mesh(merge(g.slice(i,i+60)),paint());m.geometry.computeBoundingSphere();m.name='rope';scene.add(m)}scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(q),mr))}
  // pylons
  const pyl=[];const stations=[];let sAcc=0;
  n.forEach(q=>{if(q.hold)return;const x=q.p[0],z=q.p[1],yaw=q.yaw;const T=new THREE.Matrix4().makeRotationY(yaw).setPosition(x,0,z);
    // arclength of node
    let best=1e9;for(let s=sAcc;s<line.len+1;s+=2){const p=line.at(s),d=Math.hypot(p.x-x,p.z-z);if(d<best){best=d;sAcc=s}else if(d>best+40)break}q.s=sAcc;
    if(q.st){stations.push({name:q.st,x,z,y:q.g,s:sAcc,yaw,r:q.st==='Grindelwald'?0:26});return}
    pyl.push({T:new THREE.Matrix4().makeRotationY(yaw).setPosition(x,q.y,z),h:q.y-.9-q.g,x,z,g:q.g,yaw})});
  const I=(list,pairs,cb,far)=>{for(const[g,m]of pairs){const o=new THREE.InstancedMesh(g,m,list.length);list.forEach((p,i)=>o.setMatrixAt(i,cb(p)));o.castShadow=o.receiveShadow=true;o.computeBoundingSphere();if(far&&m.name!=='galv'&&m.name!=='concrete'){o.userData.range=far;cull.push(o)}scene.add(o)}};
  for(let i=0;i<pyl.length;i+=6){const L=pyl.slice(i,i+6);I(L,parts('pylon','head'),p=>p.T,650);for(const[n,h0,f]of[['shaft12',12,p=>p.h<15.5],['shaft20',20,p=>p.h>=15.5]]){const S=L.filter(f);if(S.length)I(S,parts('pylon',n),p=>new THREE.Matrix4().makeRotationY(p.yaw).scale(v3(1,p.h/h0,1)).setPosition(p.x,p.g,p.z))}}
  // stations: timber hall on a concrete base that follows the slope
  const plain=stations.filter(s=>s.name!=='First'&&s.name!=='Grindelwald'); // these two have their own surveyed buildings
  I(plain,parts('station','station'),s=>new THREE.Matrix4().makeRotationY(s.yaw).setPosition(s.x,s.y,s.z));
  for(const s of plain){const T=new THREE.Matrix4().makeRotationY(s.yaw).setPosition(s.x,s.y,s.z),L=26,w=13;const low=Math.min(...[-1,1].flatMap(a=>[-1,1].map(b=>{const p=v3(a*w/2,0,b*L/2).applyMatrix4(T);return height(p.x,p.z)})))-s.y;
    const m=new THREE.Mesh(merge([box(w+.2,1.6-low,L+.2,0,.34-(1.6-low)/2,0,0x99978f),box(2.75,.4,L,5.2,.5,0,0x99978f),box(2.75,.4,L,-5.2,.5,0,0x99978f)].map(v=>v.applyMatrix4(T))),paint());m.castShadow=m.receiveShadow=true;scene.add(m);
    for(const e of[1,-1]){const sg=sign(s.name,`${Math.round(s.y)} m ü. M.`);sg.scale.setScalar(1.5);sg.position.set(0,7.9,e*(L/2+.1));const o=new THREE.Group();o.add(sg);if(e<0)sg.rotation.y=Math.PI;o.position.set(s.x,s.y,s.z);o.rotation.y=s.yaw;scene.add(o)}}
  // cabins on both ropes
  const n2=Math.floor(line.len/150),NEAR=8,mk=(p,n)=>p.map(([g,m])=>{const q=new THREE.InstancedMesh(g,m,n);q.frustumCulled=false;q.instanceMatrix.setUsage(THREE.DynamicDrawUsage);q.castShadow=!m.transparent;scene.add(q);return q});
  const lo=mk([...parts('cabin','cabin_lo'),...parts('cabin','glass_lo')],n2*2),hi=mk([...parts('cabin','cabin'),...parts('cabin','glass')],NEAR);for(const m of lo)m.castShadow=false;
  const M=new THREE.Matrix4(),q=new THREE.Quaternion(),one=v3(1,1,1),up=v3(0,1,0);
  // the rope is a closed loop: up one side, round the wheel on First, down the other side and round the wheel in the valley. c = metres along it
  const len=line.len,TURN=Math.PI*LANE,LOOP=2*(len+TURN),flat=(s,o)=>{line.dir(s,o,1.5);o.y=0;return o.normalize()},dT=flat(len,new V3()),dB=flat(0,new V3()),PT=line.at(len),PB=line.at(0);
  const ring=(c,p,f)=>{c=(c%LOOP+LOOP)%LOOP;const round=(P,d,g,a)=>{const x=Math.cos(a)*LANE*g,z=Math.sin(a)*LANE*g;p.set(P.x-d.z*x+d.x*z,P.y,P.z+d.x*x+d.z*z);f.set(d.z*Math.sin(a)+d.x*Math.cos(a),0,-d.x*Math.sin(a)+d.z*Math.cos(a)).multiplyScalar(g)};
    if(c<len){p.copy(side(c,1));line.dir(c,f,4)}else if(c<len+TURN)round(PT,dT,1,(c-len)/LANE);else if(c<2*len+TURN){const s=2*len+TURN-c;p.copy(side(s,-1));line.dir(s,f,4).multiplyScalar(-1)}else round(PB,dB,-1,(c-2*len-TURN)/LANE);return p};
  // a cabin leaves the rope at every station: as fast as the rope outside, a slow walk round the two wheels, where people get in and out
  const ROPE=10.5,pace=c=>{c=(c%LOOP+LOOP)%LOOP;const top=Math.max(0,len-c,c-len-TURN),bot=Math.min(c,Math.max(0,2*len+TURN-c)),z=Math.min(top,bot);let v=Math.sqrt(.25+.9*Math.max(0,z-8));const s=c<len?c:2*len+TURN-c;for(const e of ends)if(e>60&&e<len-60)v=Math.min(v,Math.sqrt(4+.9*Math.max(0,Math.abs(s-e)-6)));return Math.min(ROPE,v)};
  const NT=Math.ceil(LOOP),when=new Float64Array(NT+1);for(let i=0;i<NT;i++)when[i+1]=when[i]+1/pace(i+.5);const ALL=when[NT],GAP=ALL/(n2*2);
  const at=c=>{c=(c%NT+NT)%NT;const i=c|0;return when[i]+(when[i+1]-when[i])*(c-i)},where=t=>{let a=0,b=NT;while(b-a>1){const m=a+b>>1;when[m]<=t?a=m:b=m}return a+(t-when[a])/(when[b]-when[a])};
  const F=new V3(),pp=new V3(),wheel=new THREE.Group();{const g=[],o=(r0,r1,c,y,h)=>{const s=new THREE.Shape();s.absarc(0,0,r1,0,6.2832);const k=new THREE.Path();k.absarc(0,0,r0,0,6.2832,true);s.holes.push(k);const e=new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:false,curveSegments:26}).rotateX(-Math.PI/2).translate(0,y,0);g.push(tint(e.index?e.toNonIndexed():e,c))};o(2.35,2.62,0x2f5f9e,.24,.13);o(1.95,2.35,0xb5651f,.27,.06);
    for(let i=0;i<6;i++){const a=i*Math.PI/3;g.push(bar(v3(0,.30,0),v3(Math.cos(a)*2.05,.30,Math.sin(a)*2.05),.085,0x2f5f9e,6).toNonIndexed())}g.push(tint(new THREE.CylinderGeometry(.42,.42,.6,16).translate(0,.45,0),0x2f5f9e).toNonIndexed());for(const e of g)for(const k in e.attributes)if(!['position','normal','color'].includes(k))e.deleteAttribute(k);const m=new THREE.Mesh(merge(g),paint());m.castShadow=true;wheel.add(m);wheel.position.copy(PT);wheel.userData.live=true;scene.add(wheel)}
  /** One timetable for all cabins: the rider sits in cabin 0, and the rest hang behind and ahead of it at even times. Nobody can run into anybody, and when the clock stands still they all do */
  const it={line,side,stations,ring,pace,len,turn:TURN,loop:LOOP,T:0,
    /** let w seconds go by */
    run(w){it.T=(it.T+w)%ALL},
    /** put cabin 0 at c metres on the loop */
    put(c){it.T=at(c)},
    get s(){return where(it.T)},drawn:[hi[0],lo[0]],
    update(me,cam){let a=0,b=0;wheel.rotation.y=it.T*.25;for(let i=me?1:0;i<n2*2;i++){const u=(it.T+i*GAP)%ALL,p=ring(where(u),pp,F);M.compose(p,q.setFromAxisAngle(up,Math.atan2(F.x,F.z)),one);if(cam&&p.distanceToSquared(cam)<8100&&a<NEAR){for(const c of hi)c.setMatrixAt(a,M);a++}else{for(const c of lo)c.setMatrixAt(b,M);b++}}
      for(const c of hi){c.count=a;c.visible=a>0;c.instanceMatrix.needsUpdate=true}for(const c of lo){c.count=b;c.instanceMatrix.needsUpdate=true}}};
  return it}
/** the rider's own cabin, hanging from the rope at its origin; floor at y=-4.35. The door on its left side (x < 0, the platform side) is cut out of the skin: two leaves that move out a little and slide apart */
export function cabin(){const g=new THREE.Group(),leaf=[new THREE.Group(),new THREE.Group()],pr=[[0,.76],[.06,.84],[.16,.91],[.30,.975],[.42,1],[.55,.985],[.70,.94],[.84,.87],[.94,.80],[1.01,.70]],wide=v=>{let i=0;while(i<pr.length-2&&pr[i+1][0]<v)i++;const[a,b]=pr[i],[c,d]=pr[i+1];return b+(d-b)*(v-a)/(c-a)};
  for(const n of['cabin','glass'])for(const[a,m]of parts('cabin',n)){const P=a.attributes.position,V=m.name==='white'&&a.attributes.normal,I=a.index,N=I?I.count:P.count,L=[[],[],[]],id=k=>I?I.getX(k):k;
    for(let k=0;k<N;k+=3){const t=[id(k),id(k+1),id(k+2)];if(V&&V.getZ(t[0])*P.getZ(t[0])<.2)continue; // from inside, the number on the window would read backwards
      const x=(P.getX(t[0])+P.getX(t[1])+P.getX(t[2]))/3,y=(P.getY(t[0])+P.getY(t[1])+P.getY(t[2]))/3,z=(P.getZ(t[0])+P.getZ(t[1])+P.getZ(t[2]))/3,v=(y+4.51)/2.22,on=Math.abs(z)<.695&&(x<-.88&&v>0&&v<.915||v>.045&&v<.915&&x<-.92*wide(v)+.10);L[on?(z<0?1:2):0].push(...t)}
    L.forEach((ix,i)=>{if(!ix.length)return;const b=a.clone();b.setIndex(ix);const q=new THREE.Mesh(b,m);q.castShadow=!m.transparent;q.receiveShadow=true;(i?leaf[i-1]:g).add(q)})}
  g.add(...leaf);g.door=k=>leaf.forEach((l,i)=>{l.position.set(-.11*Math.min(1,k*3),0,(i?1:-1)*.62*Math.max(0,(k-.2)/.8))});return g}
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

// eaves, awnings and posts at the height of a rider's head that the surveyed walls do not show: [metres along the course, side (-1 left, 1 right), clear metres] (tests/corridor.cjs finds them)
const LOW={cart:[],bike:[[1145,-1,2.5],[3118,1,2.9],[4816,-1,4],[4834,-1,4.1],[4883,1,4.2],[4888,1,4.2],[4951,1,2.4]]};
export const FENCE=3.6,guard={},edge={}; // edge[route][side][i]: how far out the vehicle may reach, easing in before a fence starts
 // guard[route][i]: bit 1 = something solid on +d side, bit 2 = on -d side
/** What stands beside the two courses (from footage of the real ride): the cart track is open, with an orange safety net in a few bends; below Bort thin stakes with one electric wire run along some meadows. No timber fences. */
export function fences(scene){const M4=new THREE.Matrix4(),add=(g,mat,range)=>{const m=new THREE.Mesh(g,mat);m.castShadow=m.receiveShadow=true;g.computeBoundingSphere();m.userData.range=range;cull.push(m);scene.add(m);return m};
  const c=document.createElement('canvas');c.width=c.height=64;{const q=c.getContext('2d');q.strokeStyle='#ff6a1c';q.lineWidth=9;for(const o of[0,32,64]){q.beginPath();q.moveTo(o,0);q.lineTo(o,64);q.moveTo(0,o);q.lineTo(64,o);q.stroke()}}const nt=new THREE.CanvasTexture(c);nt.colorSpace=THREE.SRGBColorSpace;nt.wrapS=nt.wrapT=THREE.RepeatWrapping;nt.anisotropy=8;
  const net=lam({map:nt,side:2,alphaTest:.35},{key:'net'});
  for(const n of['cart','bike']){const R=W.routes[n],N=R.x.length,gd=guard[n]=new Uint8Array(N),nr=(i,s)=>{const a=Math.max(0,i-1),b=Math.min(N-1,i+1),dx=R.x[b]-R.x[a],dz=R.z[b]-R.z[a],l=Math.hypot(dx,dz)||1;return[-dz/l*s,dx/l*s]},
      at=(i,s,o=FENCE+(R.ex?R.ex[i]:0))=>{const[a,b]=nr(i,s);return[R.x[i]+a*o,R.z[i]+b*o]},free=(i,s)=>{const[x,z]=at(i,s),k=(Math.round((z+3000)/2.5)*1601+Math.round((x+2000)/2.5))*4;return roadDist(x,z)>FENCE-.5&&W.mask[k+1]>16*2.8&&!R.lim.some(q=>q[1]===s&&Math.abs(q[0]-i)<4)},mark=(a,b,s)=>{for(let k=a-1;k<=b+1;k++)gd[k]|=s>0?2:1};
    if(n==='cart'){for(const s of[1,-1])mark(1,13,s)}
    if(n==='bike'){const g=[];let k=0;for(let i=620;i<N-330;k++){const len=24+(k*37%5)*9,s=k%2?1:-1,both=k%3===1;for(const S of both?[1,-1]:[s]){let p=null,pi=0;for(let q=i;q<=i+len;q+=4){if(!free(q,S)){p=null;continue}const[x,z]=at(q,S),y=height(x,z),h=.92+(q*7%5)*.03,tilt=((q*13)%7-3)*.012;g.push(bar(v3(x,y-.3,z),v3(x+tilt,y+h,z+tilt*.7),.021,q%3?0x9a8f7e:0x7a5b3e,5),bar(v3(x+tilt,y+h-.13,z+tilt*.7),v3(x+tilt,y+h-.07,z+tilt*.7),.034,0x1d1d1d,5));mark(q,q,S);const t=v3(x+tilt,y+h-.1,z+tilt*.7);if(p){g.push(bar(p,t,.0055,0xe8e3c8,3));mark(pi,q,S)}p=t;pi=q}}i+=len+18+(k*53%7)*11;if(g.length>420){add(merge(g),paint(),260);g.length=0}}if(g.length)add(merge(g),paint(),260)}
    else{const kap=i=>{const a=nr(i-3,1),b=nr(i+3,1);return a[0]*b[1]-a[1]*b[0]};
      for(const s0 of[34,488,640,826]){let i=s0;for(let k=s0-26;k<=s0+26;k++)if(k>8&&Math.abs(kap(k))>Math.abs(kap(i)))i=k;const lo=s=>{const[x,z]=at(i,s,9);return height(x,z)},S=lo(1)<lo(-1)?1:-1,P=[],g=[];for(let q=i-4;q<=i+4;q++){const[x,z]=at(q,S,FENCE+.02);if(roadDist(x,z)<FENCE-.7)continue;P.push(v3(x,height(x,z),z));mark(q,q,S)}if(P.length<4)continue;
        const p=[],u=[],ix=[];let L=0;P.forEach((a,q)=>{if(q)L+=a.distanceTo(P[q-1]);p.push(a.x,a.y-.1,a.z,a.x,a.y+1.25,a.z);u.push(L*7,0,L*7,9);if(q){const b=q*2;ix.push(b-2,b,b+1,b-2,b+1,b-1);g.push(bar(P[q-1].clone().setY(P[q-1].y+1.28),a.clone().setY(a.y+1.28),.105,0xf2701d,9))}if(q%2===0||q===P.length-1)g.push(bar(a.clone().setY(a.y-.4),a.clone().setY(a.y+1.34),.035,0xb9bdbf,7))});
        const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(p,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));G.setIndex(ix);G.computeVertexNormals();add(G,net,500);add(merge(g),paint(),600)}}
    const ex=R.ex;edge[n]=[1,2].map(b=>{const a=new Float32Array(N);for(let i=0;i<N;i++)a[i]=([0,1,-1,2,-2,3,-3].some(k=>gd[i+k]&b)?FENCE-.16:4.3)+(ex?ex[i]:0);for(const[i,s,m]of[...R.lim,...LOW[n].map(([s,d,m])=>[Math.round(s/2.013),d,m])])if((s>0?2:1)===b)for(let k=Math.max(0,i-2);k<=Math.min(N-1,i+2);k++)a[k]=Math.min(a[k],Math.max(1.1,m-.35));
      for(let i=1;i<N;i++)a[i]=Math.min(a[i],a[i-1]+.10);for(let i=N-2;i>=0;i--)a[i]=Math.min(a[i],a[i+1]+.10);return a})}}

/** Schreckfeld, where the carts are handed out: a row of parked carts along the bank, the folded blue parasol and the bench with helmets */
export function cartStart(scene){const R=W.routes.cart,src=MODELS.cart,inv=new THREE.Matrix4().copy(src.matrixWorld).invert(),M=[],side=(i,o)=>{const dx=R.x[i+1]-R.x[i-1],dz=R.z[i+1]-R.z[i-1],l=Math.hypot(dx,dz);return[R.x[i]-dz/l*o,R.z[i]+dx/l*o,Math.atan2(dx,dz)]};
  const hi=s=>{const[x,z]=side(6,s*9);return height(x,z)},s=hi(1)>hi(-1)?1:-1;src.updateMatrixWorld(true);inv.copy(src.matrixWorld).invert();
  for(let k=0;k<7;k++){const[x,z,a]=side(3+k,s*4.85);const y=height(x,z),q=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,a-s*1.32+(k*7%5-2)*.04,0));M.push(new THREE.Matrix4().compose(v3(x,y,z),q,v3(1,1,1)))}
  src.traverse(o=>{if(!o.isMesh)return;const m=new THREE.InstancedMesh(o.geometry,o.material,M.length),L=new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld);M.forEach((w,i)=>m.setMatrixAt(i,new THREE.Matrix4().multiplyMatrices(w,L)));m.castShadow=m.receiveShadow=true;m.computeBoundingSphere();m.userData.range=130;cull.push(m);scene.add(m)});
  const g=[],[x,z,a]=side(2,s*5.2),y=height(x,z);g.push(bar(v3(x,y,z),v3(x,y+3.3,z),.03,0xc9ced1,8),tint(new THREE.CylinderGeometry(.05,.24,2.1,10).translate(x,y+2.15,z),0x1467b8),tint(new THREE.CylinderGeometry(.3,.33,.12,16).translate(x,y+.06,z),0x8b8d8a));
  const T=new THREE.Matrix4().makeRotationY(a).setPosition(...(([X,Z])=>[X,height(X,Z),Z])(side(1,-s*5.0)));const h=[box(.55,.42,2.2,0,.42,0,0xd8c9a4),box(.62,.05,2.3,0,.65,0,0xb89a6a)];for(const e of[-.95,.95])h.push(box(.5,.3,.08,0,.12,e,0x6b4e36));for(let i=0;i<6;i++)h.push(tint(new THREE.SphereGeometry(.13,12,8,0,6.29,0,1.7).scale(.85,.9,1.1).translate((i%2)*.24-.12,.68,-.85+i*.34),[0x8f979b,0x1d1f22,0x1b56a8][i%3]));
  const m=new THREE.Mesh(merge([...g,...h.map(q=>q.applyMatrix4(T))]),paint());m.castShadow=m.receiveShadow=true;scene.add(m)}

