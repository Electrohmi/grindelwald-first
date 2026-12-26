// What the model of the train (tools/train.py) cannot carry: the weave of the seats, the speckled floor, the screens that name the next stop, the map of the line and a few people who are travelling too.
import * as THREE from 'three';
import {V3,mulberry,env} from './world.js';
import {STOPS} from './rail.js';
import {shiny} from './models.js';
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
const texture=(c,rep)=>{const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;return t};
/** moquette: a fine weave with small brighter dashes in rows, every other row shifted. One tile is 16 cm */
function weave(){const[c,g]=canvas(256,256),f=mulberry(5);g.fillStyle='#a9a9a9';g.fillRect(0,0,256,256);
  for(let y=0;y<256;y+=2)for(let x=0;x<256;x+=2){const v=138+f()*46+((x+y)%4?0:18)|0;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(x,y,2,2)}
  g.fillStyle='#fff';for(let j=0;j<8;j++)for(let i=0;i<4;i++){g.globalAlpha=.75;g.fillRect(i*64+(j%2?38:6),j*32+12,14,6);g.globalAlpha=.45;g.fillRect(i*64+(j%2?10:42),j*32+13,6,4)}return texture(c,true)}
/** hard-wearing floor with grains in it. One tile is 60 cm */
function speckle(){const[c,g]=canvas(256,256),f=mulberry(8);g.fillStyle='#c4c4c4';g.fillRect(0,0,256,256);for(let i=0;i<2600;i++){const v=110+f()*145|0;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(f()*256,f()*256,1+f()*2.4,1+f()*2.4)}return texture(c,true)}
/** texture coordinates in metres, laid on from the side a face looks to */
function lay(o,car,size){const A=o.geometry.attributes.position,N=o.geometry.attributes.normal;if(o.geometry.userData.laid||!N)return;o.geometry.userData.laid=1;
  const m=new THREE.Matrix4().copy(car.matrixWorld).invert().multiply(o.matrixWorld),nm=new THREE.Matrix3().getNormalMatrix(m),p=new V3(),n=new V3(),uv=new Float32Array(A.count*2);
  for(let i=0;i<A.count;i++){p.fromBufferAttribute(A,i).applyMatrix4(m);n.fromBufferAttribute(N,i).applyMatrix3(nm);const x=Math.abs(n.x),y=Math.abs(n.y),z=Math.abs(n.z);uv[i*2]=(x>y&&x>z?p.z:p.x)/size;uv[i*2+1]=(y>x&&y>=z?p.z:p.y)/size}
  o.geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2))}
const FONT='"Fira Sans","IBM Plex Sans KR",Inter,sans-serif';
/** the line from Interlaken as it hangs on the wall at the end of the car */
function lineMap(){const[c,g]=canvas(768,528);g.fillStyle='#f3f4f2';g.fillRect(0,0,768,528);g.fillStyle='#16306f';g.fillRect(0,0,768,84);g.fillStyle='#fff';g.font=`700 40px ${FONT}`;g.textBaseline='middle';g.fillText('Interlaken Ost – Grindelwald',30,44);
  const S=['Interlaken Ost','Wilderswil','Zweilütschinen','Lütschental','Burglauenen','Schwendi','Grindelwald Terminal','Grindelwald'];g.strokeStyle='#f2c31a';g.lineWidth=12;g.beginPath();g.moveTo(80,128);g.lineTo(80,128+7*52);g.stroke();
  g.strokeStyle='#9aa3a8';g.lineWidth=7;g.beginPath();g.moveTo(80,232);g.quadraticCurveTo(300,236,520,150);g.lineTo(690,150);g.stroke();g.fillStyle='#6b7479';g.font=`500 24px ${FONT}`;g.fillText('Lauterbrunnen',532,122);
  S.forEach((n,i)=>{const y=128+i*52;g.beginPath();g.arc(80,y,13,0,7);g.fillStyle='#fff';g.fill();g.strokeStyle='#16306f';g.lineWidth=6;g.stroke();g.fillStyle='#16202a';g.font=`${i>5?700:500} 30px ${FONT}`;g.fillText(n,118,y+2)});
  g.strokeStyle='#2f7fc1';g.lineWidth=6;g.setLineDash([12,8]);g.beginPath();g.moveTo(470,440);g.lineTo(560,400);g.lineTo(700,300);g.stroke();g.setLineDash([]);g.fillStyle='#2f7fc1';g.font=`500 22px ${FONT}`;g.fillText('Eigergletscher',590,270);g.fillText('Männlichen',560,452);return texture(c)}
/** the journey on a screen: where it goes, the next stop, and the stops as beads on a line */
function screen(w,h){const[c,g]=canvas(w,h),t=texture(c);t.show=(i,here)=>{const q=STOPS[i]??STOPS.at(-1),u=h/100,L=STOPS;g.fillStyle='#0b1e46';g.fillRect(0,0,w,h);g.fillStyle='#f2c31a';g.fillRect(0,0,w,3*u);g.textBaseline='middle';g.fillStyle='#b9c8e8';g.font=`500 ${13*u}px ${FONT}`;g.fillText(here?'Hier  ·  This stop':'Nächster Halt  ·  Next stop',7*u,17*u);
    g.fillStyle='#fff';g.font=`700 ${31*u}px ${FONT}`;g.fillText(q.name,7*u,45*u,w-14*u);const x0=16*u,x1=w-22*u,X=k=>x0+(x1-x0)*k/(L.length-1);g.strokeStyle='#f2c31a';g.lineWidth=3.4*u;g.beginPath();g.moveTo(x0,74*u);g.lineTo(x1,74*u);g.stroke();
    L.forEach((s,k)=>{const n=k===i;g.beginPath();g.arc(X(k),74*u,(n?6:4.4)*u,0,7);g.fillStyle=n?'#fff':k<i?'#7a86a4':'#0b1e46';g.fill();g.lineWidth=2.2*u;g.strokeStyle='#fff';g.stroke();g.fillStyle=n?'#fff':'#9fb0d4';g.font=`500 ${9.5*u}px ${FONT}`;g.textAlign=k===0?'left':k===L.length-1?'right':'center';g.fillText(['Schwendi','Terminal','Grindelwald'][k],k===0?x0-8*u:k===L.length-1?x1+14*u:X(k),90*u)});g.textAlign='left';t.needsUpdate=true};return t}
