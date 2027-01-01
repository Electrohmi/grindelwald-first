// World data + shared shading: heights, terrain (CDLOD), atmosphere, terrain shadows.
import {breath} from './breath.js';
import * as THREE from 'three';
export const V3=THREE.Vector3;
export const CORE={x:-2000,z:-3000,w:1601,h:2401,s:2.5}, MID={x:-11000,z:-5980,w:2049,h:2049,s:10};
export const U={ // uniforms shared by every material
  uSun:{value:new V3(0,1,0)},uSunCol:{value:new THREE.Color(1,1,1)},uFogA:{value:new THREE.Color()},uFogB:{value:new THREE.Color()},
  uHaze:{value:1},uSnow:{value:0},uFall:{value:0},uTime:{value:0},uShade:{value:null},uNoise:{value:null},uWind:{value:1},
  uCoreH:{value:null},uMidH:{value:null},uCoreN:{value:null},uMidN:{value:null},uMask:{value:null},uCoreC:{value:null},uMidC:{value:null},
  uTreeR:{value:70},uTreeK:{value:1},uShR:{value:90},uShC:{value:new V3()},uPave:{value:null},uLakeH:{value:null},uNearH:{value:null},uNearN:{value:null},uNearC:{value:null},uWideC:{value:null},uLakeN:{value:null},uEye:{value:new V3()},uLN:{value:30},uPx:{value:.001},uLandA:{value:null},uLandB:{value:null},uLandC:{value:null},
  uTown:{value:0},tGrain:{value:null},tNear:{value:null},uNearM:{value:new THREE.Matrix4()},uNearS:{value:new THREE.Vector2(1024,.03)}}; // town.js
