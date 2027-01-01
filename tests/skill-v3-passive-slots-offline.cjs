const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const ctx={console,player:{x:0,y:0,hp:50},mage:'light',ranks:{},slots:[null,null,null,null],net:null,twilight:1,t:100,mobs:[],cd:{},fx:[],spellText:{},target:null,
 rewardPhase:()=>false,dist:(x,y,a,b)=>Math.hypot(a-x,b-y),emergeProgress:()=>1,combatSight:()=>true,blocked:()=>false,sparkBurst:()=>{},spellSound:()=>{},hint:()=>{},moveWorld:(m,x,y)=>{m.x+=x;m.y+=y},hit:(m,damage)=>{m.hp-=damage;if(m.hp<=0)m.gone=true}};
ctx.allocation=k=>ctx.ranks[k]||{power:0,haste:0};vm.createContext(ctx);
for(const f of ['skill-tree-v3-data.js','skill-tree-v3-rules.js','passive-balance-v1.js','skill-tree-v3-runtime.js','skill-tree-v3-solo.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../client',f),'utf8'),ctx,{filename:f});
const R=ctx.NightmareSkillV3Runtime,S=ctx.NightmareSkillV3Solo;
let count=0;
for(const [k,n] of Object.entries(R.nodes)){if(!n.passive)continue;
 S.reset();ctx.mage=k.startsWith('dark:')?'dark':'light';ctx.player.hp=50;ctx.ranks={[k]:{power:5,haste:0}};ctx.slots=[null,null,null,null];
 assert.equal(S.passiveRank(k),0);assert.equal(S.setPassive(k,true),false);ctx.slots=[k,null,null,null];assert.equal(S.passiveRank(k),0);
 assert.equal(S.setPassive(k,'true'),false);assert.equal(S.setPassive(k,true),true);assert.equal(S.setPassive(k,true),true);
 assert.equal(S.passiveRank(k),5);assert.deepEqual(Array.from(S.activePassives()),[k]);assert.equal(S.cast(k,ctx.player),false);
 ctx.slots=[null,null,null,null];S.reconcile();ctx.slots=[k,null,null,null];assert.equal(S.passiveRank(k),0);
 assert.equal(S.setPassive(k,true),true);assert.equal(S.setPassive(k,false),true);assert.equal(S.setPassive(k,false),true);assert.equal(S.passiveRank(k),0);
 S.setPassive(k,true);ctx.player.hp=0;S.reconcile();ctx.player.hp=50;assert.equal(S.passiveRank(k),0);count++;
}
assert.equal(count,24);
const keys=['fire:crown','fire:seal','ice:veil','earth:meteor'];ctx.mage='light';ctx.ranks=Object.fromEntries(keys.map(k=>[k,{power:5,haste:0}]));ctx.slots=keys.slice();ctx.t=100;S.reset();
const m={id:1,x:8,y:0,hp:100,max:100,boss:false,freezeReady:0,frozenUntil:0};ctx.mobs=[m];
S.tick(.1);assert.equal(m.hp,100);assert.equal(S.incoming(20),20);
S.setPassive('fire:crown',true);S.setPassive('ice:veil',true);S.tick(.1);assert.ok(m.hp<100);assert.ok(Math.abs(S.incoming(20)-20*(1-R.stats('ice:veil',5).resist/100))<1e-9);
S.setPassive('fire:crown',false);S.setPassive('ice:veil',false);const hp=m.hp;ctx.t+=5;S.tick(.1);assert.equal(m.hp,hp);assert.equal(S.incoming(20),20);
S.setPassive('fire:seal',true);S.tick(.1);S.setPassive('fire:seal',false);ctx.t+=3;S.tick(.1);assert.equal(m.hp,hp,'scheduled meteor canceled');
S.setPassive('earth:meteor',true);S.tick(.1);assert.ok(m.hp<hp);const golemHp=m.hp;S.setPassive('earth:meteor',false);S.setPassive('earth:meteor',true);ctx.t+=.01;S.tick(.1);assert.equal(m.hp,golemHp,'off/on cannot reset companion attack cooldown');
S.reset();S.weaponHit(m,1);assert.equal(m.hp,golemHp-1,'automatic gear strike still works without active skills');
ctx.net={s:{activePassives:['fire:crown']}};assert.equal(S.passiveRank('fire:crown'),5);assert.equal(S.setPassive('fire:crown',false),false);ctx.net.s.activePassives=[];assert.equal(S.passiveRank('fire:crown'),0);
const payload=JSON.parse(fs.readFileSync(path.join(__dirname,'../server/passive-balance-v1.json'),'utf8'));
assert.equal(JSON.stringify(R.balance),JSON.stringify(payload));
ctx.net=null;ctx.ranks={'ice:veil':{power:5,haste:0}};ctx.slots=['ice:veil',null,null,null];ctx.player.hp=100;S.reset();S.setPassive('ice:veil',true);assert.equal(S.incoming(100,null,25),70);
S.reset();ctx.t=200;const dummy={id:301,x:0,y:0,hp:1e5,max:1e5};let before=dummy.hp;
const rate=payload.referenceSpellDps[4]*payload.autonomousRate/25,cap=rate*payload.autonomousBurstSeconds;
for(let i=0;i<=300;i++){ctx.t=200+i*.1;S.gearDamage(dummy,100,true)}
assert.ok(Math.abs(before-dummy.hp-(cap+30*rate))<1e-6);
S.reset();ctx.player.hp=10;ctx.t=300;assert.equal(S.passiveHeal(100),10);assert.equal(S.passiveHeal(100),0);ctx.t=301;assert.equal(S.passiveHeal(100),2);
const h=fs.readFileSync(path.join(__dirname,'../client/index.html'),'utf8');assert.ok(h.includes("networkAction('passiveSet',{spell:k,enabled})"));assert.ok(h.includes("V3?.nodes[k]?.passive)return;"));assert.ok(h.includes("on?'ВКЛ':'ВЫКЛ'"));
console.log('PASS exact offline runtime, all 24 learned/equipped/activated gates, no passive cast, pulse/resist/meteor cancel, golem cooldown, independent gear strike, authoritative online snapshot/HUD route');
