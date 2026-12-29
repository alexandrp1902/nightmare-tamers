import collections,random,sys,json,hashlib
from pathlib import Path
root=Path(__file__).resolve().parents[1];sys.path.insert(0,str(root/'server'))
from game import Game,DREAMS
manifest=json.loads((root/'client/approved-art/manifest.json').read_text())
for p,h in manifest['hashes'].items():assert hashlib.sha256((root/'client/approved-art'/p).read_bytes()).hexdigest()==h
for d in DREAMS:
 now=[100.];g=Game(clock=lambda:now[0],rng=random.Random(37))
 with g.cond:
  status,q=g.join(dict(bossUi=1,expansionUi=1,schoolUi=1,rangedUi=1,extendedBossUi=1));assert status==200
  p=g.players[q['token']];p.update(x=d['x'],y=d['y']);g.enter(p,now[0]);r=g.rooms[p['room']]
  counts=collections.Counter()
  for _ in range(100):
   m=g.make_mob(r,p,False,5,now[0],placement=dict(x=p['x']+180,y=p['y']+180))
   role=m['role'];counts[role]+=1;s=g.mob_snapshot(r,m,now[0]);assert bool(s.get('ranged'))==(role=='ranged');assert bool(s.get('elite'))==(role=='elite');assert 0<=m['pursuit_role']<=4
  assert set(counts)=={'normal','ranged','elite'},(d['id'],counts)
  print(d['id'],dict(counts))
print('PASS exact approved asset hashes and 700 actual mob constructions/snapshots')
