import math,random,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import Game,DREAMS,arena_block,arena_sight,arena_bounds
kinds={'spider':'stinger','bat':'beam','snake':'venom','bone':'ember','mirror':'ball','alien':'orb','school':'chalk'}
for dream in DREAMS:
 now=[100.];g=Game(clock=lambda:now[0],rng=random.Random(29))
 with g.cond: _,s=g.join(dict(bossUi=1,expansionUi=1,schoolUi=1,rangedUi=1,approvedArtUi=1,extendedBossUi=1))
 p=g.players[s['token']];p.update(x=dream['x'],y=dream['y'])
 with g.cond: g.enter(p,now[0])
 r=g.rooms[p["room"]]
 collider,sight=arena_block(r),arena_sight(r);B=arena_bounds(r)
 spot=next(( (x,y) for y in range(int(B['u'])+48,int(B['d'])-48,24) for x in range(int(B['l'])+48,int(B['r'])-210,24) if not collider(x,y,18,[]) and not collider(x+120,y,18,[]) and sight(x,y,x+120,y,[]) ),None)
 assert spot,dream['theme']
 x,y=spot;p.update(x=x+100,y=y,hp=100,inv=0,shield=0)
 m=dict(id=1,x=x,y=y,ranged=True,ranged_ready=0)
 assert g.ranged_turn(r,m,p,100,True,100,3);assert not r.get('shots')
 aim=m['ranged_aim'];p['y']+=26
 assert g.ranged_turn(r,m,p,100,True,100.7,3)
 o=r['shots'][0];assert o['kind']==kinds[dream['theme']];assert o['vy']==0
 assert m.get('ranged_aim') is None
 assert len(r['shots'])==1
 g.ranged_shots(r,[p],100.71,.1,collider);assert p['hp']==100
 if o['kind']=='beam':
  p['y']=y;g.ranged_shots(r,[p],100.82,.1,collider);hp=p['hp'];assert hp<100
  p['inv']=0;g.ranged_shots(r,[p],100.93,.1,collider);assert p['hp']==hp
  assert o['length']<=190
  # Old client compatibility preserves original generic projectile.
  r['approved_art_ui']=False;m.pop('ranged_fire',None);m['ranged_aim']=(x+100,y,101)
  g.ranged_turn(r,m,p,100,True,101,3);assert r['shots'][-1]['kind']=='bolt';r['approved_art_ui']=True
 else:
  assert math.isclose(math.hypot(o['vx'],o['vy']),168)
  p.update(x=x+55,y=y,inv=0)
  g.ranged_shots(r,[p],101.,.3,collider);assert p['hp']<100
 # Actual elite delayed narrow target area, opposite flank and no immediate harm.
 p.update(x=x+21,y=y,hp=100,inv=0,shield=0)
 e=dict(id=2,x=x,y=y,elite=True)
 assert g.elite_turn(r,e,p,21,True,[p],105.,3);assert p['hp']==100
 p['y']+=24;g.elite_turn(r,e,p,31,True,[p],105.53,3);assert p['hp']==100
 p['y']=y;g.elite_turn(r,e,p,21,True,[p],107.,3)
 g.elite_turn(r,e,p,21,True,[p],107.53,3);assert p['hp']<100
 print(dream['theme'],o['kind'],'PASS')
print('PASS seven actual ranged attacks, delayed fixed direction, one-hit beam, legacy projectile, seven elite dodge/strike')
