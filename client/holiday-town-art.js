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
function approach(o,p){
 return (o.doors||[]).some(d=>{
  const vertical=d.side==='east'||d.side==='west',x=d.x+d.w/2,y=d.y+d.h/2;
  return Math.abs(p.x-x)<(vertical?14:d.w*.45)&&Math.abs(p.y-y)<(vertical?d.h*.45:14);
 });
}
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
function walkLoop(g,r){
 if(!r.loop?.length)return;
 const get=q=>Array.isArray(q)?q:[q.x,q.y];
 g.beginPath();g.moveTo(...get(r.loop[0]));for(const q of r.loop.slice(1))g.lineTo(...get(q));g.closePath();
 for(const [w,c] of [[31,'#edf2f4'],[24,'#d7d0ca'],[20,'#ece2d7']]){g.lineWidth=w;g.strokeStyle=c;g.stroke();}
}
function terrain(g,c,l,now){
 const wet=l.river,r=l.rink;
 if(wet){
  for(const z of wet.water||[]){
   const [x,y,w,h]=Array.isArray(z)?z:[z.x,z.y,z.w,z.h];if(!visible(c,x,y,w,h,12))continue;
   const a=g.createLinearGradient(x,y,x+w,y+h);
   a.addColorStop(0,'#3e7189');a.addColorStop(.55,'#73a9ba');a.addColorStop(1,'#4b7f98');
   rect(g,x,y,w,h,a);
   g.save();g.beginPath();g.rect(x,y,w,h);g.clip();
   for(let u=Math.floor(x/18)*18;u<x+w;u+=18)for(let q=Math.floor(y/22)*22;q<y+h;q+=22){
    if(!visible(c,u,q,20,20,0))continue;
    const n=rawSeed(u,q),m=now*1.5+n*9;
    ellipse(g,u+5*Math.sin(m),q+n*8,4+n*5,1.1,'rgba(197,235,241,'+(0.10+0.11*n)+')');
   }
   g.restore();
  }
  for(const b of wet.banks||[]){
   if(!visible(c,b.x,b.y,b.w,b.h,14))continue;
   const {x,y,w,h}=b;
   rect(g,x,y,w,h,'#776d73');rect(g,x+1,y+1,Math.max(2,w-2),Math.max(2,h-3),'#9c96a0');
   if(w>h){rect(g,x,y,w,3,'#e6ebef');rect(g,x,y+4,w,2,'#604f5b');for(let u=4;u<w;u+=19)rect(g,x+u,y-3,3,h*.7,'#596677');}
   else{rect(g,x,y,3,h,'#e6ebef');rect(g,x+4,y,2,h,'#604f5b');for(let u=5;u<h;u+=19)rect(g,x-3,y+u,w*.7,3,'#596677');}
  }
  for(const b of wet.bridges||[]){
   if(!visible(c,b.x,b.y,b.w,b.h,18))continue;
   const {x,y,w,h}=b,ns=b.axis==='ns';
   rect(g,x-2,y-2,w+4,h+4,'#6f5e5b');rect(g,x,y,w,h,'#ac8f7e');
   for(let d=3;d<(ns?h:w);d+=7){if(ns)rect(g,x,y+d,w,1,'#756761');else rect(g,x+d,y,1,h,'#756761');}
   for(const side of [0,1]){
    if(ns){const X=x+side*(w-3);rect(g,X,y,3,h,'#f0e8dc');for(let d=4;d<h;d+=14)rect(g,X-1,y+d,5,3,'#784f49');}
    else{const Y=y+side*(h-3);rect(g,x,Y,w,3,'#f0e8dc');for(let d=4;d<w;d+=14)rect(g,x+d,Y-1,3,5,'#784f49');}
   }
  }
 }
 if(r&&visible(c,r.x,r.y,r.w,r.h,74)){
  walkLoop(g,r);
  const w=r.w/2,h=r.h/2,x=r.x+w,y=r.y+h;
  ellipse(g,x,y,w+6,h+6,'#c0d4df');ellipse(g,x,y,w+3,h+3,'#eaf1f4');
  const color=g.createLinearGradient(x-w,y-h,x+w,y+h);
  color.addColorStop(0,'#a7d1e0');color.addColorStop(.55,'#dceff3');color.addColorStop(1,'#a2c8dc');
  ellipse(g,x,y,w,h,color);
  g.save();g.beginPath();g.ellipse(x,y,w-1,h-1,0,0,Math.PI*2);g.clip();
  // Fine skating trails and irregular fragile ice lines are decorative only.
  g.lineWidth=1.3;g.strokeStyle='#fffdfa96';
  for(let i=0;i<11;i++){
   const k=rawSeed(i*51,y),j=rawSeed(x,i*23);
   g.beginPath();g.ellipse(x+(k-.5)*w,y+(j-.5)*h,15+k*w*.45,4+j*h*.45,(k-.5)*1.6,Math.PI*j,Math.PI*(.55+k+j));g.stroke();
  }
  g.restore();
 }
 for(const y of l.yards||[]){
  if(!visible(c,y.x,y.y,y.w,y.h,8))continue;
  rect(g,y.x+1,y.y+1,y.w-2,y.h-2,'#b9d0d52f');
  for(const d of y.gates||[]){
   const cx=d.x+d.w/2, cy=d.y+d.h/2;
   ellipse(g,cx,cy,Math.max(4,d.w*.49),Math.max(4,d.h*.49),'#eee7d99c');
  }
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
// These are the centers of the painted doors, measured on the actual tight-cropped house images.
const doorInk=[.50,.50,.50,.51,.51,.26,.74,.50,.50];
function remappedFacade(g,i,x,y,w,h,ink,desired){
 const u=i.naturalWidth,v=i.naturalHeight;
 if(Math.abs(ink-desired)<.018){g.drawImage(i,x,y,w,h);return}
 const left=Math.max(.045,ink-.13),right=Math.min(.955,ink+.13);
 const l=Math.max(.04,desired-.13),r=Math.min(.96,desired+.13);
 const source=[0,left,right,1], dest=[0,l,r,1];
 for(let k=0;k<3;k++)g.drawImage(i,u*source[k],0,u*(source[k+1]-source[k]),v,x+w*dest[k],y,w*(dest[k+1]-dest[k])+.2,h);
}
function doorFrame(g,d,o,outside){
 const side=d.side||'south',vert=side==='east'||side==='west';
 const x=d.x+d.w/2,y=d.y+d.h/2,span=vert?d.h:d.w;
 const a=side==='north'?Math.PI:side==='east'?-Math.PI/2:side==='west'?Math.PI/2:0;
 g.save();g.translate(x,y);g.rotate(a);
 // Roofless interiors get an uninterrupted floor opening and small snow-tipped jambs.
 if(!outside){
  g.fillStyle='#d0ac85';g.fillRect(-span*.49,-4,span*.98,9);
  g.fillStyle='#e8ded1';g.fillRect(-span*.46,4,span*.92,2);
  g.fillStyle='#785c58';g.fillRect(-span*.5,-5,3,12);g.fillRect(span*.5-3,-5,3,12);
  g.restore();return;
 }
 const index=homeId(o), art=img('house',index), wood=[0,1,4,8].includes(index);
 const depth=side==='south'?Math.max(55,o.h*.42):side==='north'?15:18;
 const half=span*.49,border=side==='south'?4:2,rock=wood?'#8a624b':'#b5a08a';
 // Recover a sliver of original trim/cladding on each jamb so snow and material match the facade.
 g.fillStyle='#8f8076';g.beginPath();g.moveTo(-half-2,2);g.lineTo(half+2,2);g.lineTo(half+5,6);g.lineTo(-half-5,6);g.fill();
 rect(g,-half-3,5,2*half+6,2,'#e3e6e8');
 g.fillStyle=rock;g.beginPath();g.moveTo(-half-1,1);g.lineTo(-half-1,-depth+9);
 g.quadraticCurveTo(-half,-depth-3,0,-depth-3);g.quadraticCurveTo(half,-depth-3,half+1,-depth+9);
 g.lineTo(half+1,1);g.closePath();g.fill();
 if(art && side==='south'){
  const iw=art.naturalWidth,ih=art.naturalHeight;
  g.save();g.globalAlpha=.48;
  const dx=doorInk[index], sample=Math.max(.03,dx-.18);
  g.drawImage(art,iw*sample,ih*.70,iw*.016,ih*.22,-half-1,-depth+9,border,depth-8);
  g.drawImage(art,iw*sample,ih*.70,iw*.016,ih*.22,half-border+1,-depth+9,border,depth-8);
  g.restore();
 }
 const light=g.createLinearGradient(0,-depth,0,6);
 light.addColorStop(0,'#322a2f');light.addColorStop(.65,'#57403c');light.addColorStop(1,'#edb985');
 const gap=half-border;
 g.fillStyle=light;g.beginPath();g.moveTo(-gap,1);g.lineTo(-gap,-depth+10);g.quadraticCurveTo(-gap,-depth+1,0,-depth+1);g.quadraticCurveTo(gap,-depth+1,gap,-depth+10);g.lineTo(gap,1);g.closePath();g.fill();
 for(let y=-8;y<0;y+=4)rect(g,-gap+1,y,2*gap-2,1,'#563b3638');
 if(side==='south'){
  const grad=g.createLinearGradient(-half-3,0,-half+6,0);grad.addColorStop(0,wood?'#a27955':'#86684f');grad.addColorStop(1,'#533c39');
  g.fillStyle=grad;g.beginPath();g.moveTo(-gap,1);g.lineTo(-gap,-depth+9);g.lineTo(-half-5,-depth+13);g.lineTo(-half-5,4);g.closePath();g.fill();
  rect(g,-half-4,-depth*.38,2,2,'#d9b47b');
 }

 g.restore();
}
const windowInk=[
 [.26,.68,.16,.235],[.25,.68,.16,.23],[.23,.69,.15,.235],
 [.23,.70,.15,.23],[.236,.65,.16,.22],[.77,.70,.148,.21],
 [.31,.73,.22,.22],[.244,.72,.15,.23],[.256,.68,.15,.225]
];
function hidePaintedDoor(g,i,index,o,left,top,w,h){
 const c=left+w*doorInk[index],b=o.y+o.h, iw=i.naturalWidth,ih=i.naturalHeight;
 const width=Math.max(27,w*.175),height=h*.31;
 const [u,v,uw,vh]=windowInk[index];
 // Re-purpose a real lit window and its own molding from this exact house,
 // not another walkable entrance and not a flat simulated window.
 g.drawImage(i,iw*(u-uw/2),ih*v,iw*uw,ih*vh,c-width/2,b-height,width,height-7);
 rect(g,c-width*.53,b-9,width*1.06,2,'#c5b5a7');
 rect(g,c-width*.56,b-9,width*1.12,2,'#e7edf0');
}
const roofCache=new WeakMap();
function facadeLayer(o){
 const index=homeId(o),doors=o.doors||[],south=doors.find(d=>d.side==='south'),source=img('house',index);
 const w=o.w*1.017,h=o.h*1.24,x=o.x+o.w/2-w/2,y=o.y+o.h-h;
 if(!source)return {x,y,w,h,index,doors,south,asset:null};
 const u=south?Math.max(.16,Math.min(.84,(south.x+south.w/2-x)/w)):doorInk[index];
 let asset=source;
 if(Math.abs(doorInk[index]-u)>=.018&&globalThis.document?.createElement){
  asset=roofCache.get(o);
  if(!asset){
   asset=document.createElement('canvas');asset.width=source.naturalWidth;asset.height=source.naturalHeight;
   const q=asset.getContext('2d');
   if(q){remappedFacade(q,source,0,0,asset.width,asset.height,doorInk[index],u);roofCache.set(o,asset)}
   else asset=source;
  }
 }
 const clip={x,y,w,h:Math.max(0,o.y-y)};
 return {x,y,w,h,index,doors,south,asset,source,clip};
}
function roofPart(g,f){
 if(!f.asset||!f.clip?.h)return;
 g.save();g.beginPath();g.rect(f.clip.x,f.clip.y,f.clip.w,f.clip.h);g.clip();
 g.drawImage(f.asset,f.x,f.y,f.w,f.h);g.restore();
}
function house(g,o,sortedRoof=false){
 const f=facadeLayer(o),{x,y,w,h,index,doors,south,asset,source}=f,base=o.y+o.h;
 ellipse(g,x+w*.5+5,base-3,w*.55,Math.max(8,o.h*.11),'#65758a39');
 if(asset){
  if(sortedRoof){g.save();g.beginPath();g.rect(x,o.y,w,base-o.y);g.clip();}
  g.drawImage(asset,x,y,w,h);
  if(sortedRoof)g.restore();
  if(!south)hidePaintedDoor(g,source,index,o,x,y,w,h);
 }else{
  rect(g,o.x,o.y,o.w,o.h,'#9aabba63');
  g.strokeStyle='#eef3f3';g.lineWidth=2;g.strokeRect(o.x,o.y,o.w,o.h);
 }
 for(const d of doors)doorFrame(g,d,o,true);
}
function barrier(g,o){
 const {x,y,w,h}=o,vertical=h>w, L=vertical?h:w;
 g.save();g.translate(x,y);if(vertical){g.translate(w,0);g.rotate(Math.PI/2);}
 const q=vertical?w:h, yard=o.kind==='yard-fence';
 if(vertical&&(o.kind==='fence'||yard)){
  rect(g,0,-2,L,q+4,'#6e5149');rect(g,0,3,L,q-5,'#917062');
  for(let u=8;u<L;u+=13)rect(g,u,3,2,Math.max(3,q-5),'#bd9480');
  for(let u=8;u<L;u+=47){rect(g,u-2,-7,6,q+13,'#4e3f43');rect(g,u-3,-8,8,5,'#f2f5f4');}
  rect(g,0,-1,L,2,'#e4edf0');g.restore();return;
 }
 if(o.kind==='hedge'){
  rect(g,0,2,L,q,'#355c58');
  for(let u=4;u<L;u+=13){ellipse(g,u,q*.45,10,q*.58,'#54796c');ellipse(g,u-1,q*.16,8,q*.42,'#e4edf0');}
 }else if(o.kind==='wall'){
  rect(g,0,3,L,q+3,'#766d78');rect(g,0,0,L,q,'#a0979d');rect(g,0,0,L,Math.max(3,q*.35),'#e4ecf1');
  for(let u=16;u<L;u+=22)rect(g,u,q*.38,1,q*.56,'#77717c');
 }else{
  rect(g,0,q*.30,L,4,'#715343');rect(g,0,q*.77,L,4,'#8e6955');
  for(let u=3;u<L;u+=9){rect(g,u,-3,4,q+6,'#906756');rect(g,u,-3,4,2,'#edf1f1');}
  for(let u=1;u<L;u+=47){rect(g,u,-5,7,q+10,'#694d47');rect(g,u-1,-6,9,3,'#f2f4f3');}
 }
 g.restore();
}
function furnishing(g,f){
 const id=Number.isInteger(f.sprite)?f.sprite: Number.isInteger(f.kind)?f.kind:furnitureNames[f.kind]??({counter:7,shelf:8,bench:2,workbench:7,chest:9,bed:2,rack:8,stove:0,chairs:6})[f.kind];
 if(id==null)return;const [w,h]=furnitureSizes[id]||[42,42];
 sprite(g,'interior',id,f.x,f.y,f.w||w*(f.scale||1),f.h||h*(f.scale||1));
}
function inside(g,o,layout){
 const {x,y,w,h}=o;
 g.save();g.beginPath();g.rect(x,y,w,h);g.clip();
 const scheme={hall:'#bd946f',crossing:'#bc9574',living:'#ca9e7e',shop:'#c6a79d',workshop:'#ae8778'};
 rect(g,x,y,w,h,'#6b4d46');rect(g,x+4,y+6,w-8,h-11,scheme[o.plan]||'#be906e');
 for(let iy=y+11;iy<y+h-4;iy+=10){rect(g,x+5,iy,w-10,1,'#855c5090');for(let ix=x+25+((iy/10|0)%2)*12;ix<x+w-5;ix+=43)rect(g,ix,iy,1,9,'#93685c68');}
 rect(g,x+5,y+5,w-10,15,'#82686a');
 const light=g.createRadialGradient(x+w*.5,y+h*.27,0,x+w*.5,y+h*.27,Math.max(w,h)*.8);
 light.addColorStop(0,'#ffd69a7f');light.addColorStop(1,'#ffd69a00');rect(g,x,y,w,h,light);
 const provided=o.furniture||o.interior?.props||(layout.furniture||[]).filter(i=>i.homeId===o.id);
 const american=/us|american/.test(o.district)||[3,4,5].includes(homeId(o));
 const d=(ox,oy,k,m=.82)=>({kind:k,x:x+w*ox,y:y+h*oy,scale:m});
 const fireplace=american?1:0;
 const extras={
  hall:[d(.27,.56,fireplace,.88),d(.75,.31,10,.75),d(.79,.68,3,.87),d(.21,.85,9,.64),d(.74,.16,11,.68),d(.36,.83,5,.65)],
  crossing:[d(.18,.39,fireplace,.86),d(.83,.33,8,.67),d(.19,.76,9,.72),d(.82,.78,3,.67),d(.77,.16,11,.73),d(.21,.80,5,.68)],
  living:[d(.28,.42,fireplace,.82),d(.66,.63,5,.84),d(.78,.33,10,.74),d(.78,.77,3,.92),d(.32,.75,6,.67),d(.54,.17,11,.81)],
  shop:[d(.24,.37,8,.90),d(.77,.37,8,.83),d(.23,.72,american?7:4,.85),d(.72,.76,9,.92),d(.71,.21,11,.85),d(.19,.83,5,.59)],
  workshop:[d(.24,.46,fireplace,.75),d(.71,.34,8,.84),d(.74,.61,6,.76),d(.74,.86,9,.85),d(.25,.73,5,.61),d(.43,.17,10,.76)]
 };
 const extra=extras[o.plan]||extras.living;
 const defaults=provided.length?provided.map(i=>({...i,kind:i.kind==='table'&&!american?'samovar':i.kind,x:i.x+i.w/2,y:i.y+i.h,w:i.w*1.8,h:i.h*2.1})): [d(.69,.49,2,.73),d(.45,.76,american?7:4,.71)];
 for(const f of [...extra,...defaults].sort((a,b)=>(a.kind===5?-10000:a.y)-(b.kind===5?-10000:b.y)))furnishing(g,f);
 g.restore();
 const shell=o.shell||[], walls=[...shell,...(o.partition||[])];
 for(const [wx,wy,ww,wh] of walls){
  rect(g,wx,wy,ww,wh,'#715661');rect(g,wx+1,wy+1,Math.max(1,ww-2),Math.max(1,Math.min(2,wh-2)),'#ba8e7a');
 }
 for(const door of o.doors||[])doorFrame(g,door,o,false);

}
function propIndex(p){
 const variant={'tree-plaza':1,gift:12,'festive-bench':9,sign:14,pine:rawSeed(p.x,p.y)>.52?2:3,statue:13};
 return Number.isInteger(p.sprite)?p.sprite:Number.isInteger(p.kind)?p.kind:(variant[p.kind]??propNames[p.kind]);
}
function tree(p){
 if(p.kind==='shrub')return false;
 const id=propIndex(p);
 return [0,1,2,3,4,5,6,7,13].includes(id)||p.kind==='statue';
}
function spriteGeometry(p){
 const n=propIndex(p),asset=img('prop',n);if(!asset)return null;
 const [w0,h0]=propSize[n]||[56,56],x=p.x+(p.anchorX||0),y=p.y+(p.anchorY||0);
 const fit=Math.min((p.artW||w0)/asset.naturalWidth,(p.artH||h0)/asset.naturalHeight);
 const w=asset.naturalWidth*fit,h=asset.naturalHeight*fit;
 return {x:x-w/2,y:y-h,w,h,asset};
}
function yardProps(l){return l.props||[];}
function prop(g,p,now){
 if(p.kind==='shrub'){
  const id=Number.isInteger(p.variant)?p.variant:Number.isInteger(p.sprite)?p.sprite:Math.floor(rawSeed(p.x,p.y)*6);
  const w=p.artW||p.w||47,h=p.artH||p.h||45;
  ellipse(g,p.x,p.y-1,w*.46,h*.12,'#75899836');sprite(g,'shrub',id,p.x,p.y,w,h);return;
 }

 const idx=propIndex(p);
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
const openHome=(layout,player)=>player?(homeAt(layout,player.x,player.y)||(layout.homes||[]).find(o=>approach(o,player))):null;
function paint(g,{cam,now=0,player,sortTrees=false,layout=globalThis.NightmareTownLayout}){
 if(!layout||!cam)return false;
 g.save();ground(g,cam,layout);terrain(g,cam,layout,now);
 const i=openHome(layout,player);
 const scene=[];
 const b=layout.bounds;
 if(b){
  // Landscape beyond the boundary: artwork only, never a new walkable area.
  const rim=[];
  if(cam.x<b.l+38||cam.x+cam.span>b.r-38)for(let y=Math.floor((cam.y-100)/91)*91;y<cam.y+cam.high+130;y+=91){
   if(cam.x<b.l+38)rim.push({x:b.l-46-43*rawSeed(17,y),y:y+30*rawSeed(y,22),sprite:rawSeed(y,83)>.52?2:3});
   if(cam.x+cam.span>b.r-38)rim.push({x:b.r+46+43*rawSeed(31,y),y:y+39*rawSeed(y,72),sprite:rawSeed(y,39)>.37?2:3});
  }
  if(cam.y<b.u+38||cam.y+cam.high>b.d-38)for(let x=Math.floor((cam.x-100)/91)*91;x<cam.x+cam.span+130;x+=91){
   if(cam.y<b.u+38)rim.push({x:x+28*rawSeed(8,x),y:b.u-36-36*rawSeed(x,11),sprite:rawSeed(x,31)>.41?2:3});
   if(cam.y+cam.high>b.d-38)rim.push({x:x+31*rawSeed(4,x),y:b.d+38+32*rawSeed(x,37),sprite:rawSeed(x,59)>.52?2:3});
  }
  for(const p of rim)scene.push([p.y,()=>prop(g,p,now)]);
 }
 const extras=festival(layout);

 for(const o of layout.barriers||[])if(visible(cam,o.x,o.y,o.w,o.h,18))scene.push([o.y+o.h,()=>barrier(g,o)]);
 for(const o of layout.homes||[])if(visible(cam,o.x,o.y,o.w,o.h))scene.push([o.y+o.h,()=>o===i?inside(g,o,layout):house(g,o,sortTrees)]);
 for(const p of [...yardProps(layout),...extras])if((!sortTrees||!tree(p))&&!p.homeId&&visible(cam,p.x,p.y,0,0,172))scene.push([p.y,()=>prop(g,p,now)]);
 scene.sort((a,b)=>a[0]-b[0]);for(const [,fn] of scene)fn();
 const plazas=layout.plaza?[...(layout.districts||[]),layout.plaza]:layout.districts||[];
 if(layout.rink?.name)plazas.push({...layout.rink,labelY:layout.rink.y+layout.rink.h+23});
 for(const p of plazas){
  const x=p.labelX??p.x+(p.w??0)/2,y=p.labelY??p.y+(p===layout.plaza?(p.h??0)-13:(p.h??0)/2);
  if((p.name||p.label)&&visible(cam,x,y,0,0,0)&&(!i||p===layout.plaza))label(g,x,y,p.name||p.label);
 }
 g.restore();return true;
}
function festival(layout){
 const p=layout.plaza;if(!(p?.w&&p.h))return [];
 const explicit=new Set((layout.props||[]).map(propIndex));
 return layout.festivalProps||[
  {sprite:4,x:p.x+14,y:p.y+48},{sprite:5,x:p.x+p.w-13,y:p.y+48},
  {sprite:6,x:p.x+p.w+18,y:p.y+100},{sprite:7,x:p.x-14,y:p.y+128},
  {sprite:15,x:p.x-29,y:p.y+p.h-4},{sprite:11,x:p.x+p.w+27,y:p.y+p.h-2},
  {sprite:0,x:p.x-100,y:p.y+52}
 ].filter(q=>!explicit.has(q.sprite));
}
function treeSprites(g,{cam,now=0,player,layout=globalThis.NightmareTownLayout}){
 if(!layout)return [];
 const i=openHome(layout,player),out=[];
 for(const o of layout.homes||[]){
  if(o===i||!visible(cam,o.x,o.y,o.w,o.h,98))continue;
  const f=facadeLayer(o);if(f.asset&&f.clip?.h)out.push([o.y,()=>roofPart(g,f),f]);
 }
 for(const p of [...yardProps(layout),...festival(layout)]){
  if(tree(p)&&!p.homeId&&visible(cam,p.x,p.y,0,0,172))out.push([p.y+(p.anchorY||0),()=>prop(g,p,now),spriteGeometry(p)]);
 }
 return out;
}
globalThis.NightmareHolidayTown={paint,homeAt,treeSprites};
})();
