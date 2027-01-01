const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const elements=new Map();
function el(){return {dataset:{},style:{setProperty(){}},hidden:true,classList:{toggle(){},remove(){}},focus(){},children:[],value:'wave',addEventListener(){},setPointerCapture(){},getBoundingClientRect(){return {left:0,top:0,width:100,height:100}},getContext(){return{}},setAttribute(){},replaceChildren(){this.children=[]},append(x){this.children.push(x)}}}
const box={assert,performance:{now:()=>10000},document:{getElementById(i){if(!elements.has(i))elements.set(i,el());return elements.get(i)},querySelector:el,createElement:el,addEventListener(){}},addEventListener(){},requestAnimationFrame(){}};
const src=fs.readFileSync('client/index.html','utf8').split('<script>')[1].split('</script>')[0];
vm.runInNewContext(src+
'\n'+String.raw`
{
begin(300);activeDream=dreamSites.find(d=>d.id==='bone-dream');twilight=1;spawnAt=1e9;nearMed=1e9;
let point;
outer:for(let x=-380;x<580;x+=24)for(let y=-500;y<1020;y+=24)if([0,24,53,80].every(i=>!blocked(x+i,y,30))){point={x,y};break outer}
assert(point);
const {x,y}=point;player.x=x;player.y=y;
const make=(theme,elite=false,boss=false,xx=x+53)=>({...dreamMob(xx,y),theme,elite,boss,ranged:false,hp:10,max:10,s:0});
for(const theme of ['bone','zombie','skeleton','mirror','alien']){
 assert.equal(mobBodyRadius(make(theme)),10.5);
 assert.equal(mobBodyRadius(make(theme,true)),7);
 assert.equal(mobBodyRadius(make(theme,false,true)),7);
}
for(const theme of ['spider','bat','snake','ghost','book','hand'])assert.equal(mobBodyRadius(make(theme)),7);
assert.equal(bossWindup(6),6);assert.equal(spawnBodyPad(),3.5);
let a=make('bone'),b=make('bone',true);mobs=[a,b];
assert.equal(mapMob({x:a.x+30,y}).id,a.id);
player.hp=100;inv=shield=0;mobs=[make('bone',false,false,x+23)];tick(.002);assert(player.hp<100);
player.hp=100;inv=shield=0;mobs=[make('spider',false,false,x+23)];tick(.002);assert.equal(player.hp,100);
walls=[{x:x+20,y:y-10,w:10,h:20,end:t+60,kind:'stoneWall'}];
a=make('bone',false,false,x);b=make('spider',false,false,x);
pushFrostMob(a,1,0,16);pushFrostMob(b,1,0,16);
assert(a.x<b.x);assert(!magicWallAt(a.x,a.y,mobBodyRadius(a)));
walls=[];mobs=[];pending=planWave(1,0,0);assert(pending.length);
for(const z of pending){assert(!blocked(z.x,z.y,16.5));assert(spawnReservedRect({x:z.x+15,y:z.y-2,w:4,h:4}))}
for(const theme of ['mirror','alien']){
 activeDream=dreamSites.find(d=>d.theme===theme);assert.equal(spawnBodyPad(),3.5);
 player.x=180;player.y=245;pending=[];for(let i=0;i<16&&!pending.length;i++){const a=i*Math.PI/8;pending=planWave(1,100*Math.cos(a),100*Math.sin(a))}assert(pending.length);for(const z of pending)assert(!blocked(z.x,z.y,16.5));
}
activeDream=dreamSites[0];assert.equal(bossWindup(6),4);assert.equal(spawnBodyPad(),0);
}
`,box);
console.log('PASS actual solo enlarged ordinary body/pick/contact/push/spawn, unaffected elite/boss and preserved T4 tell');
