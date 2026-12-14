/* Meadow — the mole: a whole layer under the meadow. Digs tunnels (saved), senses buried treasure,
   munches worms, pops up molehills, and loosens soil under flowers so they refill faster. */
(function(){
const MB=window.MB;if(!MB.T)return;
const {T,R,pick,mix,clamp,TAU,W,H,L,scene,mesh,Toon,M,save,persist,A,tex}=MB;
save.mole=Object.assign({dug:0,segs:[],treasure:[],worms:0,loose:[],hills:[]},save.mole);
['segs','treasure','loose','hills'].forEach(k=>{if(!Array.isArray(save.mole[k]))save.mole[k]=[];});

/* render layer 1 = underground. The camera switches to it when the mole is below the surface. */
const UL=1;MB.UNDER_LAYER=UL;
const onlyUnder=o=>{o.traverse(c=>c.layers.set(UL));return o;};
const both=o=>{o.traverse(c=>c.layers.enable(UL));return o;};
MB.hemi.layers.enable(UL);MB.sunLight.layers.enable(UL);
const wet=(x,z)=>H(x,z)<W+.35;

/* ---------- tunnels ---------- */
const soilTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.fillStyle='#8a5f40';g.fillRect(0,0,64,64);
  for(let i=0;i<300;i++){g.fillStyle=['#6b4630','#9a6e4a','#5e3d28','#a8805a','#c2a27e'][i%5];const s=1+Math.random()*3;g.fillRect(Math.random()*64,Math.random()*64,s,s);}
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;return t;})();
const TR=.5,SMAX=1600;
const segG=new T.CylinderGeometry(TR,TR,1,10,1,true);segG.translate(0,.5,0);
// walls are seen from the inside only, so at bends the camera can see through to the mole
const wallM=new T.MeshLambertMaterial({map:soilTex,side:T.BackSide,emissive:0x3a2618});
const segIM=new T.InstancedMesh(segG,wallM,SMAX),jointIM=new T.InstancedMesh(new T.SphereGeometry(TR,10,8),new T.MeshLambertMaterial({map:soilTex,side:T.BackSide,emissive:0x3a2618}),SMAX);
// open tubes only: closed joint spheres would wrap the camera and hide everything
[segIM,jointIM].forEach(m=>{m.count=0;m.frustumCulled=false;onlyUnder(m);});scene.add(segIM);
let segN=0;const so=new T.Object3D(),UP=new T.Vector3(0,1,0),dv=new T.Vector3();
const grid=new Map(),gk=(x,y,z)=>Math.floor(x)+','+Math.floor(y)+','+Math.floor(z);
function addNode(v){const k=gk(v.x,v.y,v.z);let a=grid.get(k);if(!a){a=[];grid.set(k,a);}a.push(v);}
function nearNode(p,r){for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(let dz=-1;dz<=1;dz++){const a=grid.get(gk(p.x+dx,p.y+dy,p.z+dz));if(a)for(const v of a)if(v.distanceTo(p)<r)return v;}return null;}
function addSeg(a,b,store){
  const i=segN%SMAX;dv.subVectors(b,a);const len=dv.length();if(len<.01)return;
  so.position.copy(a).addScaledVector(dv.normalize(),-.12);so.quaternion.setFromUnitVectors(UP,dv);so.scale.set(1,len+.24,1);so.updateMatrix();segIM.setMatrixAt(i,so.matrix);
  so.position.copy(b);so.quaternion.identity();so.scale.setScalar(1);so.updateMatrix();jointIM.setMatrixAt(i,so.matrix);
  segN++;segIM.count=jointIM.count=Math.min(segN,SMAX);segIM.instanceMatrix.needsUpdate=jointIM.instanceMatrix.needsUpdate=true;
  addNode(b.clone());
  if(store){const r=v=>Math.round(v*100)/100;save.mole.segs.push([r(a.x),r(a.y),r(a.z),r(b.x),r(b.y),r(b.z)]);if(save.mole.segs.length>SMAX)save.mole.segs.shift();}
}
save.mole.segs.forEach(s=>{const a=new T.Vector3(s[0],s[1],s[2]),b=new T.Vector3(s[3],s[4],s[5]);addNode(a);addSeg(a,b,false);});

