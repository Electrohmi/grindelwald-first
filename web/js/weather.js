// Snow: flakes in the air round the viewer. What lies on the ground is one rule for every material (env in world.js); how much of either there is follows U.uSnow and U.uFall.
import * as THREE from 'three';
import {U} from './world.js';
export const SKIES={clear:{snow:0,fall:0},snow:{snow:1,fall:1},white:{snow:1,fall:0}};
export class Snowfall{
  constructor(scene,n){const p=new Float32Array(n*3),a=new Float32Array(n*2);for(let i=0;i<n;i++){p[i*3]=Math.random();p[i*3+1]=Math.random();p[i*3+2]=Math.random();a[i*2]=Math.random();a[i*2+1]=i%5<2?1:i%5<4?2.6:7}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('aS',new THREE.BufferAttribute(a,2));
    this.u={uTime:U.uTime,uFall:U.uFall,uSunCol:U.uSunCol,uH:{value:800},uHole:{value:new THREE.Vector4(0,0,0,0)},uRoof:{value:1}};
    // three nested boxes that travel with the viewer; the flakes in them stay where they are in the world, so one flies past them
    const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:this.u,vertexShader:`attribute vec2 aS;uniform float uTime,uH,uFall,uRoof;uniform vec4 uHole;varying float vA;
      void main(){vec3 B=vec3(11.,9.,11.)*aS.y,w=vec3(.9,-1.35-.7*aS.x,.45)*uTime;w.xz+=vec2(sin(uTime*.9+aS.x*40.),cos(uTime*.7+aS.x*57.))*.35;
       vec3 p=mod(position*B+w-cameraPosition+B*.5,B)-B*.5,q=abs(p)/B*2.;float D=length(p),e=1.-smoothstep(.7,1.,max(q.x,max(q.y,q.z)));
       vA=e*smoothstep(.35,1.3,D)*step(aS.x,uFall)*uRoof*mix(.95,.6,smoothstep(8.,34.,D));if(uHole.w>0.&&distance(p+cameraPosition,uHole.xyz)<uHole.w)vA=0.;
       gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(p,1.);float s=(.022+.022*aS.x)*(aS.y>5.?1.7:1.)*uH*projectionMatrix[1][1]/max(D,.4);vA*=min(1.,s/1.6);gl_PointSize=vA<=.004?0.:clamp(s,1.6,26.);if(vA<=.004)gl_Position=vec4(2.,2.,2.,1.);}`,
      fragmentShader:`varying float vA;uniform vec3 uSunCol;void main(){float d=length(gl_PointCoord-.5)*2.;float a=vA*(1.-smoothstep(.35,1.,d));if(a<.01)discard;gl_FragColor=vec4(vec3(1.05,1.08,1.12)*(.45+.9*max(uSunCol.r,.4)),a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`});
    this.o=new THREE.Points(g,m);this.o.frustumCulled=false;this.o.renderOrder=20;this.o.visible=false;scene.add(this.o)}
  update(H){this.o.visible=U.uFall.value>.01;this.u.uH.value=H*.5}}
