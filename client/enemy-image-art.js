/* Directional painted monsters: cache only the supplied transparent sprite pixels. */
(function(root){
 "use strict";
 const CELL=112, COLS=9, ROWS=3, ALPHA=22;
 const KINDS=["spider","bat","hand","vampire","snake","bone","zombie","mirror","alien"];
 const profiles={
  spider:[40,33,9,16],bat:[46,29,3,21],hand:[36,27,9,15],
  vampire:[31,43,10,12],snake:[36,38,10,12],bone:[31,41,10,13],
  zombie:[32,43,10,8.4],mirror:[31,43,10,13],alien:[31,43,10,12]
 };
 const BODY=1,HEAD=2,ARM_L=3,ARM_R=4,LEG_L=5,LEG_R=6,WING_L=7,WING_R=8,
       CAPE_L=9,CAPE_R=10,TAIL=11,TAIL_TIP=12,WRIST=13,FINGER_L=14,FINGER_R=15,
       FINGER_A=16,FINGER_B=17,ANTENNA=18,SPIDER_L=19,SPIDER_R=23,LIMIT=27;
 const ORDER=[WING_L,WING_R,CAPE_L,CAPE_R,TAIL_TIP,TAIL,LEG_L,LEG_R,WRIST,
  FINGER_L,FINGER_R,FINGER_A,FINGER_B,19,20,21,22,23,24,25,26,BODY,ARM_L,ARM_R,HEAD,ANTENNA];
 const tiles=new Map(), denied=new Set();
 const doc=root.document;
 let atlas=null,valid=false;
 const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
 const known=k=>Object.prototype.hasOwnProperty.call(profiles,k);
 const cellKey=(kind,row)=>kind+":"+row;
 function canvas(w,h,read=false){
  const img=doc.createElement("canvas");img.width=w;img.height=h;
  const g=img.getContext("2d",read?{willReadFrequently:true}:undefined);
  if(!g)throw Error("No sprite raster context");
  return {img,g};
 }
 function sourceBounds(data){
  let left=CELL,right=-1,top=CELL,bottom=-1;
  for(let y=0,i=3;y<CELL;y++){
   for(let x=0;x<CELL;x++,i+=4){
    if(data[i]<=ALPHA)continue;
    if(x<left)left=x;
    if(x>right)right=x;
    if(y<top)top=y;
    if(y>bottom)bottom=y;
   }
  }
  if(right-left<12||bottom-top<12)throw Error("Empty atlas cell");
  return {left,right,top,bottom,w:right-left+1,h:bottom-top+1};
 }
 function spiderPiece(u,v,row){
  if(row===1){
   if(u>.55&&v>.15&&v<.62&&u<.94)return HEAD;
   if(v<.49&&u>.12&&u<.66)return BODY;
   if(u>.27&&u<.64&&v<.61)return BODY;
   if(v>.52||u<.17||u>.77)return (u>.55?SPIDER_R:SPIDER_L)+clamp(Math.floor((.86*u+.34*v)*4),0,3);
  }else{
   const center=Math.abs(u-.5);
   if(center<.235){
    if(row===0&&v>.56&&v<.91&&center<.20)return HEAD;
    if(row===2&&v<.25&&center<.16)return HEAD;
    if(v>.045&&v<.84)return BODY;
   }
   return (u>.5?SPIDER_R:SPIDER_L)+clamp(Math.floor(v*4),0,3);
  }
  return BODY;
 }
 function humanoidPiece(u,v,row,kind){
  const d=Math.abs(u-.5),right=u>=.5;
  if(kind==="alien"){
   // The new toy-like alien is mostly head; preserve both giant eyes as a single
   // inked silhouette while its very small arms and feet articulate separately.
   if(v<.66)return HEAD;
   if(v>.86)return right?LEG_R:LEG_L;
   if(v>.69&&v<.89&&d>.101)return right?ARM_R:ARM_L;
   return BODY;
  }
  const headEdge=kind==="skeleton"?.53:kind==="vampire"?.48:.44;
  // Directional rows often put profile noses a little to their right.
  if(v<headEdge&&(row===1?(u>.23&&u<.89):d<.36))return HEAD;
  if(v>.76&&((kind==="vampire"&&d<.235)||kind!=="vampire")){
   if(d<.29||v>.84)return right?LEG_R:LEG_L;
  }
  if(kind==="vampire"&&v>.42&&d>.265&&(v>.59||d>.38))return right?CAPE_R:CAPE_L;
  const armEdge=kind==="skeleton"?.16:kind==="zombie"?.20:.238;
  if(v>.34&&v<.81&&d>armEdge)return right?ARM_R:ARM_L;
  return BODY;
 }
 function piece(kind,u,v,row){
  if(kind==="spider")return spiderPiece(u,v,row);
  const d=Math.abs(u-.5),right=u>=.5;
  if(kind==="bat"){
   if(d>.155+(v>.64?.026:0))return right?WING_R:WING_L;
   return v<.60?HEAD:BODY;
  }
  if(kind==="hand"){
   if(v<.28&&d<(row===1?.29:.34))return WRIST;
   if(v>(row===1?.54:.57)){
    if(u<.245)return FINGER_L;
    if(u<.48)return FINGER_A;
    if(u<.73)return FINGER_B;
    return FINGER_R;
   }
   if(d>.32&&v>.35)return right?FINGER_R:FINGER_L;
   return BODY;
  }
  if(kind==="snake"){
   if(row===1?(u>.35&&v<.47):(v<.42&&d<.35))return HEAD;
   if(v>.79||row===1&&u<.25)return TAIL_TIP;
   if(v>.58||row===1&&u<.37)return TAIL;
   return BODY;
  }
  return humanoidPiece(u,v,row,kind==="bone"?"skeleton":kind);
 }
 function hinge(label,kind,row,b){
  let u=.5,v=.49;
  switch(label){
   case HEAD:u=row===1?.57:.5;v=kind==="spider"?(row===0?.59:row===2?.27:.37):kind==="bat"?.58:.36;break;
   case ANTENNA:v=.20;break;
   case ARM_L:u=.31;v=.51;break;
   case ARM_R:u=.69;v=.51;break;
   case LEG_L:u=.42;v=.77;break;
   case LEG_R:u=.59;v=.77;break;
   case WING_L:u=.38;v=.48;break;
   case WING_R:u=.62;v=.48;break;
   case CAPE_L:u=.32;v=.46;break;
   case CAPE_R:u=.68;v=.46;break;
   case TAIL:u=row===1?.46:.5;v=.59;break;
   case TAIL_TIP:u=row===1?.25:.5;v=.78;break;
   case WRIST:u=.5;v=.29;break;
   case FINGER_L:u=.24;v=.56;break;
   case FINGER_A:u=.42;v=.56;break;
   case FINGER_B:u=.60;v=.57;break;
   case FINGER_R:u=.77;v=.58;break;
   default:
    if(label>=SPIDER_L&&label<=26){
     u=row===1?(label>=SPIDER_R?.62:.34):label>=SPIDER_R?.67:.33;
     v=row===1?.48:.17+((label-SPIDER_L)%4)*.20;
    }
  }
  return [b.left+b.w*u,b.top+b.h*v];
 }
 function bake(kind,row){
  const col=KINDS.indexOf(kind),raster=canvas(CELL,CELL,true);
  raster.g.drawImage(atlas,col*CELL,row*CELL,CELL,CELL,0,0,CELL,CELL);
  const data=raster.g.getImageData(0,0,CELL,CELL).data;
  const b=sourceBounds(data);
  const labels=new Uint8Array(CELL*CELL), rects=Array.from({length:LIMIT},()=>[CELL,CELL,-1,-1]);
  const flag=(id,x,y)=>{
   const rr=rects[id];
   if(x<rr[0])rr[0]=x;if(y<rr[1])rr[1]=y;
   if(x>rr[2])rr[2]=x;if(y>rr[3])rr[3]=y;
  };
  for(let y=0,i=0;y<CELL;y++){
   const v=clamp((y-b.top)/b.h,0,.999);
   for(let x=0;x<CELL;x++,i++){
    if(!data[i*4+3])continue;
    const id=piece(kind,clamp((x-b.left)/b.w,0,.999),v,row);
    labels[i]=id;
    flag(id,x,y);
   }
  }
  // Original alpha is partitioned rather than recolored/overdrawn. Extend
  // the body's hidden seam by 2 pixels inside opaque neighbors so flexing
  // a limb doesn't open a straight gap all the way through its joint.
  const seam=new Uint8Array(CELL*CELL);
  for(let y=Math.max(0,b.top-2);y<=Math.min(CELL-1,b.bottom+2);y++){
   for(let x=Math.max(0,b.left-2);x<=Math.min(CELL-1,b.right+2);x++){
    const id=labels[y*CELL+x];
    if(!id||id===BODY)continue;
    for(let yy=Math.max(0,y-2);yy<=Math.min(CELL-1,y+2);yy++){
     let match=false;
     for(let xx=Math.max(0,x-2);xx<=Math.min(CELL-1,x+2);xx++){
      if(labels[yy*CELL+xx]===BODY){seam[y*CELL+x]=1;flag(BODY,x,y);match=true;break;}
     }
     if(match)break;
    }
   }
  }
  const parts=[];
  for(const id of ORDER){
   const r=rects[id];
   if(r[2]<0)continue;
   const w=r[2]-r[0]+1,h=r[3]-r[1]+1,tile=canvas(w,h);
   const pixels=tile.g.createImageData(w,h),dst=pixels.data;
   for(let y=r[1],di=0;y<=r[3];y++){
    for(let x=r[0];x<=r[2];x++,di+=4){
     const idx=y*CELL+x,label=labels[idx];
     if(label!==id&&!(id===BODY&&seam[idx]))continue;
     const si=idx*4;
     dst[di]=data[si];dst[di+1]=data[si+1];dst[di+2]=data[si+2];dst[di+3]=data[si+3];
    }
   }
   tile.g.putImageData(pixels,0,0);
   const [hx,hy]=hinge(id,kind,row,b);
   parts.push({id,img:tile.img,label:id,hx,hy,dx:r[0]-hx,dy:r[1]-hy});
  }
  if(!parts.length)throw Error("No sprite layers");
  const [wide,high]=profiles[kind];
  return {parts,size:Math.min(wide/b.w,high/b.h),cx:(b.left+b.right)/2,feet:b.bottom+.5};
 }
 function tile(kind,row){
  if(!valid||!known(kind))return null;
  const key=cellKey(kind,row);
  if(tiles.has(key))return tiles.get(key);
  if(denied.has(key))return null;
  try{const t=bake(kind,row);tiles.set(key,t);return t;}
  catch(_){denied.add(key);return null;}
 }
 function warm(kind){
  if(kind==="skeleton")kind="bone";
  if(!valid||!known(kind))return false;
  return !!tile(kind,0)&&!!tile(kind,1)&&!!tile(kind,2);
 }
 function paintPart(ctx,part,wave,stroll,attack,kind){
  const id=part.label;
  const a=Math.sin(wave),b=Math.cos(wave);
  let dx=0,dy=0,rot=0,sx=1,sy=1;
  switch(id){
   case HEAD:
    dx=a*.93*stroll+(kind==="spider"?attack*.62:0);dy=-.83*Math.abs(b)*stroll-attack*1.32;
    rot=a*.037*stroll+(kind==="vampire"?.088:.05)*attack;sx+=attack*.034;break;
   case ARM_L:case ARM_R:{
    const s=id===ARM_L?-1:1;dx=s*(attack*1.44+a*.52*stroll);
    dy=s*b*.85*stroll-attack*2.08;rot=s*a*.105*stroll-s*attack*.16;break;}
   case LEG_L:case LEG_R:{
    const s=id===LEG_L?-1:1;dx=s*a*1.33*stroll;
    dy=-Math.max(0,s*b)*2.91*stroll;rot=s*a*.11*stroll;break;}
   case WING_L:case WING_R:{
    const s=id===WING_L?-1:1;rot=s*(a*.27-attack*.15);sy=1+b*.13;sx=1+Math.max(0,b)*.04;break;}
   case CAPE_L:case CAPE_R:{
    const s=id===CAPE_L?-1:1;rot=s*(b*.101*(.31+stroll)-.113*attack);sy=1+.05*attack;break;}
   case FINGER_L:case FINGER_A:case FINGER_B:case FINGER_R:{
    const n=id===FINGER_L?0:id===FINGER_A?1:id===FINGER_B?2:3;
    const k=Math.sin(wave+n*1.69);
    dy=-Math.max(0,k)*2.4*stroll-attack*(n===1||n===2?1.66:.33);
    rot=k*.136*stroll+(n-1.5)*.081*attack;break;}
   case WRIST:rot=.067*a*stroll;dy=-1.27*attack;break;
   case TAIL:dx=a*1.9*stroll;rot=.12*a*stroll;break;
   case TAIL_TIP:dx=Math.sin(wave-.58)*3.1*stroll;rot=Math.sin(wave-.58)*.16*stroll;break;
   case ANTENNA:rot=a*.16*(.3+stroll)-.11*attack;dy=-1.1*attack;break;
   default:
    if(id>=SPIDER_L&&id<=26){
     const side=id<SPIDER_R?-1:1, n=(id-SPIDER_L)%4;
     const stride=Math.sin(wave+n*1.75+(side<0?Math.PI:0));
     dx=side*stride*1.27*stroll;dy=-Math.max(0,stride)*1.9*stroll;
     rot=side*stride*.106*stroll+side*attack*(n<2?-.10:.034);
    }
  }
  ctx.save();ctx.translate(part.hx+dx,part.hy+dy);
  if(rot)ctx.rotate(rot);if(sx!==1||sy!==1)ctx.scale(sx,sy);
  ctx.drawImage(part.img,part.dx,part.dy);ctx.restore();
 }
 function draw(ctx,o){
  if(!valid||!o||!ctx||typeof ctx.drawImage!=="function")return false;
  const k=o.kind==="skeleton"?"bone":o.kind;
  if(!known(k))return false;
  const profile=profiles[k];
  const row=o.dir==="up"?2:o.dir==="left"||o.dir==="right"||typeof o.dir==="number"?1:0;
  const t=tile(k,row);if(!t)return false;
  const left=o.dir==="left"||typeof o.dir==="number"&&o.dir<0;
  const x=Number.isFinite(o.x)?o.x:0,y=Number.isFinite(o.y)?o.y:0;
  const now=Number.isFinite(o.now)?o.now:0,phase=Number.isFinite(o.phase)?o.phase:0;
  const moving=o.moving?1:0,strike=Number.isFinite(o.attack)?clamp(o.attack,0,1):o.attack?1:0;
  const rise=Number.isFinite(o.rise)?clamp(o.rise,0,1):1,wave=now*(moving?profile[3]:3.75)+phase;
  const bob=k==="bat"?Math.sin(wave)*1.3:Math.abs(Math.sin(wave))*.84*moving+Math.sin(wave)*.22;
  ctx.save();ctx.translate(x,y);ctx.fillStyle="rgba(12,14,32,.25)";
  ctx.beginPath();ctx.ellipse(0,9,profile[0]*.29*(.78+rise*.22),profile[0]*.079,0,0,Math.PI*2);ctx.fill();
  if(rise<1){
   ctx.beginPath();ctx.rect(-profile[0],-profile[1]-22,profile[0]*2,profile[1]+31);ctx.clip();
  }
  if(o.flash&&typeof ctx.filter==="string")ctx.filter="brightness(1.22)";
  if(left)ctx.scale(-1,1);
  ctx.translate(-t.cx*t.size,profile[2]-t.feet*t.size-bob+(1-rise)*profile[1]);
  ctx.scale(t.size,t.size);ctx.imageSmoothingEnabled=true;
  for(const part of t.parts)paintPart(ctx,part,wave,moving,strike,k);
  ctx.restore();return true;
 }
 root.NightmareImageMobs={draw,warm};
 if(doc&&typeof root.Image==="function"&&doc.currentScript&&doc.currentScript.src){
  atlas=new root.Image();
  atlas.addEventListener("load",()=>{valid=atlas.naturalWidth===CELL*COLS&&atlas.naturalHeight===CELL*ROWS;},{once:true});
  atlas.src=new URL("enemy-atlas-v1.png",doc.currentScript.src).href;
 }
})(typeof window!=="undefined"?window:globalThis);
