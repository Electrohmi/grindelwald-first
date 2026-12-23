// Vegetation: measured trees (near meshes + impostors), GPU grass, flowers, boulders.
import * as THREE from 'three';
import {mergeGeometries} from '../lib/utils/BufferGeometryUtils.js';
import {parts} from './models.js';
import {U,W,V3,height,roadDist,mulberry,env,lam,GH,GC,blit} from './world.js';
export function merge(gs){let n=0,m=0;for(const g of gs){n+=g.attributes.position.count;m+=g.index?g.index.count:g.attributes.position.count}
  const o=new THREE.BufferGeometry(),ix=new(n>65535?Uint32Array:Uint16Array)(m),names=Object.keys(gs[0].attributes);let v=0,k=0;
  for(const a of names){const s=gs[0].attributes[a].itemSize,arr=new Float32Array(n*s);let q=0;for(const g of gs){arr.set(g.attributes[a].array,q);q+=g.attributes[a].array.length}o.setAttribute(a,new THREE.BufferAttribute(arr,s))}
  for(const g of gs){const c=g.index?g.index.count:g.attributes.position.count;for(let i=0;i<c;i++)ix[k++]=(g.index?g.index.array[i]:i)+v;v+=g.attributes.position.count}
  o.setIndex(new THREE.BufferAttribute(ix,1));return o}

function broad(seed,cards){const r=mulberry(seed),p=[],n=[],u=[],c=[],ix=[];
  for(let i=0;i<cards;i++){const t=r()*6.283,ph=Math.acos(2*r()-1),q=.55+.45*Math.cbrt(r()),d=new V3(Math.sin(ph)*Math.cos(t),Math.cos(ph),Math.sin(ph)*Math.sin(t)),lump=1+.18*Math.sin(d.x*5+seed)*Math.cos(d.z*4+d.y*3);
    const o=new V3(d.x*.27*q*lump,.60+d.y*.36*q*lump,d.z*.27*q*lump),m=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(r()*6.28,r()*6.28,r()*6.28)),s=.105+.05*r(),b=p.length/3;
    for(const[x,y]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const v=new V3(x*s,y*s,0).applyMatrix4(m).add(o);p.push(v.x,v.y,v.z);n.push(d.x*.9,d.y*.7+.35,d.z*.9);u.push(x*.5+.5,y*.5+.5);const sh=.35+.75*Math.max(0,q-.4)*(.75+.35*d.y)*1.6;c.push(sh,sh,sh)}ix.push(b,b+1,b+2,b,b+2,b+3)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);return g}
const trunk=(r0,r1,h)=>{const g=new THREE.CylinderGeometry(r1,r0,h,7,1,true).translate(0,h/2-.01,0);return g};

// two forms of one tree fade into each other through complementary dithers, so nothing ever switches in one frame
const DITHER='fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))';
const SWAY=`{float hh=position.y;vec4 w0=instanceMatrix*vec4(0.,0.,0.,1.);float ph=dot(w0.xz,vec2(.13,.17));float a=uWind*hh*hh*(.012*sin(uTime*1.3+ph)+.006*sin(uTime*3.1+ph*2.+position.x*9.));transformed.x+=a;transformed.z+=a*.6;
  float fl=length(position.xz);transformed.y+=uWind*fl*.05*sin(uTime*2.3+ph+position.x*14.+position.z*11.);}`;
