'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const code=fs.readFileSync('client/mob-frame-art.js','utf8');
const images=[];
class Image{
 constructor(){images.push(this);this.complete=false;}
 addEventListener(event,fn){assert.equal(event,'load');this.finish=fn;}
 load(w=384,h=288){this.naturalWidth=w;this.naturalHeight=h;this.complete=true;this.finish();}
}
const window={Image,document:{currentScript:{src:'https://example.test/client/mob-frame-art.js'}},
 NightmareFrameMobAssets:{ghost:'data:image/png;base64,ZmFrZQ=='}};
vm.runInNewContext(code,{window,URL});
const rig=window.NightmareFrameMobs;
function draw(kind,attrs={}){
 const call=[];let depth=0;
 const ctx={save(){depth++;},restore(){assert.ok(depth>0);depth--;},translate(...v){call.push(['xy',...v]);},
  scale(...v){call.push(['flip',...v]);},ellipse(...v){call.push(['shadow',...v]);},
  beginPath(){},fill(){},drawImage(...args){call.push(['frame',...args]);},filter:'none'};
 const ok=rig.draw(ctx,{kind,x:34,y:73,dir:'down',now:0,phase:0,moving:true,stepPhase:0,...attrs});
 assert.equal(depth,0);
 return {ctx,call,ok,frame:call.find(row=>row[0]==='frame')};
}
assert.equal(rig.warm('anything-else'),false);
assert.equal(images.length,0);
assert.equal(draw('spider').ok,false);
assert.equal(images.at(-1).src,'https://example.test/client/mob-frames/spider.png');
images.at(-1).load();
assert.equal(rig.warm('spider'),true);
assert.equal(draw('spider',{dir:'up'}).frame[3],192);
const rt=draw('spider',{dir:'right'}),lf=draw('spider',{dir:'left'});
assert.deepEqual(rt.frame.slice(2),lf.frame.slice(2));
assert.deepEqual(lf.call.find(row=>row[0]==='flip'),['flip',-1,1]);
assert.ok(!rt.call.some(row=>row[0]==='flip'));
assert.ok(!rt.call.some(row=>row[0]==='rotate'));
for(let i=0;i<4;i++){
 const drawResult=draw('spider',{stepPhase:(i+.15)*Math.PI/2});
 assert.deepEqual(drawResult.frame.slice(2,6),[i*96,0,96,96]);
 assert.deepEqual(drawResult.frame.slice(6),rt.frame.slice(6),'constant destination anchor/size');
 assert.deepEqual(drawResult.call[0],['xy',34,73]);
 assert.equal(drawResult.call.filter(row=>row[0]==='frame').length,1);
}
assert.equal(draw('spider',{moving:false,now:100,stepPhase:100}).frame[2],0);
assert.equal(draw('spider',{moving:false,now:100,attack:1}).frame[2],192);
assert.equal(draw('spider',{flash:1}).ctx.filter,'brightness(1.20)');
assert.deepEqual(draw('spider',{rise:.2}).frame,draw('spider').frame,'emergence remains game-owned');
assert.equal(rig.warm('bat'),false);images.at(-1).load();
assert.equal(draw('bat',{moving:false,now:.15}).frame[2],96);
assert.equal(draw('bat',{moving:false,now:.15,stepPhase:99}).frame[2],96,'hover uses room clock');
assert.equal(rig.warm('ghost'),false);assert.equal(images.at(-1).src,window.NightmareFrameMobAssets.ghost);images.at(-1).load();
assert.equal(draw('ghost',{moving:false,now:.33}).frame[2],192);
assert.equal(rig.warm('book'),false);images.at(-1).load();
assert.equal(draw('book',{moving:false,now:.33}).frame[2],0);
assert.equal(draw('book',{moving:true,now:.33}).frame[2],0,'books use supplied hop travel like ground actors');
assert.equal(draw('book',{moving:true,now:.33,stepPhase:Math.PI*1.2}).frame[2],192);
assert.equal(draw('book',{moving:true,now:.33,stepPhase:undefined}).frame[2],192,'clock is only a compatibility fallback');
rig.warm('hand');images.at(-1).load(384,192);
assert.equal(draw('hand').ok,false,'invalid sheet dimensions use outside fallback');
const before=images.length;
for(let i=0;i<360;i++)draw('spider',{stepPhase:i*.25,now:i*.016});
assert.equal(images.length,before);
console.log('PASS: 96px whole painted cels, fixed anchors, 4 directions, distance/clock pacing, idle/attack, gallery embedding, and no per-frame loads');
