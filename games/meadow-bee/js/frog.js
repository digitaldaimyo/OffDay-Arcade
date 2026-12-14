/* Meadow — the frog: hops, charged leaps, swimming, tongue, croaking chorus; plus the bugs it catches */
(function(){
const MB=window.MB;if(!MB.T)return;
const {T,R,pick,mix,clamp,TAU,W,H,PX,PZ,scene,mesh,Toon,M,save,A,tex}=MB;

function makeFrog(col,sc){
  const g=new T.Group();g.rotation.order='YXZ';scene.add(g);
  const f=new T.Group();f.scale.setScalar(sc);g.add(f);
  const c0=new T.Color(col);
  const skin=Toon(col),dark=Toon(c0.clone().multiplyScalar(.8).getHex()),spot=Toon(c0.clone().multiplyScalar(.58).getHex()),
    light=Toon(c0.clone().lerp(new T.Color(0xffffff),.25).getHex()),cream=Toon(0xeef6c8),blk=Toon(0x1f1a17),wht=Toon(0xffffff);
  // body: a soft pear shape with a pale belly
  mesh(new T.SphereGeometry(.42,20,14),skin,0,.3,.02,f).scale.set(1,.72,1.15);
  mesh(new T.SphereGeometry(.34,18,12),skin,0,.4,-.22,f).scale.set(1.05,.72,.95);
  mesh(new T.SphereGeometry(.36,16,12),cream,0,.2,-.12,f).scale.set(.88,.5,1);
  // spots on the back so it reads nicely from behind
  [[0,.16,.11],[-.2,.26,.075],[.2,.24,.08],[-.13,.02,.065],[.13,.05,.06],[0,.36,.07],[-.27,.08,.05],[.27,.1,.05]].forEach(([x,z,r])=>{
    const q=1-(x/.42)**2-((z-.02)/.483)**2,y=.3+.302*Math.sqrt(Math.max(0,q));const m=mesh(new T.SphereGeometry(r,10,6),spot,x,y-.012,z,f);m.scale.set(1,.3,1);});
  const eyes=[];
  [-1,1].forEach(s=>{
    mesh(new T.SphereGeometry(.17,14,10),skin,s*.2,.52,-.24,f);
    const eg=new T.Group();eg.position.set(s*.2,.58,-.29);f.add(eg);eyes.push(eg);
    mesh(new T.SphereGeometry(.14,14,10),wht,0,0,0,eg);
    mesh(new T.SphereGeometry(.085,10,8),blk,0,.01,-.11,eg).scale.set(1,1.15,.6);
    mesh(new T.SphereGeometry(.032,6,6),wht,.03,.05,-.16,eg);
    mesh(new T.SphereGeometry(.07,10,8),Toon(0xff9db0),s*.29,.33,-.42,f).scale.set(1,.6,.5);
    mesh(new T.SphereGeometry(.15,10,6),light,s*.2,.66,-.2,f).scale.set(1,.35,1); // little brow lids
  });
  // a gentle smile that sits on the face, and a mouth that opens for the tongue
  const a=Math.PI*.55;const sm=mesh(new T.TorusGeometry(.16,.013,6,18,a),blk,0,.42,-.5,f);sm.rotation.z=Math.PI*1.5-a/2;
  const mouth=mesh(new T.SphereGeometry(.1,12,8),Toon(0x7a2a3a),0,.27,-.5,f);mouth.scale.set(1.2,.01,.4);
  const throat=mesh(new T.SphereGeometry(.21,14,10),new T.MeshToonMaterial({color:0xffd9c9,transparent:true,opacity:.92}),0,.17,-.36,f);throat.scale.setScalar(.01);
  // legs with webbed feet
  const toes=new T.Shape();toes.moveTo(0,0);[[-.13,.2],[-.05,.12],[0,.24],[.05,.12],[.13,.2]].forEach(([x,y])=>toes.lineTo(x,y));toes.lineTo(0,0);
  const footG=new T.ShapeGeometry(toes);footG.rotateX(-Math.PI/2);footG.rotateY(Math.PI);
  const legs=[];
  [-1,1].forEach(s=>{
    const hip=new T.Group();hip.position.set(s*.34,.22,.22);f.add(hip);
    mesh(new T.SphereGeometry(.2,12,8),dark,0,-.03,-.05,hip).scale.set(.7,.6,1.3);
    mesh(new T.SphereGeometry(.09,10,6),dark,s*.05,-.16,-.22,hip).scale.set(.8,.5,1.3);
    const ft=mesh(footG,new T.MeshToonMaterial({color:c0.clone().multiplyScalar(.85),side:T.DoubleSide}),s*.06,-.2,-.24,hip);ft.scale.setScalar(1.6);ft.rotation.y=s*.25;
    legs.push(hip);
    mesh(new T.CylinderGeometry(.05,.05,.22,6),skin,s*.22,.1,-.3,f);
    const ff=mesh(footG,new T.MeshToonMaterial({color:c0.clone().multiplyScalar(.85),side:T.DoubleSide}),s*.24,.005,-.38,f);ff.scale.setScalar(1.05);ff.rotation.y=-s*.3;
  });
  MB.blink(eyes);
  return {g,f,throat,legs,sc,mouth,eyes,squash:0};
}

/* ---------- bugs ---------- */
const bugs=[];
{
  const bodyG=new T.SphereGeometry(.07,8,6),wingG=new T.PlaneGeometry(.12,.07);wingG.translate(.06,0,0);wingG.rotateX(-Math.PI/2);
  const bm=Toon(0x3d3346),wm=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.7,side:T.DoubleSide,depthWrite:false});
  for(let i=0;i<20;i++){
    const g=new T.Group();scene.add(g);mesh(bodyG,bm,0,0,0,g);
    const wl=mesh(wingG,wm,0,.04,0,g),wr=mesh(wingG,wm,0,.04,0,g);wl.scale.x=-1;
    const s=new T.Sprite(new T.SpriteMaterial({map:tex.glow,color:0xfffbe0,transparent:true,opacity:.55,depthWrite:false,blending:T.AdditiveBlending}));s.scale.setScalar(.45);g.add(s);
    const b={g,wl,wr,on:true,t:0,ph:R(0,TAU),a:R(.6,1.3),c:R(.6,1.3),r:R(.8,2.2),hy:R(.6,2.1),ax:0,az:0,ay:0};
    place(b,i<13);bugs.push(b);
  }
}
function place(b,pond){
  const lit=MB.litSpots?MB.litSpots():[];
  if(lit.length&&MB.evening&&MB.evening()&&Math.random()<.5){const s=lit[Math.floor(Math.random()*lit.length)];b.ax=s.x+R(-3,3);b.az=s.z+R(-3,3);b.ay=Math.max(H(b.ax,b.az),W);return;}
  if(pond||Math.random()<.6){for(let k=0;k<30;k++){const a=Math.random()*TAU,r=Math.random()*15,x=PX+Math.cos(a)*r,z=PZ+Math.sin(a)*r;b.ax=x;b.az=z;if(H(x,z)<W+1)break;}}
  else{const f=MB.nectarFl[Math.floor(Math.random()*MB.nectarFl.length)];b.ax=f.x+R(-1.5,1.5);b.az=f.z+R(-1.5,1.5);}
  b.ay=Math.max(H(b.ax,b.az),W);
}
function animBugs(dt,t){
  for(const b of bugs){
    if(!b.on){if(b.held)continue;b.t-=dt;if(b.t<=0){place(b);b.on=true;b.g.visible=true;}continue;}
    const p=t*b.a+b.ph;b.g.position.set(b.ax+Math.sin(p)*b.r,b.ay+b.hy+Math.sin(p*2.3)*.35,b.az+Math.cos(p*b.c)*b.r);
    const f=Math.sin(t*60+b.ph)*.8;b.wl.rotation.z=-f;b.wr.rotation.z=f;
  }
}

