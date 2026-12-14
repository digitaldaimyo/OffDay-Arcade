/* Meadow — game shell. Creatures plug in by providing:
   pos, yaw, name, home(), cam (object or function: dist,h,look,fov,minUp,orbit),
   actions() -> [{id,label,size,row,hold,key[],color,ring(),show()}], hudHTML(), hudTick?(), keysHint(), menu(),
   update(dt, input, isActive), anim(dt, t). Input = {turn, thr, held:{id:bool}, tap:{id:bool}} */
(function(){
const MB=window.MB;if(!MB.T)return;
const {T,clamp,W,H,L,PX,PZ,ren,cam,scene,save,persist,resetSave,savePrefs,A}=MB;
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');

MB.activeId=()=>active&&active.id;
MB.keepIn=p=>{const r=Math.hypot(p.x,p.z);if(r>112){p.x*=112/r;p.z*=112/r;}};
MB.collide=(p,extra)=>{for(const c of MB.colliders){if(p.y>c.top)continue;const rr=c.r+extra,dx=p.x-c.x,dz=p.z-c.z,d=Math.hypot(dx,dz);if(d<rr){const q=(rr-d)/(d||1);p.x+=dx*q;p.z+=dz*q;}}};

/* ---------- creatures ---------- */
const order=['bee','frog','cat','firefly','fish','snail','sparrow','mole','rabbit','squirrel'];
const C={bee:MB.bee,frog:MB.frog,cat:MB.cat,firefly:MB.firefly,fish:MB.fish,snail:MB.snail,sparrow:MB.sparrow,mole:MB.mole,rabbit:MB.rabbit,squirrel:MB.squirrel};
const camOf=c=>typeof c.cam==='function'?c.cam():c.cam;

/* ---------- places & goals ---------- */
const places=[
  {id:'hive',name:'Home Hive',x:L.OX,z:L.OZ,r:9,hint:'A cozy home in the old oak, west of the pond.',text:'Home sweet home in the old oak. Bring nectar here to turn it into honey.'},
  {id:'pond',name:'Lily Pond',x:PX,z:PZ,r:14,hint:'A still blue pool in the middle of the valley.',text:'Cool, clear water and a family of frogs.'},
  {id:'deep',name:'Deep Pool',x:L.DX,z:L.DZ,r:9,hint:'A dark, deep pool hides just east of the lily pond.',text:'Deep, cool water with a sunken log and glowing plants at the bottom.'},
  {id:'falls',name:'Whisper Falls',x:L.FallX,z:L.FallZ,r:10,hint:'Follow the stream north to where the water tumbles.',text:'The stream tumbles down from the northern peaks, whispering all the way.'},
  {id:'mill',name:'Breezy Windmill',x:L.MX,z:L.MZ,r:9,hint:'Something turns slowly in the southeast.',text:'It turns all day long. A sparkly breeze rises beside it.'},
  {id:'ring',name:'Fairy Ring',x:L.FX,z:L.FZ,r:8,hint:'Red caps gather in a circle to the west.',text:'A circle of spotted mushrooms. Tiny lights dance in the middle.'},
  {id:'hollow',name:'Milkweed Hollow',x:L.HX,z:L.HZ,r:8,hint:'Pink-topped stalks sway in the northwest meadow.',text:'Tall milkweed and big juicy leaves. Caterpillars love it here.'},
  {id:'sun',name:'Sunflower Patch',x:L.SFX,z:L.SFZ,r:11,hint:'Tall golden faces stand in the south.',text:'Tall, sunny friends, all looking the same way.'},
  {id:'arch',name:'Mossy Arch',x:L.AX,z:L.AZ,r:8,hint:'Old stones curve over the southwest grass.',text:'Ancient stones, soft with moss. Try going right through!'},
  {id:'cottage',name:'Hilltop Cottage',x:L.CX,z:L.CZ,r:9,hint:'A chimney puffs away in the northeast.',text:'Someone is baking. At night its windows glow.'},
  {id:'gold',name:'Golden Bloom',x:L.GX,z:L.GZ,r:6,d3:true,hint:'Something glitters high on the northwest peaks.',text:'A rare golden flower! The bee’s nectar pouch grows bigger (+4).'},
];
const goals=[
  {id:'b_h10',who:'bee',name:'Make 10 honey',reward:'A worker bee joins the hive',test:()=>save.honey>=10},
  {id:'b_falls',who:'bee',name:'Sip water at Whisper Falls',test:()=>save.falls},
  {id:'b_h30',who:'bee',name:'Make 30 honey',reward:'A second worker bee joins',test:()=>save.honey>=30},
  {id:'b_all',who:'bee',name:'Find every place (any creature)',test:()=>places.every(p=>save.found.includes(p.id))},
  {id:'f_b10',who:'frog',name:'Catch 10 bugs',reward:'Flowers refill nectar faster',test:()=>save.bugs>=10},
  {id:'f_pads',who:'frog',name:'Hop onto 6 different lily pads',test:()=>save.pads.length>=6},
  {id:'f_leap',who:'frog',name:'Make a 12 m leap',test:()=>save.leap>=12},
  {id:'f_sing',who:'frog',name:'Croak with the pond chorus at dusk',test:()=>save.sing},
  {id:'c_eat',who:'cat',name:'Munch 12 leaves and grow up',test:()=>save.cat.eaten>=12},
  {id:'c_climb',who:'cat',name:'Climb to the top of a milkweed',test:()=>save.cat.climbed},
  {id:'c_fly',who:'cat',name:'Become a butterfly',test:()=>save.cat.stage==='fly'||save.cat.eggs},
  {id:'c_pol',who:'cat',name:'Pollinate 8 flowers',reward:'Wildflowers spread, bees get double nectar there',test:()=>save.pol.length>=8},
  {id:'c_breeze',who:'cat',name:'Ride a breeze 25 m high',test:()=>save.cat.breeze},
  {id:'c_eggs',who:'cat',name:'Lay eggs on a milkweed',test:()=>save.cat.eggs},
  {id:'fi_larvae',who:'fish',name:'Nibble 15 mosquito larvae',reward:'Clean water: the bee drinks twice as fast',test:()=>save.fish.larvae>=15},
  {id:'fi_leap',who:'fish',name:'Leap 3 m out of the water',test:()=>save.fish.leap>=3},
  {id:'fi_peb',who:'fish',name:'Find every shiny pebble',test:()=>save.fish.peb.length>=MB.fish.pebbleCount},
  {id:'fi_deep',who:'fish',name:'Dive to the bottom of the Deep Pool',test:()=>save.fish.deep},
  {id:'fi_falls',who:'fish',name:'Swim upstream to Whisper Falls',test:()=>save.fish.falls},
  {id:'s_rain',who:'snail',name:'Crawl 10 m in the rain',reward:'Rain helps leaves, nectar and bugs come back faster',test:()=>save.snail.rainDist>=10},
  {id:'s_arch',who:'snail',name:'Climb to the top of the Mossy Arch',test:()=>save.snail.arch},
  {id:'s_mill',who:'snail',name:'Climb 8 m up the windmill',test:()=>save.snail.mill},
  {id:'s_roll',who:'snail',name:'Roll 15 m in your shell',test:()=>save.snail.roll>=15},
  {id:'s_rainbow',who:'snail',name:'See a rainbow after the rain (any creature)',test:()=>save.snail.rainbow},
  {id:'sp_nest',who:'sparrow',name:'Build a nest on top of the old oak',test:()=>save.bird.nest},
  {id:'sp_plant',who:'sparrow',name:'Plant 5 new flowers',reward:'More flowers for bees, butterflies and fireflies',test:()=>MB.sparrow.sown()>=5},
  {id:'sp_feed',who:'sparrow',name:'Feed the chicks 9 worms',test:()=>save.bird.fed>=9},
  {id:'sp_fledge',who:'sparrow',name:'Watch a chick fly off to new lands',test:()=>save.bird.fledged>=1},
  {id:'sp_high',who:'sparrow',name:'Soar above the mountain peaks (55 m)',test:()=>save.bird.high>=55},
  {id:'sp_dive',who:'sparrow',name:'Dive at 20 m/s',test:()=>save.bird.dive>=20},
  {id:'m_dig',who:'mole',name:'Dig 100 m of tunnels',test:()=>save.mole.dug>=100},
  {id:'m_hills',who:'mole',name:'Pop up 5 molehills',test:()=>save.mole.hills.length>=5},
  {id:'m_worms',who:'mole',name:'Munch 10 worms',test:()=>save.mole.worms>=10},
  {id:'m_treasure',who:'mole',name:'Find 6 buried treasures',test:()=>save.mole.treasure.length>=6},
  {id:'m_loose',who:'mole',name:'Loosen the soil under 6 flowers',reward:'Those flowers refill nectar twice as fast',test:()=>save.mole.loose.length>=6},
  {id:'r_carrots',who:'rabbit',name:'Nibble 10 carrots',test:()=>save.rabbit.carrots>=10},
  {id:'r_weeds',who:'rabbit',name:'Pull every weed in the cottage garden',reward:'The garden blooms with new flowers for the bees',test:()=>save.rabbit.weeds.length>=MB.rabbit.weedCount},
  {id:'r_bunnies',who:'rabbit',name:'Lead 3 lost bunnies home',test:()=>save.rabbit.home.length>=MB.rabbit.bunnyCount},
  {id:'r_hop',who:'rabbit',name:'Double hop 3 m high',test:()=>save.rabbit.hop>=3},
  {id:'q_store',who:'squirrel',name:'Store 12 acorns in the old oak\u2019s hollow',test:()=>save.squirrel.stored>=12},
  {id:'q_chain',who:'squirrel',name:'Leap across 5 treetops in a row',test:()=>save.squirrel.chain>=5},
  {id:'q_bury',who:'squirrel',name:'Bury 5 acorns',reward:'They sprout into baby trees',test:()=>save.squirrel.buried.length>=5},
  {id:'q_top',who:'squirrel',name:'Climb to the top of the old oak',test:()=>save.squirrel.oakTop},
  {id:'ff_swarm',who:'firefly',name:'Gather a swarm of 12 fireflies',test:()=>save.ff.best>=12},
  {id:'ff_sync',who:'firefly',name:'Glow in sync 5 times in a row',test:()=>save.ff.sync},
  {id:'ff_lit3',who:'firefly',name:'Light 3 dark spots',reward:'Lit flowers shine at night for the bee',test:()=>save.ff.lit.length>=3},
  {id:'ff_all',who:'firefly',name:'Light every dark spot',reward:'The meadow glows all night long',test:()=>save.ff.lit.length>=MB.firefly.spotCount},
];
const groupName={bee:'Bee',frog:'Frog',cat:'Caterpillar & Butterfly',firefly:'Firefly',fish:'Fish',snail:'Snail',sparrow:'Sparrow',mole:'Mole',rabbit:'Rabbit',squirrel:'Squirrel'};
MB.workerCount=()=>(save.goals.includes('b_h10')?1:0)+(save.goals.includes('b_h30')?1:0);
MB.refillTime=()=>(save.goals.includes('f_b10')?26:45)*(MB.weather&&MB.weather.rain>.5?.5:1);
const health=()=>Math.round(goals.filter(g=>save.goals.includes(g.id)).length/goals.length*100);
let workerHoneySeen=false;
MB.addHoney=(n,fromWorker)=>{save.honey+=n;persist();MB.hud();
  if(fromWorker&&!workerHoneySeen&&started){workerHoneySeen=true;MB.toast('A worker bee brought honey home!',2600);}
  MB.checkGoals();};
MB.checkGoals=(silent)=>{checkFriends(silent);
  const done=goals.filter(g=>!save.goals.includes(g.id)&&g.test());done.forEach(g=>save.goals.push(g.id));const any=done.length>0;
  if(!silent&&any){done.forEach(g=>card('Goal complete',g.name,g.reward||('Meadow health '+health()+'%')));A.chime([587,740,880,1175],.13);}
  if(any){persist();MB.syncWorkers();MB.hud();if(!silent&&health()===100)card('The meadow is thriving','Every goal done','Thank you, little friends.');}
};

/* ---------- HUD ---------- */
MB.hud=()=>{$('hud').innerHTML=active.hudHTML();$('swi').className='av av-'+active.menu().av;$('jcount').textContent=health()+'%';};
let toastT=0,pendingToast=null;MB.toast=(s,ms)=>{if(cardBusy){pendingToast=[s,ms];return;}const e=$('toast');e.textContent=s;e.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('show'),ms||2600)};
const cards=[];let cardBusy=false;
function card(label,title,text){cards.push([label,title,text]);if(!cardBusy)nextCard();}
MB.card=card;
function nextCard(){const c=cards.shift();if(!c){cardBusy=false;if(pendingToast){const p=pendingToast;pendingToast=null;MB.toast(p[0],p[1]);}return;}$('toast').classList.remove('show');cardBusy=true;
  $('dlabel').textContent=c[0];$('dname').textContent=c[1];$('dtext').textContent=c[2];const e=$('disc');e.classList.add('show');
  setTimeout(()=>{e.classList.remove('show');setTimeout(nextCard,400);},4000);}
function discover(p){save.found.push(p.id);persist();card('New place discovered',p.name,p.text);A.chime([523,659,784,1047],.14);MB.hud();MB.checkGoals();}

/* friendships: how one creature's work helps another */
const has=id=>save.goals.includes(id);
const friends=[
  {a:'fly',b:'bee',name:'Pollinated flowers',text:'Flowers the butterfly pollinates give bees double nectar.',hint:'A butterfly visiting flowers could help a busy someone.',test:()=>save.pol.length>0},
  {a:'frog',b:'bee',name:'Fewer pests',text:'With 10 bugs caught, flowers refill nectar faster.',hint:'The frog\u2019s tongue might help the flowers.',test:()=>has('f_b10')},
  {a:'fish',b:'bee',name:'Clean water',text:'The fish nibbles mosquito larvae, so the bee drinks twice as fast.',hint:'Something under the water could keep it clean.',test:()=>has('fi_larvae')},
  {a:'mole',b:'bee',name:'Soft soil',text:'Flowers over loosened soil refill nectar twice as fast.',hint:'Digging under flowers might help them.',test:()=>has('m_loose')},
  {a:'mole',b:'sparrow',name:'Worms come up',text:'Worms wriggle up beside molehills, handy for hungry chicks.',hint:'Molehills bring something tasty up from below.',test:()=>save.mole.hills&&save.mole.hills.length>0},
  {a:'sparrow',b:'bee',name:'New flowers',text:'Seeds the sparrow plants grow into flowers for bees, butterflies and fireflies.',hint:'A seed carried by a bird can grow.',test:()=>MB.sparrow.sown()>0},
  {a:'rabbit',b:'bee',name:'A blooming garden',text:'With every weed pulled, the cottage garden bursts into flowers.',hint:'The cottage garden needs weeding.',test:()=>has('r_weeds')},
  {a:'snail',b:'cat',name:'Rain on request',text:'The snail sniffs out rain, and rain brings back leaves, nectar and bugs faster.',hint:'Someone slow can tell when rain is coming.',test:()=>has('s_rain')},
  {a:'squirrel',b:'sparrow',name:'Forgotten acorns',text:'Buried acorns sprout into baby trees: future perches for birds.',hint:'A buried acorn might not stay an acorn.',test:()=>save.squirrel.buried&&save.squirrel.buried.length>0},
  {a:'ffly',b:'bee',name:'Night lights',text:'Flowers the fireflies light shine at night so the bee can find them.',hint:'Glowing in dark spots could help someone at night.',test:()=>has('ff_lit3')},
  {a:'fish',b:'frog',name:'Pond chorus',text:'A big leap from the water near the pond gets the frogs croaking along.',hint:'Someone jumping out of the pond might get a cheer.',test:()=>save.fish.leap>=1.5},
  {a:'sparrow',b:'squirrel',name:'Oak neighbours',text:'The sparrow nests atop the old oak while the squirrel fills its hollow.',hint:'Two creatures could share the old oak.',test:()=>save.bird.nest&&save.squirrel.stored>0},
];
const friendCount=()=>friends.filter(f=>f.test()).length;
function checkFriends(silent){friends.forEach((f,i)=>{if(save.links.includes(i)||!f.test())return;save.links.push(i);persist();
  if(!silent)card('New friendship',f.name,f.text);});}

/* journal + creature menu */
function goalList(id){return goals.filter(g=>g.who===id).map(g=>{const d=save.goals.includes(g.id);return '<li class="'+(d?'':'no')+'"><div class="ic"></div><div><b>'+esc(g.name)+'</b><span>'+(d?'Done':'')+(g.reward?(d?' · ':'Reward: ')+esc(g.reward):'')+'</span></div></li>'}).join('');}
function drawJournal(){
  $('jhealth').style.width=health()+'%';$('jhtext').textContent='Meadow health '+health()+'%';
  $('jgoals').innerHTML=order.map(id=>'<h3>'+groupName[id]+'</h3><ul class="plist">'+goalList(id)+'</ul>').join('');
  $('jplaces').innerHTML=places.map(p=>{const f=save.found.includes(p.id);return '<li class="'+(f?'':'no')+'"><div class="ic"></div><div><b>'+(f?esc(p.name):'Not found yet')+'</b><span>'+esc(f?p.text:p.hint)+'</span></div></li>'}).join('');
  $('jpc').textContent=save.found.filter(id=>places.some(p=>p.id===id)).length+' of '+places.length;
  $('jfriends').innerHTML=friends.map(f=>{const d=f.test();return '<li class="'+(d?'':'no')+'"><div class="pair" aria-hidden="true"><span class="av av-'+f.a+'"></span><em>\u2192</em><span class="av av-'+f.b+'"></span></div><div><b>'+(d?esc(f.name):'Not found yet')+'</b><span>'+esc(d?f.text:f.hint)+'</span></div></li>'}).join('');
  $('jfc').textContent=friendCount()+' of '+friends.length+' found.';
  drawSettings();
}
function setTab(t){document.querySelectorAll('.tabs [role=tab]').forEach(b=>{const on=b.dataset.t===t;b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1;$('t-'+b.dataset.t).classList.toggle('hide',!on);});}
document.querySelector('.tabs').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(b)setTab(b.dataset.t);});
document.querySelector('.tabs').addEventListener('keydown',e=>{if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;const bs=[...document.querySelectorAll('.tabs [role=tab]')],i=bs.findIndex(b=>b.getAttribute('aria-selected')==='true'),n=bs[(i+(e.key==='ArrowRight'?1:bs.length-1))%bs.length];setTab(n.dataset.t);n.focus();e.preventDefault();});

