// Vegetation: measured trees (near meshes + impostors), GPU grass, flowers, boulders.
import * as THREE from 'three';
import {mergeGeometries} from '../lib/utils/BufferGeometryUtils.js';
import {MODELS} from './models.js';
import {U,W,V3,height,railAt,roadDist,built,onRoad,mulberry,env,lam,GH,GC,blit,TSH,MEADOW,LUSH} from './world.js';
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
// trunks: thickness at the foot and at the top, height, how deep the crown shades them. The model and the picture draw the same one
const STEM=[[.0135,.002,.95,.20],[.0145,.002,.95,.15],[.024,.012,.6,.30],[.0125,.002,.95,.15]],FLARE=.55,FLH=.018;
const trunk=([r0,r1,h])=>{const g=new THREE.CylinderGeometry(1,1,h,12,6,true).translate(0,h/2-.01,0),p=g.attributes.position,u=g.attributes.uv,Y=[0,.012,.03,.06,.14,.4,1];
  for(let i=0;i<p.count;i++){const t=Y[Math.round(u.getY(i)*6)],y=t*h-.01,r=(r0+(r1-r0)*t)*(1+FLARE*Math.exp(-Math.max(0,y)/FLH));p.setXYZ(i,p.getX(i)*r,y,p.getZ(i)*r);u.setY(i,t)}return g};

// two forms of one tree fade into each other through complementary dithers, so nothing ever switches in one frame
const THIN=.45; // how many of its branchlets a tree still has when the pictures take over
const DITHER='fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))';
const SWAY=`{float hh=position.y;vec4 w0=instanceMatrix*vec4(0.,0.,0.,1.);float ph=dot(w0.xz,vec2(.13,.17));float a=uWind*hh*hh*(.012*sin(uTime*1.3+ph)+.006*sin(uTime*3.1+ph*2.+position.x*9.));transformed.x+=a;transformed.z+=a*.6;
  float fl=length(position.xz);transformed.y+=uWind*fl*.05*sin(uTime*2.3+ph+position.x*14.+position.z*11.);}`;
