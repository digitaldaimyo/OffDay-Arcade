/* Meadow — the valley: sky & day/night, terrain, water, plants, landmarks, ambient life */
(function(){
const MB=window.MB;if(!MB.T)return;
const {T,R,pick,ss,mix,clamp,TAU,W,PX,PZ,sx,H,slope,L,free,scene,M,Toon,mesh,inst,flowerGeo,tex}=MB;
const ani=MB.ani,colliders=MB.colliders,CL=o=>{MB.climb.push(o);return o;};

/* ---------- sky, light, day & night ---------- */
const hemi=new T.HemisphereLight(0xfff7e6,0x8fb877,.66);scene.add(hemi);
const sun=new T.DirectionalLight(0xfff1d6,.75);scene.add(sun);
const sky=new T.Mesh(new T.SphereGeometry(500,24,12),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
  uniforms:{top:{value:new T.Color(0x6fc0f2)},hor:{value:new T.Color(0xe4f3ff)}},
  vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform vec3 top;uniform vec3 hor;varying vec3 vP;void main(){float h=max(normalize(vP).y,0.);gl_FragColor=vec4(mix(hor,top,pow(h,.55)),1.);}'}));
scene.add(sky);
MB.skyMat=sky.material;MB.hemi=hemi;MB.sunLight=sun;
const sunSpr=new T.Sprite(new T.SpriteMaterial({map:tex.sun,fog:false,depthWrite:false,transparent:true}));sunSpr.scale.setScalar(90);scene.add(sunSpr);
const moonSpr=new T.Sprite(new T.SpriteMaterial({map:tex.moon,fog:false,depthWrite:false,transparent:true}));moonSpr.scale.setScalar(45);scene.add(moonSpr);
const stars=(()=>{const n=500,p=new Float32Array(n*3);for(let i=0;i<n;i++){const a=R(0,TAU),y=R(.08,1),r=Math.sqrt(1-y*y);p.set([Math.cos(a)*r*420,y*420,Math.sin(a)*r*420],i*3);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));
  const s=new T.Points(g,new T.PointsMaterial({color:0xffffff,size:2,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false}));scene.add(s);return s})();
const C=h=>new T.Color(h);
const K={topD:C(0x6fc0f2),topK:C(0x8f8fd2),topN:C(0x1e2c5a),horD:C(0xe4f3ff),horK:C(0xffb88f),horN:C(0x3a4d80),
  hemD:C(0xfff7e6),hemN:C(0x9fb2ff),sunD:C(0xfff1d6),sunK:C(0xffa866),moon:C(0xb8c8ff),polD:C(0xfff4c4),polN:C(0xd8ff6a)};
const tod={p:.08,h:1,day:1,dusk:0,night:0,sunDir:new T.Vector3()};MB.tod=tod;
const c1=new T.Color(),c2=new T.Color(),c3=new T.Color();
function blend(out,a,b,c){out.setRGB(a.r*tod.day+b.r*tod.dusk+c.r*tod.night,a.g*tod.day+b.g*tod.dusk+c.g*tod.night,a.b*tod.day+b.b*tod.dusk+c.b*tod.night);return out}
MB.evening=()=>tod.dusk+tod.night>.4;
const uwC=new T.Color(0x2f8fa8),uwN=new T.Color(0x123a52);
const uwD=new T.Color(0x0e3a55);
MB.setUnderwater=(on,depth)=>{if(on){const k=clamp(((depth||0)-1)/4,0,1);scene.fog.color.copy(uwC).lerp(uwD,k*.8).lerp(uwN,tod.night);scene.fog.near=.5;scene.fog.far=24-k*8;}else{scene.fog.near=70;scene.fog.far=250;}};
const ugC=new T.Color(0x2a1c12);
const ugL=new T.Color(0x8a6a48);
// underground fog warms and lightens near the surface, as if daylight seeps in
MB.setUnderground=(depth)=>{const k=ss(2.4,.8,depth==null?3:depth);scene.fog.color.copy(ugC).lerp(ugL,k*.75);scene.fog.near=.4;scene.fog.far=11+k*5;};
MB.skipToDusk=()=>{if(!(MB.evening()&&Math.cos(tod.p*TAU)<0))tod.fast=true;};
MB.updateSky=function(dt){
  tod.p=(tod.p+dt*(tod.fast?40:1)/420)%1;const a=tod.p*TAU,h=Math.sin(a)+.25;tod.h=h;if(tod.fast&&MB.evening()&&Math.cos(a)<0&&tod.dusk>.6)tod.fast=false;
  tod.day=ss(.05,.45,h);tod.night=ss(.05,-.3,h);tod.dusk=Math.max(0,1-tod.day-tod.night);
  tod.sunDir.set(Math.cos(a)*.85,Math.sin(a),.35).normalize();
  blend(sky.material.uniforms.top.value,K.topD,K.topK,K.topN);
  blend(c1,K.horD,K.horK,K.horN);sky.material.uniforms.hor.value.copy(c1);scene.fog.color.copy(c1);
  hemi.intensity=.22+.44*tod.day+.18*tod.dusk;hemi.color.copy(K.hemD).lerp(K.hemN,tod.night);
  const up=tod.sunDir.y>-.05;
  sun.position.copy(tod.sunDir).multiplyScalar(up?80:-80);if(sun.position.y<15)sun.position.y=15;
  sun.color.copy(K.sunD).lerp(K.sunK,tod.dusk).lerp(K.moon,tod.night);sun.intensity=.75*tod.day+.5*tod.dusk+.2*tod.night;
  stars.material.opacity=tod.night;
  sunSpr.material.opacity=ss(-.15,.05,tod.sunDir.y);moonSpr.material.opacity=ss(.15,-.05,tod.sunDir.y);
  if(ani.windows)ani.windows.emissiveIntensity=tod.night+tod.dusk*.5;
  if(MB.pollen){const m=MB.pollen.material;m.color.copy(K.polD).lerp(K.polN,tod.night);m.size=.28+.25*tod.night;m.opacity=.75+.25*tod.night;}
};
MB.skyFollow=function(camPos){sky.position.copy(camPos);stars.position.copy(camPos);sunSpr.position.copy(camPos).addScaledVector(tod.sunDir,380);moonSpr.position.copy(camPos).addScaledVector(tod.sunDir,-380);};

/* ---------- terrain & water ---------- */
{
  const g=new T.PlaneGeometry(340,340,130,130);g.rotateX(-Math.PI/2);
  const p=g.attributes.position,col=[];const c=new T.Color(),k=new T.Color();
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),h=H(x,z);p.setY(i,h);const sl=slope(x,z);
    c.set(0x9ad86f).lerp(k.set(0x7fca62),.5+.5*Math.sin(x*.3)*Math.cos(z*.27));
    if(h<W+.45)c.lerp(k.set(0xeadba4),ss(W+.45,W+.05,h));
    if(h<W-.2)c.set(0xc9b98c);
    c.lerp(k.set(0x67ad56),ss(5,14,h));
    if(h>3)c.lerp(k.set(0xb5a6c8),Math.max(ss(16,24,h),ss(1.1,1.8,sl)*.8));
    c.lerp(k.set(0xfcf7ff),ss(30,35,h));
    const j=1+(MB.rnd()-.5)*.06;col.push(c.r*j,c.g*j,c.b*j);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();
  scene.add(new T.Mesh(g,new T.MeshPhongMaterial({vertexColors:true,flatShading:true,shininess:0,specular:0})));
  const wm=new T.Mesh(new T.PlaneGeometry(340,340),new T.MeshLambertMaterial({color:0x72c9ee,transparent:true,opacity:.82,side:T.DoubleSide}));
  wm.rotation.x=-Math.PI/2;wm.position.y=W;scene.add(wm);
}
const fallTex=(()=>{const c=document.createElement('canvas');c.width=32;c.height=128;const g=c.getContext('2d');g.fillStyle='#8fd8f7';g.fillRect(0,0,32,128);g.fillStyle='rgba(255,255,255,.75)';for(let i=0;i<22;i++){g.fillRect(Math.random()*30,Math.random()*128,2+Math.random()*3,8+Math.random()*20)}const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;return t})();
{
  const N=48,pos=[],uv=[],idx=[];
  for(let i=0;i<=N;i++){const z=-84+i*(28/N),x=sx(z),y=H(x,z)+.28;pos.push(x-1.4,y,z,x+1.4,y,z);uv.push(0,i/N*7,1,i/N*7);if(i<N){const a=i*2;idx.push(a,a+2,a+1,a+1,a+2,a+3);}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  scene.add(new T.Mesh(g,new T.MeshBasicMaterial({map:fallTex,side:T.DoubleSide,transparent:true,opacity:.92})));
}
const mist=[];for(let i=0;i<7;i++){const s=new T.Sprite(new T.SpriteMaterial({map:tex.glow,color:0xffffff,transparent:true,opacity:.5,depthWrite:false}));s.position.set(L.PoolX+R(-2,2),W+.8,L.PoolZ+R(-2,2));s.userData.ph=R(0,TAU);scene.add(s);mist.push(s);}

/* ripples on water, shared by every creature */
const ripples=[];{const g=new T.RingGeometry(.32,.42,24);g.rotateX(-Math.PI/2);for(let i=0;i<10;i++){const m=new T.Mesh(g,new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false}));m.visible=false;scene.add(m);ripples.push({m,t:1});}}
let rip=0;MB.ripple=(x,z,size)=>{const r=ripples[rip++%ripples.length];r.m.position.set(x,W+.02,z);r.t=0;r.s=size||1;r.m.visible=true;};

