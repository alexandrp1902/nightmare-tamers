/* Local candidate, opt-in art-only mapping. Never substitutes Candy for Dracula. */
(function(root){
'use strict';
const items=root.APPROVED_MOB_ART||{},base='approved-art/',cache=new Map();
const roleArt={spider:['wasp-stinger','stag-beetle'],bat:['beam-pumpkin','halloween-vampire'],snake:['spitting-cobra','swamp-crocodile'],bone:['ember-imp','marsh-troll'],mirror:['shadow-footballer','yard-hound'],alien:['tall-alien','walking-octopus'],school:['blackboard-shadow','hallway-ghost']};
const side={'candy-thief':.88,'halloween-vampire':.84,'ember-imp':.82,'marsh-troll':2.20,'shadow-footballer':.88,'tall-alien':1.04},front={'ember-imp':.82,'marsh-troll':1.16,'candy-thief':1.04,'halloween-vampire':.96};
const bossCycle={spider:1.24,dragon:1.56,iceking:2.20,mirror:1.20,teacher:1.36};
// Approved cels preserve their aspect and gait. Standing, rear rig and
// attack sheets were painted at different resolutions; normalize each
// source family once, about its authored ground pivot, not per animation frame.
const bossScale={spider:.85,dragon:1.32,iceking:1.28,mirror:1,teacher:1.28};
const bossAttackScale={dragon:.82,iceking:.667,mirror:.53,teacher:.66};
const rearBoss={dragon:[.78,18],iceking:[.72,18],mirror:[.75,8],teacher:[.79,13]};
function drawLegacyBoss(ctx,kind,o){
 const spec=rearBoss[kind],art=kind==='teacher'?root.NightmareSchool:root.NightmareBossArt;
 if(!spec||!art?.draw)return false;
 const [scale,pivot]=spec;
 ctx.save();ctx.translate(o.x,o.y+9);ctx.scale(scale,scale);ctx.translate(-o.x,-o.y-pivot);
 try{return !!art.draw(ctx,o)}finally{ctx.restore()}
}
function sprite(path){if(!cache.has(path)){const im=new Image();im.src=base+path;cache.set(path,im)}const im=cache.get(path);return im.complete&&im.naturalWidth?im:null}
function selectMob(theme,m){return roleArt[theme]?.[m.ranged?0:m.elite?1:-1]||null}
const frac=x=>((x%1)+1)%1;
function mobPath(k,mode){if(mode==='side'&&side[k])return k==='marsh-troll'?'mobs/gait-v7/side-marsh-troll.png':'mobs/gait-v5/'+k+'.png';if(mode==='front'&&front[k])return 'mobs/gait-'+(['candy-thief','halloween-vampire'].includes(k)?'v7':'v6')+'/front-'+k+'.png';return null}
function drawMob(ctx,key,o){
 const m=items[key];if(!m)return false;
 // No rear-facing cels exist for these approved mob sheets. Reuse the
 // approved front cel for up rather than morphing into another species.
const sheet=sprite(m.sheet);if(!sheet&&key!=='candy-thief')return false;
 const mode=o.dir==='left'||o.dir==='right'?'side':'front',attack=!!o.attack,p=Number(o.attackProgress)||0,alt=mobPath(key,mode);
 const n=mode==='side'&&key==='marsh-troll'?8:4,cy=(mode==='side'?side[key]:front[key])||4/m.fps;
 let frame=o.moving?Math.floor(frac((o.now||0)/cy)*n):0,row=mode==='side'?1:0,im=sheet;
 if(attack){row=2;frame=Math.min(3,Math.floor(Math.max(0,p)*4))}
 else if(alt){let file=alt;if(key==='marsh-troll'&&mode==='side'&&frame%2)file='mobs/gait-v7/side-marsh-troll-between.png';const a=sprite(file);if(a){im=a;row=0;if(key==='marsh-troll'&&mode==='side')frame=Math.floor(frame/2)}else if(key!=='candy-thief')return false;}
 else frame%=4;
 // Candy never falls through to the unrelated polygon renderer. Prefer its
 // authored gait, then the same directional base cel; the baked idle
 // raster is independent of PNG decoding/network and also works on resume.
 if(key==='candy-thief'){
  if(!im||im.naturalWidth<640||im.naturalHeight<(row+1)*144){
   const alternate=alt?sprite(alt):null;
   if(alternate&&alternate.naturalWidth>=640&&alternate.naturalHeight>=144){im=alternate;row=0;frame=0}
   else if(sheet&&sheet.naturalWidth>=640&&sheet.naturalHeight>=432){im=sheet;row=mode==='side'?1:0;frame=0}
   else return !!root.NightmareCandyRaster?.draw(ctx,o);
  }
 }
 const scale=(o.bossSize ? (key==='candy-thief'?.63:.55) : .34)*m.scale;
 const air=attack?0:key==='beam-pumpkin'?([0,12,25,13][frame%4]||0):key==='wasp-stinger'?6+2.5*Math.sin((o.now||0)*2*Math.PI*1.65):['blackboard-shadow','hallway-ghost'].includes(key)?([5,10,13,8][frame%4]||0):0;
 ctx.save();ctx.translate(o.x,o.y+7-air*scale);if(o.dir==='left')ctx.scale(-1,1);
 if(o.flash)ctx.filter='brightness(1.4)';
 ctx.drawImage(im,frame*160,row*144,160,144,-80*scale,-133*scale,160*scale,144*scale);
 ctx.restore();return true
}
// Exact alpha bounding boxes of the approved Spider Nightmare frames.
 // Keep the visible silhouette and ground pivot fixed; transparent cell
 // padding must never change its on-screen size during a state transition.
const spiderBounds={
 front:[[27,24,136,132],[24,28,137,132],[31,20,136,132],[25,30,137,132]],
 side:[[24,29,141,132],[12,29,152,132],[20,26,147,132],[15,27,153,132]],
 attack:[[3,10,108,108],[3,18,109,109],[4,7,109,108]]
};
const spiderRear=new Map(),SPIDER_W=66,SPIDER_H=60;
function spiderRearFrame(o,frame){
 // The approved rear-facing rig provides the missing back gait; render each
 // phase once then crop the alpha silhouette, not its procedural shadow.
 const key=o.attack?'attack':o.moving?'walk'+frame:'idle';
 if(spiderRear.has(key))return spiderRear.get(key);
 const c=document.createElement('canvas');c.width=c.height=160;
 const g=c.getContext('2d',{willReadFrequently:true});
 if(!root.NightmareBossArt?.draw?.(g,{kind:'spider',x:80,y:100,dir:'up',now:frame*.31,moving:!!o.moving&&!o.attack,attack:o.attack||null}))return null;
 const a=g.getImageData(0,0,160,160).data;
 let l=160,u=160,r=0,b=0;
 for(let y=0;y<160;y++)for(let x=0;x<160;x++)if(a[(y*160+x)*4+3]>179){l=Math.min(l,x);u=Math.min(u,y);r=Math.max(r,x+1);b=Math.max(b,y+1)}
 if(r<=l||b<=u)return null;
 const value={im:c,box:[l,u,r,b],offsetX:0,offsetY:0};spiderRear.set(key,value);return value;
}
function drawSpider(ctx,o){
 const frame=o.moving&&!o.attack?Math.floor(frac((o.now||0)/bossCycle.spider)*4):0;
 const side=o.dir==='left'||o.dir==='right';
 const dir=side?'side':'front';
 let src;
 if(o.dir==='up'){
  src=spiderRearFrame(o,frame);
  if(!src)return false;
 }else if(o.attack){
  const row=side?1:0,im=sprite('bosses/spider-original.png');if(!im)return false;
  src={im,box:spiderBounds.attack[row],offsetX:0,offsetY:112*row};
 }else{
  const im=sprite('bosses/spider-'+dir+'.png');if(!im)return false;
  src={im,box:spiderBounds[dir][frame],offsetX:160*frame,offsetY:0};
 }
 const [l,u,r,b]=src.box;
 ctx.save();ctx.translate(o.x,o.y+9);if(o.dir==='left')ctx.scale(-1,1);
 if(o.flash)ctx.filter='brightness(1.4)';
 ctx.drawImage(src.im,src.offsetX+l,src.offsetY+u,r-l,b-u,-SPIDER_W/2,-SPIDER_H,SPIDER_W,SPIDER_H);
 ctx.restore();return true;
}
function drawBoss(ctx,kind,o){
 if(kind==='spider')return drawSpider(ctx,o);
 if(kind==='candy'){return drawMob(ctx,'candy-thief',{...o,bossSize:true,attackProgress:o.attack?Math.max(0,Math.min(1,1-(o.attackAt-o.now)/3)):0})}
 if(kind==='alien')return !!root.NightmareApprovedSaucer?.draw?.(ctx,{...o,kind:'alien'});
 if(!bossCycle[kind])return false;
 if(o.dir==='up'&&drawLegacyBoss(ctx,kind,o))return true;
 const mode=o.dir==='left'||o.dir==='right'?'side':'front';
 const is8=['iceking','mirror','teacher'].includes(kind),body=sprite('bosses/'+kind+'-'+mode+(is8?'-8':'')+'.png');if(!body)return drawLegacyBoss(ctx,kind,o);
 const scale=.50*bossScale[kind],frame=o.moving&&!o.attack?Math.floor(frac((o.now||0)/bossCycle[kind])*(is8?8:4)):0;
 ctx.save();ctx.translate(o.x,o.y+9);if(o.dir==='left')ctx.scale(-1,1);
 if(o.flash)ctx.filter='brightness(1.4)';
 if(o.attack){
  const still=sprite('bosses/'+kind+'-original.png'),a=bossAttackScale[kind];
  if(!still){ctx.restore();return drawLegacyBoss(ctx,kind,o)}
  ctx.drawImage(still,0,112,112,112,-56*a,-108*a,112*a,112*a);
 }
 else if(is8&&root.GaitV3)root.GaitV3.draw(ctx,kind,mode,body,0,0,scale,frame);
 else ctx.drawImage(body,frame*160,0,160,144,-80*scale,-131*scale,160*scale,144*scale);
 ctx.restore();return true
}
function warm(theme){if(theme==='spider')for(const name of ['spider-front','spider-side','spider-original'])sprite('bosses/'+name+'.png');for(const key of [...(roleArt[theme]||[]),...(theme==='bat'?['candy-thief']:[])]){sprite(items[key].sheet);for(const mode of ['front','side']){const p=mobPath(key,mode);if(p)sprite(p)}if(key==='marsh-troll')sprite('mobs/gait-v7/side-marsh-troll-between.png')}}
root.NightmareApprovedArt={selectMob,drawMob,drawBoss,warm,roleArt};
})(globalThis);