export class Trees{
  constructor(R,scene,Q,T){this.Q=Q;const P=W.treesPng,H=P.h/3,N=P.w*H,rd=(b,i)=>{const k=(b*H*P.w+i)*3;return P.d[k]<<8|P.d[k+1]};
    // exact distance to the ride lines, for keeping crowns out of the riders' space
    const G0=new Map();for(const n of['cart','bike']){const R=W.routes[n];for(let i=0;i<R.x.length;i++){const k=Math.floor(R.x[i]/24)+','+Math.floor(R.z[i]/24);let a=G0.get(k);if(!a)G0.set(k,a=[]);a.push([R.x[i],R.z[i],R.y[i]])}}
    const route=(x,z)=>{let b=99,y=-1e4;const i=Math.floor(x/24),j=Math.floor(z/24);for(let a=-1;a<2;a++)for(let c=-1;c<2;c++)for(const q of G0.get((i+a)+','+(j+c))||[]){const d=Math.hypot(q[0]-x,q[1]-z);if(d<14)y=Math.max(y,q[2]);if(d<b)b=d}return[b,y]};
    this.cells=new Map();const rnd=mulberry(3);let n=0;
    for(let i=0;i<N;i++){const h=rd(2,i)/100;if(!h)continue;const x=-3000+rd(0,i)/10,z=-3000+rd(1,i)/8,k=(Math.floor(x/250)+64)*256+Math.floor(z/250)+64;if(Math.hypot(x-40,z+1790)<130)continue; // cliff edges and railings read as trees up here
      let c=this.cells.get(k);if(!c)this.cells.set(k,c=[]);
      const y=height(x,z),v=y<1330&&rnd()<(y<1130?.42:.2)&&h<24?2:(i&1);let kind=v,wd=1;const near=roadDist(x,z);
      // beside a track: no crown over the riders' heads, no trunk on the verge
      if(near<15.9){const[D,ry]=route(x,z);if(D<4.7)continue;
        const over=(k,w)=>{const R=(k===1?.18:k===2?.31:.22)*h*w;return D-R<2.9&&y+h*((k===1?.30:k===2?.24:.09)-.05)-ry<3.4};
        if(over(kind,1)){kind=1;wd=[1,.85,.7].find(w=>!over(1,w));if(!wd)continue}}
      c.push([x,y-.12,z,h,kind+rnd()*.98,wd]);n++}
    this.count=n;P.d=null;
    const tw=T.fir,lf=T.leaf,leafM=(map,key,part)=>lam({map,alphaTest:.30,side:THREE.DoubleSide,vertexColors:true},{key:key+(part??''),vp:'uniform float uTime,uWind,uTreeR,uLN;varying float vFar,vLod;',vb:SWAY+`{vec4 o=instanceMatrix*vec4(0.,0.,0.,1.);float d=distance(o.xz,cameraPosition.xz);vFar=smoothstep(uTreeR*.80,uTreeR,d);vLod=smoothstep(uLN*.84,uLN*1.16,d);${part===0?'if(vLod>=1.)transformed*=0.;':part===2?'if(vLod<=0.)transformed*=0.;':''}if(vFar>=1.)transformed*=0.;}`,
      fp:'varying float vFar,vLod;',
      fc:`{float dz=${DITHER};if(dz<vFar)discard;${part===0?'if(dz<vLod)discard;':part===2?'if(dz>=vLod)discard;':''}}`+'{float cd=distance(vW,cameraPosition);if(cd<5.&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>smoothstep(1.6,5.,cd))discard;}', // foliage never blocks the lens
      fn:'normal=normalize(vNormal);', // foliage: soft wrapped light, no two-sided flip
      fe:'{vec3 vd=normalize(vW-cameraPosition);outgoingLight+=diffuseColor.rgb*uSunCol*tsh.r*(.10+.34*pow(max(dot(vd,uSun),0.),3.));}'});
    const bark=lam({map:T.bark,color:0xffffff},{key:'bark',vp:'uniform float uTreeR;varying float vFar;',vb:'{vec4 o=instanceMatrix*vec4(0.,0.,0.,1.);vFar=smoothstep(uTreeR*.80,uTreeR,distance(o.xz,cameraPosition.xz));if(vFar>=1.)transformed*=0.;}',fp:'varying float vFar;',fc:`if(${DITHER}<vFar)discard;`+"diffuseColor.rgb=diffuseColor.rgb*2.1*vec3(1.05,.9,.75)+vec3(.012,.008,.005);"}),fr=Q.branches;
    const G=n=>{const g=parts('tree',n)[0][0],c=g.attributes.color;if(c&&c.itemSize===4){const a=new Float32Array(c.count*3);for(let i=0;i<c.count;i++){a[i*3]=c.getX(i);a[i*3+1]=c.getY(i);a[i*3+2]=c.getZ(i)}g.setAttribute('color',new THREE.BufferAttribute(a,3))}return g};const sm=leafM(tw,'spruce',0),sf=leafM(tw,'spruce',2);
    this.kinds=[[G('full_near'),trunk(.0135,.002,.95),sm,G('full_mid')],[G('tall_near'),trunk(.0145,.002,.95),sm,G('tall_mid')],[broad(5,Math.round(fr*1.1)),trunk(.024,.012,.6),leafM(lf,'broad')]];
    this.max=900;U.uLN.value=Math.min(Q.treeR*.5,Q.nearLod);U.uTreeK.value=Q.treeK;this.to={R:Q.treeR,K:Q.treeK};this.im=this.kinds.map(([g,t,m,mid])=>[g,t,...(mid?[mid]:[])].map((gg,i)=>{const q=new THREE.InstancedMesh(gg,i===1?bark:i===2?sf:m,this.max);q.frustumCulled=false;q.receiveShadow=true;q.count=0;q.instanceMatrix.setUsage(THREE.DynamicDrawUsage);if(i!==1)q.setColorAt(0,new THREE.Color(1,1,1));scene.add(q);return q}));
    U.uTreeR.value=Q.treeR;this.impostor(R,scene);this.last=new V3(1e9,0,0)}
  impostor(R,scene){const w=128*(this.Q.photo>512?2:1),rt=new THREE.WebGLRenderTarget(w*3,w*2,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,samples:4});rt.texture.anisotropy=4;
    const s=new THREE.Scene(),cam=new THREE.OrthographicCamera(-.36,.36,1.02,-.02,-2,2);
    this.kinds.forEach(([g,t,m],i)=>{for(const[gg,mm]of[[g,new THREE.MeshBasicMaterial({map:m.map,alphaTest:.25,vertexColors:true,side:2})],[t,new THREE.MeshBasicMaterial({color:0x3a3026})]]){const q=new THREE.Mesh(gg,mm);q.position.set(i*10,0,0);s.add(q)}});
    const oc=R.getClearColor(new THREE.Color()),oa=R.getClearAlpha(),tm=R.toneMapping;R.toneMapping=THREE.NoToneMapping;R.setClearColor(0x1c2a10,0);R.setRenderTarget(rt);R.clear();rt.scissorTest=true;const ac=R.autoClear;R.autoClear=false;
    for(let i=0;i<3;i++){cam.left=i*10-.36;cam.right=i*10+.36;cam.updateProjectionMatrix();rt.viewport.set(i*w,0,w,w*2);rt.scissor.set(i*w,0,w,w*2);R.setRenderTarget(rt);R.render(s,cam)}
    R.setRenderTarget(null);R.autoClear=ac;R.setClearColor(oc,oa);R.toneMapping=tm;
    // shadows: the tree's own outline on three crossed cards. The same caster at every distance, so shadows never switch, and a tiny part of the cost of drawing every twig into the shadow map
    this.sh=this.im.map((a,k)=>{const cards=[0,1,2].map(i=>{const c=new THREE.PlaneGeometry(.72,1.04).translate(0,.50,0),u=c.attributes.uv;for(let j=0;j<4;j++)u.setX(j,(k+u.getX(j)*.99+.005)/3);return c.rotateY(i*Math.PI/3)}),m=new THREE.MeshBasicMaterial({map:rt.texture,alphaTest:.33,side:THREE.DoubleSide}),dm=new THREE.MeshDepthMaterial({side:THREE.DoubleSide});
      m.onBeforeCompile=q=>{q.vertexShader=q.vertexShader.replace('#include <project_vertex>','transformed*=0.;\n#include <project_vertex>')};
      dm.onBeforeCompile=q=>{q.uniforms.uEye=U.uEye;q.uniforms.uShR=U.uShR;q.vertexShader='uniform vec3 uEye;uniform float uShR;\n'+q.vertexShader.replace('#include <project_vertex>','if(distance((instanceMatrix*vec4(0.,0.,0.,1.)).xz,uEye.xz)>uShR+26.)transformed*=0.;\n#include <project_vertex>')};
      const q=new THREE.InstancedMesh(mergeGeometries(cards),m,this.max);q.instanceMatrix=a[1].instanceMatrix;q.customDepthMaterial=dm;q.frustumCulled=false;q.castShadow=true;q.count=0;scene.add(q);return q});
    const g=new THREE.PlaneGeometry(1,1).translate(0,.5,0);
    const mat=lam({side:THREE.FrontSide,alphaTest:.02},{key:'imp',uniforms:{tI:{value:rt.texture}},
      vp:'attribute vec4 aT;attribute float aV;attribute vec2 aR;uniform float uTreeR,uTreeK;varying vec3 vI;varying float vS,vNear;',
      vb:`{vec2 d=cameraPosition.xz-aT.xz;float L=length(d);d/=max(L,.01);vec2 r=vec2(d.y,-d.x);float s=aT.w;float kd=floor(aV),rn=fract(aV);
        vNear=smoothstep(uTreeR*.80,uTreeR,L);float keep=uTreeK*(1.-.38*smoothstep(900.,2100.,L))*(1.-.42*smoothstep(2200.,4200.,L));s*=smoothstep(0.,.14,keep*1.14-aR.x);if(vNear<=0.)s=0.;float w=s*.72*(.92+.16*rn)*aR.y;
        transformed=aT.xyz+vec3(r.x*position.x*w,(position.y*1.04-.02)*s,r.y*position.x*w);
        float side=rn>.5?position.x:-position.x;vI=vec3((kd+side+.5)/3.,position.y,rn);vS=position.x;}`,
      fp:'uniform sampler2D tI;varying vec3 vI;varying float vS,vNear;',
      fc:`{if(${DITHER}>=vNear)discard;vec4 t=texture2D(tI,vI.xy);vec2 dx=fwidth(vI.xy)*vec2(${w*3}.,${w*2}.);float lod=max(0.,log2(max(dx.x,dx.y)));float al=t.a*(1.+lod*.22);
        if(al<.45)discard;al=1.;diffuseColor=vec4(t.rgb*mix(1.,.80,smoothstep(300.,2500.,distance(vW,cameraPosition)))*mix(vec3(.62,.80,.62),vec3(.98,1.06,.74),vI.z),al);}`,
      fn:`{vec3 c=normalize(cameraPosition-vW);c.y=0.;c=normalize(c+1e-4);vec3 r=vec3(c.z,0.,-c.x);float fk=smoothstep(200.,1500.,distance(vW,cameraPosition));vec3 n=normalize(mix(c*.55+r*vS*1.9+vec3(0.,.62,0.),c*.3+r*vS*.6+vec3(0.,.8,0.),fk));tsh.g*=mix(1.,.62,fk);normal=normalize((viewMatrix*vec4(n,0.)).xyz);}`,
      fe:'{vec3 vd=normalize(vW-cameraPosition);outgoingLight+=diffuseColor.rgb*uSunCol*tsh.r*(.10+.30*pow(max(dot(vd,uSun),0.),3.));}'});
    this.far=[];const cells=new Map();for(const c of this.cells.values())for(const t of c){const k=Math.floor(t[0]/500)+','+Math.floor(t[2]/500);let a=cells.get(k);if(!a)cells.set(k,a=[]);a.push(t)}
    const rnd=mulberry(9);for(const a of cells.values()){for(let i=a.length-1;i>0;i--){const j=rnd()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}
      const ig=new THREE.InstancedBufferGeometry();ig.index=g.index;ig.attributes={...g.attributes};const p=new Float32Array(a.length*4),v=new Float32Array(a.length),rk=new Float32Array(a.length*2);let lo=1e9,hi=0,x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
      a.forEach((t,i)=>{p.set(t.slice(0,4),i*4);v[i]=t[4];rk[i*2]=(i+.5)/a.length;rk[i*2+1]=t[5];lo=Math.min(lo,t[1]);hi=Math.max(hi,t[1]+t[3]);x0=Math.min(x0,t[0]);x1=Math.max(x1,t[0]);z0=Math.min(z0,t[2]);z1=Math.max(z1,t[2])});
      ig.setAttribute('aT',new THREE.InstancedBufferAttribute(p,4));ig.setAttribute('aV',new THREE.InstancedBufferAttribute(v,1));ig.setAttribute('aR',new THREE.InstancedBufferAttribute(rk,2));ig.instanceCount=a.length;
      const c=new V3((x0+x1)/2,(lo+hi)/2,(z0+z1)/2);ig.boundingSphere=new THREE.Sphere(c,Math.hypot(x1-x0,hi-lo,z1-z0)/2+10);const m=new THREE.Mesh(ig,mat);m.userData={n:a.length,c,r:Math.hypot(x1-x0,z1-z0)/2};scene.add(m);this.far.push(m)}}
  update(cam,fr,force){const p=cam.position;U.uEye.value.copy(p);
    for(const m of this.far){const u=m.userData,L=Math.max(0,Math.hypot(u.c.x-p.x,u.c.z-p.z)-u.r),ss=(a,b)=>{const t=Math.max(0,Math.min(1,(L-a)/(b-a)));return t*t*(3-2*t)};m.geometry.instanceCount=Math.min(u.n,Math.ceil(u.n*1.14*U.uTreeK.value*(1-.38*ss(900,2100))*(1-.42*ss(2200,4200))))}
    U.uTreeR.value+=(this.to.R-U.uTreeR.value)*.01;U.uTreeK.value+=(this.to.K-U.uTreeK.value)*.01;
    if(!force&&p.distanceToSquared(this.last)<9)return;this.last.copy(p);const R=U.uTreeR.value*1.3+4,n=[0,0,0],nn=[0,0,0],nm=[0,0,0],i0=Math.floor((p.x-R)/250),i1=Math.floor((p.x+R)/250),j0=Math.floor((p.z-R)/250),j1=Math.floor((p.z+R)/250);
    const LA=(U.uLN.value*1.16+3.5)**2,LB=Math.max(0,U.uLN.value*.84-3.5)**2,M=new THREE.Matrix4(),q=new THREE.Quaternion(),up=new V3(0,1,0),o=new V3(),s=new V3(),col=new THREE.Color();
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const c=this.cells.get((i+64)*256+j+64);if(!c)continue;for(const t of c){const dx=t[0]-p.x,dz=t[2]-p.z;if(dx*dx+dz*dz>=R*R)continue;const k=t[4]|0,rn=t[4]-k;if(n[k]>=this.max)continue;const D2=dx*dx+dz*dz;
      const w=t[3]*(.92+.16*rn);M.compose(o.set(t[0],t[1],t[2]),q.setFromAxisAngle(up,rn*40),s.set(w*t[5],t[3],w*t[5]));col.setRGB(.62+.36*rn,.80+.26*rn,.62+.12*rn);for(const f of k<2?[0,2]:[0]){if(k<2&&(f?D2<LB:D2>LA))continue;const im=this.im[k][f],j=f?nm[k]++:nn[k]++;im.setMatrixAt(j,M);im.setColorAt(j,col)}this.im[k][1].setMatrixAt(n[k]++,M)}}
    this.im.forEach((a,k)=>{a[0].count=nn[k];a[1].count=this.sh[k].count=n[k];if(a[2])a[2].count=nm[k];for(const m of a){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}})}}

