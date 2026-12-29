const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const elements=new Map(),draws=[];
const {createCanvas,Image}=require('@napi-rs/canvas'),path=require('path');
const realCanvas=createCanvas(320,180),realCtx=realCanvas.getContext('2d'),artBase=path.resolve('client');
class LocalImage extends Image{addEventListener(){}set src(v){super.src=v.startsWith('data:')?v:fs.readFileSync(path.join(artBase,v))}get src(){return super.src}}
const drawing=new Proxy({}, {get(o,k){if(k in o)return o[k];return (...a)=>{if(['arc','fillRect','strokeRect','moveTo','lineTo','rotate','fillText'].includes(k))draws.push([k,...a])}},set(o,k,v){o[k]=v;return true}});
function el(){return {dataset:{},style:{setProperty(){}},hidden:true,classList:{toggle(){}},focus(){},open:false,showModal(){this.open=true},close(){this.open=false},children:[],events:{},value:'wave',addEventListener(type,fn){this.events[type]=fn},setPointerCapture(){},getBoundingClientRect(){return {left:0,top:0,width:100,height:100}},getContext(){return drawing},setAttribute(){},replaceChildren(){this.children=[]},append(x){this.children.push(x)}}}
const box={matchMedia:()=>({addEventListener(){}}),document:{getElementById(i){if(!elements.has(i))elements.set(i,el());return elements.get(i)},querySelector:()=>el(),createElement:el,addEventListener(){}},addEventListener(){},requestAnimationFrame(){},assert,draws};
box.realCanvas=realCanvas;box.realCtx=realCtx;box.Image=LocalImage;box.document.currentScript={src:'file://approved-art/bosses/current-boss-art.js'};box.window=box;box.performance={now:()=>10000};box.devicePixelRatio=1;
box.serverSpells=Object.keys(JSON.parse(fs.readFileSync('server/spellbook.json','utf8')));
box.serverDreams=JSON.parse(fs.readFileSync('server/world.json','utf8')).dreams;
box.serverSchool=JSON.parse(fs.readFileSync('server/school.json','utf8'));
const fakeCreate=box.document.createElement;box.document.createElement=()=>createCanvas(160,144);
for(const f of ['manifest.js','bosses/gait.js','bosses/current-boss-art.js','install-saucer.js','adapter.js'])vm.runInNewContext(fs.readFileSync('client/approved-art/'+f,'utf8'),box);
box.document.createElement=fakeCreate;
const src=fs.readFileSync('client/index.html','utf8').split('<script>')[1].split('</script>')[0];
vm.runInNewContext(src+`
for(const d of dreamSites){
 activeDream=d;twilight=1;total=300;walls=[];t=100;wave=3;enemyShots=[];boss=null;
 const A=inSchool()?schoolLayout().bounds:bounds;
 let spot;
 outer:for(let y=A.u+72;y<A.d-72;y+=24)for(let x=A.l+72;x<A.r-192;x+=24){if(!blocked(x,y,50)&&!blocked(x+120,y,32)&&sight(x,y,x+120,y)){spot={x,y};break outer}}
 assert.ok(spot,d.id);
 let m={...spot,id:41,ranged:true,rangedReady:0,hp:50};
 player.x=spot.x+100;player.y=spot.y;player.hp=100;inv=0;shield=0;mobs=[m];
 assert.ok(soloRangedTurn(m,100));assert.equal(enemyShots.length,0);
 player.y+=26;t=100.7;soloRangedTurn(m,100);assert.equal(enemyShots[0].kind,specialMobKinds[d.theme]);assert.equal(enemyShots[0].vy,0);
 const o=enemyShots[0];
 // Actual native Canvas raster, not fake drawing calls, seven right-facing and mirrored volleys.
 const mockCtx=ctx;ctx=realCtx;
 for(const sign of [1,-1]){
  realCtx.setTransform(1,0,0,1,0,0);realCtx.clearRect(0,0,320,180);realCtx.fillStyle='#222139';realCtx.fillRect(0,0,320,180);
  const saveCam={...cam},orig={...o};cam.x=spot.x-100;cam.y=spot.y-90;cam.span=320;cam.high=180;
  realCtx.translate(160-spot.x,90-spot.y);o.vx=Math.abs(o.vx)*sign;
  const key=NightmareApprovedArt.selectMob(d.theme,m);assert.ok(NightmareApprovedArt.drawMob(realCtx,key,{x:spot.x,y:spot.y,dir:sign>0?'right':'left',now:t,moving:false,attack:true,attackProgress:.48}));
  paintRangedMobs();Object.assign(o,orig);Object.assign(cam,saveCam);
  const pix=realCtx.getImageData(0,0,320,180).data;
  let nonbg=0;for(let j=0;j<pix.length;j+=4)if(pix[j]!==34||pix[j+1]!==33||pix[j+2]!==57)nonbg++;assert.ok(nonbg>25,d.theme+" pixels="+nonbg);
 }
 realCtx.setTransform(1,0,0,1,0,0);ctx=mockCtx;t+=.1;stepEnemyShots(.1);assert.equal(player.hp,100);
 if(o.kind==='beam'){player.y=spot.y;t+=.1;stepEnemyShots(.1);assert.ok(player.hp<100);const hp=player.hp;inv=0;t+=.1;stepEnemyShots(.1);assert.equal(player.hp,hp);}
 else{player.x=spot.x+55;player.y=spot.y;t+=.3;stepEnemyShots(.3);assert.ok(player.hp<100)}
 player.x=spot.x+21;player.y=spot.y;player.hp=100;inv=0;shield=0;t=105;
 m={...spot,id:42,elite:true,hp:100};mobs=[m];assert.ok(soloEliteTurn(m,21,true));assert.equal(player.hp,100);player.y+=24;t=105.53;soloEliteTurn(m,31,true);assert.equal(player.hp,100);
 player.y=spot.y;t=107;soloEliteTurn(m,21,true);t=107.53;soloEliteTurn(m,21,true);assert.ok(player.hp<100);
}
console.log('PASS 7 offline mob ranges, fixed angle/dodge, one-hit beam, delayed elite strike');
`,box,{timeout:20000});
console.log('PASS 7 offline ranged and elite attack geometry/dodge tests');
