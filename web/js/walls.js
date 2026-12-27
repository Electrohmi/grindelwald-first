// Where the houses between the station and the square stand, for the camera behind the walker: a plan in squares of 25 cm, in each a bit for every metre of height that something solid takes up.
// Read once from what is drawn, a few milliseconds at a time, so that neither the ride nor the walk waits for it.
import * as THREE from 'three';
import {V3} from './world.js';
const X0=-1545,Z0=2065,NX=1180,NZ=860,C=.25,LOW=1031,GAP=.30,NOT=/^(floor|terrain|folk|crowd|rope|sky|grass|river|cloth)/;
export class Walls{
  constructor(){this.m=null}
  /** skip: what moves. The plan is used from the moment it is complete */
  async read(scene,skip){const m=new Uint32Array(NX*NZ),own=new Set(skip),L=[],box=new THREE.Box3(new V3(X0,LOW,Z0),new V3(X0+NX*C,LOW+32,Z0+NZ*C)),b=new THREE.Box3();scene.updateMatrixWorld(true);
    const go=o=>{if(own.has(o)||NOT.test(o.name))return;if(o.isMesh&&!o.isInstancedMesh&&!o.isSkinnedMesh&&!o.geometry.isInstancedBufferGeometry&&o.geometry.attributes.position&&!o.material.isShaderMaterial){const g=o.geometry;g.boundingBox||g.computeBoundingBox();if(b.copy(g.boundingBox).applyMatrix4(o.matrixWorld).intersectsBox(box))L.push(o)}for(const c of o.children)go(c)};go(scene);
    const p=[new V3(),new V3(),new V3()],put=(x,y,z)=>{const i=Math.floor((x-X0)/C),j=Math.floor((z-Z0)/C),h=Math.floor(y-LOW);if(i>=0&&j>=0&&i<NX&&j<NZ&&h>=0&&h<32)m[j*NX+i]|=1<<h};let t=performance.now();
    for(const o of L){const P=o.geometry.attributes.position,I=o.geometry.index,n=I?I.count:P.count,M=o.matrixWorld;
      for(let i=0;i<n;i+=3){if(!(i%192)&&performance.now()-t>5){await new Promise(r=>setTimeout(r,8));t=performance.now()}
        for(let k=0;k<3;k++)p[k].fromBufferAttribute(P,I?I.getX(i+k):i+k).applyMatrix4(M);const[a,b,c]=p;
        if(Math.max(a.x,b.x,c.x)<X0||Math.min(a.x,b.x,c.x)>X0+NX*C||Math.max(a.z,b.z,c.z)<Z0||Math.min(a.z,b.z,c.z)>Z0+NZ*C)continue;
        const u=a.distanceTo(b),v=a.distanceTo(c),w=b.distanceTo(c);if(Math.min(u,v,w)<.13)continue; // posts, railings and wires: the view passes them
        const s=Math.min(400,Math.ceil(Math.max(u,v,w)/.2));for(let q=0;q<=s;q++)for(let r=0;r<=s-q;r++){const f=q/s,g=r/s,h=1-f-g;put(a.x*h+b.x*f+c.x*g,a.y*h+b.y*f+c.y*g,a.z*h+b.z*f+c.z*g)}}}
    this.m=m}
  solid(x,y,z){const i=Math.floor((x-X0)/C),j=Math.floor((z-Z0)/C),h=y-LOW;if(i<0||j<0||i>=NX||j>=NZ||h<0||h>=32)return false;const m=this.m[j*NX+i];return m!==0&&(m&(1<<Math.floor(h)|1<<Math.max(0,Math.floor(h-GAP))|1<<Math.min(31,Math.floor(h+GAP))))!==0}
  /** how far one sees from a towards b before a wall comes, with room for the camera: 0 to 1 */
  free(a,b){if(!this.m)return 1;const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,l=Math.hypot(dx,dy,dz),f=Math.hypot(dx,dz)||1,nx=dz/f*GAP,nz=-dx/f*GAP;
    for(let s=.35;s<l+GAP;s+=.12){const k=s/l,x=a.x+dx*k,y=a.y+dy*k,z=a.z+dz*k;if(this.solid(x,y,z)||s>1&&(this.solid(x+nx,y,z+nz)||this.solid(x-nx,y,z-nz)))return Math.max(0,s-.45)/l}return 1}
}
