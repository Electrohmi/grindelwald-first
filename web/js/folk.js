// The others who travel: ten people of different sex, age, build and dress (models/people, tools/people.py) on the seats of the train, getting off at the end of the line and out on the square.
import * as THREE from 'three';
import {V3,height,env} from './world.js';
import {Rider,ANKLE,later,shiny} from './models.js';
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
/** how far back the body reaches between hip and shoulder: that is where the seat has to hold it */
const behind=L=>{let b=9;for(const[G]of L){const A=G.attributes.position;for(let k=0;k<A.count;k++){const y=A.getY(k);if(y>.6&&y<.85)b=Math.min(b,A.getZ(k))}}return b};
/** the same cloth in another colour: the picture's alpha says where the top is */
function dye(M,c){const m=M.clone(),k=new THREE.Color(c);env(m,{key:'folk'+c,snow:'0.',fc:`{float l=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${[k.r,k.g,k.b].map(v=>v.toFixed(4)).join()})*clamp(l*${(1/Math.max(.02,M.userData.mean??.2)).toFixed(3)},0.,1.6),step(.8,diffuseColor.a));}`});m.envMap=M.envMap;shiny.push(m);return m}
/** reads the brightness of the top from the picture, so that another colour comes out as named */
function mean(M){const c=document.createElement('canvas');c.width=96;c.height=64;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(M.map.image,0,0,96,64);const d=g.getImageData(0,0,96,64).data,f=v=>Math.pow(v/255,2.2);let s=0,n=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>230){s+=.3*f(d[i])+.59*f(d[i+1])+.11*f(d[i+2]);n++}M.userData.mean=n?s/n:.2}
const rest=()=>new Promise(r=>setTimeout(r,window.__manual?0:30));
/** brings them all: one at a time with a breath between, for the train is running meanwhile */
export async function folk({scene,car,arrival,R,cam}){const M=await later('people'),all=[];M.traverse(o=>{o.name=o.name.replace(/^p\d+_/,'')});
  for(let i=0;i<10;i++){const g=M.getObjectByName('p'+i);g.traverse(o=>{if(o.isMesh){R.initTexture(o.material.map);if(o.material.name==='folk'&&o.material.userData.mean==null)mean(o.material)}});all.push(g);await rest()}
  const riders=all.map(g=>{const r=new Rider(g);r.root.updateMatrixWorld(true);return r}),put=(L,to,x,y,z,yaw,cast,top)=>{const p=new THREE.Group();p.name='folk';p.position.set(x,y,z);p.rotation.y=yaw;for(const[G,m]of L){const q=new THREE.Mesh(G,top!=null&&m.name==='folk'?dye(m,top):m);q.receiveShadow=true;q.castShadow=cast;p.add(q)}to.add(p);return p};
  const crowd=new THREE.Group();crowd.name='crowd';for(const[i,x,z,back,look]of SEATED){const r=riders[i];r.pose('bench');seat(r,CUSHION,look);const L=freeze(r);put(L,crowd,x,1.12,z+(back?1:-1)*(behind(L)-BACK),back?Math.PI:0,false);await rest()}
  const out=[];for(const[i,x,z,yaw,sit,top]of OUT){const r=riders[i];r.pose(sit?'bench':'stand');sit?seat(r,.448,.2):stand(r,i%2?.3:-.2);const p=put(freeze(r),scene,x,height(x,z)+.03,z,yaw,true,top);p.updateMatrixWorld(true);p.children.forEach(o=>{o.geometry.computeBoundingSphere();o.userData.at=o.geometry.boundingSphere.clone().applyMatrix4(o.matrixWorld);o.userData.range=130;cull.push(o)});out.push(p);await rest()}
  const go=WALKERS.map(([i,pace,side])=>{const r=riders[i];r.pose('stand');stand(r);r.root.visible=false;return{r,root:r.root,pace,side}});
  for(const o of[crowd,...go.map(w=>w.root)]){const v=o.visible;o.visible=true;await R.compileAsync?.(o,cam,scene).catch(()=>{});o.visible=v}
  car.add(crowd);arrival.others=go;return{crowd,out,go,riders}}
