/* A small, local Web Audio mixer. Same-origin music assets; no autoplay on load. */
(()=>{
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const key='nightmare-tamers-audio-muted-v1';
const epsilon=.00005;
const mixKey='nightmare-tamers-audio-mixer-v1';
let muted=false,ctx,master,musicBus,fxBus,noiseSample,score=null,wanted=null,sequence=0,emitters=0,fxVoices=0;
let musicLevel=82,effectsLevel=85,audioUi=null,previewId=0;
const level=(v,fallback)=>typeof v==='number'&&Number.isFinite(v)?Math.round(clamp(v,0,100)):fallback;
try{
 muted=localStorage.getItem(key)==='1';
 const mix=JSON.parse(localStorage.getItem(mixKey)||'{}');
 musicLevel=level(mix?.music,musicLevel);effectsLevel=level(mix?.effects,effectsLevel);
}catch(_){}
const current=()=>ctx?.state==='running'&&!muted&&!document.hidden;
function syncMaster(){
 if(!master)return;
 const t=ctx.currentTime,p=master.gain;p.cancelScheduledValues(t);p.setTargetAtTime(muted||document.hidden?0:.78,t,.025);
}
function syncMix(immediate=false){
 if(!musicBus||!fxBus)return;
 const m=1.45*(musicLevel/100)**1.25,f=.88*(effectsLevel/100)**1.25;
 if(immediate){musicBus.gain.value=m;fxBus.gain.value=f;}
 else{
  musicBus.gain.setTargetAtTime(m,ctx.currentTime,.028);
  fxBus.gain.setTargetAtTime(f,ctx.currentTime,.028);
 }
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
  musicBus=ctx.createGain();musicBus.connect(master);
  fxBus=ctx.createGain();fxBus.connect(master);syncMix(true);syncMaster();
  ctx.addEventListener?.('statechange',()=>audioUi?.());
  return ctx;
 }catch(_){ctx=null;return null;}
}
function unlock(){
 if(muted||document.hidden)return null;
 const c=getContext();if(!c||c.state==='running')return c;
 // Retry on each trusted interaction, even if an earlier resume is still pending.
 try{
  // iOS Safari can require a source started during the trusted gesture.
  const source=c.createBufferSource();source.buffer=c.createBuffer(1,1,c.sampleRate);source.connect(master);
  source.onended=()=>source.disconnect();source.start();
  Promise.resolve(c.resume()).catch(()=>{}).finally(()=>{syncMaster();audioUi?.();});
 }catch(_){}
 return c;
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
// The three battle recordings rotate by map; world/foley state stays independent.
const recordings={
 city:'city.mp3',battle1:'battle-1.mp3',battle2:'battle-2.mp3',battle3:'battle-3.mp3'
};
const battleTrack={
 'spider-dream':'battle1','bat-dream':'battle2','snake-dream':'battle3',
 'bone-dream':'battle1','alien-dream':'battle2','mirror-dream':'battle3','school-dream':'battle1'
};
const buffers=new Map();
function recording(key){
 if(!recordings[key])return null;
 let state=buffers.get(key);
 if(!state){
  state={buffer:null,failed:false};buffers.set(key,state);
  // Keep the original synthesized score if a file is unavailable or cannot decode.
  fetch('./audio/'+recordings[key],{signal:globalThis.AbortSignal?.timeout?.(8000)})
   .then(r=>{if(!r.ok)throw Error('Music unavailable');return r.arrayBuffer();})
   .then(bytes=>ctx.decodeAudioData(bytes))
   .then(buffer=>{state.buffer=buffer;})
   .catch(()=>{state.failed=true;});
 }
 return state;
}
function endScore(){
 if(!score)return;
 const old=score,t=ctx.currentTime,p=old.out.gain;
 p.cancelScheduledValues(t);p.setTargetAtTime(0,t,.10);
 if(old.source)old.source.stop(t+.54);
 setTimeout(()=>old.out.disconnect(),560);
 score=null;
}
function music(){
 if(!current()||!wanted){endScore();return;}
 const file=recording(wanted),buffer=file?.buffer,mode=buffer?'recording':'synth';
 if(file&&!buffer&&!file.failed){endScore();return;}
 const fallback=wanted==='city'?'city':'dream';
 const data=globalThis.NightmareMusic?.[fallback];if(!buffer&&!data?.notes?.length)return;
 const now=ctx.currentTime;
 if(score?.key!==wanted||score.mode!==mode){
  endScore();
  const out=ctx.createGain();out.gain.setValueAtTime(0,now);
  out.gain.linearRampToValueAtTime(buffer ? .53 : (fallback==='city' ? .54 : .49),now+.57);
  out.connect(musicBus);
  score={key:wanted,mode,base:now+.034,out,index:0};
  if(buffer){
   const source=ctx.createBufferSource();
   source.buffer=buffer;source.loop=true;source.connect(out);
   source.onended=()=>source.disconnect();source.start(score.base);
   score.source=source;
  }
 }
 if(buffer)return;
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
function frame(scene,dreamId){
 wanted=scene==='dream'?(battleTrack[dreamId]||'battle1'):scene;
 music();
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
function attach(...buttons){
 buttons=buttons.filter(Boolean);if(!buttons.length)return;
 let trigger=buttons[0];
 const panel=document.getElementById('soundMixer'),music=document.getElementById('musicLevel'),effects=document.getElementById('effectsLevel');
 const musicValue=document.getElementById('musicValue'),effectsValue=document.getElementById('effectsValue');
 const status=document.getElementById('soundState'),mute=document.getElementById('muteGameSound'),test=document.getElementById('testGameSound');
 const available=!!(globalThis.AudioContext||globalThis.webkitAudioContext);
 const update=()=>{
  const ready=current();
  for(const button of buttons){
   button.dataset.state=muted?'muted':ready?'on':'waiting';
   button.title=muted?'Настройки звука · выключен':ready?'Настройки звука':'Настройки звука · ожидает запуска';
  }
  status.textContent=!available?'В этом браузере игровой звук недоступен.':muted?'Звук выключен в игре.':ready?'Браузер запустил звук.':'Звук ещё не запущен. Нажми «Проверить звук».';
  mute.textContent=muted?'Включить звук':'Выключить звук';
  mute.setAttribute('aria-pressed',String(muted));
  test.disabled=mute.disabled=!available;
 };
 audioUi=update;
 const setMuted=value=>{
  muted=value;previewId++;
  try{localStorage.setItem(key,muted?'1':'0')}catch(_){}
  if(!muted)unlock();else endScore();
  syncMaster();update();
 };
 function display(open,focus=false){
  panel.hidden=!open;for(const button of buttons)button.setAttribute('aria-expanded',String(open&&button===trigger));
  if(open){unlock();update();if(focus)music.focus({preventScroll:true});}
  else if(focus)trigger.focus({preventScroll:true});
 }
 function levels(save=false){
  if(save){
   musicLevel=level(Number(music.value),82);effectsLevel=level(Number(effects.value),85);
   try{localStorage.setItem(mixKey,JSON.stringify({music:musicLevel,effects:effectsLevel}));}catch(_){}
   syncMix();
  }else{music.value=musicLevel;effects.value=effectsLevel;}
  musicValue.textContent=musicLevel+'%';effectsValue.textContent=effectsLevel+'%';
 }
 levels();update();
 for(const button of buttons)button.addEventListener('click',e=>{const open=panel.hidden||trigger!==button;trigger=button;display(open,e.detail===0);});
 document.getElementById('closeSoundMixer').addEventListener('click',()=>display(false,true));
 for(const input of [music,effects])input.addEventListener('input',()=>{levels(true);unlock();});
 mute.addEventListener('click',()=>setMuted(!muted));
 test.addEventListener('click',()=>{
  if(muted)setMuted(false);
  let c=unlock(),id=++previewId;
  if(!c){status.textContent='Не удалось запустить звук в браузере.';return;}
  const preview=()=>{
   if(id!==previewId||!current())return false;
   const now=c.currentTime+.036;
   [523.25,659.25,783.99].forEach((frequency,i)=>voice(master,now+i*.14,{frequency,duration:.32,volume:.22,type:'triangle',attack:.012}));
   status.textContent='Звучат три ноты. Если их не слышно, проверь громкость браузера в Windows.';
   return true;
  };
  if(!preview())setTimeout(()=>{if(!preview()&&id===previewId)status.textContent='Браузер не запустил звук. Проверь разрешение звука для сайта.';},420);
 });
 document.addEventListener('pointerdown',e=>{
  if(!panel.hidden&&!panel.contains(e.target)&&!buttons.some(button=>button.contains(e.target)))display(false);
 },{capture:true,passive:true});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.stopImmediatePropagation();display(false,true);}},{capture:true});
 for(const type of ['pointerup','touchend','click','keydown']){
  document.addEventListener(type,e=>{if(e.isTrusted&&!buttons.some(button=>button.contains(e.target))&&!panel.contains(e.target))unlock();},{capture:true,passive:true});
 }
 document.addEventListener('visibilitychange',()=>{
  syncMaster();update();
  if(document.hidden){endScore();display(false);}
 });
}
globalThis.NightmareAudio=Object.freeze({attach,frame,play,ready:current});
})();