/* settings */
const prefs=MB.prefs;
function applyPrefs(){document.body.classList.toggle('big',prefs.big);document.body.classList.toggle('calm',prefs.calm);A.muted=!prefs.sound;
  if(A.ac)A.setVol(prefs.vol);applyQuality();}
function drawSettings(){
  const tg=(id,on)=>$(id).setAttribute('aria-pressed',on);tg('o-sound',prefs.sound);tg('o-amb',prefs.amb);tg('o-calm',prefs.calm);tg('o-big',prefs.big);
  $('o-vol').value=Math.round(prefs.vol*100);
  document.querySelectorAll('.seg [data-q]').forEach(b=>b.setAttribute('aria-checked',b.dataset.q===prefs.quality));
  $('o-qnote').textContent=prefs.quality==='auto'?'Adjusts to keep things smooth. Right now: '+QN[perf.lvl]+'.':prefs.quality==='high'?'Crisp, for newer phones and computers.':'Lighter on the battery: softer picture, less grass.';
}
const flip=(k,fn)=>()=>{prefs[k]=!prefs[k];savePrefs();applyPrefs();if(fn)fn();drawSettings();};
$('o-sound').onclick=flip('sound',()=>{if(buzzG&&A.ac)buzzG.gain.setTargetAtTime(0,A.ac.currentTime,.05);if(prefs.sound)A.chime([659,784],.08);});
$('o-amb').onclick=flip('amb');$('o-calm').onclick=flip('calm');$('o-big').onclick=flip('big');
$('o-vol').oninput=e=>{prefs.vol=e.target.value/100;A.setVol(prefs.vol);savePrefs();};
$('o-vol').onchange=()=>A.chime([784],.08);
document.querySelector('.seg').onclick=e=>{const b=e.target.closest('[data-q]');if(!b)return;prefs.quality=b.dataset.q;savePrefs();perf.lvl=prefs.quality==='low'?3:prefs.quality==='high'?0:1;applyQuality();drawSettings();};
let armT=0;
$('o-reset').onclick=()=>{const b=$('o-reset');
  if(!b.classList.contains('arm')){b.classList.add('arm');b.textContent='Tap again to erase everything';clearTimeout(armT);armT=setTimeout(()=>{b.classList.remove('arm');b.textContent='Start over';},4000);return;}
  MB.resetting=true;resetSave();location.reload();};

