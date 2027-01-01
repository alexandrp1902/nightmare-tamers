const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const ctx={console,player:{x:0,y:0,hp:100},mage:'light',net:null,twilight:1,t:100,localGear:{equipped:{}},ranks:{},slots:[],mobs:[],cd:{},fx:[],spellText:{},target:null,cast:'',aim:null,GEAR_SLOTS:{hand:'hand',body:'body',cloak:'cloak',hat:'hat'},
 v3Mode:()=>true,rewardPhase:()=>false,dist:(x,y,a,b)=>Math.hypot(a-x,b-y),emergeProgress:()=>1,combatSight:()=>true,blocked:()=>false,sparkBurst:()=>{},hint:()=>{},spellSound:()=>{},moveWorld:(m,x,y)=>{m.x+=x;m.y+=y},hit:(m,d)=>{m.hp-=d;if(m.hp<=0)m.gone=true},spellBeamEnd:(x,y,dx,dy,len)=>[x+dx*len,y+dy*len]};
ctx.window=ctx;ctx.allocation=k=>ctx.ranks[k]||{power:0,haste:0};ctx.gearV2Item=k=>ctx.NightmareGearV2Data.items.find(x=>x.id===k)||null;ctx.statsForGear=ctx.gearV2Item;vm.createContext(ctx);
const base=path.join(__dirname,'../client');
for(const f of ['gear-v2-data.js','skill-tree-v3-data.js','skill-tree-v3-rules.js','passive-balance-v1.js','skill-tree-v3-runtime.js','skill-tree-v3-solo.js'])vm.runInContext(fs.readFileSync(path.join(base,f),'utf8'),ctx,{filename:f});
const source=fs.readFileSync(path.join(base,'index.html'),'utf8');
for(const name of ['gearMagicAffixes','skillGearModifiers']){const line=source.split('\n').find(x=>x.startsWith('function '+name+'('));assert.ok(line);vm.runInContext(line,ctx)}
const R=ctx.NightmareSkillV3Runtime,S=ctx.NightmareSkillV3Solo;
const plain=o=>JSON.parse(JSON.stringify(o));
assert.deepEqual(plain(ctx.NightmareGearV2Data),JSON.parse(fs.readFileSync(path.join(__dirname,'../server/gear-v2.json'),'utf8')));
function equip(slot,kind){ctx.localGear.equipped[slot]=kind?{id:'fixture-'+slot,kind}:null}
function select(k){ctx.ranks[k]={power:5,haste:0};ctx.slots=[k,null,null,null];ctx.cd={}}
function mobAt(x,y=0){const m={id:42,x,y,hp:100,max:100,boss:false,freezeReady:0,frozenUntil:0};ctx.mobs=[m];ctx.target=m.id;return m}
equip('hat','g2-hat-light');assert.deepEqual(plain(ctx.skillGearModifiers()),{rangePct:0,radiusPct:7});
select('light:spark');let m=mobAt(190);assert.equal(S.cast('light:spark',m),false);assert.equal(m.hp,100);
equip('hand','g2-wand-light');equip('hat',null);assert.deepEqual(plain(ctx.skillGearModifiers()),{rangePct:12,radiusPct:0});
assert.equal(S.cast('light:spark',m),true);assert.ok(m.hp<100);
select('fire:ball');m=mobAt(64.5);assert.equal(S.cast('fire:ball',ctx.player),true);assert.equal(m.hp,100);
equip('hat','g2-hat-light');ctx.cd={};assert.equal(S.cast('fire:ball',ctx.player),true);assert.ok(m.hp<100);
select('fire:ball');m=mobAt(200);equip('hand',null);assert.equal(S.cast('fire:ball',m),false);
equip('hand','g2-wand-light');assert.equal(S.cast('fire:ball',m),true);assert.ok(m.hp<100);
select('fire:flame');m=mobAt(160);equip('hand',null);assert.equal(S.cast('fire:flame',m),true);assert.equal(m.hp,100);
ctx.cd={};equip('hand','g2-wand-light');assert.equal(S.cast('fire:flame',m),true);assert.ok(m.hp<100);
const geom=R.geometry('fire:flame',5,ctx.skillGearModifiers());assert.equal(geom.range,168.00000000000003);assert.equal(R.effectiveStats('fire:flame',5,ctx.skillGearModifiers()).width,18);
assert.ok(R.fact('fire:ball',5,ctx.skillGearModifiers()).includes('Дальность'));
assert.ok(R.fact('fire:ball',5,ctx.skillGearModifiers()).includes('Радиус'));
select('fire:crown');S.reset();m=mobAt(106);equip('hat',null);S.tick(.1);assert.equal(m.hp,100);S.setPassive('fire:crown',true);S.tick(.1);assert.equal(m.hp,100);
equip('hat','g2-hat-light');ctx.t+=2.1;S.tick(.1);assert.ok(m.hp<100);const hp=m.hp;
equip('hat',null);ctx.t+=2.1;S.tick(.1);assert.equal(m.hp,hp);
equip('hand','g2-hat-light');assert.deepEqual(plain(ctx.skillGearModifiers()),{rangePct:0,radiusPct:0});
ctx.net={s:{me:{magicModifiers:{rangePct:9,radiusPct:5}},passiveSwapWait:4}};assert.deepEqual(plain(ctx.skillGearModifiers()),{rangePct:9,radiusPct:5});assert.equal(S.allowLoadout(['fire:crown'],[]),false);ctx.net=null;
S.reset();ctx.t=200;assert.equal(S.allowLoadout(['fire:crown'],[]),true);S.recordLoadout(['fire:crown'],[]);assert.equal(S.passiveSwapWait(),5);
assert.equal(S.allowLoadout(['ice:mist'],['fire:crown']),false);assert.equal(S.allowLoadout([],['fire:crown']),true);assert.equal(S.allowLoadout(['fire:crown'],['fire:crown']),true);
ctx.t=205;assert.equal(S.allowLoadout(['ice:mist'],['fire:crown']),true);S.recordLoadout(['ice:mist'],['fire:crown']);ctx.twilight=0;assert.equal(S.allowLoadout(['fire:crown'],['ice:mist']),true);S.reset();assert.equal(S.passiveSwapWait(),0);
assert.ok(source.includes("g?.mode==='line'?spellBeamEnd")&&source.includes("Смена пассивок через")&&source.includes("Дальность заклинаний +")&&source.includes("Радиус эффектов +"));
console.log('PASS exact offline geometry, actual point/placement/radius/beam/passive hit boundaries, valid affixes, authoritative snapshot display, 5s local/UI swap gate');
