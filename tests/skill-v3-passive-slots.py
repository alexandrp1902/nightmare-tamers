"""Isolated V3 passive slot policy, lifecycle, persisted deck and independent gear."""
from pathlib import Path
import sys,random,sqlite3,json,tempfile,copy
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
import game as gm,skill_tree_v3 as v,inventory as inv
CLOCK=[100.]
def make(g,side='light',**extra):
 status,j=g.join(dict(school=side,progression=True,skillTreeV3Ui=1,darkSkillsRevision=1,passiveSlotsUi=1,gearV2Ui=1,lootUi=1,gearFxUi=1,**extra));assert status==200
 p=g.players[j['token']]
 if g.starter_pending(p):g.select_starter_skills(p,v.roots(side)[:3])
 return j['token'],p
def alloc(p,keys):
 rr={}
 def add(k):
  for q in v.NODES[k]['requires']:add(q)
  rr[k]={'power':max(rr.get(k,{}).get('power',0),5 if k in keys else 1),'haste':0}
 for k in keys:add(k)
 p['ranks']=rr
 return rr
K=['fire:crown','fire:trail','ice:mist','earth:meteor']
def mob_near(p):
 return dict(id=991,x=p['x']+8,y=p['y'],hp=100.,max=100.,boss=False,slow=0,theme='spider')
def step(g,token,action,room,**kw):
 CLOCK[0]+=.1;p=g.players[token]
 code,s=g.step(dict(token=token,seq=p['seq']+1,action=action,room=room,mx=0,my=0,**kw))
 assert code==200,(code,s);return s
def enter(g,p):
 d=gm.DREAMS[0];p.update(x=d['x'],y=d['y']);g.enter(p,CLOCK[0]);return g.rooms[p['room']]
g=gm.Game(clock=lambda:CLOCK[0],rng=random.Random(4),db_path=None)
with g.cond:
 token,p=make(g)
 assert not p['dream_wins'] and p['points']==0 and p['deck'][3] is None
 assert not gm.PASSIVE_SLOTS_FROM_START and gm.difficulty.slots_from_start()
 old=p['deck'][:];alloc(p,K+['light:spark'])
 g.loadout(p,K);assert p['deck']==K and not p['dream_wins']
 gm.difficulty.CONFIG['slotsFromStart']=False
 p['deck']=old;g.loadout(p,K);assert p['deck']==old
 p['dream_wins']=['spider-dream'];g.loadout(p,K);assert p['deck']==K
 gm.difficulty.CONFIG['slotsFromStart']=True
 p['dream_wins']=[];g.loadout(p,K);assert p['deck']==K
 for bad in [K+[K[0]],[K[0],K[0],None,None],['dark:silent',None,None,None],['nonsense',None,None,None]]:
  g.loadout(p,bad);assert p['deck']==K
 assert not v.active_passives(p)
 step(g,token,'passiveSet',None,spell=K[0],enabled=True);assert not v.active_passives(p)
 r=enter(g,p);room=r['id']
 step(g,token,'passiveSet',room+1,spell=K[0],enabled=True);assert not v.active_passives(p)
 for k in K:assert step(g,token,'passiveSet',room,spell=k,enabled=True)['activePassives']==K[:K.index(k)+1]
 assert step(g,token,'passiveSet',room,spell=K[0],enabled=True)['activePassives']==K
 step(g,token,'passiveSet',room,spell='light:spark',enabled=True);assert v.active_passives(p)==K
 assert not p['cd']
 g.cast(p,r,dict(spell=K[0]),CLOCK[0]);g.cast(p,r,dict(spell='light:spark'),CLOCK[0]);assert not p['cd']
 # Gear auto strike is separate from four passive slots and survives no skill activation.
 for k in K:step(g,token,'passiveSet',room,spell=k,enabled=False)
 p['inventory_ui']=True;p['item_inventory']=inv._empty();p['item_inventory']['equipped']['hand']=p['item_inventory']['bag'].pop()
 m=mob_near(p);r['mobs']=[m];inv.melee(g,r,[p],CLOCK[0],lambda *a:True)
 assert m['hp']==99 and not v.active_passives(p) and not p['cd']
 # All 4 passive loadout is valid; equip/remove, death, re-entry revoke.
 for k in K:assert v.set_passive(g,r,p,k,True)
 v.tick(g,r,[p],CLOCK[0],.1);assert p['id'] in r.get('v3_companions',{})
 prior=p['deck'][:];g.loadout(p,[K[0],K[1],K[2],None]);assert v.active_passives(p)==K[:3] and p['id'] not in r.get('v3_companions',{})
 g.loadout(p,prior);assert v.active_passives(p)==K[:3] # re-equip is OFF
 p['hp']=0;v.tick(g,r,[p],CLOCK[0],.1);assert not p.get('v3_active_passives')
 p['hp']=100;assert not v.active_passives(p)
 g.leave_dream(p,r,'exit');r=enter(g,p);assert not v.active_passives(p)
 # Party same stat strongest, not sum; removal and disconnect invalidate defense.
 qtoken,q=make(g);q.update(room=r['id'],x=p['x']+5,y=p['y'],hp=50)
 for z,rr in ((p,1),(q,5)):
  z['ranks']={'light:banner':{'power':rr,'haste':0},'ice:veil':{'power':rr,'haste':0},'light:roof':{'power':rr,'haste':0}}
  z['deck']=['light:banner','ice:veil','light:roof',None]
  for k in z['deck'][:3]:assert v.set_passive(g,r,z,k,True)
 v.tick(g,r,[p,q],CLOCK[0],.1)
 assert v.damage_context(g,r,p)[1]==v.stats('light:banner',5)['bonusDmg']
 assert p['v3_team_resist']==v.stats('ice:veil',5)['resist']
 assert p['v3_shield']==v.stats('light:roof',5)['shield']
 assert v.set_passive(g,r,q,'ice:veil',False)
 assert p['v3_team_resist']==v.stats('ice:veil',1)['resist']
 if p.get('v3_passive_shield_source')==(p['id'],'light:roof'):
  assert v.set_passive(g,r,p,'light:roof',False) and p.get('v3_shield',0)==0
  v.tick(g,r,[p,q],CLOCK[0]+8.1,.1)
 assert p.get('v3_passive_shield_source')==(q['id'],'light:roof')
 g.disconnect(qtoken,q);assert p['v3_team_resist']==v.stats('ice:veil',1)['resist'] and p.get('v3_shield',0)==0
 print('PASS explicit desired-state, stale room, 4 shared slots, policy toggle, invalid inputs, no cast, gear, equip/remove, death/reentry, strongest aura/disconnect')
