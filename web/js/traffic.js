// Cars, vans, lorries and buses on the streets of Grindelwald. They keep to the right, slow down for bends, follow at a distance,
// go round the roundabout one way and wait at a junction until the way across is free. Models: tools/cars.py (free models, see README).
import * as THREE from 'three';
import {V3,mulberry,lam,height} from './world.js';
import {later} from './models.js';
const PAINT=[0xf1f2f2,0xf1f2f2,0xe8e9ea,0x9ea3a7,0x6b7176,0x24272b,0x1a1c20,0x1f3d6b,0x7c1418,0xb51d1d,0x2c4a3a,0x8a7a62,0x3d6ea3],
  KIND={kiri:{l:4.55,w:1.8,n:5},ace:{l:4.05,w:1.8,n:5},sigil:{l:4.55,w:1.85,n:5},wagon:{l:4.78,w:1.85,n:6},van:{l:4.95,w:2.1,n:3,c:[0xf4f4f2,0xf4f4f2,0xd9a812,0x8f979c,0x274a78]},sprinter:{l:5.95,w:2.2,n:3,c:[0xf4f4f2,0xe6e8e8,0xf0c419]},lct:{l:6.6,w:2.45,n:3,c:[0xf4f4f2,0xf4f4f2,0xe8e2d2]},bus:{l:11.8,w:2.75,n:3,c:[0xf2c314,0xf2c314,0xf3f4f3]}};
const line=(p,v0)=>{const s=[0];for(let i=1;i<p.length;i++)s.push(s[i-1]+p[i].distanceTo(p[i-1]));const n=p.length,v=p.map((q,i)=>{const a=p[Math.max(0,i-2)],b=p[Math.min(n-1,i+2)],u=Math.hypot(q.x-a.x,q.z-a.z),w=Math.hypot(b.x-q.x,b.z-q.z);if(u<.01||w<.01)return v0;let d=Math.atan2(b.x-q.x,b.z-q.z)-Math.atan2(q.x-a.x,q.z-a.z);d=Math.abs(Math.atan2(Math.sin(d),Math.cos(d)));return Math.min(v0,Math.max(2.4,Math.sqrt(1.8*(u+w)/2/Math.max(d,1e-4))))});
  for(let i=n-2;i>=0;i--)v[i]=Math.min(v[i],Math.sqrt(v[i+1]**2+2*1.8*(s[i+1]-s[i])));return{p,s,v,len:s[n-1],cars:new Set()}};
