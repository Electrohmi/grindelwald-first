// The streets of Grindelwald beside the railway, from Schwendi to the main street: carriageways, pavements, markings, bridges, the bus station and the rack railway to Grund.
// Lines: swissTLM3D, heights: swissALTI3D 0.5 m (tools/town.py). Everything is laid in pieces of about 200 m that are switched off far away.
import * as THREE from 'three';
import {W,V3,height,ground,railAt,lam,underY,UNDER,built,mulberry} from './world.js';
import {merge,cull} from './veg.js';
import {box,bar,v3,paint,tint} from './build.js';
import {TOP,LOOPS,side} from './rail.js';
import {stalls} from './floor.js';
const KERB=0xa3a19a,CONC=0xa7a49b,WALK=0x85868a;
/** a line of points [x,z,y..] with its lengths and sideways directions (+ is right of the way ahead) */
export class Way{constructor(p,o={}){const n=this.n=p.length/3;Object.assign(this,o);this.x=[];this.y=[];this.z=[];for(let i=0;i<n;i++){this.x.push(p[i*3]);this.z.push(p[i*3+1]);this.y.push(p[i*3+2])}this.s=[0];for(let i=1;i<n;i++)this.s.push(this.s[i-1]+Math.hypot(this.x[i]-this.x[i-1],this.z[i]-this.z[i-1]));this.len=this.s[n-1];this.tx=[];this.tz=[];for(let i=0;i<n;i++)this.turn(i,this.x[Math.min(n-1,i+1)]-this.x[Math.max(0,i-1)],this.z[Math.min(n-1,i+1)]-this.z[Math.max(0,i-1)])}
  turn(i,a,b){const l=Math.hypot(a,b)||1;this.tx[i]=a/l;this.tz[i]=b/l}
  /** i: a place on the line in points, d metres to the right, h up */
  at(i,d=0,h=0,o=new V3()){const a=Math.max(0,Math.min(this.n-2,Math.floor(i))),f=Math.max(0,Math.min(1,i-a)),m=q=>q[a]+(q[a+1]-q[a])*f;return o.set(m(this.x)-m(this.tz)*d,m(this.y)+h,m(this.z)+m(this.tx)*d)}
  idx(s){const S=this.s;let a=0,b=this.n-1;while(b-a>1){const m=a+b>>1;S[m]<=s?a=m:b=m}return a+Math.max(0,Math.min(1,(s-S[a])/(S[b]-S[a]||1)))}
  yaw(i){const a=Math.max(0,Math.min(this.n-1,Math.round(i)));return Math.atan2(this.tx[a],this.tz[a])}}
