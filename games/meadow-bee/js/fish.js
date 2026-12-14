/* Meadow — the fish: swims under the pond and up the stream, nibbles larvae, finds shiny pebbles, leaps */
(function(){
const MB=window.MB;if(!MB.T)return;
const {T,R,pick,mix,clamp,TAU,W,H,L,PX,PZ,sx,scene,mesh,Toon,M,save,persist,A,tex,inst}=MB;
save.fish=Object.assign({larvae:0,leap:0,peb:[],falls:false,deep:false},save.fish);
if(!Array.isArray(save.fish.peb))save.fish.peb=[];
const wet=(x,z)=>H(x,z)<W-.15;
function waterSpot(deep){for(let k=0;k<80;k++){const a=R(0,TAU),r=Math.sqrt(Math.random())*11,x=PX+Math.cos(a)*r,z=PZ+Math.sin(a)*r;if(H(x,z)<W-(deep||.6))return[x,z];}return[PX,PZ];}

/* ---------- life under the pond ---------- */
{
  const weeds=[],peb=[];
  for(let i=0;i<900&&weeds.length<90;i++){const a=R(0,TAU),r=R(0,13),x=PX+Math.cos(a)*r,z=PZ+Math.sin(a)*r,h=H(x,z);if(h>W-.5)continue;
    weeds.push({x,y:h,z,sv:[1,(W-h)*R(.5,.95),1],rx:R(-.2,.2),rz:R(-.2,.2),c:pick([0x3f9a5a,0x4fae66,0x5bbd72])});}
  for(let i=0;i<1200&&peb.length<140;i++){const a=R(0,TAU),r=R(0,13),x=PX+Math.cos(a)*r,z=PZ+Math.sin(a)*r,h=H(x,z);if(h>W-.3)continue;
    peb.push({x,y:h+.03,z,s:R(.08,.22),ry:R(0,TAU),rx:R(0,1),c:pick([0xc9b9a0,0xb5c2c9,0xd8c3a8,0xa9b8a0,0xe3d6c4])});}
  for(let i=0;i<60;i++){const z=R(-56,-6),x=sx(z)+R(-.6,.6),h=H(x,z);if(h<W-.2)peb.push({x,y:h+.03,z,s:R(.06,.16),ry:R(0,TAU),c:pick([0xc9b9a0,0xb5c2c9,0xd8c3a8])});}
  const wg=new T.ConeGeometry(.07,1,4);wg.translate(0,.5,0);inst(wg,M(0xffffff),weeds);
  inst(new T.DodecahedronGeometry(1,0),M(0xffffff),peb);
}
const bubbles=[];for(let i=0;i<5;i++){const[x,z]=waterSpot(1);for(let k=0;k<6;k++){const s=new T.Sprite(new T.SpriteMaterial({map:MB.tex.glow,color:0xeaffff,transparent:true,opacity:.6,depthWrite:false}));s.scale.setScalar(.14);scene.add(s);bubbles.push({s,x,z,b:H(x,z),o:k/6,ph:R(0,TAU)});}}
const motes=(()=>{const n=260,p=new Float32Array(n*3);for(let i=0;i<n;i++){const[x,z]=waterSpot(.3);p.set([x,R(H(x,z),W-.1),z],i*3);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));const m=new T.Points(g,new T.PointsMaterial({size:.06,color:0xeafff4,transparent:true,opacity:.6,depthWrite:false}));scene.add(m);return m;})();

/* mosquito larvae near the surface */
const larvae=[];{const bg=new T.SphereGeometry(.05,6,5),lm=Toon(0x4a3a2a);
  for(let i=0;i<14;i++){const g=new T.Group();scene.add(g);const a=mesh(bg,lm,0,0,0,g),b=mesh(bg,lm,0,-.07,0,g),c=mesh(bg,lm,0,-.13,0,g);b.scale.setScalar(.8);c.scale.setScalar(.55);
    const l={g,parts:[a,b,c],on:true,t:0,ph:R(0,TAU),x:0,z:0};placeLarva(l);larvae.push(l);}}
function placeLarva(l){const[x,z]=waterSpot(.4);l.x=x;l.z=z;l.g.visible=true;l.on=true;}
/* shiny pebbles: hidden in the pond and along the stream */
const shiny=[];
{const spots=[[PX+6,PZ-4],[PX-7,PZ+3],[PX+2,PZ+7],[sx(-22),-22],[sx(-40),-40],[L.PoolX+1.5,L.PoolZ+1],[L.DX+1,L.DZ-1]];
  const sg=new T.OctahedronGeometry(.13,0);
  spots.forEach((s,i)=>{let[x,z]=s;if(!wet(x,z)){const p=waterSpot(.5);x=p[0];z=p[1];}const y=H(x,z)+.15;
    const m=mesh(sg,new T.MeshLambertMaterial({color:pick([0x9fe8ff,0xffc6e8,0xfff09a,0xc8b6ff]),emissive:0x334455}),x,y,z);
    const sp=new T.Sprite(new T.SpriteMaterial({map:MB.tex.glow,color:0xffffff,transparent:true,opacity:.8,depthWrite:false,blending:T.AdditiveBlending}));sp.position.set(x,y+.05,z);sp.scale.setScalar(.7);scene.add(sp);
    const got=save.fish.peb.includes(i);m.visible=sp.visible=!got;shiny.push({i,x,y,z,m,sp,got});});}

/* ---------- the fish ---------- */
const g=new T.Group();g.rotation.order='YXZ';scene.add(g);
const bm=new T.Group();bm.scale.setScalar(.5);g.add(bm);
let tail,tailTip,finL,finR,dorsal;
{
  // koi skin: cream with orange-red patches and soft scale arcs
  const c=document.createElement('canvas');c.width=128;c.height=64;const x=c.getContext('2d');
  x.fillStyle='#fff4e6';x.fillRect(0,0,128,64);
  [[20,22,16,12],[58,16,22,14],[96,26,18,12],[40,44,12,9],[110,48,10,8],[78,40,9,8]].forEach(([a,b,w,h])=>{x.fillStyle='#ff7a3c';x.beginPath();x.ellipse(a,b,w,h,.3,0,Math.PI*2);x.fill();});
  x.strokeStyle='rgba(180,90,40,.22)';x.lineWidth=1;for(let r=0;r<8;r++)for(let q=0;q<16;q++){x.beginPath();x.arc(q*8+(r%2)*4,r*8+4,4,0,Math.PI);x.stroke();}
  const skin=new T.MeshToonMaterial({color:0xffffff,map:new T.CanvasTexture(c)});
  const or=Toon(0xff8a4c),wh=Toon(0xfff4e6),blk=Toon(0x1f1a17);
  const bg=new T.SphereGeometry(.5,24,16);bg.rotateX(Math.PI/2);mesh(bg,skin,0,0,.02,bm).scale.set(.72,.88,1.22);
  mesh(new T.SphereGeometry(.36,18,12),or,0,.05,-.32,bm).scale.set(.95,.95,.9);
  const eyes=[];
  [-1,1].forEach(s=>{const eg=new T.Group();eg.position.set(s*.26,.13,-.38);bm.add(eg);eyes.push(eg);
    mesh(new T.SphereGeometry(.12,12,10),wh,0,0,0,eg);mesh(new T.SphereGeometry(.07,10,8),blk,s*.05,.01,-.05,eg);mesh(new T.SphereGeometry(.023,6,6),wh,s*.07,.05,-.08,eg);
    mesh(new T.SphereGeometry(.06,8,6),Toon(0xff9db0),s*.27,-.08,-.48,bm).scale.set(.5,.6,1);
    const wk=mesh(new T.CylinderGeometry(.008,.004,.2,4),Toon(0xd9572e),s*.08,-.12,-.62,bm);wk.rotation.set(-.6,0,s*.7);});
  MB.blink(eyes);
  mesh(new T.TorusGeometry(.06,.025,6,12),Toon(0xff9d7a),0,-.07,-.6,bm);
  const fin=new T.MeshToonMaterial({color:0xffc29a,side:T.DoubleSide,transparent:true,opacity:.8});
  // flowing two-lobed tail in two parts so it ripples
  const half=(s)=>{const sh=new T.Shape();sh.moveTo(0,0);sh.bezierCurveTo(.25,.18*s,.45,.5*s,.62,.56*s);sh.quadraticCurveTo(.5,.2*s,.62,0);sh.lineTo(0,0);return sh;};
  const tg1=new T.ShapeGeometry([half(1),half(-1)],10);tg1.rotateY(-Math.PI/2);
  tail=new T.Group();tail.position.set(0,0,.55);bm.add(tail);mesh(tg1,fin,0,0,0,tail).scale.set(1,1,.55);
  tailTip=new T.Group();tailTip.position.set(0,0,.33);tail.add(tailTip);const t2=mesh(tg1,new T.MeshToonMaterial({color:0xffe0c8,side:T.DoubleSide,transparent:true,opacity:.7}),0,0,0,tailTip);t2.scale.set(1,1.15,.7);
  // long dorsal fin along the back
  const ds=new T.Shape();ds.moveTo(-.32,0);ds.bezierCurveTo(-.2,.3,.15,.36,.42,.16);ds.lineTo(.42,0);ds.closePath();const dg=new T.ShapeGeometry(ds,8);dg.rotateY(Math.PI/2);
  dorsal=mesh(dg,fin,0,.38,.08,bm);
  const pg=new T.CircleGeometry(.22,12);pg.scale(1,.45,1);pg.translate(.2,0,0);pg.rotateZ(-.3);
  finL=new T.Group();finL.position.set(-.3,-.18,-.12);bm.add(finL);mesh(pg,fin,0,0,0,finL).scale.x=-1;
  finR=new T.Group();finR.position.set(.3,-.18,-.12);bm.add(finR);mesh(pg,fin,0,0,0,finR);
  [-1,1].forEach(s=>{const pv=mesh(pg,fin,s*.15,-.38,.22,bm);pv.scale.set(s*.6,.6,.6);pv.rotation.set(0,s*.4,-s*1.2);});
}
/* bubbles from the fish's mouth */
const mb=[];for(let i=0;i<10;i++){const s2=new T.Sprite(new T.SpriteMaterial({map:MB.tex.glow,color:0xeaffff,transparent:true,opacity:0,depthWrite:false}));s2.scale.setScalar(.1);scene.add(s2);mb.push({s:s2,t:1});}
let mbI=0,mbT=1;

/* ---------- the Deep Pool ---------- */
{
  const dx=L.DX,dz=L.DZ;
  const log=mesh(new T.CylinderGeometry(.35,.4,4,8),M(0x6b4a33),dx-1.5,H(dx-1.5,dz+1)+.3,dz+1);log.rotation.set(0,.6,Math.PI/2-.12);
  mesh(new T.CylinderGeometry(.36,.36,.05,8),M(0x9b7a55),dx-1.5+Math.cos(.6)*2,H(dx-1.5,dz+1)+.3,dz+1-Math.sin(.6)*2).rotation.set(0,.6,Math.PI/2);
  const glowM=new T.MeshLambertMaterial({color:0x7fffd4,emissive:0x2aa38a,emissiveIntensity:.9});
  for(let i=0;i<9;i++){const a=i/9*TAU+R(-.3,.3),r=R(1.5,6),x=dx+Math.cos(a)*r,z=dz+Math.sin(a)*r,h=H(x,z);if(h>W-1.5)continue;
    const g2=new T.Group();g2.position.set(x,h,z);scene.add(g2);for(let k=0;k<4;k++){const c=mesh(new T.ConeGeometry(.08,R(.7,1.4),5),glowM,R(-.2,.2),.4,R(-.2,.2),g2);c.rotation.set(R(-.3,.3),0,R(-.3,.3));}
    mesh(new T.SphereGeometry(.1,8,6),glowM,0,1.1,0,g2);}
  const rk=[];for(let i=0;i<16;i++){const a=i/16*TAU+R(-.15,.15),r=R(9.5,12),x=dx+Math.cos(a)*r,z=dz+Math.sin(a)*r;rk.push({x,y:H(x,z)+.1,z,s:R(.5,1.1),ry:R(0,TAU),rx:R(0,1),c:pick([0xbdb6c9,0xa9a2b8,0xc9c2d2])});}
  inst(new T.DodecahedronGeometry(1,0),M(0xffffff),rk);
}
const fish={id:'fish',name:'Fish',pos:new T.Vector3(),vel:new T.Vector3(),yaw:0,vy:0,pitch:0,throttle:0,air:false,peak:0,flopT:0,hint:{},wag:0,
  camSide:.6,
  cam:()=>fish.air||fish.pos.y>W?{dist:3.6,h:1.2,look:.3,fov:66}:{dist:2.8,h:.45,look:.15,fov:70,minUp:.25,under:true},
  home:()=>{const s=shiny.find(p=>!p.got);return s||{x:L.PoolX,z:L.PoolZ};}};
{const[x,z]=waterSpot(1.2);fish.pos.set(x,(H(x,z)+W)/2,z);fish.yaw=R(0,TAU);}
function say(k,m,ms){if(!fish.hint[k]){fish.hint[k]=1;MB.toast(m,ms||3200);}}

fish.update=function(dt,I,active){
  const f=fish,p=f.pos;
  if(f.air){
    f.vy-=16*dt;p.x+=f.vel.x*dt;p.z+=f.vel.z*dt;p.y+=f.vy*dt;f.peak=Math.max(f.peak,p.y-W);
    const h=H(p.x,p.z);
    if(!wet(p.x,p.z)&&p.y<=h+.2){ // landed on the bank: flop back toward the water
      p.y=h+.2;const dx=PX-p.x,dz=PZ-p.z,d=Math.hypot(dx,dz)||1;let tx=dx/d,tz=dz/d;
      if(Math.abs(p.z-(-30))<30&&Math.abs(p.x-sx(p.z))<6&&p.z<-6){const ddx=sx(p.z)-p.x;tx=Math.sign(ddx)||1;tz=0;}
      f.vel.set(tx*2.5,0,tz*2.5);f.vy=3;A.sweep(300,180,.08,'triangle',.06);say('flop','Flip flop! Fish belong in the water.',2000);}
    else if(wet(p.x,p.z)&&p.y<W-.1&&f.vy<0){f.air=false;f.vy*=.3;MB.ripple(p.x,p.z,1.6);A.noise(.4,.2,600);
      if(f.peak>save.fish.leap+.05){save.fish.leap=Math.round(f.peak*10)/10;persist();MB.hud();if(f.peak>=2)MB.toast('Leap: '+f.peak.toFixed(1)+' m high!',1800);MB.checkGoals();}
      if(f.peak>=1.5&&Math.hypot(p.x-PX,p.z-PZ)<16&&MB.frogCheer)MB.frogCheer();}
    return;
  }
  f.throttle=mix(f.throttle,I.thr<-.5?-.5:I.thr,1-Math.exp(-3*dt));
  f.yaw-=I.turn*2.3*dt;
  const spd=4.6*f.throttle,fx=-Math.sin(f.yaw),fz=-Math.cos(f.yaw),k=1-Math.exp(-3*dt);
  f.vel.x=mix(f.vel.x,fx*spd,k);f.vel.z=mix(f.vel.z,fz*spd,k);
  f.vy=mix(f.vy,((I.held.up?1:0)-(I.held.down?1:0))*2.6,1-Math.exp(-4*dt));
  // stay in the water: slide along banks
  const nx=p.x+f.vel.x*dt,nz=p.z+f.vel.z*dt;
  if(wet(nx,nz)){p.x=nx;p.z=nz;}else if(wet(nx,p.z)){p.x=nx;f.vel.z*=.5;}else if(wet(p.x,nz)){p.z=nz;f.vel.x*=.5;}else{f.vel.multiplyScalar(.3);}
  p.y+=f.vy*dt;const lo=H(p.x,p.z)+.2,hi=W-.12;p.y=clamp(p.y,Math.min(lo,hi),hi);
  f.pitch=mix(f.pitch,clamp(f.vy*.18,-.5,.5),1-Math.exp(-5*dt));
  f.wag+=dt*(3+Math.abs(f.throttle)*9);
  if(!active)return;
  say('hello','Blub! Tap Nibble near wiggly larvae. Swim to the top and tap Leap.',3600);
  if(I.tap.leap){if(p.y>W-.6&&f.throttle>.15){f.air=true;f.peak=0;f.vy=7+4*f.throttle;f.vel.multiplyScalar(1.1);A.sweep(400,800,.2,'sine',.08);MB.ripple(p.x,p.z,1.2);}
    else MB.toast(p.y>W-.6?'Swim forward to build speed, then leap!':'Swim up near the surface to leap.',1800);}
  if(I.tap.nibble){A.sweep(700,500,.06,'sine',.05);let best=null,bd=1.4;const mx=p.x+fx*.35,mz=p.z+fz*.35;
    for(const l of larvae){if(!l.on)continue;const d=Math.hypot(l.g.position.x-mx,l.g.position.y-p.y,l.g.position.z-mz);if(d<bd){bd=d;best=l;}}
    if(best){best.on=false;best.g.visible=false;best.t=20;save.fish.larvae++;persist();MB.hud();A.chime([1320,1568],.07);
      if(save.fish.larvae===1)MB.toast('Yum! Fewer larvae means a cleaner pond.',2600);MB.checkGoals();}}
  for(const s of shiny){if(s.got)continue;if(Math.hypot(p.x-s.x,p.y-s.y,p.z-s.z)<.9){s.got=true;s.m.visible=s.sp.visible=false;save.fish.peb.push(s.i);persist();MB.hud();
    A.chime([988,1319,1760],.1);MB.burst(new T.Vector3(s.x,s.y+.2,s.z),0xbff4ff,10);MB.toast('A shiny pebble! '+save.fish.peb.length+' of '+shiny.length,2200);MB.checkGoals();}}
  if(!save.fish.deep&&p.y<W-3.6){save.fish.deep=true;persist();MB.toast('All the way down in the Deep Pool. It\u2019s so quiet here.',2800);MB.checkGoals();}
  if(!save.fish.falls&&Math.hypot(p.x-L.PoolX,p.z-L.PoolZ)<5){save.fish.falls=true;persist();MB.toast('You swam all the way to Whisper Falls!',2600);MB.checkGoals();}
};
fish.anim=function(dt,t){
  const f=fish;g.position.copy(f.pos);g.rotation.set(f.air?clamp(f.vy*.12,-.9,.9):f.pitch,f.yaw,0);
  tail.rotation.y=Math.sin(f.wag*2)*(.35+Math.abs(f.throttle)*.25);tailTip.rotation.y=Math.sin(f.wag*2-1.1)*.45;
  finL.rotation.y=-.3+Math.sin(t*5)*.3;finR.rotation.y=.3-Math.sin(t*5)*.3;finL.rotation.z=Math.sin(t*5+1)*.2;finR.rotation.z=-Math.sin(t*5+1)*.2;dorsal.rotation.z=Math.sin(f.wag*2)*.08;
  mbT-=dt;if(mbT<=0&&!f.air&&f.pos.y<W-.25){mbT=R(1,2.2);for(let k=0;k<2;k++){const b=mb[mbI++%mb.length];b.t=-k*.15;b.s.position.set(f.pos.x-Math.sin(f.yaw)*.32,f.pos.y-.02,f.pos.z-Math.cos(f.yaw)*.32);}}
  mb.forEach(b=>{if(b.t>=1){b.s.material.opacity=0;return;}b.t+=dt*.7;if(b.t<0)return;b.s.position.y+=dt*.6;b.s.position.x+=Math.sin(t*6+b.t*9)*.003;b.s.material.opacity=b.s.position.y<W?.8*(1-b.t):0;b.s.scale.setScalar(.08+b.t*.06);});
  bm.position.y=f.air?0:Math.sin(t*2)*.03;
  larvae.forEach(l=>{if(!l.on){l.t-=dt;if(l.t<=0)placeLarva(l);return;}const w=t*4+l.ph;l.g.position.set(l.x+Math.sin(w*.3)*.3,W-.18+Math.sin(w*.5)*.06,l.z+Math.cos(w*.27)*.3);l.parts[1].position.x=Math.sin(w)*.03;l.parts[2].position.x=Math.sin(w-1)*.05;});
  bubbles.forEach(b=>{const k=(t*.25+b.o)%1,y=b.b+(W-b.b)*k;b.s.position.set(b.x+Math.sin(t*3+b.ph+k*6)*.08,y,b.z);b.s.material.opacity=.6*(1-k*.6);});
  shiny.forEach(s=>{if(!s.got){s.m.rotation.y+=dt*1.5;s.sp.material.opacity=.5+.4*Math.sin(t*3+s.i);}});
  motes.rotation.y=Math.sin(t*.1)*.02;
};
fish.actions=()=>[
  {id:'up',label:'<svg viewBox="0 0 24 24" width="26" height="26"><path d="M12 5l7 9H5z" fill="#4a2e12"/></svg>',aria:'Swim up',size:58,row:0,hold:true,key:['KeyE']},
  {id:'down',label:'<svg viewBox="0 0 24 24" width="26" height="26"><path d="M12 19l7-9H5z" fill="#4a2e12"/></svg>',aria:'Swim down',size:58,row:0,hold:true,key:['KeyQ','ShiftLeft','ShiftRight']},
  {id:'nibble',label:'Nibble',size:66,row:1,color:'#ffe1c9',key:['KeyF']},
  {id:'leap',label:'Leap',size:84,row:1,color:'#cdeeff',key:['Space']}];
fish.keysHint=()=>'W/S swim · A/D turn · E/Q up/down · F nibble · Space leap at the surface · Tab switch';
fish.menu=()=>({av:'fish',desc:'Swim under the pond, nibble larvae, leap high'});
fish.hudHTML=()=>'<div class="row"><span class="ico ico-lar"></span><span>Larvae <b>'+save.fish.larvae+'</b></span></div><div class="row"><span class="ico ico-peb"></span><span>Shiny pebbles <b>'+save.fish.peb.length+'</b>/'+shiny.length+'</span></div><div class="row"><span class="ico ico-up"></span><span>Best leap <b>'+save.fish.leap.toFixed(1)+'</b> m</span></div>';
fish.pebbleCount=shiny.length;
MB.wet=wet;MB.fish=fish;
})();
