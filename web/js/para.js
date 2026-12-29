// Paragliding from First: a wing one really flies. Nothing holds it to a line; where it comes down is where the flight ends.
import * as THREE from 'three';
import {W,V3,height,ground,built,lam,std} from './world.js';
import {merge,cull} from './veg.js';
import {bar,box,tint,Track,v3} from './build.js';

// the take-off at First and the landing at Bodmi are the flying sites mapped in OpenStreetMap, the landing moved 28 m down the same meadow, away from the barn
export const UP=[191,-1540.4],DOWN=[-712,1690];
const dry=o=>std({vertexColors:true,roughness:.7,...o},{key:'paint',snow:'0.'});
const FOOT=.94,G=9.81,LIM=[-1900,1900,-2900,2850];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

// ---- the wing: 44 cells between ribs, each one blown up a little, on an arc over the pilot
const CELLS=44,TOP=7.25,A=4.65,B=2.15,PHI=1.3,CH=2.75;
const chord=u=>CH*Math.sqrt(1-Math.pow(.94*u,2)),thick=x=>.17*5*(.2969*Math.sqrt(x)-.126*x-.3516*x*x+.2843*x**3-.1036*x**4);
/** a point of the wing: u -1..1 from tip to tip (the pilot's left is +), x 0..1 from the leading edge back, h height over the chord line in chords */
function skin(u,x,h,o){const f=u*PHI,c=chord(u),nx=Math.sin(f)/A,ny=Math.cos(f)/B,l=Math.hypot(nx,ny);return o.set(A*Math.sin(f)+nx/l*h*c,TOP-B*(1-Math.cos(f))+ny/l*h*c,.32*c-.38*u*u-x*c)}
const RED=[.86,.045,.035],WHITE=[.95,.95,.92],NAVY=[.03,.07,.20],MOUTH=[.10,.015,.02];
function dye(u,x,low){const a=Math.abs(u);if(low&&x<.055)return MOUTH;if(a>.80)return NAVY;if(a>.71)return WHITE;if((a<.046&&x>.20&&x<.80)||(a<.137&&x>.40&&x<.60))return WHITE;return RED}
function canopy(){const X=[1,.93,.86,.79,.7,.6,.5,.4,.3,.2,.12,.055,.018,0],L=[...X.map(x=>[x,0]),...X.slice(0,-1).reverse().map(x=>[x,1])],SUB=2,P=[],N=[],Cc=[],I=[],te=[],a=new V3(),b=new V3(),c=new V3(),d=new V3();
  const at=(cell,f,i,o)=>{const[x,low]=L[i],u=(cell+f)/CELLS*2-1,t=thick(x)*(1+.16*Math.sin(Math.PI*f)-.05);return skin(u,x,low?-t*.52+.045*Math.sin(Math.PI*x):t*1.12+.045*Math.sin(Math.PI*x),o)};
  for(let k=0;k<CELLS;k++)for(let i=0;i<L.length-1;i++){const xm=(L[i][0]+L[i+1][0])/2,low=L[i+1][1]&&L[i][0]<=L[i+1][0]&&i>=X.length-1,col=dye((k+.5)/CELLS*2-1,xm,low),base=P.length/3,g=low?1.35:1;
    for(let s=0;s<=SUB;s++)for(const j of[i,i+1]){const f=s/SUB;at(k,f,j,a);at(k,Math.min(1,f+.02),j,b);at(k,Math.max(0,f-.02),j,c);b.sub(c);const j0=Math.max(0,j-1),j1=Math.min(L.length-1,j+1);at(k,f,j1,c);at(k,f,j0,d);c.sub(d);d.crossVectors(b,c).normalize();P.push(a.x,a.y,a.z);N.push(d.x,d.y,d.z);Cc.push(col[0]*g,col[1]*g,col[2]*g);const x=L[j][0];if(x>.55)te.push([P.length/3-1,a.y,a.x>0?0:1,Math.pow((x-.55)/.45,1.6)*Math.min(1,Math.abs((k+f)/CELLS*2-1)*3.2+.12)])}
    for(let s=0;s<SUB;s++){const q=base+s*2;I.push(q,q+2,q+1,q+1,q+2,q+3)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(N),3));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(Cc),3));g.setIndex(I);return[g,te]}
