/* Exercise the actual startup skills panel through desktop or touch browser controls. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),http=require('node:http'),{spawn}=require('node:child_process');
const desktop=process.env.NIGHTMARE_DESKTOP==='1';
const wait=ms=>new Promise(r=>setTimeout(r,ms)),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'nightmare-audio-'));
const root=path.resolve('client'),srv=http.createServer((req,res)=>{
 let f=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(f===root)f=path.join(root,'index.html');
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);res.end();return;}
 const typ={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg'}[path.extname(f)];
 if(typ)res.setHeader('content-type',typ);fs.createReadStream(f).pipe(res);
});
let edge,ws;
(async()=>{
 await new Promise(r=>srv.listen(0,'127.0.0.1',r));
 edge=spawn(process.env.NIGHTMARE_EDGE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--headless=new','--disable-gpu','--remote-debugging-port=0','--no-first-run','--disable-renderer-backgrounding','--user-data-dir='+tmp,'about:blank'],{stdio:'ignore',windowsHide:true});
 const portFile=path.join(tmp,'DevToolsActivePort');
 for(let i=0;i<900&&!fs.existsSync(portFile);i++)await wait(80);
 const p=fs.readFileSync(portFile,'utf8').split(/\s/)[0],base='http://127.0.0.1:'+p;
 const tab=await (await fetch(base+'/json/new?about:blank',{method:'PUT'})).json();
 ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r));
 let id=0;const pend=new Map(),errors=[];
 ws.addEventListener('message',q=>{const r=JSON.parse(q.data);if(pend.has(r.id)){pend.get(r.id)(r);pend.delete(r.id)}if(r.method==='Runtime.exceptionThrown') errors.push(r.params.exceptionDetails.exception?.description||r.params.exceptionDetails.text);});
 const send=async(method,params={})=>{const r=await new Promise(resolve=>{pend.set(++id,resolve);ws.send(JSON.stringify({id,method,params}));});if(r.error)throw Error(JSON.stringify(r.error));return r.result;};
 const ev=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description);return r.result.value;};
 const until=async(expression,ms=18000)=>{const end=Date.now()+ms;while(Date.now()<end){const v=await ev(expression);if(v)return v;await wait(85);}throw Error('Timed out: '+expression);};
 await send('Page.enable');await send('Runtime.enable');
 await send('Emulation.setDeviceMetricsOverride',{width:desktop?1280:320,height:desktop?820:680,deviceScaleFactor:1,mobile:!desktop});
 if(!desktop)await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
 const url=process.argv[2]||'http://127.0.0.1:'+srv.address().port;
 const navigate=async()=>{await send('Page.navigate',{url});await until("document.readyState==='complete'&&!!globalThis.NightmareAudio");};
 const tap=async(sel,fraction=.5)=>{
  const {x,y}=await ev('(()=>{const el=document.querySelector('+JSON.stringify(sel)+');el.scrollIntoView({block:\'nearest\'});const r=el.getBoundingClientRect();return {x:r.x+r.width*'+fraction+',y:r.y+r.height/2};})()');
  if(desktop){
   await send('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1});
   await send('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1});
  }else{
   await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
   await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
 };
 await navigate();
 await ev("launchCreator(300,true)");
 await until("treeOpen && starterPending()");
 assert.equal(await ev("document.querySelector('#learnedDeck [data-deck-slot=\"3\"]').classList.contains('starter-slot-locked')"),true);
 assert.equal(await ev("buttons.lastElementChild.classList.contains('starter-slot-locked')"),true);
 const spell=k=>'[data-starter-spell="'+k+'"]',toggle=k=>'[data-starter-toggle="'+k+'"]';
 await tap(spell('firefly'));
 assert.equal(await ev('skillPoints'),3);
 assert.equal(await ev('Object.keys(ranks).length'),0);
 assert.equal(await ev('starterDraft.length'),0);
 assert.match(await ev("document.querySelector('#starterDetails').textContent"),/По одной цели/);
 assert.equal(await ev("document.querySelector('#starterConfirm').disabled"),true);
 await tap(toggle('firefly'));
 await tap(spell('ice'));await tap(toggle('ice'));
 await tap(spell('ray'));await tap(toggle('ray'));
 assert.equal(await ev('skillPoints'),3);
 assert.equal(await ev('slots.filter(Boolean).length'),0);
 await tap('[data-starter-remove="firefly"]');
 assert.equal(await ev("document.querySelector('#starterConfirm').disabled"),true);
 await tap(spell('frostline'));
 assert.match(await ev("document.querySelector('#starterDetails').textContent"),/направлени|по линии|струя/i);
 await tap(toggle('frostline'));
 await tap('[data-starter-remove="ice"]');
 await tap(spell('firefly'));await tap(toggle('firefly'));
 await tap('#starterConfirm');
 assert.equal(await ev('starterPending()'),false);
 assert.equal(await ev('skillPoints'),0);
 assert.deepEqual(await ev('slots'),['ray','frostline','firefly',null]);
 await tap('#treeClose');
 assert.equal(await ev('treeOpen'),false);
 assert.equal(await ev("buttons.lastElementChild.classList.contains('starter-slot-locked')"),false);
 assert.equal(await ev("nextDream().id"),'spider-dream');
 await ev("syncDreamWins(['spider-dream','not-a-dream'])");
 assert.equal(await ev("dreamPortalStatus(firstDream)"),'complete');
 assert.equal(await ev("nextDream().id"),'bat-dream');
 assert.equal(await ev("dreamPortalStatus(nextDream())"),'next');
 assert.equal(await ev("dreamWins.size"),1);
 if(!desktop){
  await ev("player.x=firstDream.x;player.y=firstDream.y;startNightmare();player.x=180;player.y=245;spawnAt=70;const testEnemy={id:100000,x:230,y:245,hp:20,max:20,s:0,boss:false,theme:'spider',phase:0};mobs=[testEnemy]");
  await tap('.spell[data-spell="frostline"]');
  await until("cast==='frostline'");
  const target=await ev("(()=>{const r=c.getBoundingClientRect();return {x:r.x+(testEnemy.x-cam.x)*r.width/cam.span,y:r.y+(testEnemy.y-cam.y)*r.height/cam.high}})()");
  await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[target]});
  await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await until("testEnemy.hp<20&&testEnemy.chill>t");
  await ev("testEnemy.hp=20;testEnemy.chill=0;target=null");
  await tap('.spell[data-spell="firefly"]');
  await until("testEnemy.hp<20&&testEnemy.chill<=t");
 }
 assert.deepEqual(errors,[]);
 console.log('PASS: click/tap skill inspection without expense, three drafts, remove/replace, commit, city');
})().catch(err=>{console.error(err);process.exitCode=1;}).finally(()=>{ws?.close();edge?.kill();srv.close();});
