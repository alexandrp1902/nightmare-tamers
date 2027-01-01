#!/usr/bin/env python3
"""Focused server geometry, compatibility and actual boss warning/hit tests."""
import math,json,random,re,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import (Game,DREAMS,DURATION,EXTENDED_BOSS,BOSS_EXTRA_KINDS,ELEMENTAL_ATTACK_RANGES,
                  arena_block,arena_bounds,arena_sight,extended_shape_hits,extended_escape_exists,boss_windup)
root=Path(__file__).resolve().parents[1]
assert json.loads(re.search(r'const EXTENDED_BOSS=(\{.*?\});',(root/'client/index.html').read_text()).group(1))==EXTENDED_BOSS
c=EXTENDED_BOSS
k17=dict(kind='iceCone',x=0,y=0,r=c['iceConeRange'],a=0,halfAngle=math.radians(c['iceConeAngle']))
for deg,dist,hit in [(0,620,1),(0,621,0),(34.9,500,1),(35.1,500,0),(-34.9,500,1),(90,20,0),(180,300,0)]:
    a=math.radians(deg)
    assert extended_shape_hits(k17,dist*math.cos(a),dist*math.sin(a))==bool(hit),(deg,dist)
sun=[dict(kind='bossSun',x=0,y=0,a=i*math.tau/8,r=c['sunWidth'],inner=c['sunInner'],size=c['sunRange']) for i in range(8)]
for i in range(8):
    a=i*math.tau/8;b=a+math.pi/8
    assert any(extended_shape_hits(z,150*math.cos(a),150*math.sin(a)) for z in sun)
    assert not any(extended_shape_hits(z,150*math.cos(b),150*math.sin(b),12) for z in sun)
assert not any(extended_shape_hits(z,0,0,12) for z in sun)
ice=dict(kind='iceFreeze',x=0,y=0,r=330,start=0,at=6)
assert extended_escape_exists([ice],dict(x=0,y=0),lambda *v:False,[])
assert not extended_escape_exists([ice],dict(x=0,y=0),lambda x,y,rad,w:abs(x)>60 or abs(y)>60,[])
assert (6-.6)*136*.55>330+12
assert not extended_escape_exists([dict(ice,at=boss_windup(6))],dict(x=0,y=0),lambda *v:False,[])

def room(d,party=1,enabled=True,mixed=False):
    now=[100.]
    g=Game(clock=lambda:now[0],rng=random.Random(173))
    with g.cond:
        peers=[]
        for i in range(party):
            data=dict(bossUi=1,expansionUi=1,schoolUi=1,rangedUi=1,approvedArtUi=1,extendedBossUi=int(enabled and not(mixed and i==0)))
            st,q=g.join(data);assert st==200
            p=g.players[q['token']];p.update(x=d['x'],y=d['y']);peers.append(p)
        g.enter(peers[0],now[0]);r=g.rooms[peers[0]['room']]
        assert r['dream']['id']==d['id']
        now[0]=r['start']+DURATION
        for p in peers:p['seen']=now[0]
        g.combat(r,now[0],0)
        assert r['boss'] and r['mobs']
        m=r['mobs'][0]
    return g,r,m,peers,now

def clear_geometry(r):
    # Find real walkable coordinates (not mocked geometry). Place boss and
    # heroes together in a region with unobstructed initial aim.
    bounds=arena_bounds(r);block=arena_block(r);sight=arena_sight(r)
    for y in range(bounds['u']+72,bounds['d']-72,24):
        for x in range(bounds['l']+72,bounds['r']-192,24):
            if not block(x,y,50) and not block(x+120,y,32) and sight(x,y,x+120,y,(),10):
                return x,y
    raise AssertionError('no open attack test point')

