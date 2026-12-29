#!/usr/bin/env python3
"""Exercise boss phase, spell authority, idle and CORS-independent world logic."""
import random
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import Game,DREAMS,LEASE,DURATION,SPAWN_WARNING_TIME,blocked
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
    stamp[0]=r['spawn']-SPAWN_WARNING_TIME+.001
    g.advance()
    assert r['spawn_warnings'] and not r['mobs']
    stamp[0]=r['spawn']+.001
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


# Use real join/enter and snapshots, with test time advanced to the boss.
for group,early,cap,boss_hp in [(1,2,24,24),(2,3,30,31.2),(5,7,48,52.8),(9,11,72,81.6),(10,12,78,88.8),(11,12,78,88.8),(40,12,78,88.8)]:
    now=[100.]
    game=Game(clock=lambda:now[0],rng=random.Random(19))
    with game.cond:
        peers=[]
        for _ in range(group):
            code,guest=game.join({})
            assert code==200
            token=guest['token']; player=game.players[token]
            player.update(x=DREAMS[0]['x'],y=DREAMS[0]['y'])
            peers.append((token,player))
        leader=peers[0][1]
        game.enter(leader,now[0])
        room=game.rooms[leader['room']]
        assert len(game.members(room))==group
        now[0]=room['spawn']-SPAWN_WARNING_TIME+.001
        game.combat(room,now[0],0)
        warned=len(room['spawn_warnings'])
        assert 1<=warned<=early,(group,'fair first-wave placement',warned)
        now[0]=room['spawn']+.001
        game.combat(room,now[0],0)
        assert len(room['mobs'])==warned,(group,'first spawn')
        assert all(m['hp']==2 for m in room['mobs'])
        # Seed the live mob list one under the limit and let the next
        # spawn respect that limit. The extra members still enter and fight.
        room['mobs']=[game.make_mob(room,leader,False,1,now[0]) for _ in range(cap-1)]
        for idx,m in enumerate(room['mobs']):
            m.update(x=-495+(idx%18)*26,y=965+(idx//18)*26,s=0)
        now[0]=room['spawn']-SPAWN_WARNING_TIME+.001
        for _,player in peers:
            player['seen']=now[0]
        game.combat(room,now[0],0)
        assert len(room['spawn_warnings'])==1
        now[0]=room['spawn']+.001
        game.combat(room,now[0],0)
        assert len(room['mobs'])==cap,(group,'concurrent cap')
        now[0]=room['start']+DURATION
        for _,player in peers:
            player['seen']=now[0]
        game.advance()
        boss=game.state(leader)['room']['mobs'][0]
        assert boss['boss'] and boss['hp']==boss['max']==boss_hp,(group,boss['hp'])
        if group>1:
            game.disconnect(*peers[-1])
            game.combat(room,now[0]+.1,0)
            assert game.state(leader)['room']['mobs'][0]['max']==boss_hp
print('PASS: scaling for 1, 2, 5, 9, 10, 11, and 40 players; boss HP locked when spawned')
