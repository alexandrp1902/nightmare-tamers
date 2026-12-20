/* Illustrated wardrobe layers. Texture cells are decoded/cropped once; the avatar rig owns joints. */
(function(root){
"use strict";
const CELL=112, elements=["steel","fire","ice","storm","light","dark"];
const styles=["sword","axe","spear","wand"], armors=["body","cloak","hat","legs"];
const labelTable={"g2-body-steel":["Серый свитер","Доспех дворового стража"],"g2-body-fire":["Простая куртка","Кафтан огненной саламандры"],"g2-body-ice":["Светлая футболка","Снежная парка"],"g2-body-storm":["Простая куртка","Куртка янтарной грозы"],"g2-body-light":["Серый свитер","Мантия Хранителя рассвета"],"g2-body-dark":["Простая куртка","Мантия аметистовой ночи"],"g2-hat-steel":["Ведро","Шлем дворового стража"],"g2-hat-fire":["Рыжий капюшон","Капюшон жаркого ветра"],"g2-hat-ice":["Голубая вязаная шапка","Колпак снежной сказки"],"g2-hat-storm":["Фетровая шляпа","Грозовая широкополая шляпа"],"g2-hat-light":["Светлая вязаная шапка","Колпак золотой лампы"],"g2-hat-dark":["Самодельная шляпа","Ведьминская шляпа бархатной тени"]};
function displayName(id,city){
 const label=manifestView(id,city)?.label;
 return typeof label==='string'&&label.trim()?label:labelTable[id]?.[city?0:1]||null
}
const cityCloth=[0,1,2,1,0,1];
const bodyStyles=['plate','coat','parka','tunic','robe','mantle'];
const mainHead=['helmet','low-hood','cap','wizard','mitre','witch'];
const townHead=['bucket','low-hood','cap','brim','beanie','witch'];
const historicHelmets=new Set(['t2-hat','t4-hat']);
const rows={
 "gear-weapons-a":4,"gear-weapons-b":4,"gear-armor-a":4,"gear-armor-b":4,
 "gear-town":4,"gear-hoods":2,"gear-sleeves":3,"ward-bodies":2,"ward-heads":2,"ward-town":2,"ward-sleeves":2
};
const doc=root.document,base=doc?.currentScript?.src||doc?.baseURI;
const images=new Map(),cels=new Map();
const legacyWeapons={
 "twig-sword":["steel","sword"],"garden-axe":["fire","axe"],"moon-wand":["storm","wand"],
 "t1-hand":["steel","sword"],"t2-hand":["ice","spear"],"t3-hand":["fire","axe"],
 "t4-hand":["storm","spear"],"t5-hand":["storm","sword"],"t6-hand":["storm","wand"],"t7-hand":["ice","wand"]
};
const legacySlots={"mist-cape":"cloak","star-hat":"hat","trail-pants":"legs","dream-shirt":"body","pillow-armor":"body"};
const legacyElements=["steel","ice","fire","storm","storm","storm","ice"];
const town=[[0,0],[1,0],[2,0],[0,1],[1,1],[2,1],[0,2],[1,2],[2,2],[0,3],[1,3],[2,3]];
let itemSource=null,itemMap=new Map();
function realItem(id){
 const src=root.NightmareGearV2Data?.items;
 if(src!==itemSource){itemSource=src;itemMap=new Map((Array.isArray(src)?src:[]).map(it=>[it.id,it]));}
 return itemMap.get(id);
}
const cell=(name,col,row,detail={})=>({name,col,row,...detail});
const townCell=(i,detail)=>cell("gear-town",...town[i],detail);
function manifestView(id,city){
 const records=root.NightmareWardrobeManifest?.items;
 return records&&Object.hasOwn(records,id)?records[id]?.[city?"city":"dream"]:null;
}
function sheetGrid(name){
 const sheets=root.NightmareWardrobeManifest?.sheets;
 if(sheets&&Object.hasOwn(sheets,name)){
  const dims=sheets[name];
  if(Array.isArray(dims)&&dims.length===2&&dims.every(n=>Number.isInteger(n)&&n>=1&&n<=12))return dims;
  return null
 }
 return Object.hasOwn(rows,name)?[3,rows[name]]:null
}
function boundedPair(x){
 return Array.isArray(x)&&x.length===2&&x.every(n=>Number.isFinite(n)&&n>=0&&n<=1)?x:null
}
function boundedBox(x){
 return Array.isArray(x)&&x.length===4&&x.every(Number.isFinite)&&x[2]>0&&x[3]>0?x:null
}
const sourceAngles={up:-Math.PI/2,north:-Math.PI/2,"up-right":-Math.PI/4,"top-right":-Math.PI/4,
 ne:-Math.PI/4,"up-out":-Math.PI/3,right:0,east:0,down:Math.PI/2,south:Math.PI/2,
 "down-right":Math.PI/4,se:Math.PI/4,left:Math.PI,west:Math.PI,"up-left":-3*Math.PI/4,nw:-3*Math.PI/4,
 "down-left":3*Math.PI/4,sw:3*Math.PI/4};
function facingAngle(dir){
 if(Number.isFinite(dir))return dir;
 if(typeof dir==='string'&&Object.hasOwn(sourceAngles,dir))return sourceAngles[dir];
 if(Array.isArray(dir)&&dir.length===2&&dir.every(Number.isFinite)&&Math.hypot(...dir)>0)return Math.atan2(dir[1],dir[0]);
 return null
}
function mappedArt(record,fallback,slot){
 if(!record||typeof record.asset!=="string")return null;
 const dims=sheetGrid(record.asset);
 if(!dims||!Number.isInteger(record.col)||!Number.isInteger(record.row)||
    record.col<0||record.row<0||record.col>=dims[0]||record.row>=dims[1])return null;
 let shape=typeof record.shape==="string"?record.shape:fallback?.shape;
 if(shape==="open")shape=fallback?.closed?"cap":fallback?.shape??"cap";
 if(shape==="closed")shape="helmet";
 const closed=slot==="hat"?(shape==="helmet"||shape==="bucket"):false;
 const open=record.open===true||shape==="hood"||shape==="low-hood";
 return cell(record.asset,record.col,record.row,{
  unique:true,slot,shape,style:fallback?.style,closed,open,
  short:typeof record.short==="boolean"?record.short:fallback?.short,bare:record.bare===true,
  grip:boundedPair(record.grip),box:boundedBox(record.box),direction:facingAngle(record.direction),
  rotation:Number.isFinite(record.rotation)?record.rotation:0,
  label:typeof record.label==="string"?record.label:null
 });
}
function resolve(id,opts={}){
 const previous=resolveLegacy(id,opts);
 if(typeof id!=="string")return null;
 const meta=manifestView(id,!!opts.city), slot=previous?.slot??realItem(id)?.slot;
 if(!meta||!slot)return previous;
 if(opts.stage==="sleeve"){
  if(slot!=="body")return null;
  const fallback={...previous,shape:meta.shape??previous?.shape};
  return mappedArt(meta.sleeve,fallback,slot)||previous
 }
 if(opts.stage==="hood"||opts.stage==="bodyHood"){
  if(opts.stage==="hood"&&slot!=="cloak"||opts.stage==="bodyHood"&&slot!=="body")return null;
  const extra=opts.stage==="bodyHood"?meta.bodyHood??meta.hood:meta.hood;
  return mappedArt(extra,previous??{shape:"hood"},slot)||previous
 }
 return mappedArt(meta,previous,slot)||previous;
}
function resolveLegacy(id,{city=false,stage=null}={}){
  if(typeof id!=="string")return null;
  const real=realItem(id),old=legacyWeapons[id],legacy=id.match(/^t([1-7])-(body|cloak|hat|legs)$/);
  const slot=real?.slot??(old?"hand":legacy?.[2]??legacySlots[id]);
  if(!slot)return null;
  const element=real?.element??(old?old[0]:legacy?legacyElements[Number(legacy[1])-1]:"steel");
  const type=real?.type??old?.[1];
  const e=elements.indexOf(element);if(e<0)return null;
  if(stage==="bodyHood"){
   if(city||slot!=="body"||bodyStyles[e]!=="robe")return null;
   return cell("gear-hoods",e%3,Math.floor(e/3),{open:true,slot,shape:"hood"});
  }
  if(stage==="sleeve"){
   if(slot!=="body")return null;
   const variant=real?cityCloth[e]:id==="pillow-armor"?0:2;
   return city?cell("gear-sleeves",variant,0,{short:variant===2,slot}):cell("ward-sleeves",e%3,Math.floor(e/3),{slot,shape:bodyStyles[e]});
  }
  if(stage==="hood"){
   if(slot!=="cloak"||!real?.hood)return null;
   return city?townCell(8,{open:true,slot,shape:"hood"}):cell("gear-hoods",e%3,Math.floor(e/3),{open:true,slot,shape:"hood"});
  }
  if(city){
   if(slot==="hand"&&id!=="twig-sword"&&id!=="t1-hand")
    return townCell(type==="axe"?1:type==="wand"||type==="spear"?2:0,{slot,style:type});
   if(slot==="body")return townCell(real?3+cityCloth[e]:id==="pillow-armor"?3:5,{slot});
   if(slot==="cloak")return townCell(real?.hood||real&&!/полотенце/i.test(real.cityName)||id==="mist-cape"?7:6,{slot});
   if(slot==="hat"){
    const j=id==="star-hat"||historicHelmets.has(id)?0:e;
    return cell("ward-town",j%3,Math.floor(j/3),{slot,shape:townHead[j],closed:j===0});
   }
   if(slot==="legs")return townCell(11,{slot});
  }
  if(slot==="hand"){
   const r=styles.indexOf(type);if(r<0)return null;
   return cell("gear-weapons-"+(e<3?"a":"b"),e%3,r,{slot,style:type});
  }
  if(slot==="hat"){
   if(historicHelmets.has(id))return cell("gear-armor-"+(e<3?"a":"b"),e%3,2,{slot,shape:"helmet",closed:true});
   return cell("ward-heads",e%3,Math.floor(e/3),{slot,shape:mainHead[e],closed:e===0});
  }
  if(slot==="body")return cell("ward-bodies",e%3,Math.floor(e/3),{slot,shape:bodyStyles[e]});
  return cell("gear-armor-"+(e<3?"a":"b"),e%3,armors.indexOf(slot),{slot});
}
function compose(equip={},city=false){
 const hat=resolve(equip.hat,{city,stage:"hat"});
 if(hat)return {id:equip.hat,stage:"hat",face:!hat.closed,...(hat.shape==="low-hood"?{low:true}:{})};
 const body=resolve(equip.body,{city,stage:"body"});
 if(body?.shape==="robe")return {id:equip.body,stage:"bodyHood",face:true};
 if(body?.shape==="mantle")return null;
 if(resolve(equip.cloak,{city,stage:"hood"}))return {id:equip.cloak,stage:"hood",face:true};
 return null;
}
function warm(resolved,opts){
  if(typeof resolved==="string")resolved=resolve(resolved,opts);
  if(!resolved||typeof root.Image!=="function")return false;
  const {name}=resolved;
  const dims=sheetGrid(name);if(!dims)return false;
  if(images.has(name))return images.get(name).ready;
  const embedded=root.NightmareGearArtAssets?.[name];
  if(typeof embedded!=="string"&&!base)return false;
  const img=new root.Image(),entry={img,ready:false};images.set(name,entry);
  const verify=()=>{entry.ready=img.naturalWidth===CELL*dims[0]&&img.naturalHeight===CELL*dims[1]};
  img.addEventListener("load",verify,{once:true});
  img.src=typeof embedded==="string"?embedded:new URL(name+".png",base).href;
  if(img.complete)verify();
  return entry.ready;
}
function findInk(data){
 const [w,h]=[data.width,data.height],a=data.data;
 let minX=w,minY=h,maxX=-1,maxY=-1;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(a[(y*w+x)*4+3]>=20){
   minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);
 }
 return maxX>=minX?{x:minX,y:minY,w:1+maxX-minX,h:1+maxY-minY}:null;
}
function sprite(d){
  if(!warm(d))return null;
  const key=[d.name,d.col,d.row,d.open?1:0].join(":");
  if(cels.has(key))return cels.get(key);
  const elem=doc?.createElement?.("canvas"),g=elem?.getContext?.("2d");
  if(!g)return null;
  elem.width=elem.height=CELL;
  g.drawImage(images.get(d.name).img,d.col*CELL,d.row*CELL,CELL,CELL,0,0,CELL,CELL);
  let bounds={x:0,y:0,w:CELL,h:CELL},source=null;
  if(typeof g.getImageData==="function"){
   source=g.getImageData(0,0,CELL,CELL);const ink=findInk(source);if(ink)bounds=ink;
  }
  let hole=false;
  if(d.open&&source){
   let transparent=0,total=0;
   for(let uy=.42;uy<.74;uy+=.04)for(let ux=.36;ux<.66;ux+=.04){
    const xx=Math.floor(bounds.x+bounds.w*ux),yy=Math.floor(bounds.y+bounds.h*uy);
    if(source.data[(yy*CELL+xx)*4+3]<24)transparent++;
    total++;
   }
   hole=transparent/total>.38;
  }
  if(d.open&&!hole){
   // Closed display art can still become a wearable hood. The face opening
   // is cut out once, in sprite space, rather than painted over the face.
   const {x,y,w,h}=bounds;
   g.save();g.globalCompositeOperation="destination-out";g.beginPath();
   g.ellipse(x+w*.5,y+h*.625,w*.295,h*.293,0,0,Math.PI*2);g.fill();g.restore();
  }
  const value={elem,...bounds};cels.set(key,value);return value;
}
function ready(id,opts){return !!sprite(resolve(id,opts))}
function fit(ctx,p,x,y,w,h){
 const k=Math.min(w/p.w,h/p.h),w0=p.w*k,h0=p.h*k;
 ctx.drawImage(p.elem,p.x,p.y,p.w,p.h,x+(w-w0)/2,y+(h-h0)/2,w0,h0);
}
function fitBottom(ctx,p,x,bottom,w,h){
 const k=Math.min(w/p.w,h/p.h),w0=p.w*k,h0=p.h*k;
 ctx.drawImage(p.elem,p.x,p.y,p.w,p.h,x+(w-w0)/2,bottom-h0,w0,h0);
}
const bodyBoxes={plate:[46,113,148,111],coat:[58,118,124,113],parka:[50,117,140,111],tunic:[53,120,134,98],robe:[54,113,132,122],mantle:[51,113,138,124]};
function draw(ctx,opts){
 const d=resolve(opts.id,opts),p=sprite(d);
 if(!p)return false;
 const stage=opts.stage||d.slot,pace=opts.pace||0,swing=opts.swing||0;
 ctx.save();
 try{
  if(stage==="back")fit(ctx,p,...(d.box||(d.unique?[38,125,164,114]:[54,121,132,107])));
  else if(stage==="body")fit(ctx,p,...(d.box||bodyBoxes[d.shape]||(opts.city?[57,119,126,87]:[56,119,128,92])));
  else if(stage==="hat"){
   if(d.box)fitBottom(ctx,p,d.box[0],d.box[1]+d.box[3],d.box[2],d.box[3]);
   else if(d.shape==="bucket")fitBottom(ctx,p,46,138,148,125);
   else if(d.closed)fitBottom(ctx,p,46,143,148,142);
   else if(d.shape==="low-hood")fitBottom(ctx,p,31,151,178,129);
   else if(d.shape==="cap"||d.shape==="beanie")fitBottom(ctx,p,48,76,144,105);
   else fitBottom(ctx,p,23,78,194,139);
  }else if(stage==="hood"||stage==="bodyHood")fit(ctx,p,...(d.box||[31,0,178,159]));
  else if(stage==="legs"){
   const side=opts.side<0?-1:1, pivot=opts.pivot??(120+17*side);
   ctx.translate(pivot,189);ctx.rotate(pace*side);
   const half=p.w/2;
   const box=d.box||[-14,-7,28,42];
   ctx.drawImage(p.elem,p.x+(side>0?half:0),p.y,half,p.h,...box);
  }else if(stage==="sleeve"){
   const side=opts.side<0?-1:1,h=d.short?27:46;
   ctx.translate(opts.pivot.x,opts.pivot.y);ctx.rotate(opts.pivot.angle);ctx.scale(side,1);
   ctx.rotate(-.37);
   if(d.short||d.bare){ctx.beginPath();ctx.moveTo(0,d.bare?2:16);ctx.lineTo(0,44);ctx.lineCap="round";ctx.lineWidth=17;ctx.strokeStyle="#342839";ctx.stroke();ctx.lineWidth=13;ctx.strokeStyle=opts.skin||"#c99870";ctx.stroke();}
   if(d.bare)return true;
   const w=Math.min(d.short?27:32, Math.max(18,h*p.w/p.h));
   ctx.drawImage(p.elem,p.x,p.y,p.w,p.h,-w/2,-4,w,h);
  }else if(stage==="hand"){
   const grip=opts.grip;
   if(grip){
    ctx.translate(grip.x,grip.y);
    const defaultGrip=d.name==="gear-town"?[[.24,.78],[.30,.70],[.22,.79]][d.col]:
     ({sword:[.21,.81],axe:[.21,.78],spear:[.28,.72],wand:[.19,.83]}[d.style]||[.23,.79]);
    const [gx,gy]=d.grip||defaultGrip;
    const source=d.direction, desired=opts.city&&d.style==="axe"?-Math.PI/3:-Math.PI/4;
    const steer=source==null?0:desired-source;
    ctx.rotate(grip.angle+(swing?-1.40*Math.sin(swing*Math.PI):-.05)+steer+(d.rotation||0));
    const box=d.box||[0,0,opts.city?66:84,opts.city?77:101],f=Math.min(box[2]/p.w,box[3]/p.h);
    const w=p.w*f,h=p.h*f;
    ctx.drawImage(p.elem,p.x,p.y,p.w,p.h,box[0]-w*gx,box[1]-h*gy,w,h);
   }else{ctx.translate(166,184);ctx.rotate(d.rotation||0);fit(ctx,p,...(d.box||[-23,opts.city?-73:-91,78,opts.city?84:106]));}
  }else if(stage==="icon"){
   fit(ctx,p,opts.x||0,opts.y||0,opts.w||28,opts.h||28);
  }else return false;
  return true;
 }finally{ctx.restore();}
}
root.NightmareGearArt={resolve,compose,displayName,warm,ready,draw};
})(typeof window!=="undefined"?window:globalThis);