// ---- grass: instances wrap around the viewer entirely in the vertex shader
export function tuft(bl,seed,wide){const r=mulberry(seed),p=[],n=[],ix=[];for(let i=0;i<bl;i++){const a=r()*6.283,q=r()*.20*wide,x=Math.cos(a*3.1)*q,z=Math.sin(a*3.1)*q,h=.55+r()*.45,le=.10+r()*.36,w=.011*wide,ca=Math.cos(a),sa=Math.sin(a),b=p.length/3;
    for(const[t,s]of[[0,-1],[0,1],[.55,-.8],[.55,.8],[1,0]]){const l=le*t*t;p.push(x+ca*l-sa*w*s,h*t,z+sa*l+ca*w*s);n.push(ca*.3,1,sa*.3)}ix.push(b,b+1,b+2,b+1,b+3,b+2,b+2,b+3,b+4)}
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setIndex(ix);return g}
export class Grass{
  constructor(scene,Q){this.sets=[];const mk=(g,n,size,hh,key,extra)=>{const r=mulberry(n),a=new Float32Array(n*4);for(let i=0;i<n*4;i++)a[i]=r();g.setAttribute('aG',new THREE.InstancedBufferAttribute(a,4));g.instanceCount=n;
      const u={uC:{value:new THREE.Vector2()},uS:{value:size},uHH:{value:hh}};
      const m=lam({side:THREE.DoubleSide},{key,uniforms:u,vp:`attribute vec4 aG;uniform vec2 uC;uniform float uS,uHH,uTime,uWind;uniform sampler2D uNoise;varying vec3 vG;varying float vT;`+GH+GC,
       vb:`{vec2 p=(fract(aG.xy-uC/uS)-.5)*uS+uC;float D=distance(p,uC)/(uS*.5);float k=0.;transformed=vec3(0.,-1e5,0.);vG=vec3(.1);vT=0.;
        vec2 cv=p-cameraPosition.xz;vec2 cf=-vec2(viewMatrix[0][2],viewMatrix[2][2]);if(D<1.&&coreK(p)>=1.&&dot(cv,cf)>-2.5){vec4 mk=maskAt(p);float rd=mk.r*15.94;vec3 c=coreCol(p,3.);float gr=smoothstep(.0,.035,c.g-max(c.r*.96,c.b*1.12));vec4 ns=texture2D(uNoise,p/23.);
         k=step(aG.z*.9+.05,gr*smoothstep(.75,.35,mk.b)*(.35+1.25*ns.b))*smoothstep(2.15,3.1,rd+aG.w*.7)*smoothstep(1.4,2.2,mk.g*15.94+aG.z)*smoothstep(1.,.72,D);
         if(k>.02){float h=hAt(p),s=uHH*(.45+.9*aG.w*aG.w+.65*ns.r)*k*mix(.6,1.,smoothstep(2.4,5.,rd));float a=aG.z*40.;mat2 r=mat2(cos(a),-sin(a),sin(a),cos(a));vec3 q=position;q.xz=r*q.xz*(.55+.6*k);
          float t=q.y;float w=(texture2D(uNoise,p/38.-uTime*vec2(.055,.03)).g-.42)*1.6+.16*sin(uTime*3.7+p.x*1.3+p.y*.9);q.xz+=vec2(.8,.55)*w*uWind*t*t*.55;q.y*=1.-.18*abs(w)*t;
          vec3 g=vec3((hAt(p+vec2(1.,0.))-h),0.,(hAt(p+vec2(0.,1.))-h));transformed=vec3(p.x,h-.03+.12*step(dot(p-vec2(36.,-1904.),p-vec2(36.,-1904.)),420.)+.26*step(dot(p-vec2(52.,-1735.),p-vec2(52.,-1735.)),1000.),p.y)+q*s;transformed.y+=dot(q.xz*s,g.xz);
          float l=dot(c,vec3(.3,.59,.11));vec3 lush=mix(vec3(.070,.122,.016),vec3(.150,.165,.032),clamp(ns.g*.75+aG.w*.45-.1,0.,1.));lush=mix(lush,vec3(.185,.145,.042),.45*smoothstep(1780.,2150.,h));vG=mix(c*1.1,lush,.76);vT=t;objectNormal=normalize(vec3(-g.x,1.,-g.z)+normal*.25);${extra||''}}}}
        #ifdef USE_SHADOWMAP
        #endif`,
       vm:'vNormal=normalize(normalMatrix*objectNormal);',fp:'varying vec3 vG;varying float vT;',fc:key==='flower'?'diffuseColor.rgb=vG;':'diffuseColor.rgb=vG*mix(.42,1.35,vT);',fn:'normal=normalize(vNormal);',
       fe:key==='flower'?'':'{vec3 vd=normalize(vW-cameraPosition);outgoingLight+=diffuseColor.rgb*uSunCol*tsh.r*vT*(.12+.6*pow(max(dot(vd,uSun),0.),4.));}'});
      const q=new THREE.Mesh(g,m);q.frustumCulled=false;q.receiveShadow=Q.grassShadow;scene.add(q);this.sets.push([q,u,size,n])};
    mk(tuft(5,1,1),Q.grass,46,.40,'grass');mk(tuft(4,2,2.6),Q.grass*.8|0,150,.52,'grass');
    // flowers: five-petal discs on the same field
    const p=[],n=[],ix=[];for(let i=0;i<5;i++){const a=i*1.2566,b=p.length/3;for(const[r,o]of[[0,0],[.075,-.42],[.10,0],[.075,.42]]){p.push(Math.cos(a+o)*r,1+(r?.02:0),Math.sin(a+o)*r);n.push(0,1,0)}ix.push(b,b+2,b+1,b,b+3,b+2)}
    p.push(-.008,0,0,.008,0,0,0,1,0);n.push(0,1,0,0,1,0,0,1,0);const b=p.length/3-3;ix.push(b,b+1,b+2);const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setIndex(ix);
    mk(g,Q.grass*.12|0,60,.42,'flower',`{float f=fract(aG.z*7.7);vec3 fc=f<.45?vec3(.90,.62,.03):f<.78?vec3(.85,.85,.80):f<.92?vec3(.36,.16,.55):vec3(.75,.18,.36);bool pet=length(position.xz)>.03;vG=position.y>.97?(pet?fc:vec3(.8,.5,.05)):vec3(.1,.16,.04);}`)}
  density(k){for(const[m,,,n]of this.sets)m.geometry.instanceCount=n*k|0}
  update(cam){const f=new V3();cam.getWorldDirection(f);f.y=0;f.normalize();for(const[m,u,s]of this.sets){u.uC.value.set(cam.position.x+f.x*s*.36,cam.position.z+f.z*s*.36);m.visible=cam.position.y-height(cam.position.x,cam.position.z)<(s>100?60:26)}}}

