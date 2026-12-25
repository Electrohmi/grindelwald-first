// The floor of the valley: meadows, roads, pavements, car parks and the river, all drawn. Nothing here is a photograph; tools/ground.py says what lies where.
import * as THREE from 'three';
import {W,V3,U,RB,height,land,lam,MEADOW,mulberry} from './world.js';
import {merge,cull} from './veg.js';
import {bar,v3,paint,tint} from './build.js';
const S=128,NX=RB.w*2/S,NZ=RB.h*2/S;
const MAP=`varying vec3 vC,vF;varying float vO;uniform sampler2D uLandA,uLandB,uLandC,uFloorN,tGrass;
float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float cov(float d,float w){return smoothstep(-w,w,d);}
/** a wall of rough blocks in courses: tone, and how deep in the joint */
vec2 wall(float u,float v,float fw){float r=floor(v/.34),f=v/.34-r,l=.55+.5*hs(vec2(r,3.)),q=u/l+hs(vec2(r,7.))*9.,c=floor(q),g=q-c;float far=1.-smoothstep(.10,.34,fw);return vec2(mix(.5,hs(vec2(c,r)),far),mix(.86,smoothstep(0.,.10,f)*smoothstep(1.,.92,f)*smoothstep(0.,.05,g)*smoothstep(1.,.95,g),far));}`;
const DRAW=`
vec2 p=vW.xz,luv=(p-vec2(-3950.,1330.))/vec2(2944.,1152.);float D=distance(vW,cameraPosition);
vec4 A=(texture2D(uLandA,luv)*255.-128.)/31.75,B=(texture2D(uLandB,luv)*255.-128.)/31.75; // metres from the edge of: road, pavement, anything paved | water, railway, wood
vec2 nn=texture2D(uFloorN,(p-vec2(-3951.,1329.))/vec2(2944.,1152.)).rg*2.-1.;vec3 nW=normalize(vec3(nn.x,sqrt(max(.02,1.-dot(nn,nn))),nn.y));
// beside a wall the face itself tells how steep it is
vec3 gn=normalize(cross(dFdx(vC),dFdy(vC)));gn*=gn.y<0.?-1.:1.;nW=normalize(mix(nW,gn,max(step(.0005,vO),smoothstep(.03,.09,abs(gn.y-nW.y)))));
float st0=1.-nW.y;if(vO>.0005&&gn.y<.75){vec2 q=vF.xy+gn.xz*.02;q/=max(length(q),1e-3);nW=normalize(vec3(q.x,.10,q.y));} // lit evenly along its length
float px=max(length(fwidth(p))*.5,.025),closeK=smoothstep(520.,90.,D),n0=texture2D(uNoise,p/41.).r;vec4 n1=texture2D(uNoise,p/7.3),n2=texture2D(uNoise,p/1.37);
float fine=smoothstep(46.,6.,D);
// meadows: their own colour from place to place, then grass
vec3 tone=texture2D(uLandC,vec2(luv.x,1.-luv.y)).rgb;float lum=dot(tone,vec3(.3,.59,.11));tone=mix(vec3(lum),tone,1.10)*1.24;
mat2 gr=mat2(.829,.559,-.559,.829);vec3 g0=texture2D(tGrass,p/2.7).rgb,gb=texture2D(tGrass,gr*p/9.3).rgb;float bl=1.+(g0.b-.5)*1.2*smoothstep(70.,14.,D)+(gb.b-.5)*1.5*smoothstep(420.,120.,D);
tone*=mix(vec3(1.),mix(vec3(.80,.90,.80),vec3(1.16,1.05,.92),smoothstep(.36,.66,texture2D(uNoise,p/173.).g)),.75);vec4 z=zones(p,vW.y);vec3 mm=meadow(tone/1.28,p,vW.y,z,texture2D(uNoise,p/23.),.5)*1.12;vec3 col=mix(tone,mm*max(bl,.3),.35+.33*closeK);
// under trees: needles, moss and shade
float wo=cov(B.b+(n1.g-.5)*2.4,.9);col=mix(col,mix(vec3(.050,.062,.022),vec3(.085,.068,.036),n1.r)*(.7+.7*n2.g),wo*.82);
// the shoulder of a road, where grass is thin and dusty; and the stones of the river's bed and banks
float shoulder=smoothstep(-.75,-.05,A.b+(n2.r-.5)*.7)*(1.-cov(A.b,px));col=mix(col,vec3(.17,.155,.115)*(.7+.6*n2.g),shoulder*.55*smoothstep(260.,60.,D));
float bank=smoothstep(-2.6,-.7,B.r+(n1.b-.5)*2.2);vec3 peb=mix(vec3(.17,.17,.16),vec3(.40,.39,.36),texture2D(uNoise,p/.71).r)*(.55+.9*n2.b);col=mix(col,peb,bank);
// steep and beside a road: a wall of blocks. Steep and somewhere else: earth shows through
float paved=A.b,st=st0;float wk=smoothstep(.22,.32,st+(n1.r-.5)*.04)*smoothstep(-3.9,-2.6,paved)*(1.-bank),flat_=1.-smoothstep(.10,.18,st);wk=max(wk,(1.-flat_)*cov(A.b+.8,.3)*(1.-bank));
if(wk>0.){float ta=floor(atan(nW.x,-nW.z)*2.5465+.5)*.3927;vec2 t=vec2(cos(ta),sin(ta));vec2 w=wall(dot(p,t),vW.y,fwidth(vW.y)/.34);col=mix(col,mix(vec3(.17,.165,.155),vec3(.36,.35,.325),w.x)*(.35+.65*w.y)*(.8+.4*n1.g),wk);}
col=mix(col,col*vec3(.95,.86,.70),smoothstep(.22,.42,st)*(1.-wk)*.5);
float hardK=0.;
// yards and car parks: older, paler asphalt with patches; here and there gravel
float ya=cov(A.b,px)*(1.-wk)*flat_;{vec3 c=mix(vec3(.205,.203,.196),vec3(.285,.277,.258),smoothstep(.35,.68,n0));c*=.88+.24*n1.r;c*=1.-.16*smoothstep(.60,.64,n1.b)*smoothstep(170.,50.,D);c*=1.+(n2.r-.5)*.5*fine;c*=.86+.14*smoothstep(0.,.5,A.b);
 float kerb=cov(A.b,px)*cov(.12-A.b,px)*smoothstep(150.,40.,D);c=mix(c,vec3(.40,.39,.36),kerb*.8);col=mix(col,c,ya);hardK=ya;}
// the bed of the railway
float ra=cov(B.g+(n2.g-.5)*.5,max(px,.12))*(1.-wk);col=mix(col,mix(vec3(.12,.105,.088),vec3(.27,.245,.215),texture2D(uNoise,p/.61).r)*(.8+.4*n1.g),ra);
// pavements: pale, in slabs, with a granite kerb towards the road
float pa=cov(A.g,px)*(1.-wk)*flat_;{vec3 c=vec3(.30,.297,.285)*(.88+.2*n1.g)*(1.+(n2.b-.5)*.28*fine);col=mix(col,c,pa);hardK=max(hardK,pa);}
// roads
float ro=cov(A.r,px)*(1.-wk)*flat_;{float e=A.r;vec3 c=vec3(.128,.131,.138)*(.86+.30*n0);c*=1.+(n1.g-.5)*.14;c*=1.+(texture2D(uNoise,p/.47).r-.5)*.55*fine;
 c=mix(c,c*.78,smoothstep(.615,.645,texture2D(uNoise,p/19.+.21).b)*smoothstep(240.,60.,D)*.75); // places mended with new asphalt
 c*=mix(.86,1.,smoothstep(0.,.55,e));col=mix(col,c,ro);hardK=max(hardK,ro);
 float kerb=cov(A.g,px)*cov(.09-abs(A.r+.09),px)*step(-.4,A.g-A.r-.35);col=mix(col,vec3(.46,.45,.425),kerb*(1.-wk)*smoothstep(220.,70.,D));}
diffuseColor.rgb=col;`;
/** the drawn ground: 128 m squares, each with points every 2, 4, 8 or 16 m */
export class Floor{
  constructor(scene,T,small){this.r=small?[190,430,1100]:[300,640,1500];this.lod=[];
    const mat=this.mat=lam({},{key:'floor',uniforms:{tGrass:{value:T.grass}},snow:'smoothstep(.40,.70,wn.y+(texture2D(uNoise,vW.xz/37.).g-.5)*.34)*(1.-.62*ro)*(1.-.35*max(ya,pa))*(1.-bank*.6)',
      vp:'uniform highp sampler2D uFloorH;uniform highp sampler2D uFloorD;attribute vec2 aAt;varying vec3 vC,vF;varying float vO;',vb:'{vec2 w=position.xz+aAt;ivec2 i=clamp(ivec2((w-vec2(-3950.,1330.))*.5+.5),ivec2(0),ivec2(1471,575));vec3 e=texelFetch(uFloorD,i,0).rgb*255.;vec2 o=(e.rg-128.)/42.;float a=(e.b-1.)*.0251327;vF=e.b>.5?vec3(cos(a),sin(a),1.):vec3(0.);vO=dot(o,o);transformed=vec3(w.x+o.x,texelFetch(uFloorH,i,0).r-position.y,w.y+o.y);vC=transformed-cameraPosition;}',
      fp:MAP+MEADOW,fc:DRAW,fn:'normal=normalize((viewMatrix*vec4(nW,0.)).xyz);'});
    for(const n of[64,32,16,8]){const p=[],ix=[],m=n+1,s=S/n;for(let j=0;j<m;j++)for(let i=0;i<m;i++)p.push(i*s,0,j*s);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*m+i;ix.push(a,a+m,a+1,a+1,a+m,a+m+1)}
      // a skirt closes the seams between squares of different fineness
      const ring=[];for(let i=0;i<n;i++)ring.push([i,0]);for(let i=0;i<n;i++)ring.push([n,i]);for(let i=n;i>0;i--)ring.push([i,n]);for(let i=n;i>0;i--)ring.push([0,i]);const b=p.length/3;for(const[i,j]of ring)p.push(i*s,1.2+s*.25,j*s);ring.forEach(([i,j],k)=>{const l=(k+1)%ring.length,a=j*m+i,c=ring[l][1]*m+ring[l][0];ix.push(a,c,b+k,c,b+l,b+k)});
      const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(p.map((_,i)=>i%3===1?1:0),3));g.setIndex(ix);const at=new THREE.InstancedBufferAttribute(new Float32Array(NX*NZ*2),2).setUsage(THREE.DynamicDrawUsage);g.setAttribute('aAt',at);g.instanceCount=0;
      const q=new THREE.Mesh(g,mat);q.frustumCulled=false;q.receiveShadow=true;q.renderOrder=4;q.name='floor';scene.add(q);this.lod.push({g,at,q})}
    this.box=[];for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){let a=1e9,b=-1e9;for(let y=0;y<=64;y+=4)for(let x=0;x<=64;x+=4){const h=W.floorH[Math.min(575,j*64+y)*RB.w+Math.min(1471,i*64+x)];a=Math.min(a,h);b=Math.max(b,h)}const x=RB.x+i*S,z=RB.z+j*S;this.box.push(new THREE.Box3(new V3(x,a-4,z),new V3(x+S,b+3,z+S)))}}
  update(cam,fr){const c=cam.position,n=[0,0,0,0];for(const b of this.box){if(!fr.intersectsBox(b))continue;const d=b.distanceToPoint(c),l=d<this.r[0]?0:d<this.r[1]?1:d<this.r[2]?2:3,o=this.lod[l].at.array;o[n[l]*2]=b.min.x;o[n[l]*2+1]=b.min.z;n[l]++}
    this.lod.forEach((q,i)=>{q.g.instanceCount=n[i];q.q.visible=n[i]>0;if(n[i])q.at.needsUpdate=true})}}
