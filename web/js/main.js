import * as THREE from 'three';
import {TUNE,V3,U,W,load,tex,height,ground,shore,gravel,roadDist,paved,Terrain,farRing,bakeShade,Sky,sunDir} from './world.js';
import {Trees,Grass,rocks,cullProps,cull} from './veg.js';
import {railway,STOPS} from './rail.js';
import {Floor,rivers,stream} from './floor.js';
import {Train,FROM} from './train.js';
import {folk,seat as sitUp,size} from './folk.js';
import {Arrival} from './arrive.js';
import {survey,center,hotels} from './center.js';
import {roadworks,busBays,carParks} from './roads.js';
import {vbahn} from './vbahn.js';
import {Traffic} from './traffic.js';
import {houses} from './houses.js';
import {valley} from './village.js';
import {cableway,zipline,gliderLine,fences,cartStart,signpost,Track,cabin,v3,guard,edge,FENCE} from './build.js';
import {loadModels,reflect,Rider,Cart,Bike,Harness,Eagle,ANKLE,onBar,MODELS,later} from './models.js';
import {cliffLod,cliffWalk,walkCam,terraceCam} from './cliff.js';
import {Sound} from './audio.js';
import {Cows} from './cows.js';
import {Tape,Vhs} from './rewind.js';
import {Lakes,lakeWalk,firstView} from './places.js';
import {roofGrass} from './roof.js';
import {Wing,sites,begin,fly,target,lay,screened} from './para.js';
import {Snowfall,SKIES} from './weather.js';
import {keyboard,CAP} from './keys.js';
import {Air} from './air.js';
import {Coach} from './coach.js';
import {back,tight,revive} from './revive.js';
import {Town} from './town.js';
import {Spray} from './spray.js';
import {Still} from './still.js';
import {breath,wait} from './breath.js';
import {Stat} from './stat.js';
import {Pace,refresh,limit} from './pace.js';
import {Keep} from './keep.js';
import {Rush} from './rush.js';
import {shelter,buildBenches,benches,nearBench} from './hut.js';
const tape=new Tape(),vhs=new Vhs();

