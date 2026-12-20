#!/usr/bin/env python3
"""Validate exclusive loot distribution, equip protocol and combat effects."""
from collections import Counter
from pathlib import Path
import random
import sys
from tempfile import TemporaryDirectory
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import Game,DREAMS,DREAM_TIERS
from inventory import (CATALOG, EFFECTIVE_TIERS, HAND_DAMAGE, LEGACY_CATALOG, POOL_WEIGHTS,
                       TIER_GEAR, _item, armor_points, boss_item_kind, hurt_player)

class Roll:
    def __init__(self,n):
        self.n=n
    def randrange(self,end):
        assert end==sum(w for _,w in POOL_WEIGHTS)
        return self.n
    @staticmethod
    def choice(items):
        return items[0]

seen=set()
for tier in EFFECTIVE_TIERS:
    counts=Counter(boss_item_kind(tier,Roll(n)) for n in range(sum(w for _,w in POOL_WEIGHTS)))
    assert counts=={f't{tier}-{slot}':w for slot,w in POOL_WEIGHTS}
    assert all(CATALOG[k]==k.split('-')[1] for k in counts) and seen.isdisjoint(counts)
    seen.update(counts)
assert seen==set(TIER_GEAR) and not seen.intersection(LEGACY_CATALOG)
assert boss_item_kind(0,Roll(0)) in LEGACY_CATALOG

