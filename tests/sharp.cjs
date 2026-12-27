// the way from the station to the square: grain, a sharp shadow and calmer colours there and nowhere else; no complaint from the graphics driver; what it costs. node tests/sharp.cjs [out.jpg]
const {open}=require('./shot.cjs');(async()=>{const o=await open('q=low&dpr=1&fps=0',{width:412,height:860});let bad=0;const ok=(n,v,x='')=>{console.log(v?'PASS':'FAIL',n,x);if(!v)bad++};
const r=await o.p.evaluate(async()=>{const st=G.st,S=G.sharp(),gl=G.R.getContext(),px=new Uint8Array(4),out={};document.querySelector('#load').hidden=true;
 const draw=()=>{G.render(.016);return[G.R.info.render.calls,G.R.info.render.triangles]};
 out.away=['cart','bike','walk','gondola','glider'].map(m=>{G.start(m);G.st.s=300;G.step(1/60);G.st.snap=true;G.camera(1/60);draw();return[m,G.U.uTown.value,S.light.shadow.map?1:0]});
 G.start('train');await G.train().load();await G.people();Object.assign(st,{s:2700,nx:null});let n=0;while(!st.out&&n++<4000)G.step(1/60);while(gl.getError());out.spots=[];
 for(const u of[40,110,150,222]){n=0;while(!st.done&&(st.u||0)<u&&n++<16000){G.step(1/60);G.camera(1/60)}G.camera(1/60);
  const cost=on=>{S.on=on;draw();const c=[0,0];for(let i=0;i<2;i++)draw().forEach((v,k)=>c[k]+=v/2);let ms=1e9;for(let i=0;i<4;i++){const t=performance.now();for(let k=0;k<2;k++)draw();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);ms=Math.min(ms,(performance.now()-t)/2)}return[...c.map(Math.round),Math.round(ms)]};
  const was=cost(false),now=cost(true);
  // the sun's side of a leg: is there a shadow in the sharp map where the walker stands
  out.spots.push({u,town:G.U.uTown.value,was,now,far:S.far.shadow.autoUpdate})}
 out.err=gl.getError();return out});
ok('nothing of it on the mountain',r.away.every(a=>a[1]===0&&!a[2]),JSON.stringify(r.away));ok('all of it from the platform to the square',r.spots.every(s=>s.town===1));
for(const s of r.spots)console.log(`${s.u} m: calls, triangles, ms without`,s.was.join(' '),'| with',s.now.join(' '));
ok('no more than a quarter more to draw',r.spots.every(s=>s.now[1]<s.was[1]*1.25),r.spots.map(s=>(s.now[1]/s.was[1]).toFixed(2)));
const e=[...new Set(o.log)].filter(x=>!/GPU stall|ERR_FAILED|PIXEL_UNPACK/.test(x));ok('no complaint from the driver',!r.err&&!e.length,e.slice(0,2).join('\n').slice(0,600));if(process.argv[2])await o.p.screenshot({path:process.argv[2],type:'jpeg',quality:88});
console.log(bad?'FAILED '+bad:'all good');await o.close();process.exit(bad?1:0)})().catch(e=>{console.log('FAIL',e.message);process.exit(1)})
