"""Actual authoritative gear distance vs radius geometry and passive swap guard."""
from pathlib import Path
import sys,json,copy,random,math
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
import game as gm,skill_tree_v3 as v,inventory as inv
root=Path(__file__).resolve().parents[1]
data=json.loads((root/'server/gear-v2.json').read_text())
mirror=json.loads((root/'client/gear-v2-data.js').read_text().strip().removeprefix('window.NightmareGearV2Data=').removesuffix(';'))
assert data==mirror and len(data['items'])==48 and len(inv.V2_ITEMS)==42
assert sum('magicAffixes' in x for x in data['items'])==12
assert all('magicAffixes' not in x for x in data['items'] if x['slot']=='legs')
clock=[100.]
g=gm.Game(clock=lambda:clock[0],rng=random.Random(27),db_path=None)
with g.cond:
 _,j=g.join(dict(school='light',progression=True,skillTreeV3Ui=1,darkSkillsRevision=1,passiveSlotsUi=1,lootUi=1,gearV2Ui=1,gearFxUi=1));token=j['token'];p=g.players[token]
 g.select_starter_skills(p,v.roots('light')[:3]);p.update(inventory_ui=True,item_inventory=inv._empty(),dream_wins=['spider-dream'])
 d=gm.DREAMS[0];p.update(x=d['x'],y=d['y']);g.enter(p,100.);r=g.rooms[p['room']]
 block,sight=gm.arena_block(r),gm.arena_sight(r)
 spot=next((x,y) for x in range(-350,300,25) for y in range(-300,400,25) if not block(x,y,15,[]) and not block(x+200,y,15,[]) and sight(x,y,x+200,y) and g.boss_line(r,x,y,0)>=198)
 p.update(x=spot[0],y=spot[1])
 E=p['item_inventory']['equipped']
 def equip(slot,kind):E[slot]={'id':'fixture-'+slot,'kind':kind} if kind else None
 def m_at(dist):
  m=dict(id=901,x=p['x']+dist,y=p['y'],hp=100.,max=100.,boss=False,slow=0,theme='spider',phase=0);r['mobs']=[m];return m
 def learn(k):
  p['ranks'][k]={'power':5,'haste':0}
 def select(k):
  learn(k);p['deck']=[k,None,None,None];p['cd']={}
 def cast(k,x,y,m=None):
  g.cast(p,r,dict(spell=k,x=x,y=y,target=m['id'] if m else None),clock[0]);return k in p['cd']
 equip('hat','g2-hat-light');assert inv.gear_magic_modifiers(p,r)=={'rangePct':0,'radiusPct':7}
 select('light:spark');m=m_at(190);assert not cast('light:spark',m['x'],m['y'],m) and m['hp']==100
 equip('hand','g2-wand-light');equip('hat',None);assert inv.gear_magic_modifiers(p,r)=={'rangePct':12,'radiusPct':0}
 assert cast('light:spark',m['x'],m['y'],m) and m['hp']<100
 assert g.state(p)['me']['magicModifiers']=={'rangePct':12,'radiusPct':0}
 # Wand increases cast reach but not area radius; hat increases area radius but not reach.
 select('fire:ball');m=m_at(64.5);assert cast('fire:ball',p['x'],p['y']) and m['hp']==100
 equip('hat','g2-hat-light');p['cd']={};assert cast('fire:ball',p['x'],p['y']) and m['hp']<100
 select('fire:ball');m=m_at(200);equip('hand',None);assert not cast('fire:ball',m['x'],m['y'])
 equip('hand','g2-wand-light');assert cast('fire:ball',m['x'],m['y']) and m['hp']<100
 select('fire:flame');m=m_at(160);equip('hand',None);assert cast('fire:flame',m['x'],m['y']) and m['hp']==100
 p['cd']={};equip('hand','g2-wand-light');assert cast('fire:flame',m['x'],m['y']) and m['hp']<100
 # Beam width untouched by area affix; target 19 units lateral remains outside width18.
 ef=v.effective_stats(p,'fire:flame',5,r);assert ef['width']==18 and abs(ef['range']-168)<1e-8
 # Passive radius reacts to currently equipped hat; learned unslotted/off remains no effect.
 select('fire:crown');m=m_at(106);equip('hat',None)
 assert v.passive_rank(p,'fire:crown')==0;v.tick(g,r,[p],clock[0],.1);assert m['hp']==100
 assert v.set_passive(g,r,p,'fire:crown',True);v.tick(g,r,[p],clock[0],.1);assert m['hp']==100
 equip('hat','g2-hat-light');clock[0]+=2.1;v.tick(g,r,[p],clock[0],.1);assert m['hp']<100
 oldhp=m['hp'];equip('hat',None);clock[0]+=2.1;v.tick(g,r,[p],clock[0],.1);assert m['hp']==oldhp
 # Invalid slot/retired definitions do not contribute; clamps defensive even with hypothetical oversized affix.
 equip('hand','g2-hat-light');assert inv.gear_magic_modifiers(p,r)=={'rangePct':0,'radiusPct':0}
 equip('hand','g2-wand-light');equip('hat','g2-hat-light')
 oldw=inv.V2_ITEMS['g2-wand-light']['magicAffixes'];oldh=inv.V2_ITEMS['g2-hat-light']['magicAffixes']
 inv.V2_ITEMS['g2-wand-light']['magicAffixes']={'rangePct':100};inv.V2_ITEMS['g2-hat-light']['magicAffixes']={'radiusPct':100}
 assert inv.gear_magic_modifiers(p,r)=={'rangePct':35,'radiusPct':25}
 inv.V2_ITEMS['g2-wand-light']['magicAffixes']=oldw;inv.V2_ITEMS['g2-hat-light']['magicAffixes']=oldh
 r['gear_v2_ui']=False;assert inv.gear_magic_modifiers(p,r)=={'rangePct':0,'radiusPct':0};r['gear_v2_ui']=True
 print('PASS actual range vs radius gear geometry: point, ground placement, area, line, passive aura, gear slot validity and caps')
 # Actual server 5s passive addition guard; un/equip retains ward pulse cooldown, removal never blocked.
 learn('light:roof');learn('ice:mist');learn('light:spark')
 p['deck']=['light:spark',None,None,None];v.reconcile_passives(g,p,r)
 p['hp']=100;r['mobs']=[]
 g.loadout(p,['light:spark','light:roof',None,None]);assert p['deck'][1]=='light:roof'
 assert v.set_passive(g,r,p,'light:roof',True);v.tick(g,r,[p],clock[0],.1);assert p['v3_shield']>0;ward=p['v3_ward_ready'];ready=p['v3_loadout_ready']
 g.loadout(p,['light:spark',None,None,None]);assert p['deck'][1] is None and p['v3_shield']==0 and p['v3_ward_ready']==ward
 def step(action,**extra):
  clock[0]+=.1
  status,s=g.step(dict(token=token,seq=p['seq']+1,room=r['id'],action=action,mx=0,my=0,**extra));assert status==200
  return s
 deny=step('loadout',slots=['light:spark','ice:mist',None,None]);assert deny['message']=='passive_swap_wait' and 0<deny['passiveSwapWait']<=5 and p['deck'][1] is None
 clock[0]=ready
 yes=step('loadout',slots=['light:spark','light:roof',None,None]);assert yes['slots'][1]=='light:roof' and yes['activePassives']==[]
 assert v.set_passive(g,r,p,'light:roof',True);v.tick(g,r,[p],clock[0],.1);assert p['v3_shield']==0 and p['v3_ward_ready']==ward
 # Reward and town bypass guard, then next combat starts OFF, fresh guard.
 r['completed']=True;g.loadout(p,['light:spark','ice:mist',None,None]);assert p['deck'][1]=='ice:mist' and g.state(p)['passiveSwapWait']==0
 g.leave_dream(p,r,'exit');g.loadout(p,['light:spark','light:roof',None,None]);assert p['deck'][1]=='light:roof'
 p.update(x=d['x'],y=d['y']);g.enter(p,clock[0]);assert not v.active_passives(p) and not p.get('v3_loadout_ready')
 print('PASS 5s room clock restriction, explicit wait feedback, remove and reorder safe, no cooldown reset, reward/town/reentry unblocked')