counts={}
for d in DREAMS:
 for party in (1,2,5,10):
    g,r,m,ps,now=room(d,party)
    assert r['extended_boss_ui']
    x,y=clear_geometry(r);m.update(x=x,y=y)
    for p in ps:p.update(x=x+120,y=y)
    base=3 if m.get('variant') in ELEMENTAL_ATTACK_RANGES else 4
    for j,kind in enumerate(BOSS_EXTRA_KINDS):
        r['warnings']=[];m['cycle']=base+j
        g.add_warnings(r,m,ps[0],now[0])
        zz=r['warnings']
        assert m['cycle']==base+j+1
        if not zz:
            # Conservative rejection must still advance the cycle (no lock).
            assert m['next']==now[0]+.8
            continue
        counts[d['id'],kind]=counts.get((d['id'],kind),0)+1
        assert all(z['kind']==kind and z['source']==m.get('variant',None) for z in zz)
        assert m['next']>max(z['at'] for z in zz)
        assert all(extended_escape_exists(zz,p,arena_block(r),r['walls']) for p in ps)
        if kind=='bossSun':
            assert 1<=len(zz)<=8 and all(z['inner']==64 and z['r']==18 and z['size']<=620 and abs(z['at']-z['start']-boss_windup(2.5,r))<1e-8 for z in zz)
        if kind=='bossCone':
            z=zz[0]
            assert len(zz)==1 and z['a']==0 and z['halfAngle']==math.radians(30) and z['r']==620 and abs(z['at']-z['start']-boss_windup(3.2,r))<1e-8
        if kind=='bossZone':
            assert 4<=len(zz)<=6 and all(z['r']==32 and abs(z['at']-z['start']-boss_windup(5,r))<1e-8 and not arena_block(r)(z['x'],z['y'],42,r['walls']) for z in zz)
            assert all(math.hypot(a['x']-b['x'],a['y']-b['y'])>=88 for i,a in enumerate(zz) for b in zz[i+1:])
        saved=json.dumps(zz,sort_keys=True);ps[0]['y']+=32
        assert json.dumps(zz,sort_keys=True)==saved # aim & locations fixed
        ps[0]['y']-=32
        before_cycle=m['cycle']
        # Actual tick while warning is live: no overlapping additional attack
        # and boss must not pursue / re-aim even when target moved.
        now[0]+=min(z['at']-z['start'] for z in zz)*.5
        for p in ps:p['seen']=now[0]
        m['next']=now[0]
        g.combat(r,now[0],.02)
        assert m['cycle']==before_cycle and m['x']==x and m['y']==y and json.dumps(r['warnings'],sort_keys=True)==saved,(d['id'],kind)
        r['warnings']=[]
    if d['id']=='bat-dream':
        assert m['variant']=='candy' and g.mob_snapshot(r,m,now[0])['bossName']=='Крадун Сладостей'
        for cyc in range(3):
            r['warnings']=[];m['cycle']=cyc;g.add_warnings(r,m,ps[0],now[0])
            assert 4<=len(r['warnings'])<=6 and all(z['candy'] and z['kind']=='bossZone' and z['source']=='candy' and boss_windup(3,r)-1e-8<=z['at']-z['start']<boss_windup(3.3,r)+1e-6 for z in r['warnings'])
    if d['id']=='bone-dream':
        for cycle,kind,tell in [(0,'iceFreeze',6),(1,'iceShard',1.5),(2,'iceCone',3.2)]:
            r['warnings']=[];m['cycle']=cycle
            g.add_warnings(r,m,ps[0],now[0]);assert r['warnings'] and all(z['kind']==kind and abs(z['at']-z['start']-boss_windup(tell,r))<1e-7 for z in r['warnings'])
            if cycle==0:assert r['warnings'][0]['r']==330
            if cycle==1:assert len(r['warnings'])==3
            if cycle==2:assert r['warnings'][0]['r']==620 and r['warnings'][0]['halfAngle']==math.radians(35)
    print(d['id'],party,'PASS')
assert all(counts.get((d['id'],k),0) for d in DREAMS for k in BOSS_EXTRA_KINDS),counts
print('Extended attack arms:',sum(counts.values()),'of 84 actual room/attack attempts')

# Actual end-to-end damage processing in a real room: before hit, inside,
# outside cone, and temporary stone cover. Damage at most once per instant.
d=next(d for d in DREAMS if d['id']=='bone-dream')
g,r,m,ps,now=room(d,2)
x,y=clear_geometry(r);m.update(x=x,y=y)
for p in ps:p.update(x=x+120,y=y,hp=100,inv=0,shield=0)
m['cycle']=2
g.add_warnings(r,m,ps[0],now[0]);z=r['warnings'][0];assert z['kind']=='iceCone'
ps[1].update(x=x-12,y=y+35)
m['next']=z['at']+10
now[0]=z['at']-.01
for p in ps:p['seen']=now[0]
g.combat(r,now[0],0);assert [p['hp'] for p in ps]==[100,100]
# At impact, player inside cone loses exactly one scaled amount, outside safe.
now[0]=z['at']+.001
for p in ps:p['seen']=now[0]
g.combat(r,now[0],0)
assert ps[0]['hp']==100-z['damage'] and ps[1]['hp']==100 and not r['warnings']
# Other shared shapes on the live combat path: ray hit, safe inner disk,
# post-warning stone cover, and random zone impacts with no stacked damage.
for kind in ('bossSun','bossCone','bossZone'):
    g,r,m,ps,now=room(d,2)
    x,y=clear_geometry(r);m.update(x=x,y=y)
    for p in ps:p.update(x=x+120,y=y,hp=100,inv=0,shield=0)
    assert g.extended_attack(r,m,ps[0],now[0],kind)
    zz=r['warnings']
    if kind=='bossZone':
        z=zz[0];ps[0].update(x=z['x'],y=z['y'])
        assert not any(extended_shape_hits(q,ps[1]['x'],ps[1]['y']) for q in zz) or extended_escape_exists(zz,ps[1],arena_block(r),[])
        # Choose a real open safe point for the other player.
        safe=next((a,b) for a in range(x-200,x+201,20) for b in range(y-200,y+201,20)
                  if not arena_block(r)(a,b,10) and not any(extended_shape_hits(q,a,b) for q in zz))
        ps[1].update(x=safe[0],y=safe[1])
    else:
        z=zz[0]
        assert z['a']==0
        ps[1].update(x=x,y=y+20)
        if kind=='bossCone':
            # A temporary projectile-blocking stone wall built after the
            # warning protects the targeted player at actual impact.
            r['walls']=[dict(rect=(x+50,y-15,12,30),end=z['at']+5,kind='stoneWall')]
    m['next']=z['at']+10
    now[0]=z['at']+.001
    for p in ps:p['seen']=now[0]
    g.combat(r,now[0],0)
    assert ps[1]['hp']==100
    assert ps[0]['hp']==(100 if kind=='bossCone' else 100-z['damage']),(kind,ps[0]['hp'])
    assert not r['warnings']
# Mixed versions retain original visuals/geometry instead of unreadable damage.
g,r,m,ps,now=room(d,2,mixed=True);assert not r['extended_boss_ui']
m['cycle']=0;g.add_warnings(r,m,ps[0],now[0]);assert r['warnings'][0]['kind']=='iceFreeze' and r['warnings'][0]['r']==110
print('PASS: all seven boss types, four party sizes, fixed shape/escape contracts, actual delayed authoritative damage, safe gaps, legacy negotiation')