/** dress the three cars; gives back what has to be told of the next stop */
export function furnish(cars){const T={fabric:[weave(),.16],floor:[speckle(),.6]};for(const k of['fabric2','first','firstin'])T[k]=T.fabric;const done=new Set();
  for(const car of cars){car.updateMatrixWorld(true);car.traverse(o=>{if(!o.isMesh)return;const m=o.material,t=T[m.name];if(t){lay(o,car,t[1]);if(!done.has(m)&&o.geometry.attributes.uv){done.add(m);m.map=t[0];m.color.multiplyScalar(1.45);m.needsUpdate=true}}
    const glow={ceilpanel:.26,ceiling:.24,lining:.16,dado:.06,ledgo:1.2}[m.name];if(glow&&!done.has(m)){done.add(m);m.emissive.copy(m.color);m.emissiveIntensity=glow}})}
  const B=cars[1],wide=screen(1024,316),tall=screen(700,400),map=lineMap(),on=(t,w,h,x,y,z,back,dim=1)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),env(new THREE.MeshBasicMaterial({map:t,color:new THREE.Color(dim,dim,dim)}),{key:'inscreen'}));m.position.set(x,y,z);if(back)m.rotation.y=Math.PI;m.name='inside';B.add(m)};
  for(const e of[1,-1]){on(wide,1.05,.30,0,2.90,e*3.12+.027,0,.8);on(wide,1.05,.30,0,2.90,e*3.12-.027,1,.8);on(tall,.56,.32,-.86,2.52,e*8.897,e>0,.8);on(map,.58,.40,.86,2.50,e*8.909,e>0,.62)}
  let was='';const show=(i,here)=>{const k=i+'|'+here;if(k===was)return;was=k;wide.show(i,here);tall.show(i,here)};show(1,false);return show}
const SEATED=[[.96,5.61,0,0xb98a2c,[1.5,1.05,.7]],[.50,6.41,1,0x2c6f78,[.35,.3,.3]],[-.96,8.05,1,0x6a7040,[.8,.6,.45]],[-.50,-7.71,0,0x9a9ea6,[1.3,.9,.6]]]; // x, z, facing back, colour of the clothes, of the hair
/** the rider as he is posed now, frozen into plain geometry in his own frame */
export function freeze(rider){const inv=new THREE.Matrix4(),v=new V3(),m=new THREE.Matrix4(),L=[];rider.root.updateWorldMatrix(true,false);rider.root.updateMatrixWorld(true);inv.copy(rider.root.matrixWorld).invert();
  rider.root.traverse(o=>{if(!o.isMesh)return;for(let q=o;q&&q!==rider.root;q=q.parent)if(!q.visible)return;const G=o.geometry.clone(),A=G.attributes.position,P=new Float32Array(A.count*3);m.multiplyMatrices(inv,o.matrixWorld);if(o.isSkinnedMesh)o.skeleton.update();
    for(let k=0;k<A.count;k++){v.fromBufferAttribute(A,k);if(o.isSkinnedMesh)o.applyBoneTransform(k,v);v.applyMatrix4(m);v.toArray(P,k*3)}for(const n of['normal','skinIndex','skinWeight','tangent'])G.deleteAttribute(n);G.setAttribute('position',new THREE.BufferAttribute(P,3));G.boundingBox=G.boundingSphere=null;G.computeVertexNormals();L.push([G,o.material])});return L}
/** one of those, somewhere, in clothes of his own */
export function person(L,at,x,y,z,yaw,s,h,cast){const p=new THREE.Group();p.position.set(x,y,z);p.rotation.y=yaw;for(const[G,M]of L){const q=new THREE.Mesh(G,dye(M,s,h));q.receiveShadow=true;q.castShadow=!!cast;p.add(q)}at.add(p);return p}
/** the others in the car */
export function company(L,car){const g=new THREE.Group();for(const[x,z,back,s,h]of SEATED)person(L,g,x,1.12,z,back?Math.PI:0,s,h);car.add(g);return g}
/** the same person in other clothes: the coloured parts of the suit get another colour with the same folds, the hair its own shade */
export function dye(M,s,h){if(M.name==='suit'){const c=new THREE.Color(s);const m=M.clone();env(m,{key:'suit'+s,fc:`{vec3 c=vec3(${[c.r,c.g,c.b].map(v=>v.toFixed(4)).join()})*(diffuseColor.r*4.2+.05);diffuseColor.rgb=mix(diffuseColor.rgb,c,step(.03,diffuseColor.r-diffuseColor.b));}`});m.envMap=M.envMap;shiny.push(m);return m}
  if(M.name==='hair'||M.name==='brow'){const m=M.clone();env(m,{key:'hair'});m.envMap=M.envMap;shiny.push(m);m.color.multiply(new THREE.Color(...h));return m}return M}