/* ---------- pond friends who join the chorus ---------- */
const friends=[];
const pads=MB.pads.slice().sort((a,b)=>Math.hypot(b.x-PX,b.z-PZ)-Math.hypot(a.x-PX,a.z-PZ));
[[0x8bd46a,.85,1.25],[0x6fc4a0,.75,1.45],[0xa3d65c,.95,1.05]].forEach(([c,s,pitch],i)=>{
  const p=pads[i*3+1]||pads[i];if(!p)return;const fr=makeFrog(c,s);
  fr.g.position.set(p.x,W+.06,p.z);fr.g.rotation.y=Math.atan2(-(PX-p.x),-(PZ-p.z))+R(-.6,.6);
  friends.push(Object.assign(fr,{pitch,croakT:null,hopT:R(2,6),pad:p}));
});

/* ---------- player frog ---------- */
const startPad=pads.find(p=>!friends.some(f=>f.pad===p))||{x:PX,z:PZ,r:1};
const F=makeFrog(0x7ccf5d,1),shadow=MB.makeShadow();
const tongue=new T.Group();scene.add(tongue);tongue.visible=false;
{const tg=new T.CylinderGeometry(.04,.055,1,6);tg.translate(0,.5,0);const tm=mesh(tg,Toon(0xff7fa6),0,0,0,tongue);tongue.userData.rod=tm;tongue.userData.tip=mesh(new T.SphereGeometry(.08,8,6),Toon(0xff6b98),0,1,0,tongue);}
const frog={id:'frog',name:'Frog',cam:{dist:4.6,h:2.2,look:.8},pos:new T.Vector3(startPad.x,W+.06,startPad.z),vel:new T.Vector3(),yaw:0,vy:0,
  mode:'pad',charge:0,hopT:0,big:false,leapFrom:new T.Vector3(),kickT:0,tg:{t:-1,dur:.34,bug:null,to:new T.Vector3()},croakT:-1,dayHint:false,
  home:()=>({x:PX,z:PZ})};
