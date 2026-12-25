// The Grindelwald Terminal and the two cableways that leave it: the tricable gondola to the Eiger Glacier and the gondola to Männlichen.
// The lines are those of swissTLM3D; the building comes from tools/vbahn.py.
import * as THREE from 'three';
import {W,V3,height} from './world.js';
import {merge,cull} from './veg.js';
import {box,bar,v3,paint} from './build.js';
import {later} from './models.js';
import {AREAS,plain,drape} from './roads.js';
const LINES=[ // rope height at the station, its middle in the mouth, distance between the two directions, towers every so many metres and how high, cabins: every so many metres, metres a second, size, colour
  {n:'3S-Bahn Eiger Express',y:952.4,k:4.6,far:3000,tower:[430,58],gap:310,v:8,w:2.7,l:4.5,h:2.7,c:0x23272b,rope:[-.42,.42]},
  {n:'Grindelwald-Männlichen',y:949.8,k:3.2,far:2400,tower:[210,22],gap:105,v:6,w:1.9,l:2.2,h:2.1,c:0xb3271f,rope:[0]}];
export function vbahn(scene){const P=paint(),lines=LINES.map(o=>line(scene,o,P));let t=0;const S=new V3(-2540,945,2140);
  const add=(g,range)=>{const m=new THREE.Mesh(merge(g.map(plain)),P);m.castShadow=m.receiveShadow=true;m.geometry.computeBoundingSphere();m.userData.range=range;cull.push(m);scene.add(m)};
  // the yard west of the halls and the forecourt between hall and car park, laid on the ground
  add([drape(AREAS[3][0],AREAS[3][1]),drape(AREAS[4][0],AREAS[4][1])],1500);
  return{lines,async load(R,cam){const m=await later('vbahn');m.position.set(-2500,936,2150);m.updateMatrixWorld(true);await R.compileAsync?.(m,cam,scene).catch(()=>{});scene.add(m);this.root=m},
    /** the cabins move with the game's own time and rest while it is paused */
    run(dt,me){t+=dt;const on=me.distanceToSquared(S)<3400**2;for(const l of lines){for(const m of l.meshes)m.visible=on;if(on)l.put(t)}}}}
function line(scene,o,P){const C=W.cables[o.n],a=v3(C[0][0],o.y,C[0][1]),b=v3(C[2][0],0,C[2][1]),d=b.clone().sub(a).setY(0).normalize(),r=v3(-d.z,0,d.x),at=(s,k=0,y=0)=>v3(a.x+d.x*s+r.x*k,y,a.z+d.z*s+r.z*k),far=o.far,N=[[0,o.y],[20,o.y]];
  const gnd=s=>{const p=at(s);return height(p.x,p.z)};for(let s=o.tower[0];s<=far+1;s+=o.tower[0])N.push([s,Math.max(gnd(s)+o.tower[1],0)]);
  // between towers the rope hangs through; towers grow until it clears woods and slopes
  const sag=l=>l*l*(o.rope.length>1?.00009:.00016),Y=s=>{let i=0;while(i<N.length-2&&N[i+1][0]<s)i++;const[p,q]=[N[i],N[i+1]],l=q[0]-p[0],t=Math.max(0,Math.min(1,(s-p[0])/l));return p[1]+(q[1]-p[1])*t-4*sag(l)*t*(1-t)};
  for(let k=0;k<40;k++){let ok=true;for(let i=1;i<N.length-1;i++)for(let s=N[i][0]+20;s<N[i+1][0];s+=20){const need=gnd(s)+Math.min(24,6+s*.05)-Y(s);if(need>0){ok=false;if(i>1)N[i][1]+=need*.5;N[i+1][1]+=need*.6+.2}}if(ok)break}
  const g=[];for(const k of[-1,1])for(const e of o.rope)for(let s=-6;s<far;s+=20){const s1=Math.min(far,s+20);g.push(bar(at(s,k*o.k+e,Y(s)),at(s1,k*o.k+e,Y(s1)),o.rope.length>1?.045:.03,0x2a2e32,4))}
  const mesh=(q,cast)=>{const m=new THREE.Mesh(merge(q.map(plain)),P);m.castShadow=!!cast;m.receiveShadow=!!cast;m.geometry.computeBoundingSphere();scene.add(m);return m};const meshes=[];meshes.push(mesh(g));
  const T=[],G=0x9aa4a8;for(const[s,y]of N.slice(2)){const h=y-gnd(s),q=at(s),w=o.k+1.6;
    if(o.rope.length>1){const f=(u,k,i)=>{const e=2.6+(1-u)*h*.085;return at(s+i*e,k*e,gnd(s)-1+u*(h+1))},n=Math.round(h/7);for(const k of[-1,1])for(const i of[-1,1])T.push(bar(f(0,k,i),f(1,k,i),.34,G,7));for(let j=0;j<n;j++){const u=j/n,v=(j+1)/n;for(const i of[-1,1]){T.push(bar(f(u,-1,i),f(v,1,i),.13,G,4),bar(f(u,1,i),f(v,-1,i),.13,G,4),bar(f(u,i,-1),f(v,i,1),.13,G,4),bar(f(u,i,1),f(v,i,-1),.13,G,4))}}}
    else T.push(bar(at(s,0,gnd(s)-1),at(s,0,y+.6),.62,G,12));
    T.push(bar(at(s,-w,y+1.1),at(s,w,y+1.1),.32,G,7));for(const k of[-1,1])T.push(bar(at(s-3,k*o.k,y+.25),at(s+3,k*o.k,y+.25),.2,0x5f686c,6),bar(at(s,k*o.k,y+.2),at(s,k*o.k,y+1.1),.16,G,6))}
  meshes.push(mesh(T,true));
  // a cabin: dark shell, glass all round, hanger and carriage
  const{w,l,h,c}=o,H=o.rope.length>1?3.3:2.6,X=[box(w,.55,l,0,-H-h+.28,0,c),box(w,.30,l,0,-H-.15,0,c),box(w-.12,h-.8,l-.12,0,-H-h/2+.1,0,0x2f4450)];for(const x of[-1,1])for(const z of[-1,1])X.push(box(.14,h-.4,.14,x*(w/2-.07),-H-h/2,z*(l/2-.07),c));for(const x of[-1,1])X.push(box(.05,h-.5,.09,x*w/2,-H-h/2,0,c),box(.03,.28,l*.7,x*(w/2+.01),-H-h+.33,0,0xe9e6de));
  X.push(box(.16,H-.2,.34,0,-H/2-.05,0,0x59646a),box(o.rope.length*.5,.3,1.7,0,.02,0,0x59646a));const n=Math.floor(far/o.gap),im=new THREE.InstancedMesh(merge(X.map(plain)),P,n*2);im.castShadow=true;im.frustumCulled=false;scene.add(im);meshes.push(im);
  const M=new THREE.Matrix4(),yaw=Math.atan2(d.x,d.z);
  return{meshes,Y,at,put(t){for(let i=0;i<n;i++)for(const k of[1,-1]){const s=((i+(k<0?.5:0))*o.gap+t*o.v)%(n*o.gap),u=k>0?s:n*o.gap-s,p=at(u,k*o.k,Y(u));M.makeRotationY(yaw).setPosition(p.x,p.y,p.z);im.setMatrixAt(i*2+(k<0?1:0),M)}im.instanceMatrix.needsUpdate=true}}}