export function roadworks(scene,rail){
  const D=W.town,A=D.roads.map((r,k)=>new Way(r.p,{...r,k})),P=paint(),tile=new Map();
  // the ends of two roads that go on into each other share a direction
  {const N={};A.forEach(r=>{(N[r.a]??=[]).push([r,0]);(N[r.b]??=[]).push([r,r.n-1])});for(const v of Object.values(N))for(const[r,i]of v){let best=.5,q=null;const s=i?1:-1;for(const[t,j]of v){if(t===r&&j===i)continue;const k=j?1:-1,d=-(r.tx[i]*s*t.tx[j]*k+r.tz[i]*s*t.tz[j]*k)-Math.abs(t.c-r.c)*.05;if(d>best){best=d;q=[t.tx0?.[j]??t.tx[j],t.tz0?.[j]??t.tz[j],-k*s]}}
      if(q){(r.tx0??={})[i]=r.tx[i];(r.tz0??={})[i]=r.tz[i];r.turn(i,r.tx[i]+q[0]*q[2],r.tz[i]+q[1]*q[2])}}A.N=N}
  const add=(g,m,range,cast)=>{const q=new THREE.Mesh(g,m);q.castShadow=!!cast;q.receiveShadow=true;g.computeBoundingSphere();q.userData.range=range;cull.push(q);scene.add(q);return q},put=(kind,g)=>{g.computeBoundingBox();const c=g.boundingBox.min,k=kind+Math.floor(c.x/200)+','+Math.floor(c.z/200);(tile.get(k)||tile.set(k,[kind]).get(k)).push(g)};
  for(const[k,g]of crossings(D,A,rail))put(k,g);
  /** a band along a road between points a and b; prof: [metres to the right, height, colour] */
  const band=(r,a,b,prof,step=1)=>{const p=[],c=[],ix=[],C=new THREE.Color(),o=new V3(),m=prof.length,L=[];for(let i=a;i<b-1e-3;i+=step)L.push(i);L.push(b);L.forEach((i,k)=>{prof.forEach(([d,h,col],j)=>{const D=typeof d==='function'?d(i):d;r.at(i,D,typeof h==='function'?h(i,D):h,o);p.push(o.x,o.y,o.z);C.setHex(col);c.push(C.r,C.g,C.b);if(k&&j){const e=k*m+j;ix.push(e-m-1,e-m,e-1,e-1,e-m,e)}})});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();return g};
  const pieces=(r,f)=>{for(let a=0;a<r.n-1;a+=40)f(a,Math.min(r.n-1,a+40))};
  // ---------- the roads lie in the drawn ground (floor.js). Only where one leaves the ground, on a bridge, is there something to build
  const rel=(r,h)=>(i,d)=>{const o=r.at(i,d),g=height(o.x,o.z)-o.y;return(Math.abs(g)<.45?g:0)+h},high=(r,i)=>{const o=r.at(i);return o.y-height(o.x,o.z)>.35&&!A.some(q=>q.deck&&Math.hypot(q.mid.x-o.x,q.mid.z-o.z)<14)};
  // how near is the next other road? used to leave pavements and lines open at junctions
  const cell=new Map(),key=(x,z)=>Math.floor(x/12)*4096+Math.floor(z/12);for(const r of A)for(let i=0;i<r.n-1;i+=.5){const p=r.at(i),k=key(p.x,p.z);(cell.get(k)||cell.set(k,[]).get(k)).push([p.x,p.z,r,i])}
  const other=(r,x,z,e)=>{for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const[X,Z,q]of cell.get(key(x+a*12,z+b*12))||[])if(q!==r&&Math.hypot(X-x,Z-z)<q.w/2+e)return q;return null};
  for(const r of A){let a=null;for(let i=0;i<=r.n-1;i++){const k=high(r,i);if(k&&a===null)a=Math.max(0,i-2);if((!k||i===r.n-1)&&a!==null){const b=Math.min(r.n-1,i+1),w=r.w/2,e=r.c<11?1.95:.35,t=0x5b5e62;pieces(r,(p,q)=>{p=Math.max(p,a);q=Math.min(q,b);if(q<=p)return;put('road',band(r,p,q,[[-w-.02,.012,t],[0,.03,t],[w+.02,.012,t]],.5));for(const s of[-1,1]){const f=[[s*w,0,KERB],[s*w,.13,KERB],[s*(w+.16),.135,KERB],[s*(w+.165),.135,WALK],[s*(w+e-.2),.13,WALK],[s*(w+e-.2),.30,CONC],[s*(w+e),.30,CONC],[s*(w+e),-.78,CONC],[0,-.80,0x7d7a72]];put('walk',facet(band(r,p,q,s>0?f:f.reverse(),1)))}});for(const s of[-1,1])for(let i=a;i<b;i+=.5){const d=s*(w+e-.1),p=r.at(i,d),q=r.at(Math.min(b,i+.5),d);if(other(r,p.x,p.z,.1)||other(r,q.x,q.z,.1))continue;const g=[bar(v3(p.x,p.y+.2,p.z),v3(p.x,p.y+1.25,p.z),.03,0x7d8789,5)];for(const h of[.55,.9,1.25])g.push(bar(v3(p.x,p.y+h,p.z),v3(q.x,q.y+h,q.z),.024,0x7d8789,5));put('rail',merge(g.map(plain)))}a=null}}}
  const mainly=r=>r.c===9||r.c===10&&r.x[0]>-2000;
  const runs=(r,ok,min=3)=>{const o=[];let a=null;for(let i=0;i<=r.n-1;i+=.5){const k=ok(i);if(k&&a===null)a=i;if((!k||i>r.n-1.4)&&a!==null){if(i-a>min)o.push([a,k?r.n-1:i-.5]);a=null}}return o};
  // ---------- lines: Swiss guide lines (3 m long, 6 m apart) in the middle of the main road, a yellow crossing where the photo shows one
  const mark=(r,i0,i1,d0,d1,c)=>put('mark',band(r,i0,i1,[[d0,rel(r,.035),c],[d1,rel(r,.035),c]],.25)),zeb=[];
  for(const[k,s]of D.cross){const r=A[k],i=r.idx(s),w=r.w/2-.15,n=Math.floor(w*2/1);zeb.push([r,i]);const di=1.75/(r.len/(r.n-1));for(let j=0;j<n;j++){const d=-w+j*(2*w/n)+.12;mark(r,Math.max(0,i-di),Math.min(r.n-1,i+di),d,d+.52,0xd9b92c)}}
  for(const r of A){if(!mainly(r)||r.ring||r.c!==9)continue;const u=r.len/(r.n-1);for(let s=4;s<r.len-6;s+=9){const i=s/u,p=r.at(i+.4),t=zeb.find(q=>q[0]===r&&Math.abs(q[1]-i)*u<7);if(!t&&!other(r,p.x,p.z,3.2))mark(r,i,i+3/u,-.06,.06,0xe9e8e2)}
    if(r.x[r.n>>1]<-2560)for(const k of[-1,1])for(const[a,b]of runs(r,i=>{const p=r.at(i,k*r.w/2);return!other(r,p.x,p.z,.6)}))for(let q=a;q<b;q+=40){const d=k*(r.w/2-.24);mark(r,q,Math.min(b,q+40),Math.min(d,d+.12*k),Math.max(d,d+.12*k),0xe3e2dc)}}
  stalls(put);walls(add);
  roundabout(A,put);underpass(rail,add,P,band);rack(scene,add,D,P);busStation(put);
  // ---------- hand rails where the road runs along a drop
  for(const r of A){if(!mainly(r)||r.ring)continue;for(const s of[1,-1])for(const[a,b]of runs(r,i=>{const p=r.at(i,s*(r.w/2+2.1)),q=r.at(i,s*(r.w/2+4.6)),e=railAt(q.x,q.z);return p.y-height(q.x,q.z)>1.5&&!other(r,p.x,p.z,2)&&!built(p.x,p.z)&&!(e&&Math.abs(e[1])<3)&&!(underY(p.x,p.z)?.[1]<6)&&!high(r,i)},4)){const u=.5,g=[];for(let i=a;i<b;i+=u){const p=r.at(i,s*(r.w/2+1.82)),q=r.at(Math.min(b,i+u),s*(r.w/2+1.82));g.push(bar(v3(p.x,p.y-.3,p.z),v3(p.x,p.y+1.0,p.z),.028,0x8a9194,5));for(const h of[.52,1.0])g.push(bar(v3(p.x,p.y+h,p.z),v3(q.x,q.y+h,q.z),.024,0x8a9194,5))}if(g.length)put('rail',merge(g.map(plain)))}}
  const asphalt=lam({vertexColors:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2},{key:'asphalt',fc:`{vec2 p=vW.xz;float D=distance(vW,cameraPosition);vec4 a=texture2D(uNoise,p/41.),b=texture2D(uNoise,p/5.3),c=texture2D(uNoise,p/.83);float n=smoothstep(60.,8.,D);diffuseColor.rgb*=.86+.26*a.r+.10*(b.g-.5)+(c.r-.5)*.34*n;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.80,smoothstep(.62,.66,b.r)*.35*smoothstep(160.,40.,D));}`}),
    line=lam({vertexColors:true,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6},{key:'roadline',fc:'{float w=texture2D(uNoise,vW.xz/.9).g;diffuseColor.rgb*=.72+.42*w;}'}),M={road:[asphalt,1500,0],walk:[P,620,0],mark:[line,420,0],rail:[P,420,1],prop:[P,620,1],roof:[P,900,1]};
  for(const v of tile.values()){const[k,...g]=v,[m,range,cast]=M[k];add(merge(g.map(plain)),m,range,cast)}
  return A}
