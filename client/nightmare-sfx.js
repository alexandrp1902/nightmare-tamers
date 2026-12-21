/* Original miniature Foley and magical phrases, independent of the Web Audio engine. */
(()=>{
'use strict';
const families={
 fire:'fire firefly ember scatterfire inferno fireOrbit fireTrail fireWall',
 ice:'ice shards frostline frostRing glacier', storm:'spark chain voltline staticTap thunder blink stormCharge stormBurst stormCloud',
 earth:'earth thorn stoneWall thornWall quake bloomField lifeTree', light:'ray wave shield heal dawn sanctuary renewal sunbeam',
 dark:'shadow veil mist dash nightstep dusk siphon eclipse darkMercy bloodRing'
};
const modes={
 line:'fire inferno frostline glacier voltline thunder ray sunbeam shadow dusk',
 target:'ice firefly spark chain thorn staticTap siphon',
 point:'earth quake eclipse fireWall ember stormCloud', selfArea:'wave mist frostRing scatterfire fireOrbit fireTrail stormCharge bloodRing stormBurst',
 heal:'heal dawn sanctuary renewal darkMercy bloomField lifeTree', blink:'dash blink nightstep', shield:'shield veil', wall:'stoneWall thornWall', fan:'shards'
};
const invert=o=>Object.fromEntries(Object.entries(o).flatMap(([k,v])=>v.split(' ').map(n=>[n,k])));
const schools=invert(families),shapes=invert(modes);
const alias={water:'ice',electric:'storm',electricity:'storm',lightning:'storm',plant:'earth',nature:'earth',warm:'fire',steel:'earth',physical:'earth'};
const critters={
 spider:['skitter',280,1120],hand:['skitter',220,920],bat:['flutter',870,1660],book:['paper',560,1330],
 snake:['sand',315,780],vampire:['sole',245,560],bone:['bone',215,1360],zombie:['sole',140,430],
 ghost:['float',285,640],mirror:['sole',380,915],alien:['float',525,1160],
 dragon:['heavy',100,380],iceking:['heavy',130,910],teacher:['sole',320,840],dracula:['sole',171,525]
};
function cast(t,n,school,shape,key){
 const line=shape==='line', area=shape==='selfArea'||shape==='point'||shape==='fan'||shape==='area'||shape==='ground', wide=shape==='fan'||['inferno','glacier','thunder','sunbeam','dusk','quake'].includes(key);
 if(shape==='blink'){
  n(0,.15,.13,1300,440,'bandpass');t(0,.15,.20,school==='dark'?520:780,220);
  t(.105,.18,.13,510,960,'sine',.018);return;
 }
 if(shape==='shield'||shape==='heal'||/^heal/.test(shape)){
  n(0,.19,.085,1800,680,'bandpass');
  const tones=school==='dark'?[247,330,370,494]:shape==='shield'?[392,587,784]:[392,494,587,784];
  tones.forEach((f,i)=>t(i*.051,.30-i*.027,.145,f,undefined,'sine',.018));
  return;
 }
 if(shape==='wall'){
  n(0,.35,.17,530,1150,'bandpass');
  [105,124,165].forEach((f,i)=>t(i*.083,.145,.16,f*1.35,f,'triangle',.014));return;
 }
 switch(school){
 case 'fire':
  if(line){
   const dur=wide?.68:.47;
   n(0,dur,.28,490,1360,'bandpass',.042);n(.028,dur*.82,.10,1850,820,'highpass',.032);
   t(0,dur*.83,.10,184,105,'triangle',.042);
   for(let j=0;j<(wide?6:4);j++)n(j*.074,.069,.064,1450+j*89,790,'bandpass');
  }else if(key==='ember'||key==='fireWall'){
   t(0,.155,.14,320,155,'triangle',.018); n(.11,key==='ember'?.23:.37,.23,870,410,'bandpass',.025);
   t(.125,.22,.155,125,67);t(.202,.11,.06,445,710);
  }else if(area){
   [280,395,320,540].forEach((f,i)=>{t(i*.045,.1,.115,f,f*1.4);n(i*.049,.072,.10,1400+i*170,500,'bandpass');});
  }else{
   t(0,.112,.17,415,830);t(.072,.096,.11,880,375);
   n(0,.12,.13,1490,650,'bandpass',.012);
  }
  break;
 case 'ice': {
  if(line||area)n(0,line?(wide?.56:.4):.26,.15,1620,985,'bandpass',.035);
  const a=area?[1047,880,1397,1175]:line?[587,784,1047,1319]:[988,1480];
  a.forEach((f,i)=>{t(i*.052,.16+i*.016,.15,f,undefined,'sine',.012);t(i*.052,.105,.038,f*2.016);});
  if(wide)t(.026,.38,.15,220,174,'sine',.045);
  break;
 }
 case 'storm': {
  const ticks=key==='chain'?5:wide?6:line||area?4:2;
  for(let i=0;i<ticks;i++){
   const off=i*(key==='chain'?.062:.047);
   n(off,.061,i===0?.19:.115,2350+i*188,740,'bandpass');
   t(off,.055,.098,660+i*86,235+i*48,'triangle',.005);
  }
  if(line||area)t(.018,wide?.36:.205,.16,157,72,'sine',.023);
  break;
 }
 case 'earth':
  n(0,area?.29:.16,.21,area?435:880,area?240:340,'bandpass',.014);
  t(0,area?.29:.13,.22,area?134:245,area?66:165,'triangle',.012);
  if(area){[90,167,220].forEach((f,i)=>{t(.07+i*.041,.12,.12,f,f*.72);n(.068+i*.043,.082,.09,f*4,f*2,'bandpass');});}
  else t(.07,.12,.085,310,565,'triangle',.018);
  break;
 case 'dark':
  n(.013,line?.37:.25,.115,680,360,'bandpass',.026);
  t(0,line?.34:.24,.18,330,147,'triangle',.027);
  (area?[392,311,233]:[392,294]).forEach((f,i)=>t(.07+i*.07,.16,.11,f,f*.825,'sine',.022));
  break;
 case 'light':
  n(0,.19,.071,1620,2240,'bandpass',.015);
  (line?[523,784,1047,1568]:[392,587,784]).forEach((f,i)=>t(i*.045,.29-i*.025,.145,f,undefined,'sine',.018));
  if(wide)t(.028,.37,.11,262,349,'triangle',.032);
  break;
 default:
  t(0,.13,.14,380,715);n(0,.1,.1,990,700,'bandpass');
 }
}
function monster(t,n,event,kind,boss,variant){
 const [style,bark,foley]=critters[kind]||(boss?['heavy',145,710]:['skitter',300,1060]);
 if(event==='monster-move'){
  switch(style){
   case 'flutter':n(0,.06,.10,2100,1430,'bandpass');n(.084,.083,.12,1810,950,'bandpass');return;
   case 'paper':n(0,.068,.12,1950,900,'bandpass');n(.098,.08,.08,1340,690,'bandpass');t(.067,.07,.095,210,120,'sine',.008);return;
   case 'sand':n(0,.19,.155,foley*1.4,foley*.57,'bandpass',.045);return;
   case 'float':n(0,.155,.06,foley*1.2,foley*.7,'bandpass',.033);return;
   case 'bone':for(let i=0;i<3;i++){t(i*.032,.043,.09,foley*.48+i*84,foley*.28+i*38);n(i*.033,.035,.065,foley+i*160,690,'bandpass');}return;
   case 'heavy':t(0,.19,.12,112,60,'sine',.019);n(.025,.16,.115,560,270,'bandpass',.022);return;
   case 'sole':t(0,.081,.083,155,90,'sine',.009);n(.019,.083,.085,foley,foley*.68,'bandpass');return;
   default:for(let i=0;i<3;i++)n(i*.038,.047,.079+i*.009,foley+i*149,foley*.58,'bandpass');return;
  }
 }
 // Nonsense syllables: mouth-like pitched core plus a quiet, separately swept vowel formant.
 // The number, contour and texture are species-specific; no intelligible or startling dialogue.
 const pat=style==='flutter'?[[0,1.08,1.50,.075],[.104,1.44,.95,.09]]:
   style==='heavy'?[[0,.96,1.12,.14],[.158,1.16,.85,.23]]:
   style==='bone'?[[0,1.34,.83,.079],[.102,.96,1.19,.084],[.204,1.10,.80,.106]]:
   style==='float'?[[0,.98,1.41,.138],[.157,1.30,1.22,.16],[.317,1.29,.91,.15]]:
   style==='sand'?[[0,1.14,.86,.205],[.22,.95,.73,.11]]:
   style==='paper'?[[0,1.05,1.27,.09],[.10,1.11,1.46,.13]]:
   [[0,1.06,1.22,.082],[.092,1.20,.91,.121],[.233,.97,1.08,.085]];
 const pitch=[1,.94,1.055,1.10][variant%4];
 for(const [off,start,end,dur] of pat){
  t(off,dur,.13,bark*pitch*start,bark*pitch*end,style==='float'?'sine':'triangle',.021);
  t(off+.008,dur*.87,.046,bark*pitch*start*2.03,bark*pitch*end*2,'sine',.019);
  n(off+.012,dur*.74,.035,foley*1.2,foley*.8,'bandpass',.024,2.1);
 }
}
function bossAttack(t,n,kind,phase){
 if(phase==='warning'){
  t(0,.17,.125,620,740,'sine',.023);t(.15,.16,.102,780,930,'sine',.021);return;
 }
 const school=/dragon|meteor/i.test(kind)?'fire':/ice|freeze/i.test(kind)?'ice':/storm|electric/i.test(kind)?'storm':/teacher|beam/i.test(kind)?'light':/dracula|bat|dark/i.test(kind)?'dark':'earth';
 if(/wind|web/i.test(kind)){
  n(0,.38,.23,520,1700,'bandpass',.035);t(.024,.27,.12,410,142,'triangle',.028);return;
 }
 const line=/strip|shard|beam|bolt|breath|fork/i.test(kind);
 const signature={fire:kind==='dragonMeteor'?'ember':'inferno',ice:'glacier',storm:'thunder',light:'sunbeam',dark:'dusk',earth:'quake'};
 cast(t,n,school,line?'line':'selfArea',signature[school]);
 if(!line)t(.043,.23,.145,100,55,'sine',.016);
}
function play(api,event,detail={}){
 const key=String(detail.spell||detail.kind||''), kind=String(detail.kind||''), elm=detail.element;
 const school=alias[elm]||elm||schools[key], inferred=shapes[key], raw=detail.shape;
 const shape=inferred||raw||'target', energy=Number.isFinite(detail.energy)?Math.max(0,Math.min(1,detail.energy)):1;
 if(!energy)return;
 const t=(time,duration,volume,frequency,endFrequency,type='sine',attack=.008)=>
  api.tone({time,duration,volume:volume*energy,frequency,endFrequency,type,attack});
 const n=(time,duration,volume,frequency,endFrequency,filter='lowpass',attack=.008,q=1.1)=>
  api.noise({time,duration,volume:volume*energy,frequency,endFrequency,filter,attack,q});
 if(event==='cast')return cast(t,n,school,shape,key);
 if(event==='monster-move'||event==='monster-voice')return monster(t,n,event,kind.toLowerCase(),!!detail.boss,Math.abs(detail.variant|0));
 if(event==='boss-attack')return bossAttack(t,n,kind,detail.phase);
 if(event==='impact'){
  const f={fire:260,ice:1120,storm:740,earth:160,light:690,dark:290}[school]||160;
  t(0,.091,.11,f,f*.57,'triangle',.01);n(0,.078,.115,f*2.4,f,'bandpass',.01);return;
 }
 if(event==='enter'||event==='exit'){
  const notes=event==='enter'?[523,415,311,247]:[330,440,523,659];
  n(0,.28,.09,960,event==='enter'?420:1420,'bandpass',.065);
  notes.forEach((f,i)=>t(i*.091,.32,.115,f,undefined,'sine',.033));
 }
}
globalThis.NightmareSfx={play};
})();
