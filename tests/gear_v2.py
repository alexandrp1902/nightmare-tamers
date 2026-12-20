#!/usr/bin/env python3
"""v2 equipment on real HTTP sessions, mixed clients, and the effective room clock."""
import json
import math
import random
import sys
import tempfile
import threading
from pathlib import Path
from urllib.request import Request,urlopen

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import Game,DREAMS,DREAM_TIERS,make_http
from inventory import BAG_CAPACITY,STASH_CAPACITY,RETIRED_GEAR,GEAR_V2_CONFIG,V2_ITEMS,V2_POOLS,_item,armor_points,room_reward_kind

ORIGIN='https://example.test'
BOSS_DREAM=DREAMS[0]

class Roll:
    def __init__(self,f): self.f=f
    def random(self): return self.f
    def randrange(self,n): return 0
    def choice(self,values): return values[0]

def run(path):
    clock=[100.]
    g=Game(clock=lambda:clock[0],rng=random.Random(45),db_path=path)
    http=make_http('127.0.0.1',0,ORIGIN,g)
    threading.Thread(target=http.serve_forever,daemon=True).start()

    def api(endpoint,**data):
        req=Request(f'http://127.0.0.1:{http.server_port}/api/{endpoint}',json.dumps(data).encode(),
                    {'Origin':ORIGIN,'Content-Type':'application/json'})
        with urlopen(req,timeout=4) as r:
            return json.load(r)

    def join(key,cid,v2):
        return api('join',profileKey=key,characterId=cid,inventoryUi=1,lootUi=1,
                   gearFxUi=1,gearV2Ui=int(v2),rewardUi=1,bossUi=1,pauseUi=1,schoolUi=1,expansionUi=1)['token']

    def hero(name,v2=True):
        key=api('profile')['profileKey']
        cid=api('character',profileKey=key,school='light',name=name)['character']['id']
        return key,cid,join(key,cid,v2)

    def step(t,action='poll',**data):
        with g.cond:
            clock[0]+=.085
            p=g.players[t]
            seq=p['seq']+1
            room=p['room']
        return api('step',token=t,seq=seq,room=room,action=action,**data)

    def tick(delta=.04):
        with g.cond:
            clock[0]+=delta
            for p in g.players.values():
                p['seen']=clock[0]
            g.advance()

    def equip(t,kind):
        p=g.players[t]
        obj=_item(kind)
        with g.cond:
            s=p['item_inventory']
            assert g.inventory.save(p,dict(bag=s['bag']+[obj],stash=s['stash'],equipped=s['equipped']))
        state=step(t,'inventory',op='equip',item=obj['id'])
        assert state['inventoryResult']['error'] is None
        return obj

    def remove(t,obj):
        state=step(t,'inventory',op='unequip',item=obj['id'])
        assert state['inventoryResult']['error'] is None

    def enter(*tokens):
        for i,t in enumerate(tokens):
            g.players[t].update(x=BOSS_DREAM['x']+i*7,y=BOSS_DREAM['y'],seen=clock[0])
        rid=step(tokens[0],'enter')['room']['id']
        assert all(g.players[t]['room']==rid for t in tokens)
        r=g.rooms[rid]
        r.update(spawn=1e9,med=1e9)
        return r

    def world_positions(p,b,c,d):
        p.update(x=180,y=245)
        b.update(x=147,y=245)
        c.update(x=152,y=251)
        d.update(x=180,y=277)

    def close(x,y):
        assert math.isclose(x,y,abs_tol=1e-7),(x,y)

    try:
        assert len(V2_ITEMS)==42 and set(V2_POOLS)=={d['id'] for d in DREAMS}
        for dream in DREAMS:
            tier=DREAM_TIERS[dream['id']]
            room={'dream':dream,'loot_tier':tier,'gear_v2_ui':True}
            rolls=[room_reward_kind(room,Roll(i/100)) for i in range(100)]
            assert sum(k in V2_ITEMS for k in rolls)==round(GEAR_V2_CONFIG['dropShare']*100)
            assert all(V2_ITEMS[x]['element'] in GEAR_V2_CONFIG['pools'][dream['id']]
                       for x in rolls if x in V2_ITEMS)
            assert {x for x in rolls if x not in V2_ITEMS}=={f't{tier}-hand'}
            assert room_reward_kind(dict(room,gear_v2_ui=False),Roll(0))==f't{tier}-hand'

        akey,acid,a=hero('Aura receiver')
        _,_,b=hero('First aura')
        _,_,c=hero('Second aura')
        _,_,d=hero('Other player')
        _,_,old=hero('No new gear flag',False)
        p,q,s,v,l=(g.players[t] for t in (a,b,c,d,old))
        axe=equip(a,'g2-axe-fire')
        cloak_q=equip(b,'g2-cloak-dark')
        cloak_s=equip(c,'g2-cloak-dark')
        close(armor_points(q),V2_ITEMS[cloak_q['kind']]['armor'])
        oldpeer=next(x for x in step(old)['players'] if x['id']==p['id'])
        assert oldpeer['equipment']['hand'] is None

        r=enter(a,b,c,d)
        assert r['gear_v2_ui'] and l['room'] is None
        world_positions(p,q,s,v)
        assert step(a)['me']['auraBoost']==.1
        assert step(b)['me']['auraBoost']==.1 # From the OTHER dark cloak.
        assert not step(old)['room']
        foe=g.make_mob(r,p,False,1,clock[0]);foe.update(x=242,y=245,hp=10,s=0)
        r['mobs']=[foe]
        step(a,'cast',spell='ray',x=242,y=245)
        close(foe['hp'],8.9)
        remove(c,cloak_s)
        assert step(b)['me']['auraBoost']==0 # Cannot benefit from own cloak.
        assert step(a)['me']['auraBoost']==.1
        r['walls']=[dict(id=29,x=163,y=245,rect=(159,225,8,45),end=1e9)]
        assert step(a)['me']['auraBoost']==0
        p['cd'].clear()
        step(a,'cast',spell='ray',x=242,y=245)
        close(foe['hp'],7.9)
        r['walls']=[]
        assert step(a)['me']['auraBoost']==.1
        step(b,'exit')
        assert step(a)['me']['auraBoost']==0
        step(a,'exit');step(c,'exit');step(d,'exit')

        body_q=equip(b,'g2-body-light')
        body_s=equip(c,'g2-body-light')
        r=enter(a,b,c,d)
        world_positions(p,q,s,v)
        p['hp']=60;q['hp']=93;s['hp']=49;v['hp']=0
        r['walls']=[dict(id=33,x=165,y=245,rect=(161,225,8,60),end=1e9)]
        tick()
        assert (p['hp'],q['hp'],s['hp'],v['hp'])==(60,97,53,0)
        r['walls']=[]
        tick()
        got=step(a)
        assert got['me']['hp']==64 and v['hp']==0
        bubble=[e for e in got['room']['effects'] if e.get('effect')=='heal'][-1]
        assert bubble['targets']==[p['id']] and bubble['healed']==4
        assert v['id'] not in bubble['healedIds']
        paused=step(b,'pause')
        assert paused['room']['paused']
        tick(10)
        assert step(a)['me']['hp']==64
        step(b,'resume')
        tick(2)
        assert step(a)['me']['hp']==64
        tick(3)
        assert step(a)['me']['hp']==64,'slot cooldown still applies after the shared lock'
        tick(1)
        assert step(a)['me']['hp']==68
        remove(b,body_q);remove(c,body_s)
        selfhat=equip(b,'g2-hat-light')
        p.update(x=180,y=245,hp=63)
        q.update(x=180,y=245,hp=57)
        tick(5)
        assert p['hp']==63 and q['hp']==59,'self-only recovery must not heal overlapping allies'
        remove(b,selfhat)
        q.update(x=120,y=245)
        s.update(x=124,y=248)

        ice=equip(a,'g2-hat-ice')
        one=g.make_mob(r,p,False,1,clock[0]);one.update(x=228,y=245,hp=9,s=0)
        two=g.make_mob(r,p,False,1,clock[0]);two.update(x=239,y=245,hp=9,s=0)
        r['mobs']=[one,two]
        tick(2)
        close(one['hp'],9-V2_ITEMS[ice['kind']]['passive']['damage']*1.1)
        assert one['slow']>g.room_now(r,clock[0]) and two['hp']==9
        r['mobs']=[two]
        remove(a,ice)
        remove(b,cloak_q)
        two.update(x=206,y=245,hp=9)
        tick(2)
        close(two['hp'],9-V2_ITEMS[axe['kind']]['damage'])
        atk=step(a)['room']['effects'][-1]
        assert atk['gear']==axe['kind'] and atk['style']=='axe' and atk['element']=='fire'

        boss=g.make_mob(r,p,True,5,clock[0])
        boss.update(x=180,y=273,hp=1,s=0)
        r.update(boss=True,mobs=[boss])
        p['cd'].clear()
        rng=g.rng
        g.rng=Roll(0.)
        try:
            victory=step(a,'cast',spell='ray',x=boss['x'],y=boss['y'])
        finally:
            g.rng=rng
        assert victory['room']['completed'] and len(victory['groundItems'])==1
        paid=victory['groundItems'][0]
        assert V2_ITEMS[paid['kind']]['element']=='steel'
        assert step(b)['groundItems'][0]['id']==paid['id']

        step(a,'exit');step(b,'exit');step(c,'exit');step(d,'exit')
        r=enter(a,b,old)
        assert not r['gear_v2_ui']
        world_positions(p,q,l,v)
        p['hp']=49
        darkRoomBody=equip(b,'g2-body-light')
        step(a) # Still outside any old-client view of new effects.
        tick(3)
        assert p['hp']==49 and not any(z.get('effect')=='heal' for z in r['fx'])
        step(a,'exit');step(b,'exit');step(old,'exit')
        p.update(x=180,y=245)
        l.update(x=180,y=246)
        assert step(a,'inventory',op='drop',item=axe['id'])['inventoryResult']['error'] is None
        assert not step(old)['groundItems']
        assert step(old,'inventory',op='pickup',item=axe['id'])['inventoryResult']['error']=='unknown_item'
        assert step(a,'inventory',op='pickup',item=axe['id'])['inventoryResult']['error'] is None
        assert step(a,'inventory',op='equip',item=axe['id'])['inventoryResult']['error'] is None
        step(a,'disconnect')
        downgraded=join(akey,acid,False)
        assert step(downgraded)['me']['equipment']['hand'] is None
        assert step(downgraded,'inventory',op='unequip',item=axe['id'])['inventoryResult']['error']=='unknown_item'
        step(downgraded,'disconnect')
        restored=join(akey,acid,True)
        assert step(restored)['me']['equipment']['hand']==axe['kind']

        # An existing character may have retired gear in every location.
        p=g.players[restored]
        p.update(x=180,y=245)
        equipped=_item('g2-legs-dark')
        bags=[_item('trail-pants') for _ in range(BAG_CAPACITY)]
        stashed=[_item('t7-legs') for _ in range(STASH_CAPACITY)]
        ground=_item('t6-legs')
        extra=_item('star-hat')
        inv=dict(bag=bags+[extra],stash=stashed,equipped=dict(p['item_inventory']['equipped'],legs=equipped))
        assert g.inventory.save(p,inv)
        with g.cond:
            g.inventory.ground_city.append(dict(ground,x=180,y=245,end=clock[0]+30))
        snapshot=step(restored)
        assert set(snapshot['me']['equipment'])=={'hand','cloak','hat','body'}
        assert 'legs' not in snapshot['inventory']['equipped']
        assert snapshot['inventory']['stash']==[] and snapshot['inventory']['bag']==[extra]
        assert not snapshot['groundItems'] and armor_points(p)==0
        for op,item in ('equip',bags[0]),('stash',bags[0]),('unstash',stashed[0]),('unequip',equipped),('drop',equipped),('pickup',ground):
            assert step(restored,'inventory',op=op,item=item['id'])['inventoryResult']['error']=='unknown_item'
        assert step(restored,'inventory',op='stash',item=extra['id'])['inventoryResult']['error'] is None
        assert step(restored,'inventory',op='unstash',item=extra['id'])['inventoryResult']['error'] is None
        step(restored,'disconnect')
        final=join(akey,acid,True)
        assert g.players[final]['item_inventory']==inv
        assert len(RETIRED_GEAR)==14
        assert set(RETIRED_GEAR).isdisjoint(V2_ITEMS)
    finally:
        http.shutdown()
        http.server_close()
        g.profiles.conn.close()

if __name__=='__main__':
    with tempfile.TemporaryDirectory(prefix='night-gear-v2-test-') as tmp:
        run(str(Path(tmp)/'gear-v2.sqlite3'))
    print('PASS: themed 42-item rewards, v2 weapon and armor, bounded allied healing, staff/cover and pause, dark nonstacking boost, older-client isolation')
