/* Winter city art. Layout owns physical footprints; sprites never affect collision. */
(()=>{
const assets=new Map(), homeNames={izba:0,dacha:1,stucco:2,brick:3,sage:4,victorian:5,bakery:6,stone:7,lodge:8};
const propNames={spruce:0,fir:1,pine:2,'small-pine':3,'ded-moroz':4,santa:5,reindeer:6,gnomes:7,lamppost:8,lamp:8,bench:9,arch:10,gingerbread:11,presents:12,snowman:13,candy:14,stall:15};
const propSize=[[103,154],[100,150],[87,116],[53,71],[37,57],[37,55],[61,56],[60,42],[29,76],[69,30],[104,78],[58,46],[54,37],[39,51],[24,55],[96,83]];
const furnitureSizes=[[78,65],[78,65],[67,50],[36,60],[59,51],[84,43],[42,45],[59,43],[45,63],[34,31],[49,42],[72,24]];
const furnitureNames={fireplace:0,stockings:1,sofa:2,tree:3,samovar:4,rug:5,horse:6,table:7,cabinet:8,presents:9,window:10,garland:11};
function rawSeed(x,y){
 let z=Math.imul(x|0,1597334677)^Math.imul(y|0,3812015801);
 z=Math.imul(z^(z>>>16),0x45d9f3b);z=Math.imul(z^(z>>>16),0x45d9f3b);
 return ((z^(z>>>16))>>>0)/4294967295;
}
const rect=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
const ellipse=(g,x,y,a,b,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,0,0,Math.PI*2);g.fill()};
function img(kind,index){
 const key=kind+'-'+index, desc=globalThis.NightmareHolidayAssets?.sprites?.[key];
 if(!assets.has(key)){const p=new Image();p.decoding='async';p.src=(typeof desc==='string'?desc:desc?.src)||'./holiday-town/'+key+'.webp';assets.set(key,p);}
 const v=assets.get(key);return v.complete&&v.naturalWidth?v:null;
}
function sprite(g,kind,index,x,y,w,h,fit=true){
 const i=img(kind,index);if(!i)return false;
 if(fit){const q=Math.min(w/i.naturalWidth,h/i.naturalHeight);w=i.naturalWidth*q;h=i.naturalHeight*q;}
 g.drawImage(i,x-w/2,y-h,w,h);return true;
}
function homeAt(layout,x,y){return layout?.homes?.find(o=>x>o.x+6&&y>o.y+6&&x<o.x+o.w-6&&y<o.y+o.h-6)??null;}
const visible=(cam,x,y,w=0,h=0,pad=80)=>x+w>=cam.x-pad&&x<=cam.x+cam.span+pad&&y+h>=cam.y-pad&&y<=cam.y+cam.high+pad;
function street(g,road){
 const p=road.points;if(!p?.length)return;
 g.beginPath();g.moveTo(...p[0]);for(let i=1;i<p.length;i++)g.lineTo(...p[i]);
}
function ground(g,c,layout){
 rect(g,c.x-2,c.y-2,c.span+4,c.high+4,'#d6e4ec');
 for(let x=Math.floor(c.x/44)*44;x<c.x+c.span+44;x+=44)for(let y=Math.floor(c.y/42)*42;y<c.y+c.high+42;y+=42){
  const n=rawSeed(x,y),m=rawSeed(y,x+17);ellipse(g,x+n*40,y+m*38,8+n*17,2+m*5,n>.5?'#e6eef3':'#cddde6');
 }
 g.lineCap='round';g.lineJoin='round';
 for(const [plus,color] of [[27,'#f0f2ed'],[16,'#c9ccd0'],[8,'#f6e9de'],[0,'#8f9ea9'],[-8,'#a9b6bd']]){
  for(const r of layout.roads||[]){
   if((r.points||[]).length<2)continue;
   street(g,r);g.strokeStyle=color;g.lineWidth=Math.max(5,(r.width??32)+plus);g.stroke();
  }
 }
 for(const r of layout.roads||[]){
  if((r.points||[]).length<2||(r.width||0)<48)continue;
  street(g,r);g.strokeStyle='#d5d9d7';g.lineWidth=2;g.setLineDash([8,12]);g.stroke();
 }
 g.setLineDash([]);
 const p=layout.plaza;
 if(p&&p.w>0&&p.h>0&&visible(c,p.x,p.y,p.w,p.h)){
  rect(g,p.x-7,p.y-7,p.w+14,p.h+14,'#ecf0f0');
  rect(g,p.x-2,p.y-2,p.w+4,p.h+4,'#b7a9a7');
  rect(g,p.x,p.y,p.w,p.h,'#cbbdba');
  g.save();g.beginPath();g.rect(p.x,p.y,p.w,p.h);g.clip();
  for(let y=p.y+5;y<p.y+p.h;y+=13)for(let x=p.x+((y-p.y)%2)*10;x<p.x+p.w;x+=22){
   rect(g,x+1,y+1,20,10,rawSeed(x,y)>.35?'#d6c9c3':'#ded0c9');
  }
  g.restore();
 }
}
function homeId(o){
 if(Number.isInteger(o.sprite))return o.sprite;
 if(Number.isInteger(o.style))return o.style;
 if(o.style==='terem')return rawSeed(o.x,o.y)>.5?1:2;
 if(o.style==='izba')return rawSeed(o.x,o.y)>.74?8:0;
 if(o.style==='colonial')return rawSeed(o.x,o.y)>.6?5:3;
 if(o.style==='gable')return rawSeed(o.x,o.y)>.6?7:4;
 if(o.style==='bungalow')return rawSeed(o.x,o.y)>.50?6:7;
 if(homeNames[o.style]!==undefined)return homeNames[o.style];
 const american=/us|american/i.test(o.district||'');const pick=Math.floor(rawSeed(o.x,o.y)*3);
 return (american?3:0)+pick;
}
function house(g,o){
 const index=homeId(o),x=o.x+o.w/2,y=o.y+o.h,w=o.w*1.08,h=o.h*1.25;
 ellipse(g,x+5,y-3,w*.55,Math.max(8,o.h*.18),'#65758a39');
 if(!sprite(g,'house',index,x,y,w,h,false)){
  // Transparent silhouette guarantees the player can still tell the lot is occupied while the facade decodes.
  rect(g,o.x,o.y,o.w,o.h,'#9aabba63');
  g.strokeStyle='#eef3f3';g.lineWidth=2;g.strokeRect(o.x,o.y,o.w,o.h);
 }
 // Mark the real passage when it does not line up with the painted front door.
 for(const d of o.doors||[]){
  const side=d.side,D=side==='east'?0:side==='west'?Math.PI:side==='north'?-Math.PI/2:Math.PI/2;
  const x=d.x+d.w/2,y=d.y+d.h/2;
  g.save();g.translate(x,y);g.rotate(D);
  ellipse(g,8,0,12,17,'#ffc68249');rect(g,2,-11,11,22,'#826a5d');rect(g,12,-9,4,18,'#f2d8a4');
  g.restore();
 }
}
function furnishing(g,f){
 const id=Number.isInteger(f.sprite)?f.sprite: Number.isInteger(f.kind)?f.kind:furnitureNames[f.kind];
 if(id==null)return;const [w,h]=furnitureSizes[id]||[42,42];
 sprite(g,'interior',id,f.x,f.y,f.w||w*(f.scale||1),f.h||h*(f.scale||1));
}
function inside(g,o,layout){
 const {x,y,w,h}=o;
 g.save();g.beginPath();g.rect(x,y,w,h);g.clip();
 rect(g,x,y,w,h,'#6b4d46');rect(g,x+4,y+6,w-8,h-11,'#be906e');
 for(let iy=y+11;iy<y+h-4;iy+=10){rect(g,x+5,iy,w-10,1,'#855c5090');for(let ix=x+25+((iy/10|0)%2)*12;ix<x+w-5;ix+=43)rect(g,ix,iy,1,9,'#93685c68');}
 rect(g,x+5,y+5,w-10,15,'#82686a');
 const light=g.createRadialGradient(x+w*.5,y+h*.27,0,x+w*.5,y+h*.27,Math.max(w,h)*.8);
 light.addColorStop(0,'#ffd69a7f');light.addColorStop(1,'#ffd69a00');rect(g,x,y,w,h,light);
 const provided=o.furniture||o.interior?.props||(layout.furniture||[]).filter(i=>i.homeId===o.id);
 const american=/us|american/.test(o.district)||[3,4,5].includes(homeId(o));
 const d=(ox,oy,k,m=.82)=>({kind:k,x:x+w*ox,y:y+h*oy,scale:m});
 const extra=[d(.48,.76,5,.72),d(.24,.45,american?1:0,.70),d(.50,.27,10,.71),d(.56,.18,11,.72),d(.78,.84,3,.73),d(.18,.86,9,.67)];
 if(w>=135)extra.push(d(.78,.48,rawSeed(x,y)>.5?6:8,.60));
 const defaults=provided.length?provided.map(i=>({...i,kind:i.kind==='table'&&!american?'samovar':i.kind,x:i.x+i.w/2,y:i.y+i.h,w:i.w*1.8,h:i.h*2.1})): [d(.69,.49,2,.73),d(.45,.76,american?7:4,.71)];
 for(const f of [...extra,...defaults].sort((a,b)=>(a.kind===5?-10000:a.y)-(b.kind===5?-10000:b.y)))furnishing(g,f);
 g.restore();
 const shell=o.shell||[], walls=[...shell,...(o.partition||[])];
 for(const [wx,wy,ww,wh] of walls){
  rect(g,wx,wy,ww,wh,'#715661');rect(g,wx+1,wy+1,Math.max(1,ww-2),Math.max(1,Math.min(2,wh-2)),'#ba8e7a');
 }
 for(const door of o.doors||[]){rect(g,door.x,door.y,door.w,door.h,'#d2b39b');}

}
function prop(g,p,now){
 const variant={'tree-plaza':1,gift:12,'festive-bench':9,sign:14,pine:rawSeed(p.x,p.y)>.52?2:3};
 const idx=Number.isInteger(p.sprite)?p.sprite: Number.isInteger(p.kind)?p.kind:variant[p.kind]??propNames[p.kind];
 if(idx==null)return;
 let [w,h]=propSize[idx]||[56,56];w=p.artW||w;h=p.artH||h;
 const y=p.y+(p.anchorY||0),x=p.x+(p.anchorX||0);
 ellipse(g,x+4,y-2,Math.min(w*.46,45),Math.min(w*.15,12),'#6c809541');
 if(!sprite(g,'prop',idx,x,y,w,h))return;
 if(idx===0||idx===1||idx===8){
  const a=idx===8?.27:.13,n=idx===8?1:6,base=idx===8?.76:.50;
  for(let i=0;i<n;i++){
   const q=.48+.42*Math.sin(now*2.4+i*1.8+p.x*.2),u=n===1?0:(rawSeed(x+i*61,y+i)-.5)*w*.69;
   const sy=y-h*(base+(n===1?0:(rawSeed(y+i,x+i)-.5)*.53));
   ellipse(g,x+u,sy,n===1?14:3.2,n===1?14:3.2,'rgba(255,222,133,'+q*a+')');
  }
 }
}
function label(g,x,y,s){
 g.save();g.font='600 15px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';
 const w=g.measureText(s).width+25;g.fillStyle='#536475d4';g.beginPath();g.roundRect(x-w/2,y-13,w,26,12);g.fill();
 g.fillStyle='#fff4de';g.fillText(s,x,y);g.restore();
}
function paint(g,{cam,now=0,player,layout=globalThis.NightmareTownLayout}){
 if(!layout||!cam)return false;
 g.save();ground(g,cam,layout);
 const i=player?homeAt(layout,player.x,player.y):null;
 const scene=[];
 const square=layout.plaza;
 const extras=layout.festivalProps|| (square&&square.w&&square.h?[
  {sprite:4,x:square.x-7,y:square.y+30},{sprite:5,x:square.x+square.w+12,y:square.y+28},
  {sprite:6,x:square.x+square.w+34,y:square.y+88},{sprite:7,x:square.x-9,y:square.y+103},
  {sprite:15,x:square.x-44,y:square.y+square.h-12},{sprite:11,x:square.x+square.w+24,y:square.y+square.h-12},
  {sprite:0,x:square.x-115,y:square.y+40}
 ]:[]);
 for(const o of layout.homes||[])if(visible(cam,o.x,o.y,o.w,o.h))scene.push([o.y+o.h,()=>o===i?inside(g,o,layout):house(g,o)]);
 for(const p of [...(layout.props||[]),...extras])if(!p.homeId&&visible(cam,p.x,p.y,0,0,172))scene.push([p.y,()=>prop(g,p,now)]);
 scene.sort((a,b)=>a[0]-b[0]);for(const [,fn] of scene)fn();
 const plazas=layout.plaza?[...(layout.districts||[]),layout.plaza]:layout.districts||[];
 for(const p of plazas){
  const x=p.labelX??p.x+(p.w??0)/2,y=p.labelY??p.y+(p===layout.plaza?(p.h??0)-13:(p.h??0)/2);
  if((p.name||p.label)&&visible(cam,x,y,0,0,0)&&(!i||p===layout.plaza))label(g,x,y,p.name||p.label);
 }
 g.restore();return true;
}
globalThis.NightmareHolidayTown={paint,homeAt};
})();