frog.yaw=Math.atan2(-(PX-frog.pos.x),-(PZ-frog.pos.z));

function surface(x,z){
  const h=H(x,z);
  if(h>W-.1)return{y:Math.max(h,W),type:'land'};
  for(let i=0;i<MB.pads.length;i++){const p=MB.pads[i];if(Math.hypot(x-p.x,z-p.z)<p.r*.95)return{y:W+.06,type:'pad',i};}
  return{y:W-.14,type:'water'};
}
function launch(f,h,v,big){
  const fx=-Math.sin(f.yaw),fz=-Math.cos(f.yaw);f.vel.set(fx*h,0,fz*h);f.vy=v;f.mode='air';f.big=big;f.leapFrom.copy(f.pos);
  if(big)A.sweep(260,620,.28,'sine',.1);else A.sweep(420,560,.08,'sine',.04);
}
function land(f,s){
  f.pos.y=s.y;f.vy=0;f.vel.set(0,0,0);f.mode=s.type;F.squash=f.big?1:.6;
  if(s.type==='land')MB.puff(f.pos.clone().setY(s.y+.05),0xe8dcc8,f.big?8:4,.3);else MB.puff(f.pos.clone().setY(W+.1),0xffffff,f.big?10:5,.28);
  if(f.big){const d=Math.hypot(f.pos.x-f.leapFrom.x,f.pos.z-f.leapFrom.z);
    if(d>save.leap+.05){save.leap=Math.round(d*10)/10;MB.persist();MB.hud();if(d>=6)MB.toast('Leap: '+d.toFixed(1)+' m',1800);MB.checkGoals();}}
  if(s.type==='water'){A.noise(.35,.18,700);MB.ripple(f.pos.x,f.pos.z,1.4);}
  else if(s.type==='pad'){A.sweep(300,200,.08,'sine',.05);MB.ripple(f.pos.x,f.pos.z,.8);
    if(!save.pads.includes(s.i)){save.pads.push(s.i);MB.persist();MB.hud();if(save.pads.length<6)MB.toast('New lily pad! '+save.pads.length+' of 6',1600);MB.checkGoals();}}
}
function findBug(o,fx,fz){
  let best=null,bd=4.8;
  for(const b of bugs){if(!b.on)continue;const v=b.g.position,dx=v.x-o.x,dy=v.y-o.y,dz=v.z-o.z,d=Math.hypot(dx,dy,dz);
    const dh=Math.hypot(dx,dz)||1;if(d<bd&&((dx*fx+dz*fz)/dh>.3||d<1.3)){bd=d;best=b;}}
  return best;
}
const mouth=new T.Vector3(),tv=new T.Vector3(),up=new T.Vector3(0,1,0);
frog.mouth=function(){const f=this;return mouth.set(f.pos.x-Math.sin(f.yaw)*.45,f.pos.y+.32,f.pos.z-Math.cos(f.yaw)*.45);};

