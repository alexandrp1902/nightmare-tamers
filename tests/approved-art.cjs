const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path'),{createCanvas,Image}=require('@napi-rs/canvas');
const base=path.resolve(__dirname,'../client');
class LocalImage extends Image{addEventListener(){} set src(v){super.src=v.startsWith('data:')?v:fs.readFileSync(path.join(base,v))}get src(){return super.src}}
global.Image=LocalImage;global.document={createElement:()=>createCanvas(160,144),currentScript:{src:'file://approved-art/bosses/current-boss-art.js'}};global.window=global;
for(const p of ['manifest.js','bosses/gait.js','bosses/current-boss-art.js','install-saucer.js','adapter.js'])vm.runInThisContext(fs.readFileSync(path.join(base,'approved-art',p),'utf8'),{filename:p});
let A=global.NightmareApprovedArt,c=createCanvas(320,320).getContext('2d'),n=0;
for(const [theme,ids] of Object.entries(A.roleArt))for(let i=0;i<2;i++){
 const k=A.selectMob(theme,i===0?{ranged:true}:{elite:true});assert.equal(k,ids[i]);assert.equal(A.selectMob(theme,{}),null);
 for(const dir of ['down','left','right'])for(const attack of [false,true]){assert(A.drawMob(c,k,{x:160,y:160,dir,now:1,moving:true,attack,attackProgress:.5}));n++}
}
for(const kind of ['spider','candy','dragon','iceking','mirror','teacher','alien'])for(const dir of ['down','left','right'])for(const attack of [false,true]){assert(A.drawBoss(c,kind,{x:160,y:160,dir,now:1,moving:true,attack,attackProgress:.5}),kind);n++}
assert(!A.drawBoss(c,'vampire',{dir:'down'}));assert(!A.drawBoss(c,'candy-thief',{dir:'down'}));
console.log('PASS',n,'actual Canvas draw calls and explicit no silent Dracula/Candy substitution')
