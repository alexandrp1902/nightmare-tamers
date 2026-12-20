#!/usr/bin/env python3
"""Mixed-client expansion unlock, room isolation and persistent alien rewards."""
import json
import random
import sys
import tempfile
import threading
from pathlib import Path
from urllib.request import Request,urlopen

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import DREAMS,DREAM_TIERS,Game,make_http
from inventory import ALIEN_GEAR,EFFECTIVE_TIERS,armor_points

ORIGIN='https://example.test'

def run(path):
    clock=[100.]
    g=Game(clock=lambda:clock[0],rng=random.Random(81),db_path=path)
    http=make_http('127.0.0.1',0,ORIGIN,g)
    threading.Thread(target=http.serve_forever,daemon=True).start()
    def api(endpoint,**data):
        req=Request(f'http://127.0.0.1:{http.server_port}/api/{endpoint}',json.dumps(data).encode(),
            {'Origin':ORIGIN,'Content-Type':'application/json'})
        with urlopen(req,timeout=4) as r:
            return json.load(r)
    def login(key,cid,new):
        return api('join',profileKey=key,characterId=cid,inventoryUi=1,rewardUi=1,lootUi=1,
                   gearFxUi=1,bossUi=1,expansionUi=int(new))['token']
    def hero(name,new):
        key=api('profile')['profileKey']
        cid=api('character',profileKey=key,school='light',name=name)['character']['id']
        return key,cid,login(key,cid,new)
    def step(t,action='poll',**data):
        with g.cond:
            clock[0]+=.09
            p=g.players[t]
            seq=p['seq']+1
            room=p['room']
        return api('step',token=t,seq=seq,room=room,action=action,**data)
    def place(d,*tokens):
        with g.cond:
            for i,t in enumerate(tokens):
                g.players[t].update(x=d['x']+i*8,y=d['y'],seen=clock[0])
    def room(d,*tokens):
        place(d,*tokens)
        rid=step(tokens[0],'enter')['room']['id']
        assert all(g.players[t]['room']==rid for t in tokens)
        return g.rooms[rid]
    def gain(r,t):
        p=g.players[t]
        with g.cond:
            p.update(x=180,y=245,hp=100)
            m=g.make_mob(r,p,True,5,g.room_now(r,clock[0]))
            m.update(x=180,y=273,hp=1)
            r.update(boss=True,mobs=[m])
        win=step(t,'cast',spell='ray',x=m['x'],y=m['y'])
        assert win['room']['completed'] and len(win['groundItems'])==1
        return win['groundItems'][0]
    try:
        assert [d['id'] for d in DREAMS]==['spider-dream','bat-dream','snake-dream','bone-dream','alien-dream','mirror-dream','school-dream']
        assert [DREAM_TIERS[d['id']] for d in DREAMS]==[1,2,3,4,6,5,7]
        assert EFFECTIVE_TIERS[4]<EFFECTIVE_TIERS[6]<EFFECTIVE_TIERS[5]
        assert ALIEN_GEAR=={f't6-{s}' for s in ('hand','hat','body','cloak','legs')}
        akey,acid,a=hero('New client',True)
        _,_,b=hero('Another new client',True)
        _,_,old=hero('Older loot client',False)
        p,q,o=(g.players[t] for t in (a,b,old))
        bat,alien,mirror=DREAMS[1],DREAMS[4],DREAMS[5]

        batroom=room(bat,a,b)
        pool={g.make_mob(batroom,p,False,3,clock[0])['theme'] for _ in range(100)}
        assert pool=={'bat','hand'} and g.make_mob(batroom,p,True,5,clock[0])['theme']=='vampire'
        step(a,'exit');step(b,'exit')
        legacy_bat=room(bat,a,b,old)
        assert {g.make_mob(legacy_bat,p,False,3,clock[0])['theme'] for _ in range(100)}=={'bat','vampire'}
        assert g.make_mob(legacy_bat,p,True,5,clock[0])['theme']=='vampire'
        step(a,'exit');step(b,'exit');step(old,'exit')

        place(alien,old,a,b)
        denied=step(old,'enter')
        assert denied['room'] is None and denied['message']=='outside'
        rid=step(a,'enter')['room']['id']
        assert q['room']==rid and o['room'] is None and not step(old)['room']
        r=g.rooms[rid]
        assert r['loot_tier']==6 and r['expansion_ui']
        assert all(g.make_mob(r,p,False,5,clock[0])['theme']=='alien' for _ in range(20))
        boss=g.make_mob(r,p,True,5,clock[0])
        boss.update(x=180,y=245)
        p.update(x=235,y=245)
        assert boss['theme']=='alien' and boss['variant']=='alien'
        g.add_warnings(r,boss,p,clock[0])
        assert {z['kind'] for z in r['warnings']}=={'strip'}
        r['warnings'].clear()
        g.add_warnings(r,boss,p,clock[0])
        assert {z['kind'] for z in r['warnings']}=={'alien'}
        prize=gain(r,a)
        assert prize['kind'] in ALIEN_GEAR
        assert step(a,'inventory',op='pickup',item=prize['id'])['inventoryResult']['error'] is None

        # As the modern holder drops it in town, the old user cannot see or
        # pick up this item even knowing its exact ID.
        step(a,'exit');step(b,'exit')
        p.update(x=180,y=245)
        o.update(x=181,y=245)
        assert step(a,'inventory',op='drop',item=prize['id'])['inventoryResult']['error'] is None
        assert step(old)['groundItems']==[]
        assert step(old,'inventory',op='pickup',item=prize['id'])['inventoryResult']['error']=='unknown_item'
        assert step(a,'inventory',op='pickup',item=prize['id'])['inventoryResult']['error'] is None
        assert step(a,'inventory',op='equip',item=prize['id'])['inventoryResult']['error'] is None
        oldpeer=next(x for x in step(old)['players'] if x['id']==p['id'])
        assert prize['kind'] not in oldpeer['equipment'].values()

        mx=room(mirror,a,b,old)
        assert mx['loot_tier']==5 and gain(mx,a)['kind'].startswith('t5-')
        with g.cond:
            mx['fx']=[dict(id=111002,spell='gear-strike',gear=prize['kind'],at=clock[0]-mx['start']),
                      dict(id=111003,spell='gear-strike',gear='t5-hand',at=clock[0]-mx['start'])]
        assert [f['id'] for f in step(old)['room']['effects']]==[111003]
        assert [f['id'] for f in step(b)['room']['effects']]==[111002,111003]
        step(a,'exit');step(b,'exit');step(old,'exit');step(a,'disconnect')

        downgrade=login(akey,acid,False)
        oldme=step(downgrade)
        assert prize['kind'] not in oldme['me']['equipment'].values()
        assert all(x['kind'] not in ALIEN_GEAR for x in oldme['inventory']['bag'])
        assert armor_points(g.players[downgrade])==0
        assert step(downgrade,'inventory',op='unequip',item=prize['id'])['inventoryResult']['error']=='unknown_item'
        step(downgrade,'disconnect')
        restored=login(akey,acid,True)
        assert prize['kind'] in step(restored)['me']['equipment'].values()
        slot=prize['kind'].split('-')[1]
        expected=0 if slot=='hand' else (13.5 if slot=='body' else 4.5)
        assert armor_points(g.players[restored])==expected
    finally:
        http.shutdown()
        http.server_close()
        g.profiles.conn.close()

if __name__=='__main__':
    with tempfile.TemporaryDirectory(prefix='night-expansion-test-') as tmp:
        run(str(Path(tmp)/'expansion.sqlite3'))
    print('PASS: modern glove monsters, unchanged Dracula, protected alien portal, dedicated loot, legacy suppression, restored items and strongest final mirror')
