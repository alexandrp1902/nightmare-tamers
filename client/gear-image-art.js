/* Illustrated wardrobe layers. Texture cells are decoded/cropped once; the avatar rig owns joints. */
(function(root){
"use strict";
const CELL=112, elements=["steel","fire","ice","storm","light","dark"];
const styles=["sword","axe","spear","wand"], armors=["body","cloak","hat","legs"];
const rows={
 "gear-weapons-a":4,"gear-weapons-b":4,"gear-armor-a":4,"gear-armor-b":4,
 "gear-town":4,"gear-hoods":2,"gear-sleeves":3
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
function resolve(id,{city=false,stage=null}={}){
  if(typeof id!=="string")return null;
  const real=realItem(id),old=legacyWeapons[id],legacy=id.match(/^t([1-7])-(body|cloak|hat|legs)$/);
  const slot=real?.slot??(old?"hand":legacy?.[2]??legacySlots[id]);
  if(!slot)return null;
  const element=real?.element??(old?old[0]:legacy?legacyElements[Number(legacy[1])-1]:"steel");
  const type=real?.type??old?.[1];
  const e=elements.indexOf(element);if(e<0)return null;
  if(stage==="sleeve"){
   if(slot!=="body")return null;
   const variant=real?e%3:id==="pillow-armor"?0:2;
   return city?cell("gear-sleeves",variant,0,{short:variant===2,slot}):cell("gear-sleeves",e%3,e<3?1:2,{slot});
  }
  if(stage==="hood"){
   if(slot!=="cloak"||!real?.hood)return null;
   return city?townCell(8,{open:true,slot}):cell("gear-hoods",e%3,Math.floor(e/3),{open:true,slot});
  }
  if(city){
   if(slot==="hand"&&id!=="twig-sword"&&id!=="t1-hand")
    return townCell(type==="axe"?1:type==="wand"||type==="spear"?2:0,{slot,style:type});
   if(slot==="body")return townCell(real?(/свитер/i.test(real.cityName)?3:/куртк/i.test(real.cityName)?4:5):id==="pillow-armor"?3:5,{slot});
   if(slot==="cloak")return townCell(real?.hood||real&&!/полотенце/i.test(real.cityName)||id==="mist-cape"?7:6,{slot});
   if(slot==="hat"){
    const bucket=real?/ведро/i.test(real.cityName):id==="star-hat"||element==="steel"||element==="storm";
    return townCell(bucket?9:10,{slot,closed:bucket});
   }
   if(slot==="legs")return townCell(11,{slot});
  }
  if(slot==="hand"){
   const r=styles.indexOf(type);if(r<0)return null;
   return cell("gear-weapons-"+(e<3?"a":"b"),e%3,r,{slot,style:type});
  }
  return cell("gear-armor-"+(e<3?"a":"b"),e%3,armors.indexOf(slot),{slot,closed:slot==="hat"});
}
function warm(resolved,opts){
  if(typeof resolved==="string")resolved=resolve(resolved,opts);
  if(!resolved||typeof root.Image!=="function")return false;
  const {name}=resolved;
  if(!Object.hasOwn(rows,name))return false;
  if(images.has(name))return images.get(name).ready;
  const embedded=root.NightmareGearArtAssets?.[name];
  if(typeof embedded!=="string"&&!base)return false;
  const img=new root.Image(),entry={img,ready:false};images.set(name,entry);
  const verify=()=>{entry.ready=img.naturalWidth===CELL*3&&img.naturalHeight===CELL*rows[name]};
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
function draw(ctx,opts){
 const d=resolve(opts.id,opts),p=sprite(d);
 if(!p)return false;
 const stage=opts.stage||d.slot,pace=opts.pace||0,swing=opts.swing||0;
 ctx.save();
 try{
  if(stage==="back")fit(ctx,p,54,121,132,107);
  else if(stage==="body")fit(ctx,p,77,119,86,81);
  else if(stage==="hat"){
   if(d.closed)fit(ctx,p,53,22,134,126);
   else fit(ctx,p,55,12,130,69);
  }else if(stage==="hood")fit(ctx,p,32,0,176,159);
  else if(stage==="legs"){
   const side=opts.side<0?-1:1, pivot=opts.pivot??(120+17*side);
   ctx.translate(pivot,189);ctx.rotate(pace*side);
   const half=p.w/2;
   ctx.drawImage(p.elem,p.x+(side>0?half:0),p.y,half,p.h,-14,-7,28,42);
  }else if(stage==="sleeve"){
   const side=opts.side<0?-1:1,h=d.short?27:46;
   ctx.translate(opts.pivot.x,opts.pivot.y);ctx.rotate(opts.pivot.angle);ctx.scale(side,1);
   ctx.rotate(-.37);
   if(d.short){ctx.beginPath();ctx.moveTo(0,16);ctx.lineTo(0,44);ctx.lineCap="round";ctx.lineWidth=17;ctx.strokeStyle="#342839";ctx.stroke();ctx.lineWidth=13;ctx.strokeStyle=opts.skin||"#c99870";ctx.stroke();}
   const w=Math.min(d.short?27:32, Math.max(18,h*p.w/p.h));
   ctx.drawImage(p.elem,p.x,p.y,p.w,p.h,-w/2,-4,w,h);
  }else if(stage==="hand"){
   const grip=opts.grip;
   if(grip){
    ctx.translate(grip.x,grip.y);ctx.rotate(grip.angle+(swing?-1.40*Math.sin(swing*Math.PI):-.05));
    const [gx,gy]=d.name==="gear-town"?[[.24,.78],[.30,.70],[.22,.79]][d.col]:({sword:[.21,.81],axe:[.21,.78],spear:[.28,.72],wand:[.19,.83]}[d.style]||[.23,.79]);
    const f=Math.min((opts.city?66:84)/p.w,(opts.city?77:101)/p.h),w=p.w*f,h=p.h*f;
    ctx.drawImage(p.elem,p.x,p.y,p.w,p.h,-w*gx,-h*gy,w,h);
   }else{ctx.translate(166,184);fit(ctx,p,-23,opts.city?-73:-91,78,opts.city?84:106);}
  }else if(stage==="icon"){
   fit(ctx,p,opts.x||0,opts.y||0,opts.w||28,opts.h||28);
  }else return false;
  return true;
 }finally{ctx.restore();}
}
root.NightmareGearArt={resolve,warm,ready,draw};
})(typeof window!=="undefined"?window:globalThis);
