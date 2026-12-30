// Blender-made models (GLB) and the rider: a skinned human whose hands and feet are pinned to the machine by inverse kinematics.
import * as THREE from 'three';
import {GLTFLoader} from '../lib/loaders/GLTFLoader.js';
import {V3,env} from './world.js';
import {ROOF} from './roof.js';
export const MODELS={};export const shiny=[];let old;
const FILES=['hiker','cart','bike','cabin','pylon','station','flyer','glider','summit','glide_station','terminal'];
export async function loadModels(prog){const L=new GLTFLoader().register(p=>{p.textureLoader=new THREE.TextureLoader(p.options.manager);return{name:'plain-images'}}); // no fetch of blob: addresses
  const trees=fetch('models/tree.json').then(r=>{if(!r.ok)throw new Error('tree');return r.json()}).then(j=>{for(const k in j)MODELS['tree_'+k]=spruce(j[k])});
  await Promise.all(FILES.map(f=>one(L,f,prog)))}
/** a model that is not needed from the start */
const late={};export const later=f=>late[f]??=one(new GLTFLoader().register(p=>{p.textureLoader=new THREE.TextureLoader(p.options.manager);return{name:'plain-images'}}),f).catch(e=>{delete late[f];throw e});
async function one(L,f,prog){const r=await fetch(`models/${f}.json`);if(!r.ok)throw new Error(f);const t=atob((await r.json()).glb),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);const b=u.buffer;prog&&prog({bytes:b.byteLength});const g=await L.parseAsync(b,'');const seen=new Map();
    g.scene.traverse(o=>{if(!o.isMesh)return;o.castShadow=o.receiveShadow=true;if(!seen.has(o.material))seen.set(o.material,dress(o.material,f));o.material=seen.get(o.material);if(o.material.transparent)o.castShadow=false});g.scene.updateMatrixWorld(true);return MODELS[f]=g.scene}
/** the painted outside of the train: dust thrown up from the track, streaks the rain leaves, soot on the roof. uCar: from the stored grid of points to metres (train.js) */
export const uCar={value:new THREE.Vector4(0,0,0,1)};const PAINT={key:'train',snow:'0.',uniforms:{uCar},vp:'uniform vec4 uCar;varying vec3 vT;',vb:'vT=position*uCar.w+uCar.xyz;',fp:'varying vec3 vT;',
  fc:`{float y=vT.y,l=vT.z+vT.x*.4,n=texture2D(uNoise,vec2(l/2.3,y/1.1)).r,st=texture2D(uNoise,vec2(l/.83,y/5.1)).g,roof=smoothstep(3.16,3.30,y);
   float low=smoothstep(1.25,.30,y)*(.25+.75*n);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.092,.070),low*.62);
   diffuseColor.rgb*=1.-(1.-roof)*.13*smoothstep(.45,.75,st)*smoothstep(.6,2.2,y);
   float w=texture2D(uNoise,vec2(vT.z/.42,vT.x/3.7)).b,m=texture2D(uNoise,vT.zx/3.3).g;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.068,.062),roof*(.10+.42*m*smoothstep(.35,.7,w)));}`};
/** the lining of the gondola: from up there a point of the shadow map is as wide as a hand, so the sun drew steps and a grid on it. It gets the light of the windows only: even, and without the green of the meadows below */
const LINER={key:'liner',snow:'0.',sh:'vec2(0.,terrainShade(vW).g)',fe:'{vec3 a=max(diffuseColor.rgb,vec3(.02));vec3 l=outgoingLight/a;outgoingLight=a*mix(l,vec3(dot(l,vec3(.3,.59,.11)))*vec3(1.,1.01,1.03),.75)*1.25;}'};
const DRY=/^(hiker|cart|bike|cabin|flyer|glider|train|people)$/;function dress(m,f){if(old)m.envMap=old.texture;if(m.name==='seat')m.color.set(0xcdb981); // the carts at First have cream seats
  if(m.name==='hair'||m.name==='brow'){m.alphaTest=m.name==='brow'?.12:.45;m.transparent=false;m.side=THREE.DoubleSide;m.depthWrite=true}if(m.name==='glass'){m.transparent=true;m.depthWrite=false;m.side=THREE.DoubleSide;m.envMapIntensity=1.5}else m.envMapIntensity=m.metalness>.4?.95:.38;
  if(f==='cabin'&&m.name==='white')m.side=THREE.FrontSide;if(m.name.startsWith('tint')){m.envMapIntensity=1.2;m.side=THREE.FrontSide;m.transparent=true;m.depthWrite=false}if(f==='train'&&(m.name==='lamp'||m.name==='led'||m.name==='screen')){m.emissive.copy(m.color);m.emissiveIntensity=m.name==='led'?1.4:.7}if(f==='train'&&(m.name==='lining'||m.name==='ceiling')){m.emissive.copy(m.color);m.emissiveIntensity=.10}
  if(m.name==='skin'||m.name==='suit'||m.name==='glove'||m.name==='folk'||m.name.startsWith('pack'))m.envMapIntensity=.25;shiny.push(m);if(/^(turf|roofgravel|slate|sheet|pavers)$/.test(m.name))m.shadowSide=THREE.BackSide; // a roof drawn into the shadow map from above shades itself in stripes
  if(f==='train'&&/^(blue|yellow|grey|roofbox|door|white|under|steel|vent|seam)$/.test(m.name)){m.shadowSide=THREE.BackSide;if(m.metalness<.4)m.envMapIntensity=/^(blue|yellow|door|white)$/.test(m.name)?.75:.45;return env(m,PAINT)}
  if(f==='cabin'&&m.name==='liner')return env(m,LINER);
  return env(m,m.name==='turf'||m.name==='roofgravel'?ROOF:DRY.test(f)?{key:'glb',snow:'0.'}:{key:'glb'})}
