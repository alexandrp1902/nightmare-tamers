#!/usr/bin/env python3
"""Frost and water controls, obstacle clipping, boss guard and fixed weather."""
import sys
import random
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import Game, DREAMS, BOOK, arena_block, arena_sight
import sustained

clock=100.
g=Game(clock=lambda:clock,rng=random.Random(921))
with g.cond: status,data=g.join({'progression':True})
assert status==200
p=g.players[data['token']]
d=DREAMS[0];p.update(x=d['x'],y=d['y']);g.enter(p,clock);r=g.rooms[p['room']]
block,sight=arena_block(r),arena_sight(r)
for y in range(-400,600,18):
    candidates=[x for x in range(-210,500,18) if sight(x,y,x+170,y) and not any(block(x+j,y,10) for j in range(0,170,7))]
    if candidates: x=candidates[0];break
else: raise AssertionError('No clear test lane')
p.update(x=x,y=y)
def enemy(dx,dy=0,boss=False):
    return {'id':g.next_id(),'x':x+dx,'y':y+dy,'hp':20,'max':20,'slow':0,'boss':boss,'theme':'spider','phase':0}
def cast(k,dx,dy=0,now=100.):
    g.cast_book(p,r,k,BOOK[k],{'x':x+dx,'y':y+dy},now,1.,1.)
def wall(dx):
    r['walls']=[{'id':g.next_id(),'x':x+dx,'y':y,'rect':(x+dx,y-38,8,76),'end':clock+10,'kind':'stoneWall'}]

a,b=enemy(55),enemy(120)
r['mobs']=[a,b];wall(87)
cast('shards',130)
assert a['hp']==18 and x+55<a['x']<x+87-6
assert b['hp']==20 and b['x']==x+120
assert r['fx'][-1]['endX']<x+87 and r['fx'][-1]['range']<132
r['mobs']=[enemy(37),enemy(65)];a,b=r['mobs'];wall(50)
cast('frostline',160)
assert a['hp']==18.8 and a['slow']>clock+2 and b['hp']==20
assert not BOOK['frostline']['requires']

r['walls']=[];a,b=enemy(38),enemy(58,boss=True);r['mobs']=[a,b]
cast('frostRing',0)
assert a['hp']==18.5 and 1.3<a['frozen_until']-clock<1.4
assert .6<b['frozen_until']-clock<.7
first=b['frozen_until']
cast('frostRing',0,now=101.)
assert b['frozen_until']==first and g.mob_snapshot(r,b,100.3)['frozen']>.3
cast('frostRing',0,now=106.)
assert b['frozen_until']>106 and b['frozen_until']<107

a,b=enemy(58),enemy(152);r['mobs']=[a,b]
cast('glacier',62)
assert len(r['snowstorms'])==1 and g.state(p)['room']['magicZones'][0]['x']==x+62
p['x']=x+150
g.snowstorm_tick(r,[p],100.45,sight)
assert a['hp']<20 and a['frozen_until']>101 and b['hp']==20
first=a['frozen_until'];b['x']=x+70
g.snowstorm_tick(r,[p],101.46,sight)
assert a['frozen_until']==first and b['hp']<20 and b['frozen_until']>102
assert r['snowstorms'][0]['x']==x+62
wall(65);c=enemy(75);r['mobs'].append(c)
g.snowstorm_tick(r,[p],102.5,sight)
assert c['hp']==20 and 'frozen_until' not in c
g.snowstorm_tick(r,[p],105.2,sight)
assert not r['snowstorms']
print('PASS frost starter stream, real wave clipping/knockback, boss freeze resistance, stationary snowstorm and barrier')

