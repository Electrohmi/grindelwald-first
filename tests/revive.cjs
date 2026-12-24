// the graphics memory is taken away in the background: the page must load again by itself and go on from the same spot
const {open}=require('./shot.cjs');const MODES=process.argv[2]?.split(',')||['gondola','lake','bike','para'];(async()=>{let bad=0;const ok=(n,v,x='')=>{console.log(v?'PASS':'FAIL',n,x);if(!v)bad++};
await Promise.all(MODES.map(async M=>{const o=await open('q=low&dpr=.4&sky=256',{width:412,height:700}),p=o.p,E=(f,a)=>p.evaluate(f,a),up=()=>p.waitForFunction(()=>window.G,null,{timeout:150000,polling:300});
 const hide=v=>E(v=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>v});document.dispatchEvent(new Event('visibilitychange'))},v);
 // the way a player comes in: past the picture and the view from the air
 await E(()=>{window.__manual=false});await p.waitForFunction(()=>document.body.classList.contains('lift'),null,{timeout:60000});await E(()=>{window.__manual=true});
 const a=await E(M=>{G.setAuto(true);G.start(M);for(let i=0;i<600;i++){G.step(1/60);G.camera(1/60)}return[G.st.s,G.pos.x,G.pos.y,G.pos.z,G.st.t]},M);
 await hide(true);const lose=()=>E(()=>{window.__old=1;document.querySelector('#c').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()});await lose();await p.waitForTimeout(700);
 const c=await E(()=>({old:window.__old,cover:!document.querySelector('#load').hidden&&getComputedStyle(document.querySelector('#load .in')).opacity>.5,txt:document.querySelector('#load p').textContent}));
 ok(M+': covered, and waits while hidden',c.old&&c.cover,c.txt);
 await Promise.all([p.waitForNavigation({timeout:20000}),hide(false).catch(()=>{})]);await up();
 const b=await E(()=>({p:[G.st.s,G.pos.x,G.pos.y,G.pos.z,G.st.t],paused:G.st.paused,m:G.st.spot||G.st.mode,air:!!G.air.on,hud:!document.querySelector('#hud').hidden,load:document.querySelector('#load').hidden}));
 const d=Math.hypot(b.p[1]-a[1],b.p[2]-a[2],b.p[3]-a[3]);ok(M+': loaded again, same spot',b.m===M&&d<1.5&&Math.abs(b.p[4]-a[4])<.2,`${d.toFixed(2)} m off`);ok(M+': paused, no opening',b.paused&&!b.air&&b.hud&&b.load);
 ok(M+': has a picture',await E(()=>{G.render(.02);const g=G.R.getContext(),w=g.drawingBufferWidth,h=g.drawingBufferHeight,a=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,a);let n=0;for(let i=0;i<a.length;i+=4)if(a[i]+a[i+1]+a[i+2]>60)n++;return n/(w*h)})>.6);
 ok(M+': goes on',await E(()=>{G.setAuto(true);const s=G.pos.clone();document.querySelector('#bp').click();for(let i=0;i<120;i++){G.step(1/60);G.camera(1/60)}const d=G.pos.distanceTo(s);return d>.5&&d<80}));
 if(M===MODES[0]){await p.reload();await up();ok('an ordinary reload opens from the start',await E(()=>G.air.on))
  // lost in full view, again and again: lower quality, then a message instead of an endless loop
  for(let i=1;i<=3;i++){await E(()=>G.start('gondola'));await p.waitForTimeout(300);await Promise.all([p.waitForNavigation({timeout:20000}),lose().catch(()=>{})]);await up()}
  await lose();await p.waitForTimeout(1200);ok('stops after four losses in view',await E(()=>window.__old&&document.querySelector('#load p').textContent.includes('부족')))}
 const er=[...new Set(o.log)].filter(x=>!/ERR_FAILED|stall|PIXEL|ReadPixels|CONTEXT_LOST|Context Lost|context lost/i.test(x));ok(M+': no errors',!er.length,er.slice(0,3).join('\n'));await o.close()}));
console.log(bad?'FAILED '+bad:'all good')})()
