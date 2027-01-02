// Validate the real embedded and file-backed PNGs, not mocked Image.complete.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const client=path.resolve(__dirname,'../client'),box={};vm.createContext(box);
for(const f of ['skill-tree-v3-vfx-atlas.js','skill-tree-v3-dark-raster.js'])vm.runInContext(fs.readFileSync(path.join(client,f),'utf8'),box);
const sheets={...box.NightmareVfxRasterSheets,...box.NightmareDarkVfxRasterSheets};
let count=0,frames=0;
function paeth(a,b,c){const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c}
for(const [name,s] of Object.entries(sheets)){
 assert.ok([s.w,s.h,s.cols,s.frames].every(x=>Number.isSafeInteger(x)&&x>0),name);
 let png;
 if(s.src.startsWith('data:image/png;base64,'))png=Buffer.from(s.src.slice(22),'base64');
 else{const f=path.resolve(client,s.src);assert.ok(f.startsWith(client+path.sep)&&fs.statSync(f).isFile()&&fs.realpathSync(f).startsWith(client+path.sep));png=fs.readFileSync(f)}
 assert.deepEqual([...png.subarray(0,8)],[137,80,78,71,13,10,26,10],name+' signature');
 assert.equal(png.toString('ascii',12,16),'IHDR',name);
 const w=png.readUInt32BE(16),h=png.readUInt32BE(20),bits=png[24],type=png[25],bpp=type===6?4:type===3?1:0;
 assert.equal(w,s.w*s.cols,name+' width');assert.equal(h,s.h*Math.ceil(s.frames/s.cols),name+' height');
 assert.ok(bits===8&&bpp>0&&png[26]===0&&png[27]===0&&png[28]===0,name+' format');
 let idat=[],alpha=null,iend=false;
 for(let p=8;p+12<=png.length;){const n=png.readUInt32BE(p),t=png.toString('ascii',p+4,p+8);assert.ok(p+12+n<=png.length,name+' chunk');const data=png.subarray(p+8,p+8+n);p+=12+n;if(t==='IDAT')idat.push(data);if(t==='tRNS')alpha=data;if(t==='IEND'){iend=true;assert.equal(p,png.length,name+' trailing bytes');break}}
 assert.ok(iend&&idat.length,name+' IDAT/IEND');assert.ok(type!==3||alpha,name+' indexed transparency');
 const scan=w*bpp,raw=zlib.inflateSync(Buffer.concat(idat));assert.equal(raw.length,h*(scan+1),name+' decoded length');
 let prev=Buffer.alloc(scan),offset=0;
 const nonempty=Array(s.frames).fill(false);
 for(let y=0;y<h;y++){
   const f=raw[offset++];assert.ok(f>=0&&f<=4,name+' filter');const row=Buffer.allocUnsafe(scan);
   for(let x=0;x<scan;x++){const a=x>=bpp?row[x-bpp]:0,b=prev[x],c=x>=bpp?prev[x-bpp]:0;const predict=f===0?0:f===1?a:f===2?b:f===3?((a+b)>>1):paeth(a,b,c);row[x]=(raw[offset++]+predict)&255}
   for(let x=0;x<w;x++){
     const frame=Math.floor(y/s.h)*s.cols+Math.floor(x/s.w);
     if(frame>=s.frames)continue;
     const v=type===6?row[x*bpp+3]:(alpha[row[x]]??255);if(v>0)nonempty[frame]=true;
   }
   prev=row;
 }
 assert.ok(nonempty.every(Boolean),name+' blank frames '+nonempty.map((v,i)=>v?null:i).filter(v=>v!==null));count++;frames+=s.frames;
}
assert.equal(count,35);assert.equal(frames,388);
console.log('PASS real PNG bytes, grid sizes, decoded alpha, every frame nonempty: '+count+' sheets / '+frames+' frames');
