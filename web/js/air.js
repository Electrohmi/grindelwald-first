// The way in: the loading picture of the Eiger turns into the game's own view from the same spot, the camera backs away and climbs until all of First lies below,
// and the places where things begin can be picked from the air.
import * as THREE from 'three';
import {height} from './world.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),$=s=>document.querySelector(s),mix=(a,b,k)=>a+(b-a)*k,ease=k=>k*k*k*(k*(6*k-15)+10);
// where the pictures data/eiger_*.webp were taken from (tools/sunrise.cjs), and how the page crops them (object-position)
const DAWN={p:V(-2300,2000,1500),t:V(-3300,2800,7000),fov:42},CROP=[.52,.3];
// place: name, x, z, what begins there, camera from there. In the order in which the labels claim their room
const PLACES=[['그린델발트',-802,2070,['train','gondola'],[420,400,-900]],['보르트',-33,-298,['bike'],[360,330,-760]],['피르스트',90,-1800,['walk','short','view','flyer','para'],[430,190,-600]],
  ['슈렉펠트',880,-1613,['cart','glider'],[430,230,-620]],['바흐알프 호수',-1996,-2709,['lake'],[-1010,330,-410]]];
export class Air{
  /** o: cam, info(k), lines {k: Track}, badge(k), enter(k), back(), sound() */
  constructor(o){Object.assign(this,o);this.on=false;this.place=null;this.a=this.b=null;this.k=1;this.dur=1;this.yaw=this.vy=0;this.tilt=0;this.time=0;this.grow=0;this.frames=0;this.el=$('#air');this.cv=$('#rts');this.p=V();this.t=V();
    this.poly={};for(const k in o.lines){const T=o.lines[k],n=Math.max(8,Math.min(70,Math.round(T.len/45))),A=this.poly[k]=[];for(let i=0;i<=n;i++)A.push(T.at(T.len*i/n,V()).clone())}
    this.pl=PLACES.map(([name,x,z,acts,off],i)=>{const e=document.createElement('button');e.className='pin';e.innerHTML=`<i></i><em><b>${name}</b><span>${acts.length>1?`${o.info(acts[0]).ko} 등 ${acts.length}가지`:name===o.info(acts[0]).ko?'호숫가 산책':o.info(acts[0]).ko}</span></em>`;
      e.onclick=()=>{this.sound();this.go(i)};$('#pins').append(e);return{name,acts,e,f:V(x,height(x,z),z),off:V(...off)}});
    $('#ab').onclick=()=>this.place!=null?this.go(null):this.back();
    const el=this.el;let id=null,x=0,y=0;el.addEventListener('pointerdown',e=>{this.sound();if(this.k<1&&this.intro)this.fast=true;if(e.target.closest('button,#acts'))return;id=e.pointerId;x=e.clientX;y=e.clientY;el.setPointerCapture(id)});
    el.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;this.yaw=Math.max(-.7,Math.min(.7,this.yaw-(e.clientX-x)*.0022));this.tilt=Math.max(-.16,Math.min(.28,this.tilt+(e.clientY-y)*.0012));x=e.clientX;y=e.clientY});
    const up=e=>{if(e.pointerId===id)id=null};el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up)}
  /** the whole of First with the Eiger behind, seen from the north-east where the places lie side by side; a tall screen looks down more steeply, so that they stand above one another */
  wide(){const a=innerWidth/innerHeight;return a<.8?{p:V(100,6600,-6700),t:V(-880,1700,500),fov:64,s:0}:{p:V(2160,4500,-4700),t:V(-1080,2050,-100),fov:a>1.9?44:50,s:0}}
  near(i){const q=this.pl[i],n=innerWidth/innerHeight<.8?1.25:1;return{p:q.f.clone().addScaledVector(q.off,n),t:q.f.clone(),fov:50,s:.36}}
  show(intro){this.on=true;this.intro=!!intro&&!matchMedia('(prefers-reduced-motion:reduce)').matches;this.first=!!intro;this.fast=false;this.frames=0;this.yaw=this.tilt=this.vy=0;this.grow=0;this.place=null;this.leave=0;this.el.hidden=false;document.body.classList.add('air');this.label();
    this.b=this.wide();if(this.intro){this.a={...DAWN,s:0,crop:1};this.mid=V(-2350,3900,-1500);this.k=0;this.dur=7.5}else{this.a=this.b;this.k=1;this.mid=null}this.ui(!this.intro)}
  hide(){if(!this.on)return;this.on=false;this.el.hidden=true;$('#load').hidden=true;document.body.classList.remove('air');const c=this.cam;c.clearViewOffset();c.aspect=innerWidth/innerHeight;c.updateProjectionMatrix()}
  /** the view at k of the first flight, without starting it */
  peek(k){const{first,intro}=this,was=this.k;this.first=false;this.k=k;this.update(0);this.k=was;this.first=first;this.intro=intro;this.ui(!intro)}
  ui(v){this.el.classList.toggle('up',v)}
  go(i){this.a={p:this.p.clone(),t:this.t.clone(),fov:this.fov,s:this.s};this.b=i==null?this.wide():this.near(i);this.mid=null;this.k=0;this.dur=i==null?1.7:2;this.intro=false;this.yaw=this.tilt=0;this.place=i;this.hot=null;this.ui(true);$('#load').hidden=true;this.label()}
  label(){const i=this.place,q=i!=null&&this.pl[i];this.el.classList.toggle('at',!!q);this.pl.forEach((p,j)=>{p.e.classList.toggle('sel',j===i)});$('#at').textContent=q?q.name:'어디로 갈까요?';$('#as2').textContent=q?`해발 ${Math.round(q.f.y).toLocaleString()} m`:'가고 싶은 곳을 누르세요';
    $('#ab').hidden=!q&&!this.can();$('#ab span').textContent=q?'전체 보기':'하던 곳으로';const L=$('#acts');L.innerHTML=q?q.acts.map(k=>{const a=this.info(k),b=this.badge(k);return`<button data-m="${k}"><img src="data/th_${k}.webp" alt=""><b>${a.ko}</b><span>${a.from} → ${a.to}</span>${b?`<i>${b}</i>`:''}</button>`}).join(''):'';L.scrollLeft=0;
    L.querySelectorAll('button').forEach(e=>{e.onclick=()=>{if(this.leave)return;this.sound();this.leave=1e-3;this.enter(e.dataset.m)};e.onpointerenter=e.onfocus=()=>this.hot=e.dataset.m;e.onpointerleave=e.onblur=()=>this.hot=null})}
  update(dt){const c=this.cam,w=innerWidth,h=innerHeight;this.time+=dt;
    if(this.first){if(++this.frames===5){document.body.classList.add('lift');if(!this.intro)setTimeout(()=>{if(this.on)$('#load').hidden=true},900)}if(this.frames<5)dt=0} // the first frames compile the shaders, behind the picture
    if(this.k<1){this.k=Math.min(1,this.k+dt/this.dur*(this.fast?4:1));if(this.k===1){this.ui(true);if(this.intro){this.intro=false;$('#load').hidden=true}}else if(this.intro&&this.k>.8)this.ui(true)}
    const A=this.a,B=this.b,k=this.intro?ease(Math.max(0,(this.k-.12)/.88)):ease(this.k),p=this.p,t=this.t;
    if(this.mid){const q=1-k;p.copy(A.p).multiplyScalar(q*q).addScaledVector(this.mid,2*k*q).addScaledVector(B.p,k*k)}else p.copy(A.p).lerp(B.p,k);
    if(this.mid){const d=A.p.distanceTo(A.t);t.copy(A.t).lerp(B.t,ease(Math.min(1,k*1.1)))}else t.copy(A.t).lerp(B.t,k);
    this.fov=mix(A.fov,B.fov,k);this.s=mix(A.s,B.s,k);if(this.leave){this.leave+=dt;p.lerp(t,Math.min(.8,this.leave*this.leave*2.2))}
    const y=(this.yaw+Math.sin(this.time*.13)*.035)*(this.k<1?k:1),s=Math.sin(y),o=Math.cos(y),dx=p.x-t.x,dz=p.z-t.z,l=Math.hypot(dx,dz),dy=p.y-t.y;c.position.set(t.x+dx*o+dz*s,p.y+l*this.tilt,t.z-dx*s+dz*o);const g=height(c.position.x,c.position.z);if(c.position.y<g+90&&!this.leave)c.position.y=g+90;
    c.up.set(0,1,0);c.lookAt(t);
    // the page crops the picture to cover the screen: start with exactly that crop, then open up. In front of a place it stands above the cards
    const q=this.intro?1-k:0,W=mix(w,Math.max(w,h*16/9),q),H=mix(h,W*9/16,q);c.fov=this.fov;c.aspect=W/H;c.setViewOffset(W,H,(W-w)*CROP[0],(H-h)*CROP[1]+h*this.s*.5,w,h);c.updateMatrixWorld();
    if(this.k===1||(this.intro&&this.k>.8)||!this.intro)this.grow=Math.min(1,this.grow+dt/1.6);if(this.grow>0||!this.intro||this.k>.7)this.draw(w,h)}
  draw(w,h){const c=this.cam,v=this.v||=V(),d=Math.min(2,devicePixelRatio||1),cv=this.cv,g=cv.getContext('2d'),W=Math.round(w*d),H=Math.round(h*d);if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);
    const put=q=>{v.copy(q).project(c);return v.z<1?[(v.x+1)*w/2,(1-v.y)*h/2]:null},sel=this.place!=null&&this.pl[this.place].acts;if(this.grow>0&&!this.leave){g.lineJoin=g.lineCap='round';
      for(const k in this.poly){const L=this.poly[k],mine=sel&&(this.hot?k===this.hot:sel.includes(k)),n=(L.length-1)*ease(this.grow);g.globalAlpha=sel?(mine?1:.22):.95;g.beginPath();let pen=false;for(let i=0;i<=n;i++){const q=put(L[i]);if(!q){pen=false;continue}pen?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]);pen=true}
        const T=mine?3.5:2.2;g.strokeStyle='rgba(12,20,26,.6)';g.lineWidth=T+2.4;g.stroke();g.strokeStyle=mine?'#ffd94f':'#fff';g.lineWidth=T;g.stroke()}g.globalAlpha=1}
    // each label sits above, beside or below its point, wherever all of them are clear of one another, and stays there as long as it can
    const L=this.pl.filter((q,n)=>{q.s=put(q.f);const on=q.s&&(!sel||n===this.place);q.e.style.visibility=on?'':'hidden';if(on&&!q.w){q.w=q.e.lastChild.offsetWidth;q.t=q.e.lastChild.offsetHeight}return on});
    const at=(q,o)=>{const s=q.s;return[Math.max(8,Math.min(w-q.w-8,s[0]+[-q.w/2,16,-q.w-16,-q.w/2,16][o])),s[1]+[-q.t-16,-q.t/2,-q.t/2,16,-q.t+7][o]]},go=$('#go').getBoundingClientRect(),keep=[[0,0,250,h<470?70:90]];if(go.width)keep.push([go.left,go.top,go.right,go.bottom]);
    const cost=O=>{let n=0;const B=L.map((q,i)=>{const[x,y]=at(q,O[i]);if(y<8)n+=2;return[x,y,x+q.w,y+q.t]}),hit=(a,b,g)=>a[0]<b[2]+g&&a[2]>b[0]-g&&a[1]<b[3]+g&&a[3]>b[1]-g;for(let i=0;i<B.length;i++){for(const k of keep)if(hit(B[i],k,4))n+=2;for(let j=0;j<B.length;j++){if(j>i&&hit(B[i],B[j],5))n+=3;const s=L[j].s;if(!sel&&hit(B[i],[s[0],s[1],s[0],s[1]],i===j?-1:6))n+=2}n+=[0,.02,.02,.03,.04][O[i]]}return n};
    if(L.length&&(this.time>(this.sorted||0)+.25||L[0].o==null)){this.sorted=this.time;let O=L.map(q=>q.o??0),best=cost(O);if(best>=1||L[0].o==null){for(let r=0;r<3;r++)for(let i=0;i<L.length;i++)for(let o=0;o<5;o++){const T=[...O];T[i]=o;const c=cost(T);if(c<best){best=c;O=T}} // on the way one label after the other; every combination takes too long for one picture, so only once, standing still
        if(best>=1&&this.k===1&&this.all!==this.b){this.all=this.b;for(let m=0;m<5**L.length;m++){const T=L.map((_,i)=>Math.floor(m/5**i)%5),c=cost(T);if(c<best){best=c;O=T}}}}L.forEach((q,i)=>q.o=O[i])}
    for(const q of L){const[x,y]=at(q,q.o??=0),k=this.grow<.05||q.x==null?1:.16;q.x=mix(q.x??0,x-q.s[0],k);q.y=mix(q.y??0,y-q.s[1],k);q.e.style.transform=`translate(${q.s[0].toFixed(1)}px,${q.s[1].toFixed(1)}px)`;q.e.lastChild.style.transform=`translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`}}
  key(e){if(e.code==='Escape'){if(this.place!=null)this.go(null);else if(this.can())this.back()}}
}
