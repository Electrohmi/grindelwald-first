// Places to walk to: the Bachalpsee, whose water mirrors the mountains, and the First View platform.
import * as THREE from 'three';
import {W,V3,U,FOGF,ground,shore,lam} from './world.js';
import {merge} from './veg.js';
import {blades} from './roof.js';
import {ROCK} from './cliff.js';
import {bench,inHut,lakeBenches,onBench} from './hut.js';
import {bar,box,paint,tint,Track,v3,signpost} from './build.js';

// ---- water: the outlines are the surveyed ones, drawn a few metres wider so that the bank itself cuts the edge
export class Lakes{
  constructor(R,scene,Q,terrain,sky){Object.assign(this,{R,scene,terrain,sky,k:Q.dpr>1.8?.75:.5});
    this.u={uZen:sky.u.uZen,uHor:sky.u.uHor};
    const mat=m=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...U,...this.u,...m},
      vertexShader:'varying vec3 vW;varying vec4 vR,vS;uniform mat4 uTM;void main(){vW=position;vR=uTM*vec4(position,1.);vS=uTM*vec4(mix(position,vec3(cameraPosition.x,position.y,cameraPosition.z),.03),1.);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      fragmentShader:FOGF+`varying vec4 vR,vS;uniform sampler2D tRef,uLakeN;uniform vec3 uZen,uHor;uniform float uMir;
      void main(){vec2 p=vW.xz;vec3 V=cameraPosition-vW;float D=length(V);V/=D;
       // nearly still: a breath of wind roughens the water in drifting patches, elsewhere it is a mirror
       float cat=smoothstep(.46,.66,texture2D(uNoise,p/190.+uTime*vec2(.0012,.0007)).r),am=mix(.010,.045,cat);
       vec2 a=texture2D(uNoise,p/2.3+uTime*vec2(.021,.013)).rg,b=texture2D(uNoise,p.yx/5.9-uTime*vec2(.011,.017)).gb,c=texture2D(uNoise,p/17.+uTime*vec2(.004,-.003)).ba;
       vec2 n=((a-.5)*.6*smoothstep(60.,8.,D)+(b-.5)*.9*smoothstep(260.,40.,D)+(c-.5))*am;vec3 N=normalize(vec3(n.x,1.,n.y));
       float cs=max(dot(N,V),0.),F=.022+.978*pow(1.-cs,4.2);vec3 r=reflect(-V,N);r.y=abs(r.y);
       vec3 sk=mix(uHor,uZen,pow(1.-exp(-r.y*4.2),.85));
       if(uMir>.5){vec2 q0=vR.xy/vR.w,q=q0+normalize(vS.xy/vS.w-q0+1e-7)*3./vec2(textureSize(tRef,0))+vec2(dot(n,normalize(vec2(V.z,-V.x))),dot(n,normalize(V.xz))*1.8)*.9;sk=texture2D(tRef,clamp(q,.002,.998)).rgb;}
       else sk=mix(sk,uFogA*.62,smoothstep(.30,.02,r.y)*.6);
       float sd=max(0.,-(texture2D(uLakeN,(p-vec2(-2900.625,-3350.625))/1001.25).a*255.-128.)/4.);float dp=.10+.02*sd+.0035*sd*sd+4.*smoothstep(8.,31.,sd);
       vec2 ts=terrainShade(vW);vec3 deep=mix(vec3(.060,.105,.070),vec3(.012,.060,.082),smoothstep(.2,2.4,dp))*(.35+.75*ts.r);
       float al=1.-exp(-dp*1.35/max(cs,.25));vec3 col=mix(deep*al,sk,F);float o=mix(al,1.,F);
       col+=uSunCol*pow(max(dot(r,uSun),0.),900.)*6.*ts.r;
       col+=vec3(.5,.54,.55)*smoothstep(.55,.0,sd)*smoothstep(.45,.7,texture2D(uNoise,p/1.7+uTime*.02).g)*.12; // the water licks at the stones
       o*=smoothstep(.15,1.5,sd); // thins out along the smooth outline, before it meets the facets of the bank
       vec3 h=haze(col/max(mix(al,1.,F),.02),vW);gl_FragColor=vec4(h,o);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
      }`});
    // each lake has a mirror of its own, at its own level
    this.m=W.lake.lakes.map(l=>{const g=new THREE.ShapeGeometry(new THREE.Shape(l.p.map(([x,z])=>new THREE.Vector2(x,z)))),P=g.attributes.position;for(let k=0;k<P.count;k++)P.setXYZ(k,P.getX(k),l.y,P.getY(k));g.computeBoundingSphere();
      const u={tRef:{value:null},uTM:{value:new THREE.Matrix4()},uMir:{value:0}},M=mat(u);M.side=THREE.DoubleSide;M.polygonOffset=true;M.polygonOffsetFactor=-2;M.polygonOffsetUnits=-4;const o=new THREE.Mesh(g,M);o.renderOrder=2;scene.add(o);return{o,u,y:l.y,ball:g.boundingSphere,at:-1}});this.n=0;
    this.cam=new THREE.PerspectiveCamera();this.fr=new THREE.Frustum();this.pm=new THREE.Matrix4()}
  /** draw the mountains as the water sees them; only while a lake is near and in view. With both in view they take turns, one a frame: the picture is laid on the water from where it was taken. show: what may appear in the mirror */
  update(cam,fr,show){const c=cam.position,ok=!!this.sky.sun.shadow.map,see=this.m.filter(l=>ok&&c.distanceTo(l.ball.center)-l.ball.radius<500&&c.y>l.y+.2&&c.y<l.y+260&&fr.intersectsSphere(l.ball));this.on=see.length>0;this.n++;for(const l of this.m)if(!see.includes(l)){l.at=-1;l.u.uMir.value=0}
    const fresh=see.filter(l=>l.at<0);for(const l of fresh.length?fresh:see.sort((a,b)=>a.at-b.at).slice(0,1)){l.at=this.n;l.u.uMir.value=1;this.draw(l,cam,show)}}
  draw(l,cam,show){const c=cam.position,LV=l.y;
    const R=this.R,s=R.getDrawingBufferSize(new THREE.Vector2()),w=Math.round(s.x*this.k),h=Math.round(s.y*this.k);if(!l.rt)l.rt=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType});if(l.rt.width!==w||l.rt.height!==h)l.rt.setSize(w,h);l.u.tRef.value=l.rt.texture;
    const m=this.cam,f=new V3(0,0,-1).applyQuaternion(cam.quaternion),u=new V3(0,1,0).applyQuaternion(cam.quaternion);m.position.set(c.x,2*LV-c.y,c.z);m.up.set(u.x,-u.y,u.z);m.lookAt(c.x+f.x,2*LV-c.y-f.y,c.z+f.z);m.near=cam.near;m.far=cam.far;m.updateMatrixWorld();m.projectionMatrix.copy(cam.projectionMatrix);
    this.pm.multiplyMatrices(m.projectionMatrix,m.matrixWorldInverse);l.u.uTM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(this.pm);this.fr.setFromProjectionMatrix(this.pm);this.terrain.update(m,this.fr);
    // near plane = the water, so that nothing below it gets in the way
    const P=m.projectionMatrix,e=P.elements,pl=new THREE.Plane(new V3(0,1,0),-(LV-.12)).applyMatrix4(m.matrixWorldInverse),v=new THREE.Vector4(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant),q=new THREE.Vector4((Math.sign(v.x)+e[8])/e[0],(Math.sign(v.y)+e[9])/e[5],-1,(1+e[10])/e[14]);v.multiplyScalar(2/v.dot(q));e[2]=v.x;e[6]=v.y;e[10]=v.z+1;e[14]=v.w;m.projectionMatrixInverse.copy(P).invert();
    const off=[];for(const o of this.scene.children)if(o.visible&&!o.isLight&&!show.includes(o)){o.visible=false;off.push(o)}
    const sh=R.shadowMap.autoUpdate,t=R.getRenderTarget();R.shadowMap.autoUpdate=false;R.setRenderTarget(l.rt);R.clear();R.render(this.scene,m);R.setRenderTarget(t);R.shadowMap.autoUpdate=sh;for(const o of off)o.visible=true}}

/** the walk along the lake, on the real gravel path (tools/lake.py): from the First side past the stone hut, along the shore and up to the bend above the north-west end */
const lakeSq=(x,z)=>x>-2850&&x<-1950&&z>-3300&&z<-2400;
export function lakeWalk(){const T=new Track(W.lake.trail.map(([x,z])=>v3(x,ground(x,z),z))),q=new V3();let hut=0,m=1e9;T.s.forEach(s=>{T.at(s,q);const d=Math.hypot(q.x+2152,q.z+2748);if(d<m){m=d;hut=s}});
  lakeBenches(T);
  // one may go anywhere on the finely surveyed square, but not into the water, a building or up a rock face
  const B=W.houses.filter(h=>lakeSq(...h.o)&&Math.hypot(h.o[0]+2149.4,h.o[1]+2755.1)>8).map(h=>{const v=h.v,p=[];for(let i=0;i<v.length;i+=3)p.push([h.o[0]+v[i]/100,h.o[1]+v[i+1]/100]);return{x:h.o[0],z:h.o[1],r:Math.max(...p.map(([x,z])=>Math.hypot(x-h.o[0],z-h.o[1])))+.4}});
  return{T,hut,open:true,floor:ground,inside:lakeSq,free:(x,z)=>lakeSq(x,z)&&shore(x,z)>.9&&!inHut(x,z,.35)&&!onBench(x,z)&&!B.some(b=>Math.hypot(x-b.x,z-b.z)<b.r)&&Math.hypot(ground(x+1,z)-ground(x-1,z),ground(x,z+1)-ground(x,z-1))<2.1}}

// ---- First View (opened in 2023), after the operator's photos and the 10 cm aerial photo: a round concrete core with a crown of upright bars,
// concrete steps up its north-east side, and seven pointed grating blades that lead down round it, from the north over the west to the south.
// Position and heights: swissSURFACE3D and swissALTI3D, 0.5 m (core 2185.3 m, crown 2186.5 m, first blade 2185.0 m, last 2184.0 m).
const CX=26.8,CZ=-1861.6,Y0=2185.0,DROP=.165,R0=2.1,N=7,SEG=Math.PI/6;
const at=(r,a,y=0)=>v3(CX-Math.sin(a)*r,y,CZ-Math.cos(a)*r); // a: from the north towards the west
const step=a=>Y0-DROP*Math.floor(Math.max(0,Math.min(N-.001,a/SEG)));
const FOOT=4,LOW=7,STOP=1.85,EIGER=-.363; // the walk begins a few steps before the concrete, ends on the western blade, and looks at the Eiger from there
export function firstView(scene,grass=1){const STEEL=0x9aa3a8,ZINC=0xb4bcc0,CONC=0xb9b7b0,out=[],V={},net=[],deck=[],dy=(q,h)=>v3(q.x,q.y+h,q.z);
  const CR=[[34.6,-1858.4],[34.5,-1861.6],[33.3,-1864.5],[31.2,-1865],[28.9,-1865]],cr=new THREE.CatmullRomCurve3(CR.map(([x,z])=>v3(x,0,z))).getSpacedPoints(24),yA=2182.35,yB=2183.58,I=14;cr.forEach((q,i)=>q.y=i<I?yA+(yB-yA)*Math.min(1,i/(I-4)):yB+(Y0-yB)*(i-I)/(24-I));
  const p=cr.slice(FOOT,-1);for(let a=.02;a<=SEG*6.72;a+=.05)p.push(at(3.35,a,step(a)));
  const T=new Track(p),sR=T.s[LOW-FOOT],sB=T.s[24-FOOT],stop=T.s[24-FOOT+Math.round((STOP-.02)/.05)];
  for(let i=LOW;i<24;i++){const a=cr[i],b=cr[i+1],m=a.clone().lerp(b,.5),y=Math.max(a.y,b.y);out.push(box(2.3,1.5,a.distanceTo(b)+(i<I?.14:.03),0,0,0,CONC).applyMatrix4(new THREE.Matrix4().makeRotationY(Math.atan2(b.x-a.x,b.z-a.z)).setPosition(m.x,y-.75-(i<I?.01:0),m.z)))}
  out.push(box(2.2,1.6,2.5,27.85,Y0-.8,-1864.85,CONC)); // landing between the steps and the first blade
  // core and crown
  const top=2185.3,open=a=>a>.02&&a<.62; // the crown is open towards the first blade
  out.push(tint(new THREE.CylinderGeometry(R0,R0,4,48).translate(CX,top-2,CZ),CONC));
  for(let k=0;k<78;k++){const a=k/78*Math.PI*2,b=(k+1)/78*Math.PI*2;if(open(a))continue;const c=at(R0+.03,a,top);out.push(bar(dy(c,-.34),dy(c,1.2),.014,ZINC,5));for(const[h,r]of[[1.2,.026],[-.30,.018]])out.push(bar(dy(c,h),at(R0+.03,b,top+h),r,ZINC,6))}
  // the rock it stands on, from the half-metre survey: the 2.5 m ground is too coarse for this knob
  {const K=W.lake.knob,P=[],D=[],X=[];for(let j=0;j<K.h;j++)for(let i=0;i<K.w;i++){const k=j*K.w+i,x=K.x+i*K.d,z=K.z+j*K.d;let y=2150+K.y[k]/100-.06;const r=Math.hypot(x-CX,z-CZ),e=Math.min(i,j,K.w-1-i,K.h-1-j);
      if(r<6.3)y=Math.min(y,step((Math.atan2(CX-x,CZ-z)+Math.PI*2)%(Math.PI*2))-.55);for(const q of cr)if(Math.hypot(q.x-x,q.z-z)<1.7)y=Math.min(y,q.y-.22);if(e<2)y-=.25*(2-e);
      const h=Math.sin(x*12.9+z*78.2)*43758.5,f=h-Math.floor(h);P.push(x+(f-.5)*.16,y,z+((f*7)%1-.5)*.16);D.push(f*.5);}
    // seen from above the survey only knows the brow. Below it the rock leans back over the cliff walk, to the face that stands behind the path (cliff.js); a curtain straight down would be a pillar in front of the path
    const E=new Map(),tri=(a,b,c)=>{if(Math.min(P[a*3+1],P[b*3+1],P[c*3+1])<2176)return;X.push(a,b,c);for(const[p,q]of[[a,b],[b,c],[c,a]])if(!E.delete(q+'_'+p))E.set(p+'_'+q,[p,q])};for(let j=1;j<K.h;j++)for(let i=1;i<K.w;i++){const k=j*K.w+i,a=k-K.w-1,c=k-K.w,d=k-1;tri(a,d,c);tri(c,d,k)}
    const w=W.routes.walk,R=8,lip=new Map(),rim=k=>{const i=k%K.w,j=k/K.w|0;return!i||!j||i===K.w-1||j===K.h-1},under=k=>{if(lip.has(k))return lip.get(k);const x=P[k*3],y=P[k*3+1],z=P[k*3+2],L=[k];let b=0,bd=1e9;for(let i=0;i<w.x.length;i++){const d=Math.hypot(w.x[i]-x,w.z[i]-z);if(d<bd){bd=d;b=i}}
      const ix=33-w.x[b],iz=-1857-w.z[b],l=Math.hypot(ix,iz),tx=w.x[b]+ix/l*4.6,tz=w.z[b]+iz/l*4.6,ty=w.y[b]+4.6;for(let i=1;i<=R;i++){const t=i/R,h=Math.pow(t,1.7),q=Math.sin(k*12.9+i*78.2)*43758.5,f=q-Math.floor(q),e=(f-.5)*.5*(1-t);L.push(P.length/3);P.push(x+(tx-x)*h+e,y+(ty-y)*t+((f*7)%1-.5)*.35,z+(tz-z)*h+e*.6);D.push(.25+f*.5)}lip.set(k,L);return L};
    for(const[a,b]of[...E.values()]){if(rim(a)&&rim(b))continue;const A=under(a),B=under(b);for(let i=0;i<R;i++)X.push(B[i],A[i],A[i+1],B[i],A[i+1],B[i+1])}
    const n=P.length/3,G=new Float32Array(n);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(X);g.computeVertexNormals();const N=g.attributes.normal.array;for(let k=0;k<n;k++)G[k]=Math.max(0,(N[k*3+1]-.74)*3.2)*(Math.hypot(P[k*3]-CX,P[k*3+2]-CZ)<6?.35:1);g.setAttribute('aD',new THREE.Float32BufferAttribute(D,1));g.setAttribute('aS',new THREE.BufferAttribute(G,1));const m=new THREE.Mesh(g,ROCK.m);m.receiveShadow=m.castShadow=true;scene.add(m);
    const P3=[];let area=0;for(let i=0;i<X.length;i+=3){const t=[0,1,2].map(k=>X[i+k]),q=t.map(k=>[P[k*3],P[k*3+1],P[k*3+2]]),[x,,z]=q[0];if(q[0][1]<2179||t.some(k=>N[k*3+1]<.78)||Math.hypot(x-CX,z-CZ)<5.9||cr.some((c,i)=>i>LOW-2&&Math.hypot(c.x-x,c.z-z)<1.45))continue;const a=Math.abs((q[1][0]-q[0][0])*(q[2][2]-q[0][2])-(q[1][2]-q[0][2])*(q[2][0]-q[0][0]))/2;area+=a;P3.push([a,q])}
    blades(scene,P3,Math.round(Math.min(5200,area*60)*grass))}
  // railing: posts, a round handrail and wire mesh
  const rail=(L,h=1.12)=>L.forEach((a,i)=>{out.push(bar(dy(a,-.12),dy(a,h),.028,STEEL,6));const b=L[i+1];if(!b)return;out.push(bar(dy(a,h),dy(b,h),.027,ZINC,8));for(const k of[.10,h-.10])out.push(bar(dy(a,k),dy(b,k),.012,STEEL,5));net.push([dy(a,.10),dy(b,.10),dy(b,h-.10),dy(a,h-.10)])});
  for(let k=0;k<N;k++){const a0=k*SEG,h=Y0-DROP*k,r0=4.25,r1=5.6,A=at(R0-.02,a0,h),B=at(R0-.02,a0+SEG,h),D=at(r0,a0-.02,h),E=at(r1,a0+SEG*.86,h),G=at(r0+.02,a0+SEG,h); // the outer edge runs out to a point, then steps back to the next blade
    deck.push(A,D,E,A,E,G,A,G,B);for(const[q,w]of[[A,D],[D,E],[E,G],[G,B]])out.push(bar(dy(q,-.10),dy(w,-.10),.07,ZINC,6));rail([D,D.clone().lerp(E,.5),E,G]);
    const m=at(4.3,a0+SEG*.7,h-.14);out.push(bar(m,at(R0-.1,a0+SEG*.5,h-1.3),.08,ZINC,10),bar(at(R0-.1,a0+SEG*.5,h-.16),m,.06,ZINC,8))}
  {const a=N*SEG,h=Y0-DROP*(N-1);rail([at(R0+.15,a,h),at(4.27,a,h)])}
  {const a=[],b=[];cr.forEach((q,i)=>{if(i%3||i<LOW)return;const n=cr[Math.min(24,i+1)].clone().sub(cr[Math.max(0,i-1)]).setY(0).normalize();a.push(q.clone().add(v3(n.z,0,-n.x).multiplyScalar(1.08)));b.push(q.clone().add(v3(-n.z,0,n.x).multiplyScalar(1.08)))});b.push(v3(26.85,Y0,-1865.95));a.push(at(R0+.1,-.75,Y0));rail(a);rail(b)}
  const tex=f=>{const c=document.createElement('canvas');c.width=c.height=128;f(c.getContext('2d'));const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t};
  const put=(P,uv,mat,sh)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P.flatMap(q=>[q.x,q.y,q.z]),3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();const m=new THREE.Mesh(g,mat);m.castShadow=sh;m.receiveShadow=true;scene.add(m);return m};
  put(deck,deck.flatMap(q=>[q.x/.5,q.z/.5]),lam({map:tex(g=>{g.fillStyle='#a4adb1';g.fillRect(0,0,128,128);for(let i=0;i<8;i++)for(let j=0;j<8;j++)g.clearRect(i*16+3,j*16+3,11,11)}),alphaTest:.45,side:THREE.DoubleSide},{key:'blade',fn:'normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);'}),true);
  {const P=[],uv=[];for(const[a,b,c,d]of net){const w=Math.hypot(b.x-a.x,b.z-a.z)/.24;P.push(a,b,c,a,c,d);uv.push(0,0,w,0,w,3.8,0,0,w,3.8,0,3.8)}
   put(P,uv,lam({map:tex(g=>{g.lineWidth=5;g.strokeStyle='rgba(205,212,216,.95)';for(let k=-128;k<256;k+=32){g.beginPath();g.moveTo(k,0);g.lineTo(k+128,128);g.moveTo(k+128,0);g.lineTo(k,128);g.stroke()}}),transparent:true,depthWrite:false,side:THREE.DoubleSide},{key:'net',fn:'normal=normalize((viewMatrix*vec4(0.,.8,0.,0.)).xyz)*.6+normal*.4;'}),false).renderOrder=3}
  for(let i=0;i<out.length;i+=900){const q=new THREE.Mesh(merge(out.slice(i,i+900)),paint({roughness:.5,metalness:.25}));q.castShadow=q.receiveShadow=true;scene.add(q)}
  signpost(scene,58.6,-1806,-.6,'First View','Aussichtsplattform');
  const ang=(x,z)=>{const a=Math.atan2(CX-x,CZ-z);return a<-.6?a+Math.PI*2:a};
  return{T,sR,sB,stop,gaze:EIGER,floor:(x,z,s)=>s<sR?Math.max(ground(x,z),T.at(s,V.t??=new V3()).y-.12):s<sB?T.at(s,V.t??=new V3()).y:step(ang(x,z)),roam:s=>{const k=Math.max(0,Math.min(1,(sR-s)/4));return[-.68-1.9*k,.68+1.9*k]}}}
