"""Exact authoritative dark spell mechanics; in-memory synthetic characters only."""
import sys,math,random,time
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
import game as gm,skill_tree_v3 as v
clock=[100.]
g=gm.Game(clock=lambda:clock[0],rng=random.Random(27),db_path=None)
with g.cond:
 _,j=g.join(dict(school='dark',progression=True,skillTreeV3Ui=1,darkSkillsRevision=1,passiveSlotsUi=1,bossUi=1));p=g.players[j['token']]
 g.select_starter_skills(p,v.roots('dark')[:3]);d=gm.DREAMS[0];p.update(x=d['x'],y=d['y']);g.enter(p,100.);r=g.rooms[p['room']]
 _,j=g.join(dict(school='dark',progression=True,skillTreeV3Ui=1,darkSkillsRevision=1));q=g.players[j['token']];q['room']=r['id']
 sight,block=gm.arena_sight(r),gm.arena_block(r);B=gm.arena_bounds(r)
 x,y=next((x,y) for x in range(int(B['l'])+50,int(B['r'])-370,10) for y in range(int(B['u'])+50,int(B['d'])-50,10) if not any(block(x+i,y,12,[]) for i in range(0,361,20)) and sight(x,y,x+360,y))
 def mob(i,dx,dy=0,hp=100):
  return dict(id=i,x=x+dx,y=y+dy,hp=hp,max=hp,boss=False,slow=0,theme='spider',phase=0)
 def setup(k,rank,targets):
  p.update(x=x,y=y,hp=100,cd={},deck=[k,None,None,None],ranks={k:{'power':rank,'haste':0}},v3_echo=0,v3_ready={},v3_active_passives=set())
  q.update(x=x,y=y,hp=100,cd={},deck=[None]*4,ranks={},v3_echo=0,v3_ready={})
  r.update(completed=False,warnings=[],fx=[],walls=[],skillv3_events=[],v3_visual_packets=[],v3_decoys=[],v3_revive_ready=0,mobs=targets,orbs=[],kills=0)
  return targets
 def cast(k,now=101,**kw):
  g.cast(p,r,dict(spell=k,darkSkillsRevision=1,x=x+45,y=y,**kw),now);assert k in p['cd']
 def tick(now):
  clock[0]=now;v.tick(g,r,[p,q],now,.1)
 def close(a,b):assert math.isclose(a,b,rel_tol=1e-9,abs_tol=1e-9),(a,b)
 for rank in (1,5):
  a,b,c,e,far=setup('dark:black',rank,[mob(8,35),mob(3,35),mob(6,115),mob(7,195),mob(9,330)])
  cast('dark:black',target=9)
  hits=v.stats('dark:black',rank)['damage']/v.HP_UNIT
  close(100-b['hp'],hits);close(100-a['hp'],hits*.7);close(100-c['hp'],hits*.7);close(100-e['hp'],hits*.49);close(far['hp'],100)
  packet=r['fx'][-1];assert len(packet['vfxLinks'])==4 and packet['vfxLinks'][0]==(x,y,x+35,y)
  assert r['fx'][-1]['targets']==[3,8,6,7]
  # Direct poison follows moving target; targets at cast coordinates are untouched.
  a,b=setup('dark:sticky',rank,[mob(1,35),mob(2,65)])
  cast('dark:sticky',target=2);total=v.stats('dark:sticky',rank)['damage']/v.HP_UNIT
  assert b['hp']==100 and a['hp']==100
  p.update(x=x-500,y=y-500)
  for i in range(1,6):
   b['x']=x+100+i*10;b['y']=y+i*3
   tick(101+i-.01);close(b['hp'],100-total*(i-1)/5)
   tick(101+i);close(b['hp'],100-total*i/5)
   assert v.visuals(r,101+i)[-1]['x']==b['x']
  tick(107);close(b['hp'],100-total);assert not r['skillv3_events'] and not v.zones(r,107)
  assert a['hp']==100
  # Actual kill credit, orb at moved mob position, not caster position.
  a,=setup('dark:sticky',rank,[mob(1,35,hp=total*.95)])
  before=p['kills'];cast('dark:sticky',target=1);p['x']=x-300
  for i in range(1,6):a['x']=x+90+i*10;tick(101+i)
  assert a['hp']<=0 and p['kills']==before+1 and r['kills']==1 and len(r['orbs'])==1 and r['orbs'][0]['x']==a['x']
  # Cloud lands later, stationary and crossing entrant infected, outside never.
  a,b,c,e=setup('dark:stinkbomb',rank,[mob(1,45),mob(2,150),mob(3,165),mob(4,250)])
  cast('dark:stinkbomb',target=4)
  tick(101.54);assert not a.get('v3_poison') and not v.zones(r,101.54)
  tick(101.55);assert len(a.get('v3_poison',{}))==1
  assert any(z['kind']=='poisonCloud' for z in v.zones(r,101.55))
  b['x']=x+55;tick(102);b['x']=x+170
  a['x']=x+160;tick(102.55);a['x']=x+45;tick(103);a['x']=x+180
  c['x']=x+55;tick(105.95);c['x']=x+180
  total=v.stats('dark:stinkbomb',rank)['damage']/v.HP_UNIT
  tick(106.05);assert not any(z['kind']=='poisonCloud' for z in v.zones(r,106.05))
  for when in (106.55,107,108,109,110,111):tick(when)
  for m in (a,b,c):close(m['hp'],100-total)
  assert e['hp']==100 and not r['skillv3_events']
 # Cloud can't overwrite direct poison, direct recast refreshes own only.
 a,=setup('dark:sticky',5,[mob(1,45)])
 p['deck']=['dark:sticky','dark:stinkbomb',None,None];p['ranks']['dark:stinkbomb']={'power':1,'haste':0}
 cast('dark:sticky',target=1);cast('dark:stinkbomb',now=101.1,target=1)
 tick(101.65);assert len(a.get('v3_poison',{}))==1
 for when in (102,103,104,105,106,107):tick(when)
 close(a['hp'],100-70/25);assert not r['skillv3_events']
 # Echo is consumed at poison cast (one amplified five-tick effect, no sixth tick).
 a,=setup('dark:sticky',5,[mob(1,45)])
 p['v3_echo']=50;cast('dark:sticky',target=1);assert not p.get('v3_echo')
 tick(106);close(a['hp'],100-105/25);tick(107);close(a['hp'],100-105/25)
 # Two casters retain independent ownership, and dead caster's remaining poison cancels.
 a,=setup('dark:sticky',5,[mob(1,45)])
 q.update(deck=['dark:sticky',None,None,None],ranks={'dark:sticky':{'power':1,'haste':0}})
 cast('dark:sticky',target=1);assert v.cast(g,r,q,'dark:sticky',dict(target=1),101.)
 tick(102);close(a['hp'],100-(70+40)/125)
 p['hp']=0;tick(103);close(a['hp'],100-(70+2*40)/125)
 # Echo retains original hop ratio when first target dies before the echo.
 a,b=setup('dark:black',5,[mob(1,35,hp=.1),mob(2,115)])
 p['v3_echo']=50;cast('dark:black');assert a['hp']<=0
 before=b['hp'];tick(101.22);close(before-b['hp'],55/25*.7*.5)
 # The authoritative per-mob timer is independent of full generic event queue.
 a,=setup('dark:stinkbomb',5,[mob(1,45)])
 cast('dark:stinkbomb');cloud=r['skillv3_events'][0]
 dummy=dict(owner=p['id'],k='dark:stinkbomb',kind='decoy',at=120,end=125,spec={})
 r['skillv3_events']=[*[dict(dummy) for _ in range(399)],cloud]
 tick(101.55);assert a['id'] in cloud['hit'] and p['id'] in a['v3_poison'] and len(r['skillv3_events'])==400
 # 12 casters × 90 living mobs = 1080 independent statuses. All visible
 # through recipient snapshots, without 5-point or 400-event truncation.
 targets=setup('dark:stinkbomb',1,[mob(i,32+i%5,dy=i%3) for i in range(90)])
 casters=[p,q]
 for i in range(10):
  _,j=g.join(dict(school='dark',progression=True,skillTreeV3Ui=1,darkSkillsRevision=1));h=g.players[j['token']];h['room']=r['id'];casters.append(h)
 for h in casters:
  h.update(x=x,y=y,hp=100,cd={},deck=['dark:stinkbomb',None,None,None],ranks={'dark:stinkbomb':{'power':1,'haste':0}})
  assert v.cast(g,r,h,'dark:stinkbomb',dict(x=x+45,y=y),101.)
 r['skillv3_events'].extend(dict(dummy) for _ in range(388))
 def crowded_tick(now):clock[0]=now;v.tick(g,r,casters,now,.1)
 crowded_tick(101.55)
 assert sum(len(m['v3_poison']) for m in targets)==1080 and len(r['skillv3_events'])==400
 snap=g.state(p);status=[z for z in snap['room']['skillV3Zones'] if z['kind']=='poison'];assert len(status)==90 and {z['mob'] for z in status}=={m['id'] for m in targets}
 # Snapshot after moving all mobs (also the reconnect view) follows every ID.
 for m in targets:m['x']+=150;m['y']+=12
 crowded_tick(101.65)
 status=[z for z in g.state(q)['room']['skillV3Zones'] if z['kind']=='poison'];assert len(status)==90 and all(z['x']==next(m['x'] for m in targets if m['id']==z['mob']) for z in status)
 for i in range(1,6):crowded_tick(101.55+i)
 for m in targets:close(m['hp'],100-12*30/25);assert not m.get('v3_poison')
 assert not [z for z in g.state(p)['room']['skillV3Zones'] if z['kind']=='poison']
 print('1080 simultaneous per-caster statuses, 90 complete moving/reconnect snapshot mobs, exact damage, 400 generic events unaffected')
 for h in casters[2:]:h['room']=None
 # Maximum normal room population (12 heroes = 90 mobs), no truncation.
 targets=setup('dark:black',5,[mob(i,30+i%6*24,i//6%4*3) for i in range(90)])
 start=time.perf_counter();cast('dark:black');elapsed=(time.perf_counter()-start)*1000
 assert len(r['fx'][-1]['vfxLinks'])==90 and all(m['hp']<100 for m in targets)
 print('90 chained targets actual server cast ms',round(elapsed,3))
 # Dynamic projectile cover breaks links, not merely arrow direction.
 a,b=setup('dark:black',5,[mob(1,35),mob(2,115)])
 r['walls']=[dict(id=4,rect=(x+75,y-30,12,60),end=110,kind='stoneWall')]
 cast('dark:black');assert a['hp']<100 and b['hp']==100
 # Old client can't mutate the changed skills/cast, no rank/deck/points touched.
 a,=setup('dark:sticky',5,[mob(1,45)])
 p['hp']=100;p['dark_skills_revision']=False;p['cd']={};prior=(p['ranks'].copy(),p['deck'][:],p['points'])
 g.cast(p,r,dict(spell='dark:sticky',target=1),104);assert not p['cd'] and p['message']=='dark_skills_update_required'
 assert prior==(p['ranks'],p['deck'],p['points'])
 print('PASS ranks1/5 curse BFS tie/bridge/beyond initial reach/disconnected, authoritative links, 5 poison ticks, target movement, kill attribution and orb, delayed cloud stationary/crossing/late entrant, overlap, echo, two casters/death, revision gate')
