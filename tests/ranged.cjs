const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const map=new Map();
function el(){return {dataset:{},style:{setProperty(){}},hidden:true,classList:{toggle(){},remove(){}},focus(){},children:[],value:'wave',addEventListener(){},setPointerCapture(){},getBoundingClientRect(){return {left:0,top:0,width:100,height:100}},getContext(){return{}},setAttribute(){},replaceChildren(){this.children=[]},append(x){this.children.push(x)}}}
const box={assert,performance:{now:()=>10000},document:{getElementById(i){if(!map.has(i))map.set(i,el());return map.get(i)},querySelector:el,createElement:el,addEventListener(){}},addEventListener(){},requestAnimationFrame(){}};
const src=fs.readFileSync('client/index.html','utf8').split('<script>')[1].split('</script>')[0];
vm.runInNewContext(src+`
for(const d of dreamSites){
 assert.ok(shotColors[d.theme], 'a themed colour on every map: '+d.theme);
 begin(45);quickDreamIndex=d.i;player.x=d.x;player.y=d.y;assert.ok(startNightmare());
 let pos;
 for(let y=-380;y<600&&!pos;y+=13)for(let x=-210;x<480&&!pos;x+=13)
  if(!blocked(x,y,10)&&!blocked(x+100,y,10)&&!blocked(x+100,y+25,10)&&trace(x,y,x+100,y,shotBlocked,4)&&trace(x,y,x+100,y+25,shotBlocked,4))pos={x,y};
 const {x,y}=pos;
 const made=Array.from({length:6},()=>dreamMob(x,y)),m=made[0];
 assert.equal(JSON.stringify(made.map(m=>m.ranged)),['spider','bat','snake'].includes(d.theme)?'[true,false,false,false,false,true]':'[true,false,false,false,true,false]');
 player.x=x+100;player.y=y;cast='';m.rangedReady=t;
 assert.ok(soloRangedTurn(m,100));assert.equal(m.rangedAim.x,player.x);assert.equal(enemyShots.length,0);
 t+=.67;soloRangedTurn(m,100);
 assert.equal(enemyShots[0].theme,d.theme);
 assert.equal(enemyShots[0].vx,d.theme==='bat'?1:168);assert.equal(enemyShots[0].vy,0);
 player.y=y+25;t+=.71;assert.ok(stepEnemyShots(.71));assert.equal(player.hp,100);
 enemyShots=[];player.y=y;m.rangedAim={x:x+100,y,end:t};soloRangedTurn(m,100);
 t+=.71;assert.ok(stepEnemyShots(.71));assert.equal(player.hp,94-({spider:0,bat:1,snake:1,bone:2,mirror:2,alien:3,school:3}[d.theme]));
 if(d.theme==='spider')assert.ok(playerSlowUntil>t);
 assert.equal(enemyShots.length,0);
 player.hp=100;inv=0;walls=[{x:x+53,y:y-12,w:8,h:24,end:t+7}];
 m.rangedAim={x:x+100,y,end:t};soloRangedTurn(m,100);
 t+=.71;assert.ok(stepEnemyShots(.71));assert.equal(player.hp,100);assert.equal(enemyShots.length,0);
 walls=[];leaveNightmare();assert.equal(enemyShots.length,0);
}
`,box);
console.log('PASS solo ranged archetypes, telegraph, dodge, hit, slowing web and wall collision on seven maps');