/** the colours of the finished picture, worked out with the tone mapping so that no further pass is needed: more depth between light and dark, warm light against cool shade, meadows less yellow; white stays white. ?grade=0 leaves it out, to compare */
/** ?grass=0: the meadows as they were, greener and with fewer flowers, to compare */
export const LUSH=new URLSearchParams(location.search).get('grass')==='0';
const GRADE=new URLSearchParams(location.search).get('grade')==='0'?'':`c.r-=.16*max(0.,min(c.r,c.g)-c.b)*step(c.r,c.g);${LUSH?'':'{float k=max(0.,c.g-max(c.r,c.b));c+=k*vec3(.10,-.20,.16);}'}c=sqrt(max(c,0.));c=mix(c,c*c*(3.-2.*c),.30);float g=dot(c,vec3(.3,.6,.1));c*=mix(mix(vec3(.945,.995,1.07),vec3(1.03,1.,.955),smoothstep(.12,.72,g)),vec3(1.),smoothstep(.74,.92,g));c=clamp(c*c,0.,1.);`;
// bright, colourful picture: soft highlight roll-off that keeps hue, open shadows, livelier greens and blues
THREE.ShaderChunk.tonemapping_pars_fragment=THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',`vec3 CustomToneMapping(vec3 c){c*=toneMappingExposure;c=max(c,vec3(0.));
  float p=max(c.r,max(c.g,c.b));const float s=.70;if(p>s){float q=s+(1.-s)*(1.-exp(-(p-s)/(1.-s)*.62));vec3 n=c*q/p;float w=1.-1./(1.+.22*(p-q));c=mix(n,vec3(q),w);}
  float l=dot(c,vec3(.25,.65,.10));c=mix(c,sqrt(max(c,0.))*.62*(.4+l),.10*(1.-smoothstep(.0,.30,l)));l=dot(c,vec3(.25,.65,.10));float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),sat=(mx-mn)/max(mx,1e-3);c=clamp(mix(vec3(l),c,1.+.46*(1.-sat*.8)),0.,1.);${GRADE}return c;}`);
if(!THREE.ShaderChunk.tonemapping_pars_fragment.includes('.62*(.4+l)'))console.error('tone chunk changed');
/** aniso: how many looks at a picture lying at a slant to the eye may cost; half of the time the ground takes goes into this, so phones get few */
export const TUNE={aniso:16,stones:true}; // stones: the tracks with a shade for every stone (?ground=0: as before)
export const W={};                       // world.json + typed arrays

// ---- PNG reader: canvas pixels can be colour-managed or noised by privacy modes, so decode bytes directly
async function png(url,onBytes){
  const r=await fetch(url);if(!r.ok)throw new Error(url+' '+r.status);
  const b=new Uint8Array(await r.arrayBuffer());onBytes&&onBytes(b.length);
  const dv=new DataView(b.buffer);let p=8,w=0,h=0;const idat=[];
  while(p<b.length){const n=dv.getUint32(p),t=String.fromCharCode(...b.subarray(p+4,p+8));
    if(t==='IHDR'){w=dv.getUint32(p+8);h=dv.getUint32(p+12)}else if(t==='IDAT')idat.push(b.subarray(p+8,p+8+n));p+=n+12}
  const raw=new Uint8Array(await new Response(new Blob(idat).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
  const L=w*3,o=new Uint8Array(L*h);
  for(let y=0,i=0;y<h;y++){if(!(y&15))await breath();const f=raw[i++],c=y*L,u=c-L;
    for(let x=0;x<L;x++){const v=raw[i++],a=x>2?o[c+x-3]:0,q=y?o[u+x]:0;let e=0;
      if(f===1)e=a;else if(f===2)e=q;else if(f===3)e=(a+q)>>1;else if(f===4){const d=y&&x>2?o[u+x-3]:0,k=a+q-d,A=Math.abs(k-a),B=Math.abs(k-q),C=Math.abs(k-d);e=A<=B&&A<=C?a:B<=C?q:d}
      o[c+x]=v+e}}
  return{w,h,d:o}}
async function heights(name,m,cb){
  const {w,h,d}=await png('data/'+name+'.png',cb),H=new Float32Array(w*h),row=new Int32Array(w),M=m.sc>99?0xffffff:0xffff;
  for(let y=0,i=0;y<h;y++){if(!(y&31))await breath();let left=0;for(let x=0;x<w;x++,i++){let z=d[i*3+2]<<16|d[i*3]<<8|d[i*3+1],e;
      if(!i)e=z;else e=z&1?-((z+1)>>1):z>>1;
      // e = second difference; du = du(row above)+e ; u = u(left)+du
      row[x]+=e;left+=row[x];H[i]=(left&M)/m.sc+m.off}}
  return H}
const ftex=(H,w,h)=>{const t=new THREE.DataTexture(H,w,h,THREE.RedFormat,THREE.FloatType);t.needsUpdate=true;return t};
function normals(H,g){const {w,h,s}=g,o=new Uint8Array(w*h*2);
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
    const l=H[x?i-1:i],r=H[x<w-1?i+1:i],u=H[y?i-w:i],d=H[y<h-1?i+w:i],a=(l-r)/(2*s),b=(u-d)/(2*s),k=127/Math.sqrt(a*a+b*b+1);
    o[i*2]=128+a*k;o[i*2+1]=128+b*k}
  const t=new THREE.DataTexture(o,w,h,THREE.RGFormat);t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.unpackAlignment=1;t.anisotropy=Math.min(TUNE.aniso,4);t.needsUpdate=true;return t}
const bil=(H,g,x,z)=>{let u=(x-g.x)/g.s,v=(z-g.z)/g.s;u=Math.min(g.w-1.001,Math.max(0,u));v=Math.min(g.h-1.001,Math.max(0,v));
  const i=u|0,j=v|0,a=u-i,b=v-j,k=j*g.w+i;return(H[k]*(1-a)+H[k+1]*a)*(1-b)+(H[k+g.w]*(1-a)+H[k+g.w+1]*a)*b};
// the square round the Bachalpsee, west of the core: same 2.5 m grid, laid into the coarse terrain
const LAKE={x:-2900,z:-3350,s:2.5,w:401,h:401},lakeK=(x,z)=>Math.max(0,Math.min(1,Math.min(x+2900,-1900-x,z+3350,-2350-z)/40));
// and the mountains round it: 2.5 m heights, 0.8 m photo; its east side runs under the core
const NEAR={x:-5100,z:-4450,s:2.5,w:1921,h:1281},nearK=(x,z)=>Math.max(0,Math.min(1,Math.min(x+5100,-300-x,z+4450,-1250-z)/120));
const wide=(x,z)=>{const k=lakeK(x,z),n=k<1?nearK(x,z):0;let m=k<1&&n<1?bil(W.mid,MID,x,z):0;if(n>0)m=m*(1-n)+bil(W.near,NEAR,x,z)*n;return k>0?m*(1-k)+bil(W.lakeH,LAKE,x,z)*k:m};
/** 1.75 at the edge of the gravel path by the lake, less on it (as drawn) */
export const gravel=(x,z)=>U.uLakeN.value.image.data[(Math.round((z+3350)/1.25)*801+Math.round((x+2900)/1.25))*4+2]/16;
/** metres to the nearest lake shore, negative on the water; 32 away from the lakes */
export const shore=(x,z)=>lakeK(x,z)>0?bil(W.shore,LAKE,x,z):32;
export function height(x,z){
  if(W.floor&&inValley(x,z))return W.deck?.(x,z)??floorAt(x,z); // the raised pavement of center.js lies over the drawn ground
  const e=Math.min(x+2000,2000-x,z+3000,3000-z);if(e<=0)return wide(x,z);
  const c=bil(W.core,CORE,x,z);if(e>=60)return c;const k=e/60;return c*k+wide(x,z)*(1-k)}
// ---- the floor of the valley from Schwendi to the main street: heights every 2 m and a drawn map of what lies where (tools/ground.py), shown by floor.js. The terrain under it is let down
export const RB={x:-3950,z:1330,w:1472,h:576};
const inValley=(x,z)=>x>RB.x&&x<RB.x+RB.w*2-2&&z>RB.z&&z<RB.z+RB.h*2-2;
/** the triangle of the drawn ground that (x,z) lies in: found through a list for every 4 m square */
function floorAt(x,z){const F=W.floor,{P,T,cell,list}=F,k=(z-RB.z>>2)*F.w+(x-RB.x>>2);let best=0,by=-1;for(let n=cell[k];n<cell[k+1];n++){const t=list[n]*3,a=T[t]*3,b=T[t+1]*3,c=T[t+2]*3,e1=P[b]-P[a],f1=P[b+2]-P[a+2],e2=P[c]-P[a],f2=P[c+2]-P[a+2],d=e1*f2-e2*f1,u=((x-P[a])*f2-e2*(z-P[a+2]))/d,v=(e1*(z-P[a+2])-(x-P[a])*f1)/d,m=Math.min(u,v,1-u-v);if(m>=-1e-5)return P[a+1]+(P[b+1]-P[a+1])*u+(P[c+1]-P[a+1])*v;if(m>by){by=m;best=P[a+1]+(P[b+1]-P[a+1])*u+(P[c+1]-P[a+1])*v}}return best}
/** metres inside (+) or outside (-) of: 0 road, 1 road or pavement, 2 anything paved, 3 water, 4 railway, 5 wood; at most 4 either way */
export const land=(x,z,k)=>{if(!inValley(x,z))return -4;if(k<3)return(W.land.a[((z-RB.z|0)*2944+(x-RB.x|0))*4+k]-128)/31.75;return(W.land.b[((z-RB.z>>1)*1472+(x-RB.x>>1))*4+k-3]-128)/31.75};
/** Spillstattstrasse where it dips below the railway: [x,z,y] along its middle */
export const UNDER=[[-1611.6,2063.4,1030.5],[-1606.2,2067.1,1030.1],[-1601.7,2071.9,1029.5],[-1598.3,2076.9,1029],[-1594.9,2084.4,1028.2],[-1594,2088,1027.9],[-1594.3,2092.2,1027.5],[-1595.6,2099.6,1026.7],[-1597,2104.7,1026.1],[-1599.6,2111.5,1025.4]];
/** height of that road beside (x,z) and how far away its middle is, or null */
export function underY(x,z){let b=99,y=0;for(let i=1;i<UNDER.length;i++){const[p,q]=[UNDER[i-1],UNDER[i]],dx=q[0]-p[0],dz=q[1]-p[1],t=Math.max(0,Math.min(1,((x-p[0])*dx+(z-p[1])*dz)/(dx*dx+dz*dz))),d=Math.hypot(x-p[0]-dx*t,z-p[1]-dz*t);if(d<b){b=d;y=p[2]+(q[2]-p[2])*t}}return b<12?[y,b]:null}
async function layFloor(F){const L=W.rail,n=L.n,nx=L.nx=new Float32Array(n),nz=L.nz=new Float32Array(n);
  for(let i=0;i<n;i++){const a=Math.max(0,i-2),b=Math.min(n-1,i+2),dx=L.x[b]-L.x[a],dz=L.z[b]-L.z[a],l=Math.hypot(dx,dz);nx[i]=-dz/l;nz[i]=dx/l} // to the right, seen towards Grindelwald
  // the mesh as tools/plan.py wrote it: points by squares of 128 m, then triangles
  const D=F.d,head=new Uint32Array(D.slice(0,1664).buffer),nv=head[0],nt=head[1],P=new Float32Array(nv*3),T=new Uint32Array(nt*3),first=new Uint32Array(208);let o=1664,k=0;const at=(b,i)=>{let v=0;for(let q=0;q<b;q++)v+=D[o+q*(b===2?nv:nt)+i]*2**(8*q);return v};
  for(let c=0;c<3;c++){k=0;for(let q=0;q<207;q++)for(let m=head[2+q];m--;k++)P[k*3+[0,2,1][c]]=c<2?at(2,k)/100+(c?RB.z+(q/23|0)*128:RB.x+q%23*128):at(2,k)/50+900;o+=nv*2}
  {const a=o,b=o+nt*3,c=o+nt*6;let p=0;for(let i=0;i<nt;i++){o=a;const d=at(3,i);p+=d&1?-(d+1)/2:d/2;o=b;const u=at(3,i);o=c;const v=at(3,i);T[i*3]=p;T[i*3+1]=p+u;T[i*3+2]=p+v}}for(let q=0;q<207;q++)first[q+1]=first[q]+head[209+q];
  await breath();
  // along its edge it takes the height of the terrain around it
  const edge=(x,z)=>Math.min(x-RB.x,RB.x+RB.w*2-2-x,z-RB.z,RB.z+RB.h*2-2-z);for(let i=0;i<nv;i++){const x=P[i*3],z=P[i*3+2],e=edge(x,z);if(e<30){const t=Math.max(0,e-2)/28,f=t*t*(3-2*t);P[i*3+1]=height(x,z)*(1-f)+P[i*3+1]*f}}
  // which triangles touch each square of 4 m
  const w=RB.w/2|0,h=RB.h/2|0,cell=new Uint32Array(w*h+1),over=async f=>{for(let t=0;t<nt;t++){if(!(t&2047))await breath();const a=T[t*3]*3,b=T[t*3+1]*3,c=T[t*3+2]*3,x0=Math.min(P[a],P[b],P[c]),x1=Math.max(P[a],P[b],P[c]),z0=Math.min(P[a+2],P[b+2],P[c+2]),z1=Math.max(P[a+2],P[b+2],P[c+2]);const I=Math.min(w-1,x1-RB.x>>2),J=Math.min(h-1,z1-RB.z>>2);
      const ax=P[a],az=P[a+2],bx=P[b],bz=P[b+2],cx=P[c],cz=P[c+2],out=(px,pz,qx,qz,X,Z)=>{const nx=pz-qz,nz=qx-px,d=(X-px)*nx+(Z-pz)*nz,r=2.01*(Math.abs(nx)+Math.abs(nz));return[d-r,d+r]};
      for(let j=z0-RB.z>>2;j<=J;j++)for(let i=x0-RB.x>>2;i<=I;i++){if(I>(x0-RB.x>>2)&&J>(z0-RB.z>>2)){const X=RB.x+i*4+2,Z=RB.z+j*4+2,s=(bx-ax)*(cz-az)-(cx-ax)*(bz-az)>0?1:-1;let ok=true;for(const[p,q,r,u]of[[ax,az,bx,bz],[bx,bz,cx,cz],[cx,cz,ax,az]]){const m=out(p,q,r,u,X,Z);if(s>0?m[1]<0:m[0]>0){ok=false;break}}if(!ok)continue}f(j*w+i,t)}}};
  await over(q=>cell[q+1]++);for(let q=0;q<w*h;q++)cell[q+1]+=cell[q];const list=new Uint32Array(cell[w*h]),fill=cell.slice();await over((q,t)=>{list[fill[q]++]=t});W.floor={P,T,first,cell,list,w};
  const drop=async(A,g)=>{for(let j=Math.max(0,Math.ceil((RB.z-g.z)/g.s));j<g.h&&g.z+j*g.s<RB.z+RB.h*2-2;j++){if(!(j&7))await breath();for(let i=Math.max(0,Math.ceil((RB.x-g.x)/g.s));i<g.w&&g.x+i*g.s<RB.x+RB.w*2-2;i++){const x=g.x+i*g.s,z=g.z+j*g.s,e=edge(x,z);if(e<=2)continue;const k=Math.min(1,(e-2)/8),q=j*g.w+i,f=floorAt(x,z);A[q]=A[q]*(1-k)+Math.min(A[q],f-3-Math.min(4,e*.04))*k}}};
  await drop(W.mid,MID);await drop(W.core,CORE)}
async function landMap(u,cb){const r=await fetch(u);if(!r.ok)throw new Error(u);const b=await r.blob();cb(b.size);const im=await createImageBitmap(b),c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);const d=new Uint8Array(g.getImageData(0,0,c.width,c.height).data.buffer),t=new THREE.DataTexture(d,c.width,c.height);im.close();t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=Math.min(TUNE.aniso,8);t.needsUpdate=true;return t}
/** nearest point of the railway: [metres along it, metres beside it], or null when further than 60 m */
export function railAt(x,z){const L=W.rail;if(!L||x<RB.x||x>-1200||z<RB.z||z>RB.z+RB.h*2)return null;let b=3600,k=-1;for(let i=0;i<L.n;i+=8){const d=(L.x[i]-x)**2+(L.z[i]-z)**2;if(d<b+3000&&d<b){b=d;k=i}}if(k<0)return null;for(let i=Math.max(0,k-9);i<=Math.min(L.n-1,k+9);i++){const d=(L.x[i]-x)**2+(L.z[i]-z)**2;if(d<b){b=d;k=i}}return[k,(x-L.x[k])*L.nx[k]+(z-L.z[k])*L.nz[k]]}
/** the ground exactly as it is drawn near the viewer: two flat triangles per 2.5 m square */
export function ground(x,z){if(inValley(x,z))return floorAt(x,z);let G=CORE,H=W.core;if(Math.min(x+2000,2000-x,z+3000,3000-z)<60){if(x>-2000||lakeK(x,z)<1)return height(x,z);G=LAKE;H=W.lakeH}const u=(x-G.x)/2.5,v=(z-G.z)/2.5,i=u|0,j=v|0,a=u-i,b=v-j,k=j*G.w+i,p=H[k],q=H[k+1],r=H[k+G.w],s=H[k+G.w+1];
  return(i+j)&1?(a+b<1?p+(q-p)*a+(r-p)*b:s+(r-s)*(1-a)+(q-s)*(1-b)):(b>a?p+(r-p)*b+(s-r)*a:p+(q-p)*a+(s-q)*b)}
/** is the road here paved (surveyed surface) */
export function paved(x,z){const i=Math.round((x+2000)/2.5),j=Math.round((z+3000)/2.5);return i>=0&&j>=0&&i<=1600&&j<=2400&&W.pave[j*1601+i]>127}
/** what a wheel stands on, by the same rules as the picture of the ground: 'hard' asphalt, 'dirt' (gravel road, or the gravel beside asphalt), 'grass' */
export function surface(x,z){const u=(x+2000)/2.5,v=(z+3000)/2.5,i=Math.floor(u),j=Math.floor(v);if(i<0||j<0||i>=1600||j>=2400)return'grass';const a=u-i,b=v-j,k=j*1601+i,mix=(A,n,o)=>(A[k*n+o]*(1-a)+A[(k+1)*n+o]*a)*(1-b)+(A[(k+1601)*n+o]*(1-a)+A[(k+1602)*n+o]*a)*b;
  const d=Math.max(Math.abs(mix(W.mask,4,3)-128)/15.8,mix(W.mask,4,0)/16-.4);return d>2.6?'grass':d<1.92&&mix(W.pave,1,0)>127?'hard':'dirt'}
/** road, pavement, railway or water in the valley: nothing grows there */
export const onRoad=(x,z)=>inValley(x,z)&&(land(x,z,1)>-.6||land(x,z,3)>-1.9||land(x,z,2)>1.2||land(x,z,4)>-.4);
/** is a house standing here (its outline, generously) */
export const built=(x,z)=>W.built.has(Math.floor(x/2)+','+Math.floor(z/2));
export function roadDist(x,z){const i=Math.round((x+2000)/2.5),j=Math.round((z+3000)/2.5);return i<0||j<0||i>1600||j>2400?99:W.mask[(j*1601+i)*4]/16}

export async function loadImage(u){const r=await fetch(u);if(!r.ok)throw new Error(u);const b=await r.blob();const im=await createImageBitmap(b,{premultiplyAlpha:'none',imageOrientation:'flipY'});im.bytes=b.size;return im}
export async function tex(u,srgb,rep=true){const im=await loadImage(u),t=new THREE.Texture(im);t.flipY=false;if(srgb)t.colorSpace=THREE.SRGBColorSpace;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(TUNE.aniso,8);t.needsUpdate=true;return t}

async function photoArray(R,urls,size,cb){ // orthophoto tiles -> one texture array
  const a=new THREE.DataArrayTexture(null,size,size,urls.length);a.colorSpace=THREE.SRGBColorSpace;a.magFilter=THREE.LinearFilter;a.minFilter=THREE.LinearMipmapLinearFilter;a.generateMipmaps=true;a.anisotropy=Math.min(TUNE.aniso,8);a.needsUpdate=true;
  R.initTexture(a);let left=urls.length;
  await Promise.all(urls.map(async(u,i)=>{const r=await fetch(u);if(!r.ok)throw new Error(u);const b=await r.blob();cb&&cb(b.size);
    const im=await createImageBitmap(b,{resizeWidth:size,resizeHeight:size,resizeQuality:'high'});await breath(0); // one picture at a time to the graphics card
    if(urls.length===4){const c=W.photoM??=Object.assign(document.createElement('canvas'),{width:1024,height:1024});c.getContext('2d').drawImage(im,i%2*512,(i>>1)*512,512,512)}
    if(urls.length===9){const c=W.photoW??=Object.assign(document.createElement('canvas'),{width:1536,height:1536});c.getContext('2d').drawImage(im,i%3*512,(i/3|0)*512,512,512)}
    if(urls.length===6){if(i===5)(W.photoL=Object.assign(document.createElement('canvas'),{width:1024,height:1024})).getContext('2d').drawImage(im,0,0,1024,1024);else{const c=W.photoN??=Object.assign(document.createElement('canvas'),{width:1536,height:1024});c.getContext('2d').drawImage(im,i%3*512,(i/3|0)*512,512,512)}}
    if(urls.length===24){const c=W.photo??=Object.assign(document.createElement('canvas'),{width:1536,height:2304});c.getContext('2d').drawImage(im,i%4*384,(i>>2)*384,384,384)} // the maps show the same aerial photo
    const t=new THREE.Texture(im);t.flipY=false;t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;t.needsUpdate=true;
    a.generateMipmaps=--left===0;R.copyTextureToTexture(t,a,null,new V3(0,0,i));t.dispose();im.close()}));
  return a}

export async function load(R,Q,prog){
  const[J,cl,gt,ho,la,ra,to,va]=await Promise.all(['world','cliff','gait','houses','lake','rail','town','valley'].map(async n=>{const r=await fetch(`data/${n}.json`);if(!r.ok)throw new Error(n);return r.json()}));Object.assign(W,J);W.cliff=cl;W.gait=gt;W.houses=ho;W.lake=la;W.rail=ra;W.town=to;W.valley=va;
  // visitors and signs the laser met on the flat top by the First View platform: nothing there may stand out above the middle of its surroundings
  {const K=la.knob,S=K.y.slice();for(let j=3;j<K.h-3;j++)for(let i=3;i<K.w-3;i++){if(K.x+i*K.d<28)continue;const M=[];for(let b=-3;b<4;b++)for(let a=-3;a<4;a++)M.push(S[(j+b)*K.w+i+a]);M.sort((a,b)=>a-b);K.y[j*K.w+i]=Math.min(S[j*K.w+i],M[24]+8)}}
  {const s=W.built=new Set();for(const h of ho){let a=1e9,b=-1e9,c=1e9,d=-1e9;for(let i=0;i<h.v.length;i+=3){a=Math.min(a,h.v[i]);b=Math.max(b,h.v[i]);c=Math.min(c,h.v[i+1]);d=Math.max(d,h.v[i+1])}for(let x=Math.floor((h.o[0]+a/100-.8)/2);x<=(h.o[0]+b/100+.8)/2;x++)for(let z=Math.floor((h.o[1]+c/100-.8)/2);z<=(h.o[1]+d/100+.8)/2;z++)s.add(x+','+z)}}let got=0;const cb=n=>prog((got+=n)/34e6);
  const dim=Q.photo,cu=[],mu=[];for(let j=0;j<6;j++)for(let i=0;i<4;i++)cu.push(`data/c${i}_${j}.webp`);for(let j=0;j<2;j++)for(let i=0;i<2;i++)mu.push(`data/m${i}_${j}.webp`);
  const [core,mid,far,,mask,pave,trees,cc,mc,lh,lm,nc,near,wc,fh,fa,fb,fc]=await Promise.all([heights('core',J.core,cb),heights('mid',J.mid,cb),heights('far',J.far,cb),heights('ring',{off:0,sc:8},cb).then(h=>{W.ring=h}),png('data/mask.png',cb),png('data/pave.png',cb),png('data/trees.png',cb),
    photoArray(R,cu,dim,cb),photoArray(R,mu,Q.photoM,cb),heights('lake',la.h,cb),png('data/lakem.png',cb),photoArray(R,['n0','n1','n2','n3','n4','c_lake'].map(n=>`data/${n}.webp`),Q.photoN,cb),heights('near',{off:1000,sc:20},cb),photoArray(R,Array.from({length:9},(_,i)=>`data/w${i}.webp`),Q.photoW,cb),png('data/valley.png',cb),landMap('data/valley_a.webp',cb),landMap('data/valley_b.webp',cb),tex('data/valley_c.webp',1,false)]);U.uWideC.value=wc;
  await breath();W.near=near;U.uNearH.value=ftex(near,1921,1281);U.uNearN.value=normals(near,NEAR);U.uNearC.value=nc;lakes(lh,lm);
  await breath();for(const[i,j,h]of cl.post)core[j*CORE.w+i]=h; // the rock face mesh stands in front of these
  for(let j=452;j<459;j++)for(let i=808;i<814;i++)if(Math.hypot(i*2.5-2026.8,j*2.5-1138.4)<5.6){const k=j*CORE.w+i;core[k]=Math.min(core[k],2182.8)} // under the concrete of the First View platform
  for(let j=453;j<=457;j++)for(let i=809;i<=813;i++)core[j*CORE.w+i]-=.5; // and under its finer rock
  // inside the station on First the ground lies under its floor: the survey runs up the slope through the back of the hall
  for(let j=460;j<500;j++)for(let i=820;i<850;i++){const x=-2000+i*2.5-84.9,z=-3000+j*2.5+1810.1,e=x*.9856+z*.1689,s=-x*.1689+z*.9856;if(e>-10.2&&e<8.8&&s>-9.3&&s<10.4)core[j*1601+i]=Math.min(core[j*1601+i],2165.4)}
  W.core=core;W.mid=mid;W.far=far;W.treesPng=trees;W.land={a:fa.image.data,b:fb.image.data};U.uLandA.value=fa;U.uLandB.value=fb;U.uLandC.value=fc;await breath();await layFloor(fh);await breath();
  const m=new Uint8Array(mask.w*mask.h*4);for(let i=0,n=mask.w*mask.h;i<n;i++){m[i*4]=mask.d[i*3];m[i*4+1]=mask.d[i*3+1];m[i*4+2]=mask.d[i*3+2];m[i*4+3]=255}W.mask=m;
  {const w=W.world?.routes?.walk??W.routes?.walk;if(!w)console.error('walk route missing');else for(let q=-9;q<11;q++){const p=q<0?[w.x[0]+(w.x[0]-w.x[1])*-q,w.z[0]+(w.z[0]-w.z[1])*-q]:[w.x[q],w.z[q]];const ci=Math.round((p[0]+2000)/2.5),cj=Math.round((p.at(-1)+3000)/2.5);for(let j=cj-3;j<=cj+3;j++)for(let i=ci-3;i<=ci+3;i++){const k=(j*1601+i)*4;m[k]=Math.min(m[k],16*(.6+Math.hypot(i*2.5-2000-p[0],j*2.5-3000-p.at(-1))))}}} // no grass on the footpath to the cliff
  await breath();
  // gravel lane round the First Glider's lower station, traced on the 10 cm aerial photo (the road data leave it out)
  {const L=[[855,-1625],[866,-1616],[873,-1610],[880,-1604.5],[889,-1602.5],[895,-1606],[895.5,-1612],[902,-1618.5],[912,-1622.5]],put=(ax,az,bx,bz,w)=>{const dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz;for(let j=Math.floor((Math.min(az,bz)+2988)/2.5);j<=(Math.max(az,bz)+3012)/2.5;j++)for(let i=Math.floor((Math.min(ax,bx)+1988)/2.5);i<=(Math.max(ax,bx)+2012)/2.5;i++){const x=i*2.5-2000-ax,z=j*2.5-3000-az,t=Math.min(1,Math.max(0,(x*dx+z*dz)/l)),d=Math.max(0,Math.hypot(x-dx*t,z-dz*t)-w),k=(j*1601+i)*4;if(d<3)W.lane.push(j*1601+i);m[k+1]=Math.min(m[k+1],16*d)}};W.lane=[];for(let q=0;q+1<L.length;q++)put(...L[q],...L[q+1],.6);put(890.5,-1616,897,-1612.5,1.6);
    // the paved footpaths between the restaurant and the First View platform, traced on the same photo
    for(const F of[[[31,-1859.3],[35.2,-1855.8],[41.2,-1849.8],[45,-1844.8],[49.6,-1839.2],[53.7,-1835],[56,-1829.6],[56.7,-1823.3],[56.9,-1815],[55.6,-1802.5],[48.7,-1795],[46.2,-1785]],[[55.6,-1802.5],[65,-1802.8]],[[48.5,-1845.8],[48.4,-1855.8],[49.6,-1865.4],[54.5,-1870.8]],[[30.6,-1862.6],[33.5,-1861.4],[35.2,-1855.8]],[[35.8,-1858],[42.9,-1863.3],[50.8,-1867.9]]])for(let q=0;q+1<F.length;q++)put(...F[q],...F[q+1],.25);
    const C=J.routes.cart;for(let q=0;q<17;q++)put(C.x[q],C.z[q],C.x[q+1],C.z[q+1],5.2-q*.16)} // and the yard where the carts are handed out
  // alpha = signed offset from the road's centre line: unlike the plain distance it is linear across the road, so wheel tracks stay clean lines between the 2.5 m texels
  await breath();{const best=new Float32Array(mask.w*mask.h).fill(8),w=mask.w;for(const n of['cart','bike']){const P=J.routes[n];for(let q=0;q+1<P.x.length;q++){const ax=P.x[q],az=P.z[q],dx=P.x[q+1]-ax,dz=P.z[q+1]-az,L=Math.hypot(dx,dz);if(!L)continue;
    const i0=Math.ceil((Math.min(ax,ax+dx)+1992)/2.5),i1=Math.floor((Math.max(ax,ax+dx)+2008)/2.5),j0=Math.ceil((Math.min(az,az+dz)+2992)/2.5),j1=Math.floor((Math.max(az,az+dz)+3008)/2.5);
    for(let j=Math.max(0,j0);j<=Math.min(mask.h-1,j1);j++)for(let i=Math.max(0,i0);i<=Math.min(w-1,i1);i++){const px=i*2.5-2000-ax,pz=j*2.5-3000-az,t=Math.min(1,Math.max(0,(px*dx+pz*dz)/L/L)),d=Math.hypot(px-dx*t,pz-dz*t)*(P.ex?1.92/(1.92+P.ex[q]):1),k=j*w+i;
      if(d<best[k]){best[k]=d;m[k*4+3]=Math.max(0,Math.min(255,Math.round(128+(dx*pz-dz*px>0?d:-d)*15.8)))}}}}}
  await breath();W.maskG=m.slice();const mt=W.maskT=new THREE.DataTexture(W.maskG,mask.w,mask.h);mt.magFilter=THREE.LinearFilter;mt.minFilter=THREE.LinearMipmapLinearFilter;mt.generateMipmaps=true;mt.needsUpdate=true;
  U.uMask.value=mt;{const n=pave.w*pave.h,d=new Uint8Array(n),rg=new Uint8Array(n*2);for(let i=0;i<n;i++)d[i]=pave.d[i*3];for(const k of W.lane)d[k]=0;for(let i=0;i<n;i++){rg[i*2]=d[i];rg[i*2+1]=pave.d[i*3+1]}W.pave=d;W.street=(x,z)=>(rg[(Math.round((z+3000)/2.5)*pave.w+Math.round((x+2000)/2.5))*2+1])/16;const pt=new THREE.DataTexture(rg,pave.w,pave.h,THREE.RGFormat);pt.unpackAlignment=1;pt.magFilter=THREE.LinearFilter;pt.minFilter=THREE.LinearMipmapLinearFilter;pt.generateMipmaps=true;pt.needsUpdate=true;U.uPave.value=pt}await breath();U.uCoreH.value=ftex(core,1601,2401);U.uMidH.value=ftex(mid,2049,2049);U.uCoreN.value=normals(core,CORE);await breath();U.uMidN.value=normals(mid,MID);U.uCoreC.value=cc;U.uMidC.value=mc;
  await breath();
  // tiling value noise
  const n=128,nd=new Uint8Array(n*n*4),rnd=mulberry(7),oct=[];for(let o=0;o<4;o++){const k=8<<o;oct.push(Array.from({length:k*k*4},rnd))}
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)for(let c=0;c<4;c++){let s=0,a=.5;for(let o=0;o<4;o++){const k=8<<o,u=x/n*k,v=y/n*k,i=u|0,j=v|0,f=u-i,g=v-j,F=f*f*(3-2*f),G=g*g*(3-2*g),q=(i,j)=>oct[o][((j%k)*k+i%k)*4+c];
    s+=a*((q(i,j)*(1-F)+q(i+1,j)*F)*(1-G)+(q(i,j+1)*(1-F)+q(i+1,j+1)*F)*G);a*=.5}nd[(y*n+x)*4+c]=s/.9375*255}
  const nt=new THREE.DataTexture(nd,n,n);nt.wrapS=nt.wrapT=THREE.RepeatWrapping;nt.magFilter=THREE.LinearFilter;nt.minFilter=THREE.LinearMipmapLinearFilter;nt.generateMipmaps=true;nt.needsUpdate=true;U.uNoise.value=nt}
function lakes(H,m){W.lakeH=H;const n=401*401,S=W.shore=new Float32Array(n),N=normals(H,LAKE),o=new Uint8Array(801*801*4),d=N.image.data;
for(let i=0;i<n;i++)S[i]=(m.d[((i/401|0)*2*801+i%401*2)*3+1]-128)/4;
  // every 1.25 m: slope, distance to the gravel, distance to the shore
  for(let j=0;j<801;j++)for(let i=0;i<801;i++){const k=j*801+i,q=k*4,a=((j>>1)*401+(i>>1))*2,x=i&1?2:0,y=j&1?802:0;for(let c=0;c<2;c++)o[q+c]=(d[a+c]+d[a+x+c]+d[a+y+c]+d[a+x+y+c])/4;const w=m.d[k*3+1];o[q+2]=w<130?255:m.d[k*3];o[q+3]=w}
  const t=new THREE.DataTexture(o,801,801);t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=Math.min(TUNE.aniso,4);t.needsUpdate=true;U.uLakeN.value=t;U.uLakeH.value=ftex(H,401,401);
  const g=W.photoL.getContext('2d');g.fillStyle='#1d4a5c';for(const l of W.lake.lakes){g.beginPath();l.p.forEach(([x,z],i)=>g[i?'lineTo':'moveTo']((x+2900)*1.024,(z+3350)*1.024));g.fill()}}
export function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

// ---- shared GLSL
export const GH=`
float lakeK(vec2 p){vec2 e=vec2(500.)-abs(p-vec2(-2400.,-2850.));return clamp(min(e.x,e.y)/40.,0.,1.);}
float nearK(vec2 p){vec2 e=vec2(2400.,1600.)-abs(p-vec2(-2700.,-2850.));return clamp(min(e.x,e.y)/120.,0.,1.);}
uniform highp sampler2D uCoreH,uMidH,uLakeH,uNearH;
float bl(highp sampler2D t,vec2 u,vec2 n){u=clamp(u,vec2(0.),n-1.001);ivec2 i=ivec2(u);vec2 f=u-vec2(i);if(f.x+f.y<.0005)return texelFetch(t,i,0).r; // most terrain points sit exactly on a survey point
 return mix(mix(texelFetch(t,i,0).r,texelFetch(t,i+ivec2(1,0),0).r,f.x),mix(texelFetch(t,i+ivec2(0,1),0).r,texelFetch(t,i+ivec2(1,1),0).r,f.x),f.y);}
