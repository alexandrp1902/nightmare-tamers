"""Released tier-one policy, independent slot gate and creation-only starter gear."""
from pathlib import Path
import sys,json,tempfile,random
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
import game as g,difficulty_candidate as c,skill_tree_v3 as v
assert c.CONFIG['enabled']
raw=(Path(__file__).resolve().parents[1]/'client/difficulty-candidate-v1.js').read_text(encoding='utf-8').strip()
assert json.loads(raw.removeprefix('globalThis.NightmareDifficultyCandidateV1=').removesuffix(';'))==c.CONFIG
assert c.CONFIG['tier']==dict(soloCount=[1,1,2,2,2],scale=70,damage=-3,bossHP=500,bossDamage=-3,interval=76,recovery=1.32,medFirst=14,medInterval=14,medHeal=25)
rooms=[{'dream':d} for d in g.DREAMS]
def snapshot():
 return [[(g.balance_tier(r),[g.wave_count(r,n,i) for i in range(1,6)],[g.wave_interval(r,n,i) for i in range(1,6)],g.boss_health(r,n)) for n in (1,2,5,10)] for r in rooms]
configured_slots=c.CONFIG['slotsFromStart']
assert configured_slots is True
c.CONFIG['enabled']=False
assert c.slots_from_start()==configured_slots and not c.equip_new_starter()
old=snapshot()
c.CONFIG['enabled']=True
new=snapshot()
assert new[0][0][1]==[1,1,2,2,2] and new[0][0][0]['scale']==70 and new[0][0][3]==20
assert old[1:]==new[1:]
assert all(abs(b-a*.76)<1e-8 for a,b in zip(old[0][0][2],new[0][0][2]))
clock=[100.]
game=g.Game(clock=lambda:clock[0],rng=random.Random(42),db_path=None)
with game.cond:
 _,j=game.join(dict(school='light',progression=True,skillTreeV3Ui=1,darkSkillsRevision=1,passiveSlotsUi=1))
 assert j['starterChoice'] and j['skillPoints']==3 and j['slots']==[None]*4
 assert j['passiveSlotsFromStart'] is True
 p=game.players[j['token']];roots=v.roots('light')[:4];game.select_starter_skills(p,roots[:3])
 assert p['deck']==roots[:3]+[None] and p['points']==0
 p['ranks'][roots[3]]={'power':1,'haste':0}
 for day_one in (False,True):
  c.CONFIG['slotsFromStart']=day_one
  p['deck']=roots[:3]+[None];p['dream_wins']=[]
  game.loadout(p,roots)
  assert p['deck']==(roots if day_one else roots[:3]+[None])
  assert game.state(p)['passiveSlotsFromStart']==day_one
 c.CONFIG['slotsFromStart']=configured_slots
 p['dream_wins']=[g.DREAMS[0]['id']];game.loadout(p,roots)
 assert p['deck']==roots
 d=g.DREAMS[0];p.update(x=d['x'],y=d['y']);game.enter(p,100.);r=game.rooms[p['room']];assert r['med']==114
 p['hp']=50;r['spawn']=1000;r['drops']=[{'x':p['x'],'y':p['y'],'end':140}];r['med']=1000
 game.combat(r,101.,.1);assert p['hp']==75
 r['med']=102.;game.combat(r,102.,.1);assert r['med']==116
with tempfile.TemporaryDirectory() as d:
 db=str(Path(d)/'fixture.sqlite3');game=g.Game(clock=lambda:clock[0],rng=random.Random(3),db_path=db)
 with game.cond:
  _,prof=game.profile({});key=prof['profileKey']
  def create(name):
   code,x=game.create_character(dict(name=name,school='light',profileKey=key,skillTreeV3Ui=1,darkSkillsRevision=1,starterUi=1))
   assert code==201
   return x['character']['id']
  def connect(cid):
   code,j=game.join(dict(profileKey=key,characterId=cid,skillTreeV3Ui=1,darkSkillsRevision=1,passiveSlotsUi=1,inventoryUi=1));assert code==200
   return game.players[j['token']]
  def row(cid): return conn.execute('select contents from character_inventory where character_id=?',(cid,)).fetchone()
  conn=game.profiles.conn
  c.CONFIG['enabled']=False
  oldid=create('Existing fixture');p=connect(oldid)
  lazyid=create('Existing lazy fixture');assert row(lazyid) is None
  assert p['item_inventory']['bag'][0]['kind']=='twig-sword' and p['item_inventory']['equipped']['hand'] is None
  oldrow=tuple(row(oldid))
  c.CONFIG['enabled']=True
  q=connect(lazyid)
  assert q['item_inventory']['bag'][0]['kind']=='twig-sword' and q['item_inventory']['equipped']['hand'] is None
  code,legacy=game.create_character(dict(name='Legacy fixture',school='light',profileKey=key))
  assert code==201 and row(legacy['character']['id']) is None
  assert connect(legacy['character']['id'])['item_inventory']['equipped']['hand'] is None
  newid=create('New fixture')
  starter=json.loads(row(newid)['contents'])
  assert starter['equipped']['hand']['kind']=='twig-sword' and not starter['bag']
  q=connect(newid)
  assert q['item_inventory']==starter
  assert tuple(row(oldid))==oldrow
  conn.close()
print('PASS tier1 exact parity and unchanged other tiers, independent slots, healing and only new character auto-equip')
