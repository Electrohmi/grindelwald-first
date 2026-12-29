// The floor of the valley: meadows, roads, pavements, car parks and the river, all drawn. Nothing here is a photograph; tools/plan.py says what lies where: every outline is an edge of the mesh, too.
import * as THREE from 'three';
import {W,V3,U,RB,height,land,lam,MEADOW,mulberry} from './world.js';
import {merge,cull} from './veg.js';
import {bar,v3,paint,tint} from './build.js';
const MAP=`varying vec3 vC,vG;uniform sampler2D uLandA,uLandB,uLandC,tGrass;
float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float cov(float d,float w){return smoothstep(-w,w,d);}`;
const DRAW=`
vec2 p=vW.xz,luv=(p-vec2(-3950.,1330.))/vec2(2944.,1152.);float D=distance(vW,cameraPosition);
vec4 A0=texture2D(uLandA,luv);if(A0.a<.5)discard; // cut out below a pavement that is a body of its own
vec4 A=(A0*255.-128.)/31.75,B=(texture2D(uLandB,luv)*255.-128.)/31.75; // metres from the edge of: road, pavement, anything paved | water, railway, wood
// what is built is flat with a sharp edge; a meadow is round
vec3 gn=normalize(cross(dFdx(vC),dFdy(vC)));gn*=gn.y<0.?-1.:1.;float px0=max(length(fwidth(p))*.5,.025);vec3 nW=normalize(mix(normalize(vG),gn,.85*smoothstep(-px0,px0,A.b)));float st0=1.-nW.y;
float px=max(length(fwidth(p))*.5,.025),closeK=smoothstep(520.,90.,D),n0=texture2D(uNoise,p/41.).r;vec4 n1=texture2D(uNoise,p/7.3),n2=texture2D(uNoise,p/1.37);
float fine=smoothstep(46.,6.,D);
// meadows: their own colour from place to place, then grass
vec3 tone=texture2D(uLandC,vec2(luv.x,1.-luv.y)).rgb;float lum=dot(tone,vec3(.3,.59,.11));tone=mix(vec3(lum),tone,1.10)*1.24;
mat2 gr=mat2(.829,.559,-.559,.829);vec3 g0=texture2D(tGrass,p/2.7).rgb,gb=texture2D(tGrass,gr*p/9.3).rgb;float bl=1.+(g0.b-.5)*1.2*smoothstep(70.,14.,D)+(gb.b-.5)*1.5*smoothstep(420.,120.,D);
tone*=mix(vec3(1.),mix(vec3(.80,.90,.80),vec3(1.16,1.05,.92),smoothstep(.36,.66,texture2D(uNoise,p/173.).g)),.75);vec4 z=zones(p,vW.y);vec3 mm=meadow(tone/1.28,p,vW.y,z,texture2D(uNoise,p/23.),.5)*1.12;vec3 col=mix(tone,mm*max(bl,.3),.35+.33*closeK);
// under trees: needles, moss and shade
float wo=cov(B.b+(n1.g-.5)*2.4,.9);vec3 wc=mix(vec3(.050,.062,.022),vec3(.085,.068,.036),n1.r)*(.7+.7*n2.g);wc=mix(wc,vec3(.050,.092,.040)*(.30+.8*n1.g+.7*texture2D(uNoise,p/29.).b),smoothstep(600.,1300.,D));col=mix(col,wc,wo*mix(.82,.95,smoothstep(600.,1300.,D))); // from afar the crowns
// the shoulder of a road, where grass is thin and dusty; and the stones of the river's bed and banks
float shoulder=smoothstep(-.75,-.05,A.b+(n2.r-.5)*.7)*(1.-cov(A.b,px));col=mix(col,vec3(.17,.155,.115)*(.7+.6*n2.g),shoulder*.55*smoothstep(260.,60.,D));
float bank=smoothstep(-2.6,-.7,B.r+(n1.b-.5)*2.2);vec3 peb=mix(vec3(.17,.17,.16),vec3(.40,.39,.36),texture2D(uNoise,p/.71).r)*(.55+.9*n2.b);col=mix(col,peb,bank);
// steep: earth shows through
float st=st0;col=mix(col,col*vec3(.95,.86,.70),smoothstep(.22,.42,st)*.5);
float hardK=0.;
// yards and car parks: older, paler asphalt with patches; here and there gravel
float ya=cov(A.b,px);{vec3 c=mix(vec3(.205,.203,.196),vec3(.285,.277,.258),smoothstep(.35,.68,n0));c*=.88+.24*n1.r;c*=1.-.16*smoothstep(.60,.64,n1.b)*smoothstep(170.,50.,D);c*=1.+(n2.r-.5)*.5*fine;c*=.86+.14*smoothstep(0.,.5,A.b);
 float kerb=cov(A.b,px)*cov(.12-A.b,px)*smoothstep(150.,40.,D);c=mix(c,vec3(.40,.39,.36),kerb*.8);col=mix(col,c,ya);hardK=ya;}
// the bed of the railway
float ra=cov(B.g+(n2.g-.5)*.5,max(px,.12));col=mix(col,mix(vec3(.12,.105,.088),vec3(.27,.245,.215),texture2D(uNoise,p/.61).r)*(.8+.4*n1.g),ra);
// pavements: pale, in slabs, with a granite kerb towards the road
float pa=cov(A.g,px);{vec3 c=vec3(.30,.297,.285)*(.88+.2*n1.g)*(1.+(n2.b-.5)*.28*fine);col=mix(col,c,pa);hardK=max(hardK,pa);}
// roads
float ro=cov(A.r,px);{float e=A.r;vec3 c=vec3(.128,.131,.138)*(.86+.30*n0);c*=1.+(n1.g-.5)*.14;c*=1.+(texture2D(uNoise,p/.47).r-.5)*.55*fine;
 c=mix(c,c*.78,smoothstep(.615,.645,texture2D(uNoise,p/19.+.21).b)*smoothstep(240.,60.,D)*.75); // places mended with new asphalt
 c*=mix(.86,1.,smoothstep(0.,.55,e));col=mix(col,c,ro);hardK=max(hardK,ro);
 float kerb=cov(A.g,px)*cov(.09-abs(A.r+.09),px)*step(-.4,A.g-A.r-.35);col=mix(col,vec3(.46,.45,.425),kerb*smoothstep(220.,70.,D));}
diffuseColor.rgb=col;`;
/** the drawn ground: one mesh, shown by squares of 128 m */
export class Floor{
  constructor(scene,T){const{P,T:I,first}=W.floor,n=P.length/3,N=new Float32Array(n*3);
    for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,x1=P[b]-P[a],y1=P[b+1]-P[a+1],z1=P[b+2]-P[a+2],x2=P[c]-P[a],y2=P[c+1]-P[a+1],z2=P[c+2]-P[a+2];let x=y1*z2-z1*y2,y=z1*x2-x1*z2,z=x1*y2-y1*x2;const l=y/(x*x+y*y+z*z+1e-9)*Math.sqrt(y);x*=l;y*=l;z*=l;for(const k of[a,b,c]){N[k]+=x;N[k+1]+=y;N[k+2]+=z}}
    for(let i=0;i<n;i++){const l=Math.hypot(N[i*3],N[i*3+1],N[i*3+2])||1;N[i*3]/=l;N[i*3+1]/=l;N[i*3+2]/=l}
    const mat=this.mat=lam({},{key:'floor',grain:'hardK',uniforms:{tGrass:{value:T.grass}},snow:'smoothstep(.40,.70,wn.y+(texture2D(uNoise,vW.xz/37.).g-.5)*.34)*(1.-.62*ro)*(1.-.35*max(ya,pa))*(1.-bank*.6)',
      vp:'varying vec3 vC,vG;',vb:'vG=normal;vC=transformed-cameraPosition;',fp:MAP+MEADOW,fc:DRAW,fn:'normal=normalize((viewMatrix*vec4(nW,0.)).xyz);'});
    this.first=first;this.box=[];const v=new V3();for(let k=0;k<207;k++){const B=new THREE.Box3();for(let t=first[k]*3;t<first[k+1]*3;t++)B.expandByPoint(v.fromArray(P,I[t]*3));this.box.push(B)}
    const p=new THREE.BufferAttribute(P,3),q=new THREE.BufferAttribute(N,3),ix=new THREE.BufferAttribute(I,1);this.runs=[];
    for(let k=0;k<27;k++){const g=new THREE.BufferGeometry();g.setAttribute('position',p);g.setAttribute('normal',q);g.setIndex(ix);g.boundingSphere=new THREE.Sphere(new V3(-2480,1000,1900),1700);const m=new THREE.Mesh(g,mat);m.frustumCulled=false;m.receiveShadow=true;m.renderOrder=4;m.name='floor';m.visible=false;scene.add(m);this.runs.push(m)}this.sheet(scene)}
  /** the same ground for a viewer far off, a point every 12 m: from the mountain ten of the fine triangles would share one point of the picture */
  sheet(scene){const S=12,w=Math.floor((RB.w*2-2)/S)+1,h=Math.floor((RB.h*2-2)/S)+1,p=[],n=[],ix=[],y=new Float32Array(w*h),X=i=>RB.x+Math.min(RB.w*2-2.01,Math.max(.01,i*(RB.w*2-2)/(w-1))),Z=j=>RB.z+Math.min(RB.h*2-2.01,Math.max(.01,j*(RB.h*2-2)/(h-1)));
    for(let j=0;j<h;j++)for(let i=0;i<w;i++)y[j*w+i]=height(X(i),Z(j));const at=(i,j)=>y[Math.max(0,Math.min(h-1,j))*w+Math.max(0,Math.min(w-1,i))];
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){p.push(X(i),at(i,j),Z(j));const a=(at(i-1,j)-at(i+1,j))/(2*S),b=(at(i,j-1)-at(i,j+1))/(2*S),l=Math.hypot(a,1,b);n.push(a/l,1/l,b/l);
      if(i<w-1&&j<h-1){const k=Math.min(8,(Z(j)+S/2-RB.z)/128|0)*23+Math.min(22,(X(i)+S/2-RB.x)/128|0);if(this.first[k]<this.first[k+1]){const q=j*w+i;ix.push(q,q+w,q+1,q+1,q+w,q+w+1)}}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setIndex(ix);const m=this.far=new THREE.Mesh(g,this.mat);m.name='floorfar';m.receiveShadow=true;m.renderOrder=4;m.visible=false;m.userData.live=true;scene.add(m);this.all=new THREE.Box3().setFromObject(m)}
  /** squares side by side are drawn in one go */
  update(cam,fr){let n=0;const R=this.runs,F=this.first;if(this.far.visible=this.all.distanceToPoint(cam.position)>1500){for(const m of R)m.visible=false;return}
    const put=(a,b)=>{if(n<27){R[n].geometry.setDrawRange(F[a]*3,(F[b]-F[a])*3);R[n++].visible=true}else R[26].geometry.setDrawRange(R[26].geometry.drawRange.start,F[b]*3-R[26].geometry.drawRange.start)};
    for(let j=0;j<9;j++){let a=-1,b=0;for(let i=0;i<23;i++){const k=j*23+i;if(F[k]===F[k+1]||!fr.intersectsBox(this.box[k]))continue;if(a>=0&&k-b>1){put(a,b);a=-1}if(a<0)a=k;b=k+1}if(a>=0)put(a,b)}while(n<27)R[n++].visible=false}}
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
