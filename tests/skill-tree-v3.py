import sys,pathlib,random,math,json
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/'server'))
import skill_tree_v3 as v
from game import Game,DREAMS,arena_sight,arena_block
assert len(v.NODES)==89 and len(v.R)==89
for side in ('light','dark'):
 g=Game(clock=lambda:100.,rng=random.Random(27))
 with g.cond:
  _,j=g.join(dict(school=side,progression=True,skillTreeV3Ui=1,darkSkillsRevision=1,bossUi=1,rangedUi=1));p=g.players[j['token']]
  assert p['points']==3 and p['ranks']=={}
  roots=v.roots(side);g.select_starter_skills(p,roots[:3]);assert p['points']==0
  p['points']=1000
  # Opposite faction, locked convergence and haste attempts cannot spend points.
  before=p['points'];g.train(p,dict(spell='light:banner' if side=='dark' else 'dark:promise',upgrade='power'));assert p['points']==before
  g.train(p,dict(spell='fire:rift',upgrade='power'));assert p['points']==before
  g.train(p,dict(spell=roots[0],upgrade='haste'));assert p['points']==before
  for k in v.NODES:
   if not v.allowed(side,k):continue
   for i in range(v.rank(p,k),5):g.train(p,dict(spell=k,upgrade='power'))
   assert v.rank(p,k)==5,k
   old=p['points'];g.train(p,dict(spell=k,upgrade='power'));assert p['points']==old
   if v.NODES[k]['passive']:
    old=p['deck'][:];g.loadout(p,[k,None,None,None]);assert p['deck']==old
  print(side,'PASS prerequisites AND, faction, cap, fixed rank, passive slot exclusion')
  d=DREAMS[0];p.update(x=d['x'],y=d['y']);g.enter(p,100.);r=g.rooms[p['room']]
  _,qj=g.join(dict(school=side,progression=True,skillTreeV3Ui=1,darkSkillsRevision=1));q=g.players[qj['token']];q['room']=r['id']
  # Locate a large clear area for actual map collision.
  sight=arena_sight(r);block=arena_block(r);spot=next(( (x,y) for x in range(-200,300,25) for y in range(-250,340,25) if not block(x,y,65,[]) and not block(x+65,y,40,[]) and sight(x,y,x+65,y)),None);assert spot
  x,y=spot
  for k in v.NODES:
   if not v.allowed(side,k) or v.NODES[k]['passive']:continue
   p.update(x=x,y=y,hp=100,cd={},deck=[k,None,None,None],ranks={k:{'power':5,'haste':0}},v3_echo=0,v3_ready={});q.update(x=x+20,y=y+10,hp=40,inv=0,shield=0,slow_until=110.,v3_shield=0,v3_shield_until=0,v3_active_resist=(0,0))
   r.update(completed=False,warnings=[],fx=[],walls=[],skillv3_events=[],v3_decoys=[],v3_revive_ready=0)
   r['mobs']=[dict(id=123,x=x+50,y=y,hp=100,max=100,boss=False,slow=0,theme='spider')]
   if v.R[k]['mode']=='revive':q['hp']=0
   g.cast(p,r,dict(spell=k,darkSkillsRevision=1,x=x+50,y=y,target=123,ally=q['id']),101.);ok=k in p['cd']
   if not ok and v.R[k]['mode'] in ('stoneWall','thornWall','grove'):
    from game import arena_bounds
    B=arena_bounds(r)
    for xx in range(int(B['l'])+120,int(B['r'])-120,32):
     if ok:break
     for yy in range(int(B['u'])+120,int(B['d'])-120,32):
      if block(xx+50,yy,10,[]) or block(xx,yy,15,[]):continue
      p.update(x=xx+50,y=yy);r['mobs'][0].update(x=xx+150,y=yy)
      g.cast(p,r,dict(spell=k,darkSkillsRevision=1,x=xx,y=yy,target=123,ally=q['id']),101.);ok=k in p['cd']
      if ok:break
   assert ok,(k,v.R[k]);assert p['cd'][k]>101
   mode=v.R[k]['mode'];assert abs(p['cd'][k]-101-v.stats(k,5)['cd'])<1e-8
   if mode in ('stoneWall','thornWall','grove'):assert r['walls']
   if mode=='decoy':assert r['v3_decoys']
   if mode=='echo':assert p['v3_echo']==v.stats(k,5)['echo']
   if mode in ('shieldTarget','shieldArea'):assert q['v3_shield']>0 or p['v3_shield']>0
   if mode=='cleanse':assert q['slow_until']==101
   if mode=='resistArea':assert q['v3_active_resist'][0]>0
   if mode=='blink':assert (p['x'],p['y'])!=(x,y)
   mob=r['mobs'][0]
   for i in range(1,81):v.tick(g,r,[p,q],101.+i*.1,.1)
   if mode in ('target','line','targetTicks','chain','area','areaTicks','selfArea','curseChain','poison','poisonCloud'):assert mob['hp']<100 or mode=='selfArea' and v.stats(k,5).get('radius',0)<50/v.METRE,(k,mob['hp'])
   if mode in ('healTarget','healTargetTicks','healAreaTicks'):assert q['hp']>40,k
   if mode=='revive':assert q['hp']==v.stats(k,5)['revive'] and r['v3_revive_ready']>=161
   if k=='earth:root':assert mob.get('v3_root_until',0)>101 and mob.get('frozen_until',0)==0
   if k=='ice:still':assert mob.get('frozen_until',0)>101
   if k=='dark:price':assert p['hp']==92
   print(k,'PASS')
  print(side,'active runtime execution PASS')