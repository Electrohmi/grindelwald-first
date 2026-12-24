// Places to walk to: the Bachalpsee, whose water mirrors the mountains, and the First View platform.
import * as THREE from 'three';
import {W,V3,U,FOGF,ground,shore,lam} from './world.js';
import {merge} from './veg.js';
import {bar,box,paint,tint,Track,v3,signpost} from './build.js';

// ---- water: the outlines are the surveyed ones, drawn a few metres wider so that the bank itself cuts the edge
const LV=2266.1;
export class Lakes{
  constructor(R,scene,Q,terrain,sky){Object.assign(this,{R,scene,terrain,sky,k:Q.dpr>1.8?.75:.5});
    this.u={tRef:{value:null},uTM:{value:new THREE.Matrix4()},uMir:{value:0},uZen:sky.u.uZen,uHor:sky.u.uHor};
    const mat=m=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...U,...this.u,uMir:m},
      vertexShader:'varying vec3 vW;varying vec4 vR;uniform mat4 uTM;void main(){vW=position;vR=uTM*vec4(position,1.);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      fragmentShader:FOGF+`varying vec4 vR;uniform sampler2D tRef,uLakeN;uniform vec3 uZen,uHor;uniform float uMir;
      void main(){vec2 p=vW.xz;vec3 V=cameraPosition-vW;float D=length(V);V/=D;
       // nearly still: a breath of wind roughens the water in drifting patches, elsewhere it is a mirror
       float cat=smoothstep(.46,.66,texture2D(uNoise,p/190.+uTime*vec2(.0012,.0007)).r),am=mix(.010,.045,cat);
       vec2 a=texture2D(uNoise,p/2.3+uTime*vec2(.021,.013)).rg,b=texture2D(uNoise,p.yx/5.9-uTime*vec2(.011,.017)).gb,c=texture2D(uNoise,p/17.+uTime*vec2(.004,-.003)).ba;
       vec2 n=((a-.5)*.6*smoothstep(60.,8.,D)+(b-.5)*.9*smoothstep(260.,40.,D)+(c-.5))*am;vec3 N=normalize(vec3(n.x,1.,n.y));
       float cs=max(dot(N,V),0.),F=.022+.978*pow(1.-cs,4.2);vec3 r=reflect(-V,N);r.y=abs(r.y);
       vec3 sk=mix(uHor,uZen,pow(1.-exp(-r.y*4.2),.85));
       if(uMir>.5){vec2 q=vR.xy/vR.w+vec2(dot(n,normalize(vec2(V.z,-V.x))),dot(n,normalize(V.xz))*1.8)*.9;sk=texture2D(tRef,clamp(q,.002,.998)).rgb;}
       else sk=mix(sk,uFogA*.62,smoothstep(.30,.02,r.y)*.6);
       float sd=max(0.,-(texture2D(uLakeN,(p-vec2(-2901.25,-3351.25))/1002.5).a*255.-128.)/4.);float dp=.10+.02*sd+.0035*sd*sd+4.*smoothstep(8.,31.,sd);
       vec2 ts=terrainShade(vW);vec3 deep=mix(vec3(.060,.105,.070),vec3(.012,.060,.082),smoothstep(.2,2.4,dp))*(.35+.75*ts.r);
       float al=1.-exp(-dp*1.35/max(cs,.25));vec3 col=mix(deep*al,sk,F);float o=mix(al,1.,F);
       col+=uSunCol*pow(max(dot(r,uSun),0.),900.)*6.*ts.r;
       col+=vec3(.5,.54,.55)*smoothstep(.55,.0,sd)*smoothstep(.45,.7,texture2D(uNoise,p/1.7+uTime*.02).g)*.12; // the water licks at the stones
       o*=smoothstep(.15,1.5,sd); // thins out along the smooth outline, before it meets the facets of the bank
       vec3 h=haze(col/max(mix(al,1.,F),.02),vW);gl_FragColor=vec4(h,o);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
      }`});
    this.m=W.lake.lakes.map((l,i)=>{const g=new THREE.ShapeGeometry(new THREE.Shape(l.p.map(([x,z])=>new THREE.Vector2(x,z)))),P=g.attributes.position;for(let k=0;k<P.count;k++)P.setXYZ(k,P.getX(k),l.y,P.getY(k));g.computeBoundingSphere();
      const M=mat(i?{value:0}:this.u.uMir);M.side=THREE.DoubleSide;M.polygonOffset=true;M.polygonOffsetFactor=-2;M.polygonOffsetUnits=-4;const o=new THREE.Mesh(g,M);o.renderOrder=2;scene.add(o);return o});
    this.cam=new THREE.PerspectiveCamera();this.fr=new THREE.Frustum();this.pm=new THREE.Matrix4();this.mid=this.m[0].geometry.boundingSphere}
  /** draw the mountains as the water sees them; only while the lake is near and in view. show: what may appear in the mirror */
  update(cam,fr,show){const c=cam.position,d=c.distanceTo(this.mid.center)-this.mid.radius,on=d<500&&c.y>LV+.2&&c.y<LV+260&&!!this.sky.sun.shadow.map&&fr.intersectsSphere(this.mid);this.on=on;this.u.uMir.value=on?1:0;if(!on)return;
    const R=this.R,s=R.getDrawingBufferSize(new THREE.Vector2()),w=Math.round(s.x*this.k),h=Math.round(s.y*this.k);if(!this.rt)this.rt=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType});if(this.rt.width!==w||this.rt.height!==h)this.rt.setSize(w,h);this.u.tRef.value=this.rt.texture;
    const m=this.cam,f=new V3(0,0,-1).applyQuaternion(cam.quaternion),u=new V3(0,1,0).applyQuaternion(cam.quaternion);m.position.set(c.x,2*LV-c.y,c.z);m.up.set(u.x,-u.y,u.z);m.lookAt(c.x+f.x,2*LV-c.y-f.y,c.z+f.z);m.near=cam.near;m.far=cam.far;m.updateMatrixWorld();m.projectionMatrix.copy(cam.projectionMatrix);
    this.pm.multiplyMatrices(m.projectionMatrix,m.matrixWorldInverse);this.u.uTM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(this.pm);this.fr.setFromProjectionMatrix(this.pm);this.terrain.update(m,this.fr);
    // near plane = the water, so that nothing below it gets in the way
    const P=m.projectionMatrix,e=P.elements,pl=new THREE.Plane(new V3(0,1,0),-(LV-.12)).applyMatrix4(m.matrixWorldInverse),v=new THREE.Vector4(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant),q=new THREE.Vector4((Math.sign(v.x)+e[8])/e[0],(Math.sign(v.y)+e[9])/e[5],-1,(1+e[10])/e[14]);v.multiplyScalar(2/v.dot(q));e[2]=v.x;e[6]=v.y;e[10]=v.z+1;e[14]=v.w;m.projectionMatrixInverse.copy(P).invert();
    const off=[];for(const o of this.scene.children)if(o.visible&&!o.isLight&&!show.includes(o)){o.visible=false;off.push(o)}
    const sh=R.shadowMap.autoUpdate,t=R.getRenderTarget();R.shadowMap.autoUpdate=false;R.setRenderTarget(this.rt);R.clear();R.render(this.scene,m);R.setRenderTarget(t);R.shadowMap.autoUpdate=sh;for(const o of off)o.visible=true}}

/** the walk along the lake: starts on the north-western shore with the Schreckhorn straight ahead across the water */
export function lakeWalk(){const p=W.lake.trail.slice().reverse().map(([x,z])=>v3(x,ground(x,z),z)),T=new Track(p),q=new V3(),d=new V3();
  return{T,face:.80,floor:ground,roam:s=>[-7,7],free:(x,z)=>shore(x,z)>.9}}

// ---- First View (opened in 2023), after the operator's photos and the 10 cm aerial photo: a round concrete core with a crown of upright bars,
// concrete steps up its north-east side, and seven pointed grating blades that lead down round it, from the north over the west to the south.
const CX=26.8,CZ=-1860.8,Y0=2185.4,DROP=.17,R0=2.05,N=7,SEG=Math.PI/6;
const at=(r,a,y=0)=>v3(CX-Math.sin(a)*r,y,CZ-Math.cos(a)*r); // a: from the north towards the west
const step=a=>Y0-DROP*Math.floor(Math.max(0,Math.min(N-.001,a/SEG)));
const LANE=[[55,2173.9,-1801],[56.6,2174.55,-1811],[57.4,2175.5,-1822],[56.4,2176.1,-1830],[54,2176.7,-1836],[50.5,2177.5,-1841.5],[46,2178.4,-1845],[40,2180.2,-1851],[36.6,2181.5,-1855.4],[34.6,2182.3,-1858.4]]; // swissALTI3D 0.5 m
export function firstView(scene){const STEEL=0x9aa3a8,ZINC=0xb4bcc0,CONC=0xb9b7b0,out=[],V={},net=[],deck=[],dy=(q,h)=>v3(q.x,q.y+h,q.z);
  const cr=new THREE.CatmullRomCurve3([[34.6,-1858.4],[33.4,-1861.6],[31.2,-1864.0],[28.6,-1864.75]].map(([x,z])=>v3(x,0,z))).getSpacedPoints(24),yA=2182.35;cr.forEach((q,i)=>q.y=yA+(Y0-yA)*i/24);
  const lane=new THREE.CatmullRomCurve3(LANE.map(q=>v3(...q))).getSpacedPoints(70),p=[...lane.slice(0,-1),...cr.slice(0,-1)];for(let a=.02;a<=SEG*6.72;a+=.05)p.push(at(3.35,a,step(a)));
  const T=new Track(p),sR=T.s[69],sB=T.s[93];
  for(let i=0;i<12;i++){const a=cr[i*2],b=cr[i*2+2],m=a.clone().lerp(b,.5);out.push(box(2.3,2.6,a.distanceTo(b)+.10,0,0,0,CONC).applyMatrix4(new THREE.Matrix4().makeRotationY(Math.atan2(b.x-a.x,b.z-a.z)).setPosition(m.x,m.y-1.3,m.z)))}
  out.push(box(2.1,2.6,2.6,27.72,Y0-1.3,-1864.2,CONC)); // landing between the steps and the first blade
  // core and crown
  const top=Y0+.38;out.push(tint(new THREE.CylinderGeometry(R0,R0,9,48).translate(CX,top-4.5,CZ),CONC));
  for(let k=0;k<72;k++){const a=k/72*Math.PI*2,b=(k+1)/72*Math.PI*2,c=at(R0+.03,a,top);out.push(bar(dy(c,-.38),dy(c,1.35),.014,ZINC,5));for(const[h,r]of[[1.35,.026],[-.30,.018]])out.push(bar(dy(c,h),at(R0+.03,b,top+h),r,ZINC,6))}
  // railing: posts, a round handrail and wire mesh
  const rail=(L,h=1.12)=>L.forEach((a,i)=>{out.push(bar(dy(a,-.12),dy(a,h),.028,STEEL,6));const b=L[i+1];if(!b)return;out.push(bar(dy(a,h),dy(b,h),.027,ZINC,8));for(const k of[.10,h-.10])out.push(bar(dy(a,k),dy(b,k),.012,STEEL,5));net.push([dy(a,.10),dy(b,.10),dy(b,h-.10),dy(a,h-.10)])});
  for(let k=0;k<N;k++){const a0=k*SEG,h=Y0-DROP*k,r0=4.25,r1=5.6,A=at(R0-.02,a0,h),B=at(R0-.02,a0+SEG,h),D=at(r0,a0-.02,h),E=at(r1,a0+SEG*.86,h),G=at(r0+.02,a0+SEG,h); // the outer edge runs out to a point, then steps back to the next blade
    deck.push(A,D,E,A,E,G,A,G,B);for(const[q,w]of[[A,D],[D,E],[E,G],[G,B]])out.push(bar(dy(q,-.10),dy(w,-.10),.07,ZINC,6));rail([D,D.clone().lerp(E,.5),E,G]);
    const m=at(4.3,a0+SEG*.7,h-.14);out.push(bar(m,at(R0-.1,a0+SEG*.5,h-2.6),.08,ZINC,10),bar(at(R0-.1,a0+SEG*.5,h-.16),m,.06,ZINC,8))}
  {const a=N*SEG,h=Y0-DROP*(N-1);rail([at(R0+.15,a,h),at(4.27,a,h)])}
  {const a=[],b=[];cr.forEach((q,i)=>{if(i%4)return;const n=cr[Math.min(24,i+1)].clone().sub(cr[Math.max(0,i-1)]).setY(0).normalize();a.push(q.clone().add(v3(n.z,0,-n.x).multiplyScalar(1.08)));b.push(q.clone().add(v3(-n.z,0,n.x).multiplyScalar(1.08)))});b.push(v3(26.85,Y0,-1865.4));a.push(at(R0+.1,-.75,Y0));rail(a);rail(b)}
  const tex=f=>{const c=document.createElement('canvas');c.width=c.height=128;f(c.getContext('2d'));const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t};
  const put=(P,uv,mat,sh)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P.flatMap(q=>[q.x,q.y,q.z]),3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();const m=new THREE.Mesh(g,mat);m.castShadow=sh;m.receiveShadow=true;scene.add(m);return m};
  put(deck,deck.flatMap(q=>[q.x/.5,q.z/.5]),lam({map:tex(g=>{g.fillStyle='#a4adb1';g.fillRect(0,0,128,128);for(let i=0;i<8;i++)for(let j=0;j<8;j++)g.clearRect(i*16+3,j*16+3,11,11)}),alphaTest:.45,side:THREE.DoubleSide},{key:'blade',fn:'normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);'}),true);
  {const P=[],uv=[];for(const[a,b,c,d]of net){const w=Math.hypot(b.x-a.x,b.z-a.z)/.24;P.push(a,b,c,a,c,d);uv.push(0,0,w,0,w,3.8,0,0,w,3.8,0,3.8)}
   put(P,uv,lam({map:tex(g=>{g.lineWidth=5;g.strokeStyle='rgba(205,212,216,.95)';for(let k=-128;k<256;k+=32){g.beginPath();g.moveTo(k,0);g.lineTo(k+128,128);g.moveTo(k+128,0);g.lineTo(k,128);g.stroke()}}),transparent:true,depthWrite:false,side:THREE.DoubleSide},{key:'net',fn:'normal=normalize((viewMatrix*vec4(0.,.8,0.,0.)).xyz)*.6+normal*.4;'}),false).renderOrder=3}
  for(let i=0;i<out.length;i+=900){const q=new THREE.Mesh(merge(out.slice(i,i+900)),paint({roughness:.5,metalness:.25}));q.castShadow=q.receiveShadow=true;scene.add(q)}
  signpost(scene,58.6,-1806,-.6,'First View','Aussichtsplattform');
  const ang=(x,z)=>{const a=Math.atan2(CX-x,CZ-z);return a<-.6?a+Math.PI*2:a};
  return{T,sR,sB,floor:(x,z,s)=>s<sR?Math.max(ground(x,z),T.at(s,V.t??=new V3()).y-.12):s<sB?T.at(s,V.t??=new V3()).y:step(ang(x,z)),roam:s=>{const k=Math.max(0,Math.min(1,(sR-s)/4));return[-.68-1.9*k,.68+1.9*k]}}}
