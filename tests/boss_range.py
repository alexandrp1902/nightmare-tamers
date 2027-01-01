#!/usr/bin/env python3
"""The exact same authoritative and solo endpoints on real and artificial maps."""
import json
import math
import random
import subprocess
import sys
from pathlib import Path
from types import SimpleNamespace
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'server'))
from game import Game, WORLD, DREAMS, BOSS_STRIPS, blocked

clock=[100.]
g=Game(clock=lambda:clock[0],rng=random.Random(67))
flat=SimpleNamespace(bounds=dict(l=0,r=1000,u=0,d=800),solid=[])
room=dict(arena=flat,walls=[])
assert g.boss_line(room,10,200,0)==990
assert g.boss_line(room,100,100,math.pi/2)==700
room['walls']=[dict(rect=(400,170,1,55))]
assert g.boss_line(room,10,200,0)==390
assert g.boss_line(room,10,225,0)==990  # tangent, not penetrating
assert g.boss_line(room,10,224.99,0)==390

with g.cond:
    _,j=g.join(dict(bossUi=1,expansionUi=1,schoolUi=1))
    p=g.players[j['token']]
    # Select a real unobstructed city's ray more than 320 units long.
    x,y,a=next((x,y,q) for y in range(-600,1100,45) for x in range(-400,750,50)
                for q in (0,math.pi/2,math.pi,3*math.pi/2) if not blocked(x,y,12)
                and g.boss_line(dict(walls=[]),x,y,q)>380
                and not blocked(x+math.cos(q)*330,y+math.sin(q)*330,11))
    p.update(x=DREAMS[0]['x'],y=DREAMS[0]['y'])
    g.enter(p,clock[0]); ri=g.rooms[p['room']]
    b=dict(x=x,y=y,theme='spider',variant='spider',cycle=0)
    aim={'x':x+math.cos(a)*120,'y':y+math.sin(a)*120}
    for mk,theme,cycle in [('spider','spider',0),('vampire','vampire',0),('alien','alien',0),
                            ('dragon','dragon',0),('iceking','iceking',1),('mirror','mirror',0)]:
        ri['warnings']=[]
        boss=dict(b,theme=theme,variant=mk,cycle=cycle)
        g.add_warnings(ri,boss,aim,clock[0])
        assert ri['warnings'] and all(z['kind'] in BOSS_STRIPS for z in ri['warnings'])
        if mk in ('spider','dragon','mirror'):
            assert any(z['size']>235 for z in ri['warnings']), (mk,ri['warnings'])
        assert all(abs(z['size']-g.boss_line(ri,z['x'],z['y'],z['a']))<1e-8 for z in ri['warnings'])
    ri['warnings']=[]
    g.add_warnings(ri,b,aim,clock[0])
    # Locate the middle ray independent of angle wrapping.
    ray=ri['warnings'][1]
    near=dict(x=x+math.cos(a)*330,y=y+math.sin(a)*330)
    p.update(**near,hp=100,inv=0,shield=0,seen=clock[0])
    ri.update(warnings=[ray],med=200,spawn=200)
    clock[0]=ray['at'];g.combat(ri,clock[0],0)
    assert p['hp']==100-ray['damage'],'actual warning hits where old cap never reached'
    ri['warnings']=[dict(ray,at=clock[0]+1.)]
    hx,hy=x+math.cos(a)*160,y+math.sin(a)*160
    ri['walls']=[dict(rect=(hx-12,hy-12,24,24),end=clock[0]+10)]
    p.update(hp=100,inv=0,seen=clock[0])
    clock[0]+=1.;g.combat(ri,clock[0],0)
    assert p['hp']==100,'stone wall added after the telegraph still protects'

    # The warning reopens to permanent cover if a temporary wall disappears.
    p.update(hp=100,inv=0,seen=clock[0])
    ri['walls']=[dict(rect=(hx-12,hy-12,24,24),end=clock[0]+.1)]
    ri['warnings']=[]
    g.add_warnings(ri,dict(b,cycle=0),aim,clock[0])
    ray=ri['warnings'][1]
    assert ray['size']<180 and ray['maxSize']>380
    ri['warnings']=[ray]
    clock[0]=ray['at'];p['seen']=clock[0]
    g.combat(ri,clock[0],0)
    assert p['hp']==100-ray['damage'],'expired wall does not truncate the beam forever'

    # An actual AI turn can telegraph the triple from farther than its old 216 cutoff.
    m=g.make_mob(ri,p,True,1,clock[0])
    m.update(x=x,y=y,theme='spider',variant='spider',cycle=0,next=clock[0])
    ri.update(warnings=[],walls=[],mobs=[m],med=clock[0]+100,spawn=clock[0]+100,boss=True)
    p.update(**near,hp=100,inv=0,seen=clock[0])
    g.combat(ri,clock[0],0)
    assert len(ri['warnings'])==3 and all(w['kind']=='strip' for w in ri['warnings'])
    assert ri['warnings'][1]['size']>380
    # The same long shot is not armed through an intervening solid barrier.
    ri.update(warnings=[],walls=[dict(id=991,x=hx,y=hy,rect=(hx-12,hy-12,24,24),end=clock[0]+10)])
    m.update(cycle=0,next=clock[0])
    g.combat(ri,clock[0],0)
    assert not ri['warnings']

    school=json.loads((ROOT/'server/school.json').read_text(encoding='utf-8'))
    fixtures=[]
    for config in (WORLD,school):
        arena=SimpleNamespace(bounds=config['bounds'],solid=config['solid'])
        for px,py in ((180,245),(180,254),(168,-100),(215,255),(98,-300)):
            for a in range(16):
                q=a*math.tau/16
                for extra in ([],[(200,210,10,90)]):
                    req={'arena':arena,'walls':[dict(rect=x) for x in extra]}
                    fixtures.append([config['bounds'],config['solid'],extra,px,py,q,g.boss_line(req,px,py,q)])
    js=r"""
const fs=require('node:fs'),vm=require('node:vm');
const s=fs.readFileSync('client/index.html','utf8');
const body=s.slice(s.indexOf('function bossRayLength('),s.indexOf('function bossStrip('));
for (const [bounds,solid,rects,x,y,a,expected] of JSON.parse(fs.readFileSync(0,'utf8'))) {
 for (const isSchool of [false,true]) {
   const box={bounds,solid:solid.map(([x,y,w,h])=>({x,y,w,h})),walls:rects.map(([x,y,w,h])=>({x,y,w,h,end:10})),
    t:0,BOSS_STRIPS:new Set(['strip']),inSchool:()=>isSchool,schoolLayout:()=>({bounds,solid}),x,y,a};
   const actual=vm.runInNewContext(body+'bossRayLength(x,y,a)',box);
   if(Math.abs(actual-expected)>1e-7)throw Error(JSON.stringify({x,y,a,actual,expected,isSchool}));
   const clipped=vm.runInNewContext(body+"coveredBossBand({kind:'strip',x,y,a,size:9999}).size",box);
   if(rects.length&&Math.abs(clipped-expected)>1e-7)throw Error('new wall did not clip warning or impact');
 }
}
"""
    paint=r"""
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const s=fs.readFileSync('client/index.html','utf8');
const body=s.slice(s.indexOf('function bossChargeRadius('),s.indexOf('function paintSashaWarning('));
const fills=[],arcs=[],strokes=[],ctx={fillRect:(...a)=>fills.push(a),strokeRect:(...a)=>strokes.push(a),arc:(...a)=>arcs.push(a),beginPath(){},save(){},restore(){},fill(){},globalAlpha:1};
const box={ctx,ring(){},clamp:(v,a,b)=>Math.max(a,Math.min(v,b))};
vm.runInNewContext(body+`
 const z={r:50};
 for(const p of [0,.5,1])paintBossCircleCharge(z,p);
 paintBossLineGround({r:18,size:590},false,.12);
 paintBossLineGround({r:18,size:590},true,1);
`,box);
// The approved red cue is the entire hit footprint, never an expanding inner glyph.
assert.deepEqual(arcs.map(a=>Math.round(a[2]*10)),[500,500,500]);
assert.ok(strokes.every(a=>a[2]===590),'outline and impact reach the full lane');
assert.ok(fills.some(a=>a[2]===590&&a[3]===36),'full strike continues to the end of the lane');
const boss=s.slice(s.indexOf('function paintBossAttacks('),s.indexOf('function paintAmbientWarning('));
assert.ok(!boss.includes("fillText('!'"),'boss circles are not fixed exclamation marks');
"""
    assert subprocess.run(['node','-e',paint],cwd=ROOT).returncode==0
    ret=subprocess.run(['node','-e',js],cwd=ROOT,input=json.dumps(fixtures),text=True)
    assert ret.returncode==0
print('PASS: distant boss acquisition, wall-aware live and expired cover, long hits, matching city/school ray endpoints, solid warning circles and full visual bands')
