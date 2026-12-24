// Vegetation: measured trees (near meshes + impostors), GPU grass, flowers, boulders.
import * as THREE from 'three';
import {mergeGeometries} from '../lib/utils/BufferGeometryUtils.js';
import {MODELS} from './models.js';
import {U,W,V3,height,roadDist,built,mulberry,env,lam,GH,GC,blit,TSH,MEADOW} from './world.js';
export function merge(gs){let n=0,m=0;for(const g of gs){n+=g.attributes.position.count;m+=g.index?g.index.count:g.attributes.position.count}
  const o=new THREE.BufferGeometry(),ix=new(n>65535?Uint32Array:Uint16Array)(m),names=Object.keys(gs[0].attributes);let v=0,k=0;
  for(const a of names){const s=gs[0].attributes[a].itemSize,arr=new Float32Array(n*s);let q=0;for(const g of gs){arr.set(g.attributes[a].array,q);q+=g.attributes[a].array.length}o.setAttribute(a,new THREE.BufferAttribute(arr,s))}
  for(const g of gs){const c=g.index?g.index.count:g.attributes.position.count;for(let i=0;i<c;i++)ix[k++]=(g.index?g.index.array[i]:i)+v;v+=g.attributes.position.count}
  o.setIndex(new THREE.BufferAttribute(ix,1));return o}