/** the seat: a shell drawn along a line from under the knees, round the hips and up the back */
const SIT=[[.40,-.075,.030,.17],[.36,-.085,.050,.20],[.22,-.125,.062,.215],[.06,-.165,.075,.22],[-.09,-.165,.095,.225],[-.195,-.08,.115,.225],[-.235,.08,.125,.22],[-.285,.24,.115,.205],[-.33,.39,.085,.185],[-.345,.47,.040,.15]],
  STAND=[[-.090,-.40,.020,.17],[-.095,-.37,.032,.20],[-.105,-.32,.045,.215],[-.120,-.25,.062,.22],[-.140,-.17,.085,.225],[-.155,-.07,.110,.225],[-.162,.08,.120,.22],[-.162,.24,.110,.205],[-.145,.39,.085,.185],[-.125,.47,.040,.15]];
function seat(S){const n=20,P=[],C=[],I=[],q=new THREE.Color(0x1d2b38),y=new THREE.Color(0xf2b807);
  S.forEach(([z,h,t,w],i)=>{const a=S[Math.max(0,i-1)],b=S[Math.min(S.length-1,i+1)],dz=b[0]-a[0],dh=b[1]-a[1],l=Math.hypot(dz,dh),nz=dh/l,ny=-dz/l;for(let k=0;k<=n;k++){const f=k/n*Math.PI*2,c=Math.cos(f),s=Math.sin(f),e=(v)=>Math.sign(v)*Math.pow(Math.abs(v),.62);P.push(e(c)*w,h-ny*e(s)*t,z-nz*e(s)*t);const m=Math.abs(c)>.97?y:q;C.push(m.r,m.g,m.b)}});
  for(let i=0;i<S.length-1;i++)for(let k=0;k<n;k++){const a=i*(n+1)+k,b=a+n+1;I.push(a,b,a+1,a+1,b,b+1)}
  for(const i of[0,S.length-1]){const o=P.length/3,[z,h]=S[i];P.push(0,h,z);C.push(q.r,q.g,q.b);for(let k=0;k<n;k++){const a=i*(n+1)+k;i?I.push(o,a+1,a):I.push(o,a,a+1)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(C),3));g.setIndex(I.reverse());g.computeVertexNormals();return g} // reversed, so that the faces look outwards
