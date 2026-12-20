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
 if(typeof id!=="string"||previous?.slot==="legs"||realItem(id)?.slot==="legs")return null;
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
 if(hat)return {id:equip.hat,stage:"hat",face:!hat.closed||hat.shape==='bucket',...(hat.shape==='bucket'?{hideEars:true}:{}),...((!city&&!!crownKind[equip.hat])||(city&&equip.hat==="t7-hat")?{hair:true}:{})};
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
  // The adjacent orange hat left a fleck at the bottom right of the blue cell.
  if(d.name==='unique-dream-hat'&&d.col===2&&d.row===2)g.clearRect(99,76,13,36);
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

// Calibrated in avatar units, not relative to the height of decorative tips.
// [width, height cap, source seat x, source seat y, avatar seat y]
const headFits={
 city:{
  'star-hat':[139,102,.50,.98,114],'t1-hat':[119,134,.50,.97,72],
  't2-hat':[141,103,.50,.98,115],'t3-hat':[143,91,.50,.79,68],
  't4-hat':[185,105,.36,.98,120],'t5-hat':[135,110,.50,.94,72],
  't6-hat':[124,111,.50,.74,78],'t7-hat':[111,84,.50,.79,89],
  'g2-hat-steel':[137,117,.50,.98,134],'g2-hat-fire':[138,137,.50,.53,84],
  'g2-hat-ice':[133,112,.40,.95,72],'g2-hat-storm':[151,94,.50,.71,59],
  'g2-hat-light':[122,115,.50,.97,73],'g2-hat-dark':[146,135,.50,.88,69]
 },
 dream:{
  'star-hat':[151,142,.50,.86,57],'t1-hat':[126,108,.50,.92,72],
  't2-hat':[146,144,.44,.87,70],'t4-hat':[124,126,.50,.96,141],
  't6-hat':[124,129,.50,.97,145],'t7-hat':[156,114,.47,.66,65],
  'g2-hat-steel':[123,129,.50,.98,143],'g2-hat-fire':[140,139,.50,.55,81],
  'g2-hat-ice':[143,114,.43,.85,63],'g2-hat-storm':[153,132,.50,.84,61],
  'g2-hat-light':[145,133,.50,.87,69],'g2-hat-dark':[154,135,.52,.84,64]
 }
};
const crownKind={'t3-hat':'vines','t5-hat':'frost'};
function frontCrown(g,kind){
 const ice=kind==='frost',edge=ice?'#324e79':'#334323';
 const c=g.createLinearGradient(0,27,0,69);
 c.addColorStop(0,ice?'#d7f5ff':'#d2dc7e');
 c.addColorStop(.6,ice?'#7ab6ea':'#7d9b41');
 c.addColorStop(1,ice?'#5681b7':'#506833');
 g.strokeStyle=edge;g.lineWidth=2.7;g.lineJoin='round';g.fillStyle=c;
 g.beginPath();
 if(ice){
  g.moveTo(67,62);g.lineTo(64,39);g.lineTo(76,47);g.lineTo(83,54);g.lineTo(88,32);
  g.lineTo(107,51);g.lineTo(122,19);g.lineTo(134,48);g.lineTo(154,31);
  g.lineTo(157,52);g.lineTo(177,41);g.lineTo(173,62);
 }else{
  g.moveTo(66,61);g.bezierCurveTo(68,49,73,43,84,38);g.quadraticCurveTo(86,51,92,53);
  g.quadraticCurveTo(92,39,104,37);g.quadraticCurveTo(109,48,119,49);
  g.quadraticCurveTo(117,34,134,29);g.quadraticCurveTo(138,39,136,50);
  g.quadraticCurveTo(145,49,155,40);g.quadraticCurveTo(160,45,157,54);
  g.quadraticCurveTo(167,45,175,46);g.quadraticCurveTo(176,56,174,62);
 }
 g.quadraticCurveTo(121,74,67,62);g.closePath();g.fill();g.stroke();
 g.beginPath();g.moveTo(70,59);g.quadraticCurveTo(121,67,171,59);g.strokeStyle=ice?'#c3edff':'#bec777';g.lineWidth=2.3;g.stroke();
 g.fillStyle=ice?'#eefaff':'#f9db78';g.strokeStyle=edge;g.lineWidth=1.4;
 g.beginPath();g.moveTo(121,46);g.lineTo(129,54);g.lineTo(121,61);g.lineTo(113,54);g.closePath();g.fill();g.stroke();
 g.strokeStyle=ice?'#d1edff':'#d5dd89';g.lineWidth=1.4;
 g.beginPath();g.moveTo(84,53);g.lineTo(92,58);g.moveTo(151,51);g.lineTo(145,58);g.moveTo(122,26);g.lineTo(123,41);g.stroke();
}
function lining(g,city){
 const grad=g.createLinearGradient(58,45,177,117);
 grad.addColorStop(0,city?'#ab5135':'#a13a38');grad.addColorStop(.45,city?'#753d31':'#802f3d');grad.addColorStop(1,city?'#6e342b':'#6b2737');
 // Draw around the opening only: cheeks, eyebrows and eyes are never painted over.
 g.beginPath();g.moveTo(121,40);
 g.bezierCurveTo(79,38,58,62,56,89);g.quadraticCurveTo(54,106,67,121);
 g.quadraticCurveTo(73,128,85,128);g.quadraticCurveTo(71,111,72,91);
 g.bezierCurveTo(73,67,97,56,120,55);g.bezierCurveTo(145,56,166,70,168,91);
 g.quadraticCurveTo(170,112,155,128);g.quadraticCurveTo(170,128,178,118);
 g.quadraticCurveTo(191,103,183,82);g.bezierCurveTo(176,51,152,41,121,40);
 g.closePath();g.fillStyle=grad;g.fill();g.strokeStyle=city?'#773830':'#54283a';g.lineWidth=2;g.stroke();
}