const $=s=>document.querySelector(s),P=new URLSearchParams(location.search);
const store={get(k,d){try{return JSON.parse(localStorage.getItem('gf.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('gf.'+k,JSON.stringify(v))}catch{}}};
/** pictures a second that are enough, whatever the screen could show */
const MOST=60;
const rate={on:store.get('fps',true),t:0,n:0}; // frames really drawn, twice a second; a gap (another tab) starts the count afresh
// ---- quality: chosen from the device, changeable in settings
const touch=matchMedia('(pointer:coarse)').matches,small=Math.min(screen.width,screen.height)<600;
const PRE={low:{photo:768,photoM:1024,photoN:1536,photoW:1024,ridge:[1300,4500,11000],nearLod:20,lod:150,sky:2048,grass:.55,nearTrees:160,treeR:42,branches:80,shadow:1024,near:1024,dpr:1.4,least:.8,treeK:.6,grassShadow:false,msaa:true,aniso:2},
  mid:{photo:768,photoM:2048,photoN:2048,photoW:1536,ridge:[1600,8500,17000],nearLod:26,lod:200,sky:3072,grass:.75,nearTrees:320,treeR:58,branches:110,shadow:1536,near:1280,dpr:1.6,least:.9,treeK:.8,grassShadow:true,msaa:true,aniso:4},
  high:{photo:1024,photoM:2048,photoN:2048,photoW:2048,ridge:[3200,11000,22000],nearLod:34,lod:260,sky:4096,grass:1,nearTrees:560,treeR:80,branches:150,shadow:2048,near:1536,dpr:2,least:1,treeK:1,grassShadow:true,msaa:true,aniso:8}};
// since every setting is held to 60 pictures a second and phones are to run cooler, a phone or tablet starts from 'auto' once; whatever is chosen after that stays
if(touch&&!store.get('cool',0)){store.set('cool',1);store.set('q','auto')}
let qName=P.get('q')||store.get('q','auto');if(!PRE[qName])qName='auto';if(tight)qName='low';const Q={...PRE[qName==='auto'?(small||touch?'low':'high'):qName]};TUNE.aniso=Q.aniso;TUNE.stones=P.get('ground')!=='0';if(P.has('dpr'))Q.dpr=Q.least=+P.get('dpr');if(P.has('sky'))Q.sky=+P.get('sky');

const canvas=$('#c');let R;
try{R=new THREE.WebGLRenderer({canvas,antialias:Q.msaa,powerPreference:'high-performance'})}catch(e){fail('이 브라우저에서는 3D 화면(WebGL2)을 열 수 없어요. 최신 크롬이나 사파리로 열어 주세요.');throw e}
R.capabilities.maxTextures=R.getContext().getParameter(35661); // the ground reads 13 pictures while it is coloured and 7 while it is shaped, which is allowed; three.js counts them together against the limit for one of the two and would warn thousands of times a minute
function fail(m){$('#load p').textContent=m;$('#bar').hidden=true}
revive(canvas,{state:()=>{const o={};for(const k of KEEP)o[k]=st[k];return{m:ready&&st.mode?cur():null,st:o,at:[pos.x,pos.z],p:air?.on?1:0}},
  stop(){ready=false;document.body.classList.remove('lift','ready','air');snd.update(0,{});if(air)air.el.hidden=true;$('#fade').classList.remove('on');$('#load').hidden=false;$('#load p').textContent='화면을 다시 불러오는 중'},
  fail(){fail('기기의 그래픽 메모리가 부족해요. 다른 탭을 닫고 새로고침해 주세요.')}});
const KEEP=['s','d','v','t','view','userView','pull','hold','rel','f','cy','hy','cut','done','free','psi','max','far','dw'];
/** back on the same spot after the page had to be loaded again; waits for the player to go on */
function resume(o){const k=o.st||{s:o.s,t:o.t};$('#load').hidden=true;document.body.classList.add('lift');start(o.m);for(const n in k)if(k[n]!=null)st[n]=k[n];st.done=false;if(st.mode==='walk'&&o.at){st.to=o.at;st.look=k.cy??null}st.snap=true;step(1/60,true);st.snap=true;camera(1/60);hud(1);pause(true);toast('이어서 하려면 재생을 누르세요')}
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;R.toneMapping=THREE.CustomToneMapping;R.toneMappingExposure=1.02;R.info.autoReset=false;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(58,1,.25,70000),snd=new Sound();
const sky=new Sky(R,Q),frus=new THREE.Frustum(),PM=new THREE.Matrix4();
let terrain,trees,grass,cable,walkT,zip,glide,herd,wing,field,ready=false;const roads={};

// ---- activities, in the order of the real day out
const ACT={
  train:{ko:'산악 열차',en:'Berner Oberland-Bahn',from:'슈벤디',to:'그린델발트',hint:'오른쪽 창으로 아이거가 다가와요. 화면을 끌어 둘러보세요'},
  gondola:{ko:'곤돌라',en:'Firstbahn',from:'그린델발트',to:'피르스트',hint:'화면을 끌어 풍경을 둘러보세요'},
  walk:{ko:'클리프 워크',en:'First Cliff Walk',from:'산책로 입구',to:'전망대',hint:'보이는 쪽이 앞이에요. 화면을 끌어 둘러보고, 두 손가락으로 확대해요'},
  flyer:{ko:'플라이어',en:'First Flyer',from:'피르스트',to:'슈렉펠트',hint:'몸을 웅크리면 더 빨라져요'},
  glider:{ko:'피르스트 글라이더',en:'First Glider',from:'슈렉펠트',to:'피르스트 → 슈렉펠트',hint:'독수리에 매달려 뒤로 끌려 올라갑니다. 꼭대기에서 툭 놓이면 급강하!'},
  cart:{ko:'마운틴 카트',en:'Mountain Cart',from:'슈렉펠트',to:'보르트',hint:'핸들은 직접 돌려야 해요. 급커브 앞에서는 브레이크를 잡으세요'},
  bike:{ko:'트로티바이크',en:'Trottibike',from:'보르트',to:'그린델발트',hint:'핸들은 직접 돌려야 해요. 오르막에서는 발 구르기를 누르세요'},
  para:{ko:'패러글라이딩',en:'First Paragliding',from:'피르스트',to:'보드미',hint:'날개가 머리 위로 올라오면 달려 나갑니다'}};
const ORDER=Object.keys(ACT);
const st={mode:null,s:0,v:0,d:0,psi:0,steer:0,t:0,run:false,done:false,paused:true,view:0,yaw:0,pitch:0,ph:0,warp:1,lean:0,bump:0,sw:0,swv:0,off:0,max:0,free:0};
const key={ax:0,ay:0,l:0,r:0,go:0,run:0,brake:0,kick:0,tuck:0,back:0,stop:0,hurry:0};let hour=store.get('hour2',12.5),assist=store.get('help',false),auto=store.get('auto',false),hiker,cart,bike,harness,eagle,myCabin;
const pos=new V3(),fwd=new V3(0,0,1),tmp=new V3(),was=new V3(),tmp2=new V3(),cp=new V3(),look=new V3();

class Road{constructor(n){const r=W.routes[n];this.r=r;this.n=n;this.T=new Track(r.x.map((x,i)=>v3(x,r.y[i],r.z[i])));this.len=this.T.len;const N=this.r.x.length;this.k=new Float32Array(N);
    const h=i=>{i=Math.max(1,Math.min(N-2,i));return Math.atan2(r.x[i+1]-r.x[i-1],r.z[i+1]-r.z[i-1])};for(let i=0;i<N;i++){let d=h(i+2)-h(i-2);while(d>Math.PI)d-=6.28318;while(d<-Math.PI)d+=6.28318;this.k[i]=d/8}}
  /** how much wider than the plain lane the road is here, on each side */
  extra(s){const e=this.r.ex;return e?e[Math.max(0,Math.min(e.length-1,Math.round(s/this.len*(e.length-1))))]:0}
  curv(s){const f=Math.max(0,Math.min(this.k.length-1.01,s/this.len*(this.k.length-1))),i=f|0;return this.k[i]+(this.k[i+1]-this.k[i])*(f-i)}
  place(s,d,o){this.T.at(s,o);this.T.dir(s,tmp2,3);const l=Math.hypot(tmp2.x,tmp2.z)||1;const nx=tmp2.z/l,nz=-tmp2.x/l;o.x+=nx*d;o.z+=nz*d;const a=Math.abs(d)-this.extra(s)*1.6;if(a>2.2){const k=Math.min(1,(a-2.2)/1.2);o.y=o.y*(1-k)+height(o.x,o.z)*k}return Math.atan2(tmp2.x,tmp2.z)}}

const SHORT={ko:'클리프 워크 숏패스',en:'First Cliff Walk',from:'식당 테라스',to:'전망대',hint:'테라스 난간이 열린 곳으로 나가면 바로 전망 데크예요'};
// places reached on foot, besides the cliff walk itself
const SPOT={short:SHORT,view:{ko:'피르스트 뷰 전망대',en:'First View',from:'계단',to:'전망대',hint:'계단을 올라 둥근 기둥을 따라 돌면 아이거와 베터호른이 차례로 보여요'},
  lake:{ko:'바흐알프 호수',en:'Bachalpsee',from:'산책로',to:'호수 위 굽잇길',hint:'길을 벗어나 풀밭과 물가 어디든 걸어 다닐 수 있어요. 벤치 옆에서는 앉기를 눌러 보세요'}};
const info=k=>SPOT[k]||ACT[k],act=()=>info(cur()),cur=()=>st.spot||st.mode,LIST=ORDER.flatMap(k=>k==='walk'?[k,...Object.keys(SPOT)]:[k]);let lakes;const spots={};
function start(mode){if(air?.on){air.hide();resize()}if(st.mode==='train'&&mode!=='train')st.view=0;const spot=SPOT[mode]?mode:null,short=spot==='short';if(spot)mode='walk';pause(false);Object.assign(st,{mode,short,spot,s:0,v:0,d:0,psi:0,steer:0,t:0,done:false,paused:false,yaw:0,pitch:0,ph:0,warp:1,lean:0,sw:0,swv:0,off:0,max:0,free:0,vx:0,vz:0,along:0,hit:0,sit:null,to:null,look:null,cut:false,snap:true,hy:null,ps:null,far:0,edge:0,gaze:null,halt:false,out:0,up:null,crane:0,nx:null});kb.clear();for(const k in key)key[k]=0;
  document.body.dataset.mode=mode;$('#menu').hidden=true;card(0);$('#hud').hidden=false;const a=act();$('#ttl').innerHTML=a.en.replace(/^(First)( .+)$/,'<em>$1</em>$2');$('#rt').textContent=`${a.ko} · ${a.from} → ${a.to}`;toast(a.hint);
  hiker.root.removeFromParent();st.pull=0;st.hold=0;st.rew=0;tape.clear();spray?.clear();st.dv=0;st.kk=0;st.sm=0;st.turn=st.spin=0;st.was=null;[cart,bike,harness,eagle,wing].forEach(o=>o.root.visible=false);field.show(mode==='para');myCabin.visible=false;hiker.b.head.scale.setScalar(1);hiker.gear(mode!=='walk'&&mode!=='gondola'&&mode!=='train');hiker.root.visible=true;hiker.root.position.set(0,0,0);hiker.root.rotation.set(0,0,0);
  const seat={cart:[cart,'sit',2],bike:[bike,'bike',2],flyer:[harness,'fly',0]}[mode];if(seat){seat[0].root.visible=true;seat[0].body.add(hiker.root);hiker.pose(seat[1]);st.v=seat[2]}
  if(mode==='glider'){eagle.root.visible=true;eagle.body.add(hiker.root);hiker.pose('fly');eagle.crew(hiker,i=>prone(i,0),0);st.s=glide.bot;st.pull=1}
  if(mode==='para'){wing.root.visible=true;wing.body.add(hiker.root);hiker.root.position.set(0,-.94,0);hiker.pose('para');st.f=begin(trees.cells);st.pd=1}
  if(mode==='walk'){scene.add(hiker.root);hiker.pose('stand')}
  if(mode==='gondola'){myCabin.visible=true;myCabin.door(0);myCabin.add(hiker.root);hiker.root.position.set(.42,-4.35,-.62);hiker.pose('bench');st.s=6;st.view=1}else if(st.view===1&&mode!=='gondola'&&!st.userView)st.view=0;
  if(mode==='train'){st.view=0;st.s=FROM;st.dw=0;st.door=0;train.board(hiker);people()}else train.leave();arrival?.end();
  controls();buildMap();shadowRange();coach.start();if(ready)step(1/60,true)}
/** the others on the train and on the square come the first time one takes the train */
let others=null;function people(){return others??=folk({scene,car:train.cars[1],cab:train.cars[2],arrival,R,cam}).catch(e=>{others=null;console.warn(e)})}
function finish(){if(st.done)return;st.done=true;snd.chime();const a=act(),b=store.get('best',{}),race=st.mode==='cart'||st.mode==='bike'||st.mode==='flyer',old=b[st.mode];let rec=false;if(race&&!st.cut&&(!old||st.t<old)){b[st.mode]=st.t;rec=true;store.set('best',b)}
  const lz=st.mode==='para'?paraEnd():null;const vis=store.get('seen',{});vis[cur()]=1;store.set('seen',vis);const nx=st.spot==='view'?'lake':ORDER[ORDER.indexOf(st.mode)+1];
  $('#res h2').textContent=lz?lz[0]:nx?`${a.to} 도착`:'그린델발트로 돌아왔어요';$('#resb').textContent=lz?lz[1]:st.mode==='train'?'마트가 있는 Eiger+ 앞 광장이에요. 정면에 솟은 절벽이 아이거 북벽이에요':race?`${fmt(st.t)}, 최고 ${Math.round(st.max*3.6)} km/h${rec?(old?`. 이전 기록보다 ${(old-st.t).toFixed(1)}초 빨라요`:'. 첫 기록이에요'):st.cut?'. 중간부터 달려서 기록에는 남지 않아요':`. 최고 기록은 ${fmt(old)}`}`:st.mode==='glider'?`놓이는 순간부터 최고 ${Math.round(st.max*3.6)} km/h까지 날았어요`:st.spot==='view'?'정면에 솟은 봉우리가 아이거, 왼쪽으로 돌아보면 베터호른이에요':st.mode==='walk'?'정면 오른쪽에 솟은 봉우리가 아이거예요':'해발 2,166 m, 그린델발트보다 1,100 m 높은 곳이에요';
  const n=$('#next');n.textContent=nx?nx==='walk'||nx==='lake'?`${info(nx).ko} 걸으러 가기`:`${ACT[nx].ko} 타러 가기`:'처음부터 다시';n.onclick=()=>go(nx||ORDER[0]);$('#again').onclick=()=>go(cur());$('#ds b').textContent=lz?lz[0]:nx?`${a.to} 도착`:'도착';setTimeout(()=>{if(st.done){card(2);n.focus({preventScroll:true});aside=setTimeout(()=>card(1),race?9000:5500)}},900)}
function paraEnd(){const f=st.f,d=Math.round(target({x:f.land[0],z:f.land[1]})),old=store.get('spot',null),soft=f.hit<1.7?'사뿐히 내려앉았어요':f.hit<3.2?'무난하게 내려앉았어요':'조금 쿵 하고 내려앉았어요';if(!st.cut&&(old==null||d<old))store.set('spot',d);
  return[d<70?'보드미 착륙':'무사히 착륙',`${soft}. 과녁에서 ${d<1000?d+' m':(d/1000).toFixed(1)+' km'}, 비행 ${fmt(st.t)}${old!=null&&d<old?`. 이전보다 ${old-d} m 더 가까워요`:old!=null&&d>old?`. 가장 가까웠던 착륙은 ${old} m`:''}`]}
/** the card on arrival: 0 away, 1 only a small tag under the dials so that the view is free, 2 open. It steps aside by itself, or as soon as one looks round */
let aside=0;function card(n){clearTimeout(aside);const r=$('#res');if(n<2&&r.contains(document.activeElement))document.activeElement.blur();r.hidden=!n;r.classList.toggle('min',n===1);if(n===1)$('#ds').style.top=Math.round($('#rem').parentElement.getBoundingClientRect().bottom+10)+'px';document.body.classList.toggle('end',n===2||(n===1&&st.mode!=='walk'))}
$('#rx').onclick=()=>card(1);$('#ds').onclick=()=>card(2);$('#res .card').addEventListener('pointerenter',()=>clearTimeout(aside));
const ends=()=>spots[st.spot]?.stop??st.T.len-2;
const go=(m,then)=>{const f=$('#fade');f.classList.add('on');setTimeout(async()=>{if(m==='train'&&!train.ready){toast('기차를 불러오는 중이에요');try{await train.load(R,cam)}catch{toast('기차를 불러오지 못했어요. 인터넷 연결을 확인해 주세요');f.classList.remove('on');return}}await tempo();start(m);pace.fresh();then?.();setTimeout(()=>f.classList.remove('on'),120)},280)};
const fmt=t=>`${Math.floor(t/60)}분 ${(t%60).toFixed(1).padStart(4,'0')}초`;
let toT;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toT);toT=setTimeout(()=>t.classList.remove('on'),4200)}

// ---- simulation
const damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
/** self-driving, off unless switched on in the settings: looks ahead, turns the same bar and pulls the same brake a player would */
function pilot(rd,o,cart){const look=3+st.v*.62;let k=0;for(let q=0;q<5;q++)k+=rd.curv(st.s+look*q/4)/5;const aim=k*1.1-(st.psi*1.5+st.d*.16)/Math.max(3,look),lock=o.lock/(1+Math.pow(st.v/o.soft,2)),w=Math.max(-1,Math.min(1,Math.atan(aim*o.base)/lock)),a=Math.abs(w);
  let lim=99;for(let q=0;q<st.v*2.2+4;q+=2)lim=Math.min(lim,Math.sqrt(4.6/Math.max(.004,Math.abs(rd.curv(st.s+q)))+4*q));return{w:Math.sign(w)*(Math.sqrt(.3844+1.52*a)-.62)/.76,brake:st.v>lim,kick:!!o.kick&&st.v<4.2}}
function drive(dt,rd,o){const T=rd.T,man=Math.max(-1,Math.min(1,key.l-key.r+(key.ax||0)));st.man=man||key.brake||key.kick?1.1:Math.max(0,(st.man||0)-dt);const ap=auto&&!st.man&&!st.done?pilot(rd,o):null,inp=ap?ap.w:man,_=st.apw=ap?ap.w:0,brk=key.brake||ap?.brake,kck=key.kick||ap?.kick;st.brk=brk;st.kick=kck;const sl=-T.dir(Math.min(rd.len-2,st.s),tmp,2).y,kap=rd.curv(st.s+st.v*.12),a=Math.abs(st.d),off=a>2.45;
  // the bar turns gradually and swings back to straight on release; nothing pulls the vehicle back to the road
  const back=inp*st.steer<0;st.steer+=Math.max(-1,Math.min(1,(inp-st.steer)*6))*(inp?(back?5.5:o.quick):4.2)*dt;st.steer=Math.max(-1,Math.min(1,st.steer));if(!inp&&Math.abs(st.steer)<.004)st.steer=0;
  let acc=9.81*sl*o.g-o.roll-o.drag*st.v*st.v;if(brk)acc-=o.brake;if(off){acc-=1.3+st.v*.26;st.off+=dt}
  if(o.kick&&kck&&st.v<7.5)acc+=3.6;const low=off?2.2:o.low;if(st.v<low&&!brk&&!st.done)acc=Math.max(acc,1.6);
  if(assist){let lim=99;for(let q=2;q<26;q+=3){const k=Math.abs(rd.curv(st.s+q)),c=Math.sqrt(6.4/Math.max(k,.004));lim=Math.min(lim,Math.sqrt(c*c+7*q))}if(st.v>lim)acc-=Math.min(7,(st.v-lim)*4)} // optional: brakes only, never steers
  if(st.done||st.s>rd.len-34){const rem=Math.max(.5,rd.len-3-st.s);acc=Math.min(acc,-st.v*st.v/(2*rem))}
  st.v=Math.max(0,st.v+acc*dt);if(brk&&st.v<.25)st.v=0;
  // bicycle model: bar angle and wheelbase give the turn, tyre grip caps it so a fast entry runs wide and scrubs speed
  const x=st.steer*(.62+.38*Math.abs(st.steer)),lock=o.lock/(1+Math.pow(st.v/o.soft,2)),want=st.v*Math.tan(x*lock)/o.base,cap=(off?4.6:o.grip)/Math.max(st.v,1.2);const turn=want/Math.pow(1+Math.pow(Math.abs(want)/cap,6),1/6);
  st.wheel=x*lock;st.yawv=turn;st.slip=Math.max(0,Math.abs(want)-cap*.96)*st.v;if(st.slip>0)st.v-=Math.min(2.6,st.slip*.5)*dt;
  const den=Math.max(.35,1-kap*st.d);st.psi+=(turn-kap*st.v*Math.cos(st.psi)/den)*dt;st.psi=Math.atan2(Math.sin(st.psi),Math.cos(st.psi));st.d+=st.v*Math.sin(st.psi)*dt;st.s+=st.v*Math.cos(st.psi)*dt/den;if(st.s<0)st.s=0;
  // fences and the edge of the verge: contact is measured at the outer side of the vehicle, front and rear
  const g=guard[rd.n],gi=Math.max(0,Math.min(g.length-1,Math.round(st.s/rd.len*(g.length-1))));for(const e of[1,-1]){const hw=o.half*Math.abs(Math.cos(st.psi))+o.long*Math.abs(Math.sin(st.psi)),fence=g[gi]&(e>0?1:2),ea=edge[rd.n][e>0?0:1],L=Math.min(ea[gi],ea[Math.min(ea.length-1,gi+2)],ea[Math.max(0,gi-1)])-hw;if(st.d*e>L){st.d=e*L;const into=Math.sin(st.psi)*e;
      if(into>0){const hit=into*st.v;if(fence&&hit>.9){snd.tick(300,.5,Math.min(.22,.05+hit*.05));st.shake=Math.min(.6,hit*.18)}st.v*=1-Math.min(.45,into*(fence?.55:.25));st.psi=e>0?-Math.min(.10,into*.25):Math.min(.10,into*.25);st.hit=(st.hit||0)+(fence&&hit>.9?1:0)}}}
  // turned right round or wedged: set the vehicle straight again
  if(Math.abs(st.psi)>1.9){st.psi=Math.sign(st.psi)*1.9;st.back=(st.back||0)+dt;if(st.back>1.2){st.psi=0;st.back=0;st.v=Math.min(st.v,2)}}else st.back=0;
  st.max=Math.max(st.max,st.v);if(!st.done)st.t+=dt;
  onRoad(rd);if(st.s>=rd.len-6||(st.s>rd.len-12&&st.v<.4))finish()}
/** position, heading and slope that follow from where the vehicle is on the road */
function onRoad(rd){const off=Math.abs(st.d)>2.45+rd.extra(st.s),h=rd.place(st.s,st.d,pos);st.head=h+st.psi;fwd.set(Math.sin(st.head),0,Math.cos(st.head));
  const e=.75,y1=rd.place(st.s+e,st.d,tmp)&&tmp.y||0;rd.place(st.s-e,st.d,look);st.grade=Math.atan2(y1-look.y,2*e);
  const rough=(off?.030:paved(pos.x,pos.z)?.0035:.007)*Math.min(1,st.v/7),q=st.s*2.3;st.bump=rough*(Math.sin(q)+.6*Math.sin(q*2.7+1)+.5*Math.sin(q*5.1))}
/** the tape runs backwards while the button is held; the clock keeps going, so a record stays a fair one */
function rewind(dt,rd){if(!st.rew){st.rew=1;stick.end();$('#toast').classList.remove('on');snd.tick(900,.25,.05)}const s=st.s;st.rewHead=!tape.play(st,dt);st.t+=dt;st.brk=st.kick=0;st.slip=0;onRoad(rd);return st.s-s}

/** how far one can walk to either side of the middle of the path: [valley side, rock side] */
function roam(s){if(st.spot&&!st.short)return spots[st.spot].roam(s);if(st.short){const D=walkT.short.deck,k=Math.max(0,Math.min(1,(D-2.5-s)/2));return[-.46-.44*k,.46+.44*k]}const k=Math.max(0,Math.min(1,(W.cliff.sec[0]-1.5-s)/3));return[-.46-.74*k,.46+.74*k]}
/** stand the vehicle on its wheels: every tyre touches the ground as drawn; pos keeps to the smooth line of the road so the view stays calm */
function settle(v){const R=v.root,s=Math.sin(st.head),c=Math.cos(st.head);if(!v.tyre){R.position.set(0,0,0);R.rotation.set(0,0,0);R.updateMatrixWorld(true);v.tyre=v.w.map(([o,r])=>{const p=o.getWorldPosition(new V3());return{x:p.x,z:p.z,r}})}
  for(const t of v.tyre){const X=pos.x+c*t.x+s*t.z,Z=pos.z-s*t.x+c*t.z;t.h=-1e9;for(let k=-4;k<=4;k++){const a=k*.12,e=Math.sin(a)*t.r;t.h=Math.max(t.h,ground(X+s*e,Z+c*e)+t.r*(Math.cos(a)-1))}}
  const F=v.tyre.filter(t=>t.z>0),B=v.tyre.filter(t=>t.z<=0),av=(L,k)=>L.reduce((a,t)=>a+t[k],0)/L.length,zf=av(F,'z'),zb=av(B,'z'),hb=av(B,'h'),g=(av(F,'h')-hb)/(zf-zb),an=Math.atan(g),y=hb-zb*g+av(v.tyre,'r')*(1-Math.cos(an));
  R.position.set(pos.x,y,pos.z);R.rotation.order='YXZ';R.rotation.set(-an,st.head,B.length>1?Math.atan((B[0].h-B[1].h)/(B[0].x-B[1].x)):0);const d=y-pos.y;st.oy=st.snap||st.oy==null?d:st.oy+(d-st.oy)*.06;pos.y+=st.oy}
// ---- getting out on First: the cabin rolls round the wheel at walking pace, the doors slide open, one gets up, steps out on the platform and walks down the steps and out to the square
const OUT=[[0,-4.15],[3.4,-5.0],[2.4,-6.3],[2.32,-7.4],[2.32,-9.6],[2.4,-11.6],[3.4,-14.6],[4.6,-19.6]],PFY=2167.32;
const hall=(e,s,o)=>{const q=cable.stations.at(-1),a=-Math.sin(q.yaw),b=-Math.cos(q.yaw);return o.set(q.x+a*e-b*s,0,q.z+b*e+a*s)}; // e: out along the rope, s: across it, the square lies at negative s
const hallY=(s,x,z)=>s>-6.28?PFY:s>-7.22?PFY+(s+6.28)*.766:s>-9.4?2166.6:Math.max(height(x,z),s>-9.6?2166.6+(s+9.4)*.65:s>-10.15?2166.47:s>-10.35?2166.47+(s+10.15)*.75:s>-11?2166.32:s>-11.3?2166.32+(s+11)*.6:0);
function alight(w){const R=hiker.root,ease=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)};if(!st.out){st.out=1;st.ot=0;st.up={k:1,b:{seat:.448}};st.view=0;st.yaw=st.pitch=0;st.snap=true;st.kk=st.sm=st.ph=0;st.crane=0;snd.tick(880,.25,.10);setTimeout(()=>snd.tick(660,.3,.10),220);toast('캐빈은 멈추지 않아요. 천천히 도는 동안 내려요')}
  const t=st.ot+=w;myCabin.door(ease((t-.3)/1.5)*(1-ease((t-9.5)/1.6)));st.up.k=1-Math.max(0,Math.min(1,(t-1.3)/1.1));let v=0,to=null;
  if(st.out===1){const f=ease(1-st.up.k),u=Math.max(0,t-2.5)*.95,a=Math.min(1,u/.56),b=Math.max(0,(u-.56)/1.3);R.position.set(.42-.52*a-1.32*b,-4.35,-.62+.46*f+.14*a);v=u>0?.95:0;if(u>0)to=-1.75;R.rotation.y=to==null?0:damp(R.rotation.y,to,7,w);
    if(b>=1){R.updateWorldMatrix(true,false);const p=R.getWorldPosition(new V3());scene.attach(R);R.rotation.set(0,st.head+R.rotation.y*0-1.57,0);const S=cable.stations.at(-1),A=-Math.sin(S.yaw),B=-Math.cos(S.yaw),dx=p.x-S.x,dz=p.z-S.z,e0=dx*A+dz*B;const P=OUT.map(([e,s],i)=>i?hall(e,s,new V3()):p.clone().setY(0));st.way=new Track(new THREE.CatmullRomCurve3(P,false,'centripetal').getPoints(90));st.u=0;st.out=2}}
  if(st.out>=2){const T=st.way,rem=T.len-st.u;v=Math.min(1.35,.25+rem*1.1);if(rem<.02)v=0;const o=st.u;st.u=Math.min(T.len,st.u+v*w);T.at(st.u,pos);const S=cable.stations.at(-1),A=-Math.sin(S.yaw),B=-Math.cos(S.yaw),dx=pos.x-S.x,dz=pos.z-S.z,s=-dx*B+dz*A,y=hallY(s,pos.x,pos.z);st.grade=damp(st.grade||0,v>.1?Math.max(-.28,Math.min(.28,(y-(st.fy??y))/Math.max(.004,st.u-o))):0,6,w);st.fy=pos.y=o?damp(st.fy,y,15,w):y;
    const d=T.dir(Math.max(.2,Math.min(T.len-.2,st.u)),tmp,.4),h=Math.atan2(d.x,d.z);R.position.copy(pos);R.rotation.y+=ang(R.rotation.y,h)*(1-Math.exp(-7*w));if(s<-8.3&&st.out===2){st.out=3;st.snap=true;st.yaw=st.pitch=0}if(st.out===3){st.head=Math.atan2(-B,A);fwd.set(Math.sin(st.head),0,Math.cos(st.head));if(rem<2.5)st.crane=Math.min(1,st.crane+w*.22);if(rem<.03)finish()}}
  if(st.out===1){R.updateWorldMatrix(true,false);R.getWorldPosition(pos)}
  st.kk=damp(st.kk||0,Math.min(1,v/.9),9,w);const g=W.gait,op=st.ph;st.ph=(st.ph+v*w/(g.walk.L*(hiker.gr?.L||.82)))%1;if(v>.2&&Math.floor(op*2)!==Math.floor(st.ph*2))snd.tick(st.out<3?300+Math.random()*90:420+Math.random()*160,.12,.10)}
function step(dt,force){const m=st.mode;if(!m)return;const w=dt*(m==='gondola'||m==='train'?st.warp:1);if(m==='train'){train.step(st,w,dt,{say:toast,snd,finish,pos,fwd,arrive(){arrival.begin(st,scene);buildMap();toast('종점이에요. 내려서 아이거가 보이는 광장까지 걸어가요')}});if(st.out)arrival.step(st,w,dt,{finish,pos,fwd,gait:W.gait});return}
  if(m==='cart'||m==='bike'){const rd=roads[m],C=m==='cart'?{g:.74,roll:.24,drag:.0046,low:4.2,brake:5.6,lock:.62,soft:7.5,base:1.32,quick:3.4,grip:8.6,half:.62,long:1.0}:{g:.60,roll:.14,drag:.0052,low:2.2,brake:5,lock:.66,soft:6.6,base:1.47,quick:3.2,grip:8.0,half:.36,long:.95,kick:1};const v=m==='cart'?cart:bike,rw=key.rew&&!st.done;let run;if(rw)run=rewind(dt,rd);else{if(st.rew){st.rew=0;snd.tick(500,.3,.06)}drive(dt,rd,C);run=st.v*dt}settle(v);if(rw)spray.clear();else spray.run(dt,st,pos,v,.45+.55*pace.g);
    const la=st.yawv*st.v;if(!rw)st.lean=damp(st.lean,Math.max(-.46,Math.min(.46,m==='cart'?la*.011:Math.atan(la/9.81)*.82)),7,dt);
    v.body.position.y=st.bump*(m==='cart'?1:.7);if(m==='cart'){v.body.rotation.z=st.lean*.35+st.bump*.8}else v.root.rotation.z=-st.lean;
    const k=m==='bike'&&st.kick&&st.v<7.4;if(!rw){st.kk=damp(st.kk||0,k?1:0,k?9:6,dt);if(st.kk>.02)st.ph+=dt*(5.2+st.v*.25)}v.set(run,m==='cart'?st.wheel*1.15:st.wheel*1.1);if(!rw){st.sm=damp(st.sm||0,st.steer,5,dt);if(!st.done)tape.record(st,dt)}}
  if(m==='gondola'){const L=cable.line;let near=1e9;for(const q of cable.stations)near=Math.min(near,Math.abs(q.s-st.s));if(Math.abs(cable.s-st.s)>.05)cable.put(st.s);if(!st.done)st.t+=w;cable.run(w);{const o=st.s,c=cable.s;if(c>o)st.s=c}const z=L.len-st.s;st.v=cable.pace(st.s);
    const d=tmp,p=cable.ring(st.s,tmp2,d);st.head=Math.atan2(d.x,d.z);fwd.set(Math.sin(st.head),0,Math.cos(st.head));st.sw=Math.sin(st.t*.9)*.012*(near<40?.3:1);myCabin.position.copy(p);myCabin.rotation.set(0,0,0);myCabin.rotation.order='YXZ';myCabin.rotation.y=st.head;myCabin.rotation.z=st.sw;myCabin.rotation.x=Math.sin(st.t*.7)*.01;pos.copy(p);pos.y-=3.1;if(z<7.6||st.out)alight(w);const g=cable.stations.find(q=>q.s>st.s-20);$('#rt').textContent=`다음 역 ${({Bort:'보르트',Schreckfeld:'슈렉펠트',First:'피르스트',Grindelwald:'보르트'})[g?.name]||'피르스트'}`}
  if(m==='flyer'){const L=zip.T;const sl=-L.dir(Math.max(2,Math.min(L.len-2,st.s)),tmp,2).y;let a=0;st.wait=(st.s<.5&&st.t<1.4);st.t+=st.done?0:dt;if(!st.wait){a=9.81*sl*1.25+(st.s<60?2.2:0)-(key.tuck?.0062:.0098)*st.v*st.v-.15;const rem=L.len-14-st.s;if(rem<150)a=Math.min(a,-(st.v*st.v-1)/(2*Math.max(1,rem-4)));st.v=Math.max(st.s>5&&rem>2?1.4:0,st.v+a*dt)}st.s+=st.v*dt;st.max=Math.max(st.max,st.v);if(st.s>L.len-16){st.v=0;finish()}
    const inp=Math.max(-1,Math.min(1,key.l-key.r+(key.ax||0)));st.swv+=(-st.sw*5.5-st.swv*.55+inp*1.5+Math.sin(st.t*1.7)*.10*Math.min(1,st.v/12))*dt;st.sw+=st.swv*dt;L.at(st.s,pos).addScaledVector(zip.side,1.05);const d=L.dir(Math.max(2,Math.min(L.len-2,st.s)),tmp,2);st.head=Math.atan2(d.x,d.z);fwd.set(Math.sin(st.head),0,Math.cos(st.head));
    harness.root.rotation.order='YXZ';harness.root.rotation.set(Math.max(-.3,Math.min(.3,-a*.05))+.05,st.head,st.sw);tmp.set(0,-2.25,0).applyEuler(harness.root.rotation);harness.root.position.copy(pos).add(tmp);pos.copy(harness.root.position);pos.y+=.2;st.kk=damp(st.kk||0,key.tuck?1:0,5,dt)}
  if(m==='glider'){const L=glide.T,top=glide.top,bot=glide.bot;st.t+=st.done?0:dt;let a=0;const v0=st.dv||0;
    if(st.pull===1){const go=st.t>1.6,up=st.s-top;if(go){const tv=Math.min(20,Math.sqrt(2*3.2*Math.max(0,up))+.3);a=Math.max(-7,Math.min(3.4,(tv-st.v)*4));st.v+=a*dt;st.s-=st.v*dt;if(up<.25){st.v=0;st.pull=2;st.hold=2.2;snd.tick(240,.5,.12);st.shake=.25;toast('…')}}a=-a}
    else if(st.pull===2){st.hold-=dt;if(st.hold<=0){st.pull=3;st.rel=0;snd.tick(900,.6,.05);snd.tick(180,.6,.22);st.shake=.8;toast('놓았다!')}}
    else{st.rel+=dt;const sl=-L.dir(Math.max(2,Math.min(L.len-2,st.s)),tmp,2).y;a=9.81*sl*1.05+(st.rel<1.1?2.6:0)-.0072*st.v*st.v;const rem=bot-st.s;if(rem<150)a=Math.min(a,-(st.v*st.v-1)/(2*Math.max(1,rem-3)));st.v=Math.max(rem>1.5?1.2:0,st.v+a*dt);st.s+=st.v*dt;st.max=Math.max(st.max,st.v);if(rem<1.6){st.v=0;finish()}}
    const inp=Math.max(-1,Math.min(1,key.l-key.r+(key.ax||0)));st.swv+=(-st.sw*4.2-st.swv*.6+inp*1.1+Math.sin(st.t*1.5)*.10*Math.min(1,st.v/12))*dt;st.sw+=st.swv*dt;st.pw=damp(st.pw||0,Math.max(-.22,Math.min(.22,-a*.030)),3,dt);
    const d=L.dir(Math.max(2,Math.min(L.len-2,st.s)),tmp,2),gr=Math.asin(d.y);st.head=Math.atan2(d.x,d.z);fwd.set(Math.sin(st.head),0,Math.cos(st.head));L.at(st.s,eagle.root.position);eagle.root.position.y+=.0;eagle.root.rotation.order='YXZ';eagle.root.rotation.set(-gr*.75+st.pw,st.head,st.sw);
    eagle.flap(Math.sin(st.t*2.3)*.03+Math.min(.10,st.v*.003)*Math.sin(st.t*7.1)*.4+st.v*.003);pos.copy(tmp.set(0,-1.8,.2).applyEuler(eagle.root.rotation)).add(eagle.root.position);st.kk=damp(st.kk||0,key.tuck?1:0,5,dt)}
  if(m==='para'){const f=st.f,man=Math.max(-1,Math.min(1,key.l-key.r+(key.ax||0))),ph=f.k;st.man=man||key.brake||key.tuck?3:Math.max(0,(st.man||0)-dt);const say=fly(f,{w:man,brake:key.brake?1:0,fast:key.tuck?1:0},dt,auto&&!st.man);
    if(say==='up'){snd.tick(300,.35,.12);toast('좌우로 기울여 날아 보세요. 땅에 닿기 직전에 브레이크를 누르면 사뿐히 내려앉아요')}if(say==='edge')toast('여기서부터는 바람이 다시 안쪽으로 데려다줘요');if(say==='land'){snd.tick(180,.4,Math.min(.25,.05+f.hit*.05));st.shake=Math.min(.7,f.hit*.12)}if(say==='end')finish();
    if(f.k>0&&f.k<4&&!st.done)st.t+=dt;st.v=f.v;st.max=Math.max(st.max,f.v);st.head=f.h;pos.set(f.x,f.y,f.z);fwd.set(Math.sin(f.h),0,Math.cos(f.h));st.sw=-f.b;
    const R=wing.root,up=f.k===2?1:0;R.position.copy(pos);R.position.y-=(.94-hiker.hip.y)*f.legs;R.rotation.set(0,f.h,-f.b);st.pw=damp(st.pw||0,up*f.pit*-.5,3,dt);wing.body.rotation.x=st.pw+up*.012*Math.sin(st.t*1.3);wing.body.rotation.z=up*.02*Math.sin(st.t*.9);
    const g=f.gone,q=g*g*(3-2*g);wing.top.position.y=.27;wing.sail.parent.rotation.x=f.k===0?f.rise:f.k===1?f.rise+f.pit*.5:f.pit*(1-q)+lay(f,.94-hiker.hip.y)*q;wing.top.scale.set(1-.18*q,1,1-.80*q);wing.shell.morphTargetInfluences[0]=f.legs;wing.brakes([f.l,f.r],false,f.legs);
    if(f.k===1||f.k===3){const sp=Math.min(5.5,f.v);st.sm=damp(st.sm||0,Math.max(0,Math.min(1,(sp-1.9)/1.5)),6,dt);st.kk=damp(st.kk||0,Math.min(1,sp/.9),9,dt);const G=W.gait,op=st.ph;st.ph=(st.ph+sp*dt/((G.walk.L*(1-st.sm)+G.run.L*st.sm)*(hiker.gr?.L||.82)))%1;if(Math.floor(op*2)!==Math.floor(st.ph*2))snd.tick(260+Math.random()*120,.12,.10)}else st.kk=damp(st.kk||0,0,5,dt)}
  if(m==='walk'&&st.sit)seated(dt);else if(m==='walk'&&spots[st.spot]?.open)wander(dt);else if(m==='walk'){const T=st.T;
    // free walking: the stick points where to go as seen on screen, whichever way the camera looks
    let ix=key.l-key.r||(key.ax||0),iy=(key.go?1:0)-(key.back?1:0)||key.ay||0,q=Math.hypot(ix,iy);if(key.stop)ix=iy=q=0;else if(q<.12){ix=iy=q=0;if(key.run)iy=q=1}
    const d=T.dir(Math.max(1,Math.min(T.len-1,st.s)),tmp,1.5),h=Math.atan2(d.x,d.z),hl=Math.hypot(d.x,d.z)||1,dx=d.x/hl,dz=d.z/hl,A=st.cy??h;let vx=0,vz=0;
    if(q){const keyed=key.go||key.back||key.l||key.r,sp=key.run?4.2:keyed?1.55:Math.min(1.75,.4+q*1.6),f=[Math.sin(A),Math.cos(A)];vx=(f[0]*iy+f[1]*ix)/q*sp;vz=(f[1]*iy-f[0]*ix)/q*sp}else if(auto&&!st.done&&!st.halt&&!key.stop){const p=key.hurry?4.2:1.55;vx=dx*p;vz=dz*p}
    st.vx=damp(st.vx||0,vx,9,dt);st.vz=damp(st.vz||0,vz,9,dt);let a=st.vx*dx+st.vz*dz,b=st.vx*dz-st.vz*dx; // along the path, and across it (positive: towards the rock)
    const[lo,hi]=roam(st.s),d0=st.d,s0=st.s;st.d=Math.max(Math.min(lo,d0+.6*dt),Math.min(Math.max(hi,d0-.6*dt),st.d+b*dt));
    if((st.d<=lo&&b<0)||(st.d>=hi&&b>0)){const w=Math.hypot(a,b);if(Math.abs(a)>w*.2)a=Math.sign(a)*Math.min(w,Math.abs(a)*1.35)} // slides along the railing instead of sticking to it
    st.s=Math.max(.5,Math.min(T.len-1.3,st.s+a*dt));const ds=(st.s-s0)/dt,dd=(st.d-d0)/dt;st.along=ds;st.v=Math.hypot(ds,dd);if(st.v>.05)st.t+=dt;T.at(st.s,pos);pos.x+=dz*st.d;pos.z-=dx*st.d;const sp0=!st.short&&spots[st.spot];if(sp0){for(let n=0;n<40&&sp0.free&&!sp0.free(pos.x,pos.z)&&st.d;n++){st.d-=Math.sign(st.d)*Math.min(Math.abs(st.d),.03);T.at(st.s,pos);pos.x+=dz*st.d;pos.z-=dx*st.d}const y=sp0.floor(pos.x,pos.z,st.s);st.fy=st.snap||st.fy==null?y:damp(st.fy,y,14,dt);pos.y=st.fy}st.hy??=h;
    if(q||st.v>.25){const to=st.v>.25?Math.atan2(dx*ds+dz*dd,dz*ds-dx*dd):Math.atan2(vx,vz);let dh=to-st.hy;dh=Math.atan2(Math.sin(dh),Math.cos(dh));st.hy+=dh*(1-Math.exp(-10*dt))}st.th=h;st.head=A;fwd.set(Math.sin(A),0,Math.cos(A));
    const sp=Math.abs(st.v),op=st.ph;st.sm=damp(st.sm||0,Math.max(0,Math.min(1,(sp-1.9)/1.5)),6,dt);st.kk=damp(st.kk||0,Math.min(1,sp/.9),sp>.3?9:7,dt);const g=W.gait,stride=(g.walk.L*(1-st.sm)+g.run.L*st.sm)*(hiker.gr?.L||.82);st.ph=(st.ph+sp*dt/stride)%1;if(Math.floor(op*2)!==Math.floor(st.ph*2))st.s>(st.spot==='view'?spots.view.sB:st.short?walkT.short.deck:W.cliff.sec[0])?snd.tick(1500+Math.random()*500,.10,.09):snd.tick(420+Math.random()*160,.12,.10);st.grade=damp(st.grade||0,d.y/Math.max(.2,Math.hypot(d.x,d.z))*(st.v>.1?st.along/st.v:0),8,dt);hiker.root.position.copy(pos);hiker.root.rotation.y=st.hy;if(st.s>ends()){if(!st.done&&auto&&!q)st.gaze=spots[st.spot]?.gaze??null;finish()}}
}

// ---- by the lake one goes where one likes: the place itself is what counts, the path is only the way shown and what is left of it
const nearPath=(T,x,z)=>{let b=0,m=1e9;const P=T.p;for(let i=1;i<P.length;i++){const p=P[i-1],q=P[i],ux=q.x-p.x,uz=q.z-p.z,k=Math.max(0,Math.min(1,((x-p.x)*ux+(z-p.z)*uz)/(ux*ux+uz*uz||1))),d=Math.hypot(x-p.x-ux*k,z-p.z-uz*k);if(d<m){m=d;b=T.s[i-1]+(T.s[i]-T.s[i-1])*k}}return[b,m]};
function wander(dt){const T=st.T,E=spots[st.spot],g=E.floor;if(st.snap||st.s!==st.ps){T.at(Math.max(.5,st.s),pos);const d=T.dir(Math.max(1,Math.min(T.len-1,st.s)),tmp,1.5),l=Math.hypot(d.x,d.z)||1;pos.x+=d.z/l*st.d;pos.z-=d.x/l*st.d;if(st.to){pos.x=st.to[0];pos.z=st.to[1]}st.fy=pos.y=g(pos.x,pos.z);st.d=0}
  let ix=key.l-key.r||(key.ax||0),iy=(key.go?1:0)-(key.back?1:0)||key.ay||0,q=Math.hypot(ix,iy);if(key.stop)ix=iy=q=0;else if(q<.12){ix=iy=q=0;if(key.run)iy=q=1}
  const A=st.cy??Math.atan2(T.dir(1,tmp,1).x,tmp.z),fx=Math.sin(A),fz=Math.cos(A);let vx=0,vz=0;
  if(q){const keyed=key.go||key.back||key.l||key.r,sp=key.run?4.2:keyed?1.55:Math.min(1.75,.4+q*1.6);vx=(fx*iy+fz*ix)/q*sp;vz=(fz*iy-fx*ix)/q*sp}
  else if(auto&&!st.halt&&!key.stop&&st.s<T.len-2){const p=key.hurry?4.2:1.55;const o=T.at(Math.min(T.len,st.s+3),tmp),l=Math.hypot(o.x-pos.x,o.z-pos.z)||1;vx=(o.x-pos.x)/l*p;vz=(o.z-pos.z)/l*p} // back to the path, then along it
  st.vx=damp(st.vx||0,vx,9,dt);st.vz=damp(st.vz||0,vz,9,dt);let v=Math.hypot(st.vx,st.vz),go=0,h=Math.atan2(st.vx,st.vz);const x0=pos.x,z0=pos.z;
  if(v>.02){const up=(g(x0+Math.sin(h)*.6,z0+Math.cos(h)*.6)-g(x0-Math.sin(h)*.6,z0-Math.cos(h)*.6))/1.2,w=v/(1+Math.max(0,up)*1.1+Math.max(0,-up-.45)*.8),e=w*dt+.12,here=E.free(x0,z0);
    // what is in the way is walked round: the smallest turn that is free, slower the more it turns
    for(const t of[0,.3,-.3,.6,-.6,.9,-.9,1.2,-1.2,1.45,-1.45]){const X=x0+Math.sin(h+t)*e,Z=z0+Math.cos(h+t)*e;if(E.free(X,Z)||!here&&E.inside(X,Z)&&t===0){go=w*Math.cos(t);h+=t;break}}
    if(!go&&!E.inside(x0+Math.sin(h)*2,z0+Math.cos(h)*2)&&!(st.edge>clock.t)){st.edge=clock.t+12;toast('여기까지만 걸을 수 있어요')}
    pos.x+=Math.sin(h)*go*dt;pos.z+=Math.cos(h)*go*dt;st.grade=damp(st.grade||0,go>.1?up:0,8,dt)}else st.grade=damp(st.grade||0,0,8,dt);
  const[s,off]=nearPath(T,pos.x,pos.z);st.ps=st.s=Math.max(.5,Math.min(T.len-.5,s));st.off=off;const d=T.dir(Math.max(1,Math.min(T.len-1,st.s)),tmp,1.5);st.th=Math.atan2(d.x,d.z);
  st.v=go;if(go>.05)st.t+=dt;const c=Math.cos(ang(h,st.th));st.along=off<3.5&&Math.abs(c)>.8?c*go:0;st.fy=damp(st.fy,g(pos.x,pos.z),14,dt);pos.y=st.fy;st.hy??=st.th;if(q||go>.25)st.hy+=ang(st.hy,go>.25?h:Math.atan2(vx,vz))*(1-Math.exp(-10*dt));st.head=A;fwd.set(fx,0,fz);
  st.sm=damp(st.sm||0,Math.max(0,Math.min(1,(go-1.9)/1.5)),6,dt);st.kk=damp(st.kk||0,Math.min(1,go/.9),go>.3?9:7,dt);const G=W.gait,op=st.ph;st.ph=(st.ph+go*dt/((G.walk.L*(1-st.sm)+G.run.L*st.sm)*(hiker.gr?.L||.82)))%1;if(Math.floor(op*2)!==Math.floor(st.ph*2)){const s=gravel(pos.x,pos.z)<1.8;snd.tick((s?420:230)+Math.random()*160,s?.12:.07,.10)}
  hiker.root.position.copy(pos);hiker.root.rotation.y=st.hy;if(st.s>T.len-3&&off<4&&!st.far){st.far=1;snd.chime();const v=store.get('seen',{});v.lake=1;store.set('seen',v);toast('산책로 끝이에요. 뒤돌아보면 호수 너머로 슈렉호른이 보여요')}}

// ---- sitting down on a bench: walk up to it, turn round, sit; any wish to move gets up again and goes back to where it began
const ang=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
function sit(){if(st.mode!=='walk')return;if(st.sit){st.sit.up=true;return}const b=nearBench(pos.x,pos.z);if(!b)return;st.sit={b,k:0,t:0,up:false,x:pos.x,y:pos.y,z:pos.z,go:1};st.free=9;snd.start()}
function seated(dt){const q=st.sit,b=q.b,move=key.go||key.back||key.l||key.r||key.run||Math.hypot(key.ax||0,key.ay||0)>.3;q.t+=dt;if(move&&(q.k>.9||q.go&&q.t>.4))q.up=true;st.along=0;
  const to=q.up&&q.k<=0?[q.x,q.z,q.y]:[b.fx,b.fz,b.y],dx=to[0]-pos.x,dz=to[1]-pos.z,D=Math.hypot(dx,dz);let sp=0;
  if(q.go||(q.up&&q.k<=0)){if(D>.03){sp=Math.min(1.5,D*4+.25);const k=Math.min(1,sp*dt/D);pos.x+=dx*k;pos.z+=dz*k;pos.y+=(spots[st.spot]?.floor(pos.x,pos.z,st.s)??to[2])-pos.y;if(D>.12)st.hy+=ang(st.hy,Math.atan2(dx,dz))*(1-Math.exp(-10*dt))}else if(q.up){st.sit=null;st.fy=pos.y;st.vx=st.vz=0;return}else q.go=0}
  else{const e=ang(st.hy,b.yaw);if(!q.up&&q.k<=0&&Math.abs(e)>.04)st.hy+=Math.sign(e)*Math.min(Math.abs(e),dt*5);else{st.hy=b.yaw;q.k=Math.max(0,Math.min(1,q.k+dt*(q.up?-1.5:1.15)));const w=q.k*q.k*(3-2*q.k);pos.x=b.fx+(b.x-b.fx)*w;pos.z=b.fz+(b.z-b.fz)*w;pos.y=b.y}}
  if(!st.drag&&st.free>.7&&!q.up)st.cy+=ang(st.cy,b.yaw)*(1-Math.exp(-2*dt));st.v=sp;st.kk=damp(st.kk||0,Math.min(1,sp/.9),9,dt);st.sm=damp(st.sm||0,0,6,dt);const op=st.ph,g=W.gait;st.ph=(st.ph+sp*dt/(g.walk.L*(hiker.gr?.L||.82)))%1;if(Math.floor(op*2)!==Math.floor(st.ph*2))snd.tick(420+Math.random()*160,.12,.10);
  st.head=st.cy;fwd.set(Math.sin(st.cy),0,Math.cos(st.cy));hiker.root.position.copy(pos);hiker.root.rotation.y=st.hy}

// ---- the rider: hands and feet are solved onto the grips, pegs, deck and ground every frame
/** lying face down in sling i of the eagle; k = arms out to the sides */
const PR={hip:[0,0,0],pitch:0,roll:0,twist:0,look:0,nod:0};
function prone(i,k,t=0){const R=hiker.root,s0=eagle.slot[i],an=Math.PI/2-.13;R.rotation.set(an,0,0);R.position.set(0,-1.10,.035).applyEuler(R.rotation);R.position.add(s0);R.updateWorldMatrix(true,true);const W3=(x,y,z)=>R.localToWorld(new V3(x,y,z)),f=(st.v||0)/23;
  // the flying position: flat on the belly, legs straight back, both arms stretched out ahead
  Object.assign(PR,{pitch:0,nod:-1.12,arch:-.20,look:i===1?st.sw*.5:[.12,0,-.10,.10][i],fist:.05,foot:[1,-1].map((s,j)=>({p:W3(s*(.10+.015*j),.085+.012*Math.sin(t*2.1+j*2),-.10-.03*j+.012*Math.sin(t*3+j)),pitch:1.30,out:.06,pole:new V3(s*.05,-.1,1)})),
    hand:[1,-1].map((s,j)=>{const w=Math.sin(t*9+j*2)*.010*f,p=new V3(s*(.225+.03*[1,0,.5,1.2][i]),1.985,.05+w).lerp(new V3(s*.80,1.50,.02+w),k);return{p:W3(p.x,p.y,p.z),f:new V3(s*(.05+.95*k),1-.92*k,-.05),l:new V3(-s*(1-k),k,.02).normalize(),pole:new V3(s*1,.1,.15)}})});PR.hip=[0,.95,-.045];hiker.apply(PR)}
const F=()=>({p:new V3()}),fL=[F(),F()],wq=new THREE.Quaternion(),H3=[0,0,0];
function rider(){const m=st.mode;if(m==='glider'){prone(1,st.kk||0,st.t);return}const o={hip:H3,foot:fL,pitch:0,roll:0,twist:0,look:0,nod:0},R=hiker.root;R.updateWorldMatrix(true,false);R.getWorldQuaternion(wq);const W3=(p,x,y,z)=>R.localToWorld(p.set(x,y,z));for(const f of fL){f.pitch=0;f.out=.08;f.pole=f.q=null}
  const v=m==='cart'?cart:bike,grips=(a)=>{v.root.updateWorldMatrix(true,true);const q=new THREE.Quaternion();return v.grip.map((g,i)=>onBar(g,g.parent.getWorldQuaternion(q),i?-1:1,v.thick))};
  if(m==='cart'){H3[0]=0;H3[1]=.405+st.bump*.3;H3[2]=-.125;o.pitch=-.20;o.roll=-st.sm*.10+st.lean*.3;o.nod=.16;o.hand=grips();o.fist=1;v.peg.forEach((g,i)=>{const q=g.parent.getWorldQuaternion(new THREE.Quaternion());g.getWorldPosition(fL[i].p);fL[i].q=q;fL[i].pitch=-.545;fL[i].out=.10;fL[i].pole=new V3(i?-.22:.22,1,.35)});hiker.fit(o)}
  else if(m==='bike'){const k=st.kk||0,c=Math.sin(st.ph),up=Math.max(0,Math.cos(st.ph));H3[0]=.012+k*.022;H3[1]=.24+hiker.build.leg*.865-k*(.055+.03*c)+st.bump*.5-Math.min(.05,st.v*.004);H3[2]=-.10+k*.05;o.pitch=.20+k*.17+Math.min(.10,st.v*.008);o.nod=-.12-k*.12;o.roll=-st.sm*.05;o.hand=grips();o.fist=1;
    v.deck.forEach((g,i)=>{g.getWorldPosition(fL[i].p);R.worldToLocal(fL[i].p);const p=fL[i].p;p.y+=ANKLE+.004;p.z-=.05;fL[i].out=i?.34:.10;if(i&&k>.001){const x=-.215,th=v.root.rotation.z,y=(ANKLE+.004+up*.13-x*Math.sin(th))/Math.cos(th)-v.body.position.y,z=-.06-.36*c;p.lerp(tmp.set(x,y,z),k);fL[i].pitch=k*(c>0?c*.55:c*.22);fL[i].out=.34-.26*k}R.localToWorld(p)});hiker.fit(o)}
  else if(m==='flyer'){const k=st.kk||0;H3[0]=0;H3[1]=.12;H3[2]=0;o.pitch=-.12-k*.05;o.nod=.05;o.twist=0;harness.root.updateWorldMatrix(true,true);const g=['grip_l','grip_r'].map(n=>harness.m.getObjectByName(n)),fr=(1-k)*Math.min(1,Math.max(0,(st.v-8)/4));st.fr=damp(st.fr||0,fr,3,1/60);o.fist=1-st.fr;
    o.hand=g.map((q,i)=>{const s=i?-1:1,p=R.localToWorld(new V3(s*.68,.66+Math.sin(st.t*2.1+i)*.03,.20));return{g:q.getWorldPosition(new V3()),ax:new V3(s*.058,.982,-.182).transformDirection(q.parent.matrixWorld),r:.010,free:st.fr,p,f:new V3(s,.12,.1),l:new V3(0,0,1),pole:new V3(s*.9,-.75,-.45)}});
    fL.forEach((f,i)=>{const s=i?-1:1,w=Math.sin(st.t*2+i*2)*.02;const S=hiker.build.leg/.86;W3(f.p,s*(.12-k*.02),.12+(-.38+k*.18)*S+w,(.52+k*.02)*S);f.pitch=.12;f.pole=new V3(s*.1,1,.5)});hiker.fit(o)}
  else if(m==='para'){const f=st.f,l=f.legs,e=1-l,by=(x,y,z)=>R.localToWorld(new V3(x,y,z));const S=hiker.build.leg/.86,low=(.94-hiker.hip.y)*l;R.position.y=-.94+low;R.updateWorldMatrix(true,false);H3[0]=0;H3[1]=.94-low;H3[2]=-.055;o.pitch=-.40*e+.05*l;o.nod=.24*e-.02;o.fist=1;wing.root.updateMatrixWorld(true);const run=st.kk>.004&&f.k!==2;
    fL.forEach((q,i)=>{const s=i?-1:1,w=Math.sin(st.t*1.6+i*2)*.012*e;W3(q.p,s*(.105+.01*l),(.94-.24*S+w)*e+(f.k===2?.10+.05*i:ANKLE)*l,.78*S*e+(f.k===2?.10-.16*i:0)*l);q.pitch=(f.k===2?.12:0);q.pole=new V3(s*.1,1,.5)});
    o.hand=[0,1].map(i=>{const s=i?-1:1,g=wing.top.localToWorld(wing.hold(i,wing.pull[i],new V3()));return{g,ax:wing.up[i].clone().transformDirection(wing.top.matrixWorld),r:.012,pole:new V3(s*.9,-.75,-.35)}});
    hiker.fit(o);hiker.apply(o);if(run){hiker.gait(W.gait,st.ph,st.sm,Math.min(1,st.kk),0);hiker.in.position.z+=H3[2]*Math.min(1,st.kk);hiker.reach(o.hand)}hiker.face(st.turn||0);return}
  else if(m==='gondola'&&!st.out||m==='train'&&!st.out){sitUp(hiker,.448,.35+Math.sin(st.t*.23)*.35);return}
  else{ // standing pose; walking and running are motion capture laid over it
    const S=size(hiker),up=hiker.hip.y*.997,hx=hiker.rest.upperarm_l.p.x+.050,hy=hiker.rest.upperarm_l.p.y-S.arm*.965,fx=S.wide-.012;
    H3[0]=0;H3[1]=up+Math.sin(clock.t*1.6)*.002;H3[2]=0;o.pitch=.03;o.nod=-.02;o.fist=.65*(st.sm||0)*(st.kk||0);fL.forEach((f,i)=>{const s=i?-1:1;W3(f.p,s*fx,ANKLE,-.02)});
    o.hand=[1,-1].map(s=>({p:W3(new V3(),s*hx,hy,.055),f:new V3(-s*.10,-1,.20),l:new V3(-s*.42,0,1),pole:new V3(s*.42,-.2,-1)}));
    const sit=st.sit||(st.out?st.up:null);if(sit?.k>0){const q=sit.k,w=q*q*(3-2*q),hip=sit.b.seat+.10,sw=Math.sin(Math.PI*w); // the hips go down and back, the trunk leans forward on the way; short legs end up off the floor
      H3[1]+=(hip-H3[1])*w;H3[2]=0;o.pitch=.03+.42*sw-.05*w;o.nod=-.02-.18*sw+.03*w;o.look=w*Math.sin(clock.t*.21)*.35;fL.forEach((l,i)=>{const s=i?-1:1;W3(l.p,s*(fx+.042*w),ANKLE+(Math.max(ANKLE,hip-S.shin*.99)-ANKLE)*w,(.04+S.thigh*.97)*w-.02);l.pole=new V3(s*.08,1,.6)});
      o.hand=[1,-1].map(s=>{const a=new V3(s*hx,hy,.055).lerp(new V3(s*(S.wide+.03),hip+.13,.02+S.thigh*.62),w);return{p:W3(a,a.x,a.y,a.z),f:new V3(-s*.11,-1+.82*w,.2+.8*w),l:new V3(-s*(.42+.58*w),0,1-w),pole:new V3(s*(.42+.4*w),-.2-.4*w,-1+.5*w)}})}
    hiker.apply(o);if(st.kk>.004)hiker.gait(W.gait,st.ph,st.sm,Math.min(1,st.kk),st.grade||0);hiker.face(st.turn||0);return}
  hiker.apply(o);hiker.face(st.turn||0)}
/** where the eyes go: into the bend that is coming, ahead of the body */
function gaze(dt){const m=st.mode;let to=0;if(m==='cart'||m==='bike'){const T=roads[m].T,L=5+st.v*1.05;if(Math.abs(st.d)<9&&st.s+L<T.len){const p=T.at(st.s+L,tmp);to=ang(st.head,Math.atan2(p.x-pos.x,p.z-pos.z))*(m==='cart'?2.3:1.7)*Math.min(1,st.v/2)}to+=st.steer*.22}
  else if(m==='flyer')to=st.sw*1.3;else if(m==='para')to=st.f.b*1.0;
  else{const y=hiker.root.rotation.y,w=st.was==null||st.snap||dt<=0?0:ang(st.was,y)/dt;st.was=y;st.spin=damp(st.spin||0,Math.max(-3,Math.min(3,w)),7,dt);to=st.sit||m==='gondola'&&!st.out?0:st.spin*.55;if(m==='walk'&&!st.sit&&st.along>.3&&!(Math.abs(st.d)>6)&&st.s+6<st.T.len){const p=st.T.at(st.s+5,tmp);to+=ang(y,Math.atan2(p.x-pos.x,p.z-pos.z))*1.2}}
  st.turn=damp(st.turn||0,Math.max(-.8,Math.min(.8,to)),m==='cart'||m==='bike'?5:6,dt)}

// ---- camera
const eyeTo=new V3();const VIEWS={train:['창가 자리','기관실','기차 밖'],gondola:['캐빈 밖','캐빈 안'],default:['뒤에서','1인칭','풍경']};
function camera(dt){const m=st.mode;if(m==='train'){if(st.out)arrival.camera(cam,st,dt);else train.camera(cam,st,dt);was.copy(pos);return}let dist,hgt,ah,ty=1.1,first=st.view===1&&!st.out,wide=st.view===2&&!st.out;const drag=st.drag;if(!drag&&m!=='gondola'&&m!=='walk'&&!first){st.free+=dt;if(st.free>1.6){st.yaw=damp(st.yaw,0,1.6,dt);st.pitch=damp(st.pitch,0,1.6,dt)}}
  const portrait=cam.aspect<.9;
  if(m==='walk'){ // the view belongs to the player; while walking ahead it swings gently round with the path, in either direction
    const wh=st.short&&st.s>walkT.short.turn&&st.s<walkT.short.deck+4.5?-2.66:st.th,turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a)); // leaving the terrace it looks along the house, not through its wall
    if(st.cy==null||st.snap){st.cy=st.hy=wh;const f=!st.short&&spots[st.spot]?.face;if(st.look!=null){st.cy=st.hy=st.look;st.look=null}else if(f&&st.s<1)st.cy=st.hy=f}if(st.gaze!=null){if(drag||key.go||key.back||key.l||key.r||key.ax||key.ay)st.gaze=null;else{const k=1-Math.exp(-1.3*dt);st.cy+=turn(st.cy,st.gaze)*k;st.hy+=turn(st.hy,st.gaze)*k}}st.cy+=st.yaw;st.yaw=0;st.free=drag?0:st.free+dt;const go=st.v>.3?(st.vx*Math.sin(st.cy)+st.vz*Math.cos(st.cy))/Math.hypot(st.vx,st.vz):0;
    if(!drag&&st.free>.7&&go>.4&&Math.abs(st.along)>.25){const to=st.along>0?(st.spot==='lake'&&st.s<14?st.cy:wh):st.th+Math.PI;st.cy+=turn(st.cy,to)*(1-Math.exp(-2.2*Math.min(1,st.v/1.4)*dt))}st.head=st.cy}
  hiker.root.visible=!first;if(m==='bike'||m==='cart'||m==='flyer'||m==='glider')hiker.root.visible=!first;if(m==='para'){hiker.root.visible=true;hiker.b.head.scale.setScalar(first?.001:1);hiker.helmet.visible=!first;hiker.hair.visible=!first}
  let fov=portrait?74:58;
  if(st.out===1||st.out===2){ // seen from the end of the platform: the doors open, one steps out, the cabin rolls on round the wheel
    const e=hall(portrait?-1.5:-.6,-5.95,cp).setY(PFY+1.68);cam.position.copy(e);tmp.copy(st.out===1?myCabin.position:pos);tmp.y=PFY+(st.out===1?1.05:1.0);if(st.snap)eyeTo.copy(tmp);else for(const k of['x','y','z'])eyeTo[k]=damp(eyeTo[k],tmp[k],3.2,dt);const v=tmp2.subVectors(eyeTo,e),a=Math.atan2(v.x,v.z)+st.yaw,p=Math.max(-1.2,Math.min(1.2,Math.asin(v.y/v.length())+st.pitch));cam.up.set(0,1,0);cam.lookAt(e.x+Math.sin(a)*Math.cos(p),e.y+Math.sin(p),e.z+Math.cos(a)*Math.cos(p));fov=portrait?66:50}
  else if(first){let e=tmp;const a=st.head+st.yaw;if(m==='gondola'){e.set(-.1,-2.92,.30).applyEuler(myCabin.rotation).add(myCabin.position);cam.position.copy(e);fov=portrait?82:68}else{if(m==='glider'){e.copy(eagle.slot[1]).add(tmp2.set(0,.30,.86)).applyEuler(eagle.root.rotation).add(eagle.root.position);cam.position.copy(e);fov=portrait?86:74}else if(m==='para'){e.set(0,.80-.12*st.f.legs,.27-.07*st.f.legs).applyEuler(wing.root.rotation);cam.position.copy(pos).add(e);cam.position.y+=st.kk>.01&&st.f.k!==2?Math.sin(st.ph*12.57)*.03:0;fov=portrait?86:74}else{const y={cart:1.12,bike:1.80,flyer:.55,walk:1.63}[m],f={cart:.02,bike:.12,flyer:.12,walk:.08}[m];cam.position.copy(pos);cam.position.x+=Math.sin(st.head)*f;cam.position.z+=Math.cos(st.head)*f;cam.position.y+=y+st.bump-(m==='walk'&&st.sit?st.sit.k*.40:0);fov=portrait?84:70}}
    const p=-.06+st.pitch+(m==='glider'?-.16:m==='para'?-.10:0)+(m==='cart'||m==='bike'?st.grade*.55:0);look.set(cam.position.x+Math.sin(a)*Math.cos(p),cam.position.y+Math.sin(p),cam.position.z+Math.cos(a)*Math.cos(p));cam.up.set(0,1,0);cam.lookAt(look);if(m==='bike')cam.rotateZ(st.lean*.5);if(m==='flyer'||m==='glider')cam.rotateZ(-st.sw*.6);if(m==='para')cam.rotateZ(st.f.b*.75)}
  else{[dist,hgt,ah]={cart:[4.7,1.95,5],bike:[4.5,2.25,5],flyer:[5.6,1.4,6],glider:[7.4,2.3,7],para:[11.5,3.1,6],walk:[3.7,1.95,3],gondola:[11,1.5,0]}[m];if(m==='gondola'){let n=1e9;for(const q of cable.stations)n=Math.min(n,Math.abs(q.s-st.s));const k=Math.max(0,Math.min(1,(n-14)/26));dist=6.6+4.4*k*k*(3-2*k);if(st.out){const c=st.crane*st.crane*(3-2*st.crane);dist=5.2+11*c;hgt=1.3+5.2*c;ah=20*c}}if(wide){dist*=2.6;hgt*=2.3}if(portrait)dist*=1.25;if(m==='para'){dist*=st.pd??=1;hgt*=st.pd}const zm=st.zoom||1;dist*=zm;hgt*=zm;ah*=Math.min(1,zm);ty={cart:1.0,bike:1.35,flyer:.1,glider:.5,para:2.6,walk:1.35,gondola:st.out?1.2+3.2*st.crane:.4}[m];if(st.sit)ty-=.3*st.sit.k;
    // follow the road a little ahead so bends open up
    let base=m==='walk'?st.cy:(st.cy=st.cy==null||st.snap?st.head:st.cy+Math.atan2(Math.sin(st.head-st.cy),Math.cos(st.head-st.cy))*(1-Math.exp(-4.2*dt*(st.rew?tape.rate:1))));
    const a=base+st.yaw,el=Math.max(-.35,Math.min(1.2,Math.atan2(hgt,dist)-st.pitch)),D=Math.hypot(dist,hgt),gr=(m==='cart'||m==='bike')?Math.tan(st.grade)*dist*.72:m==='flyer'?.9:m==='glider'?1.1:m==='para'?1.2:0;
    cp.set(pos.x-Math.sin(a)*Math.cos(el)*D,pos.y+ty*.4+Math.sin(el)*D-gr,pos.z-Math.cos(a)*Math.cos(el)*D);if(m==='walk'){if(st.short)terraceCam(cp,pos);else if(!st.spot)walkCam(cp,pos,st)};const gy=height(cp.x,cp.z)+.75;if(cp.y<gy&&(m!=='gondola'||st.out))cp.y=gy;if(m==='para'){const near=st.f.near<45&&st.f.k>1&&screened(pos,cp);if(near)st.pd=Math.max(.34,st.pd-dt*1.6);else{tmp2.subVectors(cp,pos).multiplyScalar(1.3).add(pos);if(st.f.near>=45||!screened(pos,tmp2))st.pd=Math.min(1,st.pd+dt*.5)}}
    if(st.snap)cam.position.copy(cp);else{if(st.rew)cam.position.add(tmp2.subVectors(pos,was)); // running backwards the camera is carried along, or the vehicle would run into it
      const k=m==='gondola'?14:11;cam.position.x=damp(cam.position.x,cp.x,k,dt);cam.position.y=damp(cam.position.y,cp.y,k*.75,dt);cam.position.z=damp(cam.position.z,cp.z,k,dt)}
    look.set(pos.x+Math.sin(base)*ah*.5*Math.max(0,Math.cos(st.yaw)),pos.y+ty+((m==='cart'||m==='bike')?Math.tan(st.grade)*ah*.5*Math.cos(st.yaw):0),pos.z+Math.cos(base)*ah*.5*Math.max(0,Math.cos(st.yaw)));cam.up.set(0,1,0);cam.lookAt(look)}
  was.copy(pos);if(st.shake>0){st.shake-=dt*1.6;cam.position.y+=Math.sin(performance.now()*.05)*.05*Math.max(0,st.shake)}
  const f=(first?Math.max(24,Math.min(92,fov*(st.zoom1||1))):fov)+(m==='gondola'||m==='walk'?0:Math.min(11,st.v*.55));cam.fov=st.snap?f:damp(cam.fov,f,3,dt);cam.near=first?.08:.25;cam.updateProjectionMatrix();cam.updateMatrixWorld();st.snap=false;st.to=null}

