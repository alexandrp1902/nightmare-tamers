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
 if(v.mode)assert.equal(spellDirectDamage(k),v.damage||0,'base spell-book damage of '+k);
 assert.ok(spellFacts(k).primary.startsWith('Урон'),'all abilities document damage '+k);
}
const practice=$('practiceSpells');
for(const [key,number] of [['firefly','Урон: 1'],['ember','Урон взрывом: 2'],['shield','Урон: 0']]){
 practice.children.at(-1).children.find(b=>b.dataset.spellKey===key).onclick({detail:0});
 const shown=flatten(practice.children[0]);assert.ok(shown.includes(number),shown);
 if(key==='ember')assert.ok(shown.includes('По льду: 4 урона'));
}
assert.ok(spellFacts('stormCharge').text.includes('за импульс: 1,15'));
assert.ok(spellFacts('fireWall').text.includes('за импульс: 0,9'));
assert.ok(spellFacts('fireTrail').text.includes('Не чаще одного раза в 0,75 с'));
assert.ok(spellFacts('chain').text.includes('1 каждому из следующих'));
assert.ok(spellFacts('heal').text.includes('до 24 здоровья'));
initLocalGear(false);resetProgress('light');begin(300);player.x=firstDream.x;player.y=firstDream.y;
assert.ok(startNightmare());player.x=180;player.y=245;
ranks.firefly={power:3};ranks.ember={power:3};learnedSlots=['firefly','ember',null,null];slots=learnedSlots;bindSlots();
assert.ok(buttons.children[0].title.includes('1,44'));
assert.ok(buttons.children[1].title.includes('3,24'));
mobs=[{id:8,x:205,y:245,hp:12,max:12,s:0}];
fire('firefly',player);assert.ok(Math.abs(mobs[0].hp-(12-1.44))<1e-8);
const before=mobs[0].hp;fire('ember',{x:205,y:245});t=orbs[0].end+.01;stepEmbers();
assert.ok(Math.abs(mobs[0].hp-(before-3.24))<1e-8);
assert.ok(spellFacts('ember',true,true).text.includes('2,88'));assert.ok(!spellFacts('ember',true,true).text.includes('По льду'));
net={s:{me:{auraBoost:.1}}};
assert.ok(spellFacts('ember',true,true).text.includes('3,168'));syncSpellButton(buttons.children[1],'ember');assert.ok(buttons.children[1].title.includes('3,168'));
net=null;leaveNightmare();openInventory();gearTab='loot';renderInventory();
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