/* performance: pick a pixel ratio and grass density; in Auto, step down when frames run slow and back up when there's room */
const QL=[{pr:1.75,grass:1},{pr:1.4,grass:1},{pr:1.1,grass:.7},{pr:.85,grass:.45}],QN=['sharp','balanced','light','lightest'];
const perf={lvl:prefs.quality==='low'?3:prefs.quality==='high'?0:1,acc:0,n:0,slow:0,fast:0,applied:-1};
function applyQuality(){if(perf.applied===perf.lvl)return;perf.applied=perf.lvl;const q=QL[perf.lvl];
  ren.setPixelRatio(Math.min(window.devicePixelRatio||1,q.pr));resize();if(MB.grassMesh)MB.grassMesh.count=Math.floor(MB.grassN*q.grass);}
function perfTick(raw){if(prefs.quality!=='auto'||paused||!started||document.hidden)return;if(raw>.25)return; // ignore hiccups like tab switches
  perf.acc+=raw;perf.n++;if(perf.acc<2)return;const avg=perf.acc/perf.n;perf.acc=0;perf.n=0;
  if(avg>1/40){perf.fast=0;if(++perf.slow>=1&&perf.lvl<3){perf.lvl++;perf.slow=0;applyQuality();}}
  else if(avg<1/57){perf.slow=0;if(++perf.fast>=4&&perf.lvl>0){perf.lvl--;perf.fast=0;applyQuality();}}
  else{perf.slow=0;perf.fast=0;}}
