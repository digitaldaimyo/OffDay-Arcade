/* Meadow — the snail: slow, sticks to any surface (ground, rocks, trees, the arch, the windmill),
   tucks into its shell to roll downhill, leaves a shimmery trail, and loves the rain. */
(function(){
const MB=window.MB;if(!MB.T)return;
const {T,R,mix,clamp,TAU,W,H,L,scene,mesh,Toon,save,persist,A}=MB;
save.snail=Object.assign({dist:0,rainDist:0,roll:0,arch:false,mill:false,rainbow:false},save.snail);

/* ---------- surface helpers ---------- */
const V=()=>new T.Vector3();
const UP=new T.Vector3(0,1,0);
function tn(x,z,out){const e=.3;return out.set(H(x-e,z)-H(x+e,z),2*e,H(x,z-e)-H(x,z+e)).normalize();}
const ray=new T.Raycaster(),m4=new T.Matrix4(),nm=new T.Matrix3();
let near=[],nearT=0;
const bs=new T.Sphere();
function refreshNear(p){near=MB.climb.filter(o=>{if(o.isInstancedMesh)return true;if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();bs.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);return bs.center.distanceTo(p)<bs.radius+6;});}
function hit(o,d,far){
  if(!near.length)return null;ray.set(o,d);ray.near=0;ray.far=far;
  const hs=ray.intersectObjects(near,false);if(!hs.length)return null;const h=hs[0];if(!h.face)return null;
  const n=h.face.normal.clone();
  if(h.object.isInstancedMesh){h.object.getMatrixAt(h.instanceId,m4);m4.premultiply(h.object.matrixWorld);}else m4.copy(h.object.matrixWorld);
  nm.getNormalMatrix(m4);n.applyMatrix3(nm).normalize();if(n.dot(d)>0)n.negate();
  return {p:h.point.clone(),n};
}
function proj(v,n,out){return out.copy(v).addScaledVector(n,-v.dot(n));}

/* ---------- shimmery trail ---------- */
const TMAX=500,trail=new T.InstancedMesh((()=>{const g=new T.CircleGeometry(.07,10);g.rotateX(-Math.PI/2);return g})(),new T.MeshBasicMaterial({color:0xf2f8ff,transparent:true,opacity:.5,depthWrite:false}),TMAX);
trail.frustumCulled=false;trail.count=0;scene.add(trail);let tI=0,tLast=V();const to=new T.Object3D();
function dropTrail(p,n){to.position.copy(p).addScaledVector(n,.012);to.quaternion.setFromUnitVectors(UP,n);to.scale.setScalar(.8+Math.random()*.5);to.updateMatrix();trail.setMatrixAt(tI%TMAX,to.matrix);tI++;trail.count=Math.min(tI,TMAX);trail.instanceMatrix.needsUpdate=true;}

/* ---------- the snail ---------- */
const g=new T.Group();scene.add(g);
// roll pivot sits at the centre of the shell, so tucking in spins the shell around itself
const roll=new T.Group();roll.position.set(0,.21,.05);g.add(roll);const off=new T.Group();off.position.set(0,-.21,-.05);roll.add(off);
const bm=new T.Group();bm.scale.setScalar(.42);off.add(bm);
let shell,head,eyes=[],stalks=[],foot,glint;
{
  // glossy body that catches the light
  const skin=new T.MeshPhongMaterial({color:0xf2d4c8,shininess:70,specular:0x8a7a74}),blk=Toon(0x1f1a17),wht=Toon(0xffffff);
  foot=mesh(new T.SphereGeometry(.5,20,12),skin,0,.12,0,bm);foot.scale.set(.62,.32,1.2);
  mesh(new T.SphereGeometry(.5,16,8),new T.MeshPhongMaterial({color:0xe7c0b2,shininess:40}),0,.04,.05,bm).scale.set(.66,.12,1.24); // skirt
  head=new T.Group();head.position.set(0,.3,-.5);bm.add(head);
  mesh(new T.SphereGeometry(.24,16,12),skin,0,0,0,head);
  [-1,1].forEach(s=>{const st=new T.Group();st.position.set(s*.1,.15,-.04);st.rotation.set(-.25,0,-s*.25);head.add(st);stalks.push({st,s});
    mesh(new T.CylinderGeometry(.035,.045,.38,6),skin,0,.19,0,st);const e=new T.Group();e.position.y=.4;st.add(e);
    mesh(new T.SphereGeometry(.085,10,8),wht,0,0,0,e);mesh(new T.SphereGeometry(.05,8,6),blk,0,0,-.05,e);mesh(new T.SphereGeometry(.018,6,4),wht,.02,.025,-.09,e);eyes.push(e);
    mesh(new T.SphereGeometry(.05,8,6),Toon(0xff9db0),s*.15,-.04,-.17,head).scale.set(1,.6,.5);
    const tn2=mesh(new T.CylinderGeometry(.02,.03,.14,5),skin,s*.09,-.08,-.2,head);tn2.rotation.set(-1.2,0,s*.3);}); // little lower feelers
  mesh(new T.TorusGeometry(.07,.016,6,12,Math.PI),blk,0,-.05,-.22,head).rotation.z=Math.PI;
  // a real coiled shell: a chain of shrinking spheres along a spiral, in caramel and cream bands
  shell=new T.Group();shell.position.set(0,.5,.14);bm.add(shell);
  // one smooth tube along a tightening spiral, tapering as it coils, striped caramel and cream
  class Coil extends T.Curve{getPoint(t,o=new T.Vector3()){const a=t*TAU*2.3,r=.34*(1-.86*t);return o.set(.04+t*.17,-Math.cos(a)*r,Math.sin(a)*r);}}
  const coil=new Coil(),TS=120,RS=12,tg=new T.TubeGeometry(coil,TS,1,RS,false);
  const pos=tg.attributes.position,cols=[],c=new T.Vector3(),v=new T.Vector3(),ca=new T.Color(0xd98a5f),cb=new T.Color(0xf6cf9a),cc=new T.Color(0xb86a45);
  for(let i=0;i<=TS;i++){const t=i/TS,rad=.21*(1-.8*t)+.02;coil.getPointAt(t,c);
    const band=Math.sin(t*TAU*7),col=band>.55?cb:band<-.8?cc:ca;
    for(let j=0;j<=RS;j++){const k=i*(RS+1)+j;v.fromBufferAttribute(pos,k).sub(c).multiplyScalar(rad).add(c);pos.setXYZ(k,v.x,v.y,v.z);cols.push(col.r,col.g,col.b);}}
  tg.setAttribute('color',new T.Float32BufferAttribute(cols,3));tg.computeVertexNormals();
  mesh(tg,new T.MeshToonMaterial({vertexColors:true}),0,0,0,shell);
  mesh(new T.SphereGeometry(1,14,10),Toon(0xd98a5f),-.02,0,0,shell).scale.set(.2,.3,.3);
  glint=new T.Sprite(new T.SpriteMaterial({map:MB.tex.glow,color:0xffffff,transparent:true,opacity:.0,depthWrite:false,blending:T.AdditiveBlending}));glint.scale.setScalar(.35);glint.position.set(.25,.25,-.05);shell.add(glint);
}
MB.blink(eyes);
const shim=[];for(let i=0;i<10;i++){const sp=new T.Sprite(new T.SpriteMaterial({map:MB.tex.glow,color:0xeaf4ff,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));sp.scale.setScalar(.18);scene.add(sp);shim.push({sp,t:1});}
let shimI=0,shimT=0;
const sn={id:'snail',name:'Snail',rollAng:0,pos:V(),n:UP.clone(),f:new T.Vector3(0,0,-1),mode:'ground',vy:0,vel:V(),tucked:false,tuck:0,yaw:0,hint:{},crawl:0,rollStart:null,
  q:new T.Quaternion(),cam:{fov:68}};
{const x=L.AX+6,z=L.AZ-6;sn.pos.set(x,H(x,z),z);sn.f.set(L.AX-x,0,L.AZ-z).normalize();tn(x,z,sn.n);proj(sn.f,sn.n,sn.f).normalize();}
sn.home=()=>save.snail.arch?{x:L.MX,z:L.MZ}:{x:L.AX,z:L.AZ};
function say(k,m,ms){if(!sn.hint[k]){sn.hint[k]=1;MB.toast(m,ms||3200);}}
const tmp=V(),tmp2=V(),dir=V(),o=V();

function toGround(){const s=sn,old=s.n.clone();s.mode='ground';s.pos.y=H(s.pos.x,s.pos.z);tn(s.pos.x,s.pos.z,s.n);proj(s.f,s.n,tmp);if(tmp.lengthSq()<.01)proj(old,s.n,tmp);if(tmp.lengthSq()<.0001)tmp.set(0,0,-1);s.f.copy(tmp.normalize());}
function attach(h,sign){const s=sn,old=s.n.clone();s.pos.copy(h.p);s.n.copy(h.n);proj(old,s.n,tmp);if(tmp.lengthSq()<.0001)proj(s.f,s.n,tmp);s.f.copy(tmp.normalize()).multiplyScalar(sign);s.mode='mesh';A.sweep(500,650,.06,'sine',.03);}
function fall(){sn.mode='fall';sn.vy=0;}

sn.update=function(dt,I,active){
  const s=sn,p=s.pos;
  nearT-=dt;if(nearT<=0){nearT=.4;refreshNear(p);}
  if(s.mode==='fall'){s.vy-=14*dt;p.y+=s.vy*dt;const gy=H(p.x,p.z);if(p.y<=gy){toGround();A.sweep(240,140,.12,'sine',.08);if(active)MB.toast('Plop!',900);}return;}
  if(!active){if(s.mode==='ground')p.y=H(p.x,p.z);return;}
  const rain=MB.weather?MB.weather.rain:0;
  // shell: tuck in; on the ground you roll downhill, on a wall you drop off
  const want=!!I.held.shell;
  if(want&&!s.tucked){s.tucked=true;A.sweep(500,300,.1,'sine',.05);if(s.mode==='mesh'){fall();return;}s.vel.set(0,0,0);s.rollStart=p.clone();say('roll','Tucked in! On a slope you’ll roll downhill.',2600);}
  if(!want&&s.tucked){s.tucked=false;s.vel.set(0,0,0);s.rollStart=null;}
  if(I.tap.sniff){MB.callRain();MB.toast('Sniff sniff… rain is on the way!',2400);}
  if(s.tucked){
    const e=.4,gx=(H(p.x-e,p.z)-H(p.x+e,p.z))/(2*e),gz=(H(p.x,p.z-e)-H(p.x,p.z+e))/(2*e);
    s.vel.x+=gx*14*dt;s.vel.z+=gz*14*dt;s.vel.multiplyScalar(1-dt*.9);
    const sp=Math.hypot(s.vel.x,s.vel.z);if(sp>.15){tmp.set(s.vel.x,0,s.vel.z);proj(tmp,s.n,s.f).normalize();}s.rollAng-=sp*dt/.18;
    const nx=p.x+s.vel.x*dt,nz=p.z+s.vel.z*dt;
    if(H(nx,nz)<W+.02){s.vel.multiplyScalar(-.3);}else{p.x=nx;p.z=nz;}
    MB.keepIn(p);MB.collide(p,.2);p.y=H(p.x,p.z);tn(p.x,p.z,s.n);
    s.yaw=Math.atan2(-s.f.x,-s.f.z);
    if(s.rollStart){const d=Math.hypot(p.x-s.rollStart.x,p.z-s.rollStart.z);if(d>save.snail.roll+.3){save.snail.roll=Math.round(d*10)/10;persist();MB.hud();MB.checkGoals();}}
    return;
  }
  // steer: turn around the surface normal
  s.f.applyAxisAngle(s.n,-I.turn*1.8*dt);proj(s.f,s.n,s.f).normalize();
  const spd=(.55+.75*rain)*I.thr,step=Math.abs(spd*dt),sign=Math.sign(spd);
  if(step>0){
    dir.copy(s.f).multiplyScalar(sign);
    // a wall right ahead? climb onto it
    o.copy(p).addScaledVector(s.n,.05);const w=hit(o,dir,step+.2);
    // a surface right ahead: climb onto it. A downward-facing one is only a real overhang (roof eaves, ledges)
    // if the wall we're on doesn't simply continue past it, which is what happens at seams between stacked stones.
    let ok=w&&w.n.dot(s.n)<.75&&sign>0;
    if(ok&&w.n.y<-.3){o.copy(p).addScaledVector(dir,step+.25).addScaledVector(s.n,.3);tmp2.copy(s.n).negate();const cont=hit(o,tmp2,.6);if(cont&&cont.n.dot(s.n)>.8)ok=false;}
    if(ok)attach(w,1);
    else if(s.mode==='ground'){const nx=p.x+dir.x*step,nz=p.z+dir.z*step;
      if(H(nx,nz)<W+.02)say('swim','Snails don’t swim. Try another way!',2200);else{p.x=nx;p.z=nz;}
      p.y=H(p.x,p.z);tn(p.x,p.z,s.n);proj(s.f,s.n,s.f).normalize();}
    else{p.addScaledVector(dir,step);
      o.copy(p).addScaledVector(s.n,.3);dir.copy(s.n).negate();let h=hit(o,dir,.6);
      if(h){p.copy(h.p);s.n.lerp(h.n,.6).normalize();proj(s.f,s.n,s.f).normalize();}
      else{ // wrap over an outside edge
        o.copy(p).addScaledVector(s.n,-.18);dir.copy(s.f).multiplyScalar(-sign);h=hit(o,dir,.5);
        if(h){const old=s.n.clone(),of=s.f.clone();p.copy(h.p);s.n.copy(h.n);
          // crossing an edge head-on: carry on around it. Brushing past an edge sideways: keep the same heading.
          if(Math.abs(of.dot(h.n))>.5){proj(old.negate(),s.n,tmp);if(tmp.lengthSq()>.0001)s.f.copy(tmp.normalize()).multiplyScalar(sign);}
          else{proj(of,s.n,tmp);if(tmp.lengthSq()>.0001)s.f.copy(tmp.normalize());}}
        else if(p.y-H(p.x,p.z)<.25)toGround();else{fall();return;}}
      if(s.mode==='mesh'&&p.y<=H(p.x,p.z)+.03)toGround();
    }
    s.crawl+=step;save.snail.dist+=step;if(rain>.5)save.snail.rainDist+=step;
    if(p.distanceTo(tLast)>.16){dropTrail(p,s.n);tLast.copy(p);}
    if(s.crawl>1){s.crawl=0;persist();MB.hud();MB.checkGoals();}
  }else if(s.mode==='ground'){p.y=H(p.x,p.z);tn(p.x,p.z,s.n);}
  // places to reach
  if(!save.snail.arch&&MB.archTop&&p.distanceTo(MB.archTop)<1.9){save.snail.arch=true;persist();MB.toast('On top of the Mossy Arch!',2400);MB.checkGoals();}
  if(!save.snail.mill&&Math.hypot(p.x-L.MX,p.z-L.MZ)<4.5&&p.y-H(L.MX,L.MZ)>8){save.snail.mill=true;persist();MB.toast('So high up the windmill!',2400);MB.checkGoals();}
  if(!save.snail.rainbow&&MB.weather&&MB.weather.rainbowOn){save.snail.rainbow=true;persist();MB.checkGoals();}
  if(rain>.5)say('rainy','Rain! Snails move faster on wet ground.',2600);
  say('hello','Hi! Crawl into rocks, trees or walls to climb them. Hold Shell to tuck in.',3800);
  s.yaw=Math.abs(s.f.y)<.95?Math.atan2(-s.f.x,-s.f.z):s.yaw;
};
const mx=new T.Matrix4(),zx=V(),xx=V(),tq=new T.Quaternion();
sn.anim=function(dt,t){
  const s=sn;g.position.copy(s.pos);
  zx.copy(s.f).negate();xx.crossVectors(s.n,zx).normalize();zx.crossVectors(xx,s.n).normalize();mx.makeBasis(xx,s.n,zx);tq.setFromRotationMatrix(mx);
  s.q.slerp(tq,1-Math.exp(-10*dt));g.quaternion.copy(s.q);
  if(s.tucked)roll.rotation.x=s.rollAng;else{roll.rotation.x*=Math.exp(-8*dt);s.rollAng=roll.rotation.x;}
  s.tuck=mix(s.tuck,s.tucked?1:0,1-Math.exp(-10*dt));
  // tucking in: eye stalks pull in first, then the head, then the body
  const k1=clamp(s.tuck*2,0,1),k2=clamp(s.tuck*2-.6,0,1);
  stalks.forEach((q,i)=>{q.st.scale.set(1,Math.max(.05,1-k1),1);q.st.rotation.z=-q.s*.25+Math.sin(t*1.7+i*2)*.12*(1-k1);q.st.rotation.x=-.25+Math.sin(t*1.3+i)*.08;});
  head.scale.setScalar(Math.max(.01,1-k2));head.position.z=-.5+k2*.25;foot.scale.set(.62*(1-s.tuck*.6),.32*(1-s.tuck*.3),1.2*(1-s.tuck*.6));
  shell.position.y=.5-s.tuck*.12;
  eyes.forEach((e,i)=>{e.position.y=.4+Math.sin(t*2+i)*.03;});
  glint.material.opacity=.35+.25*Math.sin(t*1.7);
  shimT-=dt;if(shimT<=0&&tLast.lengthSq()>0){shimT=.35;const q=shim[shimI++%shim.length];q.t=0;q.sp.position.copy(tLast).add(V().set((Math.random()-.5)*.3,.04,(Math.random()-.5)*.3));}
  shim.forEach(q=>{if(q.t>=1){q.sp.material.opacity=0;return;}q.t+=dt*.6;q.sp.material.opacity=Math.sin(q.t*Math.PI)*.8;});
  bm.position.y=Math.sin(t*1.5)*.01;
};
sn.camAim=function(out,look){
  const s=sn;
  if(s.mode==='ground'||s.tucked||s.mode==='fall'){const y=s.yaw+.5;out.set(s.pos.x+Math.sin(y)*2.2,s.pos.y+1,s.pos.z+Math.cos(y)*2.2);}
  else out.copy(s.pos).addScaledVector(s.n,1.6).addScaledVector(s.f,-1.1).addScaledVector(UP,.5);
  look.copy(s.pos).addScaledVector(s.n,.2);
};
sn.actions=()=>{const a=[{id:'shell',label:'Shell',size:84,row:1,hold:true,color:'#ffe0c9',key:['Space']}];
  if(MB.weather&&MB.weather.state==='clear')a.unshift({id:'sniff',label:'Sniff for rain',size:76,row:0,color:'#d7e6f5',key:['KeyR']});return a;};
sn.keysHint=()=>'W/S crawl · A/D turn · hold Space shell · R sniff for rain · Tab switch';
sn.menu=()=>({av:'snail',desc:'Climb anything, roll in your shell, love the rain'});
sn.hudHTML=()=>{const r=MB.weather&&MB.weather.state==='rain';
  return '<div class="row"><span class="ico '+(r?'ico-rain':'ico-sun')+'"></span><span>'+(r?'Raining!':'Dry weather')+'</span></div>'
    +'<div class="row"><span class="ico ico-trail"></span><span>Crawled <b>'+Math.floor(save.snail.dist)+'</b> m</span></div>'
    +'<div class="row"><span class="ico ico-up"></span><span>Best roll <b>'+save.snail.roll.toFixed(1)+'</b> m</span></div>';};
sn._hit=hit;sn._near=()=>near;
MB.snail=sn;
})();
