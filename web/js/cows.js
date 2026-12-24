// The herds: grazing cows with swinging bells. One skin (tools/cow.py; animal by Josué Boisvert, CC BY 4.0), posed in the vertex shader, coats recoloured in the fragment shader.
import * as THREE from 'three';
import {W,V3,height,ground,roadDist,built,mulberry,lam} from './world.js';
const VP=(R,f=n=>n.toFixed(4))=>`attribute float k;attribute vec4 w;attribute vec4 aA,aB,aC;varying vec3 vP,vC;varying vec2 vK,vT;
vec3 dn(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x,p.y*c-p.z*s,p.z*c+p.y*s);} // nod forward and down
vec3 ty(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s);}
vec3 tz(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x*c-p.y*s,p.x*s+p.y*c,p.z);}
// aA: head down 0..1, look aside, tail, bell | aB: coat, seed, step phase, step length | aC: slope aside, slope ahead, chin, size of bell
void neck(inout vec3 p,inout vec3 n,float a,float h){vec3 A=vec3(0.,1.06,.80),B=vec3(0.,1.24,1.26);float g=aA.x,t=(-.42*g-aC.z)*h;p=B+dn(p-B,t);n=dn(n,t);t=1.30*g*a;p=A+ty(dn(p-A,t),aA.y*a);n=ty(dn(n,t),aA.y*a);}
void cow(inout vec3 p,inout vec3 n){
 if(k>3.5&&k<4.5){vec3 A=vec3(0.,${f(R.bell[0])},${f(R.bell[1])}),z=vec3(0.),o=dn((p-A)*aC.w,aA.w);n=dn(n,aA.w);neck(A,z,${f(R.bell[2])},0.);p=A+tz(o,aA.w*.45);}
 else if(k>4.5&&k<5.5){vec3 T=vec3(0.,${f(R.tail[0])},${f(R.tail[1])});p=T+tz(p-T,aA.z*w.y);n=tz(n,aA.z*w.y);}
 else if(w.x>0.)neck(p,n,w.x,w.z);
 if(k<.5&&p.y<.78){float fr=step(0.,p.z),u=clamp((.78-p.y)/.70,0.,1.)*smoothstep(.05,.11,abs(p.x))*(fr>.5?smoothstep(.40,.56,p.z):smoothstep(-.46,-.60,p.z)),f=aB.z+(p.x*p.z>0.?0.:3.1416)+(fr>.5?.7:0.);p.z+=sin(f)*aB.w*u;p.y+=max(0.,cos(f))*aB.w*.45*u;}
 p.y+=aC.y*p.z+aC.x*p.x*clamp(1.-p.y/.85,0.,1.);}
`,FP=`varying vec3 vP,vC;varying vec2 vK,vT;uniform sampler2D tCow;
float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
`,FC=`{vec3 p=vP,c=vec3(.5);float t=vC.x;
 if(vK.x<.5||(vK.x>4.5&&vK.x<5.5)){c=texture2D(tCow,vT).rgb;float L=dot(c,vec3(.3,.59,.11)),red=smoothstep(.30,.62,(c.r-c.b)/max(c.r,.02)); // the photographed hide: how brown is it here
  // no two cows share their patches: some of the white is overgrown with brown, some of the brown fades to white, by the seed of the cow
  float bd=smoothstep(.42,.56,p.y)*smoothstep(1.16,1.04,p.z)*(1.-smoothstep(.70,.62,p.y)*smoothstep(-.10,-.22,p.z)*smoothstep(-.66,-.56,p.z)),s1=n3(p*vec3(3.4,3.4,2.7)+vC.y*37.)+(n3(p*17.+vC.y*9.)-.5)*.24+(n3(p*70.)-.5)*.08;
  float more=smoothstep(.59,.63,s1)*bd,less=smoothstep(.37,.33,s1)*bd*(t>2.5?1.:.55*step(.5,fract(vC.y*7.3)));
  vec3 br=vec3(.235,.085,.040);if(more>0.){c=mix(c,br*(.22+L*1.35),more*(1.-red));red=max(red,more);}if(less>0.){c=mix(c,vec3(.60,.57,.52)*(.86+L*1.5),less*red);red*=1.-less;}
  if(t<.5)c*=mix(vec3(1.),mix(vec3(1.25,1.15,1.),vec3(.85,.78,.75),vC.y),red);
  else if(t<1.5)c=mix(c,vec3(.115,.108,.108)*L*2.2,red);
  else if(t<2.5)c=mix(c,vec3(1.,.70,.42)*(L*1.9+.22),red);
  c*=1.22*mix(.42,1.05,vK.y);}
 else if(vK.x<3.5){c=mix(vec3(.030,.020,.015),vec3(.62,.46,.17),smoothstep(.0105,.0085,length(vec2((fract(vT.x)-.5)*.05,vT.y))));c=mix(c,vec3(.20,.045,.030),step(.024,abs(vT.y))*step(abs(vT.y),.031));}
 else if(vK.x<4.5){c=vC.x<1.5&&vC.x>.5?vec3(.45,.30,.095):vec3(.105,.094,.085);c*=.75+.5*n3(p*30.);}
 else c=vec3(.85,.58,.02);
 diffuseColor.rgb=c;}`;
