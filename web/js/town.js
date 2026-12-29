// From the station to the square one goes on foot, with walls and paving close by. There, and only there: the grain of asphalt and plaster (tools/detail.py), a second, sharp shadow round the walker, and calmer colours.
// Elsewhere uTown is 0: the shaders skip it all and the second shadow is not drawn.
import * as THREE from 'three';
import {V3,U} from './world.js';
/** the way from the platform to the railing of the square, and how far outside it all of this fades */
const BOX=[-1500,-1296,2112,2236],EDGE=45,smooth=t=>t*t*(3-2*t);
const near=(x,z)=>{const dx=Math.max(BOX[0]-x,0,x-BOX[1]),dz=Math.max(BOX[2]-z,0,z-BOX[3]);return smooth(Math.max(0,1-Math.hypot(dx,dz)/EDGE))};
export class Town{
  /** size: pixels of the sharp shadow; far: the light with the wide one; ?town=0 leaves everything as it was, to compare */
  constructor(R,far,size,on){this.on=on;this.far=far;this.R=R;this.half=22;this.k=0;this.n=0;
    const L=this.light=new THREE.DirectionalLight();L.castShadow=true;L.shadow.mapSize.set(size,size);const c=L.shadow.camera;c.left=c.bottom=-this.half;c.right=c.top=this.half;c.near=1;c.far=700;c.updateProjectionMatrix();U.uNearS.value.set(size,.012+this.half/size);
    // before the first sharp shadow: an empty one of the right kind. Without it a driver refuses to draw anything whose shader could ask for it
    {const e=new THREE.DepthTexture(1,1);e.compareFunction=THREE.LessEqualCompare;e.needsUpdate=true;U.tNear.value=e}
    // the light is not in the scene, which would make every shader reckon with a second sun: its shadow is drawn along with that of the first
    const S=R.shadowMap,draw=S.render;S.render=(l,s,cam)=>{if(this.k>0&&l.includes(far)){draw.call(S,[...l,L],s,cam);if(L.shadow.map)U.tNear.value=L.shadow.map.depthTexture}else draw.call(S,l,s,cam)}}
  /** before each picture: cam, what lies ahead, the direction of the sun, whether one is low enough to be in the streets */
  update(cam,fwd,sun,y,half){const p=cam.position,k=this.on&&sun.y>.05?near(p.x,p.z)*smooth(Math.max(0,Math.min(1,(y+45-p.y)/20))):0;this.k=k;U.uTown.value=k;const S=this.far.shadow;
    // while the sharp shadow does the work close by, or at a high frame rate (half), the wide one is drawn every other picture: what moves is then less than one of its points behind
    S.autoUpdate=k<.99&&!half||!S.map||!!(this.n++&1);if(!k)return;
    const L=this.light,h=this.half,t=2*h/L.shadow.mapSize.x,c=this.c??=new V3(),u=(this.u??=new V3()).set(0,1,0).cross(sun).normalize(),v=(this.v??=new V3()).copy(sun).cross(u);
    c.copy(p).addScaledVector(fwd,h*.62);c.y=y;const a=Math.round(c.dot(u)/t)*t,b=Math.round(c.dot(v)/t)*t,d=c.dot(sun); // steps of whole pixels: no crawling edges
    c.set(0,0,0).addScaledVector(u,a).addScaledVector(v,b).addScaledVector(sun,d);L.target.position.copy(c);L.position.copy(c).addScaledVector(sun,350);L.target.updateMatrixWorld();L.updateMatrixWorld();U.uNearM.value=L.shadow.matrix}
}
