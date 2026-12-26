// Dorfstrasse round the First station: shop fronts, the Sonnenblick and Alte Schmiede hotels, parked cars, lamps, walls and flags.
// Places measured on the swissimage aerial photo; the character of each house from street-level photos (looked at, not copied).
import * as THREE from 'three';
import {W,height} from './world.js';
import {merge,cull} from './veg.js';
import {box,bar,v3,paint,tint} from './build.js';
const G=(px,py)=>[px*320/2400-1000,py*180/1350+2080]; // pixel of the aerial photo -> game x,z
/** middle line of the street west of the hotel (swissTLM3D; the same list as WEST in tools/mainstreet.py) */
export const STREET=[[-735.1,2155.5],[-745.3,2158.2],[-756.2,2160.6],[-764.9,2161.7],[-781.7,2162.8],[-801.1,2162.6],[-809.9,2162.8],[-822.2,2164.5],[-832.5,2167.4],[-839.7,2171],[-848.1,2177.9],[-857.3,2188],[-869.8,2200.7],[-877.2,2208.1],[-884.4,2213.9],[-892.4,2219.3],[-899.6,2223.2],[-916.4,2229.4],[-942.4,2236],[-971.8,2243],[-1004.2,2250],[-1037.4,2257.2]];
export const PROPS=[]; // what stands beside the carriageway [name,x,z]: tests/street.cjs keeps it clear
const CREAM=0xe4ddcb,DARK=0x3a2a1f;
/** things standing in the street; k = tools of village.js {g,add,face,card,write} */
export function street({scene,g,add,face,card,write}){
  // --- the street goes on: pavements and kerbs from the car park past the hotel to the edge of the village. a..b = metres along the line, + is the south side
  const len=[0];for(let i=1;i<STREET.length;i++)len.push(len[i-1]+Math.hypot(STREET[i][0]-STREET[i-1][0],STREET[i][1]-STREET[i-1][1]));
  const raw=s=>{let i=0;while(i<len.length-2&&len[i+1]<s)i++;const t=(s-len[i])/(len[i+1]-len[i]);return[STREET[i][0]+(STREET[i+1][0]-STREET[i][0])*t,STREET[i][1]+(STREET[i+1][1]-STREET[i][1])*t]};
  const on=(s,o)=>{const a=raw(s-2.5),b=raw(s+2.5),m=raw(s),l=Math.hypot(b[0]-a[0],b[1]-a[1]);return[(a[0]+b[0]+m[0])/3+(b[1]-a[1])/l*o,(a[1]+b[1]+m[1])/3-(b[0]-a[0])/l*o]};
  const post=(n,x,z)=>{PROPS.push([n,x,z]);return[x,z,height(x,z)]};
  const ribbon=(a,b,o,c)=>{const p=[],ix=[],q=o.length,n=Math.ceil((b-a)/1.5);for(let i=0;i<=n;i++){const s=a+(b-a)*i/n;for(const[d,e]of o){const[x,z]=on(s,d);p.push(x,height(x,z)+e,z)}if(i)for(let j=0;j<q-1;j++){const u=(i-1)*q+j,v=i*q+j;ix.push(u,u+1,v,v,u+1,v+1)}}
    const B=new THREE.BufferGeometry();B.setAttribute('position',new THREE.Float32BufferAttribute(p,3));B.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(p.length/3*2),2));B.setIndex(ix);const F=B.toNonIndexed();F.computeVertexNormals();if(F.attributes.normal.getY(((q-2)*6)|0)<0){const A=F.attributes.position.array;for(let i=0;i<A.length;i+=9)for(let k=0;k<3;k++){const t=A[i+k];A[i+k]=A[i+3+k];A[i+3+k]=t}F.computeVertexNormals()}g.push(tint(F,c))};
  const walk=(a,b,side,w)=>{const k=side;ribbon(a,b,[[k*3.58,-.06],[k*3.58,.09],[k*3.74,.09]],0x9d9c97);if(w)ribbon(a,b,[[k*3.74,.09],[k*(3.74+w/3),.09],[k*(3.74+w*2/3),.09],[k*(3.74+w),.09],[k*(3.75+w),-.5]],0x6f7173)};
  const S=x=>{let s=0;while(s<len.at(-1)-1&&raw(s)[0]>x)s+=.25;return s};
  walk(S(-740),S(-838),1,1.7);walk(S(-852),S(-894),1,1.3);walk(S(-861),S(-936),-1,0);walk(S(-900),S(-938),1,1.3);
  // --- shop fronts: a glazed ground floor with a name board and an awning, set against a surveyed wall (seen from the street, left to right)
  const shop=(xa,za,xb,zb,o)=>{const L=Math.hypot(xb-xa,zb-za),q=Math.atan2(-(zb-za),xb-xa),nx=Math.sin(q),nz=Math.cos(q),cx=(xa+xb)/2,cz=(za+zb)/2,y=Math.min(height(xa+nx,za+nz),height(xb+nx,zb+nz)),H=o.h||2.9,at=(t,d)=>[xa+(xb-xa)*t+nx*d,za+(zb-za)*t+nz*d];
    const m=card(L,H+.6,56,(c,w,h)=>{let s=o.seed||7;const r=()=>(s=(s*16807)%2147483647)/2147483647;c.fillStyle=o.wall||'#5b5148';c.fillRect(0,0,w,h);c.fillStyle='rgba(0,0,0,.18)';for(let i=0;i<w*8;i++)c.fillRect(r()*w,r()*h,.25,.03);
      const n=Math.max(2,Math.round(w/3)),b=w/n;for(let i=0;i<n;i++){const X=i*b+.18,W=b-.36,door=i===(o.door??1)%n;c.fillStyle=o.frame||'#2b211a';c.fillRect(X-.07,.42,W+.14,H-.42+(door?.0:-.42));const g1=c.createLinearGradient(0,.5,0,H);g1.addColorStop(0,'#c9a876');g1.addColorStop(.35,'#6d5a45');g1.addColorStop(1,'#1d1c1c');c.fillStyle=g1;c.fillRect(X,.5,W,H-(door?.5:1));
        if(door){c.fillStyle=o.frame||'#2b211a';c.fillRect(X+W/2-.04,.5,.08,H);c.fillStyle='#c9c4b8';c.fillRect(X+W/2-.16,1.5,.05,.5)}else for(let k=0;k<W*7;k++){c.fillStyle=['#b3262a','#22416e','#d8d2c2','#d99a2b','#3f6b46','#e6e2da','#7c2d55','#2a2a2e'][r()*8|0];const x=X+.08+r()*(W-.3),hh=.18+r()*.5;c.fillRect(x,H-.62-hh-(r()<.4?.75:0),.10+r()*.2,hh)}
        c.fillStyle='rgba(205,222,235,.20)';c.beginPath();c.moveTo(X,.5);c.lineTo(X+W*.45,.5);c.lineTo(X+W*.12,H-.6);c.lineTo(X,H-.6);c.fill()}});
    face(L,H+.6,m,cx+nx*.07,y+(H+.6)/2-.6+.02,cz+nz*.07,q);
    const top=y+H-.28;if(o.sign){const w=Math.min(L-.4,o.sw||6);const[x,z]=at(.5,.16);face(w,.52,card(w,.52,110,(c,a,b)=>{c.fillStyle=o.bg||'#efe9da';c.fillRect(0,0,a,b);write(c,o.sign,a/2,b*.54,.33,o.fg||'#7a1f1c')}),x,top+.42,z,q)}
    if(o.awn){const[c1,c2]=o.awn,n=Math.round(L/.42),D=o.deep||1.35;for(let k=0;k<n;k++){const c=k%2?c1:c2,M=new THREE.Matrix4().makeRotationY(q).setPosition(...(([x,z])=>[x,top,z])(at((k+.5)/n,0)));g.push(tint(new THREE.BoxGeometry(L/n,.03,D+.06).rotateX(.30).translate(0,-.10,D/2+.08),c).applyMatrix4(M),tint(new THREE.BoxGeometry(L/n,.20,.02).translate(0,-.41,D+.08),c).applyMatrix4(M))}}
    return{at,y,q}};
  // dark timber house with shops below (Dorfstrasse, west of the hotel)
  shop(-850.6,2162.05,-834.6,2159.55,{seed:11,wall:'#4a4a4a',frame:'#cfcac0',sign:'SOUVENIRS · UHREN',sw:5,bg:'#2c211a',fg:'#efe2c0',door:0});
  // number 179: sports shop, red striped awning, two broad stone steps
  shop(-820.4,2156.05,-808.4,2154.55,{seed:23,wall:'#8b8983',frame:'#6b4a30',sign:'SPORT · OUTLET CORNER',sw:6.4,bg:'#b3262a',fg:'#fff',awn:[0xb4553a,0xd9b79a],door:2});
  shop(-770,2155.72,-754,2155.52,{seed:31,wall:'#d8d0bf',sign:'BÄCKEREI · CAFÉ',sw:5,awn:[0xe9e2d0,0xd98a3a],deep:.55});shop(-746.3,2152.98,-730.1,2149.4,{seed:41,wall:'#cfc7b6',sign:'SPORT · SHOP',sw:4,bg:'#1c3f7a',fg:'#fff'});
  // --- Hotel Alte Schmiede: covered terrace on timber posts, long name board
  {const xa=-834.8,xb=-824.7,z=2157.1,y=height(-830,2159);for(let i=0;i<5;i++){const x=xa+.2+(xb-xa-.4)*i/4;g.push(box(.18,2.7,.18,x,y+1.25,z+2.1,0x5a3a22),bar(v3(x,y+2.05,z+2.1),v3(x+(i<4?.7:-.7),y+2.6,z+2.1),.06,0x5a3a22,6))}
    g.push(tint(new THREE.BoxGeometry(xb-xa+.5,.10,2.9).rotateX(.16).translate((xa+xb)/2,y+2.78,z+1.15),0x3f2c20),box(xb-xa,.10,.08,(xa+xb)/2,y+.95,z+2.1,0x6b4629),box(xb-xa,.08,.06,(xa+xb)/2,y+.5,z+2.1,0x6b4629));
    face(xb-xa,2.5,card(10,2.5,50,(c,w,h)=>{c.fillStyle='#4d463d';c.fillRect(0,0,w,h);for(let i=0;i<4;i++){c.fillStyle='#24180f';c.fillRect(.4+i*2.4,.5,1.8,i===2?2:1.3);c.fillStyle='#caa46a';c.fillRect(.5+i*2.4,.6,1.6,i===2?1.8:1.1);c.fillStyle='#24180f';c.fillRect(1.27+i*2.4,.6,.07,1.8)}}),(xa+xb)/2,y+1.25,z-.02,0);
    face(7.6,.62,card(7.6,.62,120,(c,w,h)=>{c.fillStyle='#7a4e28';c.beginPath();c.roundRect(0,0,w,h,.12);c.fill();write(c,'Hotel-Restaurant  Alte Schmiede',w/2,h*.54,.38,'#2a160a',600)}),-829.8,y+7.55,z+.02,0);
    for(let i=0;i<4;i++){const x=xa+1.4+i*2.4;g.push(tint(new THREE.CylinderGeometry(.42,.42,.05,12).translate(x,y+.74,z+1.1),0x8a5a33),bar(v3(x,y,z+1.1),v3(x,y+.74,z+1.1),.05,0x2b2b2b,6))}}
  // --- red kiosk beside it
  {const[x,z]=G(1083,622),y=height(x,z);g.push(box(5.2,2.5,4.4,x,y+1.2,z,0x7a2a1f),tint(new THREE.CylinderGeometry(.35,4.6,1.5,4,1).rotateY(Math.PI/4).scale(.95,1,.82).translate(x,y+3.15,z),0x8f3d2a));
    face(4.6,1.5,card(4.6,1.5,70,(c,w,h)=>{c.fillStyle='#24140e';c.fillRect(0,0,w,h);[['#b3262a','JUNGFRAU'],['#3b79ad','TITLIS'],['#e8a53a','TICKETS']].forEach(([k,t],i)=>{c.fillStyle=k;c.fillRect(.1+i*1.5,.1,1.4,h-.2);write(c,t,.8+i*1.5,h-.3,.2,'#fff')})}),x,y+1.35,z+2.23,0);face(3.6,1.4,card(3.6,1.4,70,(c,w,h)=>{c.fillStyle='#24140e';c.fillRect(0,0,w,h);c.fillStyle='#e9b75c';c.fillRect(.12,.12,w-.24,h-.24);c.fillStyle='#8c3b24';c.fillRect(1.7,.12,.1,h)}),x+2.63,y+1.35,z,Math.PI/2)}
  // --- Hotel Sonnenblick: cream slabs and fins, grey balcony rails, floor above floor (wall lines from the survey: x0,z0,x1,z1, from, to, outward)
  const rows=(xa,za,xb,zb,y0,y1,gable=0)=>{const L=Math.hypot(xb-xa,zb-za),q=Math.atan2(-(zb-za),xb-xa),M=new THREE.Matrix4().makeRotationY(q).setPosition((xa+xb)/2,0,(za+zb)/2),n=Math.max(1,Math.round(L/4.1)),put=(w,h,d,x,y,z,c)=>g.push(tint(new THREE.BoxGeometry(w,h,d).translate(x,y,z),c).applyMatrix4(M));
    for(let y=y0;y+2.6<=y1;y+=2.75){put(L,.22,1.35,0,y,.68,CREAM);for(let k=0;k<n;k++){const x=-L/2+(k+.5)*L/n;put(L/n-.45,.82,.07,x,y+.62,1.30,0x7d776d);put(L/n-.45,.07,.10,x,y+1.06,1.30,0x5b4a3b)}for(let k=0;k<=n;k++)put(.24,y+2.75+2.6<=y1?2.75:2.3,1.2,-L/2+.12+k*(L-.24)/n,y+1.25,.62,CREAM)}};
  rows(-765.5,2182.6,-788.1,2182.6,1053.6,1066.6);rows(-742,2184.1,-757.6,2184.1,1053.6,1066.6);rows(-795.9,2182.9,-795.9,2202.7,1053.6,1066.6); // tower
  rows(-805.3,2210.3,-820.8,2210.3,1046.6,1062.6);rows(-821,2210.2,-843.8,2210.2,1046.6,1064.5);rows(-843.8,2214.1,-862.9,2214.1,1046.6,1061.2);rows(-862.9,2214.2,-862.9,2231.2,1046.6,1060.4); // west wing
  // entrance roof and name
  {const[x,z]=G(1452,800),y=height(x,z);g.push(box(9,.7,12,x+3.6,y+3.6,z+3,CREAM));for(const s of[-1,1])g.push(box(.4,3.4,.4,x-.3,y+1.6,z+3+s*4.6,0x4a3a2e));face(8,.62,card(8,.62,90,(c,w,h)=>{c.fillStyle='#e9e3d2';c.fillRect(0,0,w,h);write(c,'SONNENBLICK HOTEL',w/2,h*.54,.40,'#4b4238')}),x-.93,y+3.6,z+3,-Math.PI/2)}
  {const[x,z]=G(1222,752),y=height(x,z);g.push(box(1.5,2.0,.22,x,y+1.7,z,0xd9d4c8,.9),box(1.9,.10,.7,x,y+2.95,z,DARK,.9),bar(v3(x,y-.2,z),v3(x,y+.8,z),.09,DARK,6));face(1.3,1.7,card(1.3,1.7,110,(c,w,h)=>{c.fillStyle='#f4f1e8';c.fillRect(0,0,w,h);c.fillStyle='#b3262a';c.beginPath();c.arc(w/2,.55,.34,0,7);c.fill();write(c,'S',w/2,.58,.46,'#fff');write(c,'SONNENBLICK',w/2,1.2,.16,'#333');write(c,'Grindelwald',w/2,1.45,.15,'#555')}),x+Math.sin(.9)*.13,y+1.7,z+Math.cos(.9)*.13,.9)}
  // --- dry stone walls: round the hotel lawn, and along the outside of the bend
  const wall=(L,h,w=.42)=>{for(let k=0;k+1<L.length;k++){const[a,b]=[G(...L[k]),G(...L[k+1])],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(l/.62),q=Math.atan2(b[0]-a[0],b[1]-a[1]);for(let i=0;i<n;i++){const t=(i+.5)/n,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,y=height(x,z),s=Math.abs(Math.sin(i*12.99+k*7.1)*43758.5)%1;for(const e of[0,1])g.push(box(w-.04*e,h/2-.015,l/n-.02,x,y+h*(.25+.5*e),z,[0x8d8a82,0x7c7a74,0x9a968b,0x85807a][(s*4+e*2)&3],q))}}};
  wall([[1206,752],[1218,728],[1250,706],[1300,686],[1372,671],[1452,662]],.62);wall([[1190,800],[1150,790],[1100,850],[1050,905],[1000,945]],.5);
  {const L=[[1000,945],[930,1000],[860,1045],[790,1080]].map(p=>G(...p));for(let k=0;k+1<L.length;k++)for(let i=0;i<5;i++){const p=t=>{const x=L[k][0]+(L[k+1][0]-L[k][0])*t,z=L[k][1]+(L[k+1][1]-L[k][1])*t;return[x,height(x,z),z]},a=p(i/5),b=p((i+1)/5);g.push(bar(v3(a[0],a[1]-.3,a[2]),v3(a[0],a[1]+1,a[2]),.03,0x8a9194,6));for(const h of[.5,1])g.push(bar(v3(a[0],a[1]+h,a[2]),v3(b[0],b[1]+h,b[2]),.025,0x8a9194,6))}}
  // --- white pavilion between the ramp and the bakery
  {const x=-787.4,z=2152.9,y=height(x,z);for(const a of[-1,1])for(const b of[-1,0,1])g.push(bar(v3(x+b*6,y,z+a*3.6),v3(x+b*6,y+2.5,z+a*3.6),.05,0xd8dadb,6));for(const b of[-1,0,1])g.push(tint(new THREE.CylinderGeometry(.05,3.0,1.3,4,1).rotateY(Math.PI/4).scale(.95,1,1.72).translate(x+b*4.05,y+3.12,z),0xf0eee8));for(let i=0;i<6;i++){const X=x-5+i*2,Z=z+(i%2?1.4:-1.4);g.push(box(1.5,.05,.7,X,y+.74,Z,0xb08a5c),box(1.5,.05,.28,X,y+.45,Z+.65,0xb08a5c),box(1.5,.05,.28,X,y+.45,Z-.65,0xb08a5c),box(.06,.74,.6,X-.6,y+.37,Z,0x3b3b3b),box(.06,.74,.6,X+.6,y+.37,Z,0x3b3b3b))}}
  // --- lamps, flags, bins, bus stop, manhole covers, shrubs
  // lamps in one row at the back of the south pavement, the arm over the road
  const lamp=(x0,z0,tx,tz)=>{const[x,z,y]=post('lamp',x0,z0),a=Math.atan2(tx-x,tz-z);g.push(bar(v3(x,y-.2,z),v3(x,y+5.6,z),.055,0x3d4245,8),bar(v3(x,y+5.55,z),v3(x+Math.sin(a)*1.2,y+5.75,z+Math.cos(a)*1.2),.035,0x3d4245,6),box(.22,.09,.62,x+Math.sin(a)*1.3,y+5.74,z+Math.cos(a)*1.3,0x53595c,a))};
  for(const x of[-744,-774,-804,-834,-864,-888,-922]){const s=S(x);lamp(...on(s,x<-850?5.0:5.35),...raw(s))}
  for(const[px,py]of[[2392,426],[2201,508]]){const[x,z]=G(px,py);lamp(x,z,x-1,z-2)} // these two posts show on the photo
  const flag=card(1.5,1.5,90,(c,w)=>{c.fillStyle='#c8161d';c.fillRect(0,0,w,w);c.fillStyle='#fff';c.fillRect(w*.41,w*.19,w*.18,w*.62);c.fillRect(w*.19,w*.41,w*.62,w*.18)});
  for(const[px,py]of[[985,800],[1050,742]]){const[x,z]=G(px,py),y=height(x,z);g.push(bar(v3(x,y-.2,z),v3(x,y+6.2,z),.045,0xe6e6e2,8));face(1.5,1.5,flag,x+.78,y+5.3,z,.12)}
  {const s=S(-826),[x,z,y]=post('bus stop',...on(s,5.1));g.push(bar(v3(x,y-.2,z),v3(x,y+2.6,z),.035,0x9aa0a2,8),box(.55,.45,.05,x,y+2.35,z,0xe8b91e,Math.PI/2));const[u,w,v]=post('bin',...on(s+1.6,5.1));g.push(box(.36,.85,.36,u,v+.48,w,0x4c5254),box(.40,.06,.40,u,v+.93,w,0x2f3335))}
  for(const[px,py]of[[1390,622],[1130,745],[960,905],[1760,612],[2166,489]]){const[x,z]=G(px,py);g.push(tint(new THREE.CylinderGeometry(.34,.34,.02,18).translate(x,height(x,z)+.012,z),0x4d4a46))}
  // low shrubs on the hotel lawn, behind the wall: each a few leafy clumps grown together
  for(const[px,py,r]of[[1240,738,.55],[1292,716,.5],[1332,704,.6],[1382,694,.5],[1436,696,.6],[1142,818,.6],[1092,893,.6]]){const[x,z,y]=post('shrub',...G(px,py));for(let k=0;k<7;k++){const a=k*2.4+px,d=k?r*.75:0,q=r*(k?.55+.2*Math.sin(k*5+py):.95),s=new THREE.IcosahedronGeometry(q,3),p=s.attributes.position,n=s.attributes.normal;for(let i=0;i<p.count;i++){const X=p.getX(i)/q,Y=p.getY(i)/q,Z=p.getZ(i)/q,h=1+.13*Math.sin(X*13+k)*Math.cos(Z*11+k)+.10*Math.sin(Y*17+X*9);p.setXYZ(i,X*q*h,Y*q*h*.85,Z*q*h);n.setXYZ(i,X,Y,Z)}g.push(tint(s.translate(x+Math.cos(a)*d,y+q*.55,z+Math.sin(a)*d),[0x35521f,0x2c4a24,0x3f5e24][(px+k)%3]))}}
  // --- white parasols on the terrace of the hotel at the corner
  for(let i=0;i<8;i++){const[x,z]=G(712+(i%4)*42,628-(i%4)*13-(i>>2)*34),y=height(x,z);g.push(bar(v3(x,y,z),v3(x,y+2.4,z),.03,0x8a6a48,6),tint(new THREE.CylinderGeometry(.04,1.75,.5,4,1).rotateY(Math.PI/4+.28).translate(x,y+2.35,z),0xf0ede4))}
  cars(scene)}
