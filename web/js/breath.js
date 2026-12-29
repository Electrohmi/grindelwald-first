// Getting everything ready takes seconds of work. Done in one go it freezes the page, so the work stops for a moment every few milliseconds and lets the browser draw.
const door=new MessageChannel(),line=[];let since=performance.now();
door.port1.onmessage=()=>{since=performance.now();line.shift()?.()}; // not a timer: those are slowed down while the page is out of sight
/** lets the browser draw if the last pause was more than `ms` ago; `await breath()` between two pieces of work */
export const breath=(ms=8)=>performance.now()-since<ms?null:new Promise(r=>{line.push(r);door.port2.postMessage(0)});
export const wait=ms=>new Promise(r=>setTimeout(r,ms));