const fittedMageHats=new Set(['star-hat','t2-hat']);
function fittedMageHat(g,id){
 const stars=id==='star-hat', outline=stars?'#221f39':'#1e304d', gold=stars?'#f3c477':'#d7e6ff';
 const gradient=(x,y,x2,y2,stops)=>{const p=g.createLinearGradient(x,y,x2,y2);stops.forEach(([i,c])=>p.addColorStop(i,c));return p};
 const paint=(path,fill,stroke=outline,w=2.5)=>{
  g.beginPath();for(const [k,...v] of path)g[k](...v);
  if(fill){g.closePath();g.fillStyle=fill;g.fill()}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}
 };
 const M=(...a)=>['moveTo',...a],C=(...a)=>['bezierCurveTo',...a],Q=(...a)=>['quadraticCurveTo',...a],L=(...a)=>['lineTo',...a];
 const cloth=gradient(72,52,165,-45,stars?[[0,'#392d62'],[.38,'#4a3c76'],[.73,'#283356'],[1,'#5f518a']]:[[0,'#274673'],[.32,'#406dab'],[.71,'#5d8ac6'],[1,'#263a61']]);
 g.lineJoin='round';g.lineCap='round';
 if(stars){
  paint([M(67,58),C(81,32,84,8,107,-20),C(119,-36,139,-57,161,-54),Q(175,-52,174,-35),Q(164,-42,151,-29),C(135,-14,142,-4,153,18),Q(166,36,173,59),Q(118,75,67,58)],cloth);
  paint([M(104,32),C(108,11,127,-12,144,-26),M(150,35),Q(132,17,133,7)],null,'#ac8fce',1.8);
 }else{
  paint([M(67,59),C(78,30,90,13,109,-13),C(128,-47,169,-62,187,-45),C(204,-29,197,-8,183,4),C(190,-17,184,-37,167,-39),C(145,-40,132,-21,128,-7),C(127,10,154,16,173,58),Q(122,75,67,59)],cloth);
  paint([M(110,28),C(111,8,125,-13,143,-27),M(162,31),C(149,20,135,15,129,9),M(155,-41),Q(178,-55,187,-40)],null,'#a9c9fa',2.4);
 }
 // Opaque front band shares its bottom contour with the forehead. No underside or oval opening.
 const band=gradient(113,32,113,68,stars?[[0,'#524570'],[1,'#29223f']]:[[0,'#718fb7'],[1,'#354d78']]);
 paint([M(77,37),C(96,43,144,41,162,36),L(173,54),C(146,61,102,62,68,54),L(77,37)],band);
 paint([M(77,39),C(99,46,137,46,162,38)],null,gold,1.6);
 if(stars){
  for(const [x,y,k] of [[108,8,7],[143,-31,4],[128,26,3],[117,-10,2],[154,19,2],[94,26,2]]){
   paint([M(x,y-k),Q(x+1,y-1,x+k,y),Q(x+1,y+1,x,y+k),Q(x-1,y+1,x-k,y),Q(x-1,y-1,x,y-k)],'#ffe19b',null);
  }
  paint([M(171,-43),Q(178,-29,176,-19)],null,gold,1);
  paint([M(176,-20),L(179,-14),L(186,-13),L(181,-8),L(182,-1),L(176,-4),L(170,-1),L(171,-8),L(166,-13),L(173,-14)],'#ffe09b', '#77533e',1);
 }else{
  g.save();g.translate(1,-10);
  paint([M(125,42),C(117,34,105,38,104,47),C(103,57,117,61,123,53),C(115,54,112,49,113,44),Q(117,41,125,42)],'#e7f2ff','#2e4b72',1.25);
  g.restore();
  paint([M(184,3),L(184,13)],null,'#adc9ef',1.3);
  paint([M(184,12),L(189,20),L(184,26),L(179,20)],'#b2daf9','#3a629e',1.35);
 }
 // The front brim has a top highlight and a thin edge, not a visible hollow.
 const brim=gradient(109,48,109,74,stars?[[0,'#514276'],[1,'#36305b']]:[[0,'#4f72a6'],[1,'#2d4d7d']]);
 paint([M(65,53),C(87,47,103,52,122,49),C(144,47,156,51,174,54),
  Q(stars?193:184,60,stars?195:184,64),C(178,72,149,65,123,65),
  C(98,65,77,72,stars?50:55,65),Q(stars?49:55,60,65,53)],brim);
 paint([M(stars?52:57,64),C(78,69,99,62,123,63),C(156,63,175,69,stars?193:183,64)],null,gold,1.7);
}


