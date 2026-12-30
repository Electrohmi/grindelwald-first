// ?stat=1: how the game runs on this very device, to read off a screenshot. The first flight and the ride each get their line.
const $=(t,p)=>Object.assign(document.createElement(t),p);
export class Stat{
  constructor(R){const gl=R.getContext(),e=gl.getExtension('WEBGL_debug_renderer_info');this.card=String(gl.getParameter(e?e.UNMASKED_RENDERER_WEBGL:gl.RENDERER)).slice(0,60);this.rows={};this.now=null;
    this.el=$('pre',{});this.el.style.cssText='position:fixed;left:8px;bottom:8px;z-index:9;margin:0;padding:8px 10px;border-radius:8px;background:rgba(0,0,0,.72);color:#fff;font:600 12px/1.45 monospace;white-space:pre-wrap;pointer-events:none;max-width:calc(100vw - 16px)';document.body.append(this.el);this.t=0}
  /** once for every picture. name: what is going on, null: nothing worth counting; dt: seconds since the last picture; js: milliseconds the page itself took; more(): the settings in use */
  add(name,dt,js,more){if(name!==this.now){this.now=name;if(name)this.rows[name]={d:[],js:0};this.skip=2}if(!name)return;if(this.skip-->0)return;const r=this.rows[name];r.d.push(dt*1000);r.js+=js;if(r.d.length>4000)r.d.shift();
    if((this.t+=dt)<.5)return;this.t=0;r.more=more();this.el.textContent=[this.card,...Object.entries(this.rows).map(([n,r])=>{if(!r.d.length)return n;const s=[...r.d].sort((a,b)=>a-b),sum=s.reduce((a,b)=>a+b,0),m=s[s.length>>1];return`${n}: ${Math.round(1000*s.length/sum)} fps, 보통 ${m.toFixed(1)} ms, 가장 긴 ${s.slice(-3).reverse().map(Math.round).join('/')} ms, 끊김 ${s.filter(v=>v>m*1.8).length}/${s.length}, js ${(r.js/r.d.length).toFixed(1)} ms${r.more?', '+r.more:''}`})].join('\n')}
}
