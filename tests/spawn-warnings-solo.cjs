const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const map=new Map(),calls=[];
const canvas={save(){},restore(){},beginPath(){},ellipse(...a){calls.push(['ellipse',...a])},fill(){calls.push(['fill',this.fillStyle,this.globalAlpha])},fillText(...a){calls.push(['text',...a])},stroke(){calls.push(['stroke'])}};
function el(){return {dataset:{},style:{setProperty(){}},hidden:true,classList:{toggle(){},remove(){}},focus(){},children:[],value:'wave',addEventListener(){},setPointerCapture(){},getBoundingClientRect(){return {left:0,top:0,width:100,height:100}},getContext(){return canvas},setAttribute(){},replaceChildren(){this.children=[]},append(x){this.children.push(x)}}}
const random=Object.create(Math);let seed=442;random.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const box={assert,calls,Math:random,performance:{now:()=>10000},document:{getElementById(i){if(!map.has(i))map.set(i,el());return map.get(i)},querySelector:el,createElement:el,addEventListener(){}},addEventListener(){},requestAnimationFrame(){}};
const src=fs.readFileSync('client/index.html','utf8').split('<script>')[1].split('</script>')[0];
vm.runInNewContext(src+`
begin(300);player.x=firstDream.x;player.y=firstDream.y;assert.ok(startNightmare());
player.x=180;player.y=245;t=10;spawnAt=t+1.5;pending=planWave(1,0,0);assert.ok(pending.length);
for(const z of pending)z.at=spawnAt;
const planned=pending.map(z=>[z.x,z.y]),z=pending[0];
assert(spawnReservedRect({x:z.x-4,y:z.y-4,w:8,h:8}));
assert(!addWall(z,{width:8,length:8,duration:4},'stoneWall'));
assert.equal(walls.length,0);
player.x=z.x;player.y=z.y;cam.x=z.x-50;cam.y=z.y-50;cam.span=100;cam.high=100;
calls.length=0;paintSpawnWarnings();
assert(calls.some(q=>q[0]==='ellipse'&&q[1]===z.x&&q[2]===z.y&&q[3]===18&&q[4]===18));
assert(calls.filter(q=>q[0]==='fill').every(q=>q[1]==='#e22536'&&q[2]>=.28&&q[2]<=.50));
assert(!calls.some(q=>q[0]==='stroke'||q[0]==='text'));
// Authoritative online warning does not vanish based only on local elapsed clock.
const actualPending=pending;net={s:{room:{spawnWarnings:pending}}};t=spawnAt+.1;calls.length=0;paintSpawnWarnings();assert(calls.some(q=>q[0]==='ellipse'));net=null;pending=actualPending;
t=spawnAt-.001;const hp=player.hp;tick(.001);
assert.equal(pending,null);assert.equal(mobs.length,planned.length);
assert.equal(JSON.stringify(mobs.map(m=>[m.x,m.y])),JSON.stringify(planned));
assert.equal(player.hp,hp);
const born=mobs.find(m=>m.x===z.x&&m.y===z.y);assert(born.emergeUntil>t);assert(emergeProgress(born)<.01);
calls.length=0;paintSpawnWarnings();assert.equal(calls.length,0);
`,box);
console.log('PASS offline exact spawn positions, wall reservation, harmless emergence and symbol-free authoritative red warning');