MB.perf=perf;
function drawMenu(){
  const n=id=>goals.filter(g=>g.who===id&&save.goals.includes(g.id)).length+' of '+goals.filter(g=>g.who===id).length+' goals';
  $('cgrid').innerHTML=order.map(id=>{const c=C[id],m=c.menu();return '<button class="cre'+(active===c?' cur':'')+'" data-c="'+id+'"><span class="av av-'+m.av+'"></span><b>'+esc(c.name)+'</b><span>'+esc(m.desc)+'</span><small>'+(active===c?'You are here':n(id))+'</small></button>'}).join('')
    +'<div class="cre lock"><span class="av av-more"></span><b>More friends</b><span>New creatures are on their way to the meadow</span><small>Coming soon</small></div>';
  $('mhealth').style.width=health()+'%';$('mhtext').textContent='Meadow health '+health()+'%';
}
let paused=false;
let lastFocus=null,openId=null;
const open=id=>{paused=true;clearInput();lastFocus=document.activeElement;openId=id;$(id).classList.remove('hide');
  const f=$(id).querySelector('[aria-selected=true],.cre.cur,button');if(f)f.focus({preventScroll:true});};
const close=id=>{paused=false;openId=null;$(id).classList.add('hide');if(lastFocus&&lastFocus.focus)lastFocus.focus({preventScroll:true});};
addEventListener('keydown',e=>{if(e.key==='Escape'&&openId){if(!e.repeat)close(openId);e.preventDefault();}
  else if((e.code==='KeyJ'||e.key==='Escape')&&started&&!openId&&!e.repeat){drawJournal();setTab('goals');open('journal');e.preventDefault();}
  else if(e.code==='KeyM'&&started&&!openId){drawMenu();open('cmenu');e.preventDefault();}});
