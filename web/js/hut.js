// The old stone shelter above the Bachalpsee and the log benches along the walks. Place and size of the shelter: swissSURFACE3D 0.5 m; looks: from photographs taken in June 2017.
import * as THREE from 'three';
import {W,ground,shore} from './world.js';
import {merge} from './veg.js';
import {bar,box,paint,tint,v3} from './build.js';

let sd=7;const rnd=(a=0,b=1)=>{sd=(sd*16807)%2147483647;return a+(b-a)*sd/2147483647},pick=L=>L[Math.floor(rnd(0,L.length))],shade=(c,k)=>{const f=1+rnd(-k,k);return new THREE.Color(c).multiplyScalar(f).getHex()};
/** a block with knocked corners */
function stone(w,h,d,c,k=.13){const g=new THREE.BoxGeometry(w,h,d),P=g.attributes.position,o={};for(let i=0;i<P.count;i++){const q=(P.getX(i)>0?1:0)|(P.getY(i)>0?2:0)|(P.getZ(i)>0?4:0);o[q]??=[rnd(-k,k)*Math.min(w,.3),rnd(-k,k)*h,rnd(-k,k)*d];P.setXYZ(i,P.getX(i)+o[q][0],P.getY(i)+o[q][1],P.getZ(i)+o[q][2])}g.computeVertexNormals();return tint(g,shade(c,.12))}
const put=(g,x,y,z,ry=0,rz=0,rx=0)=>g.applyMatrix4(new THREE.Matrix4().compose(v3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),v3(1,1,1)));
const ROCKS=[0x8f8c83,0x7d7a72,0x9a968a,0x86837b,0x8c8069,0x957a5c,0x857059,0xa5a196,0x8a877f,0x74716a],WOOD=[0x8a7f70,0x7b7062,0x968b7c],BROWN=[0x6b472c,0x7a5234,0x5b3d28,0x80603f],SLAB=[0x716c63,0x625e57,0x7f796d,0x57544e,0x8a8173],LICHEN=0x85644a;

function board(w,h,draw,k=256){const c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);const g=c.getContext('2d');g.scale(k,k);g.textBaseline='middle';draw(g,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:t,roughness:.55,alphaTest:.5,side:THREE.DoubleSide}));m.receiveShadow=true;return m}
const F=(g,s,w=600,i='')=>g.font=`${i} ${w} ${s}px "Fira Sans",Inter,sans-serif`;
/** a yellow Swiss direction sign; dir -1 points left. rows: [place, time] */
function arrow(rows,dir,mark){const w=.92,h=.052+rows.length*.066;return board(w,h,(g,w,h)=>{if(dir<0){g.translate(w,0);g.scale(-1,1)}const p=()=>{g.beginPath();g.moveTo(0,0);g.lineTo(w-.10,0);g.lineTo(w-.005,h/2);g.lineTo(w-.10,h);g.lineTo(0,h);g.closePath()};p();g.fillStyle='#f0ae14';g.fill();if(mark){g.save();p();g.clip();g.fillStyle='#fff';g.fillRect(w-.10,0,.1,h);g.fillStyle='#d5202a';g.fillRect(w-.10,h*.34,.1,h*.32);g.restore()}if(dir<0){g.setTransform(256,0,0,256,0,0)}g.fillStyle='#15130e';F(g,.058);rows.forEach(([a,b],i)=>{const y=.058+i*.066,x0=dir<0?.12:.04,x1=dir<0?w-.03:w-.12;g.textAlign='left';g.fillText(a,x0,y,.5);g.textAlign='right';g.fillText(b||'',x1,y,.3)})})}