const HOOK=[.215,.29,-.03]; // the karabiners, in front of the lowest ribs
const riserTop=(s,r)=>v3(s*.275,.86,[.05,-.03,-.11][r]);
export class Wing{
  constructor(){this.root=new THREE.Group();this.body=new THREE.Group();this.top=new THREE.Group();this.root.add(this.top,this.body);this.root.rotation.order='YXZ';this.pull=[0,0];this.low=0;this.up=[new V3(0,1,0),new V3(0,1,0)];this.ends=[new V3(),new V3()];
    const[g,te]=canopy();this.te=te;this.sail=new THREE.Mesh(g,lam({vertexColors:true,side:THREE.DoubleSide},{key:'sail',snow:'0.',fe:'{vec3 vd=normalize(vW-cameraPosition);outgoingLight+=diffuseColor.rgb*uSunCol*(.13+.16*max(0.,vd.y)+.25*pow(max(dot(vd,uSun),0.),3.));}'}));this.sail.castShadow=this.sail.receiveShadow=true;this.sail.frustumCulled=false;
    // lines: from three risers a side up to a fork, then to every fourth rib; the brake lines run from the hands to the trailing edge
    const L=[],a=new V3(),add=(p,q)=>L.push(p.x,p.y,p.z,q.x,q.y,q.z),U=[[.09,.18,.27],[.36,.45,.545],[.635,.727,.82]];
    for(const s of[1,-1])[.07,.32,.60].forEach((x,r)=>U.forEach(us=>{const T=us.map(u=>skin(s*u,x,-thick(x)*.5+.04,new V3())),m=T.reduce((o,t)=>o.add(t),new V3()).multiplyScalar(1/3),f=riserTop(s,r).lerp(m,.66);add(riserTop(s,r),f);T.forEach(t=>add(f,t))}));
    this.brakeAt=L.length/3;this.bt=[1,-1].map(s=>[.16,.32,.48,.64,.80].map(u=>({p:skin(s*u,1,.0,new V3()),k:Math.min(1,u*3.2+.12)})));for(const T of this.bt)for(let i=0;i<=T.length;i++)add(a,a);
    const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(L),3));this.lines=new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:0x2b2f33}));this.lines.frustumCulled=false;
    const R=[];for(const s of[1,-1])for(let r=0;r<3;r++){R.push(strap(v3(...HOOK).multiply(v3(s,1,1)),riserTop(s,r),.011,.0022,[0xe8b80c,0x20262b,0x20262b][r]));R.push(bar(riserTop(s,r).add(v3(0,-.01,0)),riserTop(s,r).add(v3(0,.028,0)),.008,0xb9c0c4,6))}
    this.risers=new THREE.Mesh(merge(R),dry());this.risers.castShadow=true;this.top.add(this.sail,this.lines,this.risers);
    const H=[],sg=seat(SIT),sd=seat(STAND);sg.morphAttributes={position:[sd.attributes.position],normal:[sd.attributes.normal]};this.shell=new THREE.Mesh(sg,dry());this.shell.castShadow=this.shell.receiveShadow=true;this.shell.frustumCulled=false;this.body.add(this.shell);for(const s of[1,-1]){H.push(strap(v3(s*.205,-.06,-.12),v3(s*HOOK[0],HOOK[1],HOOK[2]),.018,.003,0x20262b),bar(v3(s*HOOK[0],HOOK[1]-.035,HOOK[2]),v3(s*HOOK[0],HOOK[1]+.03,HOOK[2]),.011,0xc3c9cc,8))}
    this.seat=new THREE.Mesh(merge(H.map(g=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');return g})),dry());this.seat.castShadow=this.seat.receiveShadow=true;this.body.add(this.seat);
    const K=[bar(v3(0,-.062,0),v3(0,.052,0),.012,0x111417,8),bar(v3(0,-.076,0),v3(0,-.058,0),.019,0xe8b80c,10),bar(v3(0,.050,0),v3(0,.085,0),.007,0xe8b80c,6)]; // a stick on the end of the line, in the fist
    this.knob=[0,1].map(()=>{const m=new THREE.Mesh(merge(K),dry());m.castShadow=true;this.top.add(m);return m});this.brakes([0,0],true)}
  /** where a hand holds its brake handle, in the frame of the wing: up by the riser, or drawn down beside the hip; low: 1 on the ground, where the short arms have to reach it while running */
  hold(i,b,o){const s=i?-1:1;return o.set(s*(.322+.055*b),.46-.08*this.low-.30*b,.30-.05*this.low-.06*b-.10*b*b)}
  brakes(b,now,low=this.low){now||=Math.abs(low-this.low)>.004;if(now)this.low=low;const P=this.sail.geometry.attributes.position,q=this.lines.geometry.attributes.position,d=this.pull;if(!now&&Math.abs(b[0]-d[0])+Math.abs(b[1]-d[1])<.004)return;d[0]=b[0];d[1]=b[1];
    for(const[i,y,s,w]of this.te)P.array[i*3+1]=y-w*d[s]*.42;P.needsUpdate=true;let k=this.brakeAt;const f=new V3(),h=new V3(),t=new V3();
    this.bt.forEach((T,s)=>{this.hold(s,d[s],h);this.knob[s].position.copy(h);f.set(0,0,0);for(const e of T)f.add(e.p);f.multiplyScalar(1/T.length).lerp(h,.36);const u=this.up[s].copy(f).sub(h).normalize();this.knob[s].quaternion.setFromUnitVectors(t.set(0,1,0),u);h.addScaledVector(u,.085);q.setXYZ(k++,h.x,h.y,h.z);q.setXYZ(k++,f.x,f.y,f.z);for(const e of T){t.copy(e.p);t.y-=e.k*d[s]*.42;q.setXYZ(k++,f.x,f.y,f.z);q.setXYZ(k++,t.x,t.y,t.z)}});q.needsUpdate=true}}
function strap(a,b,w,t,c){const d=new V3().subVectors(b,a),l=d.length(),g=new THREE.BoxGeometry(t*2,l,w*2);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0,1,0),d.normalize())).translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);return tint(g,c)}