// ---------- water that flows: a band down every river and brook, its texture carried along with the stream
export function rivers(scene,NAT){const rnd=mulberry(61),rocks=[];
  const mat=lam({},{key:'river',snow:'0.',vp:'attribute vec4 aW;varying vec4 vR;',vb:'vR=aW;',fp:`varying vec4 vR; // across, metres up from the mouth, half the width, speed
float sw(vec2 q,float v){float t=uTime*v;return texture2D(uNoise,vec2(q.x*.21,(q.y+t)*.052)).g*.9+texture2D(uNoise,vec2(q.x*.47+.3,(q.y+t*1.32)*.115)).r*.62+texture2D(uNoise,vec2(q.x*1.15,(q.y+t*1.12)*.36)).b*.26;}`,
    fc:`vec2 q=vR.xy;float hw=vR.z,V=vR.w,D=distance(vW,cameraPosition),e=clamp(1.-abs(q.x)/hw,0.,1.);
 q.x+=sin(q.y*.11)*.5;float w0=sw(q,V),wx=sw(q+vec2(.22,0.),V),wy=sw(q+vec2(0.,.5),V),near=smoothstep(520.,60.,D);
 // shallows that never move, where the stream breaks white
 float rif=texture2D(uNoise,vec2(q.x*.035,q.y*.021)).r,ed=smoothstep(.34,.02,e);
 float foam=smoothstep(1.06,1.44,w0+(rif-.5)*1.0+ed*.16+(V-2.)*.06)*.8*mix(.55,1.,texture2D(uNoise,vec2(q.x*1.9,(q.y+uTime*V)*.9)).g*1.4);foam*=mix(.65,1.,near);
 vec3 deep=vec3(.115,.190,.178),pale=vec3(.235,.325,.300);vec3 col=mix(deep,pale,clamp((w0-.55)*1.1+ed*.45,0.,1.));col=mix(col,vec3(.27,.30,.26),ed*.35);col=mix(col,vec3(.74,.80,.80),clamp(foam,0.,1.)*.86);
 diffuseColor.rgb=col;vec3 wN=normalize(vec3((w0-wx)*1.5*near,1.,(w0-wy)*.9*near));`,
    fn:'normal=normalize((viewMatrix*vec4(wN,0.)).xyz);',
    fe:`{vec3 vd=normalize(cameraPosition-vW),r=reflect(-vd,wN);float f=.03+.97*pow(1.-max(dot(vd,wN),0.),5.);outgoingLight=mix(outgoingLight,mix(uFogA,uFogB,.25)*(.75+.5*max(r.y,0.)),clamp(f,0.,.62)*(1.-clamp(foam,0.,1.)));outgoingLight+=uSunCol*(pow(max(dot(r,uSun),0.),190.)*2.2+pow(max(dot(r,uSun),0.),26.)*.10)*tsh.r*near;}`});
  for(const R of W.valley.rivers){const n=R.length/4,F=[-1,-.72,-.38,0,.38,.72,1],m=F.length,at=i=>{i=Math.max(0,Math.min(n-1,i));return[R[i*4],R[i*4+1],R[i*4+2],R[i*4+3]]};
    for(let a=0;a<n-1;a+=32){const b=Math.min(n-1,a+32),p=[],w=[],ix=[];for(let i=a;i<=b;i++){const[x,z,y,wd]=at(i),A=at(i-1),B=at(i+1),l=Math.hypot(B[0]-A[0],B[1]-A[1])||1,tx=(B[0]-A[0])/l,tz=(B[1]-A[1])/l,fall=Math.min(.3,Math.max(0,(at(i+3)[2]-at(i-3)[2])/24)),h=wd/2+(wd>6?1.7:.7);
        F.forEach((f,j)=>{p.push(x-tz*f*h,y,z+tx*f*h);w.push(f*h,i*4,h,wd>6?2.7:1.9);if(i>a&&j){const k=(i-a)*m+j;ix.push(k-m-1,k-1,k-m,k-m,k-1,k)}});
        // boulders along the banks and a few in the stream
        for(let k=0;k<(wd>6?3:1);k++){if(rnd()>.62)continue;const s=rnd()<.5?-1:1,mid=wd>6&&rnd()<.10,d=mid?(rnd()-.5)*wd*.7:s*(wd/2+(rnd()-.45)*1.6),o=(rnd()-.5)*4,X=x-tz*d+tx*o,Z=z+tx*d+tz*o;if(land(X,Z,1)>-1.2||land(X,Z,4)>-.5)continue;rocks.push([X,height(X,Z),Z,(wd>6?.28:.16)+Math.pow(rnd(),3)*(wd>6?.95:.4)])}}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(p.map((_,i)=>i%3===1?1:0),3));g.setAttribute('aW',new THREE.Float32BufferAttribute(w,4));g.setIndex(ix);if(new V3().crossVectors(new V3(p[ix[1]*3]-p[ix[0]*3],0,p[ix[1]*3+2]-p[ix[0]*3+2]),new V3(p[ix[2]*3]-p[ix[0]*3],0,p[ix[2]*3+2]-p[ix[0]*3+2])).y<0)for(let i=0;i<ix.length;i+=3)[ix[i+1],ix[i+2]]=[ix[i+2],ix[i+1]];g.setIndex(ix);
      const q=new THREE.Mesh(g,mat);q.receiveShadow=true;g.computeBoundingSphere();q.userData.range=at(a)[3]>6?6000:1100;q.name='river';cull.push(q);scene.add(q)}}
  // boulders: rough lumps in two shapes
  const kinds=[3,8].map(s=>{const g=new THREE.IcosahedronGeometry(1,1),r=mulberry(s),v=g.attributes.position,M={};for(let i=0;i<v.count;i++){const k=[v.getX(i),v.getY(i),v.getZ(i)].map(c=>c.toFixed(2)).join(),f=M[k]??=.74+r()*.42;v.setXYZ(i,v.getX(i)*f*1.15,v.getY(i)*f*.72,v.getZ(i)*f)}g.computeVertexNormals();return tint(g,0xa3a19a)}),stone=lam({vertexColors:true},{key:'boulder',fc:'diffuseColor.rgb*=.62+.7*texture2D(uNoise,(vW.xz+vW.y)/1.1).r;'}),by=new Map(),Q=new THREE.Quaternion(),E=new THREE.Euler(),X=new THREE.Matrix4();
  rocks.forEach((o,i)=>{const k=(i&1)+','+Math.floor(o[0]/160)+','+Math.floor(o[2]/160);(by.get(k)||by.set(k,[]).get(k)).push(o)});
  for(const[k,L]of by){const q=new THREE.InstancedMesh(kinds[+k[0]],stone,L.length);L.forEach(([x,y,z,s],i)=>q.setMatrixAt(i,X.compose(new V3(x,y+s*.18,z),Q.setFromEuler(E.set((rnd()-.5)*.5,rnd()*6.3,(rnd()-.5)*.5)),new V3(s*(.8+rnd()*.5),s*(.8+rnd()*.4),s))));q.castShadow=q.receiveShadow=true;q.computeBoundingSphere();q.userData.range=280;cull.push(q);scene.add(q)}}
/** how loud the nearest river or brook is here, 0..1 */
let heard=0,last=[1e9,0];
export function stream(x,z){if(x>RB.x+RB.w*2+90||z<RB.z-90)return 0;if(Math.hypot(x-last[0],z-last[1])<2)return heard;last=[x,z];heard=0;for(const R of W.valley.rivers)for(let i=0;i<R.length;i+=16){const d=Math.max(0,Math.hypot(R[i]-x,R[i+1]-z)-R[i+3]/2),k=Math.max(0,1-d/90);heard=Math.max(heard,k*k*(R[i+3]>6?1:.45))}return heard}
/** white and yellow lines of the car parks */
export function stalls(put){for(const[x,z,a,l]of W.valley.stalls){const p=[],ix=[],n=10,s=Math.sin(a),c=Math.cos(a);for(let i=0;i<=n;i++)for(const k of[-.055,.055]){const t=(i/n-.5)*l,X=x+s*t+c*k,Z=z+c*t-s*k;p.push(X,height(X,Z)+.03,Z);if(i&&k>0){const e=i*2;ix.push(e-2,e,e-1,e-1,e,e+1)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(p.map((_,i)=>i%3===1?1:0),3));g.setIndex(ix);put('mark',tint(g,0xdedcd4))}}
