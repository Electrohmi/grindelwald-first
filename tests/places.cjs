// The two places reached on foot. Walks both from end to end, then with a random stick: feet on the ground, never in the water or off the platform.
const {open}=require('./shot.cjs');(async()=>{const o=await open('q=low&dpr=1&sky=256',{width:844,height:390}),r=await o.p.evaluate(()=>{const G=window.G,{st,key}=G,out=[],ok=(n,v,x='')=>out.push((v?'PASS ':'FAIL ')+n+' '+x);document.querySelector('#load').hidden=true;
 const run=t=>{for(let i=0;i<t*60;i++){G.step(1/60);G.camera(1/60)}};
 for(const m of['lake','view']){G.start(m);const T=st.T,E=G.spots[m];ok(m+': starts',st.mode==='walk'&&st.spot===m,T.len.toFixed(0)+' m');
  let gap=0,jump=0,wet=9,low=9,py=null;const look=()=>{const g=E.floor(G.pos.x,G.pos.z,st.s);gap=Math.max(gap,Math.abs(G.pos.y-g));if(py!==null)jump=Math.max(jump,Math.abs(G.pos.y-py));py=G.pos.y;wet=Math.min(wet,G.shore(G.pos.x,G.pos.z));low=Math.min(low,G.cam.position.y-G.height(G.cam.position.x,G.cam.position.z))};
  st.view=0;key.run=1;let t=0;while(!st.done&&t<400){run(.05);t+=.05;st.cy=st.th;look()}key.run=0;
  ok(m+': can be walked to the end',st.done,t.toFixed(0)+' s running');ok(m+': feet on the ground, no jumps',gap<.2&&jump<.35,'gap '+gap.toFixed(2)+' step '+jump.toFixed(2));if(m==='lake')ok('lake: path stays dry',wet>.3,wet.toFixed(2)+' m from the water');ok(m+': camera above the ground',low>.3,low.toFixed(2));
  let bad=0,sd=7;wet=9;G.start(m);st.s=m==='lake'?300:E.sR-6;for(let i=0;i<500;i++){sd=(sd*16807)%2147483647;const u=sd/2147483647*6.283;key.ax=Math.sin(u);key.ay=Math.cos(u)*.6+.4;run(.2);const[lo,hi]=E.roam(st.s);wet=Math.min(wet,G.shore(G.pos.x,G.pos.z));if(!isFinite(G.pos.y+G.cam.position.x)||st.d<lo-.4||st.d>hi+.4)bad++;if(st.done){G.start(m);st.s=m==='lake'?100:E.sR}}key.ax=key.ay=0;
  ok(m+': random stick stays inside',!bad,bad);if(m==='lake')ok('lake: random stick never walks into the water',wet>.2,wet.toFixed(2))}
 G.start('lake');run(.2);G.render(.1);G.render(.1);ok('the lake mirrors',G.lakes.on);G.start('view');run(.2);G.render(.1);ok('no mirror is drawn elsewhere',!G.lakes.on);G.start('bike');run(.2);G.render(.1);ok('no mirror on the rides',!G.lakes.on);
 // every entry of the menu has its picture and starts
 return out});
 const pics=await o.p.evaluate(async()=>{document.querySelector('#bj').click();const L=[...document.querySelectorAll('#list button')];const bad=[];for(const b of L){const i=b.querySelector('img');try{await i.decode()}catch{bad.push(b.dataset.m)}}return[L.map(b=>b.dataset.m).join(' '),bad.join(' ')]});r.push((pics[1]?'FAIL ':'PASS ')+'menu pictures '+pics.join(' | missing: '));
 console.log(r.join('\n'));const e=o.log.filter(x=>!/ERR_FAILED|stall|PIXEL_UNPACK/.test(x));console.log(e.length?'FAIL console '+e[0]:'PASS no console errors');await o.close()})()
