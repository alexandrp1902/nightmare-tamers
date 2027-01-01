"""Per-character equipment; unclaimed objects live only in the current simulation."""
import json
import secrets
import sqlite3
from pathlib import Path
from mob_geometry import mob_hit_pad

SLOTS = ('hand', 'cloak', 'hat', 'body')
LEGACY_CATALOG = {
    'moon-wand': 'hand', 'mist-cape': 'cloak', 'star-hat': 'hat',
    'dream-shirt': 'body', 'twig-sword': 'hand',
    'garden-axe': 'hand', 'pillow-armor': 'body',
}
# A boss draws one slot in its own tier, never from another boss's pool.
POOL_WEIGHTS = (('hand',30),('body',22),('cloak',18),('hat',16))
# Item IDs stay stable: the Alien tier came after mirror in storage, but
# progression/stat strength is between the fourth and fifth tiers.
HAND_DAMAGE = (1.25,1.5,1.8,2.1,2.5,2.3,2.8)
EFFECTIVE_TIERS = {1:1,2:2,3:3,4:4,5:5,6:4.5,7:5.5}
TIER_GEAR = {f't{tier}-{slot}':(tier,slot) for tier in EFFECTIVE_TIERS for slot in SLOTS}
ALIEN_GEAR = frozenset(kind for kind,(tier,_) in TIER_GEAR.items() if tier==6)
SCHOOL_GEAR = frozenset(kind for kind,(tier,_) in TIER_GEAR.items() if tier==7)
EARLY_CATALOG = {**LEGACY_CATALOG, **{kind:slot for kind,(tier,slot) in TIER_GEAR.items() if tier<=5}}
ALIEN_CATALOG = {**EARLY_CATALOG, **{kind:slot for kind,(tier,slot) in TIER_GEAR.items() if tier==6}}
SCHOOL_CATALOG = {**EARLY_CATALOG, **{kind:slot for kind,(tier,slot) in TIER_GEAR.items() if tier==7}}
GEAR_V2_PATH=Path(__file__).with_name('gear-v2.json')
GEAR_V2_CONFIG=json.loads(GEAR_V2_PATH.read_text(encoding='utf-8')) if GEAR_V2_PATH.exists() else {}
# Do not migrate or destroy retired items: old SQLite rows retain the raw
# lists and equipped keys. A retired piece does not count toward capacity.
RETIRED_GEAR = frozenset(('trail-pants', *(f't{tier}-legs' for tier in EFFECTIVE_TIERS),
                         *(item['id'] for item in GEAR_V2_CONFIG.get('items',()) if item['slot']=='legs')))
V2_ITEMS={item['id']:item for item in GEAR_V2_CONFIG.get('items',()) if item['slot'] in SLOTS}
V2_CATALOG={kind:item['slot'] for kind,item in V2_ITEMS.items()}
OLD_CATALOG = {**ALIEN_CATALOG, **SCHOOL_CATALOG}
CATALOG = {**OLD_CATALOG, **V2_CATALOG}
V2_POOLS = {
    dream: {slot:tuple(kind for kind,item in V2_ITEMS.items() if item['slot']==slot and item['element'] in elements)
            for slot in SLOTS}
    for dream,elements in GEAR_V2_CONFIG.get('pools',{}).items()
}
V2_CATALOGS={
    (expansion,school):{**catalog, **V2_CATALOG}
    for expansion,school,catalog in ((False,False,EARLY_CATALOG),(True,False,ALIEN_CATALOG),
        (False,True,SCHOOL_CATALOG),(True,True,OLD_CATALOG))
}
BAG_CAPACITY = 16
STASH_CAPACITY = 32
STASH_POSITION = {'x': 180, 'y': 245, 'r': 42}
DROP_LIFETIME = 300.
PICKUP_RADIUS = 36.
MAX_DROPS = 100
MELEE_RANGE = 38.
MELEE_INTERVAL = 1.45

