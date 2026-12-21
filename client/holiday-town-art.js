/* Winter city art. Layout owns physical footprints; sprites never affect collision. */
(()=>{
const assets=new Map(), homeNames={izba:0,dacha:1,stucco:2,brick:3,sage:4,victorian:5,bakery:6,stone:7,lodge:8};
const propNames={spruce:0,fir:1,pine:2,'small-pine':3,'ded-moroz':4,santa:5,reindeer:6,gnomes:7,lamppost:8,lamp:8,bench:9,arch:10,gingerbread:11,presents:12,snowman:13,candy:14,stall:15};
const propSize=[[103,154],[100,150],[87,116],[53,71],[37,57],[37,55],[61,56],[60,42],[29,76],[69,30],[104,78],[58,46],[54,37],[39,51],[24,55],[96,83]];
const furnitureSizes=[[78,65],[78,65],[67,50],[36,60],[59,51],[84,43],[42,45],[59,43],[45,63],[34,31],[49,42],[72,24]];
const furnitureNames={fireplace:0,stockings:1,sofa:2,tree:3,samovar:4,rug:5,horse:6,table:7,cabinet:8,presents:9,window:10,garland:11};
function rawSeed(x,y){
 let z=Math.imul(x|0,1597334677)^Math.imul(y|0,3812015801);
 z=Math.imul(z^(z>>>16),0x45d9f3b);z=Math.imul(z^(z>>>16),0x45d9f3b);
 return ((z^(z>>>16))>>>0)/4294967295;
}
const rect=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
const ellipse=(g,x,y,a,b,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,0,0,Math.PI*2);g.fill()};
function img(kind,index){
 const key=kind+'-'+index, desc=globalThis.NightmareHolidayAssets?.sprites?.[key];
 if(!assets.has(key)){const p=new Image();p.decoding='async';p.src=(typeof desc==='string'?desc:desc?.src)||'./holiday-town/'+key+'.webp';assets.set(key,p);}
 const v=assets.get(key);return v.complete&&v.naturalWidth?v:null;
}
function sprite(g,kind,index,x,y,w,h,fit=true){
 const i=img(kind,index);if(!i)return false;
 if(fit){const q=Math.min(w/i.naturalWidth,h/i.naturalHeight);w=i.naturalWidth*q;h=i.naturalHeight*q;}
 g.drawImage(i,x-w/2,y-h,w,h);return true;
}
function homeAt(layout,x,y){return layout?.homes?.find(o=>x>o.x+6&&y>o.y+6&&x<o.x+o.w-6&&y<o.y+o.h-6)??null;}
function approach(o,p){
 return (o.doors||[]).some(d=>{
  const vertical=d.side==='east'||d.side==='west',x=d.x+d.w/2,y=d.y+d.h/2;
  return Math.abs(p.x-x)<(vertical?14:d.w*.45)&&Math.abs(p.y-y)<(vertical?d.h*.45:14);
 });
}
const visible=(cam,x,y,w=0,h=0,pad=80)=>x+w>=cam.x-pad&&x<=cam.x+cam.span+pad&&y+h>=cam.y-pad&&y<=cam.y+cam.high+pad;
const roadPlans=new WeakMap(),roadPatterns=new WeakMap();
const mix=(a,b,u)=>a+(b-a)*u;
const qlen=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
function roadLine(raw,limit,clearance=null){
 const p=raw.map(q=>Array.isArray(q)?q:[q.x,q.y]).filter((q,i,all)=>!i||qlen(q,all[i-1])>.15);
 if(p.length<2)return p;
 const out=[p[0]];
 const addLine=(a,b)=>{const n=Math.max(1,Math.ceil(qlen(a,b)/16));for(let k=1;k<=n;k++)out.push([mix(a[0],b[0],k/n),mix(a[1],b[1],k/n)]);};
 for(let i=1;i<p.length-1;i++){
  const a=p[i-1],b=p[i],c=p[i+1],ab=qlen(a,b),bc=qlen(b,c);
  let r=Math.min(limit,ab*.43,bc*.43),e,f;
  for(let j=0;j<6;j++){
   e=[mix(b[0],a[0],r/ab),mix(b[1],a[1],r/ab)];f=[mix(b[0],c[0],r/bc),mix(b[1],c[1],r/bc)];
   if(!clearance||[.25,.5,.75].every(t=>{const l=1-t;return clearance(l*l*e[0]+2*l*t*b[0]+t*t*f[0],l*l*e[1]+2*l*t*b[1]+t*t*f[1])>=Math.min(11,clearance(...b)*.75)}))break;
   r*=.55;
  }
  addLine(out.at(-1),e);
  const n=Math.max(4,Math.ceil(qlen(e,f)/8));
  for(let j=1;j<=n;j++){const t=j/n,l=1-t;out.push([l*l*e[0]+2*l*t*b[0]+t*t*f[0],l*l*e[1]+2*l*t*b[1]+t*t*f[1]]);}
 }
 addLine(out.at(-1),p.at(-1));return out;
}
function pathWidth(w,x,y,n,path){
 if(path)return Math.max(11,w*(.72+.16*Math.sin(n/64)+.07*Math.cos(n/25)));
 const plaza=Math.exp(-((x-172)**2+(y-215)**2)/158000);
 return Math.max(19,w*(.79+.28*plaza+.095*Math.sin(n/168+x/79)+.048*Math.sin(n/93+y/123)));
}
function mkRoad(raw,id,{path=false,width=32,slush=false,clearance}={}){
 const pts=roadLine(raw,path?23:width+21,clearance);if(pts.length<2)return null;
 let at=0,prev;
 const nodes=pts.map(([x,y],i)=>{
  if(prev)at+=Math.hypot(x-prev[0],y-prev[1]);prev=[x,y];
  const a=pts[Math.max(i-1,0)],b=pts[Math.min(i+1,pts.length-1)],L=qlen(a,b)||1;
  const wanted=pathWidth(width,x,y,at+id*79,path),space=clearance?.(x,y)??400;
  return {x,y,a:Math.atan2(b[1]-a[1],b[0]-a[0]), nx:-(b[1]-a[1])/L,ny:(b[0]-a[0])/L,w:Math.min(wanted,Math.max(path?8:12,space*2-9)),space,at};
 });
 return {id,nodes,path,slush,width,box:[Math.min(...pts.map(z=>z[0]))-72,Math.min(...pts.map(z=>z[1]))-72,Math.max(...pts.map(z=>z[0]))+72,Math.max(...pts.map(z=>z[1]))+72]};
}
function terrainTrails(l,roads){
 const nodes=[],rects=[...(l.homes||[]),...(l.barriers||[]),...(l.yards||[])];
 const points=roads.flatMap(k=>k.nodes);
 const clear=(x,y)=>!rects.some(o=>x>o.x-11&&x<o.x+o.w+11&&y>o.y-11&&y<o.y+o.h+11);
 function join(q){
  const candidates=points.filter(p=>Math.hypot(p.x-q[0],p.y-q[1])<112)
   .sort((a,b)=>Math.hypot(a.x-q[0],a.y-q[1])-Math.hypot(b.x-q[0],b.y-q[1]));
  for(const p of candidates){if([.15,.33,.5,.65,.84,1].every(f=>clear(mix(q[0],p.x,f),mix(q[1],p.y,f))))return [p.x,p.y];}
  return null;
 }
 const b=l.bounds;
 if(!b)return nodes;
 const bands=[[b.l+85,b.u+120,b.u+480],[b.r-83,b.u+155,b.u+526],[b.l+86,b.d-460,b.d-205],[b.r-86,b.d-460,b.d-198]];
 for(const [x,first,end] of bands){
  let run=[];
  const stop=()=>{if(run.length>=6){const from=join(run[0]),to=join(run.at(-1));if(from&&to&&qlen(from,to)>65)nodes.push([from,...run,to]);}run=[];};
  for(let y=first;y<=end;y+=13){
   const u=x+Math.sin(y/55)*20+Math.cos(y/111)*19;
   if(clear(u,y))run.push([u,y]);else stop();
  }
  stop();
 }
 return nodes;
}
function plans(l){
 if(roadPlans.has(l))return roadPlans.get(l);
 const blockers=[...(l.homes||[]),...(l.barriers||[])].filter(o=>o.kind!=='wall'||o.w<60||o.h<60);
 const clearance=(x,y)=>{
  let min=250;
  for(const o of blockers){
   const dx=Math.max(0,o.x-x,x-o.x-o.w),dy=Math.max(0,o.y-y,y-o.y-o.h);
   if(Math.max(dx,dy)<min)min=Math.min(min,Math.hypot(dx,dy));
  }
  return min;
 };
 const roads=(l.roads||[]).map((r,i)=>mkRoad(r.points,i,{path:r.width<=30,width:r.width||35,slush:r.width<=44,clearance})).filter(Boolean);
 const extras=terrainTrails(l,roads).map((p,i)=>mkRoad(p,100+i,{path:true,width:17})).filter(Boolean);
 const all=[...roads,...extras];
 const visibleToPaint=(r,n)=>{
  if(r.path||r.slush||r.width<52||n.at<25||Math.hypot(n.x-170,n.y-225)<161)return false;
  return !roads.some(o=>o!==r&&o.nodes.some(m=>Math.hypot(m.x-n.x,m.y-n.y)<m.w*.55+18));
 };
 for(const r of roads){
  r.details=[];r.mark=[];
  let step=-90,last=-45;
  for(const n of r.nodes){
   if(n.at>=step+58){step=n.at;
    for(const side of [-1,1]){
     if(n.space<n.w*.5+10||rawSeed(n.x+side*13,n.y)>.66)continue;
     const d=n.w*.5+(r.path?2:6);
     const x=n.x+n.nx*d*side,y=n.y+n.ny*d*side;
     if(roads.some(o=>o!==r&&o.nodes.some(m=>Math.hypot(m.x-x,m.y-y)<m.w*.47+6))||(l.homes||[]).some(o=>x>o.x-9&&x<o.x+o.w+9&&y>o.y-10&&y<o.y+o.h+10))continue;
     r.details.push({x,y,a:n.a,art:r.path?3:n.w>46&&rawSeed(x,y)>.40?4:5,flip:side});
    }
   }
   if(n.at>=last+37){last=n.at;if(visibleToPaint(r,n))r.mark.push(n);}
  }
 }
 roadPlans.set(l,all);return all;
}
function surface(g,i,base){
 const a=img('road',i);if(!a||!g.createPattern)return base;
 let c=roadPatterns.get(g);if(!c)roadPatterns.set(g,c=new Map());
 if(c.has(i))return c.get(i);
 let tile=a;const cv=globalThis.document?.createElement?.('canvas');
 if(cv){
  cv.width=cv.height=256;const q=cv.getContext('2d');
  if(q){q.fillStyle=base;q.fillRect(0,0,256,256);q.globalAlpha=i===0?.28:.34;
   for(let y=0;y<2;y++)for(let x=0;x<2;x++){q.save();q.translate(x?256:0,y?256:0);q.scale(x?-1:1,y?-1:1);q.drawImage(a,0,0,128,128);q.restore();}
   tile=cv;
  }
 }
 const f=g.createPattern(tile,'repeat')||base;c.set(i,f);return f;
}
function appendRoad(g,r,factor,plus){
 const v=r.nodes,n=v.length;
 if(n<2)return;
 const edge=(q,k)=>{const a=(q.w*factor+plus)*.5*k;return [q.x+q.nx*a,q.y+q.ny*a];};
 g.moveTo(...edge(v[0],1));
 for(let i=1;i<n;i++)g.lineTo(...edge(v[i],1));
 const e=v[n-1];g.arc(e.x,e.y,(e.w*factor+plus)*.5,e.a+Math.PI/2,e.a-Math.PI/2,true);
 for(let i=n-2;i>=0;i--)g.lineTo(...edge(v[i],-1));
 const q=v[0];g.arc(q.x,q.y,(q.w*factor+plus)*.5,q.a-Math.PI/2,q.a+Math.PI/2,true);g.closePath();
}
function roadFill(g,list,factor,plus,color){
 if(!list.length)return;g.beginPath();for(const r of list)appendRoad(g,r,factor,plus);g.fillStyle=color;g.fill('nonzero');
}
function roadLayer(g,c,l){
 const batch=plans(l).filter(({box:b})=>b[0]<c.x+c.span&&b[1]<c.y+c.high&&b[2]>c.x&&b[3]>c.y);
 const paths=batch.filter(r=>r.path),local=batch.filter(r=>!r.path&&r.slush),wide=batch.filter(r=>!r.path&&!r.slush),street=[...local,...wide];
 roadFill(g,paths,.98,13,'#edf3f5');roadFill(g,paths,.94,4,'#dce4e7');roadFill(g,paths,.91,0,surface(g,1,'#d3dfe4'));
 roadFill(g,street,1,19,'#eef3f4');roadFill(g,street,1,11,'#e0e4e1');
 roadFill(g,street,1,6,'#c3cace');roadFill(g,street,1,1,'#adb9c0');
 roadFill(g,local,1,0,surface(g,2,'#a7b4bc'));roadFill(g,wide,1,0,surface(g,0,'#99a7b0'));
 g.lineCap='round';g.strokeStyle='#dbdfdfaa';g.lineWidth=1.5;
 for(const r of wide)for(const n of r.mark){
  if(!visible(c,n.x,n.y,0,0,10))continue;const dx=Math.cos(n.a)*5.5,dy=Math.sin(n.a)*5.5;
  g.beginPath();g.moveTo(n.x-dx,n.y-dy);g.lineTo(n.x+dx,n.y+dy);g.stroke();
 }
 for(const r of batch)for(const o of r.details||[]){
  if(!visible(c,o.x,o.y,0,0,28))continue;
  const a=img('road',o.art);if(!a)continue;
  const W=o.art===4?24:o.art===5?38:32,H=o.art===4?6:o.art===5?10:12;
  g.save();g.translate(o.x,o.y);g.rotate(o.a);if(o.flip<0)g.scale(1,-1);
  g.globalAlpha=o.art===4?.73:.77;g.drawImage(a,-W/2,-H/2,W,H);g.restore();
 }
}
function ground(g,c,layout){
 rect(g,c.x-2,c.y-2,c.span+4,c.high+4,'#d6e4ec');
 for(let x=Math.floor(c.x/44)*44;x<c.x+c.span+44;x+=44)for(let y=Math.floor(c.y/42)*42;y<c.y+c.high+42;y+=42){
  const n=rawSeed(x,y),m=rawSeed(y,x+17);ellipse(g,x+n*40,y+m*38,8+n*17,2+m*5,n>.5?'#e6eef3':'#cddde6');
 }
 roadLayer(g,c,layout);
 const p=layout.plaza;
 if(p&&p.w>0&&p.h>0&&visible(c,p.x,p.y,p.w,p.h)){
  rect(g,p.x-7,p.y-7,p.w+14,p.h+14,'#ecf0f0');
  rect(g,p.x-2,p.y-2,p.w+4,p.h+4,'#b7a9a7');
  rect(g,p.x,p.y,p.w,p.h,'#cbbdba');
  g.save();g.beginPath();g.rect(p.x,p.y,p.w,p.h);g.clip();
  for(let y=p.y+5;y<p.y+p.h;y+=13)for(let x=p.x+((y-p.y)%2)*10;x<p.x+p.w;x+=22){
   rect(g,x+1,y+1,20,10,rawSeed(x,y)>.35?'#d6c9c3':'#ded0c9');
  }
  g.restore();
 }
}
const loopPlans=new WeakMap();
function walkLoop(g,r){
 if(!r.loop?.length)return;
 let l=loopPlans.get(r);
 if(!l){const pts=r.loop, first=pts[0], last=pts.at(-1);
  const f=Array.isArray(first)?first:[first.x,first.y],e=Array.isArray(last)?last:[last.x,last.y];
  const mid=[(f[0]+e[0])*.5,(f[1]+e[1])*.5];
  l=mkRoad([mid,...pts,mid],42,{path:true,width:23});loopPlans.set(r,l);
 }
 if(!l)return;
 roadFill(g,[l],1,13,'#edf2f4');roadFill(g,[l],1,6,'#d7d0ca');roadFill(g,[l],1,1,surface(g,1,'#ece2d7'));
}
function terrain(g,c,l,now){
 for(const a of l.playAreas||[]){
  if(!visible(c,a.x,a.y,a.w,a.h,20))continue;
  // Just packed snow scuffs: these paths are walkable and render underneath objects.
  g.save();g.globalAlpha=.30;
  for(let k=0;k<9;k++){
   const x=a.x+(rawSeed(a.x,k*23)*.76+.12)*a.w,y=a.y+(rawSeed(k*16,a.y)*.72+.14)*a.h;
   ellipse(g,x,y,8+rawSeed(x,y)*16,2+rawSeed(y,x)*3,a.kind==='snowfort'?'#aec5d3':'#bdcdd6');
  }
  if(a.kind==='playground'){
   for(let q=0;q<9;q++){const x=a.x+12+q*13,y=a.y+62+4*Math.sin(q*.55);ellipse(g,x,y,2,3,'#9eb6c2');}
  }
  g.restore();
 }
 const wet=l.river,r=l.rink;
 if(wet){
  for(const z of wet.water||[]){
   const [x,y,w,h]=Array.isArray(z)?z:[z.x,z.y,z.w,z.h];if(!visible(c,x,y,w,h,12))continue;
   const a=g.createLinearGradient(x,y,x+w,y+h);
   a.addColorStop(0,'#3e7189');a.addColorStop(.55,'#73a9ba');a.addColorStop(1,'#4b7f98');
   rect(g,x,y,w,h,a);
   g.save();g.beginPath();g.rect(x,y,w,h);g.clip();
   for(let u=Math.floor(x/18)*18;u<x+w;u+=18)for(let q=Math.floor(y/22)*22;q<y+h;q+=22){
    if(!visible(c,u,q,20,20,0))continue;
    const n=rawSeed(u,q),m=now*1.5+n*9;
    ellipse(g,u+5*Math.sin(m),q+n*8,4+n*5,1.1,'rgba(197,235,241,'+(0.10+0.11*n)+')');
   }
   g.restore();
  }
  for(const b of wet.banks||[]){
   if(!visible(c,b.x,b.y,b.w,b.h,14))continue;
   const {x,y,w,h}=b;
   rect(g,x,y,w,h,'#776d73');rect(g,x+1,y+1,Math.max(2,w-2),Math.max(2,h-3),'#9c96a0');
   if(w>h){rect(g,x,y,w,3,'#e6ebef');rect(g,x,y+4,w,2,'#604f5b');for(let u=4;u<w;u+=19)rect(g,x+u,y-3,3,h*.7,'#596677');}
   else{rect(g,x,y,3,h,'#e6ebef');rect(g,x+4,y,2,h,'#604f5b');for(let u=5;u<h;u+=19)rect(g,x-3,y+u,w*.7,3,'#596677');}
  }
  for(const b of wet.bridges||[]){
   if(!visible(c,b.x,b.y,b.w,b.h,18))continue;
   const {x,y,w,h}=b,ns=b.axis==='ns';
   rect(g,x-2,y-2,w+4,h+4,'#6f5e5b');rect(g,x,y,w,h,'#ac8f7e');
   for(let d=3;d<(ns?h:w);d+=7){if(ns)rect(g,x,y+d,w,1,'#756761');else rect(g,x+d,y,1,h,'#756761');}
   for(const side of [0,1]){
    if(ns){const X=x+side*(w-3);rect(g,X,y,3,h,'#f0e8dc');for(let d=4;d<h;d+=14)rect(g,X-1,y+d,5,3,'#784f49');}
    else{const Y=y+side*(h-3);rect(g,x,Y,w,3,'#f0e8dc');for(let d=4;d<w;d+=14)rect(g,x+d,Y-1,3,5,'#784f49');}
   }
  }
 }
 if(r&&visible(c,r.x,r.y,r.w,r.h,74)){
  walkLoop(g,r);
  const w=r.w/2,h=r.h/2,x=r.x+w,y=r.y+h;
  ellipse(g,x,y,w+6,h+6,'#c0d4df');ellipse(g,x,y,w+3,h+3,'#eaf1f4');
  const color=g.createLinearGradient(x-w,y-h,x+w,y+h);
  color.addColorStop(0,'#a7d1e0');color.addColorStop(.55,'#dceff3');color.addColorStop(1,'#a2c8dc');
  ellipse(g,x,y,w,h,color);
  g.save();g.beginPath();g.ellipse(x,y,w-1,h-1,0,0,Math.PI*2);g.clip();
  // Fine skating trails and irregular fragile ice lines are decorative only.
  g.lineWidth=1.3;g.strokeStyle='#fffdfa96';
  for(let i=0;i<11;i++){
   const k=rawSeed(i*51,y),j=rawSeed(x,i*23);
   g.beginPath();g.ellipse(x+(k-.5)*w,y+(j-.5)*h,15+k*w*.45,4+j*h*.45,(k-.5)*1.6,Math.PI*j,Math.PI*(.55+k+j));g.stroke();
  }
  g.restore();
 }
 for(const y of l.yards||[]){
  if(!visible(c,y.x,y.y,y.w,y.h,8))continue;
  rect(g,y.x+1,y.y+1,y.w-2,y.h-2,'#b9d0d52f');
  for(const d of y.gates||[]){
   const cx=d.x+d.w/2, cy=d.y+d.h/2;
   ellipse(g,cx,cy,Math.max(4,d.w*.49),Math.max(4,d.h*.49),'#eee7d99c');
  }
 }
}
function homeId(o){
 if(Number.isInteger(o.sprite))return o.sprite;
 if(Number.isInteger(o.style))return o.style;
 if(o.style==='terem')return rawSeed(o.x,o.y)>.5?1:2;
 if(o.style==='izba')return rawSeed(o.x,o.y)>.74?8:0;
 if(o.style==='colonial')return rawSeed(o.x,o.y)>.6?5:3;
 if(o.style==='gable')return rawSeed(o.x,o.y)>.6?7:4;
 if(o.style==='bungalow')return rawSeed(o.x,o.y)>.50?6:7;
 if(homeNames[o.style]!==undefined)return homeNames[o.style];
 const american=/us|american/i.test(o.district||'');const pick=Math.floor(rawSeed(o.x,o.y)*3);
 return (american?3:0)+pick;
}
// These are the centers of the painted doors, measured on the actual tight-cropped house images.
const doorInk=[.50,.50,.50,.51,.51,.26,.74,.50,.50];
// Each door is set into a material-matched, foreshortened return off the house wall.
const portalMaterials=[2,1,3,1,0,4,3,5,2];
const wallTones=[
 ['#687765','#b6b6a2','#554942'],['#79493d','#b49c8b','#503733'],
 ['#694831','#a18467','#493929'],['#ae8764','#d8c2a6','#665147'],
 ['#546c7b','#b3b8b5','#4b4140'],['#79746d','#b5aa95','#58483a']
];

function sideDoor(g,d,o){
 const tx=d.x+d.w/2,ty=d.y+d.h/2,dir=d.side==='east'?1:-1,wallX=dir===1?o.x+o.w:o.x;
 const index=homeId(o),material=portalMaterials[index]??0,c=wallTones[material],i=img('side-entry',material);
 const w=Math.min(34,Math.max(27,d.h*.53)),h=Math.min(62,Math.max(53,o.h*.365));
 const offset=dir*(tx-wallX)+13,skew=.66,l=offset-w*.53,r=l+w;
 const center=[.53,.515,.51,.535,.52,.515][material];
 const roof=['#4d6872','#3c625b','#506374','#3b5c64','#505a67','#424960','#794949','#89533e','#426a63'][index];
 g.save();g.translate(wallX,ty+3+skew*offset);g.scale(dir,1);
 g.fillStyle='#48576739';g.beginPath();g.ellipse(offset+6,-skew*offset+3,14,5,0,0,Math.PI*2);g.fill();
 g.transform(1,-skew,0,1,0,0);
 const path=(points,color)=>{g.fillStyle=color;g.beginPath();for(let j=0;j<points.length;j++)(j?g.lineTo:g.moveTo).apply(g,points[j]);g.closePath();g.fill();};
 // Stone foundation and snowy ground tread are continuous with the side return and the actual doorway.
 path([[l,-2],[r,-2],[r+1,1],[r,5],[l,5]],c[2]);
 path([[offset-8,0],[offset+10,0],[offset+14,5],[offset+13,9],[offset-3,9],[offset-8,5]],'#87847d');
 path([[offset-8,0],[offset+10,0],[offset+14,5],[offset-3,5]],'#c7cdcb');
 path([[offset+6,1],[offset+10,1],[offset+13,5],[offset+9,5]],'#eef4f4');
 if(i)g.drawImage(i,offset-center*w,-h,w,h);
 else{
  rect(g,l,-h,w,h,c[0]);
  for(let y=-h+5;y<0;y+=6)rect(g,l,y,w,1,c[2]);
  rect(g,offset-w*.225,-h*.73,w*.45,h*.73,c[1]);
  rect(g,offset-w*.158,-h*.67,w*.325,h*.67,'#46332a');
  rect(g,offset-w*.12,-h*.658,w*.195,h*.658,c[2]);
 }
 // Short snow-capped return ties into the house eave, rather than outlining a floating portal.
 path([[l-1,-h+3],[r+1.5,-h+3],[r+2,-h-1],[r-1,-h-5],[l-2,-h-3]],roof);
 path([[l-2,-h-3],[r-1,-h-5],[r+1.5,-h-2.7],[r+1,-h-1],[r-2,-h-2.8],[l-2,-h]],'#dde9ee');
 rect(g,r-.3,-h+3,1.4,h-4,c[2]);
 g.restore();
}
function rearDoorOutline(g,o,p){
 if(!p||p.y>o.y+2)return;
 for(const d of o.doors||[]){
  if(d.side!=='north')continue;
  const x=d.x+d.w/2,y=d.y+d.h/2,dist=Math.hypot((p.x-x)*1.35,p.y-y);
  if(dist>=104)continue;
  const w=Math.min(34,d.w*.64),h=Math.min(49,o.h*.31),b=y+1,t=b-h;
  g.save();g.globalAlpha=Math.min(1,(104-dist)/52);
  g.beginPath();g.roundRect(x-w/2,t,w,h,2);
  g.strokeStyle='#29374666';g.lineWidth=3;g.stroke();
  g.strokeStyle='#fff0cab0';g.lineWidth=1.25;g.stroke();
  ellipse(g,x+w*.32,b-h*.45,1.15,1.15,'#fff0ca90');
  g.restore();
 }
}
// Exterior side and rear art use separate projections from the front aperture.
function doorFrame(g,d,o,outside){
 const side=d.side||'south',vertical=side==='east'||side==='west';
 const tx=d.x+d.w/2,ty=d.y+d.h/2,span=vertical?d.h:d.w;
 g.save();
 if(!outside){
  // On the floor plan, turn only the small threshold strip, never the pictured door.
  g.translate(tx,ty);if(vertical)g.rotate(Math.PI/2);
  rect(g,-span*.49,-4,span*.98,9,'#d0ac85');rect(g,-span*.46,4,span*.92,2,'#e8ded1');
  rect(g,-span*.5,-5,3,12,'#785c58');rect(g,span*.5-3,-5,3,12,'#785c58');g.restore();return;
 }
 if(side==='north'){g.restore();return;}
 if(vertical){g.restore();sideDoor(g,d,o);return;}
 const index=homeId(o),art=img('house',index),wood=[0,1,4,8].includes(index);
 const w=span*.92,h=Math.max(48,Math.min(67,o.h*.38));
 const l=tx-w/2,r=tx+w/2,b=ty+2,u=b-h;
 const frame=wood?'#684532':'#846a55',highlight=wood?'#aa8055':'#c6aa87';
 g.fillStyle='#22364640';g.beginPath();g.ellipse(tx,b+4,w*.59,6,0,0,Math.PI*2);g.fill();
 rect(g,l-3,b-1,w+6,6,'#a69380');rect(g,l-3,b+4,w+6,2,'#fff0d340');
 g.fillStyle=frame;g.beginPath();g.roundRect(l-3,u-3,w+6,h+4,[6,6,2,2]);g.fill();
 if(art){
  const iw=art.naturalWidth,ih=art.naturalHeight,sx=Math.max(.03,doorInk[index]-.185);
  g.save();g.globalAlpha=.55;
  g.drawImage(art,iw*sx,ih*.70,iw*.019,ih*.23,l-2,u+4,5,h-5);
  g.drawImage(art,iw*sx,ih*.70,iw*.019,ih*.23,r-3,u+4,5,h-5);g.restore();
 }
 rect(g,l+1,u+1,w-2,3,highlight);rect(g,l+1,u+3,2,h-4,highlight);rect(g,r-3,u+3,2,h-4,'#47302b');
 const light=g.createLinearGradient(0,u+3,0,b);
 light.addColorStop(0,'#25232c');light.addColorStop(.73,'#593f37');light.addColorStop(1,'#d8a77b');
 g.fillStyle=light;g.beginPath();g.roundRect(l+4,u+4,w-8,h-5,[3,3,1,1]);g.fill();
 for(let n=1;n<4;n++){const yy=b-n*3;rect(g,l+4,yy,w-8,1,'#2e29352f');}
 // The open leaf is a narrow perspective plane, with real wood panels, not a horizontal capsule.
 const hinge=l+3,dir=-1,wing=Math.max(6,w*.24);
 function panel(a0,b0,a1,b1,fill){
  const xx=q=>hinge+dir*wing*q, yy=(u0,v)=>u+(b-u)*v+u0*4;
  g.fillStyle=fill;g.beginPath();g.moveTo(xx(a0),yy(a0,b0));g.lineTo(xx(a1),yy(a1,b0));
  g.lineTo(xx(a1),yy(a1,b1));g.lineTo(xx(a0),yy(a0,b1));g.closePath();g.fill();
 }
 panel(0,.11,1,.98,wood?'#92633e':'#75513b');panel(.20,.21,.78,.48,'#3a2d2e65');
 panel(.20,.56,.78,.84,'#3a2d2e65');panel(.03,.13,.13,.96,'#ddb07c8c');
 rect(g,hinge+dir*wing*.66-1,u+h*.54,2,2,'#f4d48d');
 g.restore();
}
const windowInk=[
 [.26,.68,.16,.235],[.25,.68,.16,.23],[.23,.69,.15,.235],
 [.23,.70,.15,.23],[.236,.65,.16,.22],[.77,.70,.148,.21],
 [.31,.73,.22,.22],[.244,.72,.15,.23],[.256,.68,.15,.225]
];
function hidePaintedDoor(g,i,index,o,left,top,w,h){
 const c=left+w*doorInk[index],b=o.y+o.h, iw=i.naturalWidth,ih=i.naturalHeight;
 const width=Math.max(27,w*.175),height=h*.31;
 const [u,v,uw,vh]=windowInk[index];
 // Re-purpose a real lit window and its own molding from this exact house,
 // not another walkable entrance and not a flat simulated window.
 g.drawImage(i,iw*(u-uw/2),ih*v,iw*uw,ih*vh,c-width/2,b-height,width,height-7);
 rect(g,c-width*.53,b-9,width*1.06,2,'#c5b5a7');
 rect(g,c-width*.56,b-9,width*1.12,2,'#e7edf0');
}
// Calibrate the visible wall edges, not the transparent crop or the tips of the eaves.
// The bakery has a wide roof; scaling its body to the plan is about +30% versus the old sprite.
const facadeWalls=[[.115,.885],[.055,.95],[.050,.968],[.048,.956],[.052,.949],[.065,.948],[.127,.885],[.033,.963],[.102,.912]];
function facadeLayer(o){
 const index=homeId(o),doors=o.doors||[],south=doors.find(d=>d.side==='south'),source=img('house',index);
 const [l,r]=facadeWalls[index]||[.045,.955];
 const w=o.w/(r-l),h=o.h*1.24,x=o.x-w*l,y=o.y+o.h-h;
 const clip={x,y,w,h:Math.max(0,o.y-y)};
 return {x,y,w,h,index,doors,south,asset:source,source,clip};
}
function roofPart(g,f){
 if(!f.asset||!f.clip?.h)return;
 g.save();g.beginPath();g.rect(f.clip.x,f.clip.y,f.clip.w,f.clip.h);g.clip();
 g.drawImage(f.asset,f.x,f.y,f.w,f.h);g.restore();
}
function house(g,o,sortedRoof=false,player){
 const f=facadeLayer(o),{x,y,w,h,index,doors,south,asset,source}=f,base=o.y+o.h;
 ellipse(g,x+w*.5+5,base-3,w*.55,Math.max(8,o.h*.11),'#65758a39');
 for(const d of doors)if(d.side==='west'||d.side==='east')sideDoor(g,d,o);
 if(asset){
  if(sortedRoof){g.save();g.beginPath();g.rect(x,o.y,w,base-o.y);g.clip();}
  g.drawImage(asset,x,y,w,h);
  if(sortedRoof)g.restore();
  const aligned=south&&Math.abs((x+w*doorInk[index])-(south.x+south.w/2))<=Math.max(8,south.w*.18);
  if(!aligned)hidePaintedDoor(g,source,index,o,x,y,w,h);
 }else{
  rect(g,o.x,o.y,o.w,o.h,'#9aabba63');
  g.strokeStyle='#eef3f3';g.lineWidth=2;g.strokeRect(o.x,o.y,o.w,o.h);
 }
 for(const d of doors)if(!d.side||d.side==='south')doorFrame(g,d,o,true);
 if(!sortedRoof)rearDoorOutline(g,o,player);
}
function barrier(g,o){
 const {x,y,w,h}=o,vertical=h>w, L=vertical?h:w;
 g.save();g.translate(x,y);if(vertical){g.translate(w,0);g.rotate(Math.PI/2);}
 const q=vertical?w:h, yard=o.kind==='yard-fence';
 if(vertical&&(o.kind==='fence'||yard)){
  rect(g,0,-2,L,q+4,'#6e5149');rect(g,0,3,L,q-5,'#917062');
  for(let u=8;u<L;u+=13)rect(g,u,3,2,Math.max(3,q-5),'#bd9480');
  for(let u=8;u<L;u+=47){rect(g,u-2,-7,6,q+13,'#4e3f43');rect(g,u-3,-8,8,5,'#f2f5f4');}
  rect(g,0,-1,L,2,'#e4edf0');g.restore();return;
 }
 if(o.kind==='hedge'){
  rect(g,0,2,L,q,'#355c58');
  for(let u=4;u<L;u+=13){ellipse(g,u,q*.45,10,q*.58,'#54796c');ellipse(g,u-1,q*.16,8,q*.42,'#e4edf0');}
 }else if(o.kind==='wall'){
  rect(g,0,3,L,q+3,'#766d78');rect(g,0,0,L,q,'#a0979d');rect(g,0,0,L,Math.max(3,q*.35),'#e4ecf1');
  for(let u=16;u<L;u+=22)rect(g,u,q*.38,1,q*.56,'#77717c');
 }else{
  rect(g,0,q*.30,L,4,'#715343');rect(g,0,q*.77,L,4,'#8e6955');
  for(let u=3;u<L;u+=9){rect(g,u,-3,4,q+6,'#906756');rect(g,u,-3,4,2,'#edf1f1');}
  for(let u=1;u<L;u+=47){rect(g,u,-5,7,q+10,'#694d47');rect(g,u-1,-6,9,3,'#f2f4f3');}
 }
 g.restore();
}
function furnishing(g,f){
 const id=Number.isInteger(f.sprite)?f.sprite: Number.isInteger(f.kind)?f.kind:furnitureNames[f.kind]??({counter:7,shelf:8,bench:2,workbench:7,chest:9,bed:2,rack:8,stove:0,chairs:6})[f.kind];
 if(id==null)return;const [w,h]=furnitureSizes[id]||[42,42];
 sprite(g,'interior',id,f.x,f.y,f.w||w*(f.scale||1),f.h||h*(f.scale||1));
}
function inside(g,o,layout){
 const {x,y,w,h}=o;
 g.save();g.beginPath();g.rect(x,y,w,h);g.clip();
 const scheme={hall:'#bd946f',crossing:'#bc9574',living:'#ca9e7e',shop:'#c6a79d',workshop:'#ae8778'};
 rect(g,x,y,w,h,'#6b4d46');rect(g,x+4,y+6,w-8,h-11,scheme[o.plan]||'#be906e');
 for(let iy=y+11;iy<y+h-4;iy+=10){rect(g,x+5,iy,w-10,1,'#855c5090');for(let ix=x+25+((iy/10|0)%2)*12;ix<x+w-5;ix+=43)rect(g,ix,iy,1,9,'#93685c68');}
 rect(g,x+5,y+5,w-10,15,'#82686a');
 const light=g.createRadialGradient(x+w*.5,y+h*.27,0,x+w*.5,y+h*.27,Math.max(w,h)*.8);
 light.addColorStop(0,'#ffd69a7f');light.addColorStop(1,'#ffd69a00');rect(g,x,y,w,h,light);
 const provided=o.furniture||o.interior?.props||(layout.furniture||[]).filter(i=>i.homeId===o.id);
 const american=/us|american/.test(o.district)||[3,4,5].includes(homeId(o));
 const d=(ox,oy,k,m=.82)=>({kind:k,x:x+w*ox,y:y+h*oy,scale:m});
 const fireplace=american?1:0;
 const extras={
  hall:[d(.27,.56,fireplace,.88),d(.75,.31,10,.75),d(.79,.68,3,.87),d(.21,.85,9,.64),d(.74,.16,11,.68),d(.36,.83,5,.65)],
  crossing:[d(.18,.39,fireplace,.86),d(.83,.33,8,.67),d(.19,.76,9,.72),d(.82,.78,3,.67),d(.77,.16,11,.73),d(.21,.80,5,.68)],
  living:[d(.28,.42,fireplace,.82),d(.66,.63,5,.84),d(.78,.33,10,.74),d(.78,.77,3,.92),d(.32,.75,6,.67),d(.54,.17,11,.81)],
  shop:[d(.24,.37,8,.90),d(.77,.37,8,.83),d(.23,.72,american?7:4,.85),d(.72,.76,9,.92),d(.71,.21,11,.85),d(.19,.83,5,.59)],
  workshop:[d(.24,.46,fireplace,.75),d(.71,.34,8,.84),d(.74,.61,6,.76),d(.74,.86,9,.85),d(.25,.73,5,.61),d(.43,.17,10,.76)]
 };
 const extra=extras[o.plan]||extras.living;
 const defaults=provided.length?provided.map(i=>({...i,kind:i.kind==='table'&&!american?'samovar':i.kind,x:i.x+i.w/2,y:i.y+i.h,w:i.w*1.8,h:i.h*2.1})): [d(.69,.49,2,.73),d(.45,.76,american?7:4,.71)];
 for(const f of [...extra,...defaults].sort((a,b)=>(a.kind===5?-10000:a.y)-(b.kind===5?-10000:b.y)))furnishing(g,f);
 g.restore();
 const shell=o.shell||[], walls=[...shell,...(o.partition||[])];
 for(const [wx,wy,ww,wh] of walls){
  rect(g,wx,wy,ww,wh,'#715661');rect(g,wx+1,wy+1,Math.max(1,ww-2),Math.max(1,Math.min(2,wh-2)),'#ba8e7a');
 }
 for(const door of o.doors||[])doorFrame(g,door,o,false);

}
function propIndex(p){
 const variant={'tree-plaza':1,gift:12,'festive-bench':9,sign:14,pine:rawSeed(p.x,p.y)>.52?2:3,statue:13};
 return Number.isInteger(p.sprite)?p.sprite:Number.isInteger(p.kind)?p.kind:(variant[p.kind]??propNames[p.kind]);
}
function tree(p){
 if(p.kind==='shrub')return false;
 if(p.kind==='playground')return true;
 const id=propIndex(p);
 return [0,1,2,3,4,5,6,7,13].includes(id)||p.kind==='statue';
}
const playgroundFrames=new Map();
function playgroundImage(p,now=0){
 const id=p.sprite,still=img('playground',id);
 if(![0,1,2].includes(id))return still;
 const loop=img('playground-loop',id);
 if(!loop||!globalThis.document?.createElement||loop.naturalWidth%6!==0)return still;
 const period=id===2?3.7:id===1?3.5:3.2;
 const cell=Math.floor((now/period+rawSeed(p.x,p.y))%1*6),key=id+':'+cell;
 if(!playgroundFrames.has(key)){
  const tile=document.createElement('canvas');tile.width=loop.naturalWidth/6;tile.height=loop.naturalHeight;
  const q=tile.getContext('2d');if(!q)return still;
  q.drawImage(loop,cell*tile.width,0,tile.width,tile.height,0,0,tile.width,tile.height);playgroundFrames.set(key,tile);
 }
 return playgroundFrames.get(key);
}
function spriteGeometry(p,now=0){
 const n=propIndex(p),asset=p.kind==='playground'?playgroundImage(p,now):img('prop',n);if(!asset)return null;
 const [w0,h0]=propSize[n]||[56,56],x=p.x+(p.anchorX||0),y=p.y+(p.anchorY||0);
 const aw=asset.naturalWidth||asset.width,ah=asset.naturalHeight||asset.height;
 const fit=Math.min((p.artW||w0)/aw,(p.artH||h0)/ah);
 const w=aw*fit,h=ah*fit;
 return {x:x-w/2,y:y-h,w,h,asset};
}
function yardProps(l){return l.props||[];}
function prop(g,p,now){
 if(p.kind==='playground'){
  const {x,y,artW:w=65,artH:h=52,sprite:id}=p;
  const base=p.base;
  if(base)ellipse(g,base.x+base.w/2,base.y+base.h/2+1,base.w*.59,Math.max(2,base.h*.44),'#6c809539');
  const f=spriteGeometry(p,now);if(f)g.drawImage(f.asset,f.x,f.y,f.w,f.h);
  return;
 }

 if(p.kind==='shrub'){
  const id=Number.isInteger(p.variant)?p.variant:Number.isInteger(p.sprite)?p.sprite:Math.floor(rawSeed(p.x,p.y)*6);
  const w=p.artW||p.w||47,h=p.artH||p.h||45;
  ellipse(g,p.x,p.y-1,w*.46,h*.12,'#75899836');sprite(g,'shrub',id,p.x,p.y,w,h);return;
 }

 const idx=propIndex(p);
 if(idx==null)return;
 let [w,h]=propSize[idx]||[56,56];w=p.artW||w;h=p.artH||h;
 const y=p.y+(p.anchorY||0),x=p.x+(p.anchorX||0);
 ellipse(g,x+4,y-2,Math.min(w*.46,45),Math.min(w*.15,12),'#6c809541');
 if(!sprite(g,'prop',idx,x,y,w,h))return;
 if(idx===0||idx===1||idx===8){
  const a=idx===8?.27:.13,n=idx===8?1:6,base=idx===8?.76:.50;
  for(let i=0;i<n;i++){
   const q=.48+.42*Math.sin(now*2.4+i*1.8+p.x*.2),u=n===1?0:(rawSeed(x+i*61,y+i)-.5)*w*.69;
   const sy=y-h*(base+(n===1?0:(rawSeed(y+i,x+i)-.5)*.53));
   ellipse(g,x+u,sy,n===1?14:3.2,n===1?14:3.2,'rgba(255,222,133,'+q*a+')');
  }
 }
}
function label(g,x,y,s){
 g.save();g.font='600 15px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';
 const w=g.measureText(s).width+25;g.fillStyle='#536475d4';g.beginPath();g.roundRect(x-w/2,y-13,w,26,12);g.fill();
 g.fillStyle='#fff4de';g.fillText(s,x,y);g.restore();
}
const openHome=(layout,player)=>player?(homeAt(layout,player.x,player.y)||(layout.homes||[]).find(o=>approach(o,player))):null;
function paint(g,{cam,now=0,player,sortTrees=false,layout=globalThis.NightmareTownLayout}){
 if(!layout||!cam)return false;
 g.save();ground(g,cam,layout);terrain(g,cam,layout,now);
 const i=openHome(layout,player);
 const scene=[];
 const b=layout.bounds;
 if(b){
  // Landscape beyond the boundary: artwork only, never a new walkable area.
  const rim=[];
  if(cam.x<b.l+38||cam.x+cam.span>b.r-38)for(let y=Math.floor((cam.y-100)/91)*91;y<cam.y+cam.high+130;y+=91){
   if(cam.x<b.l+38)rim.push({x:b.l-46-43*rawSeed(17,y),y:y+30*rawSeed(y,22),sprite:rawSeed(y,83)>.52?2:3});
   if(cam.x+cam.span>b.r-38)rim.push({x:b.r+46+43*rawSeed(31,y),y:y+39*rawSeed(y,72),sprite:rawSeed(y,39)>.37?2:3});
  }
  if(cam.y<b.u+38||cam.y+cam.high>b.d-38)for(let x=Math.floor((cam.x-100)/91)*91;x<cam.x+cam.span+130;x+=91){
   if(cam.y<b.u+38)rim.push({x:x+28*rawSeed(8,x),y:b.u-36-36*rawSeed(x,11),sprite:rawSeed(x,31)>.41?2:3});
   if(cam.y+cam.high>b.d-38)rim.push({x:x+31*rawSeed(4,x),y:b.d+38+32*rawSeed(x,37),sprite:rawSeed(x,59)>.52?2:3});
  }
  for(const p of rim)scene.push([p.y,()=>prop(g,p,now)]);
 }
 const extras=festival(layout);

 for(const o of layout.barriers||[])if(visible(cam,o.x,o.y,o.w,o.h,18))scene.push([o.y+o.h,()=>barrier(g,o)]);
 for(const o of layout.homes||[])if(visible(cam,o.x,o.y,o.w,o.h))scene.push([o.y+o.h,()=>o===i?inside(g,o,layout):house(g,o,sortTrees,player)]);
 for(const p of [...yardProps(layout),...extras])if((!sortTrees||!tree(p))&&!p.homeId&&visible(cam,p.x,p.y,0,0,172))scene.push([p.y,()=>prop(g,p,now)]);
 scene.sort((a,b)=>a[0]-b[0]);for(const [,fn] of scene)fn();
 const plazas=layout.plaza?[...(layout.districts||[]),layout.plaza]:layout.districts||[];
 if(layout.rink?.name)plazas.push({...layout.rink,labelY:layout.rink.y+layout.rink.h+23});
 for(const p of plazas){
  const x=p.labelX??p.x+(p.w??0)/2,y=p.labelY??p.y+(p===layout.plaza?(p.h??0)-13:(p.h??0)/2);
  if((p.name||p.label)&&visible(cam,x,y,0,0,0)&&(!i||p===layout.plaza))label(g,x,y,p.name||p.label);
 }
 g.restore();return true;
}
function festival(layout){
 const p=layout.plaza;if(!(p?.w&&p.h))return [];
 const explicit=new Set((layout.props||[]).map(propIndex));
 return layout.festivalProps||[
  {sprite:4,x:p.x+14,y:p.y+48},{sprite:5,x:p.x+p.w-13,y:p.y+48},
  {sprite:6,x:p.x+p.w+18,y:p.y+100},{sprite:7,x:p.x-14,y:p.y+128},
  {sprite:15,x:p.x-29,y:p.y+p.h-4},{sprite:11,x:p.x+p.w+27,y:p.y+p.h-2},
  {sprite:0,x:p.x-100,y:p.y+52}
 ].filter(q=>!explicit.has(q.sprite));
}
function treeSprites(g,{cam,now=0,player,layout=globalThis.NightmareTownLayout}){
 if(!layout)return [];
 const i=openHome(layout,player),out=[];
 for(const o of layout.homes||[]){
  if(o===i||!visible(cam,o.x,o.y,o.w,o.h,98))continue;
  const f=facadeLayer(o);if(f.asset&&f.clip?.h)out.push([o.y,()=>{roofPart(g,f);rearDoorOutline(g,o,player);},f]);
  else if(player)out.push([o.y,()=>rearDoorOutline(g,o,player)]);
 }
 for(const p of [...yardProps(layout),...festival(layout)]){
  if(tree(p)&&!p.homeId&&visible(cam,p.x,p.y,0,0,172))out.push([p.y+(p.anchorY||0),()=>prop(g,p,now),spriteGeometry(p,now)]);
 }
 return out;
}
globalThis.NightmareHolidayTown={paint,homeAt,treeSprites,roadLine,roadPlans:plans};
})();
