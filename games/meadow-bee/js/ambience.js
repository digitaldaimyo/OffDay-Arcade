/* Meadow — ambience: a soft sound bed that follows the camera.
   Wind that swells with height, the stream and Whisper Falls when near, birdsong by day,
   crickets and distant frogs at night. Everything is synthesized; nothing to download. */
(function(){
const MB=window.MB;if(!MB.T)return;
const {A,clamp,sx,L,PX,PZ,prefs}=MB;
let amb=null;

function loopNoise(ac,secs,brown){
  const n=Math.floor(ac.sampleRate*secs),b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);let last=0;
  for(let i=0;i<n;i++){const w=Math.random()*2-1;if(brown){last=(last+.02*w)/1.02;d[i]=last*3.5;}else d[i]=w;}
  const f=Math.floor(ac.sampleRate*.25);for(let i=0;i<f;i++){const k=i/f;d[n-f+i]=d[n-f+i]*(1-k)+d[i]*k;} // seamless loop
  const s=ac.createBufferSource();s.buffer=b;s.loop=true;return s;
}
function build(){
  const ac=A.ac;
  const wind=loopNoise(ac,5,true),wf=ac.createBiquadFilter();wf.type='lowpass';wf.frequency.value=420;const windG=ac.createGain();windG.gain.value=0;
  wind.connect(wf);wf.connect(windG);windG.connect(A.out());wind.start();
  const water=loopNoise(ac,3,false),bf=ac.createBiquadFilter();bf.type='bandpass';bf.frequency.value=1100;bf.Q.value=.7;
  const bf2=ac.createBiquadFilter();bf2.type='lowpass';bf2.frequency.value=2400;const waterG=ac.createGain();waterG.gain.value=0;
  water.connect(bf);bf.connect(bf2);bf2.connect(waterG);waterG.connect(A.out());water.start();
  amb={windG,wf,waterG,bf,bird:3,cricket:1,frog:6};
}
function chirp(vol){const n=2+Math.floor(Math.random()*4),f=2600+Math.random()*1800,up=Math.random()<.5;
  for(let i=0;i<n;i++){const a=f*(1+(Math.random()-.5)*.15);A.sweep(up?a*.8:a*1.25,up?a*1.25:a*.8,.07+Math.random()*.05,'sine',vol,i*(.09+Math.random()*.05));}}
function crickets(vol){const f=4100+Math.random()*500;for(let i=0;i<3;i++)A.sweep(f,f*.98,.035,'triangle',vol,i*.055);}

MB.updateAmbience=function(dt,cp,o){
  if(!A.ac)return;if(!amb){try{build();}catch(e){return;}}
  const t=A.ac.currentTime,on=A.ok()&&prefs.amb&&!o.paused,dull=o.under||o.ug;
  const ev=MB.evening(),rain=MB.weather?MB.weather.rain:0;
  amb.tick=(amb.tick||0)+dt;const upd=amb.tick>=.25;if(upd)amb.tick=0; // ease the sound bed a few times a second, not every frame
  if(upd){
  // wind: stronger up high, a slow swell, quiet under water and soil
  const alt=clamp((cp.y-2)/30,0,1),sw=.5+.5*Math.sin(t*.11)*Math.sin(t*.037+1);
  amb.windG.gain.setTargetAtTime(on?(dull?.01:(.025+.05*alt+.025*sw+.02*rain)):0,t,.4);
  amb.wf.frequency.setTargetAtTime(300+600*alt+200*sw,t,.5);
  // running water: nearest point on the stream, plus a louder roar by the falls
  let dw=99;if(cp.z<4&&cp.z>-90)dw=Math.abs(cp.x-sx(cp.z));
  const df=Math.hypot(cp.x-L.FallX,cp.z-L.FallZ),near=clamp(1-dw/16,0,1),falls=clamp(1-df/26,0,1);
  amb.waterG.gain.setTargetAtTime(on?(o.under?.05:.06*near*near+.12*falls*falls)*(dull&&!o.under?.2:1):0,t,.3);
  amb.bf.frequency.setTargetAtTime(900+falls*900,t,.5);
  }
  if(!on||dull)return;
  // little voices
  if(!ev&&rain<.4){amb.bird-=dt;if(amb.bird<=0){amb.bird=1.5+Math.random()*5;chirp(.012+Math.random()*.012);}}
  if(ev){amb.cricket-=dt;if(amb.cricket<=0){amb.cricket=.4+Math.random()*1.1;crickets(.006+Math.random()*.006);}
    const dp=Math.hypot(cp.x-PX,cp.z-PZ);amb.frog-=dt;if(amb.frog<=0){amb.frog=3+Math.random()*7;if(dp<60){const p=.8+Math.random()*.5,v=.03*clamp(1-dp/60,.2,1);
      A.sweep(150*p,95*p,.16,'square',v,0,600);A.sweep(170*p,100*p,.2,'square',v,.2,600);}}}
};
// a backgrounded tab goes quiet and stops using the audio device
document.addEventListener('visibilitychange',()=>{if(!A.ac)return;try{document.hidden?A.ac.suspend():A.ac.resume();}catch(e){}});
})();
