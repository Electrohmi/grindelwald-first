// The last 2.6 km of the Berner Oberland-Bahn, from Schwendi to Grindelwald: the ground beside the track, the track itself, overhead line, bridge and stops.
// The line and the ground are surveyed (swissTLM3D, swissALTI3D 0.5 m, SWISSIMAGE 10 cm; tools/rail.py). s: metres along the line, d: metres to the right of it, seen towards Grindelwald.
import * as THREE from 'three';
import {W,V3,U,height,railAt,lam,tex,MEADOW,mulberry} from './world.js';
import {merge,cull} from './veg.js';
import {box,bar,v3,paint,tint,Track} from './build.js';
export const TOP=.26; // top of the rails above the surveyed track bed
export const STOPS=[{name:'Schwendi b. Grindelwald',ko:'슈벤디',s:206},{name:'Grindelwald Terminal',ko:'그린델발트 터미널',s:1452},{name:'Grindelwald',ko:'그린델발트',s:2718}]; // where the front of the train comes to rest
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
export class Rail{
  constructor(){const L=this.L=W.rail;this.n=L.n;this.end=L.line;this.T=new Track(Array.from(L.x,(x,i)=>v3(x,L.y[i]+TOP,L.z[i])))}
  /** a point s along, d beside, h above the rails */
  at(s,d=0,h=0,o=new V3()){const L=this.L,i=Math.max(0,Math.min(L.n-2,Math.floor(s))),f=Math.max(0,Math.min(1,s-i)),m=(a)=>a[i]+(a[i+1]-a[i])*f;return o.set(m(L.x)+m(L.nx)*d,m(L.y)+TOP+h,m(L.z)+m(L.nz)*d)}
  yaw(s){const L=this.L,i=Math.max(0,Math.min(L.n-2,Math.round(s)));return Math.atan2(L.nz[i],-L.nx[i])} // the way ahead
}
// where a second track runs beside the first: [from, to, offset], and how it swings out
const LOOPS=[[34,262,4.1,26],[2500,2690,-4.25,44]];
export const side=(q,s)=>{const[a,b,o,r]=q;return o*smooth(a,a+r,s)*(b>2600?1:1-smooth(b-r,b,s))};
const RACK=[1330,2560]; // the climb is worked with a rack between the rails
export function railway(scene,Q,T){
  const R=new Rail(),L=R.L,m=L.d.length,add=(g,mat,range,o={})=>{const q=new THREE.Mesh(g,mat);q.castShadow=!!o.cast;q.receiveShadow=true;g.computeBoundingSphere();q.userData.range=range;cull.push(q);scene.add(q);return q};
  // ---------- the ground: a small picture of the whole line first, the sharp ones when somebody comes near
  const PX=100/512,LEN=4096*PX,N=Math.ceil(L.n/LEN),mats=[];R.sharp=false;
  for(let i=0;i<N;i++){const map=new THREE.Texture();mats.push(lam({map},{key:'railground',uniforms:{tGrass:{value:T.grass}},snow:'smoothstep(.40,.70,wn.y+(texture2D(uNoise,vW.xz/37.).g-.5)*.34)*mix(.50,1.,smoothstep(.012,.055,dot(diffuseColor.rgb,vec3(.3,.59,.11))))',
    fp:'uniform sampler2D tGrass;'+MEADOW,fc:`{vec2 p=vW.xz;float D=distance(vW,cameraPosition);vec3 col=diffuseColor.rgb;float lum=dot(col,vec3(.3,.59,.11));col=mix(vec3(lum),col,1.08);
     float green=smoothstep(-.004,.03,col.g-max(col.r*.96,col.b*1.12));col*=mix(1.30,1.22,green);float hl=max(col.r,max(col.g,col.b));col*=min(1.,mix(1.,.36/max(hl,.36),.8));
     vec4 n1=texture2D(uNoise,p/63.);float closeK=smoothstep(420.,60.,D);col*=mix(1.,.80+.40*n1.r,closeK*.8);
     if(green>.02&&D<1200.){float a0=smoothstep(70.,14.,D),a1=smoothstep(420.,120.,D);mat2 gr=mat2(.829,.559,-.559,.829);vec3 g=texture2D(tGrass,p/2.7).rgb,gb=texture2D(tGrass,gr*p/9.3).rgb;float l=1.+(g.b-.5)*1.2*a0+(gb.b-.5)*1.5*a1;
       vec4 z=zones(p,vW.y);vec3 mm=meadow(col/1.28,p,vW.y,z,texture2D(uNoise,p/23.),.5)*1.12;col=mix(col,mm*max(l,.3),green*.62*closeK);}
     else{float a0=smoothstep(40.,4.,D);col*=1.+(texture2D(uNoise,p/1.9).r-.5)*.5*a0;}
     // the river below the line
     float wa=smoothstep(.010,.045,col.b-col.r)*smoothstep(.10,.22,lum)*(1.-green);if(wa>0.){float w=texture2D(uNoise,p/7.+uTime*vec2(-.09,.05)).g+texture2D(uNoise,p/2.9+uTime*vec2(-.16,.07)).r*.6-.8;col*=1.+w*.55*wa*smoothstep(400.,40.,D);}
     diffuseColor.rgb=col;}`}))}
  const uv=(im,x,w)=>{const c=document.createElement('canvas');c.width=512;c.height=64;c.getContext('2d').drawImage(im,x,0,w,64,0,0,512,64);return c};
  const ready=tex('data/rail_lo.webp',1,false).then(t=>{const im=t.image;for(let i=0;i<N;i++){const q=mats[i].map;q.image=uv(im,i*512,512);q.colorSpace=THREE.SRGBColorSpace;q.flipY=false;q.needsUpdate=true}});
  R.near=()=>R.sharp||=(R.sharp=true)&&ready.then(()=>Promise.all(mats.map(async(q,i)=>{const t=await tex(`data/rail${i}.webp`,1,false);t.anisotropy=8;const o=q.map;t.flipped=1;q.map=t;q.userData.hi=1;o.dispose()}))).then(()=>true);
  // the two pictures are read in from files stored top row first (loadImage turns them), the small one from a canvas
  const step=50;for(let a=0;a<L.rows-1;a+=step){const b=Math.min(L.rows-1,a+step),p=[],u=[],ix=[],t=Math.floor(a*2/LEN);let c0=a;
    // a piece never spans two pictures
    const cut=Math.ceil((t+1)*LEN/2);for(const[x,y,i]of b*2>(t+1)*LEN?[[a,cut,t],[cut-1,b,t+1]]:[[a,b,t]]){if(y<=x||i>=N)continue;const P=[],UV=[],I=[];for(let r=x;r<=y;r++)for(let c=0;c<m;c++){const o=(r*m+c)*3;P.push(L.v[o],L.v[o+1],L.v[o+2]);UV.push((r*2-i*LEN)/LEN,1-(L.d[c]+50)/100);if(r>x&&c){const k=(r-x)*m+c;I.push(k-m-1,k-m,k-1,k-1,k-m,k)}}
      // an apron along both edges closes the seam with the coarse terrain
      for(const c of[0,m-1])for(let r=x;r<=y;r++){const o=(r*m+c)*3,k=P.length/3;P.push(L.v[o]+(c?1:-1)*L.nx[Math.min(L.n-1,r*2)]*2.5,L.v[o+1]-3.5,L.v[o+2]+(c?1:-1)*L.nz[Math.min(L.n-1,r*2)]*2.5);UV.push((r*2-i*LEN)/LEN,c?.001:.999);if(r>x){const e=(r-x)*m+c;c?I.push(e-m,k-1,e,e,k-1,k):I.push(k-1,e-m,k,k,e-m,e)}}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(UV,2));g.setIndex(I);g.computeVertexNormals();add(g,mats[i],1e6)}}
  // ---------- track: ballast, sleepers, rails, rack
  const ballast=lam({map:stones()},{key:'ballast',fc:'{float D=distance(vW,cameraPosition);diffuseColor.rgb*=mix(1.,.8+.4*texture2D(uNoise,vW.xz/9.).r,smoothstep(200.,20.,D));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.80,.62,.50),vColor.r);}',vp:'attribute float aR;varying vec3 vColor;',vb:'vColor=vec3(aR);',fp:'varying vec3 vColor;'}),
    steel=lam({color:0x6d5547},{key:'env'}),shine=lam({color:0xb9b9b6},{key:'env'}),wood=lam({color:0x5a4a40},{key:'env'}),sleeper=new THREE.BoxGeometry(1.9,.14,.23);
  const strip=(a,b,prof,off,u)=>{const P=[],UV=[],A=[],I=[],k=prof.length;for(let s=a,r=0;s<=b+.01;s+=2,r++){const o=off(s);prof.forEach(([d,h,v,c],j)=>{const q=R.at(Math.min(s,L.n-1),o+d,h-TOP);P.push(q.x,q.y,q.z);UV.push(v??0,s/2.4);A.push(c??0);if(r&&j){const e=r*k+j;I.push(e-k-1,e-k,e-1,e-1,e-k,e)}})}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(UV,2));g.setAttribute('aR',new THREE.Float32BufferAttribute(A,1));g.setIndex(I);g.computeVertexNormals();return g};
  const BED=[[-2.75,-.55,0,0],[-2.05,-.05,.35,0],[-1.45,.07,.6,.1],[-.75,.06,.9,.7],[0,.05,1.2,.9],[.75,.06,1.5,.7],[1.45,.07,1.8,.1],[2.05,-.05,2.05,0],[2.75,-.55,2.4,0]],RAIL=x=>[[x-.055,.06],[x-.028,.13],[x-.034,TOP],[x+.034,TOP],[x+.028,.13],[x+.055,.06]];
  const main=()=>0,lines=[[0,L.line,main],...LOOPS.map(q=>[q[0],q[1],s=>side(q,s)])],mtx=new THREE.Matrix4(),qt=new THREE.Quaternion(),up=v3(0,1,0),one=v3(1,1,1);
  for(const[a0,b0,off]of lines)for(let a=a0;a<b0;a+=80){const b=Math.min(b0,a+80);
    add(strip(a,b,BED,off),ballast,900);for(const x of[-.535,.535]){add(strip(a,b,RAIL(x),off),steel,420,{cast:0});add(strip(a,b,[[x-.030,TOP+.003],[x+.030,TOP+.003]],off),shine,700)}
    if(off===main&&b>RACK[0]&&a<RACK[1]){const p=Math.max(a,RACK[0]),q=Math.min(b,RACK[1]);add(strip(p,q,[[-.075,.10],[-.075,.25],[-.05,.25],[-.05,.16],[.05,.16],[.05,.25],[.075,.25],[.075,.10]],off),steel,260)}
    const S=[];for(let s=Math.ceil(a/.66)*.66;s<b;s+=.66){const o=off(s),q=R.at(s,o,.035-TOP);S.push(mtx.clone().compose(q,qt.setFromAxisAngle(up,R.yaw(s)),one))}
    const im=new THREE.InstancedMesh(sleeper,wood,S.length);S.forEach((q,i)=>im.setMatrixAt(i,q));im.receiveShadow=true;im.computeBoundingSphere();im.userData.range=300;cull.push(im);scene.add(im);
    if(off===main&&b>RACK[0]&&a<RACK[1]){const t=[];for(let s=Math.max(a,RACK[0]);s<Math.min(b,RACK[1]);s+=.10)t.push(mtx.clone().compose(R.at(s,0,-.045),qt.setFromAxisAngle(up,R.yaw(s)),one));const g=new THREE.InstancedMesh(new THREE.BoxGeometry(.11,.035,.045),steel,t.length);t.forEach((q,i)=>g.setMatrixAt(i,q));g.receiveShadow=true;g.computeBoundingSphere();g.userData.range=60;cull.push(g);scene.add(g)}}
  // ---------- overhead line: masts every 42 m, contact wire 5.3 m above the rails with its carrying wire
  const P=paint(),posts=[],HW=5.30;R.masts=[];const sideOf=s=>s>1318&&s<1575?-1:s>2480&&s<2730?0:1;
  for(let s=6;s<L.line-4;s+=42){if(Math.abs(s-1537)<20)continue;posts.push([s,sideOf(s)])}
  const wire=[];for(let i=0;i<posts.length;i++){const[s,k]=posts[i],zig=(i&1?.2:-.2),g=[],y=R.yaw(s),at=(d,h)=>R.at(s,d,h);
    const D=k||1,dist=k?2.75*D:s>2590?2.35:2.9,a=at(dist,-.9),b=at(dist,7.1);if(!(s>2560&&!k&&0))g.push(bar(a,b,.115,0xaeb4b2,8));R.masts.push([s,dist]);
    const arm=(d,off)=>{const o=Math.sign(d-dist)||-1;g.push(bar(at(dist,5.9),at(d-o*.1,6.35),.028,0x9aa09e,5),bar(at(dist,6.75),at(d-o*.1,6.4),.022,0x9aa09e,5),bar(at(d-o*.1,6.35),at(d,HW+.12),.018,0x9aa09e,5),bar(at(dist,5.35),at(d+zig,HW+.10),.018,0x9aa09e,5),bar(at(dist-Math.sign(dist)*.02,5.9),at(dist+o*.45,6.05),.055,0x7a3a22,6),bar(at(dist-Math.sign(dist)*.02,6.75),at(dist+o*.45,6.66),.055,0x7a3a22,6))};
    arm(0);for(const q of LOOPS)if(s>q[0]+20&&s<q[1]-4){const o=side(q,s);if(o*dist<0||Math.abs(o)<Math.abs(dist)-1)arm(o)}
    g.push(box(.5,.35,.5,a.x,at(0,0).y-.45,a.z,0xa5a39c,y));add(merge(g),P,700,{cast:1})}
  const run=(o,h,sag)=>{for(let i=0;i<posts.length-1;i++){const a=posts[i][0],b=posts[i+1][0];const p=[];for(let k=0;k<=6;k++){const t=k/6,s=a+(b-a)*t;p.push(R.at(s,o(s)+(h<6?(i&1?.2:-.2)*(1-2*t):0),h-sag*4*t*(1-t)))}for(let k=0;k<6;k++)wire.push(bar(p[k],p[k+1],.011,0x2a2320,3))}};
  run(main,HW,0);run(main,6.42,.75);const W2=[];for(let i=0;i<posts.length-1;i++)for(const t of[.2,.4,.6,.8]){const s=posts[i][0]+(posts[i+1][0]-posts[i][0])*t;W2.push(bar(R.at(s,0,HW),R.at(s,0,6.42-.75*4*t*(1-t)),.006,0x2a2320,3))}
  for(const q of LOOPS){const i0=posts.findIndex(p=>p[0]>q[0]+20),i1=posts.findLastIndex(p=>p[0]<q[1]);for(let i=i0;i<i1;i++){const a=posts[i][0],b=posts[i+1][0];for(let k=0;k<6;k++)for(const[h,g]of[[HW,0],[6.42,.75]]){const f=t=>R.at(a+(b-a)*t,side(q,a+(b-a)*t),h-g*4*t*(1-t));wire.push(bar(f(k/6),f((k+1)/6),.011,0x2a2320,3))}}}
  const far=wire.concat(W2);for(let i=0;i<far.length;i+=160)add(merge(far.slice(i,i+160)),P,520);
  {const g=[];for(const d of[-6.75,2.75])for(let s=2556;s<2612;s+=4){const q=R.at(s+2,d,-.42-TOP);g.push(tint(new THREE.BoxGeometry(.4,1.1,4.05).rotateY(R.yaw(s+2)).translate(q.x,q.y,q.z),0xa7a49b))}add(merge(g),P,600,{cast:1})} // edge beams where the road passes below
  bridge(R,add);stops(R,add);{const o=s=>13.1+(s-2625)*.024;for(const x of[-.4,.4]){add(strip(2625,2722,RAIL(x),o),steel,420);add(strip(2625,2722,[[x-.028,TOP+.003],[x+.028,TOP+.003]],o),shine,600)}add(strip(2625,2722,BED,o),ballast,700);const S=[];for(let s=2625;s<2722;s+=.66)S.push(mtx.clone().compose(R.at(s,o(s),.035-TOP),qt.setFromAxisAngle(up,R.yaw(s)),one));const im=new THREE.InstancedMesh(sleeper,wood,S.length);S.forEach((q,i)=>im.setMatrixAt(i,q));im.computeBoundingSphere();im.userData.range=300;cull.push(im);scene.add(im)}grindel(R,add);grass(R,scene,Q);
  R.ready=ready;return R}
