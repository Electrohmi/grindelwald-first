// The others who travel: ten toy people of different sex, age, build and dress (models/people, tools/folk.py), each one mesh without a picture, coloured point by point, on the seats of the train, getting off at the end of the line and out on the square.
import * as THREE from 'three';
import {V3,height} from './world.js';
import {mergeGeometries,mergeVertices} from '../lib/utils/BufferGeometryUtils.js';
import {Rider,ANKLE,later} from './models.js';
import {cull} from './veg.js';
import {LOOK} from './center.js';
/** who sits where in the middle car: person, x, z, looks back, turn of the head */
const SEATED=[[9,.96,5.61,0,.25],[8,.50,5.61,0,-.45],[4,-.50,8.05,1,-.35],[2,-.96,8.05,1,.4],[5,-.50,-8.02,0,.1],[1,.96,-8.02,0,-.5]];
/** the seat of the train (tools/train.py): its cushion above the floor, sat in, and its back behind the middle */
const CUSHION=.47,BACK=-.15;
/** who is on the square and at the shop: person, x, z, the way they look, sitting, another colour for top and hair */
const OUT=[[3,-1330.4,2209.1,LOOK+.1,0],[7,-1329.7,2210.7,LOOK-.15,0],[5,-1326.2,2209.8,LOOK,1,0x5f7a4a,0xffffff],[1,-1322.9,2218.3,LOOK-.1,1,0x4a6f9c,0xffffff],[9,-1313.2,2218.6,1.25,0,0xd8d2c4,0xffffff],[4,-1318.4,2170.9,1.9,0,0x7a4238,0xffffff]];
const WALKERS=[[0,1.64,-.36],[6,1.68,.40]];
const wq=new THREE.Quaternion(),at=(R,x,y,z)=>R.localToWorld(new V3(x,y,z));
/** lengths of this body, once: of thigh, shin and arm */
export const size=r=>r.size??=(()=>{const p=n=>r.rest[n].p,d=(a,b)=>p(a).distanceTo(p(b));return{thigh:d('thigh_l','calf_l'),shin:d('calf_l','foot_l'),arm:d('upperarm_l','lowerarm_l')+d('lowerarm_l','hand_l'),wide:Math.abs(p('thigh_l').x),tall:p('head').y}})();
/** sitting upright, hands on the thighs; short legs do not reach the floor */
export function seat(r,high,look=0){const R=r.root,S=size(r),hip=high+.10,y=Math.max(ANKLE,hip-S.shin*.99),z=.02+S.thigh*.97;R.updateWorldMatrix(true,false);
  r.apply({hip:[0,hip,.02],pitch:-.04,nod:.05,look,foot:[1,-1].map(s=>({p:at(R,s*(S.wide+.03),y,z),pole:new V3(s*.08,1,.6)})),hand:[1,-1].map(s=>({p:at(R,s*(S.wide+.03),hip+.13,.02+S.thigh*.62),f:new V3(-s*.12,-.18,1),l:new V3(-s,0,0),pole:new V3(s*.8,-.6,-.5)}))})}
/** standing at ease */
export function stand(r,look=0){const R=r.root,S=size(r),hip=r.hip.y*.992,sh=r.rest.upperarm_l.p;R.updateWorldMatrix(true,false);
  r.apply({hip:[0,hip,0],pitch:.03,nod:-.02,look,foot:[1,-1].map(s=>({p:at(R,s*(S.wide-.005),ANKLE,-.02)})),hand:[1,-1].map(s=>({p:at(R,s*(sh.x+.055),sh.y-S.arm*.965,.055),f:new V3(-s*.10,-1,.20),l:new V3(-s*.42,0,1),pole:new V3(s*.42,-.2,-1)}))})}
/** as posed now, frozen into plain geometry in the frame of the root */
function freeze(r){const inv=new THREE.Matrix4(),m=new THREE.Matrix4(),v=new V3(),n=new V3(),L=[];r.root.updateWorldMatrix(true,false);
  // not updateWorldMatrix: only this one also renews the skin's binding, without which the lowering of the hip counts twice
  r.root.updateMatrixWorld(true);inv.copy(r.root.matrixWorld).invert();
  r.root.traverse(o=>{if(!o.isMesh)return;for(let q=o;q&&q!==r.root;q=q.parent)if(!q.visible)return;const G=o.geometry.clone(),A=o.geometry.attributes.position,N=o.geometry.attributes.normal,P=new Float32Array(A.count*3),Q=new Float32Array(A.count*3);m.multiplyMatrices(inv,o.matrixWorld);o.skeleton.update();
    // the grid of the stored points is a tenth of a millimetre, so a step along the normal has to be a long one
    for(let k=0;k<A.count;k++){v.fromBufferAttribute(A,k);n.fromBufferAttribute(N,k).multiplyScalar(500).add(v);o.applyBoneTransform(k,v);o.applyBoneTransform(k,n);v.applyMatrix4(m);n.applyMatrix4(m).sub(v).normalize();v.toArray(P,k*3);n.toArray(Q,k*3)}
    for(const k of['skinIndex','skinWeight'])G.deleteAttribute(k);G.setAttribute('position',new THREE.BufferAttribute(P,3));G.setAttribute('normal',new THREE.BufferAttribute(Q,3));G.boundingBox=G.boundingSphere=null;L.push([G,o.material])});return L}
