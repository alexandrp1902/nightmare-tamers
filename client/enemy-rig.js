/* Original articulated, paper-cut enemies. Sprites are rasterized once, not once per frame. */
(function(root){
 'use strict';
 const cache=Object.create(null), failed=Object.create(null);
 const SCALE=3, INK='#241d36', DEEP='#28223b';
 const PI=Math.PI, sin=Math.sin, cos=Math.cos, abs=Math.abs;
 function gradient(c,x0,y0,x1,y1,a,b){
  const g=c.createLinearGradient(x0,y0,x1,y1);g.addColorStop(0,a);g.addColorStop(1,b);return g;
 }
 function finish(c,fill,stroke=INK,lw=1.2){
  if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke()}
 }
 function e(c,x,y,rx,ry,fill,stroke=INK,lw=1.2,tilt=0){
  c.beginPath();c.ellipse(x,y,rx,ry,tilt,0,PI*2);finish(c,fill,stroke,lw);
 }
 function p(c,v,fill,stroke=INK,lw=1.2){
  c.beginPath();c.moveTo(v[0],v[1]);for(let i=2;i<v.length;i+=2)c.lineTo(v[i],v[i+1]);c.closePath();finish(c,fill,stroke,lw);
 }
 function q(c,x,y,w,h,r,fill,stroke=INK,lw=1.2){
  c.beginPath();c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r);c.lineTo(x+w,y+h-r);
  c.quadraticCurveTo(x+w,y+h,x+w-r,y+h);c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r);
  c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.closePath();finish(c,fill,stroke,lw);
 }
 function l(c,x,y,xx,yy,color,w=1.2){
  c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.strokeStyle=color;c.lineWidth=w;c.stroke();
 }
 function dots(c,x,y,w,h,n,a,b,seed){
  let n0=seed>>>0;
  for(let i=0;i<n;i++){
   n0=(Math.imul(n0,1664525)+1013904223)>>>0;const xx=x+(n0/4294967296)*w;
   n0=(Math.imul(n0,1664525)+1013904223)>>>0;const yy=y+(n0/4294967296)*h;
   e(c,xx,yy,i%3?.29:.54,i%3?.27:.37,i%2?a:b,null);
  }
 }
 function eyes(c,x,y,d=8,fill='#f7eab5',iris='#382836',sz=2){
  e(c,x-d/2,y,sz,sz*1.17,fill,INK,.60);e(c,x+d/2,y-.12,sz,sz*1.17,fill,INK,.60);
  e(c,x-d/2+.52,y+.17,sz*.49,sz*.66,iris,null);e(c,x+d/2+.52,y,sz*.49,sz*.66,iris,null);
  e(c,x-d/2+.8,y-.46,.31,.37,'#fff9e7',null);e(c,x+d/2+.8,y-.61,.31,.37,'#fff9e7',null);
 }
 function sprite(w,h,ax,ay,paint){
  const img=typeof root.OffscreenCanvas==='function'?new root.OffscreenCanvas(w*SCALE,h*SCALE):
   root.document&&root.document.createElement('canvas');
  if(!img)throw Error('no raster surface');
  img.width=w*SCALE;img.height=h*SCALE;
  const c=img.getContext('2d');if(!c||typeof c.createLinearGradient!=='function')throw Error('no raster context');
  c.scale(SCALE,SCALE);c.translate(ax,ay);c.lineJoin='round';c.lineCap='round';paint(c);
  return {img,w,h,ax,ay};
 }
 function part(c,s,x,y,a=0,sx=1,sy=1){
  c.save();c.translate(x,y);if(a)c.rotate(a);if(sx!==1||sy!==1)c.scale(sx,sy);
  c.drawImage(s.img,-s.ax,-s.ay,s.w,s.h);c.restore();
 }
 function shadow(c,w,h=3,y=9){
  e(c,0,y,w,h,'rgba(18,15,35,.25)',null);e(c,0,y+.3,w*.72,h*.62,'rgba(18,15,35,.15)',null);
 }
 function limb(fill,hi,boot){
  return sprite(15,19,7,3,c=>{
   q(c,-2.4,-.5,4.8,9.4,2.1,gradient(c,-3,0,3,8,hi,fill));
   l(c,-1.25,1,-1.1,6,hi,.55);
   q(c,-2.7,7,7.35,4,1.6,boot,INK,1);l(c,-1.4,9.55,3.4,9.55,'#e7bca1a5',.68);
  });
 }
 function arm(sleeve,light,skin){
  return sprite(18,14,4,5,c=>{
   q(c,-.7,-2.65,8.8,5.3,2.4,gradient(c,0,-3,7,3,light,sleeve));
   l(c,5,-1.65,5.4,1.45,light,.73);e(c,8.7,0,2.5,2.37,skin,INK,.94);l(c,8.5,.4,9.9,.65,'#35263d9f',.60);
  });
 }
 function sweater(colors,kind,rear=false){
  const {a,b,c:trim}=colors;
  return sprite(28,24,14,6,c=>{
   p(c,[-6,-3,4.8,-3.5,8.4,-.5,8.9,9,5.4,11.5,-7.8,11,-8.1,7.6,-8.4,0],gradient(c,-7,-4,7,10,a,b));
   l(c,-6.6,8.5,5.6,9,trim,.7);dots(c,-5,3,10,5,18,'#f6ded548','#241d364c',52);
   if(rear){
    p(c,[-6.1,-1.4,-4.6,3.1,0,4.9,4.8,3.0,6.1,-1.55,0,-3.1],trim,INK,.78);
    l(c,0,5.53,0,9.66,trim,.59);l(c,-6.7,6.7,-5,6.85,'#fff3dc57',.6);return;
   }
   p(c,[-6,-1.8,-1.5,-3.2,.2,1.5,-2,3.2],trim,INK,.70);p(c,[4.7,-1.7,1,-3.2,.2,1.5,2.9,2.9],trim,INK,.70);
   if(kind==='alien'){q(c,-4.1,1.2,8,5.8,1.45,'#37466c','#c2cee0',.8);e(c,.1,4,1.45,1.45,'#c3f789',null);l(c,-.4,3.45,.75,4.6,'#f1ffd3',.65);}
   else if(kind==='zombie'){q(c,2,4,3.8,3.2,.42,'#b18c77','#35253b',.65);for(let i=0;i<3;i++)l(c,2.3+i,4.4,2.4+i,5.6,'#efe3a9',.47);}
   else if(kind==='mirror'){p(c,[.6,1,2.5,3.6,.6,5.7,-1.4,3.6],'#91e2ed','#323450',.72);l(c,-4.7,6.6,-2.8,7.4,trim,.65);}
   else {q(c,-3,3,6.4,4.2,.8,'#5a2f55','#d18aad',.65);e(c,0,5,1.1,1.1,'#ffde9e',null);}
  });
 }
 function head(kind){
  return sprite(29,29,14,15,c=>{
   if(kind==='alien'){
    e(c,0,-.5,9.6,7.8,gradient(c,-6,-7,7,7,'#ddf9a8','#54aa78'));e(c,-6,-1,1.3,2.3,'#6abc8a',null);
    e(c,-3.6,-.2,2.32,3.05,'#293446','#255544',.8,-.24);e(c,3.6,-.2,2.32,3.05,'#293446','#255544',.8,.24);
    e(c,-4,-1.15,.75,1.02,'#f2fff2',null);e(c,3.25,-1.15,.75,1.02,'#f2fff2',null);
    l(c,-1.75,4.4,2,4.7,'#39526a',.95);
    e(c,-6.4,3.5,1.2,.62,'#a7edb2',null);e(c,6.4,3.5,1.2,.62,'#a7edb2',null);
   }else if(kind==='zombie'){
    e(c,-.55,.15,9.4,8.85,gradient(c,-5,-6,7,6,'#d3d6a0','#8eaa7e'));
    p(c,[-9,-3,-9,-8,-5.6,-10,-2.3,-8.5,1,-11.4,4.5,-9.1,8.8,-8.9,9.5,-4.4,5.1,-5.8,2.4,-4.2,-2,-6,-6.3,-4.6],'#5c4d6d');
    l(c,-7,-7.1,-5,-7.8,'#9882a0',.92);
    e(c,-3.7,.3,2.75,2.4,'#ffffd0','#84745d',.62);e(c,3.2,-.4,2.1,2.4,'#f4eca9','#84745d',.62);
    e(c,-2.75,.75,1.10,1.18,'#413a50',null);e(c,3.45,-.02,.85,1.17,'#413a50',null);
    l(c,-2.5,5.2,2.35,4.55,'#5c4c59',1.25);l(c,-.95,4.8,-.8,6,'#efe6bd',.66);
    dots(c,-7,3,3,3,6,'#a49768','#777e65',11);
   }else {
    const dark=kind==='mirror';
    if(dark)e(c,0,-1,10.3,10.3,gradient(c,-6,-8,7,8,'#8e73ba','#4e326b'));
    else p(c,[-9,-4,-12,-9,-8.1,-8.3,0,-10,8,-8.2,11.9,-9,9.4,-3.5],'#813b69','#392542');
    e(c,0,0,8.45,8.1,gradient(c,-6,-6,6,6,dark?'#edc299':'#f9d4cc',dark?'#c48b78':'#cf8b9c'));
    if(dark)p(c,[-8.8,-2.1,-9.4,-7.3,-6.1,-9.7,-.3,-9.4,7.9,-7.5,9.2,-4.5,5.1,-4.7,3.4,-2.3,2,-5.2,-2.5,-3.1,-5.8,-4.3],'#493657');
    else p(c,[-8.3,-3,-9.4,-6.3,-6.5,-9,0,-9.7,6,-8.7,9.3,-5.7,8.1,-3.5,4.8,-5.5,.2,-3.5,-2.1,-5.8,-5.7,-4.4],'#47334c');
    l(c,-6.1,-7.5,-2,-7.9,dark?'#a87db0':'#9b738e',1);
    eyes(c,0,.15,7.25,dark?'#badfee':'#ffe7a4',dark?'#41315c':'#6e3659',2.05);
    e(c,-5.7,3.65,1.18,.54,dark?'#dfa184':'#eaacb6',null);e(c,5.8,3.65,1.18,.54,dark?'#dfa184':'#eaacb6',null);
    l(c,-1.6,4.45,1.8,4.75,dark?'#71495d':'#8e5767',.84);
    if(!dark){p(c,[-2,4.8,-.2,4.65,-1.3,6.7],'#fff1dc','#815067',.38);p(c,[.5,4.75,2.1,4.7,1.4,6.5],'#fff1dc','#815067',.38);}
   }
  });
 }
 function rearHead(kind){
  const alien=kind==='alien',skeleton=kind==='bone',zombie=kind==='zombie',dark=kind==='mirror';
  const hi=alien?'#c9ef9a':skeleton?'#f4e8bf':zombie?'#a1b283':dark?'#a085c3':'#725572';
  const lo=alien?'#569a73':skeleton?'#c2aa9e':zombie?'#738169':dark?'#463362':'#392840';
  return sprite(29,28,14,15,c=>{
   e(c,-7.9,1,2.15,3.06,lo,INK,.83);e(c,7.9,1,2.15,3.06,lo,INK,.83);
   e(c,0,0,9.35,8.55,gradient(c,-4,-7,5,8,hi,lo));
   if(zombie)p(c,[-8.8,-4.4,-7.1,-7.9,-3,-10,-.6,-8.9,2.9,-11,5.5,-8.6,8.45,-7.1,8.8,-3.2,5.4,-3.9,3.1,-2.6,-1.3,-4.5,-4.8,-3.9],'#574866');
   if(!alien&&!skeleton&&!zombie){
    l(c,-5.15,-3.73,-1.25,-6.35,'#d4a9c6',1.08);l(c,-4.45,6.0,0,7.35,'#c9a2c38d',.65);l(c,0,7.35,4.4,6.15,'#c9a2c38d',.65);
   }else{
    e(c,-2.9,-4.0,3.9,1.16,'#ffffdb63',null);dots(c,-5.8,-1.45,11.5,6.6,24,'#e4e8c0a0','#365b5e5e',26);
   }
  });
 }
 function sideHead(kind){
  const alien=kind==='alien',bone=kind==='bone',zombie=kind==='zombie',mirror=kind==='mirror';
  const hi=alien?'#d4f3a4':bone?'#fff2ce':zombie?'#d2d8a8':mirror?'#ecc19a':'#f7d8c6';
  const lo=alien?'#62af85':bone?'#c7ad9e':zombie?'#869e79':mirror?'#bf8a78':'#ce8d9e';
  const hair=zombie?'#635877':mirror?'#65527f':'#553c55';
  return sprite(28,28,13,14,c=>{
   if(mirror||zombie||(!alien&&!bone))e(c,-1,-1.45,9.27,8.55,gradient(c,-7,-6,7,5,mirror?'#a789c4':'#8f7093',hair));
   e(c,.95,.2,7.26,7.9,gradient(c,-5,-6,7,5,hi,lo));
   e(c,-5.2,.32,2,2.55,lo,INK,.78);l(c,-5.4,-.65,-5.05,.72,'#946f83',.58);
   if(!alien&&!bone)p(c,[-7.95,-3.35,-6.2,-7.2,-3.14,-8.5,.38,-8.9,5.67,-6.93,7.4,-4.95,4.5,-5.15,1.89,-3.8,.9,-5.2,-2.45,-3.4,-5,-3.6],hair,INK,.9);
   if(!alien)p(c,[6.65,-.1,9,.94,7.47,2.3],hi,INK,.72);
   e(c,4.1,-.56,alien?2.7:2.19,alien?3.05:2.41,alien?'#34494f':bone?'#51485d':zombie?'#ffeeaf':'#f5dcba',INK,.77);
   e(c,4.82,-.66,1.04,1.34,alien?'#b6eac2':bone?'#f4d18a':'#4c3858',null);e(c,5.05,-1.1,.35,.51,'#fff6de',null);
   l(c,4.5,4.57,7,4.64,bone?'#87717c':'#795868',.84);
   if(kind==='vampire')p(c,[5,4.85,6.4,4.79,5.52,6.55],'#fff3ce',INK,.41);
   dots(c,-3.2,3.4,5,1.9,8,'#f8dcca9c','#996d81a2',43);
  });
 }
 function buildHumanoid(kind){
  const k=kind==='alien';
  const colors=k?{a:'#8794df',b:'#535b9b',c:'#c7cfda'}:kind==='zombie'?{a:'#a38ba2',b:'#5b506d',c:'#bda5b1'}:
    kind==='mirror'?{a:'#9e80c5',b:'#655093',c:'#bb9ed1'}:{a:'#9c516f',b:'#5b355f',c:'#d589a8'};
  const skin=k?'#a8e3a6':kind==='zombie'?'#a9bd82':kind==='mirror'?'#dfae88':'#edc6c5';
  const extras=k?sprite(12,12,6,9,c=>{l(c,0,0,2.2,-6.2,'#427d71',1.7);e(c,2.3,-6.6,1.95,1.6,'#ded5fc','#596884',.8);e(c,1.8,-7,.55,.5,'#fffbff',null);})
  :kind==='vampire'?sprite(21,27,6,6,c=>{
   p(c,[0,-2,8.7,-.9,11.4,4,13.9,16,10,14,5.6,18,.4,13],gradient(c,1,0,12,14,'#a55275','#532d5d'));
   l(c,3,0,5,11,'#e08fb0',.7);l(c,7,3,9,12,'#6b416e',.76);
  }):null;
  return {kind,torso:sweater(colors,kind),backBody:sweater(colors,kind,true),head:head(kind),back:rearHead(kind),side:sideHead(kind),arm:arm(colors.b,colors.a,skin),
   foot:limb(kind==='zombie'?'#696483':'#484363',kind==='zombie'?'#9a87a3':'#777497',k?'#49567f':'#39324c'),extra:extras};
 }
 function buildBone(){
  const bone='#f6e6ba', shade='#ac9da1';
  const armPart=sprite(20,14,4,5,c=>{
   l(c,1,0,11,.65,INK,4.15);l(c,1,0,11,.65,bone,2.5);e(c,.8,-.15,2,2,bone,INK,.75);
   e(c,11.4,.48,2.2,2,bone,INK,.78);l(c,10.4,2,12.7,1.6,shade,.8);
  });
  return {kind:'bone',arm:armPart,back:rearHead('bone'),side:sideHead('bone'),
   foot:sprite(16,19,7,3,c=>{l(c,0,0,-.6,8.15,INK,4.45);l(c,0,0,-.6,8.15,bone,2.65);e(c,0,0,2.1,2.1,bone,INK,.7);q(c,-2.8,7.1,7.45,3.35,1.23,'#e8d8b2',INK,1.1);l(c,.8,8.15,2.68,8.45,shade,.6);}),
   torso:sprite(26,24,13,6,c=>{
    q(c,-4,6.3,8.2,3.8,1.65,'#cdbfb1',INK,1);l(c,0,-1.3,0,8.8,INK,4);l(c,0,-1.3,0,8.8,bone,2.4);
    for(let i=0;i<3;i++){let s=6-i*.6,y=i*2.18;l(c,-s,y-.24,0,y+1.10,INK,2.34);l(c,0,y+1.10,s,y-.27,INK,2.34);l(c,-s,y-.24,0,y+1.10,'#e6d4b2',1.25);l(c,0,y+1.10,s,y-.27,'#e6d4b2',1.25);}
    for(let i=0;i<3;i++)e(c,0,2.2+i*2.0,.48,.45,'#fbf3c6',null);
   }),
   head:sprite(28,27,14,14,c=>{
    e(c,0,-1.7,9.3,7.8,gradient(c,-7,-7,7,6,'#fff2cc','#cdbbad'));
    e(c,-3.5,-1.1,2.8,2.5,'#50455c',null,.8,-.13);e(c,3.55,-1.15,2.65,2.55,'#443b52',null,.8,.1);
    e(c,-2.8,-1.25,.8,1.00,'#f6cc8f',null);e(c,4.03,-1.35,.75,.91,'#ffe0aa',null);
    p(c,[-1.2,2.3,.35,.25,1.65,2.4],'#806a73',null);
    l(c,-4.7,-7,-2.9,-5.35,shade,.70);l(c,-2.9,-5.35,-.95,-5.75,shade,.62);dots(c,5.5,-4,2.1,2,5,'#c9b4a0','#ead7bf',6);
   }),
   extra:sprite(16,12,8,4,c=>{q(c,-4,-1.5,8,5.6,1.2,'#decba8',INK,1);l(c,-3.45,1.14,3.35,1.14,'#88717a',.86);for(let i=0;i<3;i++)l(c,-1.4+i*1.4,.1,-1.4+i*1.4,2.5,'#ad9590',.58);})};
 }
 function buildSpider(){
  return {
   upper:sprite(17,12,3,5,c=>{l(c,0,0,8.9,-.65,'#352844',4.4);l(c,0,-.15,9,-.80,'#976f99',2.4);l(c,1.4,-.5,5,-.8,'#d6a7ae',.7);e(c,8.6,-.25,1.6,1.6,'#af7d95',INK,.65);}),
   toe:sprite(16,14,3,4,c=>{p(c,[.1,-1.7,8.8,2.2,10,6.2,7.5,4.7,-.6,1.6],gradient(c,1,-1,9,5,'#b582a3','#5c4a79'),INK,1);l(c,2,.5,5.2,2,'#dcabb8',.65);}),
   body:sprite(29,21,15,11,c=>{
    e(c,-.65,0,10.7,7.6,gradient(c,-8,-5,9,6,'#a571af','#554475'));e(c,-2.6,-2.5,6.2,3,'#b48ac580',null);
    p(c,[-1,-5.4,3.1,-2.8,-1.1,1.6,-5.5,-1.7],gradient(c,-6,-4,4,1,'#ffcf9d','#b878a1'),'#8b5d91',.9);
    q(c,-4.4,-3.3,3.2,1.25,.5,'#fff1b9',null);dots(c,-8,-.3,7,4,14,'#e9b6cf69','#2b244969',63);
   }),
   head:sprite(23,18,11,9,c=>{
    e(c,0,0,7.1,5.7,gradient(c,-3,-3,4,4,'#9a78b2','#513d72'));
    e(c,2.7,-1.65,1.65,1.68,'#ffe6a6',INK,.63);e(c,-1.8,-1.78,1.55,1.54,'#ffe6a6',INK,.63);
    e(c,1.25,.9,.98,1.02,'#ffc99f',null);e(c,-2.8,.62,.83,.89,'#ffc99f',null);
    e(c,3.21,-1.7,.67,.87,'#52394f',null);e(c,-1.3,-1.77,.61,.82,'#52394f',null);
    p(c,[-2.5,2.7,-.8,3.95,-1.55,5],'#fff0c7',INK,.6);p(c,[1.8,3,3.1,3.15,2.4,5.15],'#fff0c7',INK,.6);
   }),
   faceBody:sprite(27,27,13,13,c=>{
    e(c,0,0,8.35,9,gradient(c,-3,-6,4,7,'#c694c3','#654d87'));
    e(c,0,-2.9,5.75,4.4,'#d3abce80',null);
    p(c,[0,-6.45,4.1,-3.25,3.5,1.5,0,4.2,-3.5,1.5,-4.1,-3.25],
      gradient(c,-1,-6,1,3,'#ffd6a6','#b57fa8'),'#785982',.78);
    e(c,0,-4.35,1.95,.79,'#fff1c0',null);l(c,-2.95,-2.1,0,0,'#f1b5ab',.57);l(c,0,0,2.95,-2.1,'#f1b5ab',.57);
    dots(c,-5.7,1.35,11.4,3.8,22,'#e2b9d48b','#563b8181',73);
   }),
   faceHead:sprite(24,20,12,9,c=>{
    e(c,-6.15,.3,1.77,2.78,'#9174a6','#553c72',.76);e(c,6.15,.3,1.77,2.78,'#9174a6','#553c72',.76);
    e(c,0,-.55,7.05,5.6,gradient(c,0,-5,0,5,'#b997c5','#5d467e'));
    eyes(c,0,-1.75,6.9,'#ffe7ab','#553d54',1.81);
    e(c,-1.44,1.02,.84,.81,'#ffc99f',null);e(c,1.44,1.02,.84,.81,'#ffc99f',null);
    p(c,[-3.75,2.55,-1.6,3.55,-2.6,5.6],'#fff0ce','#745779',.58);
    p(c,[3.75,2.55,1.6,3.55,2.6,5.6],'#fff0ce','#745779',.58);
   }),
   rearBody:sprite(27,29,13,13,c=>{
    e(c,0,.3,8.95,9.65,gradient(c,-4,-6,5,8,'#a67db8','#573f77'));
    e(c,0,-2.55,7.05,6.45,'#b58cc574',null);
    p(c,[0,-6.15,4.8,-.6,4.15,3.8,0,7,-4.15,3.8,-4.8,-.6],
      gradient(c,-1,-5,1,7,'#f1a78d','#af73a8'),'#785687',.86);
    e(c,0,-.55,1.4,2.55,'#ffe1a4',null);
    l(c,-3.1,3.2,0,5.65,'#d792b0',.68);l(c,0,5.65,3.1,3.2,'#d792b0',.68);
    l(c,-7.05,-.25,-5.2,3.4,'#c493c2',.68);l(c,7.05,-.25,5.2,3.4,'#c493c2',.68);
    dots(c,-6.0,-3.2,12.05,5.6,29,'#e6b9d260','#3e315775',24);
   }),
   rearHead:sprite(23,18,11,9,c=>{
    e(c,0,-.55,6.12,5.05,gradient(c,0,-5,0,4,'#986eae','#593f77'));
    e(c,0,-2.0,4.05,1.6,'#bf9ac169',null);
    l(c,-4.2,-2.2,-2.1,-3.3,'#d5add1',.74);l(c,4.2,-2.2,2.1,-3.3,'#d5add1',.74);
    l(c,-2.0,2.35,-.6,3.55,'#ab7cb5',.68);l(c,2.0,2.35,.6,3.55,'#ab7cb5',.68);
   })};
 }
 function buildBat(){
  return {
   wing:sprite(27,25,4,11,c=>{
    p(c,[0,0,6,-6,15,-7.8,20,-7.2,18.1,-2.85,19.3,4.1,15.8,2.7,12.6,6.8,9.1,4.8,6.35,7.7,4.35,4.6,.25,2.4],
      gradient(c,2,-8,12,8,'#bb8cbc','#695387'),'#392c52',1.35);
    l(c,2,1,16.3,-6.55,'#d4a8c9',1);l(c,6,.7,12.65,6.1,'#aa80b5',.79);l(c,9.1,-.3,18.35,3.2,'#a77db1',.67);
    dots(c,7,-3,6,4,9,'#f1c8ce70','#4d335960',8);
   }),
   ear:sprite(10,13,5,9,c=>{p(c,[-3,1,-2.4,-5.8,2.1,-8,3.5,1],gradient(c,-2,-6,2,0,'#b98eb2','#705183'),'#322842',1);p(c,[-1,-.3,-.8,-4.9,1.5,-5.7,2.1,.2],'#d995a4',null);}),
   body:sprite(21,18,10,9,c=>{e(c,0,0,6.6,5.15,gradient(c,-4,-3,4,4,'#9480b1','#56426d'));e(c,0,1,3.2,2.5,'#9f83b2',null);l(c,-1.65,2.8,1.55,2.7,'#ccb2c2',.55);}),
   back:sprite(21,18,10,9,c=>{e(c,0,0,6.25,4.8,gradient(c,-3,-3,3,3,'#a78abb','#58426f'));l(c,-3.5,-.6,-.25,1.45,'#c2a3c2',.82);l(c,-.25,1.45,3.45,-.6,'#c2a3c2',.82);dots(c,-3.6,-2,7,4,17,'#d9bad470','#3e2d525e',21);}),
   head:sprite(21,18,10,9,c=>{e(c,0,0,6.2,4.8,gradient(c,-3,-3,4,3,'#a78abb','#665282'));eyes(c,0,-.3,5.65,'#ffe4a5','#583950',1.43);p(c,[-1.8,2,-.5,3.7,.45,2.15,1.9,3.6,2.3,1.85],'#fff1cf','#684b71',.46);})
  };
 }
 function buildSnake(){
  return {
   coil:sprite(21,17,10,8,c=>{
    e(c,0,0,7.45,4.8,gradient(c,-3,-5,4,5,'#bde38d','#3f926f'),'#26574e',1.15);
    p(c,[-4.2,-2.8,-1.55,-3.9,1.8,-3.5,4.4,-2.1,1.1,-1.0,-2.2,-1.4],'#e6e9a0a3',null);
    l(c,-3.4,2.15,3.5,2.20,'#5cb181',.66);dots(c,-4,-1.25,7,3,15,'#d5eca16b','#25655372',73);
   }),
   head:sprite(29,24,14,12,c=>{
    e(c,0,0,9.5,6.55,gradient(c,-5,-5,6,5,'#daf295','#61ad77'),'#285b52',1.23);
    e(c,4.5,2,3.5,2.7,'#a7d69a','#428569',.66);
    e(c,-2.55,-1.33,2.24,2.52,'#fff4ad','#395849',.72);e(c,3.4,-1.7,2.0,2.24,'#fff4ad','#395849',.69);
    e(c,-1.87,-1.35,.61,1.34,'#3c5346',null);e(c,3.93,-1.77,.53,1.27,'#3c5346',null);
    e(c,7.4,1.25,.63,.52,'#346556',null);l(c,4.8,3.1,7.8,2.92,'#526958',.77);
   }),
   tongue:sprite(16,12,3,6,c=>{l(c,0,0,8,-.32,'#7e496a',1.85);l(c,.35,-.05,8,-.32,'#d88ca5',.92);l(c,7.4,-.4,11,-2.5,'#da8fa5',.86);l(c,7.4,-.3,11,1.65,'#da8fa5',.86);})
  };
 }
 function buildHand(){
  return {
   cuff:sprite(18,17,8,8,c=>{q(c,-5.3,-4.1,10.5,8.5,2.5,gradient(c,-3,-3,4,3,'#6ea9c3','#4e668e'));l(c,-3.65,-2.6,3.2,-2.65,'#bcebf0',.80);l(c,-3.3,2.65,4,2.65,'#36547c',.70);e(c,1.65,.1,1.47,1.24,'#ffd895','#54708d',.83);}),
   palm:sprite(25,24,12,11,c=>{
    q(c,-7.65,-5.8,14.6,12.1,4.1,gradient(c,-6,-5,7,6,'#fff3da','#d1abc0'),'#4d3e60',1.3);
    l(c,-5.4,-2.8,-3.2,-.25,'#ad89a7',.79);l(c,-4.5,2.55,-2.9,3.80,'#aa81a3',.79);
    e(c,2.1,.8,2.5,2.2,'#eccbd0','#ab87a7',.65);p(c,[2,-.55,3.08,.82,2.14,2.25,1,.9],'#fdf0cb',null);
    dots(c,-5,-3,5,5,13,'#936c9559','#fffbef9f',48);
   }),
   upper:sprite(17,13,4,6,c=>{q(c,-1.05,-2.1,8.0,4.35,1.75,gradient(c,0,-2,5,2,'#fff3d9','#d2b2c6'),'#5c4769',.94);l(c,4.7,-1.35,4.75,.8,'#c79ebb',.61);}),
   finger:sprite(15,12,4,6,c=>{q(c,-1.4,-1.55,7.75,3.55,1.45,gradient(c,0,-2,4,2,'#fff6dc','#d6b2c8'),'#594568',.91);e(c,4.35,.05,.92,.52,'#f7e5d7',null);})
  };
 }
 function paintHuman(c,a,t,walk,attack,phase,pose){
  const step=sin(t*(a.kind==='zombie'?8.3:12.5)+phase), wobble=sin(t*4.8+phase);
  const gait=step*walk, lift=abs(gait)*-.65+wobble*.34, leans=a.kind==='zombie'?.10:.045;
  const bone=a.kind==='bone', alien=a.kind==='alien', vampire=a.kind==='vampire', rear=pose===2, side=pose===1;
  const bodyA=wobble*leans-attack*.08,spread=side?.65:1;
  if(vampire){part(c,a.extra,-3,lift,-.43+gait*.15,-1,1);part(c,a.extra,2,lift,.33+gait*.15);}
  part(c,a.foot,-3.7*spread,2.15+lift+gait*.86,-gait*.24,1,1-walk*.04);
  part(c,a.foot,3.5*spread,2.18+lift-gait*.88,gait*.24);
  part(c,a.arm,-5.3*spread,-2.6+lift,(a.kind==='zombie'?-.31:-.74)+gait*.36+attack*.48,-1,.94);
  part(c,rear&&a.backBody?a.backBody:a.torso,0,-2.85+lift,bodyA,side?.86:1,1);
  part(c,a.arm,5.2*spread,-2.45+lift,(a.kind==='zombie'?.34:.78)-gait*.42-attack*.92,1,1);
  if(bone&&!rear)part(c,a.extra,.25,-4.83+lift+attack*.72-wobble*.49,wobble*.05+attack*.14);
  if(alien)part(c,a.extra,1.35,-16.8+lift,wobble*.34-gait*.21+attack*.12);
  part(c,rear?a.back:side?a.side:a.head,(side?1.95:.41)+attack*.85,-10.25+lift,wobble*.074+gait*.032+attack*.10);
 }
 function paintSpider(c,a,t,walk,attack,phase){
  const lift=sin(t*4.2+phase)*.55-attack*.65;
  for(let side=-1;side<=1;side+=2){
   for(let i=0;i<4;i++){
    const g=sin(t*14+phase+i*2.12+(side<0?PI:0))*walk;
    const angle=(-1.15+i*.63)+g*.29+attack*(i===0?-.26:.01);
    const yy=1.34+i*1.25+lift+(side<0?-.43:0),xx=side*(3.1-i*.48);
    part(c,a.upper,xx,yy,angle*side,side,.91);
    part(c,a.toe,xx+side*cos(angle)*7.3,yy+sin(angle)*7.3,(angle*.45+.64+g*.22)*side,side,.92);
   }
  }
  part(c,a.body,-3.1,-1.6+lift,.04*sin(t*6+phase));
  part(c,a.head,5.75+attack*1.5,-.8+lift,attack*.18);
 }
 function paintSpiderUpright(c,a,t,walk,attack,phase,rear){
  const bob=sin(t*4.2+phase)*.48, toward=rear?-1:1, grow=attack*toward;
  const bias=rear?-.55:-1.38;
  // Each joint is laid out around the body axis. Only the individual
  // segments flex; the world/canvas and the entire spider stay upright.
  for(let side=-1;side<=1;side+=2){
   for(let i=0;i<4;i++){
    const g=sin(t*14+phase+i*2.18+(side<0?PI:0))*walk;
    const angle=-.86+i*.52+g*.23+grow*(.04+i*.05);
    const xx=side*(3.15+sin(i*PI/3)*1.20),yy=bias+i*3.14+bob-4.15;
    const length=7.65+g*.74;
    part(c,a.upper,xx,yy,angle*side,side,1);
    part(c,a.toe,xx+side*cos(angle)*length,yy+sin(angle)*length,(angle*.61+.21+g*.20)*side,side,.93);
   }
  }
  if(rear){
   part(c,a.rearHead,0,-8.05+bob+grow*1.78);
   part(c,a.rearBody,0,-.30+bob+grow*.55,0,1+attack*.04,1-attack*.055);
  }else{
   part(c,a.faceBody,0,-4.15+bob+grow*.58,0,1+attack*.055,1-attack*.05);
   part(c,a.faceHead,0,3.58+bob+grow*1.62,0,1+attack*.025,1+attack*.073);
  }
 }
 function paintBat(c,a,t,walk,attack,phase,pose){
  const beat=sin(t*(walk?19:13)+phase), up=-8+beat*1.75;
  part(c,a.wing,-2,up,.30-beat*.45-attack*.37,-1,1-beat*.10);
  part(c,a.wing,2,up,-.30+beat*.45+attack*.37,1,1-beat*.10);
  part(c,a.body,0,up+2,.08*beat);
  part(c,a.ear,-3.25,up-3.35,beat*.12,-1);
  part(c,a.ear,3.15,up-3.38,-beat*.12);
  part(c,pose===2?a.back:a.head,attack*1.25+(pose===1?1.27:0),up-.28,beat*.075+attack*.12,pose===1?.88:1);
 }
 function paintSnake(c,a,t,walk,attack,phase){
  const freq=walk?9.1:4.5;
  for(let i=6;i>=0;i--){
   const a0=t*freq+phase-i*.70, scale=1-i*.074;
   part(c,a.coil,sin(a0)*(3.8+walk*1.7)-(i*.66),-3.55+i*2.17,cos(a0)*.23,scale,scale);
  }
  const shift=sin(t*freq+phase)*2.65;
  if(attack>.16)part(c,a.tongue,shift+6.57+attack*2,-4.35,.14*sin(t*24+phase),Math.max(.37,attack));
  part(c,a.head,shift+attack*1.65,-7.05-attack*.26,.1*sin(t*7+phase)+attack*.12);
 }
 function paintHand(c,a,t,walk,attack,phase){
  const tilt=sin(t*11+phase)*.095*walk+attack*.22,lift=-abs(sin(t*10+phase))*walk*.83;
  part(c,a.cuff,-6.25,1.75+lift,tilt-.24,.91,.92);
  for(let i=0;i<4;i++){
   const f=sin(t*13+phase+i*1.55), theta=-.68+i*.45+f*.24*walk-attack*.27;
   const x=4.45+i*.2,y=-3.25+i*2.38+lift;
   part(c,a.upper,x,y,theta,.84,.94);
   part(c,a.finger,x+cos(theta)*5.1,y+sin(theta)*5.1,theta*.63+.34+f*.24*walk+attack*.30,.82,.97);
  }
  part(c,a.palm,-1.35,lift,tilt);
  part(c,a.upper,-.2,4.1+lift,.92+tilt,.83,1);
  part(c,a.finger,2.4,7.65+lift,1.25+tilt-attack*.50,.76,.96);
 }
 function known(kind){
  return kind==='spider'||kind==='bat'||kind==='hand'||kind==='snake'||kind==='bone'||kind==='skeleton'||
   kind==='alien'||kind==='vampire'||kind==='zombie'||kind==='mirror';
 }
 function get(kind){
  if(kind==='skeleton')kind='bone';
  if(cache[kind])return cache[kind];
  if(failed[kind]||!known(kind))return null;
  try{
   return cache[kind]=kind==='spider'?buildSpider():kind==='bat'?buildBat():kind==='snake'?buildSnake():
    kind==='hand'?buildHand():kind==='bone'?buildBone():buildHumanoid(kind);
  }catch(e){failed[kind]=true;return null;}
 }
 function warm(kind){
  if(typeof kind==='string')return !!get(kind);
  get('spider');get('bat');get('hand');get('vampire');get('snake');
  get('bone');get('zombie');get('mirror');get('alien');
 }
 function draw(ctx,o){
  if(!ctx||typeof ctx.drawImage!=='function'||!o||!known(o.kind))return false;
  const a=get(o.kind);if(!a)return false;
  const t=Number.isFinite(o.now)?o.now:0,phase=Number.isFinite(o.phase)?o.phase:0;
  const walk=o.moving?1:0,attack=o.attack===true?1:Number.isFinite(o.attack)?Math.max(0,Math.min(1,o.attack)):0;
  const kind=o.kind;
  const left=o.dir==='left'||o.dir<0||(o.dir&&o.dir.x<0),up=o.dir==='up',down=o.dir==='down';
  const pose=up?2:down?0:1;
  ctx.save();ctx.translate(Number.isFinite(o.x)?o.x:0,Number.isFinite(o.y)?o.y:0);
  if(left)ctx.scale(-1,1);
  shadow(ctx,kind==='spider'?16:kind==='snake'?12.1:kind==='hand'?13.6:kind==='bat'?12.5:10.5);
  if((up||down)&&(kind==='snake'||kind==='hand'))ctx.rotate(up?-PI/2:PI/2);
  if(kind==='spider'){
   if(up||down)paintSpiderUpright(ctx,a,t,walk,attack,phase,up);
   else paintSpider(ctx,a,t,walk,attack,phase);
  }
  else if(kind==='bat')paintBat(ctx,a,t,walk,attack,phase,pose);
  else if(kind==='snake')paintSnake(ctx,a,t,walk,attack,phase);
  else if(kind==='hand')paintHand(ctx,a,t,walk,attack,phase);
  else paintHuman(ctx,a,t,walk,attack,phase,pose);
  ctx.restore();
  return true;
 }
 root.NightmareEnemyRig={draw,warm};
}(typeof window!=='undefined'?window:globalThis));
