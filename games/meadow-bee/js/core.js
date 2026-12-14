/* Meadow — shared core: math, terrain shape, renderer, helpers, save, audio */
window.MB={};
(function(){
if(!window.THREE){var l=document.getElementById('load');if(l)l.textContent='The 3D engine could not load. Check your connection and reload.';return;}
const T=THREE,MB=window.MB;

let seed=20261213;
const rnd=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const R=(a,b)=>a+rnd()*(b-a);
const pick=a=>a[Math.floor(rnd()*a.length)];
const ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const TAU=Math.PI*2;

/* world shape */
const W=0.3,PX=12,PZ=-5;
const sx=z=>12+Math.sin(z*0.08)*6;
const DX=24,DZ=14; // the Deep Pool, joined to the lily pond by a short channel
function segD(x,z,ax,az,bx,bz){const vx=bx-ax,vz=bz-az,t=clamp(((x-ax)*vx+(z-az)*vz)/(vx*vx+vz*vz),0,1);return Math.hypot(x-ax-vx*t,z-az-vz*t);}
function H(x,z){
  const r=Math.hypot(x*0.92,z);
  let h=1.5+Math.sin(x*.07)*Math.cos(z*.06)*.6+Math.sin(x*.19+z*.11)*.25;
  const w=ss(52,88,r);
  h+=w*w*30+w*(Math.sin(x*.15)*Math.cos(z*.13)*3+Math.sin(x*.045+z*.07)*5);
  const dp=Math.hypot(x-PX,z-PZ);
  if(dp<16)h=mix(h,W-1.6,ss(0,1,(1-dp/16)*1.6));
  if(z<0&&z>-84){const d=Math.abs(x-sx(z));if(d<4.2){const s=ss(0,1,(1-d/4.2)*1.6);h=z>-57?Math.min(h,mix(h,W-1.3,s)):h-s*1.2;}}
  const dw=Math.hypot(x-sx(-58),z+58);
  if(dw<6)h=Math.min(h,mix(h,W-1.6,ss(0,1,(1-dw/6)*1.5)));
  const dd=Math.hypot(x-DX,z-DZ);if(dd<11)h=Math.min(h,mix(h,W-5,ss(0,1,(1-dd/11)*1.35)));
  const cd=segD(x,z,16.5,2.2,20.5,8.3);if(cd<3.6)h=Math.min(h,mix(h,W-1.2,ss(0,1,(1-cd/3.6)*1.6)));
  return h;
}
const slope=(x,z)=>Math.hypot(H(x+.5,z)-H(x-.5,z),H(x,z+.5)-H(x,z-.5));
const L={OX:-18,OZ:12,MX:40,MZ:28,CX:38,CZ:-30,FX:-38,FZ:-22,AX:-42,AZ:32,SFX:8,SFZ:40,GX:-58,GZ:-60,FallX:sx(-66),FallZ:-66,PoolX:sx(-58),PoolZ:-58,HX:-20,HZ:-38,DX,DZ};
const excl=[[L.OX,L.OZ,8],[PX,PZ,17],[L.MX,L.MZ,6],[L.CX,L.CZ,7],[L.FX,L.FZ,7],[L.AX,L.AZ,6.5],[L.SFX,L.SFZ,10],[L.GX,L.GZ,4],[L.HX,L.HZ,7],[L.CX-11,L.CZ+7,6],[L.CX-17,L.CZ+12,3],[DX,DZ,12.5],[18.5,5,5]];
const nearStream=(x,z)=>z<2&&z>-86&&Math.abs(x-sx(z))<5.2;
function free(x,z,pad=0){
  if(H(x,z)<W+.45||nearStream(x,z))return false;
  for(const e of excl)if(Math.hypot(x-e[0],z-e[1])<e[2]+pad)return false;
  return true;
}

/* renderer */
const cv=document.getElementById('c');
const ren=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
ren.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));
ren.setSize(innerWidth,innerHeight);
const scene=new T.Scene();
scene.fog=new T.Fog(0xe4f3ff,70,250);
const cam=new T.PerspectiveCamera(62,innerWidth/innerHeight,.04,900);

