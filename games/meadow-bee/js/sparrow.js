/* Meadow — the sparrow: fast swooping flight over the whole valley, carries twigs, moss and seeds,
   builds a nest on top of the old oak, and plants new flowers that the bees can visit. */
(function(){
const MB=window.MB;if(!MB.T)return;
const {T,R,pick,mix,clamp,TAU,W,H,L,scene,mesh,Toon,M,save,persist,A,tex,flowerGeo,free}=MB;
save.bird=Object.assign({twigs:0,moss:0,nest:false,planted:[],high:0,dive:0,brood:'none',eggAge:0,chicks:[],fed:0,fledged:0,rest:0},save.bird);
if(save.bird.nest&&save.bird.brood==='none'&&!save.bird.fledged)save.bird.brood='eggs';
if(!Array.isArray(save.bird.chicks))save.bird.chicks=[];
if(!Array.isArray(save.bird.planted))save.bird.planted=[];
const NEED_T=5,NEED_M=3;
let beakT=0;const chirp=(d)=>{beakT=.35;A.sweep(2600,3400,.07,'sine',.05,d||0);A.sweep(2900,3600,.06,'sine',.045,(d||0)+.1);};

/* ---------- planted flowers join the meadow's nectar flowers ---------- */
const fG=flowerGeo(6,.14,.26),stG=new T.CylinderGeometry(.025,.03,1,5);stG.translate(0,.5,0);const cG=new T.SphereGeometry(.09,8,6);cG.scale(1,.6,1);
const growing=[];
function plant(x,z,c,instant){
  const h=H(x,z),ht=1.2,g=new T.Group();g.position.set(x,h,z);scene.add(g);
  mesh(stG,M(0x4e9c3c),0,0,0,g).scale.set(1.8,ht,1.8);const hd=mesh(fG,M(c,{side:T.DoubleSide}),0,ht,0,g);hd.scale.setScalar(1.25);mesh(cG,M(0xffcf2e),0,ht+.03,0,g).scale.setScalar(1.6);
  const sp=new T.Sprite(new T.SpriteMaterial({map:tex.glow,color:0xfff3a0,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));sp.position.set(x,h+ht+.5,z);sp.scale.setScalar(1.1);scene.add(sp);
  const f={x,z,y:h+ht+.3,sp,ready:true,t:0,ph:R(0,TAU),claim:null,planted:true};MB.nectarFl.push(f);
  g.scale.setScalar(instant?1:.01);if(!instant)growing.push({g,t:0});
  if(MB.updateLitFlowers)MB.updateLitFlowers();return f;
}
save.bird.planted.forEach(p=>plant(p[0],p[1],p[2],true));
// other creatures can plant flowers too; stored in the same list so flower order stays stable across visits
MB.plantFlower=(x,z,c,tag)=>{save.bird.planted.push([Math.round(x*10)/10,Math.round(z*10)/10,c,tag||'o']);persist();return plant(x,z,c,false);};

/* ---------- things to carry ---------- */
const twigG=new T.CylinderGeometry(.04,.05,.8,5);twigG.rotateZ(Math.PI/2);
const mossG=new T.IcosahedronGeometry(.28,0);mossG.scale(1,.45,1);
const seedG=new T.SphereGeometry(.2,10,8);seedG.scale(1,.8,1);
const mats={twig:M(0x8a5a3b),moss:M(0x6fbf4f),seed:Toon(0xd9b778),worm:Toon(0xff9db0)};
const wormG=new T.SphereGeometry(.07,8,6);
const beamTex=(()=>{const c=document.createElement('canvas');c.width=16;c.height=128;const g=c.getContext('2d');const gr=g.createLinearGradient(0,0,0,128);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.6,'rgba(255,255,255,.5)');gr.addColorStop(1,'rgba(255,255,255,1)');g.fillStyle=gr;g.fillRect(4,0,8,128);g.fillStyle='rgba(255,255,255,.25)';g.fillRect(0,40,16,88);return new T.CanvasTexture(c);})();
const BEAM={twig:0xffb066,moss:0x9cff7a,seed:0xffe27a,worm:0xff9fc8};
function itemMesh(kind){const g=new T.Group();
  if(kind==='twig'){mesh(twigG,mats.twig,0,0,0,g);const b=mesh(twigG,mats.twig,.15,.05,.1,g);b.scale.setScalar(.55);b.rotation.y=.7;}
  else if(kind==='moss'){mesh(mossG,mats.moss,0,0,0,g);mesh(mossG,M(0x82cf60),.12,.06,.05,g).scale.setScalar(.6);}
  else if(kind==='worm'){const parts=[];for(let k=0;k<6;k++)parts.push(mesh(wormG,mats.worm,0,0,k*.1-.25,g));g.userData.parts=parts;}
  else{mesh(seedG,mats.seed,0,0,0,g);mesh(new T.CylinderGeometry(.05,.08,.08,6),Toon(0xb98a4f),0,.17,0,g);}
  return g;}
const items=[];
function addItem(kind,x,z,fixed){const g=itemMesh(kind);const y=H(x,z)+.15;g.position.set(x,y,z);g.rotation.y=R(0,TAU);scene.add(g);
  const sp=new T.Sprite(new T.SpriteMaterial({map:tex.glow,color:kind==='seed'?0xffe7a8:0xfff6d8,transparent:true,opacity:.6,depthWrite:false,blending:T.AdditiveBlending}));sp.position.set(x,y+.35,z);sp.scale.setScalar(1.2);scene.add(sp);
  // a tall soft beam so the sparrow can spot it from the sky
  const bm2=new T.Sprite(new T.SpriteMaterial({map:beamTex,color:BEAM[kind],transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));bm2.center.set(.5,0);bm2.position.set(x,y,z);bm2.scale.set(1.1,9,1);scene.add(bm2);
  const it={kind,x,y,z,g,sp,beam:bm2,on:true,t:0,fixed:!!fixed};items.push(it);return it;}
function needed(kind){const b=save.bird;if(kind==='twig')return !b.nest&&b.twigs<NEED_T;if(kind==='moss')return !b.nest&&b.moss<NEED_M;if(kind==='worm')return b.brood==='chicks';return true;}
// worms wriggle up out of the grass; more appear in the rain and beside molehills
function wormSpot(){const hills=(save.mole&&save.mole.hills)||[];
  if(hills.length&&Math.random()<.35){const h=hills[Math.floor(Math.random()*hills.length)];return[h[0]+R(-1.5,1.5),h[1]+R(-1.5,1.5)];}
  for(let k=0;k<30;k++){const a=Math.random()*TAU,r=8+Math.random()*40,x=Math.cos(a)*r,z=Math.sin(a)*r;if(H(x,z)>W+.4&&!MB.nearStreamAt(x,z))return[x,z];}return[0,20];}
{const trees=MB.trees.filter(t=>Math.hypot(t.x,t.z)<60);
  for(let i=0;i<14&&trees.length;i++){const t=trees[Math.floor(MB.rnd()*trees.length)],a=R(0,TAU),x=t.x+Math.cos(a)*R(1.6,2.6),z=t.z+Math.sin(a)*R(1.6,2.6);if(H(x,z)>W+.3)addItem('twig',x,z);}
  const mossSpots=[[L.AX+3,L.AZ+3],[L.AX-4,L.AZ+1],[L.FX+6,L.FZ-3],[L.CX-5,L.CZ+5],[L.HX+5,L.HZ-4],[-30,0],[22,-14],[-8,26],[30,10]];
  mossSpots.forEach(([x,z])=>{if(H(x,z)>W+.3)addItem('moss',x,z);});
  [[L.SFX-4,L.SFZ-9],[L.SFX+6,L.SFZ-7],[L.SFX-9,L.SFZ+1]].forEach(([x,z])=>{if(H(x,z)>W+.3)addItem('seed',x,z,true);});
  for(let i=0;i<10;i++){const[x,z]=wormSpot();addItem('worm',x,z);}}

/* ---------- the nest on top of the old oak ---------- */
const nestPos=new T.Vector3(L.OX+1,H(L.OX,L.OZ)-.2+15.5,L.OZ-1.4);
const nest=new T.Group();nest.position.copy(nestPos);scene.add(nest);
const nestTwigs=[],nestMoss=[],eggs=[];
for(let i=0;i<16;i++){const a=i/16*TAU,m=mesh(twigG,mats.twig,Math.cos(a)*.6,.1+(i%2)*.1,Math.sin(a)*.6,nest);m.rotation.y=-a+Math.PI/2+R(-.3,.3);m.rotation.z=R(-.2,.2);nestTwigs.push(m);}
{const d=mesh(new T.CylinderGeometry(.55,.4,.12,12),M(0x7fcf5c),0,.08,0,nest);nestMoss.push(d);}
[0x9fd8ff,0xbfe6ff,0x9fd8ff].forEach((c,i)=>{const e=mesh(new T.SphereGeometry(.13,10,8),Toon(c),Math.cos(i*2.1)*.22,.24,Math.sin(i*2.1)*.22,nest);e.scale.set(1,1.25,1);eggs.push(e);});
const nestGlow=new T.Sprite(new T.SpriteMaterial({map:tex.glow,color:0xfff3c4,transparent:true,opacity:.5,depthWrite:false,blending:T.AdditiveBlending}));nestGlow.position.copy(nestPos).y+=.5;nestGlow.scale.setScalar(3);scene.add(nestGlow);
function drawNest(){const tf=Math.min(1,save.bird.twigs/NEED_T),mf=Math.min(1,save.bird.moss/NEED_M);
  nestTwigs.forEach((m,i)=>m.visible=i<Math.round(tf*nestTwigs.length));nestMoss[0].visible=mf>0;nestMoss[0].scale.set(.4+.6*mf,1,.4+.6*mf);
  nestGlow.visible=!save.bird.nest;}
const chicks=[];
function makeChick(){const g=new T.Group();nest.add(g);const b=new T.Group();g.add(b);
  const fl=Toon(0xc9a27e),cr=Toon(0xf5e6cc),yl=Toon(0xffd23a),blk=Toon(0x1f1a17),wht=Toon(0xffffff);
  mesh(new T.SphereGeometry(.17,12,10),fl,0,.12,0,b);mesh(new T.SphereGeometry(.12,10,8),cr,0,.08,-.08,b).scale.set(1,.9,.8);
  const hd=new T.Group();hd.position.set(0,.3,-.04);b.add(hd);mesh(new T.SphereGeometry(.12,12,10),fl,0,0,0,hd);
  [-1,1].forEach(s=>{mesh(new T.SphereGeometry(.03,8,6),blk,s*.06,.03,-.1,hd);mesh(new T.SphereGeometry(.01,4,4),wht,s*.065,.045,-.125,hd);
    mesh(new T.SphereGeometry(.06,8,6),fl,s*.15,.13,0,b).scale.set(.5,.8,1);});
  const up=new T.ConeGeometry(.045,.09,6);up.rotateX(-Math.PI/2);const ub=mesh(up,yl,0,-.01,-.15,hd);const lb=mesh(up,yl,0,-.03,-.14,hd);lb.scale.set(1,.6,.8);
  mesh(new T.SphereGeometry(.03,6,4),Toon(0xb9906a),0,.13,.02,hd).scale.set(.6,1.4,.6); // little tuft
  return{g,b,hd,lb,fly:null};}
for(let i=0;i<3;i++){const c=makeChick();const a=i*2.1;c.g.position.set(Math.cos(a)*.22,.15,Math.sin(a)*.22);c.g.rotation.y=-a+Math.PI/2;chicks.push(c);}
function drawBrood(){const b=save.bird;eggs.forEach(e=>e.visible=b.nest&&b.brood==='eggs');
  chicks.forEach((c,i)=>{const f=b.chicks[i];c.g.visible=b.brood==='chicks'&&f!=null&&f>=0&&!c.fly;c.g.scale.setScalar(.75+(f>0?f:0)*.12);});}
drawNest();drawBrood();

/* ---------- the sparrow ---------- */
const g=new T.Group();g.rotation.order='YXZ';scene.add(g);
const bm=new T.Group();bm.scale.setScalar(.62);g.add(bm);
const wings=[];let tail,carryAt,hd,lowBeak;
{
  const br=Toon(0xa8774f),dk=Toon(0x6b4630),cr=Toon(0xf5e6cc),blk=Toon(0x1f1a17),wht=Toon(0xffffff),or=Toon(0xffb347);
  mesh(new T.SphereGeometry(.5,18,14),br,0,0,0,bm).scale.set(.85,.8,1.15);
  mesh(new T.SphereGeometry(.4,14,10),cr,0,-.12,-.12,bm).scale.set(.85,.7,1);
  [[-.14,.32,.05],[.14,.32,.1],[0,.36,.22]].forEach(([x,y,z])=>mesh(new T.SphereGeometry(.09,8,6),dk,x,y,z,bm).scale.set(.6,.3,1.6)); // back streaks
  hd=new T.Group();hd.position.set(0,.28,-.5);bm.add(hd);
  mesh(new T.SphereGeometry(.34,16,12),br,0,0,0,hd);
  mesh(new T.SphereGeometry(.2,12,10),Toon(0x8a6040),0,.17,-.06,hd).scale.set(1.2,.5,1.2); // darker cap
  mesh(new T.SphereGeometry(.22,12,10),cr,0,-.08,-.16,hd).scale.set(1,.8,.6);
  const ub=new T.ConeGeometry(.08,.22,8);ub.rotateX(-Math.PI/2);mesh(ub,or,0,-.01,-.36,hd);
  const lbG=new T.ConeGeometry(.065,.16,8);lbG.rotateX(-Math.PI/2);lbG.translate(0,0,-.08);lowBeak=new T.Group();lowBeak.position.set(0,-.05,-.28);hd.add(lowBeak);mesh(lbG,Toon(0xf09a2a),0,0,0,lowBeak);
  const eyes=[];
  [-1,1].forEach(s=>{const eg=new T.Group();eg.position.set(s*.17,.08,-.24);hd.add(eg);eyes.push(eg);mesh(new T.SphereGeometry(.07,10,8),blk,0,0,0,eg);mesh(new T.SphereGeometry(.025,6,6),wht,s*.01+.02,.03,-.06,eg);
    mesh(new T.SphereGeometry(.06,8,6),Toon(0xff9db0),s*.22,-.06,-.24,hd).scale.set(.6,.6,.5);
    // feathered wing: a primary layer with scalloped tips and a lighter covert layer on top
    const pts=[[0,.12],[.25,.2],[.5,.17],[.72,.06],[.8,0],[.72,-.07],[.67,-.03],[.6,-.13],[.53,-.06],[.45,-.16],[.38,-.08],[.28,-.18],[.2,-.1],[.1,-.2],[0,-.16]];
    const sh=new T.Shape();pts.forEach(([x,y],k)=>k?sh.lineTo(x,y):sh.moveTo(x,y));sh.closePath();const wg=new T.ShapeGeometry(sh);wg.rotateX(-Math.PI/2);
    const pv=new T.Group();pv.position.set(s*.32,.12,-.08);bm.add(pv);
    const w1=mesh(wg,new T.MeshToonMaterial({color:0x6b4630,side:T.DoubleSide}),0,0,0,pv);w1.scale.set(s,1,1.15);
    const w2=mesh(wg,new T.MeshToonMaterial({color:0xb08458,side:T.DoubleSide}),0,.02,-.02,pv);w2.scale.set(s*.62,1,.85);
    const bar=mesh(new T.BoxGeometry(.3,.01,.04),Toon(0xf5e6cc),s*.32,.035,.0,pv);
    wings.push({pv,s});
    const leg=new T.Group();leg.position.set(s*.12,-.38,.05);bm.add(leg);mesh(new T.CylinderGeometry(.022,.022,.2,4),or,0,-.1,0,leg);
    [-.4,0,.4].forEach(a=>{const toe=mesh(new T.CylinderGeometry(.015,.015,.12,4),or,Math.sin(a)*.04,-.2,-.05,leg);toe.rotation.set(Math.PI/2,0,a);});});
  MB.blink(eyes);
  // fanned tail of five feathers
  const ts=new T.Shape();ts.moveTo(0,0);[[-.2,.5],[-.14,.56],[-.08,.52],[0,.6],[.08,.52],[.14,.56],[.2,.5]].forEach(([x,y])=>ts.lineTo(x,y));ts.closePath();
  const tg=new T.ShapeGeometry(ts);tg.rotateX(Math.PI/2);
  tail=new T.Group();tail.position.set(0,.06,.45);bm.add(tail);mesh(tg,new T.MeshToonMaterial({color:0x6b4630,side:T.DoubleSide}),0,0,0,tail);
  carryAt=new T.Group();carryAt.position.set(0,-.62,0);bm.add(carryAt);
}
const shadow=MB.makeShadow();
const bird={id:'sparrow',name:'Sparrow',pos:new T.Vector3(L.OX-6,0,L.OZ+10),yaw:0,spd:8,vy:0,bank:0,carry:null,carryMesh:null,flapT:0,hint:{},
  mode:'fly',land:null,perch:null,phase:0,
  cam:()=>bird.mode==='ground'||bird.mode==='perch'?{dist:3.2,h:1.2,look:.4,fov:62}:{dist:5.2+bird.spd*.08,h:1.8,look:.6,fov:66+Math.max(0,bird.spd-12)*.8},
  home:()=>{const b=save.bird;
    if(bird.carry&&bird.carry!=='seed')return{x:nestPos.x,z:nestPos.z};
    let best=null,bd=1e9;const want=k=>(k==='twig'||k==='moss')?needed(k):k==='worm'?needed('worm'):(b.nest&&b.brood!=='chicks'&&k==='seed');
    for(const it of items){if(!it.on||!want(it.kind))continue;const d=Math.hypot(it.x-bird.pos.x,it.z-bird.pos.z);if(d<bd){bd=d;best=it;}}
    return best||{x:nestPos.x,z:nestPos.z};}};
bird.pos.y=H(bird.pos.x,bird.pos.z)+8;bird.yaw=Math.atan2(-(MB.PX-bird.pos.x),-(MB.PZ-bird.pos.z));
function say(k,m,ms){if(!bird.hint[k]){bird.hint[k]=1;MB.toast(m,ms||3200);}}
const tv=new T.Vector3();

function grab(){
  const b=bird,p=b.pos;
  if(b.carry){drop();return;}
  let best=null,bd=3;for(const it of items){if(!it.on)continue;const d=Math.hypot(p.x-it.x,(p.y-it.y)*.7,p.z-it.z);if(d<bd){bd=d;best=it;}}
  if(!best){MB.toast('Swoop low over a twig, moss or seed pile, then tap Grab.',2400);return;}
  b.carry=best.kind;b.carryMesh=itemMesh(best.kind);carryAt.add(b.carryMesh);chirp();
  if(!best.fixed){best.on=false;best.g.visible=best.sp.visible=false;best.t=35;}
  if(best.kind==='worm')best.t=MB.weather&&MB.weather.rain>.5?8:25;
  MB.toast(best.kind==='seed'?'Got seeds! Drop them on open grass to plant a flower.':best.kind==='twig'?'Got a twig! Take it to the nest on the old oak.':best.kind==='worm'?(save.bird.brood==='chicks'?'A wriggly worm! Hurry it to the hungry chicks.':'A worm! Chicks will love these once they hatch.'):'Got some moss! Soft lining for the nest.',2600);MB.hud();
}
function drop(){
  const b=bird,p=b.pos,k=b.carry;carryAt.remove(b.carryMesh);b.carry=null;b.carryMesh=null;MB.hud();
  if(k==='worm'&&p.distanceTo(nestPos)<3.5&&save.bird.brood==='chicks'){feedChick();return;}
  if(k==='worm'){if(H(p.x,p.z)>W+.3){const it=addItem('worm',p.x,p.z);}MB.toast('The worm wriggles away.',1400);return;}
  if(k!=='seed'&&p.distanceTo(nestPos)<3.5&&!save.bird.nest){
    if(k==='twig'&&save.bird.twigs<NEED_T)save.bird.twigs++;else if(k==='moss'&&save.bird.moss<NEED_M)save.bird.moss++;
    else{MB.toast(k==='twig'?'Enough twigs! The nest needs moss now.':'Enough moss! The nest needs twigs now.',2400);return;}
    A.chime([1047,1319],.08);MB.burst(nestPos,0xfff0c0,8);
    if(save.bird.twigs>=NEED_T&&save.bird.moss>=NEED_M){save.bird.nest=true;save.bird.brood='eggs';save.bird.eggAge=0;drawBrood();A.chime([784,988,1175,1568],.12);MB.card('A cozy nest','Built on the old oak','Three little eggs appear. They\u2019ll hatch soon, so start looking for worms!');}
    else MB.toast('Nest: '+save.bird.twigs+'/'+NEED_T+' twigs, '+save.bird.moss+'/'+NEED_M+' moss',2200);
    persist();drawNest();MB.hud();MB.checkGoals();return;}
  if(k==='seed'){
    const x=p.x,z=p.z;
    if(H(x,z)<W+.4){MB.toast('Splash! Seeds need dry ground.',2000);return;}
    if(p.y-H(x,z)>14){MB.toast('Too high! The seeds blew away. Fly lower to plant.',2200);return;}
    const c=pick([0xff7eb6,0xb98aff,0xff8c5a,0x5ec8ff,0xffffff,0xffe066]);save.bird.planted.push([Math.round(x*10)/10,Math.round(z*10)/10,c]);persist();
    plant(x,z,c,false);MB.burst(new T.Vector3(x,H(x,z)+.6,z),0xffe9a8,10);A.chime([659,880,1175],.09);
    MB.toast(bird.sown()===1?'A new flower sprouts! Bees can sip from it.':'Planted! '+bird.sown()+' flowers so far.',2400);MB.hud();MB.checkGoals();return;}
  // dropped somewhere else: it lands back on the ground nearby
  if(H(p.x,p.z)>W+.3)addItem(k,p.x,p.z);MB.toast('Dropped it.',1200);
}

/* ---------- chicks: hatch, get fed, grow, and fly off to new lands ---------- */
function feedChick(){const b=save.bird;let best=-1,bf=99;b.chicks.forEach((f,i)=>{if(f>=0&&f<bf&&!chicks[i].fly){bf=f;best=i;}});
  if(best<0){MB.toast('No hungry beaks right now.',1400);return;}
  b.chicks[best]++;b.fed++;persist();chirp();A.chime([1568,1760],.08);MB.burst(nestPos.clone().setY(nestPos.y+.5),0xffd0e0,6);
  if(b.chicks[best]>=3)fledge(best);else MB.toast('Gulp! '+(3-b.chicks[best])+' more worm'+(b.chicks[best]===2?'':'s')+' and this chick is grown.',2200);
  drawBrood();MB.hud();MB.checkGoals();}
function fledge(i){const c=chicks[i];const a=Math.random()*TAU;
  c.fly={t:0,dir:new T.Vector3(Math.cos(a),0,Math.sin(a)),from:c.g.getWorldPosition(new T.Vector3())};nest.remove(c.g);scene.add(c.g);c.g.position.copy(c.fly.from);
  c.g.scale.setScalar(1.3);save.bird.chicks[i]=-1;save.bird.fledged++;persist();
  MB.card('Off to new lands!','A chick has grown up','It stretches its wings and flies away over the mountains.');A.chime([784,988,1175,1568,1976],.11);
  if(save.bird.chicks.every(f=>f<0)){save.bird.brood='none';save.bird.rest=0;}
  MB.checkGoals();}
function broodTick(dt){const b=save.bird;
  if(b.brood==='eggs'){b.eggAge+=dt;if(b.eggAge>=25){b.brood='chicks';b.chicks=[0,0,0];persist();drawBrood();if(MB.activeId&&MB.activeId()==='sparrow')MB.toast('Peep peep! The eggs hatched. Bring the chicks worms.',3200);MB.hud();}}
  else if(b.brood==='none'&&b.nest&&b.fledged>0){b.rest+=dt;if(b.rest>=120){b.brood='eggs';b.eggAge=0;persist();drawBrood();if(MB.activeId&&MB.activeId()==='sparrow')MB.toast('New eggs in the nest!',2400);}}}

// what would we land on below the bird? a treetop, the nest, or dry ground
function spotBelow(p){
  if(Math.hypot(p.x-nestPos.x,p.z-nestPos.z)<1.3&&p.y>nestPos.y-.6)return{y:nestPos.y+.28,kind:'perch',name:'the nest'};
  for(const t of MB.trees){const top=t.pine?t.h+3.75*t.s:t.h+4.6*t.s;if(Math.hypot(p.x-t.x,p.z-t.z)<1.1*t.s&&p.y>top-.6)return{y:top,kind:'perch',name:'a treetop'};}
  const h=H(p.x,p.z);if(h<W+.2)return null;return{y:h,kind:'ground'};}
bird.lowEnough=()=>{const s=spotBelow(bird.pos);return bird.mode==='fly'&&!!s&&bird.pos.y-s.y<3.5;};
function takeOff(){const b=bird;b.mode='fly';b.perch=null;b.spd=6;b.vy=4.5;b.flapT=1;chirp();}
bird.update=function(dt,I,active){
  const b=bird,p=b.pos;broodTick(dt);
  if(!active){if(b.mode==='fly')p.y=Math.max(p.y,H(p.x,p.z)+.8);return;}
  if(b.mode==='landing'){const L2=b.land;L2.t+=dt;const k=Math.min(1,L2.t/.6),e=1-Math.pow(1-k,2);
    p.x=L2.fx+(L2.tx-L2.fx)*e;p.z=L2.fz+(L2.tz-L2.fz)*e;p.y=L2.fy+(L2.ty-L2.fy)*e;b.spd=mix(b.spd,0,k);b.flapT=1;b.bank=0;b.vy=0;
    if(k>=1){b.mode=L2.kind;b.perch=L2.kind==='perch'?{y:L2.ty}:null;A.sweep(900,700,.06,'sine',.04);MB.refreshPad();}
    return;}
  if(b.mode==='ground'||b.mode==='perch'){
    b.yaw-=I.turn*2.4*dt;b.flapT=Math.max(0,b.flapT-dt);b.bank=0;
    if(I.tap.fly||I.held.up){takeOff();MB.refreshPad();return;}
    if(b.mode==='ground'){if(Math.abs(I.thr)>.1){const fx=-Math.sin(b.yaw),fz=-Math.cos(b.yaw),nx=p.x+fx*2.6*I.thr*dt,nz=p.z+fz*2.6*I.thr*dt;
        if(H(nx,nz)>W+.2){p.x=nx;p.z=nz;}b.phase+=dt*10;}MB.keepIn(p);MB.collide(p,.2);p.y=H(p.x,p.z);}
    if(I.tap.grab)grab();
    say('landed','Landed! Hop around, Grab things up close, and tap Fly to take off.',3200);
    return;}
  if(I.tap.land){const sp=spotBelow(p);
    if(!sp)MB.toast('Nowhere dry to land here.',1600);
    else if(p.y-sp.y>3.5)MB.toast('Fly lower to land.',1400);
    else{const gnd=sp.kind==='ground';b.mode='landing';b.land={t:0,fx:p.x,fy:p.y,fz:p.z,tx:p.x-Math.sin(b.yaw)*(gnd?1.2:0),tz:p.z-Math.cos(b.yaw)*(gnd?1.2:0),ty:sp.y,kind:sp.kind};
      if(gnd)b.land.ty=H(b.land.tx,b.land.tz);MB.refreshPad();if(sp.name)MB.toast('Perched on '+sp.name+'.',1400);}
    return;}
  const up=I.held.up?1:0,dn=I.held.down?1:0;
  b.yaw-=I.turn*(1.9-Math.min(.8,b.spd*.04))*dt;
  b.bank=mix(b.bank,I.turn*.8,1-Math.exp(-4*dt));
  const target=9+I.thr*5;
  b.vy=mix(b.vy,up?5.5:dn?-10:0,1-Math.exp(-2.5*dt));
  b.spd=mix(b.spd,target,1-Math.exp(-.7*dt));
  if(b.vy<-1)b.spd+=-b.vy*.45*dt;if(b.vy>1)b.spd-=b.vy*.12*dt;
  b.spd=clamp(b.spd,3.5,24);
  const fx=-Math.sin(b.yaw),fz=-Math.cos(b.yaw);
  p.x+=fx*b.spd*dt;p.z+=fz*b.spd*dt;p.y+=b.vy*dt;
  const gy=Math.max(H(p.x,p.z),W)+.8;if(p.y<gy){p.y=gy;if(b.vy<0)b.vy=0;}
  if(p.y>72){p.y=72;b.vy=Math.min(0,b.vy);}
  MB.keepIn(p);MB.collide(p,.4);
  if(bird.lowEnough())say('canLand','Low enough to land. Tap Land!',2400);
  b.flapT=up||b.spd<7?1:Math.max(0,b.flapT-dt);
  if(I.tap.grab)grab();
  // records
  if(p.y>save.bird.high+1){save.bird.high=Math.floor(p.y);if(save.bird.high%5===0){persist();MB.hud();}MB.checkGoals();}
  if(b.spd>save.bird.dive+.5&&b.vy<-3){save.bird.dive=Math.floor(b.spd);persist();MB.hud();if(b.spd>=20)MB.checkGoals();}
  say('hello','Tweet! Swoop low over twigs and moss, tap Grab, and fly them to the nest on the old oak.',4200);
  if(b.carry==='seed')say('seedHint','Drop seeds over open grass to plant new flowers.',2600);
};
bird.anim=function(dt,t){
  const b=bird;g.position.copy(b.pos);
  const sitting=b.mode==='ground'||b.mode==='perch';
  g.rotation.set(sitting?.5:clamp(b.vy*.05,-.6,.4),b.yaw,sitting?0:-b.bank);if(sitting)g.position.y+=.14;
  if(sitting&&b.phase>0)g.position.y+=Math.abs(Math.sin(b.phase))*.12;
  const fold=sitting&&b.flapT<=0;
  const flap=b.flapT>0?Math.sin(t*16)*.9:b.vy<-3?-.2:Math.sin(t*2)*.08+.1;
  wings.forEach(w=>{const tz=fold?-w.s*.25:w.s*flap,ty=fold?-w.s*1.3:b.vy<-3?-w.s*.6:0;
    w.pv.rotation.z=mix(w.pv.rotation.z,tz,1-Math.exp(-14*dt));w.pv.rotation.y=mix(w.pv.rotation.y,ty,1-Math.exp(-10*dt));});
  tail.rotation.x=sitting?-.25+Math.sin(t*3)*.08:-.1+Math.sin(t*3)*.05;tail.scale.x=mix(tail.scale.x,sitting?.75:1.3,1-Math.exp(-6*dt));
  hd.rotation.z=sitting?Math.sin(t*.9)*.25*(Math.sin(t*.37)>.3?1:0):0;hd.rotation.x=sitting?-.4+Math.sin(t*1.3)*.1:0;
  beakT=Math.max(0,beakT-dt);lowBeak.rotation.x=beakT>0?Math.sin(beakT/.35*Math.PI)*.5:0;
  bm.position.y=sitting?0:Math.sin(t*2.2)*.05;
  if(b.carryMesh){b.carryMesh.rotation.y+=dt;const pp=b.carryMesh.userData.parts;if(pp)pp.forEach((q,k)=>q.position.x=Math.sin(t*9+k)*.05);}
  const gy=Math.max(H(b.pos.x,b.pos.z),W),sh=clamp(1-(b.pos.y-gy)/20,.15,1);shadow.position.set(b.pos.x,gy+.05,b.pos.z);shadow.scale.setScalar(sh*1.2);shadow.material.opacity=.22*sh;
  const act=MB.activeId&&MB.activeId()==='sparrow';
  for(const it of items){if(!it.on){it.beam.material.opacity=0;it.t-=dt;if(it.t<=0){if(it.kind==='worm'){const[x,z]=wormSpot();it.x=x;it.z=z;it.y=H(x,z)+.08;it.g.position.set(x,it.y,z);it.sp.position.set(x,it.y+.35,z);it.beam.position.set(x,it.y,z);}it.on=true;it.g.visible=it.sp.visible=true;}continue;}
    it.g.position.y=it.y+Math.sin(t*2+it.x)*.04;it.sp.material.opacity=.35+.25*Math.sin(t*3+it.z);
    if(it.kind==='worm'){it.g.userData.parts.forEach((q,k)=>q.position.x=Math.sin(t*5+k*.9+it.x)*.04);it.g.position.y=it.y-.05;}
    const show=act&&needed(it.kind)&&(it.kind!=='seed'||(save.bird.nest&&save.bird.brood!=='chicks'));
    it.beam.material.opacity=mix(it.beam.material.opacity,show?.5+.15*Math.sin(t*2+it.x):0,1-Math.exp(-4*dt));}
  for(let i=growing.length-1;i>=0;i--){const gr=growing[i];gr.t+=dt;const k=Math.min(1,gr.t/1.5);gr.g.scale.setScalar(.01+.99*(1-Math.pow(1-k,3)));if(k>=1)growing.splice(i,1);}
  nestGlow.material.opacity=.3+.2*Math.sin(t*2);
  // chicks: beaks open wide when the sparrow comes close; grown ones fly off over the hills
  const near=b.pos.distanceTo(nestPos)<9;
  chicks.forEach((c,i)=>{if(c.fly){const f=c.fly;f.t+=dt;const k=f.t/7;c.g.position.copy(f.from).addScaledVector(f.dir,f.t*9).add(new T.Vector3(0,f.t*4+Math.sin(f.t*3)*.5,0));
      c.g.rotation.y=Math.atan2(-f.dir.x,-f.dir.z);c.b.children.forEach(m=>{});c.b.position.y=Math.sin(t*20)*.03;if(k>=1){c.g.visible=false;scene.remove(c.g);c.fly=null;}return;}
    if(!c.g.visible)return;c.b.position.y=Math.abs(Math.sin(t*(near?7:2)+i))*(near?.06:.015);c.lb.rotation.x=near?.4+Math.sin(t*14+i*2)*.35:Math.sin(t*1.5+i)*.05;c.hd.rotation.x=near?-.35:0;});
};
const UPI='<svg viewBox="0 0 24 24" width="26" height="26"><path d="M12 5l7 9H5z" fill="#4a2e12"/></svg>',DNI='<svg viewBox="0 0 24 24" width="26" height="26"><path d="M12 19l7-9H5z" fill="#4a2e12"/></svg>';
bird.actions=()=>{const sit=bird.mode==='ground'||bird.mode==='perch',grabA={id:'grab',label:bird.carry?'Drop':'Grab',size:86,row:1,color:bird.carry?'#ffe0b8':'#fff1c9',key:['Space']};
  if(bird.mode==='landing')return[];
  if(sit)return[{id:'fly',label:'Fly',size:70,row:0,color:'#dcefff',key:['KeyR','KeyE']},grabA];
  return[{id:'up',label:UPI,aria:'Climb',size:60,row:0,hold:true,key:['KeyE']},{id:'down',label:DNI,aria:'Dive',size:60,row:0,hold:true,key:['KeyQ','ShiftLeft','ShiftRight']},
    {id:'land',label:'Land',size:66,row:1,color:'#e3f3d6',key:['KeyR'],show:()=>bird.lowEnough()},grabA];};
bird.keysHint=()=>bird.mode==='ground'||bird.mode==='perch'?'W/S hop · A/D turn · Space grab/drop · R or E fly · Tab switch':'W/S speed · A/D turn · E climb · Q dive · R land when low · Space grab/drop · Tab switch';
bird.menu=()=>({av:'sparrow',desc:'Swoop over the valley, build a nest, plant flowers'});
bird.hudHTML=()=>{const c=bird.carry,bn=save.bird;
  const brood=bn.brood==='chicks'?'Chicks fed <b>'+bn.chicks.reduce((a,f)=>a+(f<0?3:f),0)+'</b>/9':bn.brood==='eggs'?'Eggs keeping warm':bn.fledged?'Flown away <b>'+bn.fledged+'</b>':'';
  return '<div class="row"><span class="ico ico-nest"></span><span>'+(bn.nest?(brood||'Nest built'):'Twigs <b>'+bn.twigs+'</b>/'+NEED_T+' \u00b7 Moss <b>'+bn.moss+'</b>/'+NEED_M)+'</span></div>'
    +'<div class="row"><span class="ico ico-fl"></span><span>Planted <b>'+bird.sown()+'</b></span></div>'
    +(c?'<div class="row"><span class="ico ico-up"></span><span>Carrying <b>'+c+'</b></span></div>':'');};
bird.sown=()=>save.bird.planted.filter(p=>!p[3]).length;
bird._items=items;bird._nest=nestPos;
MB.sparrow=bird;
})();
