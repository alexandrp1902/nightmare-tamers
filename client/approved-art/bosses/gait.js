/* Stable-body cel composition: one full eight-cel texture per view.
   The exact painted lower poses preserve opposing near/far feet; the upper
   character is one fixed, intact illustration, so staff, head, skirt,
   cloak and backpack can't morph at the half-cycle seam. */
(function(root){
"use strict";
const CUTS={
 iceking:{front:{y:105,mask:[[0,0],[160,0],[160,124],[106,124],[100,112],[90,106],[71,106],[57,112],[53,124],[0,124]]},
          side:{y:115,mask:[[0,0],[160,0],[160,116],[111,116],[105,114],[96,112],[80,119],[66,122],[49,122],[30,119],[0,118]]}},
 mirror:{front:{y:89,mask:[[0,0],[160,0],[160,90],[96,91],[93,96],[77,95],[69,90],[0,90]]},
         side:{y:94,mask:[[0,0],[160,0],[160,93],[100,93],[94,96],[80,96],[69,91],[0,91]]}},
 teacher:{front:{y:102,mask:[[0,0],[160,0],[160,103],[101,103],[96,107],[84,108],[71,105],[57,103],[0,103]]},
          side:{y:105,mask:[[0,0],[160,0],[160,103],[107,103],[103,106],[91,109],[82,110],[70,108],[59,104],[0,103]]}}
};
function mask(c,p){c.beginPath();c.moveTo(...p[0]);for(let i=1;i<p.length;i++)c.lineTo(...p[i]);c.closePath();c.clip()}
// The V3 painted cels are retained byte-for-byte. Only the original
// brown shadow on specifically identified calf regions is translated to
// the skin palette. No pixels move, no outline or footwear geometry changes.
// The masks stop above the sandal straps; the darker far leg stays darker.
const TEACHER_SKIN=[
 [[[60,109],[74,105],[78,109],[66,119],[56,119]],[[91,107],[103,106],[106,120],[96,121]]],
 [[[63,106],[77,105],[78,109],[73,116],[65,117]],[[90,106],[103,106],[102,121],[91,121]]],
 [[[74,106],[89,107],[87,121],[76,121]],[[92,104],[104,104],[106,113],[99,116]]],
 [[[61,109],[77,107],[81,111],[67,119],[56,120]],[[98,107],[110,107],[116,121],[105,120]]],
 [[[60,108],[77,105],[80,111],[67,119],[57,120]],[[86,107],[100,107],[102,121],[85,121]]],
 [[[63,107],[80,106],[82,111],[73,119],[63,117]],[[85,108],[100,107],[102,121],[85,121]]],
 [[[65,106],[80,107],[82,121],[66,121]],[[90,103],[105,102],[108,112],[99,116]]],
 [[[58,108],[75,106],[81,110],[66,120],[56,121]],[[95,107],[108,107],[116,120],[105,121]]]
];
const teacherCache=new WeakMap();
function inside(x,y,poly){let hit=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])hit=!hit}return hit}
function teacherCel(im,frame){
 let frames=teacherCache.get(im);if(!frames){frames=[];teacherCache.set(im,frames)}if(frames[frame])return frames[frame];
 const cv=typeof document!=='undefined'?document.createElement('canvas'):require('@napi-rs/canvas').createCanvas(160,144);
 cv.width=160;cv.height=144;const c=cv.getContext('2d');c.drawImage(im,160*frame,0,160,144,0,0,160,144);
 const id=c.getImageData(0,0,160,144),d=id.data,near=frame<4?(frame===2?0:1):(frame===6||frame===7?1:0);
 // A lazy image can report dimensions before its canvas pixels are
 // available. Never cache an empty lower-body cel: every approved
 // teacher side frame has sandal pixels in rows 120–131.
 let feet=0;
 for(let y=120;y<133;y++)for(let x=45;x<139;x++)if(d[(y*160+x)*4+3]>180)feet++;
 if(feet<20)return null;
 for(let y=105;y<122;y++)for(let x=50;x<119;x++){
  const i=4*(y*160+x),r=d[i],g=d[i+1],b=d[i+2];if(d[i+3]<15||r<27||r-g<8||r-b<14||r>180)continue;
  if((y<108||frame===3&&y<111)&&b>g+3)continue;let leg=inside(x+.5,y+.5,TEACHER_SKIN[frame][near])?near:inside(x+.5,y+.5,TEACHER_SKIN[frame][1-near])?1-near:-1;if(leg<0)continue;
  // Transfer brown shadow onto the original warm skin palette, preserving
  // every pixel's alpha and relative lighting (dark contour untouched).
  const l=.299*r+.587*g+.114*b,t=Math.max(0,Math.min(1,(l-29)/82)),far=leg!==near;
  const strength=Math.min(1,(r-26)/24),nr=(far?124:142)+(far?88:100)*t,ng=(far?82:93)+(far?67:77)*t,nb=(far?61:66)+(far?46:50)*t;
  d[i]=Math.round(r+(nr-r)*strength);d[i+1]=Math.round(g+(ng-g)*strength);d[i+2]=Math.round(b+(nb-b)*strength);
 }
 c.putImageData(id,0,0);frames[frame]=cv;return cv;
}
function draw(c,k,view,im,x,feet,scale,frame){
 const spec=CUTS[k]?.[view];if(!spec||!im)return false;
 frame=((Math.floor(frame)%8)+8)%8;
 const y=spec.y;
 c.save();c.translate(x-80*scale,feet-131*scale);c.scale(scale,scale);
 // Only lower full painted cels change. Keep their precise source pixels,
 // including the painted nearer/farther foot shading, without deformation.
 if(k==='teacher'&&view==='side'){
  const cel=teacherCel(im,frame);
  if(cel)c.drawImage(cel,0,y,160,144-y,0,y,160,144-y);
  else c.drawImage(im,frame*160,y,160,144-y,0,y,160,144-y);
 }
 else{
  c.drawImage(im,frame*160,y,160,144-y,0,y,160,144-y);
  if(k==='mirror'&&view==='side'&&frame===3){
   // Frame 4 has both boots lit in the original paint. Redraw only the
   // far leading leg through the exact silhouette with a depth filter.
   c.save();mask(c,[[90,96],[97,96],[106,106],[116,116],[127,120],[127,133],[90,133],[91,119],[86,108]]);
   c.filter='brightness(64%) saturate(83%)';
   c.drawImage(im,frame*160,y,160,144-y,0,y,160,144-y);c.restore();
  }
 }
 c.save();mask(c,spec.mask);c.drawImage(im,0,0,160,144,0,0,160,144);c.restore();
 c.restore();return true;
}
const api={draw,CUTS,teacherCel,TEACHER_SKIN};root.GaitV3=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
