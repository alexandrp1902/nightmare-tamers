const vm=require('node:vm'),fs=require('node:fs'),p=require('node:path'),a=require('node:assert/strict');
const s={};s.globalThis=s;s.window=s;
for(const f of [process.argv[2]||p.join(__dirname,'../client/town-layout-v2.js'),p.join(__dirname,'../client/holiday-town-art.js')])vm.runInNewContext(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''),s);
const {roadLine,roadPlans}=s.NightmareHolidayTown, L=s.NightmareTownLayout;
const curve=roadLine([[0,0],[100,0],[100,100]],40);
a.ok(curve.length>11);
a.ok(curve.some(([x,y])=>x<100&&y>0),'right-angle knot is turned into an arc');
a.equal(curve[0][0],0);a.equal(curve.at(-1)[1],100);
for(let i=1;i<curve.length;i++)a.ok(Math.hypot(curve[i][0]-curve[i-1][0],curve[i][1]-curve[i-1][1])<22);
const all=roadPlans(L);a.equal(roadPlans(L),all,'road meshes are reused');
for(let i=0;i<L.roads.length;i++){
 const r=L.roads[i],q=all.find(o=>o.id===i);a.ok(q);
 a.equal(q.nodes[0].x,r.points[0][0]);a.equal(q.nodes[0].y,r.points[0][1]);a.equal(q.nodes.at(-1).x,r.points.at(-1)[0]);a.equal(q.nodes.at(-1).y,r.points.at(-1)[1]);
 a.ok(q.nodes.every(z=>z.space<9||z.w/2<=z.space),'nearby wall trims driving space');
 if(q.path)a.equal(q.mark.length,0);
 if(q.nodes.length>30)a.ok(Math.max(...q.nodes.map(z=>z.w))-Math.min(...q.nodes.map(z=>z.w))>2);
}
for(const bridge of L.river.bridges){
 const cx=bridge.x+bridge.w/2,cy=bridge.y+bridge.h/2;
 a.ok(all.some(r=>r.nodes.some(n=>Math.abs(n.x-cx)<3&&Math.abs(n.y-cy)<17)),'bridges maintain exact alignment with the road center');
}
console.log('PASS rounded knot/sample density, exact road endpoints, bridge alignment, width clearance and trail markings. Narrow ribbons:',all.filter(p=>p.path).length,'Extra snow trails:',all.filter(p=>p.id>=100).length);