/** hard edges instead of rounded ones */
const facet=g=>{const q=g.toNonIndexed();q.computeVertexNormals();return q};
export const plain=g=>{const q=g.index?g:g;for(const k in q.attributes)if(!['position','normal','color'].includes(k))q.deleteAttribute(k);if(!q.index){const n=q.attributes.position.count,I=new Uint32Array(n);for(let i=0;i<n;i++)I[i]=i;q.setIndex(new THREE.BufferAttribute(I,1))}return q};
const px=(x,y)=>[-1800+x/3,1850+y/3]; // read off the aerial photo
/** retaining walls: where there is no room for a bank between a street and what stands above it (tools/plan.py). Stone blocks in courses under a coping */
function walls(add){const mat=lam({},{key:'wall',vp:'attribute vec2 aU;varying vec2 vU;',vb:'vU=aU;',fp:`varying vec2 vU;float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}`,
    fc:`{float cap=step(9000.,vU.y);float D=distance(vW,cameraPosition),r=floor(vU.y/.36),f=vU.y/.36-r,l=.55+.55*hs(vec2(r,3.)),q=vU.x/l+hs(vec2(r,7.))*9.,c=floor(q),g=q-c,far=1.-smoothstep(.08,.30,fwidth(vU.y)/.36);
 float tone=mix(.5,hs(vec2(c,r)),far),joint=mix(.88,smoothstep(0.,.10,f)*smoothstep(1.,.92,f)*smoothstep(0.,.05,g)*smoothstep(1.,.95,g),far);vec4 n=texture2D(uNoise,vec2(vU.x,vU.y)/7.),m=texture2D(uNoise,vec2(vU.x,vU.y)/1.1);
 vec3 s=mix(vec3(.215,.208,.193),vec3(.375,.362,.335),tone)*(.45+.55*joint)*(.82+.36*n.g)*(.9+.2*m.r);s=mix(s,vec3(.115,.14,.07),smoothstep(.60,.74,n.b)*.5);diffuseColor.rgb=mix(s,vec3(.40,.39,.365)*(.86+.28*m.g),cap);}`});
  for(const w of W.valley.walls){const n=w.length/6,p=[],nm=[],u=[],ix=[];let s=0;const at=(i,o,y)=>[w[i*6]+w[i*6+2]*o,y,w[i*6+1]+w[i*6+3]*o];
    // front, underside and front of the coping, its top, its back
    const F=[[-.02,0,0],[-.02,1,0],[-.07,1,1],[-.07,2,1],[.42,2,1],[.42,3,1]];
    const y=(i,k)=>k===0?w[i*6+4]-.7:k===1?w[i*6+5]-.02:k===2?w[i*6+5]+.12:w[i*6+5]-.6;
    for(let j=0;j+1<F.length;j++){const a=F[j],b=F[j+1];s=0;for(let i=0;i<n;i++){if(i)s+=Math.hypot(w[i*6]-w[i*6-6],w[i*6+1]-w[i*6-5]);const A=at(i,a[0],y(i,a[1])),B=at(i,b[0],y(i,b[1])),k=p.length/3;p.push(...A,...B);const N=j===0||j===2?[-w[i*6+2],0,-w[i*6+3]]:j===1?[0,-1,0]:j===3?[0,1,0]:[w[i*6+2],0,w[i*6+3]];nm.push(...N,...N);for(const q of[A,B])u.push(s,b[2]?9999:q[1]-900);
        if(i){const e=[0,1,2].map(q=>p[(k-2)*3+q]-p[k*3+q]),h=[0,1,2].map(q=>B[q]-A[q]),up=(h[1]*e[2]-h[2]*e[1])*N[0]+(h[2]*e[0]-h[0]*e[2])*N[1]+(h[0]*e[1]-h[1]*e[0])*N[2]>0;up?ix.push(k,k+1,k-2,k-2,k+1,k-1):ix.push(k,k-2,k+1,k-2,k-1,k+1)}}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nm,3));g.setAttribute('aU',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);add(g,mat,1500,1).name='wall'}}