const frontPieces={
 city:{
  't1-hat':['knit','#e0b77f','#896341','#f9d69a','pom'],
  't3-hat':['field','#86925a','#45512c','#cbd28a','leaf'],
  't5-hat':['tinsel','#cdaeee','#8264a7','#f5e2ff','spark'],
  'g2-hat-ice':['knit','#759aca','#38577f','#b4d0ed','droop'],
  'g2-hat-storm':['felt','#a45265','#52243c','#f0ab98','ribbon'],
  'g2-hat-light':['knit','#f2d6ae','#9d6f47','#ffe8bb','ears'],
  'g2-hat-dark':['paper','#937991','#54415a','#d9ad91','patch']
 },
 dream:{
  't1-hat':['field','#8d685b','#4b2c32','#d7a580','web'],
  't7-hat':['academic','#4a9ca3','#1f4e65','#f6c864','tassel'],
  'g2-hat-ice':['knit','#668ad1','#254b8c','#e1edff','snow'],
  'g2-hat-storm':['cone','#eaa14b','#89494e','#ffe175','bolt'],
  'g2-hat-light':['mitre','#fff4bf','#b48550','#fff5cf','sun'],
  'g2-hat-dark':['witch','#a25790','#432441','#ffc5a0','bow']
 }
};
function fittedFrontPiece(g,[style,hi,lo,trim,detail]){
 const M=(...v)=>['moveTo',...v],L=(...v)=>['lineTo',...v],Q=(...v)=>['quadraticCurveTo',...v],C=(...v)=>['bezierCurveTo',...v];
 const edge='#3b2c42';
 const grad=(x,y,x2,y2,a,b)=>{const p=g.createLinearGradient(x,y,x2,y2);p.addColorStop(0,a);p.addColorStop(1,b);return p};
 const cloth=grad(88,5,155,69,hi,lo), brim=grad(108,45,130,71,hi,lo);
 const draw=(p,fill,stroke=edge,w=2.3)=>{
  g.beginPath();for(const [k,...v] of p)g[k](...v);
  if(fill){g.closePath();g.fillStyle=fill;g.fill()}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}
 };
 const oval=(x,y,rx,ry,col,stroke=edge)=>{
  g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=col;g.fill();
  if(stroke){g.strokeStyle=stroke;g.lineWidth=1.7;g.stroke();}
 };
 const sparkle=(x,y,k,col)=>draw([M(x,y-k),L(x+2,y-2),L(x+k,y),L(x+2,y+2),L(x,y+k),L(x-2,y+2),L(x-k,y),L(x-2,y-2)],col,null);
 g.lineCap='round';g.lineJoin='round';
 switch(style){
 case 'knit':{
  const slouch=['droop','snow'].includes(detail);
  if(detail==='ears'){oval(86,16,18,17,hi);oval(153,16,18,17,hi);}
  if(slouch)draw([M(66,59),C(65,40,72,15,99,7),C(140,-8,160,9,172,22),Q(185,40,180,53),Q(173,61,163,46),L(173,59),Q(119,71,66,59)],cloth);
  else draw([M(66,57),C(69,23,90,5,121,5),C(150,5,173,27,174,57),Q(121,69,66,57)],cloth);
  if(detail==='pom')oval(120,1,20,18,trim);
  if(detail==='snow')oval(180,37,12,13,trim);
  if(detail==='droop')oval(176,45,10,9,hi);
  for(let k=-36;k<=36;k+=12)draw([M(120+k*.48,16),Q(120+k*.94,25,120+k,52)],null,trim,1.55);
  draw([M(65,52),Q(120,48,175,52),L(177,68),Q(121,71,63,68),L(65,52)],detail==='snow'?trim:brim);
  for(let x=70;x<174;x+=7)draw([M(x,55),Q(x+1,57,x,65)],null,detail==='snow'?'#abc4e4':trim,1);
  if(detail==='ears')oval(119,60,9,6,'#cb9559');
  if(detail==='snow'){sparkle(114,28,7,'#dfeeff');sparkle(140,26,4,'#c7dbff')}
  return;
 }
 case 'field':
  draw([M(67,57),C(71,29,78,18,108,15),Q(142,10,159,25),Q(171,36,174,55),Q(118,65,67,57)],cloth);
  draw([M(74,45),Q(121,34,165,44)],null,trim,2);
  if(detail==='leaf')draw([M(108,37),Q(109,22,135,22),Q(133,37,108,37)],trim);
  if(detail==='web'){draw([M(94,26),L(111,38),L(134,23),M(104,32),Q(112,28,118,34),M(123,24),L(115,42)],null,trim,1.5);}
  break;
 case 'felt':
  draw([M(66,57),Q(78,29,89,12),C(101,3,131,4,150,13),L(173,57),Q(120,66,66,57)],cloth);
  draw([M(76,42),Q(120,35,164,43)],null,trim,4);
  break;
 case 'tinsel':
  draw([M(63,61),C(86,38,103,-3,118,-24),Q(124,-29,130,-10),Q(148,29,178,61),Q(125,72,63,61)],cloth);
  for(const [x,y] of [[116,-3],[105,25],[130,20],[151,44],[88,49],[119,47]])sparkle(x,y,4,trim);
  break;
 case 'paper':
  draw([M(62,62),Q(96,28,112,-16),L(127,-25),L(156,-15),Q(170,11,163,20),L(138,1),Q(138,28,177,61),Q(118,72,62,62)],cloth);
  draw([M(117,-5),L(116,19),L(106,35),M(139,2),L(147,4)],null,trim,1.2);
  sparkle(125,26,8,trim);break;
 case 'academic':
  draw([M(70,55),L(77,25),L(166,24),L(172,54),Q(117,70,70,55)],cloth);
  draw([M(49,16),L(112,-8),Q(118,-10,123,-7),L(192,16),L(121,38),L(49,16)],hi);
  draw([M(52,17),L(121,37),L(188,17),M(120,14),L(177,19),L(183,46)],null,trim,2);
  oval(120,14,4,3,trim);
  draw([M(183,42),L(190,58),Q(183,62,176,58),L(183,42)],trim);
  draw([M(72,54),Q(119,64,169,54)],null,trim,2);
  return;
 case 'cone':
  draw([M(61,61),Q(98,34,121,-30),Q(128,-21,140,5),Q(152,36,179,61),Q(120,72,61,61)],cloth);
  draw([M(95,35),L(120,23),L(113,41),L(141,30),L(125,51)],null,trim,3);
  draw([M(84,47),Q(118,42,159,47)],null,'#b26476',2.5);
  for(const k of [[101,36],[113,13],[131,12],[145,37],[156,49],[87,49]])sparkle(k[0],k[1],2.8,'#ffdca2');
  break;
 case 'mitre':
  draw([M(64,59),C(84,44,96,19,106,-2),Q(121,-42,135,-1),Q(149,28,176,58),Q(120,68,64,59)],cloth);
  draw([M(85,51),Q(110,23,119,-18),M(156,50),Q(132,26,123,-18)],null,'#eecc8c',2);
  oval(122,32,11,10,trim);
  for(let i=0;i<8;i++){const z=i*Math.PI/4;draw([M(122+Math.cos(z)*13,32+Math.sin(z)*12),L(122+Math.cos(z)*19,32+Math.sin(z)*18)],null,'#ce9b57',1.9)}
  break;
 case 'witch':
  draw([M(63,59),C(98,29,98,-15,113,-31),C(123,-44,145,-41,154,-31),Q(147,-27,135,-24),C(126,-12,146,24,176,60),Q(123,72,63,59)],cloth);
  draw([M(77,47),Q(119,35,158,44)],null,'#e697a8',4);
  // Keep the bow on the exterior side above the brim, never across the face.
  draw([M(153,41),C(137,25,146,22,159,31),C(171,18,185,24,171,40),Q(162,45,153,41)],hi);
  oval(161,37,5,4,trim);
  draw([M(102,12),C(112,-5,115,-18,127,-29),M(117,18),L(113,28),M(129,13),L(133,18)],null,'#d894bc',1.5);
  sparkle(110,11,5,'#fbc9e6');break;
 }
 const span=style==='felt'?198:style==='field'?184:192;
 draw([M(65,54),C(89,49,101,50,122,49),Q(152,49,174,54),Q(span-4,57,span,63),
  C(173,71,150,66,122,66),C(93,66,70,71,240-span,64),Q(240-(span-4),57,65,54)],brim);
 draw([M(243-span,63),C(80,69,104,63,122,64),C(151,64,176,68,span-3,63)],null,trim,1.6);
}