float coreK(vec2 p){vec2 e=vec2(2000.,3000.)-abs(p);return clamp(min(e.x,e.y)/60.,0.,1.);}
float hAt(vec2 p){float k=coreK(p);float h=0.;if(k<1.)h=bl(uMidH,(p-vec2(-11000.,-5980.))/10.,vec2(2049.));if(k<1.){float n=nearK(p);if(n>0.)h=mix(h,bl(uNearH,(p-vec2(-5100.,-4450.))/2.5,vec2(1921.,1281.)),n);float l=lakeK(p);if(l>0.)h=mix(h,bl(uLakeH,(p-vec2(-2900.,-3350.))/2.5,vec2(401.)),l);}if(k>0.)h=mix(h,bl(uCoreH,(p+vec2(2000.,3000.))/2.5,vec2(1601.,2401.)),k);return h;}`;
export const GC=`
uniform mediump sampler2DArray uCoreC,uMidC;uniform sampler2D uMask;
vec3 coreCol(vec2 p,float lod){vec2 u=clamp((p+vec2(2000.,3000.))/1000.,vec2(0.),vec2(3.9999,5.9999)),i=floor(u);return textureLod(uCoreC,vec3(u-i,i.y*4.+i.x),lod).rgb;}
vec4 maskAt(vec2 p){return texture2D(uMask,(p+vec2(2000.,3000.)+1.25)/vec2(4002.5,6002.5));}`;
/** What the meadows look like: one set of rules for the blades, the clump pictures and the bare ground, so that none of them shows where the next begins. Needs uNoise, uTime. */
export const MEADOW=`
// x height of the grass, y how fresh and dark, z how dry, w how many flowers
vec4 zones(vec2 p,float h){vec4 a=texture2D(uNoise,p/211.),b=texture2D(uNoise,p/97.+.3);float cut=smoothstep(.56,.62,a.g*.7+b.g*.3),alp=smoothstep(1650.,1950.,h);
 return vec4(mix(mix(.85,1.25,b.r),.70,max(cut,alp*.6)),clamp(a.b*1.1-.05-cut*.35,0.,1.),clamp(smoothstep(.48,.72,a.r*.6+b.b*.4)+cut*.25,0.,1.),${LUSH?'smoothstep(.47,.66,a.a*.55+b.a*.45)*(1.-cut)*.95+.10':'smoothstep(.40,.60,a.a*.55+b.a*.45)*(1.-cut*.7)*.80+.20'});}
