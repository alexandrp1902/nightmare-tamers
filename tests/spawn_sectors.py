#!/usr/bin/env python3
"""Long-run spawn coverage, directional fairness and sector pressure."""
import math
import random
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import (Game,DREAMS,SPAWN_SECTOR_CAP,SPAWN_INITIAL_CLEARANCE,SPAWN_FINAL_CLEARANCE,
                  SPAWN_RETIRE_DIST,SPAWN_RETIRE_GRACE,SPAWN_LOCAL_RADIUS,GRAVE_EMERGENCE,blocked,line_of_sight,distance)

def setup(seed):
    now=[100.]
    g=Game(clock=lambda:now[0],rng=random.Random(seed))
    with g.cond:
        _,join=g.join({})
        p=g.players[join['token']]
        p.update(x=DREAMS[0]['x'],y=DREAMS[0]['y'])
        g.enter(p,now[0])
        r=g.rooms[p['room']]
        p.update(x=180,y=245,vx=0,vy=0)
        return g,now,r,p

def check_wave(g,r,p):
    z=r['spawn_warnings']
    for a in z:
        assert distance(p,a)>=SPAWN_INITIAL_CLEARANCE
        assert line_of_sight(p['x'],p['y'],a['x'],a['y'],radius=7)
        speed=math.hypot(p.get('vx',0),p.get('vy',0))
        if speed>25:
            # There is at least a 209-degree open rear arc, independent of aim.
            dot=(a['x']-p['x'])*p['vx']+(a['y']-p['y'])*p['vy']
            assert dot>=.25*speed*distance(p,a)-1e-8
        k=g.spawn_sector(a['x'],a['y'])
        assert sum(g.spawn_sector(x['x'],x['y'])==k for x in z+r['mobs'])<=SPAWN_SECTOR_CAP
    return z

def campaign(run_kills):
    g,now,r,p=setup(821+run_kills)
    route_rng=random.Random(44)
    seen=set()
    emitted=nearby=0
    with g.cond:
        for i in range(52):
            now[0]+=5
            px,py=p['x'],p['y']
            # Follow actual collision-free segments through the map. A step
            # direction is a velocity input, not hero facing or viewport.
            possible=[]
            for j in range(16):
                a=j*math.tau/16
                x,y=px+185*math.cos(a),py+185*math.sin(a)
                if line_of_sight(px,py,x,y,radius=12):
                    k=g.spawn_sector(x,y)
                    possible.append((k in seen,route_rng.random(),x,y))
            assert possible
            _,_,x,y=min(possible)
            seen.add(g.spawn_sector(x,y))
            p.update(vx=(x-px)/1.5,vy=(y-py)/1.5)
            if run_kills:
                nearby_mobs=sorted((m for m in r['mobs'] if distance(m,p)<SPAWN_LOCAL_RADIUS),key=lambda m:distance(m,p))
                killed={m['id'] for m in nearby_mobs[:2]}
                r['mobs']=[m for m in r['mobs'] if m['id'] not in killed]
            before={m['id'] for m in r['mobs']}
            g.prepare_spawn_wave(r,[p],1,min(5,1+i//12),now[0])
            z=check_wave(g,r,p)
            # Travel before spawn; the exact reserved place still spawns.
            if i%2==0:
                p.update(x=px+(x-px)*.37,y=py+(y-py)*.37)
            g.release_spawn_wave(r,[p],min(5,1+i//12),r['spawn'])
            new=[m for m in r['mobs'] if m['id'] not in before]
            pts={(a['x'],a['y']) for a in z}
            assert {(m['x'],m['y']) for m in new}==pts
            assert all(distance(m,p)>=SPAWN_FINAL_CLEARANCE or m['emerge_until']==m['spawned_at']+GRAVE_EMERGENCE for m in new)
            assert len(r['mobs'])<=24
            if new and i>=13:
                nearby+=1
            emitted+=len(new)
            p.update(x=x,y=y)
        assert len(seen)>=12,(run_kills,len(seen))
        assert nearby>=5,(run_kills,nearby,emitted)
    return emitted,nearby,len(seen)

without=campaign(False); with_kills=campaign(True)
g,now,r,p=setup(19)
with g.cond:
    # A distant old tail can consume the whole hard budget. It persists for
    # at least the grace period, then only pressure makes room nearby.
    for i in range(24):
        m=g.make_mob(r,p,False,1,now[0])
        m.update(x=-485+i%6*13,y=915+i//6*12)
        assert distance(p,m)>=SPAWN_RETIRE_DIST
        r['mobs'].append(m)
    before={m['id'] for m in r['mobs']}
    protected=r['mobs'][0]
    protected['ranged_aim']=(p['x'],p['y'],999.)
    for delay in (0,SPAWN_RETIRE_GRACE-.1):
        g.prepare_spawn_wave(r,[p],1,1,now[0]+delay)
        assert not r['spawn_warnings'] and len(r['mobs'])==24
    g.prepare_spawn_wave(r,[p],1,1,now[0]+SPAWN_RETIRE_GRACE+.1)
    assert r['spawn_warnings'] and len(r['mobs'])<24 and protected in r['mobs']
    check_wave(g,r,p)
    g.release_spawn_wave(r,[p],1,r['spawn'])
    assert len({m['id'] for m in r['mobs']}-before)>=1 and len(r['mobs'])<=24
print('PASS: 52-wave motion benchmark (new enemies, replenishing late waves, sectors visited): no kills',without,'with kills',with_kills)