/** reflections: a small blurred copy of the current sky, refreshed when the sun moves */
let pm;export function reflect(R,sky){pm??=new THREE.PMREMGenerator(R);const s=new THREE.Scene(),t=R.toneMapping;R.toneMapping=THREE.NoToneMapping;const m=new THREE.Mesh(sky.mesh.geometry,sky.mesh.material);m.frustumCulled=false;s.add(m);const g=new THREE.Mesh(new THREE.CircleGeometry(600,24).rotateX(-Math.PI/2).translate(0,-30,0),new THREE.MeshBasicMaterial({color:0x46553a}));s.add(g);
  const rt=pm.fromScene(s,0,.5,2000);R.toneMapping=t;for(const x of shiny)x.envMap=rt.texture;old?.dispose();old=rt}
/** [geometry,material] pairs of a named node with transforms baked in, ready for instancing */
/** branchlets written by tools/tree.py, four points each: position 3x16, normal 3x8, uv 2x16, shade 8. aC: the middle of the branchlet and its rank, 0 the last to go */
function spruce(d){const raw=q=>{const t=atob(q),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);return u.buffer},b=raw(d.v),n=d.n,P=new Uint16Array(b,0,n*3),N=new Int8Array(b,n*6,n*3),B=new DataView(b),p=new Float32Array(n*3),q=new Float32Array(n*3),u=new Float32Array(n*2),c=new Float32Array(n*3);
  for(let i=0;i<n*3;i++){p[i]=P[i]/65535*d.e+d.lo[i%3];q[i]=N[i]/127;c[i]=B.getUint8(n*13+(i/3|0))/255*1.1}for(let i=0;i<n*2;i++)u[i]=B.getUint16(n*9+i*2,true)/65535;
  const g=new THREE.BufferGeometry();for(const[k,a,s]of[['position',p,3],['normal',q,3],['uv',u,2],['color',c,3]])g.setAttribute(k,new THREE.BufferAttribute(a,s));const C=new Float32Array(n*4),I=new Uint16Array(n/4*6);for(let k=0;k<n;k+=4){for(let a=0;a<3;a++){const m=(p[k*3+a]+p[k*3+3+a]+p[k*3+6+a]+p[k*3+9+a])/4;for(let v=0;v<4;v++)C[(k+v)*4+a]=m}for(let v=0;v<4;v++)C[(k+v)*4+3]=k/n;I.set([k,k+1,k+2,k,k+2,k+3],k/4*6)}
  g.setAttribute('aC',new THREE.BufferAttribute(C,4));g.setIndex(new THREE.BufferAttribute(I,1));return g}
export function parts(file,name){const o=MODELS[file].getObjectByName(name),out=[],inv=new THREE.Matrix4().copy(o.matrixWorld).invert();o.traverse(m=>{if(m.isMesh){const g=m.geometry.clone();g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,m.matrixWorld));out.push([g,m.material])}});return out}
const node=(r,n)=>{const o=r.getObjectByName(n);if(!o)throw new Error('missing '+n);return o};
class Machine{constructor(f){this.root=new THREE.Group();this.body=new THREE.Group();this.root.add(this.body);this.m=MODELS[f];this.body.add(this.m)}
  steerAxis(){this.fork=node(this.m,'fork');this.axis=node(this.m,'axis').position.clone().normalize();this.q0=this.fork.quaternion.clone();this.grip=['grip_l','grip_r'].map(n=>node(this.m,n))}
  turn(a){this.fork.quaternion.setFromAxisAngle(this.axis,a).multiply(this.q0)}}
