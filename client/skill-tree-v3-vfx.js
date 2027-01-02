/* Nightmare Tamers V3 — cosmetic renderer. No hit, cooldown, aim or save state. */
(function (root) {
"use strict";
const TAU = Math.PI * 2, clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
const finite = Number.isFinite, valid = n => finite(n) && Math.abs(n) <= 1e6;
const C = {
  fire: ["#fff0bd", "#883142"], ice: ["#f1fbff", "#26588c"], volt: ["#fff3ff", "#363979"],
  earth: ["#fff0cb", "#42503c"], light: ["#fff9e5", "#9f6348"], dark: ["#f0d6ff", "#291d47"]
};
// Explicit art direction: travel/field motion, silhouette, hit motif, palette, life, size and density.
const rows = `fire:spark bolt flame spark ff9b47 .43 1.0 6
fire:coal bolt coal ember ff663e .36 .72 5
fire:needle spear needle fracture ffa96a .37 .87 7
fire:ball lob fireball flare ff743c .64 1.2 12
fire:ash guard ash cinder ffbe83 .47 .77 5
fire:flame beam flame cinder ffa35a .48 1.0 13
fire:trail field footprint flame ff7e46 .60 .78 8
fire:crown pulse coal crown ff9253 .58 1.0 10
fire:hearth charge furnace flare ff783f .57 1.4 15
fire:burst wall flame soot ff8045 .51 1.1 12
fire:seal meteor coal crater ff8460 .48 1.0 10
fire:rift beam rift sunburst ffac53 .56 1.2 14
ice:frost bolt snowflake frost 8fdbff .45 .86 8
ice:lash lash droplet splash 55e8da .46 1.0 10
ice:shard spear shard fracture b3efff .42 1.04 9
ice:pond field footprint crystal 91eaff .58 .74 5
ice:shell guard crystal armor baefff .57 1.0 7
ice:breath beam steam frost 98e9ff .59 1.1 13
ice:mist pulse steam flurry c0e2ff .62 .89 12
ice:veil guard veil snowflake a4cdfd .64 .98 7
ice:blizzard field snowflake flurry b0e7ff .60 1.08 13
ice:wave wave crest splash 73e6ff .56 1.18 12
ice:still bind crystal fracture b8f8ff .64 1.25 10
ice:tide wave shard frozenWave 81dfff .59 1.34 14
volt:spark bolt bolt spark d1aaff .34 .77 6
volt:jump chain bolt spark bfa0ff .48 .93 7
volt:snap strike bolt pop f2d2ff .36 .81 6
volt:wire beam filament spark a981ff .43 .72 10
volt:fan burst bolt fan dcb3ff .45 1.1 12
volt:rhythm strike coil chime e1bdff .35 .96 8
volt:step tether fork spark f0d9ff .37 .68 6
volt:rod field rod bolt c6a2ff .50 .99 10
volt:ring pulse coil fork b8aeff .44 .82 8
volt:flash vertical bolt shatter f3dbff .43 1.35 10
volt:cloud orbital orb fork a292ff .57 .95 9
volt:storm chain fork thunder c6a6ff .58 1.20 11
earth:flint bolt stone pebble d7a878 .48 .96 9
earth:root bind vine grasp 9ecc72 .55 .83 7
earth:split beam crack rubble c5a57f .66 .99 12
earth:moss glyph leaf seed b7e691 .52 .76 6
earth:wall wall brick rubble cea784 .59 1.13 10
earth:thorns wall thorn leaf 99ce72 .58 .94 10
earth:flower field flower petals b1f085 .69 1.03 9
earth:shift wave stone rubble ca9e72 .62 1.3 14
earth:sap bind root thorn a4d581 .51 1.04 8
earth:tree field tree leaf 83d4a5 .70 1.23 11
earth:meteor strike stone dust cda478 .54 1.22 9
earth:grove wall hedge petals a6d989 .69 1.15 10
light:palm heal petal heart ffe28d .57 .90 7
light:sign guard shield glint ffde90 .55 .98 7
light:spark bolt star glint fffeab .42 .86 8
light:thread tether thread petal ffe496 .47 .76 7
light:lightness glyph heart petal ffcda3 .58 .76 5
light:chime pulse bell chime ffe598 .60 1.03 9
light:seal charge seal cross ffca63 .46 1.12 8
light:wash field petal sunrise ffdda5 .66 .96 10
light:door field arch shield fff1a4 .60 1.12 8
light:ray beam sunray star ffe385 .52 1.02 12
light:presence pulse star mending ffeab0 .54 .82 7
light:well field fountain mending ffdc9e .69 1.13 11
light:ward guard umbrella halo fceca2 .61 1.19 9
light:arrow spear lance glint ffd470 .51 1.10 10
light:roof guard canopy glint fff2b4 .62 .94 8
light:sun burst sun sunburst ffd17b .64 1.22 14
light:spear charge lance cross fff3b0 .55 1.39 11
light:harbor pulse arch petal ffe7a9 .57 .88 8
light:banner glyph pennant star fff08c .55 .92 7
light:raise channel feather dawn fff4bb .68 1.16 11
dark:bite strike fang shadow d59bf9 .46 .92 7
dark:mark glyph seal eye d298f7 .52 .81 6
dark:slice beam rift fracture c393ec .48 .96 10
dark:black tether filament drain b988f6 .53 .82 8
dark:pulse glyph heart pulse d5a2ec .55 .84 7
dark:sticky strike stain poison 9ddd68 .63 1.12 10
dark:stinkbomb field stain poison 91d65e .72 1.12 12
dark:dash blink smoke afterimage c19afe .49 .92 9
dark:ring pulse tooth drain d8a0ff .58 1.08 11
dark:mirror duplicate mirror shatter c4b0ef .62 1.08 8
dark:price bolt smoke ember e691b6 .51 1.15 9
dark:hunger tether fang drain d995e5 .48 .72 6
dark:draw whirl spiral shade c59aec .59 1.17 12
dark:double duplicate phantom afterimage b9a1f8 .56 .95 8
dark:heart strike heart eclipse dca1f4 .59 1.22 11
dark:eclipse beam eclipse shadow c794ed .58 1.12 12
dark:debt channel eclipse resurrection d89dfa .63 1.12 10
dark:silent pulse moon shade b4a0f5 .59 .92 9
dark:oath glyph moon pledge d3a9ff .58 .87 7
dark:feast whirl fang drain dc9cf1 .67 1.26 14
dark:promise guard embrace halo d4b4ff .62 1.02 9`;
const descriptors = Object.freeze(Object.fromEntries(rows.trim().split("\n").map(row => {
  const [id,motion,glyph,hit,tone,life,scale,count] = row.split(" "), school = id.split(":")[0];
  return [id,Object.freeze({id,school,motion,glyph,hit,tone:"#"+tone,pale:C[school][0],shade:C[school][1],life:+life,scale:+scale,count:+count})];
})));
const gearRows = `g2-body-fire fire pulse coal crown ff984f .54 .86 9
g2-cloak-fire fire field flame cinder ffad5d .49 .75 8
g2-body-ice ice pulse crystal frozenWave 9be3ff .58 .87 9
g2-cloak-ice ice field snowflake flurry c8ebff .53 .83 8
g2-hat-ice ice bolt shard frost a4f1fc .47 .79 7
g2-body-storm volt pulse coil thunder d3b1ff .52 .84 9
g2-cloak-storm volt chain fork spark e2b8ff .54 .78 8
g2-body-light light heal fountain mending ffdda7 .60 .87 8
g2-hat-light light glyph feather glint fff0bf .50 .76 7
g2-body-dark dark whirl smoke shade d2a9fb .57 .87 9
g2-cloak-dark dark pulse moon pledge dcadf9 .61 .84 8`;
const gearDescriptors = Object.freeze(Object.fromEntries(gearRows.trim().split("\n").map(row=>{
 const [id,school,motion,glyph,hit,tone,life,scale,count]=row.split(" ");
 return [id,Object.freeze({id,school,motion,glyph,hit,tone:"#"+tone,pale:C[school][0],shade:C[school][1],life:+life,scale:+scale,count:+count})];
})));
const pick = id => Object.hasOwn(descriptors,id)?descriptors[id]:(Object.hasOwn(gearDescriptors,id)?gearDescriptors[id]:null);
const hash = s => { let n=2166136261; for(let i=0;i<s.length;i++){n=Math.imul(n^s.charCodeAt(i),16777619)} return n>>>0 };
const noise = (seed,i) => { let n=Math.imul(seed^Math.imul(i+1,0x9e3779b9),0x85ebca6b); n=Math.imul(n^(n>>>13),0xc2b2ae35); return ((n^(n>>>16))>>>0)/4294967296 };
const alpha = (c, a) => c.globalAlpha *= clamp(a);
function disk(c,x,y,r,ink) { if(r<=0)return; c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=ink;c.fill(); }
function oval(c,x,y,rx,ry,ink) {if(rx<=0||ry<=0)return;c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fillStyle=ink;c.fill();}
function arc(c,x,y,r,a,b,ink,w=1.2) { if(r<=0||b<=a)return; c.beginPath();c.arc(x,y,r,a,b);c.strokeStyle=ink;c.lineWidth=w;c.stroke(); }
function ln(c,ax,ay,bx,by,ink,w=1.3) {c.beginPath();c.moveTo(ax,ay);c.lineTo(bx,by);c.strokeStyle=ink;c.lineWidth=w;c.stroke();}
function poly(c,pts,ink,stroke=null,w=1){c.beginPath();for(let i=0;i<pts.length;i++){const [x,y]=pts[i];i?c.lineTo(x,y):c.moveTo(x,y)}c.closePath();if(ink){c.fillStyle=ink;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}}
function star(c,x,y,r,n,rot,ink,w=0){const pts=[];for(let i=0;i<n*2;i++){const a=rot+i*Math.PI/n,m=i%2?r*(w||.36):r;pts.push([x+Math.cos(a)*m,y+Math.sin(a)*m])}poly(c,pts,ink)}
function spiral(c,r,rot,ink,w=1.4,arms=3) {
  c.strokeStyle=ink;c.lineWidth=w;
  for(let arm=0;arm<arms;arm++){c.beginPath();for(let i=0;i<=15;i++){const u=i/15,a=rot+arm*TAU/arms+u*1.67,R=r*(.10+.9*u),x=Math.cos(a)*R,y=Math.sin(a)*R;i?c.lineTo(x,y):c.moveTo(x,y)}c.stroke()}
}
function zig(c,x0,y0,x1,y1,ink,w,seed,amp=5,steps=7) {
  const a=Math.atan2(y1-y0,x1-x0),u=Math.sin(a),v=Math.cos(a);c.beginPath();c.moveTo(x0,y0);
  for(let i=1;i<steps;i++){const q=i/steps,j=(noise(seed,i)-.5)*amp;c.lineTo(x0+(x1-x0)*q+u*j,y0+(y1-y0)*q-v*j)}
  c.lineTo(x1,y1);c.strokeStyle=ink;c.lineWidth=w;c.stroke();
}
// Transparent, hand-authored, ten-frame raster VFX. No warning ornament.
const darkSheets=root.NightmareDarkVfxRasterSheets||{};
const sheets={...(root.NightmareVfxRasterSheets||{}),...darkSheets},images=new Map();
const weatherSprites = new Set(['roots','snowfall','blizzard','rain','cloudbolt','tornado','vines','wallflame','blossoms','healtree','granitefissure','slateshift','cobble','stoneburst','iceground']);
const weatherFields = Object.freeze({'ice:mist':'snowfall','ice:blizzard':'blizzard','volt:rod':'rain'});
const pendingWeatherDecode = [];
if(typeof root.Image === 'function')for(const [key,s] of Object.entries(sheets)){
 try{
  const img=new root.Image(), weather=weatherSprites.has(key)||Object.hasOwn(darkSheets,key);
  if(weather&&'decoding' in img)img.decoding='async';
  img.src=s.src;images.set(key,img);
  if(weather&&typeof img.decode==='function')pendingWeatherDecode.push(img);
 }catch{}
}
// Promptly prewarm the compact weather bank, without gating play or requiring all images at once.
function scheduleWeatherDecode(){
 if(!pendingWeatherDecode.length)return;
 const one=()=>pendingWeatherDecode.shift()?.decode().catch(()=>{}).finally(scheduleWeatherDecode);
 if(typeof root.requestIdleCallback==='function')root.requestIdleCallback(one,{timeout:900});
 else if(typeof root.setTimeout==='function')root.setTimeout(one,32);
}
scheduleWeatherDecode();
function raster(c,kind,x,y,w,h,time,angle=0,opacity=1) {
 if(![x,y,w,h,time,angle,opacity].every(finite)||w<=0||h<=0||opacity<=0)return;
 c.save();c.translate(x,y);c.rotate(angle);alpha(c,opacity);
 const s=sheets[kind],img=images.get(kind),frame=s?((Math.floor(Math.max(0,time)*12)%s.frames+s.frames)%s.frames):0;
 let ready=img&&(img.complete===undefined||img.complete||img.width>0);
 if(s&&ready&&typeof c.drawImage==='function'){
  try{c.drawImage(img,(frame%s.cols)*s.w,Math.floor(frame/s.cols)*s.h,s.w,s.h,-w/2,-h/2,w,h);c.restore();return;}catch{}
 }
 // Fallback for loading frames; natural glow only, never a sign or text.
 const r=Math.min(w,h)*.38;
 if(typeof c.createRadialGradient==='function'){
  const g=c.createRadialGradient(0,0,0,0,0,r);
  const colors={firejet:'rgba(255,111,28,.62)',fireburst:'rgba(255,123,39,.70)',frostgust:'rgba(183,231,255,.55)',icespikes:'rgba(204,247,255,.62)',lightning:'rgba(214,224,255,.70)',shadow:'rgba(128,70,175,.56)',roots:'rgba(158,114,66,.52)',snowfall:'rgba(174,205,222,.37)',blizzard:'rgba(198,226,245,.55)',rain:'rgba(120,169,207,.38)',cloudbolt:'rgba(190,214,255,.62)',tornado:'rgba(158,150,135,.56)',vines:'rgba(140,156,65,.59)',wallflame:'rgba(255,119,30,.72)',granitefissure:'rgba(100,116,130,.6)',slateshift:'rgba(120,134,145,.6)',cobble:'rgba(144,155,169,.7)',stoneburst:'rgba(155,171,183,.6)',iceground:'rgba(177,223,243,.4)'};
  if(g&&typeof g.addColorStop==='function'){g.addColorStop(0,colors[kind]||'rgba(212,201,197,.42)');g.addColorStop(1,'rgba(0,0,0,0)');disk(c,0,0,r,g);}
  else {disk(c,0,0,r*.48,'#d0c3dd44');}
 }else{disk(c,0,0,r*.48,'#d0c3dd44');}
 c.restore();
}
const rasterCount=()=>images.size;
function rasterKind(d,style='burst'){
 if(d.school==='fire')return style==='beam'?'firejet':d.glyph==='coal'?'sparks':'fireburst';
 if(d.id==='ice:pond')return 'iceground';
 if(d.school==='ice')return ['shard','crystal','needle'].includes(d.glyph)&&style!=='beam'?'icespikes':'frostgust';
 if(d.school==='volt')return 'lightning';
 if(d.school==='earth')return d.id==='earth:tree'?'healtree':d.id==='earth:flower'||d.id==='earth:moss'?'blossoms':d.id==='earth:thorns'||d.id==='earth:grove'?'vines':d.id==='earth:wall'?'cobble':'stoneburst';
 if(d.school==='light')return 'light';
 return d.glyph==='smoke'||d.motion==='blink'?'smoke':'shadow';
}
// Non-looping impacts use all 12 weather frames exactly once. Precipitation loops at 12 fps.
const weatherTime=(kind,p)=>clamp(p)*((sheets[kind]?.frames??12)-.01)/12;
const clipDisc=(c,x,y,r)=>{c.beginPath();c.arc(x,y,r,0,TAU);c.clip();};
function precip(c,kind,x,y,r,t,quality=1,opacity=1){
 const size=2.09*r;
 raster(c,kind,x,y,size,size,t,0,opacity);
 if(kind==='blizzard'&&quality>=.7&&r>=40)
  raster(c,kind,x+.10*r,y-.16*r,1.64*r,1.34*r,t+.24,-.12,opacity*.43);
}
// Ground contact is at 74% of the sheet, not its visual midpoint. Never move
// the confirmed hit point upwards when centering the cloud sprite.
function cloudStrike(c,x,y,r,p,opacity=1){
 const size=clamp(r*2.22,24,155);
 raster(c,'cloudbolt',x,y-size*.242,size,size,weatherTime('cloudbolt',p),0,opacity);
}
// Ground art is mapped into the authoritative clipped band, not an added damage zone.
function mineralShot(c,d,e,p,radius,decay) {
 if(!['cast','impact','tick','travel'].includes(e.phase))return false;
 const id=d.id,x=e.x,y=e.y,
       dx=x-e.ox,dy=y-e.oy,L=Math.hypot(dx,dy);
 if((id==='earth:split'||id==='earth:shift')&&L>1){
  const w=clamp(e.halfWidth??(id==='earth:shift'?40:20),1,100),
        n=Math.min(10,Math.max(1,Math.ceil(L/Math.max(40,w*2.1)))),step=L/n,
        kind=id==='earth:shift'?'slateshift':'granitefissure';
  c.save();c.translate(e.ox,e.oy);c.rotate(Math.atan2(dy,dx));c.beginPath();c.rect(0,-w,L,2*w);c.clip();
  // Paving appears at the confirmed hit, then the visually opening fissure advances.
  const opacity=Math.max(.30,1-p*p*.92);
  for(let i=0;i<n;i++){
   const f=clamp(p*2.1-i/n*.73),xx=step*(i+.5);
   raster(c,kind,xx,0,step*1.015,w*2.16,weatherTime(kind,f),0,opacity);
   if(id==='earth:shift'&&p>.12&&i%2===0)raster(c,'stoneburst',xx,0,Math.min(step,42),w*1.6,weatherTime('stoneburst',p),0,.85*decay);
  }
  c.restore();return true;
 }
 if(id==='earth:flint'||id==='earth:meteor'||id==='earth:wall'){
  if(id==='earth:wall'){
   raster(c,'cobble',x,y,22,24,.11,0,.93*decay);return true;
  }
  // Flint and clay-golem punch strike instantly in the current rules. No extra
  // promised flight/damage delay; the visible mineral burst starts on real hit.
  const r=clamp(radius*(id==='earth:flint'?2.18:2.44),28,52);
  raster(c,'stoneburst',x,y,r,r,weatherTime('stoneburst',p),0,.96*decay);
  if(p<.34)raster(c,'cobble',x,y,20*(1-p*.7),20*(1-p*.7),weatherTime('cobble',p),0,(1-p/.34)*decay);
  return true;
 }
 return false;
}
function weatherShot(c,d,e,p,radius,decay) {
 if(!['cast','impact','tick'].includes(e.phase))return false;
 const {id}=d,x=e.x,y=e.y,amt=e.budget<7?.75:1;
 if(id==='earth:root'||id==='earth:sap'){
  const size=clamp(radius*(id==='earth:root'?2.84:3.4),31,54);
  raster(c,'roots',x,y-size*.13,size,size,weatherTime('roots',p),0,decay);
  return true;
 }
 if(id==='fire:ball'){
  // Current authoritative V3 area damage lands at cast. Put the explosion at that
  // same instant; do not imply delayed damage with the gallery's flight prototype.
  c.save();clipDisc(c,x,y,radius);
  raster(c,'fireburst',x,y,2.25*radius,2.25*radius,p*.78,0,decay);
  raster(c,'sparks',x,y,1.91*radius,1.91*radius,p*.79+.10,0,.91*decay);
  c.restore();return true;
 }
 if(id==='fire:burst'||id==='earth:thorns'||id==='earth:grove'){
  // Initial point accent only. The sustained sprite wall is drawn from room geometry.
  const kind=id==='fire:burst'?'wallflame':'vines',size=id==='fire:burst'?28:23;
  raster(c,kind,x,y-size*.245,size,size,weatherTime(kind,p),0,.78*decay);
  return true;
 }
 if(id==='volt:flash'){cloudStrike(c,x,y,Math.max(radius,24),p,decay);return true;}
 if(id==='volt:storm'){
  const points=e.points.length?e.points:[[x,y]];
  cloudStrike(c,points[0][0],points[0][1],Math.max(25,Math.min(radius,32)),p,decay);
  for(let i=1;i<points.length;i++){
   const [ax,ay]=points[i-1],[bx,by]=points[i],L=Math.hypot(bx-ax,by-ay);
   if(L<1)continue;
   raster(c,'lightning',(ax+bx)/2,(ay+by)/2,L*1.095,clamp(16-i*2,8,14),p*.84+i*.037,Math.atan2(by-ay,bx-ax),decay*(1-.11*i));
  }
  return true;
 }
 if(id==='earth:tree'||id==='earth:flower'||id==='earth:moss'){
  const sz=clamp(radius*1.55,28,132),kind=id==='earth:tree'?'healtree':'blossoms';
  raster(c,kind,x,y-sz*.20,sz,sz,weatherTime(kind,p),0,.93*decay);
  return true;
 }
 const type=Object.hasOwn(weatherFields,id)?weatherFields[id]:null;
 if(!type)return false;
 c.save();clipDisc(c,x,y,radius);
 if(id==='volt:rod'&&e.phase!=='cast'){
  const pts=e.points.length?e.points.slice(0,amt<1?1:3):[[x,y]];
  for(const [px,py] of pts)cloudStrike(c,px,py,Math.min(31,radius*.55),p,decay);
 }else precip(c,type,x,y,radius,weatherTime(type,p),amt,decay*(id==='ice:mist'?.76:.82));
 c.restore();return true;
}
function livingWall(c,kind,x,y,w,h,now,quality,age) {
 const long=w>=h?w:h,th=Math.min(w,h), horiz=w>=h;
 const cells=clamp(Math.ceil(long/(quality<.7?22:16)),1,12), spacing=long/cells;
 const fire=kind==='wallflame',spread=fire?1.27:1.23;
 const grow=fire?.50+.50*clamp(age/.25):.20+.80*clamp(age/.43);
 for(let i=0;i<cells;i++){
  const x0=horiz?x+(i+.5)*spacing:x+w*.5,y0=horiz?y+h*.5:y+(i+.5)*spacing;
  // Upright projected flames/leaves have their foot on the actual segment. The
  // horizontal ground footprint is unchanged, including a vertical world wall.
  const W=horiz?spacing*spread:th*1.28,H=(fire?26:24)*grow*(.81+.26*noise(9941,i));
  raster(c,kind,x0,y0-H*.245,W,H,now*(fire?1.08:.85)+i*.119,0,fire?.99:.96);
 }
}
// The old shadow bank is deliberately soft smoke. At combat scale a dark
// cloud alone was barely distinguishable from the night ground. Keep its
// authored rasters and layer a luminous edge, moving tendrils and embers.
// These are cosmetic only; the event supplies the real origin, hit and radius.
const shadowInk = Object.freeze({
 'dark:bite':['#b765ff','#f4ceff'],'dark:mark':['#a36dff','#d9d5ff'],
 'dark:slice':['#935cff','#e1c2ff'],'dark:black':['#855cff','#eea7ff'],
 'dark:sticky':['#86bb36','#deff9c'],'dark:stinkbomb':['#77ae31','#e3ff9a'],'dark:dash':['#ad75ff','#e9d6ff'],
 'dark:ring':['#bb63f0','#ffc9fd'],'dark:mirror':['#6965ff','#c9d9ff'],
 'dark:price':['#cf418f','#ffc1e3'],'dark:draw':['#8450e8','#d7b5ff'],
 'dark:double':['#9a71ff','#e2d8ff'],'dark:heart':['#d346b3','#ffc2fa'],
 'dark:eclipse':['#9166ff','#f5d9ff'],'dark:debt':['#8c5bdd','#f3d8ff'],
 'dark:feast':['#be4ebf','#ffd2fb']
});
function shadowColors(d){return shadowInk[d.id]||[d.tone,d.pale]}
function shadowCloud(c,d,x,y,r,p,a=1){
 const [ink,pale]=shadowColors(d),t=p*.75;
 raster(c,'shadow',x,y,r*2.15,r*2.15,t,0,.99*a);
 c.save();c.globalCompositeOperation='screen';
 raster(c,'smoke',x,y,r*1.84,r*1.84,t+.11,p*.42,.84*a);
 const g=c.createRadialGradient?.(x,y,0,x,y,r*.84);
 if(g?.addColorStop){g.addColorStop(0,pale+'a0');g.addColorStop(.24,ink+'80');g.addColorStop(1,ink+'00');disk(c,x,y,r*.84,g)}
 else disk(c,x,y,r*.29,pale+'aa');
 c.restore();
}
function shadowRibbon(c,points,ink,pale,width,opacity=1){
 if(points.length<2)return;
 c.save();alpha(c,opacity);c.lineCap='round';c.lineJoin='round';
 const draw=(col,w)=>{c.beginPath();c.moveTo(...points[0]);for(const pt of points.slice(1))c.lineTo(...pt);c.strokeStyle=col;c.lineWidth=w;c.stroke()};
 draw(ink+'45',width*3.4);draw(ink+'c0',width*1.75);draw(pale,width*.76);c.restore();
}
function shadowEmbers(c,d,x,y,r,p,n,reverse=false){
 const [ink,pale]=shadowColors(d),q=reverse?1-p:p;
 for(let i=0;i<n;i++){
  const a=i*TAU/n+noise(hash(d.id),i)*.52,dist=r*(.16+.72*q)*(.68+.32*noise(hash(d.id),i+19)),px=x+Math.cos(a)*dist,py=y+Math.sin(a)*dist;
  const length=4+5*noise(hash(d.id),i+39),sign=reverse?-1:1;
  shadowRibbon(c,[[px-sign*Math.cos(a)*length,py-sign*Math.sin(a)*length],[px,py]],ink,pale,1.5,.83*(1-p*.72));
 }
}
function shadowSwirl(c,d,x,y,r,p,count=3,inward=false){
 const [ink,pale]=shadowColors(d),rad=r*(inward?1-p*.65:.32+.68*p);
 for(let i=0;i<count;i++){
  const a=i*TAU/count+p*2.5,pts=[];
  for(let j=0;j<=10;j++){const u=j/10,k=rad*(.70+.30*u),b=a+u*1.12;pts.push([x+Math.cos(b)*k,y+Math.sin(b)*k]);}
  shadowRibbon(c,pts,ink,pale,Math.max(1.9,Math.min(4,r*.045)),.91*(1-p*.55));
 }
}
function shadowField(c,d,r,now,quality){
 // Strictly inside the persistent zone. Phase is derived only from render time.
 if(d.id==='dark:mirror')r=Math.min(r,24);
 const p=(now*.7)%1,[ink,pale]=shadowColors(d);
 shadowCloud(c,d,0,0,r*.76,p,.9);
 const cells=quality<.7?2:3;
 for(let i=0;i<cells;i++){const a=i*TAU/cells+now*.8;shadowCloud(c,d,Math.cos(a)*r*.52,Math.sin(a)*r*.52,r*.33,(p+i*.27)%1,.72);}
 if(d.id==='dark:mirror'){
  // Stationary decoy: upright plume, not an apparent extra target of damage.
  raster(c,'smoke',0,-r*.34,r*1.18,r*1.78,now*.9,0,.99);
  for(let i=0;i<3;i++){const x=(i-1)*r*.23;shadowRibbon(c,[[x-3,r*.20],[x+Math.sin(now*2+i)*4,-r*.18],[x-2,-r*.52]],ink,pale,2.2,.56);}
 }else shadowSwirl(c,d,0,0,r*.92,p,3,d.id==='dark:sticky');
}
// Generated dark raster bank. No shape/gradient/stroke fallback for these three
// skills: on a loading frame, wait for the authored atlas rather than draw UI.
const authoredDarkIds=new Set(['dark:black','dark:sticky','dark:stinkbomb']);
function darkMediaLoaded(){
 return Object.fromEntries(Object.entries(darkSheets).map(([k,s])=>{
  const img=images.get(k);return [k,!!(img?.complete&&img.naturalWidth===s.cols*s.w&&img.naturalHeight===Math.ceil(s.frames/s.cols)*s.h)];
 }));
}
function authoredDarkFrame(c,key,x,y,w,h,frame,angle=0,opacity=1){
 const s=darkSheets[key],img=images.get(key);
 if(!s||!img?.complete||img.naturalWidth!==s.cols*s.w||img.naturalHeight!==Math.ceil(s.frames/s.cols)*s.h||![x,y,w,h,frame,angle,opacity].every(finite)||w<=0||h<=0||opacity<=0)return false;
 const f=clamp(Math.floor(frame),0,s.frames-1);
 c.save();c.translate(x,y);c.rotate(angle);alpha(c,clamp(opacity));
 try{c.drawImage(img,(f%s.cols)*s.w,Math.floor(f/s.cols)*s.h,s.w,s.h,-w/2,-h/2,w,h);return true;}catch{return false;}finally{c.restore();}
}
const darkF=p=>clamp(p)*11.999;
function poisonWisp(c,x,y,r,now,opacity=1,frame=null){
 const phase=frame??(3+(now*8+noise(Math.round(x*31+y),41)*6)%6);
 // Keep the infected victim visible; the plume follows the current mob position.
 authoredDarkFrame(c,'poisonWisp',x,y-r*.75,r*2.24,r*2.82,phase,0,opacity);
}
function poisonCloudRaster(c,x,y,r,now,end){
 const age=finite(end)?4.5-(end-now):1,remain=finite(end)?end-now:4.5;
 const phase=age<.4?clamp(age/.4)*3:remain<.45?9+clamp(1-remain/.45)*2.999:3+((now*8)%6);
 // Natural transparent silhouette, not a painted ground disc.
 authoredDarkFrame(c,'poisonCloud',x,y-r*.05,r*2.05,r*1.79,phase,0,.94);
}
function authoredDarkShot(c,d,e,p,radius){
 if(!authoredDarkIds.has(d.id))return false;
 const {id}=d,{x,y,ox,oy}=e,dx=x-ox,dy=y-oy,fade=Math.max(.12,(1-p)**.4);
 if(id==='dark:black'){
  if(e.phase==='cast'){
   // Exact server/solo BFS edges, each a full animated organic smoky sprite.
   const links=e.links.length?e.links:[[ox,oy,x,y]];
   for(const [ax,ay,bx,by] of links){
    const lx=bx-ax,ly=by-ay,L=Math.hypot(lx,ly),angle=Math.atan2(ly,lx);
    if(L>1)authoredDarkFrame(c,'curseArc',(ax+bx)*.5,(ay+by)*.5-9,L+17,Math.min(42,Math.max(27,L*.41)),darkF(p),angle,fade);
    authoredDarkFrame(c,'curseArc',bx,by-9,29,28,darkF(p),angle+.7,fade*.8);
   }
  }else authoredDarkFrame(c,'curseArc',x,y-9,32,26,darkF(p),.4,fade);
 }else if(id==='dark:stinkbomb'&&e.phase==='charge'){
  const u=p,px=ox+dx*u,py=oy+dy*u-Math.sin(u*Math.PI)*35;
  // Illustrated flask tumbles on the existing ballistic visual path.
  for(let i=3;i>=1;i--){const f=Math.max(0,u-i*.07);poisonWisp(c,ox+dx*f,oy+dy*f-Math.sin(f*Math.PI)*35-7,9,p,.42-i*.07,3+i);}
  authoredDarkFrame(c,'stinkFlask',px,py-7,42,42,darkF(p),0,.99);
 }else if(id==='dark:stinkbomb'&&e.phase==='impact'&&radius>25){
  authoredDarkFrame(c,'poisonCloud',x,y-4,radius*1.75,radius*1.40,darkF(p),0,fade*.52);
 }else poisonWisp(c,x,y,Math.max(17,Math.min(24,radius)),p,fade,darkF(p));
 return true;
}
function shadowShot(c,d,e,p,radius){
 if(authoredDarkIds.has(d.id)||!Object.hasOwn(shadowInk,d.id))return false;
 const id=d.id,[ink,pale]=shadowColors(d),x=e.x,y=e.y,ox=e.ox,oy=e.oy,dx=x-ox,dy=y-oy,L=Math.hypot(dx,dy),decay=Math.max(.14,(1-p)**.48);
 const point=(px,py,r)=>shadowCloud(c,d,px,py,r,p,1),detail=e.budget<7?.65:1,embers=(px,py,r,count,back=false)=>shadowEmbers(c,d,px,py,r,p,Math.max(4,Math.ceil(count*detail)),back);
 c.save();alpha(c,decay);
 if(e.phase==='charge'){
  const r=23+9*Math.sin(p*Math.PI);
  point(x,y-10,r);shadowSwirl(c,d,x,y-10,r,p,3,true);
  if(id==='dark:debt')for(let i=0;i<3;i++){const a=(i-1)*11;shadowRibbon(c,[[x+a,y+4],[x+a*.7+3*Math.sin(p*6+i),y-17],[x+a*.35,y-39]],ink,pale,2.7,.81);}
  embers(x,y-10,r,8,true);
 }else if((id==='dark:slice'||id==='dark:eclipse')&&e.phase==='cast'&&L>1){
  // Draw the authored clipped beam width and length, rather than a dim cloud
  // at the endpoint. The glowing ripples stay inside the reported hit band.
  const w=clamp(e.halfWidth??18,2,100),n=Math.min(detail<1?6:12,Math.max(2,Math.ceil(L/24))),step=L/n;
  c.save();c.translate(ox,oy);c.rotate(Math.atan2(dy,dx));
  c.beginPath();c.rect(0,-w,L,2*w);c.clip();
  for(let i=0;i<n;i++)raster(c,'shadow',step*(i+.5),0,step*1.9,w*2.16,p*.74+i*.08,0,.95);
  const pts=[];for(let i=0;i<=Math.max(6,n*2);i++){const u=i/Math.max(6,n*2);pts.push([u*L,Math.sin(u*Math.PI*(id==='dark:eclipse'?7:4)-p*7)*w*.37*Math.sin(Math.PI*u)])}
  shadowRibbon(c,pts,ink,pale,id==='dark:eclipse'?4.8:3.5,.96);
  if(id==='dark:eclipse')shadowRibbon(c,pts.map(([u,v])=>[u,-v]),ink,pale,2.8,.78);
  c.restore();
  for(const [px,py] of e.points)point(px,py-8,Math.max(15,w*.95));
 }else if(id==='dark:dash'&&e.phase==='cast'&&L>1){
  const n=Math.min(8,Math.max(3,Math.ceil(L/12)));
  for(let i=0;i<n;i++){const u=(i+.5)/n,xx=ox+dx*u,yy=oy+dy*u-10;raster(c,'smoke',xx,yy,30,35,p*.7+i*.1,Math.atan2(dy,dx),.9*(1-u*.46));}
  shadowRibbon(c,[[ox,oy-10],[x,y-10]],ink,pale,3.8,.9);
  point(x,y-11,21);embers(x,y-10,23,7);
 }else if(['dark:ring','dark:draw','dark:feast','dark:mirror'].includes(id)&&(e.phase==='cast'||e.phase==='tick'||e.phase==='impact')){
  const r=id==='dark:mirror'?clamp(radius,22,34):clamp(radius,23,480),inward=id==='dark:draw'||id==='dark:feast'||id==='dark:sticky';
  c.save();c.beginPath();c.arc(x,y,r,0,TAU);c.clip();
  const cells=detail<1?3:4;for(let i=0;i<cells;i++){const a=i*TAU/cells+p*.85;point(x+Math.cos(a)*r*.45,y+Math.sin(a)*r*.45,r*.50);}
  shadowSwirl(c,d,x,y,r*.94,p,id==='dark:feast'?5:id==='dark:ring'?4:3,inward);
  embers(x,y,r*.96,id==='dark:feast'?16:10,inward);
  c.restore();
  for(const [px,py] of e.points)point(px,py-10,14);
 }else if(id==='dark:double'||id==='dark:debt'||e.phase==='activate'||e.phase==='stop'){
  const r=id==='dark:debt'?28:23;
  point(x,y-11,r);shadowSwirl(c,d,x,y-11,r,p, id==='dark:double'?2:3,e.phase==='stop');
  if(id==='dark:double')raster(c,'shadow',x+8,y-17,r*1.55,r*1.85,p*.8+.2,.12,.94);
  embers(x,y-11,r,8);
 }else{
  // Immediate targeted attacks: bright impact at confirmed victim, not a
  // delayed projectile that makes the hit seem to have no animation.
  const r=id==='dark:heart'?34:id==='dark:price'?30:id==='dark:black'?26:23;
  if(L>1&&e.phase==='cast'&&['dark:black','dark:heart','dark:price'].includes(id)){
   const u=(t)=>[ox+dx*t,oy+dy*t-10],v=[-dy/L,dx/L],pts=[];
   for(let i=0;i<=12;i++){const f=i/12,z=Math.sin(f*Math.PI*3+p*4)*Math.sin(f*Math.PI)*7,a=u(f);pts.push([a[0]+v[0]*z,a[1]+v[1]*z]);}
   shadowRibbon(c,pts,ink,pale,id==='dark:black'?3.2:2.7,.93);
  }
  point(x,y-12,r*(.80+.20*p));
  if(id==='dark:bite'){
   for(const offset of [-5,7]){const pts=[];for(let i=0;i<=6;i++){const u=i/6;pts.push([x-r*.68+u*r*1.25+offset,y-13-r*.55+u*r*.95-Math.sin(u*Math.PI)*r*.31+offset*.35]);}shadowRibbon(c,pts,ink,pale,3.2,.94);}
  }else if(id==='dark:mark')shadowSwirl(c,d,x,y-13,r*.84,p,2,true);
  else if(id==='dark:heart'||id==='dark:price')shadowSwirl(c,d,x,y-12,r,p,id==='dark:heart'?4:3,id==='dark:heart');
  embers(x,y-12,r,id==='dark:heart'?12:7,id==='dark:black');
 }
 c.restore();return true;
}
function bloom(c,d,e,p,r,phase) {
 const rr=clamp(r*d.scale,8,480),t=Math.max(0,p)*.84;
 c.save();alpha(c,Math.max(.10,(1-p)**.50));
 raster(c,rasterKind(d),e.x,e.y,rr*2.08,rr*2.08,t,0,.95);
 if(d.school==='fire')raster(c,'sparks',e.x,e.y,rr*1.7,rr*1.7,t+.16,0,.75);
 if(d.school==='ice'&&d.glyph!=='crystal')raster(c,'shards',e.x,e.y,rr*1.55,rr*1.55,t+.12,0,.65);
 if(d.school==='dark')raster(c,'smoke',e.x,e.y,rr*1.8,rr*1.8,t+.21,0,.5);
 c.restore();
}
function field(c,id,data,now,quality=1) {
 const d=Object.hasOwn(descriptors,id)?descriptors[id]:null;
 if(!d||!valid(data.x)||!valid(data.y)||!finite(now)||quality<=0)return false;
 const r=clamp(data.radius??data.rad??18,3,480);
 if(!finite(r)||(finite(data.end)&&data.end<=now))return false;
 c.save();c.translate(data.x,data.y);
 if(data.kind==='meteorWarning'){
  c.fillStyle='rgba(230,45,57,.38)';c.beginPath();c.arc(0,0,r,0,TAU);c.fill();c.restore();return true;
 }
 if(authoredDarkIds.has(id)){
  if(data.kind==='poisonCloud')poisonCloudRaster(c,0,0,r,now,data.end);
  else if(data.kind==='poison')poisonWisp(c,0,0,r,now,.85);
  c.restore();return true;
 }
 const kind=data.kind||'',rects=data.rects?.length?data.rects:null;
 if(rects||['firewall','thornWall','stoneWall','grove'].includes(kind)){
  const w=finite(data.w)?data.w:kind==='firewall'?(data.dx===false?16:2*r):kind==='grove'?2*r:96;
  const h=finite(data.h)?data.h:kind==='firewall'?(data.dx===false?2*r:16):kind==='grove'?2*r:14;
  const boxes=rects?rects.slice(0,3).map(b=>[b.x-data.x,b.y-data.y,b.w,b.h]):kind==='grove'?[[-r,-r,2*r,8],[-r,-r,8,2*r],[r-8,-r,8,2*r]]:[[-w/2,-h/2,w,h]];
  const wallArt=id==='fire:burst'?'wallflame':(id==='earth:thorns'||id==='earth:grove')?'vines':null;
  const duration=id==='earth:grove'?5:4;
  const age=now-(finite(data.start)?data.start:finite(data.end)?data.end-duration:now-duration);
  for(const [x,y,W,H] of boxes){if(![x,y,W,H].every(finite)||W<=0||H<=0)continue;
   if(wallArt){livingWall(c,wallArt,x,y,W,H,now,quality,age);continue;}
   if(id==='earth:wall'){
    c.save();c.beginPath();c.rect(x,y,W,H);c.clip();
    const long=Math.max(W,H),cells=Math.max(1,Math.min(12,Math.ceil(long/13))),step=long/cells,horiz=W>=H;
    for(let i=0;i<cells;i++){const xx=horiz?x+(i+.5)*step:x+W/2,yy=horiz?y+H/2:y+(i+.5)*step;
     const rise=clamp(age/.32);raster(c,'cobble',xx,yy,(horiz?step*1.56:W*1.5)*(.68+.32*rise),(horiz?H*1.8:step*1.56)*(.48+.52*rise),.11+(i%5)*.16,0,.67+.30*rise);}
    c.restore();continue;
   }
   c.save();c.beginPath();c.rect(x,y,W,H);c.clip();
   const n=Math.min(12,Math.max(1,Math.ceil(Math.max(W,H)/22))),sz=Math.max(16,Math.min(W,H)*3.2);
   for(let j=0;j<n;j++){const u=(j+.5)/n;const xx=W>=H?x+W*u:x+W*.5,yy=W>=H?y+H*.5:y+H*u;raster(c,rasterKind(d,'beam'),xx,yy,sz*1.8,sz,now+j*.07,W>=H?0:Math.PI/2,.89);}
   c.restore();
  }
 }else{
  c.beginPath();c.arc(0,0,r,0,TAU);c.clip();
  if(id==='ice:pond'&&kind==='iceTrail'){
   // A translucent crystalline surface over the actual trail point. Starts at
   // its authoritative creation time and dissolves before expiry, never a ring.
   const start=finite(data.start)?data.start:finite(data.born)?data.born:now-.35,
         age=Math.max(0,now-start),fade=finite(data.end)?clamp((data.end-now)/.55):1;
   raster(c,'iceground',0,0,2.13*r,2.13*r,weatherTime('iceground',clamp(age/.26)),noise(hash(Math.round(data.x)+':'+Math.round(data.y)),3)*TAU,fade);
   c.restore();return true;
  }
  if(id==='earth:tree'||id==='earth:flower'){
   // Actual heal field: foliage and warm glints rather than a stone-strike picture.
   const kind=id==='earth:tree'?'healtree':'blossoms';
   raster(c,kind,0,-r*.10,1.90*r,1.90*r,now*.7,0,.95);
   raster(c,'light',0,0,1.42*r,1.42*r,now*.65,0,.30);
   c.restore();return true;
  }
  if(Object.hasOwn(shadowInk,id)){shadowField(c,d,r,now,quality);c.restore();return true;}
  const weather=Object.hasOwn(weatherFields,id)?weatherFields[id]:null;
  if(weather){precip(c,weather,0,0,r,now*(weather==='snowfall'?.77:weather==='rain'?1.15:1),quality,weather==='snowfall'?.93:.92);c.restore();return true;}
  const asset=rasterKind(d),amt=quality<.7?2:4;
  raster(c,asset,0,0,r*1.8,r*1.8,now*.72,0,.36);
  for(let j=0;j<amt;j++){const a=j*TAU/amt+now*.42; raster(c,asset,Math.cos(a)*r*.65,Math.sin(a)*r*.65,Math.min(35,r*.55),Math.min(35,r*.55),now+j*.12,a,.64);}
 }
 c.restore();return true;
}
function shot(c,d,e,p) {
 const dx=e.x-e.ox,dy=e.y-e.oy,L=Math.hypot(dx,dy),theta=Math.atan2(dy,dx);
 const radius=clamp(e.radius??(d.count*2.8),8,480), t=p*.84, decay=Math.max(.12,(1-p)**.55);
 if(e.phase==='warning'){c.save();c.fillStyle='rgba(230,45,57,.38)';c.beginPath();c.arc(e.x,e.y,radius,0,TAU);c.fill();c.restore();return;}
 if(authoredDarkShot(c,d,e,p,radius)||shadowShot(c,d,e,p,radius)||mineralShot(c,d,e,p,radius,decay)||weatherShot(c,d,e,p,radius,decay))return;
 if(e.phase==='charge'){raster(c,rasterKind(d),e.x,e.y,20+14*p,20+14*p,t,0,.48+.4*p);return;}
 if(e.phase==='activate'||e.phase==='stop'||e.phase==='impact'||e.phase==='tick'){
  bloom(c,d,e,p,radius,e.phase);return;
 }
 c.save();alpha(c,decay);
 if(['beam','wave','lash','chain','tether'].includes(d.motion)&&L>1) {
  const points=d.motion==='chain'&&e.points.length?e.points:[[e.x,e.y]];
  let prev=[e.ox,e.oy];
  for(const pt of points){
   const ax=pt[0]-prev[0],ay=pt[1]-prev[1],len=Math.hypot(ax,ay),a=Math.atan2(ay,ax);
   if(len<1){prev=pt;continue;}
   c.save();c.translate(prev[0],prev[1]);c.rotate(a);
   const w=clamp(e.halfWidth??7,2,100),n=Math.min(12,Math.max(1,Math.ceil(len/(w*4+12)))),asset=rasterKind(d,'beam');
   c.beginPath();c.rect(0,-w,len,w*2);c.clip();
   for(let i=0;i<n;i++){const l=len/n;raster(c,asset,l*(i+.5),0,l*1.18,w*2.2,t+i*.074,0,.98);}
   c.restore();prev=pt;
  }
  if(e.phase!=='travel'&&d.motion!=='wave')bloom(c,d,e,p*.8,Math.min(radius,19),e.phase);
 }else if(['bolt','spear','lob','meteor','blink'].includes(d.motion)&&L>1){
  const land=d.motion==='lob'?.72:.53,u=clamp(p/land),h=d.motion==='lob'?30*Math.sin(u*Math.PI):d.motion==='meteor'?48*(1-u):0;
  const xx=e.ox+dx*u,yy=e.oy+dy*u-h,s=(d.motion==='spear'?22:d.motion==='lob'?27:16)*d.scale;
  if(p<land){
   const asset=rasterKind(d,d.motion==='spear'?'beam':'burst');
   raster(c,asset,xx-Math.cos(theta)*s*.32,yy-Math.sin(theta)*s*.32,s*1.54,s*.72,t,theta,.53);
   raster(c,asset,xx,yy,s,s*.80,t+.09,theta,.97);
  }else if(e.phase!=='travel')bloom(c,d,e,(p-land)/(1-land),radius,e.phase);
 }else if(d.motion==='vertical'){
   raster(c,'lightning',e.x,e.y-29,70,25,t,Math.PI/2,.95);bloom(c,d,e,p,radius,e.phase);
 }else bloom(c,d,e,p,radius,e.phase);
 c.restore();
}

function makeLayer({limit=85}={}) {
  const queued=[];let ordinal=0;
  const cap=finite(+limit)?clamp(Math.floor(+limit),8,120):85;
  function play(id,args={}) {
    const d=pick(id),{x,y,at}=args;
    if(!d||!valid(x)||!valid(y)||!finite(at))return false;
    const phase=["cast","travel","charge","warning","impact","tick","activate","stop"].includes(args.phase)?args.phase:"cast";
    const life=clamp(finite(args.life)?args.life:d.life,.10,8);
    const points=Array.isArray(args.points)?args.points.slice(0,5).filter(z=>Array.isArray(z)&&valid(z[0])&&valid(z[1])).map(z=>[z[0],z[1]]):[];
    const links=id==='dark:black'&&Array.isArray(args.links)?args.links.slice(0,256).filter(z=>Array.isArray(z)&&z.length===4&&z.every(valid)).map(z=>z.slice()):[];
    if(queued.length>=cap){const i=queued.findIndex(q=>q.phase!=="warning"&&q.phase!=="charge");if(i<0)return false;queued.splice(i,1);}
    queued.push({id,owner:args.owner,x,y,at,end:at+life,life,phase,ox:valid(args.ox)?args.ox:x,oy:valid(args.oy)?args.oy:y,radius:finite(args.radius)?clamp(args.radius,3,480):undefined,halfWidth:finite(args.halfWidth)?clamp(args.halfWidth,1,100):undefined,points,links,seed:hash(id)^++ordinal});
    return true;
  }
  function paint(c,now,viewport=null) {
    if(!finite(now))return 0;
    let n=0;
    for(let i=queued.length-1;i>=0;i--)if(queued[i].end<=now)queued.splice(i,1);
    for(const e of queued) {
      if(now<e.at)continue;
      const m=(e.radius??24)+52,points=e.points.concat(e.links.flatMap(z=>[[z[0],z[1]],[z[2],z[3]]]));
      if(viewport&&[viewport.x,viewport.y,viewport.span,viewport.high].every(finite)&&(
        Math.max(e.x,e.ox,...points.map(p=>p[0]))+m<viewport.x||
        Math.min(e.x,e.ox,...points.map(p=>p[0]))-m>viewport.x+viewport.span||
        Math.max(e.y,e.oy,...points.map(p=>p[1]))+m<viewport.y||
        Math.min(e.y,e.oy,...points.map(p=>p[1]))-m>viewport.y+viewport.high))continue;
      const d=pick(e.id),v=queued.length>34?Math.min(d.count,6):d.count;
      shot(c,d,{...e,budget:v},clamp((now-e.at)/e.life),e.phase);n++;
    }
    return n;
  }
  return Object.freeze({play,paint,cancel(id,owner){for(let i=queued.length-1;i>=0;i--)if(queued[i].id===id&&queued[i].owner===owner)queued.splice(i,1);},clear(){queued.length=0;},size(){return queued.length;}});
}
const bossThemes = Object.freeze({
  spider:{school:"dark",tone:"#d4acef",pale:"#f6dbff",shade:"#77417a",glyph:"thread",hit:"web"},
  candy:{school:"fire",tone:"#ffab6a",pale:"#ffe4ae",shade:"#9a3f60",glyph:"coal",hit:"sugar"},
  vampire:{school:"dark",tone:"#db85a7",pale:"#fdd2cf",shade:"#643356",glyph:"fang",hit:"bats"},
  dragon:{school:"fire",tone:"#ff884c",pale:"#ffe2a0",shade:"#813143",glyph:"flame",hit:"embers"},
  iceking:{school:"ice",tone:"#84defa",pale:"#d9faff",shade:"#386396",glyph:"shard",hit:"frost"},
  mirror:{school:"volt",tone:"#b1a1f7",pale:"#fbecf3",shade:"#514b7a",glyph:"mirror",hit:"shatter"},
  alien:{school:"ice",tone:"#79e8af",pale:"#dcfbd4",shade:"#1a675d",glyph:"orb",hit:"plasma"},
  teacher:{school:"light",tone:"#fba0bf",pale:"#fff6d2",shade:"#864071",glyph:"needle",hit:"laser"},
  meteor:{school:"fire",tone:"#ff9957",pale:"#fff1b4",shade:"#733b47",glyph:"stone",hit:"embers"},
  puddle:{school:"earth",tone:"#a9dc84",pale:"#e6f9ab",shade:"#496e58",glyph:"droplet",hit:"poison"}
});
const bossAliases={bat:"vampire",snake:"dragon",bone:"iceking",school:"teacher"};
const kindTheme={dragonBreath:"dragon",dragonWind:"dragon",dragonMeteor:"dragon",iceFreeze:"iceking",iceShard:"iceking",iceCone:"iceking",stormBolt:"mirror",stormBurst:"mirror",teacherBeam:"teacher",web:"spider",bat:"vampire",alien:"alien",meteor:"meteor",puddle:"puddle"};
const strips=new Set(["strip","dragonBreath","iceShard","stormBolt","teacherBeam","bossSun"]);
const cones=new Set(["bossCone","iceCone"]);
function zoneTheme(z,defaultTheme){
  const theme=z.candy?"candy":z.source||kindTheme[z.kind]||defaultTheme||"spider";
  const k=bossAliases[theme]||theme;
  return [k,bossThemes[k]||bossThemes.spider];
}
function boss(c,z,{theme="spider",impact=false,progress=0,now=0,rayLength=null,quality=1}={}) {
 if(!z||!valid(z.x)||!valid(z.y)||!finite(z.r)||z.r<=0)return false;
 if(strips.has(z.kind)&&(!finite(z.a)||!finite(z.size)||z.size<=(z.inner??0)))return true;
 if(cones.has(z.kind)&&(!finite(z.a)||!finite(z.halfAngle)||z.halfAngle<=0))return false;
 const [k]=zoneTheme(z,theme),p=clamp(progress),t=.83*(1-p),r=z.r,seed=hash(k+z.kind+Math.round(z.x)+":"+Math.round(z.y));
 const asset=k==='dragon'||k==='meteor'?(strips.has(z.kind)||cones.has(z.kind)?'firejet':'fireburst'):
  k==='iceking'?(z.kind==='iceFreeze'?'icespikes':z.kind==='iceCone'?'blizzard':'frostgust'):k==='mirror'?'lightning':k==='teacher'?'laser':k==='spider'?'web':k==='alien'?'plasma':k==='vampire'?'shadow':k==='candy'?'candy':'poison';
 const n=quality<.7?5:10, num=(d,cap=n)=>Math.max(1,Math.min(cap,Math.ceil(d)));
 c.save();c.translate(z.x,z.y);
 if(impact)alpha(c,Math.min(1,p*1.4));
 // This path is the authoritative hitbox. No glyphs, countdowns, hatching or inner markers.
 if(strips.has(z.kind)){
  const start=z.kind==='bossSun'?(z.inner??0):0,L=z.size-start,W=2*r;
  c.rotate(z.a);c.beginPath();c.rect(start,-r,L,W);
  if(!impact){c.fillStyle='rgba(230,45,57,.38)';c.fill();c.restore();return true;}
  c.clip();
  // Long elemental strands, no identical tiny tiled symbols.
  if(['firejet','lightning','laser'].includes(asset)){
   const count=asset==='laser'?1:3;
   raster(c,asset,start+L*.5,0,L*1.07,W*(asset==='lightning'?3.2:asset==='firejet'?2.17:1.95),t,0,.97);
   for(let i=0;i<count-1;i++){
    const k=i/Math.max(1,count-1),begin=start+L*(.10+k*.36),span=L*(.72-k*.08);
    raster(c,asset,begin+span*.5,(i%2?-.12:.12)*W,span,W*(asset==='lightning'?1.9:1.15+i*.13),t+i*.08+.19,0,.72);
   }
   if(asset==='firejet')raster(c,'sparks',start+L*.78,0,L*.43,W*1.9,t+.12,0,.59);
  }else{
   const count=num(L/(r*3.9+30),12);
   for(let i=0;i<count;i++){const span=L/count,hop=(noise(seed,i)-.5)*span*.36; raster(c,asset,start+(i+.5)*span+hop,(noise(seed,i+82)-.5)*W*.25,span*1.95,W*1.7,t+i*.061,0,1);}
  }
 }else if(cones.has(z.kind)){
  const a=z.a,h=z.halfAngle,steps=Math.ceil(h*2/(Math.PI/120));
  const len=q=>Math.min(r,rayLength?Math.max(0,rayLength(z.x,z.y,q)):r);
  c.beginPath();c.moveTo(0,0);
  for(let i=0;i<=steps;i++){const q=a-h+h*2*i/steps,R=len(q);c.lineTo(Math.cos(q)*R,Math.sin(q)*R);}
  c.closePath();
  if(!impact){c.fillStyle='rgba(230,45,57,.38)';c.fill();c.restore();return true;}
  c.clip();
  // Irregular, overlapping gusts spread from the origin across the sector.
  const rows=quality<.7?11:19;
  for(let i=0;i<rows;i++){
   const q=a-h+(noise(seed,50+i)*.94+.03)*2*h,L=len(q),u=.16+.81*Math.sqrt(noise(seed,200+i)),d=L*u;if(d<4)continue;
   const w=Math.max(40,d*h*(.62+.40*noise(seed,311+i))); raster(c,asset,Math.cos(q)*d,Math.sin(q)*d,L*(.38+.20*noise(seed,401+i)),w,t+noise(seed,20+i)*.24,q+(noise(seed,90+i)-.5)*.32,.76);
   if((asset==='frostgust'||asset==='blizzard')&&i%4===0)raster(c,'shards',Math.cos(q)*d,Math.sin(q)*d,L*.16,w*.48,t+.1+i*.04,q,.61);
  }
 }else{
  const inner=z.kind==='dragonWind'?Math.max(0,z.inner||0):0;
  c.beginPath();c.arc(0,0,r,0,TAU);if(inner>0)c.arc(0,0,inner,0,TAU,true);
  if(!impact){c.fillStyle='rgba(230,45,57,.38)';c.fill();c.restore();return true;}
  c.clip();
  if(z.kind==='dragonWind'){
   const mid=(r+inner)/2,gap=r-inner,phase=1-p;
   // The existing gust is annular. Give it readable funnels over the annulus,
   // not in the safe center, and keep every wisp under the exact existing clip.
   const swirlCount=quality<.7?4:7;
   for(let i=0;i<swirlCount;i++){
    const q=i*TAU/swirlCount+phase*.55,d=mid+(noise(seed,i)-.5)*gap*.14;
    raster(c,'smoke',Math.cos(q)*d,Math.sin(q)*d,gap*1.75,gap*.67,t+i*.071,q+Math.PI/2,.62);
   }
   const count=quality<.7?1:2;
   for(let i=0;i<count;i++){
    const side=i?-1:1,dx=side*mid*.95,dy=(i?-1:1)*gap*.22,h=gap*(i?1.38:1.79);
    raster(c,'tornado',dx,dy-h*.243,gap*1.18,h,weatherTime('tornado',phase)+i*.19,0,i?.88:1);
   }
  }else if(k==='mirror'&&(z.kind==='stormBurst'||z.kind==='bossZone')){
   // Circle interior is the authoritative point-strike footprint.
   const sz=r*1.52,offset=sz*.242;
   raster(c,'cloudbolt',0,-offset,sz,sz,weatherTime('cloudbolt',1-p),0,1);
   if(r>28)precip(c,'rain',0,0,r,t,quality,.42);
  }else if(r<95&&inner===0){
   raster(c,asset,0,0,r*2.13,r*2.13,t,0,1);
   if(k==='meteor'||k==='dragon'){raster(c,'sparks',0,0,r*2.2,r*2.2,t+.10,0,.9);if(z.kind==='dragonMeteor'||z.kind==='meteor'){raster(c,'stoneburst',0,0,r*1.9,r*1.9,weatherTime('stoneburst',1-p),0,.95);
    if(p>.67)raster(c,'cobble',0,0,r*.92,r*.92,weatherTime('cobble',1-p),0,.9);}
   }
   if(asset==='shadow')raster(c,'smoke',0,0,r*2.1,r*2.1,t+.11,0,.55);
  }else{
   const count=asset==='icespikes'?(quality<.7?12:20):Math.min(25,Math.max(9,Math.ceil(r/11)));
   // Natural, jittered clusters. In particular, the ice spikes grow in clumps, not in rows.
   for(let j=0;j<count;j++){
    const q=j*2.39996+(noise(seed,j)-.5)*.47,d=inner+(r-inner)*Math.sqrt((j+.45)/count);
    const dx=Math.cos(q)*d,dy=Math.sin(q)*d;
    const cell=(asset==='icespikes'?r*.45:Math.max(48,r*.47))*(.64+.50*noise(seed,j+91));
    if(asset==='icespikes')raster(c,'frostgust',dx,dy,cell*1.45,cell*1.45,t+noise(seed,j)*.23,0,.54);
    raster(c,asset,dx,dy,cell*1.20,cell*1.25,t+noise(seed,j+12)*.12,asset==='icespikes'?(noise(seed,j+3)-.5)*.17:noise(seed,j)*TAU,.95);
   }
  }
 }
 c.restore();return true;
}
root.NightmareVfxV3=Object.freeze({descriptors,gearDescriptors,makeLayer,field,boss,bossThemes,weatherFields,spriteCount:rasterCount,darkMediaLoaded});
})(globalThis);
