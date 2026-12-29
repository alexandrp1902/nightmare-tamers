/* Local candidate, opt-in art-only mapping. Never substitutes Candy for Dracula. */
(function(root){
'use strict';
const items=root.APPROVED_MOB_ART||{},base='approved-art/',cache=new Map();
const roleArt={spider:['wasp-stinger','stag-beetle'],bat:['beam-pumpkin','halloween-vampire'],snake:['spitting-cobra','swamp-crocodile'],bone:['ember-imp','marsh-troll'],mirror:['shadow-footballer','yard-hound'],alien:['tall-alien','walking-octopus'],school:['blackboard-shadow','hallway-ghost']};
const side={'candy-thief':.88,'halloween-vampire':.84,'ember-imp':.82,'marsh-troll':2.20,'shadow-footballer':.88,'tall-alien':1.04},front={'ember-imp':.82,'marsh-troll':1.16,'candy-thief':1.04,'halloween-vampire':.96};
const bossCycle={spider:1.24,dragon:1.56,iceking:2.20,mirror:1.20,teacher:1.36};
const bossScale={spider:.85,dragon:1.0,iceking:1,mirror:1,teacher:1};
function sprite(path){if(!cache.has(path)){const im=new Image();im.src=base+path;cache.set(path,im)}const im=cache.get(path);return im.complete&&im.naturalWidth?im:null}
function selectMob(theme,m){return roleArt[theme]?.[m.ranged?0:m.elite?1:-1]||null}
const frac=x=>((x%1)+1)%1;
function mobPath(k,mode){if(mode==='side'&&side[k])return k==='marsh-troll'?'mobs/gait-v7/side-marsh-troll.png':'mobs/gait-v5/'+k+'.png';if(mode==='front'&&front[k])return 'mobs/gait-'+(['candy-thief','halloween-vampire'].includes(k)?'v7':'v6')+'/front-'+k+'.png';return null}
function drawMob(ctx,key,o){
 const m=items[key];if(!m||o.dir==='up')return false;const sheet=sprite(m.sheet);if(!sheet)return false;
 const mode=o.dir==='left'||o.dir==='right'?'side':'front',attack=!!o.attack,p=Number(o.attackProgress)||0,alt=mobPath(key,mode);
 const n=mode==='side'&&key==='marsh-troll'?8:4,cy=(mode==='side'?side[key]:front[key])||4/m.fps;
 let frame=o.moving?Math.floor(frac((o.now||0)/cy)*n):0,row=mode==='side'?1:0,im=sheet;
 if(attack){row=2;frame=Math.min(3,Math.floor(Math.max(0,p)*4))}
 else if(alt){let file=alt;if(key==='marsh-troll'&&mode==='side'&&frame%2)file='mobs/gait-v7/side-marsh-troll-between.png';const a=sprite(file);if(!a)return false;im=a;row=0;if(key==='marsh-troll'&&mode==='side')frame=Math.floor(frame/2)}
 else frame%=4;
 const scale=(o.bossSize ? .55 : .34)*m.scale;
 const air=attack?0:key==='beam-pumpkin'?([0,12,25,13][frame%4]||0):key==='wasp-stinger'?6+2.5*Math.sin((o.now||0)*2*Math.PI*1.65):['blackboard-shadow','hallway-ghost'].includes(key)?([5,10,13,8][frame%4]||0):0;
 ctx.save();ctx.translate(o.x,o.y+7-air*scale);if(o.dir==='left')ctx.scale(-1,1);
 if(o.flash)ctx.filter='brightness(1.4)';
 ctx.drawImage(im,frame*160,row*144,160,144,-80*scale,-133*scale,160*scale,144*scale);
 ctx.restore();return true
}
function drawBoss(ctx,kind,o){
 if(kind==='candy'){return drawMob(ctx,'candy-thief',{...o,bossSize:true,attackProgress:o.attack?Math.max(0,Math.min(1,1-(o.attackAt-o.now)/3)):0})}
 if(kind==='alien')return !!root.NightmareApprovedSaucer?.draw?.(ctx,{...o,kind:'alien'});
 if(!bossCycle[kind]||o.dir==='up')return false;const mode=o.dir==='left'||o.dir==='right'?'side':'front';
 const is8=['iceking','mirror','teacher'].includes(kind),body=sprite('bosses/'+kind+'-'+mode+(is8?'-8':'')+'.png');if(!body)return false;
 const scale=.50*bossScale[kind],frame=o.moving&&!o.attack?Math.floor(frac((o.now||0)/bossCycle[kind])*(is8?8:4)):0;
 ctx.save();ctx.translate(o.x,o.y+9);if(o.dir==='left')ctx.scale(-1,1);
 if(o.flash)ctx.filter='brightness(1.4)';
 if(o.attack){const still=sprite('bosses/'+kind+'-original.png');if(!still){ctx.restore();return false}ctx.drawImage(still,0,112,112,112,-56*scale*1.45,-108*scale*1.45,112*scale*1.45,112*scale*1.45)}
 else if(is8&&root.GaitV3)root.GaitV3.draw(ctx,kind,mode,body,0,0,scale,frame);
 else ctx.drawImage(body,frame*160,0,160,144,-80*scale,-131*scale,160*scale,144*scale);
 ctx.restore();return true
}
function warm(theme){for(const key of roleArt[theme]||[]){sprite(items[key].sheet);for(const mode of ['front','side']){const p=mobPath(key,mode);if(p)sprite(p)}if(key==='marsh-troll')sprite('mobs/gait-v7/side-marsh-troll-between.png')}}
root.NightmareApprovedArt={selectMob,drawMob,drawBoss,warm,roleArt};
})(globalThis);