def run(path):
    clock=[100.]
    rng=random.Random(81)
    g=Game(clock=lambda:clock[0],rng=rng,db_path=path)
    def hero(name,loot=1,key=None,cid=None,expansion=1):
        if key is None:
            key=g.profile({})[1]['profileKey']
            cid=g.create_character(dict(profileKey=key,name=name,school='light'))[1]['character']['id']
        code,s=g.join(dict(profileKey=key,characterId=cid,inventoryUi=1,rewardUi=1,lootUi=loot,expansionUi=expansion,schoolUi=expansion))
        assert code==200
        return key,cid,s['token']
    def act(token,action=None,**args):
        clock[0]+=.09
        p=g.players[token]
        code,s=g.step(dict(token=token,seq=p['seq']+1,room=p['room'],action=action,**args))
        assert code==200
        return s
    def enter(d,*tokens):
        for token in tokens:
            g.players[token].update(x=d['x'],y=d['y'],seen=clock[0])
        room=act(tokens[0],'enter')['room']
        assert all(g.players[t]['room']==room['id'] for t in tokens)
        return g.rooms[room['id']]
    def drop_boss(r,p,roll):
        p.update(x=180,y=245,hp=100)
        m=g.make_mob(r,p,True,5,clock[0]);m.update(x=180,y=269,hp=1)
        r.update(boss=True,mobs=[m])
        g.rng=Roll(roll)
        try:
            snap=act(a,'cast',spell='ray',x=m['x'],y=m['y'])
        finally:
            g.rng=rng
        assert snap['room']['completed'] and len(snap['groundItems'])==1
        return snap['groundItems'][0]
    try:
        with g.cond:
            key,cid,a=hero('Modern one'); _,_,b=hero('Modern two')
            _,_,old=hero('Legacy client',True)
            p,q,oldp=(g.players[t] for t in (a,b,old))
            assert not oldp['loot_ui']
            for d in DREAMS:
                tier=DREAM_TIERS[d['id']]
                r=enter(d,a,b)
                assert r['loot_tier']==tier
                item=drop_boss(r,p,30)
                assert item['kind']==f't{tier}-body'
                bstate=act(b)
                assert bstate['groundItems'][0]['id']==item['id']
                ack=act(a,'inventory',op='pickup',item=item['id'])
                assert ack['inventoryResult']['error'] is None
                ack=act(a,'inventory',op='equip',item=item['id'])
                assert ack['me']['equipment']['body']==item['kind']
                assert armor_points(p)==EFFECTIVE_TIERS[tier]*3
                assert act(b,'inventory',op='pickup',item=item['id'])['inventoryResult']['error']=='unknown_item'
                act(a,'exit');act(b,'exit')
            assert armor_points(p)==EFFECTIVE_TIERS[7]*3
            assert next(s for s in act(old)['players'] if s['id']==p['id'])['equipment']['body'] is None
            # Legacy negotiation uses the familiar pool even for a fifth-boss victory.
            r=enter(next(d for d in DREAMS if d['id']=='mirror-dream'),a,old)
            assert r['loot_tier']==0
            assert drop_boss(r,p,55)['kind'] in LEGACY_CATALOG
            act(a,'exit');act(old,'exit')

            for tier,strength in EFFECTIVE_TIERS.items():
                full={s:_item(f't{tier}-{s}') for s in CATALOG.values()}
                fixture={'item_inventory':{'equipped':full},'loot_ui':True,'expansion_ui':True,'school_ui':True,'hp':100}
                assert armor_points(fixture)==min(30,strength*5)
                assert hurt_player(fixture,10)==round(90+min(30,strength*5)*.1,6)
                fixture['loot_ui']=False
                assert hurt_player(fixture,10)==90
            assert armor_points(p)==EFFECTIVE_TIERS[7]*3
            inv=p['item_inventory']
            full={s:_item(f't5-{s}') if s!='hand' else None for s in inv['equipped']}
            assert g.inventory.save(p,dict(bag=list(inv['bag']),stash=list(inv['stash']),equipped=full))
            r=enter(DREAMS[0],a)
            p.update(x=180,y=245,hp=100,inv=0,shield=0)
            now=clock[0]
            r.update(spawn=now+40,med=now+40)
            m=g.make_mob(r,p,False,1,now);m.update(x=180,y=254,hp=10)
            r['mobs']=[m]
            g.combat(r,now,0)
            assert p['hp']==94.75         # ordinary hit: 7 * 75%
            r['mobs']=[]
            p.update(inv=0,hp=100)
            r['warnings']=[dict(kind='web',x=180,y=245,r=36,damage=16,start=now-.1,at=now)]
            g.combat(r,now,0)
            assert p['hp']==88            # boss hit: 16 * 75%
            p.update(inv=0,hp=100)
            r['warnings']=[dict(kind='meteor',x=180,y=245,r=36,damage=18,start=now-.1,at=now)]
            g.combat(r,now,0)
            assert p['hp']==86.5          # environmental meteor: 18 * 75%
            p.update(inv=0,hp=100)
            r['hazards']=[dict(kind='puddle',x=180,y=245,r=26,start=now-.1,end=now+2,ready={})]
            g.combat(r,now,0)
            assert p['hp']==95.5          # puddle tick: 6 * 75%
            r['hazards']=[]
            p.update(inv=0,hp=55)
            r['drops']=[dict(x=180,y=245,end=now+10)]
            g.combat(r,now,0)
            assert p['hp']==77 and not r['drops']  # pickup healing constant
            m.update(x=180,y=272)
            r['mobs']=[m]
            for tier,damage in enumerate(HAND_DAMAGE,1):
                m['hp']=10
                p['item_inventory']['equipped']['hand']=_item(f't{tier}-hand')
                p['melee_at']=0
                g.combat(r,now,0)
                assert m['hp']==10-damage
                g.combat(r,now,0)
                assert m['hp']==10-damage
            p['item_inventory']['equipped']['hand']=_item('twig-sword')
            p['melee_at']=0
            m['hp']=10
            g.combat(r,now,0)
            assert m['hp']==9
            act(a,'exit')
            act(a,'disconnect')
            _,_,downgraded=hero('unused',loot=0,key=key,cid=cid)
            snap=act(downgraded)
            assert snap['me']['equipment']['body'] is None
            assert all(x['kind'] in LEGACY_CATALOG for x in snap['inventory']['bag'])
            act(downgraded,'disconnect')
            _,_,modern=hero('unused',key=key,cid=cid)
            assert act(modern)['me']['equipment']['body']=='t5-body'
    finally:
        g.profiles.conn.close()
if __name__=='__main__':
    with TemporaryDirectory() as tmp:
        run(str(Path(tmp)/'loot.sqlite'))
    print('PASS: seven exclusive weighted boss pools, compatible rewards and snapshots, persistent equipment, melee damage, all armor paths, and healing')

