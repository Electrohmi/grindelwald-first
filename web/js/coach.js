// The first ride teaches itself: one thing at a time, on the screen, done by doing it. What has been learnt in one ride is not taught again in another.
import * as THREE from 'three';
const $=s=>document.querySelector(s),V=(x,y,z)=>new THREE.Vector3(x,y,z);
const HAND='<path d="M9 11V5.6a1.6 1.6 0 013.2 0V11m0-.8a1.5 1.5 0 013 0V12m0-.8a1.4 1.4 0 012.8 0v4.3c0 3.2-2.1 5.3-5.3 5.3-2.6 0-3.8-1-5.1-3l-2.4-3.7c-.9-1.5.9-2.8 2.1-1.6L9 14"/>',
  I={drag:HAND+'<path d="M5.5 5H2m0 0l1.6-1.6M2 5l1.6 1.6M16.500 5H21m0 0l-1.6-1.6M21 5l-1.6 1.6"/>',pinch:'<path d="M4 9V4h5M20 15v5h-5M4 4l6 6M20 20l-6-6"/>',side:'<circle cx="12" cy="12" r="4"/><path d="M5 8l-3.500 4L5 16M19 8l3.500 4L19 16"/>',up:'<circle cx="12" cy="14" r="4"/><path d="M8 6l4-3.500L16 6"/>',press:HAND+'<path d="M7 3.500L5.800 2.300M10.600 2V.8M14.200 3.500l1.200-1.200"/>',ok:'<path d="M5 12.500l4.500 4.500L19 7.500"/>'};