const HX=-2149.4,HZ=-2755.1,YAW=-.18,LX=2.2,LZ=2.75; // walls 4.4 x 5.5 m, gable and door to the south
const loc=(x,z)=>{const s=Math.sin(YAW),c=Math.cos(YAW),dx=x-HX,dz=z-HZ;return[dx*c-dz*s,dx*s+dz*c]},glob=(x,z)=>[HX+x*Math.cos(YAW)+z*Math.sin(YAW),HZ-x*Math.sin(YAW)+z*Math.cos(YAW)];
export const inHut=(x,z,m=.5)=>{const[a,b]=loc(x,z);return Math.abs(a)<LX+m&&b>-LZ-m&&b<LZ+1.9+m};
export function shelter(scene){const o=[],G=new THREE.Group(),y0=2272.45;G.position.set(HX,y0,HZ);G.rotation.y=YAW;const gy=(x,z)=>ground(...glob(x,z))-y0;
  const TH=.42,HS=2.36,HF=1.86,A=-.72,B=-.02,HD=1.72,RIDGE=3.3,EAVE=2.46,RW=2.62,sl=Math.atan((RIDGE-EAVE)/RW),MORT=0x8d8a81;
  // mortar cores, then the stones laid in courses in front of them
  o.push(box(TH,HS+.8,LZ*2-.56,-LX+TH/2+.05,HS/2-.4,0,MORT),box(TH,HS+.8,LZ*2-.56,LX-TH/2-.05,HS/2-.4,0,MORT),box(LX*2-.1,HF+.8,TH,0,HF/2-.4,-LZ+TH/2+.05,MORT),box(A+LX-.05,HF+.8,TH,(A-LX)/2+.03,HF/2-.4,LZ-TH/2-.05,MORT),box(LX-B-.05,HF+.8,TH,(LX+B)/2-.03,HF/2-.4,LZ-TH/2-.05,MORT),box(B-A,HF-HD+.02,TH,(A+B)/2,(HF+HD)/2,LZ-TH/2-.06,0x4a3a2a));
  const wall=(len,top,f,skip)=>{for(let y=-.35;y<top-.03;){const h=Math.min(top-y,rnd(.10,.25));for(let u=-len/2+rnd(-.05,.02);u<len/2;){const w=Math.min(rnd(.20,.68),len/2+.05-u);if(w>.05&&!(skip&&skip(u,u+w,y+h/2))){const g=stone(Math.max(.05,w-.022),Math.max(.04,h-.02),rnd(.17,.23),pick(ROCKS),.10);f(g,u+w/2,y+h/2)}u+=w}y+=h}};
  const door=(a,b,y)=>y<HD&&b>A+.03&&a<B-.03;
  wall(LX*2,HF,(g,u,y)=>o.push(put(g,u,y,LZ-.09)),door);wall(LZ*2,HS,(g,u,y)=>o.push(put(g,LX-.09,y,-u,Math.PI/2)));wall(LZ*2,HS,(g,u,y)=>o.push(put(g,-LX+.09,y,u,-Math.PI/2)));wall(LX*2,HF,(g,u,y)=>o.push(put(g,-u,y,-LZ+.09,Math.PI)));
  // gables: upright boards, a tie beam, rafters and the end of the ridge log
  for(const s of[1,-1])for(let x=-LX+.02;x<LX;){const w=rnd(.11,.17),t=RIDGE-.12-Math.abs(x+w/2)*Math.tan(sl);if(t>HF)o.push(box(w-.008,t-HF+.04,.035,x+w/2,(t+HF)/2,s*(LZ-.16+rnd(0,.02)),shade(pick(BROWN),.15)));x+=w}
  for(const s of[1,-1]){o.push(box(LX*2+.1,.13,.16,0,HF+.02,s*(LZ-.13),0x5f4128));for(const e of[1,-1])o.push(put(tint(new THREE.BoxGeometry(RW/Math.cos(sl),.15,.09),0x6a4528),e*RW/2,(RIDGE+EAVE)/2-.13,s*(LZ+.22),0,-e*sl));o.push(bar(v3(0,RIDGE-.22,s*(LZ-.4)),v3(0,RIDGE-.22,s*(LZ+.34)),.13,0x5a3c25,9))}
  for(const e of[1,-1]){o.push(bar(v3(e*(LX-.04),HS+.02,-LZ-.25),v3(e*(LX-.04),HS+.02,LZ+.3),.09,0x64452c,8));for(let z=-LZ+.1;z<=LZ;z+=.42)o.push(put(tint(new THREE.BoxGeometry(.75,.09,.09),shade(0x6b4a2f,.15)),e*(RW-.36),EAVE+.36*Math.tan(sl)-.10,z,0,-e*sl));
    o.push(put(tint(new THREE.BoxGeometry(RW/Math.cos(sl),.05,LZ*2+.6),0x4d3a29),e*RW/2,(RIDGE+EAVE)/2-.02,0,0,-e*sl));
    // stone slabs, laid like scales from the eaves up
    for(let r=0;r<9;r++){const d=RW+.10-r*.315;for(let z=-LZ-.40+rnd(-.1,.1);z<LZ+.38;){const w=Math.min(rnd(.34,.80),LZ+.44-z),k=rnd(.028,.05),c=rnd()<.09?LICHEN:pick(SLAB);o.push(put(stone(rnd(.50,.60),k,w-.015,c,.07),e*(d-.26),RIDGE-(d-.26)*Math.tan(sl)+.045+rnd(0,.014),z+w/2,rnd(-.03,.03),-e*(sl-.03),0));z+=w}}}
  for(let z=-LZ-.36;z<LZ+.3;){const w=Math.min(rnd(.4,.8),LZ+.42-z);o.push(put(stone(.40,.04,w,rnd()<.4?LICHEN:pick(SLAB),.08),rnd(-.03,.03),RIDGE+.075+rnd(0,.01),z+w/2,rnd(-.02,.02)));z+=w}
  // the door stands open against the wall; inside: a chest, an old drum, soot
  o.push(box(.09,HD+.06,.30,A-.03,HD/2,LZ-.10,0x8d8272),box(.09,HD+.06,.30,B+.03,HD/2,LZ-.10,0x7f7465));{const D=[],w=.76;for(let i=0;i<5;i++)D.push(box(w/5-.006,HD-.10,.035,-w/2+w/10+i*w/5,HD/2,0,shade(pick(WOOD),.10)));for(const y of[.28,HD-.32])D.push(box(w,.11,.03,0,y,.032,shade(0x857a6b,.06)));D.push(put(tint(new THREE.BoxGeometry(.10,1.22,.028),0x7c7162),0,HD/2,.034,0,.50));D.push(box(.12,.05,.05,w/2-.65,HD*.52,.05,0xb9bcbd));for(const g of D)o.push(put(g,A-.06-w/2*Math.cos(.16),0,LZ+.10+w/2*Math.sin(.16),.16))}
  o.push(box(LX*2-.8,.30,LZ*2-.8,0,-.10,0,0x2b2824),box(LX*2-.8,2.6,.06,0,1.2,.75,0x37342f),box(1.15,.44,.5,.55,.27,1.25,0xa98a5f),box(1.19,.04,.54,.55,.51,1.25,0xb4966b),put(tint(new THREE.CylinderGeometry(.27,.27,.78,14),0x33526f),-.62,.44,1.1));
  // the little pen that keeps the cows off the doorstep
  {const z=LZ+1.62,P=[[-1.42,LZ+.35],[-1.5,z],[-.55,z+.10],[.62,z+.02],[1.42,LZ+.95],[1.05,LZ+.22]],H=[.86,.98,.86,1.05,1.0,.95],q=P.map(([x,zz],i)=>{const y=gy(x,zz);o.push(put(tint(new THREE.BoxGeometry(.10,H[i]+.4,.09),shade(pick(WOOD),.12)),x,y+H[i]/2-.2,zz,rnd(-.3,.3),rnd(-.07,.07),rnd(-.05,.05)));return v3(x,y,zz)});
    for(const[a,b]of[[0,1],[1,3],[3,4],[4,5]])for(const h of[.36,.74]){const p=q[a],r=q[b],d=v3().subVectors(r,p),l=Math.hypot(d.x,d.z)+.16;o.push(put(tint(new THREE.BoxGeometry(l,.115,.05),shade(pick(WOOD),.12)),(p.x+r.x)/2,(p.y+r.y)/2+h+rnd(-.03,.03),(p.z+r.z)/2+.05,-Math.atan2(d.z,d.x),Math.atan2(d.y,l)))}}
  // flags before the door, rubble to the left, a dry wall to the right
  for(let i=0;i<11;i++){const x=rnd(-1.5,2.6),z=LZ+rnd(.35,2.5);o.push(put(stone(rnd(.5,1.1),.10,rnd(.4,.8),pick([0x8b8478,0x9a8e7c,0x7f7b72]),.10),x,gy(x,z)-.015,z,rnd(0,3)))}
  for(let i=0;i<26;i++){const x=-LX-rnd(-.3,.9),z=LZ+rnd(-.6,1.3),k=rnd(.16,.42);o.push(put(stone(k*1.3,k*.7,k,pick(ROCKS),.2),x,gy(x,z)+k*.25,z,rnd(0,3),rnd(-.2,.2)))}
  for(let r=0;r<5;r++)for(let x=LX+.05+rnd(0,.15);x<LX+4.2-r*.3;){const w=rnd(.16,.55),z=LZ-.05+.10*(x-LX);o.push(put(stone(w+.02,rnd(.12,.19),rnd(.30,.48),pick(ROCKS),.24),x+w/2,gy(x+w/2,z+.3)+.03+r*.135+rnd(-.025,.025),z+rnd(-.05,.05),rnd(-.25,.25),rnd(-.10,.10),rnd(-.08,.08)));x+=w}
  for(let i=0;i<o.length;i+=600){const m=new THREE.Mesh(merge(o.slice(i,i+600)),paint({roughness:.95}));m.castShadow=m.receiveShadow=true;G.add(m)}
  // boards over the door, in the words they carry
  const on=(m,x,y,z,ry=0)=>{m.position.set(x,y,z);m.rotation.y=ry;G.add(m)},zf=LZ+.02;
  on(board(.34,.56,(g,w,h)=>{g.fillStyle='#1d4146';g.fillRect(0,0,w,h);g.fillStyle='#e9efe6';F(g,.052);g.fillText('Schwarzhorn',.02,.27,.3);g.lineWidth=.012;g.strokeStyle='#e9efe6';g.beginPath();g.moveTo(.05,.17);g.lineTo(.12,.06);g.lineTo(.17,.13);g.lineTo(.22,.08);g.lineTo(.29,.17);g.stroke();for(let i=0;i<4;i++)g.fillRect(.02,.34+i*.045,.28-.04*(i%2),.012)}),-1.12,HF+.24,zf);
  on(board(.66,.46,(g,w,h)=>{g.fillStyle='#2c62ad';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.textAlign='center';F(g,.105,500,'italic');g.fillText('Fischen ohne',w/2,.11,.6);g.fillText('Bewilligung',w/2,.225,.6);g.fillText('verboten!',w/2,.34,.6)}),-.56,HF+.20,zf+.01);
  on(board(.52,.46,(g,w,h)=>{g.fillStyle='#f0b51c';g.fillRect(0,0,w,h);g.fillStyle='rgba(20,16,8,.75)';for(let i=0;i<8;i++)g.fillRect(.05,.06+i*.047,.40-.06*((i*3)%4)/2,.014)}),.05,HF+.24,zf);
  on(board(.60,.58,(g,w,h)=>{g.fillStyle='#e8ecee';g.fillRect(0,0,w,h);g.fillStyle='#1f3f94';g.fillRect(.025,.025,w-.05,h-.05);g.fillStyle='#fff';F(g,.052);g.fillText('Betriebszeiten / Horaires',.05,.075,.5);g.fillText('Hours of operation',.05,.14,.5);for(let i=0;i<5;i++){g.fillStyle='rgba(255,255,255,.8)';g.fillRect(.05,.21+i*.062,.24,.014);g.fillStyle=i===2?'#1d8a55':'rgba(255,255,255,.25)';g.fillRect(.36,.19+i*.062,.17,.045)}g.fillStyle='#fff';F(g,.045,700);g.fillText('17.00',.39,.336)}),.70,HF+.27,zf);
  on(arrow([['Waldspitz','']],1),1.55,HF+.17,zf+.04,-.12);
  // the signpost
  {const x=LX+2.7,z=LZ+1.35,y=gy(x,z),p=new THREE.Mesh(merge([bar(v3(x,y-.4,z),v3(x,y+2.62,z),.032,0x9aa1a4,10),box(.30,.13,.012,x,y+2.18,z,0xeef0ee)]),paint({roughness:.45,metalness:.3}));p.castShadow=true;G.add(p);
   const L=[[[['Spitzen','20 Min.'],['Feld','1 Std.'],['Bussalp','2 Std.']],2.52],[[['Waldspitz','50 Min.'],['Bort','1 Std. 30 Min.'],['Grindelwald','2 Std. 30 Min.']],2.26],[[['Burgihütte','40 Min.'],['Faulhorn','1 Std. 30 Min.'],['Schynige Platte','4 Std. 15 Min.']],2.0]],Rr=[[[['First','40 Min.'],['Grosse Scheidegg','2 Std.']],2.28],[[['Waldspitz','50 Min.'],['Bort','1 Std. 30 Min.'],['Grindelwald','2 Std. 30 Min.']],2.05]];
   for(const[r,h]of L)on(arrow(r,-1,true),x-.48,y+h,z+.035);for(const[r,h]of Rr)on(arrow(r,1,true),x+.48,y+h,z+.045);
   on(board(.30,.13,(g,w,h)=>{g.fillStyle='#f6f7f5';g.fillRect(0,0,w,h);g.fillStyle='#15130e';g.textAlign='center';F(g,.048);g.fillText('Bachalpsee',w/2,.04,.28);g.fillText('2271 m',w/2,.093)}),x,y+2.18,z+.055)}
  G.traverse(m=>{m.matrixAutoUpdate=false;m.updateMatrix()});scene.add(G);return G}

