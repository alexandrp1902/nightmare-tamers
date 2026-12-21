const assert=require('node:assert/strict'),{spawn}=require('node:child_process'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),http=require('node:http');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nightmare-duo-'));
const edge=process.env.NIGHTMARE_EDGE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const browser=spawn(edge,['--headless=new','--disable-gpu','--remote-debugging-port=0','--no-first-run','--disable-extensions','--disable-renderer-backgrounding','--disable-background-timer-throttling','--user-data-dir='+dir,'about:blank'],{stdio:'ignore',windowsHide:true});
const delay=ms=>new Promise(r=>setTimeout(r,ms));
let proxy, spikeUntil=0;
function jitterPipe(input,output,direction){
 let next=0,i=0;
 input.on('data',buf=>{
   const now=Date.now();
   const gap=direction===1?[42,89,65,37,142,76,58,32][i++%8]:[38,65,46,80,41,32][i++%6];
   next=Math.max(now+gap,next+1,spikeUntil);
   setTimeout(()=>{if(!output.destroyed)output.write(buf)},next-now);
 });
 input.on('end',()=>setTimeout(()=>output.end(),Math.max(0,next-Date.now())+2));
 input.on('error',()=>output.destroy());
 output.on('error',()=>input.destroy());
}

const awaitFor=async fn=>{for(let i=0;i<90;i++){const v=await fn();if(v)return v;await delay(135)}throw Error('Condition timed out');};
let proc,web,clients=[],otherBrowser;
async function localPage(){
 web=http.createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname;if(p==='/'){res.setHeader('content-type','text/html;charset=utf-8');return res.end(fs.readFileSync('client/index.html'));}const assets={'/boss-art.js':'text/javascript;charset=utf-8','/boss-atlas-v1.png':'image/png','/enemy-rig.js':'text/javascript;charset=utf-8','/town-rig.js':'text/javascript;charset=utf-8','/enemy-image-art.js':'text/javascript;charset=utf-8','/enemy-atlas-v1.png':'image/png','/sasha-atlas-v2.png':'image/png','/mob-frame-art.js':'text/javascript;charset=utf-8','/school-art.js':'text/javascript;charset=utf-8','/school-atlas-v1.png':'image/png'};if(Object.hasOwn(assets,p)){res.setHeader('content-type',assets[p]);return res.end(fs.readFileSync('client'+p));}if(/^\/mob-frames\/(spider|bat|hand|vampire|snake|bone|zombie|mirror|alien|book|ghost)\.png$/.test(p)){res.setHeader('content-type','image/png');return res.end(fs.readFileSync('client'+p));}res.statusCode=404;res.end()});
 await new Promise(r=>web.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+web.address().port;
 const api='http://127.0.0.1:5195';
 proc=spawn('py',['-3','server/game.py','--host','127.0.0.1','--port','5195','--origin',origin],{windowsHide:true,stdio:'ignore',env:{...process.env,NIGHTMARES_DB_PATH:path.join(dir,'profiles.sqlite3')}});
 await awaitFor(()=>fetch(api+'/api/health').then(r=>r.ok).catch(()=>false));
 const tcp=require('node:net');
 proxy=tcp.createServer(c=>{const upstream=tcp.connect(5195,'127.0.0.1');jitterPipe(c,upstream,0);jitterPipe(upstream,c,1);});
 await new Promise(r=>proxy.listen(0,'127.0.0.1',r));
 return origin+'/?server='+encodeURIComponent('http://127.0.0.1:'+proxy.address().port);
}
async function tab(debug,url,delayMs){
 const target=await (await fetch(debug+'/json/new?about:blank',{method:'PUT'})).json();
 const ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.addEventListener('open',r);ws.addEventListener('error',j)});
 let seq=0;const wait=new Map(),errors=[],rates=[],preflights=[];
 ws.addEventListener('message',e=>{const o=JSON.parse(e.data);if(o.id&&wait.has(o.id)){wait.get(o.id)(o);wait.delete(o.id);}
 if(o.method==='Runtime.exceptionThrown')errors.push(o.params.exceptionDetails.exception?.description||o.params.exceptionDetails.text);
 if(o.method==='Network.responseReceived'&&o.params.response.status===429)rates.push(o.params.response.url);
 if(o.method==='Network.requestWillBeSent'&&o.params.request.method==='OPTIONS')preflights.push(o.params.request.url);
 });
 const cmd=async(method,params={})=>{const id=++seq,r=await new Promise(resolve=>{wait.set(id,resolve);ws.send(JSON.stringify({id,method,params}));});if(r.error)throw Error(JSON.stringify(r.error));return r.result};
 const ev=async(expression)=>{const r=await cmd('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};
 await cmd('Page.enable');await cmd('Runtime.enable');await cmd('Network.enable');
 await cmd('Emulation.setDeviceMetricsOverride',{width:390,height:650,deviceScaleFactor:2,mobile:true});
 await cmd('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
 await cmd('Network.emulateNetworkConditions',{offline:false,latency:delayMs,downloadThroughput:245000,uploadThroughput:110000,connectionType:'cellular4g'});
 await cmd('Page.navigate',{url});await awaitFor(()=>ev("document.readyState==='complete' && !!document.getElementById('homePlay')"));
 const t={ev,cmd,errors,rates,preflights,ws};clients.push(t);return t;
}

async function tapReal(t,selector){
 const {x,y}=await center(t,selector);
 await t.cmd('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
 await t.cmd('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
}
async function center(t,selector){
 return t.ev(`(()=>{const el=document.querySelector(${JSON.stringify(selector)});if(!el)throw Error('Missing '+${JSON.stringify(selector)});const r=el.getBoundingClientRect();return {x:Math.round((r.left+r.right)/2),y:Math.round((r.top+r.bottom)/2)}})()`);
}
async function dragReal(t,source,target){
 const p=await center(t,source), q=await center(t,target);
 await t.cmd('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});
 for(let i=1;i<=8;i++)await t.cmd('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:p.x+(q.x-p.x)*i/8,y:p.y+(q.y-p.y)*i/8}]});
 assert.equal(await t.ev(`document.querySelector(${JSON.stringify(target)}).classList.contains('drop-ready')`),true);
 await t.cmd('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 assert.equal(await t.ev("!!document.querySelector('.spell-ghost')"),false);
}
async function uiWorkshop(t){
 await tapReal(t,'#homePlay');
 await t.ev("creation={face:1,skin:2,hair:0,dye:1,hat:0,top:0,fit:1,pants:1,lower:0};updateCreator()");
 const before=await t.ev("$('avatarPreview').innerHTML");
 await tapReal(t,'[data-look=hair1]');
 assert.equal(await t.ev("creation.hair"),1);
 assert.notEqual(await t.ev("$('avatarPreview').innerHTML"),before);
 assert.equal(await t.ev("document.querySelectorAll('#creator select,#treePanel select').length"),0);
 const avatar=await t.cmd('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(os.tmpdir(),'nightmare-wardrobe.png'),Buffer.from(avatar.data,'base64'));
 await tapReal(t,'#magicTab');
 await tapReal(t,'#practiceSpells [data-spell-key=heal]');
 await tapReal(t,'#loadout [data-deck-slot="1"]');
 assert.equal(await t.ev('sets.light[1]'),'heal');
 await t.ev("launchCreator(300);skillPoints=2;openTree()");
 await tapReal(t,'[data-talent=shield]');
 await tapReal(t,'#talentDetails .rank-actions button');
 assert.equal(await t.ev('allocation("shield").power'),1);
 await t.ev("$('treeScroll').scrollTop=0");
 await dragReal(t,'#learnedLibrary [data-spell-key=shield] .spell-glyph','#learnedDeck [data-deck-slot="2"]');
 assert.deepEqual(await t.ev('learnedSlots'),['ray',null,'shield',null]);
 await delay(360);
 await tapReal(t,'#learnedLibrary [data-spell-key=ray]');
 assert.equal(await t.ev('equippedChoice'),'ray');
 await tapReal(t,'#learnedDeck [data-deck-slot="2"]');
 assert.deepEqual(await t.ev('learnedSlots'),['shield',null,'ray',null]);
 const y=await t.ev("$('learnedDeck').getBoundingClientRect().top");
 await t.ev("$('treeScroll').scrollTop=200");
 assert.equal(await t.ev("$('learnedDeck').getBoundingClientRect().top"),y);
 await t.ev("$('treeScroll').scrollTop=0");
 const book=await t.cmd('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(os.tmpdir(),'nightmare-grimoire.png'),Buffer.from(book.data,'base64'));
 await t.cmd('Emulation.setDeviceMetricsOverride',{width:780,height:360,deviceScaleFactor:2,mobile:true});
 await delay(300);
 assert.equal(await t.ev("$('learnedDeck').querySelectorAll('button').length===4 && $('treeScroll').clientHeight>120"),true);
 await t.cmd('Emulation.setDeviceMetricsOverride',{width:390,height:650,deviceScaleFactor:2,mobile:true});
 assert.deepEqual(t.errors,[]);
 await t.cmd('Page.reload');
 await awaitFor(()=>t.ev("document.readyState==='complete'&&!$('home').hidden"));
 console.log('PASS touchscreen wardrobe, taps, spell drag/swap, fixed slots, landscape');
}
async function uiOnlineSlots(t){
 await awaitFor(()=>t.ev("!$('skillsToggle').hidden"));
 await tapReal(t,'#skillsToggle');
 await awaitFor(()=>t.ev('treeOpen'));
 const k=await t.ev('learnedSlots[0]');
 assert.ok(k);
 await dragReal(t,'#learnedLibrary [data-spell-key='+k+'] .spell-glyph','#learnedDeck [data-deck-slot="3"]');
 await awaitFor(()=>t.ev('!net.training&&net.s.slots[3]==='+JSON.stringify(k)));
 await t.ev('stopOnline()');
 await t.cmd('Page.reload');
 await awaitFor(()=>t.ev("document.readyState==='complete'&&!$('home').hidden"));
 await t.ev("$('homeOnline').click()");
 await awaitFor(()=>t.ev("mode==='roster'&&!profileBusy&&!!savedProfile"));
 const id=await t.ev("savedProfile.characters.find(h=>h.name==='Тест Первый').id");
 await t.ev("document.querySelector('[data-character-id="+JSON.stringify(id)+"]').click()");
 await awaitFor(()=>t.ev('net?.s?.slots[3]==='+JSON.stringify(k)));
 console.log('PASS drag-to-slot persists after a real online reconnect');
}

async function uiAccount(t){
 await t.ev('openRoster()');
 await awaitFor(()=>t.ev("mode==='roster' && !profileBusy && !!savedProfile"));
 const id=await createThroughUI(t,aLook,'Сохранённый герой');
 const name='Workshop'+Date.now().toString(36), pass='test-only-SpellBook!42';
 const put=async(password)=>t.ev("$('accountUser').value="+JSON.stringify(name)+";$('accountPass').value="+JSON.stringify(password)+";$('accountForm').requestSubmit()");
 await t.ev("$('accountToggle').click();$('accountSignUp').click()");
 assert.equal(await t.ev("$('accountPass').autocomplete"),'new-password');
 await put(pass);
 await awaitFor(()=>t.ev("!profileBusy&&savedProfile?.username==="+JSON.stringify(name)));
 assert.equal(await t.ev("savedProfile.characters[0].id"),id);
 assert.equal(await t.ev("$('showRecovery').hidden"),true);
 assert.equal(await t.ev("$('accountPass').value"),'');
 await t.ev("$('accountLogout').click()");
 await awaitFor(()=>t.ev("!profileBusy&&!savedProfile&&!savedProfileKey()"));
 await t.cmd('Page.reload');
 await awaitFor(()=>t.ev("document.readyState==='complete'&&!$('home').hidden"));
 await t.ev("$('homeCreate').click()");
 await awaitFor(()=>t.ev("!profileBusy&&!savedProfile&&accountMode==='login'"));
 await put('not-the-test-password');
 await awaitFor(()=>t.ev("!profileBusy&&$('rosterStatus').textContent.startsWith('Неверный')"));
 await put(pass);
 await awaitFor(()=>t.ev("!profileBusy&&savedProfile?.username==="+JSON.stringify(name)));
 assert.deepEqual(await t.ev("savedProfile.characters.map(c=>c.id)"),[id]);
 assert.deepEqual(t.errors,[]);
 console.log('PASS register/link same roster, revoke session, login from fresh guest, preserve hero ID');
}

async function clickDom(t,expr){return t.ev(expr)}
async function runGearUi(t){
 await t.ev("$('homePlay').click();$('launchQuick').click();openInventory()");
 await awaitFor(()=>t.ev("inventoryOpen && $('itemCells').children.length>=8"));
 await tapReal(t,'#bagTabs button:last-child');
 assert.equal(await t.ev("gearTab"),'loot');
 await tapReal(t,'.loot-boss-picker button:last-child');
 assert.equal(await t.ev("lootBookTier"),5);
 assert.deepEqual(await t.ev("Array.from(document.querySelectorAll('.loot-row>strong'),x=>x.textContent)"),['30%','22%','18%','16%','14%']);
 assert.ok((await t.ev("document.querySelector('.loot-row').textContent")).includes('2,5'));
 const table=await t.cmd('Page.captureScreenshot',{format:'png'});
 fs.writeFileSync(path.join(os.tmpdir(),'nightmare-loot-journal.png'),Buffer.from(table.data,'base64'));
 await tapReal(t,'#bagTabs button:first-child');
 await tapReal(t,'#itemCells button:first-child');
 await t.ev("[...$('itemDetails').querySelectorAll('button')].find(b=>b.textContent==='Надеть').click()");
 assert.equal(await t.ev('currentGear().hand'),'twig-sword');
 // Enable the next three clothing items for a legible before/after check.
 await t.ev("for(const it of localGear.bag.slice())if(['star-hat','mist-cape','pillow-armor'].includes(it.kind))itemAction('equip',it.id);closeInventory()");
 const plain=await t.cmd('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(os.tmpdir(),'nightmare-gear-city.png'),Buffer.from(plain.data,'base64'));
 await awaitFor(()=>t.ev("!$('veil').hidden"));
 await tapReal(t,'#veil');await tapReal(t,'#dreamConfirmApply');await awaitFor(()=>t.ev('!!twilight'));
 const dream=await t.cmd('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(os.tmpdir(),'nightmare-gear-dream.png'),Buffer.from(dream.data,'base64'));
 assert.equal(await t.ev("localGear.equipped.hand.kind==='twig-sword' && gearName(localGear.equipped.hand)==='Лунный меч'"),true);
 assert.ok(await t.ev("startBoss();boss.hp=0;tickBoss(0);rewardPhase()&&twilight&&groundGear().length===1"));
 await awaitFor(()=>t.ev("!$('veil').hidden&&$('veil').textContent.includes('Вернуться')"));
 await tapReal(t,'#veil');await tapReal(t,'#dreamConfirmApply');
 assert.ok(await t.ev("!twilight&&!rewardPhase()&&groundGear().length===0"));
 await t.ev("begin(300);player.x=firstDream.x;player.y=firstDream.y;resetProgress('light');startNightmare();skillPoints=1;openTree()");
 const a=await t.ev('t');
 await delay(450);
 assert.ok(await t.ev('t')>a+.2);
 await t.ev("branch='light';treeDetail='shield';renderTree();$('talentDetails').querySelector('button').click()");
 assert.equal(await t.ev("allocation('shield').power"),1);
 await t.ev('closeTree()');assert.deepEqual(t.errors,[]);
 await t.cmd('Page.reload');await awaitFor(()=>t.ev("document.readyState==='complete'&&!$('home').hidden"));
 console.log('PASS mobile browser: equipment/city-to-dream display, skills panel clock continues, learn shield in combat');
}
async function runOnlineGear(t){
 const hero=await enter(t,aLook);
 await awaitFor(()=>t.ev("net?.gear?.bag.length&&!document.getElementById('inventoryToggle').hidden"));
 await tapReal(t,'#inventoryToggle');
 await awaitFor(()=>t.ev('inventoryOpen'));
 await tapReal(t,'#itemCells button:first-child');
 await t.ev("[...$('itemDetails').querySelectorAll('button')].find(b=>b.textContent==='Надеть').click()");
 await awaitFor(()=>t.ev("net?.gear?.equipped?.hand?.kind==='twig-sword'&&!net.gearPending"));
 await t.ev("$('equipmentCells').children[0].click();[...$('itemDetails').querySelectorAll('button')].find(b=>b.textContent==='Положить на землю').click()");
 await awaitFor(()=>t.ev("!net.gearPending&&!net.gear.equipped.hand&&net.groundGear.length>0"));
 await t.ev('closeInventory()');
 await awaitFor(()=>t.ev("!$('nearItem').hidden&&!!nearestGroundItem()"));
 await tapReal(t,'#nearItem');
 await awaitFor(()=>t.ev("!net.gearPending&&net.gear.bag.some(i=>i.kind==='twig-sword')"));
 await t.ev("openInventory();const it=net.gear.bag.find(i=>i.kind==='twig-sword');itemAction('stash',it.id)");
 await awaitFor(()=>t.ev("!net.gearPending&&net.gear.stash.some(i=>i.kind==='twig-sword')"));
 assert.ok(hero);assert.deepEqual(t.errors,[]);
 console.log('PASS online browser: equip, drop, pick up, put in chest (all server snapshots acknowledged)');
}
const aLook={face:1,skin:4,hair:2,dye:1,hat:2,top:7,fit:0,pants:3,lower:1};
const bLook={face:5,skin:1,hair:3,dye:4,hat:3,top:2,fit:2,pants:6,lower:2};
async function createThroughUI(t,look,name,school='light'){
 await t.ev("document.querySelector('#newHero').click();creation="+JSON.stringify(look)+";document.querySelector('#heroName').value="+JSON.stringify(name)+";document.querySelector('#creatorSchool').value="+JSON.stringify(school)+";document.querySelector('#saveHero').click()");
 return await awaitFor(()=>t.ev("mode==='roster' && savedProfile?.characters.find(h=>h.name==="+JSON.stringify(name)+")?.id"));
}
async function enter(t,look,extra=false){
 if(process.argv.includes('--legacy')){
  await t.ev("document.querySelector('#homePlay').click();creation="+JSON.stringify(look)+";onlineJoin();");
  return await awaitFor(()=>t.ev("net && net.s?.me.id"));
 }
 await t.ev("document.querySelector('#homeOnline').click()");
 await awaitFor(()=>t.ev("mode==='roster' && !profileBusy && accountMode==='register'"));
 await t.ev("$('accountUser').value="+JSON.stringify('Duo'+Date.now().toString(36)+Math.random().toString(36).slice(2,7))+";$('accountPass').value='test-only-SpellBook!42';$('accountForm').requestSubmit()");
 await awaitFor(()=>t.ev("!profileBusy&&!!savedProfile?.username"));
 const first=await createThroughUI(t,look,'Тест Первый');
 if(extra){
  const sec=await createThroughUI(t,bLook,'Тест Второй','dark');
  assert.notEqual(first,sec);
  assert.deepEqual(await t.ev("savedProfile.characters.map(h=>[h.name,h.level,h.school])"),[['Тест Первый',1,'light'],['Тест Второй',1,'dark']]);
  assert.equal(await t.ev("savedProfileKey()===savedProfile.profileKey"),true);
  await t.cmd('Page.reload');
  await awaitFor(()=>t.ev("typeof openRoster==='function'&&document.readyState==='complete'&&!document.querySelector('#home').hidden"));
  await t.ev("document.querySelector('#homeOnline').click()");
  await awaitFor(()=>t.ev("mode==='roster'&&!profileBusy&&savedProfile?.characters.length===2"));
  assert.equal(await t.ev("document.querySelectorAll('.character-tile').length"),2);
 }
 await t.ev("document.querySelector('[data-character-id="+JSON.stringify(first)+"]').click()");
 return await awaitFor(()=>t.ev("net && net.s?.me.id"));
}


async function uiElements(t){
 await t.ev("$('homePlay').click();sets.light=['stormCharge','fireOrbit','fireTrail','fireWall'];$('quickChoices').children[2].click();$('launchQuick').click()");
 await awaitFor(()=>t.ev("!$('veil').hidden"));await tapReal(t,'#veil');await tapReal(t,'#dreamConfirmApply');
 await awaitFor(()=>t.ev("!!twilight"));
 await t.ev("player.x=180;player.y=245;spawnAt=40;for(const it of localGear.bag.slice())if(['t3-hand','t3-cloak','t3-body'].includes(it.kind))itemAction('equip',it.id);");
 await tapReal(t,'.spell[data-spell=stormCharge]');
 await tapReal(t,'.spell[data-spell=fireOrbit]');
 assert.ok(await t.ev("localZones.some(z=>z.kind==='stormCharge')&&localZones.some(z=>z.kind==='fireOrbit')"));
 const sample=await t.ev(`(()=>{
  const a={id:8881,theme:'snake',x:203,y:245,hp:16,max:16,phase:0};
  const b={id:8882,theme:'snake',x:180,y:274,hp:16,max:16,phase:0};
  mobs=[a,b];localAutoAttack();
  const direction=fx.findLast(f=>f.kind==='gear-strike');
  t+=1.13;tickSustained();localAutoAttack();draw();
  return {hp:[a.hp,b.hp],element:direction.element,style:direction.style,toward:direction.x>direction.ox,motion:localSwingEnd>t};
 })()`);
 assert.equal(sample.element,'fire');assert.equal(sample.style,'axe');assert.equal(sample.toward,true);
 assert.ok(sample.hp.every(h=>h<16));
 await t.ev(`(()=>{
  t+=.14;localSwingAt=0;localGearNext={};localAutoAttack();
  addElementPulse('storm',player.x,player.y,68,[[203,245],[180,274]]);
  draw();
 })()`);
 const shot=await t.cmd('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(os.tmpdir(),'nightmare-elemental-fx.png'),Buffer.from(shot.data,'base64'));
 await t.ev("openInventory();gearTab='loot';lootBookTier=3;renderInventory()");
 assert.ok((await t.ev("document.querySelector('.loot-row').textContent")).includes('огонь'));
 assert.deepEqual(t.errors,[]);
 console.log('PASS mobile browser: one tap enables lightning and orbit, elemental weapon and independent gear damage, catalog shows weapon element');
}
async function uiEmber(t){
 await tapReal(t,'#homePlay');
 await t.ev("document.getElementById('launchBossPreview').scrollIntoView({block:'center',behavior:'instant'});true");
 await tapReal(t,'#launchBossPreview');
 await awaitFor(()=>t.ev('!!boss&&mode==="play"'));
 await t.ev("boss=null;bossWarnings=[];bossImpacts=[];t=8;clock=36;spawnAt=Infinity;slots=['ember','ray','ice','shield'];bindSlots();delete cd.ember;true");
 await tapReal(t,'.spell[data-spell=ember]');
 assert.equal(await t.ev('cast'),'ember');
 const view=await t.ev("fire(cast,{x:player.x+65,y:player.y-12});const e=orbs.at(-1);t=e.born+.16;mode='paused';draw();[e.ox,e.oy,...emberPoint(e,.5),e.x,e.y,fx.some(z=>z.kind==='ember-impact')]");
 assert.ok(view[2]>view[0]&&view[2]<view[4]&&view[3]<view[5]&&!view[6], 'projectile must be visible between hand and target before impact');
 const shot=await t.cmd('Page.captureScreenshot',{format:'png'});
 fs.writeFileSync(path.join(os.tmpdir(),'nightmare-ember-flight.png'),Buffer.from(shot.data,'base64'));
 assert.equal(await t.ev("t=orbs[0].end+.005;stepEmbers();draw();!orbs.length&&fx.some(z=>z.kind==='ember-impact')"),true);
 assert.deepEqual(t.errors,[]);
 console.log('PASS mobile touch: fireball button, visible hand-to-target flight, distinct impact, no browser exceptions');
}

async function uiSharedPause(a,b){
 const [idA,idB]=await Promise.all([a,b].map(async t=>{
  await t.ev("$('homePlay').click();onlineJoin();");
  return await awaitFor(()=>t.ev('net?.live&&net.s?.me.id'));
 }));
 assert.notEqual(idA,idB);
 await Promise.all([a,b].map(async t=>{
  await t.ev("moveStick(-.35,0)");
  await awaitFor(()=>t.ev("net?.s?.me.x<17"));
  await t.ev("moveStick(0,0);true");
  await awaitFor(()=>t.ev("!!nearDream()&&!$('veil').hidden"));
 }));
 await tapReal(a,'#veil');await tapReal(a,'#dreamConfirmApply');
 const room=await awaitFor(()=>a.ev('net?.s?.room?.id'));
 await awaitFor(()=>b.ev('net?.s?.room?.id==='+room+'&&!!net.s.room.pauseSupported'));
 // B is not the person who created the dream.
 await tapReal(b,'#pause');
 await Promise.all([a,b].map(t=>awaitFor(()=>t.ev("roomPaused()&&!$('sharedPause').hidden"))));
 const frozen=await Promise.all([a,b].map(t=>t.ev('[t,clock,player.x,player.y]')));
 await a.ev("window.dispatchEvent(new Event('blur'));key.KeyW=true");
 await delay(850);
 assert.deepEqual(await Promise.all([a,b].map(t=>t.ev('[t,clock,player.x,player.y]'))),frozen);
 const shot=await b.cmd('Page.captureScreenshot',{format:'png'});
 fs.writeFileSync(path.join(os.tmpdir(),'nightmare-shared-pause.png'),Buffer.from(shot.data,'base64'));
 await tapReal(a,'#resumeDream');
 await Promise.all([a,b].map(t=>awaitFor(()=>t.ev("net?.s?.room&&!roomPaused()&&$('sharedPause').hidden"))));
 await awaitFor(()=>b.ev('clock<'+String(frozen[1][1]-.2)));
 await tapReal(b,'#pause');
 await Promise.all([a,b].map(t=>awaitFor(()=>t.ev("roomPaused()&&!$('sharedPause').hidden"))));
 assert.equal(await b.ev("$('leavePausedDream').textContent.trim()"),'Выйти');
 await tapReal(b,'#leavePausedDream');await tapReal(b,'#dreamConfirmApply');
 await awaitFor(()=>b.ev("net?.s?.room===null&&$('sharedPause').hidden"));
 assert.equal(await a.ev('roomPaused()&&net.s.room.id==='+room),true);
 await tapReal(a,'#resumeDream');
 await awaitFor(()=>a.ev('net?.s?.room&&!roomPaused()'));
 assert.deepEqual(a.errors,[]);assert.deepEqual(b.errors,[]);
 console.log('PASS two touch clients: non-host pauses, all room clocks/input freeze, teammate resumes, personal exit while paused');
}
async function uiReconnect(t){
 const seed=await t.ev(`(async()=>{
  const api=apiRoot(),p=await apiPost(api,'register',{username:'Reload'+Date.now(),password:'Temporary-Local-Test!50'});
  refreshProfileState(p);
  return (await apiPost(api,'character',{profileKey:p.profileKey,name:'Reload Hero',school:'light',look:characterLook(creation)})).character.id;
 })()`);
 const roster=async()=>{
  await t.ev("$('homeOnline').click()");
  await awaitFor(()=>t.ev("mode==='roster'&&!profileBusy&&savedProfile?.characters.length===1"));
  await t.ev("document.querySelector('[data-character-id='+JSON.stringify("+JSON.stringify(seed)+")+']').click()");
 };
 await roster();
 const id=await awaitFor(()=>t.ev("net?.live&&net.s?.me.id"));
 await t.ev("key.KeyA=true");
 await awaitFor(()=>t.ev("net?.s?.me.x<17"));
 await t.ev("delete key.KeyA;true");
 await awaitFor(()=>t.ev("nearDream()&&!$('veil').hidden"));
 await tapReal(t,'#veil');await tapReal(t,'#dreamConfirmApply');
 const room=await awaitFor(()=>t.ev("net?.s?.room?.id"));
 await t.cmd('Page.reload',{ignoreCache:true});
 await awaitFor(()=>t.ev("document.readyState==='complete'&&typeof openRoster==='function'&&!$('home').hidden"));
 await roster();
 await awaitFor(()=>t.ev("!$('switchDevice').hidden&&!$('switchDevice').disabled"));
 assert.match(await t.ev("$('switchDevice').textContent"),/тот же бой/i);
 await t.ev("$('switchDevice').click()");
 await awaitFor(()=>t.ev('net?.s?.room?.id==='+room));
 assert.equal(await t.ev("net.s.me.id"),id);
 assert.deepEqual(t.errors,[]);
 console.log('PASS browser reload keeps a signed-in hero in the same live battle and offers a clear resume button');
}
async function uiFlipbook(t){
 const types=['spider','bat','hand','vampire','snake','bone','zombie','mirror','alien','book','ghost'];
 const result=await awaitFor(()=>t.ev(`(()=>{
   const api=window.NightmareFrameMobs;if(!api||!${JSON.stringify(types)}.every(k=>api.warm(k)))return null;
   const canvas=document.createElement('canvas');canvas.width=canvas.height=120;
   const ctx=canvas.getContext('2d');
   const shot=(kind,dir,i,moving)=>{ctx.clearRect(0,0,120,120);
    api.draw(ctx,{kind,x:60,y:73,dir,now:[0,.155,.295,.437][i],moving,stepPhase:i*Math.PI/2+.011,attack:0,rise:1,phase:0});
    return canvas.toDataURL()};
   return Object.fromEntries(${JSON.stringify(types)}.map(kind=>[kind,{
    dirs:['down','right','up','left'].map(dir=>new Set([0,1,2,3].map(i=>shot(kind,dir,i,true))).size),
    idle:shot(kind,'down',0,false)===shot(kind,'down',3,false)
   }]));
 })()`));
 for(const [kind,o] of Object.entries(result)){
  assert.ok(o.dirs.every(n=>n>=3),kind+' must render at least 3 distinct drawn poses per direction: '+o.dirs);
  if(!['bat','ghost'].includes(kind))assert.equal(o.idle,true,kind+' must not jitter while idle');
 }
 await tapReal(t,'#homePlay');
 await t.ev("document.querySelector('#quickChoices').scrollIntoView({block:'center',behavior:'instant'});true");
 await tapReal(t,'#quickChoices button:last-child');
 await t.ev("document.getElementById('launchBossPreview').scrollIntoView({block:'center',behavior:'instant'});true");
 await tapReal(t,'#launchBossPreview');
 await awaitFor(()=>t.ev("!!boss&&activeDream?.id==='school-dream'"));
 await t.ev("boss=null;bossWarnings=[];bossImpacts=[];nearMed=Infinity;spawnAt=Infinity;player.x=170;player.y=254;mobs=[{id:9800,theme:'book',x:210,y:245,phase:.3,hp:3,max:3,s:0},{id:9801,theme:'ghost',x:130,y:245,phase:.7,hp:3,max:3,s:0}];t=13;clock=30;draw();true");
 const scene=await t.cmd('Page.captureScreenshot',{format:'png'});
 fs.writeFileSync(path.join(os.tmpdir(),'nightmare-whole-frame-school.png'),Buffer.from(scene.data,'base64'));
 assert.deepEqual(t.errors,[]);
 console.log('PASS mobile: all 11 full sprites advance through drawn frames in four directions, idle poses stable, school physically renders books and ghosts');
}

async function uiBossGait(debug,url){
 for(const [index,kind,stride] of [[2,'dragon',18],[5,'mirror',21]]){
  const t=await tab(debug,url,24);
  await tapReal(t,'#homePlay');
  await t.ev("document.querySelector('#quickChoices').scrollIntoView({block:'center',behavior:'instant'});true");
  await tapReal(t,'#quickChoices button:nth-child('+(index+1)+')');
  await t.ev("document.getElementById('launchBossPreview').scrollIntoView({block:'center',behavior:'instant'});true");
  await tapReal(t,'#launchBossPreview');
  await awaitFor(()=>t.ev("!!boss&&!!window.NightmareBossArt"));
  const received=await t.ev(`(()=>{
   mode='paused';bossPose=null;
   bossWarnings=[];bossImpacts=[{kind:${JSON.stringify(kind==='dragon'?'dragonBreath':'stormBolt')},a:Math.PI,x:boss.x,y:boss.y,at:t-.11,end:t+.395}];
   const original=NightmareBossArt.draw, poses=[];
   NightmareBossArt.draw=(c,o)=>{if(o.kind===${JSON.stringify(kind)})poses.push([o.dir,o.stepPhase,o.moving,o.attack]);return original(c,o)};
   draw();boss.x+=${stride/2};t+=.06;draw();boss.y-=4;t+=.06;draw();boss.x-=5;t+=.06;draw();boss.y+=5;t+=.06;draw();
   NightmareBossArt.draw=original;return poses;
  })()`);
  assert.ok(received.length===5,kind+' rendered 5 gait poses');
  assert.deepEqual(received.slice(1).map(x=>x[0]),['right','up','left','down'],kind+' must face real travel');
  assert.ok(Math.abs(received[1][1]-Math.PI)<1e-6);
  assert.ok(received.slice(1).every(x=>x[2]&&!x[3]),'lingering attack must not run backward');
  assert.deepEqual(t.errors,[]);
 }
 console.log('PASS mobile browser: boss gait follows actual travel in four directions after a cast, no backward pose');
}

async function uiBossArt(debug,url) {
 const roster=[['spider','Паук-кошмар'],['vampire','Граф Дракула'],['dragon','Огненный дракон'],['iceking','Ледяной король']];

 for(let i=0;i<roster.length;i++){
  const t=await tab(debug,url,24);
  await tapReal(t,'#homePlay');
  const controls=await t.ev("Array.from($('quickChoices').querySelectorAll('button')).map((b,i)=>b.getAttribute('aria-pressed'))");
  if(i===0){if(controls.length>=6)roster.push(['alien','Капитан Марс']);roster.push(['mirror','Зеркальный Саша']);if(controls.length===7)roster.push(['teacher','Учительница математики']);}
  assert.equal(controls.length,roster.length);
  const [kind,label]=roster[i];
  await t.ev("document.querySelector('#quickChoices').scrollIntoView({block:'center',behavior:'instant'});true"); await tapReal(t,'#quickChoices button:nth-child('+(i+1)+')');
  await t.ev("document.getElementById('launchBossPreview').scrollIntoView({block:'center',behavior:'instant'});true"); await tapReal(t,'#launchBossPreview');
  await awaitFor(()=>t.ev('!!boss&&mode==="play"'));
  assert.deepEqual(await t.ev('[bossKind(boss),bossLabel(boss),dreamInfo().i]'),[kind,label,i]);
  const results=await awaitFor(()=>t.ev(`(()=>{
   const c=document.createElement('canvas');c.width=c.height=160;
   const ctx=c.getContext('2d');
   const frames=[];
   for(const dir of ['up','down','left','right']){
    ctx.clearRect(0,0,160,160);
    const rig=${JSON.stringify(kind)}==='teacher'?window.NightmareSchool:window.NightmareBossArt;
    if(!rig?.draw(ctx,{kind:${JSON.stringify(kind)},dir,now:0,x:80,y:120,moving:false,attack:false}))return null;
    frames.push(c.toDataURL());
   }
   return new Set(frames).size;
  })()`));
  assert.equal(results,4);
  if(kind==='mirror')assert.equal(await t.ev("performance.getEntriesByType('resource').some(r=>r.name.includes('sasha-atlas-v2.png'))"),true);
 await t.ev("boss.x=player.x+40;boss.y=player.y-52;boss.next=t+0.2;bossWarnings=[];bossImpacts=[];draw();true");
  if(['dragon','iceking','alien','mirror','teacher'].includes(kind)) {
   const shot=await t.cmd('Page.captureScreenshot',{format:'png'});
   fs.writeFileSync(path.join(os.tmpdir(),'nightmare-boss-'+kind+'.png'),Buffer.from(shot.data,'base64'));
  }
  assert.deepEqual(t.errors,[]);
  await t.cmd('Page.navigate',{url:'about:blank'});
 }
 console.log('PASS '+roster.length+' touch-accessible practice bosses; each renders four directional poses');
}

async function uiCharacterParts(debug,url){
 const t=await tab(debug,url,24);
 const types=['spider','bat','hand','vampire','snake','bone','zombie','mirror','alien'];
 assert.deepEqual(await t.ev("['twig-sword','t1-hand'].map(kind=>[gearName({kind},false),gearName({kind},true)])"),[['Лунный меч','Лунный меч'],['Ивовый меч','Ивовый меч']]);
 const sample=await awaitFor(()=>t.ev(`(()=>{
  if(!window.NightmareImageMobs||!window.NightmareTownRig)return null;
  const c=document.createElement('canvas');c.width=c.height=128;
  const ctx=c.getContext('2d');
  const get=(scope,pose)=>{ctx.clearRect(0,0,128,128);return scope(ctx,pose)?c.toDataURL():null;};
  const types=${JSON.stringify(types)},out={},portraits=[];
  for(const kind of types){
   const p={kind,x:64,y:70,dir:'right',now:1.14,phase:1.3,moving:false,attack:0};
   const base=get(NightmareImageMobs.draw,p);if(!base)return null;
   portraits.push(base);
   const poses=[get(NightmareImageMobs.draw,{...p,moving:true}),get(NightmareImageMobs.draw,{...p,attack:.9}),get(NightmareImageMobs.draw,{...p,dir:'left'}),get(NightmareImageMobs.draw,{...p,dir:'up'}),get(NightmareImageMobs.draw,{...p,dir:'down'})];
   if(new Set([base,...poses.slice(2)]).size!==4)return null;
   out[kind]=poses.map(x=>!!x&&x!==base);
  }
  const city=dreamSites.map(d=>{
   const p={kind:d.id,x:64,y:64,now:.1,phase:d.i};
   return [get(NightmareTownRig.drawSleep,p),get(NightmareTownRig.drawSleep,{...p,now:1.7})];
  });
  return {out,enemyCount:new Set(portraits).size,cityCount:new Set(city.map(p=>p[0])).size,cityMotion:city.every(([a,b])=>!!a&&!!b&&a!==b)};
 })()`));
 assert.equal(sample.enemyCount,9);assert.equal(sample.cityCount,7);assert.equal(sample.cityMotion,true);
 for(const k of types)assert.deepEqual(sample.out[k],[true,true,true,true,true],k+' idle/walk/hit/facing should have distinct poses');
 await tapReal(t,'#homePlay');
 await t.ev("document.getElementById('launchBossPreview').scrollIntoView({block:'center',behavior:'instant'});true");
 await tapReal(t,'#launchBossPreview');await awaitFor(()=>t.ev('!!boss&&mode==="play"'));
 await awaitFor(()=>t.ev('(net?.avatar.parts??liveSprites).length===6'));
 // Draw the ordinary rigs through the actual game renderer, not just the API.
 await t.ev(`(()=>{
  boss=null;bossWarnings=[];bossImpacts=[];t=13;clock=32;spawnAt=Infinity;
  mobs=${JSON.stringify(types)}.map((theme,i)=>({theme,id:9800+i,x:player.x+(i%3-1)*53,y:player.y+((i/3|0)-1)*43,hp:3,max:3,boss:false,phase:i+.4,flash:0,artHit:i%2?{x:player.x+40,y:player.y,end:t+.22}:null}));
  mode='paused';draw();return true;
 })()`);
 const shot=await t.cmd('Page.captureScreenshot',{format:'png'});
 fs.writeFileSync(path.join(os.tmpdir(),'nightmare-enemy-rig-scene.png'),Buffer.from(shot.data,'base64'));
 assert.deepEqual(t.errors,[]);
 console.log('PASS mobile browser: independently animated walk, contact, and facing of 9 GPT Image mob types, 7 animated sleeping NPCs, existing six-layer hero');
}

function assertMotion(data,sign){
 const frames=data.slice(1,-2);assert.ok(frames.length>35);
 const deltas=frames.map((r,i)=>i?[(r[1]-frames[i-1][1])*sign,r[0]-frames[i-1][0]]:[0,1]);
 const reversing=deltas.filter(([x,dt],i)=>frames[i][0]-data[0][0]<880&&x<-Math.max(.65,dt*.032)).length;
 assert.ok(reversing<=2,'local rollback frames '+reversing);
 const maxStop=Math.max(...deltas.slice(-24).map(([x,dt])=>Math.abs(x)/Math.max(.012,dt/1000)));
 assert.ok(maxStop<52,'abrupt correction after release '+maxStop);
 const maxRemote=Math.max(...frames.map((r,i)=>i?Math.abs(r[2]-frames[i-1][2]):0));
 assert.ok(maxRemote<9,'remote jump '+maxRemote);
 assert.ok(Math.abs(frames.at(-1)[2]-frames[0][2])>40,'remote actor did not move');
 console.log('frames='+frames.length+' local rollback='+reversing+' max peer step='+maxRemote.toFixed(1));
}
(async()=>{
 const url=process.argv[2]||await localPage();
 const port=await awaitFor(()=>{try{return fs.readFileSync(path.join(dir,'DevToolsActivePort'),'utf8').split('\n')[0]}catch{return null}});
 const debug='http://127.0.0.1:'+port;
 if(process.env.NIGHTMARE_TEST_RECONNECT==='1'){await uiReconnect(await tab(debug,url,40));return;}
 if(process.env.NIGHTMARE_TEST_EMBER==='1'){const page=await tab(debug,url,25);await uiEmber(page);return;}
 if(process.env.NIGHTMARE_TEST_CHARACTER_PARTS==='1'){await uiCharacterParts(debug,url);return;}
 if(process.env.NIGHTMARE_TEST_FLIPBOOK==='1'){const page=await tab(debug,url,22);await uiFlipbook(page);return;}
 if(process.env.NIGHTMARE_TEST_BOSS_GAIT==='1'){await uiBossGait(debug,url);return;}
 if(process.env.NIGHTMARE_TEST_BOSSES==='1'){await uiBossArt(debug,url);return;}
 if(process.env.NIGHTMARE_TEST_ACCOUNT==='1'){
  const work=await tab(debug,url,20);await uiAccount(work);return;
 }
 if(process.env.NIGHTMARE_TEST_ELEMENTS==='1'){
  const work=await tab(debug,url,20);await uiElements(work);return;
 }
 if(process.env.NIGHTMARE_TEST_GEAR==='1'){
  const work=await tab(debug,url,20);await runGearUi(work);await runOnlineGear(work);return;
 }
 if(process.env.NIGHTMARE_TEST_WORKSHOP==='1'){
  const work=await tab(debug,url,20);await uiWorkshop(work);await enter(work,aLook);await uiOnlineSlots(work);return;
 }
 const second=fs.mkdtempSync(path.join(os.tmpdir(),'nightmare-duo-'));
 otherBrowser=spawn(edge,['--headless=new','--disable-gpu','--remote-debugging-port=0','--no-first-run','--disable-extensions','--disable-renderer-backgrounding','--disable-background-timer-throttling','--user-data-dir='+second,'about:blank'],{stdio:'ignore',windowsHide:true});
 const port2=await awaitFor(()=>{try{return fs.readFileSync(path.join(second,'DevToolsActivePort'),'utf8').split('\n')[0]}catch{return null}});
 const hosted=!!process.argv[2];
 const a=await tab(debug,url,hosted?110:40),b=await tab('http://127.0.0.1:'+port2,url,hosted?175:65);
 if(process.env.NIGHTMARE_TEST_PAUSE==='1'){await uiSharedPause(a,b);return;}
 const [idA,idB]=await Promise.all([enter(a,aLook,true),enter(b,bLook)]);
 await Promise.all([a,b].map(t=>awaitFor(()=>t.ev("!!net?.live"))));
 await Promise.all([a,b].map(t=>t.cmd('Emulation.setCPUThrottlingRate',{rate:2})));
 for(const [t,id,look] of [[a,idB,bLook],[b,idA,aLook]]){
  const p=await awaitFor(()=>t.ev("(()=>{let p=net.peers.get("+id+");return p?.rig.parts.length===6 ? p.look:null})()"));
  assert.deepEqual(p,look);
 }
 const run=(tab,id,key)=>tab.ev("new Promise(resolve=>{const out=[];const start=performance.now();key."+key+"=true;const f=now=>{if(now-start>890)delete key."+key+";out.push([now,player.x,net.peers.get("+id+")?.sx,net.cameraX]);if(now-start<1360)requestAnimationFrame(f);else resolve(out)};requestAnimationFrame(f);})");
 if(!hosted)setTimeout(()=>{spikeUntil=Date.now()+365},430);
 const [pa,pb]=await Promise.all([run(a,idB,'KeyA'),run(b,idA,'KeyD')]);assertMotion(pa,-1);assertMotion(pb,1);
 for(const data of [pa,pb])assert.ok(Math.max(...data.slice(1).map((r,i)=>Math.abs(r[3]-data[i][3])))<23,'camera jumped');
 await delay(1500);
 for(const [t,peer] of [[a,idB],[b,idA]]){const p=await t.ev("(()=>{const p=net.peers.get("+peer+");const end=p.samples.at(-1);return [Math.abs(p.sx-end.x),Math.abs(player.x-net.s.me.x)]})()");assert.ok(p[0]<4&&p[1]<8,'standstill convergence '+p);assert.deepEqual(t.errors,[]);assert.deepEqual(t.rates,[]);assert.ok(!t.preflights.some(url=>url.endsWith('/step')),'unexpected gameplay preflight '+t.preflights);}
 const before=await a.ev("net.s.me.id");
 await a.ev("net.socket.close();true");
 await awaitFor(()=>a.ev("!net.live && net.seq>3"));
 await delay(450);assert.equal(await a.ev("net.s.me.id"),before);
 await a.ev("net.reopen=performance.now();true");
 await awaitFor(()=>a.ev("!!net.live"));
 assert.equal(await a.ev("net.s.me.id"),before);
 console.log('PASS direct socket, jitter, blocking interval, and HTTP fallback preserve guest');
 console.log('PASS two live browsers: matching avatar parts, LTE-style latency, movement, stops, no snapshot throttles');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{
 for(const t of clients){await t.ev('typeof net!=="undefined"&&net&&stopOnline()').catch(()=>{});}
 await delay(400);clients.forEach(t=>t.ws.close());browser.kill();if(otherBrowser)otherBrowser.kill();if(proxy)proxy.close();if(proc)proc.kill();if(web)web.close();
});
