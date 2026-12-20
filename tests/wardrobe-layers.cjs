
const assert=require('node:assert/strict');
global.window=global;require('../client/gear-v2-data.js');require('../client/gear-image-art.js');
const w=global.NightmareGearArt;
const id=(slot,e)=>'g2-'+slot+'-'+e;
const es=['steel','fire','ice','storm','light','dark'];
assert.deepEqual(es.map(e=>w.resolve(id('body',e)).shape),['plate','coat','parka','tunic','robe','mantle']);
assert.deepEqual(es.map(e=>w.resolve(id('hat',e)).shape),['helmet','low-hood','cap','wizard','mitre','witch']);
assert.deepEqual(es.map(e=>!!w.resolve(id('hat',e)).closed),[true,false,false,false,false,false]);
assert.equal(w.resolve(id('hat','steel'),{city:true}).shape,'bucket');
assert.equal(w.resolve(id('hat','storm'),{city:true}).shape,'brim');
const cloak=id('cloak','dark'),body=id('body','dark'),robe=id('body','light'),hat=id('hat','storm'),hood=id('hat','fire'),helmet=id('hat','steel');
assert.equal(w.compose({cloak}).stage,'hood');
assert.equal(w.compose({cloak,body}),null,'mantle suppresses cape hood, without changing equip slots');
assert.deepEqual(w.compose({cloak,body:robe}),{id:robe,stage:'bodyHood',face:true});
assert.deepEqual(w.compose({cloak,body:robe,hat}),{id:hat,stage:'hat',face:true});
assert.deepEqual(w.compose({cloak,body,hat:hood}),{id:hood,stage:'hat',face:true,low:true});
assert.deepEqual(w.compose({cloak,body,hat:helmet}),{id:helmet,stage:'hat',face:false});
assert.deepEqual(w.compose({cloak,body:robe},true),{id:cloak,stage:'hood',face:true});
assert.equal(w.compose({body:robe,hat},true).id,hat);
assert.match(w.displayName(hat,false),/шляпа/);assert.match(w.displayName(robe,false),/Мантия/);
for(const e of es){assert.equal(w.resolve(id('body',e),{stage:'sleeve'}).name,'ward-sleeves');assert.equal(w.resolve(id('body',e),{stage:'sleeve',city:true}).name,'gear-sleeves');}
console.log('PASS: six distinct clothing/head cuts, city bucket, reversible priority, no double hoods, matched sleeves');