/* helpers */
const M=(c,o)=>new T.MeshPhongMaterial(Object.assign({color:c,flatShading:true,shininess:0,specular:0x000000},o||{}));
const Toon=c=>new T.MeshToonMaterial({color:c});
function mesh(geo,mat,x,y,z,parent){const m=new T.Mesh(geo,mat);m.position.set(x||0,y||0,z||0);(parent||scene).add(m);return m}
const tmpO=new T.Object3D(),tmpC=new T.Color();
function inst(geo,mat,list){
  const m=new T.InstancedMesh(geo,mat,list.length);m.frustumCulled=false;
  list.forEach((o,i)=>{tmpO.position.set(o.x,o.y,o.z);tmpO.rotation.set(o.rx||0,o.ry||0,o.rz||0);
    if(o.sv)tmpO.scale.set(o.sv[0],o.sv[1],o.sv[2]);else tmpO.scale.setScalar(o.s||1);
    tmpO.updateMatrix();m.setMatrixAt(i,tmpO.matrix);if(o.c!=null)m.setColorAt(i,tmpC.set(o.c));});
  m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;
  scene.add(m);return m;
}
function flowerGeo(lobes,r0,r1){
  const s=new T.Shape();
  for(let i=0;i<=72;i++){const a=i/72*TAU,r=r0+r1*Math.abs(Math.cos(lobes/2*a));const x=Math.cos(a)*r,y=Math.sin(a)*r;i?s.lineTo(x,y):s.moveTo(x,y);}
  const g=new T.ShapeGeometry(s);g.rotateX(-Math.PI/2);return g;
}
function glowTex(inner,mid){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,inner);gr.addColorStop(.35,mid);gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);return new T.CanvasTexture(c)}
const tex={glow:glowTex('rgba(255,255,255,1)','rgba(255,240,170,.55)'),sun:glowTex('rgba(255,255,240,1)','rgba(255,244,200,.5)'),pink:glowTex('rgba(255,255,255,1)','rgba(255,170,230,.6)'),moon:glowTex('rgba(255,255,255,1)','rgba(200,215,255,.45)')};

/* save (same key as v1 so old progress loads) */
const SAVE_V=2;
const save={v:SAVE_V,found:[],honey:0,goals:[],bugs:0,pads:[],leap:0,sing:false,falls:false,cat:{},pol:[],ff:{},fish:{},snail:{},bird:{},mole:{},rabbit:{},squirrel:{},links:[]};
// versioned save: unknown or broken fields fall back to defaults; older saves are migrated forward
const migrate={1:s=>{s.v=2;return s;}};
try{let s=JSON.parse(localStorage.getItem('meadowbee.v1'));
  if(s&&typeof s==='object'&&!Array.isArray(s)){if(!s.v)s.v=1;while(s.v<SAVE_V&&migrate[s.v])s=migrate[s.v](s);
    for(const k in save){const d=save[k],v=s[k];if(v==null||k==='v')continue;if(Array.isArray(d)?Array.isArray(v):(typeof v===typeof d&&!Array.isArray(v)))save[k]=v;}}}catch(e){}
const persist=()=>{if(MB.resetting)return;try{localStorage.setItem('meadowbee.v1',JSON.stringify(save))}catch(e){}};
const resetSave=()=>{try{localStorage.removeItem('meadowbee.v1')}catch(e){}};
/* player settings, kept apart from progress so starting over keeps them */
const prefs={sound:true,amb:true,vol:.8,quality:'auto',calm:matchMedia('(prefers-reduced-motion: reduce)').matches,big:false};
try{const s=JSON.parse(localStorage.getItem('meadowbee.prefs'));if(s)for(const k in prefs)if(typeof s[k]===typeof prefs[k])prefs[k]=s[k];}catch(e){}
const savePrefs=()=>{try{localStorage.setItem('meadowbee.prefs',JSON.stringify(prefs))}catch(e){}};