export class Cart extends Machine{constructor(){super('cart');this.thick=.0195;this.steerAxis();this.w=[['wheel_l',.255],['wheel_r',.255],['wheel_f',.195]].map(([n,r])=>[node(this.m,n),r]);this.peg=['peg_l','peg_r'].map(n=>node(this.m,n))}
  set(d,st){for(const[w,r]of this.w)w.rotateX(d/r);this.turn(st)}}
export class Bike extends Machine{constructor(){super('bike');this.thick=.0165;this.steerAxis();this.w=[['wheel_f',.335],['wheel_r',.30]].map(([n,r])=>[node(this.m,n),r]);this.deck=['deck_f','deck_r'].map(n=>node(this.m,n))}
  set(d,st){for(const[w,r]of this.w)w.rotateX(d/r);this.turn(st)}}
/** the First Glider: an eagle on a rope with four riders lying in slings; three fellow riders are frozen copies of the hiker */
export class Eagle extends Machine{constructor(){super('glider');this.w=['wing_l','wing_r'].map(n=>node(this.m,n));this.slot=[0,1,2,3].map(i=>node(this.m,'slot'+i).position.clone())}
  flap(a){this.w[0].rotation.z=a;this.w[1].rotation.z=-a}
  crew(rider,pose,seat){if(this.done)return;this.done=1;const tone={suit:['rgb','bgr','grb','gbr']};[0,2,3].forEach((i,n)=>{pose(i);rider.root.updateMatrixWorld(true);this.root.updateWorldMatrix(true,true);const inv=new THREE.Matrix4().copy(this.body.matrixWorld).invert();
      rider.root.traverse(o=>{if(!o.isMesh||!o.visible)return;for(let q=o;q&&q!==rider.root;q=q.parent)if(!q.visible)return;const g=o.geometry.clone(),A=g.attributes.position,P=new Float32Array(A.count*3),v=new V3(),m=new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld);
        if(o.isSkinnedMesh)o.skeleton.update();for(let k=0;k<A.count;k++){v.fromBufferAttribute(A,k);if(o.isSkinnedMesh)o.applyBoneTransform(k,v);v.applyMatrix4(m);P[k*3]=v.x;P[k*3+1]=v.y;P[k*3+2]=v.z}
        g.deleteAttribute("normal");g.setAttribute('position',new THREE.BufferAttribute(P,3));g.deleteAttribute('skinIndex');g.deleteAttribute('skinWeight');g.deleteAttribute('tangent');g.morphAttributes={};g.boundingBox=g.boundingSphere=null;g.computeVertexNormals();let mt=o.material;if(mt.name==='suit'){mt=mt.clone();const s=tone.suit[n+1];env(mt,{key:'suit'+s,fc:`diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.${s}*1.25+.01,step(.03,diffuseColor.r-diffuseColor.b));`});shiny.push(mt);mt.envMap=o.material.envMap}
        const q=new THREE.Mesh(g,mt);q.castShadow=q.receiveShadow=true;this.body.add(q)})})}}
export class Harness extends Machine{constructor(){super('flyer')}}
const X=new V3(1,0,0),Y=new V3(0,1,0),Z=new V3(0,0,1),a=new V3(),b=new V3(),c=new V3(),d1=new V3(),d2=new V3(),n=new V3(),t=new V3(),q=new THREE.Quaternion(),q2=new THREE.Quaternion(),q3=new THREE.Quaternion(),M4=new THREE.Matrix4();
const basis=(f,l)=>{const z=f.clone().normalize(),y=new V3().crossVectors(z,l).normalize(),x=new V3().crossVectors(y,z);return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z))};
const q4=new THREE.Quaternion(),q5=new THREE.Quaternion(),v0=new V3(),v1=new V3(),v2=new V3(),c0=new V3();
/** orientation whose x axis is l and whose y axis is as close to u as possible */
const basis2=(l,u)=>{const x=l.clone().normalize(),z=new V3().crossVectors(x,u).normalize(),y=new V3().crossVectors(z,x);return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z))};
/** the captured cycle with left and right evened out: the walker limped a little, and one foot of the runner floated */
function even(G){const o={n:G.n},H=G.n/2;for(const w of['walk','run']){const A=G[w],B=o[w]={...A},mix=(a,b,s,unit)=>a.map((v,i)=>{const u=b[(i+H)%G.n],r=v.map((c,j)=>(c+u[j]*s[j])/2),l=unit?Math.hypot(...r):1;return r.map(c=>c/l)});
  for(const k of['ank_','toe_','ua_','fa_'])for(const[p,q]of['lr','rl'])B[k+p]=mix(A[k+p],A[k+q],[-1,1,1],k!=='ank_');
  B.hip=mix(A.hip,A.hip,[-1,1,1]);for(const k of['pu','cu'])B[k]=mix(A[k],A[k],[-1,1,1],1);for(const k of['pl','cl'])B[k]=mix(A[k],A[k],[1,-1,-1],1);
  const f=Math.min(...B.ank_l.map(v=>v[1]),...B.ank_r.map(v=>v[1]));for(const k of['hip','ank_l','ank_r'])B[k]=B[k].map(v=>[v[0],v[1]-f,v[2]])}return o}