$('jbtn').onclick=()=>{drawJournal();setTab('goals');open('journal');};
$('jclose').onclick=()=>close('journal');
$('mainMenu').onclick=()=>{persist();savePrefs();clearInput();location.reload();};
addEventListener('pagehide',()=>{persist();savePrefs();});
$('sw').onclick=()=>{drawMenu();open('cmenu');};
$('mclose').onclick=()=>close('cmenu');
$('cgrid').onclick=e=>{const b=e.target.closest('[data-c]');if(b){close('cmenu');switchTo(b.dataset.c);}};

/* ---------- switching ---------- */
let active=MB.bee,started=false,swoop=0,camOrb=0,snapCam=false;
const intro={bee:'You’re the bee! Find glowing flowers for nectar.',frog:'You’re the frog! Hold Leap to charge, tap Tongue near bugs.',
  rabbit:'You\u2019re a rabbit! Tap Hop, and tap again in the air to double hop.',
  squirrel:'You\u2019re a squirrel! Run into a tree trunk to climb it.',
  mole:'You\u2019re a mole! Tap Dig to burrow under the meadow.',
  sparrow:'You\u2019re a sparrow! Swoop low and tap Grab to carry twigs, moss and seeds.',
  snail:'You\u2019re a snail! Slow and steady. Crawl into anything to climb it.',
  fish:'You\u2019re a fish! Blub. Nibble larvae, find shiny pebbles, leap at the surface.',
  firefly:()=>MB.evening()?'You\u2019re a firefly! Tap Glow near others to gather a swarm.':'You\u2019re a sleepy firefly. Tap Wait for dusk to wake up.',
  cat:()=>save.cat.stage==='fly'?'You’re a butterfly! Tap Flap, ride the sparkly breezes.':'You’re a tiny caterpillar! Hold Munch beside big leaves to grow.'};
