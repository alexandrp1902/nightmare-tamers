const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),http=require('node:http'),{spawn,execFileSync}=require('node:child_process');
const local=path.resolve(__dirname,'../client'),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'nightmare-v3-qa-'));
const old=execFileSync('git',['cat-file','blob','f69b8a17037b38722ab4cd9fa192f69568e943f7:client/index.html'],{cwd:path.resolve(__dirname,'..')});
const srv=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost');if(u.pathname==='/baseline'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(old);return;}let f=path.resolve(local,'.'+u.pathname);if(f===local)f=path.join(local,'index.html');if(!f.startsWith(local+path.sep)||!fs.existsSync(f)||/nightmare-(music|audio|sfx)\.js|\.(mp3|wav|ogg|m4a)$/i.test(f)){res.writeHead(404);res.end();return}res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.png':'image/png','.webp':'image/webp','.json':'application/json'})[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)});
const edge=spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--headless=new','--disable-gpu','--mute-audio','--disable-background-networking','--renderer-process-limit=1','--disable-dev-shm-usage','--disable-extensions','--no-first-run','--remote-debugging-port=0','--user-data-dir='+tmp,'about:blank'],{stdio:'ignore',windowsHide:true});let ws;const backend=spawn(process.env.NIGHTMARE_PYTHON,['server/game.py','--host','127.0.0.1','--port','5199','--origin','http://127.0.0.1:5200'],{cwd:path.resolve(__dirname,'..'),stdio:'ignore',windowsHide:true,env:{...process.env,NIGHTMARES_DB_PATH:path.join(tmp,'profiles.sqlite3')}});const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{await new Promise(r=>srv.listen(5200,'127.0.0.1',r));const pf=path.join(tmp,'DevToolsActivePort');for(let i=0;i<200&&!fs.existsSync(pf);i++)await sleep(100);assert.ok(fs.existsSync(pf));const port=fs.readFileSync(pf,'utf8').split(/\s/)[0],tab=await(await fetch('http://127.0.0.1:'+port+'/json/new?about:blank',{method:'PUT'})).json();ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r));let id=0;const pending=new Map(),errors=[];ws.addEventListener('message',q=>{const r=JSON.parse(q.data);if(pending.has(r.id)){pending.get(r.id)(r);pending.delete(r.id)}if(r.method==='Runtime.exceptionThrown')errors.push(r.params.exceptionDetails.exception?.description||r.params.exceptionDetails.text)});const cdp=(method,params={})=>new Promise((resolve,reject)=>{const k=++id;pending.set(k,r=>r.error?reject(Error(JSON.stringify(r.error))):resolve(r.result));ws.send(JSON.stringify({id:k,method,params}))});const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};const until=async f=>{for(let i=0;i<100;i++){try{if(await ev(f))return}catch{}await sleep(200)}throw Error('Timed out '+f+' errors '+errors.join(';'))};await cdp('Network.enable');await cdp('Network.setBlockedURLs',{urls:['*nightmare-music.js*','*nightmare-sfx.js*','*nightmare-audio.js*','*/audio/*','*.mp3*','*.wav*','*.ogg*','*.m4a*']});await cdp('Page.enable');await cdp('Runtime.enable');await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await cdp('Page.navigate',{url:'http://127.0.0.1:5200/?server='+encodeURIComponent('http://127.0.0.1:5199')});await until("document.readyState==='complete'&&!!globalThis.NightmareSkillV3Runtime&&typeof renderTree==='function'");
 await ev("document.querySelector('#homePlay').click();onlineJoin()");await until("!!net?.s&&net.s.skillTreeVersion===3");await until('treeOpen&&starterPending()');assert.equal(await ev('skillPoints'),3);assert.equal(await ev('starterOptions().length'),11);
 await ev("starterDraft=['fire:spark','ice:frost','light:spark'];applyStarterDraft()");await until('!starterPending()&&skillPoints===0');assert.deepEqual(await ev('slots'),['fire:spark','ice:frost','light:spark',null]);assert.equal(await ev('Object.values(ranks).every(r=>r.power===1&&r.haste===0)'),true);
 assert.equal(await ev('V3 && NightmareDifficultyCandidateV1.tier.bossHP'),500);assert.equal(await ev('v3SlotLimit()'),4);assert.equal(await ev('NightmareVfxV3.spriteCount()'),31);await ev('closeTree();openTree()');await until("document.querySelectorAll('.v3-talent').length===20");assert.equal(await ev("branch='fire';treeDetail='fire:rift';renderTree();document.querySelector('#talentDetails .skill-node').disabled"),true);
 const res=await ev('({protocol:net.s.skillTreeVersion,points:skillPoints,ranks:Object.keys(ranks),playerId:net.s.me.id,state:mode,view:innerWidth})');console.log(JSON.stringify(res));assert.deepEqual(errors,[]);await cdp('Page.navigate',{url:'http://127.0.0.1:5200/'});await until("document.readyState==='complete'&&!!globalThis.NightmareSkillV3Runtime&&typeof launchCreator==='function'");await ev('launchCreator(300,true)');await until('treeOpen&&starterPending()');assert.equal(await ev('!!net'),false);assert.equal(await ev('skillPoints'),3);assert.equal(await ev('v3SlotLimit()'),4);await ev("starterDraft=['fire:spark','ice:frost','light:spark'];applyStarterDraft()");await until('!starterPending()&&skillPoints===0');assert.deepEqual(await ev('slots'),['fire:spark','ice:frost','light:spark',null]);assert.deepEqual(errors,[]);
 await ev("closeTree();activeDream=dreamSites.find(d=>d.id==='bone-dream');twilight=1;warmStageArt('bone');warmStageArt('mirror');warmStageArt('alien')");
 await until("NightmareWinterArt?.ready()&&!!NightmareFrameMobs");
 await sleep(500);
 const result=await ev(String.raw`(()=>{ 
   const sub=document.createElement('canvas');sub.width=390;sub.height=520;const g=sub.getContext('2d',{willReadFrequently:true});
   const localCam={x:0,y:0,span:390,high:520};
   if(!NightmareWinterArt.paintGround(g,localCam,bounds,interiors,solid))throw Error('snow atlas not ready');
   const a=g.getImageData(0,0,390,520).data;
   let nonzero=0;const colors=new Set();for(let i=0;i<a.length;i+=4)if(a[i+3]>24){nonzero++;colors.add([a[i],a[i+1],a[i+2]].join(','))}
   if(nonzero<1000||colors.size<20)throw Error('snow sprites empty or flat '+nonzero+' '+colors.size);
   const snapshot=a.slice();g.clearRect(0,0,390,520);NightmareWinterArt.paintGround(g,localCam,bounds,interiors,solid);
   const b=g.getImageData(0,0,390,520).data;if(!b.every((v,i)=>v===snapshot[i]))throw Error('scenery jumped');
   const actor=(theme,ranged=false,elite=false,boss=false)=>({id:98765,x:100,y:150,theme,ranged,elite,boss,hp:3,max:3,phase:0,flash:0,art:{x:100,y:150,dir:'down',until:t}});
   const sizes=[],original=mobVisualScale;
   function box(m,scale){ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);mobVisualScale=()=>scale;paintOrdinaryFrame(m,m.theme);mobVisualScale=original;
    const p=ctx.getImageData(40,45,120,145).data;let l=120,r=0,u=145,d=0;for(let y=0;y<145;y++)for(let x=0;x<120;x++){let i=(y*120+x)*4;if(p[i+3]>32){l=Math.min(l,x);r=Math.max(r,x+1);u=Math.min(u,y);d=Math.max(d,y+1);}}ctx.restore();return {w:r-l,h:d-u,foot:d};}
   for(const [name,ranged,elite,stage] of [['bone',false,false,'bone'],['zombie',false,false,'bone'],['bone',true,false,'bone'],['bone',false,true,'bone'],['spider',false,false,'spider'],['mirror',false,false,'mirror'],['mirror',true,false,'mirror'],['mirror',false,true,'mirror'],['alien',false,false,'alien'],['alien',true,false,'alien'],['alien',false,true,'alien']]){
    activeDream=dreamSites.find(d=>d.theme===stage);
    const m=actor(name,ranged,elite),sc=mobBodyScale(m),before=box({...m,art:{...m.art}},1),after=box({...m,art:{...m.art}},sc);
    const ratio=after.h/before.h;if(Math.abs(ratio-sc)>.12||before.h<10||before.w<10||Math.abs(before.foot-after.foot)>8)throw Error('size/pivot '+JSON.stringify({name,ranged,elite,sc,before,after}));
    sizes.push({name,ranged,elite,sc,before,after});
   }
   return {nonzero,colors:colors.size,sizes};
 })()`);
 console.log('PASS mobile-width actual game snow raster, deterministic frame, ordinary mob scale/pivot and excluded elite',JSON.stringify(result));
 assert.deepEqual(errors,[]);
 const bossAudit=async()=>{
  const kinds=['spider','candy','dragon','iceking','mirror','alien','teacher'],dirs=['down','right','left','up'];
  const c=document.createElement('canvas');c.width=c.height=220;const g=c.getContext('2d',{willReadFrequently:true}),A=NightmareApprovedArt;
  const states=[['idle',0],['walk',.21],['walk',.48],['walk',.79],['walk',1.11],['attack',.42]];
  const draw=(kind,dir,mode,now)=>{g.clearRect(0,0,220,220);return A.drawBoss(g,kind,{kind,x:110,y:135,dir,now,moving:mode==='walk',attack:mode==='attack'?'web':null,attackAt:now+.4})};
  for(let i=0;i<30;i++){
   let ok=true;for(const kind of kinds)for(const dir of dirs)for(const [mode,now] of states)if(!draw(kind,dir,mode,now))ok=false;
   if(ok)break;if(i===29)throw Error('boss images did not load');await new Promise(r=>setTimeout(r,70));
  }
  const rows=[];
  for(const kind of kinds)for(const dir of dirs)for(const [mode,now] of states){
   if(!draw(kind,dir,mode,now))throw Error('missing '+kind+' '+dir+' '+mode);
   const a=g.getImageData(0,0,220,220).data;let l=220,u=220,r=0,b=0;
   for(let y=0;y<220;y++)for(let x=0;x<220;x++)if(a[(y*220+x)*4+3]>32){l=Math.min(l,x);u=Math.min(u,y);r=Math.max(r,x+1);b=Math.max(b,y+1)}
   rows.push({kind,dir,mode,w:r-l,h:b-u,foot:b});
  }
  return kinds.map(kind=>{const r=rows.filter(t=>t.kind===kind);return {kind,n:r.length,h:[Math.min(...r.map(v=>v.h)),Math.max(...r.map(v=>v.h))],w:[Math.min(...r.map(v=>v.w)),Math.max(...r.map(v=>v.w))],foot:[Math.min(...r.map(v=>v.foot)),Math.max(...r.map(v=>v.foot))]}})
 };
 const measured=await ev('('+bossAudit.toString()+')()');console.log('BOSS_RASTER',JSON.stringify(measured));
 for(const q of measured){assert.equal(q.n,24);assert(q.h[1]/q.h[0]<1.3,JSON.stringify(q));if(q.kind==='alien')assert(q.w[0]>=65);else if(q.kind==='mirror')assert(q.h[0]>=45&&q.h[1]<=69);else assert(q.h[0]>=52,JSON.stringify(q));}
 const appearanceAudit=async()=>{
  const look={face:5,skin:3,hair:2,dye:4,hat:3,top:7,fit:2,pants:6,lower:2};
  const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('');
  const p=await decodeAvatar(look),c=document.createElement('canvas');c.width=240;c.height=250;const g=c.getContext('2d');
  const read=async a=>{g.clearRect(0,0,240,250);g.drawImage(a.img,0,0);return hash(c.toDataURL())};
  const legacy={face:7,skin:6,hair:4,dye:5,hat:5,top:8,fit:3,pants:7,lower:3};
  const all=[];for(const [k,n] of Object.entries(legacy))for(let i=0;i<n;i++)all.push(await hash(JSON.stringify(avatarLayers({...look,[k]:i}))));
  return {all,markup:await hash(JSON.stringify(avatarLayers(look))),rasters:await Promise.all([...p,p.bare,...p.hands,p.unhatted].map(read)),seeds:[0,13,26,39,52,65,78,91].map(i=>characterLook(null,i))};
 };
 const newer=await ev('('+appearanceAudit.toString()+')()');
 assert.equal(newer.all.length,48);
 await cdp('Page.navigate',{url:'http://127.0.0.1:5200/baseline'});await until("document.readyState==='complete'&&typeof decodeAvatar==='function'");
 const older=await ev('('+appearanceAudit.toString()+')()');assert.deepEqual(newer,older,'exact old 48 avatar markup choices, pixels, legacy seeded looks unchanged');
 await cdp('Page.navigate',{url:'http://127.0.0.1:5200/?server='+encodeURIComponent('http://127.0.0.1:5199')});await until("document.readyState==='complete'&&!!NightmareAvatarAppearance");
 assert.deepEqual(await ev('Object.fromEntries(Object.entries(pickDefs).map(([k,[,v]])=>[k,v.length]))'),{face:32,skin:10,hair:10,dye:5,hat:11,top:8,fit:3,pants:7,lower:3});
 await ev('openRoster()');await until("document.querySelector('#newHero')&&!document.querySelector('#roster').hidden");
 await ev("document.querySelector('#newHero').click()");await until("!!document.querySelector('[data-preset=\\\"0\\\"]')");
 await ev("document.querySelector('#heroName').value='Avatar Fixture';document.querySelector('[data-preset=\\\"0\\\"]').click();wardrobeTab=2;renderWardrobe()");
 await ev("wardrobeTab=0;renderWardrobe();document.querySelector('[data-look=face31]').click();wardrobeTab=2;renderWardrobe();document.querySelector('[data-look=hat10]').click()");
 const online=await ev('characterLook(creation)');assert.equal(online.face,31);assert.equal(online.hat,10);assert(online.skin>=6);
 const dims=await ev('(async()=>{const p=await decodeAvatar(characterLook(creation));return [...p,p.bare,...p.hands,p.unhatted].map(q=>[q.img.naturalWidth,q.img.naturalHeight,q.x,q.y,q.osc])})()');
 assert.equal(dims.length,10);assert(dims.every(q=>q[0]===240&&q[1]===250));
 await ev("document.querySelector('#saveHero').click()");await until("savedProfile?.characters?.some(c=>c.name==='Avatar Fixture')");
 assert.deepEqual(await ev("savedProfile.characters.find(c=>c.name==='Avatar Fixture').look"),online);
 const key=await ev('savedProfileKey()');
 await cdp('Page.reload');await until("document.readyState==='complete'&&!!NightmareAvatarAppearance");await ev('openRoster()');await until("savedProfile?.characters?.some(c=>c.name==='Avatar Fixture')");
 assert.equal(await ev('savedProfileKey()'),key);assert.deepEqual(await ev("savedProfile.characters.find(c=>c.name==='Avatar Fixture').look"),online);
 assert.deepEqual(errors,[]);console.log('PASS real mobile Chromium integrated release, all 168 boss pose rasters, 48 exact legacy appearance choices, new creator persisted in disposable SQLite after reload, no page exceptions');


})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{if(ws)ws.close();edge.kill();backend.kill();srv.close()});