// ---- benches: half a log on two short logs. yaw: the way one looks when seated
export const benches=[];
export function bench(x,z,yaw,L=2.3){const s=Math.sin(yaw),c=Math.cos(yaw),y=ground(x+s*.42,z+c*.42);benches.push({x,z,yaw,L,y,seat:.45,fx:x+s*.46,fz:z+c*.46});return benches.at(-1)}
export const nearBench=(x,z,r=4)=>benches.reduce((a,b)=>{const d=Math.hypot(b.fx-x,b.fz-z);return d<r&&(!a||d<a.d)?{b,d}:a},null)?.b||null;
export const onBench=(x,z)=>benches.some(b=>{const s=Math.sin(b.yaw),c=Math.cos(b.yaw),dx=x-b.x,dz=z-b.z;return Math.abs(dx*c-dz*s)<b.L/2+.25&&Math.abs(dx*s+dz*c)<.5});
export function buildBenches(scene){const o=[];for(const b of benches){const M=new THREE.Matrix4().makeRotationY(b.yaw).setPosition(b.x,b.y,b.z),add=g=>o.push(g.applyMatrix4(M)),n=10;
    // the seat: flat, weathered top, the round of the log below
    add(tint(new THREE.CylinderGeometry(.225,.235,b.L-.04,16).rotateZ(Math.PI/2).scale(1,.52,1).translate(0,b.seat-.155,0),0x6a5440));
    for(let i=0;i<3;i++)add(box(b.L-rnd(0,.03),.05,.155,0,b.seat-.025-rnd(0,.004),-.16+i*.16,shade(0xa39480,.07)));
    for(const e of[-1,1]){add(bar(v3(e*b.L*.32,.12,-.34),v3(e*b.L*.32,.12,.34),.155,0x6d5742,11));add(bar(v3(e*b.L*.32,-.25,-.22),v3(e*b.L*.32,.1,-.22),.10,0x5c4936,8));add(bar(v3(e*b.L*.32,-.25,.22),v3(e*b.L*.32,.1,.22),.10,0x5c4936,8))}}
  const m=new THREE.Mesh(merge(o),paint({roughness:.95}));m.castShadow=m.receiveShadow=true;scene.add(m);return m}