/* ---------- roots under trees ---------- */
{const list=[];MB.trees.filter(t=>Math.hypot(t.x,t.z)<70).forEach(t=>{for(let k=0;k<4;k++){const a=k/4*TAU+R(-.4,.4),tilt=R(.5,1.1);
  list.push({x:t.x,y:t.h-.3,z:t.z,ry:a,rx:Math.PI-tilt,sv:[t.s,R(2,3.2)*t.s,t.s],c:pick([0x8a5a3b,0x9b6a45,0x7a4f33])});}});
  const rg=new T.CylinderGeometry(.06,.16,1,6);rg.translate(0,.5,0);
  const lo=new T.Object3D();lo.rotation.order='YXZ';const im=new T.InstancedMesh(rg,M(0xffffff),list.length);im.frustumCulled=false;const c=new T.Color();
  list.forEach((o,i)=>{lo.position.set(o.x,o.y,o.z);lo.rotation.set(o.rx,o.ry,0);lo.scale.set(o.sv[0],o.sv[1],o.sv[2]);lo.updateMatrix();im.setMatrixAt(i,lo.matrix);im.setColorAt(i,c.set(o.c));});
  scene.add(im);onlyUnder(im);}
/* pebbles in the soil, just for texture */
{const n=500,pg=new T.DodecahedronGeometry(.12,0),im=new T.InstancedMesh(pg,M(0xffffff),n);im.frustumCulled=false;const o=new T.Object3D(),c=new T.Color();
  for(let i=0;i<n;i++){const a=R(0,TAU),r=Math.sqrt(MB.rnd())*60,x=Math.cos(a)*r,z=Math.sin(a)*r;o.position.set(x,H(x,z)-R(.8,6),z);o.rotation.set(R(0,3),R(0,3),0);o.scale.setScalar(R(.6,2));o.updateMatrix();im.setMatrixAt(i,o.matrix);im.setColorAt(i,c.set(pick([0xb5a99a,0xc9bba8,0x9d8f80])));}
  scene.add(im);onlyUnder(im);}

/* ---------- buried treasure ---------- */
const TRS=[
  {name:'Acorn stash',x:L.OX+3,z:L.OZ+4,d:2.2,k:'acorn'},{name:'Brass key',x:L.AX+1,z:L.AZ+1,d:2.6,k:'key'},
  {name:'Fairy button',x:L.FX,z:L.FZ,d:1.8,k:'button'},{name:'Glass marble',x:L.SFX,z:L.SFZ,d:2.2,k:'marble'},
  {name:'Old silver spoon',x:L.CX-2,z:L.CZ+7,d:2.6,k:'spoon'},{name:'Fossil shell',x:-34,z:-48,d:4,k:'fossil'},
  {name:'Little bell',x:L.MX-6,z:L.MZ+1,d:3,k:'bell'},{name:'Jar of seeds',x:L.HX+2,z:L.HZ-2,d:2.2,k:'jar'}];
