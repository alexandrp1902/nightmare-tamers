const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const map=new Map();
function el(){return {dataset:{},style:{setProperty(){}},hidden:true,classList:{toggle(){},remove(){}},focus(){},children:[],value:'wave',addEventListener(){},setPointerCapture(){},getBoundingClientRect(){return {left:0,top:0,width:100,height:100}},getContext(){return{}},setAttribute(){},replaceChildren(){this.children=[]},append(x){this.children.push(x)}}}
const box={assert,performance:{now:()=>10000},document:{getElementById(i){if(!map.has(i))map.set(i,el());return map.get(i)},querySelector:el,createElement:el,addEventListener(){}},addEventListener(){},requestAnimationFrame(){}};
const src=fs.readFileSync('client/index.html','utf8').split('<script>')[1].split('</script>')[0];
vm.runInNewContext(src+`
begin(45);player.x=firstDream.x;player.y=firstDream.y;assert.ok(startNightmare());
assert.match(spellTargetLabel('stoneWall'),/снаряды/);
assert.match(spellTargetLabel('thornWall'),/касании/);
assert.match(spellFacts('bloomField').text,/Урон: 0.*Лечение за импульс: 2,5.*радиус 52.*5 с.*живым союзникам/);
assert.match(spellFacts('lifeTree').text,/Урон: 0.*Лечение за импульс: 4,5.*радиус 67.*6 с.*живым союзникам/);
player.x=175;player.y=245;
const foe={id:99,x:245,y:245,hp:20,s:0,boss:false};mobs=[foe];
assert.ok(newMagic('stoneWall',{x:210,y:245}));
assert.ok(magicWallAt(210,245,0));
assert.ok(shotBlocked(210,245,4));
assert.ok(spellBeamEnd(175,245,1,0,250)[0]<210);
fire('ray',{x:245,y:245});assert.equal(foe.hp,20);
assert.ok(advancedCast('ember',{x:245,y:245}));
t+=.4;stepEmbers();assert.ok(foe.hp<20);
walls=[];cd={};
assert.ok(newMagic('thornWall',{x:210,y:245}));
assert.ok(magicWallAt(210,245,0));
assert.ok(!shotBlocked(210,245,4));
const before=foe.hp;fire('ray',{x:245,y:245});assert.ok(foe.hp<before);
const start=foe.hp;foe.x=224;tickSoloThorns();assert.ok(Math.abs(start-foe.hp-1.15)<1e-8);
t+=.3;tickSoloThorns();assert.ok(Math.abs(start-foe.hp-1.15)<1e-8);
t+=.8;tickSoloThorns();assert.ok(Math.abs(start-foe.hp-2.3)<1e-8);
walls=[];player.hp=45;foe.hp=4;foe.x=220;
assert.ok(activateSustained('bloomField',{x:232,y:245}));
t+=.55;tickSustained();assert.equal(player.hp,45);
player.x=205;t+=1.05;tickSustained();assert.equal(player.hp,47.5);assert.equal(foe.hp,4);
clearSustained();
assert.ok(activateSustained('lifeTree',{x:232,y:245}));
t+=.55;tickSustained();assert.equal(player.hp,52);assert.equal(foe.hp,4);
player.hp=0;t+=1.05;tickSustained();assert.equal(player.hp,0);assert.equal(foe.hp,4);
`,box);
console.log('PASS: solo distinct walls, arc cast, thorn contact cadence, anchored healing and no heal for enemies or dead');

