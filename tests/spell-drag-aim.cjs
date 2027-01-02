// Exercise the actual installed input handlers, V3 data/ranges and press()
// with deterministic events. The companion browser test uses real touch input.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const html=read('client/index.html'),win=new EventTargetMock(),doc=new EventTargetMock();
function EventTargetMock(){this.events=new Map();this.children=[];this.dataset={};this.captures=new Set();this.isConnected=true;}
EventTargetMock.prototype.addEventListener=function(type,fn){if(!this.events.has(type))this.events.set(type,[]);this.events.get(type).push(fn)};
EventTargetMock.prototype.emit=function(type,event){for(const fn of this.events.get(type)||[])fn(event)};
EventTargetMock.prototype.append=function(b){b.isConnected=true;this.children.push(b)};
EventTargetMock.prototype.replaceChildren=function(){for(const b of this.children)b.isConnected=false;this.children=[]};
EventTargetMock.prototype.contains=function(b){return this===b||this.children.includes(b)};
EventTargetMock.prototype.setAttribute=function(){};
EventTargetMock.prototype.setPointerCapture=function(id){if(this.throwCapture)throw Error('capture unavailable');this.captures.add(id)};
EventTargetMock.prototype.hasPointerCapture=function(id){return this.captures.has(id)};
EventTargetMock.prototype.releasePointerCapture=function(id){this.captures.delete(id);win.emit('lostpointercapture',{pointerId:id})};
doc.createElement=()=>new EventTargetMock();
const buttons=new EventTargetMock(),sent=[],passiveCalls=[],ctx={buttons,catalog:{},sp:{},spellText:{},DESKTOP_KEYS:['1','2','3','4'],player:{x:10,y:20,hp:100},cam:{span:360,high:490},c:{getBoundingClientRect:()=>({width:390,height:780})},innerWidth:390,innerHeight:844,
 activeDream:{id:'fixture'},slots:[],cd:{},cast:'',aim:null,finger:null,slotAimDrag:null,tipUntil:0,twilight:1,t:100,net:null,allyTarget:null,tip:'',blockedInput:false,finished:false,
 document:doc,addEventListener:win.addEventListener.bind(win),performance:{now:()=>10000},
 clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),allocation:()=>({power:5,haste:0}),skillGearModifiers:()=>({rangePct:20,radiusPct:15}),combatInputBlocked:()=>ctx.blockedInput,rewardPhase:()=>ctx.finished,starterPending:()=>false,v3SlotLimit:()=>4,syncSpellButton:()=>{},
 passiveOn:()=>false,hint:()=>{},fire:(k,q)=>sent.push({k,x:q.x,y:q.y}),NightmareSkillV3Solo:{reconcile(){},setPassive(k,v){passiveCalls.push([k,v]);return true;}}
};
vm.createContext(ctx);for(const f of ['skill-tree-v3-data.js','skill-tree-v3-rules.js','passive-balance-v1.js','skill-tree-v3-runtime.js'])vm.runInContext(read('client/'+f),ctx);
ctx.V3=ctx.NightmareSkillV3Runtime;ctx.V3.install(ctx.catalog,ctx.sp,ctx.spellText);
const section=(a,b)=>{const start=html.indexOf(a),end=html.indexOf(b,start);assert.ok(start>=0&&end>start,[a,b]);return html.slice(start,end)};
vm.runInContext(section('// Mobile spell-pad aiming','function mapMob(q)')+section('function bindSlots(){','let audioWorld='),ctx);
const E=(data)=>({clientX:340,clientY:720,pointerType:'touch',pointerId:51,button:0,timeStamp:30,cancelable:true,preventDefault(){},...data});
const fresh=(ks=['fire:flame','fire:ball','dark:slice','dark:stinkbomb'])=>{ctx.cancelSlotAim();ctx.cast='';ctx.aim=null;ctx.cd={};ctx.t=100;ctx.slots=ks;ctx.player.x=10;ctx.player.y=20;ctx.player.hp=100;ctx.net=null;ctx.blockedInput=false;ctx.finished=false;sent.length=0;passiveCalls.length=0;ctx.bindSlots()};
function down(i){const b=buttons.children[i];b.emit('pointerdown',E());return b}
function move(x,y=720,id=51){win.emit('pointermove',E({clientX:x,clientY:y,pointerId:id}))}
function up(x=250,y=720,id=51){win.emit('pointerup',E({clientX:x,clientY:y,pointerId:id}))}
function near(x,y){assert.ok(Math.abs(x-y)<.00001,[x,y])}
for(let i=0;i<4;i++){
 fresh();const b=down(i),k=ctx.slots[i];assert.equal(ctx.cast,k);assert.equal(sent.length,0);
 move(310);const d1=Math.hypot(ctx.aim.x-10,ctx.aim.y-20);
 move(250);const d2=Math.hypot(ctx.aim.x-10,ctx.aim.y-20);assert.ok(d2<=ctx.slotAimGeometry(k).range);
 if(i%2)assert.ok(d2>d1);else near(d1,d2);
 move(200,720,99);near(Math.hypot(ctx.aim.x-10,ctx.aim.y-20),d2);up(250,720,99);assert.equal(sent.length,0);
 const q={...ctx.aim};up();assert.equal(sent.length,1);near(sent[0].x,q.x);near(sent[0].y,q.y);assert.equal(ctx.slotAimDrag,null);
 b.emit('click',{detail:1,pointerType:'mouse',isTrusted:true});b.emit('click',{detail:0,isTrusted:true});assert.equal(sent.length,1,'no synthetic compatibility click');
}
fresh();down(1);up(340);assert.equal(sent.length,0);assert.equal(ctx.cast,'fire:ball');
fresh();down(1);win.emit('pointercancel',E());up(340);assert.equal(sent.length,0);assert.equal(ctx.cast,'fire:ball','stationary canceled contact still selected as before');
fresh();ctx.cast='fire:ball';ctx.finger=99;down(0);move(250);up();assert.equal(sent.length,0);assert.equal(ctx.cast,'fire:ball');assert.equal(ctx.slotAimDrag,null);ctx.finger=null;

