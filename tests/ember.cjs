const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const elements=new Map(),ctxTrace=[];
const cx=new Proxy({globalAlpha:1,createRadialGradient(){return {addColorStop(){}}},createLinearGradient(){return {addColorStop(){}}}},
 {get(o,k){return k in o?o[k]:(...args)=>{assert.ok(args.every(x=>typeof x!=='number'||Number.isFinite(x)),k);ctxTrace.push([k,...args]);}}});
const node=()=>({dataset:{},style:{setProperty(){}},classList:{toggle(){}},focus(){},replaceChildren(){this.children=[]},append(x){this.children.push(x)},setAttribute(){},hidden:true,value:'wave',children:[],addEventListener(){},getContext(){return cx}});
const box={assert,ctxTrace,matchMedia:()=>({addEventListener(){}}),document:{
 getElementById(k){if(!elements.has(k))elements.set(k,node());return elements.get(k)},querySelector:node,createElement:node,addEventListener(){}
},addEventListener(){},requestAnimationFrame(){},performance:{now:()=>10000}};
const src=fs.readFileSync('client/index.html','utf8').split('<script>')[1].split('</script>')[0];
vm.runInNewContext(src+`
begin(45);player.x=firstDream.x;player.y=firstDream.y;assert.ok(startNightmare());
player.x=180;player.y=245; t=1; spawnAt=Infinity; nearMed=Infinity; slots=['ember','fire','ice','shield'];
const targetSpot={x:225,y:245};
// Cast goes through the same public spell entry as a touch selection/aim.
press('ember');assert.equal(cast,'ember');fire(cast,targetSpot);
assert.equal(orbs.length,1);const solo=orbs[0];
assert.equal(solo.ox,191);assert.equal(solo.oy,233);assert.equal(solo.online,false);
assert.equal(cd.ember,9.4);assert.ok(emberGesture(player.x,player.y).amount>.99);
t=solo.born+.14;assert.ok(emberPoint(solo,.50)[1]<solo.y-12);
drawMagic();assert.ok(ctxTrace.some(row=>row[0]==='bezierCurveTo'),'rounded flying fireball rendered');
mobs.push({...targetSpot,id:19,hp:16,s:0});tick(.02);assert.equal(mobs[0].hp,16);
t=solo.end+.01;tick(.01);assert.equal(orbs.length,0);assert.ok(Math.abs(mobs[0].hp-9.6)<1e-8);
assert.equal(fx.filter(f=>f.kind==='ember-impact').length,1);
fire('ember',{x:245,y:245});assert.equal(orbs.length,0,'cooldown blocks another projectile');
t=7;delete cd.ember;fire('ember',{x:480,y:245});assert.equal(orbs.length,0,'range blocks projectile');
fire('fire',targetSpot);assert.equal(orbs.length,0,'same-school line spell is not a fireball');
t=11;fx=[];let before=mobs[0].hp;
net={s:{room:{paused:true}}};showOnlineSpell({spell:'ember',x:225,y:245,ox:180,oy:245,at:11,caster:'caster'});
assert.equal(orbs.length,1);assert.equal(orbs[0].online,true);
assert.equal(emberGesture(180,245,'spectator'),null);assert.ok(emberGesture(180,245,'caster'));
networkTick(3);assert.equal(t,11);assert.equal(orbs.length,1);
assert.ok(!fx.some(f=>f.kind==='ember-impact'),'paused cast has not advanced to blast');
t=orbs[0].end+.001;stepEmbers();assert.equal(orbs.length,0);assert.equal(mobs[0].hp,before,'cosmetic co-op blast never applies local damage');
assert.equal(fx.filter(f=>f.kind==='ember-impact').length,1);
stepEmbers();assert.equal(fx.filter(f=>f.kind==='ember-impact').length,1,'exactly one impact');
showOnlineSpell({spell:'ember',x:225,y:245,ox:180,oy:245,at:1});assert.equal(orbs.length,0,'discard stale cast');
net.s.me={id:'self',x:195,y:245};net.s.players=[{id:'near',x:182,y:245}];showOnlineSpell({spell:'ember',x:225,y:245,ox:180,oy:245,at:t-.24});assert.equal(orbs[0].caster,'near');assert.ok(orbs[0].end-t>.30,'reasonable network jitter still leaves visible travel');
resetDreamCombat();assert.equal(orbs.length,0);
`,box);
console.log('PASS: casting, hand origin, sprite flight, solo timing/damage/range/cooldown, online impact without client-side damage, pause, stale packet handling');
