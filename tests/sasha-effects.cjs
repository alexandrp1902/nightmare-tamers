'use strict';
// The game invokes the same visual warning functions for solo and network snapshots.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const src=fs.readFileSync('client/index.html','utf8');
const code=src.slice(src.indexOf('function sashaVisibleSpan('),src.indexOf('\nfunction armBoss('));
let log=[],depth=0,mark=null,staticAt=Infinity,magicAt=Infinity;
const ctx={globalAlpha:1,save(){depth++},restore(){assert.ok(depth>0);depth--;}};
for(const method of ['translate','rotate','scale','moveTo','lineTo','beginPath','closePath','arc','setLineDash','fillRect','strokeRect'])
 ctx[method]=(...args)=>{if(method==='translate')mark=args;log.push([method,...args])};
ctx.fill=function(){log.push(['fill',this.fillStyle,mark]);};
ctx.stroke=function(){log.push(['stroke',this.strokeStyle,mark]);};
const root=vm.createContext({ctx,Math,t:1,boss:{x:20,y:40},clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),
 blocked:x=>x>=staticAt,magicWallAt:x=>x>=magicAt,line(){},oval(){},ring:(...args)=>log.push(['ring',...args]),
 paintAmbientWarning:(...args)=>log.push(['ambient',...args]),BOSS_STRIPS:new Set(['stormBolt','iceShard','dragonBreath'])});
vm.runInContext(code,root);
function draw(z,p,impact=false){
 log=[];mark=null;ctx.globalAlpha=1;
 assert.equal(root.paintElementalWarning(z,impact,p),true);
 assert.equal(depth,0);
 return log;
}
const shot={kind:'stormBolt',x:0,y:40,a:0,r:16,size:200,start:0,at:1.35,damage:16};
const stone={kind:'stormBurst',x:210,y:40,r:27,start:0,at:1.55,damage:16};
const shapes=(rows,color)=>rows.filter(x=>x[0]==='fill'&&x[1]===color);
const paper=rows=>shapes(rows,'#fff6e9');
const pebble=rows=>shapes(rows,'#a4a8b2');
const initial=draw(shot,.31);
assert.deepEqual(initial.find(z=>z[0]==='fillRect'),['fillRect',0,-16,200,32]);
assert.equal(paper(initial).length,0);
const launch=paper(draw(shot,.56))[0][2],late=paper(draw(shot,.8))[0][2];
assert.ok(launch[1]<-30&&launch[0]>0&&late[0]>launch[0]&&late[1]>launch[1]);
assert.equal(paper(draw(shot,.77,true)).length,4);
staticAt=75;
assert.equal(paper(draw(shot,.8)).length,0);
assert.ok(paper(draw(shot,.3,true)).every(q=>q[2][0]<75));
staticAt=Infinity;
magicAt=70;
assert.equal(pebble(draw(stone,.8)).length,0);
magicAt=Infinity;
assert.equal(pebble(draw(stone,.23)).length,0);
const tossed=pebble(draw(stone,.55))[0][2],about=pebble(draw(stone,.95))[0][2];
assert.ok(tossed[0]<about[0]&&about[0]<0&&tossed[1]<-20);
assert.equal(pebble(draw(stone,.85,true)).length,5);
for(const other of ['dragonBreath','iceShard','iceFreeze','dragonWind']){
 const marks=draw({...shot,kind:other,inner:9},.96);
 assert.equal(paper(marks).length+pebble(marks).length,0);
}
assert.equal(root.paintElementalWarning({...shot,kind:'voltline'},false,.8),false);
console.log('PASS: Sasha paper and pebble flight, unchanged danger geometry, cover clipping, impacts and other magic untouched');