/** broken grey stone, 2.4 m square */
function stones(){const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d'),r=mulberry(77);g.fillStyle='#4b4743';g.fillRect(0,0,512,512);
  for(let i=0;i<5200;i++){const x=r()*512,y=r()*512,s=4+r()*7,l=84+r()*105|0,w=r()*16-6|0;for(const[a,b]of[[0,0],[x>500?-512:x<12?512:0,y>500?-512:y<12?512:0]]){g.fillStyle='rgba(20,18,16,.55)';g.beginPath();const n=5+(r()*3|0),t=r()*6;for(let k=0;k<n;k++){const q=t+k/n*6.283,e=s*(.7+.3*Math.sin(k*2.3+i));g.lineTo(x+a+1.5+Math.cos(q)*e,y+b+2+Math.sin(q)*e*.8)}g.fill();g.fillStyle=`rgb(${l+w},${l+w*.5|0},${l-w*.3|0})`;g.beginPath();for(let k=0;k<n;k++){const q=t+k/n*6.283,e=s*(.7+.3*Math.sin(k*2.3+i));g.lineTo(x+a+Math.cos(q)*e,y+b+Math.sin(q)*e*.8)}g.fill()}}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t}
/** the main road crosses above the line, slantwise */
function bridge(R,add){const A=[1522,-23],B=[1553,12],y=Math.max(height(...xz(R.at(...A))),height(...xz(R.at(...B)))),g=[],p0=R.at(...A),p1=R.at(...B),d=v3(p1.x-p0.x,0,p1.z-p0.z),l=d.length();d.normalize();const n=v3(d.z,0,-d.x),yaw=Math.atan2(d.x,d.z),h0=height(p0.x,p0.z),h1=height(p1.x,p1.z),top=Math.max(R.at(1537).y+6.1,(h0+h1)/2),w=11.4;
  const q=(t,o,h)=>v3(p0.x+d.x*l*t+n.x*o,top+h,p0.z+d.z*l*t+n.z*o),beam=(o,ww,hh,h,c,a=0,b=1)=>{const m=q((a+b)/2,o,h);g.push(box(ww,hh,l*(b-a),m.x,m.y,m.z,c,yaw))};
  const a=.40,b=.92;beam(0,w,.7,-.42,0x9b9890,a,b);beam(0,w-3.2,.06,-.04,0x55575a,a-.03,b+.03);for(const s of[-1,1]){beam(s*(w/2-.75),1.5,.16,.0,0x85868a,a,b);beam(s*(w/2-.05),.22,1.0,.28,0xa8a59c,a,b);beam(s*(w/2-.05),.06,.06,1.02,0x8d9496,a,b)}
  for(const t of[a,b]){const m=q(t,0,-3.6);g.push(box(w,6.4,.7,m.x,m.y,m.z,0x9a968d,yaw))}
  add(merge(g),paint(),900,{cast:1});R.bridge={a:1530,b:1545,y:top-.8}}