export function rocks(scene,T){const r=mulberry(21),kinds=[0,1,2].map(k=>{const g=new THREE.IcosahedronGeometry(1,2),p=g.attributes.position,v=new V3();
    for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const f=(a,b,c)=>Math.sin(v.x*a+k*2)*Math.sin(v.y*b+k)*Math.sin(v.z*c+k*5);const s=.82+.30*f(2.1,2.7,1.9)+.13*f(5,4,6);v.multiplyScalar(s);v.y*=.62;const q=.34;if(v.y>q)v.y=q+(v.y-q)*.3;p.setXYZ(i,v.x,v.y,v.z)}g.computeVertexNormals();const N=g.attributes.normal,H=new Map();for(let q=0;q<2;q++)for(let i=0;i<p.count;i++){const h=p.getX(i).toFixed(3)+p.getY(i).toFixed(3)+p.getZ(i).toFixed(3);let a=H.get(h);if(!a)H.set(h,a=new V3());if(!q)a.add(v.fromBufferAttribute(N,i));else{v.copy(a).normalize().lerp(new V3().fromBufferAttribute(N,i),.25).normalize();N.setXYZ(i,v.x,v.y,v.z)}}return g});
  const m=lam({color:0x8d897f},{key:'rock',uniforms:{tRock:{value:T.rock}},fp:'uniform sampler2D tRock;',fc:'{vec3 a=texture2D(tRock,vW.xz/1.7+vW.y*.4).rgb;vec3 b=texture2D(uNoise,vW.xz/1.3).rgb;diffuseColor.rgb*=(.25+1.25*a.b);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.18,.06),smoothstep(.55,.72,b.g)*.7);}'});
  const L=[[],[],[]],M=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();
  for(const n of['cart','bike']){const R=W.routes[n];for(let i=0;i<R.x.length;i++)for(let t=0;t<(n==='cart'?1.6:.8);t++){if(r()>.55)continue;const a=r()*6.283,d=3.6+r()*r()*46,x=R.x[i]+Math.cos(a)*d,z=R.z[i]+Math.sin(a)*d,s=.14+Math.pow(r(),5)*1.5;if(roadDist(x,z)<2.7+s)continue;L[r()*3|0].push([x,z,s])}}
  L.forEach((a,k)=>{const by=new Map();for(const t of a){const c=Math.floor(t[0]/300)+','+Math.floor(t[1]/300);by.has(c)?by.get(c).push(t):by.set(c,[t])}
    for(const c of by.values()){const im=new THREE.InstancedMesh(kinds[k],m,c.length);c.forEach(([x,z,s],i)=>{M.compose(new V3(x,height(x,z)-.05*s,z),q.setFromEuler(e.set(r()*.3,r()*6.3,r()*.3)),new V3(s*(.8+r()*.6),s,s));im.setMatrixAt(i,M)});im.castShadow=im.receiveShadow=true;im.computeBoundingSphere();im.userData.range=260;scene.add(im);cull.push(im)}})}
export const cull=[]; // small props switched off beyond their range
export function cullProps(p){for(const m of cull){const s=m.boundingSphere||m.geometry.boundingSphere;m.visible=s.center.distanceTo(p)-s.radius<m.userData.range}}