function broad(seed,cards){const r=mulberry(seed),p=[],n=[],u=[],c=[],ix=[],H=[[0,.66,0,.20,.27]]; // heads of the crown: x y z, half width, half height
  for(let i=0;i<9;i++){const a=i*2.4+r()*.7,h=i/8,y=.36+.40*h,q=(.165-.07*h)*(.85+.3*r()),s=.105+.045*r();H.push([Math.cos(a)*q,y,Math.sin(a)*q,s,s*1.05])}
  for(let i=0;i<cards;i++){const[hx,hy,hz,hr,hv]=H[i%3?1+i%9:0],t=r()*6.283,ph=Math.acos(2*r()-1),q=.62+.38*Math.cbrt(r()),d=new V3(Math.sin(ph)*Math.cos(t),Math.cos(ph),Math.sin(ph)*Math.sin(t));
    const o=new V3(hx+d.x*hr*q,hy+d.y*hv*q,hz+d.z*hr*q),m=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(r()*6.28,r()*6.28,r()*6.28)),s=.085+.045*r(),b=p.length/3,out=Math.min(1,Math.hypot(o.x/.27,(o.y-.60)/.36,o.z/.27)),e=new V3(o.x*3.2,(o.y-.55)*2,o.z*3.2).multiplyScalar(.55).addScaledVector(d,.55);
    for(const[x,y]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const v=new V3(x*s,y*s,0).applyMatrix4(m).add(o);p.push(v.x,v.y,v.z);n.push(e.x,e.y+.3,e.z);u.push(x*.5+.5,y*.5+.5);const sh=(.30+.62*out*out)*(.78+.30*d.y);c.push(sh,sh,sh)}ix.push(b,b+1,b+2,b,b+2,b+3)}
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
      const y=height(x,z),v=y<1330&&rnd()<(y<1130?.42:.2)&&h<24?2:i%7<3?0:i%7<5?1:3;let kind=v,wd=1;const near=roadDist(x,z);
      // beside a track: no crown over the riders' heads, no trunk on the verge
      if(near<15.9){const[D,ry]=route(x,z);if(D<4.7)continue;
        const over=(k,w)=>{const R=[.165,.165,.31,.17][k?k:0]*h*w+(k===0?.045*h*w:0);return D-R<2.9&&y+h*([.045,.27,.24,.075][k]-.06)-ry<3.4};
        if(over(kind,1)){kind=1;wd=[1,.85,.7].find(w=>!over(1,w));if(!wd)continue}}
      c.push([x,y-.12,z,h,kind+rnd()*.98,wd]);n++}
    this.count=n;P.d=null;
    const tw=T.fir,lf=T.leaf,leafM=(map,key,part)=>lam({map,alphaTest:.30,side:THREE.DoubleSide,vertexColors:true},{key:key+(part??''),vp:'uniform float uTime,uWind,uTreeR,uLN;varying float vFar,vLod;',vb:SWAY+`{vec4 o=instanceMatrix*vec4(0.,0.,0.,1.);float d=distance(o.xz,cameraPosition.xz);vFar=smoothstep(uTreeR*.80,uTreeR,d);vLod=smoothstep(uLN*.84,uLN*1.16,d);${part===0?'if(vLod>=1.)transformed*=0.;':part===2?'if(vLod<=0.)transformed*=0.;':''}if(vFar>=1.)transformed*=0.;}`,
      fp:'varying float vFar,vLod;',
      fc:`{float dz=${DITHER};if(dz<vFar)discard;${part===0?'if(dz<vLod)discard;':part===2?'if(dz>=vLod)discard;':''}}`+'{float cd=distance(vW,cameraPosition);if(cd<5.&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>smoothstep(1.6,5.,cd))discard;}', // foliage never blocks the lens
      fn:'normal=normalize(vNormal);', // foliage: soft wrapped light, no two-sided flip
      fe:'{vec3 vd=normalize(vW-cameraPosition);outgoingLight+=diffuseColor.rgb*uSunCol*tsh.r*(.10+.34*pow(max(dot(vd,uSun),0.),3.));}'});
    const bark=lam({map:T.bark,color:0xffffff},{key:'bark',vp:'uniform float uTreeR;varying float vFar;',vb:'{vec4 o=instanceMatrix*vec4(0.,0.,0.,1.);vFar=smoothstep(uTreeR*.80,uTreeR,distance(o.xz,cameraPosition.xz));if(vFar>=1.)transformed*=0.;}',fp:'varying float vFar;',fc:`if(${DITHER}<vFar)discard;`+"diffuseColor.rgb=diffuseColor.rgb*1.15*vec3(1.05,.92,.80)+vec3(.010,.008,.006);"}),fr=Q.branches;
    const G=n=>MODELS['tree_'+n];const sm=leafM(tw,'spruce',0),sf=leafM(tw,'spruce',2);
    this.kinds=[[G('full_near'),trunk(.0135,.002,.95),sm,G('full_mid')],[G('tall_near'),trunk(.0145,.002,.95),sm,G('tall_mid')],[broad(5,Math.round(fr*1.7)),trunk(.024,.012,.6),leafM(lf,'broad')],[G('slim_near'),trunk(.0125,.002,.95),sm,G('slim_mid')]];
    this.max=900;U.uLN.value=Math.min(Q.treeR*.5,Q.nearLod);U.uTreeK.value=Q.treeK;this.to={R:Q.treeR,K:Q.treeK};this.im=this.kinds.map(([g,t,m,mid])=>[g,t,...(mid?[mid]:[])].map((gg,i)=>{const q=new THREE.InstancedMesh(gg,i===1?bark:i===2?sf:m,this.max);q.frustumCulled=false;q.receiveShadow=true;q.count=0;q.instanceMatrix.setUsage(THREE.DynamicDrawUsage);if(i!==1)q.setColorAt(0,new THREE.Color(1,1,1));scene.add(q);return q}));
    U.uTreeR.value=Q.treeR;this.impostor(R,scene);this.last=new V3(1e9,0,0)}
  impostor(R,scene){// pictures for the distance: eight, so that a wood is not three trees over and over. kind, turned by
    const CELL=[[0,0],[0,1.1],[0,2.3],[1,.4],[1,1.9],[2,0],[3,.7],[3,2.6]],AT=[[0,3],[3,2],[5,1],[6,2]],NC=CELL.length;
    const w=128*(this.Q.photo>512?2:1),rt=new THREE.WebGLRenderTarget(w*NC,w*2,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,samples:4});rt.texture.anisotropy=4;
    const s=new THREE.Scene(),cam=new THREE.OrthographicCamera(-.36,.36,1.02,-.02,-2,2);
    CELL.forEach(([kd,yaw],i)=>{const[g,t,m]=this.kinds[kd];for(const[gg,mm]of[[g,new THREE.MeshBasicMaterial({map:m.map,alphaTest:.25,vertexColors:true,side:2})],[t,new THREE.MeshBasicMaterial({color:0x3a3026})]]){const q=new THREE.Mesh(gg,mm);q.position.set(i*10,0,0);q.rotation.y=yaw;s.add(q)}});
    const oc=R.getClearColor(new THREE.Color()),oa=R.getClearAlpha(),tm=R.toneMapping;R.toneMapping=THREE.NoToneMapping;R.setClearColor(0x1c2a10,0);R.setRenderTarget(rt);R.clear();rt.scissorTest=true;const ac=R.autoClear;R.autoClear=false;
    for(let i=0;i<NC;i++){cam.left=i*10-.36;cam.right=i*10+.36;cam.updateProjectionMatrix();rt.viewport.set(i*w,0,w,w*2);rt.scissor.set(i*w,0,w,w*2);R.setRenderTarget(rt);R.render(s,cam)}
    R.setRenderTarget(null);R.autoClear=ac;R.setClearColor(oc,oa);R.toneMapping=tm;
    // shadows: the tree's own outline on three crossed cards. The same caster at every distance, so shadows never switch, and a tiny part of the cost of drawing every twig into the shadow map
    this.sh=this.im.map((a,k)=>{const cards=[0,1,2].map(i=>{const c=new THREE.PlaneGeometry(.72,1.04).translate(0,.50,0),u=c.attributes.uv;for(let j=0;j<4;j++)u.setX(j,(AT[k][0]+u.getX(j)*.99+.005)/NC);return c.rotateY(i*Math.PI/3)}),m=new THREE.MeshBasicMaterial({map:rt.texture,alphaTest:.33,side:THREE.DoubleSide}),dm=new THREE.MeshDepthMaterial({side:THREE.DoubleSide});
      m.onBeforeCompile=q=>{q.vertexShader=q.vertexShader.replace('#include <project_vertex>','transformed*=0.;\n#include <project_vertex>')};
      dm.onBeforeCompile=q=>{q.uniforms.uEye=U.uEye;q.uniforms.uShR=U.uShR;q.vertexShader='uniform vec3 uEye;uniform float uShR;\n'+q.vertexShader.replace('#include <project_vertex>','if(distance((instanceMatrix*vec4(0.,0.,0.,1.)).xz,uEye.xz)>uShR+26.)transformed*=0.;\n#include <project_vertex>')};
      const q=new THREE.InstancedMesh(mergeGeometries(cards),m,this.max);q.instanceMatrix=a[1].instanceMatrix;q.customDepthMaterial=dm;q.frustumCulled=false;q.castShadow=true;q.count=0;scene.add(q);return q});
    const g=new THREE.PlaneGeometry(1,1).translate(0,.5,0);
    const mat=lam({side:THREE.FrontSide,alphaTest:.02},{key:'imp',uniforms:{tI:{value:rt.texture}},
      vp:'attribute vec4 aT;attribute float aV;attribute vec2 aR;uniform float uTreeR,uTreeK;varying vec3 vI;varying float vS,vNear;',
      vb:`{vec2 d=cameraPosition.xz-aT.xz;float L=length(d);d/=max(L,.01);vec2 r=vec2(d.y,-d.x);float s=aT.w;float kd=floor(aV),rn=fract(aV);
        vNear=smoothstep(uTreeR*.80,uTreeR,L);float keep=uTreeK*(1.-.38*smoothstep(900.,2100.,L))*(1.-.42*smoothstep(2200.,4200.,L));s*=smoothstep(0.,.14,keep*1.14-aR.x);if(vNear<=0.)s=0.;float w=s*.72*(.92+.16*rn)*aR.y;
        transformed=aT.xyz+vec3(r.x*position.x*w,(position.y*1.04-.02)*s,r.y*position.x*w);
        float side=rn>.5?position.x:-position.x;kd=(kd<.5?0.:kd<1.5?3.:kd<2.5?5.:6.)+floor(fract(rn*37.)*(kd<.5?3.:kd>1.5&&kd<2.5?1.:2.));vI=vec3((kd+side+.5)/${NC}.,position.y,rn);vS=position.x;}`,
      fp:'uniform sampler2D tI;varying vec3 vI;varying float vS,vNear;',
      fc:`{if(${DITHER}>=vNear)discard;vec4 t=texture2D(tI,vI.xy);vec2 dx=fwidth(vI.xy)*vec2(${w*NC}.,${w*2}.);float lod=max(0.,log2(max(dx.x,dx.y)));float al=t.a*(1.+lod*.22);
        if(al<.45)discard;al=1.;diffuseColor=vec4(t.rgb*mix(1.,.80,smoothstep(300.,2500.,distance(vW,cameraPosition)))*mix(vec3(.58,.86,.74),vec3(.88,1.10,.88),vI.z),al);}`,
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
    if(!force&&p.distanceToSquared(this.last)<9)return;this.last.copy(p);const R=U.uTreeR.value*1.3+4,n=[0,0,0,0],nn=[0,0,0,0],nm=[0,0,0,0],i0=Math.floor((p.x-R)/250),i1=Math.floor((p.x+R)/250),j0=Math.floor((p.z-R)/250),j1=Math.floor((p.z+R)/250);
    const LA=(U.uLN.value*1.16+3.5)**2,LB=Math.max(0,U.uLN.value*.84-3.5)**2,M=new THREE.Matrix4(),q=new THREE.Quaternion(),up=new V3(0,1,0),o=new V3(),s=new V3(),col=new THREE.Color();
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const c=this.cells.get((i+64)*256+j+64);if(!c)continue;for(const t of c){const dx=t[0]-p.x,dz=t[2]-p.z;if(dx*dx+dz*dz>=R*R)continue;const k=t[4]|0,rn=t[4]-k;if(n[k]>=this.max)continue;const D2=dx*dx+dz*dz;
      const w=t[3]*(.92+.16*rn);M.compose(o.set(t[0],t[1],t[2]),q.setFromAxisAngle(up,rn*40),s.set(w*t[5],t[3],w*t[5]));col.setRGB(.58+.30*rn,.86+.24*rn,.74+.14*rn);for(const f of k!==2?[0,2]:[0]){if(k!==2&&(f?D2<LB:D2>LA))continue;const im=this.im[k][f],j=f?nm[k]++:nn[k]++;im.setMatrixAt(j,M);im.setColorAt(j,col)}this.im[k][1].setMatrixAt(n[k]++,M)}}
    this.im.forEach((a,k)=>{a[0].count=nn[k];a[1].count=this.sh[k].count=n[k];if(a[2])a[2].count=nm[k];for(const m of a){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}})}}

