const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const nodes=new Map(),classes=new Map();
const el=()=>({dataset:{},style:{setProperty(){}},classList:{toggle(){}},attrs:{},children:[],value:'light',hidden:true,focus(){},addEventListener(){},setPointerCapture(){},
 replaceChildren(){this.children=[]},append(...a){this.children.push(...a)},prepend(...a){this.children.unshift(...a)},setAttribute(k,v){this.attrs[k]=v},getContext(){return{}}});
const box={assert,matchMedia:()=>({addEventListener(){}}),document:{
 getElementById(k){if(!nodes.has(k))nodes.set(k,el());return nodes.get(k)},querySelector(k){if(!classes.has(k))classes.set(k,el());return classes.get(k)},createElement:el,addEventListener(){}
},addEventListener(){},requestAnimationFrame(){},performance:{now:()=>10000}};
box.window=box;box.serverBook=JSON.parse(fs.readFileSync('server/spellbook.json','utf8'));
const source=fs.readFileSync('client/index.html','utf8').split('<script>')[1].split('</script>')[0];
const assertions=`
const flatten=(element)=>[element.textContent||'',...element.children.flatMap(flatten)].join(' ');
for(const [k,v] of Object.entries(serverBook)){
 if(v.mode||v.damage!==undefined)assert.equal(spellDirectDamage(k),v.damage||0,'base spell-book damage of '+k);
 if(v.cd!==undefined)assert.equal(sp[k][2],v.cd,'base cooldown agrees with authority for '+k);
 assert.ok(spellFacts(k).primary.startsWith('Урон'),'all abilities document damage '+k);
}
for(const [single,splash] of [['thorn','earth'],['spark','chain'],['siphon','bloodRing']]){
 assert.ok(spellDirectDamage(single)>spellDirectDamage(splash),single+' trades splash for damage per target');
}
// Fire is deliberately burst-oriented: the basic single-target spell trades
// splash for repeatable damage, not for greater damage in each individual cast.
const firefly=spellDirectDamage('firefly'),scatter=spellDirectDamage('scatterfire');
assert.ok(scatter>firefly&&sp.scatterfire[2]>sp.firefly[2],'rare area-fire cast hits harder');
assert.ok(firefly/sp.firefly[2]>scatter/sp.scatterfire[2],'single-target Firefly deals more damage per second against one enemy');
assert.ok(spellFacts('siphon').text.includes('90% фактически снятого здоровья'));
const practice=$('practiceSpells');
for(const [key,number] of [['firefly','Урон: 2,4'],['ember','Урон взрывом: 6,4'],['shield','Урон: 0']]){
 practice.children.at(-1).children.find(b=>b.dataset.spellKey===key).onclick({detail:0});
 const shown=flatten(practice.children[0]);assert.ok(shown.includes(number),shown);
 if(key==='ember')assert.ok(shown.includes('По льду: 8,4 урона'));
}
assert.ok(spellFacts('stormCharge').text.includes('за импульс: 1'));
assert.ok(spellFacts('fireWall').text.includes('за импульс: 0,9'));
assert.ok(spellFacts('fireTrail').text.includes('Не чаще одного раза в 0,75 с'));
assert.ok(spellFacts('chain').text.includes('0,95 каждому из следующих'));
assert.ok(spellFacts('heal').text.includes('до 24 здоровья'));
initLocalGear(false);resetProgress('light');begin(300);player.x=firstDream.x;player.y=firstDream.y;
assert.ok(startNightmare());player.x=180;player.y=245;
ranks.firefly={power:3};ranks.ember={power:3};learnedSlots=['firefly','ember',null,null];slots=learnedSlots;bindSlots();
assert.ok(buttons.children[0].title.includes('3,456'));
assert.ok(buttons.children[1].title.includes('9,216'));
mobs=[{id:8,x:205,y:245,hp:20,max:20,s:0}];
fire('firefly',player);assert.ok(Math.abs(mobs[0].hp-(20-3.456))<1e-8);
const before=mobs[0].hp;fire('ember',{x:205,y:245});t=orbs[0].end+.01;stepEmbers();
assert.ok(Math.abs(mobs[0].hp-(before-9.216))<1e-8);
assert.ok(spellFacts('ember',true,true).text.includes('9,216'));assert.ok(!spellFacts('ember',true,true).text.includes('По льду'));
net={s:{me:{auraBoost:.1}}};
assert.ok(spellFacts('ember',true,true).text.includes('10,138'));syncSpellButton(buttons.children[1],'ember');assert.ok(buttons.children[1].title.includes('10,138'));
net=null;
t=1;player.hp=50;target=79123;
mobs=[{id:89,x:205,y:245,hp:8,max:8,s:0},{id:90,x:184,y:245,hp:8,max:8,s:0,emergeUntil:1.55}];
fire('siphon',player);
assert.ok(Math.abs(player.hp-55.4)<1e-8);
assert.equal(mobs[0].hp,2);assert.equal(mobs[1].hp,8);
assert.ok(tipUntil>t&&tip.includes('+5,4'),'successful cast keeps the actual HP recovered visible');
assert.ok(fx.some(f=>f.kind==='life-gain'&&f.text==='+5,4 HP'));
t=10;player.hp=99.5;target=89;fire('siphon',player);
assert.equal(player.hp,100);
assert.ok(tip.includes('+0,5'));
t=20;let serverCast;net={room:45,q:null};target=89;player.hp=85;fire('siphon',player);serverCast=net.q;
assert.equal(serverCast.target,null,'stale selection was not forwarded to authoritative targeting');net=null;
slots=['rebirth',null,null,null];cd={};player.hp=64;
press('rebirth');assert.ok(tip.includes('только в командном бою'));assert.equal(cd.rebirth,undefined);
assert.equal(spellTargetLabel('rebirth'),'Воскрешение союзника');assert.ok(spellFacts('soulRecall').text.includes('12 своего здоровья'));
net={room:45,q:null,peers:new Map([[201,{id:201,sx:220,sy:245,hp:0}],[202,{id:202,sx:215,sy:245,hp:50}]])};
allyTarget=null;press('rebirth');assert.equal(net.q,null);assert.equal(cast,'rebirth');
assert.equal(allyAt({x:220,y:209},p=>p.hp<=0).id,201);
allyTarget=201;press('rebirth');assert.equal(net.q.ally,201);assert.equal(net.q.spell,'rebirth');assert.equal(cast,'');
net.q=null;player.hp=0;press('rebirth');assert.equal(net.q,null);
net=null;player.hp=64;
leaveNightmare();openInventory();gearTab='loot';renderInventory();
const lootDom=$('itemCells'),text=flatten(lootDom);
assert.ok(text.includes('Одна вещь за победу'));
assert.ok(!text.includes('55%')&&!text.includes('Если выпала вещь'));
for(const table of lootDom.children.filter(x=>x.className==='loot-list')){
 for(const row of table.children.filter(x=>x.className==='loot-row'))
  assert.ok(!String(row.children[2].textContent).includes('%'),'no user-facing chance per slot');
}
assert.equal(gearV2Source.dropShare,.55);assert.equal(LOOT_WEIGHTS.hand,30);
`;
vm.runInNewContext(fs.readFileSync('client/gear-v2-data.js','utf8')+'\n'+source+assertions,box);
console.log('PASS: real Firefly/Ember and rank-aware HUD, solo ice bonus, support zero, periodic and chain values, hidden loot odds and unchanged roll math');