const seen={};
const touchy=matchMedia('(pointer:coarse)').matches;
function setControls(){document.body.dataset.c=active.id;$('swi').className='av av-'+active.menu().av;$('kbd').textContent=touchy?'':active.keysHint();MB.refreshPad();MB.hud();}
function switchTo(id){
  if(!C[id]||active===C[id])return;active=C[id];camOrb=0;swoop=prefs.calm?0:1.6;if(prefs.calm)snapCam=true;held={};setControls();A.chime([523,659],.1);
  if(!seen[id]){seen[id]=1;const m=intro[id];MB.toast(typeof m==='function'?m():m,3600);}
}

/* ---------- input: joystick, creature buttons, keys ---------- */
const inp={jx:0,jy:0},keys={};let held={},tap={};
const cv=$('c'),joy=$('joy'),knob=$('knob'),pad=$('pad');let joyId=null,joyX=0,joyY=0,orbId=null,orbX=0;
cv.addEventListener('pointerdown',e=>{
  if(!started||paused)return;
  if(e.clientX<innerWidth*.5&&joyId===null){joyId=e.pointerId;joyX=e.clientX;joyY=e.clientY;joy.style.left=joyX+'px';joy.style.top=joyY+'px';joy.classList.remove('hide');knob.style.transform='';$('hintL').classList.add('hide');}
  else if(orbId===null){orbId=e.pointerId;orbX=e.clientX;}
  try{cv.setPointerCapture(e.pointerId)}catch(_){}
});
cv.addEventListener('pointermove',e=>{
  if(e.pointerId===joyId){let dx=e.clientX-joyX,dy=e.clientY-joyY;const d=Math.hypot(dx,dy),m=52;if(d>m){dx*=m/d;dy*=m/d;}knob.style.transform='translate('+dx+'px,'+dy+'px)';inp.jx=dx/m;inp.jy=dy/m;}
  else if(e.pointerId===orbId){camOrb-=(e.clientX-orbX)*.008;orbX=e.clientX;}
});
const endP=e=>{if(e.pointerId===joyId){joyId=null;inp.jx=inp.jy=0;joy.classList.add('hide');}if(e.pointerId===orbId)orbId=null;};
cv.addEventListener('pointerup',endP);cv.addEventListener('pointercancel',endP);
cv.addEventListener('contextmenu',e=>e.preventDefault());
const visActs=()=>active.actions().filter(a=>!a.show||a.show());
let padSig='';
// The button panel is only rebuilt when a creature's set of buttons changes. Buttons that come and go
// (Land, Pop up, Lay eggs…) are shown or hidden in place, and labels update in place, so a button
// you're holding is never swapped out from under your finger.
MB.refreshPad=()=>{
  const acts=active.actions(),sig=active.id+':'+acts.map(a=>a.id).join(',');padSig=sig;
  const rows={};acts.forEach(a=>(rows[a.row||0]=rows[a.row||0]||[]).push(a));
  pad.innerHTML=Object.keys(rows).sort().map(r=>'<div class="prow">'+rows[r].map(a=>'<button data-a="'+a.id+'"'+(a.aria?' aria-label="'+esc(a.aria)+'"':'')+' style="width:'+a.size+'px;height:'+a.size+'px'+(a.color?';--bg:'+a.color:'')+'"'+(a.ring?' class="ring"':'')+'><span>'+a.label+'</span></button>').join('')+'</div>').join('');
  for(const k in held)if(!acts.some(a=>a.id===k))held[k]=false;
  pad.classList.toggle('hide',!touchy||!started);
  padState(acts);
};
function padState(acts){
  for(const a of acts){const b=pad.querySelector('[data-a="'+a.id+'"]');if(!b)continue;
    const show=!a.show||a.show();if(b._show!==show){b._show=show;b.style.display=show?'':'none';if(!show){held[a.id]=false;b.classList.remove('on');}}
    if(b._label!==a.label){b._label=a.label;b.firstElementChild.innerHTML=a.label;}
    if(a.color&&b._color!==a.color){b._color=a.color;b.style.setProperty('--bg',a.color);}
    if(a.ring)b.style.setProperty('--c',Math.round(a.ring()*100)+'%');}
}
pad.addEventListener('pointerdown',e=>{if(!started||paused)return;const b=e.target.closest('button[data-a]');if(!b)return;e.preventDefault();held[b.dataset.a]=true;tap[b.dataset.a]=true;b.classList.add('on');try{b.setPointerCapture(e.pointerId)}catch(_){}});
const rel=e=>{const b=e.target.closest&&e.target.closest('button[data-a]');if(!b)return;held[b.dataset.a]=false;b.classList.remove('on');};
pad.addEventListener('pointerup',rel);pad.addEventListener('pointercancel',rel);pad.addEventListener('lostpointercapture',rel);
addEventListener('keydown',e=>{
  if(!started||paused)return;
  keys[e.code]=1;
  if(e.code==='Space'||e.code==='Tab')e.preventDefault();
  for(const a of visActs())if(a.key&&a.key.includes(e.code)){held[a.id]=true;if(!e.repeat)tap[a.id]=true;}
  if(e.repeat)return;
  if(e.code==='Tab')switchTo(order[(order.indexOf(active.id)+1)%order.length]);
  const n=['Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8','Digit9','Digit0'].indexOf(e.code);if(n>=0)switchTo(order[n]);});