// ---- sun shadow follows the player, snapped to texels
const still=new Still(scene),rush=new Rush(P.get('blur')!=='0');let keep,keptN=-1;let streets;let shR=60;function shadowRange(){shR=st.mode==='gondola'||st.mode==='flyer'||st.mode==='glider'||st.mode==='para'?90:62;U.uShR.value=shR*1.62;const c=sky.sun.shadow.camera;c.left=c.bottom=-shR;c.right=c.top=shR;c.near=1;c.far=700;c.updateProjectionMatrix();sky.sun.shadow.normalBias=shR>62?Math.max(.035,2.6*shR/Q.shadow):.035} // wide shadows have coarse texels: without the larger offset flat walls shade themselves in stripes
function placeSun(){const s=U.uSun.value,L=sky.sun;const c=tmp.copy(cam.position).addScaledVector(fwd,shR*.62);c.y=st.mode==='para'?Math.max(height(c.x,c.z)+Math.min(20,st.f.near),pos.y-40):st.mode==='gondola'||st.mode==='flyer'||st.mode==='glider'?Math.min(c.y,height(c.x,c.z)+20):pos.y;const u=tmp2.set(0,1,0).cross(s).normalize(),v=look.copy(s).cross(u),t=2*shR/Q.shadow;const[a,b,d]=keep.hold(Math.round(c.dot(u)/t)*t,Math.round(c.dot(v)/t)*t,c.dot(s),s,shR);c.set(0,0,0).addScaledVector(u,a).addScaledVector(v,b).addScaledVector(s,d);L.target.position.copy(c);L.position.copy(c).addScaledVector(s,350);L.target.updateMatrixWorld()}
function setHour(h,now){hour=h;store.set('hour2',h);sky.set(h);bakeShade(R,Q.photo>768?2048:1024);envT=now?1:40;if(now){sky.step(true);reflect(R,sky)}const e=Math.round(Math.asin(U.uSun.value.y)*57.3);$('#hv').textContent=`${Math.floor(h)}시 ${String(Math.round(h%1*60)).padStart(2,'0')}분`;$('#hr').value=h}