/** benches on the hill side of the lake path, each on the flattest spot near where it is wanted: most look down the lake to the Schreckhorn, one straight across the water */
const PEAKS=.80;
export function lakeBenches(T){const p=v3(),d=v3(),L=T.len;for(const[f,view]of[[.03,PEAKS],[.20,PEAKS],[.38,PEAKS],[.62,null]]){let best=null;for(let s=Math.max(5,L*f-22);s<L*f+22;s+=1.5){T.at(s,p);T.dir(s,d,2);const l=Math.hypot(d.x,d.z);let nx=d.z/l,nz=-d.x/l;const g=shore(p.x+nx*6,p.z+nz*6)-shore(p.x-nx*6,p.z-nz*6);if(g<0){nx=-nx;nz=-nz}const at=k=>[p.x+nx*k,p.z+nz*k],y=ground(...at(1.6)),dy=Math.abs(ground(...at(3))-y)+Math.abs(ground(p.x+nx*2.4+nz,p.z+nz*2.4-nx)-ground(p.x+nx*2.4-nz,p.z+nz*2.4+nx))+Math.max(0,24-g*2)*.01+Math.max(0,shore(p.x,p.z)-22)*.05;if(!best||dy<best.dy)best={dy,x:p.x+nx*2.6,z:p.z+nz*2.6,yaw:view??Math.atan2(-nx,-nz)}}bench(best.x,best.z,best.yaw)}
  const[x,z]=glob(-LX-2.7,LZ+1.6);bench(x,z,YAW-Math.PI/2+.35,1.9)}