def boss_item_kind(tier, rng):
    if tier==0:
        return rng.choice(tuple(LEGACY_CATALOG))
    roll=rng.randrange(sum(weight for _,weight in POOL_WEIGHTS))
    for slot,weight in POOL_WEIGHTS:
        if roll<weight:
            return f't{tier}-{slot}'
        roll-=weight
    raise AssertionError('missing weighted loot result')

def gear_catalog(loot, expansion, school=False, gear_v2=False):
    if not loot:
        return LEGACY_CATALOG
    if gear_v2:
        return V2_CATALOGS[(bool(expansion),bool(school))]
    if school:
        return OLD_CATALOG if expansion else SCHOOL_CATALOG
    return ALIEN_CATALOG if expansion else EARLY_CATALOG

def room_reward_kind(room,rng):
    tier=room['loot_tier']
    pools=V2_POOLS.get(room['dream']['id'])
    if tier and room.get('gear_v2_ui') and pools and rng.random()<GEAR_V2_CONFIG.get('dropShare',.55):
        weights=[(slot,weight) for slot,weight in POOL_WEIGHTS if pools[slot]]
        total=sum(weight for _,weight in weights)
        if total:
            roll=rng.randrange(total)
            for slot,weight in weights:
                if roll<weight:
                    return rng.choice(pools[slot])
                roll-=weight
    return boss_item_kind(tier,rng)

def can_use_tier(tier,p):
    return (tier!=6 or p.get('expansion_ui')) and (tier!=7 or p.get('school_ui'))

def gear_magic_modifiers(p,room=None):
    # Existing item IDs and inventory records unchanged; deterministic definition affixes.
    # Wand changes spell targeting/placement reach; hat changes effect radius only.
    result={'rangePct':0,'radiusPct':0}
    if not p.get('tree_v3') or p.get('hp',0)<=0 or not p.get('loot_ui') or not p.get('gear_v2_ui') or (room and not room.get('gear_v2_ui')):return result
    for slot,gear in (p.get('item_inventory') or {}).get('equipped',{}).items():
        if not gear or slot not in SLOTS:continue
        item=V2_ITEMS.get(gear['kind'])
        if not item or item['slot']!=slot:continue
        affixes=item.get('magicAffixes',{})
        for key in result:result[key]+=max(0,affixes.get(key,0))
    result['rangePct']=min(35,result['rangePct']);result['radiusPct']=min(25,result['radiusPct'])
    return result

def armor_points(p):
    inv=p.get('item_inventory')
    if not inv or not p.get('loot_ui'):
        return 0
    points=0
    for slot,gear in inv['equipped'].items():
        if slot not in SLOTS or slot=='hand' or not gear:
            continue
        v2=V2_ITEMS.get(gear['kind'])
        if v2:
            if p.get('gear_v2_ui') and v2['slot']==slot:
                points+=max(0,v2.get('armor',0))
            continue
        tier,piece=TIER_GEAR.get(gear['kind'],(0,None))
        if piece==slot and can_use_tier(tier,p):
            points+=EFFECTIVE_TIERS[tier]*(3 if slot=='body' else 1)
    return min(30,points)

def hurt_player(p, amount, element=None):
    now=p.get('v3_now',0)
    if p.get('tree_v3') or 'v3_now' in p:
        p['v3_last_hit']=now
        active=p.get('v3_active_resist',(0,0))
        reduction=max(p.get('v3_team_resist',0),active[0] if active[1]>now else 0,p.get('v3_resist_map',{}).get(element,0))
        import skill_tree_v3
        if p.get('tree_v3') and skill_tree_v3.PASSIVE_REBALANCE:
            reduction=min(skill_tree_v3.PASSIVE_BALANCE['maxCombinedReduction'],reduction+armor_points(p))
            amount*=1-reduction/100
            if p.get('v3_shield_until',0)>now:
                absorbed=min(amount,p.get('v3_shield',0));p['v3_shield']-=absorbed;amount-=absorbed
            return max(0,round(p['hp']-amount,6))
        amount*=1-reduction/100
        if p.get('v3_shield_until',0)>now:
            absorbed=min(amount,p.get('v3_shield',0));p['v3_shield']-=absorbed;amount-=absorbed
    protection=armor_points(p)
    if not protection:
        return max(0,p['hp']-amount)
    return max(0,round(p['hp']-amount*(100-protection)/100,6))