/** the green island of the roundabout at the Terminal */
function roundabout(A,put0){const x=-2512.4,z=1995.8,e=3,[Y0,Ya,Yb]=W.town.plane,y=Y0,put=(k,g)=>{const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+Ya*(p.getX(i)-x)+Yb*(p.getZ(i)-z));put0(k,g)}; // it lies in the plane of the ring

  put('prop',tint(new THREE.CylinderGeometry(5.1,5.2,.30,48).translate(x,y-.03,z),0x8f8c84));put('prop',tint(new THREE.CylinderGeometry(e,e+.12,.55,40).translate(x,y+.06,z),KERB));put('prop',tint(new THREE.SphereGeometry(e-.2,32,8,0,6.283,0,1.571).scale(1,.12,1).translate(x,y+.31,z),0x58813a));
  const f=mulberry(5);for(let i=0;i<260;i++){const a=f()*6.283,d=Math.sqrt(f())*(e-.5);put('prop',tint(new THREE.OctahedronGeometry(.05+f()*.07,0).scale(1,.7,1).translate(x+Math.cos(a)*d,y+.42+(1-d*d/e/e)*(e*.10),z+Math.sin(a)*d),[0x3f7a30,0xd42b2b,0xf0ece2,0xe8c02c,0x4e8a3a][f()*5|0]))}W.island=[x,z,5];
  // where a street comes in: a narrow island between its two lanes
  for(const r of A){if(r.ring||r.c>10)continue;for(const s of[1,-1]){const i0=s>0?0:r.n-1,p0=r.at(i0);if(Math.hypot(p0.x-x,p0.z-z)>9.5)continue;const u=r.len/(r.n-1),S=[],o=new V3();for(let d=0;d<30;d+=.5){r.at(i0+s*d/u,0,0,o);const R=Math.hypot(o.x-x,o.z-z);if(R>11.6&&R<18.2)S.push(d)}
    const P=[],I=[],n=S.length-1;if(n<4)continue;S.forEach((d,k)=>{const w=.12+.42*Math.sin(Math.PI*Math.min(1,.12+k/n*.88))**.7*(1-k/n*.55);for(const[e,h]of[[-w,-.05],[-w,.12],[w,.12],[w,-.05]]){r.at(i0+s*d/u,e,0,o);P.push(o.x,height(o.x,o.z)+h,o.z)}if(k)for(let q=0;q<3;q++){const a=(k-1)*4+q;s>0?I.push(a,a+4,a+1,a+1,a+4,a+5):I.push(a,a+1,a+4,a+1,a+5,a+4)}});I.push(...(s>0?[0,1,2,0,2,3]:[0,2,1,0,3,2]));
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();if(g.attributes.normal.getY(5)<0){for(let q=0;q<I.length;q+=3)[I[q+1],I[q+2]]=[I[q+2],I[q+1]];g.setIndex(I);g.computeVertexNormals()}put0('prop',tint(facet(g),0xa9a69d));
    r.at(i0+s*S[n>>1]/u,0,0,o);const y0=height(o.x,o.z);put0('rail',plain(bar(v3(o.x,y0+.1,o.z),v3(o.x,y0+.95,o.z),.045,0xe9e8e4,8)));put0('rail',tint(new THREE.CylinderGeometry(.27,.27,.03,20).rotateX(Math.PI/2).rotateY(r.yaw(i0)).translate(o.x,y0+1.05,o.z),0x1b4fa0))}}}
