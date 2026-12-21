/* A small, local Web Audio mixer. No network audio, timers while stopped, or autoplay on load. */
(()=>{
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const key='nightmare-tamers-audio-muted-v1';
const epsilon=.00005;
let muted=false,ctx,master,fxBus,noiseSample,score=null,wanted=null,sequence=0,emitters=0,fxVoices=0,unlocking=false;
try{muted=localStorage.getItem(key)==='1'}catch(_){}
const current=()=>ctx?.state==='running'&&!muted&&!document.hidden;
function syncMaster(){
 if(!master)return;
 const t=ctx.currentTime,p=master.gain;p.cancelScheduledValues(t);p.setTargetAtTime(muted||document.hidden?0:.78,t,.025);
}
function getContext(){
 if(ctx)return ctx;
 const AC=globalThis.AudioContext||globalThis.webkitAudioContext;
 if(!AC)return null;
 try{
  ctx=new AC();master=ctx.createGain();master.gain.value=0;
  const limiter=ctx.createDynamicsCompressor();
  limiter.threshold.value=-16;limiter.knee.value=14;limiter.ratio.value=5;limiter.attack.value=.005;limiter.release.value=.24;
  master.connect(limiter);limiter.connect(ctx.destination);
  fxBus=ctx.createGain();fxBus.gain.value=.45;fxBus.connect(master);syncMaster();
  return ctx;
 }catch(_){ctx=null;return null;}
}
function unlock(){
 if(muted||document.hidden||unlocking)return;
 const c=getContext();if(!c||c.state==='running')return;
 unlocking=true;
 try{
  // iOS Safari can require a source started during the trusted gesture.
  const source=c.createBufferSource();source.buffer=c.createBuffer(1,1,c.sampleRate);source.connect(master);
  source.onended=()=>source.disconnect();source.start();
  Promise.resolve(c.resume()).catch(()=>{}).finally(()=>{unlocking=false;syncMaster();});
 }catch(_){unlocking=false;}
}
function waveNoise(){
 if(noiseSample)return noiseSample;
 noiseSample=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*1.6),ctx.sampleRate);
 const a=noiseSample.getChannelData(0);let r=182755;
 for(let i=0;i<a.length;i++){r=(Math.imul(r,1664525)+1013904223)|0;a[i]=r/2147483648;}
 return noiseSample;
}
function voice(out,when,def={},isNoise=false,isFx=false){
 if(isFx&&fxVoices>=44)return;
 const dur=clamp(Number(def.duration)||.12,.025,4),atk=clamp(Number(def.attack)||.006,.002,dur*.45);
 const volume=clamp(Number(def.volume)||0,0,.8);if(volume<epsilon)return;
 const src=isNoise?ctx.createBufferSource():ctx.createOscillator(),gain=ctx.createGain(),p=gain.gain;
 p.setValueAtTime(epsilon,when);p.linearRampToValueAtTime(volume,when+atk);
 const release=Math.min(.14,dur*.29),hold=def.sustain==null?.32:clamp(def.sustain,.05,.92);
 p.exponentialRampToValueAtTime(Math.max(epsilon,volume*hold),Math.max(when+atk+.001,when+dur-release));
 p.exponentialRampToValueAtTime(epsilon,when+dur);
 let filter;
 const freq=clamp(Number(def.frequency)||(isNoise?2500:440),24,15000);
 if(isNoise){
  src.buffer=waveNoise();src.loop=dur>1;
 }else{
  src.type=['sine','triangle','sawtooth','square'].includes(def.type)?def.type:'sine';
  src.frequency.setValueAtTime(freq,when);
  if(def.endFrequency>0)src.frequency.exponentialRampToValueAtTime(clamp(def.endFrequency,24,15000),when+dur);
 }
 if(def.filter||isNoise){
  filter=ctx.createBiquadFilter();filter.type=['highpass','bandpass','lowpass'].includes(def.filter)?def.filter:'lowpass';
  filter.Q.value=clamp(Number(def.q)||.7,.1,10);
  filter.frequency.setValueAtTime(isNoise?freq:clamp(Number(def.cutoff)||2800,32,15000),when);
  if(isNoise&&def.endFrequency>0)filter.frequency.exponentialRampToValueAtTime(clamp(def.endFrequency,30,15000),when+dur);
  src.connect(filter);filter.connect(gain);
 }else src.connect(gain);
 gain.connect(out);if(isFx)fxVoices++;
 src.onended=()=>{src.disconnect();gain.disconnect();filter?.disconnect();if(isFx)fxVoices--;};
 if(isNoise)src.start(when,((sequence++*113)%997)/997*.54);else src.start(when);
 src.stop(when+dur+.005);
}
function musicNote(track,when,seconds,midi,velocity,patch){
 const hz=440*2**((midi-69)/12),v=clamp(velocity,0,1),t=(frequency,volume,duration,type='sine',attack=.005,extra={})=>voice(track,when,{frequency,volume:volume*v,duration,type,attack,...extra});
 const n=(frequency,volume,duration,filter='lowpass')=>voice(track,when,{frequency,volume:volume*v,duration,filter,attack:.003},true);
 if(patch==='bell'){t(hz,.135,seconds,'sine',.009);t(hz*2.013,.035,seconds*.64);t(hz*3.98,.012,seconds*.35);}
 else if(patch==='pluck'){t(hz,.104,seconds,'triangle',.009);t(hz*2,.031,seconds*.64);t(hz*.999,.025,seconds*.85);}
 else if(patch==='pad'){t(hz,.049,seconds,'sine',.14,{sustain:.66});t(hz*1.004,.022,seconds,'triangle',.22,{sustain:.68});}
 else if(patch==='strings'){t(hz,.077,seconds,'triangle',.036,{sustain:.68});t(hz*2.003,.018,seconds,'sine',.052);}
 else if(patch==='bass'){t(hz,.135,seconds,'triangle',.02,{sustain:.6});t(hz*2,.031,seconds*.83);}
 else if(patch==='kick'){t(135,.22,Math.min(.25,seconds),'sine',.006,{endFrequency:49});}
 else if(patch==='snare'){n(1750,.122,Math.min(.22,seconds),'bandpass');t(187,.041,Math.min(.12,seconds),'triangle',.003,{endFrequency:98});}
 else if(patch==='hat'){n(5800,.051,Math.min(.102,seconds),'highpass');}
 else if(patch==='timpani'){t(hz,.168,seconds,'sine',.008,{endFrequency:hz*.93});t(hz*1.51,.059,seconds*.63,'triangle');n(480,.031,Math.min(.17,seconds));}
}
function endScore(){
 if(!score)return;
 const old=score,t=ctx.currentTime,p=old.out.gain;
 p.cancelScheduledValues(t);p.setTargetAtTime(0,t,.10);
 setTimeout(()=>old.out.disconnect(),540);
 score=null;
}
function music(){
 if(!current()||!wanted){endScore();return;}
 const data=globalThis.NightmareMusic?.[wanted];if(!data?.notes?.length)return;
 const now=ctx.currentTime;
 if(score?.key!==wanted){
  endScore();
  const out=ctx.createGain();out.gain.setValueAtTime(0,now);out.gain.linearRampToValueAtTime(wanted==='city'?.54:.49,now+.57);out.connect(master);
  score={key:wanted,base:now+.034,out,index:0};
 }
 const a=score,beat=60/data.bpm,len=data.beats*beat,notes=data.notes;
 if(a.base+len<now-.2){a.base+=Math.floor((now-a.base)/len)*len;a.index=0;}
 for(let n=0;n<128;n++){
  if(a.index>=notes.length){a.index=0;a.base+=len;}
  const [offset,length,midi,v,patch]=notes[a.index],next=a.base+offset*beat;
  if(next>now+.14)break;
  a.index++;if(next<now-.16)continue;
  musicNote(a.out,Math.max(now+.004,next),length*beat,midi,v,patch);
 }
}
function frame(scene){
 wanted=scene;music();
}
function play(event,details={}){
 const cap=event.startsWith('monster-')?7:event==='impact'?12:19;
 if(!current()||!globalThis.NightmareSfx||emitters>=cap)return;
 const t=ctx.currentTime+.012,energy=clamp(details.energy??1,0,1);
 if(energy<.042)return;
 const gain=ctx.createGain();gain.gain.value=1;
 let out=gain,pan;
 if(ctx.createStereoPanner&&Math.abs(details.pan||0)>.015){
  pan=ctx.createStereoPanner();pan.pan.value=clamp(details.pan,-.76,.76);gain.connect(pan);out=pan;
 }
 out.connect(fxBus);emitters++;
 let life=.08;
 const make=(spec,isNoise)=>{
  const offset=clamp(Number(spec.time)||0,0,1.3);
  life=Math.max(life,offset+clamp(Number(spec.duration)||.12,.025,4));
  voice(gain,t+offset,spec,isNoise,true);
 };
 try{globalThis.NightmareSfx.play({tone:s=>make(s,false),noise:s=>make(s,true)},event,details);}
 finally{setTimeout(()=>{gain.disconnect();pan?.disconnect();emitters--;},(life+.11)*1000);}
}
function attach(button){
 if(!button)return;
 const sync=()=>{
  button.setAttribute('aria-pressed',String(muted));
  button.title=button.getAttribute('aria-label')==='Звук выключен'?'Включить звук':'Выключить звук';
 };
 const update=()=>{button.setAttribute('aria-label',muted?'Звук выключен':'Звук включён');sync();};
 update();
 button.addEventListener('click',()=>{
  muted=!muted;
  try{localStorage.setItem(key,muted?'1':'0')}catch(_){}
  if(!muted)unlock();else endScore();
  syncMaster();update();
 });
 for(const type of ['pointerup','touchend','click','keydown']){
  document.addEventListener(type,e=>{if(e.isTrusted&&!button.contains(e.target))unlock();},{capture:true,passive:true});
 }
 document.addEventListener('visibilitychange',()=>{
  syncMaster();
  if(document.hidden)endScore();
 });
}
globalThis.NightmareAudio=Object.freeze({attach,frame,play,ready:current});
})();
