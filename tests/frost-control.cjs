const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const map=new Map();
function el(){return {dataset:{},style:{setProperty(){}},hidden:true,classList:{toggle(){},remove(){}},focus(){},children:[],value:'wave',addEventListener(){},setPointerCapture(){},getBoundingClientRect(){return {left:0,top:0,width:100,height:100}},getContext(){return{}},setAttribute(){},replaceChildren(){this.children=[]},append(x){this.children.push(x)}}}
const box={assert,performance:{now:()=>10000},document:{getElementById(i){if(!map.has(i))map.set(i,el());return map.get(i)},querySelector:el,createElement:el,addEventListener(){}},addEventListener(){},requestAnimationFrame(){}};
const src=fs.readFileSync('client/index.html','utf8').split('<script>')[1].split('</script>')[0];
vm.runInNewContext(src+`
 begin(45);player.x=firstDream.x;player.y=firstDream.y;assert.ok(startNightmare());
 let lane=null;
 for(let y=-500;y<900&&!lane;y+=15)for(let x=-370;x<610&&!lane;x+=15)
  if(trace(x,y,x+170,y,shotBlocked,10)&&!shotBlocked(x,y,10))lane={x,y};
 const {x,y}=lane;
 player.x=x;player.y=y;
 let localId=30000;const enemy=(dx,boss=false)=>({id:++localId,x:x+dx,y,hp:20,max:20,boss,theme:'spider',phase:0});
 const wall=(dx)=>walls=[{id:1,x:x+dx,y:y-37,w:8,h:74,end:t+9,kind:'stoneWall'}];
 const castAt=(k,dx)=>fire(k,{x:x+dx,y});
 let a=enemy(55),b=enemy(120);mobs=[a,b];wall(88);
 castAt('shards',133);assert.equal(a.hp,18);assert.ok(a.x>x+55&&a.x<x+81);assert.equal(b.hp,20);assert.ok(fx.some(f=>f.kind==='water-wave'&&f.ex<x+88));
 a=enemy(35);b=enemy(63);mobs=[a,b];wall(48);
 castAt('frostline',160);assert.equal(a.hp,18.8);assert.ok(a.chill>t+2);assert.equal(b.hp,20);
 walls=[];a=enemy(38);b=enemy(54,true);mobs=[a,b];
 castAt('frostRing',0);assert.ok(a.frozenUntil>t+1.3);assert.ok(b.frozenUntil<=t+.65);
 let first=b.frozenUntil;t+=1;assert.equal(freezeEnemy(b,1.35),false);assert.equal(b.frozenUntil,first);
 t+=5;assert.ok(freezeEnemy(b,1.35));assert.ok(b.frozenUntil<=t+.65);
 a=enemy(60);b=enemy(152);mobs=[a,b];castAt('glacier',61);assert.ok(snowstorms.length===1&&snowstorms[0].x===x+61);
 player.x=x+155;t+=.46;tickSnowstorms();assert.ok(a.hp<20&&a.frozenUntil>t+1.2);assert.equal(b.hp,20);
 first=a.frozenUntil;b.x=x+70;t+=1.02;tickSnowstorms();assert.equal(a.frozenUntil,first);assert.ok(b.hp<20&&b.frozenUntil>t+1.2);
 wall(65);const coveredEnemy=enemy(75);mobs.push(coveredEnemy);t+=1.02;tickSnowstorms();assert.equal(coveredEnemy.hp,20);
 t+=5;tickSnowstorms();assert.equal(snowstorms.length,0);
`,box);
console.log('PASS solo frost stream, water wave geometry, boss freeze guard, persistent stationary snow');

