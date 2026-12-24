// The herds: grazing cows with swinging bells. One skin (tools/cow.py), posed in the vertex shader, coats painted in the fragment shader.
import * as THREE from 'three';
import {W,V3,height,roadDist,built,mulberry,lam} from './world.js';
const VP=`attribute float k;attribute vec4 w;attribute vec4 aA,aB,aC;varying vec3 vP,vC;varying vec2 vK;
vec3 dn(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x,p.y*c-p.z*s,p.z*c+p.y*s);} // nod forward and down
vec3 ty(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s);}
vec3 tz(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x*c-p.y*s,p.x*s+p.y*c,p.z);}
// aA: head down 0..1, look aside, tail, bell | aB: coat, seed, step phase, step length | aC: slope aside, slope ahead, chin, size of bell
void neck(inout vec3 p,inout vec3 n,float a,float h){vec3 A=vec3(0.,1.10,.60),B=vec3(0.,1.34,1.10);float g=aA.x,t=-(.26*g+aC.z)*h;p=B+dn(p-B,t);n=dn(n,t);p.z+=.07*g*a;t=1.20*g*a;p=A+ty(dn(p-A,t),aA.y*a);n=ty(dn(n,t),aA.y*a);}
void cow(inout vec3 p,inout vec3 n){float g=aA.x;
 if(k>2.5&&k<4.5){float a=mix(.80,.97,g);vec3 s=vec3(0.,.06,.16)*g,A=vec3(0.,1.010,.93),C=vec3(0.,1.25,.93);
  if(k<3.5){p=C+(p-C)*mix(1.,.84,g)+s;neck(p,n,a,0.);}
  else{vec3 o=dn((p-A)*aC.w,aA.w),z=vec3(0.);n=dn(n,aA.w);A=C+(A-C)*mix(1.,.84,g)+s;neck(A,z,a,0.);p=A+tz(o,aA.w*.45);}}
 else if(k>4.5&&k<5.5){vec3 T=vec3(0.,1.28,-.86);p=T+tz(p-T,aA.z*w.y);n=tz(n,aA.z*w.y);}
 else if(w.x>0.)neck(p,n,w.x,w.z);
 else if(k<.5&&p.y<.82){float u=clamp((.82-p.y)/.75,0.,1.)*smoothstep(.09,.15,abs(p.x)),f=aB.z+(p.x*p.z>0.?0.:3.1416)+(p.z>0.?.7:0.);p.z+=sin(f)*aB.w*u;p.y+=max(0.,cos(f))*aB.w*.45*u;}
 p.y+=aC.y*p.z+aC.x*p.x*clamp(1.-p.y/.85,0.,1.);}
`,FP=`varying vec3 vP,vC;varying vec2 vK;
float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
`,FC=`{vec3 p=vP,c;float t=vC.x,a=abs(p.x),fz=n3(p*31.),sp=n3(p*vec3(3.1,3.1,2.6)+vC.y*37.)+(fz-.5)*.10+(n3(p*9.+vC.y*11.)-.5)*.22;
 vec3 wh=vec3(.60,.55,.46),red=mix(vec3(.30,.105,.035),vec3(.42,.19,.075),vC.y);float hd=smoothstep(1.10,1.13,p.z+(fz-.5)*.03),lg=smoothstep(.50,.44,p.y+(fz-.5)*.06);
 if(t<.5)c=mix(red,wh,max(max(hd,lg),smoothstep(.56,.60,sp)*smoothstep(-.1,-.5,p.z)+smoothstep(.70,.66,p.y)*smoothstep(.2,.1,a)));
 else if(t<1.5)c=mix(vec3(.014,.013,.013),wh*1.05,max(smoothstep(.50,.535,sp-hd*.2),max(lg,hd*smoothstep(.055,.035,a))));
 else if(t<2.5)c=mix(vec3(.60,.38,.19),wh,max(hd,max(lg*.6,.35*smoothstep(.95,.65,p.y))));
 else c=mix(red,wh,max(smoothstep(.47,.505,sp),max(hd,lg)));
 if(vK.x<.5){c=mix(c,vec3(.56,.30,.235),smoothstep(.76,.69,p.y)*smoothstep(.16,.115,a)*step(-.62,p.z)*step(p.z,-.16));
  float m=smoothstep(1.545,1.585,p.z+(1.12-p.y)*.25);c=mix(c,t>.5&&t<1.5?vec3(.085,.062,.060):vec3(.52,.285,.23),m);
  c*=1.-.85*smoothstep(.024,.014,distance(vec3(a,p.yz)*vec3(1.,1.4,1.),vec3(.052,1.150*1.4,1.625)));c*=1.-.6*smoothstep(.007,.002,abs(p.y-1.098+a*.12))*smoothstep(1.43,1.47,p.z); // nostrils, mouth
  float ey=distance(vec3(a,p.yz)*vec3(.6,1.25,1.),vec3(.0594,1.348*1.25,1.262));c=mix(c,c*.22,smoothstep(.052,.032,ey)*(t<.5||t>2.5?.75:.9)); // lids and lashes
  c=mix(c,c*vec3(.86,.80,.74),smoothstep(1.40,1.46,p.y)*hd*.6);c=mix(c,vec3(.045,.036,.030),smoothstep(.098,.085,p.y+(fz-.5)*.01));}
 else if(vK.x<1.5){float s=smoothstep(.02,.0,p.z-(1.105-(a-.115)*.167)-.004);c=mix(vec3(.55,.31,.25),t<1.5&&t>.5?vec3(.016):t<.5||t>2.5?red:vec3(.60,.38,.19),s);}
 else if(vK.x<2.5)c=mix(vec3(.60,.52,.38),vec3(.05,.042,.038),smoothstep(1.545,1.60,p.y));
 else if(vK.x<3.5){float u=atan(p.x,p.y-1.243)*3.82,v=p.z-.93+(p.y-1.243)*.32;c=mix(vec3(.030,.020,.015),vec3(.62,.46,.17),smoothstep(.0105,.0085,length(vec2((fract(u)-.5)*.05,v))));c=mix(c,vec3(.20,.045,.030),step(.026,abs(v))*step(abs(v),.0335));}
 else if(vK.x<4.5){c=vC.x<1.5&&vC.x>.5?vec3(.45,.30,.095):vec3(.105,.094,.085);c*=.75+.5*n3(p*30.);c*=smoothstep(.832,.850,p.y)*.35+.65;}
 else if(vK.x<5.5)c=mix(c,t<1.5&&t>.5?wh:mix(c*.5,wh,step(t,.5)),smoothstep(.76,.66,p.y));
 else if(vK.x<6.5){vec3 q=vec3(a,p.yz)-vec3(.099,1.348,1.262);c=mix(vec3(.030,.015,.008),vec3(.004),smoothstep(.016,.010,length(q.yz*vec2(1.,.7))));c+=1.1*smoothstep(.0062,.0040,length(q.yz-vec2(.0095,.0085)));}
 else c=vec3(.85,.58,.02);
 float hide=step(vK.x,1.5)+step(4.5,vK.x)*step(vK.x,5.5);if(hide>.5)c*=.90+.20*n3(p*vec3(120.,34.,60.)); // short coat
 diffuseColor.rgb=c*mix(1.,.90+.20*fz,hide)*mix(.34,1.06,pow(vK.y,1.15));}`;