/** where a street crosses a track on the level: a deck of the street's own width and course, flush with the rails, over every track there is. Before the bridges are looked for */
function crossings(D,A,rail){const out=[],lines=[{n:2722,x:rail.L.x,z:rail.L.z,at:(i,d,h,o)=>rail.at(i,d,h-TOP,o)},new Way(D.wab)];
  for(const[k,t,m,c]of D.level){const r=A[k],T=lines[t],w=r.w/2+.02,o=new V3(),q=new V3(),E=t?2.6:3.35;
    const place=p=>{let b=1e9,i=c;for(let j=Math.max(0,c-45);j<Math.min(T.n-1,c+45);j++){const e=(T.x[j]-p.x)**2+(T.z[j]-p.z)**2;if(e<b){b=e;i=j}}const j=Math.max(0,Math.min(T.n-2,i)),dx=T.x[j+1]-T.x[j],dz=T.z[j+1]-T.z[j],l=dx*dx+dz*dz,f=((p.x-T.x[j])*dx+(p.z-T.z[j])*dz)/l,s=j+f;T.at(s,0,TOP-.022,q);return{s,y:q.y,d:((p.z-T.z[j])*dx-(p.x-T.x[j])*dz)/Math.sqrt(l)}},
      off=s=>t?[0]:[0,...LOOPS.filter(l=>s>l[0]&&s<l[1]).map(l=>side(l,s))],out_=p=>{const e=place(p);return Math.min(...off(e.s).map(v=>Math.abs(e.d-v)))-E};
    const J=[];for(let j=0;j<=8;j++)J.push(-w+2*w*j/8);const ends=J.map(d=>[1,-1].map(g=>{let i=m,last=m;for(;i>=0&&i<=r.n-1;i+=g*.05){r.at(i,d,0,o);if(out_(o)<.5)last=i;else if(Math.abs(i-last)*4>7)break}return Math.max(0,Math.min(r.n-1,last))}));
    r.deck=[Math.min(...ends.map(e=>e[1]))-2.5,Math.max(...ends.map(e=>e[0]))+2.5];
    r.mid=r.at(m);
    const N=Math.ceil((r.deck[1]-r.deck[0])*4/.7),P=[],I=[],M=J.length,put=(p,dy=0)=>P.push(p.x,p.y+dy,p.z);
    for(let a=0;a<=N;a++)J.forEach((d,j)=>{r.at(ends[j][1]+(ends[j][0]-ends[j][1])*a/N,d,0,o);const e=place(o),f=Math.max(0,Math.min(1,out_(o)/.45)),g=height(o.x,o.z)+.012;o.y=f>=1||a===0||a===N?Math.min(g,e.y+.1):e.y;put(o)});
    for(let a=0;a<N;a++)for(let j=0;j<M-1;j++){const b=a*M+j;I.push(b,b+1,b+M,b+1,b+M+1,b+M)}
    for(const j of[0,M-1]){const b0=P.length/3;for(let a=0;a<=N;a++){const v=(a*M+j)*3;P.push(P[v],P[v+1],P[v+2],P[v],P[v+1]-.55,P[v+2])}for(let a=0;a<N;a++){const b=b0+a*2;j?I.push(b,b+1,b+2,b+1,b+3,b+2):I.push(b,b+2,b+1,b+1,b+2,b+3)}}
    let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();if(g.attributes.normal.getY(M*2+4)<0){for(let v=0;v<I.length;v+=3)[I[v+1],I[v+2]]=[I[v+2],I[v+1]];g.setIndex(I);g.computeVertexNormals()}out.push(['road',tint(g,0x5b5e62)]);
    // the head of each rail, and the groove beside it for the wheels
    const X=t?.4:.535;for(const v of t?[0]:[0,1])for(const[x,e_,h_,col]of[[-X+.075,.04,-.017,0x1d1c1b],[X-.075,.04,-.017,0x1d1c1b],[-X,.032,.005,0xa9a9a6],[X,.032,.005,0xa9a9a6]]){const p=[],ix=[];let run=0;for(let s=c-32;s<=c+32;s+=.5){const O=off(s);if(v&&O.length<2){run=0;continue}const c0=(O[v]??0)+x;T.at(s,c0,TOP+h_,q);let ok=false;for(let i=Math.max(0,r.deck[0]);i<=Math.min(r.n-1,r.deck[1]);i+=.1){r.at(i,0,0,o);const dx=q.x-o.x,dz=q.z-o.z,u=Math.min(r.n-1,Math.round(i));if(Math.abs(dx*r.tx[u]+dz*r.tz[u])<.25&&Math.abs(-dx*r.tz[u]+dz*r.tx[u])<w-.05){ok=true;break}}if(!ok){run=0;continue}for(const e of[-e_,e_]){T.at(s,c0+e,TOP+h_,q);p.push(q.x,q.y,q.z)}if(run++){const b=p.length/3;ix.push(b-4,b-2,b-3,b-3,b-2,b-1)}}
      if(ix.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();if(g.attributes.normal.getY(0)<0){for(let v=0;v<ix.length;v+=3)[ix[v+1],ix[v+2]]=[ix[v+2],ix[v+1]];g.setIndex(ix);g.computeVertexNormals()}out.push(['road',tint(g,col)])}}}
  return out}