const gold=new T.MeshLambertMaterial({color:0xffd23a,emissive:0x6a4a00});
function trMesh(k){const g=new T.Group();
  if(k==='acorn')for(let i=0;i<3;i++){const a=i*2.1;mesh(new T.SphereGeometry(.13,10,8),Toon(0xb5763c),Math.cos(a)*.15,0,Math.sin(a)*.15,g).scale.set(1,1.25,1);mesh(new T.SphereGeometry(.1,8,6,0,TAU,0,Math.PI/2),Toon(0x6b4423),Math.cos(a)*.15,.1,Math.sin(a)*.15,g);}
  else if(k==='key'){mesh(new T.TorusGeometry(.12,.035,8,16),gold,-.18,0,0,g);mesh(new T.BoxGeometry(.32,.05,.05),gold,.06,0,0,g);mesh(new T.BoxGeometry(.05,.1,.05),gold,.18,-.06,0,g);}
  else if(k==='button'){const b=mesh(new T.CylinderGeometry(.18,.18,.06,16),Toon(0xff9ecf),0,0,0,g);b.rotation.x=1.2;}
  else if(k==='marble')mesh(new T.SphereGeometry(.16,16,12),new T.MeshLambertMaterial({color:0x6fc2ff,emissive:0x16466a,transparent:true,opacity:.85}),0,0,0,g);
  else if(k==='spoon'){mesh(new T.SphereGeometry(.12,10,8),M(0xd8dde6),0,0,-.15,g).scale.set(1,.35,1.4);mesh(new T.CylinderGeometry(.025,.025,.4,6),M(0xd8dde6),0,0,.12,g).rotation.x=Math.PI/2;}
  else if(k==='fossil'){mesh(new T.TorusGeometry(.14,.06,8,18),Toon(0xe8dcc0),0,0,0,g);mesh(new T.TorusGeometry(.06,.04,8,14),Toon(0xd8c9a8),.06,0,.01,g);}
  else if(k==='bell'){mesh(new T.ConeGeometry(.15,.22,12,1,true),gold,0,0,0,g);mesh(new T.SphereGeometry(.04,8,6),gold,0,-.1,0,g);}
  else{mesh(new T.CylinderGeometry(.13,.13,.28,12),new T.MeshLambertMaterial({color:0xcfefff,transparent:true,opacity:.6}),0,0,0,g);mesh(new T.CylinderGeometry(.11,.11,.16,12),Toon(0xd9b778),0,-.04,0,g);mesh(new T.CylinderGeometry(.14,.14,.05,12),Toon(0xe96b5d),0,.16,0,g);}
  return g;}
const treasures=TRS.map((t,i)=>{let x=t.x,z=t.z;for(let k=0;k<20&&wet(x,z);k++){x+=R(-3,3);z+=R(-3,3);}
  const y=H(x,z)-t.d,g=trMesh(t.k);g.position.set(x,y,z);scene.add(g);
  const sp=new T.Sprite(new T.SpriteMaterial({map:tex.glow,color:0xffe9a8,transparent:true,opacity:.7,depthWrite:false,blending:T.AdditiveBlending}));sp.position.set(x,y,z);sp.scale.setScalar(1.6);scene.add(sp);
  onlyUnder(g);onlyUnder(sp);const got=save.mole.treasure.includes(i);g.visible=sp.visible=!got;return{i,name:t.name,x,y,z,g,sp,got};});

/* ---------- worms ---------- */
const worms=[];{const wg=new T.SphereGeometry(.08,8,6),wm=Toon(0xff9db0);
  for(let i=0;i<16;i++){const g=new T.Group();scene.add(g);const parts=[];for(let k=0;k<5;k++)parts.push(mesh(wg,wm,0,0,0,g));
    const w={g,parts,on:true,t:0,ph:R(0,TAU),x:0,y:0,z:0};placeWorm(w);onlyUnder(g);worms.push(w);}}
function placeWorm(w){for(let k=0;k<30;k++){const a=Math.random()*TAU,r=Math.sqrt(Math.random())*50,x=Math.cos(a)*r,z=Math.sin(a)*r;if(!wet(x,z)){w.x=x;w.z=z;w.y=H(x,z)-R(1,2.8);break;}}w.on=true;w.g.visible=true;}

/* ---------- molehills on the surface ---------- */
const hillG=new T.SphereGeometry(.9,12,8,0,TAU,0,Math.PI/2),holeG=new T.CircleGeometry(.32,12);holeG.rotateX(-Math.PI/2);
const hillM=M(0x7a5236),holeM=new T.MeshBasicMaterial({color:0x2a1a10});
function makeHill(x,z){const g=new T.Group();g.position.set(x,H(x,z)-.12,z);scene.add(g);const h=mesh(hillG,hillM,0,0,0,g);h.scale.set(1,.42,1);mesh(holeG,holeM,0,.39,0,g);
  MB.climb.push(h);return g;}
save.mole.hills.forEach(h=>makeHill(h[0],h[1]));

/* loosened flowers refill faster */
save.mole.loose.forEach(i=>{const f=MB.nectarFl[i];if(f)f.loose=true;});

