// The streets of Grindelwald beside the railway, from Schwendi to the main street: carriageways, pavements, markings, bridges, the bus station and the rack railway to Grund.
// Lines: swissTLM3D, heights: swissALTI3D 0.5 m (tools/town.py). Everything is laid in pieces of about 200 m that are switched off far away.
import * as THREE from 'three';
import {W,V3,height,ground,railAt,lam,underY,UNDER,built,mulberry} from './world.js';
import {merge,cull} from './veg.js';
import {box,bar,v3,paint,tint} from './build.js';
import {TOP} from './rail.js';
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
  /** a band along a road between points a and b; prof: [metres to the right, height, colour] */
  const band=(r,a,b,prof,step=1)=>{const p=[],c=[],ix=[],C=new THREE.Color(),o=new V3(),m=prof.length,L=[];for(let i=a;i<b-1e-3;i+=step)L.push(i);L.push(b);L.forEach((i,k)=>{prof.forEach(([d,h,col],j)=>{const D=typeof d==='function'?d(i):d;r.at(i,D,typeof h==='function'?h(i,D):h,o);p.push(o.x,o.y,o.z);C.setHex(col);c.push(C.r,C.g,C.b);if(k&&j){const e=k*m+j;ix.push(e-m-1,e-m,e-1,e-1,e-m,e)}})});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();return g};
  const pieces=(r,f)=>{for(let a=0;a<r.n-1;a+=40)f(a,Math.min(r.n-1,a+40))};
  // ---------- asphalt
  const deep=(r,k)=>(i,d)=>{const o=r.at(i,d),e=railAt(o.x,o.z);if(e&&Math.abs(e[1])<8.5&&e[0]>1490&&e[0]<1580&&o.y-height(o.x,o.z)>2)return-.4*k; /* on the bridge at the Terminal nothing hangs down into the cutting */return Math.min(-.12,height(o.x,o.z)-o.y-.35)*k};
  for(const r of A){const w=r.w/2,lo=r.c<10?.0:r.c<11?-.004:r.c<12?-.010:-.016,t=r.c<12?0x63666a:0x75756f;pieces(r,(a,b)=>put('road',band(r,a,b,[[-w-.35,deep(r,1),0x6b675e],[-w-.02,lo-.03,0x7b786f],[-w,lo,t],[0,lo+(r.ring?0:.035),t],[w,lo,t],[w+.02,lo-.03,0x7b786f],[w+.35,deep(r,1),0x6b675e]])))}
  // how near is the next other road? used to leave pavements and lines open at junctions
  const cell=new Map(),key=(x,z)=>Math.floor(x/12)*4096+Math.floor(z/12);for(const r of A)for(let i=0;i<r.n-1;i+=.5){const p=r.at(i),k=key(p.x,p.z);(cell.get(k)||cell.set(k,[]).get(k)).push([p.x,p.z,r,i])}
  const other=(r,x,z,e)=>{for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const[X,Z,q]of cell.get(key(x+a*12,z+b*12))||[])if(q!==r&&Math.hypot(X-x,Z-z)<q.w/2+e)return q;return null};
  const mainly=r=>r.c===9||r.c===10&&r.x[0]>-2000;
  // ---------- pavements with a kerb, where people live; none where something is in the way
  const free=(r,s)=>i=>{const p=r.at(i,s*(r.w/2+1)),q=r.at(i,s*(r.w/2+1.9)),e=railAt(p.x,p.z);return !other(r,p.x,p.z,1.3)&&!built(q.x,q.z)&&!built(p.x,p.z)&&!(e&&Math.abs(e[1])<4.4&&e[0]<2740)&&!inside(p.x,p.z)};
  const runs=(r,ok,min=3)=>{const o=[];let a=null;for(let i=0;i<=r.n-1;i+=.5){const k=ok(i);if(k&&a===null)a=i;if((!k||i>r.n-1.4)&&a!==null){if(i-a>min)o.push([a,k?r.n-1:i-.5]);a=null}}return o};
  for(const r of A){if(!mainly(r)||r.ring)continue;const home=r.x[r.n>>1]>-2340;for(const s of home?[1,-1]:[r.z[0]<2000?-1:1])for(const[a,b]of runs(r,free(r,s))){const w=r.w/2,k=s;for(let q=a;q<b;q+=40){const e=Math.min(b,q+40),f=[[k*(w-.02),-.05,KERB],[k*w,.10,KERB],[k*(w+.16),.11,KERB],[k*(w+.165),.11,WALK],[k*(w+1.65),.10,WALK],[k*(w+1.75),deep(r,1),CONC]];put('walk',band(r,q,e,s>0?f:f.reverse(),.5))}}}
  // ---------- lines: Swiss guide lines (3 m long, 6 m apart) in the middle of the main road, a yellow crossing where the photo shows one
  const mark=(r,i0,i1,d0,d1,c)=>put('mark',band(r,i0,i1,[[d0,.05,c],[d1,.05,c]],.5)),zeb=[];
  for(const[k,s]of D.cross){const r=A[k],i=r.idx(s),w=r.w/2-.15,n=Math.floor(w*2/1);zeb.push([r,i]);const di=1.75/(r.len/(r.n-1));for(let j=0;j<n;j++){const d=-w+j*(2*w/n)+.12;mark(r,Math.max(0,i-di),Math.min(r.n-1,i+di),d,d+.52,0xd9b92c)}}
  for(const r of A){if(!mainly(r)||r.ring||r.c!==9)continue;const u=r.len/(r.n-1);for(let s=4;s<r.len-6;s+=9){const i=s/u,p=r.at(i+.4),t=zeb.find(q=>q[0]===r&&Math.abs(q[1]-i)*u<7);if(!t&&!other(r,p.x,p.z,3.2))mark(r,i,i+3/u,-.06,.06,0xe9e8e2)}
    if(r.x[r.n>>1]<-2560)for(const k of[-1,1])for(const[a,b]of runs(r,i=>{const p=r.at(i,k*r.w/2);return!other(r,p.x,p.z,.6)}))for(let q=a;q<b;q+=40){const d=k*(r.w/2-.24);mark(r,q,Math.min(b,q+40),Math.min(d,d+.12*k),Math.max(d,d+.12*k),0xe3e2dc)}}
  // ---------- squares: asphalt laid exactly on the ground's own triangles (2.5 m)
  for(const[poly,c]of AREAS.slice(0,3))put('road',drape(poly,c));
  roundabout(A,put,band);underpass(rail,add,P,band);rack(scene,add,D,P);busStation(put);
  // ---------- hand rails where the road runs along a drop
  for(const r of A){if(!mainly(r)||r.ring)continue;for(const s of[1,-1])for(const[a,b]of runs(r,i=>{const p=r.at(i,s*(r.w/2+2.1)),q=r.at(i,s*(r.w/2+4.6)),e=railAt(q.x,q.z);return p.y-height(q.x,q.z)>1.5&&!other(r,p.x,p.z,2)&&!built(p.x,p.z)&&!(e&&Math.abs(e[1])<3)&&!(underY(p.x,p.z)?.[1]<6)},4)){const u=.5,g=[];for(let i=a;i<b;i+=u){const p=r.at(i,s*(r.w/2+1.82)),q=r.at(Math.min(b,i+u),s*(r.w/2+1.82));g.push(bar(v3(p.x,p.y-.3,p.z),v3(p.x,p.y+1.0,p.z),.028,0x8a9194,5));for(const h of[.52,1.0])g.push(bar(v3(p.x,p.y+h,p.z),v3(q.x,q.y+h,q.z),.024,0x8a9194,5))}if(g.length)put('rail',merge(g.map(plain)))}}
  const asphalt=lam({vertexColors:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2},{key:'asphalt',fc:`{vec2 p=vW.xz;float D=distance(vW,cameraPosition);vec4 a=texture2D(uNoise,p/41.),b=texture2D(uNoise,p/5.3),c=texture2D(uNoise,p/.83);float n=smoothstep(60.,8.,D);diffuseColor.rgb*=.86+.26*a.r+.10*(b.g-.5)+(c.r-.5)*.34*n;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.80,smoothstep(.62,.66,b.r)*.35*smoothstep(160.,40.,D));}`}),
    line=lam({vertexColors:true,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6},{key:'roadline',fc:'{float w=texture2D(uNoise,vW.xz/.9).g;diffuseColor.rgb*=.72+.42*w;}'}),M={road:[asphalt,1500,0],walk:[P,620,0],mark:[line,420,0],rail:[P,420,1],prop:[P,620,1],roof:[P,900,1]};
  for(const v of tile.values()){const[k,...g]=v,[m,range,cast]=M[k];add(merge(g.map(plain)),m,range,cast)}
  return A}