/** a hatchback, an estate and a van lofted from cross-sections: [z, sill y, belt y, roof y, half width at belt, at roof] */
const CAR={hatch:[[-2.02,.42,.74,.74,.70,.62],[-1.98,.30,.92,.94,.80,.66],[-1.72,.24,.95,1.36,.84,.62],[-1.15,.22,.95,1.47,.87,.63],[-.1,.22,.93,1.49,.88,.64],[.55,.22,.92,1.36,.88,.62],[1.12,.22,.92,.96,.87,.70],[1.70,.24,.82,.86,.83,.66],[1.98,.30,.66,.70,.74,.58],[2.04,.40,.58,.60,.66,.54]],
  wagon:[[-2.28,.42,.76,.76,.72,.62],[-2.24,.30,.94,.96,.82,.68],[-2.02,.24,.97,1.38,.86,.64],[-1.3,.22,.96,1.48,.89,.65],[0,.22,.94,1.49,.90,.66],[.62,.22,.93,1.36,.90,.64],[1.24,.22,.92,.96,.89,.72],[1.9,.24,.83,.87,.85,.68],[2.22,.30,.68,.72,.76,.60],[2.28,.40,.60,.62,.68,.56]],
  van:[[-2.42,.40,1.0,1.0,.82,.76],[-2.38,.28,1.12,1.84,.90,.78],[-1.9,.24,1.12,1.94,.94,.80],[0,.24,1.12,1.95,.95,.81],[1.05,.24,1.10,1.90,.95,.79],[1.72,.24,1.08,1.22,.94,.82],[2.22,.28,.94,.98,.88,.72],[2.42,.40,.72,.74,.78,.64]]};