// ---- the meadows: a windsock at each, and at Bodmi the ring to aim for
export function sites(scene){const socks=[];for(const[x,z]of[[UP[0]+13,UP[1]-6],[DOWN[0]+21,DOWN[1]-6]]){const y=height(x,z),p=new THREE.Mesh(bar(v3(0,-.4,0),v3(0,4.6,0),.032,0xd9dde0,8),dry()),g=[];for(let i=0;i<5;i++){const c=new THREE.CylinderGeometry(.27-.035*i,.27-.035*(i+1),.42,14,1,true);c.rotateX(Math.PI/2).translate(0,0,-.24-.42*i);g.push(tint(c,i%2?0xf5f4ee:0xf0600f))}
    const s=new THREE.Mesh(merge(g),dry({side:THREE.DoubleSide}));s.position.y=4.5;p.position.set(x,y,z);p.add(s);p.castShadow=s.castShadow=true;p.geometry.computeBoundingSphere();p.userData.range=700;cull.push(p);scene.add(p);socks.push(s)}
  const P=[],C=[],I=[],R=[0,.7,.7,3.4,3.4,4.3,4.3,8,8,9.2],n=48;R.forEach((r,j)=>{const w=[0,0,3,3,1,1,3,3,1,1][j],c=[[.95,.12,.04],[1,1,1],0,0][w];for(let i=0;i<=n;i++){const a=i/n*6.28318,x=DOWN[0]+Math.sin(a)*r,z=DOWN[1]+Math.cos(a)*r;P.push(x,ground(x,z)+.10,z);C.push(...(c||[0,0,0]))}});
  for(const j of[0,4,8])for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+n+1;I.push(a,b,a+1,a+1,b,b+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(C),3));g.setIndex(I);g.computeVertexNormals();const aim=new THREE.Mesh(g,lam({vertexColors:true,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3},{key:'aim',snow:'0.'}));aim.receiveShadow=true;aim.visible=false;scene.add(aim);
  // seen from far above, a pin over the ring
  const c=document.createElement('canvas');c.width=256;c.height=128;const q=c.getContext('2d');q.fillStyle='rgba(16,22,26,.86)';q.beginPath();q.roundRect(28,6,200,74,37);q.fill();q.beginPath();q.moveTo(108,78);q.lineTo(148,78);q.lineTo(128,122);q.fill();q.fillStyle='#ffd94f';q.font='700 42px "IBM Plex Sans KR",sans-serif';q.textAlign='center';q.textBaseline='middle';q.fillText('보드미',128,45);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  const pin=new THREE.Sprite(new THREE.SpriteMaterial({map:t,sizeAttenuation:false,transparent:true,depthWrite:false,fog:false,toneMapped:false}));pin.center.set(.5,.04);pin.scale.set(.15,.075,1);pin.position.set(DOWN[0],height(...DOWN)+7,DOWN[1]);pin.visible=false;scene.add(pin);
  const T=new Track(Array.from({length:41},(_,i)=>{const k=i/40,x=UP[0]+(DOWN[0]-UP[0])*k,z=UP[1]+(DOWN[1]-UP[1])*k,a=height(...UP),b=height(...DOWN);return v3(x,a+(b-a)*k,z)}));
  return{T,show(v){aim.visible=pin.visible=v},live(t,cam){socks.forEach((s,i)=>{s.rotation.set(.16+.07*Math.sin(t*1.7+i),2.7+.22*Math.sin(t*.43+i*2)+.08*Math.sin(t*2.1),0)});if(pin.visible){const d=cam.distanceTo(pin.position);pin.material.opacity=clamp((d-60)/120,0,1)}}}}

// ---- what stands in the way: crowns and roofs
let grid=null;function crowns(cells){grid=new Map();for(const c of cells.values())for(const t of c){if(t[3]<3)continue;const k=(Math.floor(t[0]/12)+512)*1024+Math.floor(t[2]/12)+512;(grid.get(k)||grid.set(k,[]).get(k)).push(t)}}
/** height of the highest thing at x,z: the meadow, a tree or a roof */
function lid(x,z,r=1.2){let y=height(x,z);const i=Math.floor(x/12)+512,j=Math.floor(z/12)+512;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const t of grid.get((i+a)*1024+j+b)||[]){const d=Math.hypot(t[0]-x,t[2]-z)-r,w=t[3]*((t[4]|0)===2?.32:.17);if(d<w)y=Math.max(y,t[1]+t[3]*(d<0?1:1-d/w))}return built(x,z)?Math.max(y,height(x,z)+8.5):y}

