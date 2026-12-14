/* Meadow — caterpillar → chrysalis → butterfly. Also adds Milkweed Hollow, edible leaves, breezes and wildflower blossoms. */
(function(){
const MB=window.MB;if(!MB.T)return;
const {T,R,pick,mix,clamp,TAU,W,H,L,scene,mesh,Toon,M,save,persist,A,tex,flowerGeo,free}=MB;
save.cat=Object.assign({stage:'cat',leaves:0,eaten:0,climbed:false,breeze:false,eggs:false,best:0,flyAge:0,gen:0},save.cat);
const LIFE=420; // a butterfly lives one full meadow day (7 minutes of play)
if(!Array.isArray(save.pol))save.pol=[];
const HX=L.HX,HZ=L.HZ,tmpC=new T.Color();

/* ---------- reusable sparkle burst ---------- */
const bursts=[];
MB.burst=(p,color,n)=>{for(let i=0;i<(n||14);i++){const s=new T.Sprite(new T.SpriteMaterial({map:tex.glow,color:color||0xfff3a0,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  s.position.copy(p);s.scale.setScalar(.35);scene.add(s);const a=Math.random()*TAU,e=Math.random()*1.2-.2;bursts.push({s,v:new T.Vector3(Math.cos(a)*Math.cos(e),Math.sin(e)+.4,Math.sin(a)*Math.cos(e)).multiplyScalar(R(1,2.2)),t:0});}};
function animBursts(dt){for(let i=bursts.length-1;i>=0;i--){const b=bursts[i];b.t+=dt;b.s.position.addScaledVector(b.v,dt);b.v.multiplyScalar(1-dt*1.5);b.s.material.opacity=1-b.t/1.2;if(b.t>1.2){scene.remove(b.s);b.s.material.dispose();bursts.splice(i,1);}}}

/* ---------- edible leaves (milkweed stalks + leafy plants) ---------- */
const ls=new T.Shape();ls.moveTo(0,0);ls.quadraticCurveTo(.42,.35,0,1);ls.quadraticCurveTo(-.42,.35,0,0);
const leafGeo=new T.ShapeGeometry(ls,6);leafGeo.rotateX(-Math.PI/2);
const food=[],stalks=MB.stalks=[];
for(let i=0;i<400&&stalks.length<8;i++){const a=R(0,TAU),r=Math.sqrt(MB.rnd())*5.5,x=HX+Math.cos(a)*r,z=HZ+Math.sin(a)*r;
  if(H(x,z)<W+.4||stalks.some(s=>Math.hypot(s.x-x,s.z-z)<1.7))continue;const base=H(x,z),h=R(2.2,3.2);stalks.push({x,z,base,h,top:base+h});}
{
  const stG=new T.CylinderGeometry(.045,.065,1,6);stG.translate(0,.5,0);const budG=new T.SphereGeometry(.085,8,6),sm=M(0x6aa84a);
  stalks.forEach(s=>{mesh(stG,sm,s.x,s.base,s.z).scale.y=s.h;
    for(let k=0;k<8;k++){const a=k/8*TAU;mesh(budG,Toon(pick([0xf3a6c8,0xf7bcd6,0xe88fb8])),s.x+Math.cos(a)*.13,s.top+.06+R(0,.12),s.z+Math.sin(a)*.13);}
    [.3,.55,.8].forEach((f,j)=>{for(let side=0;side<2;side++){const a=j*1.3+side*Math.PI+R(-.2,.2);
      food.push({x:s.x+Math.cos(a)*.05,y:s.base+s.h*f,z:s.z+Math.sin(a)*.05,ry:Math.atan2(-Math.cos(a),-Math.sin(a)),rx:.45,s:.5,amt:1,cool:0});}});
  });
  let n=0;for(let i=0;i<3000&&n<28;i++){const inH=n<11,a=R(0,TAU),r=inH?R(1,7.5):R(8,48),x=(inH?HX:0)+Math.cos(a)*r,z=(inH?HZ:0)+Math.sin(a)*r;
    if(H(x,z)<W+.45)continue;if(!inH&&!free(x,z,1))continue;if(food.some(f=>Math.hypot(f.x-x,f.z-z)<1.4))continue;n++;
    const k=3+Math.floor(MB.rnd()*2),h=H(x,z);for(let j=0;j<k;j++)food.push({x,y:h+.04+j*.025,z,ry:j/k*TAU+R(-.3,.3),rx:.22,s:R(.6,.9),amt:1,cool:0});}
}
const leafIM=new T.InstancedMesh(leafGeo,M(0xffffff,{side:T.DoubleSide}),food.length);leafIM.frustumCulled=false;scene.add(leafIM);
const lo=new T.Object3D();lo.rotation.order='YXZ';
function setLeaf(i){const f=food[i];lo.position.set(f.x,f.y,f.z);lo.rotation.set(-f.rx,f.ry,0);lo.scale.setScalar(f.s*(.12+.88*f.amt));lo.updateMatrix();leafIM.setMatrixAt(i,lo.matrix);leafIM.instanceMatrix.needsUpdate=true;}
food.forEach((f,i)=>{setLeaf(i);leafIM.setColorAt(i,tmpC.set(pick([0x6fbf4f,0x7fcd5a,0x5eaa45,0x86d36a])));});leafIM.instanceColor.needsUpdate=true;
const leafMid=(f,out)=>{const l=.5*f.s*(.12+.88*f.amt)*Math.cos(f.rx);return out.set(f.x-Math.sin(f.ry)*l,f.y+.5*f.s*Math.sin(f.rx)*f.amt,f.z-Math.cos(f.ry)*l);};

/* ---------- breezes: rising air the butterfly can ride ---------- */
const breezes=MB.breezes=[[L.MX-7,L.MZ-6],[HX+7,HZ+5],[L.SFX-9,L.SFZ-7],[-4,-22]].map(([x,z])=>({x,z,r:3,base:Math.max(H(x,z),W),top:Math.max(H(x,z),W)+32,sp:[]}));
breezes.forEach(b=>{for(let k=0;k<16;k++){const s=new T.Sprite(new T.SpriteMaterial({map:tex.glow,color:0xe6f6ff,transparent:true,opacity:.5,depthWrite:false}));s.scale.setScalar(.7);scene.add(s);b.sp.push(s);}});
function animBreezes(t){breezes.forEach(b=>b.sp.forEach((s,k)=>{const y=(t*3+k*2)%30,a=t*1.4+k*.8,r=1+y*.05;s.position.set(b.x+Math.cos(a)*r,b.base+y,b.z+Math.sin(a)*r);s.material.opacity=.55*Math.min(1,y/3)*Math.min(1,(30-y)/4);}));}

/* ---------- wildflower blossoms that spread from pollinated flowers ---------- */
const BMAX=480,blHead=new T.InstancedMesh(flowerGeo(5,.08,.17),M(0xffffff,{side:T.DoubleSide}),BMAX),stemG=new T.CylinderGeometry(.02,.025,1,4);stemG.translate(0,.5,0);
const blStem=new T.InstancedMesh(stemG,M(0x5aa845),BMAX);[blHead,blStem].forEach(m=>{m.count=0;m.frustumCulled=false;scene.add(m);});
const bls=[],bo=new T.Object3D(),BC=[0xff9ecf,0xffe066,0xc8a2ff,0xff9478,0xa7d8ff,0xffffff];
function setBl(b){bo.rotation.set(0,b.ry,0);bo.position.set(b.x,b.y,b.z);bo.scale.set(1,b.ht*b.s+.001,1);bo.updateMatrix();blStem.setMatrixAt(b.i,bo.matrix);
  bo.position.y=b.y+b.ht*b.s;bo.scale.setScalar(b.s*.95+.001);bo.updateMatrix();blHead.setMatrixAt(b.i,bo.matrix);blHead.instanceMatrix.needsUpdate=blStem.instanceMatrix.needsUpdate=true;}
function bloom(x,z,seed,instant){
  for(let k=0;k<7&&bls.length<BMAX;k++){const a=seed*2.4+k*.9,r=.7+((seed*7+k*13)%10)/10*1.8,px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r;if(H(px,pz)<W+.2)continue;
    const b={i:bls.length,x:px,z:pz,y:H(px,pz),ht:.3+(k*7%5)*.07,ry:a,s:instant?1:0};bls.push(b);blHead.setColorAt(b.i,tmpC.set(BC[(seed+k)%BC.length]));setBl(b);}
  blHead.count=blStem.count=bls.length;blHead.instanceColor.needsUpdate=true;
}
save.pol.forEach(i=>{const f=MB.nectarFl[i];if(f){f.pol=true;bloom(f.x,f.z,i,true);}});

/* ---------- caterpillar body ---------- */
const CB=new T.Group();scene.add(CB);
const unit=new T.SphereGeometry(1,14,10),dotG=new T.SphereGeometry(1,8,6);
const segs=[],feet=[];
const hairG=new T.ConeGeometry(.07,.55,4);hairG.translate(0,.27,0);const hairM=Toon(0xe4f7b8);
for(let i=0;i<10;i++){const g=new T.Group();CB.add(g);mesh(unit,Toon(i%2?0x8fd46a:0x7cc95a),0,0,0,g);
  mesh(unit,Toon(0xc9eba0),0,-.35,0,g).scale.set(.8,.55,.8); // pale belly
  [-1,1].forEach(s=>{const f=mesh(dotG,Toon(0x4f8a3a),s*.55,-.8,0,g);f.scale.setScalar(.22);feet.push({f,i,s});
    const h=mesh(hairG,hairM,s*.32,.82,0,g);h.rotation.z=-s*.45;});
  if(i%2===0)mesh(dotG,Toon(0xffe066),0,.9,0,g).scale.setScalar(.24);segs.push(g);}
const head=new T.Group();head.rotation.order='YXZ';CB.add(head);
const catEyes=[];let catMouth;
{const hm=mesh(unit,Toon(0x9bdc74),0,0,0,head);hm.scale.setScalar(1.25);
  [-1,1].forEach(s=>{const eg=new T.Group();eg.position.set(s*.45,.35,-1);head.add(eg);catEyes.push(eg);
    mesh(dotG,Toon(0x1f1a17),0,0,0,eg).scale.set(.25,.32,.2);mesh(dotG,Toon(0xffffff),.08,.1,-.12,eg).scale.setScalar(.08);
    mesh(dotG,Toon(0xff9db0),s*.75,0,-.85,head).scale.set(.2,.12,.1);
    const an=new T.Group();an.position.set(s*.4,.9,-.3);an.rotation.set(-.3,0,-s*.35);head.add(an);mesh(new T.CylinderGeometry(.06,.06,1,5),Toon(0x3d5a2a),0,.5,0,an);mesh(dotG,Toon(0xffd23a),0,1.05,0,an).scale.setScalar(.18);});
  const sm=mesh(new T.TorusGeometry(.28,.06,6,12,Math.PI),Toon(0x1f1a17),0,-.25,-1.12,head);sm.rotation.z=Math.PI;head.userData.smile=sm;
  catMouth=mesh(dotG,Toon(0x7a2a3a),0,-.42,-1.08,head);catMouth.scale.set(.22,.02,.08);
  MB.blink(catEyes);}
const cShadow=MB.makeShadow();

/* chrysalis: jade green with a golden band and dots that shimmer; it cracks open, and the empty shell lingers a while */
const chrys=new T.Group();chrys.visible=false;scene.add(chrys);
{const pts=[];for(let i=0;i<=16;i++){const t=i/16;pts.push(new T.Vector2(Math.pow(Math.sin(Math.PI*t),.75)*.18*(1-.3*t)+.001,-t*.6));}
  const cm=new T.MeshToonMaterial({color:0x8fd16a,side:T.DoubleSide,transparent:true,emissive:0x1a3a10});chrys.userData.mat=cm;mesh(new T.LatheGeometry(pts,18),cm,0,0,0,chrys);
  const gold=new T.MeshLambertMaterial({color:0xffd23a,emissive:0xa07000,emissiveIntensity:.5});chrys.userData.gold=gold;
  const band=mesh(new T.TorusGeometry(.142,.011,6,24),gold,0,-.15,0,chrys);band.rotation.x=Math.PI/2;
  for(let k=0;k<7;k++){const a=k/7*TAU;mesh(dotG,gold,Math.cos(a)*.152,-.22,Math.sin(a)*.152,chrys).scale.setScalar(.018);}
  [[.06,-.3],[-.07,-.36],[.03,-.44]].forEach(([x,y])=>mesh(dotG,gold,x,y,.13,chrys).scale.setScalar(.016));
  mesh(new T.CylinderGeometry(.012,.012,.12,4),Toon(0x3d5a2a),0,.06,0,chrys);
  const sheen=new T.Sprite(new T.SpriteMaterial({map:tex.glow,color:0xfff3c4,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));sheen.scale.setScalar(.6);sheen.position.y=-.25;chrys.add(sheen);chrys.userData.sheen=sheen;}
let shellT=0;

/* butterfly */
/* butterfly wings are painted onto canvases: real fore and hind wing shapes, veins, edge spots.
   Each new generation of butterfly gets its own colours. */
const PAL=[
  {f:['#cfeeff','#8fb0ff','#3e3266'],h:['#ffe0f0','#ff94c8','#5a2f5a'],spot:'#ffe58a'},
  {f:['#fff0c4','#ff9a3c','#4a2e12'],h:['#ffe6b0','#ffb347','#4a2e12'],spot:'#ffffff'},
  {f:['#e2fff2','#4fc9ad','#20524a'],h:['#f1ffd8','#9fdd7a','#2f5a2a'],spot:'#fff6b0'},
  {f:['#fffbe0','#ffd23a','#6a4a10'],h:['#fff7d6','#ffe57a','#6a4a10'],spot:'#ffffff'},
  {f:['#ffe8f4','#ff7eb6','#5a2040'],h:['#fff0f8','#ffb3d6','#5a2040'],spot:'#ffffff'}];
function wingTex(kind,pal){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');const col=kind==='f'?pal.f:pal.h;
  g.beginPath();
  if(kind==='f'){g.moveTo(3,88);g.bezierCurveTo(18,40,70,8,122,10);g.quadraticCurveTo(128,52,96,92);g.bezierCurveTo(70,116,26,112,3,88);}
  else{g.moveTo(3,40);g.bezierCurveTo(30,8,96,12,116,50);g.bezierCurveTo(128,86,96,124,58,120);g.bezierCurveTo(24,116,4,80,3,40);}
  g.closePath();const gr=g.createRadialGradient(6,64,4,40,64,120);gr.addColorStop(0,col[0]);gr.addColorStop(.7,col[1]);gr.addColorStop(1,col[2]);g.fillStyle=gr;g.fill();
  g.save();g.clip();g.strokeStyle='rgba(60,40,80,.35)';g.lineWidth=1.6;
  for(let k=0;k<6;k++){const a=(kind==='f'?-.75:-.35)+k*.26;g.beginPath();g.moveTo(3,kind==='f'?86:58);g.quadraticCurveTo(50+Math.cos(a)*20,64+Math.sin(a)*40,3+Math.cos(a)*130,(kind==='f'?86:58)+Math.sin(a)*120);g.stroke();}
  g.lineWidth=12;g.strokeStyle=col[2];g.stroke();
  g.restore();g.lineWidth=4;g.strokeStyle=col[2];g.stroke();
  g.fillStyle='#ffffff';const edge=kind==='f'?[[110,22],[116,40],[112,60],[102,78]]:[[104,56],[108,78],[96,100],[76,112]];edge.forEach(([x,y])=>{g.beginPath();g.arc(x,y,3.6,0,TAU);g.fill();});
  g.fillStyle=pal.spot;g.beginPath();g.arc(kind==='f'?72:60,kind==='f'?46:70,kind==='f'?8:10,0,TAU);g.fill();
  if(kind==='h'){g.fillStyle=col[2];g.beginPath();g.arc(60,70,4,0,TAU);g.fill();}
  const t=new T.CanvasTexture(c);return t;}
const BF=new T.Group();BF.rotation.order='YXZ';BF.visible=false;scene.add(BF);
const bwings=[];
const wingMats={};
function paintWings(){const pal=PAL[(save.cat.gen||0)%PAL.length];['f','h'].forEach(k=>{const m=wingMats[k];if(m.map)m.map.dispose();m.map=wingTex(k,pal);m.needsUpdate=true;});}
{const fore=wingMats.f=new T.MeshLambertMaterial({transparent:true,alphaTest:.4,side:T.DoubleSide});
  const hind=wingMats.h=new T.MeshLambertMaterial({transparent:true,alphaTest:.4,side:T.DoubleSide});paintWings();
  const fg=new T.PlaneGeometry(.86,.7);fg.translate(.43,0,0);fg.rotateX(-Math.PI/2);const hg=new T.PlaneGeometry(.62,.58);hg.translate(.31,0,0);hg.rotateX(-Math.PI/2);
  [-1,1].forEach(s=>{const pv=new T.Group();pv.position.set(s*.04,.03,0);BF.add(pv);
    const f=mesh(fg,fore,0,0,-.14,pv);f.scale.x=s;f.rotation.y=s*.12;const h=mesh(hg,hind,0,-.01,.16,pv);h.scale.x=s;h.rotation.y=-s*.25;bwings.push({pv,s});});
  const bdm=Toon(0x4a3560);[[.0,.06],[.1,.055],[.19,.048],[.27,.038]].forEach(([z,r])=>mesh(new T.SphereGeometry(r,10,8),bdm,0,0,z,BF).scale.set(1,1,1.3));
  mesh(new T.SphereGeometry(.075,10,8),Toon(0x6b5590),0,.02,-.12,BF).scale.set(1,1,1.2);
  const pr=mesh(new T.TorusGeometry(.035,.007,4,14,Math.PI*1.6),Toon(0x2a1f30),0,-.05,-.33,BF);pr.rotation.y=Math.PI/2;
  mesh(new T.SphereGeometry(.075,12,10),Toon(0x4a3560),0,.02,-.27,BF);
  [-1,1].forEach(s=>{mesh(new T.SphereGeometry(.028,8,6),Toon(0xffffff),s*.045,.05,-.32,BF);
    const an=new T.Group();an.position.set(s*.03,.07,-.3);an.rotation.set(-.9,0,-s*.35);BF.add(an);mesh(new T.CylinderGeometry(.008,.008,.32,4),Toon(0x4a3560),0,.16,0,an);mesh(new T.SphereGeometry(.03,6,5),Toon(0xffd23a),0,.33,0,an);});}

/* ---------- the creature ---------- */
const cat={id:'cat',pos:new T.Vector3(HX+3.5,0,HZ+4),yaw:0,mode:'ground',stalk:null,ang:0,climbY:0,
  vel:new T.Vector3(),vy:0,bank:0,flapA:0,flapCD:0,perchCD:0,perch:null,perchT:0,pupaT:0,munchT:0,phase:0,hint:{},
  home:()=>({x:HX,z:HZ})};
cat.yaw=Math.atan2(-(HX-cat.pos.x),-(HZ-cat.pos.z));
Object.defineProperty(cat,'name',{get:()=>save.cat.stage==='fly'?'Butterfly':'Caterpillar'});
const g=()=>Math.min(1,save.cat.leaves/12);
const rad=()=>.1+.07*g();
const nSeg=()=>4+Math.round(g()*5);
const ready=()=>save.cat.leaves>=12;
const trail=[];
function resetTrail(down){trail.length=0;const fx=down?0:-Math.sin(cat.yaw),fz=down?0:-Math.cos(cat.yaw);for(let i=60;i>=0;i--)trail.push(new T.Vector3(cat.pos.x-fx*i*.04,cat.pos.y-(down?i*.04:0),cat.pos.z-fz*i*.04));}
const along=(d,out)=>{let acc=0;for(let i=trail.length-1;i>0;i--){const a=trail[i],b=trail[i-1],l=a.distanceTo(b);if(acc+l>=d)return out.lerpVectors(a,b,l?(d-acc)/l:0);acc+=l;}return out.copy(trail[0]);};
if(save.cat.stage==='fly'){cat.mode='fly';cat.pos.y=H(cat.pos.x,cat.pos.z)+3;}
else{save.cat.stage='cat';cat.pos.y=H(cat.pos.x,cat.pos.z)+rad();}
resetTrail();

cat.cam=()=>{const m=cat.mode;
  if(m==='fly')return{dist:3.4,h:1.2,look:.4,fov:64};
  if(m==='perch')return{dist:3,h:1.5,look:.2,fov:64};
  if(m==='pupa')return{dist:1.7,h:.25,look:-.15,fov:62,orbit:.5,minUp:.2};
  if(m==='climb')return{dist:2.1,h:.1,look:.15,fov:70,minUp:.2};
  return{dist:1.6+g()*.8,h:.6+g()*.3,look:.1,fov:70,minUp:.2};};
cat.actions=()=>save.cat.stage==='fly'?[
  {id:'eggs',label:'Lay eggs',size:66,row:0,color:'#ffe1ea',key:['KeyE'],show:()=>cat.mode==='perch'&&cat.perch&&cat.perch.kind==='milk'},
  {id:'flap',label:'Flap',size:92,row:1,hold:true,key:['Space']}]
  :cat.mode==='pupa'?[]:[
  {id:'chrys',label:'Chrysalis',size:74,row:0,color:'#e9d8ff',key:['KeyC'],show:()=>ready()&&cat.mode==='climb'},
  {id:'munch',label:'Munch',size:92,row:1,hold:true,key:['Space']}];
cat.keysHint=()=>save.cat.stage==='fly'?'W/S speed · A/D steer · Space flap · E lay eggs on milkweed · Tab switch':'W/S crawl · A/D turn · hold Space munch · C chrysalis · Tab switch';
cat.menu=()=>save.cat.stage==='fly'?{av:'fly',desc:'Glide on breezes and pollinate flowers'}:{av:'cat',desc:'Munch leaves, climb milkweed, become a butterfly'};
cat.hudHTML=()=>{const c=save.cat;
  if(c.stage==='fly')return '<div class="row"><span class="ico ico-sun"></span><div class="bar life"><i id="lifebar"></i></div></div><div class="row"><span class="ico ico-fl"></span><span>Pollinated <b>'+save.pol.length+'</b></span></div><div class="row"><span class="ico ico-up"></span><span>Highest glide <b>'+Math.round(c.best)+'</b> m</span></div>';
  return '<div class="row"><span class="ico ico-leaf"></span><span>Leaves <b>'+Math.min(c.leaves,12)+'</b>/12</span></div><div class="row"><div class="bar grow"><i style="width:'+Math.round(g()*100)+'%"></i></div></div><div class="row"><span>'+(ready()?'Ready for a chrysalis!':'Growing…')+'</span></div>';};

const tv=new T.Vector3(),mid=new T.Vector3();
function say(k,msg,ms){if(!cat.hint[k]){cat.hint[k]=1;MB.toast(msg,ms||3200);}}

function nearStalk(p,r){for(const s of stalks)if(Math.hypot(p.x-s.x,p.z-s.z)<r)return s;return null;}
function headPos(out){const r=rad();return out.set(cat.pos.x-Math.sin(cat.yaw)*r*1.1,cat.pos.y,cat.pos.z-Math.cos(cat.yaw)*r*1.1);}
function munch(dt){
  const hp=headPos(tv);let best=-1,bd=1e9;
  for(let i=0;i<food.length;i++){const f=food[i];if(f.amt<=.02)continue;const d=leafMid(f,mid).distanceTo(hp);if(d<.3+.45*f.s&&d<bd){bd=d;best=i;}}
  if(best<0){say('noleaf','Find a big leaf to munch. Leafy plants grow all over the hollow.');return false;}
  const f=food[best];f.amt=Math.max(0,f.amt-dt*.5);f.cool=3;setLeaf(best);
  cat.munchT-=dt;if(cat.munchT<=0){cat.munchT=.16;A.noise(.05,.12,2400);}
  if(f.amt<=.02){f.amt=0;setLeaf(best);const c=save.cat;c.leaves++;c.eaten++;persist();MB.hud();A.chime([784,988],.08);
    if(c.leaves===1)MB.toast('Crunchy! Every leaf helps you grow.',2600);
    if(c.leaves===12)MB.card('Fully grown','Time to transform','Climb a milkweed stalk and press Chrysalis.');
    MB.checkGoals();}
  return true;
}
function climbTo(s){cat.mode='climb';cat.stalk=s;cat.ang=Math.atan2(cat.pos.z-s.z,cat.pos.x-s.x);cat.climbY=cat.pos.y;}

cat.update=function(dt,I,active){
  const c=cat,st=save.cat.stage;
  if(c.mode==='pupa'){c.pupaT+=dt;if(c.pupaT>7.5)emerge();return;}
  if(st==='fly'){const a=save.cat.flyAge=(save.cat.flyAge||0)+dt*(MB.tod.fast?40:1);c.ageT=(c.ageT||0)+dt;if(c.ageT>5){c.ageT=0;persist();}
    if(!c.warned&&a>LIFE*.8){c.warned=true;if(active)MB.toast('Your butterfly\u2019s day is nearly over. Find a milkweed to lay eggs!',3800);}
    if(a>=LIFE){endDay(active);return;}}
  if(!active)return;
  if(st==='cat')updateCat(dt,I);else updateFly(dt,I);
};
function updateCat(dt,I){
  const c=cat,p=c.pos,r=rad(),sp=.8+.9*g();
  const munching=I.held.munch&&munch(dt);
  if(I.tap.chrys&&ready()&&c.mode==='climb'){startPupa();return;}
  if(c.mode==='ground'){
    c.yaw-=I.turn*2.2*dt;
    if(Math.abs(I.thr)>.1&&!munching){const fx=-Math.sin(c.yaw),fz=-Math.cos(c.yaw),nx=p.x+fx*I.thr*sp*dt,nz=p.z+fz*I.thr*sp*dt;
      if(H(nx,nz)<W+.05)say('swim','Caterpillars can’t swim! Find another way around.',2400);
      else{p.x=nx;p.z=nz;c.phase+=Math.abs(I.thr)*sp*dt*14;}
      const s=I.thr>0&&nearStalk(p,.14+r);if(s)climbTo(s);}
    p.y=H(p.x,p.z)+r;MB.keepIn(p);MB.collide(p,r);
    if(ready()&&!c.hint.climbHint){say('climbHint','Fully grown! Crawl into a milkweed stalk to climb it.');}
  }else{
    const s=c.stalk;c.ang+=I.turn*1.8*dt;
    if(!munching){c.climbY+=I.thr*sp*.8*dt;if(Math.abs(I.thr)>.1)c.phase+=Math.abs(I.thr)*sp*dt*14;}
    c.climbY=clamp(c.climbY,s.base+r,s.top+r*.3);
    if(c.climbY>=s.top&&!save.cat.climbed){save.cat.climbed=true;persist();MB.toast('What a view from up here!',2400);MB.checkGoals();}
    p.set(s.x+Math.cos(c.ang)*(.06+r),c.climbY,s.z+Math.sin(c.ang)*(.06+r));
    c.yaw=Math.atan2(Math.cos(c.ang),Math.sin(c.ang));
    if(c.climbY<=s.base+r+.001&&I.thr<-.1){c.mode='ground';p.x+=Math.cos(c.ang)*.25;p.z+=Math.sin(c.ang)*.25;c.yaw+=Math.PI;}
  }
  const l=trail[trail.length-1];if(l.distanceToSquared(p)>.0003){trail.push(p.clone());if(trail.length>320)trail.shift();}
}
function startPupa(){const c=cat;c.mode='pupa';c.pupaT=0;const s=c.stalk;
  chrys.position.set(s.x+Math.cos(c.ang)*.12,Math.min(c.climbY+.25,s.top),s.z+Math.sin(c.ang)*.12);chrys.visible=true;chrys.scale.setScalar(.01);
  A.chime([392,523,659],.1);MB.toast('Wrapping up snug… something wonderful is coming.',4000);}
function emerge(){const c=cat;shellT=10;save.cat.gen=(save.cat.gen||0)+1;paintWings();save.cat.stage='fly';save.cat.leaves=0;save.cat.flyAge=0;c.warned=false;persist();
  c.mode='fly';c.pos.copy(chrys.position);c.pos.y-=.2;c.vy=2.2;c.vel.set(0,0,0);c.perchCD=1;c.yaw+=Math.PI;
  MB.burst(c.pos,0xffe9a8,22);A.chime([523,659,784,1047,1319],.13);
  MB.card('A butterfly!','You have wings now','Tap Flap to fly, glide on sparkly breezes, and land on flowers to pollinate them.');
  MB.checkGoals();MB.hud();MB.refreshPad();}
function updateFly(dt,I){
  const c=cat,p=c.pos;
  if(c.mode==='perch'){
    const pp=c.perch;tv.set(pp.x,pp.y,pp.z);p.lerp(tv,1-Math.exp(-6*dt));c.yaw-=I.turn*1.5*dt;c.perchT+=dt;
    if(pp.kind==='flower'&&!pp.f.pol&&c.perchT>.8)pollinate(pp);
    if(I.tap.eggs&&pp.kind==='milk'){layEggs(pp.s);return;}
    if(I.thr>.25||I.tap.flap){c.mode='fly';c.vy=2.6;c.perchCD=1.2;c.flapA=1;A.sweep(500,700,.12,'sine',.05);}
    return;
  }
  c.yaw-=I.turn*1.8*dt;c.bank=mix(c.bank,I.turn*.6,1-Math.exp(-4*dt));
  const spd=3.2+Math.max(0,I.thr)*2.3-(I.thr<0?1.6*-I.thr:0),fx=-Math.sin(c.yaw),fz=-Math.cos(c.yaw),k=1-Math.exp(-2*dt);
  c.vel.x=mix(c.vel.x,fx*spd,k);c.vel.z=mix(c.vel.z,fz*spd,k);
  c.flapCD-=dt;c.perchCD-=dt;
  if((I.tap.flap||(I.held.flap&&c.flapCD<=0))){c.vy=Math.min(c.vy+3.4,5);c.flapCD=.38;c.flapA=1;A.sweep(380,620,.1,'sine',.04);}
  c.vy=mix(c.vy,-.9,1-Math.exp(-1.2*dt));
  let lift=false;for(const b of breezes)if(Math.hypot(p.x-b.x,p.z-b.z)<b.r&&p.y<b.top){c.vy=mix(c.vy,3.8,1-Math.exp(-2.5*dt));lift=true;}
  if(lift)say('breeze','Wheee! Breezes lift you high into the sky.',2600);
  p.x+=c.vel.x*dt;p.z+=c.vel.z*dt;p.y+=c.vy*dt;
  const gr=Math.max(H(p.x,p.z),W),gy=gr+.35;if(p.y<gy){p.y=gy;if(c.vy<0)c.vy=0;}
  if(p.y>58){p.y=58;c.vy=Math.min(c.vy,0);}
  MB.keepIn(p);MB.collide(p,.3);
  const alt=p.y-gr;if(alt>save.cat.best+.5){save.cat.best=alt;if(Math.round(alt)%5===0)MB.hud();if(alt>=25&&!save.cat.breeze){save.cat.breeze=true;persist();MB.hud();MB.checkGoals();}}
  // land on flowers or milkweed tops when drifting down onto them
  if(c.perchCD<=0&&c.vy<.5){
    for(let i=0;i<MB.nectarFl.length;i++){const f=MB.nectarFl[i];if(Math.hypot(p.x-f.x,p.y-(f.y+.12),p.z-f.z)<.9){perchOn({kind:'flower',f,i,x:f.x,y:f.y+.15,z:f.z});break;}}
    if(c.mode!=='perch')for(const s of stalks)if(Math.hypot(p.x-s.x,p.y-(s.top+.25),p.z-s.z)<.9){perchOn({kind:'milk',s,x:s.x,y:s.top+.25,z:s.z});break;}
  }
}
function perchOn(pp){cat.mode='perch';cat.perch=pp;cat.perchT=0;cat.vy=0;A.sweep(700,500,.1,'sine',.04);
  if(pp.kind==='milk')say('eggsHint','A milkweed! Tap Lay eggs to start a new caterpillar.',3200);
  else if(pp.f.pol)say('done','This flower is already pollinated. Try another!',2200);}
function pollinate(pp){const f=pp.f;f.pol=true;save.pol.push(pp.i);persist();bloom(f.x,f.z,pp.i,false);f.ready=true;f.sp.visible=true;
  MB.burst(new T.Vector3(f.x,f.y+.3,f.z),0xffc6e8,10);A.chime([988,1319,1568],.09);
  MB.toast(save.pol.length===1?'Pollinated! Wildflowers spring up, and bees get double nectar here.':'Pollinated! ('+save.pol.length+')',2600);MB.hud();MB.checkGoals();}
function endDay(active){
  // after a full day the butterfly lays eggs on the nearest milkweed and rests; a new caterpillar hatches
  let s=stalks[0],bd=1e9;for(const k of stalks){const d=Math.hypot(k.x-cat.pos.x,k.z-cat.pos.z);if(d<bd){bd=d;s=k;}}
  hatch(s);
  if(active)MB.card('A full day of wings','The butterfly rests','It laid eggs on the milkweed. A tiny caterpillar hatches. Munch and grow!');
  else MB.toast('Your butterfly\u2019s day ended. A new caterpillar hatched in Milkweed Hollow.',3600);
}
function hatch(s){const c=cat;save.cat.stage='cat';save.cat.leaves=0;save.cat.flyAge=0;c.warned=false;persist();
  MB.burst(new T.Vector3(s.x,s.top,s.z),0xffffff,12);A.chime([659,523,784],.1);
  c.stalk=s;c.ang=Math.random()*TAU;c.climbY=s.top;c.mode='climb';c.perch=null;c.pos.set(s.x+Math.cos(c.ang)*.16,s.top,s.z+Math.sin(c.ang)*.16);resetTrail(true);
  MB.checkGoals();MB.hud();MB.refreshPad();}
function layEggs(s){const c=cat;save.cat.eggs=true;save.cat.stage='cat';save.cat.leaves=0;save.cat.flyAge=0;c.warned=false;persist();
  MB.burst(new T.Vector3(s.x,s.top,s.z),0xffffff,12);A.chime([659,523,784],.1);
  c.stalk=s;c.ang=Math.random()*TAU;c.climbY=s.top;c.mode='climb';c.pos.set(s.x+Math.cos(c.ang)*.16,s.top,s.z+Math.sin(c.ang)*.16);resetTrail(true);
  MB.card('New caterpillar!','The circle begins again','A tiny caterpillar hatches on the milkweed. Munch and grow!');MB.checkGoals();MB.hud();MB.refreshPad();}

cat.anim=function(dt,t){
  const c=cat,st=save.cat.stage,isCat=st==='cat'&&c.mode!=='pupa';
  CB.visible=isCat;BF.visible=st==='fly';
  if(isCat){const r=rad(),n=nSeg(),sp=r*1.45;
    const lift=c.mode==='ground'?Math.max(H(c.pos.x,c.pos.z),0):0;
    head.position.copy(c.pos);head.scale.setScalar(r);head.rotation.set(c.mode==='climb'?.9:0,c.yaw,0);
    const ch=c.munchT>0&&c.munchT<.16?1+Math.sin(t*40)*.08:1;head.scale.multiplyScalar(ch);
    segs.forEach((s,i)=>{s.visible=i<n;if(i>=n)return;along((i+1)*sp,s.position);
      const hump=Math.max(0,Math.sin(c.phase-i*.9))*r*.55;s.position.y+=c.mode==='climb'?0:hump;s.scale.setScalar(r*(1-i/n*.25));s.lookAt(i?segs[i-1].position:head.position);});
    feet.forEach(ft=>{const w=Math.sin(c.phase*1.3-ft.i*.9+(ft.s>0?0:1.4));ft.f.position.z=w*.22;ft.f.position.y=-.8+Math.max(0,w)*.12;});
    catMouth.scale.y=c.munchT>0&&c.munchT<.16?.06+.06*Math.abs(Math.sin(t*22)):.02;
    const gy=Math.max(H(c.pos.x,c.pos.z),W);cShadow.visible=c.mode==='ground';cShadow.position.set(c.pos.x,gy+.02,c.pos.z);cShadow.scale.setScalar(r*3);cShadow.material.opacity=.2;
  }else cShadow.visible=st==='fly';
  const cu=chrys.userData;
  if(c.mode==='pupa'){const k=c.pupaT;chrys.visible=true;cu.mat.opacity=1;
    const crack=clamp((k-6.4)/1.1,0,1);chrys.scale.set(Math.min(1,k/.8)*(1+.03*Math.sin(t*6)+crack*.18),Math.min(1,k/.8)*(1+.03*Math.sin(t*6)),Math.min(1,k/.8)*(1+.03*Math.sin(t*6)+crack*.18));
    chrys.rotation.z=Math.sin(t*(k>5?9:2))*(k>5?.18:.05)+(crack?Math.sin(t*40)*.05*crack:0);
    cu.mat.color.setHex(0x8fd16a).lerp(tmpC.setHex(0xffc98a),clamp((k-2)/5,0,1));
    cu.gold.emissiveIntensity=.5+.5*Math.sin(t*3);cu.sheen.material.opacity=.15+.25*(.5+.5*Math.sin(t*2.2))+crack*.6;cu.sheen.position.y=-.3+Math.sin(t*1.3)*.15;}
  else if(shellT>0){shellT-=dt;chrys.visible=true;cu.mat.color.setHex(0xe8e0c8);cu.mat.opacity=Math.min(.55,shellT/3*.55);cu.sheen.material.opacity=0;chrys.scale.set(1.15,1,1.15);if(shellT<=0)chrys.visible=false;}
  if(st==='fly'){BF.position.copy(c.pos);BF.rotation.set(c.mode==='perch'?0:clamp(-c.vy*.06,-.4,.4)*-1,c.yaw,-c.bank);
    c.flapA=Math.max(0,c.flapA-dt*2.5);
    const a=c.mode==='perch'?.25+(.5+.5*Math.sin(t*1.6))*.9:.3+Math.sin(t*(10+c.flapA*14))*(.35+c.flapA*.55);
    bwings.forEach(w=>w.pv.rotation.z=w.s*a);BF.position.y+=c.mode==='perch'?0:Math.sin(t*3)*.05;
    const gy=Math.max(H(c.pos.x,c.pos.z),W),sh=clamp(1-(c.pos.y-gy)/10,.2,1);cShadow.position.set(c.pos.x,gy+.05,c.pos.z);cShadow.scale.setScalar(sh);cShadow.material.opacity=.2*sh;}
  // leaves regrow slowly
  for(let i=0;i<food.length;i++){const f=food[i];if(f.amt>=1)continue;if(f.cool>0){f.cool-=dt;continue;}f.amt=Math.min(1,f.amt+dt*(1+3*(MB.weather?MB.weather.rain:0))/50);setLeaf(i);}
  for(const b of bls)if(b.s<1){b.s=Math.min(1,b.s+dt*1.2);setBl(b);}
  animBreezes(t);animBursts(dt);
};
cat.hudTick=()=>{const e=document.getElementById('lifebar');if(!e)return;const w=Math.max(0,Math.round((1-save.cat.flyAge/LIFE)*100));if(e._w!==w){e._w=w;e.style.width=w+'%';}};
MB.cat=cat;
})();
