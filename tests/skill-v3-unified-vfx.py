"""Integrated natural VFX DTO must follow actual activated/radius-bounded mechanics."""
from pathlib import Path
import sys,random
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
import game as gm,skill_tree_v3 as v
clock=[100.]
g=gm.Game(clock=lambda:clock[0],rng=random.Random(41),db_path=None)
with g.cond:
 _,j=g.join(dict(school='light',progression=True,skillTreeV3Ui=1,darkSkillsRevision=1,passiveSlotsUi=1,lootUi=1,gearV2Ui=1,gearFxUi=1));p=g.players[j['token']]
 g.select_starter_skills(p,v.roots('light')[:3]);d=gm.DREAMS[0];p.update(x=d['x'],y=d['y'],dream_wins=['spider-dream']);g.enter(p,100.);r=g.rooms[p['room']]
 import inventory as inv
 p['inventory_ui']=True;p['item_inventory']=inv._empty();p['item_inventory']['equipped'].update(hand={'id':'wand-a','kind':'g2-wand-light'},hat={'id':'hat-a','kind':'g2-hat-light'})
 block,sight=gm.arena_block(r),gm.arena_sight(r)
 x,y=next((x,y) for x in range(-350,300,25) for y in range(-300,400,25) if not block(x,y,15,[]) and not block(x+200,y,15,[]) and sight(x,y,x+200,y) and g.boss_line(r,x,y,0)>=198)
 p.update(x=x,y=y)
 def prepare(k,dist):
  p['ranks'][k]={'power':5,'haste':0};p['deck']=[k,None,None,None];p['cd']={};v.reconcile_passives(g,p,r)
  r.update(completed=False,fx=[],v3_visual_packets=[],skillv3_events=[],walls=[])
  m=dict(id=911,x=x+dist,y=y,hp=100.,max=100.,boss=False,slow=0,theme='spider',phase=0);r['mobs']=[m];return m
 m=prepare('fire:crown',106);v.tick(g,r,[p],100.,.1);assert m['hp']==100 and not r['fx'] and not v.visuals(r,100.)
 assert v.set_passive(g,r,p,'fire:crown',True);v.tick(g,r,[p],100.,.1)
 assert m['hp']<100;f=r['fx'][-1]
 assert f['spell']=='fire:crown' and f['vfxPhase']=='pulse' and abs(f['radius']-3.2*32*1.07)<1e-8 and f['vfxPoints']==[[round(m['x'],2),round(m['y'],2)]]
 aura=v.actors(r,[p],100.)['auras'][0];assert aura['radius']==f['radius']
 # A same-ID event from somebody else survives own cancellation.
 other=dict(id=999,caster=123,spell='fire:crown',at=0)
 r['fx'].append(other);assert v.set_passive(g,r,p,'fire:crown',False)
 assert r['fx']==[other] and not v.actors(r,[p],100.)['auras'] and not v.learned(p)
 m=prepare('fire:seal',80)
 assert v.set_passive(g,r,p,'fire:seal',True);v.tick(g,r,[p],101.,.1)
 assert any(z['kind']=='meteors' for z in r['skillv3_events']) and r['fx'][-1]['warning']>0
 assert v.set_passive(g,r,p,'fire:seal',False);assert not r['skillv3_events'] and not r['fx']
 v.tick(g,r,[p],102.,.1);assert m['hp']==100 and not v.visuals(r,102.)
 m=prepare('fire:ball',64.5)
 assert v.cast(g,r,p,'fire:ball',dict(x=x,y=y),103.);f=r['fx'][-1]
 assert m['hp']<100 and abs(f['radius']-1.95*32*1.07)<1e-8 and f['vfxPoints']==[[round(m['x'],2),round(m['y'],2)]]
 m=prepare('fire:flame',160);assert v.cast(g,r,p,'fire:flame',dict(x=x+160,y=y),104.);f=r['fx'][-1]
 assert m['hp']<100 and abs(f['x']-x-168)<1e-6 and f['vfxHalfWidth']==18 and f['vfxOrigin']==(x,y)
 snap=g.state(p);assert snap['me']['magicModifiers']=={'rangePct':12,'radiusPct':7} and snap['activePassives']==[]
 print('PASS integrated actual activation/no proc, hat-scaled pulse + actor + AoE DTO, wand beam endpoint/not width, cancelled meteor no impact, owner-scoped visual removal')
