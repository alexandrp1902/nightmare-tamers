#!/usr/bin/env python3
"""Exercise boss phase, spell authority, idle and CORS-independent world logic."""
import random
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import Game,DREAMS,LEASE,DURATION,blocked
stamp=[100.]
g=Game(clock=lambda:stamp[0],rng=random.Random(17))
with g.cond:
    _,a=g.join({'school':'light','slots':['shadow','ray','shield','earth','wave']})
    _,b=g.join({})
    assert a['slots']==['ray','shield','earth']
    p=g.players[a['token']]
    q=g.players[b['token']]
    assert g.step({'token':a['token'],'seq':1})[0]==429
    for d in DREAMS:
        assert not blocked(d['x'],d['y'])
    p.update(x=DREAMS[0]['x'],y=DREAMS[0]['y'])
    q.update(x=p['x']+12,y=p['y'])
    g.enter(p,stamp[0]);r=g.rooms[p['room']]
    assert q['room']==r['id']
    stamp[0]+=3
    g.advance()
    assert len(r['mobs'])>0
    stamp[0]=r['start']+DURATION
    p['seen']=q['seen']=stamp[0]
    g.advance()
    assert r['boss'] and len(r['mobs'])==1
    boss=r['mobs'][0]
    # Open crossroads makes a direct spell sample deterministic.
    boss.update(x=180,y=275,hp=1)
    p.update(x=180,y=245)
    g.cast(p,r,{'spell':'shadow','x':180,'y':275},stamp[0]);assert boss['hp']==1
    g.cast(p,r,{'spell':'ray','x':180,'y':275},stamp[0])
    assert p['room'] is None and q['room'] is None and q['message']=='win'
    stamp[0]+=LEASE+.1
    g.advance()
    assert not g.players and not g.rooms
print('PASS: server waves, shared timed boss, permitted spell hit, group win, lease expiry')