export const plain=g=>{const q=g.index?g:g;for(const k in q.attributes)if(!['position','normal','color'].includes(k))q.deleteAttribute(k);if(!q.index){const n=q.attributes.position.count,I=new Uint32Array(n);for(let i=0;i<n;i++)I[i]=i;q.setIndex(new THREE.BufferAttribute(I,1))}return q};
// measured on the aerial photo (game x,z): the bus station, the forecourt between station building and street, the round square of the sports centre
const px=(x,y)=>[-1800+x/3,1850+y/3];
export const AREAS=[[[[1192,905],[1240,893],[1300,893],[1352,925],[1352,985],[1366,1060],[1378,1130],[1352,1190],[1300,1192],[1245,1130],[1200,1050],[1186,965]].map(q=>px(...q)),0x66686b],
  [[[1086,838],[1180,852],[1196,892],[1130,915],[1096,930],[1040,948],[1046,905],[1094,902]].map(q=>px(...q)),0x77797b],
  [[[1420,915],[1478,905],[1548,938],[1624,1012],[1630,1060],[1540,1056],[1490,1030],[1450,975]].map(q=>px(...q)),0xa79f90],
  // the Terminal: the yard west of the halls, and the strip between the big hall and the car park
  [[[-2668,2092],[-2606,2098],[-2602,2130],[-2584,2130],[-2566,2150],[-2590,2142],[-2616,2132],[-2650,2118]],0x74777a],[[[-2477,2124],[-2452,2144],[-2478,2195],[-2493,2187],[-2472,2147],[-2484,2138]],0x74777a]];
