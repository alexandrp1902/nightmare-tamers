const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const calls=[],requested=[];const c={globalThis:null,Image:class{constructor(){this.complete=true;this.naturalWidth=112;this.naturalHeight=112}set src(v){this.path=v;if(v.includes("side-profile")){this.naturalWidth=116;this.naturalHeight=799}requested.push(v)}}};c.globalThis=c;c.window=c;
const ctx=new Proxy({},{get(o,k){if(k in o)return o[k];return (...a)=>calls.push([k,...a]);}});
ctx.measureText=t=>({width:t.length*8});ctx.createRadialGradient=ctx.createLinearGradient=()=>({addColorStop(){}});const load=f=>vm.runInNewContext(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''),c);
load(process.argv[2]||path.join(__dirname,'../client/town-layout-v2.js'));load(path.join(__dirname,'../client/holiday-town-assets.js'));load(path.join(__dirname,'../client/holiday-town-art.js'));
const L=c.NightmareTownLayout,api=c.NightmareHolidayTown;
assert.ok(L.homes.some(h=>h.plan==='crossing'&&h.doors.length===2));assert.ok(L.barriers.length>=4);
const h=L.homes.find(h=>h.id==='a10');const door=h.doors[0], cam={x:h.x-90,y:h.y-80,span:570,high:430};
const p={x:door.x+door.w*.5,y:door.y+door.h*.5};
assert.equal(api.paint(ctx,{cam,player:p,sortTrees:true}),true);
assert.ok(calls.some(i=>i[0]==='drawImage'&&i[1].path.includes('interior')),'reachable threshold opens real interiors');
const L2={...L,props:[...(L.props||[]),{kind:'pine',x:440,y:265},{kind:'shrub',sprite:0,x:500,y:280}],rink:{x:280,y:370,w:84,h:60,name:'Лёд',loop:[{x:165,y:363},{x:255,y:363},{x:258,y:433},{x:165,y:438}]},river:{water:[[280,350,80,90]],banks:[{x:280,y:350,w:80,h:8}],bridges:[{x:320,y:347,w:30,h:95,axis:'ns'}]},yards:[{x:485,y:255,w:40,h:50}]};
calls.length=0;api.paint(ctx,{cam,now:2,player:{x:180,y:245},layout:L2,sortTrees:true});
assert.ok(calls.some(i=>i[0]==='fillText'&&i[1]==='Лёд'));assert.ok(calls.some(i=>i[0]==='drawImage'&&i[1].path.includes('shrub')));
assert.ok(!calls.some(i=>i[0]==='drawImage'&&/prop-[0-3]\.webp/.test(i[1].path)));
const draw=api.treeSprites(ctx,{cam,layout:L2});assert.ok(draw.some(x=>x[0]===265));draw.find(x=>x[0]===265)[1]();
assert.ok(calls.some(i=>i[0]==='drawImage'&&/prop-[0-3]\.webp/.test(i[1].path)));
console.log('PASS v2 doorstep opens cutaway, skating label, river/bridge painting, shrub fetch and sortable canopy dispatch');
const skins=api.treeSprites(ctx,{cam,layout:L,player:{x:h.x+h.w*.5,y:h.y-8}});
const overhang=skins.find(([y,draw,m])=>y===h.y&&m&&m.clip);
assert.ok(overhang);assert.equal(overhang[2].clip.y+overhang[2].clip.h,h.y);
assert.ok(overhang[0]>h.y-8,'person north of wall is rendered before roof');
assert.ok(!api.treeSprites(ctx,{cam,layout:L,player:p}).some(([y,draw,m])=>m?.clip&&y===h.y));
calls.length=0;overhang[1]();assert.ok(calls.some(a=>a[0]==='clip')&&calls.some(a=>a[0]==='drawImage'));
const statue=api.treeSprites(ctx,{cam:{x:-80,y:70,span:520,high:370},layout:L}).find(([y,f,m])=>m?.asset?.path?.includes('prop-4.'));
assert.ok(statue&&statue[2].w>0);assert.equal(statue[2].y+statue[2].h,statue[0]);
console.log('PASS north overlap, exact metadata clip and cutaway, sorted statue footprint');

const bakery=L.homes.find(h=>h.id==='a7'),bc={x:bakery.x-100,y:bakery.y-100,span:560,high:410};
const image=api.treeSprites(ctx,{cam:bc,layout:L}).find(([y,draw,m])=>y===bakery.y&&m?.asset?.path?.includes('house-6.'))?.[2];
assert.ok(image&&image.w/bakery.w>1.29);
assert.ok(Math.abs(image.x+image.w*.127-bakery.x)<1e-6);
assert.ok(Math.abs(image.x+image.w*.885-(bakery.x+bakery.w))<1e-6);
calls.length=0;api.paint(ctx,{cam,layout:{...L,homes:[h],barriers:[],props:[],festivalProps:[],roads:[],river:null,rink:null,yards:[]},sortTrees:true});
const sideCalls=calls.filter(([fn,a])=>fn==='drawImage'&&/side-profile-0[.]webp$/.test(a.path));
assert.equal(sideCalls.length,2,'one approved profile sprite per side entrance');
assert.ok(sideCalls.every(([,a,x,y,w,height])=>height>=58&&y+height===0&&Math.abs(w/height-116/799)<1e-8&&Math.abs(x+w*.104)<1e-8));
assert.ok(!calls.some(([fn])=>fn==='transform'||fn==='rotate'),'do not skew the already projected sprite');
assert.ok(calls.some(([fn,x,y])=>fn==='scale'&&x===-1&&y===1));
assert.ok(calls.some(([fn,x,y])=>fn==='scale'&&x===1&&y===1));
for(const d of h.doors){
 const x=d.side==='east'?h.x+h.w:h.x,y=d.y+d.h/2;
 assert.ok(calls.some(([fn,xx,yy])=>fn==='translate'&&xx===x&&yy===y),'jamb aligns with the wall at its physical opening');
}
const houseDraw=calls.findIndex(([fn,a])=>fn==='drawImage'&&/house-\d+\.webp$/.test(a.path));
assert.ok(houseDraw>=0&&sideCalls.every(call=>calls.indexOf(call)>houseDraw),'facade must not cover the jamb or handle');
const rear=L.homes.find(h=>h.id==='a13'),d=rear.doors[0],x=d.x+d.w/2,y=d.y+d.h/2;
const back={...L,homes:[rear],props:[],barriers:[],yards:[],roads:[],festivalProps:[],rink:null,river:null};
const rc={x:x-180,y:y-190,span:360,high:440};
const outline=([fn,l,t,w,h])=>fn==='roundRect'&&Math.abs(l+w/2-x)<.1&&Math.abs(t+h-y-1)<.1&&w<=34&&h<50;
for(const p of [{x,y:y-44},{x,y:y-120},{x,y:y+200}]){
 calls.length=0;api.paint(ctx,{cam:rc,player:p,layout:back,sortTrees:true});
 assert.ok(!calls.some(([k,l,t,w,h])=>k==='roundRect'&&Math.abs(l+w/2-x)<4&&Math.abs(t+h-y)<6));
 api.treeSprites(ctx,{cam:rc,player:p,layout:back}).forEach(([,draw])=>draw());
 assert.equal(calls.filter(outline).length,p.y===y-44?1:0);
}
console.log('PASS calibrated bakery, unskewed side entrances on the actual walls, and rear outline only from nearby behind');