// ---- weather: snow settles and melts over a few seconds, wherever one is
let wx=SKIES[P.get('w')]?P.get('w'):store.get('wx','clear'),flakes,spray;if(!SKIES[wx])wx='clear';
function weather(k,now){wx=k;store.set('wx',k);document.querySelectorAll('[data-w]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.w===k));snd.still=k!=='clear';if(now){U.uSnow.value=SKIES[k].snow;U.uFall.value=SKIES[k].fall;sky.grey(SKIES[k].fall,SKIES[k].snow)}else envT=2.6}
function snowing(dt){const t=SKIES[wx],a=U.uSnow,b=U.uFall,to=(v,x,s)=>v+Math.max(-s*dt,Math.min(s*dt,x-v));if(a.value!==t.snow||b.value!==t.fall){a.value=to(a.value,t.snow,.38);b.value=to(b.value,t.fall,.45);sky.grey(b.value,a.value)}
  flakes.update(canvas.height);spray.update(canvas.height,sky.sun.shadow);const g=(st.mode==='gondola'&&st.out<3)||(st.mode==='train'&&st.view<2&&st.out<2),u=flakes.u;if(st.mode==='train')u.uHole.value.set(cam.position.x,cam.position.y,cam.position.z,g?3.4:0);else u.uHole.value.set(pos.x,pos.y,pos.z,g?2.3:0);if(g&&st.mode!=='train'){let n=1e9;for(const q of cable.stations)n=Math.min(n,Math.abs(q.s-st.s));u.uRoof.value=Math.max(0,Math.min(1,(n-16)/14))}else u.uRoof.value=1}
document.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>weather(b.dataset.w));

// ---- HUD
const mapC=$('#map'),mx=mapC.getContext('2d');let mapP=null;
function buildMap(){const m=st.mode,T=m==='train'?(st.out?arrival.T:rail.T):m==='gondola'?cable.line:m==='flyer'?zip.T:m==='glider'?glide.T:m==='para'?field.T:m==='walk'?(st.short?walkT.short:st.spot?spots[st.spot].T:walkT):roads[m].T;mapP=T.p.filter((_,i)=>i%2===0||i===T.p.length-1).map(p=>[p.x,p.z]);st.T=T}
let told=false;function sitBtn(){const b=$('#ctl [data-k=sit]');if(!b)return;const on=!!st.sit||!!nearBench(pos.x,pos.z),t=st.sit&&!st.sit.up?'일어나기':'앉기';b.style.display=on?'':'none';if(b.lastChild.textContent!==t)b.lastChild.textContent=t;b.classList.toggle('on',!!st.sit);if(on&&!told&&!st.sit){told=true;toast(matchMedia('(pointer:fine)').matches?'벤치가 있어요. E 키나 앉기 버튼을 눌러 보세요':'벤치가 있어요. 앉기를 눌러 보세요')}}
let hudT=0;function hud(dt){hudT-=dt;if(hudT>0)return;hudT=.09;sitBtn();const L=st.mode==='train'?(st.out?arrival.T.len:STOPS.at(-1).s):st.mode==='walk'&&spots[st.spot]?.stop||st.T.len,rd=L<60?1:10,gl=st.mode==='glider',tr=gl?(st.pull===1?(glide.bot-st.s):glide.bot-glide.top+st.s):0,al=gl?2*(glide.bot-glide.top):0,at=st.mode==='train'&&st.out?st.u:st.s,k=gl?Math.min(1,tr/al):Math.min(1,at/L);$('#spd').textContent=Math.round(Math.abs(st.v)*3.6);$('#alt').textContent=Math.round(st.mode==='gondola'?pos.y:pos.y).toLocaleString();if(st.mode==='para')paraHud();else $('#rem').textContent=Math.max(0,Math.round((gl?al-tr:L-at)/rd)*rd).toLocaleString();$('#pg').style.transform=`scaleX(${st.mode==='para'?Math.max(0,1-target(st.f)/3354):k})`;
  const w=mapC.width,z=st.mode==='walk'||st.mode==='train'&&st.out?.42:st.mode==='gondola'?1/9:1/4.2,c=w/2;mx.setTransform(1,0,0,1,0,0);mx.clearRect(0,0,w,w);mx.save();mx.beginPath();mx.arc(c,c,c,0,7);mx.clip();mx.fillStyle='#3d5a3a';mx.fillRect(0,0,w,w);
  mx.translate(c,c);mx.scale(z*w/150,z*w/150);mx.rotate(Math.PI+st.head);mx.translate(-pos.x,-pos.z);drawPhoto(mx);mx.lineJoin=mx.lineCap='round';
  const u=150/z/w;path(mx,mapP,'rgba(10,20,24,.55)',15*u);path(mx,mapP,'#ffd94f',8*u);mx.restore();
  mx.setTransform(1,0,0,1,c,c);arrow(mx,w*.085);
  const n=Math.PI+st.head;mx.setTransform(1,0,0,1,c+Math.sin(n)*(c-24),c-Math.cos(n)*(c-24));mx.fillStyle='rgba(16,22,26,.72)';mx.beginPath();mx.arc(0,0,19,0,7);mx.fill();mx.fillStyle='#fff';mx.font='700 24px "IBM Plex Sans KR",sans-serif';mx.textAlign='center';mx.textBaseline='middle';mx.fillText('N',0,1.5);
  if(!stick.on){const x=Math.max(-1,Math.min(1,key.r-key.l-(key.l||key.r?0:st.apw||0))),y=st.mode==='walk'?(key.back?1:key.go?(key.run?-1:-.6):key.run&&!key.l&&!key.r?-1:0):0;stick.show(x,y)}}
const paraHud=()=>{const f=st.f,d=target(f);$('#rem').textContent=(Math.round(d/10)*10).toLocaleString();if(f.k===2)$('#rt').textContent=`땅에서 ${Math.round(Math.max(0,f.near)).toLocaleString()} m 위 · 초속 ${Math.abs(f.vy).toFixed(1)} m로 ${f.vy>.05?'상승':'하강'}`};
function drawPhoto(c){if(W.photoM)c.drawImage(W.photoM,-11000,-5980,20480,20480);if(W.photoW)c.drawImage(W.photoW,-5100,-4600,12288,12288);if(W.photoN)c.drawImage(W.photoN,-5100,-4450,4800,3200);if(W.photo)c.drawImage(W.photo,-2000,-3000,4000,6000);if(W.photoL)c.drawImage(W.photoL,-2900,-3350,1000,1000);c.fillStyle='rgba(18,48,40,.28)';c.fillRect(-11000,-5980,20480,20480)}
function path(c,p,col,w){c.strokeStyle=col;c.lineWidth=w;c.beginPath();p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.stroke()}
function arrow(c,r){c.fillStyle='#fff';c.strokeStyle='rgba(10,20,24,.8)';c.lineWidth=r*.22;c.lineJoin='round';c.beginPath();c.moveTo(0,-r);c.lineTo(r*.74,r*.8);c.lineTo(0,r*.42);c.lineTo(-r*.74,r*.8);c.closePath();c.stroke();c.fill()}
/** the whole mountain, north up, with every ride and where you are now. Drag and pinch it, tap a place and go there */
const big=$('#big'),MV={x:0,z:0,k:1,pin:null,box:null,R:null};
function bigMap(){$('#toast').classList.remove('on');pause(true);$('#set').hidden=true;$('#mapw').hidden=false;
  const T={gondola:cable.line,train:rail.T,walk:walkT,view:spots.view.T,lake:spots.lake.T,flyer:zip.T,glider:glide.T,para:field.T,cart:roads.cart.T,bike:roads.bike.T},B=[1e9,-1e9,1e9,-1e9];MV.R=Object.keys(T).map(m=>({m,T:T[m],p:T[m].p.map(p=>[p.x,p.z])}));
  for(const r of MV.R)if(r.m!=='train'||st.mode==='train')for(const[x,z]of r.p){B[0]=Math.min(B[0],x);B[1]=Math.max(B[1],x);B[2]=Math.min(B[2],z);B[3]=Math.max(B[3],z)}MV.box=[Math.min(-2900,B[0]-250),B[1]+250,B[2]-310,B[3]+310];MV.pin=null;mapTo(st.spot==='lake'?'lake':'all');said()}
const fitK=([a,b,c,d])=>Math.min(big.clientWidth/(b-a),big.clientHeight/(d-c));
function mapTo(z){if(z==='me'){MV.k=Math.max(MV.k,.32);MV.x=pos.x;MV.z=pos.z}else{const b=z==='lake'?[-2900,-1900,-3330,-2380]:MV.box;MV.k=fitK(b);MV.x=(b[0]+b[1])/2;MV.z=(b[2]+b[3])/2}drawMap()}
function said(){const q=MV.pin;$('#mgo').disabled=!q;$('#lg').textContent=q?q.t:'가고 싶은 곳을 누르세요. 두 손가락으로 확대해요'}
/** what a tap means: any dry spot at the lake, elsewhere the nearest point of the nearest route */
function pick(x,z){const E=spots.lake;
  if(E.inside(x,z)){for(let r=0;r<330;r+=r<12?1.5:4)for(let i=0,n=r?Math.ceil(r*1.6)+6:1;i<n;i++){const a=i/n*6.2832,X=x+Math.sin(a)*r,Z=z+Math.cos(a)*r;if(E.free(X,Z)){const w=shore(X,Z);return{m:'lake',x:X,z:Z,t:`${ACTKO('lake')} ${gravel(X,Z)<1.75?'산책로':w<9?'물가':'풀밭'}`}}}}
  let b=null;for(const r of MV.R){const[s,d]=r.m==='para'?[0,Math.hypot(r.T.p[0].x-x,r.T.p[0].z-z)]:nearPath(r.T,x,z);if(!b||d<b.d)b={d,r,s}}const{m,T}=b.r,s=m==='glider'||m==='para'?0:Math.max(.5,Math.min(T.len-(m==='train'?400:m==='flyer'?90:30),b.s)),p=T.at(m==='glider'?glide.bot:s,new V3());
  return{m,s,x:p.x,z:p.z,on:true,t:m==='glider'?`${ACTKO(m)} 타는 곳`:m==='para'?'패러글라이딩 이륙장':`${ACTKO(m)}, ${s<25?'출발 지점':`출발 지점에서 ${s<995?Math.round(s/10)*10+' m':(s/1000).toFixed(1)+' km'}`}`}}
const ACTKO=m=>info(m).ko;
/** go there: at the lake on foot to that very spot, on a ride from that point on (without a record) */
const m0=q=>q.m==='train'?(st.dw=0,st.door=0,st.nx=null,Math.max(FROM,q.s)):q.s;
function travel(q){$('#mapw').hidden=true;go(q.m,()=>{if(!q.on){st.to=[q.x,q.z];let b=1e9;for(const l of W.lake.lakes)for(const[x,z]of l.p){const d=Math.hypot(x-q.x,z-q.z);if(d<b){b=d;const c=l.p.reduce((a,p)=>[a[0]+p[0]/l.p.length,a[1]+p[1]/l.p.length],[0,0]);st.look=Math.atan2(c[0]-q.x,c[1]-q.z)}}}else if(q.m!=='glider'&&q.m!=='para'&&q.s>5){st.s=m0(q);st.cut=true;if(q.m==='flyer')st.v=14}
  st.snap=true;st.hy=null;step(1/60);toast(q.on?q.t:`${q.t}${q.t.endsWith('풀밭')?'으':''}로 왔어요`)})}
function drawMap(){const W0=big.clientWidth,H0=big.clientHeight,d=Math.min(2,devicePixelRatio||1),c=big.getContext('2d'),B=MV.box,k=MV.k=Math.max(fitK(B),Math.min(2.4,MV.k)),hx=Math.min(W0/2/k,(B[1]-B[0])/2),hz=Math.min(H0/2/k,(B[3]-B[2])/2);MV.x=Math.max(B[0]+hx,Math.min(B[1]-hx,MV.x));MV.z=Math.max(B[2]+hz,Math.min(B[3]-hz,MV.z));
  if(big.width!==Math.round(W0*d)||big.height!==Math.round(H0*d)){big.width=Math.round(W0*d);big.height=Math.round(H0*d)}const X=x=>(x-MV.x)*k+W0/2,Y=z=>(z-MV.z)*k+H0/2,me=cur()==='short'?'walk':cur();
  c.setTransform(d,0,0,d,0,0);c.fillStyle='#33502f';c.fillRect(0,0,W0,H0);c.save();c.translate(X(0),Y(0));c.scale(k,k);drawPhoto(c);c.lineCap=c.lineJoin='round';for(const r of MV.R)if(r.m!==me){path(c,r.p,'rgba(10,20,24,.45)',4.5/k);path(c,r.p,'rgba(255,255,255,.85)',2/k)}{const p=MV.R.find(r=>r.m===me).p;path(c,p,'rgba(10,20,24,.6)',8/k);path(c,p,'#ffd94f',4.5/k)}c.restore();
  const ko={Grindelwald:'그린델발트',Bort:'보르트',Schreckfeld:'슈렉펠트',First:'피르스트'};c.font='600 14px "IBM Plex Sans KR",sans-serif';c.textBaseline='middle';
  for(const s of cable.stations){const p=cable.line.at(Math.max(0,Math.min(cable.line.len,s.s)),new V3()),x=X(p.x),y=Y(p.z),t=ko[s.name]||s.name,h=`${Math.round(s.y).toLocaleString()} m`,tw=c.measureText(t+'  '+h).width+20;if(x<-tw||x>W0+tw||y<-30||y>H0+30)continue;const lx=s.name==='First'||x+14+tw>W0-6?x-14-tw:x+14;c.fillStyle='#fff';c.strokeStyle='#d8232a';c.lineWidth=3;c.beginPath();c.arc(x,y,5.5,0,7);c.fill();c.stroke();const o=lx<x&&s.name!=='First'?26:0,ly=y+o;c.fillStyle='rgba(16,22,26,.82)';c.beginPath();c.roundRect(lx,ly-14,tw,28,14);c.fill();c.fillStyle='#fff';c.fillText(t,lx+10,ly+1);c.fillStyle='#ffd94f';c.fillText(h,lx+10+c.measureText(t+'  ').width,ly+1)}
  const tag=(t,x,z,dy)=>{const w=c.measureText(t).width+20,y=Y(z)+dy;let l=X(x)-w/2;if(l<-w||l>W0||y<-20||y>H0+20)return;l=Math.max(6,Math.min(W0-w-6,l));c.fillStyle='rgba(16,22,26,.82)';c.beginPath();c.roundRect(l,y-14,w,28,14);c.fill();c.fillStyle='#fff';c.fillText(t,l+10,y+1)};
  if(k>.25){tag('바흐알프 호수',-2440,-2960,0);tag('돌집 대피소',-2149.4,-2755.1,-24)}else tag('바흐알프 호수',-2400,-2870,Math.max(20,170*k+18));
  if(MV.pin){const x=X(MV.pin.x),y=Y(MV.pin.z);c.fillStyle='#d8232a';c.strokeStyle='#fff';c.lineWidth=2.5;c.beginPath();c.arc(x,y-24,12,Math.PI*.83,Math.PI*.17);c.lineTo(x,y);c.closePath();c.fill();c.stroke();c.fillStyle='#fff';c.beginPath();c.arc(x,y-24,4.5,0,7);c.fill()}
  c.setTransform(d,0,0,d,X(pos.x)*d,Y(pos.z)*d);c.rotate(Math.PI-st.head);arrow(c,13)}
{const P=new Map();let moved=0,many=false;const at=(px,py)=>{const b=big.getBoundingClientRect();return[(px-b.left-b.width/2)/MV.k,(py-b.top-b.height/2)/MV.k]},zoom=(f,px,py)=>{const a=at(px,py);MV.k=Math.max(fitK(MV.box),Math.min(2.4,MV.k*f));const b=at(px,py);MV.x+=a[0]-b[0];MV.z+=a[1]-b[1]};
  big.addEventListener('pointerdown',e=>{if(!P.size){moved=0;many=false}P.set(e.pointerId,[e.clientX,e.clientY]);many||=P.size>1;try{big.setPointerCapture(e.pointerId)}catch{}});
  big.addEventListener('pointermove',e=>{const o=P.get(e.pointerId);if(!o)return;const n=[e.clientX,e.clientY];moved+=Math.hypot(n[0]-o[0],n[1]-o[1]);if(P.size===1&&!many&&moved<8){P.set(e.pointerId,n);return}
    if(P.size===2){const q=[...P].find(([i])=>i!==e.pointerId)[1],l0=Math.hypot(o[0]-q[0],o[1]-q[1]),l1=Math.hypot(n[0]-q[0],n[1]-q[1]);if(l0>4)zoom(l1/l0,(n[0]+q[0])/2,(n[1]+q[1])/2)}MV.x-=(n[0]-o[0])/MV.k/P.size;MV.z-=(n[1]-o[1])/MV.k/P.size;P.set(e.pointerId,n);drawMap()});
  const up=e=>{if(!P.delete(e.pointerId)||e.type!=='pointerup'||many||moved>=8)return;const[x,z]=at(e.clientX,e.clientY);MV.pin=pick(x+MV.x,z+MV.z);said();drawMap()};big.addEventListener('pointerup',up);big.addEventListener('pointercancel',up);
  big.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0016),e.clientX,e.clientY);drawMap()},{passive:false})}
