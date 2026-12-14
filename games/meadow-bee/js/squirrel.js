/* Meadow — the squirrel: scampers, climbs trunks, perches on treetops and leaps tree to tree.
   Fills its cheeks with acorns, stores them in the old oak's hollow, and buries some that sprout into saplings. */
(function(){
const MB=window.MB;if(!MB.T)return;
const {T,R,pick,mix,clamp,TAU,W,H,L,scene,mesh,Toon,M,save,persist,A,tex}=MB;
save.squirrel=Object.assign({stored:0,chain:0,buried:[],oakTop:false},save.squirrel);
if(!Array.isArray(save.squirrel.buried))save.squirrel.buried=[];
const CHEEKS=3,G=16;
const dry=(x,z)=>H(x,z)>W+.15;

/* ---------- trees the squirrel can use ---------- */
const oakBase=H(L.OX,L.OZ)-.2;
const trees=MB.trees.filter(t=>Math.hypot(t.x,t.z)<75).map(t=>({x:t.x,z:t.z,h:t.h,r:1.25*t.s,trunk:.3*t.s,snap:t.pine?t.h+.7*t.s:t.h+1.3*t.s,top:t.pine?t.h+3.75*t.s:t.h+4.6*t.s}));
MB.mushrooms.forEach(m=>trees.push({x:m.x,z:m.z,h:m.h,r:.9*m.s,trunk:.3*m.s,snap:m.h+.8*m.s,top:m.h+2.02*m.s,mush:true}));
const oak={x:L.OX,z:L.OZ,h:oakBase,r:2,trunk:1.45,snap:oakBase+7.6,top:oakBase+14.6,oak:true};trees.push(oak);
const hollow=new T.Vector3(L.OX-1.42,oakBase+3,L.OZ);
{const d=mesh(new T.CircleGeometry(.42,14),new T.MeshBasicMaterial({color:0x2a1a10}),hollow.x-.02,hollow.y,hollow.z);d.rotation.y=-Math.PI/2;d.scale.set(1,1.3,1);
  const rim=mesh(new T.TorusGeometry(.44,.08,6,16),M(0x6b4423),hollow.x-.02,hollow.y,hollow.z);rim.rotation.y=-Math.PI/2;rim.scale.set(1,1.3,1);}

/* ---------- acorns ---------- */
const acG=new T.SphereGeometry(.1,10,8);acG.scale(1,1.25,1);const capG=new T.SphereGeometry(.09,8,6,0,TAU,0,Math.PI/2);
function acornMesh(){const g=new T.Group();mesh(acG,Toon(0xb5763c),0,0,0,g);mesh(capG,Toon(0x6b4423),0,.07,0,g);mesh(new T.CylinderGeometry(.012,.012,.06,4),Toon(0x6b4423),0,.17,0,g);return g;}
const acorns=[];
{const near=trees.filter(t=>!t.oak);for(let i=0;i<26;i++){const t=i<7?oak:near[Math.floor(MB.rnd()*near.length)];if(!t)continue;
  const a=R(0,TAU),d=t.r+R(.4,2.2),x=t.x+Math.cos(a)*d,z=t.z+Math.sin(a)*d;if(!dry(x,z))continue;
  const g=acornMesh();g.position.set(x,H(x,z)+.1,z);g.rotation.z=R(-.5,.5);scene.add(g);acorns.push({x,z,g,on:true,t:0});}}
/* saplings grown from buried acorns */
const growing=[];
function sapling(x,z,instant){const g=new T.Group();g.position.set(x,H(x,z),z);scene.add(g);
  const tg=new T.CylinderGeometry(.06,.1,1,6);tg.translate(0,.5,0);mesh(tg,M(0x8a5a3b),0,0,0,g).scale.y=1.1;
  mesh(new T.IcosahedronGeometry(.55,0),M(pick([0x86d16a,0x74c45e,0x9bd66e])),0,1.3,0,g);mesh(new T.IcosahedronGeometry(.4,0),M(0x6bb956),.25,1.05,.1,g);
  g.scale.setScalar(instant?1:.05);if(!instant)growing.push({g,t:0});}
save.squirrel.buried.forEach(b=>sapling(b[0],b[1],true));

/* ---------- the squirrel ---------- */
const g=new T.Group();g.rotation.order='YXZ';scene.add(g);const bm=new T.Group();bm.scale.setScalar(.5);g.add(bm);
const tailSegs=[],cheeks=[],arms=[],legs=[],eyes=[];let head,acornHeld,body;
{
  const fur=Toon(0xd9833f),dk=Toon(0xc06d32),lt=Toon(0xe8a060),cr=Toon(0xf6e3c6),blk=Toon(0x1f1a17),wht=Toon(0xffffff);
  body=new T.Group();bm.add(body);
  mesh(new T.SphereGeometry(.42,16,12),fur,0,.45,.05,body).scale.set(.85,.9,1.1);
  mesh(new T.SphereGeometry(.3,12,10),cr,0,.4,-.18,body).scale.set(.8,.85,.7);
  head=new T.Group();head.position.set(0,.85,-.32);body.add(head);
  mesh(new T.SphereGeometry(.3,16,12),fur,0,0,0,head);
  mesh(new T.SphereGeometry(.15,12,10),cr,0,-.08,-.2,head).scale.set(1.1,.8,.9); // muzzle
  mesh(new T.SphereGeometry(.05,8,6),Toon(0x4a2e12),0,-.02,-.31,head);
  [-1,1].forEach(sd=>{
    const eg=new T.Group();eg.position.set(sd*.13,.07,-.23);head.add(eg);eyes.push(eg);
    mesh(new T.SphereGeometry(.085,10,8),cr,0,0,.015,eg).scale.set(1,1,.6); // pale eye ring
    mesh(new T.SphereGeometry(.065,10,8),blk,0,0,-.01,eg);mesh(new T.SphereGeometry(.022,6,6),wht,sd*.02+.01,.03,-.065,eg);
    const ch=mesh(new T.SphereGeometry(.12,10,8),cr,sd*.2,-.09,-.16,head);cheeks.push(ch);
    mesh(new T.SphereGeometry(.05,8,6),Toon(0xff9db0),sd*.24,-.05,-.21,head).scale.set(.7,.5,.4);
    const ear=new T.Group();ear.position.set(sd*.15,.24,.02);ear.rotation.z=-sd*.2;head.add(ear);
    mesh(new T.ConeGeometry(.09,.24,7),fur,0,.08,0,ear);mesh(new T.ConeGeometry(.05,.14,5),Toon(0xf2b48a),0,.06,-.03,ear);
    for(let k=0;k<3;k++){const tf=mesh(new T.ConeGeometry(.025,.14,4),dk,(k-1)*.025,.24,0,ear);tf.rotation.z=(k-1)*.35;} // ear tufts
    for(let k=0;k<2;k++){const w=mesh(new T.CylinderGeometry(.005,.005,.24,3),Toon(0x3a2a1a),sd*.12,-.06+k*.035,-.28,head);w.rotation.z=Math.PI/2+sd*(k?.1:-.1);}
    // front arms pivot at the shoulder, so they can grip, hold and reach
    const a=new T.Group();a.position.set(sd*.15,.5,-.3);body.add(a);arms.push(a);
    mesh(new T.SphereGeometry(.07,8,6),fur,0,-.12,0,a).scale.set(.8,1.8,.8);mesh(new T.SphereGeometry(.06,8,6),lt,0,-.25,-.02,a).scale.set(1,.8,1.1);
    const l=new T.Group();l.position.set(sd*.24,.2,.2);body.add(l);legs.push(l);
    mesh(new T.SphereGeometry(.14,10,8),fur,0,0,0,l).scale.set(.75,.9,1.1);mesh(new T.SphereGeometry(.09,8,6),lt,0,-.1,-.08,l).scale.set(.8,.5,1.6);
  });
  // an acorn to hold up in the paws
  acornHeld=new T.Group();acornHeld.position.set(0,.3,-.46);body.add(acornHeld);
  mesh(new T.SphereGeometry(.09,10,8),Toon(0xb07a3a),0,-.03,0,acornHeld).scale.set(.9,1.15,.9);
  mesh(new T.SphereGeometry(.095,10,6,0,Math.PI*2,0,Math.PI/2),Toon(0x7a5230),0,.03,0,acornHeld);
  mesh(new T.CylinderGeometry(.012,.012,.06,4),Toon(0x5a3a20),0,.12,0,acornHeld);
  // big plumed tail: a chain of fluffy segments with a lighter fringe
  const tail=new T.Group();tail.position.set(0,.36,.46);body.add(tail);let parent=tail;
  for(let i=0;i<8;i++){const seg=new T.Group();seg.position.set(0,i?.135:0,0);parent.add(seg);
    const r=.16+.07*Math.sin(i/7*Math.PI*.9+.25);
    mesh(new T.SphereGeometry(r,12,10),i>5?lt:dk,0,.08,0,seg).scale.set(1.15,1,1.15);
    [-1,1].forEach(sd=>mesh(new T.SphereGeometry(r*.6,8,6),lt,sd*r*.75,.08,r*.25,seg));
    tailSegs.push(seg);parent=seg;}
  MB.blink(eyes);
}
const shadow=MB.makeShadow();
const sq={id:'squirrel',name:'Squirrel',pos:new T.Vector3(L.OX-4,0,L.OZ-3),yaw:0,mode:'ground',vel:new T.Vector3(),vy:0,tree:null,ang:0,cheeks:0,chain:0,phase:0,
  air:null,hint:{},cam:{fov:66}};
sq.pos.y=H(sq.pos.x,sq.pos.z);sq.yaw=Math.atan2(-(L.OX-sq.pos.x),-(L.OZ-sq.pos.z));
sq.home=()=>sq.cheeks>=CHEEKS||(sq.cheeks&&!save.squirrel.oakTop)?{x:L.OX,z:L.OZ}:(acorns.find(a=>a.on)||{x:L.OX,z:L.OZ});
function say(k,m,ms){if(!sq.hint[k]){sq.hint[k]=1;MB.toast(m,ms||3200);}}
const tv=new T.Vector3();

function leapTarget(){
  const s=sq,fx=-Math.sin(s.yaw),fz=-Math.cos(s.yaw);let best=null,bs=1e9;
  for(const t of trees){if(t===s.tree)continue;const dx=t.x-s.pos.x,dz=t.z-s.pos.z,d=Math.hypot(dx,dz);if(d<1.8||d>11.5)continue;
    const dot=(dx*fx+dz*fz)/d;if(dot<.8)continue;const dy=t.top-s.pos.y;if(dy>4||dy<-12)continue;const sc=d*(2-dot);if(sc<bs){bs=sc;best=t;}}
  return best;}
function launchTo(t){const s=sq,dx=t.x-s.pos.x,dz=t.z-s.pos.z,dy=t.top-s.pos.y,d=Math.hypot(dx,dz),time=Math.max(.6,d/8);
  s.air={target:t,t:0,dur:time};s.vel.set(dx/time,0,dz/time);s.vy=(dy+.5*G*time*time)/time;s.mode='air';s.yaw=Math.atan2(-dx,-dz);A.sweep(500,900,.18,'sine',.07);}
function landCrown(t){const s=sq;s.mode='crown';s.tree=t;s.pos.set(t.x,t.top,t.z);sq.squash=1;MB.puff(s.pos.clone().setY(t.top+.2),0x8fd06a,6,.3);s.air=null;s.vy=0;s.chain++;A.sweep(400,300,.08,'sine',.05);
  if(s.chain>1)MB.toast('Tree hop ×'+s.chain,900);
  if(s.chain>save.squirrel.chain){save.squirrel.chain=s.chain;persist();MB.hud();MB.checkGoals();}
  if(t.mush&&!s.hint.mush){s.hint.mush=1;MB.toast('On top of a fairy ring mushroom! Leap around the ring.',2600);}
  if(t.oak&&!save.squirrel.oakTop){save.squirrel.oakTop=true;persist();MB.toast('Top of the old oak! Hello, sparrow nest.',2600);MB.checkGoals();}}
function toGround(){const s=sq;if(s.mode==='air'){sq.squash=1;MB.puff(s.pos.clone().setY(H(s.pos.x,s.pos.z)+.05),0xe8dcc8,5,.3);}s.mode='ground';s.tree=null;s.air=null;s.chain=0;s.pos.y=H(s.pos.x,s.pos.z);s.vy=0;}

sq.update=function(dt,I,active){
  const s=sq,p=s.pos;
  if(!active){if(s.mode==='ground')p.y=H(p.x,p.z);return;}
  const fx=-Math.sin(s.yaw),fz=-Math.cos(s.yaw);
  if(s.mode==='air'){
    s.vy-=G*dt;p.x+=s.vel.x*dt;p.z+=s.vel.z*dt;p.y+=s.vy*dt;
    if(s.air&&s.air.target){s.air.t+=dt;if(s.air.t>=s.air.dur){landCrown(s.air.target);}return;}
    const gy=H(p.x,p.z);if(p.y<=gy&&s.vy<0){toGround();A.sweep(260,180,.06,'sine',.04);}
    MB.keepIn(p);return;}
  if(s.mode==='ground'){
    s.yaw-=I.turn*2.8*dt;const spd=(I.thr>0?6:3)*I.thr,k=1-Math.exp(-7*dt);
    s.vel.x=mix(s.vel.x,fx*spd,k);s.vel.z=mix(s.vel.z,fz*spd,k);
    const nx=p.x+s.vel.x*dt,nz=p.z+s.vel.z*dt;if(dry(nx,nz)){p.x=nx;p.z=nz;}else{s.vel.multiplyScalar(.2);say('wet','Squirrels keep their tails dry!',2000);}
    MB.keepIn(p);
    // touching a trunk while running at it: climb!
    if(I.thr>.2)for(const t of trees){const dx=t.x-p.x,dz=t.z-p.z,d=Math.hypot(dx,dz);if(d<t.r+.4&&(dx*fx+dz*fz)/d>.3){s.mode='climb';s.tree=t;s.ang=Math.atan2(p.z-t.z,p.x-t.x);A.sweep(700,900,.06,'sine',.04);break;}}
    if(s.mode==='ground'){MB.collide(p,.25);p.y=H(p.x,p.z);s.phase+=dt*Math.hypot(s.vel.x,s.vel.z)*2;}
    // pick up acorns
    for(const a of acorns){if(!a.on||s.cheeks>=CHEEKS)continue;if(Math.hypot(a.x-p.x,a.z-p.z)<.9){a.on=false;a.g.visible=false;a.t=45;s.cheeks++;A.chime([1175+s.cheeks*120],.07);MB.hud();
      MB.toast(s.cheeks>=CHEEKS?'Cheeks full! Store them in the old oak’s hollow, or Bury one.':'Acorn! ('+s.cheeks+'/'+CHEEKS+' in your cheeks)',2200);}}
    if(I.tap.bury){if(!s.cheeks)MB.toast('Find an acorn to bury first.',1600);
      else if(save.squirrel.buried.some(b=>Math.hypot(b[0]-p.x,b[1]-p.z)<2.5)||MB.trees.some(t=>Math.hypot(t.x-p.x,t.z-p.z)<2.5))MB.toast('Too crowded here. Try open grass.',1800);
      else{s.cheeks--;save.squirrel.buried.push([Math.round(p.x*10)/10,Math.round(p.z*10)/10]);persist();sapling(p.x+fx*.6,p.z+fz*.6,false);
        A.noise(.25,.12,500);MB.toast(save.squirrel.buried.length===1?'Buried! Forgotten acorns sprout into baby trees.':'Buried '+save.squirrel.buried.length+' acorns.',2400);MB.hud();MB.checkGoals();}}
    say('hello','Scamper into a tree trunk to climb it. From a treetop, tap Leap to jump to the next tree!',4000);
    return;}
  if(s.mode==='climb'){
    const t=s.tree;s.ang+=I.turn*2*dt;p.y+=I.thr*3.4*dt;
    const rr=t.oak?t.trunk+.12:t.mush?t.trunk+.15:Math.max(t.trunk+.12,.32);p.x=t.x+Math.cos(s.ang)*rr;p.z=t.z+Math.sin(s.ang)*rr;s.yaw=Math.atan2(Math.cos(s.ang),Math.sin(s.ang));
    const gy=H(p.x,p.z);
    if(p.y<=gy&&I.thr<0){p.x=t.x+Math.cos(s.ang)*(t.r+.5);p.z=t.z+Math.sin(s.ang)*(t.r+.5);s.yaw+=Math.PI;toGround();return;}
    p.y=Math.max(p.y,gy);
    if(p.y>=t.snap){s.chain=0;landCrown(t);return;}
    if(t.oak&&s.cheeks&&p.distanceTo(hollow)<1.3){save.squirrel.stored+=s.cheeks;s.cheeks=0;persist();MB.hud();A.chime([784,988,1175],.1);MB.burst(hollow,0xffd9a0,10);
      MB.toast('Stored! '+save.squirrel.stored+' acorns in the hollow.',2200);MB.checkGoals();}
    return;}
  if(s.mode==='crown'){
    s.yaw-=I.turn*2.2*dt;p.set(s.tree.x,s.tree.top,s.tree.z);
    if(I.tap.leap){const t=leapTarget();if(t)launchTo(t);else{s.mode='air';s.air=null;s.vel.set(fx*5,0,fz*5);s.vy=4;s.chain=0;A.sweep(500,800,.15,'sine',.06);}}
    else if(I.thr<-.3){const t=s.tree;s.mode='climb';p.y=t.snap-.2;s.ang=Math.atan2(-fz,-fx);}
    say('crown','Point at another tree and tap Leap. Pull back to climb down.',3000);
  }
};
const look=new T.Vector3();
sq.camAim=function(out,lk){const s=sq,p=s.pos;
  if(s.mode==='climb'){const ox=Math.cos(s.ang),oz=Math.sin(s.ang);out.set(p.x+ox*2.8,p.y+.9,p.z+oz*2.8);lk.set(p.x,p.y+.2,p.z);return false;}
  const d=s.mode==='crown'||s.mode==='air'?4.4:3.2,h=s.mode==='crown'||s.mode==='air'?1.9:1.3;
  out.set(p.x+Math.sin(s.yaw)*d,p.y+h,p.z+Math.cos(s.yaw)*d);lk.set(p.x,p.y+.5,p.z);return false;};
let twitch=0,twitchIn=2,nib=0;sq.squash=0;
sq.anim=function(dt,t){
  const s=sq;g.position.copy(s.pos);
  const spd=Math.hypot(s.vel.x,s.vel.z),run=s.mode==='ground'&&spd>.5,ph=s.phase*Math.PI,bob=run?Math.abs(Math.sin(ph))*.15:0;
  g.position.y+=bob;
  const idle=(s.mode==='ground'&&!run)||s.mode==='crown',hold=idle&&s.cheeks>0;
  // sitting up on its haunches when idle and holding an acorn; bounding when running
  let pitch=0;
  if(s.mode==='climb'){g.rotation.set(Math.PI/2-.12,s.yaw,0);g.position.y+=.1;}
  else{pitch=s.mode==='air'?clamp(s.vy*.05,-.5,.5):hold?.45:run?Math.sin(ph*2)*.12:0;g.rotation.set(0,s.yaw,0);}
  body.rotation.x+= (pitch-body.rotation.x)*Math.min(1,dt*10);body.position.y=s.mode==='climb'?0:Math.sin(body.rotation.x)*.25;
  s.squash=Math.max(0,s.squash-dt*4);const sq2=Math.sin(s.squash*Math.PI)*.2;bm.scale.set(.5*(1+sq2*.6),.5*(1-sq2),.5*(1+sq2*.4));
  // limbs
  const climbing=s.mode==='climb',cph=climbing?s.pos.y*5:ph*2;
  arms.forEach((a,k)=>{const sd=k?1:-1;
    if(climbing){a.rotation.set(-1.9+Math.sin(cph+k*Math.PI)*.45,0,sd*.25);}
    else if(hold){a.rotation.set(-1.05+Math.sin(t*8)*.06*(nib>0?1:0),0,-sd*.35);}
    else if(run){a.rotation.set(Math.sin(cph)*.9,0,0);}
    else a.rotation.set(-.15,0,0);});
  legs.forEach((l,k)=>{if(climbing)l.rotation.set(-.6+Math.sin(cph+k*Math.PI+1)*.4,0,0);else if(run)l.rotation.set(-Math.sin(cph)*.8,0,0);else l.rotation.set(hold?-.45:0,0,0);});
  acornHeld.visible=hold;nib=Math.max(0,nib-dt);if(hold&&Math.random()<dt*.5)nib=1.2;
  head.rotation.x=hold?-.35+(nib>0?Math.sin(t*14)*.06:0):climbing?-.4:0;
  head.rotation.y=idle&&!hold?Math.sin(t*.7)*.35*(Math.sin(t*.23)>0?1:0):0;
  // tail: a curling plume with sudden twitchy flicks
  twitchIn-=dt;if(twitchIn<=0){twitch=1;twitchIn=1.5+Math.random()*3.5;}twitch=Math.max(0,twitch-dt*2.2);
  const fl=Math.sin(twitch*Math.PI*5)*twitch;
  tailSegs.forEach((sg,i)=>{const k=i/7;
    if(climbing){sg.rotation.set(i?-.26+Math.sin(t*2-i*.5)*.05+fl*.25*k:1.2,0,Math.sin(t*1.5-i*.4)*.06+fl*.3*k);}
    else{const air=s.mode==='air';
      sg.rotation.x=(i===0?(run?.55:air?.9:.25):-.2-.06*i)+Math.sin(t*3-i*.6)*(run?.12:.05)+(run?Math.sin(ph*2-i*.7)*.12:0)+fl*.35*k;
      sg.rotation.z=Math.sin(t*1.3-i*.5)*.05+fl*.25*k;}});
  cheeks.forEach(c=>c.scale.setScalar(1+s.cheeks*.22));
  const gy=Math.max(H(s.pos.x,s.pos.z),W),sh=clamp(1-(s.pos.y-gy)/8,.2,1);shadow.position.set(s.pos.x,gy+.04,s.pos.z);shadow.scale.setScalar(sh*.8);shadow.material.opacity=.22*sh;
  for(const a of acorns){if(!a.on){a.t-=dt;if(a.t<=0){a.on=true;a.g.visible=true;}}}
  for(let i=growing.length-1;i>=0;i--){const gr=growing[i];gr.t+=dt;const k=Math.min(1,gr.t/4);gr.g.scale.setScalar(.05+.95*(1-Math.pow(1-k,3)));if(k>=1)growing.splice(i,1);}
};
sq.actions=()=>sq.mode==='crown'?[{id:'leap',label:'Leap',size:92,row:1,color:'#ffe0c4',key:['Space']}]
  :sq.mode==='ground'?[{id:'bury',label:'Bury',size:66,row:1,color:'#e8d2b8',key:['KeyF'],show:()=>sq.cheeks>0}]:[];
sq.keysHint=()=>sq.mode==='crown'?'A/D aim · Space leap · S climb down · Tab switch':sq.mode==='climb'?'W/S climb · A/D circle the trunk · Tab switch':'W/S run · A/D turn · run into a trunk to climb · F bury an acorn · Tab switch';
sq.menu=()=>({av:'squirrel',desc:'Climb and leap through the trees, gather acorns'});
sq.hudHTML=()=>'<div class="row"><span class="ico ico-acorn"></span><span>Cheeks <b>'+sq.cheeks+'</b>/'+CHEEKS+' · Stored <b>'+save.squirrel.stored+'</b></span></div>'
  +'<div class="row"><span class="ico ico-up"></span><span>Best tree hops <b>'+save.squirrel.chain+'</b> · Buried <b>'+save.squirrel.buried.length+'</b></span></div>';
sq._trees=trees;sq._acorns=acorns;sq._hollow=hollow;
MB.squirrel=sq;
})();