// ---- grass that carries on from the viewer's feet to the horizon: fine blades, then pictures of whole clumps, then the ground itself (world.js).
// How large a tussock is drawn depends only on where it stands and how far away it is, never on where the viewer looks. Fewer stand further out, each one wider, so the ground stays covered.
/** a simple tuft, for the sods on the cliff */
export function tuft(bl,seed,wide){const r=mulberry(seed),p=[],n=[],ix=[];for(let i=0;i<bl;i++){const a=r()*6.283,q=r()*.20*wide,x=Math.cos(a*3.1)*q,z=Math.sin(a*3.1)*q,h=.55+r()*.45,le=.10+r()*.36,w=.011*wide,ca=Math.cos(a),sa=Math.sin(a),b=p.length/3;
    for(const[t,s]of[[0,-1],[0,1],[.55,-.8],[.55,.8],[1,0]]){const l=le*t*t;p.push(x+ca*l-sa*w*s,h*t,z+sa*l+ca*w*s);n.push(ca*.3,1,sa*.3)}ix.push(b,b+1,b+2,b+1,b+3,b+2,b+2,b+3,b+4)}
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('aB',new THREE.Float32BufferAttribute(p.filter((_,i)=>i%3===0).map((_,i)=>((i/5|0)*.37)%1),1));g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setIndex(ix);return g}
/** vertex list written by tools/nature.py */
const shape=(d,inst)=>{const g=inst?new THREE.InstancedBufferGeometry():new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(d.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(d.n,3));g.setAttribute('aB',new THREE.Float32BufferAttribute(d.b,1));if(inst)g.setAttribute('aW',new THREE.Float32BufferAttribute(d.w??new Float32Array(d.b.length*2),2));g.setIndex(d.i);return g};
const BW=256,step01=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
export class Grass{
  /** field: {n: tussocks per square metre close by, hh: height, band:[appears from,to, gone from,to] in metres, thin: distance from which fewer stand, road: only so far from the lane} */
  constructor(scene,Q,N,T){this.sets=[];this.k=this.want=1;this.q=Q.grass;const mk=(g,seed,{n:den,hh,band,thin=1e9,road=0,low=.25,span=band[3],soft=band[1]},key,extra)=>{
      const r=mulberry(seed),s=span*2+2,C=Math.max(8,Math.round(s/(road||s>90?4.5:2.2))),per=Math.max(1,Math.round(den*this.q*s*s/C/C)),n=per*C*C,W0=1/Math.sqrt(this.q); // sorted into C x C cells, so that only the cells in view are handed to the GPU
      const a=new Float32Array(n*4);for(let c=0,i=0;c<C*C;c++)for(let q=0;q<per;q++){a[i++]=(c%C+r())/C;a[i++]=((c/C|0)+r())/C;a[i++]=(q+r())/per;a[i++]=r()} // z: rank in its cell, the last ones go first
      const live=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4).setUsage(THREE.DynamicDrawUsage);g.setAttribute('aG',live);g.instanceCount=0;
      const u={uC:{value:new THREE.Vector2()},uS:{value:s},uHH:{value:hh},uRoad:{value:road},uBand:{value:new THREE.Vector4(...band)},uThin:{value:new THREE.Vector4(thin,low,1,W0)},uPer:{value:per},uUp:{value:1},uSoft:{value:soft}};
      // everything that is the same for a whole tussock (ground height, slope, colour, wind, shade) is worked out once per tussock into a small texture; the blades only read it
      const rt=new THREE.WebGLRenderTarget(BW,Math.ceil(n/BW),{count:3,type:THREE.HalfFloatType,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,depthBuffer:false,generateMipmaps:false});
      u.uB0={value:rt.textures[0]};u.uB1={value:rt.textures[1]};u.uB2={value:rt.textures[2]};
      const bg=new THREE.BufferGeometry(),pts=new THREE.BufferAttribute(live.array,4).setUsage(THREE.DynamicDrawUsage);bg.setAttribute('aG',pts);bg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));
      const bm=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,depthTest:false,depthWrite:false,blending:THREE.NoBlending,uniforms:{...u,uB0:{value:null},uB1:{value:null},uB2:{value:null},uH:{value:rt.height},uCoreH:U.uCoreH,uMidH:U.uMidH,uLakeH:U.uLakeH,uNearH:U.uNearH,uNearC:U.uNearC,uLakeN:U.uLakeN,uCoreC:U.uCoreC,uMidC:U.uMidC,uMask:U.uMask,uNoise:U.uNoise,uShade:U.uShade,uSun:U.uSun,uTime:U.uTime},
       vertexShader:`in vec4 aG;uniform vec2 uC;uniform vec4 uBand,uThin;uniform float uS,uHH,uTime,uH,uRoad,uUp;uniform vec3 uSun;uniform mediump sampler2DArray uNearC;uniform sampler2D uNoise,uLakeN;flat out vec4 o0,o1,o2;`+GH+GC+TSH+MEADOW+`
       void main(){o0=o1=o2=vec4(0.);gl_PointSize=1.;gl_Position=vec4((vec2(gl_VertexID%${BW},gl_VertexID/${BW})+.5)/vec2(${BW}.,uH)*2.-1.,0.,1.);
        vec2 p=(fract(aG.xy-uC/uS)-.5)*uS+uC;float D=distance(p,uC);
        // each tussock changes over at its own distance. Its height depends on the place alone: it fades in and out (b) by the width and contrast of its blades, so nothing grows as you ride up
        float j=aG.w,wa=(uBand.y-uBand.x)*.6,wb=(uBand.w-uBand.z)*.6,b=smoothstep(0.,wa+.001,D-uBand.x-j*wa*.66+(uBand.y>0.?0.:9.))*(1.-smoothstep(0.,wb,D-uBand.z-j*wb*.66));
        float T=clamp(uThin.x/max(D,.1),uThin.y,1.)*uThin.z,live=clamp((T*1.12-aG.z)/(.12*T),0.,1.);b*=live*uUp;
        bool lk=lakeK(p)>=1.&&coreK(p)<1.;if(b>.01&&(lk||coreK(p)>=1.)){vec4 mk=lk?vec4(1.,texture2D(uLakeN,(p-vec2(-2900.625,-3350.625))/1001.25).b,0.,1.):maskAt(p);float rd=mk.r*15.94;vec3 c=lk?textureLod(uNearC,vec3((p-vec2(-2900.,-3350.))/1000.,5.),3.).rgb:coreCol(p,3.);if(lk&&texture2D(uLakeN,(p-vec2(-2900.625,-3350.625))/1001.25).a<.511)rd=0.;float gr=smoothstep(-.004,.022,c.g-max(c.r*.96,c.b*1.12));vec4 ns=texture(uNoise,p/23.);
         float k=step(aG.w*.7+.02,gr*(.82+.6*ns.b))*mix(1.,.62,smoothstep(.35,.75,mk.b))*smoothstep(2.0,2.7,rd+aG.w*.7)*smoothstep(1.4,2.2,mk.g*15.94+aG.w);
         if(uRoad>0.)k*=smoothstep(uRoad,uRoad*.55,rd+ns.a*2.)*(.35+.65*smoothstep(.36,.56,ns.r*.5+texture(uNoise,p/7.).g*.5)); // rank grass nobody mows, in drifts along the lane
         if(k>.02){float h=hAt(p);vec4 z=zones(p,h);float s=uHH*(.62+.55*aG.w*aG.w+.55*ns.r)*k*mix(.62,1.,smoothstep(2.4,4.2,rd))*(uRoad>0.?1.:z.x),w=gust(p);
          vec3 g=meadow(c,p,h,z,ns,aG.w);
          float y=h-.03+.12*step(dot(p-vec2(36.,-1904.),p-vec2(36.,-1904.)),420.)+.26*step(dot(p-vec2(52.,-1735.),p-vec2(52.,-1735.)),1000.)-1000.;
          o0=vec4(floor(y),fract(y),hAt(p+vec2(1.,0.))-h,hAt(p+vec2(0.,1.))-h);o1=vec4(g,s);if(uBand.x>=8.&&uBand.w>60.){vec3 n=normalize(vec3(-o0.z,1.,-o0.w));b*=1.-smoothstep(.42,.70,dot(n,normalize(cameraPosition-vec3(p.x,h,p.y))));} // seen from above, the clump pictures would lie on the slope like scales
          o2=vec4(w,b,terrainShade(vec3(p.x,h,p.y)));if(z.w<fract(aG.w*37.7)&&uBand.y<-1.)o1.a=0.;}}}`.replaceAll('texture2D(','texture('),
       fragmentShader:'precision highp float;flat in vec4 o0,o1,o2;layout(location=0) out vec4 a;layout(location=1) out vec4 b;layout(location=2) out vec4 c;void main(){a=o0;b=o1;c=o2;}'});
      const bake=new THREE.Scene(),bp=new THREE.Points(bg,bm);bp.frustumCulled=false;bake.add(bp);
      const card=key==='card',flower=key==='flower';if(card)u.tCard={value:T.turf};
      const m=lam({side:THREE.DoubleSide,...(card?{alphaTest:.42,alphaToCoverage:Q.msaa,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.ZeroFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor}:{})},{key:'grass-'+key,uniforms:u,sh:'vS',vp:`attribute vec4 aG;attribute float aB;attribute vec2 aW;uniform vec2 uC;uniform float uS,uWind,uPx,uPer,uSoft;uniform vec4 uThin;varying float vF;uniform highp sampler2D uB0,uB1,uB2;varying vec3 vG;varying float vT,vB;varying vec2 vS,vC;`,
       vb:`{ivec2 id=ivec2(gl_InstanceID%${BW},gl_InstanceID/${BW});vec4 b1=texelFetch(uB1,id,0);transformed=vec3(0.,-1e5,0.);vG=vec3(.1);vT=0.;vB=aB;vF=0.;vS=vec2(1.);vC=vec2(0.);float s=b1.a;
         if(s>0.){vec4 b0=texelFetch(uB0,id,0),b2=texelFetch(uB2,id,0);vec2 p=(fract(aG.xy-uC/uS)-.5)*uS+uC;float w=b2.x,b=b2.y,D=distance(p,uC),wd=min(2.4,uThin.w/sqrt(clamp(uThin.x/max(D,.1),uThin.y,1.)*uThin.z));vF=${card?'b':'D<uSoft?1.:b'};vS=b2.zw;vec3 q=position,bn=normal;float t=min(q.y,1.3),turn=fract(aG.z*uPer);
          ${card?`vec2 to=normalize(p-uC);float a=(turn-.5)*2.3,ca=cos(a),sa=sin(a);to=mat2(ca,-sa,sa,ca)*to;vec2 sd=vec2(-to.y,to.x);vC=vec2((q.x+.5+floor(fract(aG.w*17.3)*4.))*.25,q.y);q.x*=fract(aG.w*91.7)<.5?-1.:1.;
          float sz=fract(aG.w*53.1);vec2 fl=sd*q.x*(1.25+.75*sz)*min(wd,1.4)+to*(q.z*.7+t*t*(.10+.35*sz));fl+=sd*t*t*(fract(aG.w*29.3)-.5)*.5;q.y*=.72+.56*fract(aG.w*71.9);fl+=vec2(.8,.55)*w*uWind*t*t*.40;q=vec3(fl.x,q.y*(1.-.15*abs(w)*t),fl.y);bn=vec3(-to.x,.3,-to.y)*.5;`
          :`float a=turn*6.283;mat2 r=mat2(cos(a),-sin(a),sin(a),cos(a));bn.xz=r*bn.xz;float hw=length(aW)*s,px=distance(p,uC)*uPx;q.xz+=aW*(clamp(max(wd,px*.55/max(hw,1e-4)),1.,6.)*b-1.);q.xz=r*q.xz;
          q.xz+=vec2(.8,.55)*w*uWind*t*t*.55;q.y*=1.-.18*abs(w)*t;`}
          transformed=vec3(p.x,b0.x+1000.+b0.y,p.y)+q*s;transformed.y+=dot(q.xz*s,b0.zw);
          vG=b1.rgb;vT=t;objectNormal=normalize(vec3(-b0.z,1.,-b0.w)+bn*.24);${extra||''}}}`,
       vm:'vNormal=normalize(normalMatrix*objectNormal);',fp:'varying vec3 vG;varying float vT,vB,vF;varying vec2 vS,vC;uniform sampler2D tCard;',
       fc:flower?'diffuseColor.rgb=vG;':card?'{vec4 t=texture2D(tCard,vC);vec2 tx=vC*vec2(1024.,128.);float lv=max(0.,.5*log2(max(dot(dFdx(tx),dFdx(tx)),dot(dFdy(tx),dFdy(tx)))));diffuseColor.a=min(1.,t.a*(1.+lv*.22))*mix(.40,1.,vF);float far=smoothstep(.3,2.6,lv);diffuseColor.rgb=mix(vG*mix(.50+.98*t.r,.98,.25+far*.55),vG.g*vec3(1.42,1.10,.42),t.g*.5)*mix(mix(.74,.97,far),1.08,min(1.,vT*1.4));diffuseColor.rgb=mix(vG*.97,diffuseColor.rgb,.25+.75*vF);}'
        :'float bt=min(vT,1.);diffuseColor.rgb=mix(vG*mix(.80,1.16,fract(vB*5.3)),vG.g*vec3(1.42,1.10,.42),smoothstep(.62,.95,vB)*(.35+.4*bt))*mix(.42,1.30,bt);diffuseColor.rgb=mix(vG*.97,diffuseColor.rgb,vF);',fn:'normal=normalize(vNormal);',
       fe:flower?'':'{vec3 vd=normalize(vW-cameraPosition);outgoingLight+=diffuseColor.rgb*uSunCol*tsh.r*vF*min(vT,1.)*(.12+.6*pow(max(dot(vd,uSun),0.),4.));}'});
      const q=new THREE.Mesh(g,m);q.frustumCulled=false;q.receiveShadow=Q.grassShadow;if(card)q.renderOrder=6;scene.add(q);this.sets.push({key,m:q,u,s,C,per,a,live,pts,bg,bake,rt,band,thin,low,road})};
    mk(shape(N.turf,1),1,{n:13,hh:.27,band:[0,0,5.5,8.5],span:24,soft:1e9},'near');mk(shape(N.turf_l,1),1,{n:13,hh:.27,band:[5.5,8.5,11,24],thin:9,low:.4},'near');
    mk(shape(N.meadow,1),2,{n:1.6,hh:.36,band:[0,0,7,11],span:36,soft:1e9},'near');mk(shape(N.meadow_l,1),2,{n:1.6,hh:.36,band:[7,11,15,36],thin:14},'near');
    {const g=new THREE.InstancedBufferGeometry(),p=[],n=[],ix=[];for(let j=0;j<2;j++)for(let i=0;i<3;i++){p.push(i/2-.5,j,i===1?-.22:0);n.push(0,1,0)}ix.push(0,1,3,1,4,3,1,2,4,2,5,4);g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('aB',new THREE.Float32BufferAttribute(new Float32Array(6),1));g.setAttribute('aW',new THREE.Float32BufferAttribute(new Float32Array(12),2));g.setIndex(ix);
      mk(g,3,{n:8,hh:.34,band:[8,22,45,84],thin:14,low:.17,soft:0},'card')}
    mk(shape(N.verge,1),4,{n:11,hh:.72,band:[0,0,9,13],road:8.5,span:44,soft:1e9},'near');mk(shape(N.verge_l,1),4,{n:11,hh:.72,band:[9,13,17,44],thin:14,road:8.5},'near');
    // flowers: five-petal discs, thick in some meadows and nearly absent in others
    const p=[],n=[],ix=[];for(let i=0;i<5;i++){const a=i*1.2566,b=p.length/3;for(const[r,o]of[[0,0],[.075,-.42],[.10,0],[.075,.42]]){p.push(Math.cos(a+o)*r,1+(r?.02:0),Math.sin(a+o)*r);n.push(0,1,0)}ix.push(b,b+2,b+1,b,b+3,b+2)}
    p.push(-.008,0,0,.008,0,0,0,1,0);n.push(0,1,0,0,1,0,0,1,0);const b=p.length/3-3;ix.push(b,b+1,b+2);const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('aB',new THREE.Float32BufferAttribute(new Float32Array(p.length/3),1));g.setAttribute('aW',new THREE.Float32BufferAttribute(new Float32Array(p.length/3*2),2));g.setIndex(ix);
    mk(g,5,{n:4.5,hh:.36,band:[-9,-8,26,42],thin:14,low:.4},'flower',`{float f=fract(aG.w*7.7);vec3 fc=f<.45?vec3(.90,.62,.03):f<.78?vec3(.85,.85,.80):f<.92?vec3(.36,.16,.55):vec3(.75,.18,.36);bool pet=length(position.xz)>.03;vG=position.y>.97?(pet?fc:vec3(.8,.5,.05)):vec3(.1,.16,.04);}`)}
  /** how much grass to keep (1 = all). It changes slowly, and what stays grows wider */
  density(k){this.want=k}
  ease(dt){this.k+=Math.max(-.12*dt,Math.min(.06*dt,this.want-this.k))}
  update(cam,fr,gl,H){U.uPx.value=2*Math.tan(cam.fov*Math.PI/360)/H;const S=this.ball??=new THREE.Sphere(),X=cam.position.x,Z=cam.position.z,up=cam.position.y-height(X,Z);
    for(const{m,u,s,C,per,a,live,pts,bg,bake,rt,band,thin,low,road}of this.sets){u.uC.value.set(X,Z);const top=s>100?70:30;u.uUp.value=1-step01(top*.55,top,up);u.uThin.value.z=this.k;if(!(m.visible=up<top))continue;
      const w=s/C,h2=w*.72,order=this.order??=[];let c0=0;
      for(let c=0;c<C*C;c++){const x=(v=>(v-Math.floor(v)-.5)*s)((c%C+.5)/C-X/s),z=(v=>(v-Math.floor(v)-.5)*s)(((c/C|0)+.5)/C-Z/s),d=Math.hypot(x,z),lo=d-h2,hi=d+h2;if(lo>band[3]||(band[1]>0&&hi<band[0])||(road&&roadDist(x+X,z+Z)>road+w*1.2))continue;
        S.center.set(x+X,height(x+X,z+Z)+.3,z+Z);S.radius=w*1.1+1;if(!fr.intersectsSphere(S))continue;(order[c0]??={c:0,d:0,t:0}).c=c;order[c0].d=d;order[c0++].t=Math.min(1,Math.max(low,Math.min(1,thin/Math.max(.1,lo)))*this.k*1.12)}
      const L=order.slice(0,c0).sort((p,q)=>p.d-q.d);let k=0; // near ones first: they hide what stands behind
      for(const{c,t}of L){const take=Math.min(per,Math.ceil(per*t))*4;live.array.set(a.subarray(c*per*4,c*per*4+take),k);k+=take}
      m.geometry.instanceCount=k/4;live.clearUpdateRanges();if(k)live.addUpdateRange(0,k);live.needsUpdate=true;if(m.visible=k>0){pts.clearUpdateRanges();pts.addUpdateRange(0,k);pts.needsUpdate=true;bg.setDrawRange(0,k/4);const o=gl.getRenderTarget(),ac=gl.autoClear;gl.autoClear=false;gl.setRenderTarget(rt);gl.render(bake,cam);gl.setRenderTarget(o);gl.autoClear=ac}}}}