export const inside=(x,z)=>AREAS.some(([P])=>{let k=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[a,b]=P[i],[c,d]=P[j];if(b>z!==d>z&&x<(c-a)*(z-b)/(d-b)+a)k=!k}return k});
/** a polygon cut along the triangles of the ground, so that it lies on them without a gap */
export function drape(P,col){const p=[],C=new THREE.Color(col),c=[],S=2.5,cut=(Q,a,b,k)=>{const o=[];for(let i=0;i<Q.length;i++){const u=Q[i],v=Q[(i+1)%Q.length],e=a*u[0]+b*u[1]-k,f=a*v[0]+b*v[1]-k;if(e<=0)o.push(u);if(e<0!==f<0&&e!==f){const t=e/(e-f);o.push([u[0]+(v[0]-u[0])*t,u[1]+(v[1]-u[1])*t])}}return o};
  const X=P.map(q=>q[0]),Z=P.map(q=>q[1]),tri=THREE.ShapeUtils.triangulateShape(P.map(q=>new THREE.Vector2(...q)),[]);
  for(let z=Math.floor(Math.min(...Z)/S)*S;z<Math.max(...Z);z+=S)for(let x=Math.floor(Math.min(...X)/S)*S;x<Math.max(...X);x+=S)for(const t of tri){let Q=[[x,z],[x+S,z],[x+S,z+S],[x,z+S]];const T=t.map(i=>P[i]),s=Math.sign((T[1][0]-T[0][0])*(T[2][1]-T[0][1])-(T[1][1]-T[0][1])*(T[2][0]-T[0][0]));
    for(let i=0;i<3&&Q.length;i++){const a=T[i],b=T[(i+1)%3],nx=(b[1]-a[1])*s,nz=-(b[0]-a[0])*s;Q=cut(Q,nx,nz,nx*a[0]+nz*a[1])}if(Q.length<3)continue;
    const odd=(Math.round((x+2000)/S)+Math.round((z+3000)/S))&1;for(const H of odd?[cut(Q,1,1,x+z+S),cut(Q,-1,-1,-(x+z+S))]:[cut(Q,1,-1,x-z),cut(Q,-1,1,z-x)])for(let i=1;i+1<H.length;i++)for(const q of[H[0],H[i+1],H[i]]){p.push(q[0],Math.max(ground(...q),height(...q))+.035,q[1]);c.push(C.r,C.g,C.b)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.computeVertexNormals();const n=g.attributes.normal;for(let i=0;i<n.count;i++)if(n.getY(i)<0)n.setXYZ(i,-n.getX(i),-n.getY(i),-n.getZ(i));return g}
/** the green island of the roundabout at the Terminal */
function roundabout(A,put){const R=A.filter(r=>r.ring);if(!R.length)return;let x=0,z=0,y=0,n=0;for(const r of R)for(let i=0;i<r.n-1;i++){x+=r.x[i];z+=r.z[i];y=Math.max(y,r.y[i]);n++}x/=n;z/=n;let q=1e9;for(const r of R)for(let i=0;i<r.n;i++)q=Math.min(q,Math.hypot(r.x[i]-x,r.z[i]-z)-r.w/2);const e=Math.max(2.2,q);
  put('prop',tint(new THREE.CylinderGeometry(e,e+.12,.55,40).translate(x,y-.10,z),KERB));put('prop',tint(new THREE.SphereGeometry(e-.3,32,8,0,6.283,0,1.571).scale(1,.12,1).translate(x,y+.17,z),0x58813a));
  const f=mulberry(5);for(let i=0;i<300;i++){const a=f()*6.283,d=Math.sqrt(f())*(e-.8);put('prop',tint(new THREE.OctahedronGeometry(.05+f()*.07,0).scale(1,.7,1).translate(x+Math.cos(a)*d,y+.30+(1-d*d/e/e)*(e*.10),z+Math.sin(a)*d),[0x3f7a30,0xd42b2b,0xf0ece2,0xe8c02c,0x4e8a3a][f()*5|0]))}W.island=[x,z,e]}
/** the deck that carries the two tracks over Spillstattstrasse, its abutments, wing walls and railings */
function underpass(R,add,P,band){const g=[],Y=R.at(2576).y-TOP,yaw=R.yaw(2576),B=(s,d,y,w,h,l,c)=>{const p=R.at(s,d);g.push(tint(new THREE.BoxGeometry(w,h,l).rotateY(R.yaw(s)).translate(p.x,y,p.z),c))};
  for(let s=2561;s<2592;s+=3)B(s+1.5,-2,Y-.62,9.9,1.1,3.12,0x9b988f);for(let s=2561;s<2592;s+=3)B(s+1.5,-2,Y-.045,9.0,.06,3.12,0x8a857b);
  // walls along the road: under the deck up to its underside, beyond it as high as the ground behind
  const U=new Way(UNDER.flat()),n=Math.floor(U.len),mid=a=>a.map((v,i)=>{let q=0,w=0;for(let k=-3;k<4;k++)if(a[i+k]!==undefined){q+=a[i+k]*(4-Math.abs(k));w+=4-Math.abs(k)}return q/w});
  for(const k of[1,-1]){const top=[],out=[],cov=[];for(let s=0;s<=n;s++){const i=U.idx(s),p=U.at(i,k*4.35),e=railAt(p.x,p.z),f=o=>height(...xz(U.at(i,k*o)));cov.push(!!e&&e[1]>-6.9&&e[1]<2.9);out.push(f(8));top.push(Math.min(Y,Math.max(p.y+.12,Math.max(f(6.4),f(7.4))+.25)))}
    const T=mid(top),O=mid(out),h=v=>(i,d)=>v[Math.max(0,Math.min(n,Math.round(U.s[Math.floor(i)]+(U.s[Math.min(U.n-1,Math.floor(i)+1)]-U.s[Math.floor(i)])*(i%1))))]-U.at(i).y,H=h(T);
    for(let s=0;s<n;s++){const a=U.idx(s),b=U.idx(s+1),c=cov[s]&&cov[s+1],y=c?i=>Y-1.05-U.at(i).y:H,f=[[k*4.15,-.6,0x99968d],[k*4.15,y,0xaca9a0],[k*4.55,y,0xb5b2a8],[k*4.55,i=>y(i)-.35,CONC]];g.push(plain(band(U,a,b,k>0?f:f.reverse(),1)));
      if(!c){const q=[[k*4.55,i=>H(i)-.06,0x4a6b2e],[k*6.4,i=>H(i)-.12,0x52742f],[k*8.6,i=>Math.min(H(i)-.12,h(O)(i)-.10),0x52742f]];if(T[s]-U.at(a).y>.5){g.push(plain(band(U,a,b,k>0?q:q.reverse(),1)));const A=U.at(a,k*4.35),B=U.at(b,k*4.35);for(const e of[.5,.95])g.push(bar(v3(A.x,T[s]+e,A.z),v3(B.x,T[s+1]+e,B.z),.022,0x3c4245,5));if(!(s&1))g.push(bar(v3(A.x,T[s]-.1,A.z),v3(A.x,T[s]+.97,A.z),.026,0x3c4245,5))}}}}
  for(const d of[-6.75,2.75]){for(let s=2562;s<=2591;s+=1.5){const p=R.at(s,d);g.push(bar(v3(p.x,Y,p.z),v3(p.x,Y+1.15,p.z),.026,0x3c4245,5))}for(let s=2562;s<2591;s+=1.5)for(const h of[.62,1.15]){const a=R.at(s,d),b=R.at(s+1.5,d);g.push(bar(v3(a.x,Y+h,a.z),v3(b.x,Y+h,b.z),.022,0x3c4245,5))}}
  add(merge(g.map(plain)),P,900,1)}
const xz=p=>[p.x,p.z];
/** the Wengernalpbahn: 80 cm gauge with a rack in the middle, from its platform over the main road and down to Grund */
function rack(scene,add,D,P){const T=new Way(D.wab),[ba,bb]=D.bridge,steel=lam({color:0x6d5547},{key:'env'}),shine=lam({color:0xb9b9b6},{key:'env'}),wood=lam({color:0x55473e},{key:'env'}),stone=paint();
  const strip=(a,b,pr)=>{const p=[],c=[],ix=[],m=pr.length,C=new THREE.Color(),o=new V3();let k=0;for(let i=a;i<=b+1e-6;i+=1,k++)pr.forEach(([d,h,col=0x77726b],j)=>{T.at(i,d,h,o);p.push(o.x,o.y,o.z);C.setHex(col);c.push(C.r,C.g,C.b);if(k&&j){const e=k*m+j;ix.push(e-m-1,e-m,e-1,e-1,e-m,e)}});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();return g};
  const gravel=lam({vertexColors:true},{key:'wabbed',fc:'{vec2 p=vW.xz;float D=distance(vW,cameraPosition);diffuseColor.rgb*=.72+.55*mix(.5,texture2D(uNoise,p/.61).r,smoothstep(70.,10.,D))+.15*(texture2D(uNoise,p/7.).g-.5);}'}),sl=new THREE.BoxGeometry(1.5,.13,.22),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),one=v3(1,1,1),E=new THREE.Euler();
  for(let a=0;a<T.n-1;a+=24){const b=Math.min(T.n-1,a+24);add(strip(a,b,[[-2.1,-.75],[-1.45,-.02],[-.55,.08,0x6a625a],[.55,.08,0x6a625a],[1.45,-.02],[2.1,-.75]]),gravel,800);
    for(const x of[-.4,.4]){add(strip(a,b,[[x-.05,.06],[x-.028,.14],[x-.032,TOP],[x+.032,TOP],[x+.028,.14],[x+.05,.06]].map(q=>[...q,0xffffff])),steel,360);add(strip(a,b,[[x-.028,TOP+.003],[x+.028,TOP+.003]]),shine,600)}
    add(strip(a,b,[[-.05,.10],[-.05,.31],[-.025,.31],[-.025,.2],[.025,.2],[.025,.31],[.05,.31],[.05,.10]]),steel,220);
    const L=[];for(let s=T.s[a];s<T.s[b];s+=.75){const i=T.idx(s),j=Math.min(T.n-2,i|0),q=T.at(i,0,.05);L.push(M.clone().compose(q,Q.setFromEuler(E.set(-Math.atan2(T.y[j+1]-T.y[j],T.s[j+1]-T.s[j]),T.yaw(i),0,'YXZ')),one))}const im=new THREE.InstancedMesh(sl,wood,L.length);L.forEach((q,i)=>im.setMatrixAt(i,q));im.receiveShadow=true;im.computeBoundingSphere();im.userData.range=260;cull.push(im);scene.add(im)}
  // the bridge over the main road: a steel trough on concrete abutments
  const g=[];for(let i=ba-1;i<bb+1;i++){const p=T.at(i+.5),l=T.s[i+1]-T.s[i]+.08,x=-Math.atan2(T.y[i+1]-T.y[i],l),y=T.yaw(i);g.push(tint(new THREE.BoxGeometry(4.0,.42,l).rotateX(x).rotateY(y).translate(p.x,p.y-.36,p.z),0x7d8a86));for(const k of[-1,1]){const q=T.at(i+.5,k*2.0);g.push(tint(new THREE.BoxGeometry(.16,1.05,l).rotateX(x).rotateY(y).translate(q.x,q.y+.05,q.z),0x5f7a70));const a=T.at(i,k*2.0),b=T.at(i+1,k*2.0);g.push(bar(v3(a.x,a.y+1.25,a.z),v3(b.x,b.y+1.25,b.z),.03,0x3c4245,5),bar(v3(a.x,a.y,a.z),v3(a.x,a.y+1.25,a.z),.03,0x3c4245,5))}}
  for(const i of[ba-.6,bb+.6]){const p=T.at(i),y=Math.min(height(p.x,p.z),p.y-3);g.push(tint(new THREE.BoxGeometry(4.6,p.y-y+1,1.1).rotateY(T.yaw(i)).translate(p.x,(p.y+y-1)/2-.35,p.z),CONC))}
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
/** nothing grows on the squares */
export function clearSquares(){for(const[P]of AREAS){const X=P.map(q=>q[0]),Z=P.map(q=>q[1]);for(let x=Math.floor(Math.min(...X));x<Math.max(...X);x++)for(let z=Math.floor(Math.min(...Z));z<Math.max(...Z);z++)if(inside(x+.5,z+.5))W.laid.add(x*8192+z)}
  // and no blade of grass on roads and squares either: the ground map says how far the next wall is, and here it says none
  const m=W.maskG;for(const k of W.laid){const x=Math.floor(k/8192),z=k-x*8192,i=Math.round((x+2000.5)/2.5),j=Math.round((z+3000.5)/2.5);if(i<0||j<0||i>1600||j>2400)continue;m[(j*1601+i)*4+1]=0}W.maskT.needsUpdate=true}

