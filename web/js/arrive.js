// The end of the train ride: the doors open at Grindelwald, one gets up, goes down the steps and out, along the platform, past the station and the supermarket, over the crossings and on to the square with the Eiger.
import * as THREE from 'three';
import {V3,height} from './world.js';
import {Track} from './build.js';
import {WALK,CROSS,LOOK} from './center.js';
import {Walls} from './walls.js';
const damp=(a,b,k,d)=>a+(b-a)*(1-Math.exp(-k*d)),turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a)),ease=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)};
const AT=2718,NOSE=24.9,PACE=1.72;
/** the way through the middle car, in its own frame: from the seat to the aisle, down the steps, out at the door */
const CAR=[[-.80,6.01],[-.10,5.96],[0,5.3],[0,3.5],[0,2.4],[0,.9],[-.30,.22],[-.95,0],[-1.95,0]],DOOR=-1.33;
const stepY=z=>z>3.45?1.10:z>3.19?.95:z>2.93?.78:z>2.67?.61:.44;
export class Arrival{
  constructor({train,rail,cars,rider,snd}){Object.assign(this,{train,rail,cars,rider,snd});this.others=[];this.walls=new Walls();this.cross=CROSS.map(([a,b])=>cars.crossing(a,b))}
  /** the train stands at the end of the line: lay the way out from where its doors are now */
  plan(){const B=this.train.cars[1],R=this.rail,v=(x,z)=>new V3(x,0,z);B.updateMatrixWorld(true);const s=AT-NOSE,on=(a,d)=>R.at(a,d,0).setY(0);
    const lead=[on(s+1.2,2.9),on(s+4.5,3.35),on(s+13,3.35),on(2718,3.3),on(2724.5,2.4)],mine=[...CAR.map(([x,z])=>B.localToWorld(new V3(x,0,z)).setY(0)),...lead,...WALK.map(p=>v(...p))];
    const lay=P=>new Track(new THREE.CatmullRomCurve3(P,false,'centripetal').getPoints(P.length*14).map(p=>p.setY(0)));this.T=lay(mine);
    const out=B.localToWorld(new V3(DOOR,0,0));this.door=this.near(this.T,out);this.gates=this.find(this.T);
    // two more (folk.js) get off at the next door and go to the railing of the square, a little further on: between the mast of the sail and the bench
    const C=this.train.cars[2],w=C.localToWorld(new V3(DOOR+.35,0,6.8)).setY(0),x=C.localToWorld(new V3(-2.1,0,6.8)).setY(0),k=WALK.findIndex(p=>p[0]===-1328.6);this.others.forEach((o,i)=>{o.T=lay([w,x,on(2715,2.9),on(2719.5,3.1),on(2724.5,2.4),...WALK.slice(0,k).map(p=>v(...p)),v(-1327.6,2199.5),v(-1326.7,2205.2),v(-1323.8,2207.7),v(-1323.5,2210.6),v(...[[-1327.4,2213.9],[-1326.7,2215.4]][i%2])]);o.gates=this.find(o.T)})}
  /** under the glass roof of the platform (rail.js: from 2654 to 2720 along the line, 2.4 to 10.3 m beside it): along, beside, height of the rail */
  roof(x,z){const R=this.rail,e=R.at(2720,0,0,E),f=R.at(2690,0,0,F),s=2720+((x-e.x)*(e.x-f.x)+(z-e.z)*(e.z-f.z))/30,o=R.at(s,0,0,E),q=R.at(s,1,0,F);return{s,d:(x-o.x)*(q.x-o.x)+(z-o.z)*(q.z-o.z),y:o.y}}
  near(T,p){let b=1e9,u=0;for(let s=0;s<T.len;s+=.05){const q=T.at(s,A),d=Math.hypot(q.x-p.x,q.z-p.z);if(d<b){b=d;u=s}}return u}
  find(T){return CROSS.map(([a,b],i)=>[this.near(T,{x:a[0],z:a[1]}),this.near(T,{x:b[0],z:b[1]}),i])}
  /** what one stands on */
  floor(x,z,car){if(car){const p=car.worldToLocal(A.set(x,car.position.y,z));if(p.x>DOOR-.12)return car.position.y+stepY(p.z)}const R=this.rail,e=R.at(2729,0,0,A),f=R.at(2700,0,0,D),l=Math.hypot(e.x-f.x,e.z-f.z),along=((x-e.x)*(e.x-f.x)+(z-e.z)*(e.z-f.z))/l;return along<0?e.y+.352:height(x,z)+.034}
  begin(st,scene){this.plan();const R=this.rider.root;st.out=1;st.u=0;st.ot=0;st.up={k:1,b:{seat:.448}};st.kk=st.sm=st.ph=0;st.grade=0;st.fy=null;st.crane=0;st.wait=0;st.cy=null;st.yaw=st.pitch=0;this.look=null;scene.attach(R);this.head=this.train.cars[1].rotation.y;R.rotation.set(0,this.head,0);
    this.others.forEach((o,i)=>{o.u=0;o.v=0;o.ph=i*.4;o.wait=1.0+i*2.1;o.fy=null;o.root.visible=false;scene.add(o.root)})}
  end(){this.others.forEach(o=>{o.root.visible=false;o.root.removeFromParent()});this.cross.forEach(c=>c.on=false)}
  /** how far one may go now: at a street one waits until it is free, and the cars wait in turn */
  gate(G,u){for(const[a,b,i]of G){const c=this.cross[i];if(u<a-.2&&u>a-6)this.want.add(i);if(u>=a-.2&&u<b+.4)this.want.add(i);if(u<=a-.2&&u>a-1.4&&this.cars.busy(c))return a-.3}return 1e9}
  step(st,w,dt,o){const R=this.rider.root,B=this.train.cars[1],g=o.gait,T=this.T,rem=T.len-st.u;this.want=new Set();st.ot+=w;
    st.up.k=1-Math.max(0,Math.min(1,(st.ot-.5)/1.15));const f=ease(1-st.up.k);let v=0,H=R.rotation.y;
    if(f<1){B.localToWorld(R.position.set(-.96+.16*f,1.12,5.60+.41*f))}
    else{if(this.rider.kind!=='stand')this.rider.pose('stand'); // the rucksack goes on
      const inside=st.u<this.door+.6,stop=this.gate(this.gates,st.u);let to=inside?.95:PACE;to=Math.min(to,.30+rem*.9,Math.max(0,(stop-st.u)*2));if(stop-st.u<.05)to=0;if(rem<.03)to=0;st.pace=damp(st.pace||0,to,5,w);v=to?st.pace:0;st.waiting=stop<1e9&&v<.2;const u0=st.u;st.u=Math.min(T.len,st.u+v*w);T.at(st.u,R.position);const d=T.dir(Math.max(.3,Math.min(T.len-.3,st.u+.15)),D,.35);H=Math.atan2(d.x,d.z);if(rem<.6)H=LOOK;
      const y=this.floor(R.position.x,R.position.z,st.u<this.door+1?B:null);st.fy=st.fy==null||st.snapY?y:damp(st.fy,y,13,w);const e=st.u-u0;st.grade=damp(st.grade||0,e>.001?Math.max(-.3,Math.min(.3,(y-(this.ly??y))/e*.6)):0,6,w);this.ly=y;R.position.y=st.fy;
      if(st.out===1&&st.u>this.door-1.3){st.out=2;st.snap=true;st.yaw=st.pitch=0}if(st.out===2&&st.u>this.door+4.6){st.out=3;st.snap=true;st.yaw=st.pitch=0;st.cy=H}
      if(rem<9)st.crane=Math.min(1,st.crane+w*.16);if(rem<.05&&Math.abs(turn(R.rotation.y,LOOK))<.05&&st.crane>=1)o.finish()}
    R.rotation.y+=turn(R.rotation.y,H)*(1-Math.exp(-7*w));o.pos.copy(R.position);st.v=v;st.head=st.out===3||st.out===2?R.rotation.y:H;if(rem<.6)st.head=LOOK;o.fwd.set(Math.sin(st.head),0,Math.cos(st.head));if(!st.done&&v>.05)st.t+=0;
    st.kk=damp(st.kk||0,Math.min(1,v/.9),v>.3?9:7,w);const op=st.ph;st.ph=(st.ph+v*w/(g.walk.L*(this.rider.gr?.L||.82)))%1;if(v>.2&&Math.floor(op*2)!==Math.floor(st.ph*2))this.snd.tick(st.out===1?260+Math.random()*80:430+Math.random()*160,.12,.10);
    for(const p of this.others){if(p.u==null||(p.wait-=w)>0)continue;const T=p.T,left=T.len-p.u,stop=this.gate(p.gates,p.u);p.v=left<.03?0:damp(p.v,Math.min(p.pace,.3+left*.9,Math.max(0,(stop-p.u)*2)),6,w);p.u=Math.min(T.len,p.u+p.v*w);const q=T.at(p.u,p.root.position),d=T.dir(Math.max(.3,Math.min(T.len-.3,p.u)),D,.4),k=p.side*Math.min(1,p.u/6)*Math.min(1,(T.len-p.u)/3),to=left<.5?LOOK:Math.atan2(d.x,d.z);p.root.rotation.y=p.root.visible?p.root.rotation.y+turn(p.root.rotation.y,to)*(1-Math.exp(-7*w)):to;q.x+=d.z*k;q.z-=d.x*k;const y=this.floor(q.x,q.z,p.u<.9?this.train.cars[2]:null);p.fy=p.fy==null?y:damp(p.fy,y,13,w);q.y=p.fy;p.ph=(p.ph+p.v*w/(g.walk.L*(p.r.gr?.L||.82)))%1;p.root.visible=true}
    this.cross.forEach((c,i)=>c.on=this.want.has(i))}
  /** the captured gait, only for those who can be seen */
  pose(cam,g){for(const p of this.others){if(!p.root.visible||p.root.position.distanceTo(cam.position)>90)continue;p.root.updateWorldMatrix(true,false);p.root.getWorldQuaternion(p.r.rq??=new THREE.Quaternion());p.r.gait(g,p.ph,0,Math.max(.02,Math.min(1,p.v/.9)),0)}}
  camera(cam,st,dt){const por=cam.aspect<.9,R=this.rider.root,snap=st.snap,view=st.view,drag=st.drag;let fov,near=.25;const p=A,t=D;if(!drag){st.free+=dt;if(st.free>1.8&&!st.done){st.yaw=damp(st.yaw,0,1.5,dt);st.pitch=damp(st.pitch,0,1.5,dt)}}
    const eyes=st.out===1||view===1;R.visible=!eyes;cam.up.set(0,1,0);
    if(eyes){const k=st.up.k,q=k*k*(3-2*k);p.copy(R.position);p.y+=1.63-.39*q+(st.kk||0)*Math.sin(st.ph*12.57)*.012;const to=st.out===1&&k>.2?this.head-.80:st.head;st.cy=st.cy==null||snap&&st.out!==1?to:st.cy+turn(st.cy,to)*(1-Math.exp(-(st.out===1?3:4)*dt));const a=st.cy+st.yaw,l=(st.out===1?-.10:-.02)+st.crane*.16+st.pitch;p.x+=Math.sin(a)*.08;p.z+=Math.cos(a)*.08;cam.position.copy(p);cam.lookAt(t.set(p.x+Math.sin(a)*Math.cos(l),p.y+Math.sin(l),p.z+Math.cos(a)*Math.cos(l)));fov=(por?80:68)*(st.zoom1||1);near=.06}
    else if(st.out===2){this.rail.at(AT-NOSE+(por?6.6:5.6),por?4.9:4.7,2.0,p);cam.position.copy(p);t.copy(R.position);t.y+=1.05;if(snap||!this.look)this.look=t.clone();else this.look.set(damp(this.look.x,t.x,4,dt),damp(this.look.y,t.y,4,dt),damp(this.look.z,t.z,4,dt));const q=t.subVectors(this.look,p),a=Math.atan2(q.x,q.z)+st.yaw,l=Math.asin(q.y/q.length())+st.pitch;cam.lookAt(p.x+Math.sin(a)*Math.cos(l),p.y+Math.sin(l),p.z+Math.cos(a)*Math.cos(l));fov=por?68:54}
    else{const c=ease(st.crane),z=st.zoom||1,at=this.roof(R.position.x,R.position.z),open=ease((at.s-2723)/13),far=view===2?1.35+1.15*open:1; // from further away only once clear of the roof
      st.cy=st.cy==null||snap?st.head:st.cy+turn(st.cy,st.head)*(1-Math.exp(-(c?1.6:2.6)*dt));const a=st.cy+st.yaw,D0=((por?5.0:4.1)+1.5*c)*z*far,h=(1.95-.35*c)*(view===2?1.1+1.1*open:1),el=Math.max(-.25,Math.min(1.25,Math.atan2(h-.4,D0)-st.pitch));p.set(R.position.x-Math.sin(a)*Math.cos(el)*D0,R.position.y+.95+Math.sin(el)*D0,R.position.z-Math.cos(a)*Math.cos(el)*D0);p.y=Math.max(p.y,height(p.x,p.z)+.55);
      const under=q=>{let u=this.roof(q.x,q.z);if(at.s>2650&&u.s>2650&&u.s<2721){if(u.d<1.75&&at.d>1.9){const k=(at.d-1.75)/(at.d-u.d);q.x=R.position.x+(q.x-R.position.x)*k;q.z=R.position.z+(q.z-R.position.z)*k}q.y=Math.min(q.y,u.y+3.1)}};under(p); // never above the roof nor inside the train
      // nor inside a house: in at once when a wall comes between, out again slowly
      const eye=E2.copy(R.position);eye.y+=1.45;const k=this.walls.free(eye,p),L=eye.distanceTo(p);st.reach=snap||st.reach==null?k*L:Math.min(k*L,st.reach+dt*Math.max(2.5,L*.6));if(st.reach<L)p.lerpVectors(eye,p,st.reach/L);else st.reach=L;
      if(snap)cam.position.copy(p);else{const m=10;cam.position.set(damp(cam.position.x,p.x,m,dt),damp(cam.position.y,p.y,m*.7,dt),damp(cam.position.z,p.z,m,dt));under(cam.position);const q=this.walls.free(eye,cam.position);if(q<1)cam.position.lerpVectors(eye,cam.position,q)}if(cam.position.distanceTo(eye)<.75)R.visible=false; // too close to be anything but a back
      const ah=1.5+18*c;cam.lookAt(t.set(R.position.x+Math.sin(a)*ah,R.position.y+1.35+(por?5.2:6.4)*c,R.position.z+Math.cos(a)*ah));fov=(por?72:58)}
    cam.fov=snap?fov:damp(cam.fov,fov,4,dt);cam.near=near;cam.updateProjectionMatrix();cam.updateMatrixWorld();st.snap=false;st.to=null}
}
const A=new V3(),D=new V3(),E=new V3(),F=new V3(),E2=new V3();
