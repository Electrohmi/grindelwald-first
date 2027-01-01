// keep.cjs : the sun's shadows with the still things kept (web/js/keep.js) against all drawn anew: does the picture stay the same while one rides on, and how much less is drawn?
const {open}=require('./shot.cjs');(async()=>{let bad=0;const o=await open('q=low&dpr=1&sky=64&h=12.5&w=clear&blur=0',{width:240,height:240});
 const r=await o.p.evaluate(()=>{const G=window.G,gl=G.R.getContext(),S=G.R.shadowMap,K=G.keep,w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,out=[];document.querySelector('#load').hidden=true;G.setAuto(true);
  const base=K.draw;let calls=0,tri=0;K.draw=function(...a){const i=G.R.info.render,c=i.calls,t=i.triangles;base.apply(S,a);calls+=i.calls-c;tri+=i.triangles-t};
  const shot=()=>{G.render(1e-6);const p=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,p);return p},diff=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>36)n++;return n/(w*h)*100};
  for(const[m,s]of[['cart',1300],['bike',2500],['walk',150],['gondola',1500]]){G.start(m);G.st.s=s;G.st.v=8;G.st.snap=true;const n0=K.drawn;calls=tri=0;const N=30;let d=0;
   const ride=()=>{G.step(1/60);G.camera(1/60)};
   for(let i=0;i<N;i++){for(let k=0;k<2;k++)ride();G.render(1/60)}const kept=[calls/N,tri/N/1e3],drawn=K.drawn-n0;
   const a=shot();G.sky.sun.castShadow=false;const none=shot();G.sky.sun.castShadow=true;K.stale=true;const b=shot();K.on=false;calls=tri=0;const c=shot();const full=[calls,tri/1e3];K.on=true;K.stale=true;
   out.push({m,old:+diff(a,b).toFixed(2),all:+diff(a,c).toFixed(2),none:+diff(a,none).toFixed(2),calls:[+kept[0].toFixed(0),full[0]],kTri:[+kept[1].toFixed(0),+full[1].toFixed(0)],drawn:drawn+'/'+N})}
  return{out,loose:G.scene.children.filter(c=>!c.userData.cell&&!K.fixed.includes(c)).flatMap(c=>{let n=0;c.traverse(q=>{if(q.isMesh&&q.castShadow&&q.visible)n++});return n?[(c.name||c.type)+':'+n]:[]})}});
 for(const q of r.out){const ok=q.all<Math.max(.8,q.none*.12)&&q.calls[0]<q.calls[1];bad+=!ok;console.log(ok?'PASS':'FAIL',q.m,`points that differ: ${q.all}% (after moving on ${q.old}%, without any shadow ${q.none}%), draw calls ${q.calls.join(' instead of ')}, thousand triangles ${q.kTri.join(' instead of ')}, kept map drawn ${q.drawn} pictures`)}
 if(process.argv[2])console.log(r.loose.join(' '));const e=[...new Set(o.log)].filter(x=>!/ERR_FAILED|stall|PIXEL_UNPACK|ReadPixels/.test(x));if(e.length){bad++;console.log(e.slice(0,4).join('\n'))}await o.close();process.exit(bad?1:0)})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
