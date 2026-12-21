const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const nodes=new Map(),classes=new Map();
const el=()=>({dataset:{},style:{setProperty(){}},classList:{toggle(){}},attrs:{},children:[],value:'light',hidden:true,focus(){},addEventListener(){},setPointerCapture(){},
 replaceChildren(){this.children=[]},append(...a){this.children.push(...a)},prepend(...a){this.children.unshift(...a)},setAttribute(k,v){this.attrs[k]=v},getContext(){return{}}});
const box={assert,matchMedia:()=>({addEventListener(){}}),document:{
 getElementById(k){if(!nodes.has(k))nodes.set(k,el());return nodes.get(k)},querySelector(k){if(!classes.has(k))classes.set(k,el());return classes.get(k)},createElement:el,addEventListener(){}
},addEventListener(){},requestAnimationFrame(){},performance:{now:()=>10000}};
box.window=box;
const source=fs.readFileSync('client/index.html','utf8').split('<script>')[1].split('</script>')[0];

const assertions=`
initLocalGear(false);resetProgress('light');begin(300);player.x=firstDream.x;player.y=firstDream.y;
const spec=catalog.frostArmor;
assert.equal(spec.duration,1.8);
assert.equal(spellTargetLabel('frostArmor'),'Защита союзников вокруг себя');
assert.match(spellFacts('frostArmor').text,/1,8 с/);
assert.equal(newMagic('frostArmor',player),false,'cannot cast in town');
assert.ok(startNightmare());
player.hp=70;
fire('frostArmor',player);
assert.equal(player.hp,70,'armor does not heal');
assert.equal(shield,t+1.8);
assert.equal(frostArmorUntil,t+1.8);
assert.equal(cd.frostArmor,t+16);
localDamage(10);
assert.equal(player.hp,70,'damage is blocked during the armor');
t=1.81;
localDamage(10);
assert.equal(player.hp,60,'damage resumes after protection');
assert.equal(newMagic('frostArmor',player),false,'recipient cooldown prevents chaining');
assert.ok(leaveNightmare());
assert.equal(frostArmorUntil,0);
`;
vm.runInNewContext(source+assertions,box);
console.log('PASS: solo frost armor, spent cooldown, actual damage, town gating and exit cleanup');