def _item(kind):
    return {'id': secrets.token_urlsafe(12), 'kind': kind}

def _empty():
    return {'bag': [_item('twig-sword')], 'stash': [],
            'equipped': dict.fromkeys(SLOTS)}

def _view(state, catalog):
    # Downgraded clients can't display new gear. Preserve it in the saved
    # state, but leave these items out of the old client's view.
    return {'bag': [p.copy() for p in state['bag'] if p['kind'] in catalog],
            'stash': [p.copy() for p in state['stash'] if p['kind'] in catalog],
            'equipped': {s: p.copy() if p and p['kind'] in catalog else None
                         for s in SLOTS for p in (state['equipped'].get(s),)},
            'bagCapacity': BAG_CAPACITY, 'stashCapacity': STASH_CAPACITY}

def _occupied(items):
    return sum(item['kind'] not in RETIRED_GEAR for item in items)

def _near(p, q, limit):
    return (p['x']-q['x'])**2+(p['y']-q['y'])**2 <= limit*limit

class Inventory:
    def __init__(self, profiles):
        self.conn = profiles.conn if profiles else None
        self.ground_city = []
        self.ground_winter_town = []
        self.ground_winter_town_v2 = []
        self.ground_winter_town_v3 = []
        if self.conn is not None:
            with self.conn:
                self.conn.execute("""CREATE TABLE IF NOT EXISTS character_inventory (
                    character_id TEXT PRIMARY KEY REFERENCES characters(id) ON DELETE CASCADE,
                    contents TEXT NOT NULL
                )""")

    @staticmethod
    def new_character_starter():
        import difficulty_candidate as difficulty
        if not difficulty.equip_new_starter():
            return None
        state = _empty()
        state['equipped']['hand'] = state['bag'].pop()
        return json.dumps(state, separators=(',', ':'))

    def load(self, p):
        if self.conn is None or not p.get('character_id'):
            return
        args = (p['character_id'], p['owner_hash'])
        with self.conn:
            row = self.conn.execute("""SELECT i.contents FROM character_inventory i
                JOIN characters c ON c.id=i.character_id
                WHERE c.id=? AND c.owner_hash=?""", args).fetchone()
            if row is None:
                state = _empty()
                result = self.conn.execute("""INSERT INTO character_inventory (character_id,contents)
                    SELECT id, ? FROM characters WHERE id=? AND owner_hash=?""",
                    (json.dumps(state, separators=(',',':')), *args))
                if result.rowcount != 1:
                    raise sqlite3.OperationalError('Character unavailable')
            else:
                state = json.loads(row[0])
        p['item_inventory'] = state

    def save(self, p, state):
        try:
            with self.conn:
                result = self.conn.execute("""UPDATE character_inventory SET contents=?
                    WHERE character_id=? AND EXISTS
                    (SELECT 1 FROM characters c WHERE c.id=character_inventory.character_id AND c.owner_hash=?)""",
                    (json.dumps(state, separators=(',',':')), p['character_id'], p['owner_hash']))
                if result.rowcount != 1:
                    raise sqlite3.OperationalError('Character unavailable')
        except sqlite3.Error:
            return False
        p['item_inventory'] = state
        return True

    def equipment(self, p, reveal_tiers=True, expansion=False, school=False, gear_v2=False):
        inv = p.get('item_inventory')
        if not inv:
            return dict.fromkeys(SLOTS)
        catalog=gear_catalog(reveal_tiers,expansion and p.get('expansion_ui'),school and p.get('school_ui'),gear_v2 and p.get('gear_v2_ui'))
        return {s: item['kind'] if item and item['kind'] in catalog else None
                for s in SLOTS for item in (inv['equipped'].get(s),)}

    def ground(self, room, winter=False):
        if room is not None:
            return room.setdefault('item_ground', [])
        if winter==3:
            return self.ground_winter_town_v3
        return self.ground_winter_town_v2 if winter==2 else self.ground_winter_town if winter else self.ground_city

    def prune(self, now, room=None, winter=False):
        ground = self.ground(room,winter)
        ground[:] = [obj for obj in ground if obj['end'] > now]
        return ground

    def snapshot(self, p, room, now):
        if not p.get('inventory_ui') or not p.get('item_inventory'):
            return {}
        ground = self.prune(now, room, p.get('town_ui',False))
        catalog=gear_catalog(p.get('loot_ui'),p.get('expansion_ui'),p.get('school_ui'),p.get('gear_v2_ui'))
        return {'inventory': _view(p['item_inventory'],catalog), 'stashPosition': STASH_POSITION.copy(),
            'groundItems': [dict(id=d['id'],kind=d['kind'],x=d['x'],y=d['y'],remaining=max(0,d['end']-now)) for d in ground if d['kind'] in catalog],
            'inventoryResult':p.pop('inventory_result',None)}

    def apply(self, p, room, data, now, sight):
        op = data.get('op')
        item_id = data.get('item')
        if not isinstance(op,str) or op not in ('equip','unequip','stash','unstash','drop','pickup'):
            return
        def result(error=None):
            p['inventory_result'] = {'op':op,'error':error}
        if not p.get('inventory_ui') or not p.get('item_inventory') or p['hp']<=0:
            return
        requested_room = data.get('room')
        if (room is None and requested_room is not None or
                room is not None and (type(requested_room) is not int or requested_room!=room['id'])):
            return result('room_changed')
        if not isinstance(item_id,str) or len(item_id)!=16:
            return result('unknown_item')
        current = p['item_inventory']
        bag, stash = list(current['bag']), list(current['stash'])
        equip = current['equipped'].copy()
        state = {'bag':bag,'stash':stash,'equipped':equip}
        ground = self.prune(now,room,p.get('town_ui',False))
        catalog=gear_catalog(p.get('loot_ui'),p.get('expansion_ui'),p.get('school_ui'),p.get('gear_v2_ui'))
        if any(x and x['id']==item_id and x['kind'] not in catalog
                for x in (*bag,*stash,*equip.values(),*ground)):
            return result('unknown_item')
        in_bag = next((x for x in bag if x['id']==item_id), None)
        on_ground = None
        to_drop = None
        if op in ('stash','unstash'):
            if room is not None or not _near(p,STASH_POSITION,STASH_POSITION['r']):
                return result('not_near_stash')
            if op == 'stash':
                if in_bag is None:
                    return result('unknown_item')
                if _occupied(stash)>=STASH_CAPACITY:
                    return result('stash_full')
                bag.remove(in_bag); stash.append(in_bag)
            else:
                source = next((x for x in stash if x['id']==item_id), None)
                if source is None:
                    return result('unknown_item')
                if _occupied(bag)>=BAG_CAPACITY:
                    return result('bag_full')
                stash.remove(source); bag.append(source)
        elif op == 'equip':
            if in_bag is None:
                return result('unknown_item')
            slot = catalog[in_bag['kind']]
            # A downgrade cannot silently unequip a hidden equipped item or
            # move it into a hidden bag slot on the currently running client.
            if equip[slot] and equip[slot]['kind'] not in catalog:
                return result('unknown_item')
            bag.remove(in_bag)
            if equip[slot]:
                bag.append(equip[slot])
            equip[slot]=in_bag
        elif op == 'unequip':
            slot = next((s for s,x in equip.items() if x and x['id']==item_id), None)
            if slot is None:
                return result('unknown_item')
            if _occupied(bag)>=BAG_CAPACITY:
                return result('bag_full')
            bag.append(equip[slot]); equip[slot]=None
        elif op == 'drop':
            if len(ground)>=MAX_DROPS:
                return result('ground_full')
            if in_bag:
                bag.remove(in_bag)
                to_drop=in_bag
            else:
                slot=next((s for s,x in equip.items() if x and x['id']==item_id), None)
                if slot is None:
                    return result('unknown_item')
                to_drop=equip[slot]; equip[slot]=None
        else:
            on_ground = next((x for x in ground if x['id']==item_id), None)
            if on_ground is None:
                return result('unknown_item')
            if not _near(p,on_ground,PICKUP_RADIUS) or not sight(p['x'],p['y'],on_ground['x'],on_ground['y'],room['walls'] if room else ()):
                return result('too_far')
            if _occupied(bag)>=BAG_CAPACITY:
                return result('bag_full')
            bag.append({'id':on_ground['id'],'kind':on_ground['kind']})
        if not self.save(p,state):
            return result('save_failed')
        if on_ground:
            ground.remove(on_ground)
        if to_drop:
            ground.append(dict(to_drop,x=p['x'],y=p['y'],end=now+DROP_LIFETIME))
        return result()

    def boss_reward(self, room, x, y, now, rng):
        # The room's completion guard ensures exactly one call. Retain one
        # extra bounded slot even when players have filled the ground with gear.
        self.prune(now,room).append(dict(_item(room_reward_kind(room,rng)),x=x,y=y,end=now+DROP_LIFETIME))