$('#mz').querySelectorAll('button').forEach(b=>b.onclick=()=>mapTo(b.dataset.z));$('#mgo').onclick=()=>MV.pin&&travel(MV.pin);addEventListener('resize',()=>{if(!$('#mapw').hidden)drawMap()});
$('#mb').onclick=bigMap;$('#mx').onclick=()=>{$('#mapw').hidden=true;pause(false)};

const I={rew:'<path d="M11 6.5v11L4 12zM19.5 6.5v11l-7-5.5z"/>',brake:'<path d="M6 6l6 6 6-6M6 13l6 6 6-6"/>',kick:'<path d="M6 11l6-6 6 6M6 18l6-6 6 6"/>',sit:'<path d="M8 4.5a1.6 1.6 0 1 0 0 .1M8 9v5h6v5.5M5 19.5v-9M3 14.5h3"/>',run:'<path d="M6 6l6 6-6 6M13 6l6 6-6 6"/>',tuck:'<path d="M12 3v7M8.5 7L12 10.5 15.5 7M12 21v-7M8.5 17l3.5-3.5 3.5 3.5"/>',wing:'<path d="M12 9v9M12 11C9 6.5 5.5 6 2.5 7c1.2 3.6 4.5 5.6 9.5 6M12 11c3-4.5 6.5-5 9.5-4-1.2 3.6-4.5 5.6-9.5 6"/>',warp:'<path d="M4 6l7 6-7 6zM13 6l7 6-7 6z"/>'};
// right thumb: actions. The last one is the main one
const BTN={cart:[['rew','되감기',I.rew],['brake','브레이크',I.brake]],bike:[['rew','되감기',I.rew],['kick','발 구르기',I.kick],['brake','브레이크',I.brake]],flyer:[['tuck','웅크리기',I.tuck]],glider:[['tuck','팔 벌리기',I.wing]],para:[['tuck','가속',I.run],['brake','브레이크',I.brake]],walk:[['sit','앉기',I.sit],['run','달리기',I.run]],gondola:[['warp','4배 빨리',I.warp]],train:[['warp','4배 빨리',I.warp]]};
function controls(){const c=$('#ctl');c.innerHTML=BTN[st.mode].map(([k,t,i],n,a)=>`<button data-k="${k}" class="${n===a.length-1?'pri':''}"><svg viewBox="0 0 24 24" aria-hidden="true">${i}</svg><kbd>${CAP(st.mode,k)}</kbd><span>${t}</span></button>`).join('');stick.end();$('#stick').hidden=$('#pad').hidden=st.mode==='gondola'||st.mode==='train';$('#au').hidden=!['cart','bike','walk','para'].includes(st.mode);$('#stick').classList.toggle('all',st.mode==='walk');
  c.querySelectorAll('button').forEach(b=>{const k=b.dataset.k;if(k==='sit'){b.onclick=()=>{sit();b.blur()};b.style.display='none';return}if(k==='warp'){b.onclick=()=>{st.warp=st.warp>1?1:4;b.lastChild.textContent=st.warp>1?'원래 속도':'4배 빨리';b.classList.toggle('on',st.warp>1)};return}
    const s=v=>e=>{e.preventDefault();key[k]=v;b.classList.toggle('on',!!v);if(v)try{b.setPointerCapture(e.pointerId)}catch{}};b.onpointerdown=s(1);b.onpointerup=b.onpointercancel=b.onlostpointercapture=s(0);b.oncontextmenu=e=>e.preventDefault()})}
