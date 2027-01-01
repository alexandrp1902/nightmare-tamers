const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const elements=new Map(),draws=[];
const drawing=new Proxy({}, {get(o,k){if(k in o)return o[k];return (...a)=>{if(['arc','fillRect','strokeRect','moveTo','lineTo','rotate','fillText'].includes(k))draws.push([k,...a])}},set(o,k,v){o[k]=v;return true}});
function el(){return {dataset:{},style:{setProperty(){}},hidden:true,classList:{toggle(){}},focus(){},open:false,showModal(){this.open=true},close(){this.open=false},children:[],events:{},value:'wave',addEventListener(type,fn){this.events[type]=fn},setPointerCapture(){},getBoundingClientRect(){return {left:0,top:0,width:100,height:100}},getContext(){return drawing},setAttribute(){},replaceChildren(){this.children=[]},append(x){this.children.push(x)}}}
const box={matchMedia:()=>({addEventListener(){}}),document:{getElementById(i){if(!elements.has(i))elements.set(i,el());return elements.get(i)},querySelector:()=>el(),createElement:el,addEventListener(){}},addEventListener(){},requestAnimationFrame(){},assert,draws};
box.performance={now:()=>10000};box.devicePixelRatio=1;
box.serverSpells=Object.keys(JSON.parse(fs.readFileSync('server/spellbook.json','utf8')));
box.serverDreams=JSON.parse(fs.readFileSync('server/world.json','utf8')).dreams;
box.serverSchool=JSON.parse(fs.readFileSync('server/school.json','utf8'));
const src=fs.readFileSync('client/index.html','utf8').split('<script>')[1].split('</script>')[0];
vm.runInNewContext(src+`
const cone={kind:'iceCone',x:0,y:0,r:620,a:0,halfAngle:35*Math.PI/180};
assert.ok(inBossZone(cone,620,0));assert.ok(!inBossZone(cone,621,0));assert.ok(!inBossZone(cone,-20,0));
for(const angle of [34,-34,36,-36]){let a=angle*Math.PI/180;assert.equal(inBossZone(cone,400*Math.cos(a),400*Math.sin(a)),Math.abs(angle)<35);}
for(const d of dreamSites){
 clearBoss();activeDream=d;twilight=1;total=300;walls=[];t=400;
 const A=inSchool()?schoolLayout().bounds:bounds;
 let spot;
 outer:for(let y=A.u+72;y<A.d-72;y+=24)for(let x=A.l+72;x<A.r-192;x+=24){
  if(!blocked(x,y,50)&&!blocked(x+120,y,32)&&sight(x,y,x+120,y)){spot={x,y};break outer}
 }
 assert.ok(spot,d.id);
 const theme=d.bossKind||d.theme;
 player.x=spot.x+120;player.y=spot.y;player.hp=100;boss={...spot,theme,attack:0,hp:999,id:777,next:10000};
 mobs=[boss];
 for(const [kind] of BOSS_EXTRA_ATTACKS){
  bossWarnings=[];armBoss(boss,kind);assert.ok(bossWarnings.length,d.id+' '+kind);
  const a=JSON.stringify(bossWarnings);player.y+=23;assert.equal(JSON.stringify(bossWarnings),a);player.y-=23;
  assert.ok(extendedEscapeExists(bossWarnings,player));
  assert.ok(bossWarnings.every(z=>z.source===theme||z.source===bossKind(boss)));
  if(kind==='bossSun'){assert.ok(bossWarnings.every(z=>z.inner===64&&z.r===18&&z.size<=620&&Math.abs(z.at-z.start-bossWindup(2.5))<1e-8));}
  if(kind==='bossCone'){assert.ok(bossWarnings.length===1);const z=bossWarnings[0];assert.equal(z.r,620);assert.equal(z.halfAngle,30*Math.PI/180);assert.equal(z.a,0);}
  if(kind==='bossZone'){assert.equal(bossWarnings.length,4);for(let i=0;i<4;i++){const z=bossWarnings[i];assert.ok(Math.abs(z.at-z.start-bossWindup(5))<1e-8);assert.equal(z.r,32);assert.ok(!blocked(z.x,z.y,42));for(let j=i+1;j<4;j++)assert.ok(dist(z.x,z.y,bossWarnings[j].x,bossWarnings[j].y)>=88)}}
  for(const z of bossWarnings){const n=draws.length;assert.ok(paintExtendedBossWarning(z,false,.45));assert.ok(draws.length>n);assert.ok(paintExtendedBossWarning(z,true,.8));}
 }
 if(theme==='candy'){
  assert.equal(bossKind(boss),'candy');
  for(const kind of ['candyScatter','candyRing','candyCluster']){
   bossWarnings=[];for(let attempt=0;attempt<20&&!bossWarnings.length;attempt++)armBoss(boss,kind);assert.ok(bossWarnings.length>=4&&bossWarnings.length<=6,kind);assert.ok(bossWarnings.every(z=>z.candy&&z.kind==='bossZone'&&z.source==='candy'&&z.at-z.start>=bossWindup(3)-1e-8));
  }
 }
 if(theme==='iceking'){
  bossWarnings=[];armBoss(boss,'iceFreeze');assert.equal(bossWarnings[0].r,330);assert.equal(bossWarnings[0].at-bossWarnings[0].start,bossWindup(6));
  bossWarnings=[];armBoss(boss,'iceCone');assert.equal(bossWarnings[0].r,620);assert.equal(bossWarnings[0].halfAngle,35*Math.PI/180);
  const z=bossWarnings[0];shield=0;inv=0;boss.next=10000;
  t=z.at-.01;tickBoss(0);assert.equal(player.hp,100);
  t=z.at+.01;tickBoss(0);assert.equal(player.hp,100-z.damage);assert.ok(playerSlowUntil>t);assert.equal(bossWarnings.length,0);
 }
}
console.log('PASS: all 7 offline bosses / 21 shared variants, frozen telegraphs, walkable escape, render calls and actual delayed cone damage');
`,box,{timeout:20000});

console.log('PASS: actual offline client, 7 bosses / 21 shared attack variants, render calls and delayed cone damage');