HAND_APPEARANCE = {
    'twig-sword':('steel','sword'), 'garden-axe':('fire','axe'),
    'moon-wand':('storm','wand'),
    't1-hand':('steel','sword'), 't2-hand':('ice','spear'),
    't3-hand':('fire','axe'), 't4-hand':('storm','spear'),
    't5-hand':('storm','sword'), 't6-hand':('storm','wand'), 't7-hand':('ice','wand'),
}
# (slot, first tier, element, radius, cooldown, base damage, added damage per tier, area).
PASSIVES = (
    ('cloak',2,'storm',72,3.5,.4,.1,True),
    ('body',3,'fire',49,3.6,.45,.10,True),
    ('hat',4,'ice',62,3.0,.5,.10,False),
)

def _in_reach(room, player, radius, sight, now=None):
    return sorted((m for m in room['mobs'] if m['hp']>0 and (now is None or m.get('emerge_until',0)<=now) and _near(player,m,radius+mob_hit_pad(m))
        and sight(player['x'],player['y'],m['x'],m['y'],room['walls'])),
        key=lambda m: (m['x']-player['x'])**2+(m['y']-player['y'])**2)

def _finished(game, room):
    return room['id'] not in game.rooms or room.get('completed') or room.get('paused_at') is not None

def _hand_strike(game, room, p, gear, now, sight, elemental):
    if not gear or p.get('melee_at',0)>now:
        return
    kind=gear['kind']
    if kind in RETIRED_GEAR:
        return
    tier,_=TIER_GEAR.get(kind,(0,None))
    v2=V2_ITEMS.get(kind)
    if (tier and not p.get('loot_ui')) or not can_use_tier(tier,p):
        return
    if v2 and (v2['slot']!='hand' or not p.get('gear_v2_ui') or not p.get('loot_ui')):
        return
    nearby=_in_reach(room,p,MELEE_RANGE,sight,now if v2 else None)
    if not nearby:
        return
    target=nearby[0]
    element,style=(v2['element'],v2['type']) if v2 else HAND_APPEARANCE.get(kind,('steel','sword'))
    p['melee_at']=now+MELEE_INTERVAL
    if len(room['fx'])<80:
        room['fx'].append(dict(id=game.next_id(),spell='gear-strike',actorId=p['id'],gear=kind,
            element=element,style=style,x=target['x'],y=target['y'],ox=p['x'],oy=p['y'],at=now-room['start']))
    damage=v2['damage'] if v2 else HAND_DAMAGE[tier-1] if tier else 1
    game.damage_mobs(p,room,[target],lambda _:damage,.75 if (elemental or v2 and room.get('gear_v2_ui')) and element=='ice' else 0,now)
    if p.get('tree_v3') and target['hp']>0:
        import skill_tree_v3
        skill_tree_v3.weapon_proc(game,room,p,target,now)