addEventListener('keyup',e=>{keys[e.code]=0;for(const a of active.actions())if(a.key&&a.key.includes(e.code))held[a.id]=false;});
function clearInput(){
  const ids=[joyId,orbId];joyId=orbId=null;
  for(const id of ids)if(id!==null){try{if(cv.hasPointerCapture(id))cv.releasePointerCapture(id);}catch(_){}}
  inp.jx=inp.jy=0;joy.classList.add('hide');knob.style.transform='';
  for(const k in keys)keys[k]=0;held={};tap={};
  pad.querySelectorAll('button.on').forEach(b=>b.classList.remove('on'));
}
addEventListener('blur',clearInput);
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInput();});
const ZERO={turn:0,thr:0,held:{},tap:{}};
function readInput(){
  const kF=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0),kT=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0);
  return {turn:clamp(inp.jx+kT,-1,1),thr:clamp(-inp.jy+kF,-1,1),held,tap};
}

/* soft bee buzz */
let buzzG=null,buzzO=null;
function startBuzz(){if(!A.ac||buzzG)return;try{buzzO=A.ac.createOscillator();buzzO.type='sawtooth';buzzO.frequency.value=150;const f=A.ac.createBiquadFilter();f.type='lowpass';f.frequency.value=480;buzzG=A.ac.createGain();buzzG.gain.value=0;buzzO.connect(f);f.connect(buzzG);buzzG.connect(A.out());buzzO.start();}catch(e){}}

/* ---------- start ---------- */
if(save.found.length||save.honey||save.bugs){const w=$('welcome');w.textContent='Welcome back! Meadow health '+health()+'%.';w.classList.remove('hide');}
if(!touchy)$('ctl').innerHTML='<li><b>W A S D</b>Move and turn</li><li><b>Space</b>Each creature’s main action (hints at the bottom)</li><li><b>Tab or 1\u20139, 0</b>Switch creature, or use the leaf button</li><li><b>J · M · Esc</b>Journal and settings · creature menu · open/close journal</li>';
$('go').onclick=()=>{$('start').classList.add('hide');started=true;A.init();A.setVol(prefs.vol);startBuzz();A.chime([523,659,784]);seen.bee=1;
  if(touchy)$('hintL').classList.remove('hide');$('tr').classList.remove('hide');camOrb=0;setControls();
  MB.toast(save.found.length?'Welcome back! Tap the leaf to switch creatures.':'Find glowing flowers to collect nectar.',3400);};

function resize(){ren.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();}
addEventListener('resize',resize);resize();

/* keep the camera from hiding behind trees, rocks and buildings: pull it in toward the creature */
const ub=new T.Vector3();
function unblock(p,tv){const N=8;for(let i=1;i<=N;i++){ub.lerpVectors(p,tv,i/N);
  for(const c of MB.colliders){if(ub.y>c.top+.4)continue;if(Math.hypot(ub.x-c.x,ub.z-c.z)<c.r+.2){const d=p.distanceTo(tv);tv.lerpVectors(p,tv,Math.max(Math.min(1,2.4/d),(i-1)/N));tv.y=Math.max(tv.y,p.y+1);return;}}}}