/** does a crown stand between a and b, or round b (where the camera wants to be)? */
export function screened(a,b){if(!grid)return false;for(let u=.2;u<=1.12;u+=.115){const x=a.x+(b.x-a.x)*u,y=a.y+(b.y-a.y)*u,z=a.z+(b.z-a.z)*u,i=Math.floor(x/12)+512,j=Math.floor(z/12)+512;for(let p=-1;p<2;p++)for(let q=-1;q<2;q++)for(const t of grid.get((i+p)*1024+j+q)||[]){const h=(y-t[1])/t[3];if(h>0&&h<1.08&&Math.hypot(t[0]-x,t[2]-z)<t[3]*((t[4]|0)===2?.32:.24*(1.05-h))+.7)return true}}return false}

// ---- flying
/** f.k: 0 the wing comes up, 1 running, 2 in the air, 3 down, 4 at rest */
export function begin(cells){if(!grid)crowns(cells);const x=UP[0],z=UP[1];return{k:0,t:0,x,z,y:height(x,z)+FOOT,h:.08,b:0,v:0,vy:0,air:0,rise:-1.12,l:0,r:0,flat:1,legs:1,near:1e9,gone:0,wide:0}}
/** looks after itself: out over the valley, down in circles south of the meadow, then up the slope into the ring */
function lead(f){const H=f.y-FOOT-height(...DOWN),dx=DOWN[0]-f.x,dz=DOWN[1]-f.z,D=Math.hypot(dx,dz),to=(x,z)=>wrap(Math.atan2(x-f.x,z-f.z)-f.h);
  if(f.last){let e=to(DOWN[0],DOWN[1]);
    // trees on the way in are flown round, not through
    if(D>45){const free=a=>{for(let q=8;q<Math.min(D-25,95);q+=6)for(const o of[-5,0,5]){const h=f.h+a,x=f.x+Math.sin(h)*q+Math.cos(h)*o,z=f.z+Math.cos(h)*q-Math.sin(h)*o;if(lid(x,z)>height(x,z)+2&&lid(x,z)>f.y-FOOT-q*.2-2)return false}return true};for(const o of[0,.12,-.12,.24,-.24,.4,-.4,.6,-.6,.85,-.85])if(free(e+o)){e+=o;break}}
    return{w:D<14?0:clamp(e*2.2,-1,1),brake:f.y-FOOT-height(f.x,f.z)<3.2?1:clamp((D/Math.max(1,H-3)-4.7)*-.35,0,.55),fast:0}}
  const cx=DOWN[0],cz=DOWN[1]+250,R=95,ex=f.x-cx,ez=f.z-cz,d=Math.hypot(ex,ez),need=D/4.6+6;
  if(H<need+28&&Math.abs(to(DOWN[0],DOWN[1]))<.45&&D<520)f.last=1;
  if(d>R*2.2)return{w:clamp(to(cx+R,cz)*1.6,-.8,.8),brake:0,fast:H>D/4+160?1:0};
  const t=Math.atan2(ex,ez)+.45,e=to(cx+Math.sin(t)*R,cz+Math.cos(t)*R);return{w:clamp(e*1.5,-.75,.75),brake:0,fast:H>260?1:0}}