/** a second shape for an eye: pressed together to a dark line that sags a little; the light in it goes behind the skin */
function lid(o,out){const A=o.geometry.attributes.position,n=A.count,D=new Float32Array(n*3),v=new V3(),P=Array.from({length:n},(_,i)=>new V3().fromBufferAttribute(A,i)),mid=(Math.min(...P.map(p=>p.x))+Math.max(...P.map(p=>p.x)))/2,spark=o.material.name==='glint';
  for(const s of[1,-1]){const I=P.map((p,i)=>i).filter(i=>(P[i].x-mid)*s>0),lo=new V3(1e9,1e9,1e9),hi=lo.clone().negate();for(const i of I){lo.min(P[i]);hi.max(P[i])}const c=lo.clone().add(hi).multiplyScalar(.5),r=hi.clone().sub(c);
    for(const i of I){const p=P[i],u=(p.x-c.x)/r.x;if(spark)v.set(c.x,c.y-r.y*3,lo.z-r.y*6);else v.set(c.x+(p.x-c.x)*1.06,c.y-r.y*.42+u*u*r.y*.24+(p.y-c.y)*.10,p.z);v.sub(p).toArray(D,i*3)}}
  o.geometry.morphAttributes.position=[new THREE.BufferAttribute(D,3)];o.geometry.morphTargetsRelative=true;o.updateMorphTargets();out.push(o)}
