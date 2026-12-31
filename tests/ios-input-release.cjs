// Deterministic source-level regression of the actual released-client handlers.
// No network/real player/server. A physical iPhone/WebKit smoke is still required.
'use strict';
function runTests(blocks) {
 let passed=0;
 const check=(condition,label)=>{if(!condition)throw Error(label)};
 const test=(name,fn)=>{fn();passed++;console.log('PASS '+name)};
 class Target{
  constructor(){this.listeners=new Map();this.style={};this.captured=new Set()}
  addEventListener(type,fn){if(!this.listeners.has(type))this.listeners.set(type,[]);this.listeners.get(type).push(fn)}
  emit(type,event){for(const fn of this.listeners.get(type)||[])fn(event)}
  contains(target){return target===this}
  setPointerCapture(id){if(this.throwCapture)throw Error('capture missing');this.captured.add(id)}
  hasPointerCapture(id){return this.captured.has(id)}
  releasePointerCapture(id){this.captured.delete(id)}
  getBoundingClientRect(){return{left:0,top:0,width:100,height:100}}
 }
 const event=(data)=>({cancelable:true,timeStamp:100,preventDefault(){},...data});
 function inputFixture(){
  const stick={id:null,touchId:null,ownerPointerId:null,kind:null,x:0,y:0},key={},net={alive:true},win=new Target(),doc=new Target(),node=new Target(),knob=new Target(),canvas=new Target(),timers=[],neutral=[];
  const f=new Function('stick','key','net','$','combatInputBlocked','schedulePoll','addEventListener','document','c','setTimeout',
   'let finger=99,aim={x:1};\n'+blocks.input+'\nreturn {resetInput,releaseStick};');
  f(stick,key,net,id=>id==='stick'?node:knob,()=>false,(_n,d)=>neutral.push(d),win.addEventListener.bind(win),doc,canvas,fn=>timers.push(fn));
  return {stick,win,doc,node,canvas,neutral,timers};
 }
 test('pointer capture failure then document release sends neutral',()=>{
  const f=inputFixture();f.node.throwCapture=true;
  f.node.emit('pointerdown',event({pointerId:1,pointerType:'touch',clientX:90,clientY:50}));
  check(f.stick.x>0,'capture failure should not block movement');
  f.win.emit('pointerup',event({pointerId:1,target:f.canvas}));
  check(f.stick.id===null&&f.stick.x===0&&f.neutral.includes(0),'global release must neutralize');
 });
 test('second attack finger ends without clearing joystick; owner release and fresh acquisition',()=>{
  const f=inputFixture(),move={identifier:101,target:f.node,clientX:90,clientY:50},attack={identifier:102,target:f.canvas,clientX:30,clientY:40};
  f.node.emit('pointerdown',event({pointerId:11,pointerType:'touch',clientX:90,clientY:50}));
  f.node.emit('touchstart',event({touches:[move],changedTouches:[move]}));
  f.win.emit('pointerup',event({pointerId:12,target:f.canvas}));
  f.doc.emit('touchend',event({touches:[move],changedTouches:[attack]}));f.timers.splice(0).forEach(fn=>fn());
  check(f.stick.touchId===101&&f.stick.x>0&&!f.neutral.length,'attack finger released valid joystick');
  f.doc.emit('touchend',event({touches:[attack],changedTouches:[move]}));
  check(f.stick.touchId===null&&f.stick.x===0&&f.neutral.includes(0),'owner ended while other finger held');
  const second={identifier:103,target:f.node,clientX:15,clientY:50};
  f.node.emit('touchstart',event({touches:[attack,second],changedTouches:[second]}));
  check(f.stick.touchId===103&&f.stick.x<0,'fresh touch failed');
  f.doc.emit('touchcancel',event({touches:[attack],changedTouches:[second]}));
  check(f.stick.touchId===null&&f.stick.x===0,'cancel failed');
 });
 test('missing touchend: correlated owner pointerup releases, foreign and intentional lostcapture do not',()=>{
  const f=inputFixture(),move={identifier:101,target:f.node,clientX:90,clientY:50};
  f.node.emit('pointerdown',event({pointerId:11,pointerType:'touch',clientX:90,clientY:50,timeStamp:100}));
  f.node.emit('touchstart',event({touches:[move],changedTouches:[move],timeStamp:105}));
  check(f.stick.ownerPointerId===11&&f.stick.touchId===101,'owner not correlated');
  f.win.emit('lostpointercapture',event({pointerId:11,target:f.node})); // intentional release
  f.win.emit('pointerup',event({pointerId:12,target:f.canvas}));
  check(f.stick.touchId===101&&f.stick.x>0&&!f.neutral.length,'foreign or intentional event released owner');
  f.win.emit('pointerup',event({pointerId:11,target:f.canvas})); // no touchend
  check(f.stick.touchId===null&&f.stick.ownerPointerId===null&&f.stick.x===0&&f.neutral.includes(0),'owner pointerup missed');
  const fresh={identifier:103,target:f.node,clientX:20,clientY:50};
  f.node.emit('pointerdown',event({pointerId:13,pointerType:'touch',clientX:20,clientY:50,timeStamp:200}));
  f.node.emit('touchstart',event({touches:[fresh],changedTouches:[fresh],timeStamp:205}));
  check(f.stick.ownerPointerId===13&&f.stick.x<0,'fresh owner not acquired');
  f.win.emit('pointercancel',event({pointerId:13,target:f.node})); // no touchcancel
  check(f.stick.x===0&&f.stick.touchId===null,'owner pointercancel missed');
 });
 test('lost owner pointer does not prevent later real touch recovery',()=>{
  const f=inputFixture();
  f.node.emit('pointerdown',event({pointerId:1,pointerType:'touch',clientX:90,clientY:50}));
  f.win.emit('lostpointercapture',event({pointerId:22,target:f.canvas}));
  check(f.stick.x>0,'foreign lostcapture cleared joystick');
  const fresh={identifier:4,target:f.node,clientX:15,clientY:50};
  f.node.emit('touchstart',event({touches:[fresh],changedTouches:[fresh]}));
  check(f.stick.id===null&&f.stick.touchId===4&&f.stick.x<0,'fresh real touch failed to supersede stale pointer');
  f.doc.emit('touchmove',event({touches:[],changedTouches:[]}));
  check(f.stick.x===0&&f.stick.touchId===null,'missing owner touch did not release');
 });
 function liveFixture(){
  const n={api:'https://unit.invalid',token:'synthetic',alive:true,seq:0,q:null,seen:0,failures:0}, scheduled=[],stopped=[];
  class WS{constructor(){this.readyState=0;this.bufferedAmount=0;this.closed=false}close(){this.closed=true}send(){if(this.fail)throw Error('send failed')}}
  const f=new Function('net','WebSocket','performance','schedulePoll','stopContacts','networkInput','treeOpen','inventoryOpen',
   blocks.live+'\nreturn {openLive,liveTick,disposeLive};');
  const api=f(n,WS,{now:()=>0},(_n,d)=>scheduled.push(d),()=>stopped.push(true),()=>[0,0],false,false);
  return {n,api,scheduled,stopped};
 }
 test('opening timeout immediately detaches socket and schedules fallback without close event',()=>{
  const f=liveFixture();check(f.api.openLive(f.n),'open failed');const socket=f.n.socket;f.api.liveTick(f.n,5001);
  check(socket.closed&&f.n.socket===null&&f.scheduled.at(-1)===85&&f.stopped.length===1,'stuck close');
 });
 test('send exception retains unsent action, neutralizes and schedules HTTP fallback',()=>{
  const f=liveFixture();f.api.openLive(f.n);const socket=f.n.socket;socket.readyState=1;socket.fail=true;
  f.n.live=true;f.n.q={action:'inventory'};f.api.liveTick(f.n,200);
  check(f.n.socket===null&&f.n.q.action==='inventory'&&f.stopped.length===1&&f.scheduled.at(-1)===85,'failed send fallback');
 });
 test('frame exception retries twice, stops on third and provides explicit recovery',()=>{
  const raf=[],logs=[],stops=[],children=[];
  function elem(){return {style:{},setAttribute(){},append(...xs){this.children=xs},remove(){this.removed=true}}}
  const doc={createElement:elem,getElementById:()=>null},root={append:e=>children.push(e)};
  const f=new Function('net','gameplayAudio','draw','paintPracticePreview','hud','requestAnimationFrame','stopContacts','console','document','gameRoot',
   'let mode="idle",last=0;\n'+blocks.frame+'\nreturn frame;');
  const frame=f(null,()=>{},()=>{throw Error('synthetic render failure')},()=>{},()=>{},fn=>raf.push(fn),()=>stops.push(true),{error:(...a)=>logs.push(a)},doc,root);
  frame(10);check(raf.length===1,'first frame should retry');
  frame(20);check(raf.length===2,'second frame should retry');
  frame(30);check(raf.length===2&&children.length===1&&stops.length===3&&logs.length===1,'third frame not bounded');
  children[0].children[1].onclick();check(raf.length===3&&stops.length===4,'manual retry missing');
 });
 return passed;
}
if(typeof module!=='undefined')module.exports={runTests};
if(typeof require==='function'&&typeof module!=='undefined'&&require.main===module){
 const fs=require('node:fs'),path=require('node:path');
 const source=fs.readFileSync(path.join(__dirname,'../client/index.html'),'utf8');
 // Match the exact frame tail inserted by the patch, not unrelated art data.
 const start=source.indexOf('let hudAt=-Infinity,frameFaults=');
 const tail='}finally{if(again)requestAnimationFrame(frame)}\n}';
 const normalized=source.replace(/\r\n/g,'\n'),a=normalized.indexOf('let hudAt=-Infinity,frameFaults='),b=normalized.indexOf(tail,a);
 if(start<0||b<a)throw Error('frame anchor missing');
 const take=(x,y)=>{const i=normalized.indexOf(x),j=normalized.indexOf(y,i);if(i<0||j<i)throw Error('anchor '+x);return normalized.slice(i,j)};
 const result=runTests({input:take('// Safari touch ownership','const DESKTOP_KEYS'),live:take('function openLive(n){','async function poll(){'),frame:normalized.slice(a,b+tail.length)});
 console.log(result+' tests passed');
}