/** left thumb: a floating stick. Wherever the thumb lands on it or close by is the neutral point (above and to the right of that a finger looks around), and only the way it moves from there counts.
 *  Small movements stay small (dead zone and curve); past the rim the stick is pulled along, so turning back answers at once. */
const stick=(()=>{const el=$('#stick'),pad=$('#pad'),k=el.querySelector('i');let id=null,cx=0,cy=0,hx=0,hy=0;const lent=new Set();
  const o={on:false,t0:0,far:0,show(x,y){const r=el.clientWidth*.5;k.style.transform=`translate(${(x*r).toFixed(1)}px,${(y*r).toFixed(1)}px)`},end(){id=null;o.on=false;key.ax=key.ay=0;el.classList.remove('on');el.style.translate='';o.show(0,0)},
    // two fingers put down together are a pinch, even if one of them landed here
    lend(){if(id===null||performance.now()-o.t0>220||o.far>12)return null;const q=[id,o.x,o.y];lent.add(id);o.end();return q}};
  const mv=e=>{if(lent.has(e.pointerId)){eyes.move(e);return}if(e.pointerId!==id)return;e.preventDefault();o.x=e.clientX;o.y=e.clientY;const R=Math.max(68,el.clientWidth*.5),w=st.mode==='walk';let dx=o.x-cx,dy=o.y-cy;o.far=Math.max(o.far,Math.hypot(dx,dy));
    const l=w?Math.hypot(dx,dy):Math.abs(dx);if(l>R*1.12){const f=1-R*1.12/l;cx+=dx*f;if(w)cy+=dy*f;dx-=dx*f;if(w)dy-=dy*f}
    const L=dx<0?Math.max(38,Math.min(R,cx-6)):R;let x=dx/L,y=dy/R;if(w){const m=Math.hypot(x,y);if(m>1){x/=m;y/=m}key.ax=-x}else{x=Math.max(-1,Math.min(1,x));y=0;key.ax=-Math.sign(x)*Math.pow(Math.max(0,Math.abs(x)-.08)/.92,1.7)}
    key.ay=-y;el.style.translate=`${cx-hx}px ${cy-hy}px`;o.show(x,y)};
  pad.addEventListener('pointerdown',e=>{try{pad.setPointerCapture(e.pointerId)}catch{}const b=(el.style.translate='',el.getBoundingClientRect());hx=b.left+b.width/2;hy=b.top+b.height/2;
    if(id!==null||eyes.fresh()||Math.hypot(Math.max(0,e.clientX-hx),Math.min(0,e.clientY-hy))>b.width/2+(e.pointerType==='mouse'?14:24)){lent.add(e.pointerId);eyes.down(e);return}
    id=e.pointerId;cx=e.clientX;cy=e.clientY;o.on=true;o.far=0;o.t0=performance.now();el.classList.add('on');mv(e)});
  pad.addEventListener('pointermove',mv);for(const n of['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(n,e=>{if(lent.delete(e.pointerId))eyes.up(e);else if(e.pointerId===id)o.end()});pad.addEventListener('contextmenu',e=>e.preventDefault());return o})();
const coach=new Coach({cam,st,key,store,touch,tick:()=>snd.tick(1250,.09,.10),say:toast});$('#cl').onclick=()=>{$('#bl').click();coach.again()};
let again=0;const tap=id=>()=>{const b=$(id);if(b&&!b.hidden)b.click()},play=f=>()=>{if(!st.paused)f()};
const tips=()=>{if(!store.get('keys',false)&&!coach.list.length){store.set('keys',true);toast('WASD로 움직이고, Shift는 빠르게, Space는 멈춤이에요. H를 누르면 전체 키가 나와요')}};
const kb=keyboard(key,()=>st.mode,{
  space(){if(st.mode!=='walk'||!auto||st.sit||st.done||st.paused)return;st.halt=!st.halt;toast(st.halt?'멈췄어요. 스페이스를 다시 누르면 이어서 걸어요':'다시 걸어요')},
  shift(){if(st.mode==='gondola'||st.mode==='train')$('#ctl [data-k=warp]')?.click()},KeyC:play(view),KeyE:play(sit),KeyF:tap('#au'),KeyM:menu,KeyP:tap('#bp'),KeyH(){$('#bl').click();if(!$('#set').hidden)$('.keys').scrollIntoView({block:'end'})},up:tips,down:tips,left:tips,right:tips,
  KeyR(){const t=performance.now();if(t-again<2500){again=0;go(cur())}else{again=t;toast('R을 한 번 더 누르면 처음부터 다시 시작해요')}},
  Enter(){coach.skip()},
  Escape(){$('#set').hidden?$('#bp').click():$('#bl').click()}},
  e=>{if(!$('#mapw').hidden){if(e.code==='Escape')$('#mx').click();return true}if(!$('#menu').hidden){if((e.code==='Escape'||e.code==='KeyM')&&st.mode)$('#x').click();return true}if(air?.on){air.key(e);return true}return!st.mode||!$('#load').hidden});
addEventListener('blur',()=>{stick.end();for(const k in key)key[k]=0});
// one finger looks around, two fingers (or the wheel) zoom
const fing=new Map();let pinch=0;const spread=()=>{const[a,b]=[...fing.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])},grab=id=>{const p=fing.get(id);st.drag=id;st.lx=p[0];st.ly=p[1]};
function zoom(k){if(st.mode==='train'&&!(st.out>1)?st.view<2:st.view===1)st.zoom1=Math.max(.36,Math.min(1.25,(st.zoom1||1)*k));else st.zoom=Math.max(.42,Math.min(st.mode==='gondola'?1.8:2.8,(st.zoom||1)*k))}
const eyes={t:0,fresh:()=>fing.size===1&&performance.now()-eyes.t<220,down(e){if(!$('#set').hidden)$('#bl').click();if(document.body.classList.contains('end')&&!$('#res').classList.contains('min'))card(1);fing.set(e.pointerId,[e.clientX,e.clientY]);if(fing.size===1){const q=stick.lend();if(q)fing.set(q[0],[q[1],q[2]])}eyes.t=performance.now();if(fing.size===2){pinch=spread();st.drag=0}else if(fing.size===1)grab(e.pointerId)},
 move(e){if(!fing.has(e.pointerId))return;fing.set(e.pointerId,[e.clientX,e.clientY]);if(fing.size>=2){const n=spread();if(pinch>8&&n>8)zoom(pinch/n);pinch=n;st.free=0;return}
  if(st.drag!==e.pointerId)return;const s=.0052*(st.view===1?Math.min(1,st.zoom1||1):1);st.yaw-=(e.clientX-st.lx)*s;st.pitch=Math.max(-.9,Math.min(st.mode==='para'&&st.view===1?1.35:.8,st.pitch+(e.clientY-st.ly)*s*(st.view===1?1:-1)*.8));st.lx=e.clientX;st.ly=e.clientY;st.free=0},
 up(e){if(!fing.delete(e.pointerId))return;st.free=0;if(fing.size===1)grab([...fing.keys()][0]);else if(fing.size>=2)pinch=spread();else{st.drag=0;st.yaw=Math.atan2(Math.sin(st.yaw),Math.cos(st.yaw))}}};
canvas.addEventListener('pointerdown',e=>{try{canvas.setPointerCapture(e.pointerId)}catch{}eyes.down(e)});canvas.addEventListener('pointermove',e=>eyes.move(e));for(const n of['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(n,e=>eyes.up(e));
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(Math.max(-60,Math.min(60,e.deltaY*(e.deltaMode?20:1)))*(e.ctrlKey?.010:.0022)))},{passive:false});
for(const n of['gesturestart','gesturechange'])document.addEventListener(n,e=>e.preventDefault());
function view(){const n=st.mode==='gondola'?2:3;st.view=(st.view+1)%n;st.userView=st.mode!=='gondola'&&st.mode!=='train';st.yaw=st.pitch=0;st.zoom=st.zoom1=1;st.snap=true;toast((!(st.mode==='train'&&st.out)&&VIEWS[st.mode]||VIEWS.default)[st.view]+' 시점')}
function pause(v=!st.paused){st.paused=v;document.body.classList.toggle('paused',v);if(v){key.rew=st.rew=0;stick.end();snd.update(0,{})}$('#bp').setAttribute('aria-pressed',v);$('#bp').innerHTML=v?'<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg>':'<svg viewBox="0 0 24 24"><path d="M8.5 5.5v13M15.5 5.5v13"/></svg>';$('#bp').setAttribute('aria-label',v?'계속하기':'일시정지')}
const badge=k=>{const b=store.get('best',{})[k];return b?fmt(b):store.get('seen',{})[k]?'다녀왔어요':''};
function menu(){$('#list').innerHTML=LIST.map(k=>{const a=info(k);return`<button data-m="${k}"${k===cur()?' class="cur"':''}><img src="data/th_${k}.webp" alt="" width="400" height="250"><b>${a.ko}</b><span>${a.from} → ${a.to}</span>${badge(k)?`<i>${badge(k)}</i>`:''}</button>`}).join('');$('#list').querySelectorAll('button').forEach(e=>e.onclick=()=>{snd.start();go(e.dataset.m)});$('#x').hidden=!st.mode;$('#menu').hidden=false;$('#set').hidden=true;$('#bl').setAttribute('aria-expanded',false);pause(true)}
$('#bj').onclick=menu;$('#x').onclick=()=>{$('#menu').hidden=true;pause(false)};$('#bv').onclick=view;$('#br').onclick=()=>{$('#bl').click();go(cur())};$('#bp').onclick=()=>{pause();if(st.paused)toast('화면을 밀어서 풍경을 둘러보세요')};
$('#bl').onclick=()=>{const h=$('#set').hidden=!$('#set').hidden;$('#toast').classList.remove('on');$('#bl').setAttribute('aria-expanded',!h)};$('#hr').oninput=e=>{const h=+e.target.value;$('#hv').textContent=`${Math.floor(h)}시 ${String(Math.round(h%1*60)).padStart(2,'0')}분`};$('#hr').onchange=e=>setHour(+e.target.value);
document.querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>setHour(+b.dataset.h));
const muteUI=()=>{const m=!snd.on;$('#bs').setAttribute('aria-pressed',m);$('#bs').innerHTML=`<svg viewBox="0 0 24 24"><path d="M4 10v4h4l5 4V6l-5 4z"/>${m?'<path d="M17 10l4 4M21 10l-4 4"/>':'<path d="M16.5 9a4 4 0 010 6M19 6.5a8 8 0 010 11"/>'}</svg><span>${m?'소리 꺼짐':'소리 켜짐'}</span>`};
{const v=$('#vo'),show=()=>$('#vv').textContent=Math.round(v.value*100)+'%';v.value=snd.vol=store.get('vol',.5);show();v.oninput=()=>{snd.start();snd.volume(+v.value);if(!snd.on&&+v.value>0){snd.mute(false);store.set('mute',false);muteUI()}store.set('vol',+v.value);show()}}
$('#bs').onclick=()=>{snd.start();snd.mute(snd.on);store.set('mute',!snd.on);muteUI()};snd.on=!store.get('mute',false);muteUI();
$('#bf').onclick=async()=>{try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen()}catch{toast('이 기기에서는 전체 화면을 쓸 수 없어요')}};
$('#au').setAttribute('aria-pressed',auto);$('#au').onclick=e=>{auto=!auto;st.halt=false;store.set('auto',auto);$('#au').setAttribute('aria-pressed',auto);e.currentTarget.blur();toast(auto?'자동 주행을 켰어요. 직접 조작하면 잠시 넘겨받을 수 있어요':'자동 주행을 껐어요')};$('#as').checked=assist;$('#as').onchange=e=>{assist=e.target.checked;store.set('help',assist)};$('#fs').checked=!($('#fps').hidden=!rate.on);$('#fs').onchange=e=>{rate.on=e.target.checked;$('#fps').hidden=!rate.on;$('#fps').textContent='';store.set('fps',rate.on)};$('#qs').value=qName;$('#qs').onchange=e=>{store.set('q',e.target.value);toast('화질은 새로고침하면 바뀌어요')};