/** the deck that carries the two tracks over Spillstattstrasse, its abutments, wing walls and railings */
function underpass(R,add,P,band){const g=[],Y=R.at(2576).y-TOP,yaw=R.yaw(2576),B=(s,d,y,w,h,l,c)=>{const p=R.at(s,d);g.push(tint(new THREE.BoxGeometry(w,h,l).rotateY(R.yaw(s)).translate(p.x,y,p.z),c))};
  for(let s=2561;s<2592;s+=3)B(s+1.5,-2,Y-.62,9.9,1.1,3.12,0x9b988f);for(let s=2561;s<2592;s+=3)B(s+1.5,-2,Y-.045,9.0,.06,3.12,0x8a857b);
  for(const d of[-6.75,2.75]){for(let s=2562;s<=2591;s+=1.5){const p=R.at(s,d);g.push(bar(v3(p.x,Y,p.z),v3(p.x,Y+1.15,p.z),.026,0x3c4245,5))}for(let s=2562;s<2591;s+=1.5)for(const h of[.62,1.15]){const a=R.at(s,d),b=R.at(s+1.5,d);g.push(bar(v3(a.x,Y+h,a.z),v3(b.x,Y+h,b.z),.022,0x3c4245,5))}}
  add(merge(g.map(plain)),P,900,1)}
