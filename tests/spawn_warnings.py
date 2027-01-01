#!/usr/bin/env python3
"""Check exact, fairly spaced spawn telegraphs and safe cancellation in all maps."""
import random
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import Game,DREAMS,DURATION,SPAWN_WARNING_TIME,SPAWN_INITIAL_CLEARANCE,SPAWN_FINAL_CLEARANCE,GRAVE_EMERGENCE,SPAWN_SECTOR_CAP,arena_block,distance

def ready(d,count=2):
    now=[100.]
    g=Game(clock=lambda:now[0],rng=random.Random(301))
    with g.cond:
        peers=[]
        for i in range(count):
            code,packet=g.join(dict(schoolUi=1,bossUi=1,expansionUi=1,pauseUi=1))
            assert code==200
            p=g.players[packet['token']]
            p.update(x=d['x']+i%5*2,y=d['y']+i//5*2)
            peers.append(p)
        g.enter(peers[0],now[0])
        r=g.rooms[peers[0]['room']]
        assert len(g.members(r))==count
        r['med']=1e9
    return g,now,r,peers

def tick(g,now,r,peers,at):
    now[0]=at
    for p in peers:
        p['seen']=now[0]
    with g.cond:
        g.combat(r,now[0],0)

for i,d in enumerate(DREAMS):
    g,now,r,peers=ready(d,10 if i in (0,6) else 2)
    tick(g,now,r,peers,r['spawn']-SPAWN_WARNING_TIME+.005)
    markers=g.state(peers[0])['room']['spawnWarnings']
    assert markers and markers==g.state(peers[-1])['room']['spawnWarnings'],d['id']
    assert all(1.49 <= z['at']-z['start'] <= 1.51 for z in markers)
    assert all(not arena_block(r)(z['x'],z['y'],13,r['walls']) for z in markers)
    assert all(distance(p,z)>=SPAWN_INITIAL_CLEARANCE for p in peers for z in markers)
    if d['theme']=='bone':
        assert any(z['grave'] for z in markers)
    assert not g.state(peers[0])['room']['mobs']
    tick(g,now,r,peers,r['spawn']-.12)
    assert not r['mobs']
    # Walk straight into a promised point: the exact birth still occurs,
    # but with a harmless visible emergence (no surprise contact hit).
    peers[0].update(x=markers[0]['x'],y=markers[0]['y'])
    planned={(z['x'],z['y']) for z in markers}
    hp=peers[0]['hp']
    tick(g,now,r,peers,r['spawn']+.01)
    assert {(m['x'],m['y']) for m in r['mobs']}==planned,(d['id'],markers,r['mobs'])
    first=next(m for m in r['mobs'] if (m['x'],m['y'])==(markers[0]['x'],markers[0]['y']))
    assert first['emerge_until']==now[0]+GRAVE_EMERGENCE and peers[0]['hp']==hp
    first_view=next(m for m in g.state(peers[0])['room']['mobs'] if m['id']==first['id'])
    assert first_view['emerge']<=.000001
    assert not g.state(peers[-1])['room']['spawnWarnings']
    if i==0:
        g,now,r,peers=ready(d,10)
        r['spawn']=r['start']+DURATION-.10
        tick(g,now,r,peers,r['spawn']-SPAWN_WARNING_TIME+.005)
        assert r['spawn_warnings']
        tick(g,now,r,peers,r['start']+DURATION+.01)
        assert r['boss'] and not r.get('spawn_warnings') and len(r['mobs'])==1

g,now,r,peers=ready(DREAMS[0])
tick(g,now,r,peers,r['spawn']-SPAWN_WARNING_TIME+.005)
paused_warnings=g.state(peers[0])['room']['spawnWarnings']
g.change_pause(r,now[0],True)
tick(g,now,r,peers,now[0]+5)
assert not r['mobs'] and g.state(peers[-1])['room']['spawnWarnings']==paused_warnings
g.change_pause(r,now[0],False)
tick(g,now,r,peers,r['spawn']+r['paused_total']+.01)
assert r['mobs'] and not g.state(peers[-1])['room']['spawnWarnings']

g,now,r,peers=ready(DREAMS[-1])
r['spawn']=now[0]+2
# If no collision-free point exists, reject the planned wave instead of
# falling back to the hero's own position.
class NoSpace:
    bounds={'l':-100,'u':-100,'r':100,'d':100}
    STEP=16
    def _snap(self,p): return None
    def blocked(self,*args): return True
r['arena']=NoSpace()
g.prepare_spawn_wave(r,peers,2,1,now[0])
assert r['spawn_warnings']==[]
g.release_spawn_wave(r,peers,1,now[0]+2)
assert not r['mobs']

# Sector pressure can change after the marker was published, not its reservation.
g,now,r,peers=ready(DREAMS[0])
tick(g,now,r,peers,r['spawn']-SPAWN_WARNING_TIME+.005)
assert r['spawn_warnings']
first=r['spawn_warnings'][0]
for i in range(SPAWN_SECTOR_CAP):
    m=g.make_mob(r,peers[0],False,1,now[0],placement=first)
    r['mobs'].append(m)
before={m['id'] for m in r['mobs']}
planned={(z['x'],z['y']) for z in r['spawn_warnings']}
g.release_spawn_wave(r,peers,1,r['spawn'])
assert {(m['x'],m['y']) for m in r['mobs'] if m['id'] not in before}==planned
assert len(r['mobs'])<=18+len(peers)*6

# A wall cannot occupy a published footprint even if all other checks pass.
g,now,r,peers=ready(DREAMS[0])
tick(g,now,r,peers,r['spawn']-SPAWN_WARNING_TIME+.005)
first=r['spawn_warnings'][0]
with g.cond:
    before=len(r['walls'])
    assert not g.put_wall(r,peers[0],first['x'],first['y'],{'length':8,'thickness':8},now[0],1)
    assert len(r['walls'])==before
print('PASS: exact shared 1.5 s warnings on seven maps, two/ten players, safe emergence, sector reservation, wall exclusion, pause and boss cleanup')

