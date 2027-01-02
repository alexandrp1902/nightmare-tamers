const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const code=read('client/skill-tree-v3-vfx.js'), html=read('client/index.html'),cat=JSON.parse(read('server/skill-tree-v3.json')).trees.flatMap(t=>t.nodes);
const box={Image:class Image{set src(_){this.complete=true}}};vm.createContext(box);
vm.runInContext(read('client/skill-tree-v3-vfx-atlas.js'),box);
vm.runInContext(code,box);
const V=box.NightmareVfxV3;
assert.equal(V.spriteCount(),31);
assert.equal(Object.values(box.NightmareVfxRasterSheets).reduce((s,x)=>s+x.frames,0),340);
assert.deepEqual(Object.keys(V.descriptors).sort(),cat.map(x=>x.id).sort());
assert.equal(Object.keys(V.gearDescriptors).length,11);
assert.doesNotMatch(code,/\b(?:fillText|strokeText)\b/);
assert.doesNotMatch(html,/fillText\(left\.toFixed|const label=meteor\?'МЕТЕОРИТ'/u);
assert.ok(html.indexOf('skill-tree-v3-vfx-atlas.js')<html.indexOf('skill-tree-v3-vfx.js'));
const script=html.match(/<script>\s*'use strict';[\s\S]*?<\/script>/)[0];
new vm.Script(script.slice(8,-9));new vm.Script(read('client/skill-tree-v3-solo.js'));
let depth=0;const calls=[];
const ctx=new Proxy({globalAlpha:1},{get(o,k){if(k in o)return o[k];return (...a)=>{assert.ok(!['fillText','strokeText'].includes(k));if(k==='save')depth++;if(k==='restore')assert.ok(--depth>=0);for(const v of a)if(typeof v==='number')assert.ok(Number.isFinite(v));calls.push(k);}},set(o,k,v){o[k]=v;return true}});
for(const id of [...Object.keys(V.descriptors),...Object.keys(V.gearDescriptors)]){
 const l=V.makeLayer(),n=calls.length;
 assert.ok(l.play(id,{x:85,y:61,ox:12,oy:30,at:1,radius:32,halfWidth:10,points:[[85,61],[110,62],[131,43]]}));
 assert.equal(l.paint(ctx,1.15),1);assert.ok(calls.slice(n).includes('drawImage'),id+' draws raster');assert.equal(depth,0);
 assert.equal(l.paint(ctx,3),0);
}
const cases=[{kind:'bossSun',r:18,size:620,a:.24,inner:64},{kind:'bossCone',r:620,a:.3,halfAngle:Math.PI/6},{kind:'bossZone',r:32},{kind:'strip',r:19,size:220,a:0},{kind:'dragonWind',r:110,inner:55},{kind:'iceFreeze',r:330},{kind:'dragonMeteor',r:27}];
for(const theme of ['spider','candy','vampire','dragon','iceking','mirror','alien','teacher'])for(const shape of cases){
 const z=Object.freeze({x:12,y:18,...shape});const n=calls.length;assert.ok(V.boss(ctx,z,{theme,impact:false,progress:.4,now:1,rayLength:()=>123}));
 const plain=calls.slice(n);assert.ok(plain.includes('fill'));assert.ok(!plain.some(x=>['drawImage','stroke','strokeRect','fillText'].includes(x)));assert.equal(depth,0);
 const m=calls.length;assert.ok(V.boss(ctx,z,{theme,impact:true,progress:.7,now:1,rayLength:()=>123}));assert.ok(calls.slice(m).includes('drawImage'));assert.equal(depth,0);
}
console.log('PASS exact 89 skills / 11 gear; 31 raster sheets/340 frames; solid warnings and raster impacts for all 8 boss themes');