const xz=p=>[p.x,p.z];
/** the Wengernalpbahn: 80 cm gauge with a rack in the middle, from its platform over the main road and down to Grund */
function rack(scene,add,D,P){const T=new Way(D.wab),steel=lam({color:0x6d5547},{key:'env'}),shine=lam({color:0xb9b9b6},{key:'env'}),wood=lam({color:0x55473e},{key:'env'}),stone=paint();
  const strip=(a,b,pr)=>{const p=[],c=[],ix=[],m=pr.length,C=new THREE.Color(),o=new V3();let k=0;for(let i=a;i<=b+1e-6;i+=1,k++)pr.forEach(([d,h,col=0x77726b],j)=>{T.at(i,d,h,o);p.push(o.x,o.y,o.z);C.setHex(col);c.push(C.r,C.g,C.b);if(k&&j){const e=k*m+j;ix.push(e-m-1,e-m,e-1,e-1,e-m,e)}});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();return g};
  const gravel=lam({vertexColors:true},{key:'wabbed',fc:'{vec2 p=vW.xz;float D=distance(vW,cameraPosition);diffuseColor.rgb*=.72+.55*mix(.5,texture2D(uNoise,p/.61).r,smoothstep(70.,10.,D))+.15*(texture2D(uNoise,p/7.).g-.5);}'}),sl=new THREE.BoxGeometry(1.5,.13,.22),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),one=v3(1,1,1),E=new THREE.Euler();
  for(let a=0;a<T.n-1;a+=24){const b=Math.min(T.n-1,a+24);add(strip(a,b,[[-2.1,-.75],[-1.45,-.02],[-.55,.08,0x6a625a],[.55,.08,0x6a625a],[1.45,-.02],[2.1,-.75]]),gravel,800);
    for(const x of[-.4,.4]){add(strip(a,b,[[x-.05,.06],[x-.028,.14],[x-.032,TOP],[x+.032,TOP],[x+.028,.14],[x+.05,.06]].map(q=>[...q,0xffffff])),steel,360);add(strip(a,b,[[x-.028,TOP+.003],[x+.028,TOP+.003]]),shine,600)}
    add(strip(a,b,[[-.05,.10],[-.05,.31],[-.025,.31],[-.025,.2],[.025,.2],[.025,.31],[.05,.31],[.05,.10]]),steel,220);
    const L=[];for(let s=T.s[a];s<T.s[b];s+=.75){const i=T.idx(s),j=Math.min(T.n-2,i|0),q=T.at(i,0,.05);L.push(M.clone().compose(q,Q.setFromEuler(E.set(-Math.atan2(T.y[j+1]-T.y[j],T.s[j+1]-T.s[j]),T.yaw(i),0,'YXZ')),one))}const im=new THREE.InstancedMesh(sl,wood,L.length);L.forEach((q,i)=>im.setMatrixAt(i,q));im.receiveShadow=true;im.computeBoundingSphere();im.userData.range=260;cull.push(im);scene.add(im)}
  // the bridge over the main road: a steel trough on concrete abutments
  const g=[];for(const[ba,bb]of D.bridge){for(let i=ba-1;i<bb+1;i++){const p=T.at(i+.5),l=T.s[i+1]-T.s[i]+.08,x=-Math.atan2(T.y[i+1]-T.y[i],l),y=T.yaw(i);g.push(tint(new THREE.BoxGeometry(4.0,.42,l).rotateX(x).rotateY(y).translate(p.x,p.y-.36,p.z),0x7d8a86));for(const k of[-1,1]){const q=T.at(i+.5,k*2.0);g.push(tint(new THREE.BoxGeometry(.16,1.05,l).rotateX(x).rotateY(y).translate(q.x,q.y+.05,q.z),0x5f7a70));const a=T.at(i,k*2.0),b=T.at(i+1,k*2.0);g.push(bar(v3(a.x,a.y+1.25,a.z),v3(b.x,b.y+1.25,b.z),.03,0x3c4245,5),bar(v3(a.x,a.y,a.z),v3(a.x,a.y+1.25,a.z),.03,0x3c4245,5))}}
  for(const i of[ba-.6,bb+.6]){const p=T.at(i),y=Math.min(height(p.x,p.z),p.y-2);g.push(tint(new THREE.BoxGeometry(4.6,p.y-y+1,1.1).rotateY(T.yaw(i)).translate(p.x,(p.y+y-1)/2-.35,p.z),CONC))}}
  add(merge(g.map(plain)),P,900,1);
  // masts and wire
  const h=[];for(let s=14;s<T.len-4;s+=32){const i=T.idx(s),p=T.at(i,-2.2,-.6),q=T.at(i,-2.2,5.9),r=T.at(i,0,4.6);h.push(bar(p,q,.10,0x9da4a2,7),bar(T.at(i,-2.2,5.5),T.at(i,.3,5.5),.035,0x9da4a2,5),bar(T.at(i,0,5.5),r,.012,0x333333,4));if(s+32<T.len-4)h.push(bar(r,T.at(T.idx(s+32),0,4.6),.010,0x2a2320,3))}add(merge(h.map(plain)),P,560,1);W.wab=T}
