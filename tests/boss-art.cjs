const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
let source, crops=0, generated=0, created=0;
const context=()=>({
  save(){},restore(){},clip(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){},ellipse(){},
  strokeStyle:'',lineWidth:0,globalAlpha:1,
  drawImage(){crops++},
  createLinearGradient(){generated++;return {addColorStop(){}}}
});
const box={
  window:{},URL,
  document:{currentScript:{src:'https://example.org/client/boss-art.js'},createElement(type){
    assert.equal(type,'canvas');created++;
    const layer=context();return {getContext(){return layer}};
  }},
  Image:class{
    constructor(){source=this;}
    addEventListener(event,fn){assert.equal(event,'load');this.ready=fn;}
  }
};
vm.runInNewContext(fs.readFileSync('client/boss-art.js','utf8'),box);
const {draw}=box.window.NightmareBossArt;
assert.equal(source.src,'https://example.org/client/boss-atlas-v1.png');
function frame(kind,dir,now,moving,attack){
  const ops=[];
  const ctx={...context(),drawImage(img,x,y){assert.ok(img);ops.push(['image',x,y]);}};
  for(const f of ['translate','rotate','scale'])ctx[f]=(...args)=>{assert.ok(args.every(Number.isFinite));ops.push([f,...args]);};
  return [draw(ctx,{kind,dir,now,x:100,y:150,moving,attack}),ops];
}
assert.equal(frame('dragon','down',1,false)[0],false);
assert.equal(frame('alien','down',1,false)[0],true);
Object.assign(source,{naturalWidth:560,naturalHeight:336});source.ready();
const baked=[crops,created,generated];
for(const kind of ['spider','vampire','dragon','iceking','mirror','alien']){
  for(const dir of ['up','left','down','right']){
    const [ok,a]=frame(kind,dir,.13,true,null),[,b]=frame(kind,dir,.63,true,'web');
    assert.equal(ok,true);
    assert.ok(a.filter(v=>v[0]==='image').length>=4);
    const rotationsA=a.filter(v=>v[0]==='rotate').map(v=>v[1]),rotationsB=b.filter(v=>v[0]==='rotate').map(v=>v[1]);
    assert.notDeepEqual(rotationsA,rotationsB);
    assert.ok(new Set(rotationsA).size>=3);
    assert.equal(a[0][1],100);assert.equal(a[0][2],150);
  }
}
assert.deepEqual([crops,created,generated],baked,'no re-baking or texture allocation during play');
console.log('PASS: six articulated bosses; four directions; stable anchor; independent cast/motion; cached atlas; alien without atlas');