for(const reason of ['pointercancel','lostpointercapture','disabled','slot-replaced','pause','reward','death','cooldown','room-change','back-to-origin']){
 fresh();const b=down(0);move(270);
 if(reason==='pointercancel'||reason==='lostpointercapture')win.emit(reason,E());
 if(reason==='disabled')b.disabled=true;
 if(reason==='slot-replaced'){ctx.slots[0]='ice:frost';ctx.bindSlots()}
 if(reason==='pause')ctx.blockedInput=true;
 if(reason==='reward')ctx.finished=true;
 if(reason==='death')ctx.player.hp=0;
 if(reason==='cooldown')ctx.cd['fire:flame']=110;
 if(reason==='room-change')ctx.net={room:'other'};
 up(reason==='back-to-origin'?340:270);assert.equal(sent.length,0,reason);assert.equal(ctx.slotAimDrag,null);assert.equal(ctx.aim,null);
}
// iOS fallback through Touch.identifier with unavailable capture; independent owner.
fresh();const b=buttons.children[1];b.throwCapture=true;down(1);
const touch={identifier:20,target:b,clientX:340,clientY:720},other={identifier:21,target:{},clientX:60,clientY:720};
b.emit('touchstart',E({touches:[touch,other],changedTouches:[touch]}));
doc.emit('touchmove',E({touches:[{...touch,clientX:260},other]}));
assert.equal(ctx.slotAimDrag.touchId,20);assert.ok(ctx.aim.x<ctx.player.x);
doc.emit('touchend',E({changedTouches:[other],touches:[touch]}));assert.equal(sent.length,0);assert.ok(ctx.slotAimDrag);
doc.emit('touchend',E({changedTouches:[{...touch,clientX:260}],touches:[]}));assert.equal(sent.length,1);assert.equal(ctx.slotAimDrag,null);win.emit('pointerup',E({clientX:260}));assert.equal(sent.length,1);
// Fresh TouchEvent can supersede a proven stale contact, but not a live owner.
fresh();const first=down(0);
first.emit('touchstart',E({touches:[{...touch,target:first}],changedTouches:[{...touch,target:first}]}));
const second=buttons.children[1],next={identifier:24,target:second,clientX:340,clientY:720};
second.emit('pointerdown',E({pointerId:54,timeStamp:400}));
second.emit('touchstart',E({pointerId:54,timeStamp:400,touches:[next],changedTouches:[next]}));
assert.equal(ctx.slotAimDrag.k,'fire:ball');assert.equal(ctx.slotAimDrag.touchId,24);
doc.emit('touchmove',E({touches:[{...next,clientX:260}]}));doc.emit('touchend',E({changedTouches:[{...next,clientX:260}],touches:[]}));assert.equal(sent.length,1);
fresh();down(1);move(260);ctx.player.x+=25;ctx.refreshSlotAim();const q={...ctx.aim};up(260);near(sent[0].x,q.x);
fresh(['dark:bite','fire:crown','dark:slice','dark:stinkbomb']);const a=down(0);move(255);up();assert.equal(sent.length,1);a.emit('click',{detail:0,isTrusted:true});assert.equal(sent.length,1);
down(1);move(255);up();assert.deepEqual(passiveCalls,[['fire:crown',true]]);
ctx.performance.now=()=>20000;a.emit('click',{detail:1,pointerType:'mouse',isTrusted:true});assert.equal(sent.length,1,'late compatibility mouse click ignored');
a.emit('pointerdown',E({pointerType:'mouse'}));a.emit('click',{detail:1,pointerType:'mouse',isTrusted:true});assert.equal(sent.length,2,'real mouse preserved');

console.log('PASS actual spell-pad handlers: all four slots, range, relative origin, one release, ghost-click suppression, 10 cancellation paths, iOS touch fallback, capture failure, foreign contact, passive/direct');
