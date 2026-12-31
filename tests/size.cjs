// size.cjs : how many points does a picture have? As fine as the screen in a small window, never over 3.2 million in a large one, also after the window has changed
const S=require('./shot.cjs');(async()=>{let bad=0;const ok=(n,v)=>{console.log(v?'PASS':'FAIL',n);bad+=!v};
 const at=p=>p.evaluate(()=>{const G=window.G;G.pace.k=1;G.start('cart');dispatchEvent(new Event('resize'));const c=G.R.domElement;return{w:c.width,h:c.height,of:innerWidth*devicePixelRatio,least:G.pace.least,css:innerWidth}});
 const n=v=>`${v.w}x${v.h}, ${(v.w*v.h/1e6).toFixed(2)} million`;
 await Promise.all([['Mac',{width:1024,height:768},{deviceScaleFactor:2},'high'],['phone',{width:750,height:830},{deviceScaleFactor:2.6,hasTouch:true,isMobile:true},'low']].map(async([name,vp,opt,q])=>{const o=await S.open('sky=1024&q='+q,vp,opt);
  let v=await at(o.p);
  if(name==='phone')ok(`${name}: ${n(v)}, as before 1.4 a point of the window`,Math.abs(v.w/v.css-1.4)<.03);
  else{ok(`${name}, window: ${n(v)}`,Math.abs(v.w-v.of)<40);
   for(const[w,h]of[[1800,1040],[2560,1440]]){await o.p.setViewportSize({width:w,height:h});await o.p.waitForTimeout(300);v=await at(o.p);ok(`${name}, ${w}x${h}: ${n(v)}, least ${v.least.toFixed(2)}`,v.w*v.h<3.3e6&&v.w*v.h>2.9e6&&v.w*v.least>=Math.min(v.w,w)*.97)}
   await o.p.setViewportSize({width:1024,height:768});await o.p.waitForTimeout(300);v=await at(o.p);ok(`${name}, small again: ${n(v)}`,Math.abs(v.w-v.of)<40)}
  const e=o.log.filter(l=>!/GL Driver|ERR_FAILED|PIXEL_UNPACK/.test(l));ok(`${name}: no errors ${e.join().slice(0,300)}`,!e.length);await o.close()}));process.exit(bad?1:0)})();
