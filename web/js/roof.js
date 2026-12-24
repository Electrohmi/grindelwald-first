// The flat roofs on First. In the 10 cm aerial photo the passage between the gondola hall and the restaurant lies under the same meadow as the ground beside it,
// and the kiosk and the store carry brown stonecrop: so their colour comes from that photo and from the rules of the meadow, never from a flat paint.
import * as THREE from 'three';
import {GC,MEADOW,W,lam,mulberry} from './world.js';
import {tuft,cull} from './veg.js';
export const COL=GC+MEADOW+`
vec3 roofCol(vec3 w){vec2 p=w.xz;vec3 c=coreCol(p,0.);vec4 a=texture2D(uNoise,p/23.),b=texture2D(uNoise,p/3.1),e=texture2D(uNoise,p.yx/.83);float k=smoothstep(-.004,.022,c.g-max(c.r*.96,c.b*1.12)),near=smoothstep(60.,8.,distance(w,cameraPosition));
 vec3 g=meadow(c/1.28,p,w.y,zones(p,w.y),a,.5)*1.12*(1.+((b.g-.5)*.8+(e.r-.5)*1.1)*near);g=mix(g,dot(g,vec3(.3,.59,.11))*vec3(1.38,1.,.40),.28);vec3 s=mix(c,vec3(dot(c,vec3(.33)))*vec3(1.32,.98,.66),.65)*(.92+(b.r-.5)*.7+(e.g-.5)*1.2*near);
 return mix(s,g*mix(1.,.66,smoothstep(26.,5.,distance(w,cameraPosition))),k);}`; // darker at one's feet, where the blades take over, like the ground around
export const ROOF={key:'roof',fp:COL,fc:'diffuseColor.rgb=roofCol(vW);'};
/** the triangles of the roof that is a meadow */
export function roofGrass(scene,root,n){const P=[],v=new THREE.Vector3();root.updateMatrixWorld(true);
  root.traverse(o=>{if(!o.isMesh||o.material.name!=='turf')return;const A=o.geometry.attributes.position,I=o.geometry.index;for(let i=0;i<I.count;i+=3){const t=[0,1,2].map(k=>v.fromBufferAttribute(A,I.getX(i+k)).applyMatrix4(o.matrixWorld).toArray());const a=Math.abs((t[1][0]-t[0][0])*(t[2][2]-t[0][2])-(t[1][2]-t[0][2])*(t[2][0]-t[0][0]))/2;if(a>.01)P.push([a,t])}});blades(scene,P,n)}
/** n tufts over triangles [area in plan,[a,b,c]], in the same colour as what they stand on */
export function blades(scene,P,n){const q=[],v=new THREE.Vector3(),all=P.reduce((s,p)=>s+p[0],0),r=mulberry(77);if(!all)return;const M=new THREE.Matrix4(),R=new THREE.Quaternion(),E=new THREE.Euler(),s=new THREE.Vector3();
  const m=new THREE.InstancedMesh(tuft(9,11,2.4),lam({side:THREE.DoubleSide},{key:'rooftuft',vp:'varying float vH;',vb:'vH=position.y;',vn:'objectNormal=vec3(0.,1.,0.);',fp:'varying float vH;'+COL,fc:'diffuseColor.rgb=roofCol(vW)*(.72+.62*vH);',fn:'normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);'}),n);
  for(let i=0;i<n;i++){let a=r()*all,k=0;while(a>P[k][0]&&k<P.length-1)a-=P[k++][0];const t=P[k][1];let u=r(),w=r();if(u+w>1){u=1-u;w=1-w}const h=.13+.20*r();for(let c=0;c<3;c++)q[c]=t[0][c]+(t[1][c]-t[0][c])*u+(t[2][c]-t[0][c])*w;M.compose(v.set(q[0],q[1]-.01,q[2]),R.setFromEuler(E.set((r()-.5)*.4,r()*6.283,(r()-.5)*.4)),s.set(h*1.7,h,h*1.7));m.setMatrixAt(i,M)}
  m.receiveShadow=true;m.computeBoundingSphere();m.userData.range=220;cull.push(m);scene.add(m);return m}
