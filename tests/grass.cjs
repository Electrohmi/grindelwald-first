// Grass must not blink or go bald. node grass.cjs [mode] [s] ; ROOT=other checkout to compare
const {open}=require((process.env.ROOT||__dirname+'/..')+'/tests/shot.cjs');(async()=>{const o=await open('q=mid&dpr=1&sky=256',{width:640,height:360});
const r=await o.p.evaluate(([mode,s0])=>{const G=window.G,gl=G.R.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,out={mode,s:s0};document.querySelector('#load').hidden=true;G.start(mode);const V=G.cam.position.constructor;
 for(const o of[G.bike,G.cart])o.root.traverse(q=>q.visible=false);G.scene.traverse(q=>{if(q.isLight)q.castShadow=false});
 const at=s=>{G.st.s=s;G.st.d=G.st.psi=G.st.v=0;G.step(1e-6);G.st.snap=true;G.camera(.016)},grab=()=>{G.clock.t=5;G.render(1e-6);const p=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,p);return p};
 // only the lower two thirds: meadow and road. lum differences above 20 count as visible
 const diff=(a,b)=>{let n=0,m=0;for(let y=0;y<h*.66|0;y++)for(let x=0;x<w;x++){const k=(y*w+x)*4;m++;if(Math.abs(a[k]*.3+a[k+1]*.59+a[k+2]*.11-b[k]*.3-b[k+1]*.59-b[k+2]*.11)>20)n++}return+(n/m*100).toFixed(2)};
 const rough=a=>{let s=0,n=0;for(let y=2;y<h*.60|0;y++)for(let x=2;x<w-2;x++){const L=(x,y)=>{const k=(y*w+x)*4;return a[k]*.3+a[k+1]*.59+a[k+2]*.11};const k=(y*w+x)*4;if(a[k+1]<a[k]*.98||a[k+1]<a[k+2]*1.25)continue;n++;s+=Math.abs(L(x,y)*4-L(x-1,y)-L(x+1,y)-L(x,y-1)-L(x,y+1))/4}return+(s/n).toFixed(2)};
 at(s0);for(let i=0;i<3;i++)grab();const base=grab();
 // 1 the same picture, but the grass laid out as if the viewer had just looked 40 degrees to the side
 {const g=G.grass,up=g.update,fr=G.frus;g.update=function(cam,f,...more){const c=cam.clone();c.rotateY(.7);c.updateMatrixWorld();const keep=cam.getWorldDirection;cam.getWorldDirection=t=>c.getWorldDirection(t);up.call(g,cam,f,...more);cam.getWorldDirection=keep};const b=grab();g.update=up;out['turning changes % of the meadow']=diff(base,b)}
 // 2 riding on 5 cm at a time: a pop is a step that changes far more than its neighbours
 {const D=[];let a=base;for(let i=1;i<=14;i++){at(s0+i*.05);const b=grab();D.push(diff(a,b));a=b}const q=[...D].sort((a,b)=>a-b);out['5 cm steps: median / worst %']=[q[7],q[13]]}
 // 3 strongest saving
 at(s0);G.grass.density(G.grass.ease?.3:.2);for(let i=0;i<120;i++)G.grass.ease?.(.1);const sav=(grab(),grab());out['texture of the meadow full / saving']=[rough(base),rough(sav)];G.grass.density(1);for(let i=0;i<120;i++)G.grass.ease?.(.1);
 const ms=[];for(let i=0;i<7;i++){const t=performance.now();grab();ms.push(performance.now()-t)}out.ms=Math.round(ms.sort((a,b)=>a-b)[3]);out.kTri=G.R.info.render.triangles/1000|0;out.tussocks=G.grass.sets.reduce((a,q)=>a+q.m.geometry.instanceCount,0);return out},[process.argv[2]||'bike',+(process.argv[3]||1700)]);
console.log(JSON.stringify(r));const e=[...new Set(o.log)].filter(x=>!/ERR_FAILED|stall|PIXEL/.test(x));if(e.length)console.log(e.slice(0,4).join('\n').slice(0,2000));await o.close()})()
