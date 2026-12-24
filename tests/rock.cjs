// The cliff walk: open towards the valley (no rock standing in front of the path) and head room above it, all the way.
const {open}=require('./shot.cjs');(async()=>{const o=await open('q=low&dpr=.5&sky=256',{width:400,height:300}),r=await o.p.evaluate(async()=>{const THREE=await import('three'),G=window.G,T=G.walk(),L=[],R=new THREE.Raycaster(),q=G.pos.clone(),d=q.clone(),bad=[],low=[];let n=0;
 G.start('walk');G.scene.updateMatrixWorld(true);G.scene.traverse(m=>{if(m.isMesh&&!m.isInstancedMesh&&/^cliff/.test(m.material.customProgramCacheKey?.()||''))L.push(m)});
 const hit=(v,far)=>{R.set(q,v.normalize());R.far=far;return R.intersectObjects(L,false)[0]};
 for(let s=20;s<T.len-2;s+=1.5){T.at(s,q);T.dir(s,d,1.5);q.y+=1.6;const x=d.z,z=-d.x,l=Math.hypot(x,z);n++;const up=hit(d.clone().set(0,1,0),1);if(up)low.push([+s.toFixed(0),+up.distance.toFixed(2)]);
  // the valley lies on the right hand going south
  let k=0;for(const e of[-.2,0,.25])if(hit(d.clone().set(-x/l,e,-z/l),14))k++;if(k>1)bad.push([+s.toFixed(0),k])}
 return{meshes:L.length,n,bad,low}});console.log(JSON.stringify(r));console.log((r.meshes&&!r.low.length?'PASS':'FAIL')+' head room');console.log((r.meshes&&!r.bad.length?'PASS':'FAIL')+' nothing stands between the path and the valley');await o.close()})()
