const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const map=new Map();
function el(){return {dataset:{},style:{setProperty(){}},hidden:true,classList:{toggle(){},remove(){}},focus(){},children:[],value:'wave',addEventListener(){},setPointerCapture(){},getBoundingClientRect(){return {left:0,top:0,width:100,height:100}},getContext(){return{}},setAttribute(){},replaceChildren(){this.children=[]},append(x){this.children.push(x)}}}
const box={assert,performance:{now:()=>10000},document:{getElementById(i){if(!map.has(i))map.set(i,el());return map.get(i)},querySelector:el,createElement:el,addEventListener(){}},addEventListener(){},requestAnimationFrame(){}};
const src=fs.readFileSync('client/index.html','utf8').split('<script>')[1].split('</script>')[0];
vm.runInNewContext(src+`
 begin(45);player.x=firstDream.x;player.y=firstDream.y;assert.ok(startNightmare());
 let lane=null;
 for(let y=-600;y<1024&&!lane;y+=12)for(let x=-380;x<572&&!lane;x+=12){
  if([[x+230,y],[x+192,y+45],[x+192,y-45],[x+57,y]].every(([tx,ty])=>trace(x,y,tx,ty,shotBlocked,8)))lane={x,y};
 }
 assert.ok(lane);
 const {x,y}=lane;player.x=x+160;player.y=y;pursuitVX=132;pursuitVY=0;
 const mobsHere=Array.from({length:5},()=>dreamMob(x,y));
 const planned=mobsHere.map(m=>soloPursuit(m,160,true));
 assert.ok(planned[0].x===player.x&&planned[1].x===player.x);
 assert.ok(planned[2].x>player.x+60&&planned[2].y===y);
 assert.ok(planned[3].x>player.x&&planned[3].y<y&&planned[4].y>y);
 walls=[{x:x+197,y:y-12,w:8,h:24,end:t+7}];
 const fallback=soloPursuit(mobsHere[2],160,true);assert.equal(fallback.x,player.x);
 walls=[];pursuitVX=0;
 assert.ok(mobsHere.every(m=>soloPursuit(m,160,true).x===player.x));
 const lag=mobsHere[4];lag.x=x+125;player.x=x+640;
 let plan=soloPursuit(lag,515,false);assert.ok(plan.patrol);assert.equal(plan.x,x);
 lag.x=x+3;t+=8;plan=soloPursuit(lag,637,false);
 assert.ok(plan.patrol&&dist(plan.x,plan.y,x,y)<=57.001);
 player.x=x+130;assert.ok(!soloPursuit(lag,127,true).patrol);
`,box);
console.log('PASS solo forward prediction, distinct flanks, cover fallback, stationary convergence and sector reacquisition');

