/* Whole painted animation cels; no runtime segmentation, deformation, or interpolation. */
(function(root){
 "use strict";
 const CELL=96, COLS=4, ROWS=3, BASELINE=90, TAU=Math.PI*2;
 // world width, ground line relative to hero origin, timed-frame cadence
 const profiles={
  spider:[46,9,0],bat:[49,2,10],hand:[38,9,0],vampire:[42,10,0],
  snake:[41,9,0],bone:[42,10,0],zombie:[43,10,0],mirror:[42,10,0],
  alien:[42,10,0],book:[37,9,8],ghost:[43,3,7]
 };
 const loaded=new Map();
 const doc=root.document;
 const scriptUrl=doc?.currentScript?.src||doc?.baseURI;
 const has=(obj,key)=>!!obj&&Object.prototype.hasOwnProperty.call(obj,key);
 const type=k=>k==="skeleton"?"bone":k;
 const frameMod=i=>((Math.floor(i)%COLS)+COLS)%COLS;
 function fromGallery(kind){
  const embedded=root.NightmareFrameMobAssets;
  return has(embedded,kind)&&typeof embedded[kind]==="string"?embedded[kind]:null;
 }
 function warm(kind){
  kind=type(kind);
  if(!has(profiles,kind)||typeof root.Image!=="function")return false;
  let item=loaded.get(kind);
  if(item)return item.ready;
  let src=fromGallery(kind);
  if(!src){
   if(!scriptUrl)return false;
   src=new URL("mob-frames/"+kind+".png",scriptUrl).href;
  }
  const img=new root.Image();
  item={img,ready:false};
  loaded.set(kind,item);
  const check=()=>{item.ready=img.naturalWidth===CELL*COLS&&img.naturalHeight===CELL*ROWS;};
  img.addEventListener("load",check,{once:true});
  img.src=src;
  if(img.complete)check();
  return item.ready;
 }
 function index(kind,profile,o){
  const now=Number.isFinite(o.now)?o.now:0;
  const phase=Number.isFinite(o.phase)?o.phase:0;
  const attacking=o.attack===true||typeof o.attack==="number"&&o.attack>.2;
  if(attacking)return 2;
  if(kind==="bat"||kind==="ghost")
   return frameMod(now*profile[2]+phase*COLS/TAU);
  if(!o.moving)return 0;
  if(kind==="book"&&!Number.isFinite(o.stepPhase))
   return frameMod(now*profile[2]+phase*COLS/TAU);
  const cycle=Number.isFinite(o.stepPhase)?o.stepPhase:now*TAU*2;
  return frameMod(cycle*COLS/TAU);
 }
 function draw(ctx,o){
  if(!ctx||!o||typeof ctx.drawImage!=="function")return false;
  const kind=type(o.kind);
  if(!warm(kind))return false;
  const {img}=loaded.get(kind),p=profiles[kind];
  const side=o.dir==="left"||o.dir==="right"||typeof o.dir==="number";
  const row=o.dir==="up"?2:side?1:0;
  const left=o.dir==="left"||typeof o.dir==="number"&&o.dir<0;
  const col=index(kind,p,o),size=p[0];
  const x=Number.isFinite(o.x)?o.x:0,y=Number.isFinite(o.y)?o.y:0;
  ctx.save();
  try{
   ctx.translate(x,y);
   ctx.fillStyle="rgba(9,13,26,.25)";ctx.beginPath();
   ctx.ellipse(0,9,size*.28,size*.063,0,0,TAU);ctx.fill();
   if(left)ctx.scale(-1,1);
   if(o.flash&&typeof ctx.filter==="string")ctx.filter="brightness(1.20)";
   ctx.imageSmoothingEnabled=true;
   // The atlas shares one foot pivot and one render size across every pose.
   // The main game already owns grave emergence clipping and world placement.
   ctx.drawImage(img,col*CELL,row*CELL,CELL,CELL,-size/2,p[1]-BASELINE*size/CELL,size,size);
  }finally{ctx.restore();}
  return true;
 }
 root.NightmareFrameMobs={draw,warm};
})(typeof window!=="undefined"?window:globalThis);