vec3 meadow(vec3 photo,vec2 p,float h,vec4 z,vec4 n,float r){vec3 g=mix(mix(vec3(.125,.158,.026),vec3(.062,.115,.018),z.y),vec3(.178,.166,.045),z.z*.55);g*=.80+.42*n.g+.22*(r-.5);
 g=mix(g,vec3(.185,.145,.042),.45*smoothstep(1780.,2150.,h));${LUSH?'':'g=mix(g,vec3(.215,.180,.078)*(.80+.42*n.g),clamp(smoothstep(.44,.68,n.b*.6+n.r*.4)*.42+(r-.5)*.32,0.,.7)*mix(.62,1.,smoothstep(1500.,1800.,h)));'}return mix(photo*1.1,g,.74);}
float gust(vec2 p){return(texture2D(uNoise,p/38.-uTime*vec2(.055,.03)).g-.42)*1.6+.16*sin(uTime*3.7+p.x*1.3+p.y*.9);}`;
/** Broken slate, as in the photos of the cliff: thin plates of uneven length, each with its own tone and a shadow under its edge. Hashed, so nothing repeats. */
export const SLATE=`
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 plates(float a,float v,float len){float i=floor(v),f=v-i,u=a/len+h1(vec2(i,3.))*17.,j=floor(u),g=u-j,r=h1(vec2(j,i)),q=h1(vec2(j+7.,i+19.));return vec3(r,mix(1.,smoothstep(0.,.10+.55*q*q,f),smoothstep(.25,.75,h1(vec2(j-5.,i+3.))))*mix(1.,smoothstep(0.,.05,g),step(.7,r)*.6),q-.5);}
vec3 slate(vec3 w,float a,vec4 w1,vec4 w2,float grit,out vec2 nn){float ly=w.y+dot(w.xz,vec2(.12,.22))+(w1.r-.5)*2.6+(w2.g-.5)*1.15,fw=fwidth(ly);
 float fa=1.-smoothstep(.15,.45,fw),fb=1.-smoothstep(.05,.16,fw),fc=1.-smoothstep(.016,.05,fw);
 vec3 A=plates(a,ly/.66,2.3),B=plates(a+ly*.7,ly/.23,.85),C=plates(a-ly*.9,ly/.075,.34);
 float t=.40+(w1.b-.5)*.5+(w2.a-.5)*.45+(A.x-.5)*.34*fa+(B.x-.5)*.52*fb+(C.x-.5)*.46*fc,sh=mix(.80,mix(.22,1.,A.y),fa)*mix(.84,mix(.34,1.,B.y),fb)*mix(.88,mix(.5,1.,C.y),fc);
 vec3 r=mix(vec3(.070,.069,.072),vec3(.350,.335,.315),clamp(t,0.,1.)*clamp(t,0.,1.)*.55+clamp(t,0.,1.)*.45);
 r=mix(r,vec3(.215,.125,.075)*(.5+t),smoothstep(.60,.78,w1.a*.5+w2.r*.2+B.x*.3)*.6);
 nn=vec2(A.z*.55*fa+B.z*.8*fb+C.z*.7*fc,(A.x-.5)*.5*fa+(B.x-.5)*.6*fb);return r*sh*(.45+1.1*grit);}`;
const FOGV=`varying vec3 vW;`;
export const FOGF=`varying vec3 vW;uniform vec3 uSun,uFogA,uFogB,uSunCol;uniform float uHaze,uTime,uShR,uSnow;uniform vec3 uShC;uniform sampler2D uShade,uNoise;
// a shadow comes in over more than half of the way it can be seen from, and thins out towards the rim of the shadow map (c), so that none appears at a stroke
float shFade(vec4 c){c.xy+=uShC.xy;vec2 e=min(c.xy,1.-c.xy)-uShC.z;return (1.-smoothstep(uShR*.36,uShR,distance(vW,cameraPosition)))*smoothstep(0.,.10,min(e.x,e.y));}
vec3 haze(vec3 c,vec3 w){vec3 d=w-cameraPosition;float L=length(d);d/=max(L,.01);float s=pow(max(dot(d,uSun),0.),6.);
 float hy=exp(-max(.5*(w.y+cameraPosition.y)-900.,0.)/1700.),q=L*L/(L+900.);vec3 t=exp(-q*uHaze*hy*vec3(.058,.078,.104)*1e-3);
 return c*t+mix(uFogA,uFogB,s*.75)*(1.-t);}
vec2 terrainShade(vec3 w){vec2 u=(w.xz-vec2(-11005.,-5985.))/20490.;vec2 s=texture2D(uShade,u).rg;vec2 e=min(u,1.-u);if(min(e.x,e.y)<0.)s=vec2(1.);
 float c=texture2D(uNoise,(w.xz+w.y*uSun.xz/max(uSun.y,.2)+uTime*vec2(5.,2.))/5200.).r;s.r*=1.-.55*smoothstep(.56,.70,c);vec2 q=w.xz-vec2(41.,-1870.);s.g*=1.+3.8*smoothstep(26000.,8000.,dot(q,q))*(1.-s.r);return s;}`;
export const TSH='uniform sampler2D uShade;'+FOGF.slice(FOGF.indexOf('vec2 terrainShade'));
const LFB=THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight ); directLight.color*=tsh.r;');
// the sun's own line, by the name of its map: lamps have one that looks the same, and it comes first
const LFC=LFB.replace(/getShadow\( directionalShadowMap([^;]*)\) : 1\.0;/,'mix(1.,getShadow( directionalShadowMap$1),shFade(vDirectionalShadowCoord[ i ])) : 1.0;');
if(!LFC.includes('mix(1.,getShadow( directional'))console.error('shadow chunk changed');
if(!LFB.includes('tsh.r'))console.error('light chunk changed');
/** Snow lies on everything that faces the sky: wn is the direction of the surface. h.snow says how much of it a material holds ('0.': none, for whatever moves) */
const LIE='smoothstep(.42,.78,wn.y+(texture2D(uNoise,vW.xz/2.7).g-.5)*.4)',SNOW=`
if(uSnow>0.){vec3 wn=normalize(transpose(mat3(viewMatrix))*normal);float sc=clamp(COVER,0.,1.)*uSnow;if(sc>0.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.76,.80,.86)*(.90+.16*texture2D(uNoise,vW.xz/9.).r),sc);}
`;
/** Close by in the town (town.js, uTown): grain on asphalt and plaster, calmer colours. h.grain says where a material has it ('0.': nowhere) */
const TOWNP='uniform float uTown;uniform sampler2D tGrain;uniform mat4 uNearM;uniform vec2 uNearS;\n#if defined(USE_SHADOWMAP)&&defined(SHADOWMAP_TYPE_PCF)\nuniform sampler2DShadow tNear;\n#endif\n',
 GRAIN=`
