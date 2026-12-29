from pathlib import Path
import sys,random,math
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import Game,DREAMS,arena_sight,arena_block
from inventory import hurt_player
import skill_tree_v3 as v
count=0
for k,n in v.NODES.items():
 if not n['passive']:continue
 side='dark' if k.startswith('dark:') else 'light';g=Game(clock=lambda:100.,rng=random.Random(21))
 with g.cond:
  _,a=g.join(dict(school=side,progression=True,skillTreeV3Ui=1));_,b=g.join(dict(school=side,progression=True,skillTreeV3Ui=1));p=g.players[a['token']];q=g.players[b['token']]
  d=DREAMS[0];p.update(x=d['x'],y=d['y'],starter_choice=False);g.enter(p,100);r=g.rooms[p['room']];q['room']=r['id']
  block=arena_block(r);sight=arena_sight(r)
  x,y=next(( (x,y) for x in range(-200,260,20) for y in range(-250,330,20) if not block(x,y,50,[]) and sight(x,y,x+30,y)))
  p.update(x=x,y=y,hp=50,ranks={k:{'power':5,'haste':0}},deck=[None]*4,vx=20,vy=0);q.update(x=x+5,y=y,hp=50,ranks={},deck=[None]*4)
  r.update(completed=False,fx=[],skillv3_events=[]);m=dict(id=111,x=x+8,y=y,hp=10,max=100,boss=False,slow=0,theme='spider');m2=dict(id=112,x=x+20,y=y,hp=100,max=100,boss=False,slow=0,theme='spider');r['mobs']=[m,m2]
  ss=v.stats(k,5);mode=ss['mode'];v.tick(g,r,[p,q],100.,1)
  if mode=='resist':assert abs(hurt_player(p,20,ss['element'])-(p['hp']-20*(1-ss['resist']/100)))<1e-6 and hurt_player(p,20,'other')==p['hp']-20
  elif mode=='trail':v.tick(g,r,[p,q],102.,1);assert m['hp']<10
  elif mode=='iceTrail':assert m.get('frozen_until',0)>100 and m.get('v3_slow',0)==.3
  elif mode in ('pulse','rotate','golem'):assert m['hp']<10;assert mode=='pulse' or m2['hp']==100
  elif mode=='meteors':assert any(z['kind']=='meteors' for z in r['skillv3_events']);v.tick(g,r,[p,q],101.,1);assert m['hp']<10
  elif mode=='teamResist':assert abs(hurt_player(q,20)-(q['hp']-18.4))<1e-6
  elif mode=='weaponProc':v.weapon_proc(g,r,p,m,100);assert abs(m['hp']-(10-13/25))<1e-6
  elif mode=='selfHeal':assert p['hp']>50 and q['hp']==50
  elif mode=='bonusHeal':v._heal(g,r,p,q,10,100);assert abs(q['hp']-61.6)<1e-6
  elif mode=='healAura':assert p['hp']==q['hp']==51.5
  elif mode=='teamWard':assert p['v3_shield']==q['v3_shield']==10
  elif mode=='teamHealBonus':v._heal(g,r,q,p,10,100);assert p['hp']==61
  elif mode=='teamDamage':assert v.damage_multiplier(g,r,q,m,100)[0]==1.12
  elif mode=='lowHpDamage':assert v.damage_multiplier(g,r,p,m,100)[0]==1.15 and v.damage_multiplier(g,r,p,m2,100)[0]==1
  elif mode=='lifePassive':v.damage_passives(p,10,100);assert p['hp']==56;v.damage_passives(p,10,101);assert p['hp']==56
  elif mode=='teamLowHpDamage':assert v.damage_multiplier(g,r,q,m,100)[0]==1.08 and v.damage_multiplier(g,r,q,m2,100)[0]==1
  elif mode=='teamPromise':q['hp']=25;v.tick(g,r,[p,q],101,1);assert q['v3_shield']==14
  else:raise AssertionError((k,mode))
 print(k,mode,'PASS');count+=1
assert count==24
print('PASS all 24 passive effects with actual HP/status/target/trigger assertions')