/* Play the real client in a mobile-sized Edge viewport and measure the actual mixer output. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),http=require('node:http'),{spawn}=require('node:child_process');
const wait=ms=>new Promise(r=>setTimeout(r,ms)),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'nightmare-audio-'));
const root=path.resolve('client'),srv=http.createServer((req,res)=>{
 let f=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(f===root)f=path.join(root,'index.html');
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);res.end();return;}
 const typ={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.webp':'image/webp'}[path.extname(f)];
 if(typ)res.setHeader('content-type',typ);fs.createReadStream(f).pipe(res);
});
let edge,ws;
(async()=>{
 await new Promise(r=>srv.listen(0,'127.0.0.1',r));
 edge=spawn(process.env.NIGHTMARE_EDGE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--headless=new','--disable-gpu','--remote-debugging-port=0','--no-first-run','--disable-renderer-backgrounding','--user-data-dir='+tmp,'about:blank'],{stdio:'ignore',windowsHide:true});
 const portFile=path.join(tmp,'DevToolsActivePort');
 for(let i=0;i<100&&!fs.existsSync(portFile);i++)await wait(80);
 const p=fs.readFileSync(portFile,'utf8').split(/\s/)[0],base='http://127.0.0.1:'+p;
 const tab=await (await fetch(base+'/json/new?about:blank',{method:'PUT'})).json();
 ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r));
 let id=0;const pend=new Map(),errors=[];
 ws.addEventListener('message',q=>{const r=JSON.parse(q.data);if(pend.has(r.id)){pend.get(r.id)(r);pend.delete(r.id)}if(r.method==='Runtime.exceptionThrown') errors.push(r.params.exceptionDetails.exception?.description||r.params.exceptionDetails.text);});
 const send=async(method,params={})=>{const r=await new Promise(resolve=>{pend.set(++id,resolve);ws.send(JSON.stringify({id,method,params}));});if(r.error)throw Error(JSON.stringify(r.error));return r.result;};
 const ev=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description);return r.result.value;};
 const until=async(expression,ms=5500)=>{const end=Date.now()+ms;while(Date.now()<end){const v=await ev(expression);if(v)return v;await wait(85);}throw Error('Timed out: '+expression);};
 await send('Page.enable');await send('Runtime.enable');
 await send('Emulation.setDeviceMetricsOverride',{width:320,height:680,deviceScaleFactor:1,mobile:true});
 await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
 await send('Page.addScriptToEvaluateOnNewDocument',{source:`
 {
  const Base=window.AudioContext;window.audioTelemetry={events:[],meter:null,created:0};
  window.AudioContext=class extends Base{
   constructor(){
    super();audioTelemetry.created++;
    const meter=this.createAnalyser();
    meter.fftSize=2048;meter.connect(this.destination);audioTelemetry.meter=meter;
    const dest=this.destination, orig=AudioNode.prototype.connect;
    // Meter sees the real game's post-compressor signal.
    AudioNode.prototype.connect=function(node,...rest){return orig.call(this,node===dest?meter:node,...rest);};
   }
  };
  window.audioRms=()=>{
   if(!audioTelemetry.meter)return 0;
   const a=new Float32Array(2048);audioTelemetry.meter.getFloatTimeDomainData(a);
   return Math.sqrt(a.reduce((n,x)=>n+x*x,0)/a.length);
  };
  document.addEventListener('DOMContentLoaded',()=>{
   const p=NightmareSfx.play;NightmareSfx.play=(api,event,d)=>{audioTelemetry.events.push({event,k:d.spell||d.kind,phase:d.phase,energy:d.energy});return p(api,event,d);};
  });
 }`});
 const url=process.argv[2]||'http://127.0.0.1:'+srv.address().port;
 const navigate=async()=>{await send('Page.navigate',{url});await until("document.readyState==='complete'&&!!globalThis.NightmareAudio");};
 const tap=async(sel)=>{
  const {x,y}=await ev('(()=>{const r=document.querySelector('+JSON.stringify(sel)+').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()');
  await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
  await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 };
 await navigate();
 assert.equal(await ev('audioTelemetry.created'),0,'no AudioContext without a gesture');
 assert.equal(await ev("NightmareMusic.city.bpm < NightmareMusic.dream.bpm"),true);
 for(const name of ['city','dream']){
  const score=await ev('NightmareMusic.'+name);
  assert.ok(score.beats/score.bpm*60>28);
  assert.ok(score.notes.every(([b,d,m,v,p],i)=>b>=0&&b+d<score.beats+.00001&&d>0&&m>=0&&m<=127&&v>0&&v<=1&&typeof p==='string'&&(!i||b>=score.notes[i-1][0])));
 }
 await tap('#homePlay');await until("mode==='creator'&&NightmareAudio.ready()");
 await ev('launchCreator(45)');
 await until('audioWorld==="city"&&audioRms()>.003');
 assert.equal(await ev("document.querySelector('header').scrollWidth<=window.innerWidth&&$('sound').getBoundingClientRect().right<=window.innerWidth"),true);
 await ev('player.x=firstDream.x+5;player.y=firstDream.y;startNightmare()');
 await until('audioWorld==="dream"&&audioTelemetry.events.some(e=>e.event==="enter")');
 await ev("mobs=[{id:555,x:player.x+66,y:player.y,hp:500,s:22,theme:'spider',phase:0}];spawnAt=t+40");
 await until('audioTelemetry.events.some(e=>e.event==="monster-move")&&audioTelemetry.events.some(e=>e.event==="monster-voice")');
 await ev("for(const k of ['fire','frostline','voltline','shield'])fire(k,{x:player.x+53,y:player.y});const a=audioTelemetry.events.length;fire('fire',{x:player.x+53,y:player.y});if(audioTelemetry.events.length!==a)throw Error('cooldown made noise');");
 assert.deepEqual(await ev("audioTelemetry.events.filter(e=>e.event==='cast').map(e=>e.k)"),['fire','frostline','voltline','shield']);
 await ev("t=total;spawnAt=t+40;startBoss();boss.x=player.x+42;boss.y=player.y;boss.next=t+30;armBoss(boss,'web')");
 await until(`audioTelemetry.events.some(e=>e.event==='boss-attack'&&e.phase==='warning')&&audioTelemetry.events.some(e=>e.event==='boss-attack'&&!e.phase)`);
 await ev("const FX={spell:'thunder',at:t,ox:player.x+42,oy:player.y,x:player.x+65,y:player.y};showOnlineSpell(FX);showOnlineSpell({...FX,spell:'glacier',at:t-2});");
 assert.deepEqual(await ev("audioTelemetry.events.filter(e=>e.k==='thunder'||e.k==='glacier').map(e=>e.k)"),['thunder']);
 await ev('leaveNightmare()');await until('audioWorld==="city"&&audioTelemetry.events.some(e=>e.event==="exit")');
 await tap('#pause');await until('mode==="paused"');
 await wait(850);assert.ok(await ev('audioRms()<.001'),'paused audio fades out');
 await tap('#start');await until('mode==="play"&&audioRms()>.003');
 await tap('#sound');await until("$('sound').getAttribute('aria-pressed')==='true'&&!NightmareAudio.ready()");
 await wait(640);assert.ok(await ev('audioRms()<.001'),'muted audio fades out');
 await navigate();assert.equal(await ev("$('sound').getAttribute('aria-pressed')"),'true','mute persists after navigation');
 await ev('launchCreator(45)');await tap('#sound');
 await until("NightmareAudio.ready()&&audioRms()>.003");
 assert.deepEqual(errors,[]);
 console.log('PASS real mobile touch unlock, city/dream mix, four spell effects, monster movement/voices, boss warning and impact, co-op replay FX, exit, pause/resume, mute and persistence');
})().catch(err=>{console.error(err);process.exitCode=1;}).finally(()=>{ws?.close();edge?.kill();srv.close();});
