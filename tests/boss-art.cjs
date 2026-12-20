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
const js=fs.readFileSync('client/boss-art.js','utf8').replace('window.NightmareBossArt={draw};',
 'window.NightmareBossArt={draw};window.gait={dragonStep,schoolStep,strideAt};');
vm.runInNewContext(js,box);
const {draw}=box.window.NightmareBossArt;
const [source,alt]=sources;
assert.equal(source.src,'https://example.org/client/boss-atlas-v1.png');
assert.equal(alt.src,'https://example.org/client/sasha-atlas-v2.png');
function frame(kind,dir,now,moving,attack,stepPhase){
  const ops=[];
  const ctx={...context(),drawImage(img,x,y){assert.ok(img);ops.push(['image',x,y]);}};
  for(const f of ['translate','rotate','scale'])ctx[f]=(...args)=>{assert.ok(args.every(Number.isFinite));ops.push([f,...args]);};
  return [draw(ctx,{kind,dir,now,x:100,y:150,moving,attack,stepPhase}),ops];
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
const {dragonStep,schoolStep,strideAt}=box.window.gait;
const phase=u=>u*Math.PI*2;
const toe=(pose,row,axis)=>row===1&&axis===0?pose[0]-23*Math.sin(pose[2]):pose[axis];
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,x+' != '+y);
const gaits=[
 [dragonStep,'dfLToe','dfRToe',18,110/112],
 [schoolStep,'schoolLegL','schoolLegR',21,78/112]
];
for(const [step,a,b,len,scale] of gaits){
 for(const [dir,row,mirror] of [['down',0,1],['up',2,1],['right',1,1],['left',1,-1]]){
  const axis=row===1?0:1, sign=row===2?-1:mirror;
  const fore=step(a,phase(.085),true,row,0),aft=step(a,phase(.265),true,row,0);
  const point=(p)=>step===schoolStep?toe(p,row,axis):p[axis];
  const groundAdvance=scale*((point(aft)-point(fore))*mirror**Number(row===1));
  near(groundAdvance,-len*(.265-.085)*sign);
  const lifted=step(a,phase(.82),true,row,0),planted=step(b,phase(.82),true,row,0);
  const groundY=p=>p[1]+(step===schoolStep&&row===1?23*Math.cos(p[2]):0);
  assert.ok(groundY(lifted)<groundY(planted)-2,'alternating swing lift: '+dir);
 }
}
for(const contact of [.54,.62]){
 const stance=strideAt(phase(.15),18,contact),push=strideAt(phase(.35),18,contact);
 const first=strideAt(phase(.72),18,contact),last=strideAt(phase(.93),18,contact);
 assert.ok(stance.advance>push.advance&&stance.lift===0&&push.lift===0);
 assert.ok(last.advance>first.advance&&first.lift>0&&last.lift>0);
}
for(const kind of ['dragon','mirror']){
 const [,a]=frame(kind,'right',10,true,null,phase(.31));
 const [,b]=frame(kind,'right',70,true,null,phase(.31));
 const [,c]=frame(kind,'right',70,true,null,phase(.64));
 assert.deepEqual(a,b,'explicit travel phase overrides render clock');
 assert.notDeepEqual(a,c,'advancing travel actually changes pose');
}
assert.deepEqual([crops,created,generated],baked,'no re-baking or texture allocation during play');
console.log('PASS: six articulated bosses; four directions; stable anchor; independent cast/motion; cached atlas; alien without atlas; grounded forward gaits; actual-travel phase');