const xz=p=>[p.x,p.z];
/** Schwendi: a low gravel platform between the tracks and a shelter. Terminal: a long roofed platform, its wall towards the river a row of concrete posts */
function stops(R,add){const P=paint();
  const slab=(a,b,d0,d1,h,c,edge,over=0)=>{const g=[];for(let s=a;s<b;s+=6){const e=Math.min(b,s+6),m=(s+e)/2,p=R.at(m,(d0+d1)/2,h-.5-TOPS),y=R.yaw(m),sl=Math.atan2(R.at(e).y-R.at(s).y,e-s),k=(D,w,hh,yy,cc)=>{const q=R.at(m,D,yy);g.push(tint(new THREE.BoxGeometry(w,hh,e-s+.06).rotateX(-sl).rotateY(y).translate(q.x,q.y,q.z),cc))};k((d0+d1)/2,d1-d0,1,h-.5,c);if(edge)k(d0+(edge>0?.2:d1-d0-.2),.4,.03,h+.012,0xcfccc2);if(edge)k(d0+(edge>0?.62:d1-d0-.62),.10,.02,h+.012,0xe9e7e0)}return g},TOPS=0;
  // Schwendi
  {const g=slab(150,204,1.62,2.55,.30,0x8e8c86,0);const p=R.at(172,7.4,0),y=R.yaw(172);
    g.push(tint(new THREE.BoxGeometry(2.6,2.3,6).rotateY(y).translate(p.x,p.y+1.0,p.z),0x7a5a3c),tint(new THREE.BoxGeometry(3.8,.16,7).rotateZ(.10).rotateY(y).translate(p.x,p.y+2.32,p.z),0x5a4a42));add(merge(g),P,500,{cast:1})}
  // Terminal
  {const a=1326,b=1466,g=slab(a,b,1.58,6.6,.34,0x6f7174,1);const M=(s,d,h,w,hh,l,c,o={})=>{const q=R.at(s,d,h);g.push(tint(new THREE.BoxGeometry(w,hh,l).rotateY(R.yaw(s)+(o.r||0)).translate(q.x,q.y,q.z),c))};
    for(let s=a+3;s<b;s+=7){M(s,6.45,1.95,.32,3.3,.32,0xb4b0a6);for(let k=0;k<13;k++)M(s+.55+k*.5,6.55,1.05,.10,1.35,.14,0xc6c2b7);M(s+3.5,6.55,1.78,.2,.14,7.05,0xbdb9ae);M(s+3.5,6.55,.42,.2,.16,7.05,0xb0aca2);M(s,4.2,3.72,5.0,.26,.24,0xa9aeb0)}
    for(let s=a;s<b;s+=6){const e=Math.min(b,s+6),m=(s+e)/2,sl=Math.atan2(R.at(e).y-R.at(s).y,e-s),q=R.at(m,4.35,3.95);g.push(tint(new THREE.BoxGeometry(5.6,.16,e-s+.05).rotateX(-sl).rotateY(R.yaw(m)).translate(q.x,q.y,q.z),0xdadad6));const f=R.at(m,1.56,3.92);g.push(tint(new THREE.BoxGeometry(.06,.34,e-s+.05).rotateX(-sl).rotateY(R.yaw(m)).translate(f.x,f.y,f.z),0x8b9194))}
    for(let s=a+12;s<b;s+=28){M(s,5.4,.78,.42,.08,2.2,0x8a5f3a);M(s,5.6,.55,.10,.42,1.8,0x4a4e52);M(s+6,5.9,1.35,.12,1.9,1.1,0x12408a)}
    add(merge(g),P,900,{cast:1});
    for(const s of[1345,1400,1450])board(R,add,s,5.0,2.95,'Grindelwald Terminal',4.4)}
  board(R,add,176,5.95,2.0,'Schwendi b. Grindelwald',4.6)}