function placeHat(g,p,d,opts){
 // Enlarge relative to the head; anchoring open hats at the brim keeps both eyes clear.
 const goggles=opts.city&&opts.id==='t7-hat', rigid=d.closed||(opts.city&&opts.id==='t6-hat');
 const hood=d.open&&!d.closed, crown=!opts.city&&!!crownKind[opts.id];
 const sx=goggles?1:d.shape==='bucket'?(opts.id==='g2-hat-steel'?1.21:1.18):rigid?1.12:hood?1.035:crown?1.065:1.085;
 const sy=goggles||crown||hood?1:rigid?1.065:1.06, pivotY=rigid?87:69;
 g.translate(120,pivotY);g.scale(sx,sy);g.translate(-120,-pivotY);
 const frontPiece=frontPieces[opts.city?"city":"dream"][opts.id];
 if(frontPiece){fittedFrontPiece(g,frontPiece);return;}
 if(!opts.city&&fittedMageHats.has(opts.id)){fittedMageHat(g,opts.id);return;}
 const front=!opts.city&&crownKind[opts.id];
 if(front){frontCrown(g,front);return;}
 const spec=headFits[opts.city?'city':'dream'][opts.id];
 if(!spec){fitBottom(g,p,48,80,144,112);return;}
 if(opts.id==='g2-hat-fire')lining(g,opts.city);
 const [w,maxH,ax,ay,seat]=spec;
 const k=Math.min(w/p.w,maxH/p.h),wide=p.w*k,high=p.h*k;
 g.drawImage(p.elem,p.x,p.y,p.w,p.h,120-ax*wide,seat-ay*high,wide,high);
}
const cloakMeasures={ 'mist-cape':[139,98],'t1-cloak':[129,92],'t2-cloak':[141,106],
 't3-cloak':[142,112],'t4-cloak':[157,124],'t5-cloak':[136,101],
 't6-cloak':[145,113],'t7-cloak':[139,108],'g2-cloak-steel':[143,101],
 'g2-cloak-fire':[148,121],'g2-cloak-ice':[159,126],'g2-cloak-storm':[146,115],
 'g2-cloak-light':[151,124],'g2-cloak-dark':[156,131] };
