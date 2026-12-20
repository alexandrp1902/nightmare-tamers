const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {inflateSync}=require('node:zlib'),{createHash}=require('node:crypto');
const names=JSON.parse(fs.readFileSync('server/gear-v2.json','utf8')).items.filter(i=>i.slot!=='legs').map(i=>i.id);
const base=['twig-sword','garden-axe','moon-wand','mist-cape','star-hat','dream-shirt','pillow-armor'];
const slots=['hand','body','cloak','hat'];
const list=[...base,...Array.from({length:7},(_,i)=>slots.map(s=>'t'+(i+1)+'-'+s)).flat(),...names];
assert.equal(list.length,77);
const synthetic=process.argv.includes('--synthetic'), layoutOnly=process.argv.includes('--manifest'), available=process.argv.includes('--available'), ctxCalls=[],canvas=()=>({
 getContext:()=>ctx
});
const ctx=new Proxy({drawImage(...a){ctxCalls.push(a)},createLinearGradient(){return {addColorStop(){}}},globalAlpha:1},{get(o,k){return k==='getImageData'?undefined:k in o?o[k]:(()=>{});}});
const box={URL,document:{currentScript:{src:'https://test.invalid/client/gear-image-art.js'},createElement:canvas}};
box.window=box;
box.Image=class{
 addEventListener(_,fn){this.cb=fn;}
 set src(url){
  this._src=url; const key=new URL(url).pathname.split('/').at(-1).replace('.png','');
  const [c,r]=box.NightmareWardrobeManifest.sheets[key]||[3,4];
  this.naturalWidth=c*112;this.naturalHeight=r*112;this.complete=true;this.cb?.();
 }
 get src(){return this._src}
};
vm.runInNewContext(fs.readFileSync('client/gear-v2-data.js','utf8'),box);
if(synthetic){
 const sheets={},items={};
 list.forEach((id,i)=>{
  items[id]={};
  for(const [j,view] of ['city','dream'].entries()){
   const n=i*2+j,key='fixture-'+Math.floor(n/16);sheets[key]=[4,4];
   items[id][view]={asset:key,col:n%4,row:Math.floor(n%16/4),label:id+' '+view};
  }
 });
 items['g2-body-light'].dream.shape='robe';
 sheets.fixture_aux=[3,2];
 items['g2-body-light'].dream.sleeve={asset:'fixture_aux',col:1,row:0,short:true};
 items['g2-body-light'].dream.hood={asset:'fixture_aux',col:2,row:0};
 box.NightmareWardrobeManifest={sheets,items};
}else vm.runInNewContext(fs.readFileSync('client/ward-unique-map.js','utf8'),box);
vm.runInNewContext(fs.readFileSync('client/gear-image-art.js','utf8'),box);
const {resolve,draw,displayName,compose}=box.NightmareGearArt, manifest=box.NightmareWardrobeManifest;
assert.equal(Object.keys(manifest.items).length,77);
function png(file){
 const b=fs.readFileSync(file);assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a',file);
 const w=b.readUInt32BE(16),h=b.readUInt32BE(20),color=b[25],bpp=color===3?1:4;
 assert.equal(b[24],8,'8-bit '+file);assert.ok(color===6||color===3,'RGBA or indexed alpha '+file);assert.equal(b[28],0,'noninterlaced '+file);
 const zip=[];let palette=null,transparency=null;
 for(let i=8;i+12<=b.length;){
  const count=b.readUInt32BE(i),kind=b.subarray(i+4,i+8).toString('ascii'),data=b.subarray(i+8,i+8+count);
  if(kind==='IDAT')zip.push(data);
  if(kind==='PLTE')palette=data;
  if(kind==='tRNS')transparency=data;
  i+=12+count;
 }
 if(color===3)assert.ok(palette&&transparency,'indexed alpha table '+file);
 const comp=inflateSync(Buffer.concat(zip)),stride=w*bpp,pixels=Buffer.alloc(stride*h);
 assert.equal(comp.length,h*(stride+1));
 for(let y=0;y<h;y++){
  const off=y*(stride+1),dst=y*stride,f=comp[off];assert.ok(f<=4,'PNG filters');
  for(let i=0;i<stride;i++){
   const z=dst+i,a=i<bpp?0:pixels[z-bpp],b=y===0?0:pixels[z-stride],c=y===0||i<bpp?0:pixels[z-stride-bpp];
   let fix=0;if(f===1)fix=a;if(f===2)fix=b;if(f===3)fix=(a+b)>>1;
   if(f===4){const sum=a+b-c,da=Math.abs(sum-a),db=Math.abs(sum-b),dc=Math.abs(sum-c);fix=da<=db&&da<=dc?a:db<=dc?b:c}
   pixels[z]=comp[off+1+i]+fix;
  }
 }
 const rgba=color===6?pixels:Buffer.alloc(w*h*4);
 if(color===3)for(let i=0;i<pixels.length;i++){
  const k=pixels[i];palette.copy(rgba,i*4,k*3,k*3+3);rgba[i*4+3]=transparency[k]??255;
 }
 return {w,h,rgba};
}
if(!synthetic){assert.equal(resolve('t2-hand',{city:true}).name,'unique-city-toilet-brush');assert.equal(displayName('t2-hand',true),'Ёршик для унитаза');const original=resolve('t2-hand',{city:false});assert.equal(original.name,'unique-dream-hand1');assert.equal(original.col,0);assert.equal(original.row,1);}
const packed=new Map(),addresses=new Set(),fingerprints=new Map(),sideResults={city:0,dream:0};
function keyFor(p){return [p.asset,p.col,p.row].join(':')}
function load(p){
 assert.ok(Object.hasOwn(manifest.sheets,p.asset),'sheet declared '+p.asset);
 const [cx,cy]=manifest.sheets[p.asset];
 assert.ok(p.col>=0&&p.col<cx&&p.row>=0&&p.row<cy,'cell in sheet: '+keyFor(p));
 if(synthetic||layoutOnly)return null;
 const file=path.join('client',p.asset+'.png');if(available&&!fs.existsSync(file))return null;
 if(!packed.has(p.asset)){
  const pixels=png(file);assert.equal(pixels.w,cx*112);assert.equal(pixels.h,cy*112);
  packed.set(p.asset,pixels);
 }
 return packed.get(p.asset);
}
function inkCheck(asset,label,core=true){
 const pixels=load(asset);if(!pixels)return;
 const {w,rgba}=pixels,x0=asset.col*112,y0=asset.row*112;
 let xL=112,xR=-1,yU=112,yD=-1,count=0;
 for(let y=0;y<112;y++)for(let x=0;x<112;x++)if(rgba[(w*(y0+y)+x0+x)*4+3]>=20){
  xL=Math.min(xL,x);xR=Math.max(xR,x);yU=Math.min(yU,y);yD=Math.max(yD,y);count++;
 }
 assert.ok(count>110&&count<112*112*.94,label+' has meaningful painted area over transparent space');
 const trimmed=Buffer.alloc((xR-xL+1)*(yD-yU+1)*4);
 let d=0;
 for(let y=yU;y<=yD;y++)for(let x=xL;x<=xR;x++){
  const s=(w*(y0+y)+x0+x)*4;
  if(rgba[s+3]>=20)rgba.copy(trimmed,d,s,s+4);
  d+=4;
 }
 if(core){
  const hash=createHash('sha256').update(String(xR-xL+1)).update(':').update(String(yD-yU+1)).update(':').update(trimmed).digest('hex');
  assert.ok(!fingerprints.has(hash),label+' repeats '+fingerprints.get(hash));
  fingerprints.set(hash,label);
 }
}
for(const id of list){
 assert.ok(manifest.items[id],id);
 for(const city of [true,false]){
  const side=city?'city':'dream',descriptor=manifest.items[id][side],actual=resolve(id,{city});
  assert.ok(descriptor,id+' '+side);
  const k=keyFor(descriptor);assert.ok(!addresses.has(k),id+' '+side+' cell reused '+k);addresses.add(k);
  assert.ok(actual?.unique,id+' '+side+' did not resolve through the manifest');
  assert.equal(actual.name,descriptor.asset);assert.equal(actual.col,descriptor.col);assert.equal(actual.row,descriptor.row);
  if(descriptor.label)assert.equal(displayName(id,city),descriptor.label);
  inkCheck(descriptor,id+' '+side);sideResults[side]++;
  assert.equal(draw(ctx,{id,city,stage:'icon',x:4,y:9,w:74,h:74}),true);
  const stage=actual.slot==='cloak'?'back':actual.slot;
  assert.ok(draw(ctx,{id,city,stage,side:1,pivot:137,grip:{x:165,y:154,angle:0}}));
  for(const [field,stage] of [['sleeve','sleeve'],['hood',actual.slot==='body'?'bodyHood':'hood'],['bodyHood','bodyHood']]){
   if(!descriptor[field])continue;
   const mini=resolve(id,{city,stage});assert.equal(mini.name,descriptor[field].asset);
   assert.equal(mini.col,descriptor[field].col);assert.equal(mini.row,descriptor[field].row);
   inkCheck(descriptor[field],id+' '+side+' '+field,false);
   assert.equal(draw(ctx,{id,city,stage,side:1,pivot:{x:150,y:145,angle:0}}),true);
  }
 }
}
assert.deepEqual(sideResults,{city:77,dream:77});assert.equal(addresses.size,154);
if(!synthetic&&!layoutOnly&&!available)assert.equal(fingerprints.size,154);
assert.equal(compose({hat:'g2-hat-ice',cloak:'g2-cloak-dark'},false).stage,'hat');
assert.equal(compose({body:'g2-body-light'},false).stage,'bodyHood');
console.log('PASS: 77 items x 2 distinct mapped views; per-cell layout, layers, geometry and '+(synthetic?'synthetic address fixture':layoutOnly?'real manifest addresses':available?fingerprints.size+' verified painted cels in '+packed.size+' available sheets':'154 distinct painted PNG silhouettes/pixels'));