with tempfile.TemporaryDirectory() as d:
 db=str(Path(d)/'author-fixture.sqlite3');g=gm.Game(clock=lambda:CLOCK[0],rng=random.Random(5),db_path=db)
 with g.cond:
  _,profile=g.profile({});key=profile['profileKey']
  _,created=g.create_character(dict(profileKey=key,name='Fixture only',school='light',starterUi=1,skillTreeV3Ui=1,darkSkillsRevision=1));cid=created['character']['id']
  _,j=g.join(dict(profileKey=key,characterId=cid,skillTreeV3Ui=1,darkSkillsRevision=1,passiveSlotsUi=1,inventoryUi=1,gearV2Ui=1,lootUi=1))
  token=j['token'];p=g.players[token]
  rr=alloc(p,K+['light:spark'])
  assert g.save_progress(p,level=40,xp=23,points=17,ranks=rr,deck=['light:spark',None,None,None],dream_wins=['spider-dream'])
  conn=g.profiles.conn
  def rows():return tuple(conn.execute('select * from characters where id=?',(cid,)).fetchone()),tuple(conn.execute('select * from character_inventory where character_id=?',(cid,)).fetchone())
  before=rows();g.loadout(p,K);after=rows()
  assert before[1]==after[1]
  names=[c[1] for c in conn.execute('pragma table_info(characters)')]
  assert [name for name,a,b in zip(names,before[0],after[0]) if a!=b]==['slots']
  r=enter(g,p);assert v.set_passive(g,r,p,K[0],True) and rows()==after
  original=g.profiles.progress
  def fail(*a,**kw):raise sqlite3.OperationalError('fixture failure')
  g.profiles.progress=fail;g.loadout(p,[None]*4);g.profiles.progress=original
  assert rows()==after and p['deck']==K and v.active_passives(p)==[K[0]]
  g.disconnect(token,p);g.profiles.conn.close()
 g=gm.Game(clock=lambda:CLOCK[0],rng=random.Random(5),db_path=db)
 with g.cond:
  code,error=g.join(dict(profileKey=key,characterId=cid,skillTreeV3Ui=1,darkSkillsRevision=1));assert code==409 and error['error']=='update_required'
  code,j=g.join(dict(profileKey=key,characterId=cid,skillTreeV3Ui=1,darkSkillsRevision=1,passiveSlotsUi=1,inventoryUi=1,gearV2Ui=1,lootUi=1));assert code==200
  p=g.players[j['token']]
  assert j['slots']==K and j['activePassives']==[] and j['skillPoints']==17 and j['me']['level']==40 and j['me']['xp']==23 and j['dreamWins']==['spider-dream']
  assert g.profiles.conn.execute('pragma integrity_check').fetchone()[0]=='ok'
  # Existing reset formula remains single refund; repeated reset no new points.
  expected=p['points']+sum(x['power']+x['haste'] for x in p['ranks'].values())
  g.reset_skills(p);assert p['points']==expected;g.reset_skills(p);assert p['points']==expected
  assert p['level']==40 and p['xp']==23 and p['dream_wins']==['spider-dream']
  g.profiles.conn.close()
 print('PASS disposable SQLite deck-only persistence, inventory byte preservation, transactional failure, restart OFF, no duplicate refund, integrity')