/** one step. c: {w -1..1 left +, brake, fast}; says what happened */
export function fly(f,c,dt,auto){let say='';f.t+=dt;const gnd=height(f.x,f.z);
  if(f.k===0){f.rise=damp(f.rise,f.t>.7?.02:-1.12,2.3,dt);if(f.rise>-.12){f.k=1;say='run'}}
  if(auto&&f.k===2){c=lead(f);if(f.air<5)c={w:0,brake:0,fast:0};else if(f.near<60)c.fast=0}const w=clamp(c.w,-1,1);let bl=c.brake,br=c.brake;if(w>0)bl=Math.min(1,bl+w*.62);else br=Math.min(1,br-w*.62);if(f.k!==2&&f.k!==1)bl=br=f.k===3?.9:.05;f.l=damp(f.l,bl,6,dt);f.r=damp(f.r,br,6,dt);
  let dv=0;
  if(f.k===1){dv=f.v<5?3.4:2.6;f.v+=dv*dt;f.rise=damp(f.rise,-.02,3,dt);f.h+=w*.35*dt;f.y=gnd+FOOT;if(f.v>7.6){f.k=2;f.vy=.8;f.air=0;say='up'}}
  else if(f.k===2){f.air+=dt;const both=Math.min(f.l,f.r),hard=f.b*f.b;
    f.b=damp(f.b,w*(c.fast?.42:.68)*(1-.35*both),1.7,dt);f.h=wrap(f.h+G*Math.tan(f.b)/Math.max(8,f.v)*dt);
    const tv=(14+(c.fast?3.5:0)-both*5.2)*(1+.42*hard),v0=f.v;f.v=damp(f.v,tv,both>.5?1.25:.8,dt);dv=(f.v-v0)/dt;
    // braking hard trades speed for height for a moment: that is how one lands softly
    const off=Math.min(1,f.air/4),sink=off*(2.7+(c.fast?2.5:0)-.5*both+(both>.9?.5*clamp((9.6-f.v)/.8,0,1):0))*(1+2.6*hard),want=-sink-.62*f.v*dv/G*(dv<0?1:.35*off)+.22*Math.sin(f.t*.61)*Math.sin(f.t*.23);f.vy=damp(f.vy,want,3.2,dt);
    // over a wood or a roof the wing is carried across, never through
    let lift=0;for(let k=0;k<4;k++){const a=k*.55*f.v,y=lid(f.x+Math.sin(f.h)*a,f.z+Math.cos(f.h)*a),g=height(f.x+Math.sin(f.h)*a,f.z+Math.cos(f.h)*a);if(y>g+2)lift=Math.max(lift,y+1.2-(f.y-FOOT))}if(lift>0)f.vy=Math.max(f.vy,Math.min(5,lift*1.6));
    f.y+=f.vy*dt;f.near=f.y-FOOT-gnd;f.max=Math.max(f.max||0,f.v);f.legs=damp(f.legs,f.near<14||f.air<1.6?1:0,1.7,dt);
    if(f.near<=0&&f.air>1){f.k=3;f.hit=-f.vy;f.land=[f.x,f.z];f.t3=0;say='land'}else if(f.near<0)f.y=gnd+FOOT}
  else if(f.k===3){f.t3+=dt;dv=-4.2;f.v=Math.max(0,f.v+dv*dt);f.b=damp(f.b,0,4,dt);f.y=damp(f.y,gnd+FOOT,16,dt);f.legs=damp(f.legs,1,8,dt);f.vy=0;if(f.v<2.4)f.gone=Math.min(1,f.gone+dt*.62);if(f.v<=0&&f.gone>=1){f.k=4;say='end'}}
  // the edge of the map: the wing turns round by itself
  if(f.k===2){const out=f.x<LIM[0]||f.x>LIM[1]||f.z<LIM[2]||f.z>LIM[3];if(out){const e=wrap(Math.atan2(-f.x,-f.z)-f.h);f.h+=clamp(e,-1,1)*.7*dt;f.b=damp(f.b,clamp(e,-1,1)*.5,3,dt);if(!f.out)say='edge'}f.out=out}
  f.x+=Math.sin(f.h)*f.v*dt;f.z+=Math.cos(f.h)*f.v*dt;if(f.k===1||f.k===3)f.y=f.k===1?height(f.x,f.z)+FOOT:f.y;
  f.pit=damp(f.pit||0,clamp(-dv*.055+(c.fast&&f.k===2?.05:0),-.38,.3),2.6,dt);return say}
/** how far the wing tips over when it comes down: its nose finds the meadow ahead */
export const lay=(f,low=0)=>Math.PI/2+Math.atan2(FOOT-low+.02-(height(f.x+Math.sin(f.h)*7.2,f.z+Math.cos(f.h)*7.2)-height(f.x,f.z)),7.2);
export const target=f=>Math.hypot(f.x-DOWN[0],f.z-DOWN[1]);
