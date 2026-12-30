// What the wheels of the cart and the scooter throw up: dust and grit from gravel, blades from the verge, powder from snow.
// One draw call from one small ring of points. The processor only says where and when a speck starts; the graphics card works out its flight.
import * as THREE from 'three';
import {U,paved,roadDist,TSH} from './world.js';
export const DUST=0,GRIT=1,BLADE=2,POWDER=3;
/** seconds each kind lives at most */
const LIFE=[1.5,.6,.85,1.1],N=420;
const rnd=(a,b)=>a+Math.random()*(b-a),clamp=x=>Math.max(0,Math.min(1,x));
export class Spray{
  constructor(scene,on=true){this.on=on;this.t=0;this.i=0;this.end=0;this.owe=[];const g=this.g=new THREE.BufferGeometry(),mk=n=>new THREE.BufferAttribute(new Float32Array(N*n),n).setUsage(THREE.DynamicDrawUsage);
    this.p=mk(4);this.v=mk(4);this.p.array.fill(-99);g.setAttribute('aP',this.p);g.setAttribute('aV',this.v); // place and hour of birth; speed and kind + chance
    this.u={uT:{value:0},uH:{value:400},uSun:U.uSun,uSunCol:U.uSunCol,uTime:U.uTime,uShade:U.uShade,uNoise:U.uNoise,tSun:{value:null},uSunM:{value:new THREE.Matrix4()}};
    // until the sun has drawn its first shadow: an empty one of the right kind
    {const e=new THREE.DepthTexture(1,1);e.compareFunction=THREE.LessEqualCompare;e.needsUpdate=true;this.u.tSun.value=this.none=e}
    const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:this.u,vertexShader:`attribute vec4 aP,aV;uniform float uT,uH,uTime;uniform sampler2D uNoise;uniform vec3 uSun,uSunCol;uniform highp sampler2DShadow tSun;uniform mat4 uSunM;varying vec4 vC;varying vec3 vK;
      ${TSH}
      void main(){float k=floor(aV.w),r=fract(aV.w),age=uT-aP.w,L=k<.5?${LIFE[0]}*(.55+.45*r):k<1.5?${LIFE[1]}:k<2.5?${LIFE[2]}:${LIFE[3]}*(.5+.5*r),a=age/L;
       gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;vC=vec4(0.);vK=vec3(k,r,age);if(age<0.||a>=1.)return;
       bool puff=k<.5||k>2.5;float drag=puff?2.2:k<1.5?.6:2.4,fall=k<.5?-.5:k<1.5?9.8:k<2.5?4.6:1.5;
       vec3 w=aP.xyz+aV.xyz*(1.-exp(-drag*age))/drag;w.y-=.5*fall*age*age;if(puff)w.xz+=vec2(.35,.18)*age*age;
       vec4 e=viewMatrix*vec4(w,1.);float D=-e.z,size=k<.5?.20+(.75+.6*r)*sqrt(a):k<1.5?.036+.036*r:k<2.5?.13+.09*r:.16+.75*sqrt(a);
       float s=size*uH*projectionMatrix[1][1]/max(D,.1);
       vec3 c=k<.5?mix(vec3(.43,.41,.375),vec3(.56,.53,.49),r):k<1.5?mix(vec3(.24,.22,.19),vec3(.42,.39,.34),r):k<2.5?mix(vec3(.10,.17,.035),vec3(.24,.27,.07),r):vec3(.86,.90,.96);
       vec2 sh=terrainShade(w);{vec4 q=uSunM*vec4(w,1.);q.xyz/=q.w;if(all(greaterThan(q.xyz,vec3(0.)))&&all(lessThan(q.xyz,vec3(1.))))sh.x*=texture(tSun,q.xyz-vec3(0.,0.,.0006));} // in the shade of a tree dust does not shine
      vC.rgb=c*(uSunCol*sh.x*(.35+.75*uSun.y)+vec3(.29,.32,.37)*min(sh.y,2.2));
       // nothing covers the view when the camera comes through it
       vC.a=(k<.5?.60:k>2.5?.8:1.)*(puff?smoothstep(0.,.10,a)*(1.-a)*(1.-a):1.-smoothstep(.75,1.,a))*smoothstep(puff?.7:.35,puff?2.:.7,D)*min(1.,s/1.4);
       if(vC.a<.006)return;gl_PointSize=clamp(s,1.4,uH*.42);gl_Position=projectionMatrix*e;}`,
      fragmentShader:`uniform sampler2D uNoise;varying vec4 vC;varying vec3 vK;void main(){vec2 q=gl_PointCoord*2.-1.;float a=vC.a,d=length(q);
       if(vK.x>1.5&&vK.x<2.5){float t=vK.y*40.+vK.z*(6.+9.*vK.y),x=q.x*cos(t)-q.y*sin(t),y=q.x*sin(t)+q.y*cos(t);if(abs(x+.25*y*y-.12)>.17*(1.-y*y)||abs(y)>1.)discard;}
       else if(vK.x>.5&&vK.x<1.5){if(d>.9)discard;}
       else{float n=texture2D(uNoise,gl_PointCoord*.16+vK.y*7.3).r;a*=smoothstep(.95,.1,d+(n-.5)*1.7)*step(d,1.);if(a<.004)discard;}
       gl_FragColor=vec4(vC.rgb,a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`});
    g.setDrawRange(0,N);
    this.o=new THREE.Points(g,m);this.o.name='spray';this.o.frustumCulled=false;this.o.renderOrder=15;this.o.visible=false;scene.add(this.o)}
  /** forget everything in the air: another ride, another place, or the tape running backwards */
  clear(){this.p.array.fill(-99);this.p.needsUpdate=true;this.end=0;this.owe.length=0}
  one(kind,x,y,z,vx,vy,vz){const i=this.i;this.i=(i+1)%N;this.p.setXYZW(i,x,y,z,this.t);this.v.setXYZW(i,vx,vy,vz,kind+Math.random()*.98);this.p.needsUpdate=this.v.needsUpdate=true;this.end=Math.max(this.end,this.t+LIFE[kind])}
  /** st: the ride, pos: its place, v: the vehicle standing on its wheels (settle), share: 1 = everything, less when the phone is short of time */
  run(dt,st,pos,v,share=1){this.t+=dt;if(!this.on||!v.tyre||dt<=0)return;const s=Math.sin(st.head),c=Math.cos(st.head),V=st.v,pace=clamp((V-2.2)/7),skid=clamp((st.brk&&V>2?.55:0)+(st.slip||0)*.12);if(V<1)return;const F=v.tyre.find(t=>t.z>0),B=v.tyre.find(t=>t.z<=0),slope=(F.h-B.h)/(F.z-B.z);const snow=U.uSnow.value>.5;
    v.tyre.forEach((t,n)=>{const back=t.z<=0,X=pos.x+c*t.x+s*t.z,Z=pos.z-s*t.x+c*t.z,rd=roadDist(X,Z),hard=paved(X,Z)&&rd<2.4,grass=!hard&&rd>2.5,w=(back?1:.35)*share/(v.tyre.length>2&&back?1.5:1);
      const rate=snow?[0,0,0,(44+50*skid)*pace]:hard?[(24+36*skid)*pace,(14+20*skid)*pace,rd>1.2?16*pace:0,0]:grass?[9*pace,3*pace,(64+40*skid)*pace,0]:[(42+44*skid)*pace,(34+40*skid)*pace,0,0];
      for(let k=0;k<4;k++){const q=n*4+k;let o=(this.owe[q]||0)+rate[k]*w*dt;for(;o>=1;o--){const out=t.x?Math.sign(t.x):Math.random()<.5?-1:1,puff=k===DUST||k===POWDER,
          along=puff?V*rnd(.35,.8):V*rnd(.45,.95),side=(puff?rnd(-.25,.8):rnd(-.5,1.5))*out,up=puff?rnd(.7,2.4):rnd(1.1,1.6+V*.17),j=rnd(-.09,.09),b=-rnd(.02,.16);
          this.one(k,X+c*j+s*b,t.h+rnd(.02,.07),Z-s*j+c*b,s*along+c*side,up+along*slope,c*along-s*side)}this.owe[q]=o}})}
  /** H: height of the picture, shadow: that of the sun */
  update(H,shadow){this.u.tSun.value=shadow.map?.depthTexture||this.none;this.u.uSunM.value=shadow.matrix;this.o.visible=this.t<this.end;this.u.uT.value=this.t;this.u.uH.value=H*.5}}
