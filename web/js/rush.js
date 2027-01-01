// Motion blur for the fast rides: towards the edges the picture is drawn out along the direction of travel, the more the faster one goes. The middle, where one looks, and the rider stay sharp.
// Drawn over the finished picture as a ring with a hole, so the middle costs nothing; nothing at all below the speed where it starts, or when the phone is short of time. ?blur=0 turns it off.
import * as THREE from 'three';
import {V3} from './world.js';
const HOLE=.42,N=40,ramp=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
export class Rush{
  constructor(on=true){this.on=on&&!matchMedia('(prefers-reduced-motion:reduce)').matches;this.k=0;this.d=new V3();this.was=new V3(1e9,0,0);this.p=new V3();this.c=new V3();
    this.u={T:{value:null},c:{value:new THREE.Vector2()},k:{value:0},me:{value:new THREE.Vector4(0,-.5,.5,.5)},px:{value:new THREE.Vector2()}};
    const g=new THREE.BufferGeometry(),p=[],ix=[];for(let i=0;i<N;i++){const a=i/N*2*Math.PI;p.push(Math.cos(a)*HOLE,Math.sin(a)*HOLE,0,Math.cos(a)*4,Math.sin(a)*4,0);const q=i*2,r=(i+1)%N*2;ix.push(q,q+1,r,r,q+1,r+1)}
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);
    this.q=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:this.u,transparent:true,depthTest:false,depthWrite:false,toneMapped:false,vertexShader:'uniform vec2 c;varying vec2 v;void main(){v=c+position.xy;gl_Position=vec4(v,0.,1.);}',
      fragmentShader:`uniform sampler2D T;uniform vec2 c,px;uniform float k;uniform vec4 me;varying vec2 v;
void main(){vec2 d=v-c;float r=length(d),w=k*smoothstep(${HOLE},1.25,r)*smoothstep(1.,1.7,length((v-me.xy)/me.zw))*mix(1.,.3,smoothstep(.0,.35,d.y));vec2 s=d*w*.5;float len=length(s*px);if(len<1.)discard;
 // (above the horizon stands what is far away and hardly moves)
 // the samples start a little differently from point to point, which hides that they are few
 float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec3 a=vec3(0.);for(int i=0;i<7;i++)a+=texture2D(T,(v-s*((float(i)+j)/7.-.5))*.5+.5).rgb;
 gl_FragColor=vec4(a/7.,smoothstep(1.,4.,len));}`}));this.q.frustumCulled=false;this.s=new THREE.Scene();this.s.add(this.q);this.e=new THREE.Camera()}
  /** after each picture. go: a fast ride is under way, me: the place of the rider, first: seen through the rider's eyes, share: 0 = the phone has no time for it */
  draw(R,cam,dt,go,me,first,share){if(!this.on)return;const D=this.p.copy(cam.position).sub(this.was),L=D.length();this.was.copy(cam.position);
    const v=dt>0&&L<4?L/dt:0,want=go&&dt>0?ramp(5,20,v)*share:0;this.k+=(want-this.k)*(1-Math.exp(-dt*(want>this.k?3:6)));if(L>=4||!go)this.k=0;
    if(this.k<.03){if(this.f&&!go){this.f.dispose();this.f=null}return}
    if(L>1e-4)this.d.lerp(D.divideScalar(L),1-Math.exp(-dt*6)).normalize();
    // the point all things come from; looking far to the side there is none in the picture, and a ring would be wrong
    const c=this.c.copy(this.d).transformDirection(cam.matrixWorldInverse);if(c.z>-.5)return;const P=cam.projectionMatrix.elements;const m=x=>Math.max(-.35,Math.min(.35,x));this.u.c.value.set(m(-c.x/c.z*P[0]),m(-c.y/c.z*P[5])); // in a bend it swings far out: the middle stays sharp all the same
    if(first)this.u.me.value.set(0,-1.1,1.1,.62);else{c.copy(me);c.y+=.85;c.applyMatrix4(cam.matrixWorldInverse);const z=Math.max(.8,-c.z);this.u.me.value.set(c.x/z*P[0],c.y/z*P[5],1.05/z*P[0],1.25/z*P[5])}
    const z=R.getDrawingBufferSize(this.u.px.value);if(!this.f||this.f.image.width!==z.x||this.f.image.height!==z.y){this.f?.dispose();this.f=new THREE.FramebufferTexture(z.x,z.y);this.f.minFilter=this.f.magFilter=THREE.LinearFilter;this.u.T.value=this.f}
    z.multiplyScalar(.5);R.copyFramebufferToTexture(this.f);this.u.k.value=this.k*.16;const a=R.autoClear;R.autoClear=false;R.render(this.s,this.e);R.autoClear=a}}