/* ---------- plants ---------- */
{
  const trunks=[],crowns=[],pines=[];let n=0;
  for(let i=0;i<700&&n<95;i++){
    const a=R(0,TAU),r=R(16,80),x=Math.cos(a)*r/.92,z=Math.sin(a)*r;
    if(!free(x,z,2)||slope(x,z)>1.3)continue;
    const h=H(x,z),s=R(.85,1.5),pine=r>54||MB.rnd()<.25;n++;
    trunks.push({x,y:h,z,sv:[s,s,s],c:0x8a5a3b});
    if(pine){pines.push({x,y:h+1.4*s,z,s,c:pick([0x4f9e5a,0x5aa863,0x478f52])});pines.push({x,y:h+2.7*s,z,s:s*.72,c:pick([0x5fb06a,0x58a862])});}
    else crowns.push({x,y:h+2.9*s,z,s,ry:R(0,TAU),c:pick([0x74c45e,0x86d16a,0x6bb956,0x9bd66e])});
    colliders.push({x,z,r:1.25*s,top:h+4.3*s});MB.trees.push({x,z,h,s,pine});
  }
  const tg=new T.CylinderGeometry(.22,.34,2,6);tg.translate(0,1,0);
  CL(inst(tg,M(0xffffff),trunks));CL(inst(new T.IcosahedronGeometry(1.7,0),M(0xffffff),crowns));CL(inst(new T.ConeGeometry(1.5,2.8,7),M(0xffffff),pines));
  const grass=[];for(let i=0;i<5000&&grass.length<2600;i++){const a=R(0,TAU),r=Math.sqrt(MB.rnd())*62,x=Math.cos(a)*r,z=Math.sin(a)*r,h=H(x,z);if(h<W+.3||h>12)continue;
    grass.push({x,y:h-.05,z,s:R(.7,1.5),rx:R(-.25,.25),rz:R(-.25,.25),ry:R(0,TAU),c:pick([0x6cbf4e,0x7fcf5c,0x5aaf45,0x92d86a])});}
  const gg=new T.ConeGeometry(.09,.55,3);gg.translate(0,.27,0);MB.grassMesh=inst(gg,M(0xffffff),grass);MB.grassN=grass.length;
  const rocks=[];for(let i=0;i<300&&rocks.length<45;i++){const a=R(0,TAU),r=R(12,75),x=Math.cos(a)*r,z=Math.sin(a)*r;if(!free(x,z,1))continue;const s=R(.3,1.1);rocks.push({x,y:H(x,z)+s*.2,z,s,ry:R(0,TAU),rx:R(0,1),c:pick([0xbdb6c9,0xc9c2d2,0xa9a2b8])});}
  CL(inst(new T.DodecahedronGeometry(1,0),M(0xffffff),rocks));
  const st=[],hd=[],ce=[];
  for(let i=0;i<3000&&hd.length<850;i++){const a=R(0,TAU),r=Math.sqrt(MB.rnd())*54,x=Math.cos(a)*r,z=Math.sin(a)*r;if(!free(x,z))continue;
    const h=H(x,z),ht=R(.35,.75),s=R(.45,.75);st.push({x,y:h,z,sv:[1,ht,1],c:0x5aa845});
    hd.push({x,y:h+ht,z,s,ry:R(0,TAU),rx:R(-.2,.2),c:pick([0xff9ecf,0xffe066,0xffffff,0xc8a2ff,0xff9478,0xa7d8ff,0xffffff])});ce.push({x,y:h+ht+.02,z,s:s*.8,c:0xffd23a});}
  const sg=new T.CylinderGeometry(.025,.03,1,4);sg.translate(0,.5,0);inst(sg,M(0xffffff),st);
  inst(flowerGeo(6,.1,.2),M(0xffffff,{side:T.DoubleSide}),hd);
  const cg=new T.SphereGeometry(.07,6,4);cg.scale(1,.6,1);inst(cg,M(0xffffff),ce);
}
/* nectar flowers */
{
  const st=[],hd=[],ce=[],cols=[0xff7eb6,0xb98aff,0xff8c5a,0x5ec8ff,0xffffff],nf=MB.nectarFl;
  for(let i=0;i<2000&&nf.length<48;i++){const a=R(0,TAU),r=R(4,52),x=Math.cos(a)*r,z=Math.sin(a)*r;
    if(!free(x,z,1))continue;if(nf.some(f=>Math.hypot(f.x-x,f.z-z)<5))continue;
    const h=H(x,z),ht=R(1,1.4);st.push({x,y:h,z,sv:[1.8,ht,1.8],c:0x4e9c3c});
    hd.push({x,y:h+ht,z,s:1.25,ry:R(0,TAU),c:pick(cols)});ce.push({x,y:h+ht+.03,z,s:1.6,c:0xffcf2e});
    const sp=new T.Sprite(new T.SpriteMaterial({map:tex.glow,color:0xfff3a0,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    sp.position.set(x,h+ht+.5,z);sp.scale.setScalar(1.1);scene.add(sp);
    nf.push({x,z,y:h+ht+.3,sp,ready:true,t:0,ph:R(0,TAU),claim:null});}
  const sg=new T.CylinderGeometry(.025,.03,1,5);sg.translate(0,.5,0);inst(sg,M(0xffffff),st);
  inst(flowerGeo(6,.14,.26),M(0xffffff,{side:T.DoubleSide}),hd);
  const cg=new T.SphereGeometry(.09,8,6);cg.scale(1,.6,1);inst(cg,M(0xffffff),ce);
}
MB.takeNectar=f=>{f.ready=false;f.claim=null;f.t=(MB.refillTime?MB.refillTime():45)*(f.loose?.5:1);f.sp.visible=false;};
/* pollen by day, fireflies by night */
{
  const n=420,p=new Float32Array(n*3);
  for(let i=0;i<n;i++){const a=R(0,TAU),r=Math.sqrt(MB.rnd())*55,x=Math.cos(a)*r,z=Math.sin(a)*r;p.set([x,Math.max(H(x,z),W)+R(.8,7),z],i*3);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));
  MB.pollen=new T.Points(g,new T.PointsMaterial({size:.28,map:tex.glow,color:0xfff4c4,transparent:true,depthWrite:false,opacity:.85}));scene.add(MB.pollen);
}
const clouds=[];
{
  const cm=M(0xffffff,{emissive:0x8899aa,emissiveIntensity:.25});MB.cloudMat=cm;const cg=new T.IcosahedronGeometry(1,1);
  for(let i=0;i<16;i++){const g=new T.Group();const n=4+Math.floor(MB.rnd()*4);
    for(let k=0;k<n;k++){const m=mesh(cg,cm,k*2.2-n,R(-.4,.6),R(-1.2,1.2),g);m.scale.setScalar(R(1.8,3.2));}
    g.position.set(R(-160,160),R(38,58),R(-160,160));g.userData.v=R(.6,1.4);scene.add(g);clouds.push(g);}
}

/* ---------- landmarks ---------- */
// old oak + hive
{
  const g=new T.Group();g.position.set(L.OX,H(L.OX,L.OZ)-.2,L.OZ);scene.add(g);
  const bark=M(0x8a5a3b);
  CL(mesh(new T.CylinderGeometry(1.1,1.7,9,7),bark,0,4.5,0,g));
  const br=CL(mesh(new T.CylinderGeometry(.3,.5,5,6),bark,2.1,6.6,0,g));br.rotation.z=-1.05;
  [[0,10.5,0,4.2,0x6cbf5a],[3.2,9.6,1.6,3,0x7acb63],[-3.2,9.8,-1,3.2,0x5fb04f],[1,13,-1.4,2.8,0x86d16a],[-1.4,9.2,3,2.6,0x74c45e],[1.5,10,-3,2.6,0x6cbf5a]]
    .forEach(([x,y,z,s,c])=>{const m=mesh(new T.IcosahedronGeometry(s,0),M(c),x,y,z,g);m.rotation.set(MB.rnd(),MB.rnd(),MB.rnd());});
  const pts=[];for(let i=0;i<=14;i++){const t=i/14;pts.push(new T.Vector2(Math.sin(Math.PI*t)*1.05*(1+.07*Math.cos(t*Math.PI*10))+.02,t*2.3));}
  CL(mesh(new T.LatheGeometry(pts.reverse(),14),Toon(0xf2b33d),4.3,4.4,0,g));
  mesh(new T.CircleGeometry(.3,12),new T.MeshBasicMaterial({color:0x5a3410}),4.3,5.1,1.02,g);
  mesh(new T.CylinderGeometry(.04,.04,1,4),M(0x6b4423),4.3,7.2,0,g);
  MB.hivePos=new T.Vector3(L.OX+4.3,g.position.y+5.4,L.OZ);
  colliders.push({x:L.OX,z:L.OZ,r:2,top:g.position.y+11});
}
// lily pond: pads are spaced so the frog has to leap between them
{
  const pads=MB.pads,inst1=[],lot=[];
  for(let i=0;i<600&&pads.length<20;i++){const a=R(0,TAU),r=R(1.5,12.5),x=PX+Math.cos(a)*r,z=PZ+Math.sin(a)*r;if(H(x,z)>W-.5)continue;
    const s=R(.8,1.3),rr=1.25*s;if(pads.some(p=>Math.hypot(p.x-x,p.z-z)<p.r+rr+1.4))continue;
    pads.push({x,z,r:rr});inst1.push({x,y:W+.03,z,sv:[rr,1,rr],ry:R(0,TAU),c:pick([0x5fae5a,0x6dbd5e,0x58a24f])});
    if(MB.rnd()<.3)lot.push({x:x+rr*.5,y:W+.15,z:z+rr*.2,s:R(.8,1.1),c:pick([0xffa6c9,0xffffff,0xff8fbd])});}
  inst(new T.CylinderGeometry(1,1,.06,14),M(0xffffff),inst1);
  inst(new T.ConeGeometry(.26,.35,6),M(0xffffff),lot);
  // reeds around the shore
  const reeds=[];for(let i=0;i<120;i++){const a=R(0,TAU),r=R(13,16.5),x=PX+Math.cos(a)*r,z=PZ+Math.sin(a)*r,h=H(x,z);if(h<W-.3||h>W+.8)continue;
    reeds.push({x,y:h-.1,z,sv:[1,R(1.2,2.2),1],rz:R(-.15,.15),c:pick([0x6aa84a,0x7dbb55,0x5c9a42])});}
  const rg=new T.CylinderGeometry(.035,.05,1,4);rg.translate(0,.5,0);inst(rg,M(0xffffff),reeds);
  const cat=reeds.filter((_,i)=>i%3===0).map(o=>({x:o.x,y:o.y+o.sv[1]-.15,z:o.z,rz:o.rz,c:0x8a5a3b}));
  inst(new T.CylinderGeometry(.08,.08,.35,6),M(0xffffff),cat);
}
// windmill
{
  const g=new T.Group();g.position.set(L.MX,H(L.MX,L.MZ)-.3,L.MZ);g.rotation.y=Math.atan2(-L.MX,-L.MZ);scene.add(g);
  MB.millTower=CL(mesh(new T.CylinderGeometry(1.6,2.6,9,8),M(0xfff2dc),0,4.5,0,g));
  CL(mesh(new T.ConeGeometry(2.3,2.8,8),M(0xe96b5d),0,10.4,0,g));
  mesh(new T.BoxGeometry(1,1.7,.3),M(0x8a5a3b),0,.85,2.45,g);
  mesh(new T.BoxGeometry(.8,.8,.3),M(0xbfe6ff),0,5.5,1.9,g);
  const hub=new T.Group();hub.position.set(0,8.4,2.2);g.add(hub);
  mesh(new T.CylinderGeometry(.35,.35,.5,8),M(0x8a5a3b),0,0,0,hub).rotation.x=Math.PI/2;
  for(let i=0;i<4;i++){const b=new T.Group();b.rotation.z=i*Math.PI/2;hub.add(b);mesh(new T.BoxGeometry(1.2,5,.1),M(0xf7efe2),.45,3,.2,b);mesh(new T.BoxGeometry(.15,5.6,.15),M(0x9b6a45),0,2.8,.15,b);}
  ani.mill=hub;colliders.push({x:L.MX,z:L.MZ,r:2.9,top:g.position.y+11.5});
}
// cottage (windows glow at night)
{
  const g=new T.Group();g.position.set(L.CX,H(L.CX,L.CZ)-.2,L.CZ);g.rotation.y=Math.atan2(-L.CX,-L.CZ);scene.add(g);
  CL(mesh(new T.BoxGeometry(5,3.2,4),M(0xfdf1d6),0,1.6,0,g));
  const s=new T.Shape();s.moveTo(-3,0);s.lineTo(3,0);s.lineTo(0,2.3);s.closePath();
  const rg=new T.ExtrudeGeometry(s,{depth:5,bevelEnabled:false});rg.translate(0,0,-2.5);rg.rotateY(Math.PI/2);
  CL(mesh(rg,M(0xf08a6b),0,3.2,0,g));
  CL(mesh(new T.BoxGeometry(.7,1.8,.7),M(0xb8735a),-1.2,4.6,.8,g));
  mesh(new T.BoxGeometry(1,1.8,.2),M(0x8a5a3b),0,.9,2.05,g);
  const wmat=M(0xbfe6ff,{emissive:0xffc86a,emissiveIntensity:0});ani.windows=wmat;
  [-1.6,1.6].forEach(x=>{mesh(new T.BoxGeometry(1,.9,.2),wmat,x,1.9,2.05,g);mesh(new T.BoxGeometry(1.1,.3,.35),M(0xff9ecf),x,1.35,2.15,g);});
  const sm=[];const top=new T.Vector3(-1.2,5.6,.8);g.updateMatrixWorld(true);g.localToWorld(top);
  for(let i=0;i<6;i++){const m=new T.Mesh(new T.IcosahedronGeometry(.4,1),new T.MeshLambertMaterial({color:0xffffff,transparent:true,opacity:.7}));scene.add(m);sm.push(m);}
  ani.smoke={sm,top};colliders.push({x:L.CX,z:L.CZ,r:3.6,top:g.position.y+5.6});
}
// fairy ring
{
  const g=new T.Group();g.position.set(L.FX,H(L.FX,L.FZ),L.FZ);scene.add(g);
  const capG=new T.SphereGeometry(.9,12,8,0,TAU,0,Math.PI/2),dotG=new T.SphereGeometry(.12,6,4),stG=new T.CylinderGeometry(.25,.35,1.2,8);
  const under=new T.CircleGeometry(.9,12);under.rotateX(Math.PI/2);
  for(let i=0;i<9;i++){const a=i/9*TAU,s=R(.8,1.5),m=new T.Group();m.position.set(Math.cos(a)*4.6,H(L.FX+Math.cos(a)*4.6,L.FZ+Math.sin(a)*4.6)-g.position.y,Math.sin(a)*4.6);m.scale.setScalar(s);m.rotation.set(R(-.15,.15),R(0,TAU),R(-.15,.15));g.add(m);
    CL(mesh(stG,M(0xfff6ea),0,.6,0,m));CL(mesh(capG,Toon(0xe8504a),0,1.15,0,m));mesh(under,M(0xf8e6d2),0,1.15,0,m);
    for(let k=0;k<5;k++){const t=R(0,TAU),p=R(.35,1.2);mesh(dotG,Toon(0xffffff),Math.sin(p)*Math.cos(t)*.86,1.15+Math.cos(p)*.86,Math.sin(p)*Math.sin(t)*.86,m);}
    const wp=g.position.clone().add(m.position);colliders.push({x:wp.x,z:wp.z,r:.9*s,top:wp.y+1.9*s});MB.mushrooms.push({x:wp.x,z:wp.z,h:wp.y,s});}
  const fl=[];for(let i=0;i<12;i++){const s=new T.Sprite(new T.SpriteMaterial({map:tex.pink,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));s.scale.setScalar(.6);g.add(s);fl.push({s,r:R(.6,3),a:R(0,TAU),v:R(.4,1),h:R(.5,2.5)});}
  ani.fairy=fl;
}
// mossy arch
{
  const g=new T.Group();g.position.set(L.AX,H(L.AX,L.AZ)-.3,L.AZ);g.rotation.y=Math.atan2(-L.AX,-L.AZ);scene.add(g);
  const bx=new T.BoxGeometry(1.3,1.2,1.4),moss=new T.IcosahedronGeometry(.5,0),sc=()=>pick([0xb9b2c6,0xc6bfd2,0xaaa3bb]);
  [-1,1].forEach(s=>{for(let k=0;k<3;k++){const m=CL(mesh(bx,M(sc()),s*3.6,.6+k*1.2,0,g));m.rotation.y=R(-.1,.1);}});
  for(let i=0;i<=8;i++){const a=i/8*Math.PI,m=CL(mesh(bx,M(sc()),Math.cos(a)*3.6,3.6+Math.sin(a)*3.6,0,g));m.rotation.z=a;
    if(i%2===0){const mo=mesh(moss,M(0x7cc760),Math.cos(a)*4.2,3.6+Math.sin(a)*4.2,R(-.3,.3),g);mo.scale.set(1,.45,1.1);mo.rotation.z=a-Math.PI/2;}}
  g.updateMatrixWorld();MB.archTop=new T.Vector3(0,7.8,0);g.localToWorld(MB.archTop);
  [-1,1].forEach(s=>{const v=new T.Vector3(s*3.6,0,0);g.localToWorld(v);colliders.push({x:v.x,z:v.z,r:1.1,top:g.position.y+4});});
}
// sunflower patch
{
  const st=[],pe=[],ce=[];
  for(let i=0;i<400&&pe.length<62;i++){const a=R(0,TAU),r=Math.sqrt(MB.rnd())*9,x=L.SFX+Math.cos(a)*r,z=L.SFZ+Math.sin(a)*r;if(H(x,z)<W+.4)continue;
    if(pe.some(p=>Math.hypot(p.x-x,p.z-z)<1.3))continue;
    const h=H(x,z),ht=R(2.2,3.6),rx=-Math.PI/2+R(.2,.45),ry=R(-.3,.3);
    st.push({x,y:h,z,sv:[1,ht,1],c:0x5a9e3f});pe.push({x,y:h+ht,z,rx,ry,s:R(1,1.25),c:pick([0xffcc1f,0xffd84a,0xffbf1a])});ce.push({x,y:h+ht,z,rx,ry,s:1,c:0x6b4423});}
  const sg=new T.CylinderGeometry(.06,.08,1,5);sg.translate(0,.5,0);inst(sg,M(0xffffff),st);
  [pe,ce].forEach(l=>l.forEach(o=>{const q=new T.Quaternion().setFromEuler(new T.Euler(o.rx,o.ry,0,'YXZ'));const e=new T.Euler().setFromQuaternion(q,'XYZ');o.rx=e.x;o.ry=e.y;o.rz=e.z;}));
  inst(flowerGeo(14,.32,.42),M(0xffffff,{side:T.DoubleSide}),pe);
  inst(new T.CylinderGeometry(.36,.36,.16,12),M(0xffffff),ce);
}
// golden bloom
{
  const g=new T.Group();g.position.set(L.GX,H(L.GX,L.GZ),L.GZ);scene.add(g);
  mesh(new T.CylinderGeometry(.06,.09,1.4,6),M(0x5a9e3f),0,.7,0,g);
  const head=new T.Group();head.position.y=1.45;g.add(head);
  const p=mesh(flowerGeo(8,.25,.45),new T.MeshLambertMaterial({color:0xffd23a,emissive:0xb07a00,emissiveIntensity:.6,side:T.DoubleSide}),0,0,0,head);p.scale.setScalar(1.5);
  mesh(new T.SphereGeometry(.28,12,8),Toon(0xfff2a8),0,.05,0,head);
  const gl=new T.Sprite(new T.SpriteMaterial({map:tex.glow,color:0xffe27a,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));gl.position.y=1.5;gl.scale.setScalar(5);g.add(gl);
  ani.gold={head,gl};MB.goldPos=g.position.clone();
}
/* butterflies (ambient for now) */
const flies=[];
{
  const wg=new T.PlaneGeometry(.5,.42);wg.translate(.25,0,0);wg.rotateX(-Math.PI/2);
  for(let i=0;i<12;i++){const a=R(0,TAU),r=R(8,46),cx=Math.cos(a)*r,cz=Math.sin(a)*r;if(H(cx,cz)<W)continue;
    const g=new T.Group();g.rotation.order='YXZ';scene.add(g);const wm=new T.MeshLambertMaterial({color:pick([0xffa6d8,0x9fd3ff,0xfff07a,0xffb36b,0xd2b0ff]),side:T.DoubleSide});
    const Lw=new T.Group(),Rw=new T.Group();g.add(Lw,Rw);mesh(wg,wm,0,0,0,Rw);mesh(wg,wm,0,0,0,Lw).scale.x=-1;
    mesh(new T.CylinderGeometry(.04,.04,.4,5),M(0x4a2e12),0,0,0,g).rotation.x=Math.PI/2;
    flies.push({g,L:Lw,R:Rw,cx,cz,a:R(.2,.5),b:R(.2,.5),ph:R(0,TAU),r:R(2,6)});}
}

/* ---------- per-frame world motion ---------- */
MB.animWorld=function(dt,t){
  ani.mill.rotation.z+=dt*.7;
  ani.smoke.sm.forEach((m,i)=>{const p=(t*.25+i/6)%1;m.position.set(ani.smoke.top.x+Math.sin(p*5+i)*.4,ani.smoke.top.y+p*5,ani.smoke.top.z+p*1.2);m.scale.setScalar(.5+p*1.4);m.material.opacity=.7*(1-p);});
  ani.fairy.forEach(f=>{f.a+=f.v*dt;f.s.position.set(Math.cos(f.a)*f.r,f.h+Math.sin(t*2+f.a)*.4,Math.sin(f.a)*f.r);f.s.material.opacity=.6+.4*Math.sin(t*4+f.a*3);});
  ani.gold.head.rotation.y+=dt*.6;ani.gold.gl.scale.setScalar(4.5+Math.sin(t*2)*.7);
  fallTex.offset.y-=dt*1.6;
  mist.forEach(m=>{m.scale.setScalar(2.2+Math.sin(t*1.3+m.userData.ph)*.7);m.material.opacity=.3+.15*Math.sin(t+m.userData.ph);});
  clouds.forEach(c=>{c.position.x+=c.userData.v*dt;if(c.position.x>170)c.position.x=-170;});
  MB.pollen.rotation.y+=dt*.01;MB.pollen.position.y=Math.sin(t*.5)*.3;
  for(const f of MB.nectarFl){if(!f.ready){f.t-=dt;if(f.t<=0){f.ready=true;f.sp.visible=true;}}else{f.sp.scale.setScalar(1+Math.sin(t*3+f.ph)*.25);f.sp.material.opacity=1-MB.tod.night*(f.lit?0:.72);}}
  ripples.forEach(r=>{if(r.t>=1)return;r.t=Math.min(1,r.t+dt*.9);r.m.scale.setScalar((1+r.t*5)*r.s);r.m.material.opacity=.7*(1-r.t);if(r.t>=1)r.m.visible=false;});
  flies.forEach(b=>{const p=t*.6+b.ph,x=b.cx+Math.sin(p*b.a*2)*b.r,z=b.cz+Math.cos(p*b.b*2)*b.r,y=Math.max(H(x,z),W)+1.3+Math.sin(p*3)*.5;
    const dx=x-b.g.position.x,dz=z-b.g.position.z;if(dx||dz)b.g.rotation.y=Math.atan2(-dx,-dz);b.g.position.set(x,y,z);const f=Math.sin(t*14+b.ph)*.9;b.R.rotation.z=f;b.L.rotation.z=-f;});
};
})();
