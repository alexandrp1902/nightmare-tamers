#!/usr/bin/env python3
"""Walls, arcs, plants and cooperative healing with an authoritative room."""
import random
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import Game, DREAMS, arena_block
from sustained import projectile_walls

now=[100.]
g=Game(clock=lambda:now[0],rng=random.Random(23))
def hero():
    _,s=g.join({'school':'light','progression':True,'rewardUi':1,'pauseUi':1})
    tok=s['token'];p=g.players[tok];p['points']=20;return tok,p
def step(tok,action='poll',**args):
    now[0]+=.09
    p=g.players[tok]
    code,s=g.step(dict(token=tok,seq=p['seq']+1,room=p['room'],action=action,**args))
    assert code==200
    return s
def tick(sec):
    end=now[0]+sec
    while now[0]<end-.001:
        now[0]=min(end,now[0]+.05)
        for p in g.players.values():
            p.update(seen=now[0],inv=1e9)
        g.advance()

with g.cond:
    a,p=hero();b,q=hero();c,dead=hero();out,unrelated=hero()
    for k in ('earth','thorn','stoneWall','thornWall','fire','ember','bloomField','lifeTree'):
        assert step(a,'upgrade',spell=k,upgrade='power')['ranks'][k]['power']==1
    step(a,'loadout',slots=['ray','ember','stoneWall','thornWall'])
    d=DREAMS[0]
    for peer in (p,q,dead):
        peer.update(x=d['x'],y=d['y'],seen=now[0])
    unrelated.update(x=175,y=245,hp=31)
    rid=step(a,'enter')['room']['id']
    r=g.rooms[rid];r.update(spawn=1e9,med=1e9)
    p.update(x=175,y=245,inv=1e9)
    q.update(x=233,y=248,hp=54,inv=1e9)
    dead.update(x=222,y=251,hp=0)
    def mob(x,y,hp=20):
        m=g.make_mob(r,p,False,1,g.room_now(r,now[0]))
        m.update(x=x,y=y,hp=hp,max=20,s=0,ranged=False,emerge_until=0)
        return m
    target=mob(248,245);r['mobs']=[target]
    step(a,'cast',spell='stoneWall',x=210,y=245)
    assert len(projectile_walls(r))==1 and arena_block(r)(210,245,4,r['walls'])
    step(a,'cast',spell='ray',x=245,y=245)
    assert target['hp']==20
    step(a,'cast',spell='ember',x=249,y=245)
    assert target['hp']<20
    assert g.boss_line(r,175,245,0)<36
    r['shots']=[dict(x=181,y=245,vx=168,vy=0,ticks=1.48,theme='spider',damage=5)]
    g.ranged_shots(r,[],now[0],.3,arena_block(r));assert not r['shots']
    r['walls']=[];p['cd']={}
    before=target['hp']
    step(a,'cast',spell='thornWall',x=210,y=245)
    assert not projectile_walls(r) and arena_block(r)(210,245,4,r['walls'])
    step(a,'cast',spell='ray',x=245,y=245)
    assert target['hp']<before
    assert g.boss_line(r,175,245,0)>36
    r['shots']=[dict(x=181,y=245,vx=168,vy=0,ticks=1.48,theme='spider',damage=5)]
    g.ranged_shots(r,[],now[0],.23,arena_block(r));assert r['shots'] and r['shots'][0]['x']>216
    r['shots']=[]
    target.update(x=224,y=245)
    before=target['hp'];tick(.12);assert abs(target['hp']-(before-1.15))<1e-8
    tick(.3);assert abs(target['hp']-(before-1.15))<1e-8
    tick(.8);assert abs(target['hp']-(before-2.30))<1e-8
    r['walls']=[];p['cd']={}
    step(a,'loadout',slots=['bloomField','lifeTree','stoneWall',None])
    target.update(x=248,y=245,hp=5)
    step(a,'cast',spell='stoneWall',x=210,y=245)
    p['hp']=40;q['hp']=50
    s=step(a,'cast',spell='bloomField',x=239,y=245)
    assert s['room']['magicZones'][0]['kind']=='bloomField'
    tick(.55)
    assert p['hp']==40 and q['hp']==52.5 and dead['hp']==0 and target['hp']==5 and unrelated['hp']==31
    p.update(x=230,y=236)
    tick(1.05);assert p['hp']==42.5 and q['hp']==55
    r['magic']=[]
    assert step(a,'cast',spell='lifeTree',x=239,y=245)['room']['magicZones'][0]['kind']=='lifeTree'
    tick(.55)
    assert p['hp']==47 and q['hp']==59.5 and dead['hp']==0 and target['hp']==5 and unrelated['hp']==31
print('PASS: stone blocks direct player/boss/mob fire but not arcs/ground; thorns stop movement, not shots; tick damage and two living-team-only heals')

