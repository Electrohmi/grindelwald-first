// Most of what stands in the landscape never moves. three.js would still work out where each of its two thousand pieces is, and whether it is in view, in every picture.
// Here they are sorted into squares: their place is worked out once, and a square out of sight costs one question instead of hundreds.
// Whatever moves carries userData.live and stays outside (tests/still.cjs finds one that was forgotten).
import * as THREE from 'three';
import {V3,U} from './world.js';
const SIDE=400,BIG=170,SEEN=1.3,none=()=>{},S=new THREE.Sphere(),B=new THREE.Box3(),D=new V3(),M=new THREE.Matrix4(),SC=new V3();
/** three.js makes a depth shader anew whenever one material goes back and forth between single things and sets of them: so the sets get their own, one for each side that is drawn */
const sets=[0,1,2].map(()=>new THREE.MeshDepthMaterial());
export class Still{
  constructor(scene){this.scene=scene;this.cells=new Map();this.list=[];this.n=0}
  /** take in everything that has been added to the scene since the last call */
  settle(){this.scene.traverse(q=>{if(!q.material)return;for(const m of[q.material].flat())if(m.transparent&&m.side===THREE.DoubleSide)m.forceSinglePass=true; // glass: front and back in one go
      if(!q.castShadow||q.customDepthMaterial||[q.material].flat().some(m=>m.alphaTest>0||m.alphaToCoverage||m.alphaMap))return;if(q.isInstancedMesh)q.customDepthMaterial=sets[[q.material].flat()[0].shadowSide??[q.material].flat()[0].side];else if(q.isSkinnedMesh||q.geometry.morphAttributes.position)q.customDepthMaterial=new THREE.MeshDepthMaterial()});
    for(const o of[...this.scene.children]){if(o.userData.cell||o.userData.live||o.isLight||o.isPoints||o===this.scene)continue;let ok=true;
      o.updateMatrixWorld(true);B.makeEmpty();
      o.traverse(q=>{if(q.isLight||q.userData.live||q.isSkinnedMesh)ok=false;if(!ok||!q.geometry)return;if(!q.frustumCulled||q.instanceMatrix?.usage===THREE.DynamicDrawUsage||q.geometry.isInstancedBufferGeometry){ok=false;return}
        if(q.isInstancedMesh&&!q.boundingSphere)q.computeBoundingSphere();if(!q.geometry.boundingSphere)q.geometry.computeBoundingSphere();S.copy(q.isInstancedMesh?q.boundingSphere:q.geometry.boundingSphere).applyMatrix4(q.matrixWorld);if(S.radius<0||!isFinite(S.radius)){ok=false;return}
        B.expandByPoint(D.copy(S.center).addScalar(S.radius));B.expandByPoint(D.copy(S.center).addScalar(-S.radius))});
      if(!ok||B.isEmpty())continue;
      const parts=[];o.traverse(q=>{if(!q.isMesh)return;let r=q.geometry.boundingSphere.radius;if(q.isInstancedMesh){let k=0;for(let i=0;i<q.count;i++){q.getMatrixAt(i,M);k=Math.max(k,M.getMaxScaleOnAxis())}r*=k}parts.push([q,2*r*q.matrixWorld.getMaxScaleOnAxis(),q.layers.mask])});
      const s=B.getBoundingSphere(new THREE.Sphere()),big=s.radius>BIG,key=big?'big'+o.id:Math.floor(s.center.x/SIDE)+','+Math.floor(s.center.z/SIDE);let c=this.cells.get(key);
      if(!c){const g=new THREE.Group();g.matrixAutoUpdate=false;g.updateMatrixWorld=none;g.userData.cell=true;this.scene.add(g);this.cells.set(key,c={g,box:new THREE.Box3(),s:new THREE.Sphere(),small:[],at:-1});this.list.push(c)}
      c.box.union(B);c.box.getBoundingSphere(c.s);c.at=-1;o.parent.remove(o);c.g.add(o);this.n++;c.small.push(...parts)}}
  /** before each picture. eye: the camera's place, fr: what it sees; at, sun, r: middle, direction and reach of the shadows, whose casters are wanted even behind the viewer */
  update(eye,fr,at,sun,r,seen=SEEN){for(const c of this.list){const s=c.s;let on=fr.intersectsSphere(s);
      if(!on){D.copy(s.center).sub(at);const t=Math.max(-350,Math.min(350,D.dot(sun)));on=D.addScaledVector(sun,-t).length()<r*1.42+s.radius}
      if(!(c.g.visible=on)||!c.small.length)continue;
      // what would be smaller than a point of the picture
      const d=Math.max(1,s.center.distanceTo(eye)-s.radius)*U.uPx.value*seen;if(Math.abs(d-c.at)<c.at*.04)continue;c.at=d;for(const[o,size,m]of c.small)o.layers.mask=size>d?m:0}}
}
