#!/usr/bin/env python3
"""Boss ceremony checks using authenticated game input and shared snapshots."""
from pathlib import Path
import random
import sys
from tempfile import TemporaryDirectory
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import Game,DREAMS,SPAWN
from inventory import DROP_LIFETIME,MAX_DROPS,_item

def run(path):
    now=[100.]
    g=Game(clock=lambda:now[0],rng=random.Random(9),db_path=path)
    def create(name,reward=1):
        _,profile=g.profile({})
        key=profile['profileKey']
        _,made=g.create_character({'profileKey':key,'name':name,'school':'light'})
        code,s=g.join({'profileKey':key,'characterId':made['character']['id'],'inventoryUi':1,'rewardUi':reward,'expansionUi':int(type(reward) is int and reward==1),'schoolUi':int(type(reward) is int and reward==1)})
        assert code==200
        return s['token']
    def step(token,action=None,**kwargs):
        now[0]+=.09
        p=g.players[token]
        code,s=g.step(dict(token=token,seq=p['seq']+1,room=p['room'],action=action,**kwargs))
        assert code==200
        return s
    def enter(d,*tokens):
        for tok in tokens:
            g.players[tok].update(x=d['x'],y=d['y'],seen=now[0])
        starter=step(tokens[0],'enter')
        rid=starter['room']['id']
        for tok in tokens:
            assert g.players[tok]['room']==rid
        return g.rooms[rid]
    def boss(room,p,pos=(180,272)):
        foe=g.make_mob(room,p,True,5,now[0])
        foe.update(x=pos[0],y=pos[1],hp=1)
        room.update(boss=True,mobs=[foe])
        return foe
    def ready_ray(room,p,x=180,y=245):
        p.update(x=x,y=y,hp=100)
        room['walls']=[]
    with g.cond:
        a,b,legacy=(create('Dawn'),create('Dusk'),create('Legacy',True))
        p,q,old=(g.players[a],g.players[b],g.players[legacy])
        assert not old['reward_ui']
        # An exit is individual even before victory and doesn't destroy the room.
        r=enter(DREAMS[0],a,b)
        assert step(b,'exit')['room'] is None
        assert step(a)['room']['id']==r['id']
        assert step(a,'exit')['room'] is None and r['id'] not in g.rooms

        for d in DREAMS:
            r=enter(d,a,b)
            ready_ray(r,p)
            q.update(x=182,y=245,hp=0)
            # Guard the normal mob exception, then verify gear + XP are atomically
            # visible to both participants after the final server-confirmed hit.
            foe=g.make_mob(r,p,False,1,now[0]); foe.update(x=180,y=271,hp=1)
            r['mobs']=[foe]
            g.damage_mobs(p,r,[foe],lambda _:1,0,now[0])
            assert not g.inventory.ground(r) and len(r['orbs'])==1
            m=boss(r,p)
            r['warnings']=[{'kind':'meteor','x':180,'y':245,'r':20,'at':now[0],'damage':99,'start':now[0]-.5}]
            r['hazards']=[{'x':180,'y':245}]
            xp_before=[(u['level'],u['xp']) for u in (p,q)]
            win=step(a,'cast',spell='ray',x=m['x'],y=m['y'])
            assert win['room']['completed'] is True and win['room']['remaining']==0 and win['message']=='win'
            assert len(win['groundItems'])==1
            reward=win['groundItems'][0]
            assert (reward['x'],reward['y'])==(m['x'],m['y']) and reward['remaining']==DROP_LIFETIME
            mate=step(b)
            assert mate['room']['id']==win['room']['id'] and mate['groundItems'][0]['id']==reward['id']
            assert (win['me']['hp'],mate['me']['hp'])==(100,1)
            assert d['id'] in win['dreamWins']
            assert mate['dreamWins']==[] and g.state(old)['dreamWins']==[]
            assert g.profiles.read(p['owner_hash'],p['character_id'])['dreamWins']==win['dreamWins']
            xp_after=[(u['level'],u['xp']) for u in (p,q)]
            assert all(x!=y for x,y in zip(xp_before,xp_after))
            g.damage_mobs(p,r,[m],lambda _:1,0,now[0])
            g.combat(r,now[0]+3,0)
            assert len(g.inventory.ground(r))==1 and [(u['level'],u['xp']) for u in (p,q)]==xp_after
            assert p['hp']==100 and q['hp']==1 and not r['hazards'] and not r['warnings'] and not r['mobs']
            assert not g.state(old)['groundItems']
            # First person may leave immediately; no further grant or forced exit.
            if d is DREAMS[0]:
                assert step(a,'exit')['room'] is None
                assert step(b)['room']['completed']
                assert step(b,'inventory',op='pickup',item=reward['id'])['inventoryResult']['error'] is None
                assert not g.inventory.ground(r)
                assert step(b,'exit')['room'] is None and r['id'] not in g.rooms
            else:
                assert step(b,'inventory',op='pickup',item=reward['id'])['inventoryResult']['error'] is None
                assert step(a,'inventory',op='pickup',item=reward['id'])['inventoryResult']['error']=='unknown_item'
                own=lambda u: [x['id'] for x in u['item_inventory']['bag']]
                assert own(q).count(reward['id'])==1 and reward['id'] not in own(p)
                assert step(a,'exit')['room'] is None
                assert step(b,'exit')['room'] is None and r['id'] not in g.rooms

        # Full ground still leaves a reserved reward; abandoning it can't
        # leak the unclaimed item into the street, or stop teammates leaving.
        r=enter(next(d for d in DREAMS if d['id']=='mirror-dream'),a,b)
        ready_ray(r,p)
        q['hp']=0
        r['item_ground']=[dict(_item('star-hat'),x=180,y=246,end=now[0]+300) for _ in range(MAX_DROPS)]
        m=boss(r,p,pos=(12500,12500))  # blocked boss centre triggers reachable fallback
        g.damage_mobs(p,r,[m],lambda _:1,0,now[0])
        loot=g.inventory.ground(r)[-1]
        assert len(g.inventory.ground(r))==MAX_DROPS+1 and (loot['x'],loot['y'])==SPAWN
        assert step(a,'exit')['room'] is None and r['id'] in g.rooms
        now[0]+=DROP_LIFETIME+.1
        assert not step(b)['groundItems']
        assert step(b,'exit')['room'] is None and r['id'] not in g.rooms
        assert not step(a)['groundItems']

        r=enter(DREAMS[0],a,legacy)
        ready_ray(r,p)
        m=boss(r,p)
        win=step(a,'cast',spell='ray',x=m['x'],y=m['y'])
        assert win['message']=='win' and win['room'] is None and step(legacy)['room'] is None
        assert r['id'] not in g.rooms and not win['groundItems']
        g.profiles.conn.close()

if __name__=='__main__':
    with TemporaryDirectory() as tmp:
        run(str(Path(tmp)/'test.sqlite'))
    print('PASS: one shared reward per boss across all seven dreams, one-time XP, safe victory room, individual exits, expiry, and legacy victory')

