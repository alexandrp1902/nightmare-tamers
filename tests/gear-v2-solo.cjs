const fs=require('node:fs'),vm=require('node:vm'),a=require('node:assert/strict'),ops=[],elms=new Map(),saved={};
const ctx=new Proxy({globalAlpha:1},{get(o,k){return k in o?o[k]:(...v)=>ops.push([k,...v]);}});
const el=()=>({dataset:{},style:{setProperty(){}},classList:{toggle(){}},hidden:true,value:'wave',children:[],focus(){},
 addEventListener(){},replaceChildren(){this.children=[]},append(x){this.children.push(x)},setAttribute(){},prepend(x){this.children.unshift(x)},getContext(){return ctx;}});
const box={assert:a,ops,localStorage:{getItem:k=>saved[k],setItem(k,v){saved[k]=v;}},matchMedia:()=>({addEventListener(){}}),document:{
 getElementById(k){if(!elms.has(k))elms.set(k,el());return elms.get(k)},querySelector:el,createElement:el,addEventListener(){}
},addEventListener(){},requestAnimationFrame(){},performance:{now:()=>10000}};
box.window=box;
const page=fs.readFileSync('client/index.html','utf8');
a.equal((page.match(/gearV2Ui:1/g)||[]).length,2);a.ok(page.includes('<script src="./gear-image-art.js?v=4" defer>'));
const exercise=`
assert.equal(refreshGearCatalog().items.length,48);
for(const d of dreamSites){
 const pool=newLootPool(d),accept=gearV2Source.pools[d.id];
 assert.equal(pool.length,accept.length*7);
 for(const [p,slot] of [[.01,'hand'],[.37,'body'],[.64,'cloak'],[.86,'hat'],[.99,'hat']]){
  const id=selectSoloReward(d,.54,p,.99);
  assert.equal(gearV2Item(id).slot,slot);assert.ok(accept.includes(gearV2Item(id).element));
  assert.equal(selectSoloReward(d,.55,p,.99),'t'+d.lootTier+'-'+slot);
 }
}
assert.deepEqual(Object.keys(GEAR_SLOTS).sort(),['body','cloak','hand','hat']);
assert.equal(Object.keys(GEAR_META).length,77);
const oldFoot={id:'old-foot',kind:'g2-legs-light'},oldArmor={id:'old-body',kind:'t1-body'};
const oldPayload={inventory:{bag:[oldFoot,oldArmor],stash:[oldFoot],equipped:{legs:oldFoot,body:oldArmor},bagCapacity:16,stashCapacity:32},groundItems:[oldFoot,oldArmor]};
const networkFixture={};applyInventorySnapshot(networkFixture,oldPayload);
assert.deepEqual(networkFixture.gear.bag,[oldArmor]);assert.deepEqual(networkFixture.gear.stash,[]);
assert.deepEqual(networkFixture.groundGear,[oldArmor]);assert.deepEqual(networkFixture.gear.equipped,{body:oldArmor});
assert.deepEqual(oldPayload.inventory.equipped,{legs:oldFoot,body:oldArmor});assert.equal(oldPayload.inventory.bag.length,2);
assert.equal(armorSum({legs:oldFoot}),0);
localStorage.setItem(GEAR_LOCAL,JSON.stringify(oldPayload.inventory));initLocalGear(false);
assert.deepEqual(localGear.retired,[oldFoot]);assert.equal(localGear.equipped.legs,undefined);
keepLocalGear();assert.equal(JSON.parse(localStorage.getItem(GEAR_LOCAL)).retired[0].kind,oldFoot.kind);
mode='play';player.hp=100;openInventory();assert.equal($('equipmentCells').children.length,4);closeInventory();
assert.equal(gearSkin('g2-wand-dark').join(','),'dark,wand');
assert.equal(gearPassive('g2-body-light').kind,'heal');assert.equal(gearPassive('g2-cloak-dark').boost,.1);
assert.notDeepEqual(ELEMENT_FX.light,ELEMENT_FX.storm);assert.notDeepEqual(ELEMENT_FX.dark,ELEMENT_FX.fire);
initLocalGear(false);localGear.equipped={body:makeGear('g2-body-light'),hat:makeGear('g2-hat-light'),cloak:makeGear('g2-cloak-dark')};
assert.equal(armorSum(localGear.equipped),25.5);
mode='play';twilight=1;soloWon=false;player.x=180;player.y=245;
t=10;player.hp=94;localAutoAttack();assert.equal(player.hp,98);assert.ok(fx.some(f=>f.style==='heal'));
t=12;localAutoAttack();assert.equal(player.hp,98,'matching shared heal lockout');
t=15;localAutoAttack();assert.equal(player.hp,100);
t=16;localGear.equipped={hand:makeGear('g2-sword-steel'),cloak:makeGear('g2-cloak-dark')};
mobs=[{x:191,y:246,hp:10,id:44,theme:'spider'}];localAutoAttack();
assert.equal(mobs[0].hp,8.75,'dark cloak does not self-buff in solo');
const draws=[],skip=new Set();
globalThis.NightmareGearArt={displayName(){return null},compose(e,city){return e.hat?{id:e.hat,stage:"hat",face:city}:e.cloak?{id:e.cloak,stage:"hood",face:true}:null},ready(_id,o){return !skip.has(o.stage)},resolve(_id,o){return {closed:!o.city}},
 draw(_ctx,o){draws.push(o);return !skip.has(o.stage)}};
const layers=Array.from({length:6},(_,i)=>({img:{key:i},x:120,y:180,osc:0}));
layers.bare={img:{key:'face'},x:120,y:134,osc:0};
layers[2]={img:{key:2},x:90,y:145,osc:-1};layers[3]={img:{key:3},x:150,y:145,osc:1};
layers.hands=[{...layers[2],img:{key:'left-hand'}},{...layers[3],img:{key:'right-hand'}}];
const portrait={body:'g2-body-light',hat:'g2-hat-dark',cloak:'g2-cloak-dark',legs:'g2-legs-light',hand:'g2-wand-dark'};
const scans=()=>ops.filter(([k])=>k==='drawImage').map(([,img])=>img.key);
ops.length=0;paintWardrobeRig(layers,portrait,0,0,0,false);
assert.equal(scans().join(','),'0,1,left-hand,right-hand','base sleeves removed; original skin tone remains in isolated hands');
assert.equal(draws.map(d=>d.stage).join(','),'back,sleeve,sleeve,body,hat,hand');
assert.deepEqual(draws.find(d=>d.stage==='hand').grip,{x:168,y:187,angle:0});
for(const [city,pace,swing,throwing] of [[true,.24,0,0],[false,-.24,0,0],[false,.15,.56,0],[false,-.18,0,.8]]){
 draws.length=0;paintWardrobeRig(layers,portrait,pace,swing,throwing,city);
 const right=draws.filter(d=>d.stage==='sleeve')[1],grip=draws.find(d=>d.stage==='hand').grip;
 assert.equal(grip.angle,right.pivot.angle,'weapon follows the same shoulder rotation');
 assert.ok(Math.abs(Math.hypot(grip.x-150,grip.y-145)-Math.hypot(18,42))<1e-7,'constant wrist distance while running or attacking');
 assert.ok(Math.abs(grip.x-168)+Math.abs(grip.y-187)>.05,'weapon moves with the wrist');
}
ops.length=draws.length=0;paintWardrobeRig(layers,{},0,0,0,true);assert.ok(scans().includes(2)&&scans().includes(3),'unequipping restores original sleeves');
ops.length=draws.length=0;paintWardrobeRig(layers,portrait,0,0,0,true);
assert.ok(scans().includes('face')&&!scans().includes(5),'city cap keeps bare face without original hair/hat');
ops.length=draws.length=0;paintWardrobeRig(layers,{...portrait,hat:null},0,0,0,false);
assert.ok(scans().includes('face')&&draws.some(d=>d.stage==='hood'),'hood frames bare face');
ops.length=draws.length=0;skip.add('body');paintWardrobeRig(layers,portrait,0,0,0,false);
assert.ok(scans().includes(4),'normal torso remains until the true replacement loads');
delete globalThis.NightmareGearArt;
const before=localStorage.getItem(GEAR_LOCAL);
initLocalGear(true);assert.ok(equipPractice('g2-wand-dark'));assert.ok(equipPractice('g2-body-light'));assert.equal(equipPractice('t3-legs'),false);assert.equal(localGear.equipped.legs,undefined);
const tmp=localGear.equipped.hand;assert.equal(tmp.id,'try:g2-wand-dark');
assert.equal(itemAction('drop',tmp.id),false);assert.ok(itemAction('unequip',tmp.id));
assert.ok(!localGear.bag.some(it=>it.id.startsWith('try:')));assert.equal(localStorage.getItem(GEAR_LOCAL),before);
initLocalGear(false);assert.equal(equipPractice('g2-wand-dark'),false);
`;
vm.runInNewContext(fs.readFileSync('client/gear-v2-data.js','utf8')+'\n'+page.split('<script>')[1].split('</script>')[0]+exercise,box);
const data=JSON.parse(fs.readFileSync('server/gear-v2.json','utf8'));
a.equal(JSON.stringify(box.NightmareGearV2Data),JSON.stringify(data),'exact client/server record parity');
console.log('PASS: weighted themed loot, inactive footwear migration, solo light healing and dark cloak, whole torso/head substitution, local-only try-on wardrobe');
