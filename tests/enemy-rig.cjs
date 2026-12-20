'use strict';
// A lightweight contract test; the actual raster output is checked separately in Chromium.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('client/enemy-rig.js','utf8');
let made=0,painted=0;
function context(record=[]){
 const c={};let depth=0;
 for(const name of ['beginPath','ellipse','moveTo','lineTo','quadraticCurveTo','closePath','fill','stroke','scale','translate','rotate'])
  c[name]=(...args)=>{record.push([name,...args]);if(name==='fill')painted++};
 c.save=()=>{depth++};c.restore=()=>{assert.ok(depth>0);depth--};c.depth=()=>depth;
 c.createLinearGradient=()=>({addColorStop(){}});
 c.drawImage=(sprite,...args)=>record.push(['image',sprite.id,...args]);
 return c;
}
const window={document:{createElement(tag){assert.equal(tag,'canvas');return {id:++made,getContext:()=>context()};}}};
vm.runInNewContext(source,{window});
const rig=window.NightmareEnemyRig;
assert.equal(rig.draw(context(),{kind:'unrecognized'}),false);
assert.equal(made,0);
assert.equal(rig.warm('bat'),true);assert.ok(made>4&&made<10);
assert.equal(rig.warm('unknown'),false);
rig.warm();const initial=made;
assert.ok(initial>=40);assert.ok(painted>300);
function render(kind,dir,now=1,attack=0,moving=true){
 const rec=[],ctx=context(rec);
 assert.equal(rig.draw(ctx,{kind,dir,x:13,y:7,now,moving,attack,phase:.23}),true);
 assert.equal(ctx.depth(),0);
 assert.deepEqual(rec[0],['translate',13,7]);
 assert.ok(rec.filter(([op])=>op==='image').length>=4,kind);
 return rec;
}
const images=arr=>arr.filter(([op])=>op==='image').map(([,id])=>id);
for(const k of ['spider','bat','hand','vampire','snake','bone','zombie','mirror','alien']){
 const down=render(k,'down'),up=render(k,'up'),left=render(k,'left'),right=render(k,'right');
 assert.ok(left.some(([k,x,y])=>k==='scale'&&x===-1&&y===1));
 assert.notDeepEqual(left,right);
 assert.notDeepEqual(up,down);
 assert.notDeepEqual(right,render(k,'right',1.16));
 assert.notDeepEqual(right,render(k,'right',1,1));
 assert.notDeepEqual(right,render(k,'right',1,0,false));
 if(!['spider','snake','hand'].includes(k))assert.notDeepEqual(images(up),images(down));
 if(!['spider','snake','hand','bat'].includes(k))assert.notDeepEqual(images(down),images(right));
 assert.ok(images(right).length!==new Set(images(right)).size||new Set(images(right)).size>=4);
}
// A vertical spider is a real face/rear rig, not a rotated side sprite.
const frontSpider=render('spider','down',1,0,false),backSpider=render('spider','up',1,0,false);
const sideSpider=render('spider','right',1,0,false);
for(const pose of [frontSpider,backSpider]){
 assert.ok(!pose.some(([op,angle])=>op==='rotate'&&Math.abs(angle)>=Math.PI/2-1e-6));
 const offsets=pose.filter(([op])=>op==='translate').slice(1);
 assert.equal(offsets.filter(([,x])=>x<0).length,8);
 assert.equal(offsets.filter(([,x])=>x>0).length,8);
 assert.equal(offsets.filter(([,x])=>x===0).length,2);
 for(let i=0;i<8;i++){
  assert.ok(Math.abs(offsets[i][1]+offsets[i+8][1])<1e-8);
  assert.ok(Math.abs(offsets[i][2]-offsets[i+8][2])<1e-8);
 }
 assert.notDeepEqual(images(pose).slice(-2),images(sideSpider).slice(-2));
}
assert.notDeepEqual(images(frontSpider).slice(-2),images(backSpider).slice(-2));
render('skeleton',-1);
assert.equal(made,initial,'all poses reuse cached raster pieces');
assert.equal(rig.draw(null,{kind:'spider'}),false);
console.log('PASS: nine cached multipart rigs, all four facings, distinct poses, animation, attack gestures, no new sprite allocations per frame');
