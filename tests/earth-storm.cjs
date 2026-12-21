const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const map=new Map();
function el(){return {dataset:{},style:{setProperty(){}},hidden:true,classList:{toggle(){},remove(){}},focus(){},children:[],value:'wave',addEventListener(){},setPointerCapture(){},getBoundingClientRect(){return {left:0,top:0,width:100,height:100}},getContext(){return{}},setAttribute(){},replaceChildren(){this.children=[]},append(x){this.children.push(x)}}}
const box={assert,performance:{now:()=>10000},document:{getElementById(i){if(!map.has(i))map.set(i,el());return map.get(i)},querySelector:el,createElement:el,addEventListener(){}},addEventListener(){},requestAnimationFrame(){}};
const src=fs.readFileSync('client/index.html','utf8').split('<script>')[1].split('</script>')[0];
vm.runInNewContext(src+`
begin(45);player.x=firstDream.x;player.y=firstDream.y;assert.ok(startNightmare());
assert.equal(sp.stormCloud[3],'ground');
assert.match(spellTargetLabel('thornWall'),/Преграда/);
assert.match(spellTargetLabel('stormBurst'),/вокруг/);
assert.ok(spellFacts('stormCloud').text.includes(spellAmount(catalog.stormCloud.damage))&&spellFacts('stormCloud').text.includes('6 с'));
player.x=175;player.y=245;
const foe=(id,x,y)=>({id,x,y,hp:20,s:0,boss:false});
const left=foe(1,145,245),right=foe(2,234,245),near=foe(3,175,280);
mobs=[left,right,near];
assert.equal(newMagic('thornWall',{x:180,y:245}),false);
assert.ok(newMagic('thornWall',{x:211,y:245}));
assert.ok(magicWallAt(211,245,0));
assert.equal(walls[0].kind,'thornWall');
assert.equal(newMagic('stoneWall',{x:211,y:245}),false);
assert.ok(newMagic('stormBurst',player));
assert.equal(left.hp,20-catalog.stormBurst.damage);assert.equal(right.hp,20-catalog.stormBurst.damage);assert.equal(near.hp,20-catalog.stormBurst.damage);
t+=6.2;assert.equal(magicWallAt(211,245,1),false);
assert.ok(newMagic('stoneWall',{x:211,y:245}));assert.equal(walls[0].kind,'stoneWall');
walls=[];mobs=[];
assert.equal(activateSustained('stormCloud',{x:175+180,y:245}),false);
const inside=foe(4,224,255),late=foe(5,304,245);
mobs=[inside,late];
assert.ok(activateSustained('stormCloud',{x:209,y:245}));player.x=151;
t+=.44;tickSustained();assert.equal(inside.hp,20);
t+=.06;tickSustained();assert.equal(inside.hp,20-catalog.stormCloud.damage);assert.equal(late.hp,20);
assert.equal(localZones[0].x,209);
late.x=234;t+=1.05;tickSustained();assert.equal(late.hp,20-catalog.stormCloud.damage);
t+=6;tickSustained();assert.equal(localZones.length,0);
`,box);
console.log('PASS: solo earth barriers, radial burst, timed anchored cloud, tooltips and expiry');

