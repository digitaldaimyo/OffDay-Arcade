/* Meadow — weather: rain showers that come and go, grey skies, pond ripples, rain sound, and a rainbow afterwards */
(function(){
const MB=window.MB;if(!MB.T)return;
const {T,R,mix,clamp,TAU,W,H,PX,PZ,scene,A}=MB;

const wx={state:'clear',t:R(200,320),rain:0,rainbow:0,rainbowOn:false};MB.weather=wx;
MB.callRain=()=>{if(wx.state==='clear')wx.t=Math.min(wx.t,3);};

/* rain streaks around the camera */
const N=700,BX=36,BY=22,pos=new Float32Array(N*6),off=[];
for(let i=0;i<N;i++){off.push([R(-BX/2,BX/2),R(0,BY),R(-BX/2,BX/2)]);}
const rg=new T.BufferGeometry();rg.setAttribute('position',new T.BufferAttribute(pos,3));
const rainLines=new T.LineSegments(rg,new T.LineBasicMaterial({color:0xd6e6f5,transparent:true,opacity:0,depthWrite:false}));rainLines.frustumCulled=false;scene.add(rainLines);

/* rainbow: soft arcs in the north sky */
const rainbow=new T.Group();rainbow.position.set(0,-30,-125);scene.add(rainbow);
[0xff6b6b,0xffa14f,0xffe066,0x7fd86f,0x6fc2ff,0x8f8dff,0xc49bff].forEach((c,i)=>{
  const m=new T.Mesh(new T.TorusGeometry(88-i*2.4,1.4,6,90,Math.PI),new T.MeshBasicMaterial({color:c,transparent:true,opacity:0,fog:false,depthWrite:false}));rainbow.add(m);});

/* rain sound: a soft looping hiss */
let rs=null;
function rainSound(){if(rs||!A.ac)return;try{const ac=A.ac,n=ac.sampleRate*2,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
  const s=ac.createBufferSource();s.buffer=b;s.loop=true;const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=1400;f.Q.value=.6;const g=ac.createGain();g.gain.value=0;s.connect(f);f.connect(g);g.connect(ac.destination);s.start();rs=g;}catch(e){}}

const grey=new T.Color(0x9aa8b6),greyH=new T.Color(0xc5cdd5),greyN=new T.Color(0x2a3442),cg=new T.Color(),cw=new T.Color(0xffffff),cgr=new T.Color(0x9aa3ad);
let ripT=0;
MB.updateWeather=function(dt,camPos,under){
  wx.t-=dt;
  if(wx.t<=0){
    if(wx.state==='clear'){wx.state='rain';wx.t=R(70,110);MB.toast&&MB.toast('Pitter-patter… it’s raining!',2600);MB.hud&&MB.hud();}
    else{wx.state='clear';wx.t=R(240,420);if(MB.tod.day>.5){wx.rainbow=45;MB.toast&&MB.toast('Look north. A rainbow!',3000);}MB.hud&&MB.hud();}
  }
  const target=wx.state==='rain'?1:0;wx.rain+=clamp(target-wx.rain,-dt*.25,dt*.25);const k=wx.rain;
  // greyer sky, dimmer light
  if(k>0){const u=MB.skyMat.uniforms,c=cg.copy(grey).lerp(greyN,MB.tod.night);
    u.top.value.lerp(c,k*.75);u.hor.value.lerp(cg.copy(greyH).lerp(greyN,MB.tod.night),k*.7);if(!under)scene.fog.color.copy(u.hor.value);
    MB.hemi.intensity*=1-.3*k;MB.sunLight.intensity*=1-.55*k;if(!under){scene.fog.far=mix(250,140,k);}}
  MB.cloudMat.color.copy(cw).lerp(cgr,k);
  // streaks
  rainLines.visible=k>.01&&!under;
  if(rainLines.visible){rainLines.material.opacity=.55*k;
    const fall=20*dt;for(let i=0;i<N;i++){const o=off[i];o[1]-=fall;if(o[1]<0)o[1]+=BY;
      const x=camPos.x+o[0],y=camPos.y-6+o[1],z=camPos.z+o[2],j=i*6;pos[j]=x;pos[j+1]=y;pos[j+2]=z;pos[j+3]=x+.05;pos[j+4]=y-.55;pos[j+5]=z+.02;}
    rg.attributes.position.needsUpdate=true;
    ripT-=dt;if(ripT<=0){ripT=.12/k;const a=Math.random()*TAU,r=Math.sqrt(Math.random())*11;const x=PX+Math.cos(a)*r,z=PZ+Math.sin(a)*r;if(H(x,z)<W-.1)MB.ripple(x,z,.5);}}
  if(A.ac&&!rs)rainSound();
  if(rs)rs.gain.setTargetAtTime(A.muted?0:k*(under?.02:.06),A.ac.currentTime,.3);
  // rainbow after a daytime shower
  if(wx.rainbow>0)wx.rainbow-=dt;
  const rb=wx.rainbow>0?Math.min(1,(45-wx.rainbow)/4,wx.rainbow/6)*(1-k)*MB.tod.day:0;wx.rainbowOn=rb>.3;
  rainbow.visible=rb>.01;if(rainbow.visible)rainbow.children.forEach(m=>m.material.opacity=.42*rb);
  rainbow.position.x=camPos.x*.6;
};
})();
