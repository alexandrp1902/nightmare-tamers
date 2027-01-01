/* Opt-in: node tests/avatar-appearance-v2-browser.cjs.
 * Requires Playwright and locally installed Chromium: NIGHTMARE_CHROMIUM=<path>.
 * Optional AVATAR_PROOF_DIR saves screenshots. All accounts are temporary fixtures.
 */
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const http=require('node:http'),{spawn,execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const cwd=path.resolve(__dirname,'..'),root=path.join(cwd,'client');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'nightmare-avatar-test-'));
const base=process.env.AVATAR_LEGACY_REF||'f69b8a1';
const old=execFileSync('git',['show',base+':client/index.html'],{cwd,encoding:'utf8',maxBuffer:4e6});
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost');
 if(u.pathname==='/baseline'){res.setHeader('content-type',types['.html']);res.end(old);return;}
 if(u.pathname==='/favicon.ico'){res.writeHead(204);res.end();return;}
 const f=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);res.end();return;}
 if(types[path.extname(f)])res.setHeader('content-type',types[path.extname(f)]);
 fs.createReadStream(f).pipe(res);
});
let browser,py;
const errors=[];
const verifyPage=page=>page.on('pageerror',err=>errors.push(err.message));
async function main(){
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const web='http://127.0.0.1:'+server.address().port;
 const program=`import sys,threading
from game import Game, make_http
g=Game(db_path=sys.argv[2])
h=make_http('127.0.0.1',0,sys.argv[1],g)
threading.Thread(target=g.serve_ticks,daemon=True).start()
print(h.server_port,flush=True)
h.serve_forever()`;
 py=spawn(process.env.PYTHON||'python',['-c',program,web,path.join(tmp,'profiles.sqlite3')],{
  cwd:path.join(cwd,'server'),stdio:['ignore','pipe','inherit'],env:{...process.env,PYTHONDONTWRITEBYTECODE:'1'},
 });
 const port=await new Promise((resolve,reject)=>{
  py.stdout.once('data',x=>resolve(Number(String(x).trim())));
  py.once('error',reject);py.once('exit',code=>reject(Error('API stopped: '+code)));
 });
 assert.ok(port);
 const api='http://127.0.0.1:'+port,url=web+'/?server='+encodeURIComponent(api);
 browser=await chromium.launch({headless:true,executablePath:process.env.NIGHTMARE_CHROMIUM,
  args:['--no-sandbox','--disable-dev-shm-usage']});
 const mobile=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true,isMobile:true});
 // Never use live services, even if a misconfigured client tries to.
 await mobile.route('**/*',r=>r.request().url().startsWith(web+'/')||r.request().url().startsWith(api+'/')||r.request().url().startsWith('data:')?r.continue():r.abort());
 const page=await mobile.newPage(), before=await mobile.newPage();verifyPage(page);verifyPage(before);
 await Promise.all([page.goto(url),before.goto(web+'/baseline?server='+encodeURIComponent(api))]);
 const oldLook={face:5,skin:3,hair:2,dye:4,hat:3,top:7,fit:2,pants:6,lower:2};
 const measure=look=>Promise.all([decodeAvatar(look),decodeAvatar({...look,hat:0})]).then(([parts])=>{
  const c=document.createElement('canvas');c.width=240;c.height=250;const g=c.getContext('2d');
  const read=p=>{g.clearRect(0,0,240,250);g.drawImage(p.img,0,0);return c.toDataURL()};
  return {markup:avatarLayers(look),rasters:[...parts,parts.bare,...parts.hands,parts.unhatted].map(read),
    dims:[...parts,parts.bare,...parts.hands,parts.unhatted].map(p=>[p.img.naturalWidth,p.img.naturalHeight,p.x,p.y,p.osc])};
 });
 const oldRendering=await before.evaluate(measure,oldLook);
 assert.deepEqual(await page.evaluate(measure,oldLook),oldRendering,'legacy SVGs, decoded pixels and pivots are identical');
 for(const seed of [0,13,26,39,52,65,78,91]){
  assert.deepEqual(await page.evaluate(seed=>characterLook(null,seed),seed),await before.evaluate(seed=>characterLook(null,seed),seed),'legacy unstyled remote look');
 }
 const oldRef=await before.evaluate(()=>Object.entries(pickDefs).flatMap(([k,[,vals]])=>vals.map((_,i)=>{
  const a={face:0,skin:0,hair:0,dye:0,hat:0,top:0,fit:1,pants:0,lower:0,[k]:i};return [a,avatarLayers(a)];
 })));
 assert.deepEqual(await page.evaluate(arr=>arr.map(([a])=>[a,avatarLayers(a)]),oldRef),oldRef,'all 48 legacy option values render unchanged');
 const caps=await page.evaluate(()=>Object.fromEntries(Object.entries(pickDefs).map(([k,[,v]])=>[k,v.length])));
 assert.deepEqual(caps,{face:15,skin:10,hair:10,dye:5,hat:10,top:8,fit:3,pants:7,lower:3});
 const packs=await page.evaluate(()=>NightmareAvatarAppearance.presets),a=packs[0][1],b=packs[1][1];
 await page.locator('#homePlay').tap();
 for(const width of [320,390]){
  await page.setViewportSize({width,height:844});
  const layout=await page.evaluate(()=>[document.querySelector('#creator').scrollWidth,innerWidth,...Array.from(document.querySelectorAll('.look-presets button'),b=>Math.floor(b.getBoundingClientRect().width))]);
  assert.ok(layout[0]<=layout[1]&&layout.slice(2).every(n=>n>=44),JSON.stringify(layout));
 }
 await page.locator('[data-preset="0"]').tap();
 assert.deepEqual(await page.evaluate(a=>Object.fromEntries(Object.keys(a).map(k=>[k,creation[k]])),a),a);
 assert.equal(await page.locator('[data-preset="0"]').getAttribute('aria-pressed'),'true');
 await page.locator('[data-look="face14"]').tap();
 await page.locator('[data-look="skin9"]').tap();
 await page.getByRole('button',{name:'Волосы',exact:true}).tap();
 await page.locator('[data-look="hair5"]').tap();
 await page.getByRole('button',{name:'Уборы',exact:true}).tap();
 await page.locator('[data-look="hat8"]').tap();
 const look=await page.evaluate(()=>characterLook(creation));
 assert.deepEqual([look.face,look.skin,look.hair,look.hat],[14,9,5,8]);
 const fresh=await page.evaluate(measure,look);
 assert.equal(fresh.rasters.length,10);
 assert.ok(fresh.rasters.every(x=>x.startsWith('data:image/png;base64,')));
 assert.equal(fresh.dims.every(x=>x[0]===240&&x[1]===250),true);
 assert.deepEqual(fresh.dims.slice(0,6).map(x=>x.slice(2)),(await page.evaluate(measure,{...look,face:0,skin:0,hair:0,hat:0})).dims.slice(0,6).map(x=>x.slice(2)));
 assert.notEqual(fresh.rasters[5],fresh.rasters[6]);
 assert.notEqual(fresh.rasters[5],fresh.rasters[9]);
 const shapes=await page.evaluate(async()=>{
  const base={face:0,skin:3,hair:0,dye:1,hat:0,top:0,fit:1,pants:0,lower:0};
  const c=document.createElement('canvas');c.width=240;c.height=250;const g=c.getContext('2d');
  const extent=()=>{const data=g.getImageData(0,0,240,250).data;let l=240,r=-1,t=250,b=-1;for(let y=0;y<250;y++)for(let x=0;x<240;x++)if(data[(y*240+x)*4+3]>5){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}return [l,t,r,b]};
  const stats=[];
  for(const k of ['face','hair','hat']){
   const i0=legacyLookCounts[k],items=[];
   for(let i=i0;i<pickDefs[k][1].length;i++){
    const look={...base,[k]:i};if(k==='hat')look.hair=3;const p=await decodeAvatar(look);
    g.clearRect(0,0,240,250);g.drawImage((k==='face'?p.bare:p[5]).img,0,0);
    const box=extent();items.push({box,pixels:c.toDataURL()});
   }
   stats.push({k,boxes:items.map(i=>i.box),distinct:new Set(items.map(i=>i.pixels)).size});
  }
  return stats;
 });
 for(const {k,boxes,distinct} of shapes){
  assert.equal(boxes.length,distinct,'different artwork '+k);
  for(const [l,t,r,b] of boxes)assert.ok(l>=36&&t>=2&&r<=203&&b<=147,JSON.stringify({k,l,t,r,b}));
  if(k==='face')assert.equal(new Set(boxes.map(JSON.stringify)).size,1,'unchanged head outline');
 }
 await page.getByRole('button',{name:'Лицо',exact:true}).tap();
 await page.locator('[data-preset="1"]').tap();
 const capture=process.env.AVATAR_PROOF_DIR;
 if(capture){
  fs.mkdirSync(capture,{recursive:true});
  await page.locator('#creator').screenshot({path:path.join(capture,'nightmare-avatar-creator-mobile.png')});
 }
 // Verify both facings and gait/cast states compare byte-for-byte outside the head.
 const poses=await page.evaluate(async look=>{
  const [before,after]=await Promise.all([
   decodeAvatar({...look,face:0,hair:0,hat:0}),decodeAvatar(look),
  ]);
  const c=document.createElement('canvas');c.width=180;c.height=160;const g=c.getContext('2d');
  const old=ctx;const out=[];
  const states=[[0,0,0,0],[Math.PI/2,1,0,0],[Math.PI*1.5,1,0,0],[Math.PI/2,1,.46,0],[3,1,0,.7]];
  const compare=(parts,face,phase,pace,swing,thrown)=>{
   g.clearRect(0,0,180,160);drawHeroRig(90,110,face,parts,phase,pace,null,swing,thrown,true);
   const data=g.getImageData(0,88,180,70).data;return Array.from(data).join(',');
  };
  try{
   ctx=g;
   for(const face of [-1,1])for(const state of states)out.push(compare(before,face,...state)===compare(after,face,...state));
  }finally{ctx=old;}
  return out;
 },look);
 assert.deepEqual(poses,Array(10).fill(true),'body/feet/stance unchanged in both facings and motion states');
 await page.locator('#launch').tap();
 await page.waitForFunction(()=>mode==='play'&&liveSprites.length===6);
 assert.deepEqual(await page.evaluate(b=>Object.fromEntries(Object.keys(b).map(k=>[k,activeLook[k]])),b),b);
 // Online creator uses the same interactive controls, SQLite fixture, roster, and server/peer rendering.
 await page.evaluate(()=>openRoster());
 await page.locator('#newHero').tap();
 await page.locator('#heroName').fill('Avatar Fixture');
 await page.getByRole('button',{name:'Лицо',exact:true}).tap();
 await page.locator('[data-preset="0"]').tap();
 await page.getByRole('button',{name:'Уборы',exact:true}).tap();
 await page.locator('[data-look="hat5"]').tap();
 const online=await page.evaluate(()=>characterLook(creation));
 await page.locator('#saveHero').tap();
 await page.locator('#characterList .character-tile').waitFor();
 const saved=await page.evaluate(()=>savedProfile.characters[0]);
 assert.deepEqual(saved.look,online);
 const key=await page.evaluate(()=>savedProfileKey());
 await page.reload();
 await page.evaluate(()=>openRoster());
 await page.locator('#characterList .character-tile').waitFor();
 assert.equal((await page.evaluate(()=>savedProfileKey())),key);
 assert.deepEqual(await page.evaluate(()=>savedProfile.characters[0].look),online);
 await page.locator('#characterList .character-tile').tap();
 await page.waitForFunction(()=>net?.avatar.parts.length===6);
 assert.deepEqual(await page.evaluate(()=>net.s.me.look),online);
 const peer=await mobile.newPage();verifyPage(peer);
 await peer.goto(url);
 await peer.evaluate(async look=>{openCreator();creation={...look};await onlineJoin()},oldLook);
 await peer.waitForFunction(()=>Array.from(net?.peers.values()??[]).some(p=>p.name==='Avatar Fixture'&&p.rig.parts.length===6));
 assert.deepEqual(await peer.evaluate(()=>Array.from(net.peers.values()).find(p=>p.name==='Avatar Fixture').look),online);
 assert.deepEqual(errors,[]);
 if(capture){
  const native=await page.evaluate(async ()=>{
   const c=document.createElement('canvas');c.width=900;c.height=660;const g=c.getContext('2d');
   const sets=NightmareAvatarAppearance.presets;
   g.fillStyle='#20263f';g.fillRect(0,0,900,660);
   g.fillStyle='#fff4dc';g.font='700 31px sans-serif';g.fillText('Укротители кошмаров · новые образы',32,53);
   g.font='18px sans-serif';g.fillStyle='#d7c8f0';g.fillText('Черты лица, тон кожи, причёски и уборы можно сочетать отдельно',32,84);
   const labels=['Каре и мягкий взгляд','Улыбка и завитки','Косы и яркий взгляд','Веснушки и берет','Пробор и кепка','Локоны и косынка'];
   const base={face:0,skin:0,hair:0,dye:0,hat:0,top:0,fit:1,pants:0,lower:0};
   const prepared=await Promise.all(sets.map(([,look])=>decodeAvatar({...base,...look})));
   const oldCtx=ctx;
   try{
    ctx=g;
    for(let i=0;i<sets.length;i++){
     const p=prepared[i];
     const x=28+(i%3)*286,y=110+Math.floor(i/3)*250;
     g.fillStyle='#313858';g.beginPath();g.roundRect(x,y,270,235,15);g.fill();
     g.save();g.translate(x+77,y+16);g.scale(.65,.65);g.drawImage(p[5].img,-56,0);g.restore();
     g.fillStyle='#f2e6f4';g.font='600 17px sans-serif';g.fillText(labels[i],x+14,y+206);
     g.font='12px sans-serif';g.fillStyle='#c5b4dd';g.fillText('в игре, 1:1',x+195,y+160);
     drawHeroRig(x+221,y+135,1,p,0,0,null,0,0);
    }
   }finally{ctx=oldCtx;}
   return c.toDataURL('image/png').split(',')[1];
  });
  fs.writeFileSync(path.join(capture,'nightmare-avatar-looks.png'),Buffer.from(native,'base64'));
 }
 console.log('PASS: 48 legacy values unchanged, saved avatar pixels/pivots identical, all 19 new face/hair/hat silhouettes unique and bounded, mobile selection, solo and persistent/reloaded online creator, decoded peer appearance');
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{
 await browser?.close();
 if(py){py.kill();await new Promise(r=>py.once('exit',r));}
 server.close();fs.rmSync(tmp,{force:true,recursive:true});
});