const REACH=520,NEAR=42,LIVE=150;
/** [distance along the trottibike course, side of the road, metres out, how many]: open meadow between Bort and the first houses, and the gaps after them */
const BIKE=[[128,1,13,4],[176,1,20,4],[408,-1,12,4],[462,-1,20,4],[488,1,13,4],[706,1,14,4],[736,-1,15,3],[800,1,16,4],[846,-1,14,4]];
const HERDS=[[480,-1330],[690,-1395],[395,-1120],[255,-930],[420,-880],[150,-250],[340,150],[560,560],[820,960],[420,1300],[900,-1500],[230,-1700]];
const ok=(x,z)=>roadDist(x,z)>5.5&&!built(x,z)&&W.mask[(Math.round((z+3000)/2.5)*1601+Math.round((x+2000)/2.5))*4+2]<40;
export class Cows{
  constructor(scene,data){const r=this.r=mulberry(12);this.list=[];this.S=new THREE.Sphere(new V3(),1.7);
    const put=(x,z,R)=>{for(let t=0;t<14;t++){const a=x+(r()-.5)*R*2,b=z+(r()-.5)*R*2;if(!ok(a,b)||!ok(a+2,b)||!ok(a-2,b)||!ok(a,b+2)||!ok(a,b-2)||this.list.some(c=>Math.hypot(c.x-a,c.z-b)<4.6))continue;
      const gx=height(a+1.5,b)-height(a-1.5,b),gz=height(a,b+1.5)-height(a,b-1.5),q=r(),coat=q<.42?0:q<.62?1:q<.82?2:3;
      this.list.push({x:a,z:b,hx:a,hz:b,yaw:Math.atan2(-gz,gx)+(r()<.5?0:Math.PI)+(r()-.5)*1.1,size:.92+r()*.16,coat,seed:r(),bell:coat===2||r()<.3?0:1+(r()<.45),rate:.92+r()*.17,mode:0,t:r()*6,g:1,look:0,lookT:0,bs:0,bv:0,tug:r(),chin:0,step:0,amp:0,go:0,p:new V3(),sx:0,sz:0,tail:0,ta:r()*6});return 1}};
    const R=W.routes.bike;for(const[s,side,o,n]of BIKE){const i=Math.round(s/2),dx=R.x[i+2]-R.x[i-2],dz=R.z[i+2]-R.z[i-2],l=Math.hypot(dx,dz);for(let k=0;k<n;k++){const q=k?o:8.6;put(R.x[i]-dz/l*side*q,R.z[i]+dx/l*side*q,k?10:2.4)}} // one of each group comes close to the road
    this.first=this.list.length;for(const[x,z]of HERDS)for(let k=0;k<6;k++)put(x,z,32);for(const c of this.list)this.seat(c);
    const n=this.list.length,mat=lam({},{key:'cow',vp:VP,vn:'vec3 cp=position;cow(cp,objectNormal);vP=position;vC=aB.xyw;vK=vec2(k,w.w);',vb:'transformed=cp;',fp:FP,fc:FC}),dm=new THREE.MeshDepthMaterial();
    dm.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+VP).replace('#include <begin_vertex>','#include <begin_vertex>\n{vec3 q=vec3(0.,1.,0.);cow(transformed,q);}')};dm.customProgramCacheKey=()=>'cowd';
    this.lod=['near','far'].map(f=>{const D=data[f],g=new THREE.InstancedBufferGeometry(),at=(k,a,s)=>g.setAttribute(k,new THREE.BufferAttribute(new Float32Array(a),s));at('position',D.p,3);at('normal',D.n,3);at('k',D.k,1);at('w',D.w,4);g.setIndex(D.i);
      const A=['aA','aB','aC'].map(k=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,a);return a}),m=new THREE.InstancedMesh(g,mat,n);m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.customDepthMaterial=dm;m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.count=0;scene.add(m);return{m,A}});
    this.M=new THREE.Matrix4();this.q=new THREE.Quaternion();this.sc=new V3();this.up=new V3(0,1,0);this.rt=new V3()}
  seat(c){const s=Math.sin(c.yaw),k=Math.cos(c.yaw),h=height(c.x,c.z);c.p.set(c.x,h-.02,c.z);c.sz=THREE.MathUtils.clamp((height(c.x+s*.7,c.z+k*.7)-height(c.x-s*.7,c.z-k*.7))/1.4,-.6,.6);c.sx=THREE.MathUtils.clamp((height(c.x+k*.4,c.z-s*.4)-height(c.x-k*.4,c.z+s*.4))/.8,-.7,.7)}
  /** what each cow is doing: tearing grass, taking a few steps, or looking up and chewing. The bell is a pendulum shaken by the head; it sounds at the end of each swing. */
  live(dt,time,cam,snd){const r=Math.random,e=cam.position;this.rt.setFromMatrixColumn(cam.matrixWorld,0);
    for(const c of this.list){const d=c.p.distanceTo(e);if(d>LIVE)continue;c.t-=dt;let kick=0;
      if(c.t<0){const q=r();if(c.mode!==1&&q<.24){c.mode=1;c.t=2.5+r()*4;c.lookT=(r()-.5)*1.5;if(d<26){const a=Math.atan2(e.x-c.x,e.z-c.z)-c.yaw;c.lookT=THREE.MathUtils.clamp(Math.atan2(Math.sin(a),Math.cos(a)),-1.05,1.05)}}else if(q<.55){c.mode=2;c.t=1.6+r()*2.6;c.go=c.yaw+(r()-.5)*.7;const x=c.x+Math.sin(c.go)*1.4,z=c.z+Math.cos(c.go)*1.4;if(Math.hypot(x-c.hx,z-c.hz)>2||!ok(x,z))c.go=Math.atan2(c.hx-c.x,c.hz-c.z)}else{c.mode=0;c.t=3+r()*6;c.lookT=(r()-.5)*.7}}
      const up=c.mode===1,g0=c.g;c.g+=((up?0:1)-c.g)*(1-Math.exp(-dt*2.2));c.look+=((c.mode===2?0:c.lookT)-c.look)*(1-Math.exp(-dt*1.8));
      if(up)c.chin=Math.sin(time*8.2+c.ta)*.022;else{c.tug-=dt;if(c.tug<0){c.tug=.5+r()*.75;kick=r()<.42?(1.8+r()*2.2)*(r()<.5?-1:1):(r()-.5)*.8;if(r()<.3)c.lookT=(r()-.5)*.8}c.chin=Math.max(0,.16-Math.abs(c.tug-.16))*.9} // a tug at the grass
      const w=c.mode===2?1:0;c.amp+=(w*.17-c.amp)*(1-Math.exp(-dt*4));if(c.amp>.01){c.step+=dt*4.4;const a=Math.atan2(Math.sin(c.go-c.yaw),Math.cos(c.go-c.yaw));c.yaw+=THREE.MathUtils.clamp(a,-1,1)*dt*.55;const v=c.amp*1.9*dt;const x=c.x+Math.sin(c.yaw)*v,z=c.z+Math.cos(c.yaw)*v;if(ok(x,z)&&Math.hypot(x-c.hx,z-c.hz)<2.3){c.x=x;c.z=z}this.seat(c);if(r()<dt*2.4)kick+=(r()-.5)*4}
      c.tail=Math.sin(time*1.7+c.ta)*.10+Math.pow(Math.max(0,Math.sin(time*.43+c.ta)),12)*Math.sin(time*6)*.55;
      const W0=c.bell?6.6:5.5,b0=c.bv;c.bv+=(-W0*W0*Math.sin(c.bs)-c.bv*1.7)*dt+kick+(c.g-g0)*-3;c.bs+=c.bv*dt;c.bs=THREE.MathUtils.clamp(c.bs,-.85,.85);
      if(b0*c.bv<0&&Math.abs(c.bs)>.17&&snd&&d<95){const v=1.2*Math.min(1,Math.abs(c.bs)*2.4)/(1+Math.pow(d/15,1.35));snd.ring(c.bell,v,THREE.MathUtils.clamp(this.rt.dot(this.sc.copy(c.p).sub(e))/(d+3),-1,1)*.85,c.rate)}}}
  update(cam,fr){const n=[0,0],e=cam.position;for(const c of this.list){const d=c.p.distanceTo(e);if(d>REACH)continue;this.S.center.copy(c.p).y+=.8;if(d>70&&!fr.intersectsSphere(this.S))continue;const l=d<NEAR?0:1,i=n[l]++,L=this.lod[l];
      this.M.compose(c.p,this.q.setFromAxisAngle(this.up,c.yaw),this.sc.setScalar(c.size));L.m.setMatrixAt(i,this.M);L.A[0].setXYZW(i,c.g,c.look,c.tail,c.bs);L.A[1].setXYZW(i,c.coat,c.seed,c.step,c.amp);L.A[2].setXYZW(i,c.sx,c.sz,c.chin,c.bell?.78:1.08)}
    this.lod.forEach((L,k)=>{L.m.count=n[k];L.m.visible=n[k]>0;if(n[k]){L.m.instanceMatrix.needsUpdate=true;for(const a of L.A)a.needsUpdate=true}})}
}