def _passive_strikes(game, room, p, equipped, now, sight):
    times=room.setdefault('gear_cooldowns',{}).setdefault(p['id'],{})
    for slot,minimum,element,radius,cooldown,base,increment,area in PASSIVES:
        if _finished(game,room):
            return
        gear=equipped[slot]
        if not gear or times.get(slot,0)>now:
            continue
        kind=gear['kind']
        tier,gear_slot=TIER_GEAR.get(kind,(0,None))
        strength=EFFECTIVE_TIERS.get(tier,0)
        if strength<minimum or gear_slot!=slot or not can_use_tier(tier,p):
            continue
        targets=_in_reach(room,p,radius,sight)
        if not targets:
            continue
        if not area:
            targets=targets[:1]
        elif p.get('tree_v3'):
            import skill_tree_v3
            if skill_tree_v3.PASSIVE_REBALANCE:targets=targets[:skill_tree_v3.PASSIVE_BALANCE['maxAutonomousTargets']]
        times[slot]=now+cooldown
        damage=round(base+(strength-minimum)*increment,3)
        if len(room['fx'])<80:
            # Keep the snapshot modest under a crowded wave. Every eligible
            # enemy still takes damage, even if not every arc is rendered.
            points=[[round(m['x'],2),round(m['y'],2)] for m in targets[:20]]
            x,y=(p['x'],p['y']) if area else points[0]
            room['fx'].append(dict(id=game.next_id(),spell='gear-pulse',actorId=p['id'],gear=kind,
                element=element,x=x,y=y,ox=p['x'],oy=p['y'],at=now-room['start'],radius=radius,points=points))
        game.damage_mobs(p,room,targets,lambda _:damage,.55 if element=='ice' else 0,now,autonomous=True)

