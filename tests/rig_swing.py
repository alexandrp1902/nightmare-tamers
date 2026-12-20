#!/usr/bin/env python3
"""Contact attacks mark their exact visual target without extra damage."""
import random
import sys
from pathlib import Path

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import DREAMS,Game,MOB_ANIMATION_SWING

clock=[100.]
g=Game(clock=lambda:clock[0],rng=random.Random(33))
with g.cond:
    _,a=g.join({'pauseUi':1})
    _,b=g.join({'pauseUi':1})
p,q=g.players[a['token']],g.players[b['token']]
d=DREAMS[0]
p.update(x=d['x'],y=d['y'],seen=clock[0])
q.update(x=d['x']+5,y=d['y'],seen=clock[0])
g.enter(p,clock[0])
r=g.rooms[p['room']]
r.update(spawn=1e9,med=1e9)
p.update(x=180.,y=245.,mx=0.,my=0.)
q.update(x=218.,y=245.,mx=0.,my=0.)
m=g.make_mob(r,p,False,1,clock[0])
m.update(x=186.,y=245.)
r['mobs']=[m]
def advance(dt):
    with g.cond:
        clock[0]+=dt
        p['seen']=q['seen']=clock[0]
        g.advance()
advance(.04)
one=g.state(p)['room']['mobs'][0]['swing']
two=g.state(q)['room']['mobs'][0]['swing']
assert one==two and one[:2]==[180.,245.] and 0.30<one[2]<=MOB_ANIMATION_SWING
assert p['hp']==93 and q['hp']==100
r['paused_at']=clock[0]
advance(1.2)
assert g.state(p)['room']['mobs'][0]['swing']==one
assert g.state(q)['room']['mobs'][0]['swing']==two
r['paused_total']=1.2
r['paused_at']=None
advance(.4)
assert 'swing' not in g.state(p)['room']['mobs'][0]
assert p['hp']==93 and q['hp']==100
print('PASS contact marks the same motion for both clients, pauses on the room clock and expires without changing damage')