export class Rider{
  constructor(model=MODELS.hiker){this.root=new THREE.Group();this.in=new THREE.Group();this.root.add(this.in);this.in.add(model);this.root.updateMatrixWorld(true);this.b={};this.rest={};const g=model;g.traverse(o=>{if(o.isBone)this.b[o.name]=o;if(o.isSkinnedMesh)o.frustumCulled=false});
    for(const n of['helmet','cap','hair','pack','straps'])this[n]=g.getObjectByName(n)??new THREE.Object3D(); // the other travellers (folk.js) have neither helmet nor cap
    g.traverse(o=>{if(o.isMesh&&o.material.name==='glove')this.glove=o;if(o.isMesh&&o.material.name==='skin')this.skin=o.material});this.gloveM=this.glove?.material;
    for(const[k,o]of Object.entries(this.b))this.rest[k]={q:o.quaternion.clone(),p:o.getWorldPosition(new V3()),w:o.getWorldQuaternion(new THREE.Quaternion()),pw:o.parent.getWorldQuaternion(new THREE.Quaternion())};
    const R=this.rest;this.hip=R.pelvis.p.clone();this.side=['l','r'].map((s,i)=>{const p=k=>R[k+'_'+s].p,f=p('middle_01').clone().sub(p('hand')),l=p('index_01').clone().sub(p('pinky_01'));return{s:i?-1:1,k:s,hand0:basis(f,l),shoulder:p('upperarm').clone()}});
    // curl the fingers round a bar: turn every joint about the knuckle line
    this.curl={};this.close={};this.loose={};for(const S of this.side){const p=k=>R[k+'_'+S.k].p,kn=p('index_01').clone().sub(p('pinky_01')).normalize();const fw=p('middle_01').clone().sub(p('hand')).normalize(),th=p('thumb_03').clone().sub(p('hand')),palm=th.clone().addScaledVector(fw,-th.dot(fw)).addScaledVector(kn,-th.dot(kn)),sg=(ax,v)=>Math.sign(new V3().crossVectors(ax,v).dot(palm))||1; // the thumb shows which side the palm is on
      const e=sg(kn,fw),pn=palm.clone().normalize();S.kn=kn.clone();S.fw=fw.clone().addScaledVector(kn,-fw.dot(kn)).normalize();S.pn=new V3().crossVectors(S.kn,S.fw);if(S.pn.dot(palm)<0)S.pn.negate();S.knuckle=p('middle_01').distanceTo(p('hand'));const flat=v=>v.addScaledVector(pn,-v.dot(pn)).normalize(),md=flat(p('middle_02').clone().sub(p('middle_01')));
      for(const[f,k,z]of[['index',.95,.30],['middle',1,.38],['ring',.9,.46],['pinky',.85,.54]]){const d=flat(p(f+'_02').clone().sub(p(f+'_01'))),an=Math.atan2(new V3().crossVectors(d,md).dot(pn),d.dot(md));this.close[f+'_01_'+S.k]=[pn.clone(),an*k];for(let i=1;i<4;i++)this.loose[`${f}_0${i}_${S.k}`]=[kn.clone(),e*z*[.75,1.1,.7][i-1]]}
      this.loose['thumb_01_'+S.k]=[fw.clone(),sg(fw,th)*.38];if(this.cap.parent||model.userData.toy){const ax=fw.clone().multiplyScalar(sg(fw,th)*.38).addScaledVector(pn,-.42*Math.sign(new V3().crossVectors(pn,fw).dot(kn)));this.loose['thumb_01_'+S.k]=[ax.clone().normalize(),ax.length()]} // a toy's thumb stands off in the rest pose: back to the handthis.loose['thumb_02_'+S.k]=[kn.clone(),e*.22];this.loose['thumb_03_'+S.k]=[kn.clone(),e*.18];
      for(const f of['index','middle','ring','pinky'])for(let i=1;i<4;i++)this.curl[`${f}_0${i}_${S.k}`]=[kn.clone(),e*[1.05,1.15,.7][i-1]];this.curl['thumb_01_'+S.k]=[fw.clone(),sg(fw,th)*.45];this.curl['thumb_02_'+S.k]=[kn.clone(),e*.3]}
    const d=(a,b)=>R[a].p.distanceTo(R[b].p);this.build={leg:d('thigh_l','calf_l')+d('calf_l','foot_l'),arm:d('upperarm_l','lowerarm_l')+d('lowerarm_l','hand_l')};this.o={};this.lids=[];g.traverse(o=>{if(o.isMesh&&(o.material.name==='eye'||o.material.name==='glint'))lid(o,this.lids)});this.wait=2;this.shut=0;this.pose('stand')}
  /** the eyes shut for a moment now and then, at times twice in a row */
  blink(dt){if(!this.lids.length)return;this.wait-=dt;if(this.wait<0){this.shut=1e-6;this.wait=Math.random()<.18?.30:1.6+Math.random()*Math.random()*6.5}
    if(this.shut){this.shut+=dt;const t=this.shut,k=t<.06?t/.06:t<.11?1:Math.max(0,1-(t-.11)/.10);if(t>.21)this.shut=0;for(const o of this.lids)o.morphTargetInfluences[0]=k*k*(3-2*k)}}
  /** the head turns, over whatever the body is doing: to the left if a is positive; it leans into the bend a little */
  face(a){if(Math.abs(a)<.001)return;this.bend('neck_01',Y,a*.35);this.bend('head',Y,a*.65);this.bend('head',Z,-a*.10)}
  /** arms alone, over whatever the body is doing */
  reach(H){this.side.forEach((S,i)=>this.hand(S,H[i]))}
  /** from the wrist to the middle of a rope or bar of radius r that lies in the palm; rest pose */
  tunnel(S,r=.01){return S.fw.clone().multiplyScalar(S.knuckle*.78).addScaledVector(S.pn,S.knuckle*.285+r)}
  /** lay the fingers round a bar of radius r in the palm, joint by joint, so that none goes through it. t: the slant of the bar in the hand, k: 0 open .. 1 closed */
  wrap(S,r,t,k){const R=this.rest,K=S.knuckle,w=R['hand_'+S.k],cn=K*.285+r,tan=Math.tan(t),D=v0,E=v1,C=q4,Cp=q5;
    for(const f of['index','middle','ring','pinky','thumb']){const th=f==='thumb',J=[1,2,3].map(i=>R[`${f}_0${i}_${S.k}`]),at=v=>{D.copy(v).sub(w.p);return[D.dot(S.fw),D.dot(S.pn),D.dot(S.kn)]};let[x,y,z]=at(J[0].p);const far=r+K*(th?.265:.215)+.0015,cf=K*.78+z*tan;let a0=th?Math.PI/2:0;Cp.identity();
      for(let i=0;i<3;i++){const d=c0.copy(i<2?J[i+1].p:J[2].p).sub(i<2?J[i].p:J[1].p),L=d.length()*(i<2?1:.85);d.normalize();const u=cf-x,v=cn-y,m=Math.hypot(u,v),q=Math.max(-1,Math.min(1,(m*m+L*L-far*far)/(2*m*L))); // the next joint lies just off the bar: fingers go round it one way, the thumb the other
        let a=Math.atan2(v,u)+(th?1:-1)*Math.acos(q);a=th?Math.max(a0-1.2,Math.min(a0,a)):Math.max(a0,Math.min(a0+1.75,a));a0=a;
        E.copy(S.fw).multiplyScalar(Math.cos(a)).addScaledVector(S.pn,Math.sin(a));if(th&&!i)E.addScaledVector(S.kn,.30).normalize();x+=Math.cos(a)*L;y+=Math.sin(a)*L;
        d.applyQuaternion(Cp);C.setFromUnitVectors(d,E).multiply(Cp);const o=this.b[`${f}_0${i+1}_${S.k}`];q2.copy(Cp).multiply(i?J[i-1].w:w.w).invert().multiply(C).multiply(J[i].w);o.quaternion.slerp(q2,k);Cp.copy(C)}}}
  /** where the middle of the closed fist is now, in the world */
  fist(i,r){const S=this.side[i],H=this.b['hand_'+S.k],w=H.getWorldQuaternion(new THREE.Quaternion()).multiply(this.rest['hand_'+S.k].w.clone().invert());return this.tunnel(S,r).applyQuaternion(w).add(H.getWorldPosition(v0))}
  /** one arm. h: {p: where the wrist goes, f,l: along the fingers and towards the thumb, in the frame of the rider}
   *  or {g: a point on a rope or bar, ax: its direction towards the thumb, both in the world, r: its radius, slant: how far it may lie aslant in the hand}: the fist closes round it and the wrist bends as far as that takes; free 0..1 lets go of it, over to p,f,l */
  hand(S,h){const k='_'+S.k,H=this.b['hand'+k],L=this.b['lowerarm'+k],w0=this.rest['hand'+k].w,rq=this.rq,pole=(h.pole?h.pole.clone():new V3(S.s*.55,-.75,-.45)).applyQuaternion(rq),h0=S.hand0.clone().invert(),free=h.g?h.free||0:1;
    const own=h.f?rq.clone().multiply(basis(h.f,h.l)).multiply(h0):null;let Q=own,t=0;const p=new V3(),m=h.slant??.36;if(free>=1)p.copy(h.p);
    else{const ax=h.ax.clone().normalize(),f=new V3(),l=new V3(),c=this.tunnel(S,h.r);p.copy(h.g);
      for(let n=0;n<4;n++){this.limb('upperarm'+k,'lowerarm'+k,'hand'+k,p,pole);f.copy(H.getWorldPosition(v0)).sub(L.getWorldPosition(v1)).normalize();const along=f.dot(ax);f.addScaledVector(ax,-along).normalize();
        t=Math.max(-m,Math.min(m,Math.asin(Math.max(-1,Math.min(1,along)))*.45));l.copy(ax).multiplyScalar(Math.cos(t)).addScaledVector(f,-Math.sin(t));f.multiplyScalar(Math.cos(t)).addScaledVector(ax,Math.sin(t)); // a rope may lie a little aslant in the fist, that spares the wrist
        Q=basis(f,l).multiply(h0);p.copy(h.g).sub(v2.copy(c).applyQuaternion(Q))}
      if(free>0){p.lerp(h.p,free);Q.slerp(own,free)}this.wrap(S,h.r,t,1-free)}
    this.limb('upperarm'+k,'lowerarm'+k,'hand'+k,p,pole);if(Q)this.orient(H,Q.multiply(w0))}
  gear(h){this.helmet.visible=h;this.cap.visible=!h;if(this.glove)this.glove.material=h?this.gloveM:this.skin}
  pose(n){this.kind=n;this.pack.visible=n==='stand'||n==='bike';this.straps.visible=this.pack.visible||n==='para'}
  /** turn a bone about an axis given in the rest pose of the body; carries its parents' motion */
  bend(k,ax,an){const r=this.rest[k];q.setFromAxisAngle(ax,an);q2.copy(r.pw).invert();this.b[k].quaternion.premultiply(q3.copy(q2).multiply(q).multiply(r.pw))}
  /** two-bone IK in world space */
  limb(u,l,e,target,pole){const U=this.b[u],L=this.b[l],E=this.b[e];U.getWorldPosition(a);L.getWorldPosition(b);E.getWorldPosition(c);const la=a.distanceTo(b),lb=b.distanceTo(c);d1.copy(target).sub(a);const D=Math.min(d1.length(),(la+lb)*.9985);d1.normalize();const x=(la*la-lb*lb+D*D)/(2*D),h=Math.sqrt(Math.max(0,la*la-x*x));
    n.copy(pole).addScaledVector(d1,-pole.dot(d1)).normalize();t.copy(a).addScaledVector(d1,x).addScaledVector(n,h);this.aim(U,b.sub(a),d2.copy(t).sub(a));U.updateWorldMatrix(false,true);L.getWorldPosition(b);E.getWorldPosition(c);this.aim(L,c.sub(b),d2.copy(a).addScaledVector(d1,D).sub(b));L.updateWorldMatrix(false,true)}
  /** motion-capture gait: t = place in the cycle 0..1, u = walk 0 .. run 1, k = standing 0 .. moving 1 (over the pose already set) */
  gait(G,t,u,k,slope=0){G=this.cycle??=even(G);const R=this.rest,B=this.b,rq=this.rq,N=G.n,f=t*N,i0=Math.floor(f)%N,i1=(i0+1)%N,m=f-Math.floor(f),g=(n,o)=>{const A=G.walk[n],C=G.run[n];o.set(0,0,0);const w=(1-u);for(let j=0;j<3;j++)o.setComponent(j,(A[i0][j]*(1-m)+A[i1][j]*m)*w+(C[i0][j]*(1-m)+C[i1][j]*m)*u);return o};
    if(!this.gr){const p=n=>R[n].p,L=p('thigh_l').distanceTo(p('calf_l'))+p('calf_l').distanceTo(p('foot_l'));this.gr={L,mid:p('thigh_l').clone().add(p('thigh_r')).multiplyScalar(.5),c0:basis2(p('upperarm_l').clone().sub(p('upperarm_r')),p('neck_01').clone().sub(p('spine_01'))),lean:['walk','run'].map(n=>G[n].pu.reduce((s,v)=>s+v[2],0)/N),flat:['walk','run'].map(n=>{const a=['l','r'].flatMap(s=>G[n]['toe_'+s].filter((v,i)=>G[n]['ank_'+s][i][1]<.03).map(v=>v[1])).sort((a,b)=>a-b);return Math.asin(a[a.length>>1])})}}
    const gr=this.gr,L=gr.L;if(k<1){this.save??={};for(const n in B)(this.save[n]??=new THREE.Quaternion()).copy(B[n].quaternion);this.sp=(this.sp??new V3()).copy(this.in.position)}
    for(const n in B)if(!/^(index|middle|ring|pinky|thumb)/.test(n))B[n].quaternion.copy(R[n].q);
    g('hip',v0);this.in.position.set(v0.x*L*.8-gr.mid.x,v0.y*L+.006*(1-u)-.3*Math.min(.5,Math.abs(slope))-gr.mid.y+ANKLE,v0.z*L*.6-gr.mid.z);this.root.updateWorldMatrix(true,true);
    const turn=(n,Q)=>{this.orient(B[n],q4.copy(rq).multiply(Q).multiply(R[n].w))};
    g('pl',v0);g('pu',v1);v1.z-=gr.lean[0]*(1-u)+gr.lean[1]*u-.05*u;const qp=basis2(v0,v1),qc=basis2(g('cl',v0),g('cu',v1)).multiply(gr.c0.clone().invert());
    turn('pelvis',qp);['spine_01','spine_02','spine_03'].forEach((n,i)=>turn(n,qp.clone().slerp(qc,(i+1)/3)));const lk=qc.clone().slerp(q3.identity().clone(),.8);turn('neck_01',qc.clone().slerp(lk,.55));turn('head',lk);
    for(const S of this.side){const s=S.k,x=S.s;
      g('ank_'+s,v0);const hz=v0.z*L;const p=v2.set(v0.x*L*.72+x*.018,v0.y*L+ANKLE+slope*hz,hz);this.root.localToWorld(p);
      // the knee is a hinge: it bends over the toes. (The capture gives no direction for it while the leg is straight, and there it used to swing out sideways.) A leg almost at full stretch eases into it instead of snapping
      v1.set(x*.08,0,1);B['thigh_'+s].getWorldPosition(a);c.copy(p).sub(a);const D=c.length(),e=L*.012,D0=L-e;if(D>D0)p.copy(a).addScaledVector(c,(D0+e*(1-Math.exp((D0-D)/e)))/D);this.limb('thigh_'+s,'calf_'+s,'foot_'+s,p,v1.applyQuaternion(rq));
      g('toe_'+s,v1);const pit=-(Math.asin(Math.max(-1,Math.min(1,v1.y/v1.length())))-(gr.flat[0]*(1-u)+gr.flat[1]*u))-Math.atan(slope);q.setFromAxisAngle(X,pit);this.orient(B['foot_'+s],q4.copy(rq).multiply(q5.setFromAxisAngle(Y,x*.06)).multiply(q).multiply(R['foot_'+s].w));
      const low=Math.max(0,1-v0.y/.24);if(B['ball_'+s]&&pit>0)this.bend('ball_'+s,X,-Math.min(.85,pit)*low);
      for(const[n,c,e]of[['upperarm','lowerarm','ua_'],['lowerarm','hand','fa_']]){g(e+s,v1);v1.x+=x*(n==='upperarm'?.13-.02*u:.03);if(n==='lowerarm')v1.x-=x*.10*u;const U_=B[n+'_'+s];U_.getWorldPosition(a);B[c+'_'+s].getWorldPosition(b);this.aim(U_,b.sub(a),c0.copy(v1).applyQuaternion(rq));U_.updateWorldMatrix(false,true)}}
    if(k<1){for(const n in B)B[n].quaternion.slerpQuaternions(this.save[n],q4.copy(B[n].quaternion),k);this.in.position.lerpVectors(this.sp,v0.copy(this.in.position),k)}}
  aim(o,from,to){q.setFromUnitVectors(from.normalize(),to.normalize());o.parent.getWorldQuaternion(q2);q3.copy(q2).invert().multiply(q).multiply(q2);o.quaternion.premultiply(q3)}
  orient(o,w){o.parent.getWorldQuaternion(q2);o.quaternion.copy(q2.invert().multiply(w));o.updateWorldMatrix(false,true)}
  /** the machines are made for a grown-up: the body moves, by as little as it can, until every foot and hand reaches the place meant for it */
  fit(o){const p=k=>this.rest[k].p,r=this.build,h=v0.set(...o.hip),lean=q5.setFromAxisAngle(X,o.pitch||0);
    for(let n=0;n<12;n++)for(const[T,k,L]of[[o.foot,'thigh_',r.leg*.985],[o.hand,'upperarm_',r.arm*.97]])this.side.forEach((S,i)=>{if(!T?.[i])return;v1.copy(p(k+S.k)).sub(this.hip);if(k==='upperarm_')v1.applyQuaternion(lean);v1.add(h);this.root.worldToLocal(v2.copy(T[i].g??T[i].p)).sub(v1);const d=v2.length()-(T[i].g?S.knuckle*.3+(T[i].free||0):0);if(d>L)h.addScaledVector(v2.normalize(),d-L)});
    o.hip[0]=h.x;o.hip[1]=h.y;o.hip[2]=h.z}
  /** o: hip [x,y,z] in root space, pitch, roll, twist, look, nod; hands/feet: {p:world point, ...} */
  apply(o){const R=this.rest;for(const k in this.b)this.b[k].quaternion.copy(R[k].q);this.in.position.set(o.hip[0]-this.hip.x,o.hip[1]-this.hip.y,o.hip[2]-this.hip.z);
    this.in.position.y+=0;this.bend('pelvis',X,(o.pitch||0)*.45);for(const k of['spine_01','spine_02','spine_03'])this.bend(k,X,(o.pitch||0)*.183+(o.arch||0)/3);
    for(const k of['spine_01','spine_02','spine_03']){this.bend(k,Z,(o.roll||0)/3);this.bend(k,Y,(o.twist||0)/3)}this.bend('neck_01',X,(o.nod||0)*.4);this.bend('head',X,(o.nod||0)*.6);this.bend('neck_01',Y,(o.look||0)*.4);this.bend('head',Y,(o.look||0)*.6);
    const ff=o.fist||0;for(const k in this.curl){const[ax,an]=this.curl[k];if(ff)this.bend(k,ax,an*ff)}for(const k in this.loose){const[ax,an]=this.loose[k];if(ff<1)this.bend(k,ax,an*(1-ff))}for(const k in this.close){const[ax,an]=this.close[k];this.bend(k,ax,an)}
    this.root.updateWorldMatrix(true,true);this.root.getWorldQuaternion(this.rq??=new THREE.Quaternion());const rq=this.rq;
    this.side.forEach((S,i)=>{const f=o.foot?.[i];if(f){const pole=f.pole?f.pole.clone():new V3(S.s*.12,.1,1);this.limb('thigh_'+S.k,'calf_'+S.k,'foot_'+S.k,f.p,pole.applyQuaternion(rq));q.setFromAxisAngle(X,f.pitch||0);const w=(f.q||rq).clone().multiply(new THREE.Quaternion().setFromAxisAngle(Y,S.s*(f.out??.08)-S.s*.10)).multiply(q).multiply(R['foot_'+S.k].w);this.orient(this.b['foot_'+S.k],w)}
      const h=o.hand?.[i];if(h)this.hand(S,h)})}
}
export const ANKLE=.075; // ankle joint above the sole of the shoe
/** hand target for a bar: the fist closes round it, thumb towards the middle */
export function onBar(g,q,s,r){return{g:g.getWorldPosition(new V3()),ax:new V3(-s*.964,0,.266).applyQuaternion(q),r,slant:.12}} // the grips sweep back by 15 degrees
