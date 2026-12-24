// The valley end: the First station, and the last stretch of the trottibike course along the main street (Dorfstrasse) and up the ramp to it.
// Positions from the 10 cm aerial photo and swissTLM3D; looks from photos taken in September 2022.
import * as THREE from 'three';
import {W,V3,height,lam} from './world.js';
import {MODELS} from './models.js';
import {merge,cull} from './veg.js';
import {box,bar,v3,paint,tint} from './build.js';
import {street} from './street.js';
const card=(w,h,px,draw,o={})=>{const c=document.createElement('canvas');c.width=Math.round(w*px);c.height=Math.round(h*px);const g=c.getContext('2d');g.scale(px,px);draw(g,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return lam({map:t,side:2,...o},{key:o.alphaTest?'cardcut':'card'})};
const FONT='"Fira Sans",Inter,sans-serif',write=(g,t,x,y,s,c,w=700)=>{g.font=`${w} ${s}px ${FONT}`;g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';g.fillText(t,x,y)};
export function valley(scene){
  const st=MODELS.terminal;st.position.set(-812,1056,2075);st.updateMatrixWorld(true);scene.add(st);
  const R=W.routes.bike,N=R.x.length,P=i=>{i=Math.max(0,Math.min(N-1,i));const a=i|0,b=Math.min(N-1,a+1),f=i-a;return v3(R.x[a]+(R.x[b]-R.x[a])*f,R.y[a]+(R.y[b]-R.y[a])*f,R.z[a]+(R.z[b]-R.z[a])*f)};
  const nr=i=>{const a=P(i-1),b=P(i+1);return v3(-(b.z-a.z),0,b.x-a.x).normalize()},at=(i,o,y=0)=>P(i).addScaledVector(nr(i),o).add(v3(0,y,0)); // + is the rider's right
  const near=(e,n)=>{let b=1e9,k=0;for(let i=N-500;i<N;i++){const d=Math.hypot(R.x[i]+2647000-e,1166000-R.z[i]-n);if(d<b){b=d;k=i}}return k};
  const room=(i,s)=>{let q=9;for(const[k,b,l]of R.lim)if(b===s&&Math.abs(k-i)<2)q=Math.min(q,l);return q};
  const g=[],add=(m,range=420)=>{m.castShadow=m.receiveShadow=true;m.geometry.computeBoundingSphere();m.userData.range=range;cull.push(m);scene.add(m);return m};
  const strip=(i0,i1,f,c,step=1)=>{const p=[],ix=[],q=f(i0).length;for(let i=i0,k=0;i<=i1+.001;i+=step,k++){for(const v of f(i))p.push(v.x,v.y,v.z);if(k)for(let j=0;j<q-1;j++){const a=(k-1)*q+j,b=k*q+j;ix.push(a,b,a+1,b,b+1,a+1)}}const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(p,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(p.length/3*2),2));G.setIndex(ix);const F=G.toNonIndexed();F.computeVertexNormals();return tint(F,c)};
  // pavements with a granite kerb on both sides of the main street, open where side roads join
  const s0=near(2646470,1163924),s1=near(2646264,1163845),gaps=[[near(2646300,1163860),near(2646278,1163850),-1],[near(2646226,1163838),near(2646219,1163837),0]];
  for(const s of[1,-1]){let a=s0;const cuts=gaps.filter(q=>q[2]===s).sort((p,q)=>p[0]-q[0]);for(const q of[...cuts,[s1,s1]]){if(q[0]-a>4){const f=(o,w)=>i=>{if(w>1)w=Math.min(1.75,Math.max(.12,room(i,s)-o-.05));const v=[at(i,s*o,-.05),at(i,s*o,.07),at(i,s*(o+w),.07),at(i,s*(o+w),-.6)];return s<0?v:v.reverse()};g.push(strip(a,q[0],f(3.55,.16),0x9d9c97),strip(a,q[0],f(3.70,1.75),0x6f7173))}a=q[1]}}
  // yellow crossings, laid on the road
  const lay=(i,w,l,m,o=0)=>{const n=8,k=6,p=[],u=[],ix=[];for(let a=0;a<=n;a++)for(let b=0;b<=k;b++){const v=at(i+(a/n-.5)*l/2,o+(b/k-.5)*w);v.y=Math.max(v.y,height(v.x,v.z))+.028;p.push(v.x,v.y,v.z);u.push(b/k,a/n);if(a<n&&b<k){const c=a*(k+1)+b;ix.push(c,c+k+1,c+1,c+1,c+k+1,c+k+2)}}const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(p,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));G.setIndex(ix);G.computeVertexNormals();const q=new THREE.Mesh(G,m);add(q,260);q.castShadow=false};
  const worn=(g,w,h)=>{g.globalCompositeOperation='destination-out';for(let k=0;k<w*h*26;k++){const a=Math.sin(k*12.9898)*43758.5453,b=Math.sin(k*78.233)*12543.137;g.fillStyle='rgba(0,0,0,.75)';g.fillRect((a-Math.floor(a))*w,(b-Math.floor(b))*h,.03+.05*(k%3),.02)}g.globalCompositeOperation='source-over'},cut={transparent:false,alphaTest:.5,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4};
  const zebra=card(7,3,48,(g,w,h)=>{g.fillStyle='#d9b92c';for(let k=0;k<7;k++)g.fillRect(.25+k*1,0,.5,h);worn(g,w,h)},cut);lay(near(2646207.5,1163837),7,3,zebra);lay(near(2646555.6,1163987.5),6,3,zebra);
  // on the ramp: the yellow cycle, the arrow and the word that show riders the way back
  lay(near(2646197.6,1163851.5),2.3,4.6,card(2.3,4.6,90,(g,w,h)=>{g.strokeStyle=g.fillStyle='#e3c52f';g.lineWidth=.10;const c=w/2;g.beginPath();g.moveTo(c-.2,1.2);g.lineTo(c-.2,.7);g.lineTo(c-.42,.7);g.lineTo(c,.12);g.lineTo(c+.42,.7);g.lineTo(c+.2,.7);g.lineTo(c+.2,1.2);g.fill();
    for(const s of[-1,1]){g.beginPath();g.arc(c+s*.58,2.75,.36,0,7);g.stroke()}g.beginPath();g.moveTo(c-.58,2.75);g.lineTo(c-.25,2.2);g.lineTo(c+.38,2.2);g.lineTo(c+.02,2.75);g.closePath();g.moveTo(c+.02,2.75);g.lineTo(c-.32,2.02);g.moveTo(c-.48,2.02);g.lineTo(c-.16,2.02);g.moveTo(c+.58,2.75);g.lineTo(c+.32,1.92);g.lineTo(c+.62,1.86);g.stroke();write(g,'Trottibike',c,3.75,.46,'#e3c52f');worn(g,w,h)},cut));
  // the ramp: tube railing on the left, white boards on black posts on the right
  const r0=near(2646198,1163846),r1=near(2646196,1163868);for(let i=r0,k=0;i<=r1;i++,k++){const a=at(i,-2.45),b=at(Math.min(r1,i+1),-2.45);for(const h of[.5,1.05])g.push(bar(v3(a.x,a.y+h,a.z),v3(b.x,b.y+h,b.z),.028,0x9aa1a4,6));if(!(k%1))g.push(bar(v3(a.x,a.y-.4,a.z),v3(a.x,a.y+1.05,a.z),.03,0x8b9295,6));R.lim.push([i,-1,2.55],[i,1,2.5])}
  for(let i=r0+4;i<=r1+2;i++){const a=at(i,2.45),b=at(Math.min(r1+3,i+1),2.45),q=Math.atan2(b.x-a.x,b.z-a.z);g.push(box(.09,1.35,.09,a.x,a.y+.25,a.z,0x1c1c1e,q));for(const h of[.45,.82]){const l=a.distanceTo(b)+.05,m=a.clone().lerp(b,.5);g.push(tint(new THREE.BoxGeometry(.045,.17,l).rotateX(-Math.asin((b.y-a.y)/l)).rotateY(q).translate(m.x,m.y+h,m.z),0xd8d8d2))}}
  // hire shops either side of the ramp, with the bikes put out in rows
  const sign=(w,h,bg,rows)=>card(w,h,90,(c,a,b)=>{c.fillStyle=bg;c.fillRect(0,0,a,b);for(const[t,y,q,k]of rows)write(c,t,a/2,b*y,q,k)});
  const face=(w,h,m,x,y,z,yaw,range=300)=>{const q=new THREE.Mesh(new THREE.PlaneGeometry(w,h).rotateY(yaw).translate(x,y,z),m);add(q,range);return q};
  {const ax=-807.0,az=2128.2,bx=-809.3,bz=2118.8,q=Math.atan2(bx-ax,bz-az),y=top((ax+bx)/2,(az+bz)/2)+.12;for(let k=0;k<=6;k++){const t=k/6,x=ax+(bx-ax)*t,z=az+(bz-az)*t;g.push(bar(v3(x,y-.7,z),v3(x,y+1.05,z),.025,0x2a2b2d,6))}g.push(bar(v3(ax,y+1.05,az),v3(bx,y+1.05,bz),.028,0x2a2b2d,6));
    let a=q+Math.PI/2;if(Math.sin(a)<0)a+=Math.PI;face(4.6,.78,sign(4.6,.78,'#17181a',[['BIKE RENTAL',.52,.50,'#f2f0ea']]),(ax+bx)/2+.06,y+.58,(az+bz)/2,a)}
  {const x=-799.78,w=8;face(w,.62,sign(w,.62,'#f4f2ea',[['SKI EXPRESS RENTAL',.54,.40,'#1c4fa0']]),x-.04,1053.62,2140.4,-Math.PI/2);
    for(let k=0;k<16;k++)g.push(tint(new THREE.BoxGeometry(1.0,.03,w/16).rotateZ(.32).translate(x-.50,1053.10,2140.4-w/2+(k+.5)*w/16),k%2?0xf2f1ec:0x2c62b4),tint(new THREE.BoxGeometry(.02,.17,w/16).translate(x-.97,1052.86,2140.4-w/2+(k+.5)*w/16),k%2?0xf2f1ec:0x2c62b4))}
  // no entry for cars, at the foot of the ramp
  {const p=at(r0-1,-3.0),y=height(p.x,p.z),d=P(r0-1).sub(P(r0+1)),q=Math.atan2(d.x,d.z);g.push(bar(v3(p.x,y-.2,p.z),v3(p.x,y+2.5,p.z),.03,0xb4babd,8));
    const m=card(.62,.62,200,(c,a)=>{c.fillStyle='#c81e24';c.beginPath();c.arc(a/2,a/2,a/2,0,7);c.fill();c.fillStyle='#f5f4f0';c.beginPath();c.arc(a/2,a/2,a*.37,0,7);c.fill()},{alphaTest:.5});face(.62,.62,m,p.x+Math.sin(q)*.04,y+2.2,p.z+Math.cos(q)*.04,q,160)}
  street({scene,g,add,face,card,write});parked(scene);
  add(new THREE.Mesh(merge(g),paint()),600)}
/** rows of trottibikes waiting for their riders */
const top=(x,z)=>Math.max(1053,height(x,z)); // the flat roof of the hire shop, level with the ramp
function parked(scene){const src=MODELS.bike,M=[];src.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(src.matrixWorld).invert(),put=(x,y,z,a)=>M.push(new THREE.Matrix4().compose(v3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,a,.10,'YXZ')),v3(1,1,1)));
  for(let k=0;k<7;k++){const x=-809.8-k*.16,z=2127.2-k*1.15;put(x,top(x,z),z,1.45)};for(let k=0;k<6;k++){const x=-815.6-k*.72,z=2107.6;put(x,height(x,z),z,.12)}
  src.traverse(o=>{if(!o.isMesh||!o.visible)return;const m=new THREE.InstancedMesh(o.geometry,o.material,M.length),L=new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld);M.forEach((w,i)=>m.setMatrixAt(i,new THREE.Matrix4().multiplyMatrices(w,L)));m.receiveShadow=true;m.castShadow=(o.geometry.index||o.geometry.attributes.position).count<6000;m.computeBoundingSphere();m.userData.range=60;cull.push(m);scene.add(m)})}