if(uTown>0.){vec3 wn=normalize(transpose(mat3(viewMatrix))*normal),an=abs(wn),gx=dFdx(vW),gy=dFdy(vW);float up=smoothstep(.55,.65,an.y),gk=uTown*(WHERE)*smoothstep(42.,5.,distance(vW,cameraPosition));
 vec2 gq=an.y>.6?vW.xz:an.x>an.z?vW.zy:vW.xy;vec2 g1=texture2D(tGrain,gq/.7).rg,g2=texture2D(tGrain,mat2(.8,.6,-.6,.8)*gq/1.9).rg;float gh=mix(g1.g*.6+g2.g*.4,g1.r*.65+g2.r*.35,up)*2.-1.;
 diffuseColor.rgb*=1.+gh*gk*mix(.30,.62,up);diffuseColor.rgb*=1.-.20*gk*smoothstep(.5,.75,texture2D(uNoise,gq/vec2(7.1,9.3)+.17).g);
 vec3 r1=cross(gy,wn),r2=cross(wn,gx);float dt=dot(gx,r1);wn=normalize(abs(dt)*wn-sign(dt)*(dFdx(gh)*r1+dFdy(gh)*r2)*.0045*gk);normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}
`,CALM='if(uTown>0.)gl_FragColor.rgb=mix(vec3(dot(gl_FragColor.rgb,vec3(.25,.65,.10))),gl_FragColor.rgb,1.-.17*uTown);\n';
/** the sharp shadow where it reaches, the wide one beyond */
const SHARP=LFC.replace(/(mix\(1\.,getShadow\( directionalShadowMap.*\)) : 1\.0;/,'nearShade($1) : 1.0;'),NEARF=`
#if defined(USE_SHADOWMAP)&&defined(SHADOWMAP_TYPE_PCF)
float nearShade(float wide){if(uTown<=0.)return wide;vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));n*=sign(dot(n,uSun)+1e-5);vec4 c=uNearM*vec4(vW+n*uNearS.y,1.);vec2 e=min(c.xy,1.-c.xy);float k=uTown*smoothstep(0.,.08,min(e.x,e.y));return k>0.?mix(wide,getShadow(tNear,vec2(uNearS.x),1.,-.00004,1.2,c),k):wide;}
#else
float nearShade(float wide){return wide;}
#endif
`;
if(!SHARP.includes('nearShade(mix(1.,getShadow( directional'))console.error('shadow chunk changed');
/** what one sees from the streets of the town; the land, the trees and the grass do without */
const TOWNKEY=/^(floor|plates|asphalt|roadline|wabbed|yellow|wall|houses|paint|glb|train|env|folk|card|shopglass|sail|suit|roof|gloss)/,SMOOTH=/pane|glass|tint|leaf|flower|screen|lamp|led|sign|hair|brow|skin/;
/** Wrap any built-in material with the alpine atmosphere. h: {vp,vm,vb,fp,fc,fn,uniforms} GLSL hooks */
export function env(m,h={}){
  const town=TOWNKEY.test(h.key||'env'),grain=!town||h.snow==='0.'||m.transparent||m.metalness>.4||SMOOTH.test(m.name)?'0.':h.grain||'1.';
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,h.uniforms||{});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+FOGV+(h.vp||''))
      .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+(h.vn||'')).replace('#include <begin_vertex>','#include <begin_vertex>\n'+(h.vb||''))
      .replace('#include <project_vertex>','#include <project_vertex>\n'+(h.vm||'')+'\nvW=transpose(mat3(viewMatrix))*mvPosition.xyz+cameraPosition;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+FOGF+(town?TOWNP:'')+(h.fp||''))
      .replace('#include <map_fragment>','#include <map_fragment>\nvec2 tsh='+(h.sh||'terrainShade(vW)')+';'+(h.fc||''))
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+(h.fn||'')+(grain==='0.'?'':GRAIN.replace('WHERE',grain))+(h.snow==='0.'?'':SNOW.replace('COVER',h.snow||LIE)))
      .replace('#include <shadowmap_pars_fragment>','#include <shadowmap_pars_fragment>\n'+(town?NEARF:'')).replace('#include <lights_fragment_begin>',town?SHARP:LFC).replace('#include <aomap_fragment>','#include <aomap_fragment>\n#if defined(USE_LAMBERT)||defined(LAMBERT)||defined(STANDARD)\nreflectedLight.indirectDiffuse*=tsh.g;\n#endif\n')
      .replace('#include <opaque_fragment>',(h.fe||'')+'\n#include <opaque_fragment>\n'+(town?CALM:'')+'gl_FragColor.rgb=haze(gl_FragColor.rgb,vW);')};
  m.customProgramCacheKey=()=>(h.key||'env')+(h.snow==='0.'?'dry':'')+(grain==='0.'?'':'g')+m.type;return m}
export const lam=(o,h)=>env(new THREE.MeshLambertMaterial(o),h);
export const std=(o,h)=>env(new THREE.MeshStandardMaterial({roughness:.8,...o}),h);

// ---- terrain: quadtree nodes drawn as one instanced grid, geomorphed in the vertex shader
export class Terrain{
  constructor(Q,T){
    const N=32,g=new THREE.InstancedBufferGeometry(),p=[],ix=[];
    for(let j=0;j<=N;j++)for(let i=0;i<=N;i++)p.push(i/N,0,j/N);
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i;(i+j)&1?ix.push(a,a+N+1,a+1,a+1,a+N+1,a+N+2):ix.push(a,a+N+1,a+N+2,a,a+N+2,a+1)}
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(p.map((_,i)=>i%3===1?1:0),3));g.setIndex(ix);
    this.max=1200;this.node=new THREE.InstancedBufferAttribute(new Float32Array(this.max*4),4).setUsage(THREE.DynamicDrawUsage);g.setAttribute('aNode',this.node);this.g=g;
    // range of each level: from the third on (10 m between points, the survey's own spacing) they reach much further than near the viewer, so distant ridges keep their real outline
    this.r=Array.from({length:9},(_,l)=>Q.lod*2**l);Q.ridge.forEach((v,i)=>this.r[i+2]=v);for(let l=2+Q.ridge.length;l<9;l++)this.r[l]=this.r[l-1]*2;
    const uniforms={uR:{value:this.r},uPave:U.uPave,tGravel:{value:TUNE.stones?T.road:T.gravel},tGrass:{value:T.grass},tRock:{value:T.rock}};
    const mat=lam({},{key:'terrain',uniforms,snow:'sv*smoothstep(.40,.70,wn.y+(texture2D(uNoise,vW.xz/37.).g-.5)*.34)*mix(.50,1.,smoothstep(.012,.055,dot(diffuseColor.rgb,vec3(.3,.59,.11))))',
      vp:`attribute vec4 aNode;uniform float uR[9];`+GH,
      vb:`vec2 q=aNode.xy+position.xz*aNode.z;{float h0=hAt(q),d=distance(vec3(q.x,h0,q.y),cameraPosition),r=uR[int(aNode.w+.5)];float m=smoothstep(r*.72,r*.97,d);
        vec2 f=fract(position.xz*16.)*2./32.;if(m*(f.x+f.y)>0.){q-=f*aNode.z*m;h0=hAt(q);}transformed=vec3(q.x,h0,q.y);}`,
      fp:GH.split('uniform')[0]+`float grit(vec2 c){c=mod(c,4096.);vec3 q=fract(vec3(c.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
uniform mediump sampler2DArray uCoreC,uMidC,uNearC,uWideC;uniform sampler2D uMask,uPave,uCoreN,uMidN,uNearN,uLakeN,tGravel,tGrass,tRock;
       ${SLATE}
       ${MEADOW}
       vec3 nW;float gK=0.,mc=1.,sv=1.;
       // the photo with its small patterns brought out: a slope seen from below shows few of them otherwise
       vec3 crisp(mediump sampler2DArray t,vec3 u,vec2 x,vec2 y,float k){vec3 a=textureGrad(t,u,x*.7,y*.7).rgb;if(k<=0.)return a;vec3 b=textureLod(t,u,.25*log2(max(dot(x,x)*dot(y,y),1e-24))+log2(float(textureSize(t,0).x))+3.).rgb;float l=dot(a,vec3(.3,.59,.11)),m=dot(b,vec3(.3,.59,.11));mc=clamp(1.+k*(l-m)/(m+.02),.45,1.9);return a*mc;}
       // same texture, but every few metres it is taken from another place, so no tile is ever seen twice in a row
       vec3 vary(sampler2D t,vec2 u,float k){float q=k*9.,i=floor(q),f=smoothstep(.35,.65,q-i);vec2 a=fract(sin(vec2(3.1,7.7)*i)*431.7),b=fract(sin(vec2(3.1,7.7)*(i+1.))*431.7),x=dFdx(u),y=dFdy(u);return f<=0.?textureGrad(t,u+a,x,y).rgb:f>=1.?textureGrad(t,u+b,x,y).rgb:mix(textureGrad(t,u+a,x,y).rgb,textureGrad(t,u+b,x,y).rgb,f);}
       vec3 unpackN(vec2 n){n=(n*255.-128.)/127.;return vec3(n.x,sqrt(max(.02,1.-dot(n,n))),n.y);}`,
      fc:`{vec2 p=vW.xz;float D=distance(vW,cameraPosition);vec2 e=vec2(2000.,3000.)-abs(p);float ck=clamp(min(e.x,e.y)/60.,0.,1.);
       vec2 px=dFdx(p),py=dFdy(p);float lk=ck<1.?lakeK(p):0.,nk=ck<1.&&lk<1.?nearK(p):0.;vec3 col=vec3(0.);nW=vec3(0.,1.,0.);
       if(max(ck,max(lk,nk))<1.){vec2 mu=clamp((p-vec2(-11000.,-5980.))/10240.,vec2(0.),vec2(1.9999)),mi=floor(mu);
       vec2 we=vec2(6144.)-abs(p-vec2(1044.,1544.));float wk=clamp(min(we.x,we.y)/500.,0.,1.);
       if(wk<1.)col=textureGrad(uMidC,vec3(mu-mi,mi.y*2.+mi.x),px/10240.,py/10240.).rgb;
       if(wk>0.){vec2 wu=clamp((p-vec2(-5100.,-4600.))/4096.,vec2(0.),vec2(2.9999)),wi=floor(wu);col=mix(col,crisp(uWideC,vec3(wu-wi,wi.y*3.+wi.x),px/4096.,py/4096.,1.),wk);}
       nW=unpackN(textureGrad(uMidN,(p-vec2(-11005.,-5985.))/20490.,px/20490.,py/20490.).rg);}
       vec4 mk=vec4(1.,1.,0.,1.);
       if(nk>0.){vec2 nu=clamp((p-vec2(-5100.,-4450.))/1600.,vec2(0.),vec2(2.9999,1.9999)),ni=floor(nu);
         col=mix(col,crisp(uNearC,vec3(nu-ni,min(ni.y*3.+ni.x,4.)),px/1600.,py/1600.,1.3),nk);nW=normalize(mix(nW,unpackN(textureGrad(uNearN,(p-vec2(-5101.25,-4451.25))/vec2(4802.5,3202.5),px/vec2(4802.5,3202.5),py/vec2(4802.5,3202.5)).rg),nk));}
       if(lk>0.){vec2 lu=(p-vec2(-2900.,-3350.))/1000.,lx=px/1000.,ly=py/1000.;vec3 c1=crisp(uNearC,vec3(lu,5.),lx,ly,1.3*smoothstep(60.,200.,D));float nr=smoothstep(90.,8.,D);if(nr>0.)c1=mix(c1,textureLod(uNearC,vec3(lu,5.),2.6).rgb,nr*.8);
         vec4 ln=textureGrad(uLakeN,(p-vec2(-2900.625,-3350.625))/1001.25,px/1001.25,py/1001.25);col=mix(col,c1,lk);nW=normalize(mix(nW,unpackN(ln.rg),lk));mk.g=mix(1.,ln.b,lk);}
       if(ck>0.){vec2 cu=clamp((p+vec2(2000.,3000.))/1000.,vec2(0.),vec2(3.9999,5.9999)),ci=floor(cu);float L=ci.y*4.+ci.x;
         vec2 gx=px/1000.,gy=py/1000.;vec3 c1=crisp(uCoreC,vec3(cu-ci,L),gx,gy,smoothstep(90.,300.,D));
         float nr=smoothstep(90.,8.,D);if(nr>0.)c1=mix(c1,textureLod(uCoreC,vec3(cu-ci,L),2.6).rgb,nr*.8);
         col=mix(col,c1,ck);vec2 u=(p+vec2(2000.,3000.)+1.25)/vec2(4002.5,6002.5);nW=normalize(mix(nW,unpackN(texture2D(uCoreN,u).rg),ck));mk=mix(mk,texture2D(uMask,u),ck);}
       ck=max(ck,max(lk,nk)); // from here on: ground surveyed in detail
       float lum=dot(col,vec3(.3,.59,.11));col=mix(vec3(lum),col,1.08);
       float green=smoothstep(-.004,.03,col.g-max(col.r*.96,col.b*1.12));
       float steep=smoothstep(.80,.62,nW.y),rk=max(steep,1.-green)*smoothstep(.0,.06,lum);
       col*=mix(1.75,1.28,green);{float hl=max(col.r,max(col.g,col.b));col*=mix(1.,min(1.,.42/max(hl,.01)),smoothstep(500.,60.,D));}
       vec4 n4=texture2D(uNoise,p/173.);
       // macro variation so the photo never looks flat
       vec4 n1=texture2D(uNoise,p/63.),n2=vec4(.5);if(D<240.||ck>0.)n2=texture2D(uNoise,p/11.);
       float closeK=smoothstep(420.,60.,D);
       col*=mix(1.,.74+.52*n1.r,closeK*.8);
       // where the road lies, before anything else: the meadow, the rock and the photo under it are never seen, so they are not worked out
       float rd=0.,od=0.,ax=0.,road=0.,verge=0.,oth=0.,pv=0.,sd=0.,sa=0.,st=0.,sk=0.,aw=0.,dE=9.,cov=0.;mat2 rt=mat2(.829,.559,-.559,.829);
       if(ck>0.){
         rd=mk.r*15.94;od=mk.g*15.94;ax=abs(mk.a*255.-128.)/15.8;float wob=(n2.r+texture2D(uNoise,mat2(.829,.559,-.559,.829)*p/17.3).r-1.)*.8+(texture2D(uNoise,p/2.9).g-.5)*.35;
         road=smoothstep(2.45,1.75,rd+wob);verge=smoothstep(3.9,1.9,rd+wob*1.6);oth=smoothstep(2.2,1.4,od+wob*.7)*smoothstep(260.,90.,D);
         vec2 pt=texture2D(uPave,(p+vec2(2000.,3000.)+1.25)/vec2(4002.5,6002.5)).rg;pv=smoothstep(.35,.65,pt.r);sd=pt.g*15.94;sa=max(.02,fwidth(sd)*.7);st=(1.-smoothstep(3.44-sa,3.44+sa,sd))*step(p.x,-532.);
         if(pv>.01&&verge+oth+st>.004){float cr=(texture2D(uNoise,p/4.1).b-.5)*.16+(texture2D(uNoise,rt*p/.9).g-.5)*.10,aa=max(.03,fwidth(ax)*.8);dE=max(ax,rd-.4)+cr;
           aw=pv*max(1.-smoothstep(1.92-aa,1.92+aa,dE),1.-smoothstep(1.75,2.05,od+cr));sk=(1.-smoothstep(3.64-sa,3.64+sa,sd))*step(p.x,-532.);aw=max(aw,sk);dE=mix(dE,9.,sk);}
         cov=mix(max(road,oth*.8),aw,pv)*ck;}
       if(cov<.999){
       if(green>.02&&D<1600.&&ck>0.){vec3 g=vec3(.5),gb=vec3(.5);float a0=smoothstep(110.,40.,D),a1=smoothstep(420.,120.,D),a2=smoothstep(1600.,500.,D);mat2 gr=mat2(.829,.559,-.559,.829);
         if(a0>0.)g=vary(tGrass,p/2.7,n1.b);if(a1>0.)gb=texture2D(tGrass,gr*p/9.3).rgb;vec3 gc=texture2D(tGrass,p.yx/37.).rgb,gd=texture2D(tGrass,gr*p/131.).rgb;
         float l=1.+(g.b-.5)*1.2*a0+(gb.b-.5)*1.7*a1+((gc.b-.5)*1.7+(gd.b-.5)*1.3)*a2;vec4 z=zones(p,vW.y);
         vec3 m=meadow(col/1.28,p,vW.y,z,texture2D(uNoise,p/23.),.5)*1.12;float near=smoothstep(26.,5.,D);m*=mix(1.,.62,near)*mc;
         float w=(texture2D(uNoise,p/38.-uTime*vec2(.055,.03)).g-.42)*1.6;l+=w*.20*smoothstep(20.,70.,D)*a1; // the same gusts that bend the blades run on over the ground
         col=mix(col,m*max(l,.3),green*mix(.0,.86,closeK));col*=mix(1.,l,(1.-closeK)*a2*.7*green);
         nW.xz+=green*((g.rg-.5)*.6*a0+(gb.rg-.5)*.6*a1+((gc.rg-.5)*.5+(gd.rg-.5)*.4)*a2);}
       if(rk>.02){vec2 rp=abs(nW.x)>abs(nW.z)?vec2(vW.z,vW.y):vec2(vW.x,vW.y);rp=mix(rp,p,step(.75,nW.y));
         vec3 a=texture2D(tRock,rp/190.).rgb,b=texture2D(tRock,rp/43.).rgb,c=vec3(.5);float mfar=smoothstep(9000.,1500.,D),mn=smoothstep(400.,40.,D);if(mn>0.)c=texture2D(tRock,rp/7.).rgb;
         float l=1.+rk*((a.b-.5)*1.1+(b.b-.5)*1.3*mfar+(c.b-.5)*1.5*mn);col*=max(l,.25);
         nW.xz+=rk*((a.rg-.5)*.55+(b.rg-.5)*.6*mfar+(c.rg-.5)*.7*mn);}
       {float au=green*smoothstep(1780.,2150.,vW.y+(n1.r-.5)*260.)*(.25+.6*smoothstep(.40,.62,n4.b*.6+n1.g*.4));float cl=dot(col,vec3(.3,.59,.11));col=mix(col,cl*vec3(1.38,1.0,.40),au*.50)*mix(1.,.72,smoothstep(1850.,2150.,vW.y)*smoothstep(3300.,2600.,vW.y));} // September: the high pastures have turned golden
       {float ro=(1.-green)*smoothstep(150.,900.,D);gK=ro;if(ro>.002){float y=dot(col,vec3(.3,.59,.11));
        vec2 fl=normalize(nW.xz+1e-4);float ac=dot(p,vec2(-fl.y,fl.x));vec4 s1=texture2D(uNoise,p/410.),s2=texture2D(uNoise,p/118.),s3=texture2D(tRock,p/61.);
        float led=texture2D(uNoise,vec2(ac/900.,(vW.y+dot(p,vec2(.10,.17)))/210.)).g,hi=smoothstep(2150.,3350.,vW.y+(s1.r-.5)*700.+dot(nW.xz,vec2(0.,1.))*-260.); // higher and on the shaded side it lies thicker
        float lie=nW.y*1.25+(s2.g-.5)*.75+(led-.5)*1.05+(s3.b-.5)*.55*smoothstep(12000.,3000.,D)+(y-.16)*1.9,sn=ro*max(smoothstep(.20,.42,y)*smoothstep(1700.,2500.,vW.y)*.85,smoothstep(.06,.24,lie-1.42+hi*.86)*smoothstep(.02,.22,hi));
        col=mix(col,vec3(y)*vec3(1.03,1.,.95),ro*.75);col*=mix(1.,clamp(.72+y*3.4,.80,1.9),ro*.85);col=mix(col,vec3(.90,.92,.95)*(.74+.40*y),sn*.92);gK=max(gK*(1.-sn*.6),0.);}} // far rock: grey stone, dark gullies, white snow
       }
       // roads, paths and the summit: only inside the surveyed core, so the mountains around skip all of it
       if(ck>0.){
       vec4 n3=texture2D(uNoise,p/29.+.4);
       vec3 gv=vec3(.5),gv2=vec3(.5);if(verge+oth>.004&&pv*cov<.99){gv=vary(tGravel,p/${TUNE.stones?'1.35':'1.9'},n3.a);gv2=vary(tGravel,rt*p/${TUNE.stones?'2.9':'4.7'},n1.b);if(D<40.){vec3 g3=texture2D(tGravel,rt*p.yx/.83).rgb;gv=mix(gv,g3,.45*smoothstep(.40,.62,n3.g)*smoothstep(40.,10.,D));}}
       
       ${TUNE.stones?`float pale=mix(gv.b,gv2.b,.15+.20*n2.a),gl=clamp(.35+pale*1.75,.3,1.9);`:`float gl=mix(gv.b,gv2.b,.18+.22*n2.a)*2.;gl=max(.12,1.+(gl-1.)*mix(1.2,2.3,smoothstep(45.,6.,D)));`}
       float track=smoothstep(.60,.10,abs(ax-.80)),mid=smoothstep(.52,.12,ax),sand=n4.g;
       vec3 rc=mix(mix(vec3(.215,.210,.200),vec3(.262,.260,.254),n1.g),vec3(.262,.246,.214),sand*.55)*(.42+.66*gl)*mix(.92,1.10,track)*mix(1.,.86,mid)*(.95+.10*n2.g);
       ${TUNE.stones?`{ // dark earth full of pale stones, in the ruts ground down to dust
         float rut=smoothstep(.50,.12,abs(ax-.80+(n2.b-.5)*.3))*(.55+.45*n3.g),w=clamp((pale-.26)*1.45,0.,1.);vec3 earth=mix(vec3(.098,.092,.083),vec3(.128,.111,.087),sand),dust=mix(vec3(.285,.254,.204),vec3(.250,.232,.198),n1.g);
         rc=mix(mix(earth,vec3(.430,.412,.375),w),dust*(.80+w*.9),rut*.85)*(.90+.20*n2.g)*mix(1.,.88,mid);}`:''}
       float tuft=max(smoothstep(.56,.70,n2.r*.45+n3.b*.55)*smoothstep(1.3,2.3,ax),mid*.28);
       rc=mix(rc,vec3(.095,.120,.030)*(.4+.8*gl),clamp(tuft,0.,1.)*.75*mix(.45,1.,step(vW.y,1590.)));
       rc=mix(rc,vec3(.385,.375,.355)*(.30+.80*gv2.b*2.)*${TUNE.stones?'.45':'1.'},(1.-pv)*smoothstep(1.25,1.65,ax)*smoothstep(2.9,2.2,ax)*smoothstep(.30,.55,n3.r)*.75); // loose pale stones thrown to the edge of the cart track
       col=mix(col,vec3(.16,.14,.078)*(.4+.7*gl),verge*.5*ck*step(D,900.)*(1.-pv));
       // worn mountain asphalt: pale fine grain, darker patches, cracks, a crumbling edge with the grass right up to it
       if(pv>.01&&verge+oth+st>.004){
         float gn=1.;if(D<60.){vec3 g1=vary(tGravel,p/.43,n3.b),g2=texture2D(tGravel,rt*p/.71).rgb;if(pv*cov>=.99)gv=g2;gn=1.+(g1.b*.6+g2.b*.4-${TUNE.stones?'.38':'.5'})*mix(${TUNE.stones?'.7,1.5':'.25,.9'},smoothstep(30.,5.,D));float fw=max(fwidth(p.x),fwidth(p.y));vec2 c1=floor(p*58.),c2=floor(rt*p*31.);gn+=(grit(c1)-.5)*.42*clamp(1.6-fw*58.,0.,1.)+(grit(c2)-.5)*.34*clamp(1.6-fw*31.,0.,1.);}
         float pn=texture2D(uNoise,rt*p/67.).r*.8+n2.g*.2,pa=smoothstep(.585,.592,pn),pe=1.-smoothstep(0.,.006+fwidth(pn),abs(pn-.588));
         vec3 ac=mix(vec3(.292,.296,.292),vec3(.236,.240,.240),n1.r*.6+n4.g*.4)*${TUNE.stones?'.62':'1.'}*mix(1.,.74,pa)*(1.-.12*pe*smoothstep(50.,15.,D))*(.93+.14*n2.b)*mix(1.,.90,smoothstep(1.2,1.8,ax));
         if(D<45.){float f1=texture2D(uNoise,p/7.3).r,f2=texture2D(uNoise,rt*p/5.1+.3).g,w1=fwidth(f1),w2=(texture2D(uNoise,p/1.7).b-.5)*.22+(n2.r-.5)*.9;
           float c1=min(1.,.004/(w1+.0005))*(1.-smoothstep(.0015,.003+w1,abs(f1-.5)))*smoothstep(.60,.66,n4.r),c2=min(1.,.011/(fwidth(ax)+.001))*(1.-smoothstep(.003,.009+fwidth(ax),abs(ax-1.42+w2)))*smoothstep(.54,.60,f2);
           ac*=1.-.58*max(c1,c2)*smoothstep(45.,20.,D);}
         // the main street: one dark, even carriageway from kerb to kerb, a row of granite setts along each side
         
         if(sk>0.){vec3 sc=mix(vec3(.168,.172,.176),vec3(.196,.199,.202),n1.r*.5+n2.b*.5)*(1.+.10*smoothstep(.42,.12,abs(sd-1.65)))*mix(1.,.90,pa);sc=mix(sc,ac*.62,.18);
           ac=mix(mix(ac,vec3(.40,.395,.375)*(.86+.28*n4.r),min(1.,.16/sa)),sc,st);}
         col=mix(col,vec3(.17,.155,.10)*(.4+.7*gl),pv*ck*(1.-smoothstep(1.95,2.45,dE))*.55);rc=mix(rc,ac*gn,step(.001,pv));}
       col=mix(col,rc,cov);sv=1.-ck*clamp(max(max(road*(1.-pv)*(.16+.46*track),oth*.30),aw*.66)*(.55+.9*n2.g),0.,1.); // trodden and driven down, ploughed where it is paved

       nW.xz=mix(nW.xz,nW.xz*.8+(gv.rg-.5)*1.7*smoothstep(80.,5.,D)*(1.-.75*pv),max(road,oth)*ck);
       {float bk=smoothstep(.955,.87,nW.y)*smoothstep(2.6,3.4,rd)*smoothstep(8.,5.,rd)*smoothstep(.50,.60,n3.b*.55+n2.b*.45)*ck;if(bk>0.)col=mix(col,mix(vec3(.255,.185,.115),vec3(.34,.29,.22),n2.g)*(.5+.9*texture2D(tRock,p/2.3).b),bk*.85);} // the cut bank above the road: bare earth
       {float pd=length(p-vec2(89.,-1838.)),pl=dot(col,vec3(.3,.59,.11));col*=mix(1.,.36,smoothstep(.14,.32,pl)*smoothstep(26.,17.,pd));} // grey asphalt plaza, over-exposed on the photo
       {vec2 cq=p-vec2(41.,-1886.);float cd=dot(cq,cq);if(cd<14400.){float sl=dot(col,vec3(.3,.59,.11));vec4 sn=texture2D(uNoise,p/31.);col=mix(col,vec3(.115,.150,.030)*(.8+.4*sn.r),smoothstep(.105,.05,sl)*smoothstep(14400.,8100.,cd));} /* the photo was taken with the cliff's own shadow on the meadow */
       if(cd<19600.){float cr=smoothstep(.70,.50,nW.y)*smoothstep(19600.,14400.,cd);if(cr>0.){vec2 rn;vec3 sl=slate(vW,p.x*.5+p.y*.9,texture2D(uNoise,vec2(p.x+p.y,vW.y*1.6)/61.),texture2D(uNoise,vec2(p.x-p.y,vW.y*1.3)/14.),texture2D(tRock,vec2(p.x+p.y,vW.y)/3.1).b,rn);col=mix(col,sl,cr);}}}
       col=mix(col,col*.62,smoothstep(.3,.9,mk.b)*closeK*(1.-road));}
       nW=normalize(nW);diffuseColor.rgb=col;}`,
      fe:'{float y=dot(outgoingLight,vec3(.25,.65,.10));outgoingLight=mix(outgoingLight,y*vec3(1.05,1.,.98),gK*.62)*(1.+gK*.18);}',
      fn:`normal=normalize((viewMatrix*vec4(nW,0.)).xyz);`});
    this.mesh=new THREE.Mesh(g,mat);this.mesh.frustumCulled=false;this.mesh.receiveShadow=true;this.mesh.renderOrder=5;this.build()}
  build(){ // min/max pyramid, leaves of 80 m
    this.L=[];let n=256,a=new Float32Array(n*n*2);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){let lo=1e9,hi=-1e9;for(let y=0;y<=8;y+=1)for(let x=0;x<=8;x+=1){const h=W.mid[(j*8+y)*2049+i*8+x];if(h<lo)lo=h;if(h>hi)hi=h}a[(j*n+i)*2]=lo-20;a[(j*n+i)*2+1]=hi+20}
    this.L.push(a);while(n>1){const m=n>>1,b=new Float32Array(m*m*2);for(let j=0;j<m;j++)for(let i=0;i<m;i++){let lo=1e9,hi=-1e9;for(const[y,x]of[[0,0],[0,1],[1,0],[1,1]]){const k=((j*2+y)*n+i*2+x)*2;lo=Math.min(lo,a[k]);hi=Math.max(hi,a[k+1])}b[(j*m+i)*2]=lo;b[(j*m+i)*2+1]=hi}this.L.push(b);a=b;n=m}}
  update(cam,fr){const o=this.node.array,B=new THREE.Box3(),c=cam.position;let k=0;const r=this.r;
    const near=(x,z,s,lo,hi,r)=>{const dx=Math.max(x-c.x,0,c.x-x-s),dz=Math.max(z-c.z,0,c.z-z-s),dy=Math.max(lo-c.y,0,c.y-hi);return dx*dx+dy*dy+dz*dz<r*r};
    const rec=(l,i,j)=>{const s=80*(1<<l),n=256>>l,x=-11000+i*s,z=-5980+j*s,q=(j*n+i)*2,lo=this.L[l][q],hi=this.L[l][q+1];
      B.min.set(x,lo,z);B.max.set(x+s,hi,z+s);if(!fr.intersectsBox(B))return;
      if(l&&near(x,z,s,lo,hi,r[l-1])){const a=c.x>x+s/2?1:0,b=c.z>z+s/2?1:0;rec(l-1,i*2+a,j*2+b); // nearest quarter first: what a hill hides is then never shaded
        const xf=Math.abs(c.x-x-s/2)<Math.abs(c.z-z-s/2);rec(l-1,i*2+(xf?1-a:a),j*2+(xf?b:1-b));rec(l-1,i*2+(xf?a:1-a),j*2+(xf?1-b:b));rec(l-1,i*2+1-a,j*2+1-b);return}
      if(k<this.max){o[k*4]=x;o[k*4+1]=z;o[k*4+2]=s;o[k*4+3]=l;k++}};
    rec(8,0,0);this.g.instanceCount=k;this.node.clearUpdateRanges();this.node.addUpdateRange(0,k*4);this.node.needsUpdate=true;return k}}

export function farRing(){ // horizon beyond the surveyed square: 100 m grid out to about 22 km, 400 m after that
  const G=new THREE.Group(),mat=lam({vertexColors:true}),nz=(x,z)=>Math.sin(x*.0031+z*.0017)*Math.sin(z*.0043-x*.0011)+.5*Math.sin(x*.011+1)*Math.sin(z*.013);
  const ring=(H,n,s,X0,Z0,box,drop,C)=>{const p=new Float32Array(n*n*3),c=new Float32Array(n*n*3),inside=(x,z,m)=>x>box[0]+m&&x<box[1]-m&&z>box[2]+m&&z<box[3]-m;
    for(let j=0,i=0;j<n;j++)for(let q=0;q<n;q++,i++){const x=X0+q*s,z=Z0+j*s,h=H[i];p[i*3]=x;p[i*3+1]=h-(inside(x,z,0)?drop:0);p[i*3+2]=z;
      const gx=(H[Math.min(i+1,n*n-1)]-h)/s,gz=(H[Math.min(i+n,n*n-1)]-h)/s,g=Math.hypot(gx,gz),v0=nz(x,z)*130,st=Math.min(1,Math.max(0,(g-.75)/.55)),sn=Math.min(1,Math.max(0,(h+v0-gz*160-2720)/330))*(1-.82*st),r=Math.min(1,Math.max(0,(h+v0-1850)/450+Math.max(0,g-.55)*.9));
      const a=[.075,.135,.05],b=[.135,.165,.165],w=[.68,.80,.92],lk=h<580?1:0;for(let k=0;k<3;k++){let v=a[k]*(1-r)+b[k]*r*(1+.25*nz(z*1.7,x*2.3));v=v*(1-sn)+w[k]*sn;c[i*3+k]=lk?[.09,.16,.22][k]:v}}
    const P=new THREE.BufferAttribute(p,3),K=new THREE.BufferAttribute(c,3),all=[],sub=Array.from({length:C*C},()=>[]);
    for(let j=0;j<n-1;j++)for(let q=0;q<n-1;q++){const x=X0+q*s,z=Z0+j*s;if(inside(x,z,s)&&inside(x+s,z+s,s))continue;const a=j*n+q,o=sub[(j*C/(n-1)|0)*C+(q*C/(n-1)|0)];(q+j)&1?o.push(a,a+n,a+1,a+1,a+n,a+n+1):o.push(a,a+n,a+n+1,a,a+n+1,a+1)}
    const full=new THREE.BufferGeometry();full.setAttribute('position',P);full.setIndex(sub.flat());full.computeVertexNormals();const N=full.attributes.normal,v=new V3();
    for(const ix of sub){if(!ix.length)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',P);g.setAttribute('color',K);g.setAttribute('normal',N);g.setIndex(ix);const B=new THREE.Box3();for(const i of ix)B.expandByPoint(v.fromBufferAttribute(P,i));g.boundingBox=B;g.boundingSphere=B.getBoundingSphere(new THREE.Sphere());const o=new THREE.Mesh(g,mat);o.renderOrder=6;G.add(o)}};
  ring(W.ring,446,100,-23000,-18000,[-11000,9480,-5980,14500],25,8);ring(W.far,251,400,-51000,-46000,[-23000,21500,-18000,26500],90,6);return G}

// ---- full-screen helper + terrain shadow bake (re-run only when the sun moves)
const qs=new THREE.Scene(),qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1),qm=new THREE.Mesh(new THREE.PlaneGeometry(2,2));qm.frustumCulled=false;qs.add(qm);
export function blit(R,mat,rt){const o=R.getRenderTarget();qm.material=mat;R.setRenderTarget(rt);R.render(qs,qc);R.setRenderTarget(o)}
let shM,shT;
export function bakeShade(R,size){
  if(!shT){shT=new THREE.WebGLRenderTarget(size,size,{format:THREE.RGFormat,depthBuffer:false});U.uShade.value=shT.texture;
    shM=new THREE.ShaderMaterial({uniforms:{uMidH:U.uMidH,uSun:U.uSun},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`varying vec2 u;uniform highp sampler2D uMidH;uniform vec3 uSun;
    float H(vec2 p){p=clamp(p,vec2(0.),vec2(2047.9));ivec2 i=ivec2(p);vec2 f=p-vec2(i);return mix(mix(texelFetch(uMidH,i,0).r,texelFetch(uMidH,i+ivec2(1,0),0).r,f.x),mix(texelFetch(uMidH,i+ivec2(0,1),0).r,texelFetch(uMidH,i+ivec2(1,1),0).r,f.x),f.y);}
    void main(){vec2 p=u*2049.-.5;float h=H(p)+3.;vec2 d=normalize(uSun.xz);float tn=uSun.y/length(uSun.xz),s=1.,t=1.5;
     for(int i=0;i<110;i++){float dh=h+t*10.*tn-H(p+d*t);s=min(s,.5+dh/(t*10.)*22.);if(s<=0.)break;t*=1.045;t+=.35;if(h+t*10.*tn>4300.)break;}
     float a=0.;for(int i=0;i<12;i++){float w=float(i)*.5236;for(int k=1;k<4;k++){float r=float(k*k)*9.;a+=max(0.,(H(p+r*vec2(cos(w),sin(w)))-h)/(r*10.));}}
     gl_FragColor=vec4(clamp(s,0.,1.),clamp(1.12-a/36.*1.15,.35,1.),0.,1.);}`})}
  blit(R,shM,shT)}

// ---- sun + sky (volumetric cumulus ray-marched once into a panorama)
export function sunDir(hour,day=254){const r=Math.PI/180,lat=46.65*r,dec=23.44*r*Math.sin(2*Math.PI*(284+day)/365),B=2*Math.PI*(day-81)/364,eot=9.87*Math.sin(2*B)-7.53*Math.cos(B)-1.5*Math.sin(B);
  const st=hour-2+8.04/15+eot/60,ha=(st-12)*15*r,sy=Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(ha),e=-Math.cos(dec)*Math.sin(ha),n=Math.cos(lat)*Math.sin(dec)-Math.sin(lat)*Math.cos(dec)*Math.cos(ha);
  return new V3(e,sy,-n).normalize()}
const HAZE=1;
export class Sky{
  constructor(R,Q){this.R=R;this.w=Q.sky;const mk=()=>new THREE.WebGLRenderTarget(this.w,this.w/4,{type:THREE.HalfFloatType,depthBuffer:false,wrapS:THREE.RepeatWrapping});this.a=mk();this.b=mk();this.tiles=null;
    this.u={uSun:{value:new V3()},uSunCol:{value:new THREE.Color()},uZen:{value:new THREE.Color()},uHor:{value:new THREE.Color()},uGlow:{value:new THREE.Color()},uNoise:U.uNoise};
    this.m=new THREE.ShaderMaterial({uniforms:this.u,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`varying vec2 u;uniform vec3 uSun,uSunCol,uZen,uHor,uGlow;
     float hs(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
     float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
     float fb(vec3 p){return ns(p)*.5+ns(p*2.03+7.)*.25+ns(p*4.1+3.)*.125+ns(p*8.3)*.0625;}
     // fair-weather cumulus: flat grey base, heaped white tops with a hard, cauliflower edge
     float den(vec3 p,bool fine){float y=(p.y-1500.)/2100.;if(y<0.||y>1.)return 0.;float cov=ns(vec3(p.xz/4300.+5.2,1.3))*.75+ns(vec3(p.xz/1700.+2.1,4.7))*.25;float top=clamp((cov-.47)*3.4,0.,1.);if(top<=0.)return 0.;
       float d=top-y*1.05-.10+(fb(vec3(p.x,p.y*1.15,p.z)/760.+11.)-.47)*1.25*(.35+y);d*=smoothstep(0.,.05,y);if(d<=0.)return 0.;if(fine)d-=(1.-ns(p/62.))*.10+(1.-ns(p/27.+3.))*.055;return clamp(d*7.,0.,1.);}
     void main(){float a=(u.x-.5)*6.2831853,e=-.05+1.6208*pow(u.y,1.5);vec3 d=vec3(cos(e)*cos(a),sin(e),cos(e)*sin(a));float c=max(dot(d,uSun),0.),y=max(d.y,0.);
      vec3 s=mix(uHor,uZen,pow(1.-exp(-y*4.2),.85));s=mix(s,uGlow,pow(c,5.)*.32*exp(-y*2.5));s+=uSunCol*(pow(c,350.)*.6+pow(c,40.)*.07);s+=uSunCol*smoothstep(.99993,.99997,c)*30.;
      if(d.y>.02){float t0=1500./d.y,t1=min(3600./d.y,t0+11000.);if(t0<42000.){float n=64.,dt=(t1-t0)/n,T=1.;t0+=dt*hs(d*913.);vec3 C=vec3(0.);float tc=0.;
        for(float i=0.;i<n;i++){vec3 p=d*(t0+dt*i);float q=den(p,true);if(q>.005){if(tc==0.)tc=t0+dt*i;float l=0.;for(float j=1.;j<6.;j++)l+=den(p+uSun*j*j*22.,false)*j;
          float x=q*dt*.011,li=.72*exp(-l*.42)+.28*exp(-l*.10),hy=clamp((p.y-1500.)/1500.,0.,1.);vec3 L=uSunCol*li*(.80+pow(c,8.)*.9)+mix(uHor,vec3(dot(uHor,vec3(.33))),.75)*(.66+.50*hy);float k=exp(-x);C+=T*(1.-k)*L;T*=k;if(T<.02)break;}}
        float f=exp(-t0/60000.);s=mix(s,s*T+C,f*smoothstep(.02,.05,d.y));}}
      gl_FragColor=vec4(s,1.);}`});
    this.dm=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{a:{value:null},b:{value:null},k:{value:1},r:{value:0},o:{value:0},f:{value:new THREE.Color()},uNoise:U.uNoise},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',
      fragmentShader:`varying vec3 d;uniform sampler2D a,b,uNoise;uniform float k,r,o;uniform vec3 f;void main(){vec3 n=normalize(d);vec2 u=vec2(atan(n.z,n.x)/6.2831853+.5,pow(clamp((asin(clamp(n.y,-1.,1.))+.05)/1.6208,0.,1.),.66667));vec3 c=mix(textureLod(a,u,0.).rgb,textureLod(b,u,0.).rgb,k);if(o>0.){vec2 q=n.xz/(max(n.y,0.)+.32);float m=texture2D(uNoise,q*.33).r*.6+texture2D(uNoise,q*.9+.4).g*.4;c=mix(c,f*(1.+(m-.5)*.75*smoothstep(.02,.35,n.y)+.10*n.y),o);}gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`});
    this.mesh=new THREE.Mesh(new THREE.SphereGeometry(1000,32,16),this.dm);this.mesh.frustumCulled=false;this.mesh.renderOrder=10;this.sun=new THREE.DirectionalLight(0xffffff,3);this.hemi=new THREE.HemisphereLight(0xffffff,0x666644,1)}
  /** how overcast (o) and how white the ground (n): dims the sun, evens out the light and lets the far mountains sink into the falling snow */
  grey(o,n){const B=this.base;this.over=o;if(!B)return;const L=.42+.58*B.k,C=THREE.Color,f=new C(.50,.555,.63).multiplyScalar(L);U.uSunCol.value.copy(B.sc).multiplyScalar(1-.86*o);U.uFogA.value.copy(B.fa).lerp(f,o);U.uFogB.value.copy(B.fb).lerp(f,o);U.uHaze.value=HAZE*(1+3.6*o);
    this.sun.intensity=B.si*(1-.86*o)*(1-.10*n);this.hemi.color.copy(B.hc).lerp(new C(.80,.85,.93),o);this.hemi.groundColor.setRGB(.27+.22*n,.27+.25*n,.15+.42*n);this.hemi.intensity=B.hi*(1+.42*o)*(1-.12*n*(1-o));this.R.toneMappingExposure=B.ex*(1-.14*n*(1-o));this.dm.uniforms.o.value=o;this.dm.uniforms.f.value.copy(f)}
  set(hour){const s=sunDir(hour,this.day),C=THREE.Color,h=s.y,k=Math.min(1,Math.max(0,(h-.02)/.42)),mix=(a,b)=>new C(...a).lerp(new C(...b),k);if(s.y<.05){s.y=.05;s.normalize()}
    U.uSun.value.copy(s);const sc=mix([1,.50,.22],[1,.94,.84]);U.uSunCol.value.copy(sc);const zen=mix([.13,.20,.42],[.032,.135,.40]),hor=mix([.80,.54,.40],[.27,.50,.82]),glow=mix([1.5,.72,.28],[1.0,.95,.86]);
    const day=new C(.33,.50,.72);U.uFogA.value.copy(hor).lerp(zen,.22).multiplyScalar(.80).lerp(day,k);U.uFogB.value.copy(glow).lerp(hor,.45).lerp(new C(.50,.62,.80),k*.75);
    this.u.uSun.value.copy(s);this.u.uSunCol.value.copy(sc).multiplyScalar(1.75);this.u.uZen.value.copy(zen);this.u.uHor.value.copy(hor);this.u.uGlow.value.copy(glow);
    this.sun.color.copy(sc);this.sun.intensity=2.6+2.3*k;this.hemi.color.copy(zen).lerp(hor,.62).lerp(new C(.62,.62,.60),.38).multiplyScalar(1.2).lerp(new C(.56,.66,.80),k*.8);this.hemi.groundColor.setRGB(.27,.27,.15);this.hemi.intensity=2.55-1.0*k;this.R.toneMappingExposure=1.62-.34*k;
    this.base={sc:U.uSunCol.value.clone(),fa:U.uFogA.value.clone(),fb:U.uFogB.value.clone(),si:this.sun.intensity,hc:this.hemi.color.clone(),hi:this.hemi.intensity,ex:this.R.toneMappingExposure,k};this.grey(this.over||0,U.uSnow.value);
    const n=4,t=[];for(let j=0;j<n*2;j++)for(let i=0;i<n*4;i++)t.push([i,j]);this.tiles=t;this.n=n;}
  step(all){ // a few panorama tiles per frame, then cross-fade
    if(this.tiles){const W2=this.w/(this.n*4),H2=this.w/(this.n*8),rt=this.b;do{const[i,j]=this.tiles.shift();rt.scissorTest=true;rt.scissor.set(i*W2,j*H2,W2,H2);blit(this.R,this.m,rt)}while(all&&this.tiles.length);
      if(!this.tiles.length){this.tiles=null;rt.scissorTest=false;this.dm.uniforms.a.value=this.a.texture;this.dm.uniforms.b.value=this.b.texture;[this.a,this.b]=[this.b,this.a];this.dm.uniforms.k.value=all?1:0}}
    const k=this.dm.uniforms.k;if(k.value<1)k.value=Math.min(1,k.value+.03)}}