def _v2_player(p,room,real_now):
    return (p['room']==room['id'] and p['hp']>0 and p.get('gear_v2_ui') and p.get('loot_ui')
            and (real_now is None or real_now-p.get('seen',real_now)<8))

def _v2_passive(gear,slot):
    item=V2_ITEMS.get(gear['kind']) if gear else None
    if slot in SLOTS and item and item['slot']==slot and item.get('passive'):
        return item,item['passive']
    return None,None

def _near_players(p,peers,room,radius,sight,real_now,include_self=True):
    return [q for q in peers if (include_self or q is not p) and _v2_player(q,room,real_now)
            and _near(p,q,radius) and (q is p or sight(p['x'],p['y'],q['x'],q['y'],room['walls']))]

def ally_damage_boost(p,room,peers,sight,real_now=None):
    if not room or not room.get('gear_v2_ui') or room.get('completed') or not _v2_player(p,room,real_now):
        return 0.
    best=0.
    for q in peers:
        if q is p or not _v2_player(q,room,real_now):
            continue
        inv=q.get('item_inventory')
        item,spec=_v2_passive(inv['equipped'].get('cloak') if inv else None,'cloak')
        if not spec:
            continue
        boost=min(.10,max(0.,spec.get('boost') or 0.))
        if boost>best and _near(p,q,spec['radius']) and sight(p['x'],p['y'],q['x'],q['y'],room['walls']):
            best=boost
    return best

def _v2_effect(game,room,p,item,now,radius,effect,targets,**extra):
    if not len(room['fx'])<80:
        return
    pts=[[round(q['x'],2),round(q['y'],2)] for q in targets[:20]]
    room['fx'].append(dict(id=game.next_id(),spell='gear-pulse',effect=effect,actorId=p['id'],
        caster=p['id'],gear=item['id'],element=item['element'],x=p['x'],y=p['y'],ox=p['x'],oy=p['y'],
        at=now-room['start'],radius=radius,points=pts,targets=[q['id'] for q in targets[:20]],**extra))

