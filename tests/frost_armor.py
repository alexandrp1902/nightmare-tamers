#!/usr/bin/env python3
"""Frost armor applies real timed immunity to nearby living heroes only."""
from pathlib import Path
import sys
import random
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import Game,DREAMS,BOOK

def run():
    now=[100.]
    g=Game(clock=lambda: now[0],rng=random.Random(9),db_path=':memory:')
    def join(name):
        _,profile=g.profile({})
        key=profile['profileKey']
        _,hero=g.create_character({'name':name,'profileKey':key,'school':'light'})
        status,s=g.join({'profileKey':key,'characterId':hero['character']['id'],'rewardUi':1,'pauseUi':1})
        assert status==200
        return s['token']
    def step(token,action=None,**args):
        now[0]+=.09
        p=g.players[token]
        code,s=g.step(dict(token=token,seq=p['seq']+1,room=p['room'],action=action,**args))
        assert code==200
        return s
    def advance(dt):
        now[0]+=dt
        for p in g.players.values():
            p['seen']=now[0]-.09
    with g.cond:
        tokens=[join(name) for name in ('Caster','Nearby','Farther','Fallen','Beyond wall','Town')]
        a,b,far,dead,wall,town=[g.players[tok] for tok in tokens]
        d=DREAMS[0]
        for p in (a,b,far,dead,wall):
            p.update(x=d['x'],y=d['y'])
        room=step(tokens[0],'enter')['room']['id']
        r=g.rooms[room]
        assert all(p['room']==room for p in (a,b,far,dead,wall)) and town['room'] is None
        a.update(x=180,y=245,hp=73,deck=['frostArmor'],ranks={'frostArmor':{'power':3,'haste':0}})
        b.update(x=184,y=260,hp=69,deck=['frostArmor'],ranks={'frostArmor':{'power':1,'haste':0}})
        far.update(x=180,y=400,deck=['frostArmor'],ranks={'frostArmor':{'power':1,'haste':0}})
        dead.update(x=180,y=242,hp=0)
        wall.update(x=214,y=245,hp=60)
        town.update(x=184,y=250,hp=79)
        r['walls']=[dict(id=123,x=198,y=240,rect=(195,219,8,63),end=now[0]+8)]
        r['paused_at']=now[0]
        assert 'frostArmor' not in step(tokens[0],'cast',spell='frostArmor')['cooldowns']
        r['paused_at']=None
        applied=step(tokens[0],'cast',spell='frostArmor')
        armor=BOOK['frostArmor']
        assert abs(applied['shield']-armor['duration'])<1e-8
        assert abs(applied['cooldowns']['frostArmor']-armor['cd'])<1e-8
        assert abs(applied['me']['frostArmor']-armor['duration'])<1e-8
        protected=[q['id'] for q in applied['players'] if q['frostArmor']>0]
        assert protected==[b['id']], protected
        assert (a['hp'],b['hp'],wall['hp'],dead['hp'],town['hp'])==(73,69,60,0,79)
        assert wall['shield']==dead['shield']==town['shield']==far['shield']==0
        until=b['shield']
        assert 'frostArmor' not in step(tokens[1],'cast',spell='frostArmor')['cooldowns']
        assert b['shield']==until
        # A live enemy in melee range actually cannot hurt a protected hero.
        advance(.25)
        m=g.make_mob(r,a,False,1,now[0])
        m.update(x=a['x']-8,y=a['y'],emerge_until=0)
        r['mobs']=[m]
        g.combat(r,now[0],0)
        assert a['hp']==73
        advance(2)
        assert g.state(a)['me']['frostArmor']==0
        g.combat(r,now[0],0)
        assert a['hp']<73, a['hp']
        assert 'frostArmor' not in step(tokens[1],'cast',spell='frostArmor')['cooldowns']
        advance(4)
        later=step(tokens[1],'cast',spell='frostArmor')
        assert later['shield']>1.7 and 'frostArmor' in later['cooldowns']
        assert step(tokens[1],'exit')['me']['frostArmor']==0

run()
print('PASS: team frost armor, live-only radius/LOS/room gating, pause, real immunity expiration, no chain refresh, cooldown and exit cleanup')