/** round off the shading across gentle edges, keep the sharp ones */
function soften(G,c){const p=G.attributes.position,n=G.attributes.normal,M=new Map(),o=new Float32Array(n.count*3);for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*500)).join();M.has(k)?M.get(k).push(i):M.set(k,[i])}
  for(const L of M.values())for(const i of L){let x=0,y=0,z=0;for(const j of L)if(n.getX(i)*n.getX(j)+n.getY(i)*n.getY(j)+n.getZ(i)*n.getZ(j)>c){x+=n.getX(j);y+=n.getY(j);z+=n.getZ(j)}const l=Math.hypot(x,y,z)||1;o[i*3]=x/l;o[i*3+1]=y/l;o[i*3+2]=z/l}n.array.set(o)}
function car(S){const g=[],P=[],body=[],glass=[],sec=([z,a,b,r,w,t])=>[[w*.80,a],[w*.985,a+(b-a)*.30],[w*1.0,a+(b-a)*.62],[w*.97,b],[t,r-.045],[t*.86,r],[0,r+.015]].map(([x,y])=>[x,y,z]);
  const quad=(o,a,b,c,d)=>o.push(...a,...b,...c,...a,...c,...d),mir=q=>[-q[0],q[1],q[2]];
  for(let i=0;i+1<S.length;i++){const A=sec(S[i]),B=sec(S[i+1]),cab=(S[i][3]-S[i][2]>.2)&&(S[i+1][3]-S[i+1][2]>.2),screen=!cab&&((S[i][3]-S[i][2]>.2)!==(S[i+1][3]-S[i+1][2]>.2));
    for(let k=0;k<6;k++){const side=k===3,o=(cab&&side)||(screen&&k>=3&&(k>3||S[i+1][3]<S[i][3]))?glass:body;quad(o,A[k],A[k+1],B[k+1],B[k]);quad(o,...[A[k],B[k],B[k+1],A[k+1]].map(mir))}}
  for(const[s,e]of[[S[0],-1],[S[S.length-1],1]]){const A=sec(s);for(let k=0;k<6;k++){const q=[A[k],A[k+1],mir(A[k+1]),mir(A[k])];quad(body,...(e<0?q.reverse():q))}}
  const geo=(p,c,off=0)=>{const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(p,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(p.length/3*2),2));G.computeVertexNormals();soften(G,.72);return tint(G,c)};
  g.push(geo(body,0xffffff),geo(glass,0x1c232a));const F=S[S.length-1][0],Bk=S[0][0],w=S[2][4],b=S[2][2],zc=S.length>8?[.55,-.1,-1.15]:[1.05,0];
  for(const s of[1,-1]){for(const z of zc){const q=S.find(e=>e[0]===z);if(q)g.push(bar(v3(s*q[4]*.98,q[2]-.01,z),v3(s*(q[5]+.012),q[3]-.04,z),.035,0x2a2c2f,5))}
    for(const z of[F-.78,Bk+.76]){g.push(tint(new THREE.CylinderGeometry(.37,.37,.05,18).rotateZ(Math.PI/2).translate(s*(w-.012),.36,z),0x121315),tint(new THREE.CylinderGeometry(.315,.315,.20,18).rotateZ(Math.PI/2).translate(s*(w-.085),.315,z),0x18191b),tint(new THREE.CylinderGeometry(.20,.20,.03,10).rotateZ(Math.PI/2).translate(s*(w+.012),.315,z),0x9ea3a7))}
    g.push(box(.30,.13,.10,s*(S[S.length-2][4]-.20),S[S.length-2][2]-.10,F-.05,0xe9eef0),box(.16,.20,.08,s*(w-.14),b-.14,Bk+.06,0xa01618),box(.12,.10,.17,s*(w+.10),b+.06,.62,0x2a2c2f),box(.012,.03,.16,s*(w+.022),b-.12,-.1,0x55595c))}
  g.push(box(.52,.11,.02,0,.52,Bk-.01,0xeceae2),box(.52,.11,.02,0,.42,F+.01,0xeceae2),box(w*1.1,.12,.05,0,.56,F-.0,0x202224),box(w*1.75,.10,(F-Bk)*.86,0,.22,0,0x17181a));
  return merge(g)}