/** the summits one is asked to find */
const PEAKS=[{n:'아이거',p:V(-3524,3950,7163)},{n:'베터호른',p:V(4900,3680,400)}];
export class Coach{
  /** o: {cam, st, key, store, touch, tick(), say(text), peaks?} */
  constructor(o){Object.assign(this,o);this.el=$('#coach');this.aim=$('#aim');this.list=[];this.v=V();const T=this.touch,s=this.st,k=this.key,held=n=>dt=>k[n]?dt:0,b=n=>`#ctl [data-k=${n}]`,left=()=>k.ax>.35||k.l,right=()=>k.ax<-.35||k.r;
    // need: seconds (or parts) of really doing it; do(dt) tells how much was done in this frame
    this.S={
      look:{i:'drag',t:T?'화면을 밀어 둘러보세요':'마우스로 화면을 끌어 둘러보세요',d:()=>`화살표 쪽으로 돌려 ${this.peak.n}${this.peak.n==='아이거'?'를':'을'} 찾아보세요`,need:.45,go:()=>{this.turned=0;this.h=null;this.pick()},do:dt=>this.look(dt)},
      zoom:{i:'pinch',t:T?'두 손가락을 벌려 보세요':'마우스 휠을 굴려 보세요',d:()=>'가까이 당기거나 멀리 볼 수 있어요',need:1,go:()=>this.z=[s.zoom||1,s.zoom1||1],do:()=>Math.max(Math.abs(Math.log((s.zoom||1)/this.z[0])),Math.abs(Math.log((s.zoom1||1)/this.z[1])))>.12?1:0},
      view:{i:'press',at:'#bv',t:T?'눈 모양 단추를 눌러 보세요':'눈 모양 단추나 C를 눌러 보세요',d:()=>'안에서 볼지, 밖에서 볼지 바뀌어요',need:1,go:()=>this.w=s.view,do:()=>s.view!==this.w?1:0},
      warp:{i:'press',at:b('warp'),t:T?'4배 빨리를 눌러 보세요':'4배 빨리나 Shift를 눌러 보세요',d:()=>'오래 걸리는 곤돌라를 빨리 태워 줘요',need:1,if:()=>!(s.warp>1),do:()=>s.warp>1?1:0},
      trip:{i:'press',at:'#bj',t:'다른 탈거리는 여정에 있어요',d:()=>'마운틴 카트, 플라이어, 호수로 바로 갈 수 있어요',need:7,do:dt=>dt},
      steer:{i:'side',at:'#stick',t:T?'조이스틱을 왼쪽, 오른쪽으로 밀어 보세요':'A와 D를 번갈아 눌러 보세요',d:()=>'살짝 밀면 조금, 끝까지 밀면 크게 돌아요',need:2,go:()=>this.lr=[0,0],do:dt=>{const q=this.lr,o=q[0]+q[1];if(left())q[0]=Math.min(1,q[0]+dt*4);if(right())q[1]=Math.min(1,q[1]+dt*4);return q[0]+q[1]-o}},
      brake:{i:'press',at:b('brake'),t:T?'브레이크를 꾹 눌러 보세요':'스페이스를 꾹 눌러 보세요',d:()=>s.mode==='para'?'천천히 날고, 땅에 닿기 직전에는 사뿐히 내려앉아요':'급커브 앞에서는 미리 속도를 줄이세요',need:.6,do:held('brake')},
      kick:{i:'press',at:b('kick'),t:T?'발 구르기를 눌러 보세요':'W를 눌러 보세요',d:()=>'평평한 길에서는 땅을 차고 나아가요',need:.4,do:held('kick')},
      rew:{i:'press',at:b('rew'),t:T?'되감기를 꾹 눌러 보세요':'Z를 꾹 눌러 보세요',d:()=>'지나친 곳으로 되돌아갈 수 있어요',need:.6,do:held('rew')},
      auto:{i:'press',at:'#au',t:'손을 놓고 싶으면 자동을 켜세요',d:()=>'알아서 가니 풍경만 봐도 돼요',need:7,if:()=>$('#au').getAttribute('aria-pressed')!=='true',do:dt=>$('#au').getAttribute('aria-pressed')==='true'?7:dt},
      walk:{i:'up',at:'#stick',t:T?'조이스틱을 위로 밀어 걸어 보세요':'W를 눌러 걸어 보세요',d:()=>'보고 있는 쪽으로 걸어가요',need:1.2,do:dt=>k.ay>.25||k.go?dt:0},
      run:{i:'press',at:b('run'),t:T?'걸으면서 달리기도 눌러 보세요':'W와 Shift를 함께 눌러 보세요',d:()=>'누르고 있는 동안 달려요',need:.8,do:dt=>k.run&&(k.ay>.25||k.go||s.v>.5)?dt:0},
      tuck:{i:'press',at:b('tuck'),t:T?'웅크리기를 꾹 눌러 보세요':'스페이스를 꾹 눌러 보세요',d:()=>'몸을 웅크리면 더 빨라져요',need:.6,do:held('tuck')},
      arms:{i:'press',at:b('tuck'),t:T?'팔 벌리기를 꾹 눌러 보세요':'스페이스를 꾹 눌러 보세요',d:()=>'독수리처럼 두 팔을 활짝 펴요',need:.6,do:held('tuck')}};
    this.plan={train:['look','view','warp','trip'],gondola:['look','zoom','view','warp','trip'],walk:['walk','look','run','auto'],cart:['steer','brake','look','rew','auto'],bike:['steer','kick','brake','rew','look','auto'],flyer:['tuck','look'],glider:['look','arms'],para:['steer','look','brake','auto']};
    $('#cn').onclick=()=>this.skip();$('#cs').onclick=()=>{this.known.off=1;this.save();this.stop();this.say('설정에서 언제든 다시 배울 수 있어요')}}
  get known(){return this.k??=this.store.get('learnt',{})}
  save(){this.store.set('learnt',this.known)}
  again(){this.k={};this.save();this.start()}
  start(){this.stop();const m=this.st.mode;if(this.known.off||!this.plan[m])return;this.list=this.plan[m].filter(n=>!this.known[n]&&this.S[n].if?.()!==false);this.n=0;this.wait=.6}
  stop(){this.list=[];this.cur=null;this.hide()}
  /** past this one thing, which is not asked again */
  skip(){if(!this.shown||!this.cur)return;if(!this.ok){this.known[this.list[this.n]]=1;this.save()}this.ok=0;this.aim.hidden=true;this.n++;this.next(true)}
  hide(){if(!this.shown)return;this.shown=false;this.el.hidden=this.aim.hidden=true;document.body.classList.remove('coach');this.mark(null)}
  mark(q){document.querySelectorAll('.hint').forEach(e=>e.classList.remove('hint'));if(q)$(q)?.classList.add('hint')}
  ready(){const s=this.st;return s.mode==='gondola'?s.s>70:s.mode==='train'?s.v>4:s.mode==='para'?s.f?.k===1:true}
  show(){const n=this.list[this.n],c=this.cur=this.S[n];this.got=this.idle=0;this.ok=0;c.go?.();this.draw(c);this.shown=true;this.el.hidden=false;document.body.classList.add('coach');$('#toast').classList.remove('on')}
  draw(c){this.el.classList.toggle('ok',!!this.ok);$('#ci').innerHTML=I[this.ok?'ok':c.i];$('#ct').textContent=this.ok?'좋아요':c.t;$('#cd').textContent=this.ok?'':c.d();$('#cp').innerHTML=this.list.map((_,i)=>`<i class="${i<this.n?'on':i===this.n?'at':''}"></i>`).join('');this.mark(this.ok?null:c.at)}
  /** once a frame while a ride is on; the ride goes on meanwhile */
  update(dt){if(!this.list.length)return;const s=this.st;if(s.done){this.stop();return}if(this.wait>0){this.wait-=dt;return}if(!this.cur){if(this.ready())this.show();return}
    if(!this.shown){this.shown=true;this.el.hidden=false;document.body.classList.add('coach');this.draw(this.cur)}
    const c=this.cur;if(this.ok){this.ok-=dt;if(this.ok<=0){this.ok=0;this.n++;this.next()}return}
    const g=c.do(dt);this.got+=g;this.idle=g>0?0:this.idle+dt;this.el.style.setProperty('--p',Math.min(1,this.got/c.need));this.point(c===this.S.look);
    if(this.got>=c.need){this.known[this.list[this.n]]=1;this.save();this.ok=.9;this.aim.hidden=true;this.tick();this.draw(c)}
    else if(this.idle>25){this.n++;this.aim.hidden=true;this.next()}} // not wanted just now: it is asked again on another ride
  next(quiet){if(this.n<this.list.length){this.show();return}const all=this.list.every(n=>this.known[n]);this.stop();if(all&&!quiet)this.say('다 배웠어요. 이제 마음껏 즐겨 보세요')}
  /** the ride is standing still or something lies over it */
  rest(){this.hide()}
  /** where a summit lies from here: across the picture (-1..1 is inside), and whether in front */
  at(p){const v=this.v.copy(p).applyMatrix4(this.cam.matrixWorldInverse),z=v.z;const x=v.x,y=v.y;v.applyMatrix4(this.cam.projectionMatrix);return z<0?[v.x,v.y,true]:[x>0?9:-9,y,false]}
  pick(){const L=PEAKS.map(q=>[q,Math.abs(this.at(q.p)[0])]).sort((a,b)=>a[1]-b[1]);this.peak=(L.find(q=>q[1]>.55)||L[1])[0]} // the nearest one that is not in view already
  look(dt){const s=this.st,f=this.cam.matrixWorld.elements,h=Math.atan2(f[8],f[10]);if(s.drag&&this.h!=null)this.turned+=Math.abs(Math.atan2(Math.sin(h-this.h),Math.cos(h-this.h)));this.h=h;const q=this.at(this.peak.p);return this.turned>.2&&q[2]&&Math.abs(q[0])<.6&&Math.abs(q[1])<1.1?dt:0}
  point(on){const a=this.aim;a.hidden=!on;if(!on)return;const q=this.at(this.peak.p),w=innerWidth,h=innerHeight,inside=q[2]&&Math.abs(q[0])<.86&&Math.abs(q[1])<.9;a.classList.toggle('in',inside);a.classList.toggle('l',!inside&&q[0]<0);a.lastElementChild.textContent=this.peak.n;
    const low=h<=460,e=low?190:34,x=inside?(q[0]+1)*w/2:q[0]<0?e:w-e,y=inside?(1-q[1])*h/2:h*(low?.42:w<=720&&h>w?.58:.44);a.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`}
}