export function rocks(scene,T,N){const r=mulberry(21),kinds=[0,1,2,3,4].map(k=>shape(N['rock'+k]));
  // limestone from the modelled blocks: pitted texture from three sides, lichen on top, soil and shade at the foot
  const m=lam({color:0xffffff},{key:'rock',uniforms:{tRock:{value:T.rock}},vp:'attribute float aB;varying float vA;varying vec3 vN2;',vb:'vA=aB;vN2=normalize(mat3(instanceMatrix)*normal);',fp:'uniform sampler2D tRock;varying float vA;varying vec3 vN2;',fc:`{vec3 w=pow(abs(normalize(vN2)),vec3(4.));w/=w.x+w.y+w.z;
    vec3 a=texture2D(tRock,vW.zy/1.3).rgb*w.x+texture2D(tRock,vW.xz/1.3).rgb*w.y+texture2D(tRock,vW.xy/1.3).rgb*w.z,b=texture2D(tRock,vW.zy/.37).rgb*w.x+texture2D(tRock,vW.xz/.37).rgb*w.y+texture2D(tRock,vW.xy/.37).rgb*w.z;vec4 n=texture2D(uNoise,vW.xz/1.3+vW.y*.3),n2=texture2D(uNoise,(vW.xz+vW.y)/.41);
    vec3 c=mix(vec3(.205,.200,.190),vec3(.355,.345,.320),n.r)*(.30+.85*a.b+.55*b.b);c=mix(c,vec3(.33,.27,.10),smoothstep(.62,.74,n2.g)*smoothstep(.1,.8,vN2.y)*.45);c=mix(c,vec3(.10,.125,.035),smoothstep(.52,.70,n.g)*smoothstep(.35,.9,vN2.y)*.75);diffuseColor.rgb=c*mix(.38,1.,vA);}`});
  const L=[[],[],[],[],[]],M=new THREE.Matrix4(),q=new THREE.Quaternion(),q2=new THREE.Quaternion(),tl=new V3(),up=new V3(0,1,0),e=new THREE.Euler();
  for(const n of['cart','bike']){const R=W.routes[n];for(let i=0;i<R.x.length;i++)for(let t=0;t<(n==='cart'?1.6:.8);t++){if(r()>.55)continue;const a=r()*6.283,d=3.6+r()*r()*46,x=R.x[i]+Math.cos(a)*d,z=R.z[i]+Math.sin(a)*d,s=.14+Math.pow(r(),5)*1.5;if(roadDist(x,z)<2.7+s||built(x,z))continue;L[r()*5|0].push([x,z,s])}}
  L.forEach((a,k)=>{const by=new Map();for(const t of a){const c=Math.floor(t[0]/300)+','+Math.floor(t[1]/300);by.has(c)?by.get(c).push(t):by.set(c,[t])}
    for(const c of by.values()){const im=new THREE.InstancedMesh(kinds[k],m,c.length);c.forEach(([x,z,s],i)=>{const h=height(x,z),d=Math.max(.6,s);tl.set((height(x-d,z)-height(x+d,z))/(2*d),1.25,(height(x,z-d)-height(x,z+d))/(2*d)).normalize();M.compose(new V3(x,h+.04*s,z),q2.setFromUnitVectors(up,tl).multiply(q.setFromEuler(e.set(r()*.25,r()*6.3,r()*.25))),new V3(s*(.9+r()*.5),s*(.8+r()*.3),s));im.setMatrixAt(i,M)});im.castShadow=im.receiveShadow=true;im.computeBoundingSphere();im.userData.range=260;scene.add(im);cull.push(im)}})}
export const cull=[]; // small props switched off beyond their range
export function cullProps(p){for(const m of cull){const s=m.boundingSphere||m.geometry.boundingSphere;m.visible=s.center.distanceTo(p)-s.radius<m.userData.range}}
