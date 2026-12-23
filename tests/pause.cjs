// paused: a drag turns the view, the wheel zooms, and nothing else moves
const {open}=require('./shot.cjs');const M=(process.argv[2]||'bike,cart,walk,flyer,glider,gondola').split(',');(async()=>{const o=await open('q=low&dpr=.4&sky=256',{width:480,height:800}),p=o.p,E=(f,a)=>p.evaluate(f,a);let bad=0;const ok=(n,v)=>{console.log(v?'PASS':'FAIL',n);if(!v)bad++};
await E(()=>{document.querySelector('#load').hidden=true;window.__manual=false});
const get=()=>E(()=>{const d=G.pos.clone();G.cam.getWorldDirection(d);return{h:Math.atan2(d.x,d.z),y:d.y,s:G.st.s,t:G.st.t,d:G.cam.position.distanceTo(G.pos),op:getComputedStyle(document.querySelector('#stick')).opacity}});
for(const m of M){await E(m=>{G.setAuto(true);G.start(m);G.st.s=60},m);await p.waitForTimeout(1200);await p.click('#bp');await p.waitForTimeout(500);const a=await get();
 for(const[n,x,y]of[['middle',240,400],['over the stick',90,680]]){const b=await get();await p.mouse.move(x,y);await p.mouse.down();for(let i=1;i<=6;i++)await p.mouse.move(x+i*25,y-i*4);await p.mouse.up();await p.waitForTimeout(700);const c=await get();ok(`${m} paused: drag ${n} turns the view`,Math.abs(Math.sin((c.h-b.h)/2))>.2)}
 await p.waitForTimeout(3000);const c=await get();await p.waitForTimeout(2600);const e=await get();ok(`${m} view stays, ride stands still`,Math.abs(Math.sin((e.h-c.h)/2))<.02&&e.s===a.s&&e.t===a.t);if(process.env.V)console.log(a,c,e);
 if(m==='bike'){await p.mouse.move(240,400);await p.mouse.wheel(0,300);await p.waitForTimeout(2500);ok('wheel zooms while paused',(await get()).d>e.d*1.08);ok('controls step aside',+e.op===0);await p.screenshot({path:process.argv[3]||'pause.png'})}
 await p.click('#bp');await p.waitForTimeout(700);ok(`${m} goes on`,(await get()).t>e.t)}
console.log(bad?'FAILED '+bad:'all good');await o.close()})()
