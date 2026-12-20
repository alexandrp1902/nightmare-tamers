#!/usr/bin/env python3
"""Independent equipment procs through authoritative Game.step/combat."""
from pathlib import Path
import random
import sys
from tempfile import TemporaryDirectory
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import Game,DREAMS
from inventory import _item, HAND_APPEARANCE, armor_points

def close(actual,expected):
    assert abs(actual-expected)<1e-8,(actual,expected)

def run(path):
    now=[100.]
    g=Game(clock=lambda:now[0],rng=random.Random(17),db_path=path)
    def hero(name,gear_fx=1):
        key=g.profile({})[1]['profileKey']
        cid=g.create_character(dict(profileKey=key,name=name,school='light'))[1]['character']['id']
        code,s=g.join(dict(profileKey=key,characterId=cid,inventoryUi=1,rewardUi=1,lootUi=1,gearFxUi=gear_fx,pauseUi=1,expansionUi=1,schoolUi=1))
        assert code==200
        return s['token']
    def act(token,action=None,**args):
        now[0]+=.09
        p=g.players[token]
        code,s=g.step(dict(token=token,seq=p['seq']+1,room=p['room'],action=action,**args))
        assert code==200
        return s
    def enter(d,*tokens):
        for token in tokens:
            g.players[token].update(x=d['x'],y=d['y'],seen=now[0])
        snap=act(tokens[0],'enter')
        rid=snap['room']['id']
        assert all(g.players[t]['room']==rid for t in tokens)
        r=g.rooms[rid]
        r.update(spawn=now[0]+90,med=now[0]+90)
        return r
    def grant(player,token,kind):
        item=_item(kind)
        inv=player['item_inventory']
        stage=dict(bag=inv['bag']+[item],stash=inv['stash'],equipped=inv['equipped'])
        assert g.inventory.save(player,stage)
        assert act(token,'inventory',op='equip',item=item['id'])['inventoryResult']['error'] is None
    def mob(room,p,x,y,hp=100):
        m=g.make_mob(room,p,False,1,now[0]);m.update(x=x,y=y,hp=hp,s=0)
        return m
    def equip_events(room):
        return [f for f in room['fx'] if f['spell'] in ('gear-strike','gear-pulse')]
    try:
        with g.cond:
            a=hero('Equipped Mage'); b=hero('Remote Mage'); legacy=hero('Legacy FX',True)
            p,q,old=(g.players[t] for t in (a,b,legacy))
            assert not old['gear_fx_ui']
            for kind in ('t2-hand','t2-cloak','t3-body','t4-hat'):
                grant(p,a,kind)
            assert armor_points(p)==15
            assert not act(a)['groundItems']  # no combat behavior in town
            first=enter(DREAMS[0],a)
            remote=enter(DREAMS[1],b)
            assert first['gear_fx_ui'] and remote['gear_fx_ui']
            p.update(x=180,y=245,seen=now[0])
            q.update(x=180,y=245,seen=now[0])
            start=now[0]
            m1=mob(first,p,180,269);m2=mob(first,p,180,300)
            blocked=mob(first,p,207,245);far=mob(first,p,180,337)
            remote_target=mob(remote,q,180,266)
            first['mobs']=[m1,m2,blocked,far];remote['mobs']=[remote_target]
            first['walls']=[dict(id=444,x=197,y=246,rect=[192,240,11,13],end=now[0]+20)]
            g.combat(first,now[0],0)
            close(m1['hp'],97.15);close(m2['hp'],99.6)
            assert blocked['hp']==far['hp']==remote_target['hp']==100
            close(m1['slow'],start+.75)
            strike,cloak,body,hat=equip_events(first)
            assert strike['spell']=='gear-strike' and (strike['element'],strike['style'])==('ice','spear')
            assert strike['actorId']==p['id'] and strike['gear']=='t2-hand'
            assert (cloak['spell'],cloak['element'],cloak['radius'])==('gear-pulse','storm',72)
            assert cloak['points']==[[180,269],[180,300]]
            assert body['points']==hat['points']==[[180,269]]
            assert (body['element'],hat['element'])==('fire','ice')
            assert not act(b)['room']['effects']
            g.combat(first,now[0],0)
            assert equip_events(first)==[strike,cloak,body,hat]  # all four cooldowns independent
            def combat_at(offset):
                now[0]=start+offset;p['seen']=now[0]
                return g.combat(first,now[0],0)
            combat_at(1.55)
            assert [e['gear'] for e in equip_events(first)]==['t2-hand']
            combat_at(3.07)
            assert {e['gear'] for e in equip_events(first)}=={'t2-hand','t4-hat'}
            combat_at(3.54)
            assert [e['gear'] for e in equip_events(first) if e['at']>start-first['start']+3.4]==['t2-cloak']
            combat_at(3.65)
            assert [e['gear'] for e in equip_events(first) if e['at']>start-first['start']+3.6]==['t3-body']
            assert blocked['hp']==far['hp']==100
            paused=act(a,'pause');assert paused['room']['paused']
            old_hp=m1['hp'];old_elapsed=paused['room']['elapsed']
            now[0]+=10;p['seen']=now[0];g.combat(first,now[0],0)
            assert m1['hp']==old_hp and abs(act(a)['room']['elapsed']-old_elapsed)<1e-8
            resumed=act(a,'resume')
            assert not resumed['room']['paused']
            g.combat(first,now[0],0);assert m1['hp']==old_hp
            first['completed']=True
            now[0]+=10;p['seen']=now[0];g.combat(first,now[0],0)
            assert m1['hp']==old_hp
            act(a,'exit');act(b,'exit')
            mixed=enter(DREAMS[0],a,legacy)
            assert not mixed['gear_fx_ui'] and mixed['loot_tier']==1
            p.update(x=180,y=245,melee_at=0,seen=now[0])
            old.update(x=183,y=245,seen=now[0])
            foe=mob(mixed,p,180,269)
            mixed['mobs']=[foe]
            g.combat(mixed,now[0],0)
            close(foe['hp'],98.5);assert foe['slow']==0
            assert [f['spell'] for f in equip_events(mixed)]==['gear-strike']
            # Every hand ID reports the agreed style/element; no passive
            # behavior or cold slowdown when a room includes an old tab.
            for kind,appearance in HAND_APPEARANCE.items():
                p['item_inventory']['equipped']['hand']=_item(kind)
                p['melee_at']=0
                g.combat(mixed,now[0],0)
                event=equip_events(mixed)[-1]
                assert event['gear']==kind and (event['element'],event['style'])==appearance
    finally:
        g.profiles.conn.close()

if __name__=='__main__':
    with TemporaryDirectory() as tmp:
        run(str(Path(tmp)/'gear.sqlite'))
    print('PASS: equipped elemental styles, independent area and single-target procs, line of sight/range, pause, victory, room isolation, and legacy capability gating')

