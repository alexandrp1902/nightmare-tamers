const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
let crops=0, generated=0, created=0;
const sources=[];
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
    constructor(){sources.push(this);}
    addEventListener(event,fn){assert.equal(event,'load');this.ready=fn;}
  }
};
vm.runInNewContext(fs.readFileSync('client/boss-art.js','utf8'),box);
const {draw}=box.window.NightmareBossArt;
const [source,alt]=sources;
assert.equal(source.src,'https://example.org/client/boss-atlas-v1.png');
assert.equal(alt.src,'https://example.org/client/sasha-atlas-v2.png');
function frame(kind,dir,now,moving,attack){
  const ops=[];
  const ctx={...context(),drawImage(img,x,y){assert.ok(img);ops.push(['image',x,y]);}};
  for(const f of ['translate','rotate','scale'])ctx[f]=(...args)=>{assert.ok(args.every(Number.isFinite));ops.push([f,...args]);};
  return [draw(ctx,{kind,dir,now,x:100,y:150,moving,attack}),ops];
}
assert.equal(frame('dragon','down',1,false)[0],false);
assert.equal(frame('alien','down',1,false)[0],true);
Object.assign(source,{naturalWidth:560,naturalHeight:336});source.ready();
assert.equal(frame('mirror','down',1,false)[0],true,'legacy atlas fallback');
Object.assign(alt,{naturalWidth:112,naturalHeight:112});alt.ready();
const beforeAlt=crops;Object.assign(alt,{naturalWidth:112,naturalHeight:336});alt.ready();
assert.ok(crops>beforeAlt,'replacement baked from three rows only after expected dimensions load');
const baked=[crops,created,generated];
for(const kind of ['spider','vampire','dragon','iceking','mirror','alien']){
  for(const dir of ['up','left','down','right']){
    const [ok,a]=frame(kind,dir,.24,true,null),[,b]=frame(kind,dir,.63,true,'web');
    assert.equal(ok,true);
    assert.ok(a.filter(v=>v[0]==='image').length>=4);
    const rotationsA=a.filter(v=>v[0]==='rotate').map(v=>v[1]),rotationsB=b.filter(v=>v[0]==='rotate').map(v=>v[1]);
    assert.notDeepEqual(rotationsA,rotationsB);
    assert.ok(new Set(rotationsA).size>=3);
    if(kind==='dragon'){
      const claws=a.filter(v=>v[0]==='image');
      assert.ok(claws.length>=12,'distinct geometry for four thigh and toe chains: '+dir);
      const upperAndToe=a.filter(v=>v[0]==='rotate').filter(v=>Math.abs(v[1])>.05);
      assert.ok(upperAndToe.length>=3);
    }
    assert.equal(a[0][1],100);assert.equal(a[0][2],150);
  }
}
for(const dir of ['down','right','up','left']){
 const [,pipe]=frame('mirror',dir,.29,false,'stormBolt');
 const [,slingshot]=frame('mirror',dir,.29,false,'stormBurst');
 const [,idle]=frame('mirror',dir,.29,false,null);
 assert.notDeepEqual(pipe,slingshot,'separate cartoon prop poses: '+dir);
 assert.notDeepEqual(pipe,idle);
 assert.notDeepEqual(slingshot,idle);
}
assert.deepEqual([crops,created,generated],baked,'no re-baking or texture allocation during play');
console.log('PASS: six articulated bosses; four directions; stable anchor; independent cast/motion; cached atlas; alien without atlas');
