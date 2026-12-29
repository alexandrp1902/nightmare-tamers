const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const elements=new Map();function el(){return {dataset:{},style:{setProperty(){}},hidden:true,classList:{toggle(){}},focus(){},open:false,showModal(){this.open=true},close(){this.open=false},children:[],events:{},value:'wave',addEventListener(type,fn){this.events[type]=fn},setPointerCapture(){},getBoundingClientRect(){return {left:0,top:0,width:100,height:100}},getContext(){return{}},setAttribute(){},replaceChildren(){this.children=[]},append(x){this.children.push(x)}}}
let rotate;const box={matchMedia:()=>({addEventListener:(ev,cb)=>rotate=cb}),rotate:()=>rotate(),document:{getElementById(i){if(!elements.has(i))elements.set(i,el());return elements.get(i)},querySelector:()=>el(),createElement:el,addEventListener(){}},addEventListener(){},requestAnimationFrame(){},assert};
box.performance={now:()=>10000};
const src=fs.readFileSync('client/index.html','utf8').split('<script>')[1].split('</script>')[0];
box.serverSpells=Object.keys(JSON.parse(fs.readFileSync('server/spellbook.json','utf8')));
box.serverDreams=JSON.parse(fs.readFileSync('server/world.json','utf8')).dreams;
box.serverSchool=JSON.parse(fs.readFileSync('server/school.json','utf8'));
box.devicePixelRatio=1;

box.serverBalance=JSON.parse(fs.readFileSync('server/world.json','utf8')).progressionBalance;
vm.runInNewContext(src+`
assert.equal(JSON.stringify(PROGRESSION_BALANCE),JSON.stringify(serverBalance));
let prev=[0,0,0,0,0];
for(const tier of PROGRESSION_BALANCE.tiers){
 clearBoss(); activeDream=dreamSites.find(d=>d.id===tier.id);twilight=1;total=300;
 for(let minute=1;minute<=5;minute++){
  wave=minute;
  const roles={normal:0,ranged:0,elite:0};let totalHP=0;
  for(let i=0;i<1000;i++){
   const m=dreamMob(0,0);
   roles[m.elite?'elite':m.ranged?'ranged':'normal']++;
   totalHP+=m.hp;
  }
  assert.ok(Math.abs(roles.ranged/1000-tier.ranged/100)<=.003);
  assert.ok(minute<3?roles.elite===0:Math.abs(roles.elite/1000-tier.elite/100)<=.004);
  const pressure=totalHP/1000*soloWaveCount(minute)/soloWaveInterval(minute);
  assert.ok(pressure>prev[minute-1]);prev[minute-1]=pressure;
 }
 player.x=180;player.y=245;startBoss();
 assert.equal(boss.hp,tier.bossHP/PROGRESSION_BALANCE.hpPointsPerUnit);
 assert.ok(boss.hp>0);
}
console.log('PASS: browser client solo generation, all 7 dreams x 5 minutes, 35,000 mobs, mix, pressure, boss HP')
`,box,{timeout:20000});
console.log('PASS: client solo progression: 7 dreams × 5 minutes, 35,000 spawned mobs, roles, pressure and boss HP');