/* ---------- the mole ---------- */
const g=new T.Group();g.rotation.order='YXZ';scene.add(g);
const bm=new T.Group();bm.scale.setScalar(.55);g.add(bm);
const paws=[],whisk=[];let nose;
{
  // velvety fur: soft speckles on a dusky purple-grey
  const c=document.createElement('canvas');c.width=64;c.height=64;const x=c.getContext('2d');x.fillStyle='#6e5a6e';x.fillRect(0,0,64,64);
  for(let i=0;i<400;i++){x.fillStyle=i%3?'rgba(140,120,145,.35)':'rgba(70,55,72,.35)';x.fillRect(Math.random()*64,Math.random()*64,1,2);}
  const fur=new T.MeshToonMaterial({color:0xffffff,map:new T.CanvasTexture(c)}),pink=Toon(0xffb3c1),blk=Toon(0x1f1a17),claw=Toon(0xfff2dc);
  mesh(new T.SphereGeometry(.5,18,14),fur,0,0,.05,bm).scale.set(.9,.78,1.2);
  mesh(new T.SphereGeometry(.42,14,10),Toon(0x8a768a),0,-.14,-.05,bm).scale.set(.85,.5,1.05); // softer belly
  mesh(new T.SphereGeometry(.34,14,10),fur,0,.06,-.5,bm);
  nose=mesh(new T.SphereGeometry(.12,12,10),pink,0,.06,-.86,bm);
  for(let k=0;k<6;k++){const a=k/6*TAU;mesh(new T.SphereGeometry(.035,6,5),pink,Math.cos(a)*.1,.06+Math.sin(a)*.1,-.9,bm);} // a little star-shaped nose
  [-1,1].forEach(s=>{
    const e=mesh(new T.TorusGeometry(.05,.014,6,10,Math.PI),blk,s*.14,.2,-.78,bm);e.rotation.y=s*.3;
    mesh(new T.SphereGeometry(.06,8,6),Toon(0xff9db0),s*.22,.02,-.76,bm).scale.set(.6,.5,.4);
    for(let k=0;k<3;k++){const w=mesh(new T.CylinderGeometry(.006,.006,.34,3),Toon(0xffffff),s*.21,.0+k*.05,-.84,bm);w.rotation.z=Math.PI/2+s*(k-1)*.14;whisk.push({w,s,k});}
    const pv=new T.Group();pv.position.set(s*.38,-.12,-.42);bm.add(pv);
    const p=mesh(new T.SphereGeometry(.22,12,8),pink,s*.08,0,-.05,pv);p.scale.set(1,.35,1.15);
    for(let k=0;k<3;k++){const cg=new T.ConeGeometry(.04,.16,5);cg.rotateX(-Math.PI/2);mesh(cg,claw,s*.08+(k-1)*.09,0,-.3,pv);} // big digging claws
    paws.push({pv,s});
    const hf=mesh(new T.SphereGeometry(.1,8,6),pink,s*.24,-.3,.4,bm);hf.scale.set(.8,.35,1.2); // hind feet
  });
  mesh(new T.SphereGeometry(.06,8,6),pink,0,0,.65,bm);
}
/* a soft shaft of daylight shows above the mole when it's close to the surface */
const sun=new T.Sprite(new T.SpriteMaterial({map:tex.glow,color:0xfff0c0,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));sun.scale.set(2.2,4,1);scene.add(sun);onlyUnder(sun);
both(g);
const mole={id:'mole',name:'Mole',pos:new T.Vector3(-26,0,20),yaw:0,mode:'surface',vy:0,t:0,trail:[],last:null,digT:0,senseT:0,hint:{},dug:0};
mole.pos.y=H(mole.pos.x,mole.pos.z)+.38;mole.yaw=Math.atan2(-(MB.PX-mole.pos.x),-(MB.PZ-mole.pos.z));makeHill(mole.pos.x,mole.pos.z);
mole.home=()=>{let b=null,bd=1e9;for(const t of treasures){if(t.got)continue;const d=Math.hypot(t.x-mole.pos.x,t.z-mole.pos.z);if(d<bd){bd=d;b=t;}}return b||{x:L.OX,z:L.OZ};};
mole.isUnder=()=>mole.mode==='under'||(mole.mode==='sink'&&mole.t>.25)||(mole.mode==='rise'&&mole.t<.35);
function say(k,m,ms){if(!mole.hint[k]){mole.hint[k]=1;MB.toast(m,ms||3200);}}
const tv=new T.Vector3();
function nearestTreasure(){let b=null,bd=1e9;for(const t of treasures){if(t.got)continue;const d=Math.hypot(t.x-mole.pos.x,t.y-mole.pos.y,t.z-mole.pos.z);if(d<bd){bd=d;b=t;}}return [b,bd];}

mole.update=function(dt,I,active){
  const m=mole,p=m.pos;
  if(m.mode==='sink'||m.mode==='rise'){m.t+=dt;const h=H(p.x,p.z),dur=m.mode==='rise'?m.riseDur:.7,k=Math.min(1,m.t/dur);
    p.y=m.mode==='sink'?mix(h+.38,h-1.1,k):mix(m.riseFrom,h+.38,k);
    if(k>=1){if(m.mode==='sink'){m.mode='under';m.last=p.clone();addNode(p.clone());m.trail=[p.clone()];say('under','Down in the dark! Thumps get faster as you near buried treasure.',3800);}else{m.mode='surface';}MB.hud();MB.refreshPad();}
    return;}
  if(!active)return;
  if(m.mode==='surface'){m.yaw-=I.turn*2*dt;p.y=H(p.x,p.z)+.38;
    say('hello','Hi! Tap Dig to burrow down. Moles find their way by feel and sound.',3800);
    if(I.tap.dig){if(wet(p.x,p.z)){MB.toast('Too wet to dig here.',1600);return;}m.mode='sink';m.t=0;A.noise(.5,.18,500);MB.refreshPad();}
    return;}
  // underground
  m.yaw-=I.turn*2*dt;
  const fx=-Math.sin(m.yaw),fz=-Math.cos(m.yaw);tv.set(p.x+fx*.7*Math.sign(I.thr||1),p.y,p.z+fz*.7*Math.sign(I.thr||1));
  const inTunnel=!!nearNode(tv,.4),spd=(inTunnel?4:2.2)*I.thr;
  m.vy=mix(m.vy,((I.held.up?1:0)-(I.held.down?1:0))*3,1-Math.exp(-6*dt));
  let nx=p.x+fx*spd*dt,nz=p.z+fz*spd*dt;
  if(wet(nx,nz)&&!wet(p.x,p.z)){nx=p.x;nz=p.z;say('wet','Too wet under the pond and stream. Dig around them.',2600);}
  const h=H(nx,nz);let ny=clamp(p.y+m.vy*dt,h-7,h-.75);
  const moved=Math.hypot(nx-p.x,ny-p.y,nz-p.z);p.set(nx,ny,nz);
  const r=Math.hypot(p.x,p.z);if(r>100){p.x*=100/r;p.z*=100/r;}
  if(moved>0){
    if(!m.last)m.last=p.clone();
    const dl=p.distanceTo(m.last);
    if(dl>.45){if(!nearNode(p,.3)){addSeg(m.last,p,true);save.mole.dug+=dl;m.dug+=dl;m.digT-=dt;
        if(m.dug>2){m.dug=0;persist();MB.hud();MB.checkGoals();}}
      m.last=p.clone();}
    if(!inTunnel){m.digT-=dt;if(m.digT<=0){m.digT=.28;A.noise(.12,.08,380+Math.random()*200);MB.puff(tv.set(p.x+fx*.45,p.y,p.z+fz*.45),0x9a7552,4,.25);}}
    const lt=m.trail[m.trail.length-1];if(!lt||lt.distanceTo(p)>.12){m.trail.push(p.clone());if(m.trail.length>120)m.trail.shift();}
  }
  // worms
  for(const w of worms){if(!w.on)continue;if(w.g.position.distanceTo(p)<1){w.on=false;w.g.visible=false;w.t=25;save.mole.worms++;persist();MB.hud();A.chime([880,1175],.07);
    if(save.mole.worms===1)MB.toast('A wiggly worm. Delicious!',2000);MB.checkGoals();}}
  // treasure
  const [nt,nd]=nearestTreasure();
  if(nt&&nd<1.3){nt.got=true;nt.g.visible=nt.sp.visible=false;save.mole.treasure.push(nt.i);persist();A.chime([784,988,1175,1568],.12);
    MB.card('Buried treasure!',nt.name,save.mole.treasure.length+' of '+treasures.length+' found.');MB.hud();MB.checkGoals();}
  m.senseT-=dt;if(nt&&m.senseT<=0){m.senseT=clamp(nd/7,.22,2.6);A.sweep(170+Math.max(0,120-nd*6),110,.12,'sine',.07);}
  // loosen soil under flowers
  if(p.y>H(p.x,p.z)-3)MB.nectarFl.forEach((f,i)=>{if(!f.loose&&Math.hypot(f.x-p.x,f.z-p.z)<2.2){f.loose=true;save.mole.loose.push(i);persist();A.chime([1047,1319],.07);
    MB.toast(save.mole.loose.length===1?'Loosened soil! This flower will refill nectar faster.':'Soil loosened under '+save.mole.loose.length+' flowers.',2400);MB.hud();MB.checkGoals();}});
  // pop up
  if(I.tap.pop){const d=H(p.x,p.z)-p.y;
    if(wet(p.x,p.z))MB.toast('Too wet to pop up here. Dig away from the water first.',2000);
    else{m.mode='rise';m.t=0;m.riseFrom=p.y;m.riseDur=.5+d*.18;if(d>1.7){for(let y=p.y;y<H(p.x,p.z)-.8;y+=.45){const a=new T.Vector3(p.x,y,p.z),b=new T.Vector3(p.x,Math.min(y+.45,H(p.x,p.z)-.8),p.z);addSeg(a,b,true);}}A.sweep(300,700,.25,'sine',.08);
      if(!save.mole.hills.some(hh=>Math.hypot(hh[0]-p.x,hh[1]-p.z)<2)){save.mole.hills.push([Math.round(p.x*10)/10,Math.round(p.z*10)/10]);makeHill(p.x,p.z);persist();
        MB.toast(save.mole.hills.length===1?'Pop! A new molehill. A little lookout for everyone.':'Molehill '+save.mole.hills.length+'!',2200);MB.checkGoals();}
      MB.refreshPad();}}
};
mole.anim=function(dt,t){
  const m=mole;g.position.copy(m.pos);
  if(m.mode==='surface'||m.mode==='rise'||m.mode==='sink'){g.rotation.set(.35,m.yaw,0);g.position.y-=.12;}else g.rotation.set(clamp(m.vy*.15,-.4,.4),m.yaw,0);
  const dig=m.mode==='under'?Math.sin(t*12):Math.sin(t*2)*.3;
  paws.forEach(p=>{p.pv.rotation.y=p.s*(.3+dig*.35);p.pv.rotation.x=dig*.2;});
  nose.scale.setScalar(1+Math.max(0,Math.sin(t*9))*.12*(Math.sin(t*.8)>.2?1:0));
  whisk.forEach(q=>{q.w.rotation.y=Math.sin(t*6+q.k)*.12*q.s;});
  const dpt=H(m.pos.x,m.pos.z)-m.pos.y;sun.position.set(m.pos.x,H(m.pos.x,m.pos.z)-.6,m.pos.z);sun.material.opacity=m.isUnder()?MB.ss(2,.7,dpt)*(.55+.1*Math.sin(t*2)):0;
  bm.position.y=Math.sin(t*3)*.02;
  worms.forEach(w=>{if(!w.on){w.t-=dt;if(w.t<=0)placeWorm(w);return;}const a=t*.4+w.ph;w.g.position.set(w.x+Math.sin(a)*.6,w.y,w.z+Math.cos(a*.7)*.6);
    w.parts.forEach((pp,k)=>pp.position.set(Math.sin(t*4+k*.8+w.ph)*.05,Math.sin(t*3+k)*.02,k*.12));});
  treasures.forEach(tr=>{if(!tr.got){tr.g.rotation.y+=dt;tr.sp.material.opacity=.45+.3*Math.sin(t*3+tr.i);}});
};
mole.camAim=function(out,look){
  const m=mole,fx=-Math.sin(m.yaw),fz=-Math.cos(m.yaw);
  if(m.isUnder()){
    // follow back along our own tunnel so the camera stays inside it
    let acc=0,pt=m.pos;const tr=m.trail;for(let i=tr.length-1;i>0;i--){acc+=tr[i].distanceTo(tr[i-1]);pt=tr[i-1];if(acc>1.7)break;}
    if(acc<.5)out.set(m.pos.x-fx*1.2,m.pos.y+.2,m.pos.z-fz*1.2);else out.set(pt.x,pt.y+.22,pt.z);
    look.set(m.pos.x+fx*.6,m.pos.y+.05,m.pos.z+fz*.6);return true;}
  // on the surface the camera sits in front, so you see the mole's face peeking out of its hill
  out.set(m.pos.x+fx*2.6-fz*.9,m.pos.y+1.1,m.pos.z+fz*2.6+fx*.9);look.set(m.pos.x,m.pos.y+.15,m.pos.z);return false;
};
mole.cam={fov:70};
mole.depth=()=>H(mole.pos.x,mole.pos.z)-mole.pos.y;
mole.actions=()=>mole.mode==='surface'?[{id:'dig',label:'Dig',size:92,row:1,color:'#e8d2b8',key:['Space']}]
  :mole.mode==='under'?[
  {id:'up',label:'<svg viewBox="0 0 24 24" width="26" height="26"><path d="M12 5l7 9H5z" fill="#4a2e12"/></svg>',aria:'Dig up',size:60,row:0,hold:true,key:['KeyE']},
  {id:'down',label:'<svg viewBox="0 0 24 24" width="26" height="26"><path d="M12 19l7-9H5z" fill="#4a2e12"/></svg>',aria:'Dig down',size:60,row:0,hold:true,key:['KeyQ','ShiftLeft','ShiftRight']},
  {id:'pop',label:'Pop up',size:86,row:1,color:'#e8d2b8',key:['Space']}]:[];
mole.keysHint=()=>mole.mode==='surface'?'A/D turn · Space dig down · Tab switch':'W/S dig · A/D turn · E/Q up/down · Space pop up near the surface · Tab switch';
mole.menu=()=>({av:'mole',desc:'Dig tunnels, sense treasure, munch worms'});
mole.hudHTML=()=>'<div class="row"><span class="ico ico-dig"></span><span>Tunnels <b>'+Math.floor(save.mole.dug)+'</b> m</span></div>'
  +'<div class="row"><span class="ico ico-peb"></span><span>Treasure <b>'+save.mole.treasure.length+'</b>/'+treasures.length+' · Worms <b>'+save.mole.worms+'</b></span></div>'
  +'<div class="row"><span class="ico ico-sense"></span><span id="sense">…</span></div>'
  +(mole.isUnder()?'<div class="row depthrow"><div class="depth"><b></b><i id="dmark"></i></div><span id="dtext"></span></div>':'');
mole.hudTick=()=>{
  const dm=document.getElementById('dmark');if(mole.isUnder()!==!!dm){MB.hud();return;}
  if(dm){const d=Math.max(0,H(mole.pos.x,mole.pos.z)-mole.pos.y),pc=Math.min(100,d/7*100);dm.style.top=pc+'%';
    const tx='Depth '+d.toFixed(1)+' m'+(d<1.7?' · near the surface':'');const dt2=document.getElementById('dtext');if(dt2.textContent!==tx)dt2.textContent=tx;}
  const e=document.getElementById('sense');if(!e)return;const [nt,nd]=nearestTreasure();
  const s=!nt?'All treasure found':!mole.isUnder()?'Dig down to sense':nd<5?'Very close!':nd<14?'Warmer…':'Faint thumps';if(e.textContent!==s)e.textContent=s;};
mole.treasureCount=treasures.length;
mole._seg=segIM;mole._joint=jointIM;mole._g=g;
MB.mole=mole;
})();
