// Rewind for the cart and the scooter: a tape of the ride, and the look of a video cassette running backwards.
import * as THREE from 'three';
const F=['s','d','psi','v','steer','lean','kk','ph','wheel','yawv','sm'],W=F.length,HZ=30,CAP=60000;
/** remembers the ride 30 times a second (standing still is left out), and plays it back in reverse */
export class Tape{
  constructor(){this.b=null;this.clear()}
  clear(){this.n=0;this.p=0;this.acc=0;this.hold=0;this.back=0;this.rate=0}
  put(st){const b=this.b||(this.b=new Float32Array(CAP*W));if(this.n===CAP){b.copyWithin(0,CAP/2*W);this.n=CAP/2}F.forEach((k,i)=>b[this.n*W+i]=st[k]||0);this.n++}
  record(st,dt){this.hold=0;this.acc+=dt;const b=this.b,q=(this.n-1)*W;if(this.n){const ds=Math.abs(st.s-b[q]);if(ds>4)this.clear();else if(this.acc<1/HZ||ds+Math.abs(st.d-b[q+1])<.004)return}this.acc=0;this.put(st)}
  /** one step backwards; returns false when the tape is at its beginning */
  play(st,dt){if(!this.hold){this.put(st);this.p=this.n-1;this.back=0}this.hold+=dt;this.rate=Math.min(6,1.4+this.hold*1.5);const step=Math.min(this.p,dt*HZ*this.rate);this.p-=step;this.back+=step/HZ;
    const i=Math.floor(this.p),f=this.p-i,b=this.b,j=Math.min(this.n-1,i+1);F.forEach((k,c)=>st[k]=b[i*W+c]*(1-f)+b[j*W+c]*f);this.n=i+1;return this.p>0}}

/** the finished picture is copied off the screen and drawn again as a worn tape would show it; costs nothing while not in use */
export class Vhs{
  constructor(){this.k=0;this.t=0;this.u={T:{value:null},t:{value:0},k:{value:0},m:{value:matchMedia('(prefers-reduced-motion:reduce)').matches?0:1},px:{value:new THREE.Vector2()}};
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
    this.q=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:this.u,depthTest:false,depthWrite:false,toneMapped:false,vertexShader:'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:`uniform sampler2D T;uniform float t,k,m;uniform vec2 px;varying vec2 v;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(float x){float i=floor(x),f=fract(x);return mix(h(vec2(i,1.7)),h(vec2(i+1.,1.7)),f*f*(3.-2.*f));}
vec3 yiq(vec3 c){return vec3(dot(c,vec3(.299,.587,.114)),dot(c,vec3(.596,-.274,-.322)),dot(c,vec3(.211,-.523,.312)));}
void main(){float tf=floor(t*24.),L=floor(v.y*300.);vec2 p=v;
  // torn bands of lost tracking climb through the picture
  float bar=0.;for(int i=0;i<3;i++){float c=fract(float(i)*.37+t*(.31+.09*float(i)))*1.3-.15,w=.035+.03*n(float(i)*9.+t*2.);bar=max(bar,smoothstep(w,0.,abs(v.y-c)));}bar*=m;
  float foot=smoothstep(.045,.0,v.y);
  p.x+=k*m*((n(v.y*26.+t*31.)-.5)*.006+(n(v.y*70.-t*47.)-.5)*(.004+.075*bar)+(h(vec2(L,tf))-.5)*(.0012+.022*bar))+k*foot*.05*(1.+.6*m*sin(t*50.));
  p.y+=k*m*.0025*sin(t*37.);
  vec3 c=texture2D(T,p).rgb,a=yiq(c);
  // colour is smeared sideways and sits a little beside the outline
  vec2 q=vec2(0.);float s=k*(.0035+.010*bar);for(int i=0;i<5;i++)q+=yiq(texture2D(T,p+vec2(s*(float(i)-.6),0.)).rgb).yz;q/=5.;
  a.x=mix(a.x,(texture2D(T,p-vec2(.0016,0.)).g+texture2D(T,p+vec2(.0016,0.)).g+a.x)/3.,.45*k);
  a.yz=mix(a.yz,q*.86,k);
  vec3 r=vec3(a.x+.956*a.y+.621*a.z,a.x-.272*a.y-.647*a.z,a.x-1.106*a.y+1.703*a.z);
  float g=h(vec2(floor(v.x*px.x/3.)+tf*7.,L+tf*3.)),st=step(1.-.20*bar-.30*foot-.0012*m,h(vec2(floor(v.x*46.+h(vec2(L,tf))*9.),L+tf)));
  r+=k*((g-.5)*(.055+.22*bar+.25*foot)+st*(.34*smoothstep(0.,1.,g+.2)));
  r*=1.-k*.13*(.5+.5*sin(v.y*300.*6.2832));r=mix(r,r*.93+.035,k);
  gl_FragColor=vec4(r,1.);}`}));this.q.frustumCulled=false;this.s=new THREE.Scene();this.s.add(this.q);this.c=new THREE.Camera()}
  draw(R,on,dt){this.k=Math.max(0,Math.min(1,this.k+(on?dt/.12:-dt/.30)));if(!this.k){if(this.f){this.f.dispose();this.f=null}return}
    this.t=(this.t+dt)%600;const z=R.getDrawingBufferSize(this.u.px.value);if(!this.f||this.f.image.width!==z.x||this.f.image.height!==z.y){this.f?.dispose();this.f=new THREE.FramebufferTexture(z.x,z.y);this.f.minFilter=this.f.magFilter=THREE.LinearFilter;this.u.T.value=this.f}
    R.copyFramebufferToTexture(this.f);this.u.t.value=this.t;this.u.k.value=this.k;const a=R.autoClear;R.autoClear=false;R.render(this.s,this.c);R.autoClear=a}}
