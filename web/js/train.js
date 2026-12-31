// The blue and yellow train of the Berner Oberland-Bahn (models/train, tools/train.py): three cars that bend round the curves on their bogies, doors, driving from stop to stop, and the views from it.
import * as THREE from 'three';
import {V3,height,lam} from './world.js';
import {later,uCar} from './models.js';
import {STOPS} from './rail.js';
import {furnish} from './inside.js';
const J=9.25,BOG=[-20.3,-6.2,6.2,20.3],NOSE=24.9,damp=(a,b,k,d)=>a+(b-a)*(1-Math.exp(-k*d));
const SEAT=new V3(-.96,1.12,5.60),EYE=new V3(-.90,2.36,5.72),CAB=new V3(-.52,2.42,22.95); // the driver sits beside it, on the left (folk.js)
/** what a camera outside keeps clear of: half the width with the mirrors, and the roof with its boxes, each with room for the lens; the ends of each car in its own frame */
const HULL={x:2.05,y:4.75,z:[[-16.6,.5],[-J-.5,J+.5],[-.5,16.6]]};
/** where the ride begins: coming up the valley, before Schwendi */
export const FROM=60;
export class Train{
  constructor(scene,rail){Object.assign(this,{scene,rail,ready:false});this.root=new THREE.Group();this.root.visible=false;scene.add(this.root);this.cars=[1,2,3].map(()=>{const g=new THREE.Group();this.root.add(g);return g});this.a=new V3();this.b=new V3();this.m=new THREE.Matrix4();this.e=new V3();this.on=false;this.sway=0}
  /** the model comes when somebody wants to ride */
  load(R,cam){return this.loading??=Promise.all([later('train')]).then(async([m])=>{const at=n=>m.getObjectByName(n);
    for(const[i,n,z]of[[0,'car1',-J],[1,'car2',0],[2,'car3',J]]){const g=this.cars[i];g.rotation.set(0,0,0);g.position.set(0,0,z);g.updateMatrixWorld(true);g.attach(at(n))}
    {let q=null;this.cars[1].updateMatrixWorld(true);this.cars[1].traverse(o=>{if(!q&&o.isMesh&&o.material.name==='blue')q=o});const e=this.cars[1].matrixWorld.clone().invert().multiply(q.matrixWorld).elements;uCar.value.set(e[12],e[13],e[14],e[0])} // one grid for the whole model
    this.root.updateMatrixWorld(true);this.doors=[];for(const[n,i,w]of[['d1',0,.60],['d2',1,.60],['d3',2,.60]])for(const s of'ab'){const o=at(n+s);this.cars[i].attach(o);this.doors.push({o,p:o.position.clone(),d:(s==='b'?1:-1)*w})}for(const s of'ab')this.cars[2].attach(at('l3'+s));
    // the step that slides out below each door on the side of the platforms
    this.sills=[[0,-5.35],[1,0],[2,6.80]].map(([i,z])=>{const o=new THREE.Mesh(new THREE.BoxGeometry(.44,.035,1.26),lam({color:0xb9bcbe},{key:'sill',snow:'0.'}));o.position.set(-1.0,.385,z);o.receiveShadow=true;this.cars[i].add(o);return o});
    this.bog=BOG.map((z,i)=>{const o=at('b'+i),g=new THREE.Group();g.position.set(0,0,z);this.root.add(g);g.updateMatrixWorld(true);g.attach(o);return g});this.show=furnish(this.cars);this.cars[2].traverse(o=>{if(o.isMesh&&o.material.name==='tintcab')o.material.opacity=.42}); // the driver is to be seen
    this.root.visible=true;const made=R?.compileAsync?.(this.root,cam,this.scene).catch(()=>{});this.root.visible=this.on;await made; // it may be got ready while one looks down from the air
    this.ready=true;if(this.last!=null)this.place(this.last)}).catch(e=>{this.loading=null;throw e})}
  board(hiker){this.on=true;this.root.visible=true;this.told=null;this.cars[1].add(hiker.root);hiker.root.position.copy(SEAT);hiker.root.rotation.set(0,0,0);hiker.pose('bench');this.rider=hiker;if(!this.ready)this.load().catch(()=>{})}
  leave(){this.on=false;this.root.visible=false}
  /** s: where the front of the train is */
  place(s){const R=this.rail,c=s-NOSE,[A,B,C]=this.cars,a=this.a,b=this.b;this.last=s;
    const set=(g,p,q,x)=>{const dx=q.x-p.x,dy=q.y-p.y,dz=q.z-p.z,l=Math.hypot(dx,dz);g.rotation.order='YXZ';g.rotation.set(-Math.atan2(dy,l),Math.atan2(dx,dz),x||0);g.updateMatrix()};
    R.at(c-6.2,0,0,a);R.at(c+6.2,0,0,b);B.position.copy(a).add(b).multiplyScalar(.5);set(B,a,b,this.sway);B.updateMatrixWorld(true);
    B.localToWorld(a.set(0,0,J));R.at(c+20.3,0,0,b);C.position.copy(a);set(C,a,b,-this.sway*.6);
    B.localToWorld(b.set(0,0,-J));R.at(c-20.3,0,0,a);A.position.copy(b);set(A,a,b,-this.sway*.6);
    this.bog?.forEach((g,i)=>{R.at(c+BOG[i],0,0,g.position);R.at(c+BOG[i]-1.2,0,0,a);R.at(c+BOG[i]+1.2,0,0,b);set(g,a,b)})}
  open(k){this.doors?.forEach(d=>{const out=Math.min(1,k*4),go=Math.max(0,(k-.2)/.8);d.o.position.set(d.p.x-.07*out,d.p.y,d.p.z+d.d*go)});this.sills?.forEach(o=>o.position.x=-1.0-.36*Math.min(1,k*3))}
  /** the speed allowed at s, with the stop at e in mind */
  limit(s,e){const v=s<1452?15.3:s<1560?10.5:s<2440?9.6:7.5;return Math.min(v,Math.sqrt(2*.62*Math.max(0,e-s)),Math.max(0,e-s)*1.1+.06)}
  step(st,w,dt,o){if(st.nx==null){st.nx=STOPS.findIndex((q,i)=>i&&q.s>st.s+.6);if(st.nx>0)st.v=this.limit(st.s,STOPS[st.nx].s)} // wherever one gets in, it is under way; Schwendi is a request stop and it runs through
    const q=STOPS[st.nx]||null,last=STOPS.at(-1);
    if(!st.done)st.t+=w;
    if(st.dw>0){st.dw=Math.max(0,st.dw-w);st.v=0;const want=st.dw>1.9?1:0;if(want!==this.want){this.want=want;o.snd.tick(want?900:760,.22,.16);o.snd.tick(180,.16,.4)}st.door=damp(st.door??1,want,want?2.6:3.4,w);if(st.door<.02&&!want)st.door=0;if(!q){st.dw=Math.max(st.dw,2.5);if(st.door>.9&&!st.out)o.arrive()}else if(st.dw===0){st.door=0;o.say(`다음 역은 ${q.ko}${q===last?', 종점이에요':'이에요'}`)}}
    else if(q){const e=q.s,v=this.limit(st.s,e);st.v=v>st.v?Math.min(v,st.v+.62*w):Math.max(v,st.v-1.35*w);st.v=Math.max(st.v,.05);const n=Math.min(e,st.s+st.v*w);if(e-n<.03){st.s=e;st.v=0;st.nx=q===last?-1:st.nx+1;st.dw=q===last?9:8;st.door=0;this.want=0;o.say(q===last?'그린델발트역, 종점이에요':`${q.ko}역이에요`)}else{const j=Math.floor(st.s/12.5)!==Math.floor(n/12.5);if(j&&st.v>2)o.snd.tick(130+Math.random()*30,.12*Math.min(1,st.v/9),.09);st.s=n}}
    else{st.dw=3;st.v=0}
    this.sway=st.v>.5?(Math.sin(st.s*.31)*.0030+Math.sin(st.s*.117)*.0035)*Math.min(1,st.v/9):damp(this.sway,0,2,dt);
    this.place(st.s);this.open(st.door||0);const c=this.cars[1];o.pos.copy(c.position);o.fwd.set(Math.sin(c.rotation.y),0,Math.cos(c.rotation.y));st.head=c.rotation.y;
    const g=document.querySelector('#rt'),t=st.out?'아이거 전망 광장까지 걷기':q?(st.dw>0?`${STOPS[STOPS.indexOf(q)-1]?.ko||'슈벤디'}역`:`다음 역 ${q.ko}`):'그린델발트역';this.show?.(q?(st.dw>0?Math.max(1,STOPS.indexOf(q)-1):STOPS.indexOf(q)):STOPS.length-1,st.dw>0||!q);if(this.told!==t){this.told=t;g.textContent=t}}
  /** out of the train: a point inside one of the cars moves to the nearest side, or up over the roof */
  clear(p){for(let i=0;i<3;i++){const g=this.cars[i],q=this.q??=new V3(),[z0,z1]=HULL.z[i];g.updateMatrixWorld(true);g.worldToLocal(q.copy(p));if(Math.abs(q.x)>=HULL.x||q.y>=HULL.y||q.z<=z0||q.z>=z1)continue;if(HULL.x-Math.abs(q.x)<HULL.y-q.y)q.x=q.x<0?-HULL.x:HULL.x;else q.y=HULL.y;p.copy(g.localToWorld(q))}return p}
  /** how far one has to go from t along d until the train lies behind, on a bend too */
  reach(t,d){let D=0;const Q=this.q2??=new V3(),out=x=>{Q.copy(t).addScaledVector(d,x);const a=Q.x,b=Q.y,c=Q.z;this.clear(Q);return Q.x===a&&Q.y===b&&Q.z===c};for(let x=48;x>0;x-=1.5)if(!out(x)){let a=x,b=x+1.5;for(let i=0;i<5;i++){const m=(a+b)/2;out(m)?b=m:a=m}D=b;break}return D}
  camera(cam,st,dt){const por=cam.aspect<.9,B=this.cars[1],C=this.cars[2],snap=st.snap,view=st.view;let fov;const drag=st.drag;
    this.rider.root.visible=view===2;
    // the last picture: from the promenade across the track, the train in front of the hotels
    if(view<2&&!(st.done&&view===0)){const e=view?CAB:EYE,car=view?C:B;car.updateMatrixWorld(true);const p=this.e.copy(e);if(view)p.z-=J;car.localToWorld(p);cam.position.copy(p);if(!drag&&view){st.free+=dt;if(st.free>1.6){st.yaw=damp(st.yaw,0,1.6,dt);st.pitch=damp(st.pitch,0,1.6,dt)}}
      const base=view?0:por?-.98:-.80,a=base+st.yaw,t=(view?-.07:-.02)+st.pitch,l=this.a.set(Math.sin(a)*Math.cos(t),Math.sin(t),Math.cos(a)*Math.cos(t)).transformDirection(car.matrixWorld);cam.up.set(0,1,0).transformDirection(car.matrixWorld).lerp(this.b.set(0,1,0),.5).normalize();cam.lookAt(this.b.copy(p).add(l));fov=(por?78:view?62:66)*(st.zoom1||1);cam.near=.06}
    else{const end=st.done&&view===0,k=st.zoom||1,R=this.rail,s=st.s;let D,el,a,t=this.a;
      if(end){R.at(s-13,0,2.6,t);const p=R.at(s+(por?13:9.5),por?-13:-11.5,4.4,this.e),d=p.sub(t);D=d.length()*k;el=Math.asin(d.y/d.length())-st.pitch;a=Math.atan2(d.x,d.z)+st.yaw}
      else{const h=C.rotation.y;R.at(s-9,0,2.1,t);D=(por?27:21)*k;el=.26-st.pitch;a=h+.62+st.yaw}
      el=Math.max(-.12,Math.min(1.25,el));D=Math.max(D,this.reach(t,this.e.set(Math.sin(a)*Math.cos(el),Math.sin(el),Math.cos(a)*Math.cos(el))));const p=this.b.set(t.x+Math.sin(a)*Math.cos(el)*D,t.y+Math.sin(el)*D,t.z+Math.cos(a)*Math.cos(el)*D);p.y=Math.max(p.y,height(p.x,p.z)+1.1);this.clear(p);
      if(snap||end&&!this.was)cam.position.copy(p);else{const m=9;cam.position.x=damp(cam.position.x,p.x,m,dt);cam.position.y=damp(cam.position.y,p.y,m*.7,dt);cam.position.z=damp(cam.position.z,p.z,m,dt);this.clear(cam.position)}this.was=end;cam.up.set(0,1,0);cam.lookAt(t);fov=por?72:54;cam.near=.25}
    if(!st.done)this.was=false;cam.fov=snap?fov:damp(cam.fov,fov,5,dt);cam.updateProjectionMatrix();cam.updateMatrixWorld();st.snap=false;st.to=null}
}