// ---- frame
function resize(){const w=innerWidth,h=innerHeight;fine=finest();pace.least=Math.min(1,Q.least/fine);pace.k=Math.max(pace.k,pace.least);R.setPixelRatio(Math.round(fine*(air?.on?sweep:pace).k*50)/50);R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}addEventListener('resize',resize);
let last=0,envT=0,pics=0;const eyeWas=new V3(1e9,0,0);const clock={t:0};
const FAST=new Set(['cart','bike','flyer','glider']);
function render(dt){U.uTime.value=clock.t;if(hiker.root.visible&&st.mode){gaze(dt);hiker.blink(dt);rider()}if(st.mode==='train'&&st.out)arrival.pose(cam,W.gait);PM.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);frus.setFromProjectionMatrix(PM);cliffLod(cam.position);st.nodes=terrain.update(cam,frus);ground2.update(cam,frus);trees.update(cam,frus);grass.ease(dt);const jump=eyeWas.distanceToSquared(cam.position)>4,half=!jump&&dt>0&&dt<1/45;eyeWas.copy(cam.position);grass.update(cam,frus,R,canvas.height,half);if(lakes){lakes.update(cam,frus,mirror);if(lakes.on){terrain.update(cam,frus);st.nodes=terrain.g.instanceCount}}if(jump||!(++pics&3))cullProps(cam.position);herd.update(cam,frus);cable.update(st.mode==='gondola'&&!air?.on,cam.position);if(jump||keptN!==still.n){keep.stale=true;keptN=still.n}placeSun();still.update(cam.position,frus,sky.sun.target.position,U.uSun.value,shR,air?.on?3:undefined);streets.update(cam,fwd,U.uSun.value,pos.y);if(air?.on&&sky.sun.shadow.map)sky.sun.shadow.autoUpdate=false;/* nothing seen from there is near enough to show one */snowing(dt);R.info.reset();keep.armed=keep.on;R.render(scene,cam);keep.armed=false;rush.draw(R,cam,dt,FAST.has(st.mode)&&!air?.on&&!st.paused&&!st.done&&!st.rew,pos,st.view===1,pace.g>pace.low+.04?1:0);const rw=!!st.rew&&!!st.mode;vhs.draw(R,rw,dt);if(rw!==rewOn){rewOn=rw;document.body.classList.toggle('rew',rw)}if(rw){const b=tape.back;$('#rwt').textContent=st.rewHead?'처음이에요':`-${String(b/60|0).padStart(2,'0')}:${String(Math.floor(b%60)).padStart(2,'0')}:${String(Math.floor(b%1*25)).padStart(2,'0')}`}}
let rewOn=false;const mirror=[];
function count(t){const d=t-rate.t;if(d<0||d>3000||!rate.on){rate.t=t;rate.n=0}else{rate.n++;if(d>=500){$('#fps').textContent=Math.round(rate.n*1000/d)+(st.mode?' / '+pace.goal:'')+' fps';rate.t=t;rate.n=0}}}
// Shaders are prepared behind the loading picture: one met for the first time on the way holds the ride up for as long as it compiles.
// compile() leaves out the shadow pass, so one object of every kind that casts a shadow is drawn once as well
// the shadow of a solid thing does not depend on its picture; with the picture left in, three.js makes one more shader, at a moment that depends on what happened to be drawn before
THREE.Object3D.prototype.onBeforeShadow=(r,o,c,k,g,m)=>{if(m.map&&!m.alphaTest)m.map=null};
let warmed=false;
/** one of every kind of thing that casts a shadow */
function casters(){const kinds=new Map();scene.traverse(o=>{if(!o.isMesh||!o.castShadow)return;const g=o.geometry.attributes;for(const m of[o.material].flat()){const k=[o.customDepthMaterial?.uuid,m.shadowSide??m.side,m.alphaTest>0,!!m.map,!!m.alphaMap,m.vertexColors,o.isInstancedMesh,!!o.instanceColor,o.isSkinnedMesh,!!o.geometry.morphAttributes.position,!!g.uv,!!g.normal].join();if(!kinds.has(k))kinds.set(k,o)}});return new Set(kinds.values())}
/** makes sure `o` is drawn wherever it is; what it changed goes into `was`, for back() */
function force(o,was){was.push([o,'frustumCulled',o.frustumCulled]);o.frustumCulled=false;was.push([o.layers,'mask',o.layers.mask]);o.layers.mask=1;for(let q=o;q;q=q.parent)if(!q.visible){was.push([q,'visible',false]);q.visible=true}}
const undo=was=>{for(const[o,k,v]of was.reverse())o[k]=v;R.shadowMap.needsUpdate=true};
function warm(){warmed=true;R.compile(scene,cam);mirrored(o=>R.compile(o,cam,scene));
  const was=[];for(const o of casters())force(o,was);R.shadowMap.needsUpdate=true;R.render(scene,cam);undo(was);
  for(const p of R.info.programs)p.getUniforms()} // a browser may put off the end of the work until a shader is first asked about
function mirrored(f){if(!lakes)return;const t=new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType});R.setRenderTarget(t);for(const o of mirror)f(o);R.setRenderTarget(null);t.dispose()} // what a lake mirrors
/** the same without holding the page up: the browser compiles beside us, and what has to be sent to the graphics card goes there piece by piece */
async function ahead(say){if(rush.on)R.compile(rush.s,rush.e);const all=scene.children.slice(),light=o=>o.isLight||o===sky.sun.target,work=all.filter(o=>!light(o));let i=0;
  for(const o of work){R.compile(o,cam,scene);say(.2*++i/work.length);await breath()}
  mirrored(o=>R.compile(o,cam,scene));await breath();
  for(const end=performance.now()+15e3;performance.now()<end&&!R.info.programs.every(p=>p.isReady());)await wait(30);
  i=0;for(const p of[...R.info.programs]){p.getUniforms();say(.2+.3*++i/R.info.programs.length);await breath()}
  const alone=(some,more)=>{const was=[];for(const o of work)if(o.visible&&!some.has(o)){was.push([o,'visible',true]);o.visible=false}more?.(was);R.shadowMap.needsUpdate=true;R.setViewport(0,0,24,24);R.render(scene,cam);R.setViewport(0,0,innerWidth,innerHeight);undo(was)}; // small: only the preparation counts
  const kinds=[...casters()],few=3;for(i=0;i<kinds.length;i+=few){alone(new Set(),was=>{for(const o of kinds.slice(i,i+few))force(o,was)});say(.5+.2*i/kinds.length);await breath(0)}
  // the pictures of the first flight, from its end and from halfway, small: whatever comes into view on the way is on the card already
  const look=k=>{if(air.on)air.peek(k);R.setViewport(0,0,24,24);render(0);R.setViewport(0,0,innerWidth,innerHeight)};if(air.on){air.peek(.999);frus.setFromProjectionMatrix(PM.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));terrain.update(cam,frus);ground2.update(cam,frus);trees.update(cam,frus);cullProps(cam.position);still.update(cam.position,frus,sky.sun.target.position,U.uSun.value,shR,3)}
  const seen=work.filter(o=>o.visible);const n=Math.ceil(seen.length/10);for(i=0;i<seen.length;i+=n){alone(new Set(seen.slice(i,i+n)));say(.7+.3*i/seen.length);await breath(0)}
  say(1);for(const k of air.on?[.9,.8,.7,.6,.5,.4,.3,.2,.1]:[0]){look(k);await breath(0)}
  if(air.on){await tempo();await gauge();air.peek(0);render(0)}
  warmed=true}
