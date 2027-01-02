"""Paired T2 native-engine smoke, identical prepared hero policy under old/new body flag.
Censored = still fighting after 420s; not a human clear-rate estimate.
"""
from pathlib import Path
import sys,math,random
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import Game,DREAMS,arena_block,arena_sight,move
d=next(d for d in DREAMS if d['id']=='bat-dream')
skills=['fire:flame','fire:ball','dark:slice','dark:stinkbomb']
def run(seed,feature):
 clock=[100.];g=Game(clock=lambda:clock[0],rng=random.Random(seed),db_path=None)
 with g.cond:
  _,j=g.join(dict(approvedArtUi=1,bossUi=1,expansionUi=1,rangedUi=1,hazardUi=1,extendedBossUi=1,skillTreeV3Ui=1,darkSkillsRevision=1,vampireBodyUi=feature,school='dark',progression=True,passiveSlotsUi=1))
  p=g.players[j['token']];p.update(x=d['x'],y=d['y'],ranks={k:{'power':5,'haste':0} for k in skills},deck=skills[:],starter_choice=False,level=12)
  g.enter(p,clock[0]);r=g.rooms[p['room']]
  for i in range(4200):
   now=100.+i*.1;clock[0]=now;p['seen']=now
   if p['hp']<=0 or p.get('message')=='lose':return ['lose',round(i*.1,1),p['hp']]
   if r.get('completed') or p['room'] is None:return ['win' if p.get('message')!='lose' else 'lose',round(i*.1,1),p['hp']]
   collider=arena_block(r);sight=arena_sight(r);live=[m for m in r['mobs'] if m['hp']>0]
   if i%2==0:
    visible=[m for m in live if sight(p['x'],p['y'],m['x'],m['y'],r['walls'])]
    if visible:
     targets=sorted(visible,key=lambda m:math.hypot(m['x']-p['x'],m['y']-p['y']))
     for k in skills:
      if p['cd'].get(k,0)>now:continue
      m=targets[0];g.cast(p,r,dict(spell=k,x=m['x'],y=m['y'],darkSkillsRevision=1),now)
   # Fixed deterministic dodge heuristic seeks space from incoming mobs and tells;
   # no teleport, same collision, same spell runtime under both flags.
   if i%3==0:
    opts=[]
    for j in range(16):
     a=j*math.pi/8;xx=p['x']+30*math.cos(a);yy=p['y']+30*math.sin(a)
     if collider(xx,yy,10,r['walls']) or not sight(p['x'],p['y'],xx,yy,r['walls']):continue
     score=min([100]+[math.hypot(xx-m['x'],yy-m['y']) for m in live])
     score+=sum(30 if math.hypot(xx-z['x'],yy-z['y'])>z.get('r',20)+10 else -60 for z in r['warnings'])
     if r['drops'] and p['hp']<75:score-=min(math.hypot(xx-z['x'],yy-z['y']) for z in r['drops'])*.4
     opts.append((score,a))
    a=max(opts)[1] if opts else 0
   move(p,math.cos(a)*10.5,math.sin(a)*10.5,10,r['walls'],collider)
   g.combat(r,now,.1)
  return ['censored',420,p['hp']]
for i in range(6):
 s=20+i;print(s,run(s,0),run(s,1),flush=True)
