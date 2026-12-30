// pace.cjs : does web/js/pace.js find the right fineness for devices of different speed, and then leave it alone?
(async()=>{const{Pace,limit}=await import('data:text/javascript,'+encodeURIComponent(require('fs').readFileSync(__dirname+'/../web/js/pace.js','utf8')));let bad=0;const ok=(n,v)=>{console.log(v?'PASS':'FAIL',n);bad+=!v};
 // a made-up device: every picture takes base ms, and px ms more at full fineness; the screen waits for its next change
 const run=(hz,base,px,o={},s=60)=>{const p=new Pace({least:.56,grass:.6,...o});p.hz=hz;let t=0,n=0,late=0,moves=0,phase=0;while(t<s){const ms=base*(.7+.3*p.g)+px*p.k*p.k,v=1000/hz,cost=Math.max(ms,v);phase+=cost;const shown=Math.max(v,Math.round(phase/v)*v);phase-=shown;t+=shown/1000;if(p.tick(shown/1000)&&t>s*.6)moves++;if(t>s*.6){n++;late+=shown/1000}}return{fps:n/late,k:p.k,g:p.g,lv:p.lv,moves}};
 let r=run(120,2,4);ok(`fast phone, 120 Hz: ${r.fps.toFixed(0)} fps at ${r.k.toFixed(2)}`,r.fps>117&&r.k===1);
 r=run(120,4,10);ok(`middling phone: ${r.fps.toFixed(0)} fps at ${r.k.toFixed(2)}, ${r.moves} late changes`,r.fps>108&&r.k>.56&&r.k<.8&&r.moves<8);
 r=run(120,9,30);ok(`slow phone: smallest picture, ${r.fps.toFixed(0)} fps, least grass`,r.k<=.561&&r.g<=.601&&r.lv===3);
 r=run(60,4,10);ok(`60 Hz screen: ${r.fps.toFixed(0)} fps, full fineness`,r.fps>58&&r.k===1);
 {const p=new Pace();p.hz=60;for(let i=0;i<400;i++)p.tick(1/120);ok('a browser that speeds up later is noticed: '+p.hz,p.hz===120)}
 {const p=new Pace({least:.5,grass:.6,set:{k:.7,g:.8}});ok('starts where it settled last time',p.k===.7&&p.g===.8)}
 {const p=new Pace({least:.56,grass:.6});p.hz=120;let t=0;while(t<30){t+=1/60;p.tick(1/60)}ok(`a browser that holds 60: goal ${p.goal}, fineness ${p.k}, grass ${p.g}`,p.goal===60&&p.k===1&&p.g===1)}
 for(const hz of[50,60,60.1,72,90,120,144,165]){const go=limit(60);let n=0,was=0,gap=0;for(let i=0;i<hz*20;i++){const t=5+i*1000/hz+Math.sin(i*7)*.3;if(!go(t,hz))continue;n++;if(i>9)gap=Math.max(gap,t-was);was=t}ok(`${hz} Hz screen: ${(n/20).toFixed(1)} pictures a second, longest wait ${gap.toFixed(1)} ms`,n/20<60.6&&n/20>Math.min(hz,60)-.6&&gap<1000/Math.min(hz,60)+1000/hz+1)}
 process.exit(bad?1:0)})();