const turn=limit(MOST);function frame(t){requestAnimationFrame(frame);if(!turn(t,pace.hz))return;const real=Math.max(0,(t-last)/1000||0),dt=Math.min(.05,real);last=t; // a browser can hand out a time before the last one: never run backwards
  if(!ready||idle||document.hidden||window.__manual)return;count(t);const began=performance.now();if(!warmed){const a=performance.now();warm();rate.warm=performance.now()-a}clock.t+=dt;sky.step();if(envT>0&&!sky.tiles&&sky.dm.uniforms.k.value>=1){envT=0;reflect(R,sky)}
  adapt(dt);
  if(!st.paused&&term){const d=air?.on||st.mode?dt:0;term.run(d,cam.position);cars.run(d,cam.position,inSight)}
  if(air?.on||st.mode&&!st.paused&&st.mode!=='gondola')cable.run(dt); // riding it, step() moves the rope
  if(air?.on){air.update(Math.min(.3,real));herd.live(dt,clock.t,cam);snd.update(dt,{})}
  else if(st.mode&&!st.paused){const n=Math.max(1,Math.ceil(dt/.017));for(let i=0;i<n;i++)step(dt/n);camera(dt);coach.update(dt);hud(dt);herd.live(dt,clock.t,cam,snd);field.live(clock.t,cam.position);snd.update(dt,{water:stream(pos.x,pos.z),rew:st.rew&&!st.rewHead?tape.rate:0,speed:Math.abs(st.v),rolling:st.mode==='cart'||st.mode==='bike'?(st.mode==='cart'?1:.55)*(paved(pos.x,pos.z)?.4:1):st.mode==='train'&&!st.out?.45:0,brake:st.brk&&(st.mode==='cart'||st.mode==='bike')?1:0,cable:st.mode==='train'?(st.out?0:Math.min(.8,st.v*.09)):st.mode==='gondola'?(st.out?.25:1):st.mode==='flyer'||st.mode==='glider'?.8:0,quiet:st.mode==='gondola'&&st.view===1||st.mode==='train'&&st.view<2&&!(st.out>1)?1:0})}
  else if(st.mode){if($('#menu').hidden&&$('#mapw').hidden){st.free=0;camera(dt)}} // paused: the world stands still, the view can still be turned and zoomed
  if(air?.on||st.paused||!st.mode)coach.rest();
  render(dt);if(P.has('stat'))(stat??=new Stat(R)).add(air?.on?air.k<1&&air.frames>5?'비행':null:st.mode&&!st.paused?'이동':null,real,performance.now()-began,()=>`${canvas.width}x${canvas.height}, 화면 ${pace.hz} Hz`+(air?.on?sweep.gauge?`, 잰 값 ${sweep.gauge.map(v=>v.toFixed(1)).join('+')} ms`:'':`, 풀 ${pace.g.toFixed(2)}, 단계 ${pace.lv}`))}
let stat;
// keep it as smooth as the screen allows (pace.js): the fineness of the picture first, then grass, then distant trees
// a full screen window on a Mac would have 7.5 million points, all that its graphics card can do in a sixtieth of a second; ROOF is less than half, and a window up to about 1024x768 stays as fine as the screen
const ROOF=3.2e6,finest=()=>Math.min(devicePixelRatio||1,Q.dpr,P.has('dpr')?9:Math.sqrt(ROOF/(innerWidth*innerHeight)));
let fine=finest();const pace=new Pace({least:Math.min(1,Q.least/fine),most:MOST,grass:Math.max(.3,Math.min(.75,.33/Q.grass)),set:store.get('pace.'+qName,{k:Math.min(1,1.2/fine)})});
// from the air. Changing the size of the picture costs a picture itself, so for a flight it is settled beforehand, by timing one behind the loading picture (gauge), and changed on the way only once and only if that was far off.
// fly: how fine while the camera flies, when nobody sees it; rest: standing still
const least=Math.min(1,.7/fine),sweep={k:Math.min(1,1/fine),fly:Math.min(1,1/fine),rest:1,on:true,cut:false,t:0,n:0};
function hover(dt){const on=air.k<1&&!air.leave;if(on!==sweep.on){sweep.on=on;sweep.cut=false;sweep.t=sweep.n=0;const k=on?sweep.fly:Math.max(sweep.fly,Math.min(sweep.rest,pace.k));if(k!==sweep.k){sweep.k=k;resize()}}
  if(!on||sweep.cut)return;sweep.t+=dt;if(++sweep.n<3||sweep.t<.6)return;const r=sweep.n/sweep.t/pace.goal;sweep.t=sweep.n=0;if(r<.7&&sweep.k>least){sweep.cut=true;sweep.k=sweep.fly=Math.max(least,sweep.k*Math.sqrt(r));resize()}}
/** how long the graphics card takes for the fullest view of the flight: once tiny, once whole. What is over goes into the fineness of the picture */
async function gauge(){const gl=R.getContext(),px=new Uint8Array(4),time=async full=>{let b=1e9;for(let i=0;i<3;i++){await breath(0);if(!full)R.setViewport(0,0,24,24);const t=performance.now();render(0);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);b=Math.min(b,performance.now()-t);R.setViewport(0,0,innerWidth,innerHeight);if(b>150)break}return b};
  resize();air.peek(.75);const a=await time(false),b=Math.max(.1,await time(true)-a),k=ms=>Math.max(least,Math.min(1,sweep.k*Math.sqrt(Math.max(0,ms-a)/b)));sweep.fly=k(800/pace.goal);sweep.rest=k(800/Math.min(60,pace.goal));sweep.k=sweep.fly;sweep.gauge=[a,b];resize()}
function adapt(dt){if(air?.on)return hover(dt);if(!st.mode||st.paused||st.rew||vhs.k)return pace.rest();if(!pace.tick(dt))return;resize();grass.density(pace.g);trees.to.R=Q.treeR*(pace.lv>1?.72:1);trees.to.K=Q.treeK*(pace.lv>2?.7:1);store.set('pace.'+qName,{k:pace.k,g:pace.g})}
/** measured behind a covered picture, with nothing drawn meanwhile */
let idle=false;async function tempo(){if(window.__manual)return;idle=true;const h=await Promise.race([refresh(),new Promise(r=>setTimeout(()=>r(0),700))]);idle=false;if(h)pace.hz=Math.max(h,55)}
// ---- from the air: picking a place, at the start and again from the menu
let ground2,rail,roadsT,term,cars,train,arrival,air=null,seenBy=null;const things=()=>[hiker.root,cart.root,bike.root,harness.root,eagle.root,wing.root,myCabin,train.root];
function aloft(first){const f=$('#fade'),in_=()=>{pause(true);$('#menu').hidden=true;card(0);seenBy=things().map(o=>o.visible);things().forEach(o=>o.visible=false);field.show(false);air.show(first)};if(first)return in_();f.classList.add('on');setTimeout(()=>{in_();setTimeout(()=>f.classList.remove('on'),160)},280)}
function land(){const f=$('#fade');f.classList.add('on');setTimeout(()=>{air.hide();things().forEach((o,i)=>o.visible=seenBy[i]);field.show(st.mode==='para');st.snap=true;pause(false);if(st.done)card(1);f.classList.remove('on')},280)}

// built as they really look: the station and the hotels round it (tools/gstation.py), Eiger+ and its pavilion (center.js)
const TOWN=[[-1437,2184],[-1441,2150],[-1502,2166],[-1520,2158],[-1389,2123],[-1366,2128],[-1348,2125],[-1480,2163],[-2634,2033],[-2537,2129],[-2406,2200],[-2326,2224],[-1298,2180],[-1296,2223]].map(([x,z])=>({x,z,r:2.5}));
const LAKECOWS=[[-2030,-2745,30,3],[-2202,-2718,16,4],[-2124,-2772,14,2],[-2360,-2982,20,3],[-2412,-3012,14,3],[-2000,-2808,16,3],[-2640,-2898,16,4],[-2202,-2496,20,4],[-2094,-2562,16,3]]; // x, z, spread, how many
const SP=new THREE.Sphere(new V3(),7),inSight=p=>{SP.center.copy(p);return frus.intersectsSphere(SP)};
/** the first flight is over: work that can wait does not make it stumble */
async function landed(){while(!window.__manual&&(!ready||air.on&&air.intro))await wait(300)}
async function town(n=0){try{const m=await later('grindelwald');m.position.set(-1460,1034,2140);m.updateMatrixWorld(true);m.traverse(o=>{if(o.isMesh&&/^(leaf|flower|iron|brown|slat)/.test(o.material.name)){cull.push(o);o.geometry.computeBoundingSphere();o.userData.at=o.geometry.boundingSphere.clone().applyMatrix4(o.matrixWorld);o.userData.range=480}});await R.compileAsync?.(m,cam,scene).catch(()=>{});scene.add(m);hotels(scene);still.settle();landed().then(()=>arrival.walls.read(scene,[train.root,hiker.root,cart.root,bike.root,terrain.mesh,sky.mesh]))}catch(e){if(n<3)setTimeout(()=>town(n+1),4000*(n+1))}}
async function boot(){try{
  resize();let say='알프스를 내려받는 중';const part=k=>{$('#load').style.setProperty('--d',26+k*70+37*Math.max(0,k*10-9));$('#bar i').style.transform=`scaleX(${k})`;$('#load p').textContent=`${say} ${Math.round(k*100)}%`},n=p=>part(Math.min(.7,p*.7)); // download to 70%, building to 90%, shaders and pictures to the end
  for(const n of['grindelwald','vbahn','cars'])later(n).catch(()=>{}); // asked for now: they stand in the first view
  const [T,,,NAT,COW]=await Promise.all([(async()=>{const[gravel,grass,rock,fir,leaf,bark,turf,cow,setts,grain,road]=await Promise.all([tex('data/t_gravel.webp'),tex('data/t_grass.webp'),tex('data/t_rock.webp'),tex('data/t_fir.webp',1,false),tex('data/t_leaf.webp',1,false),tex('data/t_bark.webp',1),tex('data/t_turf.webp',0,false),tex('data/t_cow.webp',1),tex('data/t_setts.webp'),tex('data/t_detail.webp'),tex('data/t_road.webp')]);return{road,gravel,grass,rock,fir,leaf,bark,turf,cow,setts,grain}})(),load(R,Q,n),loadModels(),fetch('models/nature.json').then(r=>{if(!r.ok)throw new Error('nature');return r.json()}),fetch('models/cow.json').then(r=>{if(!r.ok)throw new Error('cow');return r.json()})]);
  say='나무와 집을 세우는 중';await wait(30);
let built=0;const up=()=>{part(.7+.2*++built/35);return breath()}; // every kind of thing in turn, with a pause for the browser between them
  terrain=new Terrain(Q,T);const ring=farRing();mirror.push(terrain.mesh,ring,sky.mesh);await up();survey();U.tGrain.value=T.grain;await up();ground2=new Floor(scene,T);await up();rivers(scene);scene.add(terrain.mesh,ring,sky.mesh,sky.sun,sky.sun.target,sky.hemi);
  const L=sky.sun;L.castShadow=true;L.shadow.mapSize.set(Q.shadow,Q.shadow);L.shadow.bias=-.00006;L.shadow.normalBias=.035;L.shadow.radius=1.3;shadowRange();keep=new Keep(R,L,P.get('keep')!=='0');streets=new Town(R,L,Q.near,P.get('town')!=='0');
  await up();cable=cableway(scene);await up();walkT=cliffWalk(scene,T,Q);await up();zip=zipline(scene);await up();glide=gliderLine(scene);await up();valley(scene);await up();rail=railway(scene,Q,T);await up();roadsT=roadworks(scene,rail);await up();term=vbahn(scene);cars=new Traffic(scene,roadsT,{n:small||qName==='low'?26:36,near:small||qName==='low'?90:150,far:small||qName==='low'?520:900});await up();busBays(cars);carParks(cars);await up();center(scene,T);await up();houses(scene,[...cable.stations,{x:-811,z:2069,r:3},{x:185,z:-1742,r:14},{x:915,z:-1650,r:14},{x:187.5,z:-1725.6,r:12},{x:878,z:-1612,r:14},{x:69.7,z:-1780.3,r:9},{x:114.6,z:-1789.8,r:9},{x:143,z:-1914.4,r:9},{x:-2149.4,z:-2755.1,r:8},...TOWN]);await up();{const m=MODELS.summit;m.position.set(75,2165,-1785);m.updateMatrixWorld(true);scene.add(m);roofGrass(scene,m,Math.round(4200*Q.grass))}await up();fences(scene);await up();cartStart(scene);await up();lakes=new Lakes(R,scene,Q,terrain,sky);await up();spots.lake=lakeWalk();spots.view=firstView(scene,Q.grass);await up();{const h=shelter(scene);buildBenches(scene);mirror.push(h)}await up();rocks(scene,T,NAT);await up();{const E=spots.lake,free=E.free,flat=(x,z)=>free(x,z)&&shore(x,z)>5&&gravel(x,z)>3.2&&!nearBench(x,z);herd=new Cows(scene,COW,T.cow,{ok:flat,herds:LAKECOWS});E.free=(x,z)=>free(x,z)&&!herd.at(x,z);mirror.push(...herd.lod.map(l=>l.m))}await up();field=sites(scene);
  await up();for(const k of['cart','bike']){roads[k]=new Road(k);const r=roads[k];for(let km=500;km<r.len;km+=500){r.place(km,5.2+r.extra(km)*1.6,tmp);signpost(scene,tmp.x,tmp.z,r.T.dir(km,tmp2).x?Math.atan2(-tmp2.x,-tmp2.z):0,k==='cart'?'Bort':'Grindelwald',`${k==='cart'?'Mountain Cart':'Trottibike'} · ${((r.len-km)/1000).toFixed(1)} km`,{bg:'#b3202a',ink:'#fff'})}}
  await up();trees=new Trees(R,scene,Q,T);if(keep.on)keep.fixed=trees.kept();await up();grass=new Grass(scene,Q,NAT,T);grass.density(grass.k=pace.g);
  await up();hiker=new Rider();mirror.push(hiker.root);await up();cart=new Cart();await up();bike=new Bike();await up();harness=new Harness();await up();eagle=new Eagle();await up();wing=new Wing();scene.add(wing.root);scene.add(eagle.root);myCabin=new THREE.Group();{const c=cabin();myCabin.add(c);myCabin.door=c.door}await up();train=new Train(scene,rail);arrival=new Arrival({train,rail,cars,rider:hiker,snd});scene.add(cart.root,bike.root,harness.root,myCabin);[cart,bike,harness,eagle,wing].forEach(o=>o.root.visible=false);myCabin.visible=false;
  await up();flakes=new Snowfall(scene,{low:2600,mid:4500,high:7000}[qName]||(small?2600:touch?4500:7000));await up();spray=new Spray(scene,P.get('spray')!=='0');weather(wx,true);setHour(P.has('h')?+P.get('h'):hour,true);scene.add(hiker.root);hiker.pose('stand');pos.copy(walkT.at(walkT.len-1,tmp));
  // the three fellow riders of the glider are made from the rider: here, not in the moment one sets off
  {const r=hiker.root,at=r.parent,v=r.visible;r.visible=true;eagle.body.add(r);hiker.gear(true);hiker.pose('fly');eagle.crew(hiker,i=>prone(i,0),0);r.removeFromParent();at?.add(r);r.position.set(0,0,0);r.rotation.set(0,0,0);r.visible=v}
  air=new Air({cam,info,lines:{gondola:cable.line,train:rail.T,walk:walkT,short:walkT.short,view:spots.view.T,lake:spots.lake.T,flyer:zip.T,glider:glide.T,cart:roads.cart.T,bike:roads.bike.T,para:field.T},badge,sound:()=>snd.start(),can:()=>!!st.mode,back:land,enter:k=>go(k)});for(const o of things())o.userData.live=true;for(const m of trees.far)m.matrixAutoUpdate=false;still.settle();
  // the village, the station and the cars belong to the first flight: arriving in the middle of it, each of them would stop it. Should the network be slow, it starts without them
  await Promise.race([Promise.all([town(),term.load(R,cam).then(()=>still.settle()).catch(e=>console.warn(e)),cars.load(R,cam).then(()=>still.settle()).catch(e=>console.warn(e))]),wait(6000)]);
  if(back?.m&&info(back.m))resume(back);else aloft(true);
  if(!window.__manual){say='풍경을 그리는 중';await ahead(k=>part(.9+.1*k));}ready=true;
  $('#load p').textContent='';$('#bar').hidden=true;$('#load').style.removeProperty('--d');document.body.classList.add('ready');
  $('#go').onclick=()=>{snd.start();go(ORDER[0])}; // the day begins on the train
  if(!window.__manual)landed().then(()=>train.load(R,cam)).catch(()=>{}); // so that it stands ready when the button is pressed
 $('#mair').onclick=()=>aloft(false);
  const h=window.claude?.hot;h?.snapshot?.(()=>({m:cur(),s:st.s,t:st.t}));const re=d=>{if(!back&&d?.m&&info(d.m))resume(d)};h?.ready?h.ready(re):re(h?.data);
  window.G={still,keep,rush,pace,gaze,sharp:()=>streets,rail:()=>rail,streets:()=>roadsT,term:()=>term,cars:()=>cars,train:()=>train,arrival:()=>arrival,people,STOPS,TOWN,warm,coach,rate,myCabin,air,aloft,weather,flakes,spray,wing,field,target,MV,sit,gravel,benches,spots,lakes,shore,herd,rider,guard,FENCE,cart,bike,harness,roadDist,reflect:()=>reflect(R,sky),st,key,cam,step,camera,render,start,R,scene,roads,cable,zip:()=>zip,glide:()=>glide,eagle,setAuto:v=>auto=v,walk:()=>walkT,Rider,ANKLE,setHour,sky,clock,U,trees,terrain,grass,pos,height,W,hiker,hud,setAssist:v=>assist=v}}
  catch(e){console.error(e);fail('불러오지 못했어요. 인터넷 연결을 확인하고 새로고침해 주세요.')}}
requestAnimationFrame(frame);boot();