/** the bus station: shelters round the pointed island, yellow bays, lamps, and the timetable posts */
const top=(x,z)=>Math.max(ground(x,z),height(x,z));
function busStation(put){const c=px(1276,995),mark=(x,z,w,l,a,col)=>{const y=top(x,z)+.055;put('mark',tint(new THREE.PlaneGeometry(w,l).rotateX(-Math.PI/2).rotateY(a).translate(x,y,z),col))};
  const L=[];for(let i=0;i<=22;i++){const t=i/22*2-1;L.push([c[0]+7*Math.cos(Math.asin(t))*1,c[1]+t*20])}
  // island: a raised, pointed strip with a kerb; bays drawn as teeth on both sides
  const S=new THREE.Shape();S.moveTo(0,-19);S.quadraticCurveTo(4.2,-8,4.0,0);S.quadraticCurveTo(4.0,9,0,19);S.quadraticCurveTo(-4.0,9,-4.0,0);S.quadraticCurveTo(-4.2,-8,0,-19);const y=Math.max(...[-15,0,15].flatMap(z=>[-3,0,3].map(x=>top(c[0]+x,c[1]+z)))),lo=Math.min(...[-15,0,15].flatMap(z=>[-3,0,3].map(x=>top(c[0]+x,c[1]+z))));
  put('prop',tint(new THREE.ExtrudeGeometry(S,{depth:.14+y-lo+.3,bevelEnabled:false}).rotateX(Math.PI/2).translate(c[0],y+.14,c[1]),0x9a9b9b));
  for(let i=0;i<8;i++)for(const k of[-1,1]){const z=-14.5+i*4.1,w=4.6*Math.sqrt(Math.max(.05,1-(z/21)**2))+1.1;mark(c[0]+k*w,c[1]+z,.13,3.3,k*.5,0xd9b92c);mark(c[0]+k*w,c[1]+z+1.7,.13,2.0,-k*1.1,0xd9b92c)}
  const T=(x,z,w,h,d,Y,col,a=0)=>put('prop',tint(new THREE.BoxGeometry(w,h,d).rotateY(a).translate(c[0]+x,y+.14+Y,c[1]+z),col));
  for(const z of[-8,8]){for(const dz of[-4.2,-1.4,1.4,4.2])T(0,z+dz,.14,2.5,.14,1.25,0x3b4144);T(0,z,3.9,.14,10.4,2.58,0xd9dbd8);T(0,z,4.0,.20,10.5,2.50,0x44494c);T(0,z,.06,1.3,8.2,1.2,0x9fc0c4);for(const dz of[-2.6,2.6])for(const k of[-1,1])T(k*.45,z+dz,.42,.07,2.0,.5,0x8a5c36);T(0,z,.5,.42,5.6,.24,0x5a5f62)}
  for(const z of[-13.6,0,13.6]){T(0,z,.12,6.2,.12,3.1,0x6e7679);T(0,z,2.2,.10,.22,6.2,0x6e7679)}for(const[x,z]of[[-1.6,-1.3],[1.6,1.3]]){T(x,z,.10,2.4,.10,1.2,0x51585b);T(x,z,.75,.9,.08,1.9,0xe8b81c)}}

/** three buses wait at the island of the bus station */
export function busBays(cars){const c=px(1276,995);for(const[x,z,a,col]of[[6.6,-7,.12,0xf2c314],[6.4,8,-.10,0xf2c314],[-6.6,3,Math.PI+.02,0xf3f4f3]])cars.park('bus',c[0]+x,top(c[0]+x,c[1]+z)+.05,c[1]+z,a,col)}
/** the cars the aerial photo shows on the car parks and in front of the houses, each where it stood, in its own colour */
export function carParks(cars){const T=['kiri','ace','sigil','wagon','kiri','sigil','wagon','van'];W.valley.cars.forEach(([x,z,a,c],i)=>{if(W.clear?.(x,z))return;const s=Math.sin(a)*1.4,o=Math.cos(a)*1.4,f=height(x+s,z+o),b=height(x-s,z-o),l=height(x+o*.5,z-s*.5),r=height(x-o*.5,z+s*.5),pale=(c>>16&255)+(c>>8&255)+(c&255)>560;if(Math.abs(f-b)>.8||Math.abs(l-r)>.5)return;cars.park(T[(i*7+(i>>3))%(pale?8:7)],x,(f+b)/2+.01,z,a,c,-Math.atan2(f-b,2.8),Math.atan2(l-r,1.4))})}