/** how far back the body reaches, measured against the seat: its back leans away above the ribs and has a head piece on top, and long hair hangs down behind */
const behind=L=>{let b=9;for(const[G]of L){const A=G.attributes.position;for(let k=0;k<A.count;k++){const y=A.getY(k),z=A.getZ(k);if(y>.6&&y<1.26)b=Math.min(b,y<.85?z:y<1.06?z+.033+.14*(y-.77):z+.118)}}return b};
/** how far to lift one who would sink into the cushion: a skirt hangs lower than trousers */
const lift=L=>{let b=9;for(const[G]of L){const A=G.attributes.position;for(let k=0;k<A.count;k++)if(Math.abs(A.getX(k))<.12&&A.getZ(k)<.12)b=Math.min(b,A.getY(k))}return Math.max(0,.43-b)};
/** the same cloth in another colour: a full alpha says that a point belongs to the top; its shade stays */
function dye(G,c){const A=G.attributes.color,k=new THREE.Color(c),I=[],l=i=>.3*A.getX(i)+.59*A.getY(i)+.11*A.getZ(i);let m=0;for(let i=0;i<A.count;i++)if(A.getW(i)>.75){I.push(i);m=Math.max(m,l(i))}
  const C=new Float32Array(A.count*4);for(let i=0;i<A.count;i++)C.set([A.getX(i),A.getY(i),A.getZ(i),1],i*4);for(const i of I){const f=l(i)/m;C.set([k.r*f,k.g*f,k.b*f],i*4)}G.setAttribute('color',new THREE.BufferAttribute(C,4))}
/** who drives: person, x and z in the front car, the floor of the cab, height of the seat, colour of the uniform */
const DRIVER=[7,.42,13.635,1.10,.48,0x24365f],NAVY=0x1c2a4c,CROWN=.16;
/** sitting at the desk: one hand on the lever, the other flat on the desk */
function drive(r,high){const R=r.root,S=size(r),hip=high+.10,z=.02+S.thigh*.97;R.updateWorldMatrix(true,false);
  r.apply({hip:[0,hip,.02],pitch:.10,nod:-.06,look:-.10,foot:[1,-1].map(s=>({p:at(R,s*(S.wide+.03),Math.max(ANKLE+.12,hip-S.shin*.97),z+.05),pole:new V3(s*.08,1,.6)})),hand:[1,-1].map(s=>({p:at(R,s*.21,.775,.30),f:new V3(-s*.10,-.10,1),l:new V3(-s,0,0),pole:new V3(s*.8,-.7,-.3)}))})}
/** plain shapes in the colours of the people, to go into the same mesh */
const tint=(g,c,G)=>{g=g.index?g:mergeVertices(g);const k=new THREE.Color(c),n=g.attributes.position.count,C=new Float32Array(n*4);for(let i=0;i<n;i++)C.set([k.r,k.g,k.b,1],i*4);g.setAttribute('color',new THREE.BufferAttribute(C,4));for(const a of Object.keys(g.attributes))if(!G.attributes[a])g.deleteAttribute(a);return g};
const block=(w,h,d,x,y,z,rx=0)=>{const g=new THREE.BoxGeometry(w,h,d,6,6,6),A=g.attributes.position,N=g.attributes.normal,q=Math.min(w,h,d)*.35,v=new V3(),c=new V3(),b=new V3(w/2-q,h/2-q,d/2-q);
  for(let i=0;i<A.count;i++){v.fromBufferAttribute(A,i);c.copy(v).clamp(b.clone().negate(),b);v.sub(c).normalize();v.toArray(N.array,i*3);c.addScaledVector(v,q).toArray(A.array,i*3)}return g.rotateX(rx).translate(x,y,z)};
