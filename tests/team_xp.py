#!/usr/bin/env python3
"""Team orbs use a single conserved award, including downed teammates."""
from pathlib import Path
from tempfile import TemporaryDirectory
import math
import sqlite3
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import Game, DREAMS
with TemporaryDirectory() as tmp:
    now=[100.]
    g=Game(clock=lambda:now[0],db_path=str(Path(tmp)/'profiles.sqlite3'))
    def hero(i):
        _,data=g.profile({})
        key=data['profileKey']
        _,result=g.create_character(dict(profileKey=key,name=f'Player {i}',school='light'))
        char=result['character']['id']
        status,s=g.join(dict(profileKey=key,characterId=char,reconnectUi=1))
        assert status==200
        return s['token'],key,char
    with g.cond:
        data=[hero(i) for i in range(11)]
        party=[g.players[token] for token,_,_ in data[:10]]
        outside=g.players[data[10][0]]
        d=DREAMS[0]
        for p in party:
            p.update(x=d['x'],y=d['y'])
        g.enter(party[0],now[0])
        room=g.rooms[party[0]['room']]
        assert len(g.members(room))==10
        room['spawn']=math.inf
        room['med']=math.inf
        # A dead member receives the same share without its HP changing.
        party[9]['hp']=0
        # A teammate in a different fight is excluded.
        outside.update(x=d['x'],y=d['y'])
        g.enter(outside,now[0])
        assert outside['room']!=room['id']
        def orb():
            p=party[0]
            room['orbs'].append(dict(id=g.next_id(),x=p['x'],y=p['y'],end=now[0]+5))
        orb()
        write=g.profiles.xp_batch
        def fail(_):
            raise sqlite3.OperationalError('test')
        g.profiles.xp_batch=fail
        g.combat(room,now[0],0)
        assert len(room['orbs'])==1 and all(p['xp']==0 for p in party)
        g.profiles.xp_batch=write
        g.combat(room,now[0],0)
        assert len(room['orbs'])==0 and all(abs(p['xp']-.1)<1e-10 for p in party)
        assert abs(sum(p['xp'] for p in party)-1)<1e-10 and outside['xp']==0
        assert party[9]['hp']==0
        for i in range(39):orb()
        g.combat(room,now[0],0)
        assert all((p['xp'],p['level'],p['points'])==(0,2,1) for p in party)
        assert outside['level']==1 and party[9]['hp']==0
        orb();g.combat(room,now[0],0)
        for token,key,cid in data[:10]:
            _,profile=g.profile({'profileKey':key})
            char=next(c for c in profile['characters'] if c['id']==cid)
            assert abs(char['xp']-.1)<1e-10 and char['level']==2 and char['skillPoints']==1
    g.profiles.conn.close()
print('PASS: ten-way conserved orb XP, other rooms excluded, dead teammate XP does not revive, atomic persistence and level threshold')

