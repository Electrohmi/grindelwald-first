// The sun's shadow map without drawing everything into it sixty times a second. What stands still (the squares of still.js, the trees) is drawn once into a map of its own and kept until the ride has moved on a few metres;
// in every picture that map is copied, and only what moves is drawn on top: rider, cars, cabins, cows, people.
// ?keep=0 draws everything every time, to compare. node tests/keep.cjs measures both.
import * as THREE from 'three';
import {U} from './world.js';
const LONG=90,nowhere={test:()=>false};
/** something the shadow pass can walk through like a scene, holding only some of its things */
const bag=()=>({visible:true,layers:nowhere,children:[],traverse(){}});
export class Keep{
  /** sun: the light whose map this is; fixed: () => what stands still beside the squares of still.js. Has to be made before anything else that reaches into the shadow pass (town.js) */
  constructor(R,sun,on){this.R=R;this.sun=sun;this.on=on;this.armed=false;this.stale=true;this.age=0;this.drawn=0;this.fixed=[];this.still=bag();this.live=bag();this.at=null;
    const S=R.shadowMap;this.draw=S.render;S.render=(l,scene,cam)=>{
      if(!this.armed||!l.includes(sun)){if(l.includes(sun))this.stale=true;return this.draw.call(S,l,scene,cam)}
      if(!S.autoUpdate&&!S.needsUpdate)return;const more=l.filter(q=>q!==sun);this.pass(S,scene,cam);if(more.length){S.needsUpdate=true;this.draw.call(S,more,scene,cam)}}}
  /** the middle of the shadow in the plane across the sunlight (a, b) and along it (d): stays where it was until the ride is `step` metres on. r: half the width of the map */
  hold(a,b,d,s,r){const step=r*.065,h=this.at;if(!this.on){U.uShC.value.set(0,0,0);return[a,b,d]}
    if(!h||this.stale||h.r!==r||Math.abs(a-h.a)>step||Math.abs(b-h.b)>step||Math.abs(d-h.d)>40||h.x!==s.x||h.y!==s.y){this.at={a,b,d,r,x:s.x,y:s.y};this.stale=true}
    const q=this.at;U.uShC.value.set((q.a-a)/(2*r),(q.b-b)/(2*r),step/(2*r));return[q.a,q.b,q.d]} // the rim thins out round the true middle, so it does not jump when the map does
  pass(S,scene,cam){const R=this.R,sh=this.sun.shadow;if(!sh.autoUpdate&&!sh.needsUpdate)return;
    const a=this.still.children,b=this.live.children;a.length=b.length=0;for(const o of scene.children)(o.userData.cell||this.fixed.includes(o)?a:b).push(o);
    if(this.stale||!sh.map||++this.age>=LONG){this.draw.call(S,[this.sun],this.still,cam);sh.needsUpdate=S.needsUpdate=true; // (age: should something fixed have changed after all, it shows within a second and a half)
      const w=sh.map.width;if(this.map?.width!==w){this.map?.depthTexture.dispose();this.map?.dispose();const d=new THREE.DepthTexture(w,w,THREE.UnsignedIntType);this.map=new THREE.WebGLRenderTarget(w,w,{depthTexture:d});R.initRenderTarget(this.map)}
      R.copyTextureToTexture(sh.map.depthTexture,this.map.depthTexture);this.stale=false;this.age=0;this.drawn++}
    // the pass begins by wiping the map: here it is given the kept one instead
    const wipe=R.clear;R.clear=()=>{R.copyTextureToTexture(this.map.depthTexture,sh.map.depthTexture);R.setRenderTarget(sh.map);wipe.call(R,true,false,false)};
    try{this.draw.call(S,[this.sun],this.live,cam)}finally{R.clear=wipe}}
}