/* ---------- loop ---------- */
const clock=new T.Clock();let tt=0;const tv=new T.Vector3(),look=new T.Vector3();
const cN=$('cN'),cH=$('cH'),underEl=$('under');
function loop(){
  const raw=clock.getDelta(),dt=Math.min(raw,.05);tt+=dt;const t=tt;perfTick(raw);
  MB.updateSky(dt);
  if(!paused){const I=started?readInput():ZERO;
    for(const id of order){const c=C[id];c.update(dt,c===active?I:ZERO,started&&c===active);}
    MB.updateWorkers(dt,t);}
  tap={};
  for(const id of order)C[id].anim(dt,t);
  MB.updateFx(dt);
  MB.animWorld(dt,t);
  const p=active.pos;
  if(started&&!paused)for(const pl of places){if(save.found.includes(pl.id))continue;
    const d=pl.d3?p.distanceTo(MB.goldPos):Math.hypot(p.x-pl.x,p.z-pl.z);if(d<pl.r)discover(pl);}
  if(active.hudTick)active.hudTick();
  if(started){const acts=active.actions(),sig=active.id+':'+acts.map(a=>a.id).join(',');if(sig!==padSig)MB.refreshPad();else padState(acts);}
  if(buzzG){const on=started&&!A.muted&&active.id==='bee'&&!paused,th=Math.abs(MB.bee.throttle);
    buzzG.gain.setTargetAtTime(on?.012+.022*th:0,A.ac.currentTime,.1);buzzO.frequency.setTargetAtTime(135+th*45+MB.bee.vy*3,A.ac.currentTime,.1);}

  // camera: each creature brings its own profile
  const cfg=camOf(active);let dist=cfg.dist,hh=cfg.h,lk=cfg.look,fov=cfg.fov||62,minUp=cfg.minUp==null?.7:cfg.minUp;
  if(!started){camOrb=Math.PI+(prefs.calm?.3:Math.sin(t*.2)*.6);dist=6;hh=.6;lk=-2.4;fov=62;}
  else if(cfg.orbit)camOrb+=cfg.orbit*dt;
  else if(orbId===null)camOrb*=Math.exp(-1.2*dt);
  const side=started?(active.camSide!=null?active.camSide:.36):0,cy=active.yaw+camOrb+side;tv.set(p.x+Math.sin(cy)*dist,p.y+hh,p.z+Math.cos(cy)*dist);
  if(active.camAim&&started){const lk2=new T.Vector3();const free=active.camAim(tv,lk2);if(!free){const ch=Math.max(H(tv.x,tv.z),W)+.15;if(tv.y<ch)tv.y=ch;}
    swoop-=dt;cam.position.lerp(tv,1-Math.exp(-(swoop>0?2.2:(free?8:5))*dt));if(!free){const cg=Math.max(H(cam.position.x,cam.position.z),W)+.1;if(cam.position.y<cg)cam.position.y=cg;}look.copy(lk2);
  }else if(cfg.under&&started){ // keep the camera inside the water: pull in from banks, stay under the surface
    let d=dist;for(let k=0;k<8;k++){tv.set(p.x+Math.sin(cy)*d,p.y+hh,p.z+Math.cos(cy)*d);if(MB.wet(tv.x,tv.z))break;d*=.72;}
    tv.y=clamp(tv.y,H(tv.x,tv.z)+.2,W-.08);
    swoop-=dt;cam.position.lerp(tv,1-Math.exp(-(swoop>0?2.2:6)*dt));
    cam.position.y=clamp(cam.position.y,Math.min(H(cam.position.x,cam.position.z)+.15,W-.08),W-.08);
  }else{
  const ch=Math.max(H(tv.x,tv.z),W)+minUp;if(tv.y<ch)tv.y=ch;
  if(started)unblock(p,tv);
  swoop-=dt;cam.position.lerp(tv,1-Math.exp(-(swoop>0?2.2:6)*dt));
  const cg=Math.max(H(cam.position.x,cam.position.z),W)+minUp*.7;if(cam.position.y<cg)cam.position.y=cg;}
  const ug=started&&!!active.isUnder&&active.isUnder();const under=!ug&&cam.position.y<W&&H(cam.position.x,cam.position.z)<W;MB.setUnderwater(under,W-cam.position.y);underEl.classList.toggle('on',under);
  if(snapCam){snapCam=false;cam.position.copy(tv);}
  A.muffle(under||ug);if(MB.updateAmbience)MB.updateAmbience(dt,cam.position,{under,ug,paused:paused||!started});
  cam.layers.set(ug?MB.UNDER_LAYER:0);ren.setClearColor(ug?0x24170e:0x000000);if(ug)MB.setUnderground(active.depth?active.depth():3);
  if(!(active.camAim&&started))look.set(p.x,p.y+lk,p.z);cam.lookAt(look);MB.skyFollow(cam.position);MB.updateWeather(dt,cam.position,under||ug);
  const tf=fov+(cam.aspect<1?12:0);if(Math.abs(cam.fov-tf)>.05){cam.fov+=(tf-cam.fov)*(1-Math.exp(-3*dt));cam.updateProjectionMatrix();}
  // compass: north + this creature's home
  const hm=active.home();cN.style.transform='rotate('+active.yaw+'rad)';
  cH.style.transform='rotate('+(active.yaw-Math.atan2(-(hm.x-p.x),-(hm.z-p.z)))+'rad)';
  ren.render(scene,cam);
}
MB.syncWorkers();MB.checkGoals(true);setControls();applyPrefs();
ren.setAnimationLoop(loop);
$('load').remove();
})();
