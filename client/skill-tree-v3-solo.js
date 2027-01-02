(function(root){'use strict';
const vfx=root.NightmareVfxV3?.makeLayer(), visualCd=new Map();
let events=[],remote=[],remoteActors={companions:[],auras:[]},golem=null,ready={},shieldHP=0,shieldEnd=0,resist=0,resistEnd=0,lastHit=-1e9,echo=0,marks=new Map(),lastTarget={},lastPosition=null;
const R=()=>root.NightmareSkillV3Runtime, M=32,U=25;
const spawnReserved=b=>typeof spawnReservedRect==='function'&&spawnReservedRect(b);
const hitPad=m=>typeof mobHitPad==='function'?mobHitPad(m):0;
 const rank=k=>allocation(k).power, spec=k=>R().effectiveStats(k,Math.max(1,rank(k)),typeof skillGearModifiers==='function'?skillGearModifiers():{}), color=k=>spellText[k]?.[2]||'#ffdf9c';
 let activeSet=new Set(),shieldSource=null,autoBudget=new Map(),autoTotal=null,healBudget=null,loadoutReady=0;
 const B=()=>R().balance;
 const budget=(item,rate,cap)=>Math.min(cap,(item?.[0]??cap)+Math.max(0,t-(item?.[1]??t))*rate);
 function refRank(){const vals=[1,...Object.values(ranks).map(q=>q.power||0)];if(typeof localGear!=='undefined'&&typeof statsForGear==='function')for(const q of Object.values(localGear?.equipped||{})){const g=statsForGear(q?.kind);if(g)vals.push(g.rank??g.tier??0)}return Math.max(1,Math.min(5,Math.ceil(Math.max(...vals))))}
 function limitAuto(m,amount){if(!R().rebalance)return amount;const b=B(),rate=b.referenceSpellDps[refRank()-1]*b.autonomousRate/U,cap=rate*b.autonomousBurstSeconds,n=b.maxAutonomousTargets;
  if(autoBudget.size>=64&&!autoBudget.has(m.id)){const oldest=[...autoBudget].sort((a,b)=>a[1][1]-b[1][1])[0];autoBudget.delete(oldest[0])}
  const one=budget(autoBudget.get(m.id),rate,cap),all=budget(autoTotal,rate*n,cap*n),actual=Math.max(0,Math.min(amount,one,all));autoBudget.set(m.id,[one-actual,t]);autoTotal=[all-actual,t];return actual}
 function passiveHeal(amount){if(player.hp<=0)return 0;if(!R().rebalance){const actual=Math.max(0,Math.min(amount,100-player.hp));player.hp+=actual;return actual}const b=B(),tokens=budget(healBudget,b.passiveHealPerSecond,b.passiveHealBurst),actual=Math.max(0,Math.min(amount,tokens,100-player.hp));healBudget=[tokens-actual,t];player.hp+=actual;return actual}
 function bonusDamage(m){const banner=passiveRank('light:banner')?spec('light:banner').bonusDmg:0,low=m.hp<m.max/3,own=low&&passiveRank('dark:pulse')?spec('dark:pulse').bonusDmg:0,oath=low&&passiveRank('dark:oath')?spec('dark:oath').bonusDmg:0;return R().rebalance?Math.min(B().maxDamageBonus,own+Math.max(banner,oath)):own+banner+oath}

 const canActivate=k=>typeof k==='string'&&R().permitted(mage,k)&&!!R().nodes[k]?.passive&&rank(k)>0&&slots.slice(0,4).includes(k)&&player.hp>0;
 const passiveRank=k=>canActivate(k)&&(net?(net.s?.activePassives||[]).includes(k):activeSet.has(k))?rank(k):0;
 const known=()=>[...new Set(slots.slice(0,4))].filter(k=>passiveRank(k)>0);
 function cancelPassive(k){passiveVisual(k,false);events=events.filter(z=>z.k!==k);if(k==='earth:meteor')golem=null;if(shieldSource===k){shieldHP=shieldEnd=0;shieldSource=null}}
 function addsPassive(next,prior){return next.some(k=>typeof k==='string'&&R().nodes[k]?.passive&&!prior.includes(k))}
 function passiveSwapWait(){return net?Math.max(0,net.s?.passiveSwapWait||0):Math.max(0,loadoutReady-t)}
 function allowLoadout(next,prior){return !twilight||rewardPhase()||!addsPassive(next,prior)||passiveSwapWait()<=0}
 function recordLoadout(next,prior){if(!net&&twilight&&!rewardPhase()&&addsPassive(next,prior))loadoutReady=t+5}
 function reconcile(){if(net)return;for(const k of activeSet)if(!canActivate(k)){activeSet.delete(k);cancelPassive(k)}}
 function setPassive(k,enabled){if(net||typeof enabled!=='boolean'||!canActivate(k)||!twilight||rewardPhase())return false;if(enabled){if(!activeSet.has(k)){activeSet.add(k);passiveVisual(k,true)}}else if(activeSet.delete(k))cancelPassive(k);return true}

const unit=(x,y)=>{const d=Math.hypot(x,y);return d>0?[x/d,y/d]:[0,0]};
function reset(){vfx?.clear();visualCd.clear();activeSet.clear();loadoutReady=0;shieldSource=null;autoBudget.clear();autoTotal=healBudget=null;events=[];remote=[];remoteActors={companions:[],auras:[]};golem=null;ready={};shieldHP=shieldEnd=resist=resistEnd=echo=0;lastHit=-1e9;marks=new Map();lastTarget={};lastPosition=null}
function onlineZones(z,a){remote=z;remoteActors=a||{companions:[],auras:[]}}
function nearby(x,y,rad,visible=true,exclude=null){return mobs.filter(m=>!m.gone&&m.hp>0&&!exclude?.has(m.id)&&emergeProgress(m)>=1&&dist(x,y,m.x,m.y)<=rad+hitPad(m)&&(!visible||combatSight(x,y,m.x,m.y))).sort((a,b)=>dist(x,y,a.x,a.y)-dist(x,y,b.x,b.y)||a.id-b.id)}
function event(o){if(events.length<400)events.push(o)}
function heal(amount,active=true){if(player.hp<=0)return;const own=passiveRank('light:lightness')?spec('light:lightness').bonusHeal:0,team=passiveRank('light:harbor')?spec('light:harbor').bonusHeal:0,before=player.hp;player.hp=Math.min(100,player.hp+amount*(active?1+(own+team)/100:1));if(active&&player.hp>before){if(own)pulseVisual('light:lightness',player);if(team)pulseVisual('light:harbor',player)}}
function addShield(amount,duration,source=null){if(shieldEnd<=t||amount>=shieldHP){shieldHP=amount;shieldEnd=t+duration;shieldSource=source}}
function incoming(amount,element=null,armor=0){lastHit=t;let red=0;if(passiveRank('ice:veil'))red=Math.max(red,spec('ice:veil').resist);if(resistEnd>t)red=Math.max(red,resist);if(element==='fire'&&passiveRank('fire:ash'))red=Math.max(red,spec('fire:ash').resist);if(element==='ice'&&passiveRank('ice:shell'))red=Math.max(red,spec('ice:shell').resist);if(red&&amount>0){const v=element==='fire'&&passiveRank('fire:ash')&&spec('fire:ash').resist===red?'fire:ash':element==='ice'&&passiveRank('ice:shell')&&spec('ice:shell').resist===red?'ice:shell':passiveRank('ice:veil')&&spec('ice:veil').resist===red?'ice:veil':null;if(v)pulseVisual(v,player)}amount*=1-(R().rebalance?Math.min(B().maxCombinedReduction,red+armor):red)/100;if(shieldEnd>t){const blocked=Math.min(amount,shieldHP);shieldHP-=blocked;amount-=blocked}return amount}
function slow(m,r,end){if(r&&(m.v3SlowUntil<=t||!m.v3Slow||r>=m.v3Slow)){m.v3Slow=r;m.v3SlowUntil=end}}
function freezeMob(m,d){if(!d||m.gone||m.freezeReady>t)return;const duration=Math.min(m.boss?.65:2,d);m.frozenUntil=t+duration;m.freezeReady=m.frozenUntil+(m.boss?4.5:.85);if(!m.boss){m.rangedAim=null;m.eliteAim=null}}
function applyDamage(k,s,targets,ratios=targets.map(()=>1)){
 if(R().rebalance&&s.passive)targets=targets.slice(0,B().maxAutonomousTargets);
 let removed=0;for(let i=0;i<targets.length;i++){const m=targets[i];if(m.gone||m.hp<=0)continue;let amount=(s.damage||0)/U*ratios[i];if(m.frozenUntil>t)amount*=1+(s.frozenBonus||0);if(s.echoScale)amount*=s.echoScale;
 amount*=1+bonusDamage(m)/100;
 const mark=marks.get(m.id);if(mark&&mark[1]>0){amount+=mark[0]/U;mark[1]--}
 const before=m.hp;if(!s.echoScale){slow(m,s.slow||0,t+(s.slowTime||1));if(s.immobilize&&!m.boss)m.v3RootUntil=t+s.immobilize;freezeMob(m,s.freezeTime||s.freeze||0);const [dx,dy]=unit(m.x-player.x,m.y-player.y),push=(s.push||-(s.pull||0))*M;if(push&&!m.boss)moveWorld(m,dx*push,dy*push,7)}
 if(s.passive)amount=limitAuto(m,amount);hit(m,amount);const dealt=Math.max(0,before-Math.max(0,m.hp))*U;removed+=dealt;if(dealt){if(passiveRank('light:banner'))pulseVisual('light:banner',m);if(before<m.max/3){if(passiveRank('dark:pulse'))pulseVisual('dark:pulse',m);if(passiveRank('dark:oath'))pulseVisual('dark:oath',m)}}if(s.mark&&!m.gone)marks.set(m.id,[s.mark,s.markHits]);
 }
 if(s.life&&!s.echoScale)heal(Math.min(removed*s.life,s.lifeCap),false);if(removed&&passiveRank('dark:hunger')&&t>=(ready.hunger||0)){const v=spec('dark:hunger'),before=player.hp;passiveHeal(Math.min(removed*v.life,v.healCap));if(player.hp>before)pulseVisual('dark:hunger',player,targets[0]||player);ready.hunger=t+v.interval}
 if(echo&&s.damage&&!s.passive&&!s.noEcho&&!s.echoScale){event({kind:'damage',k,s:{...s,echoScale:echo/100,life:0,mark:0,slow:0,freeze:0,freezeTime:0,push:0,pull:0},ids:targets.map(m=>m.id),ratios,at:t+.22});echo=0}
}
function visual(k,x,y,rad=12,from=player,extra={}){if(vfx&&root.NightmareVfxV3.descriptors[k]){vfx.play(k,{x,y,ox:from.x,oy:from.y,at:t,radius:rad,...extra});return;}const n=R().nodes[k],c=color(k);if(!n)return;if(['beam','chain','point','push'].includes(n.type)){fx.push({kind:'ray',color:c,x:from.x,y:from.y-9,ex:x,ey:y-7,end:t+.3});}else if(['area','enemy','wall','team','heal','shield'].includes(n.type)){fx.push({kind:'wave',color:c,x,y,end:t+.45});}sparkBurst(x,y,c,8,Math.min(rad,30))}
function pulseVisual(k,where,from=player,phase='tick',min=.28){if(!vfx||!where||t<(visualCd.get(k)??-1))return;visualCd.set(k,t+min);visual(k,where.x,where.y,20,from,{phase});}
function paintEffects(){vfx?.paint(ctx,t,cam);}
function gearVisual(f){
 if(!vfx||!root.NightmareVfxV3.gearDescriptors[f.gear])return false;
 const ox=f.ox??f.x,oy=f.oy??f.y,points=(f.points||[]).filter(q=>Array.isArray(q)&&Number.isFinite(q[0])&&Number.isFinite(q[1])).slice(0,5);
 if(!Number.isFinite(ox)||!Number.isFinite(oy))return false;
 const play=(x,y,rad,extra={})=>vfx.play(f.gear,{x,y,ox,oy,at:t,radius:rad,...extra});
 if(f.gear==='g2-hat-ice'&&points.length){play(...points[0],18);return true;}
 if(f.gear==='g2-cloak-storm'&&points.length){play(...points[0],21,{points});return true;}
 if(f.effect==='heal'||f.effect==='boost'){for(const q of points)play(...q,17,{phase:'tick'});return true;}
 play(ox,oy,f.radius||38);
 for(const q of points)play(...q,15,{phase:'tick'});
 return true;
}
function passiveVisual(k,enabled,owner=undefined){if(vfx&&R()?.nodes[k]?.passive){if(!enabled)vfx.cancel(k,owner);visual(k,player.x,player.y,19,player,{phase:enabled?'activate':'stop',owner});}}
function onlineEffect(f){
 const s=spec(f.spell),phase=f.vfxPhase||(f.warning?'warning':s.delay||s.mode==='targetTicks'?'charge':'cast');
 const points=Array.isArray(f.vfxPoints)?f.vfxPoints:(f.targets||[]).map(id=>{
   const m=mobs.find(q=>q.id===id);if(m)return [m.x,m.y];const q=id===net?.s?.me?.id?player:net?.peers.get(id);return q?[q.sx??q.x,q.sy??q.y]:null;
 }).filter(Boolean);
 const area=['area','selfArea','areaTicks','pulse','rotate','firewall','grove','healAreaTicks','shieldArea','resistArea','cleanse','poisonCloud'].includes(s.mode);
 const life=f.vfxLife??(f.warning||s.delay||(s.mode==='targetTicks'?.22:undefined));
 const origin={x:f.vfxOrigin?.[0]??f.ox??f.x,y:f.vfxOrigin?.[1]??f.oy??f.y};
 const at=Number.isFinite(f.at)?Math.max(t-.24,Math.min(t,f.at)):t;
 if(vfx&&phase==='pulse'){
  if(s.mode!=='rotate')visual(f.spell,f.x,f.y,f.radius||18,origin,{phase:'tick',at,owner:f.caster});
  for(const [x,y] of points)visual(f.spell,x,y,13,origin,{phase:'tick',at,owner:f.caster});
  return;
 }
 if(!vfx&&f.warning)event({kind:'onlineWarning',k:f.spell,x:f.x,y:f.y,rad:f.radius,end:t+f.warning,at:t+f.warning});
 visual(f.spell,f.x,f.y,area||phase==='warning'||phase==='impact'||phase==='tick'?(f.radius||18):18,origin,{phase,life,at,halfWidth:f.vfxHalfWidth??s.width,points,links:f.vfxLinks,owner:f.caster});
}
function golemTick(k,s,dt){golem??={x:player.x,y:player.y,target:null,last:null,next:Math.max(t,ready[k]||0),strike:0};const q=golem,avail=nearby(player.x,player.y,s.radius*M);let target=avail.find(m=>m.id===q.target);if(!target&&avail.length){target=avail.find(m=>m.id!==q.last)||avail[0];q.target=target.id}const tx=target?.x??player.x-18,ty=target?.y??player.y+8,[dx,dy]=unit(tx-q.x,ty-q.y),L=Math.min(Math.max(0,dist(tx,ty,q.x,q.y)-12),dt*100),nx=q.x+dx*L,ny=q.y+dy*L;if(!blocked(nx,ny,6)&&dist(nx,ny,player.x,player.y)<=s.radius*M+12){q.x=nx;q.y=ny}else if(dist(q.x,q.y,player.x,player.y)>s.radius*M+16){const [ux,uy]=unit(player.x-q.x,player.y-q.y);q.x+=ux*dt*100;q.y+=uy*dt*100}if(target&&t>=q.next&&dist(q.x,q.y,target.x,target.y)<25+hitPad(target)&&combatSight(q.x,q.y,target.x,target.y)){applyDamage(k,s,[target]);visual(k,target.x,target.y,12,q);q.next=t+s.interval;ready[k]=q.next;q.last=target.id;q.target=null;q.strike=.32}}
function drawGolem(q){const gx=q.x,gy=q.y,phase=Math.sin(t*9),swing=q.strike>0?5:0;ctx.save();oval(gx,gy+6,12,4,'#2c2a3370');oval(gx-5,gy+1+phase*2,4.8,7,'#796448');oval(gx+5,gy+1-phase*2,4.8,7,'#796448');oval(gx-10,gy-7,5,8,'#8d7658');oval(gx+10+swing,gy-7-swing,5,8,'#8d7658');oval(gx,gy-7,10,11,'#967653');oval(gx,gy-19,7,6,'#d2b780');oval(gx-2.5,gy-20,1.2,1.2,'#c9e99d');oval(gx+2.5,gy-20,1.2,1.2,'#c9e99d');ctx.restore()}

function poison(k,m,s,refresh=false){
 if(m.v3Poison?.end>t&&!refresh)return false;
 const duration=s.poisonDuration??s.duration;
 m.v3Poison={k,at:t+1,end:t+duration,s:{...s,damage:s.damage/s.ticks,noEcho:true}};
 return true;
}
function tickPoison(){
 for(const m of mobs){const z=m.v3Poison;if(!z)continue;
  while(z.at<=t+1e-6&&z.at<=z.end+1e-6&&!m.gone&&m.hp>0){applyDamage(z.k,z.s,[m]);visual(z.k,m.x,m.y,18,player,{phase:'tick'});z.at+=1}
  if(z.at>z.end+1e-6||m.gone||m.hp<=0)delete m.v3Poison;
 }
}
function castSkill(k,q){if(!rank(k)||!R().permitted(mage,k)||R().nodes[k].passive||!slots.includes(k)||cd[k]>t)return false;const s=spec(k),mode=s.mode,fxOrigin={x:player.x,y:player.y};let x=q.x,y=q.y,d=dist(player.x,player.y,x,y),targets=[],links=[],rad=(s.radius??1.8*s._radiusFactor)*M;if((s.healthCost||0)>=player.hp)return false;
 if(mode==='curseChain'||mode==='poison'){
  const avail=nearby(player.x,player.y,180*s._rangeFactor);if(!avail.length)return false;
  const m=mode==='curseChain'?avail[0]:avail.find(m=>m.id===target)||avail[0];targets=[m];x=m.x;y=m.y;
  if(mode==='curseChain'){
   const seen=new Set([m.id]),depths=[0],jump=s.jumpRange*s._radiusFactor;links=[[player.x,player.y,x,y]];
   for(let i=0;i<targets.length;i++)for(const q of nearby(targets[i].x,targets[i].y,jump,true,seen))if(!seen.has(q.id)){seen.add(q.id);targets.push(q);depths.push(depths[i]+1);links.push([targets[i].x,targets[i].y,q.x,q.y])}
   applyDamage(k,s,targets,depths.map(d=>Math.max(s.minRatio,s.falloff**d)));
  }else{
   if(!poison(k,m,{...s,damage:s.damage*(1+echo/100)},true))return false;echo=0;
  }
 }else if(mode==='poisonCloud'){
  if(d>192*s._rangeFactor||!combatSight(player.x,player.y,x,y)||events.length>=400)return false;
  const land=t+s.delay;event({kind:'poisonCloud',k,at:land,born:land,end:land+s.duration,interval:.1,x,y,rad,s:{...s,damage:s.damage*(1+echo/100),noEcho:true},hit:new Set(),landed:false});echo=0;
 }else if(['target','chain','targetTicks'].includes(mode)){const avail=nearby(player.x,player.y,180*s._rangeFactor);if(!avail.length)return false;const m=avail.find(m=>m.id===target)||avail[0];targets=[m];x=m.x;y=m.y;if(mode==='chain')for(let i=1;i<s.ratios.length;i++){const z=nearby(targets.at(-1).x,targets.at(-1).y,90*s._rangeFactor).find(m=>!targets.includes(m));if(!z)break;targets.push(z)}
  if(mode==='targetTicks'||s.delay){const n=s.ticks||1;for(let i=0;i<n;i++)event({kind:'damage',k,s:{...s,damage:(s.damage||0)/n},ids:targets.map(m=>m.id),at:t+(s.delay||0)+(s.duration||0)/n*(i+1)})}else applyDamage(k,s,targets,s.ratios||targets.map(()=>1));
 }else if(mode==='line'){if(d<5)return false;const [dx,dy]=unit(x-player.x,y-player.y),[ex,ey]=spellBeamEnd(player.x,player.y,dx,dy,s.range??200*s._rangeFactor),L=dist(player.x,player.y,ex,ey),w=s.width||18;targets=nearby(player.x,player.y,L).filter(m=>(m.x-player.x)*dx+(m.y-player.y)*dy>=-hitPad(m)&&(m.x-player.x)*dx+(m.y-player.y)*dy<=L+hitPad(m)&&Math.abs((m.y-player.y)*dx-(m.x-player.x)*dy)<=w+hitPad(m));applyDamage(k,s,targets,targets.map((_,i)=>i?s.falloff||1:1));x=player.x+dx*L;y=player.y+dy*L;
 }else if(['area','selfArea','areaTicks'].includes(mode)){if(mode==='selfArea'){x=player.x;y=player.y}else if(d>192*s._rangeFactor||!combatSight(player.x,player.y,x,y))return false;if(mode==='areaTicks')event({kind:mode,k,x,y,rad,at:t+1,end:t+s.duration,interval:1,s:{...s,damage:s.damage/s.duration}});else applyDamage(k,s,nearby(x,y,rad));
 }else if(['healTarget','healTargetTicks','shieldTarget','healAreaTicks','shieldArea','resistArea','cleanse'].includes(mode)){if(mode==='healTarget')heal(s.heal);else if(mode==='healTargetTicks')event({kind:mode,k,at:t+1,end:t+s.duration,interval:1,s:{...s,heal:s.heal/s.duration}});else if(mode==='shieldTarget'||mode==='shieldArea'){addShield(s.shield,s.duration);if(s.cleanse)playerSlowUntil=t}else if(mode==='cleanse')playerSlowUntil=t;else if(mode==='resistArea'){if(d>192*s._rangeFactor||!combatSight(player.x,player.y,x,y))return false;if(d<=rad){resist=s.resist;resistEnd=t+s.duration}}else {if(d>192*s._rangeFactor||!combatSight(player.x,player.y,x,y))return false;event({kind:mode,k,x,y,rad,at:t+1,end:t+s.duration,interval:1,s:{...s,heal:s.heal/s.duration}})}
 }else if(mode==='stoneWall'||mode==='thornWall'){if(d>192*s._rangeFactor||d<22||!combatSight(player.x,player.y,x,y))return false;const w=Math.abs(x-player.x)>Math.abs(y-player.y)?14:96,h=w===14?96:14;if(spawnReserved({x:x-w/2,y:y-h/2,w,h})||[[-w/2,-h/2],[w/2,h/2],[-w/2,h/2],[w/2,-h/2]].some(([a,b])=>blocked(x+a,y+b,4)))return false;walls.push({x:x-w/2,y:y-h/2,w,h,end:t+s.duration,kind:mode==='thornWall'?'thornWall':'stoneWall',vfxSkill:k});if(mode==='thornWall')event({kind:mode,k,x,y,rad:50,w,h,s,at:t,end:t+s.duration,interval:1,hits:{}})
 }else if(mode==='firewall'){if(d>192*s._rangeFactor||!combatSight(player.x,player.y,x,y))return false;event({kind:mode,k,x,y,rad:1.5*M*s._radiusFactor,s,at:t,end:t+s.duration,interval:.18,hits:new Set(),dx:Math.abs(x-player.x)<=Math.abs(y-player.y)})
 }else if(mode==='grove'){if(d>192*s._rangeFactor||!combatSight(player.x,player.y,x,y))return false;const half=rad;const boxes=[{x:x-half,y:y-half,w:2*half,h:8},{x:x-half,y:y-half,w:8,h:2*half},{x:x+half-8,y:y-half,w:8,h:2*half}];if(boxes.some(b=>spawnReserved(b)||blocked(b.x,b.y,4)||blocked(b.x+b.w,b.y+b.h,4)))return false;walls.push(...boxes.map(b=>({...b,kind:'grove',end:t+s.duration,vfxSkill:k})));event({kind:'healAreaTicks',k,x,y,rad,at:t+1,end:t+s.duration,interval:1,s:{...s,heal:s.heal/s.duration}})
 }else if(mode==='blink'){if(d<8)return false;const [dx,dy]=unit(x-player.x,y-player.y),L=Math.min(d,s.range*M),tx=player.x+dx*L,ty=player.y+dy*L;if(blocked(tx,ty,10)||!combatSight(player.x,player.y,tx,ty))return false;player.x=tx;player.y=ty;x=tx;y=ty
 }else if(mode==='decoy'){if(d>192*s._rangeFactor||!combatSight(player.x,player.y,x,y))return false;event({kind:'decoy',k,x,y,rad,end:t+s.duration,at:t,interval:.25,s})}
 else if(mode==='echo')echo=s.echo;else if(mode==='revive'){hint('Воскрешение доступно в совместной игре');return false}else throw Error('Unhandled V3 mode '+mode);
 player.hp-=s.healthCost||0;cd[k]=t+s.cd;const area=['area','selfArea','areaTicks','firewall','grove','healAreaTicks','shieldArea','resistArea','cleanse','poisonCloud'].includes(mode);
 const self=['healTarget','healTargetTicks','shieldTarget','shieldArea','cleanse','echo'].includes(mode);
 visual(k,self?player.x:x,self?player.y:y,area?rad:18,fxOrigin,{phase:s.delay||mode==='targetTicks'?'charge':'cast',life:s.delay||(mode==='targetTicks'?.24:undefined),halfWidth:s.width,points:targets.map(m=>[m.x,m.y]),links});cast='';aim=null;return true;
}
function tick(dt){reconcile();if(player.hp<=0||rewardPhase()){for(const m of mobs)delete m.v3Poison;return}tickPoison();
 let healRate=0;const moss=passiveRank('earth:moss')&&t-lastHit>=3,presence=passiveRank('light:presence');if(moss)healRate+=spec('earth:moss').healRate;if(presence)healRate+=spec('light:presence').healRate;if(healRate){const before=player.hp;passiveHeal((R().rebalance?Math.min(B().passiveHealPerSecond,healRate):healRate)*dt);if(player.hp>before){if(moss)pulseVisual('earth:moss',player,player,'tick',1.1);if(presence)pulseVisual('light:presence',player,player,'tick',1.1)}}
 if(passiveRank('light:roof')&&t>=(ready.roof||0)){const s=spec('light:roof');addShield(s.shield,s.interval,'light:roof');pulseVisual('light:roof',player);ready.roof=t+s.interval}if(passiveRank('dark:promise')&&player.hp<30&&t>=(ready.promise||0)){const s=spec('dark:promise');addShield(s.shield,s.duration,'dark:promise');pulseVisual('dark:promise',player);ready.promise=t+s.interval}
 const movedNow=lastPosition&&dist(lastPosition.x,lastPosition.y,player.x,player.y)>1;lastPosition={x:player.x,y:player.y};
 for(const k of known()){const s=spec(k),mode=s.mode;if(mode==='golem'){golemTick(k,s,dt);continue}if(!['pulse','rotate','golem','meteors','trail','iceTrail'].includes(mode)||t<(ready[k]||0))continue;ready[k]=t+(s.interval||.4);
  if(['pulse','rotate','golem'].includes(mode)){let ts=nearby(player.x,player.y,(s.radius||2.4)*M);if(['rotate','golem'].includes(mode)&&ts.length){const m=ts.find(m=>m.id!==lastTarget[k])||ts[0];lastTarget[k]=m.id;ts=[m]}else if(s.count)ts=ts.slice(0,s.count);applyDamage(k,s,ts,ts.map((_,i)=>i<(s.softCap||999)?1:.5));for(const m of ts)visual(k,m.x,m.y,10)}
  else if(mode==='meteors'){const points=nearby(player.x,player.y,s.range*M).slice(0,s.count).map(m=>({x:m.x,y:m.y}));if(points.length)event({kind:mode,k,s,points,rad:s.radius*M,at:t+s.delay})}
  else if(movedNow)event({kind:mode,k,s,x:player.x,y:player.y,rad:16*s._radiusFactor,born:t,at:t,end:t+(s.duration||s.trailTime||2.5),interval:.2,hits:new Set()});
 }
 const old=events;events=[];for(const z of old){if(R().nodes[z.k]?.passive&&!passiveRank(z.k))continue;if(z.at>t){events.push(z);continue}const {kind,k,s}=z;if(kind==='poisonCloud'){if(t>z.end+1e-6)continue;if(!z.landed){z.landed=true;visual(k,z.x,z.y,z.rad,player,{phase:'impact'})}for(const m of nearby(z.x,z.y,z.rad)){if(z.hit.has(m.id))continue;z.hit.add(m.id);if(poison(k,m,s))visual(k,m.x,m.y,18,player,{phase:'tick'})}}else if(kind==='damage'||kind==='burn'||kind==='burnTicks'){const ts=z.ids.map(i=>mobs.find(m=>m.id===i)).filter(Boolean);applyDamage(k,s,ts,k==='dark:black'&&z.ratios?ts.map(m=>z.ratios[z.ids.indexOf(m.id)]):z.ratios);if(vfx)for(const m of ts)visual(s.echoScale?'dark:double':k,m.x,m.y,18,player,{phase:'impact'});}else if(kind==='areaTicks'){const ts=nearby(z.x,z.y,z.rad);applyDamage(k,{...s,freeze:z.at+1>z.end?s.freeze:0},ts);if(vfx)visual(k,z.x,z.y,z.rad,player,{phase:'tick',...(k==='volt:rod'?{points:ts.map(m=>[m.x,m.y])}:{})});}else if(kind==='healTargetTicks'){const hp=player.hp;heal(s.heal);if(vfx&&player.hp>hp)visual(k,player.x,player.y,20,player,{phase:'tick'});}else if(kind==='healAreaTicks'){if(dist(player.x,player.y,z.x,z.y)<=z.rad){const hp=player.hp;heal(s.heal);if(vfx&&player.hp>hp)visual(k,z.x,z.y,z.rad,player,{phase:'tick'});}}else if(kind==='meteors'){const ts=[...new Set(z.points.flatMap(p=>nearby(p.x,p.y,z.rad)))];applyDamage(k,s,ts);for(const p of z.points)visual(k,p.x,p.y,z.rad,player,{phase:'impact'})}else if(kind==='thornWall'){for(const m of nearby(z.x,z.y,z.rad).filter(m=>Math.abs(m.x-z.x)<=z.w/2+10+hitPad(m)&&Math.abs(m.y-z.y)<=z.h/2+10+hitPad(m))){if((z.hits[m.id]||0)<s.cap){z.hits[m.id]=(z.hits[m.id]||0)+s.damage;applyDamage(k,s,[m])}}}else if(['trail','iceTrail','firewall'].includes(kind)){for(const m of nearby(z.x,z.y,z.rad+8)){if(kind==='firewall'&&(z.dx?Math.abs(m.y-z.y)>8+hitPad(m):Math.abs(m.x-z.x)>8+hitPad(m)))continue;if(kind==='iceTrail'){slow(m,s.slow,t+.4);if(!m.boss&&(m.v3TrailFreeze||0)<=t){freezeMob(m,s.freeze);m.v3TrailFreeze=t+s.freezeCD}}else if(!z.hits.has(m.id)){z.hits.add(m.id);m.v3Burn??={};if((m.v3Burn[k]||0)<=t){m.v3Burn[k]=t+s.burn;event({kind:'burnTicks',k,s:{...s,damage:s.damage*.5/s.burn},ids:[m.id],at:t+.5,end:t+s.burn,interval:.5})}else if(kind==='trail'){m.v3Burn[k]=t+s.burn;for(const e of [...old,...events])if(e.kind==='burnTicks'&&e.k===k&&e.ids.includes(m.id))e.end=Math.max(e.end,m.v3Burn[k])}}}}if(z.interval&&z.at+z.interval<=z.end+.000001){z.at+=z.interval;events.push(z)}}
 if(!passiveRank('earth:meteor'))golem=null;else if(golem)golem.strike=Math.max(0,golem.strike-dt);mobs=mobs.filter(m=>!m.gone||m.boss);
}
function decoy(m){return events.find(z=>z.kind==='decoy'&&z.end>t&&dist(z.x,z.y,m.x,m.y)<z.rad)}
function gearDamage(m,base,autonomous=false){const before=m.hp;let amount=base*(1+bonusDamage(m)/100);if(R().rebalance){const mark=marks.get(m.id);if(mark&&mark[1]>0){amount+=mark[0]/U;mark[1]--}}if(autonomous)amount=limitAuto(m,amount);hit(m,amount);const removed=Math.max(0,before-Math.max(0,m.hp))*U;if(removed){if(passiveRank('light:banner'))pulseVisual('light:banner',m);if(before<m.max/3){if(passiveRank('dark:pulse'))pulseVisual('dark:pulse',m);if(passiveRank('dark:oath'))pulseVisual('dark:oath',m)}}if(removed&&passiveRank('dark:hunger')&&t>=(ready.hunger||0)){const s=spec('dark:hunger');const hp=player.hp;passiveHeal(Math.min(removed*s.life,s.healCap));if(player.hp>hp)pulseVisual('dark:hunger',player,m);ready.hunger=t+s.interval}}
function weaponHit(m,base){gearDamage(m,base);weaponProc(m)}
function weaponProc(m){if(passiveRank('volt:step')&&m.hp>0&&t>=(ready.weapon||0)){const s=spec('volt:step');ready.weapon=t+s.interval;applyDamage('volt:step',s,[m]);visual('volt:step',m.x,m.y)}}
function paint(){if(!twilight||!R())return;if(!net)for(const m of mobs){const z=m.v3Poison;if(z&&z.end>t&&!m.gone&&m.hp>0)root.NightmareVfxV3?.field(ctx,z.k,{x:m.x,y:m.y,radius:18,kind:'poison',end:z.end},t,.7)}const list=net?remote:events;for(const z of list){const k=z.skill||z.k;if(!k||!R().nodes[k]||Number.isFinite(z.end)&&z.end<=t||k==='earth:grove'&&z.kind==='healAreaTicks')continue;if(z.kind==='poisonCloud'&&z.born>t)continue;if(z.kind==='poisonCloud'){root.NightmareVfxV3?.field(ctx,k,{x:z.x,y:z.y,radius:z.radius??z.rad,kind:'poisonCloud',end:z.end},t,.7);continue}if(z.kind==='poison'){const m=mobs.find(m=>m.id===z.mob&&!m.gone&&m.hp>0);if(m)root.NightmareVfxV3?.field(ctx,k,{x:m.x,y:m.y,radius:18,kind:'poison',end:z.end},t,.7);continue}const yy=z.y,xx=z.x,r=z.radius??z.rad;if(Number.isFinite(xx)&&Number.isFinite(yy)&&Number.isFinite(r)&&['trail','iceTrail','firewall','areaTicks','healAreaTicks','meteorWarning','decoy','grove'].includes(z.kind)){if(root.NightmareVfxV3?.field(ctx,k,{...z,kind:k==='earth:grove'?'grove':z.kind},t,list.length>30?.5:1))continue;ctx.save();ctx.globalAlpha=.52;ctx.strokeStyle=color(k);ctx.fillStyle=color(k)+'33';ctx.lineWidth=1.6;ctx.beginPath();if(z.kind==='firewall')ctx.rect(xx-r,yy-5,r*2,10);else ctx.arc(xx,yy,r,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore()}if(z.kind==='meteors'&&z.at>t)for(const p of z.points){if(!root.NightmareVfxV3?.field(ctx,k,{...p,kind:'meteorWarning',rad:z.rad,start:z.at-(z.s.delay||.5),end:z.at},t))ring(p.x,p.y,z.rad,'#ff7554',2)}}
 for(const z of walls)if(z.vfxSkill&&!['grove','thornWall','stoneWall'].includes(z.kind))root.NightmareVfxV3?.field(ctx,z.vfxSkill,{...z,x:z.x+z.w/2,y:z.y+z.h/2,radius:Math.max(z.w,z.h)/2},t);
 for(const k of known()){const s=spec(k);if(['fire:crown','ice:mist','volt:cloud','dark:silent','volt:ring','light:presence','light:banner','ice:veil','dark:oath'].includes(k)){const radius=(s.radius||2.4)*M;if(root.NightmareVfxV3?.field(ctx,k,{x:player.x,y:player.y,radius,kind:'aura'},t,.7))continue;ctx.save();ctx.globalAlpha=.32;ctx.strokeStyle=color(k);ctx.lineWidth=3;ctx.beginPath();ctx.arc(player.x,player.y,radius,0,Math.PI*2);ctx.stroke();ctx.restore();if(k==='volt:cloud'){glow(player.x,player.y-33,10,color(k),.8);oval(player.x,player.y-33,5,5,color(k))}}}
 if(net){for(const q of remoteActors.companions||[])drawGolem(q);for(const z of remoteActors.auras||[])if(z.owner!==net.s?.me?.id){if(root.NightmareVfxV3?.field(ctx,z.skill,{...z,kind:'aura'},t,.7))continue;ctx.save();ctx.globalAlpha=.27;ctx.strokeStyle=color(z.skill);ctx.lineWidth=2;ctx.beginPath();ctx.arc(z.x,z.y,z.radius,0,Math.PI*2);ctx.stroke();ctx.restore();if(z.skill==='volt:cloud')oval(z.x,z.y-33,5,5,color(z.skill))}}else if(golem)drawGolem(golem);
}
root.NightmareSkillV3Solo={passiveSwapWait,allowLoadout,recordLoadout,passiveHeal,gearDamage,passiveRank,activePassives:known,setPassive,reconcile,cast:castSkill,tick,reset,incoming,paint,onlineZones,onlineEffect,decoy,weaponProc,weaponHit,paintEffects,passiveVisual,gearVisual};
})(globalThis);