const on=(l,x,o)=>{const S=l.s;let a=0,b=S.length-1;x=Math.max(0,Math.min(l.len,x));while(b-a>1){const m=a+b>>1;S[m]<=x?a=m:b=m}const f=(x-S[a])/(S[b]-S[a]||1);if(o)o.lerpVectors(l.p[a],l.p[b],f);return l.v[a]+(l.v[b]-l.v[a])*f};
/** the network: one lane for each direction of a street, and the curves that join them at the junctions */
export function network(A){let S=A.filter(r=>r.c<11);const deg=()=>{const d={};for(const r of S)for(const n of[r.a,r.b])(d[n]??=[]).push(r);return d};
  for(;;){const d=deg(),k=S.filter(r=>r.c===9||r.ring||d[r.a].length>1&&d[r.b].length>1);if(k.length===S.length)break;S=k}
  const d=deg(),E=[],from={};for(const r of S)for(const e of[1,-1]){if(r.ring&&e<0)continue;const t=n=>d[n].length>2?Math.min(r.len*.36,r.ring?3.2:7.5):Math.min(r.len*.3,1.5),[a,b]=e>0?[r.a,r.b]:[r.b,r.a],s0=d[a].length>1?t(a):0,s1=r.len-(d[b].length>1?t(b):0),n=Math.max(2,Math.round((s1-s0)/2.5)),p=[];
    for(let i=0;i<=n;i++){const s=s0+(s1-s0)*i/n,j=r.idx(e>0?s:r.len-s);const q=r.at(j,r.ring?0:e*r.w/4,.03),g=height(q.x,q.z);if(Math.abs(q.y-g)<.45)q.y=g+.02;p.push(q)}
    const l=line(p,r.ring?6.5:r.c===9?(r.x[r.n>>1]<-2540?13.5:11.5):7.5);Object.assign(l,{r,a,b,out:[],main:r.c===9||r.ring,wide:r.w>6||r.ring});E.push(l);(from[a]??=[]).push(l)}
  const tan=(l,end)=>{const n=l.p.length,u=end?l.p[n-1].clone().sub(l.p[n-2]):l.p[1].clone().sub(l.p[0]);return u.normalize()},C=[];
  for(const e of E)for(const f of from[e.b]||[]){if(f.r===e.r)continue;const a=e.p[e.p.length-1],b=f.p[0],u=tan(e,1),w=tan(f),L=a.distanceTo(b);if(u.dot(w)<-.86)continue;const k=L*.38,q=[],n=Math.max(2,Math.round(L/1.2)),A1=a.clone().addScaledVector(u,k),B1=b.clone().addScaledVector(w,-k);for(let i=0;i<=n;i++){const t=i/n,m=1-t;q.push(new V3().addScaledVector(a,m*m*m).addScaledVector(A1,3*m*m*t).addScaledVector(B1,3*m*t*t).addScaledVector(b,t*t*t))}
    const c=line(q,Math.min(e.v[0]+9,11.5));Object.assign(c,{e,f,hit:[],node:e.b,bend:u.dot(w)<.8,ring:e.r.ring||f.r.ring});e.out.push(c);C.push(c)}
  for(const c of C)for(const o of C)if(o!==c&&o.node===c.node&&!(o.e===c.e&&o.f===c.f)&&d[c.node].length>2){if(o.e===c.e){c.hit.push(o);continue}let m=9;for(const p of c.p)for(const q of o.p)m=Math.min(m,Math.hypot(p.x-q.x,p.z-q.z));if(m<2.75)c.hit.push(o)}
  return{E,C}}