const SHADES=2400; // of every kind, in the shadow map
export class Trees{
  constructor(R,scene,Q,T){this.Q=Q;const P=W.treesPng,H=P.h/3,N=P.w*H,rd=(b,i)=>{const k=(b*H*P.w+i)*3;return P.d[k]<<8|P.d[k+1]};
    // exact distance to the ride lines, for keeping crowns out of the riders' space
    const G0=new Map();for(const n of['cart','bike']){const R=W.routes[n];for(let i=0;i<R.x.length;i++){const k=Math.floor(R.x[i]/24)+','+Math.floor(R.z[i]/24);let a=G0.get(k);if(!a)G0.set(k,a=[]);a.push([R.x[i],R.z[i],R.y[i]])}}
    const route=(x,z)=>{let b=99,y=-1e4;const i=Math.floor(x/24),j=Math.floor(z/24);for(let a=-1;a<2;a++)for(let c=-1;c<2;c++)for(const q of G0.get((i+a)+','+(j+c))||[]){const d=Math.hypot(q[0]-x,q[1]-z);if(d<14)y=Math.max(y,q[2]);if(d<b)b=d}return[b,y]};
    this.cells=new Map();const rnd=mulberry(3);let n=0;
    const RT=W.rail.trees,NR=RT.length/3;for(let i=0;i<N+NR;i++){const e=i-N,h=e<0?rd(2,i)/100:RT[e*3+2]/10;if(!h)continue;const x=e<0?-3000+rd(0,i)/10:RT[e*3]/10,z=e<0?-3000+rd(1,i)/8:RT[e*3+1]/10,ra=railAt(x,z);if(onRoad(x,z)||W.clear?.(x,z)||ra&&(Math.abs(ra[1])<5.2||ra[0]>2592&&ra[0]<2738&&ra[1]>-14&&ra[1]<17.5||ra[0]>1322&&ra[0]<1470&&ra[1]>0&&ra[1]<8.5))continue;const k=(Math.floor(x/250)+64)*256+Math.floor(z/250)+64;if(Math.hypot(x-40,z+1790)<130)continue; // cliff edges and railings read as trees up here
      let c=this.cells.get(k);if(!c)this.cells.set(k,c=[]);
      const y=height(x,z),v=y<1330&&rnd()<(y<1130?.42:.2)&&h<24?2:i%7<3?0:i%7<5?1:3;let kind=v,wd=1;const near=roadDist(x,z);
      // beside a track: no crown over the riders' heads, no trunk on the verge
      if(near<15.9){const[D,ry]=route(x,z);if(D<4.7)continue;
        const over=(k,w)=>{const R=[.165,.165,.31,.17][k?k:0]*h*w+(k===0?.045*h*w:0);return D-R<2.9&&y+h*([.045,.27,.24,.075][k]-.06)-ry<3.4};
        if(over(kind,1)){kind=1;wd=[1,.85,.7].find(w=>!over(1,w));if(!wd)continue}}
      c.push([x,y-.12,z,h,kind+rnd()*.98,wd]);n++}
    for(const[x,z,h]of W.plant||[]){const k=(Math.floor(x/250)+64)*256+Math.floor(z/250)+64;let c=this.cells.get(k);if(!c)this.cells.set(k,c=[]);c.push([x,height(x,z)+.4,z,h,2.4,1]);n++}
    this.count=n;P.d=null;
    // Three stages, and none of them can be seen to begin: every branchlet, then ever fewer of them (each one wider) as the tree gets further away, then pictures of that thinned tree taken from all round
    const tw=T.fir,lf=T.leaf,leafM=(map,key,part)=>lam({map,alphaTest:.34,side:THREE.DoubleSide,vertexColors:true},{key:key+(part??''),snow:'smoothstep(.30,1.05,wn.y+(texture2D(uNoise,vW.xz/1.7+vW.y).g-.5)*1.3)*.62',vp:'attribute vec4 aC;uniform float uTime,uWind,uTreeR,uLN;varying float vFar;',vb:`{vec4 o=instanceMatrix*vec4(0.,0.,0.,1.);float d=distance(o.xz,cameraPosition.xz);${part!=null?`float f=mix(1.,${THIN},smoothstep(6.,uLN,d));transformed=aC.xyz+(transformed-aC.xyz)*clamp((f*1.12-aC.w)/.12,0.,1.)*pow(f,-.46);`:''}
        vFar=smoothstep(uTreeR*.78,uTreeR,d);if(vFar>=1.${part===0?'||d>=uLN':part===2?'||d<uLN':''})transformed*=0.;}`+SWAY,
      fp:'varying float vFar;',
      fc:`{if(${DITHER}<vFar)discard;vec2 dx=fwidth(vMapUv)*1024.;diffuseColor.a*=1.+.30*max(0.,log2(max(dx.x,dx.y)));}`+'{float cd=distance(vW,cameraPosition);if(cd<5.&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>smoothstep(1.6,5.,cd))discard;}', // foliage never blocks the lens
      fn:'normal=normalize(vNormal);', // foliage: soft wrapped light, no two-sided flip
      fe:'{vec3 vd=normalize(vW-cameraPosition);outgoingLight+=diffuseColor.rgb*uSunCol*tsh.r*(.10+.34*pow(max(dot(vd,uSun),0.),3.));}'});
    const bark=lam({map:T.bark,color:0xffffff},{key:'bark',vp:'uniform float uTreeR;varying float vFar;',vb:'{vec4 o=instanceMatrix*vec4(0.,0.,0.,1.);vFar=smoothstep(uTreeR*.78,uTreeR,distance(o.xz,cameraPosition.xz));if(vFar>=1.)transformed*=0.;}',fp:'varying float vFar;',fc:`if(${DITHER}<vFar)discard;`+"diffuseColor.rgb=diffuseColor.rgb*1.15*vec3(1.05,.92,.80)+vec3(.010,.008,.006);"}),fr=Q.branches;
    // the thinned tree shares the points of the full one and simply stops earlier
    const few=g=>{const q=new THREE.BufferGeometry();for(const k in g.attributes)q.setAttribute(k,g.attributes[k]);q.setIndex(new THREE.BufferAttribute(g.index.array.subarray(0,Math.ceil(g.index.count/6*THIN*1.12)*6),1));return q};
    const sm=leafM(tw,'spruce',0),sf=leafM(tw,'spruce',2),G=n=>[MODELS['tree_'+n],few(MODELS['tree_'+n])],[a,b,d]=['full','tall','slim'].map(G),br=broad(5,Math.round(fr*1.7));
    br.setAttribute('aC',new THREE.BufferAttribute(new Float32Array(br.attributes.position.count*4),4));
    this.kinds=[[a[0],trunk(STEM[0]),sm,a[1]],[b[0],trunk(STEM[1]),sm,b[1]],[br,trunk(STEM[2]),leafM(lf,'broad')],[d[0],trunk(STEM[3]),sm,d[1]]];
    this.max=900;U.uLN.value=Math.min(Q.treeR*.6,Q.nearLod);U.uTreeK.value=Q.treeK;this.to={R:Q.treeR,K:Q.treeK};this.im=this.kinds.map(([g,t,m,mid])=>[g,t,...(mid?[mid]:[])].map((gg,i)=>{const q=new THREE.InstancedMesh(gg,i===1?bark:i===2?sf:m,this.max);q.frustumCulled=false;q.receiveShadow=true;q.castShadow=i===1;q.count=0;q.instanceMatrix.setUsage(THREE.DynamicDrawUsage);if(i!==1)q.setColorAt(0,new THREE.Color(1,1,1));scene.add(q);return q}));
    U.uTreeR.value=Q.treeR;this.impostor(R,scene,T.bark);this.last=new V3(1e9,0,0)}
  /** Pictures for the distance: each kind from sixteen sides, level and from 40 degrees above. A tree stands in them turned exactly as its model does, so that coming nearer never makes another tree of it */
  impostor(R,scene,barkT){
    const AZ=16,EL=[5,40].map(d=>d*Math.PI/180),K=4,w=this.Q.photo>768?192:160,h=w*2,HW=[.29,.29,.40,.29],LO=[-.05,-.24],SP=1.10,rt=new THREE.WebGLRenderTarget(w*AZ,h*K*2,{generateMipmaps:false,minFilter:THREE.LinearMipmapLinearFilter,depthBuffer:false}),one=new THREE.WebGLRenderTarget(w,h,{samples:4});rt.texture.anisotropy=2; // taken one by one in a small smoothed target: a smoothed sheet of this size would need 100 MB on a phone
    // a picture holds brightness and the direction of the surface (x, z; y is always up), so the sun lights it like the model
    const pic=map=>new THREE.ShaderMaterial({side:THREE.DoubleSide,vertexColors:!!map,uniforms:{m:{value:map}},vertexShader:'varying vec2 u;varying vec3 n;varying float c;void main(){u=uv;n=normal;'+(map?'c=color.r;':'c=.03;')+'gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'uniform sampler2D m;varying vec2 u;varying vec3 n;varying float c;void main(){float g=c;'+(map?'vec4 t=texture2D(m,u);if(t.a<.25)discard;g*=t.g;':'')+'vec3 q=normalize(n);gl_FragColor=vec4(sqrt(g),q.x*.5+.5,q.z*.5+.5,1.);}'});
    const copy=new THREE.Scene(),flat=new THREE.OrthographicCamera(-1,1,1,-1,-1,1);copy.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({depthTest:false,depthWrite:false,blending:THREE.NoBlending,uniforms:{t:{value:one.texture}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position,1.);}',fragmentShader:'uniform sampler2D t;varying vec2 u;void main(){gl_FragColor=texture2D(t,u);}'})));
    const cam=new THREE.OrthographicCamera(-1,1,1,-1,-3,3);
    const sets=this.kinds.map(([g,t,m,mid],k)=>{const s=new THREE.Scene();if(mid){const p=mid.attributes.position,c=mid.attributes.aC,n=Math.max(...[mid.index.array.at(-3)])+4,q=new Float32Array(p.count*3);for(let i=0;i<n;i++){const f=Math.max(0,Math.min(1,(THIN*1.12-c.getW(i))/.12))*THIN**-.46;for(let a=0;a<3;a++)q[i*3+a]=c.getComponent(i,a)+(p.getComponent(i,a)-c.getComponent(i,a))*f}g=mid.clone();g.setAttribute('position',new THREE.BufferAttribute(q,3))}
      s.add(new THREE.Mesh(g,pic(m.map)));return s});
    const oc=R.getClearColor(new THREE.Color()),oa=R.getClearAlpha(),tm=R.toneMapping;R.toneMapping=THREE.NoToneMapping;R.setClearColor(0,0);
    for(let k=0;k<K;k++)for(let e=0;e<2;e++)for(let a=0;a<AZ;a++){const f=a/AZ*2*Math.PI,E=EL[e],D=new V3(Math.sin(f)*Math.cos(E),Math.sin(E),Math.cos(f)*Math.cos(E));cam.left=-HW[k];cam.right=HW[k];cam.bottom=LO[e];cam.top=LO[e]+SP;cam.updateProjectionMatrix();cam.position.copy(D);cam.up.set(0,1,0);cam.lookAt(0,0,0);
      const x=a*w,y=(k*2+e)*h;R.setRenderTarget(one);R.clear();R.render(sets[k],cam);rt.viewport.set(x,y,w,h);if(k===K-1&&e&&a===AZ-1)rt.texture.generateMipmaps=true;R.setRenderTarget(rt);R.autoClear=false;R.render(copy,flat);R.autoClear=true}rt.viewport.set(0,0,rt.width,rt.height);one.dispose();
    R.setRenderTarget(null);R.setClearColor(oc,oa);R.toneMapping=tm;
    // shadows: the tree's own outline on three crossed cards. The same caster at every distance, so shadows never switch, and a tiny part of the cost of drawing every twig into the shadow map
    this.side={value:[new THREE.Vector4(),new THREE.Vector4()]};this.all={value:0};this.sh=this.im.map((a,k)=>{const cards=[0,1,2].map(i=>{const c=new THREE.PlaneGeometry(HW[k]*2,SP).translate(0,LO[0]+SP/2,0),u=c.attributes.uv;for(let j=0;j<4;j++)u.setXY(j,(u.getX(j)*.99+.005)/AZ,(k*2+u.getY(j)*.99+.005)/(K*2));return c.rotateY(i*Math.PI/3)}),m=new THREE.MeshBasicMaterial({map:rt.texture,alphaTest:.33,side:THREE.DoubleSide}),dm=new THREE.MeshDepthMaterial({side:THREE.DoubleSide});
      // a tree is left out when it and its shadow, with room to spare for sloping ground, lie wholly beside the picture. Further out the one card that faces the sun throws the shadow alone; the other two, mostly hidden behind it, grow in as one comes nearer
      dm.onBeforeCompile=q=>{Object.assign(q.uniforms,{uSide:this.side,uAll:this.all,uSun:U.uSun,uEye:U.uEye});q.vertexShader='uniform vec4 uSide[2];uniform float uAll;uniform vec3 uSun,uEye;\n'+q.vertexShader.replace('#include <project_vertex>','{vec4 b=instanceMatrix*vec4(0.,0.,0.,1.),t=b;if(abs(dot(normalize((instanceMatrix*vec4(normal,0.)).xz),normalize(uSun.xz+1e-5)))<.8655)transformed.xz*=max(uAll,smoothstep(50.,32.,distance(b.xz,uEye.xz)));t.xz-=uSun.xz/max(uSun.y,.05)*length(instanceMatrix[1].xyz)*1.6;for(int i=0;i<2;i++)if(max(dot(uSide[i],b),dot(uSide[i],t))<-8.)transformed*=0.;}\n#include <project_vertex>')};
      m.onBeforeCompile=q=>{q.vertexShader=q.vertexShader.replace('#include <project_vertex>','transformed*=0.;\n#include <project_vertex>')};
            const q=new THREE.InstancedMesh(mergeGeometries(cards),m,SHADES);q.instanceMatrix.setUsage(THREE.DynamicDrawUsage);q.customDepthMaterial=dm;q.frustumCulled=false;q.castShadow=true;q.count=0;scene.add(q);return q});
    const g=new THREE.PlaneGeometry(1,1).translate(0,.5,0);
    const mat=lam({side:THREE.DoubleSide,alphaTest:.02,alphaToCoverage:true},{key:'imp',snow:'smoothstep(.30,1.05,wn.y+(texture2D(uNoise,vW.xz/1.7+vW.y).g-.5)*1.3)*.62',uniforms:{tI:{value:rt.texture},tB:{value:barkT},tBm:{value:barkT.matrix},uStem:{value:STEM.map(q=>new THREE.Vector4(...q))}},
      vp:'attribute vec4 aT;attribute float aV;attribute vec2 aR;uniform float uTreeR,uTreeK;varying vec2 vP;varying float vS,vNear,vI;flat varying vec4 vA;flat varying vec4 vK;flat varying float vB;',
      vb:`{vec3 td=cameraPosition-aT.xyz-vec3(0.,aT.w*.45,0.);float L=length(td.xz);vec2 d=td.xz/max(L,.01),r=vec2(d.y,-d.x);float kd=floor(aV),rn=fract(aV),e=clamp(atan(td.y,L),0.,1.05),hw=kd==2.?.40:.29;
        // near by, every tree there is stands; far away fewer, and they come in over hundreds of metres
        float keep=mix(1.,uTreeK,smoothstep(260.,1000.,L))*(1.-.38*smoothstep(900.,2100.,L))*(1.-.42*smoothstep(2200.,4200.,L)),s=aT.w*smoothstep(0.,.14,keep*1.14-aR.x);vNear=smoothstep(uTreeR*.78,uTreeR,L);if(vNear<=0.)s=0.;
        float wd=(.92+.16*rn)*aR.y,ce=cos(e),se=sin(e);vP=vec2((position.x*2.)*hw*(kd==2.?1.:mix(1.,.34+.5*se,position.y)),mix(-.05-.24*se,1.06*ce+.16*se,position.y));vS=vP.x/hw*.5; // a spruce needs no empty corners at the top: they cost as much as the tree
        transformed=aT.xyz+(vec3(r.x,0.,r.y)*vP.x*wd+vec3(-d.x*se,ce,-d.y*se)*vP.y)*s;
        float az=(atan(d.x,d.y)-rn*40.)/6.2831853*16.;az=mod(az,16.);vB=.25*(1.-smoothstep(110.,300.,L));vA=vec4(floor(az),fract(az),e,smoothstep(.39-.7*vB-.001,.39+.7*vB+.001,e));vK=vec4(kd,kd<.5?.20:kd<1.5?.15:kd<2.5?.27:.15,kd<.5?.085:kd<1.5?.27:kd<2.5?.2:.095,hw);vI=rn;}`,
      fp:`uniform sampler2D tI,tB;uniform mat3 tBm;uniform vec4 uStem[4];vec3 pN;float gT=0.;varying vec2 vP;varying float vS,vNear,vI;flat varying vec4 vA;flat varying vec4 vK;flat varying float vB;
       // (the trunk stands in the axis; the crown swells out of it gradually: a step here would break the trunk in two)
       // one picture, looked up where the front of the crown would be if the tree had been seen from there: so neighbouring pictures lie on each other
       vec4 seen(float a,float turn,float row,float e0){float ce=cos(vA.z),se=sin(vA.z),h=vP.y/ce,z=0.;for(int i=0;i<2;i++){float R=vK.y*pow(clamp((1.-h)/(1.-vK.z),0.,1.),.84)*(vK.x<1.5||vK.x>2.5?smoothstep(vK.z-.07,vK.z+.10,h):smoothstep(.31,.45,h));z=sqrt(max(0.,R*R-vP.x*vP.x))*.8;h=(vP.y+z*se)/ce;}
         float x=vP.x*cos(turn)+z*sin(turn),zz=z*cos(turn)-vP.x*sin(turn),y=h*cos(e0)-zz*sin(e0);vec2 q=vec2(x/vK.w*.5+.5,(y-(row<.5?-.05:-.24))/1.10);if(min(q.x,q.y)<.004||max(q.x,q.y)>.996)return vec4(0.);
         vec2 k=vec2(1./16.,1./8.),dx=vec2(dFdx(vP.x)/vK.w*.5,dFdx(vP.y)/1.1),dy=vec2(dFdy(vP.x)/vK.w*.5,dFdy(vP.y)/1.1);return textureGrad(tI,(vec2(mod(a,16.),vK.x*2.+row)+q)*k,dx*k,dy*k);}
       // far away the change from one picture to the next gets shorter, until one look-up does
       vec4 ring(float row,float e0){float s=.3926991;if(vB<=0.){float o=step(.5,vA.y);return seen(vA.x+o,(vA.y-o)*s,row,e0);}float f=smoothstep(.5-vB,.5+vB,vA.y);vec4 a=seen(vA.x,vA.y*s,row,e0),b=seen(vA.x+1.,(vA.y-1.)*s,row,e0);return mix(a,b,f);}`,
      fc:`{if(${DITHER}>=vNear)discard;vec2 dx=fwidth(vP)*${(w/.58).toFixed(1)};vec4 t=vA.w<.98?ring(0.,${EL[0].toFixed(5)}):vec4(0.);if(vA.w>.02){vec4 u=ring(1.,${EL[1].toFixed(5)});t=vA.w<.98?mix(t,u,vA.w):u;}
        float al=t.a*(1.+max(0.,log2(max(dx.x,dx.y)))*.24);float aw=fwidth(al);al=al<.34?0.:clamp((al-.5)/max(aw,.05)+.5,0.,1.);
        // the trunk is not in the pictures, where it would be a few coarse points wide: it is worked out here, round and sharp at any distance, and the leaves lie over it
        vec4 S=uStem[int(vK.x+.5)];float ce=cos(vA.z),se=sin(vA.z),sh=vP.y/ce,sr=0.,sz=0.,sw=max(fwidth(vP.x),1e-5),sa=0.;vec2 gx=dFdx(vP),gy=dFdy(vP);if(abs(vP.x)<.045+sw){for(int i=0;i<2;i++){sr=mix(S.x,S.y,clamp((sh+.01)/S.z,0.,1.))*(1.+${FLARE.toFixed(2)}*exp(-max(sh,0.)/${FLH.toFixed(3)}));sz=sqrt(max(0.,sr*sr-vP.x*vP.x));sh=(vP.y+sz*se)/ce;}
        sa=clamp((sr-abs(vP.x))/sw+.5,0.,1.)*min(1.,2.*sr/sw)*step(-.01,sh)*step(sh,S.z-.01);}if(max(al,sa)<=0.)discard;
        t.rgb/=max(t.a,.01); // stored multiplied by their cover, so no dark or light rim comes from the empty part
        vec2 q=t.gb*2.-1.;float a=vI*40.,g=t.r*t.r;pN=vec3(q.x*cos(a)+q.y*sin(a),sqrt(max(.02,1.-dot(q,q))),q.y*cos(a)-q.x*sin(a));
        diffuseColor=vec4(g*mix(vec3(1.3,1.,.72),vK.x<2.?vec3(.73,1.,.21):vK.x<2.5?vec3(.56,1.,.15):vec3(.73,1.,.21),smoothstep(.015,.05,g))*mix(.74,.80,smoothstep(300.,2500.,distance(vW,cameraPosition)))*mix(vec3(.58,.86,.74),vec3(.88,1.10,.88),vI),al);
        if(sa>al){gT=(1.-al)*sa;float sx=clamp(vP.x/sr,-1.,1.);vec2 su=vec2(asin(sx)/6.2831853+vI,(sh+.01)/S.z);vec3 b=textureGrad(tB,(tBm*vec3(su,1.)).xy,mat2(tBm)*(gx/vec2(6.2831853*sr,S.z)),mat2(tBm)*(gy/vec2(6.2831853*sr,S.z))).rgb*1.15*vec3(1.05,.92,.80)+vec3(.010,.008,.006);vec3 td=normalize(vec3(cameraPosition.x-vW.x,0.,cameraPosition.z-vW.z));
         diffuseColor=vec4(mix(b*mix(1.,.5,smoothstep(0.,S.w,sh)),diffuseColor.rgb,al),max(al,sa));pN=normalize(mix(pN,td*sqrt(1.-sx*sx)+vec3(td.z,0.,-td.x)*sx,gT));}}`,
      fn:`{vec3 c=normalize(cameraPosition-vW);c.y=0.;c=normalize(c+1e-4);vec3 r=vec3(c.z,0.,-c.x);float fk=smoothstep(200.,1500.,distance(vW,cameraPosition));vec3 n=normalize(mix(c*.55+r*vS*1.9+vec3(0.,.62,0.),c*.3+r*vS*.6+vec3(0.,.8,0.),fk));n=normalize(mix(pN,n,smoothstep(120.,700.,distance(vW,cameraPosition))));tsh.g*=mix(1.,.62,fk);normal=normalize((viewMatrix*vec4(n,0.)).xyz);}`,
      fe:'{vec3 vd=normalize(vW-cameraPosition);outgoingLight+=diffuseColor.rgb*uSunCol*tsh.r*(1.-gT)*(.10+.34*pow(max(dot(vd,uSun),0.),3.));}'});
    this.far=[];const cells=new Map();for(const c of this.cells.values())for(const t of c){const k=Math.floor(t[0]/500)+','+Math.floor(t[2]/500);let a=cells.get(k);if(!a)cells.set(k,a=[]);a.push(t)}
    const rnd=mulberry(9);for(const a of cells.values()){for(let i=a.length-1;i>0;i--){const j=rnd()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}
      const ig=new THREE.InstancedBufferGeometry();ig.index=g.index;ig.attributes={...g.attributes};const p=new Float32Array(a.length*4),v=new Float32Array(a.length),rk=new Float32Array(a.length*2);let lo=1e9,hi=0,x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
      a.forEach((t,i)=>{p.set(t.slice(0,4),i*4);v[i]=t[4];rk[i*2]=(i+.5)/a.length;rk[i*2+1]=t[5];lo=Math.min(lo,t[1]);hi=Math.max(hi,t[1]+t[3]);x0=Math.min(x0,t[0]);x1=Math.max(x1,t[0]);z0=Math.min(z0,t[2]);z1=Math.max(z1,t[2])});
      ig.setAttribute('aT',new THREE.InstancedBufferAttribute(p,4));ig.setAttribute('aV',new THREE.InstancedBufferAttribute(v,1));ig.setAttribute('aR',new THREE.InstancedBufferAttribute(rk,2));ig.instanceCount=a.length;
      const c=new V3((x0+x1)/2,(lo+hi)/2,(z0+z1)/2);ig.boundingSphere=new THREE.Sphere(c,Math.hypot(x1-x0,hi-lo,z1-z0)/2+10);const m=new THREE.Mesh(ig,mat);m.userData={n:a.length,c,r:Math.hypot(x1-x0,z1-z0)/2};scene.add(m);this.far.push(m)}}
  /** what throws the trees' shadows, for a map that is kept while the viewer turns and moves on (keep.js): nothing is left out for lying beside the picture */
  kept(){this.all.value=1;return[...this.sh,...this.im.map(a=>a[1])]}
  /** the trees whose shadow can be seen: they reach further than the trees drawn as models, and a low sun throws them far */
  shades(p,force){const S=U.uSun.value,far=U.uShR.value+4,w=this.shAt??={p:new V3(1e9,0,0),s:new V3(),far:0};if(!force&&far===w.far&&p.distanceToSquared(w.p)<9&&S.distanceToSquared(w.s)<1e-6)return;w.p.copy(p);w.s.copy(S);w.far=far;
    const n=[0,0,0,0],l=Math.min(4,1/Math.max(.05,S.y)),lx=-S.x*l,lz=-S.z*l,R=far+30*Math.hypot(lx,lz),M=new THREE.Matrix4(),q=new THREE.Quaternion(),up=new V3(0,1,0),o=new V3(),s=new V3();
    for(let i=Math.floor((p.x-R)/250);i<=Math.floor((p.x+R)/250);i++)for(let j=Math.floor((p.z-R)/250);j<=Math.floor((p.z+R)/250);j++){const c=this.cells.get((i+64)*256+j+64);if(!c)continue;for(const t of c){const dx=p.x-t[0],dz=p.z-t[2],ax=lx*t[3],az=lz*t[3],f=Math.max(0,Math.min(1,(dx*ax+dz*az)/(ax*ax+az*az+1e-6)));if(Math.hypot(dx-ax*f,dz-az*f)>far)continue; // nearest point of the shadow on the ground
      const k=t[4]|0,rn=t[4]-k;if(n[k]>=SHADES)continue;const b=t[3]*(.92+.16*rn)*t[5];this.sh[k].setMatrixAt(n[k]++,M.compose(o.set(t[0],t[1],t[2]),q.setFromAxisAngle(up,rn*40),s.set(b,t[3],b)))}}
    this.sh.forEach((m,k)=>{m.count=n[k];m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,n[k]*16);m.instanceMatrix.needsUpdate=true})}
  update(cam,fr,force){const p=cam.position;U.uEye.value.copy(p);
    for(const m of this.far){const u=m.userData,L=Math.max(0,Math.hypot(u.c.x-p.x,u.c.z-p.z)-u.r),ss=(a,b)=>{const t=Math.max(0,Math.min(1,(L-a)/(b-a)));return t*t*(3-2*t)};m.geometry.instanceCount=Math.min(u.n,Math.ceil(u.n*1.14*(1+(U.uTreeK.value-1)*ss(260,1000))*(1-.38*ss(900,2100))*(1-.42*ss(2200,4200))))}
    U.uTreeR.value+=(this.to.R-U.uTreeR.value)*.01;U.uTreeK.value+=(this.to.K-U.uTreeK.value)*.01;
    this.shades(p,force);if(!this.all.value)for(const i of[0,1]){const q=fr.planes[i];this.side.value[i].set(q.normal.x,q.normal.y,q.normal.z,q.constant)}if(!force&&p.distanceToSquared(this.last)<9)return;this.last.copy(p);const R=U.uTreeR.value*1.3+4,n=[0,0,0,0],nn=[0,0,0,0],nm=[0,0,0,0],i0=Math.floor((p.x-R)/250),i1=Math.floor((p.x+R)/250),j0=Math.floor((p.z-R)/250),j1=Math.floor((p.z+R)/250);
    const LA=(U.uLN.value+3.5)**2,LB=Math.max(0,U.uLN.value-3.5)**2,M=new THREE.Matrix4(),q=new THREE.Quaternion(),up=new V3(0,1,0),o=new V3(),s=new V3(),col=new THREE.Color();
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const c=this.cells.get((i+64)*256+j+64);if(!c)continue;for(const t of c){const dx=t[0]-p.x,dz=t[2]-p.z;if(dx*dx+dz*dz>=R*R)continue;const k=t[4]|0,rn=t[4]-k;if(n[k]>=this.max)continue;const D2=dx*dx+dz*dz;
      const w=t[3]*(.92+.16*rn);M.compose(o.set(t[0],t[1],t[2]),q.setFromAxisAngle(up,rn*40),s.set(w*t[5],t[3],w*t[5]));col.setRGB(.58+.30*rn,.86+.24*rn,.74+.14*rn);for(const f of k!==2?[0,2]:[0]){if(k!==2&&(f?D2<LB:D2>LA))continue;const im=this.im[k][f],j=f?nm[k]++:nn[k]++;im.setMatrixAt(j,M);im.setColorAt(j,col)}this.im[k][1].setMatrixAt(n[k]++,M)}}
    this.im.forEach((a,k)=>{a[0].count=nn[k];a[1].count=n[k];if(a[2])a[2].count=nm[k];for(const m of a){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}})}}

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
      const bm=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,depthTest:false,depthWrite:false,blending:THREE.NoBlending,uniforms:{...u,uB0:{value:null},uB1:{value:null},uB2:{value:null},uH:{value:rt.height},uCoreH:U.uCoreH,uMidH:U.uMidH,uLakeH:U.uLakeH,uNearH:U.uNearH,uNearC:U.uNearC,uLakeN:U.uLakeN,uCoreC:U.uCoreC,uMidC:U.uMidC,uMask:U.uMask,uPave:U.uPave,uNoise:U.uNoise,uShade:U.uShade,uSun:U.uSun,uTime:U.uTime,uSnow:U.uSnow},
       vertexShader:`uniform float uSnow;in vec4 aG;uniform sampler2D uPave;uniform vec2 uC;uniform vec4 uBand,uThin;uniform float uS,uHH,uTime,uH,uRoad,uUp;uniform vec3 uSun;uniform mediump sampler2DArray uNearC;uniform sampler2D uNoise,uLakeN;flat out vec4 o0,o1,o2;`+GH+GC+TSH+MEADOW+`
       void main(){o0=o1=o2=vec4(0.);gl_PointSize=1.;gl_Position=vec4((vec2(gl_VertexID%${BW},gl_VertexID/${BW})+.5)/vec2(${BW}.,uH)*2.-1.,0.,1.);
        vec2 p=(fract(aG.xy-uC/uS)-.5)*uS+uC;float D=distance(p,uC);
        // each tussock changes over at its own distance. Its height depends on the place alone: it fades in and out (b) by the width and contrast of its blades, so nothing grows as you ride up
        float j=aG.w,wa=(uBand.y-uBand.x)*.6,wb=(uBand.w-uBand.z)*.6,b=smoothstep(0.,wa+.001,D-uBand.x-j*wa*.66+(uBand.y>0.?0.:9.))*(1.-smoothstep(0.,wb,D-uBand.z-j*wb*.66));
        float T=clamp(uThin.x/max(D,.1),uThin.y,1.)*uThin.z,live=clamp((T*1.12-aG.z)/(.12*T),0.,1.);b*=live*uUp;
        bool lk=lakeK(p)>=1.&&coreK(p)<1.;if(b>.01&&(lk||coreK(p)>=1.)){vec4 mk=lk?vec4(1.,texture2D(uLakeN,(p-vec2(-2900.625,-3350.625))/1001.25).b,0.,1.):maskAt(p);float rd=mk.r*15.94;vec3 c=lk?textureLod(uNearC,vec3((p-vec2(-2900.,-3350.))/1000.,5.),3.).rgb:coreCol(p,3.);if(lk&&texture2D(uLakeN,(p-vec2(-2900.625,-3350.625))/1001.25).a<.511)rd=0.;float gr=smoothstep(-.004,.022,c.g-max(c.r*.96,c.b*1.12));vec4 ns=texture(uNoise,p/23.);
         float k=step(aG.w*.7+.02,gr*(.82+.6*ns.b))*mix(1.,.62,smoothstep(.35,.75,mk.b))*smoothstep(2.0,2.7,rd+aG.w*.7)*smoothstep(1.4,2.2,mk.g*15.94+aG.w);
         if(!lk)k*=smoothstep(3.85,4.15,texture(uPave,(p+vec2(2001.25,3001.25))/vec2(4002.5,6002.5)).g*15.94-aG.w*.2); // behind the kerbs of the main street
         if(uRoad>0.)k*=smoothstep(uRoad,uRoad*.55,rd+ns.a*2.)*(.35+.65*smoothstep(.36,.56,ns.r*.5+texture(uNoise,p/7.).g*.5)); // rank grass nobody mows, in drifts along the lane
         if(k>.02){float h=hAt(p);vec4 z=zones(p,h);float s=uHH*(.62+.55*aG.w*aG.w+.55*ns.r)*k*mix(.62,1.,smoothstep(2.4,4.2,rd))*(uRoad>0.?1.:z.x),w=gust(p);
          vec3 g=meadow(c,p,h,z,ns,aG.w);
          s*=1.-smoothstep(1.1,2.,length(vec2(hAt(p+vec2(1.,0.))-h,hAt(p+vec2(0.,1.))-h))); // on a drop the blades would be drawn out to strings
          if(uSnow>0.){float q=fract(aG.w*13.7);s*=mix(1.,q<.09?.62:0.,smoothstep(q*.5,q*.5+.5,uSnow));if(uBand.y<-1.)s*=1.-uSnow;g=mix(g,vec3(.23,.17,.085),.75*uSnow);} // only the tallest dry stalks still look out of the snow
          float y=h-.03+.12*step(dot(p-vec2(36.,-1904.),p-vec2(36.,-1904.)),420.)+.26*step(dot(p-vec2(52.,-1735.),p-vec2(52.,-1735.)),1000.)-1000.;
          o0=vec4(floor(y),fract(y),hAt(p+vec2(1.,0.))-h,hAt(p+vec2(0.,1.))-h);o1=vec4(g,s);if(uBand.x>=8.&&uBand.w>60.){vec3 n=normalize(vec3(-o0.z,1.,-o0.w));b*=1.-smoothstep(.42,.70,dot(n,normalize(cameraPosition-vec3(p.x,h,p.y))));} // seen from above, the clump pictures would lie on the slope like scales
          o2=vec4(w,b,terrainShade(vec3(p.x,h,p.y)));if(z.w<fract(aG.w*37.7)&&uBand.y<-1.)o1.a=0.;}}}`.replaceAll('texture2D(','texture('),
       fragmentShader:'precision highp float;flat in vec4 o0,o1,o2;layout(location=0) out vec4 a;layout(location=1) out vec4 b;layout(location=2) out vec4 c;void main(){a=o0;b=o1;c=o2;}'});
      const bake=new THREE.Scene(),bp=new THREE.Points(bg,bm);bp.frustumCulled=false;bake.add(bp);
      const card=key==='card',flower=key==='flower';if(card)u.tCard={value:T.turf};
      const m=lam({side:THREE.DoubleSide,...(card?{alphaTest:.42,alphaToCoverage:Q.msaa,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.ZeroFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor}:{})},{key:'grass-'+key,snow:'0.',uniforms:u,sh:'vS',vp:`attribute vec4 aG;attribute float aB;attribute vec2 aW;uniform vec2 uC;uniform float uS,uWind,uPx,uPer,uSoft;uniform vec4 uThin;varying float vF;uniform highp sampler2D uB0,uB1,uB2;varying vec3 vG;varying float vT,vB;varying vec2 vS,vC;`,
       vb:`{ivec2 id=ivec2(gl_InstanceID%${BW},gl_InstanceID/${BW});vec4 b1=texelFetch(uB1,id,0);transformed=vec3(0.,-1e5,0.);vG=vec3(.1);vT=0.;vB=aB;vF=0.;vS=vec2(1.);vC=vec2(0.);float s=b1.a;
         if(s>0.){vec4 b0=texelFetch(uB0,id,0),b2=texelFetch(uB2,id,0);vec2 p=(fract(aG.xy-uC/uS)-.5)*uS+uC;float w=b2.x,b=b2.y,D=distance(p,uC),wd=min(2.4,uThin.w/sqrt(clamp(uThin.x/max(D,.1),uThin.y,1.)*uThin.z));vF=${card?'b':'D<uSoft?1.:b'};vS=b2.zw;vec3 q=position,bn=normal;float t=min(q.y,1.3),turn=fract(aG.z*uPer);
          ${card?`vec2 to=normalize(p-uC);float a=(turn-.5)*2.3,ca=cos(a),sa=sin(a);to=mat2(ca,-sa,sa,ca)*to;vec2 sd=vec2(-to.y,to.x);vC=vec2((q.x+.5+floor(fract(aG.w*17.3)*4.))*.25,q.y);q.x*=fract(aG.w*91.7)<.5?-1.:1.;
          float sz=fract(aG.w*53.1);vec2 fl=sd*q.x*(1.25+.75*sz)*min(wd,1.4)+to*(q.z*.7+t*t*(.10+.35*sz));fl+=sd*t*t*(fract(aG.w*29.3)-.5)*.5;q.y*=.72+.56*fract(aG.w*71.9);fl+=vec2(.8,.55)*w*uWind*t*t*.40;q=vec3(fl.x,q.y*(1.-.15*abs(w)*t),fl.y);bn=vec3(-to.x,.3,-to.y)*.5;`
          :`float a=turn*6.283;mat2 r=mat2(cos(a),-sin(a),sin(a),cos(a));bn.xz=r*bn.xz;float hw=length(aW)*s,px=distance(p,uC)*uPx;q.xz+=aW*(clamp(max(wd,px*.55/max(hw,1e-4)),1.,6.)*b-1.);q.xz=r*q.xz;
          q.xz+=vec2(.8,.55)*w*uWind*t*t*.55;q.y*=1.-.18*abs(w)*t;`}
          transformed=vec3(p.x,b0.x+1000.+b0.y,p.y)+q*s;transformed.y+=dot(q.xz*s,b0.zw);
          vG=b1.rgb;vT=t;objectNormal=normalize(vec3(-b0.z,1.,-b0.w)+bn*.24);${extra||''}}}`,
       vm:'vNormal=normalize(normalMatrix*objectNormal);',fp:'varying vec3 vG;varying float vT,vB,vF;varying vec2 vS,vC;uniform sampler2D tCard;',
       fc:flower?'diffuseColor.rgb=vG;':card?'{vec4 t=texture2D(tCard,vC);vec2 tx=vC*vec2(1024.,128.);float lv=max(0.,.5*log2(max(dot(dFdx(tx),dFdx(tx)),dot(dFdy(tx),dFdy(tx)))));diffuseColor.a=min(1.,t.a*(1.+lv*.22))*mix(.40,1.,vF);float far=smoothstep(.3,2.6,lv);diffuseColor.rgb=mix(vG*mix(.50+.98*t.r,.98,.25+far*.55),vG.g*'+(LUSH?'vec3(1.42,1.10,.42),t.g*.5':'vec3(1.62,1.28,.66),t.g*(.70-.30*far)')+')*mix(mix(.74,.97,far),1.08,min(1.,vT*1.4));diffuseColor.rgb=mix(vG*.97,diffuseColor.rgb,.25+.75*vF);}'
        :'float bt=min(vT,1.);diffuseColor.rgb=mix(vG*mix(.80,1.16,fract(vB*5.3)),'+(LUSH?'vG.g*vec3(1.42,1.10,.42),smoothstep(.62,.95,vB)*(.35+.4*bt)':'vG.g*vec3(1.62,1.28,.66),smoothstep(.55,.92,vB)*(.35+.45*bt)')+')*mix(.42,1.30,bt);diffuseColor.rgb=mix(vG*.97,diffuseColor.rgb,vF);',fn:'normal=normalize(vNormal);',
       fe:flower?'':'{vec3 vd=normalize(vW-cameraPosition);outgoingLight+=diffuseColor.rgb*uSunCol*tsh.r*vF*min(vT,1.)*(.12+.6*pow(max(dot(vd,uSun),0.),4.));}'});
      const q=new THREE.Mesh(g,m);q.frustumCulled=false;q.receiveShadow=Q.grassShadow;if(card)q.renderOrder=6;scene.add(q);this.sets.push({key,m:q,u,s,C,per,a,live,pts,bg,bake,rt,band,thin,low,road})};
    mk(shape(N.turf,1),1,{n:13,hh:.27,band:[0,0,5.5,8.5],span:24,soft:1e9},'near');mk(shape(N.turf_l,1),1,{n:13,hh:.27,band:[5.5,8.5,11,24],thin:9,low:.4},'near');
    mk(shape(N.meadow,1),2,{n:LUSH?1.6:2.2,hh:.36,band:[0,0,7,11],span:36,soft:1e9},'near');mk(shape(N.meadow_l,1),2,{n:LUSH?1.6:2.2,hh:.36,band:[7,11,15,36],thin:14},'near');
    {const g=new THREE.InstancedBufferGeometry(),p=[],n=[],ix=[];for(let j=0;j<2;j++)for(let i=0;i<3;i++){p.push(i/2-.5,j,i===1?-.22:0);n.push(0,1,0)}ix.push(0,1,3,1,4,3,1,2,4,2,5,4);g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('aB',new THREE.Float32BufferAttribute(new Float32Array(6),1));g.setAttribute('aW',new THREE.Float32BufferAttribute(new Float32Array(12),2));g.setIndex(ix);
      mk(g,3,{n:8,hh:LUSH?.34:.40,band:[8,22,45,84],thin:14,low:.17,soft:0},'card')}
    mk(shape(N.verge,1),4,{n:11,hh:.72,band:[0,0,9,13],road:8.5,span:44,soft:1e9},'near');mk(shape(N.verge_l,1),4,{n:11,hh:.72,band:[9,13,17,44],thin:14,road:8.5},'near');
    // flowers: five-petal discs, thick in some meadows and nearly absent in others
    const p=[],n=[],ix=[];for(let i=0;i<5;i++){const a=i*1.2566,b=p.length/3;for(const[r,o]of[[0,0],[.075,-.42],[.10,0],[.075,.42]]){p.push(Math.cos(a+o)*r,1+(r?.02:0),Math.sin(a+o)*r);n.push(0,1,0)}ix.push(b,b+2,b+1,b,b+3,b+2)}
    p.push(-.008,0,0,.008,0,0,0,1,0);n.push(0,1,0,0,1,0,0,1,0);const b=p.length/3-3;ix.push(b,b+1,b+2);const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('aB',new THREE.Float32BufferAttribute(new Float32Array(p.length/3),1));g.setAttribute('aW',new THREE.Float32BufferAttribute(new Float32Array(p.length/3*2),2));g.setIndex(ix);
    mk(g,5,{n:LUSH?4.5:9,hh:LUSH?.36:.42,band:[-9,-8,26,42],thin:14,low:LUSH?.4:.2},'flower',`{float f=fract(aG.w*7.7);${LUSH?'':'if(position.y>.97)transformed.xz+=q.xz*s*.35;'}vec3 fc=f<${LUSH?'.45':'.30'}?vec3(.90,.62,.03):f<.78?vec3(.85,.85,.80):f<.92?vec3(.36,.16,.55):vec3(.75,.18,.36);bool pet=length(position.xz)>.03;vG=position.y>.97?(pet?fc:vec3(.8,.5,.05)):vec3(.1,.16,.04);}`)}
  /** how much grass to keep (1 = all). It changes slowly, and what stays grows wider */
  density(k){this.want=k}
  ease(dt){this.k+=Math.max(-.12*dt,Math.min(.06*dt,this.want-this.k))}
  /** half: at a high frame rate every field is laid out anew in every other picture only; a tussock keeps its place, so nothing shows but the wind at 60 steps a second */
  update(cam,fr,gl,H,half){this.n=(this.n||0)+1;U.uPx.value=2*Math.tan(cam.fov*Math.PI/360)/H;const S=this.ball??=new THREE.Sphere(),X=cam.position.x,Z=cam.position.z,up=cam.position.y-height(X,Z);
    for(const[i,{m,u,s,C,per,a,live,pts,bg,bake,rt,band,thin,low,road}]of this.sets.entries()){if(half&&(this.n+i&1))continue;u.uC.value.set(X,Z);const top=s>100?70:30;u.uUp.value=1-step01(top*.55,top,up);u.uThin.value.z=this.k;if(!(m.visible=up<top))continue;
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
  for(const n of['cart','bike']){const R=W.routes[n];for(let i=0;i<R.x.length;i++)for(let t=0;t<(n==='cart'?1.6:.8);t++){if(r()>.55)continue;const a=r()*6.283,d=3.6+r()*r()*46,x=R.x[i]+Math.cos(a)*d,z=R.z[i]+Math.sin(a)*d,s=.14+Math.pow(r(),5)*1.5;if(roadDist(x,z)<4.6+1.9*s||built(x,z)||W.mask[(Math.round((z+3000)/2.5)*1601+Math.round((x+2000)/2.5))*4+1]<16*(2+s))continue;L[r()*5|0].push([x,z,s])}}
  L.forEach((a,k)=>{const by=new Map();for(const t of a){const c=Math.floor(t[0]/300)+','+Math.floor(t[1]/300);by.has(c)?by.get(c).push(t):by.set(c,[t])}
    for(const c of by.values()){const im=new THREE.InstancedMesh(kinds[k],m,c.length);c.forEach(([x,z,s],i)=>{const h=height(x,z),d=Math.max(.6,s);tl.set((height(x-d,z)-height(x+d,z))/(2*d),1.25,(height(x,z-d)-height(x,z+d))/(2*d)).normalize();M.compose(new V3(x,h+.04*s,z),q2.setFromUnitVectors(up,tl).multiply(q.setFromEuler(e.set(r()*.25,r()*6.3,r()*.25))),new V3(s*(.9+r()*.5),s*(.8+r()*.3),s));im.setMatrixAt(i,M)});im.castShadow=im.receiveShadow=true;im.computeBoundingSphere();im.userData.range=260;scene.add(im);cull.push(im)}})}
export const cull=[]; // small props switched off beyond their range
export function cullProps(p){for(const m of cull){const s=m.userData.at||m.boundingSphere||m.geometry.boundingSphere;m.visible=s.center.distanceTo(p)-s.radius<m.userData.range}}