def _new_passives(game,room,p,equipped,live,now,sight):
    times=room.setdefault('gear_cooldowns',{}).setdefault(p['id'],{})
    clock=game.now()
    for slot,gear in equipped.items():
        if _finished(game,room):
            return
        item,spec=_v2_passive(gear,slot)
        if not spec or times.get(slot,0)>now:
            continue
        radius=max(0,min(160,spec['radius']))
        cooldown=max(2.4,spec.get('cooldown',4.5))
        healing=max(0,spec.get('healing') or 0)
        if healing:
            lock=room.setdefault('gear_heal_lock',{})
            nearby=_near_players(p,live,room,radius,sight,clock) if radius else [p]
            allies=[q for q in nearby if q['hp']<100 and lock.get(q['id'],0)<=now]
            # For V3 party members choose the strongest ready gear heal per recipient,
            # not the first player or slot visited by the tick loop. Never sum pulses.
            import skill_tree_v3
            if skill_tree_v3.PASSIVE_REBALANCE:
                def strongest(recipient):
                    candidates=[]
                    for owner in live:
                        if not _v2_player(owner,room,clock):continue
                        state=owner.get('item_inventory') or {}
                        owner_times=room.get('gear_cooldowns',{}).get(owner['id'],{})
                        for other_slot,other_gear in state.get('equipped',{}).items():
                            _,other=_v2_passive(other_gear,other_slot)
                            if not other or not other.get('healing') or owner_times.get(other_slot,0)>now:continue
                            reach=max(0,min(160,other['radius']))
                            if recipient is owner or (reach and _near(owner,recipient,reach) and sight(owner['x'],owner['y'],recipient['x'],recipient['y'],room['walls'])):
                                candidates.append((other['healing'],-owner['id'],other_slot))
                    return max(candidates,default=(0,0,''))[1:]==(-p['id'],slot)
                allies=[q for q in allies if not q.get('tree_v3') or strongest(q)]
            if not allies:
                continue
            healed=0.
            for q in allies:
                before=q['hp']
                if q.get('tree_v3'):
                    import skill_tree_v3
                    skill_tree_v3.passive_heal(q,healing,now)
                else:q['hp']=min(100,before+healing)
                healed+=q['hp']-before
                lock[q['id']]=now+4.9
            times[slot]=now+cooldown
            _v2_effect(game,room,p,item,now,radius,'heal',allies,healed=healed,healedIds=[q['id'] for q in allies[:20]])
        elif spec.get('boost'):
            allies=_near_players(p,live,room,radius,sight,clock,include_self=False)
            if not allies:
                continue
            times[slot]=now+cooldown
            _v2_effect(game,room,p,item,now,radius,'boost',allies,boost=min(.10,spec['boost']))
        elif spec.get('damage',0)>0:
            targets=_in_reach(room,p,radius,sight,now)
            if not targets:
                continue
            if spec.get('target')=='nearest':
                targets=targets[:1]
            elif p.get('tree_v3'):
                import skill_tree_v3
                if skill_tree_v3.PASSIVE_REBALANCE:targets=targets[:skill_tree_v3.PASSIVE_BALANCE['maxAutonomousTargets']]
            times[slot]=now+cooldown
            _v2_effect(game,room,p,item,now,radius,'damage',targets)
            game.damage_mobs(p,room,targets,lambda _:spec['damage'],spec.get('slow') or 0.,now,autonomous=True)

def melee(game, room, live, now, sight):
    for p in live:
        if _finished(game,room):
            return
        inv=p.get('item_inventory')
        if not p.get('inventory_ui') or not inv or p['hp']<=0 or p['room']!=room['id']:
            continue
        equipped=inv['equipped']
        elemental=bool(room.get('gear_fx_ui') and p.get('gear_fx_ui') and p.get('loot_ui'))
        _hand_strike(game,room,p,equipped['hand'],now,sight,elemental)
        if elemental and not _finished(game,room):
            _passive_strikes(game,room,p,equipped,now,sight)
        if room.get('gear_v2_ui') and _v2_player(p,room,game.now()) and not _finished(game,room):
            _new_passives(game,room,p,equipped,live,now,sight)
