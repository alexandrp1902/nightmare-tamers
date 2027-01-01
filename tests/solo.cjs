const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const elements=new Map();function el(){return {dataset:{},style:{setProperty(){}},hidden:true,classList:{toggle(){}},focus(){},open:false,showModal(){this.open=true},close(){this.open=false},children:[],events:{},value:'wave',addEventListener(type,fn){this.events[type]=fn},setPointerCapture(){},getBoundingClientRect(){return {left:0,top:0,width:100,height:100}},getContext(){return{}},setAttribute(){},replaceChildren(){this.children=[]},append(x){this.children.push(x)}}}
let rotate;const box={matchMedia:()=>({addEventListener:(ev,cb)=>rotate=cb}),rotate:()=>rotate(),document:{getElementById(i){if(!elements.has(i))elements.set(i,el());return elements.get(i)},querySelector:()=>el(),createElement:el,addEventListener(){}},addEventListener(){},requestAnimationFrame(){},assert};
box.performance={now:()=>10000};
const src=fs.readFileSync('client/index.html','utf8').split('<script>')[1].split('</script>')[0];
box.serverSpells=Object.keys(JSON.parse(fs.readFileSync('server/spellbook.json','utf8')));
box.serverDreams=JSON.parse(fs.readFileSync('server/world.json','utf8')).dreams;
box.serverSchool=JSON.parse(fs.readFileSync('server/school.json','utf8'));
box.devicePixelRatio=1;
const run=vm.runInNewContext(src+
`for(const k of ['bounds','spawn','solid'])assert.equal(JSON.stringify(fallbackSchool[k]),JSON.stringify(serverSchool[k]),'authoritative school fallback '+k);
assert.equal(JSON.stringify(dreamSites.map(({id,x,y,r})=>[id,x,y,r])),JSON.stringify(serverDreams.map(({id,x,y,r})=>[id,x,y,r])));
assert.ok(dreamSites.every((d,i)=>d.boss===serverDreams[i].bossName&&d.hp===serverDreams[i].hp&&d.s===serverDreams[i].s&&d.pace===serverDreams[i].pace));
function testEnter(){player.x=firstDream.x+5;player.y=firstDream.y;assert.equal(startNightmare(),true);player.x=180;player.y=245}
begin(300); player.x=137; player.y=164;
for(let i=0;i<400;i++)tick(.025);
assert.equal(clock,300);assert.equal(mobs.length,0);
$('veil').onclick();if($('dreamConfirm').open)$('dreamConfirmApply').onclick();assert.equal(twilight,0);assert.equal(activeDream,null);testEnter();assert.equal(twilight,1);assert.equal(activeDream.origin.x,firstDream.x+5);
for(let i=0;i<124;i++)tick(.025);assert.ok(mobs.length>0);
press('ice');assert.equal(cast,'ice');assert.equal(cd.ice,undefined);
fire('ice',{x:player.x,y:player.y});assert.equal(marks.length,1);assert.ok(cd.ice>t);assert.equal(cast,'ice'); const iceReady=cd.ice;fire('ice',{x:player.x,y:player.y});assert.equal(cd.ice,iceReady);assert.equal(marks.length,1);
press('shield');assert.ok(shield>t);assert.ok(cd.shield>t);assert.equal(cast,'ice');
press('ray');fire('ray',{x:player.x+75,y:player.y});assert.ok(fx.some(x=>x.kind==='ray'));assert.equal(cast,'ray');assert.ok(Math.abs(cd.ray-t-1.2)<.001);t=cd.ray+.01;const before=mobs.length;mobs.push({id:700,x:player.x+30,y:player.y,hp:2});fire('ray',{x:player.x+75,y:player.y});assert.equal(cast,'ray');assert.equal(mobs.find(m=>m.id===700).hp,1);
press('wave');assert.ok(fx.some(x=>x.kind==='wave'));
$('veil').onclick();if($('dreamConfirm').open)$('dreamConfirmApply').onclick();assert.equal(twilight,0);assert.equal(player.x,firstDream.x+5);assert.equal(player.y,firstDream.y);assert.equal(activeDream,null);assert.equal(mobs.length,0);assert.equal(clock,300);assert.equal(cd.shield,undefined);
sets.light[2]='spark';begin(45);testEnter();press('spark');assert.equal(cd.spark,undefined);
mobs.push({id:999,x:player.x+40,y:player.y,hp:2});target=999;press('spark');assert.equal(kills,1);
t=44.99;tick(.02);assert.equal(mode,'play');assert.ok(boss&&Math.abs(boss.hp-firstDream.hp*.67)<1e-8);hit(boss,boss.hp);tick(.02);assert.equal(mode,'play');assert.equal(twilight,1);assert.ok(soloWon);assert.equal(groundGear().length,1);tick(.02);assert.equal(groundGear().length,1);$('veil').onclick();if($('dreamConfirm').open)$('dreamConfirmApply').onclick();assert.equal(twilight,0);assert.equal(player.x,firstDream.x+5);assert.equal(mode,'play');assert.equal(activeDream,null);assert.equal(player.x,firstDream.x+5);assert.equal(clock,45);
begin(300);testEnter();t=299.97;tick(.01);assert.equal(boss,null);tick(.04);assert.equal(mode,'play');assert.equal(clock,0);assert.equal(boss.hp,firstDream.hp);assert.equal(mobs.length,1);assert.equal(mobs[0],boss);
const bossRun=boss;for(let i=0;i<10;i++)tick(.05);assert.equal(mobs[0],bossRun);
boss.x=180;boss.y=245;player.x=220;player.y=245;boss.next=t+100;
armBoss(boss,'web');const web=bossWarnings[0];assert.equal(web.x,220);assert.ok(Math.abs(web.at-t-bossWindup(1.5))<.001);
t=web.at-.10;const healthy=player.hp;tick(.02);assert.equal(player.hp,healthy);
player.y+=64;t=web.at-.01;tick(.03);assert.equal(player.hp,healthy);
armBoss(boss,'web');t=bossWarnings[0].at-.01;tick(.03);assert.equal(player.hp,healthy-18);
armBoss(boss,'strip');assert.equal(bossWarnings.length,3);assert.ok(inBossZone(bossWarnings[1],player.x,player.y));
bossWarnings=[];armBoss(boss,'paw');assert.equal(bossWarnings[0].kind,'paw');bossWarnings=[];
armBoss(boss,'spray');assert.ok(bossWarnings.length>3);assert.ok(bossWarnings.every(z=>z.at>=t+bossWindup(1.8)));bossWarnings=[];
player.x=220;player.y=245;boss.x=180;boss.y=245;fire('ray',{x:170,y:245});assert.ok(boss.hp<firstDream.hp);
$('veil').onclick();if($('dreamConfirm').open)$('dreamConfirmApply').onclick();assert.equal(boss,null);assert.equal(bossWarnings.length,0);assert.equal(player.x,firstDream.x+5);
begin(300);testEnter();player.hp=1;mobs.push({x:player.x,y:player.y,s:50});tick(.02);assert.equal(mode,'lose');
begin(300);testEnter();pause();assert.equal(mode,'paused');$('start').onclick();assert.equal(mode,'play');
$('mage').value='dark';begin(45);testEnter();assert.ok(slots.includes('shadow'));assert.ok(!slots.includes('ray'));press('ray');assert.equal(cast,'');press('shadow');assert.equal(cast,'shadow');fire('shadow',{x:player.x+70,y:player.y});assert.ok(cd.shadow>t);
sets.dark[0]='earth';sets.dark[2]='fire';begin(45);testEnter();press('earth');fire('earth',{x:player.x,y:player.y});assert.ok(marks[0].earth);press('fire');fire('fire',{x:player.x,y:player.y+40});assert.ok(cd.fire>t);
$('mage').value='light';begin(300);testEnter();
const joy=$('stick');joy.events.pointerdown({pointerId:101,clientX:89,clientY:50,preventDefault(){}});
const touch={pointerType:'touch',isPrimary:false,pointerId:102,button:0,preventDefault(){}};
const rayBtn=buttons.children.find(b=>b.dataset.spell==='ray'),iceBtn=buttons.children.find(b=>b.dataset.spell==='ice');
const px=player.x;rayBtn.events.pointerdown(touch);assert.equal(cast,'ray');tick(.1);assert.ok(player.x>px);assert.equal(stick.id,101);
rayBtn.events.click({detail:1});assert.equal(cast,'ray');
iceBtn.events.pointerdown(touch);assert.equal(cast,'ice');assert.equal(stick.id,101);
const oldT=t,oldHP=player.hp,oldX=player.x;rotate();assert.equal(mode,'play');assert.equal(t,oldT);assert.equal(player.hp,oldHP);assert.equal(player.x,oldX);assert.equal(cast,'ice');assert.equal(stick.id,null);
rayBtn.events.click({detail:1,pointerType:'mouse'});assert.equal(cast,'ray');
iceBtn.events.click({detail:0});assert.equal(cast,'ice');
updateCamera(667,325,true);assert.ok(cam.span>650);assert.equal(cam.x+cam.span/2,player.x);assert.equal(cam.y+cam.high/2,player.y);
player.x=-100;player.y=250;updateCamera(375,615,false);assert.equal(cam.span,W);assert.equal(player.x,-100);assert.equal(cam.x+W/2,player.x);
const rect=c.getBoundingClientRect();const mid=point({clientX:rect.width/2,clientY:rect.height/2});assert.equal(mid.x,player.x);assert.equal(mid.y,player.y);
const actor={x:150,y:102};moveWorld(actor,-70,0,10);assert.ok(actor.x>=143);moveWorld(actor,0,73,10);moveWorld(actor,-70,0,10);assert.ok(actor.x<130);assert.equal(sight(148,102,55,102),false);
assert.equal(interiors.length,23);assert.equal((bounds.r-bounds.l)*(bounds.d-bounds.u),4*720*980);assert.equal(buildingAt(firstDream.x,firstDream.y),null);assert.ok(!blocked(firstDream.x,firstDream.y,10));
assert.ok(FRONT_DOOR_H>HERO_H);
assert.ok(cover.every(o=>o.kind!=='shed'));
assert.ok(cover.some(o=>o.kind==='sand')&&cover.some(o=>o.kind==='swing'));
assert.ok(interiors.every(o=>o.doors.width>=48));

for(const o of interiors){assert.equal(buildingAt(o.x+15,o.y+15),o);assert.equal(buildingAt(o.x+15,o.y-5),null);assert.equal(blocked(o.x+4,o.y+o.h*.5,3),true);assert.equal(blocked(o.doors.north,o.y+4,8),false,o.name+' north');assert.equal(blocked(o.doors.south,o.y+o.h-4,8),false,o.name+' south')}
const house=interiors[2],visitor={x:house.doors.south,y:house.y+house.h+12};
moveWorld(visitor,0,-27,10);assert.equal(buildingAt(visitor.x,visitor.y),house);
moveWorld(visitor,0,27,10);assert.equal(buildingAt(visitor.x,visitor.y),null);
const wallVisitor={x:house.x+14,y:house.y+house.h+14};moveWorld(wallVisitor,0,-40,10);assert.equal(buildingAt(wallVisitor.x,wallVisitor.y),null);
assert.ok(flowTo(house.doors.south,house.y+house.h-20)[idx(180,245)]>=0);
const caps=[wavePoint(0),wavePoint(1),wavePoint(2),wavePoint(3)];assert.ok(caps.every(([x,y])=>!blocked(x,y,7)));

(async()=>{const caseA={face:0,skin:0,hair:0,dye:0,hat:0,top:0,fit:1,pants:0,lower:0};const art=avatarLayers(caseA);
assert.equal(art.length,6);
assert.notEqual(art[5][0],avatarLayers({...caseA,hat:2})[5][0]);
assert.notEqual(art[5][0],avatarLayers({...caseA,hair:1})[5][0]);
const top=avatarLayers({...caseA,top:3});assert.notEqual(art[2][0],top[2][0]);assert.notEqual(art[4][0],top[4][0]);assert.equal(art[5][0],top[5][0]);
const bottom=avatarLayers({...caseA,pants:2});assert.notEqual(art[0][0],bottom[0][0]);assert.equal(art[4][0],bottom[4][0]);
openCreator();assert.equal(mode,'creator');assert.equal($('creator').hidden,false);creation={...caseA};launchCreator(45);assert.deepEqual(activeLook,caseA);assert.equal(total,45);assert.equal($('creator').hidden,true);
assert.equal(Object.keys(sp).sort().join(','),serverSpells.sort().join(','),'client and authority agree on skill keys');
preset('combo');assert.ok(sets.light.includes('ember'));assert.equal(new Set(sets.light).size,4);
begin(45);testEnter();fire('ice',{x:player.x+40,y:player.y});const center={x:player.x+40,y:player.y};mobs.push({...center,id:891,hp:4,s:0});fire('ember',center);assert.equal(orbs.length,1);t+=.34;tick(.01);assert.equal(orbs.length,0);assert.ok(!mobs.find(m=>m.id===891));assert.ok(fx.some(f=>f.style==='steam'));
$('mage').value='dark';preset('mobile');assert.ok(sets.dark.includes('dash'));assert.ok(!sets.dark.includes('heal'));begin(45);testEnter();const px0=player.x;fire('dash',{x:px0+100,y:player.y});assert.ok(player.x>px0+70);
$('mage').value='light';preset('mobile');begin(45);testEnter();player.hp=46;press('heal');assert.equal(player.hp,70);
preset('control');begin(45);testEnter();mobs.push({id:900,x:player.x+45,y:player.y,hp:5},{id:901,x:player.x+84,y:player.y,hp:5});target=900;press('chain');assert.ok(Math.abs(mobs.find(m=>m.id===900).hp-2.4)<1e-8);assert.ok(Math.abs(mobs.find(m=>m.id===901).hp-4.05)<1e-8);assert.equal(fx.filter(f=>f.kind==='arc').length,2);
// Auto-target chooses the closest visible target; manually selected still wins.
sets.light=['spark','fire','frostline','voltline'];begin(45);testEnter();const bx=player.x,by=player.y;
mobs=[{id:922,x:bx+36,y:by,hp:10},{id:923,x:bx+54,y:by,hp:10}];target=null;press('spark');assert.equal(target,922);assert.ok(Math.abs(mobs[0].hp-6.85)<1e-8);assert.equal(mobs[1].hp,10);
t+=2.1;target=923;press('spark');assert.ok(Math.abs(mobs[1].hp-6.85)<1e-8);
for(const k of ['fire','frostline','voltline']){fire(k,{x:player.x+105,y:player.y});assert.ok(fx.some(f=>f.kind==='element'&&f.elem===k))}
assert.equal(sp.fire[1],'Пламя');assert.equal(sp.firefly[1],'Огонёк');
const flame=fx.find(f=>f.elem==='fire');assert.ok(Math.abs((flame.end-flame.start)-.77*2/3)<1e-8);
fx=[];for(const spell of ['frostline','glacier','voltline','thunder'])showOnlineSpell({spell,ox:180,oy:245,x:250,y:245});
assert.equal(fx.map(f=>f.elem).join('|'),'frostline|glacier|voltline|thunder');
fx=[];cd={};fire('fire',{x:player.x+80,y:player.y});fire('inferno',{x:player.x+80,y:player.y});
assert.ok(fx.some(f=>f.elem==='fire')&&fx.some(f=>f.elem==='inferno'));assert.ok(!fx.some(f=>f.kind==='ray'||f.kind==='dart'));
fx=[];showOnlineSpell({spell:'firefly',ox:180,oy:245,x:230,y:245});showOnlineSpell({spell:'fire',ox:180,oy:245,x:230,y:245});showOnlineSpell({spell:'inferno',ox:180,oy:245,x:230,y:245});
assert.equal(fx.filter(f=>f.kind==='dart').length,1);assert.equal(fx[0].sprite,'firefly');assert.ok(fx.some(f=>f.elem==='fire')&&fx.some(f=>f.elem==='inferno'));
$('mage').value='light';launchCreator(300);assert.equal(slots.filter(Boolean).length,1);assert.equal(slots[0],'ray');testEnter();assert.equal(skillMenuAllowed(),true);t=1;
for(let i=0;i<4;i++)hit({id:1000+i,x:player.x+i,y:player.y,hp:1},1);
assert.equal(essence.length,4);assert.equal(xp,0);assert.equal(level,1);xpStep();assert.equal(level,1);t+=.5;xpStep();assert.equal(level,2);assert.equal(skillPoints,1);
$('veil').onclick();if($('dreamConfirm').open)$('dreamConfirmApply').onclick();assert.equal(skillMenuAllowed(),true);assert.equal(level,2);openTree();assert.equal(purchase('ember'),false);assert.equal(purchase('fire'),true);assert.equal(skillPoints,0);assert.equal(slots[1],'fire');skillPoints=2;assert.equal(purchase('ember'),true);assert.equal(purchase('fire'),true);assert.equal(bonus('fire'),.62);assert.equal(purchase('dash'),false);closeTree();returnCareer();assert.equal(level,2);assert.equal(slots[1],'fire');
// New talent trees: one school per tab, allegiance, five ranks, rapid attacks and area utility.
$('mage').value='dark';launchCreator(300);openTree();
assert.equal(branch,'dark');assert.equal($('treeTabs').children.length,5);
assert.equal($('treeTabs').children.at(-1).textContent,'Тьма');assert.ok(!$('treeTabs').children.some(b=>b.textContent==='Свет'));
skillPoints=20;assert.equal(purchase('dawn'),false);assert.equal(purchase('stoneWall'),false);
assert.equal(purchase('firefly','haste'),false);assert.equal(purchase('firefly'),true);
assert.equal(purchase('firefly','haste'),true);assert.ok(Math.abs(cooldown('firefly')-1.71)<1e-8);
assert.equal(purchase('firefly','power'),true);assert.equal(purchase('firefly','power'),true);
assert.equal(purchase('firefly','power'),true);assert.equal(purchase('firefly','power'),false);
assert.equal(purchase('earth'),true);assert.equal(purchase('stoneWall'),true);closeTree();testEnter();
fire('stoneWall',{x:230,y:245});assert.equal(walls.length,1);
const testSpider={x:201,y:245,hp:8,s:40};moveWorld(testSpider,65,0,7);assert.ok(testSpider.x<223);assert.equal(testSpider.hp,8);
mobs=[{id:2000,x:210,y:245,hp:8}];fire('firefly',player);assert.ok(mobs[0].hp<8);assert.equal(target,2000);assert.ok(fx.some(f=>f.kind==='dart'));
const oldPlayer=player.x;fire('blink',{x:oldPlayer+65,y:245});assert.ok(player.x>oldPlayer);
player.hp=40;fire('renewal',player);assert.ok(player.hp>40);
$('veil').onclick();if($('dreamConfirm').open)$('dreamConfirmApply').onclick();assert.equal(walls.length,0);

$('mage').value='light';resetProgress('light');
// Campaign progression, rendering and direct sandbox access for all seven dreams.
begin(300);
assert.equal(nearDream(-35,109),null,'old bedroom no longer activates the portal');
for(const r of [0,25,44,53.9])assert.equal(nearDream(firstDream.x+r,firstDream.y),firstDream);
assert.equal(nearDream(firstDream.x+54.1,firstDream.y),null);
player.x=firstDream.x+58;player.y=firstDream.y;assert.equal(tapDream(firstDream),false);
player.x=firstDream.x+24;assert.equal(tapDream(firstDream),true);assert.equal(twilight,0);$('dreamConfirmCancel').onclick();assert.equal(twilight,0);assert.equal(tapDream(firstDream),true);$('dreamConfirmApply').onclick();assert.equal(twilight,1);$('veil').onclick();if($('dreamConfirm').open)$('dreamConfirmApply').onclick();
assert.equal(player.x,firstDream.x+24);
const future=dreamSites[1];player.x=future.x;player.y=future.y;assert.equal(startNightmare(),false);
const ctxCalls=[];
for(const m of ['save','restore','translate','scale','rotate','beginPath','moveTo','lineTo','closePath','fill','stroke','arc','ellipse','fillRect','strokeRect','fillText','setTransform','setLineDash','quadraticCurveTo','bezierCurveTo'])ctx[m]=(...args)=>{assert.ok(args.every(v=>typeof v!=='number'||Number.isFinite(v)),m);ctxCalls.push(m);};
ctx.createRadialGradient=()=>({addColorStop(){}});ctx.createLinearGradient=ctx.createRadialGradient;ctx.drawImage=()=>{};
globalThis.NightmareSchool={layout:serverSchool};
for(let i=0;i<dreamSites.length;i++){
 const d=dreamSites[i];assert.equal(nextDream().id,d.id);assert.equal(buildingAt(d.x,d.y),null);assert.equal(d.r,54);assert.ok(!blocked(d.x,d.y,d.r+10));
 assert.ok(!blocked(d.x,d.y,10));const room=interiors[d.room],flow=flowTo(room.doors.south,room.y+room.h+14);
 assert.ok(flow&&flow[idx(d.x,d.y)]>=0,d.id+' reachable through south door');
 player.x=d.x;player.y=d.y;assert.equal(nearDream().id,d.id);childSleeping(d);assert.equal(tapDream({x:d.x+d.r+1,y:d.y}),false);$('veil').onclick();if($('dreamConfirm').open)$('dreamConfirmApply').onclick();assert.equal(twilight,1);
 const e=dreamMob(d.x+15,d.y);assert.ok(d.theme==='school'?['book','ghost'].includes(e.theme):e.theme===d.theme);paintDreamEnemy(e);
 if(d.theme==='school'){
  assert.deepEqual([player.x,player.y],[170,78]);assert.equal(inSchool(),true);
  assert.equal(buildingAt(-100,43),null);
  assert.equal(blocked(95,5,8),true,'school corridor wall');
  assert.equal(blocked(95,-54,8),false,'school doorway gap');
  const point={x:112,y:0};moveWorld(point,-26,0,9);assert.ok(point.x>=109);
  const schoolPath=flowTo(player.x,player.y);
  assert.ok(schoolPath&&schoolPath[idx(142,-260)]>=0,'school corridor connects spawn and north');
  for(let side=0;side<4;side++){
   const point=wavePoint(side);assert.ok(!blocked(...point,10)&&schoolPath[idx(...point)]>=0,'school wave spawns where an enemy can reach the group');
  }
  const oldRandom=Math.random;Math.random=()=>.12;const ghost=dreamMob(180,78);
  Math.random=()=>.75;const book=dreamMob(180,78);Math.random=oldRandom;
  assert.equal(ghost.theme,'ghost');assert.equal(book.theme,'book');paintDreamEnemy(ghost);paintDreamEnemy(book);
 }

 if(d.theme==='bat'){
  const oldRandom=Math.random;Math.random=()=>.04;wave=2;const hand=dreamMob(d.x+18,d.y);
  assert.equal(hand.theme,'hand');paintDreamEnemy(hand);Math.random=oldRandom;wave=1;
 }
 updateCamera(375,615,false);paintDreamWorld(d);
 if(d.theme==='bat'){
  // Inspect the actual draw calls: neither moving the camera nor advancing
  // waves can bring ground puddles back, but roof crescents survive.
  const ellipse=ctx.ellipse, ellipses=[];
  ctx.ellipse=(...args)=>{ellipse(...args);ellipses.push(args.slice(2,4))};
  for(const [x,phase] of [[d.x,1],[d.x+100,2],[d.x-180,5]]){
   player.x=x;wave=phase;updateCamera(375,615,false);paintDreamWorld(d);
  }
  ctx.ellipse=ellipse;wave=1;player.x=d.x;updateCamera(375,615,false);
  assert.ok(ellipses.length>0,'moonlit rooftop decoration remains visible');
  assert.ok(ellipses.every(([rx,ry])=>rx===15&&ry===13||rx===12&&ry===11),'only rooftop crescent shapes, no circular ground decorations');
 }
 t=299.99;tick(.02);assert.equal(mode,'play');assert.equal(boss.theme,d.bossKind||d.theme);assert.equal(boss.hp,d.hp);paintDreamEnemy(boss);
 const b=boss;b.x=180;b.y=245;player.x=220;player.y=245;for(const a of (SPECIAL_BOSS_ATTACKS[b.theme]?.map(([name])=>name)||['strip','web','paw','spray'])){bossWarnings=[];armBoss(b,a);assert.ok(bossWarnings.length);assert.ok(bossWarnings.every(z=>z.at-t>=.8-1e-8&&z.at-t<=2));paintBossAttacks();}
 hit(b,d.hp);tick(.02);assert.ok(soloWon&&twilight);assert.ok(dreamWins.has(d.id));assert.equal(groundGear().length,1);const loot=groundGear()[0];assert.ok(loot.kind.startsWith('t'+d.lootTier+'-'));player.x=loot.x;player.y=loot.y;assert.ok(itemAction('pickup',loot.id));assert.equal(groundGear().length,0);$('veil').onclick();if($('dreamConfirm').open)$('dreamConfirmApply').onclick();assert.equal(mode,'play');assert.equal(player.x,d.x);
}
assert.ok(ctxCalls.includes('stroke'));assert.equal(nextDream(),null);
$('quickDream').value='5';$('launchQuick').onclick();assert.equal(total,45);assert.equal(nearDream().id,dreamSites[5].id);assert.equal(startNightmare(),true);t=44.99;tick(.02);assert.equal(boss.theme,'mirror');assert.equal(dreamWins.size,0);leaveNightmare();

// The same player-facing Polygon launch jumps to all seven bosses without changing campaign progress.
{
 const drawn=[];
 globalThis.NightmareBossArt={draw(_ctx,pose){drawn.push(pose);return true}};
 let schoolPainted=false;
 globalThis.NightmareSchool={layout:serverSchool,draw(_ctx,pose){drawn.push(pose);return true},
  paint(){schoolPainted=true;}};
 for(const [i,kind] of ['spider','vampire','dragon','iceking','alien','mirror','teacher'].entries()){
  $('quickDream').value=String(i);$('launchBossPreview').onclick();
  assert.equal(dreamLook(),['night','night','fire','winter','alien','city','school'][i]);
  assert.equal(mode,'play');assert.equal(bossKind(boss),kind);assert.equal(clock,0);assert.equal(t,45);
  if(kind==='alien'){
   const previous=drawn.length;paintDreamEnemy(boss);assert.equal(drawn.length,previous+1,'alien boss uses the modular renderer');assert.equal(drawn.at(-1).kind,'alien');
   boss.x=180;boss.y=245;player.x=220;player.y=245;bossWarnings=[];armBoss(boss,'strip');
   assert.equal(bossWarnings.length,3);assert.ok(bossWarnings.every(z=>z.kind==='strip'&&z.r===18));paintBossAttacks();
   bossWarnings=[];armBoss(boss,'web');assert.equal(bossWarnings[0].kind,'alien');assert.equal(bossWarnings[0].r,48);paintBossAttacks();
   assert.equal(bossLabel(),'Капитан Марс');
  }else{
   paintDreamEnemy(boss);assert.equal(drawn.at(-1).kind,kind);assert.equal(drawn.at(-1).now,45);
   boss.x+=5;paintDreamEnemy(boss);assert.equal(drawn.at(-1).dir,'right');assert.equal(drawn.at(-1).moving,true);
  }
  if(kind==='dragon'){
   bossWarnings=[];boss.x=180;boss.y=245;player.x=215;player.y=245;
   armBoss(boss,'dragonBreath');const z=bossWarnings[0];
   assert.equal(z.r,25);assert.equal(z.size,bossRayLength(z.x,z.y,z.a));assert.ok(inBossZone(z,211,245));assert.ok(!inBossZone(z,211,271));
   paintBossAttacks();
   bossWarnings=[];armBoss(boss,'dragonWind');const w=bossWarnings[0];
   assert.equal(w.inner,55);assert.equal(w.r,110);assert.ok(!inBossZone(w,200,245));assert.ok(inBossZone(w,245,245));assert.ok(!inBossZone(w,320,245));
   paintBossAttacks();bossWarnings=[];armBoss(boss,'dragonMeteor');assert.ok(bossWarnings.length>=1&&bossWarnings.length<=5);assert.ok(bossWarnings.every(z=>z.r===27));paintBossAttacks();
  }
  if(kind==='iceking'){
   bossWarnings=[];boss.x=180;boss.y=245;boss.next=t+100;player.x=211;player.y=245;
   shield=inv=0;armBoss(boss,'iceFreeze');const z=bossWarnings[0];assert.equal(z.slow,2.3);assert.equal(z.r,110);
   t=z.at;const hp=player.hp;tickBoss(0);assert.ok(playerSlowUntil>t+2.2);assert.ok(player.hp<hp);
   bossWarnings=[];armBoss(boss,'iceShard');assert.equal(bossWarnings.length,3);
  }
  if(kind==='teacher'){
   assert.deepEqual([player.x,player.y],[170,78]);assert.equal(schoolPainted,false);draw();assert.equal(schoolPainted,true);
   boss.x=145;boss.y=32;player.x=215;player.y=32;bossWarnings=[];armBoss(boss,'teacherBeam');
   assert.equal(bossWarnings.length,2);assert.ok(bossWarnings.every(z=>z.kind==='teacherBeam'&&z.at-t>=bossWindup(1.47)-1e-8&&z.r===9&&z.damage===23&&z.size===bossRayLength(z.x,z.y,z.a)));
   const [beam,other]=bossWarnings;assert.equal(Math.abs(beam.y-other.y),14);
   assert.ok(inBossZone(beam,beam.x+5,beam.y)&&!inBossZone(beam,beam.x+5,beam.y-30));
   const toWall={x:215,y:-30};player.x=toWall.x;player.y=toWall.y;paintBossAttacks();
   bossWarnings=[];armBoss(boss,'teacherFan');assert.equal(bossWarnings.length,3);
   assert.equal(bossLabel(),'Учительница математики');
   assert.equal(LOOT_STATS['t7-hand'].damage,2.8);assert.equal(LOOT_STATS['t7-body'].armor,16.5);
   assert.deepEqual(gearSkin('t7-hand'),['ice','wand']);assert.equal(sourceDream(5).id,'mirror-dream');
  }
  if(kind==='mirror'){
   bossWarnings=[];armBoss(boss,'stormBolt');assert.equal(bossWarnings.length,1);paintBossAttacks();
   bossWarnings=[];armBoss(boss,'stormFork');assert.equal(bossWarnings.length,2);paintBossAttacks();
   bossWarnings=[];armBoss(boss,'stormBurst');assert.equal(bossWarnings[0].r,27);paintBossAttacks();
  }
  assert.equal(dreamWins.size,0);leaveNightmare();
 }
 delete globalThis.NightmareBossArt;delete globalThis.NightmareSchool;
 $('quickDream').value='2';$('launchBossPreview').onclick();paintDreamEnemy(boss);assert.equal(bossKind(boss),'dragon');leaveNightmare();
}
// Recovery graphics do not force a boss to walk backwards. Feet advance by
// world distance, so changes in refresh rate do not change the stride cycle.
{
 const poses=[];
 globalThis.NightmareBossArt={draw(_ctx,o){poses.push(o);return true;}};
 const dragon={id:25102,theme:'dragon',bossKind:'dragon',x:180,y:245};
 bossPose=null;t=20;bossWarnings=[{kind:'dragonBreath',a:Math.PI,x:180,y:245,at:21}];bossImpacts=[];
 paintNewBoss(dragon);assert.equal(poses.at(-1).dir,'left');assert.equal(poses.at(-1).moving,false);
 bossWarnings=[];bossImpacts=[{kind:'dragonBreath',a:Math.PI,x:180,y:245,at:21,end:21.42}];t=21.12;
 dragon.x+=9;paintNewBoss(dragon);assert.equal(poses.at(-1).dir,'right');assert.equal(poses.at(-1).attack,null);
 assert.ok(Math.abs(poses.at(-1).stepPhase-Math.PI)<1e-6);
 t+=.07;dragon.y-=3;paintNewBoss(dragon);assert.equal(poses.at(-1).dir,'up');
 t+=.05;dragon.x-=2;paintNewBoss(dragon);assert.equal(poses.at(-1).dir,'left');
 bossImpacts=[];const held=poses.at(-1).stepPhase;paintNewBoss(dragon);assert.equal(poses.at(-1).stepPhase,held);
 const sasha={id:25103,theme:'mirror',bossKind:'mirror',x:180,y:245};
 paintNewBoss(sasha);sasha.y+=10.5;t+=.09;paintNewBoss(sasha);
 assert.equal(poses.at(-1).dir,'down');assert.ok(Math.abs(poses.at(-1).stepPhase-Math.PI)<1e-6);
 bossPose=null;delete globalThis.NightmareBossArt;
}
// Stage-four markers share the deterministic layout and emerging enemies cannot slide or take hits.
{
 $('quickDream').value='3';$('launchQuick').onclick();assert.ok(startNightmare());
 const graves=boneGraves();
 assert.ok(graves.length>40&&new Set(graves.map(g=>g.id)).size===graves.length);
 assert.ok(graves.every(g=>!blocked(g.x,g.y,18)&&dreamSites.every(d=>dist(g.x,g.y,d.x,d.y)>d.r+20)));
 assert.equal(activeGraves().length,graves.length);paintGraves();
 player.x=180;player.y=245;t=spawnAt-SPAWN_WARNING_TIME+.025;tick(.025);
 assert.ok(pending?.length>=3);assert.equal(mobs.length,0);
 assert.ok(pending.every(z=>z.at-z.start>=1.49&&dist(z.x,z.y,player.x,player.y)>=SPAWN_MIN_DIST));
 t=spawnAt-.012;tick(.025);assert.ok(mobs.length>=3);
 const graveMob=mobs.find(m=>m.grave);assert.ok(graveMob&&graveMob.emergeUntil>t+.8);
 const {x,y,hp}=graveMob;assert.ok(graves.some(g=>g.id===graveMob.grave&&g.x===x&&g.y===y));
 hit(graveMob,1);assert.equal(graveMob.hp,hp);tick(.08);
 assert.equal(graveMob.x,x);assert.equal(graveMob.y,y);assert.ok(emergeProgress(graveMob)>0&&emergeProgress(graveMob)<1);paintRisingEnemy(graveMob);
 t=graveMob.emergeUntil+.001;hit(graveMob,1);assert.equal(graveMob.hp,hp-1);
 leaveNightmare();assert.equal(activeGraves().length,0);
}
// Fourth dream: distinguish genuine danger from decoration, with clean reset.
{
 const d=dreamSites[3], oldRandom=Math.random;
 $('quickDream').value='3';$('launchQuick').onclick();
 assert.equal(startNightmare(),true);player.x=180;player.y=245;
 Math.random=()=>.12;
 wave=2;assert.equal(dreamMob(205,245).theme,'bone');
 wave=3;const z=dreamMob(205,245);assert.equal(z.theme,'zombie');assert.equal(z.max,4);paintDreamEnemy(z);
 Math.random=oldRandom;
 t=22;soloHazards();assert.equal(bossWarnings.length,0);
 t=27;wave=4;soloHazards();let hazard=bossWarnings[0];assert.equal(hazard.kind,'meteor');
 assert.ok(Math.abs(hazard.at-t-1.6)<.001);paintBossAttacks();
 const hp=player.hp;player.x=235;t=hazard.at+.01;soloHazards();assert.equal(player.hp,hp);
 assert.equal(bossImpacts.some(w=>w.kind==='meteor'),true);
 t=hazardAt;player.x=180;soloHazards();hazard=bossWarnings[0];assert.equal(hazard.kind,'puddle');paintBossAttacks();
 t=hazard.at+.01;soloHazards();assert.equal(groundHazards.length,1);assert.equal(player.hp,hp);
 updateCamera(375,615,false);paintGroundHazards();t+=.8;soloHazards();assert.equal(player.hp,hp-6);
 t+=.5;soloHazards();assert.equal(player.hp,hp-6);
 player.x=235;t+=.6;soloHazards();assert.equal(player.hp,hp-6);
 startBoss();assert.equal(bossWarnings.length,0);assert.equal(groundHazards.length,1);
 leaveNightmare();assert.equal(hazardAt,0);assert.equal(hazardTurn,0);
 $('quickDream').value='3';$('launchQuick').onclick();assert.equal(startNightmare(),true);
 player.x=180;player.y=245;wave=4;t=27;soloHazards();t=bossWarnings[0].at+.01;
 soloHazards();assert.equal(player.hp,82,'standing in meteor hit removes 18 HP');
 leaveNightmare();
}
// Saved local equipment, city stash, melee through automatic combat, and ground ownership.
{
 initLocalGear(false);mode='play';player.x=180;player.y=245;player.hp=100;twilight=0;
 const item=localGear.bag[0];assert.equal(item.kind,'twig-sword');
 assert.equal(itemAction('stash',item.id),true);assert.equal(localGear.stash[0].id,item.id);
 assert.equal(itemAction('unstash',item.id),true);assert.equal(itemAction('equip',item.id),true);
 assert.equal(currentGear().hand,'twig-sword');assert.equal(gearName(item,false),'Лунный меч');assert.equal(gearName({kind:'t1-hand'},false),'Ивовый меч');assert.equal(gearName(item,true),'Лунный меч');
 twilight=1;t=13;localSwingAt=0;mobs=[{x:202,y:245,hp:3,theme:'spider'}];
 localAutoAttack();assert.equal(mobs[0].hp,2);localAutoAttack();assert.equal(mobs[0].hp,2);
 assert.equal(itemAction('unequip',item.id),true);assert.equal(itemAction('drop',item.id),true);
 assert.equal(groundGear()[0].id,item.id);assert.equal(itemAction('pickup',item.id),true);assert.equal(groundGear().length,0);
 assert.equal(itemAction('drop',item.id),true);assert.equal(groundGear().length,1);localDropLayers.dream[0].end=performance.now()-1;assert.equal(groundGear().length,0);
 twilight=0;
}
{
 begin(300);testEnter();player.hp=70;t=12;mage='dark';
 ranks.siphon={power:1,haste:0};ranks.bloodRing={power:1,haste:0};
 mobs=[{id:6501,x:player.x+13,y:player.y,hp:1,max:3}];target=null;
 assert.equal(newMagic('siphon',player),true);assert.ok(Math.abs(player.hp-70.9)<.001);
 const hp=player.hp;mobs=[];assert.equal(newMagic('siphon',player),false);assert.equal(player.hp,hp);
 mobs=[{id:6502,x:player.x+12,y:player.y,hp:1,max:4},{id:6503,x:player.x+18,y:player.y,hp:2,max:4}];
 assert.equal(newMagic('bloodRing',player),true);assert.ok(Math.abs(player.hp-hp-1.95)<.001);
 leaveNightmare();
}
// Five independent boss pools; exact interval boundaries and stronger effects.
{
 const seen=new Set();
 for(let tier=1;tier<=5;tier++){
  const buckets={};
  const totalWeight=Object.values(LOOT_WEIGHTS).reduce((a,b)=>a+b,0);
  for(let roll=0;roll<totalWeight;roll++){
   const id=pickBossLoot(tier,(roll+.5)/totalWeight);
   assert.ok(id.startsWith('t'+tier+'-'));buckets[id]=(buckets[id]||0)+1;seen.add(id);
  }
  for(const [slot,weight] of Object.entries(LOOT_WEIGHTS))assert.equal(buckets['t'+tier+'-'+slot],weight);
  if(tier>1)assert.ok(LOOT_STATS['t'+tier+'-hand'].damage>LOOT_STATS['t'+(tier-1)+'-hand'].damage);
 }
 assert.equal(seen.size,20);
 $('quickDream').value='5';$('launchQuick').onclick();assert.ok(localGear.bag.length<=localGear.bagCapacity);
 assert.ok(localGear.bag.some(it=>it.kind==='t5-hand'));assert.equal(startNightmare(),true);
 for(const it of localGear.bag.filter(it=>it.kind.startsWith('t5-')))assert.equal(itemAction('equip',it.id),true);
 player.hp=100;localDamage(20);assert.equal(player.hp,85);
 t=10;player.x=180;player.y=245;mobs=[{id:7222,theme:'spider',x:192,y:245,hp:5,max:5}];localAutoAttack();assert.ok(Math.abs(mobs[0].hp-.55)<.001);
 startBoss();boss.hp=0;tickBoss(0);assert.ok(groundGear()[0].kind.startsWith('t5-'));
 leaveNightmare();
}
// One activation creates timed effects; equipment slots trigger separately.
{
 $('quickDream').value='0';$('launchQuick').onclick();assert.equal(startNightmare(),true);
 player.x=180;player.y=245;t=10;wave=2;mobs=[{id:1761,theme:'spider',x:208,y:245,hp:12,max:12},{id:1762,theme:'spider',x:220,y:245,hp:12,max:12}];
 assert.equal(activateSustained('stormCharge',player),true);const charge=localZones[0];assert.equal(charge.end-t,7);
 t=11.2;tickSustained();assert.equal(mobs[0].hp,11);assert.equal(mobs[1].hp,12);
 t=12.35;tickSustained();assert.ok(Math.abs(mobs[0].hp-10)<1e-6);assert.equal(mobs[1].hp,12);
 assert.equal(activateSustained('fireOrbit',player),true);t=13.25;tickSustained();assert.equal(mobs[1].hp,11.25);
 assert.equal(activateSustained('fireTrail',player),true);t=13.8;tickSustained();assert.equal(localZones.filter(z=>z.kind==='fireTrail').length,0);
 player.x=208;t=14.4;tickSustained();assert.equal(localZones.filter(z=>z.kind==='fireTrail').length,1);
 assert.equal(activateSustained('fireWall',{x:180,y:240}),true);assert.ok(localZones.some(z=>z.kind==='fireWall'&&Number.isFinite(z.wx)));
 updateCamera(375,615,false);paintSpellZones();for(const f of fx){if(f.kind==='element-pulse')paintElementPulse(f)}
 localGear.equipped={hand:makeGear('t3-hand'),cloak:makeGear('t2-cloak'),body:makeGear('t3-body'),hat:makeGear('t4-hat')};
 player.x=180;player.y=245;t=16;localGearNext={};localSwingAt=0;mobs=[{id:1763,x:208,y:245,hp:10,max:10,theme:'spider'},{id:1764,x:223,y:245,hp:10,max:10,theme:'spider'}];
 localAutoAttack();assert.ok(Math.abs(mobs[0].hp-6.85)<.001);assert.ok(Math.abs(mobs[1].hp-9.15)<.001);
 assert.equal(Object.keys(localGearNext).length,3);const hp=mobs[0].hp;localAutoAttack();assert.equal(mobs[0].hp,hp);
 assert.deepEqual(gearSkin('t6-hand'),['storm','wand']);assert.equal(LOOT_STATS['t6-hand'].damage,2.3);assert.equal(LOOT_STATS['t6-body'].armor,13.5);assert.equal(pickBossLoot(6,.999),'t6-hat');
 assert.deepEqual(gearSkin('t2-hand'),['ice','spear']);paintGearStrike(fx.find(f=>f.kind==='gear-strike'));
 leaveNightmare();assert.equal(localZones.length,0);assert.equal(localTrail,null);
}
// Desktop attacks cast the bound spell immediately, without entering touch targeting mode.
{
 progression=false;sets.light=['ray','ice','wave','shield'];$('mage').value='light';begin(45);testEnter();mobs=[];
 const p={x:player.x+66,y:player.y+22};
 assert.equal(buttons.children.map(b=>b.dataset.hotkey).join('|'),DESKTOP_KEYS.join('|'));
 desktopAttack(0,p);assert.ok(cd.ray>t);assert.equal(cast,'');
 desktopAttack(1,p);assert.ok(cd.ice>t);assert.equal(marks.length,1);
 desktopAttack(DESKTOP_CODES.KeyE,p);assert.ok(cd.wave>t);
 desktopAttack(DESKTOP_CODES.KeyQ,p);assert.ok(cd.shield>t);
 cd={};inventoryOpen=true;desktopAttack(0,p);inventoryOpen=false;assert.equal(cd.ray,undefined);
 leaveNightmare();
}
{
 const hp=player.hp,saved=cd; player.hp=37;healthHud();assert.equal($('hp').textContent,'37%');
 const stat={};const b={classList:{toggle(k,v){stat[k]=v}},setAttribute(){},style:{setProperty(k,v){stat[k]=v}},lastElementChild:{}};
 cd={shield:t+6};spellCooldownHud(b,'shield');assert.equal(b.lastElementChild.textContent,'6 с');assert.equal(stat['--cd-elapsed'],'50.00%');assert.equal(stat.cool,true);
 cd.shield=t+1.6;spellCooldownHud(b,'shield');assert.equal(b.lastElementChild.textContent,'1,6 с');
 cd={};spellCooldownHud(b,'shield');assert.equal(stat.cool,false);assert.equal(b.lastElementChild.hidden,true);
 player.hp=hp; cd=saved;
}
// New runs open a dedicated first selection and equip exactly three root attacks.
{
 $('mage').value='light';$('launch').onclick();
 assert.equal(starterPending(),true);assert.equal(treeOpen,true);assert.equal(skillPoints,3);
 assert.equal(purchase('ember'),false);assert.equal(purchase('shadow'),false);
 const any=(e,p)=>p(e)?e:e.children.map(c=>any(c,p)).find(Boolean);
 const pick=(k,apply=true)=>{
  const area=$('treeBranches');
  any(area,e=>e.dataset?.starterSpell===k).onclick();
  if(apply)any(area,e=>e.dataset?.starterToggle===k).onclick();
 };
 pick('firefly',false);
 assert.equal(skillPoints,3);assert.equal(Object.keys(ranks).length,0);assert.equal(starterDraft.length,0);
 assert.equal(any($('treeBranches'),e=>e.id==='starterConfirm').disabled,true);
 pick('firefly');pick('ice');pick('ray');
 assert.equal(skillPoints,3);assert.equal(slots.filter(Boolean).length,0);
 any($('treeBranches'),e=>e.dataset?.starterRemove==='firefly').onclick();
 assert.equal(any($('treeBranches'),e=>e.id==='starterConfirm').disabled,true);
 pick('spark');
 assert.equal(applyStarterDraft(),true);
 assert.equal(slots.map(x=>x||'-').join('|'),'ice|ray|spark|-');
 assert.equal(applyStarterDraft(),false);
 for(const k of Object.keys(catalog))assert.ok(spellTargetLabel(k),'targeting type for '+k);
 assert.equal(spellTargetLabel('spark'),'По одной цели');
 assert.equal(spellTargetLabel('ray'),'По направлению');
 assert.equal(spellTargetLabel('ice'),'Область в выбранной точке');
 assert.equal(spellTargetLabel('dawn'),'Лечение одной цели');
 assert.equal(starterPending(),false);assert.equal(skillPoints,0);$('treeClose').onclick();
 assert.equal(treeOpen,false);openTree();showSkillReset(true);resetSkills();
 assert.equal(skillPoints,3);assert.equal(Object.keys(ranks).length,0);assert.equal(slots.filter(Boolean).length,0);
 closeTree();
}
const old=t; await toggleScreen();assert.equal(focusGame,true);assert.equal($('screenHelp').hidden,false);closeScreenHelp();await toggleScreen();assert.equal(focusGame,false);assert.equal(t,old);
document.fullscreenEnabled=true;gameRoot.requestFullscreen=async()=>{document.fullscreenElement=gameRoot};document.exitFullscreen=async()=>{document.fullscreenElement=null};await toggleScreen();assert.equal(document.fullscreenElement,gameRoot);await toggleScreen();assert.equal(document.fullscreenElement,null);assert.equal(t,old)})();
`,box);
run.then(()=>console.log('PASS: 7 nightmare themes and bosses, campaign gates, sandbox, same-position transitions, spawns, 5 spell variants, cooldowns, 5 min / quick mode, win/loss, pause, simultaneous non-primary touch, rotation, native fullscreen and Safari-style fallback')).catch(e=>{console.error(e);process.exitCode=1});