/** a uniform cap round the head whose middle is at y, z: band, crown, badge and a dark peak; the hair under it is pressed flat */
function cap(G,y,z){const A=G.attributes.position,line=y+.075;let w=0,top=0;for(let i=0;i<A.count;i++)if(Math.abs(A.getY(i)-line)<.02)w=Math.max(w,Math.abs(A.getX(i)));w=Math.min(w,.215)+.008;
  for(let i=0;i<A.count;i++)if(A.getY(i)>line){const x=A.getX(i),d=A.getZ(i)-z,h=(A.getY(i)-line),l=Math.hypot(x,d),m=(w-.02)*Math.sqrt(Math.max(.05,1-(Math.min(h,.09)/.12)**2));if(l>m){A.setX(i,x*m/l);A.setZ(i,z+d*m/l)}A.setY(i,line+Math.min(h,.09))}
  const L=(P,c)=>[new THREE.LatheGeometry(P.map(q=>new THREE.Vector2(...q)),32).rotateX(-.06).translate(0,line,z),c],peak=new THREE.SphereGeometry(1,24,12).scale(w*.86,.014,.12).rotateX(.30).translate(0,line+.004,z+w*.93);
  return[L([[w,-.012],[w+.006,.0],[w+.006,.05],[w,.056]],0x11182a),L([[w,.052],[w+.030,.085],[w+.034,.105],[w+.018,.128],[w*.6,.150],[0,.156]],NAVY),L([[w+.007,.016],[w+.009,.020],[w+.009,.028],[w+.007,.032]],0xe0b43c),[peak,0x0c0f16],[new THREE.SphereGeometry(1,12,8).scale(.022,.022,.010).translate(0,line+.082,z+w+.028),0xe0b43c]]}
const rest=()=>new Promise(r=>setTimeout(r,window.__manual?0:30));
/** brings them all: one at a time with a breath between, for the train is running meanwhile */
export async function folk({scene,car,cab,arrival,R,cam}){const M=await later('people'),all=[];M.traverse(o=>{o.name=o.name.replace(/^p\d+_/,'')});
  for(let i=0;i<10;i++){const g=M.getObjectByName('p'+i);g.userData.toy=true;all.push(g)}
  const riders=all.map(g=>{const r=new Rider(g);r.root.updateMatrixWorld(true);return r}),put=(L,to,x,y,z,yaw,cast,top)=>{const p=new THREE.Group();p.name='folk';p.position.set(x,y,z);p.rotation.y=yaw;const G=L.length>1?mergeGeometries(L.map(l=>l[0])):L[0][0];if(top!=null)dye(G,top);const q=new THREE.Mesh(G,L[0][1]);q.receiveShadow=true;q.castShadow=cast;p.add(q);to.add(p);return p};
  const crowd=new THREE.Group();crowd.name='crowd';for(const[i,x,z,back,look]of SEATED){const r=riders[i];r.pose('bench');seat(r,CUSHION,look);const L=freeze(r);put(L,crowd,x,1.12+lift(L),z+(back?1:-1)*(behind(L)-BACK),back?Math.PI:0,false);await rest()}
  const wheel=new THREE.Group();wheel.name='driver';{const[i,x,z,y,high,c]=DRIVER,r=riders[i];r.pose('bench');drive(r,high);const eye=r.b.head.getWorldPosition(new V3()),L=freeze(r),G=L.length>1?mergeGeometries(L.map(l=>l[0])):L[0][0];r.root.worldToLocal(eye);dye(G,c);
    const more=[...cap(G,eye.y+CROWN,eye.z+.01),[block(.46,.10,.44,0,high-.05,.02),0x2b3036],[block(.44,.62,.10,0,high+.33,-.24,-.10),0x2b3036],[block(.09,high-.12,.09,0,(high-.10)/2,0),0x4a5056],[block(.36,.04,.36,0,.04,0),0x4a5056]].map(([g,k])=>tint(g,k,G));
    const m=mergeGeometries([G,...more]),q=new THREE.Mesh(m,L[0][1]);q.receiveShadow=true;wheel.add(q);wheel.position.set(x,y,z);await rest()}
  const out=[];for(const[i,x,z,yaw,sit,top]of OUT){const r=riders[i];r.pose(sit?'bench':'stand');sit?seat(r,.448,.2):stand(r,i%2?.3:-.2);const p=put(freeze(r),scene,x,height(x,z)+.03,z,yaw,true,top);p.updateMatrixWorld(true);p.children.forEach(o=>{o.geometry.computeBoundingSphere();o.userData.at=o.geometry.boundingSphere.clone().applyMatrix4(o.matrixWorld);o.userData.range=130;cull.push(o)});out.push(p);await rest()}
  const go=WALKERS.map(([i,pace,side])=>{const r=riders[i];r.pose('stand');stand(r);r.root.visible=false;return{r,root:r.root,pace,side}});
  for(const o of[crowd,wheel,...go.map(w=>w.root)]){const v=o.visible;o.visible=true;await R.compileAsync?.(o,cam,scene).catch(()=>{});o.visible=v}
  car.add(crowd);cab.add(wheel);arrival.others=go;return{crowd,wheel,out,go,riders}}
