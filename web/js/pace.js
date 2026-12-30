// Sixty pictures a second, or as many as the screen shows if that is fewer; more would only make a phone warm. What gives way is, in this order, the fineness of the picture, then grass, then distant trees; it comes back when there is time to spare.
/** how often the screen changes its picture: the time between a few frames in which nothing is drawn (0: could not tell) */
export const refresh=(n=14)=>new Promise(done=>{const t=[];const f=now=>{t.push(now);if(t.length<=n)return requestAnimationFrame(f);const d=t.slice(1).map((v,i)=>v-t[i]).sort((a,b)=>a-b)[n>>1];done(d>4&&d<60?Math.round(1000/d):0)};requestAnimationFrame(f)});
/** no more than `most` pictures a second on a faster screen: at 120 Hz every other time, at 90 Hz two times out of three. A screen of about that speed is left alone, or a picture would drop out now and then */
export const limit=most=>{const step=1000/most;let due=0;return(t,hz)=>{if(hz<most*1.1)return true;if(t<due-1.2)return false;due=Math.max(Math.min(due,t+1),t-step)+step;return true}};
export class Pace{
  /** least: how small the picture may get, 1 = as fine as the setting allows; most: pictures a second that are enough; set: {k,g}, where it settled last time */
  constructor({least=1,most=165,grass=.3,set}={}){this.least=least;this.most=most;this.low=grass;this.hz=60;this.k=Math.min(1,Math.max(least,set?.k||1));this.g=Math.min(1,Math.max(grass,set?.g||1));this.lv=0;this.fresh()}
  /** a new ride: what was too much on the last one may do here */
  fresh(){this.t=this.n=0;this.good=0;this.top=1;this.topG=1;this.up=this.was=null}
  get goal(){return Math.min(this.hz,this.most)}
  rest(){this.t=this.n=0}
  /** once for every picture, dt: seconds since the last one. Returns true when something has changed */
  tick(dt){this.t+=dt;this.n++;if(this.t<1)return false;const fps=this.n/this.t;this.t=this.n=0;if(fps>this.hz*1.12)this.hz=Math.round(fps); // some browsers only speed up while the screen is touched
    const r=fps/this.goal,{k,g,lv}=this;
    if(r<.92){this.good=0;const w=this.was;
      if(!w||Math.abs(fps-w.fps)>w.fps*.05)this.was={fps,k,g,lv,n:0};
      else if(++w.n>=3&&Math.abs(fps-60)<1.5){this.hz=60;this.k=w.k;this.g=w.g;this.lv=w.lv;this.was=this.up=null;return true} // 60 whatever is left out: the browser holds it there, not the work. Then it may as well look good
      if(this.up==='k')this.top=k*.95;if(this.up==='g')this.topG=g*.9;this.up=null; // the last step up was one too many: not again on this ride
      this.k=Math.max(this.least,k*Math.max(.75,Math.min(.95,Math.sqrt(r))));
      if(r<.7||k<=this.least+.001)this.g=Math.max(this.low,g*.85);
      if(k<=this.least+.001&&g<=this.low+.001&&lv<3)this.lv++}
    else if(r>.965&&++this.good>=4){this.good=0;this.up=null;if(g<this.topG){this.g=Math.min(this.topG,g*1.12);this.up='g'}else if(k<this.top){this.k=Math.min(this.top,k*1.07);this.up='k'}}
    if(r>=.92)this.was=null;
    return this.k!==k||this.g!==g||this.lv!==lv}
}
