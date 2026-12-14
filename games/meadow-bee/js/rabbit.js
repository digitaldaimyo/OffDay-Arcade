/* Meadow — the rabbit: quick hops and a double-hop, the cottage garden (carrots to nibble, weeds to pull),
   and three lost bunnies to lead home to the family burrow. */
(function(){
const MB=window.MB;if(!MB.T)return;
const {T,R,pick,mix,clamp,TAU,W,H,L,scene,mesh,Toon,M,save,persist,A,tex}=MB;
save.rabbit=Object.assign({carrots:0,weeds:[],bloom:false,home:[],hop:0},save.rabbit);
['weeds','home'].forEach(k=>{if(!Array.isArray(save.rabbit[k]))save.rabbit[k]=[];});
const dry=(x,z)=>H(x,z)>W+.15;
const boing=(f)=>A.sweep(f||320,(f||320)*2,.16,'sine',.07);

/* ---------- cottage garden ---------- */
const GX=L.CX-11,GZ=L.CZ+7,GW=7,GD=5;
{
  const soil=[],posts=[];
  for(let i=0;i<=14;i++)for(let j=0;j<=10;j++){const x=GX-GW/2+i*.5,z=GZ-GD/2+j*.5;soil.push({x,y:H(x,z)-.02,z,sv:[.55,.12,.55],c:pick([0x7a5236,0x6b4630,0x83593b])});}
  MB.inst(new T.BoxGeometry(1,1,1),M(0xffffff),soil);
  for(let i=0;i<=GW;i++){[GZ-GD/2-.4,GZ+GD/2+.4].forEach((z,k)=>{const x=GX-GW/2+i;if(k===1&&Math.abs(x-GX)<1)return;posts.push({x,y:H(x,z),z,sv:[.12,.7,.12],c:0xd9b48a});});}
  for(let j=0;j<=GD;j++){[GX-GW/2-.4,GX+GW/2+.4].forEach(x=>{const z=GZ-GD/2+j;posts.push({x,y:H(x,z),z,sv:[.12,.7,.12],c:0xd9b48a});});}
  const pg=new T.BoxGeometry(1,1,1);pg.translate(0,.5,0);MB.inst(pg,M(0xffffff),posts);
}
const carrots=[],weeds=[];
{const cg=new T.ConeGeometry(.13,.5,8);cg.rotateX(Math.PI);const lg=new T.ConeGeometry(.05,.4,4);lg.translate(0,.2,0);
  for(let r=0;r<3;r++)for(let c=0;c<4;c++){const x=GX-2.25+c*1.5,z=GZ-1.4+r*1.4,y=H(x,z);const g=new T.Group();g.position.set(x,y,z);scene.add(g);
    mesh(cg,Toon(0xff9a3c),0,.12,0,g);const top=new T.Group();top.position.y=.32;g.add(top);
    for(let k=0;k<3;k++){const l=mesh(lg,Toon(0x5fb04f),0,0,0,top);l.rotation.set(R(-.4,.4),k*2.1,R(.2,.4));}
    carrots.push({x,y,z,g,amt:1,t:0});}
  const wg=new T.ConeGeometry(.07,.5,3);wg.translate(0,.25,0);
  for(let i=0;i<8;i++){const x=GX+R(-3,3),z=GZ+(i%3-1)*1.4+.7+R(-.2,.2),y=H(x,z);const g=new T.Group();g.position.set(x,y,z);scene.add(g);
    for(let k=0;k<5;k++){const l=mesh(wg,M(0x4d7a3a),0,0,0,g);l.rotation.set(R(.3,.7),k*1.25,0);}mesh(new T.SphereGeometry(.07,6,4),Toon(0xffe066),0,.45,0,g);
    const pulled=save.rabbit.weeds.includes(i);g.visible=!pulled;weeds.push({i,x,z,g,pulled});}}

/* ---------- family burrow + lost bunnies ---------- */
const BX=GX-6,BZ=GZ+5;
{const g=new T.Group();g.position.set(BX,H(BX,BZ)-.1,BZ);scene.add(g);const h=mesh(new T.SphereGeometry(1.2,12,8,0,TAU,0,Math.PI/2),M(0x8a6a48),0,0,0,g);h.scale.y=.45;
  const hole=mesh(new T.CircleGeometry(.5,14),new T.MeshBasicMaterial({color:0x2a1a10}),0,.3,.95,g);hole.rotation.x=-.5;MB.climb.push(h);}
const burrowGlow=new T.Sprite(new T.SpriteMaterial({map:tex.glow,color:0xfff0c4,transparent:true,opacity:.4,depthWrite:false,blending:T.AdditiveBlending}));burrowGlow.position.set(BX,H(BX,BZ)+1,BZ+.6);burrowGlow.scale.setScalar(2.6);scene.add(burrowGlow);

function makeBunny(sc,col){
  const g=new T.Group();g.rotation.order='YXZ';scene.add(g);const b=new T.Group();b.scale.setScalar(sc);g.add(b);
  const fur=Toon(col),pink=Toon(0xffb3c1),wht=Toon(0xffffff),blk=Toon(0x1f1a17),cream=Toon(new T.Color(col).lerp(new T.Color(0xffffff),.5).getHex());
  mesh(new T.SphereGeometry(.45,16,12),fur,0,.42,.1,b).scale.set(.9,.85,1.1);
  mesh(new T.SphereGeometry(.3,14,10),cream,0,.36,-.12,b).scale.set(.85,.8,.9); // soft chest
  const head=new T.Group();head.position.set(0,.78,-.32);b.add(head);
  mesh(new T.SphereGeometry(.33,16,12),fur,0,0,0,head);
  mesh(new T.SphereGeometry(.16,12,10),cream,0,-.1,-.22,head).scale.set(1.2,.8,.8); // muzzle
  // fluffy tail: a little cluster of puffs
  const tail=new T.Group();tail.position.set(0,.5,.6);b.add(tail);
  [[0,0,0,.16],[.08,.06,.02,.1],[-.08,.05,.03,.1],[0,.1,-.02,.1],[0,-.05,.06,.09]].forEach(([x,y,z,r])=>mesh(new T.SphereGeometry(r,10,8),wht,x,y,z,tail));
  const ears=[],eyes=[];[-1,1].forEach(s=>{
    const e=new T.Group();e.position.set(s*.13,.24,.02);e.rotation.set(.15,0,-s*.18);head.add(e);
    const tip=new T.Group();tip.position.y=.3;e.add(tip); // ears bend in two parts so they can flop
    mesh(new T.SphereGeometry(.1,10,8),fur,0,.17,0,e).scale.set(.9,1.8,.6);mesh(new T.SphereGeometry(.06,8,6),pink,0,.17,-.04,e).scale.set(.8,2.1,.4);
    mesh(new T.SphereGeometry(.1,10,8),fur,0,.05,0,tip).scale.set(.92,1.75,.6);mesh(new T.SphereGeometry(.06,8,6),pink,0,.05,-.04,tip).scale.set(.78,1.9,.4);
    ears.push({e,tip,s,a:0,v:0});
    const eg=new T.Group();eg.position.set(s*.14,.06,-.26);head.add(eg);eyes.push(eg);
    mesh(new T.SphereGeometry(.065,10,8),blk,0,0,0,eg);mesh(new T.SphereGeometry(.022,6,6),wht,.02,.03,-.05,eg);
    mesh(new T.SphereGeometry(.06,8,6),Toon(0xff9db0),s*.21,-.06,-.23,head).scale.set(.7,.55,.4);
    for(let k=0;k<2;k++){const w=mesh(new T.CylinderGeometry(.005,.005,.26,3),Toon(0xfafafa),s*.14,-.08+k*.04,-.32,head);w.rotation.z=Math.PI/2+s*(k?.12:-.12);}
    mesh(new T.SphereGeometry(.12,10,8),fur,s*.25,.1,-.25,b).scale.set(.8,.5,1.3);
    mesh(new T.SphereGeometry(.16,10,8),fur,s*.3,.15,.3,b).scale.set(.8,.6,1.6);});
  const nose=mesh(new T.SphereGeometry(.05,8,6),pink,0,-.03,-.33,head);
  MB.blink(eyes);
  return {g,b,ears,head,nose,tail,squash:0};
}
const bunSpots=[[L.SFX+5,L.SFZ+4],[L.FX+7,L.FZ+6],[L.HX-6,L.HZ+6]];
const bunnies=bunSpots.map(([x,z],i)=>{for(let k=0;k<20&&!dry(x,z);k++){x+=R(-2,2);z+=R(-2,2);}
  const m=makeBunny(.5,[0xe8d6c0,0xc9b08f,0xf4ede4][i]);m.g.position.set(x,H(x,z),z);const home=save.rabbit.home.includes(i);m.g.visible=!home;
  return Object.assign(m,{i,x,z,home,follow:false,hopT:R(0,2),pos:m.g.position});});

/* ---------- the rabbit ---------- */
const RB=makeBunny(.85,0xf4ede4);const shadow=MB.makeShadow();
const rab={id:'rabbit',name:'Rabbit',pos:new T.Vector3(BX+2,0,BZ-3),yaw:0,vel:new T.Vector3(),vy:0,air:false,dbl:false,take:0,peak:0,phase:0,trail:[],hint:{},
  cam:{dist:3.8,h:1.6,look:.55,fov:66}};
rab.pos.y=H(rab.pos.x,rab.pos.z);rab.yaw=Math.atan2(-(GX-rab.pos.x),-(GZ-rab.pos.z));
rab.home=()=>{const f=bunnies.some(b=>b.follow);if(f)return{x:BX,z:BZ};const b=bunnies.find(b=>!b.home);if(b)return b.pos;const w=weeds.find(w=>!w.pulled);return w||{x:GX,z:GZ};};
function say(k,m,ms){if(!rab.hint[k]){rab.hint[k]=1;MB.toast(m,ms||3200);}}

rab.update=function(dt,I,active){
  const r=rab,p=r.pos;
  if(!active){if(!r.air)p.y=H(p.x,p.z);return;}
  r.yaw-=I.turn*2.6*dt;
  const fx=-Math.sin(r.yaw),fz=-Math.cos(r.yaw),spd=(I.thr>0?7:3.5)*I.thr,k=1-Math.exp(-(r.air?1.2:6)*dt);
  r.vel.x=mix(r.vel.x,fx*spd,k);r.vel.z=mix(r.vel.z,fz*spd,k);
  if(I.tap.hop){
    if(!r.air){r.air=true;r.dbl=false;r.vy=7.2;r.take=p.y;r.peak=0;boing(320);}
    else if(!r.dbl){r.dbl=true;r.vy=Math.max(r.vy,0)+7;boing(480);MB.burst(p.clone(),0xffffff,5);}
  }
  const nx=p.x+r.vel.x*dt,nz=p.z+r.vel.z*dt;
  if(dry(nx,nz)){p.x=nx;p.z=nz;}else{r.vel.multiplyScalar(.2);say('wet','Rabbits don’t like getting wet!',2000);}
  MB.keepIn(p);MB.collide(p,.3);
  const gy=H(p.x,p.z);
  if(r.air){r.vy-=18*dt;p.y+=r.vy*dt;r.peak=Math.max(r.peak,p.y-r.take);
    if(p.y<=gy&&r.vy<0){RB.squash=Math.min(1,.5+r.peak*.25);MB.puff(p.clone().setY(gy+.05),0xe8dcc8,r.peak>1?8:4,.3);p.y=gy;r.air=false;A.sweep(220,150,.06,'sine',.04);
      if(r.peak>save.rabbit.hop+.05){save.rabbit.hop=Math.round(r.peak*10)/10;persist();MB.hud();if(r.peak>=2)MB.toast('Boing! '+r.peak.toFixed(1)+' m high',1600);MB.checkGoals();}}}
  else{p.y=gy;if(Math.abs(spd)>.3)r.phase+=dt*Math.abs(r.vel.length())*1.6;}
  // trail for followers
  const lt=r.trail[r.trail.length-1];if(!lt||lt.distanceTo(p)>.2){r.trail.push(p.clone());if(r.trail.length>80)r.trail.shift();}
  // nibble carrots / pull weeds
  if(I.tap.nibble){let best=null,bd=1.3,kind=null;
    for(const c of carrots){if(c.amt<.5)continue;const d=Math.hypot(c.x-p.x,c.z-p.z);if(d<bd){bd=d;best=c;kind='c';}}
    for(const w of weeds){if(w.pulled)continue;const d=Math.hypot(w.x-p.x,w.z-p.z);if(d<bd){bd=d;best=w;kind='w';}}
    if(kind==='c'){const c=best;c.amt=0;c.t=40;c.g.scale.setScalar(.3);save.rabbit.carrots++;persist();MB.hud();A.noise(.15,.12,2200);A.chime([988],.06);
      if(save.rabbit.carrots===1)MB.toast('Crunch! Carrots grow back after a while.',2400);MB.checkGoals();}
    else if(kind==='w'){const w=best;w.pulled=true;w.g.visible=false;save.rabbit.weeds.push(w.i);persist();MB.hud();A.sweep(600,300,.12,'triangle',.06);
      const left=weeds.filter(x=>!x.pulled).length;MB.toast(left?'Weed pulled! '+left+' left.':'All the weeds are gone!',1800);if(!left)bloom();MB.checkGoals();}
    else MB.toast('Hop into the cottage garden to nibble carrots and pull weeds.',2200);}
  // lost bunnies
  for(const b of bunnies){if(b.home||b.follow)continue;if(b.pos.distanceTo(p)<2.2){b.follow=true;A.chime([880,1047,1319],.09);
    MB.toast('A lost bunny! It hops after you. Lead it home to the burrow by the garden.',3200);}}
  if(Math.hypot(p.x-BX,p.z-BZ)<2.8){const f=bunnies.filter(b=>b.follow);if(f.length){f.forEach(b=>{b.follow=false;b.home=true;b.g.visible=false;save.rabbit.home.push(b.i);});persist();
    MB.burst(new T.Vector3(BX,H(BX,BZ)+.6,BZ+.8),0xfff0c4,14);A.chime([784,988,1175,1568],.12);
    MB.card('Home safe',f.length>1?f.length+' bunnies are home':'A bunny is home',save.rabbit.home.length+' of '+bunnies.length+' lost bunnies back in the burrow.');MB.hud();MB.checkGoals();}}
  say('hello','Hippity hop! Tap Hop to jump, and tap again in the air for a double hop.',3800);
};
function bloom(){if(save.rabbit.bloom)return;save.rabbit.bloom=true;persist();
  const cols=[0xff7eb6,0xffe066,0xb98aff,0xff8c5a,0x5ec8ff,0xffffff];
  for(let i=0;i<6;i++){const a=i/6*TAU,x=GX+Math.cos(a)*(GW/2+1.4),z=GZ+Math.sin(a)*(GD/2+1.4);if(dry(x,z)&&MB.plantFlower)MB.plantFlower(x,z,cols[i],'g');}
  MB.card('The garden blooms','Thank you, little gardener','Six new flowers open around the cottage garden for the bees.');A.chime([659,784,988,1319],.12);}
function animBunny(B,dt,t,vy,active){
  B.ears.forEach((q,i)=>{const target=-vy*.06+(active?.15:0)+Math.sin(t*1.7+i*2)*.06;q.v+=((target-q.a)*60-q.v*7)*dt;q.a+=q.v*dt;
    q.e.rotation.x=.15+q.a*.6;q.tip.rotation.x=q.a*1.2+(Math.sin(t*.5+i)>.85?.6:0);q.e.rotation.z=-q.s*(.18+Math.abs(q.a)*.2);});
  B.nose.scale.set(1,1+Math.max(0,Math.sin(t*14))*.25*(Math.sin(t*.9)>0?1:0),1);
  B.tail.scale.setScalar(1+Math.sin(t*6)*.04);
}
rab.anim=function(dt,t){
  const r=rab,b=RB;b.g.position.copy(r.pos);
  const moving=!r.air&&Math.hypot(r.vel.x,r.vel.z)>.5,hop=moving?Math.abs(Math.sin(r.phase*Math.PI))*.35:0;
  b.g.position.y+=hop;b.g.rotation.set(r.air?clamp(r.vy*.04,-.35,.35):moving?Math.cos(r.phase*Math.PI)*.15:0,r.yaw,0);
  animBunny(b,dt,t,r.air?r.vy:moving?Math.cos(r.phase*Math.PI)*3:0,moving||r.air);
  b.b.position.y=moving||r.air?0:Math.sin(t*2)*.01;
  // stretch going up, squash on landing
  b.squash=Math.max(0,b.squash-dt*4);const sq=Math.sin(b.squash*Math.PI)*.22,st=r.air?clamp(r.vy*.025,-.08,.14):0;
  b.b.scale.set(.85*(1+sq*.7-st*.5),.85*(1-sq+st),.85*(1+sq*.4-st*.3));
  const gy=Math.max(H(r.pos.x,r.pos.z),W),sh=clamp(1-(r.pos.y+hop-gy)/5,.3,1);shadow.position.set(r.pos.x,gy+.04,r.pos.z);shadow.scale.setScalar(sh*.9);shadow.material.opacity=.22*sh;
  for(const c of carrots){if(c.amt<1){c.t-=dt;if(c.t<=0){c.amt=1;c.g.scale.setScalar(1);}}}
  // ears follow a little spring so they flop and bounce; the nose twitches
// bunnies: follow along the rabbit's trail, or hop in place waiting
  bunnies.forEach((bn,i)=>{if(bn.home)return;
    if(bn.follow){const k=bunnies.filter(x=>x.follow).indexOf(bn),tr=r.trail;const tgt=tr[Math.max(0,tr.length-1-(k+1)*6)]||r.pos;
      const dx=tgt.x-bn.pos.x,dz=tgt.z-bn.pos.z,d=Math.hypot(dx,dz);if(d>.3){bn.pos.x+=dx/d*Math.min(d,7.5*dt);bn.pos.z+=dz/d*Math.min(d,7.5*dt);bn.g.rotation.y=Math.atan2(-dx,-dz);}
      bn.pos.y=H(bn.pos.x,bn.pos.z)+Math.abs(Math.sin(t*9+i))*(d>.4?.25:0);}
    else{bn.hopT-=dt;const k=bn.hopT<0?Math.sin(Math.min(1,-bn.hopT/.35)*Math.PI):0;bn.pos.y=H(bn.pos.x,bn.pos.z)+k*.3;if(bn.hopT<-.35){bn.hopT=R(1,3);bn.g.rotation.y+=R(-1,1);}}
    animBunny(bn,dt,t+i,0,bn.follow);});
  burrowGlow.visible=bunnies.some(b=>b.follow);burrowGlow.material.opacity=.3+.2*Math.sin(t*3);
};
rab.actions=()=>[{id:'nibble',label:'Nibble',size:64,row:0,color:'#ffe0c4',key:['KeyF']},{id:'hop',label:'Hop',size:92,row:1,key:['Space']}];
rab.keysHint=()=>'W/S run · A/D turn · Space hop (again in the air to double hop) · F nibble · Tab switch';
rab.menu=()=>({av:'rabbit',desc:'Hop fast, tend the garden, bring bunnies home'});
rab.hudHTML=()=>'<div class="row"><span class="ico ico-carrot"></span><span>Carrots <b>'+save.rabbit.carrots+'</b> · Weeds <b>'+save.rabbit.weeds.length+'</b>/'+weeds.length+'</span></div>'
  +'<div class="row"><span class="ico ico-bun"></span><span>Bunnies home <b>'+save.rabbit.home.length+'</b>/'+bunnies.length+'</span></div>'
  +'<div class="row"><span class="ico ico-up"></span><span>Best hop <b>'+save.rabbit.hop.toFixed(1)+'</b> m</span></div>';
rab.weedCount=weeds.length;rab.bunnyCount=bunnies.length;rab._g={GX,GZ,BX,BZ,carrots,weeds,bunnies};
MB.rabbit=rab;
})();
