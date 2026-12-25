// The keyboard. What is held down is kept by its physical key (so the layout and the Korean input mode do not matter), and what it means depends on what one is doing.
// WASD or the arrows go and steer, Shift is faster, Space always stops: it is the brake on wheels and under the wing, and on foot one stands still.
const DIR={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',Space:'space',ShiftLeft:'shift',ShiftRight:'shift',KeyZ:'z',Backspace:'z'};
const wheels={down:'brake',space:'brake',z:'rew'},hang={up:'tuck',shift:'tuck',space:'tuck'};
const USE={walk:{up:'go',down:'back',space:'stop'},cart:wheels,bike:{...wheels,up:'kick'},flyer:hang,glider:hang,para:{up:'tuck',shift:'tuck',down:'brake',space:'brake'},gondola:{},train:{}};
/** the key shown on each round button */
export const CAP=(mode,k)=>({rew:'Z',brake:'Space',kick:'W',tuck:mode==='para'?'Shift':'Space',sit:'E',run:'Shift',warp:'Shift'})[k];
/** key: what the game reads, shared with the touch controls. on: what a single press does {space, shift, KeyC, ...}; busy(e): true when something else wants the key */
export function keyboard(key,mode,on,busy){
  const held=new Set(),mine={};
  const sync=()=>{const m=mode(),u={...USE[m],left:'l',right:'r'},now={},down={};for(const c of held)down[DIR[c]]=1;for(const d in down)if(u[d])now[u[d]]=1;
    if(m==='walk'&&down.shift){now.hurry=1;if(down.up||down.down||down.left||down.right)now.run=1} // Shift alone does not set anyone in motion
    for(const k in{...mine,...now})if(!!mine[k]!==!!now[k]){key[k]=now[k]||0;mine[k]=now[k]||0}};
  const clear=()=>{held.clear();for(const k in mine){if(mine[k])key[k]=0;mine[k]=0}};
  addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey){clear();return} // a shortcut of the browser: and macOS never reports the release of a key held with Command
    const d=DIR[e.code],own=e.target.closest?.('button,a,input,select');if((e.code==='Space'||e.code==='Enter')&&own){if(e.repeat)e.preventDefault();return}if(busy(e))return;
    if(d){if(e.target.matches?.('input,select'))return;e.preventDefault();const first=!held.has(e.code);held.add(e.code);sync();if(first)on[d]?.()}else if(!e.repeat)on[e.code]?.(e)});
  addEventListener('keyup',e=>{if(e.key==='Meta'){clear();return}if(held.delete(e.code))sync()});
  addEventListener('blur',clear);document.addEventListener('visibilitychange',()=>document.hidden&&clear());
  // a button that was clicked must not keep the space bar to itself
  document.addEventListener('click',e=>{if(e.detail)e.target.closest?.('button')?.blur()});
  return{clear}}
