/* Meadow — the bee (player) and the hive's worker bees */
(function(){
const MB=window.MB;if(!MB.T)return;
const {T,R,mix,clamp,TAU,W,H,L,scene,mesh,Toon,save,A}=MB;

function makeBee(sc,worker){
  const g=new T.Group();g.rotation.order='YXZ';scene.add(g);
  const bm=new T.Group();bm.scale.setScalar(sc);bm.userData.s=sc;g.add(bm);
  const c=document.createElement('canvas');c.width=16;c.height=64;const x=c.getContext('2d');
  x.fillStyle=worker?'#ffd85a':'#ffcf3a';x.fillRect(0,0,16,64);x.fillStyle='#3a2a1a';x.fillRect(0,9,16,7);x.fillRect(0,23,16,8);x.fillRect(0,38,16,7);
  // soft fuzzy speckles on the stripes
  for(let i=0;i<90;i++){x.fillStyle=i%2?'rgba(255,240,180,.35)':'rgba(120,80,30,.18)';x.fillRect(Math.random()*16,Math.random()*64,1,2);}
  const bg=new T.SphereGeometry(.55,24,16);bg.rotateX(Math.PI/2);
  const body=mesh(bg,new T.MeshToonMaterial({color:0xffffff,map:new T.CanvasTexture(c)}),0,0,.15,bm);body.scale.set(1,.95,1.2);
  const yel=Toon(0xffcf3a),fuzz=Toon(0xfff0b8),blk=Toon(0x2a1f18),wht=Toon(0xffffff),wings=[],legs=[],pollen=[],eyes=[];
  mesh(new T.SphereGeometry(.45,20,16),yel,0,.12,-.72,bm);
  // fluffy collar between head and body, plus little tufts on top
  mesh(new T.TorusGeometry(.36,.13,8,18),fuzz,0,.06,-.4,bm);
  [[-.12,.5,-.25],[.1,.52,-.2],[0,.55,-.32]].forEach(([a,b,cc])=>mesh(new T.SphereGeometry(.09,8,6),fuzz,a,b,cc,bm));
  [-1,1].forEach(s=>{
    const eg=new T.Group();eg.position.set(s*.17,.2,-1.1);bm.add(eg);eyes.push(eg);
    mesh(new T.SphereGeometry(.1,12,10),blk,0,0,0,eg).scale.y=1.25;mesh(new T.SphereGeometry(.035,6,6),wht,.03,.06,-.09,eg);
    mesh(new T.SphereGeometry(.08,10,8),Toon(0xff9db0),s*.3,.02,-1.03,bm).scale.set(1,.6,.5);
    const an=new T.Group();an.position.set(s*.12,.5,-.82);an.rotation.set(-.45,0,-s*.32);bm.add(an);
    mesh(new T.CylinderGeometry(.018,.018,.42,5),blk,0,.2,0,an);mesh(new T.SphereGeometry(.065,8,6),blk,0,.42,0,an);
    // three little legs a side; the back pair carries pollen balls
    [-.28,.02,.3].forEach((z,k)=>{const lg=new T.Group();lg.position.set(s*.24,-.38,z);lg.rotation.set(.3,0,s*.35);bm.add(lg);
      const l=new T.CylinderGeometry(.028,.022,.27,5);l.translate(0,-.135,0);mesh(l,Toon(0x5a3f28),0,0,0,lg);legs.push({lg,s,k});
      if(k===2){const pb=mesh(new T.SphereGeometry(.12,10,8),Toon(0xffad2e),0,-.27,0,lg);pb.scale.setScalar(worker?.8:.01);pollen.push(pb);}});
    const pv=new T.Group();pv.position.set(s*.2,.46,0);bm.add(pv);
    const wg=new T.CircleGeometry(.5,18);wg.scale(1,.62,1);wg.translate(.46,0,0);wg.rotateX(-Math.PI/2);
    const wm=new T.MeshBasicMaterial({color:0xeaf8ff,transparent:true,opacity:.6,side:T.DoubleSide,depthWrite:false});
    const w=mesh(wg,wm,0,0,0,pv);w.scale.x=s;w.rotation.y=-s*.4;
    const wg2=new T.CircleGeometry(.3,14);wg2.scale(1,.6,1);wg2.translate(.28,0,0);wg2.rotateX(-Math.PI/2);
    const w2=mesh(wg2,wm,0,-.02,.28,pv);w2.scale.x=s;w2.rotation.y=-s*.75;wings.push({pv,s,m:wm});
  });
  mesh(new T.TorusGeometry(.07,.018,6,12,Math.PI),blk,0,-.05,-1.16,bm).rotation.z=Math.PI;
  const sti=new T.ConeGeometry(.07,.25,8);sti.rotateX(Math.PI/2);mesh(sti,blk,0,-.02,.82,bm);
  if(worker){ // worker bees wear a tiny leaf hat
    const ls=new T.Shape();ls.moveTo(0,0);ls.quadraticCurveTo(.25,.2,0,.55);ls.quadraticCurveTo(-.25,.2,0,0);
    const lg=new T.ShapeGeometry(ls,5);lg.rotateX(-Math.PI/2);const hat=mesh(lg,new T.MeshToonMaterial({color:0x6fbf4f,side:T.DoubleSide}),0,.57,-.55,bm);hat.rotation.set(-.35,.4,0);hat.scale.setScalar(1.7);hat.position.y=.6;
    mesh(new T.CylinderGeometry(.015,.015,.12,4),Toon(0x4e8a3a),0,.6,-.62,bm);}
  MB.blink(eyes);
  return {g,bm,wings,legs,pollen,eyes,pulse:0};
}
MB.makeBee=makeBee;
const shadowGeo=new T.CircleGeometry(.6,18);shadowGeo.rotateX(-Math.PI/2);
MB.makeShadow=()=>{const m=new T.Mesh(shadowGeo,new T.MeshBasicMaterial({color:0x2a3a10,transparent:true,opacity:.22,depthWrite:false}));scene.add(m);return m};

function animBee(B,t,dt,fill,thr){
  B.wings.forEach(w=>{w.pv.rotation.z=w.s*(.35+Math.sin(t*42)*.6);w.m.color.setHSL(.55+.08*Math.sin(t*1.7+w.s),.7,.9);});
  B.legs.forEach(l=>{l.lg.rotation.x=.3+Math.sin(t*4+l.k*1.3+l.s)*.18+(thr||0)*.5;});
  if(fill!=null)B.pollen.forEach(p=>p.scale.setScalar(Math.max(.01,fill)));
  B.pulse=Math.max(0,B.pulse-dt*3);const k=1+Math.sin(B.pulse*Math.PI)*.12;B.bm.scale.set(B.bm.userData.s*k,B.bm.userData.s/k,B.bm.userData.s*k);
}
MB.animBee=animBee;
/* ---------- player bee ---------- */
const B=makeBee(.72),shadow=MB.makeShadow();
const bee={id:'bee',name:'Bee',cam:{dist:6.8,h:3,look:1.1},pos:new T.Vector3(L.OX+9,0,L.OZ+11),vel:new T.Vector3(),yaw:0,vy:0,bank:0,throttle:0,
  nectar:0,water:100,thirstWarn:false,fullWarnT:0,sipping:false,home:()=>MB.hivePos};
bee.pos.y=H(bee.pos.x,bee.pos.z)+3;bee.yaw=Math.atan2(-(MB.PX-bee.pos.x),-(MB.PZ-bee.pos.z));
bee.cap=()=>save.found.includes('gold')?12:8;

bee.update=function(dt,I,active){
  const b=this;
  b.throttle=mix(b.throttle,I.thr<-.5?-.5:I.thr,1-Math.exp(-4*dt));
  b.yaw-=I.turn*2.1*dt;
  const spd=(b.water<=0?5.5:10)*b.throttle,fx=-Math.sin(b.yaw),fz=-Math.cos(b.yaw),k=1-Math.exp(-3*dt);
  b.vel.x=mix(b.vel.x,fx*spd,k);b.vel.z=mix(b.vel.z,fz*spd,k);
  b.vy=mix(b.vy,((I.held.up?1:0)-(I.held.down?1:0))*6,1-Math.exp(-4*dt));
  const p=b.pos;p.x+=b.vel.x*dt;p.z+=b.vel.z*dt;p.y+=b.vy*dt;
  const gh=H(p.x,p.z),ground=Math.max(gh,W)+.5;
  if(p.y<ground){p.y=ground;if(b.vy<0)b.vy=0;}
  if(p.y>50){p.y=50;if(b.vy>0)b.vy=0;}
  MB.keepIn(p);MB.collide(p,0);
  b.bank=mix(b.bank,I.turn*.5*(.4+Math.abs(b.throttle)),1-Math.exp(-5*dt));
  if(!active)return;
  // water
  b.water=Math.max(0,b.water-(.12+(Math.abs(b.throttle)+Math.abs(b.vy)*.1)*.55)*dt);
  const sip=gh<W-.1&&p.y<W+1.4;
  if(sip){if(!b.sipping){A.chime([880,1175],.07);MB.ripple(p.x,p.z,1.2);}b.water=Math.min(100,b.water+(save.goals.includes('fi_larvae')?80:40)*dt);
    if(!save.falls&&Math.hypot(p.x-L.PoolX,p.z-L.PoolZ)<8){save.falls=true;MB.persist();MB.checkGoals();}}
  b.sipping=sip;
  if(b.water<22&&!b.thirstWarn){b.thirstWarn=true;MB.toast('Feeling thirsty. Skim low over water to sip.',3400);}
  if(b.water>60)b.thirstWarn=false;
  // nectar
  b.fullWarnT-=dt;
  for(const f of MB.nectarFl){if(!f.ready)continue;
    if(Math.hypot(p.x-f.x,p.y-f.y,p.z-f.z)<1.7){
      if(b.nectar<b.cap()){const gain=f.pol?2:1;MB.takeNectar(f);b.nectar=Math.min(b.cap(),b.nectar+gain);MB.hud();B.pulse=1;MB.puff(new T.Vector3(f.x,f.y+.1,f.z),0xffe066,7,.3);A.chime([988+b.nectar*40],.1);if(b.nectar===b.cap())MB.toast('Pouch full! Take the nectar home to the hive.',3200);}
      else if(b.fullWarnT<=0){b.fullWarnT=6;MB.toast('Pouch full! Follow the honeycomb on the compass home.',3000);}}}
  // hive
  if(b.nectar>0&&p.distanceTo(MB.hivePos)<4.2){const n=b.nectar;b.nectar=0;MB.addHoney(n);A.chime([659,784,988,1319],.12);MB.toast('+'+n+' honey made. Total: '+save.honey,3000);}
};
bee.anim=function(dt,t){
  const b=this;B.g.position.copy(b.pos);B.g.rotation.set(-clamp(-b.vy*.05+b.throttle*.12,-.4,.4),b.yaw,-b.bank);
  B.bm.position.y=Math.sin(t*3.2)*.08;animBee(B,t,dt,b.nectar/b.cap(),b.throttle);
  const gh=Math.max(H(b.pos.x,b.pos.z),W),sh=clamp(1-(b.pos.y-gh)/14,.2,1);shadow.position.set(b.pos.x,gh+.06,b.pos.z);shadow.scale.setScalar(sh);shadow.material.opacity=.25*sh;
};
const UP='<svg viewBox="0 0 24 24" width="28" height="28"><path d="M12 5l7 9H5z" fill="#4a2e12"/></svg>',DN='<svg viewBox="0 0 24 24" width="28" height="28"><path d="M12 19l7-9H5z" fill="#4a2e12"/></svg>';
bee.actions=()=>[{id:'up',label:UP,aria:'Fly up',size:66,row:0,hold:true,key:['Space','KeyE']},{id:'down',label:DN,aria:'Fly down',size:66,row:1,hold:true,key:['ShiftLeft','ShiftRight','KeyQ']}];
bee.keysHint=()=>'W/S fly · A/D turn · Space/Shift up/down · Tab switch';
bee.menu=()=>({av:'bee',desc:'Fly, sip nectar, make honey'});
bee.hudHTML=()=>{const n=MB.workerCount();
  return '<div class="row"><span class="ico ico-nec"></span><div class="pips">'+Array.from({length:bee.cap()},(_,i)=>'<div class="hex'+(i<bee.nectar?' on':'')+'"></div>').join('')+'</div></div>'
  +'<div class="row"><span class="ico ico-wat"></span><div class="bar" id="wbar"><i></i></div></div>'
  +'<div class="row"><span class="ico ico-hon"></span><span>Honey <b>'+save.honey+'</b>'+(n?' · '+n+' worker'+(n>1?'s':''):'')+'</span></div>';};
bee.hudTick=()=>{const e=document.getElementById('wbar');if(!e)return;const w=Math.round(bee.water);if(e._w===w)return;e._w=w;e.firstElementChild.style.width=w+'%';e.classList.toggle('low',w<22);};
MB.bee=bee;

/* ---------- worker bees: fly to ready flowers, bring nectar home ---------- */
const workers=[];
function addWorker(){const w=makeBee(.45,true);const h=MB.hivePos;
  workers.push(Object.assign(w,{pos:new T.Vector3(h.x+R(-1,1),h.y,h.z+R(-1,1)),yaw:0,state:'rest',t:R(.5,3),target:null,carry:0}));}
MB.syncWorkers=()=>{const n=MB.workerCount();while(workers.length<n)addWorker();};
const tv=new T.Vector3();
MB.updateWorkers=function(dt,t){
  for(const w of workers){
    let goal=null;
    if(w.state==='rest'){w.t-=dt;tv.set(MB.hivePos.x+Math.sin(t+w.t)*1.5,MB.hivePos.y+.5,MB.hivePos.z+Math.cos(t*.8)*1.5);goal=tv;
      const sleepy=MB.tod.night>.5&&!(MB.isLit&&MB.isLit('hive'));
      if(w.t<=0&&sleepy)w.t=2;
      if(w.t<=0){const opts=MB.nectarFl.filter(f=>f.ready&&!f.claim&&Math.hypot(f.x-MB.hivePos.x,f.z-MB.hivePos.z)<48);
        if(opts.length){w.target=opts[Math.floor(Math.random()*opts.length)];w.target.claim=w;w.state='go';}else w.t=2;}}
    else if(w.state==='go'){const f=w.target;if(!f.ready||f.claim!==w){w.state='rest';w.t=.5;continue;}
      tv.set(f.x,f.y+.1,f.z);goal=tv;if(w.pos.distanceTo(tv)<.8){MB.takeNectar(f);w.carry++;w.state=w.carry>=2?'home':'rest';w.t=.4;w.target=null;}}
    else{tv.copy(MB.hivePos);goal=tv;if(w.pos.distanceTo(tv)<1.3){w.carry=0;w.state='rest';w.t=R(2,4);MB.addHoney(1,true);}}
    // fly toward goal, cruising above the grass when far away
    const dx=goal.x-w.pos.x,dz=goal.z-w.pos.z,dh=Math.hypot(dx,dz);
    const cruise=dh>6?Math.max(H(w.pos.x,w.pos.z),W)+3.5:goal.y;
    const sp=w.state==='rest'?2.5:6;
    if(dh>.05){w.pos.x+=dx/dh*Math.min(sp*dt,dh);w.pos.z+=dz/dh*Math.min(sp*dt,dh);
      const ty=Math.atan2(-dx,-dz);let d=ty-w.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));w.yaw+=d*Math.min(1,dt*5);}
    w.pos.y=mix(w.pos.y,cruise,1-Math.exp(-2.5*dt));
    w.g.position.copy(w.pos);w.g.rotation.set(0,w.yaw,0);w.bm.position.y=Math.sin(t*4+w.t)*.06;
    animBee(w,t+w.t,dt,null,w.state==='rest'?0:1);if(w.state==='go'&&w.carry===0)w.pollen.forEach(p=>p.scale.setScalar(.01));else w.pollen.forEach(p=>p.scale.setScalar(.4+w.carry*.3));
  }
};
})();