function placeCloak(g,p,opts){
 const [w,len]=cloakMeasures[opts.id]||[136,105], y=132, ground=235;
 const height=len*(opts.city ? .94 : 1), fold=height>ground-y;
 const x=120-w/2;
 if(!fold){g.drawImage(p.elem,p.x,p.y,p.w,p.h,x,y,w,height);return;}
 // Lay the excess behind the heels in perspective instead of dangling below the ground.
 const main=ground-y-8, top=Math.round(p.h*main/height), rest=p.h-top, tail=Math.min(26,(height-main)*.7);
 g.drawImage(p.elem,p.x,p.y,p.w,top,x,y,w,main);
 const drag=tail+Math.min(3,Math.abs(opts.pace||0)*10);
 g.transform(1,0,-drag/8,1,drag*(ground-8)/8,0);
 g.drawImage(p.elem,p.x,p.y+top,p.w,rest,x,ground-8,w,8);
}

// Short coats end above the knees. Only deliberate robes and armor skirts reach the boots.
const cityBodyCut={
 'dream-shirt':[49,121,142,94],'pillow-armor':[50,121,140,96],'t1-body':[55,120,130,96],
 't2-body':[55,121,130,94],'t3-body':[54,122,132,104],'t4-body':[53,122,134,100],
 't5-body':[56,120,128,99],'t6-body':[50,119,140,98],'t7-body':[50,121,140,93],
 'g2-body-steel':[50,120,140,94],'g2-body-fire':[49,120,142,96],
 'g2-body-ice':[52,120,136,90],'g2-body-storm':[51,119,138,98],
 'g2-body-light':[52,120,136,101],'g2-body-dark':[51,120,138,103]
};
const fittedDreamBodies={'dream-shirt':[51,122,138,103],'t7-body':[50,122,140,105],'t1-body':[58,118,124,112],'t6-body':[50,117,140,110],
 'g2-body-ice':[52,118,136,113],'g2-body-dark':[48,118,144,115]};