const REACH=520,NEAR=42,LIVE=150;
/** [distance along the trottibike course, side of the road, metres out, how many]: open meadow between Bort and the first houses, and the gaps after them */
const BIKE=[[132,1,14,4],[156,1,20,5],[600,1,17,5],[655,1,17,5],[688,-1,13,4],[728,-1,20,3],[868,1,19,4],[900,1,16,5],[936,1,24,3]];
/** steepness of the ground a cow stands on, over its own length and over a few steps around it */
const high=(x,z)=>x<-1890?ground(x,z):height(x,z); // by the lake the ground is surveyed more finely
const steep=(x,z)=>Math.max(...[1.5,4].map(q=>Math.hypot(high(x+q,z)-high(x-q,z),high(x,z+q)-high(x,z-q))/(2*q)));
const HERDS=[[480,-1330],[690,-1395],[395,-1120],[255,-930],[420,-880],[150,-250],[340,150],[560,560],[820,960],[420,1300],[900,-1500],[230,-1700]];
const dry=(x,z)=>roadDist(x,z)>5.5&&!built(x,z)&&W.mask[(Math.round((z+3000)/2.5)*1601+Math.round((x+2000)/2.5))*4+2]<40;
export class Cows{
  constructor(scene,data,skin,lake){const VQ=VP(data.rig);const r=this.r=mulberry(12);this.list=[];this.S=new THREE.Sphere(new V3(),1.7);
    let ok=dry;const put=(x,z,R)=>{for(let t=0;t<60;t++){const a=x+(r()-.5)*R*2,b=z+(r()-.5)*R*2;if(steep(a,b)>(R>30?.21:.165)||!ok(a,b)||!ok(a+2,b)||!ok(a-2,b)||!ok(a,b+2)||!ok(a,b-2)||this.list.some(c=>Math.hypot(c.x-a,c.z-b)<4.6))continue;
      const gx=high(a+1.5,b)-high(a-1.5,b),gz=high(a,b+1.5)-high(a,b-1.5),q=r(),coat=q<.42?0:q<.62?1:q<.82?2:3;
      this.list.push({x:a,z:b,hx:a,hz:b,yaw:Math.atan2(-gz,gx)+(r()<.5?0:Math.PI)+(r()-.5)*1.1,size:.92+r()*.16,coat,seed:r(),bell:coat===2||r()<.3?0:1+(r()<.45),rate:.92+r()*.17,mode:0,t:r()*6,g:1,look:0,lookT:0,bs:0,bv:0,tug:r(),chin:0,step:0,amp:0,go:0,p:new V3(),sx:0,sz:0,tail:0,ta:r()*6});return 1}};
    const R=W.routes.bike;for(const[s,side,o,n]of BIKE){const i=Math.round(s/2),dx=R.x[i+2]-R.x[i-2],dz=R.z[i+2]-R.z[i-2],l=Math.hypot(dx,dz);for(let k=0;k<n;k++){const q=k?o:8.6;put(R.x[i]-dz/l*side*q,R.z[i]+dx/l*side*q,k?10:2.4)}} // one of each group comes close to the road
    this.first=this.list.length;for(const[x,z]of HERDS)for(let k=0;k<6;k++)put(x,z,60);
    // the summer pasture round the Bachalpsee: small groups on the flat meadows beside the path and by the water
    this.lake=this.list.length;ok=lake.ok;for(const[x,z,R,n]of lake.herds)for(let k=0;k<n;k++)put(x,z,R);for(let i=this.lake;i<this.list.length;i++)this.list[i].ok=lake.ok;for(const c of this.list)this.seat(c);
    const n=this.list.length,mat=lam({},{key:'cow',snow:'0.',uniforms:{tCow:{value:skin}},vp:VQ,vn:'vec3 cp=position;cow(cp,objectNormal);vP=position;vC=aB.xyw;vK=vec2(k,w.w);vT=uv;',vb:'transformed=cp;',fp:FP,fc:FC}),dm=new THREE.MeshDepthMaterial();
    dm.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+VQ).replace('#include <begin_vertex>','#include <begin_vertex>\n{vec3 q=vec3(0.,1.,0.);cow(transformed,q);}')};dm.customProgramCacheKey=()=>'cowd';
    this.lod=['near','far'].map(f=>{const D=data[f],g=new THREE.InstancedBufferGeometry(),at=(k,a,s)=>g.setAttribute(k,new THREE.BufferAttribute(new Float32Array(a),s));at('position',D.p,3);at('normal',D.n,3);at('uv',D.t,2);at('k',D.k,1);at('w',D.w,4);g.setIndex(D.i);
      const A=['aA','aB','aC'].map(k=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,a);return a}),m=new THREE.InstancedMesh(g,mat,n);m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.customDepthMaterial=dm;m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.count=0;scene.add(m);return{m,A}});
    this.M=new THREE.Matrix4();this.q=new THREE.Quaternion();this.sc=new V3();this.up=new V3(0,1,0);this.rt=new V3()}
  seat(c){const s=Math.sin(c.yaw),k=Math.cos(c.yaw),h=high(c.x,c.z);c.p.set(c.x,h-.02,c.z);c.sz=THREE.MathUtils.clamp((high(c.x+s*.7,c.z+k*.7)-high(c.x-s*.7,c.z-k*.7))/1.4,-.6,.6);c.sx=THREE.MathUtils.clamp((high(c.x+k*.4,c.z-s*.4)-high(c.x-k*.4,c.z+s*.4))/.8,-.7,.7)}
  /** what each cow is doing: tearing grass, taking a few steps, or looking up and chewing. The bell is a pendulum shaken by the head; it sounds at the end of each swing. */
  live(dt,time,cam,snd){const r=Math.random,e=cam.position;this.rt.setFromMatrixColumn(cam.matrixWorld,0);
    for(const c of this.list){const d=c.p.distanceTo(e);if(d>LIVE)continue;c.t-=dt;let kick=0;
      if(c.t<0){const q=r();if(c.mode!==1&&q<.24){c.mode=1;c.t=2.5+r()*4;c.lookT=(r()-.5)*1.5;if(d<26){const a=Math.atan2(e.x-c.x,e.z-c.z)-c.yaw;c.lookT=THREE.MathUtils.clamp(Math.atan2(Math.sin(a),Math.cos(a)),-1.05,1.05)}}else if(q<.55){c.mode=2;c.t=1.6+r()*2.6;c.go=c.yaw+(r()-.5)*.7;const x=c.x+Math.sin(c.go)*1.4,z=c.z+Math.cos(c.go)*1.4;if(Math.hypot(x-c.hx,z-c.hz)>2||!(c.ok||dry)(x,z)||Math.hypot(x-e.x,z-e.z)<2.4)c.go=Math.atan2(c.hx-c.x,c.hz-c.z)}else{c.mode=0;c.t=3+r()*6;c.lookT=(r()-.5)*.7}}
      const up=c.mode===1,g0=c.g;c.g+=((up?0:1)-c.g)*(1-Math.exp(-dt*2.2));c.look+=((c.mode===2?0:c.lookT)-c.look)*(1-Math.exp(-dt*1.8));
      if(up)c.chin=Math.sin(time*8.2+c.ta)*.022;else{c.tug-=dt;if(c.tug<0){c.tug=.5+r()*.75;kick=r()<.42?(1.8+r()*2.2)*(r()<.5?-1:1):(r()-.5)*.8;if(r()<.3)c.lookT=(r()-.5)*.8}c.chin=Math.max(0,.16-Math.abs(c.tug-.16))*.9} // a tug at the grass
      const w=c.mode===2?1:0;c.amp+=(w*.17-c.amp)*(1-Math.exp(-dt*4));if(c.amp>.01){c.step+=dt*4.4;const a=Math.atan2(Math.sin(c.go-c.yaw),Math.cos(c.go-c.yaw));c.yaw+=THREE.MathUtils.clamp(a,-1,1)*dt*.55;const v=c.amp*1.9*dt;const x=c.x+Math.sin(c.yaw)*v,z=c.z+Math.cos(c.yaw)*v;if((c.ok||dry)(x,z)&&Math.hypot(x-c.hx,z-c.hz)<2.3){c.x=x;c.z=z}this.seat(c);if(r()<dt*2.4)kick+=(r()-.5)*4}
      c.tail=Math.sin(time*1.7+c.ta)*.10+Math.pow(Math.max(0,Math.sin(time*.43+c.ta)),12)*Math.sin(time*6)*.55;
      const W0=c.bell?6.6:5.5,b0=c.bv;c.bv+=(-W0*W0*Math.sin(c.bs)-c.bv*1.7)*dt+kick+(c.g-g0)*-3;c.bs+=c.bv*dt;c.bs=THREE.MathUtils.clamp(c.bs,-.85,.85);
      if(b0*c.bv<0&&Math.abs(c.bs)>.17&&snd&&d<95){const v=Math.min(1,1.2*Math.min(1,Math.abs(c.bs)*2.4)/(1+Math.pow(d/15,1.35)));snd.ring(c.bell,v,THREE.MathUtils.clamp(this.rt.dot(this.sc.copy(c.p).sub(e))/(d+3),-1,1)*.85,c.rate)}}}
  /** is a cow standing here? */
  at(x,z,r=.55){for(let i=this.lake;i<this.list.length;i++){const c=this.list[i],a=x-c.x,b=z-c.z;if(a*a+b*b>6)continue;const s=Math.sin(c.yaw),k=Math.cos(c.yaw),l=Math.max(0,Math.abs(a*s+b*k)-.95),w=a*k-b*s;if(l*l+w*w<r*r)return true}return false}
  update(cam,fr){const n=[0,0],e=cam.position;for(const c of this.list){const d=c.p.distanceTo(e);if(d>REACH)continue;this.S.center.copy(c.p).y+=.8;if(d>70&&!fr.intersectsSphere(this.S))continue;const l=d<NEAR?0:1,i=n[l]++,L=this.lod[l];
      this.M.compose(c.p,this.q.setFromAxisAngle(this.up,c.yaw),this.sc.setScalar(c.size));L.m.setMatrixAt(i,this.M);L.A[0].setXYZW(i,c.g,c.look,c.tail,c.bs);L.A[1].setXYZW(i,c.coat,c.seed,c.step,c.amp);L.A[2].setXYZW(i,c.sx,c.sz,c.chin,c.bell?.78:1.08)}
    this.lod.forEach((L,k)=>{L.m.count=n[k];L.m.visible=n[k]>0;if(n[k]){L.m.instanceMatrix.needsUpdate=true;for(const a of L.A)a.needsUpdate=true}})}
}