function cars(scene){const C={hatch:[],wagon:[],van:[]},col=[0xe9eaea,0x24272b,0x9ea4a8,0x5d656b,0xe9eaea,0x1d2f4d,0x8d1a1c,0xb9bdbf,0x303538,0xf0f0ee,0x2f4a63],put=(px,py,a,k,c)=>{const[x,z,y]=(PROPS.push(['car',...G(px,py)]),[...G(px,py),height(...G(px,py))]),e=.9,n=v3(height(x-e,z)-height(x+e,z),2*e,height(x,z-e)-height(x,z+e)).normalize(),f=v3(Math.sin(a),0,Math.cos(a)).addScaledVector(n,-(Math.sin(a)*n.x+Math.cos(a)*n.z)).normalize(),r=v3().crossVectors(n,f);C[k].push([new THREE.Matrix4().makeBasis(r,n,f).setPosition(x,y+.01,z),c??col[(px*7+py*3)%col.length]])};
  const E=Math.PI/2,K=['hatch','wagon','hatch','wagon','hatch'];let i=0;const row=(px,a,...ys)=>ys.forEach(y=>put(px,y,a,K[i++%5]));
  row(1972,E,662,687,710,767,798,908,940);row(2084,-E,640,735,813,831,850,870,890,908);row(2126,E,645,690,738,770,810,830,868,886);row(2214,-E,812,835,858,880,902,924,948,972);put(2206,650,-E,'van',0xf0f0ee);
  for(const[x,y]of[[1278,770],[1298,765],[1319,757],[1339,752]])put(x,y,.18+(x%2)*Math.PI,K[i++%5]);put(1423,752,0,'van',0xf0f0ee); // the hotel's own yard
  row(440,E,611,634,656,679,701,725,749);put(962,735,.1,'wagon');put(1030,722,.1,'hatch');put(1078,700,.1,'wagon');put(1190,355,1.3,'hatch');put(1285,285,1.2,'wagon');put(1084,374,.6,'hatch');put(1113,455,.2,'wagon');put(1086,475,.2,'hatch');put(1250,380,.05,'wagon');put(1270,376,.05,'hatch');put(1650,512,.1,'hatch',0x24272b);put(1672,512,.1,'wagon',0x9ea4a8);
  const m=paint();for(const k in C){if(!C[k].length)continue;const q=new THREE.InstancedMesh(car(CAR[k]),m,C[k].length),c=new THREE.Color();C[k].forEach(([M,h],i)=>{q.setMatrixAt(i,M);q.setColorAt(i,c.set(h))});q.castShadow=q.receiveShadow=true;q.computeBoundingSphere();q.userData.range=420;cull.push(q);scene.add(q)}}
