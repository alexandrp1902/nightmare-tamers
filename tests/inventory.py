#!/usr/bin/env python3
"""Inventory API entry points, authoritative ownership, and durable restart checks."""
import random
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import Game, DREAMS
from inventory import BAG_CAPACITY, DROP_LIFETIME, MELEE_INTERVAL, STASH_POSITION, _item

class DropRng(random.Random):
    # Exercise server-generated loot deterministically without changing production chance.
    def random(self):
        return .12

def main(path):
    t=[100.]
    g=Game(clock=lambda:t[0],rng=DropRng(),db_path=path)
    def hero(name,profile_key=None):
        if profile_key is None:
            _, view=g.profile({})
            profile_key=view['profileKey']
        code,c=g.create_character({'profileKey':profile_key,'name':name,'school':'light'})
        assert code==201,(code,c)
        return profile_key,c['character']['id']
    def join(key,cid,modern=True):
        code,s=g.join({'profileKey':key,'characterId':cid,**({'inventoryUi':1} if modern else {})})
        assert code==200,(code,s)
        return s,s['token'],g.players[s['token']]
    def step(token,action=None,**extra):
        t[0]+=.1
        p=g.players[token]
        code, state=g.step(dict(token=token,seq=p['seq']+1,room=p['room'],action=action,**extra))
        assert code==200,(code,state)
        return state
    def item(token,op,id_,error=None):
        s=step(token,'inventory',op=op,item=id_)
        assert s['inventoryResult']=={'op':op,'error':error},(op,s.get('inventoryResult'))
        return s
    with g.cond:
        key,cid=hero('Hero One')
        key2,cid2=hero('Hero Two',key)
        assert key2==key and cid!=cid2
        other,othercid=hero('Hero Three')
        a,ta,pa=join(key,cid)
        b,tb,pb=join(key,cid2)
        old,to,po=join(other,othercid,False)
        assert 'inventory' not in old and 'groundItems' not in old
        assert g.join({'profileKey':other,'characterId':cid,'inventoryUi':1})[0]==404
        seed=a['inventory']['bag'][0]
        other_seed=b['inventory']['bag'][0]
        assert seed['kind']=='twig-sword' and seed!=other_seed and a['inventory']['bagCapacity']==16 and a['inventory']['stashCapacity']==32
        assert a['stashPosition']==STASH_POSITION
        assert 'inventoryResult' not in step(to,'inventory',op='drop',item=seed['id'])
        assert item(tb,'equip',seed['id'],'unknown_item')['inventory']['equipped']['hand'] is None
        assert item(ta,'equip',seed['id'])['me']['equipment']['hand']=='twig-sword'
        peer=next(x for x in step(tb)['players'] if x['id']==pa['id'])
        assert peer['equipment']['hand']=='twig-sword' and 'inventory' not in peer and seed['id'] not in repr(peer)
        assert item(ta,'unequip',seed['id'])['inventory']['bag']==[seed]
        pa['x']+=110
        item(ta,'stash',seed['id'],'not_near_stash')
        pa['x']=STASH_POSITION['x']
        assert item(ta,'stash',seed['id'])['inventory']['stash']==[seed]
        assert step(tb)['inventory']['stash']==[]
        assert item(ta,'unstash',seed['id'])['inventory']['bag']==[seed]
        assert item(ta,'drop',seed['id'])['groundItems'][0]['remaining']==DROP_LIFETIME
        pb['x']+=120
        item(tb,'pickup',seed['id'],'too_far')
        pb['x']=pa['x']
        assert item(tb,'pickup',seed['id'])['inventory']['bag']==[other_seed,seed]
        item(ta,'pickup',seed['id'],'unknown_item')
        item(tb,'drop',seed['id'])
        t[0]+=DROP_LIFETIME+.1
        assert not step(ta)['groundItems']
        item(ta,'pickup',seed['id'],'unknown_item')
        assert item(tb,'equip',other_seed['id'])['inventory']['equipped']['hand']==other_seed
        # Capacity is enforced under the same API gate. Failed pickup/drop never invents or erases a persistent row.
        inv=pb['item_inventory']
        full=[_item('dream-shirt') for _ in range(BAG_CAPACITY)]
        assert g.inventory.save(pb,{'bag':full,'stash':inv['stash'],'equipped':inv['equipped']})
        item(tb,'unequip',other_seed['id'],'bag_full')
        assert item(tb,'stash',full[0]['id'])['inventory']['stash']==full[:1]
        # Test save failure without touching production DB behavior.
        real_save=g.inventory.save
        g.inventory.save=lambda *_:False
        assert not item(tb,'drop',full[1]['id'],'save_failed')['groundItems']
        assert full[1] in pb['item_inventory']['bag']
        g.inventory.save=real_save
        # Separate rooms: an item in this instance never appears in city or in another dream.
        pb.update(x=DREAMS[0]['x'],y=DREAMS[0]['y'])
        rid=step(tb,'enter')['room']['id']
        r=g.rooms[rid]
        pa.update(x=DREAMS[0]['x'],y=DREAMS[0]['y'])
        rid2=step(ta,'enter')['room']['id']
        assert rid2!=rid
        inv_drop=item(tb,'drop',full[1]['id'])['groundItems'][0]
        assert inv_drop['id']==full[1]['id']
        assert not step(to).get('groundItems')
        assert not step(ta)['groundItems']
        item(ta,'pickup',inv_drop['id'],'unknown_item')
        item(tb,'stash',full[2]['id'],'not_near_stash')
        # Shared server-authoritative damage; only an equipped hand item triggers, at a bounded range/cooldown.
        pb.update(x=180,y=245,seen=t[0])
        foe=g.make_mob(r,pb,False,1,t[0]);foe.update(x=180,y=270,hp=3)
        r['mobs']=[foe];r['spawn']=r['med']=t[0]+150
        g.combat(r,t[0],0)
        assert foe['hp']==2
        g.combat(r,t[0]+MELEE_INTERVAL/2,0)
        assert foe['hp']==2
        pb['inventory_ui']=False
        g.combat(r,t[0]+MELEE_INTERVAL,0)
        assert foe['hp']==2
        pb['inventory_ui']=True
        g.combat(r,t[0]+MELEE_INTERVAL,0)
        assert foe['hp']==1
        g.combat(r,t[0]+MELEE_INTERVAL*2,0)
        assert not r['mobs'] and len(g.inventory.ground(r))==2
        after_b=g.state(pb)['inventory']
        after_a=g.state(pa)['inventory']
        g.profiles.conn.close()
    g=Game(clock=lambda:t[0],rng=DropRng(),db_path=path)
    with g.cond:
        anew,_,_=join(key,cid)
        bnew,_,_=join(key,cid2)
        assert anew['inventory']==after_a and bnew['inventory']==after_b
        assert not anew['groundItems'] and not bnew['groundItems']
        assert bnew['me']['equipment']['hand']=='twig-sword'
        g.profiles.conn.close()
    print('PASS: persistent inventory, separate heroes, stash, equipment, drop/pickup, expiry, disabled legacy, room isolation, auto-hit, loot')
if __name__=='__main__':
    with TemporaryDirectory() as d:
        main(str(Path(d)/'inventory.sqlite'))

