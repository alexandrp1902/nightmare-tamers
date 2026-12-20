'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('client/enemy-image-art.js','utf8');
let load,painted=0,n=0,crops=[];
function rgba(){return {data:new Uint8ClampedArray(112*112*4)}}
function raster(){
 return {drawImage(img,sx,sy){
  assert.equal(img,load);crops.push([sx,sy]);
 },getImageData(){
  const p=rgba();
  // Synthetic painted shape with a clear alpha boundary and unique source
  // pixels. Real atlas coverage is additionally checked in Chromium.
  for(let y=10;y<105;y++)for(let x=7;x<106;x++){
   if((x<20||x>90)&&(y<17||y>95))continue;
   const i=(y*112+x)*4;p.data[i]=x;p.data[i+1]=y;p.data[i+2]=120;p.data[i+3]=255;
  }return p;
 },createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}},
 putImageData(p){const pixels=p.data;assert.ok(pixels.some((v,i)=>i%4===3&&v>0));painted++;}};
 }
const window={
 document:{currentScript:{src:'https://example.org/client/enemy-image-art.js'},createElement(k){
  assert.equal(k,'canvas');return {id:++n,getContext:raster};
 }},
 Image:class {
  constructor(){load=this;}
  addEventListener(event,fn){assert.equal(event,'load');this.callback=fn;}
 }
};
vm.runInNewContext(source,{window,URL});
const rig=window.NightmareImageMobs;
assert.equal(load.src,'https://example.org/client/enemy-atlas-v1.png');
function frame(kind,dir,extra={}){
 const rec=[];let depth=0;
 const ctx={filter:'none',save(){depth++},restore(){assert.ok(depth>0);depth--;}};
 for(const p of ['translate','ellipse','rotate','scale','rect','clip','fill','beginPath','drawImage'])
  ctx[p]=(...a)=>rec.push([p,...a]);
 const result=rig.draw(ctx,{kind,dir,x:124,y:109,now:1,moving:true,phase:.42,rise:1,...extra});
 assert.equal(depth,0);
 return {result,rec,ctx};
}
assert.equal(frame('spider','down').result,false);
assert.equal(rig.warm('spider'),false);
load.naturalWidth=1008;load.naturalHeight=336;load.callback();
assert.equal(rig.warm('spider'),true);
assert.deepEqual(crops,[[0,0],[0,112],[0,224]]);
const kinds=['spider','bat','hand','vampire','snake','bone','zombie','mirror','alien'];
for(const [i,k] of kinds.entries()){
 assert.equal(rig.warm(k),true);
 for(const [row,dir] of ['down','right','up'].entries()){
  const pose=frame(k,dir);
  assert.equal(pose.result,true,k+':'+dir);
  assert.deepEqual(pose.rec[0],['translate',124,109]);
  assert.ok(pose.rec.filter(x=>x[0]==='drawImage').length>=4,k+':'+dir);
  const attack=frame(k,dir,{attack:true,now:1.35,rise:.42,flash:true});
  assert.equal(attack.ctx.filter,'brightness(1.22)');
  assert.ok(attack.rec.some(x=>x[0]==='clip'));
  assert.notDeepEqual(attack.rec,pose.rec);
  assert.deepEqual(crops[i*3+row],[i*112,row*112]);
 }
 const left=frame(k,'left').rec;
 assert.ok(left.some(x=>x[0]==='scale'&&x[1]===-1&&x[2]===1));
 assert.deepEqual(left.filter(x=>x[0]==='drawImage'),frame(k,'right').rec.filter(x=>x[0]==='drawImage'));
}
const cached=[crops.length,painted,n];
for(let i=0;i<21;i++)for(const k of kinds)frame(k,'down',{now:i*.024});
assert.deepEqual([crops.length,painted,n],cached);
assert.equal(frame('skeleton','down').result,true);
assert.equal(frame('unrecognized','up').result,false);
console.log('PASS: packed 27 textured faces, articulated pixel layers, left mirror, rise/flash, no per-frame rebake');
