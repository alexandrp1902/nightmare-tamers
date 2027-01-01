/* Original transparent sprites for the winter nightmare. Decorative only. */
(function(root){
'use strict';
if(typeof root.Image!=='function'||!root.document)return;
const CELL_W=256,CELL_H=112,STRIDE=7;
const src=root.document.currentScript?.src||root.document.baseURI;
let atlas=null;
function warm(){
 if(!atlas&&src){atlas=new root.Image();atlas.src=new URL('winter-snow-atlas-v1.png?v=2',src).href;}
}
const ready=()=>!!(atlas?.complete&&atlas.naturalWidth===1024&&atlas.naturalHeight===704);
const H_ROADS=[[-499,-443,0],[211,279,1],[750,806,2],[1052,1108,3]];
const V_ROADS=[[-274,-221,4],[139,239,5],[550,603,6]];
let mapKey=null,scene=null;
function hash(a,b){
 let n=Math.imul(a|0,0x9e3779b1)^Math.imul(b|0,0x85ebca6b);
 n=Math.imul(n^n>>>16,0x7feb352d);
 n=Math.imul(n^n>>>15,0x846ca68b);
 return (n^n>>>16)>>>0;
}
function overlaps(x,y,rx,ry,o){
 return x+rx>o.x&&x-rx<o.x+o.w&&y+ry>o.y&&y-ry<o.y+o.h;
}
function insideRoad(x,y,room){
 for(const [a,b] of H_ROADS)if(y>a-room&&y<b+room)return true;
 for(const [a,b] of V_ROADS)if(x>a-room&&x<b+room)return true;
 return x<180+room&&(y>-51-room&&y<-17+room||y>470-room&&y<506+room);
}
function assemble(bounds,interiors,solid){
 const entries=[];
 function place(x,y,w,h,dir,cel,alpha,clear){
  // Occupancy checks are for scenery placement only and run once per map.
  const rx=dir?h*.34:w*.44,ry=dir?w*.44:h*.34;
  if(x-rx<bounds.l||y-ry<bounds.u||x+rx>bounds.r||y+ry>bounds.d||
     interiors.some(o=>overlaps(x,y,rx+2,ry+2,o))||
     solid.some(o=>overlaps(x,y,rx+clear,ry+clear,o)))return;
  entries.push(x,y,w,h,dir,cel,alpha);
 }
 function curb(a,b,id,dir,first,last,others){
  for(let side=0;side<2;side++){
   const near=side?b:a,sign=side?1:-1;
   let pos=first+34+hash(id,side)%35;
   for(let k=0;pos<last-24;k++){
    const rnd=hash(id*131+side*31,k),span=67+(rnd>>>10)%48;
    const at=near+sign*(1+(rnd>>>23)%9),h=21+(rnd>>>18)%12;
    if(!others.some(([l,r])=>pos+span*.43>l-7&&pos-span*.43<r+7)){
     const cel=rnd%4;
     place(dir?at:pos,dir?pos:at,span,h,dir,cel,.81+(rnd>>>27)*.004,0);
     // Swept fragments just inside the curb leave the traffic lane visible.
     if(rnd%3===1)place(dir?near-sign*12:pos+13,dir?pos+13:near-sign*12,
                            23+(rnd>>>12)%24,12+(rnd>>>23)%8,dir,8+cel,.51,1);
    }
    pos+=span*.73+22+(rnd>>>7)%45;
   }
  }
 }
 for(const [a,b,id] of H_ROADS)curb(a,b,id,0,bounds.l,bounds.r,V_ROADS);
 for(const [a,b,id] of V_ROADS)curb(a,b,id,1,bounds.u,bounds.d,H_ROADS);
 curb(-51,-17,7,0,bounds.l,139,V_ROADS);
 curb(470,506,8,0,bounds.l,139,V_ROADS);
 // Uneven, separately planted garden patches; no camera-relative tiling.
 for(let j=0,y=bounds.u+39;y<bounds.d-20;j++,y+=71){
  for(let i=0,x=bounds.l+49;x<bounds.r-32;i++,x+=95){
   const rnd=hash(i+43,j+219);
   if(rnd%7<1)continue;
   const dx=x+(rnd>>>7)%67-33,dy=y+(rnd>>>17)%45-22;
   const w=44+(rnd>>>12)%63,h=27+(rnd>>>21)%18;
   if(insideRoad(dx,dy,Math.max(17,w*.18)))continue;
   place(dx,dy,w,h,0,4+rnd%4,.73+(rnd>>>26)*.002,1);
   if(rnd%5<2){
    const sx=dx+(rnd%2?1:-1)*(w*.31+5),sy=dy+(rnd%3?1:-1)*(h*.53+3);
    if(!insideRoad(sx,sy,12))place(sx,sy,19+(rnd>>>9)%24,13+(rnd>>>19)%9,0,8+rnd%4,.54,1);
   }
  }
 }
 return Float32Array.from(entries);
}
function stamp(g,x,y,w,h,dir,cel,alpha){
 g.globalAlpha=alpha;
 const sx=(cel%4)*CELL_W,sy=(cel>>2)*CELL_H;
 if(dir){
  // Separate upright-map footprint cels: same top-left lighting and low
  // horizontal ground relief; never rotate a sideways snowbank.
  const i=cel>=8?4+cel%4:cel%4;
  g.drawImage(atlas,i*112,448,112,256,x-h/2,y-w/2,h,w);
 }else g.drawImage(atlas,sx,sy,CELL_W,CELL_H,x-w/2,y-h/2,w,h);
}
function paintGround(g,cam,bounds,interiors,solid){
 warm();
 if(!ready())return false;
 if(mapKey!==bounds||!scene){scene=assemble(bounds,interiors,solid);mapKey=bounds;}
 const l=cam.x-64,r=cam.x+cam.span+64,u=cam.y-64,d=cam.y+cam.high+64;
 g.save();
 for(let i=0;i<scene.length;i+=STRIDE){
  const x=scene[i],y=scene[i+1];
  if(x>=l&&x<=r&&y>=u&&y<=d)stamp(g,x,y,scene[i+2],scene[i+3],scene[i+4],scene[i+5],scene[i+6]);
 }
 g.restore();
 return true;
}
function paintRoof(g,o){
 if(!ready())return false;
 const key=hash(Math.floor(o.x),Math.floor(o.y)),w=o.w-9,y=o.y+Math.min(16,o.h*.15);
 g.save();
 stamp(g,o.x+w*.30+4,y,w*.63,Math.min(41,o.h*.31),0,12+key%4,.82);
 stamp(g,o.x+w*.69+5,y+4,w*.61,Math.min(39,o.h*.30),0,12+(key>>>8)%4,.80);
 g.restore();
 return true;
}
root.NightmareWinterArt={warm,ready,paintGround,paintRoof};
})(globalThis);