/** the blue name boards of Swiss railways, readable from both sides */
export function board(R,add,s,d,h,text,w=3.4,yaw){const c=document.createElement('canvas');c.width=1024;c.height=Math.round(1024*.55/w);const g=c.getContext('2d');g.fillStyle='#0f3d8c';g.fillRect(0,0,c.width,c.height);g.fillStyle='#fff';g.font=`700 ${c.height*.62}px "Fira Sans",Inter,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(text,512,c.height*.54,970);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
  const p=R.at(s,d,h),y=yaw??R.yaw(s)-Math.PI/2;for(const k of[0,Math.PI]){const q=new THREE.PlaneGeometry(w,.55).translate(0,0,.045).rotateY(y+k).translate(p.x,p.y,p.z);add(q,lam({map:t},{key:'card'}),260)}add(tint(new THREE.BoxGeometry(w+.06,.61,.07).rotateY(y).translate(p.x,p.y,p.z),0xe8e8e4),paint(),260,{cast:1})}
/** tufts beside the track, thick enough to rush past the window */
function grass(R,scene,Q){const L=R.L,C=40,rnd=mulberry(41),bl=[];
  {const p=[],n=[],col=[];for(let k=0;k<11;k++){const a=rnd()*6.28,r=.04+rnd()*.26,x=Math.cos(a)*r,z=Math.sin(a)*r,h=.13+rnd()*.20,w=.006+rnd()*.006,b=rnd()*6.28,dx=Math.cos(b)*w,dz=Math.sin(b)*w,e=rnd()*6.28,lx=Math.cos(e)*h*.45,lz=Math.sin(e)*h*.45;const P=[[x-dx,0,z-dz],[x+dx,0,z+dz],[x+lx*.4+dx*.7,h*.6,z+lz*.4+dz*.7],[x+lx*.4-dx*.7,h*.6,z+lz*.4-dz*.7],[x+lx,h,z+lz]];for(const t of[0,1,2,0,2,3,3,2,4]){p.push(...P[t]);n.push(0,1,0);const s=[.70,.70,1.0,1.0,1.3][t];col.push(s,s,s)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));bl.push(g)}
  const mat=lam({vertexColors:true,side:2},{key:'railgrass',vp:'uniform float uTime,uWind;varying vec3 vO;',fp:MEADOW,snow:'.35',vb:'{vec4 o=instanceMatrix*vec4(0.,0.,0.,1.);vO=o.xyz;float d=distance(o.xz,cameraPosition.xz);transformed*=smoothstep(95.,70.,d);float a=uWind*position.y*(.10*sin(uTime*2.1+o.x*.4+o.z*.3)+.05*sin(uTime*4.3+o.x));transformed.x+=a;transformed.z+=a*.5;}',fc:'{vec4 z=zones(vW.xz,vW.y);vec3 g=meadow(vec3(.10,.15,.03),vW.xz,vW.y,z,texture2D(uNoise,vW.xz/23.),.5);diffuseColor.rgb=g*vColor.r*1.55;}',fn:'normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);'}),per=Math.round((Q.grass>.6?13:7));
  const bit=(s,c)=>{const r=L.grass[s];if(!r)return 0;return parseInt(r[c>>2],16)>>(3-(c&3))&1};
  for(let a=0;a<L.line-40;a+=C){const M=[],m=new THREE.Matrix4(),q=new THREE.Quaternion(),up=v3(0,1,0);for(let s=a;s<a+C;s++)for(let c=0;c<30;c++){if(!bit(s,c))continue;const d0=c-15;if(Math.abs(d0+.5)<2.7)continue;const o=Math.abs(d0+.5),n=per*(o<9?1:.6),big=1-.55*smooth(9,15,o);for(let k=0;k<n;k++){const x=R.at(s+rnd(),d0+rnd()),h=height(x.x,x.z);x.y=h-.02;M.push(m.clone().compose(x,q.setFromAxisAngle(up,rnd()*6.28),v3(1,1,1).multiplyScalar((.8+rnd()*.7)*big)))}}
    if(!M.length)continue;const im=new THREE.InstancedMesh(bl[0],mat,M.length);M.forEach((x,i)=>im.setMatrixAt(i,x));im.receiveShadow=true;im.computeBoundingSphere();im.userData.range=95;cull.push(im);scene.add(im)}}

/** Grindelwald: the platform under its glass roof between the two railways, and the promenade on the other side with flower boxes and benches */
function grindel(R,add){const P=paint(),rnd=mulberry(9),g=[],E=2722,M=(s,d,h,w,hh,l,c,o={})=>{const q=R.at(s,d,h);g.push(tint(new THREE.BoxGeometry(w,hh,l).rotateX(o.x||0).rotateZ(o.z||0).rotateY(R.yaw(s)+(o.r||0)).translate(q.x,q.y,q.z),c))};
  const floor=(a,b,d0,d1,h,c,n=6)=>{for(let s=a;s<b;s+=n){const e=Math.min(b,s+n);M((s+e)/2,(d0+d1)/2,h-.35,d1-d0,.7,e-s+.12,c)}},line=(a,b,d,w,c,h=.352)=>{for(let s=a;s<b;s+=6){const e=Math.min(b,s+6);M((s+e)/2,d,h,w,.012,e-s+.06,c)}};
  // platform: grey asphalt, pale edge stones, the white line and the ribbed strip one stands behind
  floor(2598,2640,1.58,4.2,.35,0x77797b);floor(2640,E,1.58,11.6,.35,0x74777a);for(const[a,b,d]of[[2598,E,1.80],[2640,E,11.38]])line(a,b,d,.42,0xc9c6bc);line(2598,E,2.42,.12,0xf1efe8);line(2598,E,2.72,.24,0xdcd9cf);line(2640,E,10.75,.12,0xf1efe8);
  // the head of the platform, level with the square in front of the station building, and the buffers
  floor(E,E+7,-6,16,.35,0x7c7e80,7);M(E+10.4,1.4,-.36,29.2,.70,7.4,0x7c7e80,{x:.115});for(const d of[0,-4.25]){const s=d?2690:E-1.6;M(s,d,.62,2.0,.34,.35,0xc02a22);M(s+.8,d,.2,1.7,1.1,1.0,0x8f8d86);for(const k of[-.6,.6])M(s-.3,d+k,.62,.34,.34,.3,0x24272a)}
  // promenade on the north side
  floor(2692,E+7,-13.2,-1.58,.35,0x7f8183);line(2692,E,-1.80,.42,0xc9c6bc);line(2692,E,-2.42,.12,0xf1efe8);floor(2600,2692,-10.6,-5.85,.35,0x828486);line(2600,2692,-6.05,.40,0xc9c6bc);
  for(let i=0;i<9;i++)M(2707.6+i*1.05,-4.1,.354,2.5,.012,.22,0xe9bd22,{r:.62});for(const d of[-2.75,-5.45])M(2711.8,d,.354,.13,.012,10.6,0xe9bd22);for(const s of[2706.5,2717.1])M(s,-4.1,.354,2.8,.012,.13,0xe9bd22);
  const FL=[0xd42b2b,0xe8c02c,0xe05a93,0xf0ece2,0xd96a28],box=(s,d)=>{M(s,d,.72,.85,.70,2.0,0xb9b5aa);M(s,d,1.05,.70,.06,1.85,0x3a2c20);for(let i=0;i<170;i++){const a=rnd()*2-1,b=rnd()*2-1,h=(1-a*a*.7)*(1-b*b*.4),q=R.at(s+a*.98,d+b*.42,1.10+h*(.10+rnd()*.42)),r=.045+rnd()*.05,o=new THREE.OctahedronGeometry(r,0),n=o.attributes.normal,v=o.attributes.position;for(let k=0;k<n.count;k++)n.setXYZ(k,v.getX(k)/r*.5,Math.abs(v.getY(k)/r)*.4+.7,v.getZ(k)/r*.5);g.push(tint(o.rotateY(rnd()*3).scale(1,.8,1).translate(q.x,q.y,q.z),rnd()<.30?FL[(s*3|0)%5]:rnd()<.5?FL[rnd()*5|0]:[0x3e7a2c,0x57933a,0x2f6424][rnd()*3|0]))}},bench=(s,d)=>{M(s,d,.80,.50,.12,2.2,0xb4b0a5);for(const k of[-.8,.8])M(s+k,d,.55,.42,.42,.24,0xa39f95)};
  [[2719.5,-6.6],[2704,-6.6],[2696,-6.6],[2684,-10],[2668,-10],[2650,-10],[2632,-10]].forEach(([s,d])=>box(s,d));[[2700,-6.6],[2690.5,-9.9],[2676,-10],[2659,-10],[2641,-10]].forEach(([s,d])=>bench(s,d));
  // the roof: dark steel posts in the middle, long beams, a row of green glass panes on either side, falling to the gutter in the middle
  const a=2654,b=2720,IR=0x33393c,D=6.35;for(let s=a+3;s<b;s+=6.2){M(s,D,2.0,.30,3.4,.30,IR);M(s,D,.55,.44,.45,.44,0x8d8b84);M(s,D-1.9,3.78,3.9,.20,.16,IR,{z:.075});M(s,D+1.9,3.78,3.9,.20,.16,IR,{z:-.075})}
  for(let s=a;s<b;s+=3){const m=s+1.5;M(m,D,3.62,.42,.34,3.05,IR);for(const k of[-1,1]){M(m,D+k*1.95,3.86,.09,.14,3.05,IR);M(m,D+k*3.86,4.02,.12,.26,3.05,0x3c4346)}}
  const gl=[];for(let s=a;s<b;s+=1.5)for(const k of[-1,1]){const q=R.at(s+.75,D+k*2.05,3.99);gl.push(tint(new THREE.BoxGeometry(3.72,.02,1.44).rotateZ(-k*.075).rotateY(R.yaw(s)).translate(q.x,q.y,q.z),0xa9d3c4))}
  add(merge(gl),new THREE.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.62,roughness:.12,metalness:.1,side:2,depthWrite:false}),700);
  // what stands under it: benches, ticket machine, blue panels, bins, clocks and signs
  for(const s of[2664.5,2676.9,2689.3,2701.7]){for(const k of[-1,1]){M(s,D+k*.42,.82,.40,.07,2.3,0x8a5c36);M(s,D+k*.20,1.12,.06,.42,2.3,0x8a5c36,{z:k*.16})}M(s,D,.58,.5,.44,.10,0x4b4f52)}
  for(const s of[2670.6,2708]){M(s,D,1.30,.20,1.9,1.25,0x14316f);M(s,D-.11,1.38,.02,1.3,1.0,0xe9ecee);M(s,D+.11,1.38,.02,1.3,1.0,0xe9ecee)}
  M(2714,D,1.22,.72,1.75,.92,0xc7ccd1);M(2714,D-.37,1.55,.02,.42,.52,0x1d5e96);M(2714,D,2.02,.74,.18,.94,0x14316f);M(2716.2,D,1.22,.72,1.75,.92,0x14316f);M(2716.2,D-.37,1.40,.02,.9,.6,0xf0a030);for(const s of[2683,2695.4])M(s,D,.80,.42,.9,.42,0x5b6064);
  // railings along the street side and round the stairs
  const rail=(a,b,d)=>{for(let s=a;s<=b;s+=2){M(s,d,.88,.05,1.05,.05,0x24282a)}for(let s=a;s<b;s+=2){M(s+1,d,1.40,.05,.05,2.04,0x24282a);M(s+1,d,.52,.04,.04,2.04,0x24282a);for(let k=0;k<14;k++)M(s+.07+k*.143,d,.95,.018,.84,.018,0x24282a)}};rail(2600,2640,4.15);rail(2612,2690,-10.55);rail(2646,2652,9);rail(2646,2652,5.2);
  for(let i=0;i<g.length;i+=420)add(merge(g.slice(i,i+420)),P,820,{cast:1});
  // Hans Hilfiker's station clock
  const cv=document.createElement('canvas');cv.width=cv.height=256;const x=cv.getContext('2d'),T=new THREE.CanvasTexture(cv);T.colorSpace=THREE.SRGBColorSpace;let was=-1;R.clock=h=>{const m=Math.floor(h*60);if(m===was)return;was=m;x.setTransform(1,0,0,1,0,0);x.fillStyle='#2b2f31';x.beginPath();x.arc(128,128,128,0,7);x.fill();x.fillStyle='#fbfbf8';x.beginPath();x.arc(128,128,117,0,7);x.fill();const bar=(a,r0,r1,w,c)=>{x.setTransform(1,0,0,1,128,128);x.rotate(a);x.fillStyle=c;x.fillRect(-w/2,-r1,w,r1-r0)};for(let i=0;i<60;i++)bar(i/60*6.2832,i%5?103:84,111,i%5?3:8,'#111');bar(h/12*6.2832,-26,72,14,'#111');bar(h*6.2832,-26,102,11,'#111');const s=2.2;bar(s,-34,74,4,'#d8232a');x.beginPath();x.arc(0,-74,12,0,7);x.fill();T.needsUpdate=true};R.clock(12.5);
  for(const[s,d,h,r]of[[2692,4.0,3.05,.42],[2660,4.0,3.05,.42],[2716.5,-5.6,4.3,.55]]){const p=R.at(s,d,h),y=R.yaw(s);for(const k of[0,Math.PI])add(new THREE.CircleGeometry(r,36).translate(0,0,.075).rotateY(y+k).translate(p.x,p.y,p.z),lam({map:T},{key:'card'}),320);const t=[tint(new THREE.CylinderGeometry(r+.03,r+.03,.14,32).rotateX(Math.PI/2).rotateY(y).translate(p.x,p.y,p.z),0x33383a)],q=R.at(s,d,h+(h>4?-2:.7));t.push(h>4?bar(R.at(s,d,.3),R.at(s,d,h-r),.055,0x6a7073,8):bar(R.at(s,d,h+r),q,.03,0x33383a,6));add(merge(t),P,400,{cast:1})}
  board(R,add,2680,3.55,2.95,'Grindelwald',3.0);board(R,add,2703.5,3.55,2.95,'Grindelwald',3.0);board(R,add,2664,9.4,2.95,'Grindelwald',3.0);board(R,add,2676,-8.9,2.6,'Grindelwald',3.0);
  const post=[];for(const k of[-1.2,1.2])post.push(bar(R.at(2676+k,-8.9,.3),R.at(2676+k,-8.9,2.9),.04,0x6a7073,6));add(merge(post),P,300,{cast:1})}
