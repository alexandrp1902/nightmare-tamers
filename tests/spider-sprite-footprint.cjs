const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{pathToFileURL}=require('node:url'),{spawnSync}=require('node:child_process');
const chrome=process.env.CHROME_BIN||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
assert(fs.existsSync(chrome),'Set CHROME_BIN');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'nightmare-spider-footprint-'));
const root=path.resolve(__dirname,'../client');
const fixture=path.join(tmp,'test.html');
function check(){
 const c=document.createElement('canvas');c.width=c.height=160;
 const ctx=c.getContext('2d',{willReadFrequently:true});
 const art=NightmareApprovedArt;art.warm('spider');
 const all=[];
 for(const dir of ['down','right','left','up']){
  const hashes=new Set();
  for(const [kind,frame] of [['idle',0],['walk',0],['walk',1],['walk',2],['walk',3],['attack',0]]){
   ctx.clearRect(0,0,160,160);
   if(!art.drawBoss(ctx,'spider',{kind:'spider',x:80,y:90,dir,moving:kind==='walk',attack:kind==='attack'?'web':null,now:.31*frame+.04}))throw Error('not-ready');
   const a=ctx.getImageData(0,0,160,160).data;let l=160,t=160,r=0,b=0,count=0,hash=0;
   for(let y=0;y<160;y++)for(let x=0;x<160;x++){
    const i=(y*160+x)*4;if(a[i+3]>16){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x+1);b=Math.max(b,y+1);count++;}
    hash=(Math.imul(hash,31)+a[i]+a[i+1]*3+a[i+2]*5+a[i+3]*7)|0;
   }
   if(kind==='walk')hashes.add(hash);
   all.push({dir,kind,frame,w:r-l,h:b-t,foot:b,center:(l+r)/2,count});
  }
  if(hashes.size<3)throw Error('lost distinct gait '+dir);
 }
 if(all.some(q=>q.w<63||q.w>66||q.h<57||q.h>60||Math.abs(q.foot-99)>1||Math.abs(q.center-80)>1||q.count<600))throw Error('footprint '+JSON.stringify(all));
 return all;
}
let js='const go='+check.toString()+';let tries=0;function run(){try{document.body.textContent="SPIDER_PASS "+JSON.stringify(go())}catch(e){if(e.message==="not-ready"&&++tries<20)setTimeout(run,100);else document.body.textContent="SPIDER_FAIL "+e.message}}addEventListener("load",()=>setTimeout(run,150));';
fs.writeFileSync(fixture,'<!DOCTYPE html><meta charset="utf-8"><base href="'+pathToFileURL(root+path.sep).href+'"><script src="approved-art/manifest.js"></script><script src="approved-art/bosses/current-boss-art.js"></script><script src="approved-art/adapter.js"></script><body>pending<script>'+js+'</script>');
const ret=spawnSync(chrome,['--headless=new','--disable-gpu','--no-first-run','--disable-background-networking','--no-proxy-server','--allow-file-access-from-files','--user-data-dir='+path.join(tmp,'profile'),'--virtual-time-budget=3000','--dump-dom',pathToFileURL(fixture).href],{encoding:'utf8',timeout:40000,windowsHide:true});
assert.equal(ret.status,0,ret.stderr||ret.error);
const result=ret.stdout.match(/SPIDER_PASS (\[.*?\])<\/body>/)?.[1];
if(!result){console.error(ret.stdout.match(/<body>([^<]+)/)?.[1]);throw Error('Real raster regression failed')}
const values=JSON.parse(result);assert.equal(values.length,24);console.log('PASS actual browser spider footprint',JSON.stringify(values));
