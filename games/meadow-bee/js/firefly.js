/* Meadow — the firefly: glows at night, gathers a swarm, blinks in sync, lights dark spots */
(function(){
const MB=window.MB;if(!MB.T)return;
const {T,R,pick,mix,clamp,TAU,W,H,L,PX,PZ,scene,mesh,Toon,save,persist,A,tex}=MB;
save.ff=Object.assign({lit:[],best:0,sync:false},save.ff);
if(!Array.isArray(save.ff.lit))save.ff.lit=[];
const GLOW=0xd8ff6a,BEAT=1.2,MAXSW=30,glowC=new T.Color(GLOW),dimC=new T.Color(0xa8ad7a);

/* ---------- dark spots that fireflies can light ---------- */
const spots=[
  {id:'hive',name:'Home Hive',x:L.OX+4,z:L.OZ+2,need:5,why:'Worker bees can now work through the night.'},
  {id:'pond',name:'Lily Pond shore',x:PX-13,z:PZ+6,need:6,why:'Night bugs gather at the light. Good news for frogs.'},
  {id:'path',name:'Cottage path',x:L.CX-6,z:L.CZ+5,need:6,why:'The cottage path glows softly all night.'},
  {id:'ring',name:'Fairy Ring',x:L.FX,z:L.FZ,need:8,why:'The fairies dance brighter than ever.'},
  {id:'arch',name:'Mossy Arch',x:L.AX,z:L.AZ,need:8,why:'The old stones shimmer in the dark.'},
  {id:'falls',name:'Whisper Falls pool',x:L.PoolX,z:L.PoolZ+5,need:10,why:'The falls sparkle in the moonlight.'},
];
const glowDisc=new T.PlaneGeometry(8,8);glowDisc.rotateX(-Math.PI/2);
const ringG=new T.RingGeometry(1.5,1.75,32);ringG.rotateX(-Math.PI/2);
spots.forEach(s=>{s.y=Math.max(H(s.x,s.z),W);s.lit=save.ff.lit.includes(s.id);s.sp=[];
  s.disc=new T.Mesh(glowDisc,new T.MeshBasicMaterial({map:tex.glow,color:GLOW,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));s.disc.position.set(s.x,s.y+.06,s.z);scene.add(s.disc);
  s.mark=new T.Mesh(ringG,new T.MeshBasicMaterial({color:0xc4b4ff,transparent:true,opacity:0,depthWrite:false}));s.mark.position.set(s.x,s.y+.08,s.z);scene.add(s.mark);});
const sprite=(c,o)=>{const s=new T.Sprite(new T.SpriteMaterial({map:tex.glow,color:c||GLOW,transparent:true,opacity:o||0,depthWrite:false,blending:T.AdditiveBlending}));s.scale.setScalar(.45);scene.add(s);return s;};
function spotTarget(s,i,out){const a=i*2.4,r=.6+(i%4)*.5;return out.set(s.x+Math.cos(a)*r,s.y+.5+(i%3)*.45,s.z+Math.sin(a)*r);}
spots.forEach(s=>{if(s.lit)for(let i=0;i<10;i++){const sp=sprite();spotTarget(s,i,sp.position);s.sp.push({s:sp,i,ph:R(0,TAU)});}});
MB.isLit=id=>spots.some(s=>s.id===id&&s.lit);
MB.litSpots=()=>spots.filter(s=>s.lit);
MB.updateLitFlowers=()=>{for(const f of MB.nectarFl)f.lit=spots.some(s=>s.lit&&Math.hypot(f.x-s.x,f.z-s.z)<14);};
MB.updateLitFlowers();

/* ---------- wild fireflies: come out each evening ---------- */
const anchors=[[L.HX,L.HZ,7],[PX,PZ,17],[L.FX,L.FZ,8],[L.SFX,L.SFZ,10],[-5,15,25],[25,5,20]];
const wild=[];
const newWild=()=>{const w={s:sprite(),on:false,taken:false,ph:R(0,TAU),a:R(.3,.7),r:R(.5,1.6),ax:0,ay:0,az:0};wild.push(w);return w;};
for(let i=0;i<46;i++)newWild();
function scatterWild(){while(wild.filter(w=>!w.taken).length<46)newWild();wild.forEach(w=>{if(w.taken)return;const a=pick(anchors);for(let k=0;k<20;k++){const t=R(0,TAU),r=Math.sqrt(Math.random())*a[2],x=a[0]+Math.cos(t)*r,z=a[1]+Math.sin(t)*r;w.ax=x;w.az=z;if(H(x,z)>W+.2)break;}
  w.ay=Math.max(H(w.ax,w.az),W)+R(.6,2.6);w.on=true;});}

/* ---------- the firefly ---------- */
const g=new T.Group();g.rotation.order='YXZ';scene.add(g);
const bm=new T.Group();bm.scale.setScalar(.55);g.add(bm);
const wings=[],elytra=[],tails=[];let halo;
{
  const navy=Toon(0x34386a),blk=Toon(0x1f1a17),wht=Toon(0xffffff);
  mesh(new T.SphereGeometry(.3,16,12),navy,0,0,-.05,bm).scale.set(1,.9,1.2);
  mesh(new T.SphereGeometry(.28,16,12),Toon(0x4d5288),0,.08,-.42,bm);
  // coral shield over the head with a dark spot, like a real firefly
  const sh=mesh(new T.SphereGeometry(.24,16,10,0,TAU,0,Math.PI/2),Toon(0xff8f7e),0,.16,-.3,bm);sh.scale.set(1.15,.55,1);sh.rotation.x=-.25;
  mesh(new T.SphereGeometry(.07,10,8),Toon(0x2a1f30),0,.29,-.3,bm).scale.set(1,.3,1.1);
  const eyes=[];
  [-1,1].forEach(s=>{
    const eg=new T.Group();eg.position.set(s*.11,.15,-.6);bm.add(eg);eyes.push(eg);
    mesh(new T.SphereGeometry(.11,12,10),wht,0,0,0,eg);
    mesh(new T.SphereGeometry(.06,10,8),blk,0,0,-.09,eg).scale.set(1,1.2,.6);
    mesh(new T.SphereGeometry(.022,6,6),wht,.025,.04,-.12,eg);
    mesh(new T.SphereGeometry(.05,8,6),Toon(0xff9db0),s*.2,.02,-.62,bm).scale.set(1,.6,.5);
    const an=new T.Group();an.position.set(s*.08,.32,-.5);an.rotation.set(-.6,0,-s*.4);bm.add(an);
    mesh(new T.CylinderGeometry(.012,.012,.36,4),blk,0,.18,0,an);mesh(new T.SphereGeometry(.045,8,6),Toon(0xffe9a0),0,.37,0,an);
    // hard wing cases: dark with a pale-yellow edge; they lift open in flight
    const ev=new T.Group();ev.position.set(s*.02,.16,-.12);bm.add(ev);
    mesh(new T.SphereGeometry(.2,14,10),Toon(0xfff0a0),s*.11,-.02,.2,ev).scale.set(.68,.3,1.55);
    mesh(new T.SphereGeometry(.2,14,10),Toon(0x2c2f55),s*.11,0,.19,ev).scale.set(.62,.32,1.48);
    elytra.push({ev,s});
    const pv=new T.Group();pv.position.set(s*.12,.2,-.05);bm.add(pv);
    const wg=new T.CircleGeometry(.36,14);wg.scale(1,.5,1);wg.translate(.33,0,0);wg.rotateX(-Math.PI/2);
    const w=mesh(wg,new T.MeshBasicMaterial({color:0xe8f0ff,transparent:true,opacity:.45,side:T.DoubleSide,depthWrite:false}),0,0,0,pv);w.scale.x=s;w.rotation.y=-s*.5;wings.push({pv,s});
  });
  MB.blink(eyes);
  // glowing tail in three segments, brightest at the tip
  [[.24,.2,.22],[.38,.22,.2],[.52,.2,.17]].forEach(([z,r,ry],k)=>{const m=mesh(new T.SphereGeometry(r,14,10),new T.MeshBasicMaterial({color:0xa8ad7a}),0,-.04-k*.015,z,bm);m.scale.set(1,ry/r*.95,1.1);tails.push(m);});
  halo=new T.Sprite(new T.SpriteMaterial({map:tex.glow,color:0xe2ff7a,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));halo.position.set(0,-.06,.5);bm.add(halo);
}
/* sparkles that trail behind at night */
const trailSp=[];for(let i=0;i<26;i++){const s2=new T.Sprite(new T.SpriteMaterial({map:tex.glow,color:0xeaff9a,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));s2.scale.setScalar(.25);scene.add(s2);trailSp.push({s:s2,t:1});}
let trailI=0,trailT=0;
const light=new T.PointLight(0xd8ff6a,0,10,2);scene.add(light);
const shadow=MB.makeShadow();

const ff={id:'firefly',name:'Firefly',pos:new T.Vector3(L.FX+11,0,L.FZ+9),vel:new T.Vector3(),yaw:0,vy:0,bank:0,throttle:0,
  swarm:[],flash:0,combo:0,lastBeat:0,beatPh:0,hint:{},lastEve:null,
  cam:{dist:4,h:1.4,look:.5,fov:64}};
ff.pos.y=H(ff.pos.x,ff.pos.z)+1.5;ff.yaw=Math.atan2(-(L.FX-ff.pos.x),-(L.FZ-ff.pos.z));
ff.home=()=>{const un=spots.filter(s=>!s.lit);if(!un.length)return{x:L.OX,z:L.OZ};let b=un[0],bd=1e9;for(const s of un){const d=Math.hypot(s.x-ff.pos.x,s.z-ff.pos.z);if(d<bd){bd=d;b=s;}}return b;};
const awake=()=>MB.evening();
function say(k,m,ms){if(!ff.hint[k]){ff.hint[k]=1;MB.toast(m,ms||3200);}}

ff.update=function(dt,I,active){
  const f=ff,p=f.pos;
  // evening begins: wild fireflies emerge. Morning: the swarm drifts home.
  const eve=awake();
  if(eve!==f.lastEve){if(eve)scatterWild();else{f.swarm.forEach(m=>{m.s.material.opacity=0;m.w.taken=false;});f.swarm.length=0;wild.forEach(w=>w.on=false);if(active&&f.lastEve!==null)MB.toast('Dawn is coming. The fireflies drift off to sleep.',3200);MB.hud();}f.lastEve=eve;}
  f.throttle=mix(f.throttle,I.thr<-.5?-.5:I.thr,1-Math.exp(-3*dt));
  f.yaw-=I.turn*2*dt;
  const spd=6*f.throttle,fx=-Math.sin(f.yaw),fz=-Math.cos(f.yaw),k=1-Math.exp(-2.5*dt);
  f.vel.x=mix(f.vel.x,fx*spd,k);f.vel.z=mix(f.vel.z,fz*spd,k);
  f.vy=mix(f.vy,((I.held.up?1:0)-(I.held.down?1:0))*4,1-Math.exp(-3*dt));
  p.x+=f.vel.x*dt;p.z+=f.vel.z*dt;p.y+=f.vy*dt;
  const gy=Math.max(H(p.x,p.z),W)+.45;if(p.y<gy){p.y=gy;f.vy=Math.max(f.vy,0);}if(p.y>40)p.y=40;
  MB.keepIn(p);MB.collide(p,.2);
  f.bank=mix(f.bank,I.turn*.4,1-Math.exp(-4*dt));
  if(!active)return;
  if(I.tap.dusk){MB.skipToDusk();MB.toast('The sun slips down… time to glow!',2600);}
  if(!eve){say('sleepy','Fireflies sleep by day. Tap Wait for dusk.',3400);return;}
  say('night','Tap Glow near other fireflies to gather a swarm.',3400);
  if(I.tap.glow)glow();
};
function glow(){
  const f=ff,p=f.pos;f.flash=1;A.chime([1568],.05);
  // in sync with the swarm's shared beat?
  const ph=f.beatPh,inSync=ph<.16||ph>.86;
  if(f.swarm.length>=3){if(inSync){f.combo++;if(f.combo>1)MB.toast('In sync ×'+f.combo,900);
      if(f.combo>=5&&!save.ff.sync){save.ff.sync=true;persist();MB.burst(p,0xe2ff7a,16);MB.checkGoals();}}
    else{if(f.combo>=2)MB.toast('Missed the beat. Glow when the swarm blinks!',1400);f.combo=0;}}
  // invite wild fireflies nearby
  let joined=0;
  for(const w of wild){if(!w.on||f.swarm.length>=MAXSW)continue;if(w.s.position.distanceTo(p)<7.5){w.on=false;w.taken=true;f.swarm.push({w,s:w.s,o:new T.Vector3(R(-1,1),R(-.6,.8),R(-1,1)).normalize().multiplyScalar(R(.6,1.9)),ph:R(0,TAU)});joined++;}}
  if(joined){A.chime([1175,1397,1568].slice(0,Math.min(3,joined)),.06);if(f.swarm.length>save.ff.best){save.ff.best=f.swarm.length;persist();MB.checkGoals();}MB.hud();}
  // light a dark spot
  for(const s of spots){if(s.lit||Math.hypot(p.x-s.x,p.z-s.z)>4.5)continue;
    if(f.swarm.length>=s.need)lightSpot(s);
    else MB.toast('This spot needs '+s.need+' fireflies. Your swarm: '+f.swarm.length,2400);
    break;}
}
function lightSpot(s){
  const f=ff;s.lit=true;save.ff.lit.push(s.id);persist();
  const give=f.swarm.splice(0,s.need);give.forEach((m,i)=>s.sp.push({s:m.s,i,ph:m.ph}));
  for(let i=give.length;i<10;i++){const sp=sprite();sp.position.copy(f.pos);s.sp.push({s:sp,i,ph:R(0,TAU)});}
  MB.updateLitFlowers();A.chime([784,988,1175,1568],.11);MB.burst(new T.Vector3(s.x,s.y+1,s.z),0xe2ff7a,18);
  MB.card('A dark spot glows',s.name,s.why);MB.hud();MB.checkGoals();
}

const tv=new T.Vector3();
ff.anim=function(dt,t){
  const f=ff,nightK=clamp(MB.tod.night+MB.tod.dusk*.7,0,1);
  // shared beat for the whole meadow's fireflies
  const ph=(t%BEAT)/BEAT;f.beatPh=ph;const beatGlow=Math.exp(-ph*9)+Math.exp(-(1-ph)*30);
  g.position.copy(f.pos);g.position.y+=Math.sin(t*2.4)*.07;g.rotation.set(-clamp(-f.vy*.05+f.throttle*.1,-.3,.3),f.yaw,-f.bank);
  wings.forEach(w=>w.pv.rotation.z=w.s*(.3+Math.sin(t*34)*.55));
  elytra.forEach(e=>{e.ev.rotation.z=e.s*(.55+Math.sin(t*3)*.05);e.ev.rotation.x=-.15;});
  f.flash=Math.max(0,f.flash-dt*2.2);
  const lum=nightK*(.55+.25*beatGlow+.6*f.flash);
  tails.forEach((m,k)=>{const lv=nightK*(.45+.28*k)*(.7+.3*beatGlow+.4*f.flash);m.material.color.copy(dimC).lerp(glowC,Math.min(1,lv));});
  trailT-=dt;if(nightK>.3&&trailT<=0){trailT=.07;const tp=trailSp[trailI++%trailSp.length];tp.t=0;tp.s.position.copy(g.position).add(tv.set(-Math.sin(f.yaw)*-.3+(Math.random()-.5)*.2,-.05+(Math.random()-.5)*.2,-Math.cos(f.yaw)*-.3));}
  trailSp.forEach(tp=>{if(tp.t>=1){tp.s.material.opacity=0;return;}tp.t=Math.min(1,tp.t+dt*1.3);tp.s.material.opacity=nightK*.8*(1-tp.t);tp.s.scale.setScalar(.25*(1-tp.t*.6));tp.s.position.y-=dt*.15;});
  halo.material.opacity=Math.min(1,lum);halo.scale.setScalar(2.2+f.flash*2.5);
  light.position.copy(g.position);light.intensity=lum*1.6;
  const gh=Math.max(H(f.pos.x,f.pos.z),W);shadow.position.set(f.pos.x,gh+.05,f.pos.z);const sh=clamp(1-(f.pos.y-gh)/8,.2,1);shadow.scale.setScalar(sh*.7);shadow.material.opacity=.2*sh*(1-nightK*.7);
  // swarm follows in a soft cloud, blinking on the beat
  f.swarm.forEach((m,i)=>{const a=t*.7+m.ph;tv.set(f.pos.x+m.o.x*Math.cos(a)-m.o.z*Math.sin(a)*.6,f.pos.y+m.o.y+Math.sin(t*1.5+m.ph)*.2,f.pos.z+m.o.z*Math.cos(a)+m.o.x*Math.sin(a)*.6);
    m.s.position.lerp(tv,1-Math.exp(-(2+i%3)*dt));m.s.material.opacity=nightK*(.35+.65*beatGlow);m.s.scale.setScalar(.35+.3*beatGlow);});
  // wild ones drift and twinkle on their own
  wild.forEach(w=>{if(!w.on){if(!w.taken)w.s.material.opacity=0;return;}
    const p=t*w.a+w.ph;w.s.position.set(w.ax+Math.sin(p)*w.r,w.ay+Math.sin(p*1.7)*.3,w.az+Math.cos(p*.8)*w.r);
    w.s.material.opacity=nightK*(.25+.75*Math.max(0,Math.sin(t*2.3+w.ph*3)));w.s.scale.setScalar(.4);});
  // lit spots glow every night
  spots.forEach(s=>{
    s.mark.material.opacity=s.lit?0:nightK*(.25+.2*Math.sin(t*2));
    s.disc.material.opacity=s.lit?nightK*(.28+.08*beatGlow):0;
    s.sp.forEach(x=>{spotTarget(s,x.i,tv);tv.y+=Math.sin(t*1.3+x.ph)*.25;x.s.position.lerp(tv,1-Math.exp(-1.5*dt));x.s.material.opacity=nightK*(.35+.65*beatGlow);});
  });
};
ff.actions=()=>awake()?[
  {id:'up',label:'<svg viewBox="0 0 24 24" width="26" height="26"><path d="M12 5l7 9H5z" fill="#4a2e12"/></svg>',aria:'Fly up',size:58,row:0,hold:true,key:['KeyE']},
  {id:'down',label:'<svg viewBox="0 0 24 24" width="26" height="26"><path d="M12 19l7-9H5z" fill="#4a2e12"/></svg>',aria:'Fly down',size:58,row:0,hold:true,key:['KeyQ','ShiftLeft','ShiftRight']},
  {id:'glow',label:'Glow',size:92,row:1,key:['Space'],color:'#efffc4',ring:()=>ff.beatPh}]
  :[{id:'dusk',label:'Wait for dusk',size:96,row:1,color:'#d9d2ff',key:['Space']},
    {id:'up',label:'<svg viewBox="0 0 24 24" width="26" height="26"><path d="M12 5l7 9H5z" fill="#4a2e12"/></svg>',aria:'Fly up',size:58,row:0,hold:true,key:['KeyE']},
    {id:'down',label:'<svg viewBox="0 0 24 24" width="26" height="26"><path d="M12 19l7-9H5z" fill="#4a2e12"/></svg>',aria:'Fly down',size:58,row:0,hold:true,key:['KeyQ','ShiftLeft','ShiftRight']}];
ff.keysHint=()=>awake()?'W/S fly · A/D turn · E/Q up/down · Space glow (on the beat!) · Tab switch':'Space wait for dusk · W/S fly · A/D turn · Tab switch';
ff.menu=()=>({av:'ffly',desc:awake()?'Gather a glowing swarm and light the dark':'Asleep by day. Wake it at dusk'});
ff.hudHTML=()=>{const lit=spots.filter(s=>s.lit).length;
  return (awake()?'<div class="row"><span class="ico ico-ff"></span><span>Swarm <b>'+ff.swarm.length+'</b></span></div>':'<div class="row"><span class="ico ico-moon"></span><span>Asleep until dusk</span></div>')
    +'<div class="row"><span class="ico ico-spot"></span><span>Dark spots lit <b>'+lit+'</b>/'+spots.length+'</span></div>';};
ff.spotsLit=()=>spots.filter(s=>s.lit).length;ff.spotCount=spots.length;
MB.firefly=ff;
})();
