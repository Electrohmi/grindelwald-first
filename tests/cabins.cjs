// the row of cabins on one whole ride: nobody comes near the rider's cabin or another one, nobody jumps, and a pause stops them all
const {open}=require('./shot.cjs');(async()=>{const o=await open('q=low&dpr=.3&sky=128',{width:300,height:200});let bad=0;const ok=(n,v,x='')=>{console.log(v?'PASS':'FAIL',n,x);if(!v)bad++};
const r=await o.p.evaluate(async()=>{const G=window.G,V=G.pos.constructor,st=G.st,C=G.cable,out={near:1e9,own:1e9,jump:0,own2:0,time:0};window.__manual=true;G.start('gondola');G.step(1/60);
 const all=()=>{C.update(true,G.cam.position);const l=[];for(const m of C.drawn)for(let i=0;i<m.count;i++){const a=m.instanceMatrix.array;l.push([a[i*16+12],a[i*16+13],a[i*16+14]])}return l};
 const D=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);let was=all(),me=G.myCabin.position.toArray();out.count=was.length;const dt=1/30;
 for(let n=0;n<40000&&!st.done;n++){G.step(dt);out.time+=dt;const now=G.myCabin.position.toArray();out.own2=Math.max(out.own2,D(me,now));me=now;if(n%6&&st.s<C.len-60)continue;const l=all();for(const p of l){const d=D(p,me);if(d<out.own){out.own=d;out.at=st.s}}
  if(n%60===0)for(let i=0;i<l.length;i++)for(let j=0;j<i;j++)out.near=Math.min(out.near,D(l[i],l[j]));
  const k=n%6?1:st.s<C.len-60?6:1;if(was)for(const p of l){let m=1e9;for(const q of was)m=Math.min(m,D(p,q));if(k===1||n>6)out.jump=Math.max(out.jump,m)}was=l}
 out.done=st.done;window.__manual=false;const wait=ms=>new Promise(f=>setTimeout(f,ms));
 G.start('gondola');await wait(700);const a=C.T;await wait(700);out.runs=C.T-a;document.querySelector('#bp').click();await wait(300);out.paused=!!st.paused;const p=all();const t=C.T;await wait(1200);const q=all();out.still=C.T===t&&p.every((x,i)=>D(x,q[i])<1e-6);return out});
ok('the ride goes to the end',r.done,`${r.time.toFixed(0)} s, ${r.count} other cabins`);ok('no cabin comes near the rider\'s',r.own>3.2,`${r.own.toFixed(1)} m at ${r.at.toFixed(0)} m`);ok('no two cabins meet',r.near>3.2,r.near.toFixed(1)+' m');ok('no cabin jumps',r.jump<2.4&&r.own2<.6,`${r.jump.toFixed(2)} m in six steps, own ${r.own2.toFixed(2)} m in one`);
ok('they move while riding',r.runs>.05,r.runs.toFixed(2)+' s');ok('a pause stops every cabin',r.paused&&r.still);console.log(bad?'FAILED '+bad:'all good');await o.close();process.exit(bad?1:0)})().catch(e=>{console.log('FAIL',e.message);process.exit(1)})
