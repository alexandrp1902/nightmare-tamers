"""Measured passive balance contract; author fixtures only."""
from pathlib import Path
import sys,random,json,math
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
import game as gm,skill_tree_v3 as v,inventory as inv
B=v.PASSIVE_BALANCE
assert len(B['profiles'])==24 and set(B['profiles'])=={k for k,n in v.NODES.items() if n['passive']}
raw=(Path(__file__).resolve().parents[1]/'client/passive-balance-v1.js').read_text().strip()
assert json.loads(raw.removeprefix('globalThis.NightmarePassiveBalanceV1=').removesuffix(';'))==B
assert B['referenceSpellDps']==[39.4,48.4333,57.4667,66.1667,74.5333]
for k in B['profiles']:
 for rr in range(1,6):
  ss=v.stats(k,rr)
  for field,vals in B['profiles'][k].items():assert ss[field]==(vals[rr-1] if isinstance(vals,list) else vals)
clock=[100.]
g=gm.Game(clock=lambda:clock[0],rng=random.Random(31),db_path=None)
with g.cond:
 def player():
  _,j=g.join(dict(school='light',progression=True,skillTreeV3Ui=1,darkSkillsRevision=1,passiveSlotsUi=1,gearV2Ui=1,lootUi=1,gearFxUi=1))
  p=g.players[j['token']];g.select_starter_skills(p,v.roots('light')[:3]);p['inventory_ui']=True;p['item_inventory']=inv._empty()
  return p
 p=player();q=player();d=gm.DREAMS[0];p.update(x=d['x'],y=d['y']);g.enter(p,100.);r=g.rooms[p['room']]
 q.update(room=r['id'],x=p['x']+5,y=p['y'],hp=50)
 def equip(p,slot,kind):p['item_inventory']['equipped'][slot]={'id':slot,'kind':kind}
 equip(q,'cloak','g2-cloak-dark')
 p.update(ranks={'light:banner':{'power':5,'haste':0}},deck=['light:banner',None,None,None])
 assert v.set_passive(g,r,p,'light:banner',True)
 m=dict(id=999,x=p['x']+8,y=p['y'],hp=100,max=100,boss=False,slow=0,theme='spider');r['mobs']=[m]
 g.damage_mobs(p,r,[m],lambda _:1,0,100.);assert abs(m['hp']-98.82)<1e-9 # 18% not 18%+10%, not compounded
 p['ranks']['light:banner']['power']=1;m['hp']=100;g.damage_mobs(p,r,[m],lambda _:1,0,100.);assert abs(m['hp']-98.9)<1e-9 # gear stronger
 # Combined armor+passive resistance capped at 30%, shield remains separate.
 equip(p,'body','g2-body-dark');equip(p,'hat','g2-hat-light');equip(p,'cloak','g2-cloak-fire')
 p.update(hp=100,ranks={'ice:veil':{'power':5,'haste':0}},deck=['ice:veil',None,None,None]);v.reconcile_passives(g,p,r);v.set_passive(g,r,p,'ice:veil',True)
 assert inv.armor_points(p)+v.stats('ice:veil',5)['resist']>30
 assert inv.hurt_player(p,100)==30 # 100HP minus 70 damage
 # Same-stat gear heal pulse chooses strongest owner even if weaker iterates first.
 equip(q,'body','g2-body-light');p.update(hp=50);q.update(hp=50)
 inv._new_passives(g,r,p,p['item_inventory']['equipped'],[p,q],100.,lambda *a:True)
 inv._new_passives(g,r,q,q['item_inventory']['equipped'],[p,q],100.,lambda *a:True)
 assert p['hp']==54 and q['hp']==54,(p['hp'],q['hp'])
 # Reserve+refill cap across skills+gear, bounded target budgets, no activation refresh.
 rate=B['referenceSpellDps'][4]*B['autonomousRate']/25;cap=rate*B['autonomousBurstSeconds']
 p.pop('v3_autonomous_budget',None);p.pop('v3_autonomous_total',None)
 total=0
 for i in range(301):
  now=200+i*.1
  total+=v.limit_autonomous(p,m,100,now)
 assert abs(total-(cap+30*rate))<1e-6,(total,cap+30*rate)
 p.pop('v3_autonomous_budget',None);p.pop('v3_autonomous_total',None)
 total=0
 for i in range(301):
  for mid in range(10):total+=v.limit_autonomous(p,{'id':mid},100,300+i*.1)
 assert abs(total-3*(cap+30*rate))<1e-6
 p['hp']=10;p.pop('v3_passive_heal_budget',None)
 assert v.passive_heal(p,100,400)==10 and v.passive_heal(p,100,400)==0 and v.passive_heal(p,100,401)==2
 print('PASS identical 24x5 shared table, strongest cross-source skill/gear damage, additive reduction cap, strongest gear heal, auto per-target/global sustained caps, heal cap')