frog.update=function(dt,I,active){
  const f=this,fx=-Math.sin(f.yaw),fz=-Math.cos(f.yaw),p=f.pos;
  f.yaw-=I.turn*(f.mode==='air'?1.2:2.6)*dt;
  if(f.mode!=='air'){
    if(I.held.leap){f.charge=Math.min(1,f.charge+dt*1.15);}
    else if(f.charge>0){launch(f,3+8.5*f.charge,4.5+5*f.charge,true);f.charge=0;}
    else if(Math.abs(I.thr)>.15){
      if(f.mode==='water'){p.x+=fx*I.thr*2.4*dt;p.z+=fz*I.thr*2.4*dt;f.kickT-=dt;if(f.kickT<=0){f.kickT=.55;MB.ripple(p.x,p.z,.7);}
        const s=surface(p.x,p.z);if(s.type!=='water'){f.mode=s.type;p.y=s.y;if(s.type==='pad')land(f,s);}}
      else{f.hopT-=dt;if(f.hopT<=0){launch(f,I.thr*3.6,3.4,false);f.hopT=.08;}}
    }
    if(f.mode!=='air'){const s=surface(p.x,p.z);
      if(f.mode==='land'&&s.type!=='land'){f.mode=s.type;}
      p.y=mix(p.y,s.y,1-Math.exp(-12*dt));}
  }else{
    f.vy-=17*dt;p.x+=f.vel.x*dt;p.z+=f.vel.z*dt;p.y+=f.vy*dt;
    f.vel.x+=fx*I.thr*2*dt;f.vel.z+=fz*I.thr*2*dt;
    const s=surface(p.x,p.z);if(p.y<=s.y&&f.vy<0)land(f,s);
  }
  MB.keepIn(p);MB.collide(p,.2);
  if(!active)return;
  // tongue
  const tg=f.tg;
  if(I.tap.tongue&&tg.t<0){const o=f.mouth(),b=findBug(o,fx,fz);tg.bug=b;tg.t=0;
    if(b)tg.to.copy(b.g.position);else tg.to.set(o.x+fx*2.3,o.y+.35,o.z+fz*2.3);A.sweep(900,300,.14,'sine',.06);}
  if(tg.t>=0){tg.t+=dt;const ph=tg.t/tg.dur,o=f.mouth();
    if(tg.bug&&tg.bug.on&&ph<.5)tg.to.copy(tg.bug.g.position);
    if(ph>=.5&&tg.bug&&tg.bug.on){const b=tg.bug;b.on=false;b.held=true;catchBug(b);}
    const ext=Math.sin(Math.min(1,ph)*Math.PI);tv.subVectors(tg.to,o);const len=tv.length()*ext;tv.normalize();
    tongue.visible=ph<1;tongue.position.copy(o);tongue.quaternion.setFromUnitVectors(up,tv);tongue.userData.rod.scale.y=Math.max(.01,len);tongue.userData.tip.position.y=len;
    if(tg.bug&&tg.bug.held)tg.bug.g.position.copy(o).addScaledVector(tv,len);
    if(ph>=1){tg.t=-1;tongue.visible=false;if(tg.bug){tg.bug.held=false;tg.bug.g.visible=false;tg.bug.t=MB.weather&&MB.weather.rain>.5?3:9;}tg.bug=null;}}
  // croak
  if(I.tap.croak&&f.croakT<0){f.croakT=0;A.croak(1);
    if(MB.evening()){friends.forEach((fr,i)=>{fr.croakT=-(.7+i*.45);A.croak(fr.pitch,.7+i*.45);});
      if(!save.sing){save.sing=true;MB.persist();setTimeout(()=>MB.checkGoals(),2200);}}
    else{const fr=friends[0];if(fr){fr.croakT=-.8;A.croak(fr.pitch,.8);}
      if(!f.dayHint){f.dayHint=true;setTimeout(()=>MB.toast('A sleepy ribbit back. The chorus sings best at dusk.',3200),1200);}}}
};
function catchBug(){
  save.bugs++;MB.persist();MB.hud();A.chime([1320,1760],.07);
  if(save.bugs===1)MB.toast('Gulp! Fewer gnats means happier flowers.',3000);
  MB.checkGoals();
}
frog.anim=function(dt,t){
  const f=this,a=F;a.g.position.copy(f.pos);a.g.rotation.set(f.mode==='air'?clamp(-f.vy*.05,-.5,.4)*-1:0,f.yaw,0);
  const c=f.charge,air=f.mode==='air',sw=f.mode==='water';
  a.squash=Math.max(0,a.squash-dt*4);const sq=Math.sin(a.squash*Math.PI)*.25;
  a.f.scale.set(1+.1*c+sq*.6,1-.28*c+(air?.1:0)-sq+Math.sin(t*2.2)*.015,1+.08*c+sq*.4);
  a.mouth.scale.y=f.tg.t>=0?.5:Math.max(.01,a.mouth.scale.y-dt*4);
  a.f.position.y=sw?-.2+Math.sin(t*2)*.03:0;a.f.rotation.x=sw?-.12:0;
  const leg=air?-1.1:sw?-.5-Math.max(0,Math.sin(f.kickT/.55*Math.PI))*.6:-.25*c;
  a.legs.forEach(l=>l.rotation.x=mix(l.rotation.x,leg,1-Math.exp(-14*dt)));
  if(f.croakT>=0){f.croakT+=dt;const k=Math.sin(Math.min(1,f.croakT/.55)*Math.PI);a.throat.scale.setScalar(.01+k*1.1);if(f.croakT>.55){f.croakT=-1;a.throat.scale.setScalar(.01);}}
  const gh=surface(f.pos.x,f.pos.z).y,sh=clamp(1-(f.pos.y-gh)/6,.25,1);shadow.position.set(f.pos.x,Math.max(gh,W)+.05,f.pos.z);shadow.scale.setScalar(sh*1.1);shadow.material.opacity=(sw?.0:.25)*sh;
  // friends: idle hops and answering croaks
  for(const fr of friends){
    fr.hopT-=dt;const hp=fr.hopT<0?Math.sin(Math.min(1,-fr.hopT/.45)*Math.PI):0;fr.g.position.y=W+.06+hp*.5;if(fr.hopT<-.45)fr.hopT=R(3,8);
    fr.f.scale.y=1+Math.sin(t*2+fr.pitch*5)*.02;
    if(fr.croakT!=null){fr.croakT+=dt;if(fr.croakT>=0){const k=Math.sin(Math.min(1,fr.croakT/.55)*Math.PI);fr.throat.scale.setScalar(.01+k*1.1);if(fr.croakT>.55){fr.croakT=null;fr.throat.scale.setScalar(.01);}}}
  }
  animBugs(dt,t);
};
frog.actions=()=>[{id:'croak',label:'Croak',size:52,row:0,color:'#d8f2c8',key:['KeyC']},{id:'tongue',label:'Tongue',size:64,row:0,color:'#ffe1ea',key:['KeyF']},
  {id:'leap',label:'Leap',size:92,row:1,hold:true,key:['Space'],ring:()=>frog.charge}];
frog.keysHint=()=>'W/S hop · A/D turn · hold Space leap · F tongue · C croak · Tab switch';
frog.menu=()=>({av:'frog',desc:'Leap across lily pads, catch bugs, sing at dusk'});
frog.hudHTML=()=>'<div class="row"><span class="ico ico-bug"></span><span>Bugs <b>'+save.bugs+'</b></span></div><div class="row"><span class="ico ico-pad"></span><span>Lily pads <b>'+Math.min(save.pads.length,6)+'</b>/6</span></div><div class="row"><span class="ico ico-up"></span><span>Best leap <b>'+save.leap.toFixed(1)+'</b> m</span></div>';
MB.frogCheer=()=>friends.forEach((fr,i)=>{fr.croakT=-(.3+i*.35);A.croak(fr.pitch,.3+i*.35);});
MB.frog=frog;MB.bugs=bugs;
})();
