// A browser may take the graphics memory back while the game is in the background. What was drawn or baked on the card is gone then, so the page is
// loaded afresh as soon as it is looked at again, and the ride goes on from the same spot. A page the browser threw away altogether comes back the same way.
const KEY='gf.back',read=()=>{try{return JSON.parse(sessionStorage.getItem(KEY))}catch{return null}},write=v=>{try{v?sessionStorage.setItem(KEY,JSON.stringify(v)):sessionStorage.removeItem(KEY)}catch{}};
const old=read();write(null);
/** what to go back to: only after our own reload, or when the browser had discarded the tab; an ordinary reload starts from the beginning */
export const back=old&&(old.again||document.wasDiscarded)?old:null;
/** losses while the game was being looked at, within the last three minutes: a sign of too little memory */
const hits=(back?.hits||[]).filter(t=>Date.now()-t<18e4);
export const tight=hits.length>1;
/** state(): what to remember; stop(): cover the picture and stop drawing; fail(): it keeps happening */
export function revive(canvas,{state,stop,fail}){
  let gone=false,shown=document.hidden?0:-1e9;const now=()=>performance.now();
  const reload=()=>{if(gone&&!document.hidden)location.reload()};
  const lost=()=>{if(gone)return;gone=true;const seen=!document.hidden&&now()-shown>5000;if(seen)hits.push(Date.now());write({...state(),again:1,hits});stop();if(hits.length>3)return fail();setTimeout(reload,60)};
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){if(!gone)write({...state(),hits});return}
    shown=now();if(gone)return reload();write(null);const g=canvas.getContext('webgl2');if(g?.isContextLost())lost()});
}