const tailoredShoulders=new Set(['dream-shirt','t2-body','t7-body','g2-body-steel','g2-body-fire',
 'g2-body-ice','g2-body-storm','g2-body-light','g2-body-dark']);
function placeBody(g,p,d,opts){
 const box=d.box||(opts.city?cityBodyCut[opts.id]:fittedDreamBodies[opts.id])||bodyBoxes[d.shape]||[56,119,128,92];
 if(!(d.unique&&(opts.city?tailoredShoulders.has(opts.id):(opts.id==='t7-body'||opts.id==='dream-shirt'||opts.id==='g2-body-steel')))){fit(g,p,...box);return;}
 const [x,y,w,h]=box,k=Math.min(w/p.w,h/p.h),sw=p.w*k,sh=p.h*k;
 const left=x+(w-sw)/2,top=y+(h-sh)/2;
 // Separate the shoulder plates from this steel cuirass; the sleeve sprite has both the plate and the arm.
 if(!opts.city&&opts.id==='g2-body-steel'){
  const u=(n)=>left+sw*n,v=(n)=>top+sh*n;
  g.beginPath();g.moveTo(u(.24),v(0));g.lineTo(u(.76),v(0));g.lineTo(u(.72),v(.12));
  g.lineTo(u(.72),v(.39));g.lineTo(u(.85),v(.56));g.lineTo(u(1),v(.85));g.lineTo(u(1),v(1));
  g.lineTo(u(0),v(1));g.lineTo(u(0),v(.85));g.lineTo(u(.15),v(.56));g.lineTo(u(.28),v(.39));g.lineTo(u(.28),v(.12));g.closePath();g.clip();
  fit(g,p,...box);return;
 }
 // Open the armholes in screen space: behind this cut are the animated sleeve layers.
 g.beginPath();g.moveTo(left,top);g.lineTo(left+sw,top);
 g.lineTo(left+sw*.91,top+sh*.20);g.quadraticCurveTo(left+sw*.80,top+sh*.31,left+sw*.83,top+sh*.58);
 g.lineTo(left+sw,top+sh*.83);g.lineTo(left+sw,top+sh);g.lineTo(left,top+sh);
 g.lineTo(left,top+sh*.83);g.lineTo(left+sw*.17,top+sh*.58);
 g.quadraticCurveTo(left+sw*.20,top+sh*.31,left+sw*.09,top+sh*.20);g.closePath();g.clip();
 fit(g,p,...box);
}
function draw(ctx,opts){
 const d=resolve(opts.id,opts),p=sprite(d);
 if(!p)return false;
 const stage=opts.stage||d.slot,swing=opts.swing||0;
 ctx.save();
 try{
  if(stage==="back")placeCloak(ctx,p,opts);
  else if(stage==="body")placeBody(ctx,p,d,opts);
  else if(stage==="hat")placeHat(ctx,p,d,opts);
  else if(stage==="hood"||stage==="bodyHood")fit(ctx,p,...(d.box||[31,0,178,159]));
  else if(stage==="sleeve"){
   const side=opts.side<0?-1:1,h=d.short?27:46;
   ctx.translate(opts.pivot.x,opts.pivot.y);ctx.rotate(opts.pivot.angle);ctx.scale(side,1);
   ctx.rotate(-.37);
   if(d.short||d.bare){ctx.beginPath();ctx.moveTo(0,d.bare?2:16);ctx.lineTo(0,44);ctx.lineCap="round";ctx.lineWidth=17;ctx.strokeStyle="#342839";ctx.stroke();ctx.lineWidth=13;ctx.strokeStyle=opts.skin||"#c99870";ctx.stroke();}
   if(d.bare)return true;
   const w=!opts.city&&opts.id==='g2-body-steel'?36:Math.min(d.short?27:32, Math.max(18,h*p.w/p.h));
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
    ctx.rotate(grip.angle+(swing?1.12*Math.sin(swing*Math.PI)*(.75+swing*.25):-.05)+steer+(d.rotation||0));
    const box=d.box||[0,0,opts.city?66:84,opts.city?77:101],f=Math.min(box[2]/p.w,box[3]/p.h);
    const w=p.w*f,h=p.h*f;
    ctx.drawImage(p.elem,p.x,p.y,p.w,p.h,box[0]-w*gx,box[1]-h*gy,w,h);
   }else{ctx.translate(166,184);ctx.rotate(d.rotation||0);fit(ctx,p,...(d.box||[-23,opts.city?-73:-91,78,opts.city?84:106]));}
  }else if(stage==="icon"){
   const crown=!opts.city&&crownKind[opts.id];
   if(crown){const w=opts.w||28,h=opts.h||28,k=Math.min(w/120,h/61);ctx.translate((opts.x||0)+(w-120*k)/2-60*k,(opts.y||0)+(h-61*k)/2-13*k);ctx.scale(k,k);frontCrown(ctx,crown);}
   else if(!opts.city&&fittedMageHats.has(opts.id)){const w=opts.w||28,h=opts.h||28,k=Math.min(w/157,h/131);ctx.translate((opts.x||0)+(w-157*k)/2-43*k,(opts.y||0)+(h-131*k)/2+57*k);ctx.scale(k,k);fittedMageHat(ctx,opts.id);}
   else if(frontPieces[opts.city?"city":"dream"][opts.id]){const w=opts.w||28,h=opts.h||28,k=Math.min(w/160,h/118);ctx.translate((opts.x||0)+(w-160*k)/2-40*k,(opts.y||0)+(h-118*k)/2+43*k);ctx.scale(k,k);fittedFrontPiece(ctx,frontPieces[opts.city?"city":"dream"][opts.id]);}
   else fit(ctx,p,opts.x||0,opts.y||0,opts.w||28,opts.h||28);
  }else return false;
  return true;
 }finally{ctx.restore();}
}
root.NightmareGearArt={resolve,compose,displayName,warm,ready,draw};
})(typeof window!=="undefined"?window:globalThis);
