const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {fileURLToPath,pathToFileURL}=require('node:url');
const {spawnSync}=require('node:child_process');
const chrome=process.env.CHROME_BIN||process.env.ProgramFiles&&path.join(process.env.ProgramFiles,'Google/Chrome/Application/chrome.exe');
assert.ok(chrome&&fs.existsSync(chrome),'Set CHROME_BIN to the Chromium executable');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'nightmare-boss-gait-'));
try{
 const dir=path.resolve(__dirname,'../client');
 for(const f of ['boss-art.js','school-art.js','boss-atlas-v1.png','school-atlas-v1.png','sasha-atlas-v2.png'])fs.copyFileSync(path.join(dir,f),path.join(tmp,f));
 const local=path.join(tmp,'check.html');
 function check(){
  try{
   const c=document.createElement('canvas');c.width=c.height=172;
   const g=c.getContext('2d',{willReadFrequently:true});
   const render=(kind,dir,i)=>{
    g.clearRect(0,0,172,172);
    g.save();g.scale(1.6,1.6);
    const ok=(kind==='teacher'?NightmareSchool:NightmareBossArt).draw(g,{kind,dir,x:53,y:86,now:.3,moving:i!==-1,stepPhase:Math.PI*2*i/12});
    g.restore();
    if(!ok)throw Error('image did not load '+kind);
    const p=g.getImageData(0,0,172,172).data;
    const masks={pants:[],foot:[]},rows=new Set();
    let min=172,max=0;
    for(let y=0;y<172;y++)for(let x=0;x<172;x++){
     const k=(y*172+x)*4,[r,g,b,alpha]=p.subarray(k,k+4);
     if(alpha<200)continue;
     min=Math.min(min,y);max=Math.max(max,y);
     if(y>=121&&y<=142&&(kind==='teacher'?r>g*1.25&&b>g*1.4&&b>40:alpha>=200))masks.pants.push([x,y]);
     if(y>=135&&(kind==='teacher'?r>36&&r>g*1.35&&r>b*1.23:alpha>=200)){masks.foot.push([x,y]);rows.add(y);}
    }
    return {height:max-min+1,max,...masks,rows:rows.size};
   };
   const range=(values)=>Math.max(...values)-Math.min(...values);
   const avg=(points)=>points.reduce((s,[x])=>s+x,0)/points.length;
   for(const dir of ['down','right','up','left']){
    const idle=render('teacher',dir,-1);
    const run=Array.from({length:12},(_,i)=>render('teacher',dir,i));
    if(!idle.pants.length||!idle.foot.length)throw Error('incorrect school fixture');
    for(const f of run){
     if(f.pants.length<idle.pants.length*.85||f.height<idle.height-5||f.foot.length<idle.foot.length*.6||f.rows<4)throw Error('lost skirt or feet '+dir+' '+JSON.stringify([idle.height, f.height,idle.pants.length,f.pants.length,idle.foot.length,f.foot.length,f.rows]));
    }
    if((dir==='left'||dir==='right')&&range(run.map(v=>avg(v.foot)))<1.2)throw Error('teacher shoes not moving '+dir);
   }
   for(const dir of ['left','right']){
    const idle=render('mirror',dir,-1);
    const run=Array.from({length:12},(_,i)=>render('mirror',dir,i));
    const width=({foot})=>range(foot.map(([x])=>x));
    if(Math.max(...run.map(width))<width(idle)+6||new Set(run.map(v=>JSON.stringify(v.foot))).size<8)throw Error('Sasha gait feet did not spread '+dir+' '+JSON.stringify([width(idle),run.map(width)]));
   }
   document.body.textContent='BOSS_GAIT_PASS';
  }catch(error){document.body.textContent='BOSS_GAIT_FAILURE '+error.message;}
 }
 fs.writeFileSync(local,'<!doctype html><meta charset=utf-8><script src="boss-art.js"></script><script src="school-art.js"></script><body>pending<script>addEventListener("load",()=>setTimeout('+check.toString()+',150))</script>');
 const ret=spawnSync(chrome,['--headless','--disable-gpu','--no-first-run','--allow-file-access-from-files','--disable-background-networking','--no-proxy-server','--user-data-dir='+path.join(tmp,'profile'),'--virtual-time-budget=1200','--dump-dom',pathToFileURL(local).href],{encoding:'utf8',timeout:40_000,windowsHide:true});
 assert.equal(ret.status,0,ret.stderr||ret.error);
 const result=ret.stdout.match(/<body>([^<]+)/)?.[1];
 assert.equal(result,'BOSS_GAIT_PASS',result);
 console.log('PASS: actual Chromium boss pixels — Sasha side stride, teacher skirt coverage and planted moving shoes in four directions');
}finally{
 fs.rmSync(tmp,{recursive:true,force:true,maxRetries:3});
}