export class Traffic{
  constructor(scene,A,o={}){Object.assign(this,{scene,on:false,f:mulberry(o.seed??77),cars:[],near:o.near??70,far:o.far??900});Object.assign(this,network(A));this.round=[...this.E.filter(e=>e.r.ring),...this.C.filter(c=>c.ring)];this.sum=this.E.reduce((a,e)=>a+e.len*(e.main?1:.5),0);const T=Object.entries(KIND).flatMap(([k,v])=>Array(v.n).fill(k));
    for(let i=0;i<(o.n??30);i++)this.cars.push(this.make(T[(i*7+3)%T.length],i));this.parked=[]}
  make(k,id){const K=KIND[k],c=K.c||PAINT;return{id,k,l:K.l,w:K.w,col:new THREE.Color(c[this.f()*c.length|0]),q:[],s:0,v:0,still:0,p:new V3(),yaw:0,pitch:0,live:false,slow:.86+this.f()*.2}}
  async load(R,cam){const m=await later('cars'),M=lam({vertexColors:true},{key:'env'});this.inst={};for(const k in KIND){const n=this.cars.filter(c=>c.k===k).length+6;this.inst[k]=['near','far'].map(kind=>{const o=[],r=m.getObjectByName(`${k}_${kind}`);r.traverse(q=>{if(!q.isMesh)return;if(!q.geometry.attributes.color)q.geometry.setAttribute('color',new THREE.BufferAttribute(new Float32Array(q.geometry.attributes.position.count*3).fill(1),3));const paint=/paint/.test(q.material.name),i=new THREE.InstancedMesh(q.geometry,paint?this.gloss??=lam({vertexColors:true},{key:'gloss',fc:'{vec3 V=normalize(cameraPosition-vW);vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));float f=pow(1.-abs(dot(n,V)),4.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.74,.88),f*.45);}'}):M,n);i.instanceMatrix.setUsage(THREE.DynamicDrawUsage);if(paint){i.setColorAt(0,new THREE.Color(1,1,1));i.instanceColor.setUsage(THREE.DynamicDrawUsage)}i.count=0;i.frustumCulled=false;i.castShadow=true;i.receiveShadow=false;i.userData.paint=paint;q.updateWorldMatrix(true,false);i.userData.m=q.matrixWorld.clone();this.scene.add(i);o.push(i)});return o})}
    this.stand(m);this.ready=true}
  /** somewhere on the network where there is room and nobody is looking */
  place(c,me,see,first){for(let t=0;t<(first?60:6);t++){let r=this.f()*this.sum,e=null;for(e of this.E){r-=e.len*(e.main?1:.5);if(r<0)break}if(e.r.ring||c.w>2.3&&!e.wide||e.len<c.l+6)continue;const s=c.l/2+this.f()*(e.len-c.l-2),p=new V3();on(e,s,p);if(!first&&p.distanceTo(me)<320&&(p.distanceTo(me)<90||see?.(p)))continue;
      let ok=true;for(const o of this.cars)if(o!==c&&o.live&&o.p.distanceTo(p)<(o.l+c.l)/2+7){ok=false;break}if(!ok)continue;c.q=[e];c.i=0;c.s=s;c.v=on(e,s)*.8;c.live=true;c.born=(c.born||0)+1;c.still=0;c.p.copy(p);e.cars.add(c);this.plan(c);this.pose(c);return true}return false}
  /** choose the way on: `q` holds the pieces of road under and ahead of the car, `i` the one its middle is on */
  plan(c){let L=-c.s;for(let j=c.i;j<c.q.length;j++)L+=c.q[j].len;while(L<75){const e=c.q[c.q.length-1];if(e.f){c.q.push(e.f);L+=e.f.len;continue}let O=e.out.filter(o=>c.w<2.3||o.f.wide);if(c.l>6){const q=O.filter(o=>!o.bend||o.ring);if(q.length)O=q}if(!O.length)break;let w=O.map(o=>(o.f.main?3:1)*(o.f.out.length||o.f.r.c===9?1:.2)),r=this.f()*w.reduce((a,b)=>a+b,0),k=0;while(k<O.length-1&&(r-=w[k])>0)k++;c.q.push(O[k]);L+=O[k].len}}
  /** metres to whatever is ahead: a vehicle, or a junction that is not free yet */
  gap(c){let off=-c.s,best=1e3,vo=0;const reach=c.v*c.v/3.2+14;for(let j=c.i;j<c.q.length&&off<reach+c.l;j++){const l=c.q[j];
      for(const o of l.cars){if(o===c)continue;let x=-1e9,u=0;for(let k=0;k<o.q.length;k++){if(o.q[k]===l){let a=o.s;for(let m=o.i;m<k;m++)a-=o.q[m].len;for(let m=k;m<o.i;m++)a+=o.q[m].len;x=a;break}}const g=off+x-(c.l+o.l)/2;if(off+x>0&&g<best&&(off+x>.01||o.id<c.id)){best=g;vo=o.v}}
      for(const[z,s]of l.zebra||[]){const x=off+s-c.l/2;if(z.on&&x>.4&&x-1.2<best&&c.v*c.v/2/8<x){best=Math.max(0,x-1.2);vo=0}}
      if(l.f&&!l.cars.has(c)&&off-c.l/2<reach){ // a junction ahead, not yet ours
        const stop=off-c.l/2-1.2;if(stop>=best)break;let ok=l.hit.every(h=>!h.cars.size);if(ok&&l.ring&&!l.e.r.ring)for(const h of this.round)for(const o of h.cars)if(o!==c&&(c.l>6||o.l>6))ok=false;if(ok)for(const o of l.f.cars){const b=this.pos(o,l.f)-o.l/2;if(b<c.l+2.5&&o.v<3){ok=false;break}}
        if(ok&&l.hit.length&&!l.e.r.ring)for(const h of l.hit)if(h.e.r.ring||h.e.main&&!l.e.main)for(const o of h.e.cars)if(o.q[o.i+1]===h&&h.e.len-o.s<o.v*2.2+4){ok=false;break}
        if(ok)l.cars.add(c);else{if(stop<best){best=Math.max(0,stop);vo=0}break}}
      off+=l.len}
    return[best,vo]}
  /** a place where people cross, from a to b: which lanes it cuts, and where. While `on`, cars stop in front of it */
  crossing(a,b){const L=[];for(const l of[...this.E,...this.C])for(let i=1;i<l.p.length;i++){const p=l.p[i-1],q=l.p[i],rx=q.x-p.x,rz=q.z-p.z,sx=b[0]-a[0],sz=b[1]-a[1],d=rx*sz-rz*sx;if(Math.abs(d)<1e-6)continue;const t=((a[0]-p.x)*sz-(a[1]-p.z)*sx)/d,u=((a[0]-p.x)*rz-(a[1]-p.z)*rx)/d;if(t>=0&&t<=1&&u>=0&&u<=1){L.push([l,l.s[i-1]+(l.s[i]-l.s[i-1])*t]);break}}
    const c={L,on:false};for(const[l,s]of L)(l.zebra??=[]).push([c,s]);return c}
  /** is a car on the crossing, or too close to stop for it */
  busy(c){for(const o of this.cars){if(!o.live)continue;let off=-o.s;for(let m=0;m<o.i;m++)off-=o.q[m].len;for(const l of o.q){for(const[k,s]of l.zebra||[]){if(k!==c)continue;const D=off+s;if(D+o.l/2>-1&&D-o.l/2<(o.v>.3?o.v*o.v/6.4+1.2:.6))return true}off+=l.len;if(off>60)break}}return false}
  pos(o,l){let a=o.s,k=o.q.indexOf(l);if(k<0)return 1e9;for(let m=o.i;m<k;m++)a-=o.q[m].len;for(let m=k;m<o.i;m++)a+=o.q[m].len;return a}
  drop(c){for(const l of c.q)l.cars.delete(c);c.q=[];c.live=false}
  step(dt,me,see){const G=9.81;for(const c of this.cars){if(!c.live){if(!this.place(c,me,see))continue}
      const l=c.q[c.i],[g,vo]=this.gap(c);let want=on(l,c.s)*c.slow;let off=l.len-c.s;for(let j=c.i+1;j<c.q.length&&off<40;j++){want=Math.min(want,Math.sqrt((c.q[j].v[0]*c.slow)**2+2*1.8*off));off+=c.q[j].len}
      const safe=Math.sqrt(Math.max(0,2*2.6*(g-1.6)+vo*vo)),t=Math.min(want,Math.max(0,safe),Math.max(0,vo+(g-1.6)*.9));c.v=t>c.v?Math.min(t,c.v+1.7*dt):Math.max(t,c.v-(g<4?9:4.2)*dt);if(g<.9)c.v=0;
      c.still=c.v<.05?c.still+dt:0;c.s+=c.v*dt;while(c.s>=c.q[c.i].len&&c.i<c.q.length-1){c.s-=c.q[c.i].len;c.i++;c.q[c.i].cars.add(c)}
      {let a=c.s+c.l/2;for(let j=c.i;j<c.q.length&&a>0;j++){if(!c.q[j].f||c.q[j].cars.has(c))c.q[j].cars.add(c);a-=c.q[j].len}}
      while(c.i>0){let a=c.s-c.l/2-.6;for(let m=1;m<c.i;m++)a+=c.q[m].len;if(a<0)break;if(c.q.indexOf(c.q[0],1)<0)c.q[0].cars.delete(c);c.q.shift();c.i--}
      this.plan(c);
      if(c.i===c.q.length-1&&c.s>=c.q[c.i].len-c.l*.6||c.still>25&&(c.p.distanceTo(me)>90&&!see?.(c.p)||c.p.distanceTo(me)>500)){this.drop(c);continue}
      this.pose(c)}}
  under(c,x,o){let i=c.i;while(x<0&&i>0){i--;x+=c.q[i].len}while(x>c.q[i].len&&i<c.q.length-1){x-=c.q[i].len;i++}on(c.q[i],x,o);if(x<0){const l=c.q[i];o.addScaledVector(this.t.copy(l.p[1]).sub(l.p[0]).normalize(),x)}return o}
  t=new V3();
  /** the body stands on its two axles, which follow the lane one after the other */
  pose(c){const b=c.l*.30,a=this.under(c,c.s+b,PA),r=this.under(c,c.s-b,PB);c.p.addVectors(a,r).multiplyScalar(.5);c.yaw=Math.atan2(a.x-r.x,a.z-r.z);c.pitch=-Math.atan2(a.y-r.y,Math.hypot(a.x-r.x,a.z-r.z))}
  run(dt,me,see){const near=me.x<-400&&me.x>-4200&&me.z>900&&me.z<3400&&me.y<2100;if(!near){if(this.on){this.on=false;if(this.ready)for(const o of[this.inst,this.lot])for(const k in o)for(const L of o[k])for(const i of L)i.visible=false;this.seen?.set(1e9,0,0)}return}
    if(!this.on){this.on=true;if(!this.begun){this.begun=true;for(const c of this.cars)this.place(c,me,null,true)}}
    for(let t=Math.min(dt,.5);t>1e-4;t-=.05)this.step(Math.min(t,.05),me,see);if(this.ready)this.draw(me,see)}
  draw(me,see){for(const k in this.inst)for(const L of this.inst[k])for(const i of L){i.count=0;i.visible=true}
    this.standing(me);for(const c of this.cars){if(!c.live)continue;const D=c.p.distanceTo(me);if(D>1500)continue;const L=this.inst[c.k][D<this.near?0:1];E1.set(c.pitch,c.yaw,0,'YXZ');M1.compose(c.p,Q1.setFromEuler(E1),ONE);for(const i of L){const n=i.count++;i.setMatrixAt(n,M2.multiplyMatrices(M1,i.userData.m));if(i.userData.paint)i.setColorAt(n,c.col)}}
    for(const k in this.inst)for(const L of this.inst[k])for(const i of L){i.visible=i.count>0;i.instanceMatrix.needsUpdate=true;if(i.instanceColor)i.instanceColor.needsUpdate=true}}
  /** a vehicle that stands still */
  park(k,x,y,z,yaw,col,pitch=0,roll=0){const c=this.make(k,900+this.parked.length);c.p.set(x,y,z);c.yaw=yaw;c.pitch=pitch;c.live=true;if(col!==undefined)c.col.set(col);c.m=new THREE.Matrix4().compose(c.p,new THREE.Quaternion().setFromEuler(E1.set(pitch,yaw,roll,'YXZ')),ONE);this.parked.push(c)}
  /** all that stand: their own instances, filled anew only when the viewer has moved on a few metres */
  stand(){this.lot={};for(const k in this.inst){const n=this.parked.filter(c=>c.k===k).length;if(!n)continue;this.lot[k]=this.inst[k].map((L,f)=>L.map(i=>{const q=new THREE.InstancedMesh(i.geometry,i.material,n);if(i.userData.paint)q.setColorAt(0,ONE_C);q.count=0;q.frustumCulled=false;q.castShadow=!f;q.userData=i.userData;this.scene.add(q);return q}))}this.seen=new V3(1e9,0,0)}
  standing(me){if(me.distanceToSquared(this.seen)<25)return;this.seen.copy(me);for(const k in this.lot)for(const L of this.lot[k])for(const i of L)i.count=0;
    for(const c of this.parked){const D=c.p.distanceTo(me);if(D>this.far||!this.lot[c.k])continue;for(const i of this.lot[c.k][D<this.near?0:1]){const n=i.count++;i.setMatrixAt(n,M2.multiplyMatrices(c.m,i.userData.m));if(i.userData.paint)i.setColorAt(n,c.col)}}
    for(const k in this.lot)for(const L of this.lot[k])for(const i of L){i.visible=i.count>0;i.instanceMatrix.needsUpdate=true;if(i.instanceColor)i.instanceColor.needsUpdate=true}}}
const ONE_C=new THREE.Color(1,1,1);
const PA=new V3(),PB=new V3(),E1=new THREE.Euler(),Q1=new THREE.Quaternion(),M1=new THREE.Matrix4(),M2=new THREE.Matrix4(),ONE=new V3(1,1,1);
