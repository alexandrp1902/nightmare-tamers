const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('client/index.html','utf8');
const manifest=fs.readFileSync('client/approved-art/manifest.js','utf8');
const adapter=fs.readFileSync('client/approved-art/adapter.js','utf8');
const sha=require('node:crypto').createHash('sha256').update(fs.readFileSync('client/approved-art/mobs/candy-thief.png')).digest('hex');
assert(html.includes(sha),'fallback sourced from actual authored PNG');
const fallback=html.slice(html.indexOf('const CANDY_IDLE_RASTER='),html.indexOf('function paintNewBoss'));
for(const failure of ['none','front','side','base','all','bad-size']){
 const images=[],ops=[],raster=[];
 const ctx={save(){},restore(){},scale(){},translate(){},drawImage(im,...a){ops.push([im.src||'embedded',a]);}};
 const box={atob,Image:class{set src(v){this.path=v;images.push(v);const raw=fs.readFileSync('client/'+v);this.complete=true;this.naturalWidth=raw.readUInt32BE(16);this.naturalHeight=raw.readUInt32BE(20);if(failure==='all'||failure==='base'&&v.endsWith('/mobs/candy-thief.png')||failure==='front'&&v.includes('front-candy-thief')||failure==='side'&&v.includes('gait-v5/candy-thief'))this.naturalWidth=0;if(failure==='bad-size'&&v.includes('candy-thief'))this.naturalHeight=1;}get src(){return this.path}},document:{createElement(){return{getContext(){return {createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}},putImageData(im){raster.push(im.data);assert(im.data.some((v,i)=>i%4===3&&v>200))}}}}}}};
 vm.createContext(box);vm.runInContext(manifest+'\n'+fallback+'\n'+adapter,box);
 const A=box.NightmareApprovedArt;A.warm('bat');
 assert(['mobs/candy-thief.png','mobs/gait-v7/front-candy-thief.png','mobs/gait-v5/candy-thief.png'].every(p=>images.includes('approved-art/'+p)));
 for(const dir of ['down','up','left','right'])for(let frame=0;frame<4;frame++)for(const phase of ['idle','walk','attack']){
   const o={x:100,y:150,dir,now:((dir==='left'||dir==='right')?.88:1.04)*(frame+.2)/4,moving:phase==='walk',attack:phase==='attack'?'candy':null,attackAt:((dir==='left'||dir==='right')?.88:1.04)*(frame+.2)/4+3-(frame+.2)*.75};
   const n=ops.length;assert(A.drawBoss(ctx,'candy',o),failure+' '+dir+' '+phase+' '+frame);
   assert.equal(ops.length,n+1);assert(ops.at(-1)[0].includes('candy-thief')||ops.at(-1)[0]==='embedded');
 }
 if(failure==='all'||failure==='bad-size'){assert.equal(raster.length,2);assert(ops.every(x=>x[0]==='embedded'));}
 if(failure==='front'||failure==='side')assert(ops.some(x=>x[0]==='approved-art/mobs/candy-thief.png'));
}
console.log('PASS authored Candy all four facings × four phases × idle/walk/attack with normal, missing front/side/base/all, malformed size; exact embedded raster decoded and reused');
