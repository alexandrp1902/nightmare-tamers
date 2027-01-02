"""Actual collision/target checks, exact ordinary T4 size and old boss timing."""
import random,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import Game,DREAMS,arena_block,arena_sight,boss_windup,blocked
from mob_geometry import mob_body_radius,mob_body_scale,mob_hit_pad,spawn_body_pad
from skill_tree_v3 import _mobs
from inventory import _in_reach
d=next(d for d in DREAMS if d['id']=='bone-dream')
clock=[100.]
g=Game(clock=lambda:clock[0],rng=random.Random(17))
with g.cond:
 _,j=g.join(dict(approvedArtUi=1,bossUi=1,expansionUi=1,skillTreeV3Ui=1,darkSkillsRevision=1,extendedBossUi=1,hazardUi=1))
 p=g.players[j['token']];p.update(x=d['x'],y=d['y'])
 g.enter(p,clock[0]);r=g.rooms[p['room']]
 x,y=next((x,y) for x in range(-380,580,24) for y in range(-500,1020,24) if all(not blocked(x+i,y,30) for i in (0,24,53,80)))
 p.update(x=x,y=y,hp=100,inv=0,shield=0)
 r.update(spawn=1e9,med=1e9,hazard_at=1e9)
 def mob(theme='bone',elite=False,boss=False,x=x+53,y=y):
  m=g.make_mob(r,p,boss,1,clock[0]);m.update(theme=theme,boss=boss,x=x,y=y,elite=elite,ranged=False,hp=10,max=10);m.pop('emerge_until',None);m.pop('grave',None);return m
 for theme in ('bone','zombie','skeleton','mirror','alien'):
  assert mob_body_radius(mob(theme))==10.5
  assert mob_body_scale(mob(theme))==1.5
  assert mob_body_radius(mob(theme,True))==7
  assert mob_body_radius(mob(theme,False,True))==7
 assert all(mob_body_radius(mob(z))==7 for z in ('spider','bat','snake','book','ghost','hand'))
 assert spawn_body_pad(r)==3.5 and boss_windup(6,r)==6 and boss_windup(6)==4
 # Active ordinary body is hittable at an edge that an elite/boss isn't.
 ordinary,zombie,elite,boss=mob(),mob('zombie'),mob(elite=True),mob(boss=True)
 r['mobs']=[ordinary,zombie,elite,boss]
 assert {m['id'] for m in _mobs(r,p,clock[0],radius=50)}=={ordinary['id'],zombie['id']}
 assert {m['id'] for m in _in_reach(r,p,50,arena_sight(r),clock[0])}=={ordinary['id'],zombie['id']}
 # A direct contact at 24 units is newly within the ordinary mob body.
 r['mobs']=[mob(x=x+24)];before=p['hp'];g.combat(r,clock[0],0);assert p['hp']<before
 p.update(hp=100,inv=0,shield=0);r['mobs']=[mob('spider',x=x+24)]
 g.combat(r,clock[0],0);assert p['hp']==100
 # Push against a real temporary wall: larger body stops earlier; no overlap.
 r['walls']=[dict(id=999,x=x+20,y=y,rect=(x+20,y-10,10,20),end=clock[0]+100)]
 a,b=mob(x=x),mob('spider',x=x)
 g.push_mob(r,a,1,0,16);g.push_mob(r,b,1,0,16)
 assert a['x']<b['x'] and not arena_block(r)(a['x'],a['y'],mob_body_radius(a),r['walls'])
 # A reserved marker requires full grown footprint and remains an exact birth.
 r.update(mobs=[],walls=[],spawn=clock[0]+1.5);g.prepare_spawn_wave(r,[p],1,1,clock[0]);assert r['spawn_warnings']
 marks={(z['x'],z['y']) for z in r['spawn_warnings']}
 assert all(not arena_block(r)(xx,yy,16.5,r['walls']) for xx,yy in marks)
 g.release_spawn_wave(r,[p],1,r['spawn']);assert {(m['x'],m['y']) for m in r['mobs']}==marks
# Actual later rounds reserve the same full grown footprint, not just T4.
for theme in ('mirror','alien'):
 d=next(d for d in DREAMS if d['theme']==theme)
 g=Game(clock=lambda:clock[0],rng=random.Random(17))
 with g.cond:
  _,j=g.join(dict(approvedArtUi=1,bossUi=1,expansionUi=1,rangedUi=1))
  p=g.players[j['token']];p.update(x=d['x'],y=d['y']);g.enter(p,clock[0]);r=g.rooms[p['room']]
  p.update(x=x,y=y,hp=100);r['med']=1e9
  assert spawn_body_pad(r)==3.5
  r['spawn']=clock[0]+1.5;g.prepare_spawn_wave(r,[p],1,1,clock[0]);assert r['spawn_warnings']
  marks={(z['x'],z['y']) for z in r['spawn_warnings']}
  assert all(not arena_block(r)(xx,yy,16.5,r['walls']) for xx,yy in marks)
  g.release_spawn_wave(r,[p],1,r['spawn'])
  assert {(m['x'],m['y']) for m in r['mobs']}==marks
  assert all(mob_body_radius(m)==10.5 for m in r['mobs'])
  for m in r['mobs']:
   before=(m['hp'],m['max'],m['s'])
   assert mob_body_radius(m)==10.5 and (m['hp'],m['max'],m['s'])==before
print('PASS exact 1.5 ordinary skeleton/zombie/imp, mirror/footballer, alien bodies, unaffected boss/elite, V3/gear edge targeting, contact, wall push, reserved spawn in T4–6 and original T4 boss tell')
