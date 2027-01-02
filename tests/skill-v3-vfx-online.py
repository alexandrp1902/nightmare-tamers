"""Visual envelopes must describe actual V3 outcomes without changing gameplay IDs."""
from pathlib import Path
import sys,random
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import Game,DREAMS,arena_sight,arena_block
import skill_tree_v3 as v

clock=[100.]
g=Game(clock=lambda:clock[0],rng=random.Random(22))
with g.cond:
 _,joined=g.join(dict(school='light',progression=True,skillTreeV3Ui=1,darkSkillsRevision=1,bossUi=1))
 p=g.players[joined['token']];d=DREAMS[0]
 p.update(x=d['x'],y=d['y'],starter_choice=False);g.enter(p,100.)
 r=g.rooms[p['room']]
 clear=arena_block(r);sight=arena_sight(r)
 x,y=next((x,y) for x in range(-200,320,25) for y in range(-250,380,25) if not clear(x,y,50,[]) and sight(x,y,x+45,y) and not clear(x+45,y,16,[]))
 m=dict(id=112,x=x+43,y=y,hp=100,max=100,boss=False,slow=0,theme='spider',phase=0)
 def prepare(k):
  p.update(x=x,y=y,hp=100,cd={},ranks={k:{'power':5,'haste':0}},deck=[k,None,None,None])
  r.update(completed=False,warnings=[],fx=[],walls=[],skillv3_events=[],v3_visual_packets=[])
  m['hp']=100;r['mobs']=[m]
 prepare('fire:hearth')
 assert v.cast(g,r,p,'fire:hearth',dict(x=m['x'],y=m['y'],target=m['id']),101.)
 assert r['fx'][-1]['vfxPhase']=='charge' and r['fx'][-1]['vfxLife']==.7
 assert r['fx'][-1]['vfxPoints']==[[round(m['x'],2),round(m['y'],2)]]
 seq=g.sequence;hp=m['hp']
 v.tick(g,r,[p],101.69,.10)
 assert m['hp']==hp and not v.visuals(r,101.69)
 v.tick(g,r,[p],101.71,.02)
 fx=v.visuals(r,101.71)
 assert m['hp']<hp and len(fx)==1 and fx[0]['spell']=='fire:hearth' and fx[0]['vfxPhase']=='impact'
 assert abs(fx[0]['at']-(101.71-r['start']))<1e-10
 assert g.sequence==seq and len(r['fx'])==1,'visual-only ack cannot occupy gameplay IDs or legacy effect slots'
 clock[0]=101.71
 assert g.state(p)['room']['skillV3Visuals']==fx
 p['tree_v3']=False
 assert 'skillV3Visuals' not in g.state(p)['room']
 p['tree_v3']=True
 assert not v.visuals(r,102.70),'expired packets must not flash in reconnect'
 prepare('fire:hearth')
 assert v.cast(g,r,p,'fire:hearth',dict(x=m['x'],y=m['y'],target=m['id']),103.)
 p['hp']=0;v.tick(g,r,[p],103.8,.10)
 assert m['hp']==100 and not v.visuals(r,103.8),'cancelled damage cannot fabricate impact VFX'
 prepare('fire:burst')
 assert v.cast(g,r,p,'fire:burst',dict(x=x+43,y=y),105.)
 z=next(q for q in v.zones(r,105.) if q['kind']=='firewall')
 assert z['dx'] is False and z['radius']==48
 before=g.sequence
 for i in range(90):v._visual(r,p,'fire:spark',x,y,105.21)
 assert g.sequence==before and len(v.visuals(r,105.21))==24
 assert [q['id'] for q in v.visuals(r,105.21)]==sorted(q['id'] for q in v.visuals(r,105.21))
 print('PASS authoritative delay/impact, cancelled cast, real target coordinates, legacy isolation, exact wall axis, expiry and bounded separate event sequence')