/* audio */
const A={ac:null,muted:!prefs.sound,bus:null,lp:null,
  init(){if(this.ac)return;try{const ac=this.ac=new(window.AudioContext||window.webkitAudioContext)();
    // every sound goes through one bus: master volume, then a lowpass that muffles things underwater and underground
    this.lp=ac.createBiquadFilter();this.lp.type='lowpass';this.lp.frequency.value=20000;this.bus=ac.createGain();this.bus.gain.value=prefs.vol;
    this.bus.connect(this.lp);this.lp.connect(A.out());}catch(e){this.ac=null}},
  out(){return this.bus||this.ac.destination},
  setVol(v){prefs.vol=v;if(this.bus)this.bus.gain.setTargetAtTime(v,this.ac.currentTime,.05);},
  muffle(k){k=!!k;if(!this.lp||this.muffled===k)return;this.muffled=k;this.lp.frequency.setTargetAtTime(k?650:20000,this.ac.currentTime,.15);},
  ok(){return this.ac&&!this.muted},
  chime(notes,vol){if(!this.ok())return;const ac=this.ac;notes.forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.value=f;const t=ac.currentTime+i*.09;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol||.12,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+.6);o.connect(g);g.connect(A.out());o.start(t);o.stop(t+.65);});},
  sweep(f0,f1,dur,type,vol,delay,lp){if(!this.ok())return;const ac=this.ac,t=ac.currentTime+(delay||0),o=ac.createOscillator(),g=ac.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol||.1,t+.015);g.gain.exponentialRampToValueAtTime(.001,t+dur);
    let n=o;if(lp){const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=lp;o.connect(f);n=f;}n.connect(g);g.connect(A.out());o.start(t);o.stop(t+dur+.05);},
  noise(dur,vol,freq){if(!this.ok())return;const ac=this.ac,n=Math.floor(ac.sampleRate*dur),b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n);
    const s=ac.createBufferSource();s.buffer=b;const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=freq||900;f.Q.value=.8;const g=ac.createGain();g.gain.value=vol||.15;s.connect(f);f.connect(g);g.connect(A.out());s.start();},
  croak(pitch,delay){this.sweep(150*pitch,95*pitch,.16,'square',.07,delay,650);this.sweep(170*pitch,100*pitch,.2,'square',.07,(delay||0)+.2,650);}
};

/* shared little effects: blinking eyes and soft puffs (dust, pollen, splashes) */
const blinkers=[];
const blink=(groups)=>{blinkers.push({g:groups,t:1+Math.random()*3,b:0});};
const puffs=[];
function puff(p,color,n,size){n=n||6;if(prefs.calm)n=Math.ceil(n/2);for(let i=0;i<n;i++){let s=puffs.find(q=>!q.on);if(!s){if(puffs.length>80)return;s={sp:new T.Sprite(new T.SpriteMaterial({map:tex.glow,transparent:true,depthWrite:false})),on:false};s.sp.layers.enable(1);scene.add(s.sp);puffs.push(s);}
  s.on=true;s.t=0;s.life=.6+Math.random()*.4;s.sz=(size||.35)*(.7+Math.random()*.6);s.sp.visible=true;s.sp.material.color.set(color||0xe8dcc8);s.sp.position.copy(p);
  s.v=new T.Vector3((Math.random()-.5)*1.6,.4+Math.random()*.9,(Math.random()-.5)*1.6);}}
function updateFx(dt){
  for(const b of blinkers){b.t-=dt;if(b.t<0){b.b+=dt;const k=b.b<.13?.12:1;b.g.forEach(e=>e.scale.y=k);if(b.b>.13){b.b=0;b.t=2+Math.random()*4;}}}
  for(const s of puffs){if(!s.on)continue;s.t+=dt;const k=s.t/s.life;if(k>=1){s.on=false;s.sp.visible=false;continue;}
    s.sp.position.addScaledVector(s.v,dt);s.v.multiplyScalar(1-dt*2.5);s.sp.scale.setScalar(s.sz*(1+k*1.6));s.sp.material.opacity=.75*(1-k);}
}
Object.assign(MB,{nearStreamAt:nearStream,blink,puff,updateFx,T,rnd,R,pick,ss,mix,clamp,TAU,W,PX,PZ,sx,H,slope,L,excl,free,ren,scene,cam,M,Toon,mesh,inst,flowerGeo,glowTex,tex,save,persist,resetSave,prefs,savePrefs,A,
  colliders:[],pads:[],nectarFl:[],ani:{},climb:[],trees:[],mushrooms:[]});
})();
