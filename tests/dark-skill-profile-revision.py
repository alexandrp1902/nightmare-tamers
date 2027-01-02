"""Persisted synthetic profile compatibility: no migration or respec."""
from pathlib import Path
import sys,tempfile,json
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import Game
with tempfile.TemporaryDirectory() as d:
 db=Path(d)/'profiles.sqlite3';g=Game(db_path=str(db))
 with g.cond:
  _,profile=g.profile({});key=profile['profileKey'];owner=g.profiles.owner(key)
  _,a=g.create_character(dict(profileKey=key,name='Synthetic shadow',school='dark',starterUi=1,skillTreeV3Ui=1));cid=a['character']['id'];conn=g.profiles.conn
  ranks={k:{'power':n,'haste':0} for k,n in [('dark:bite',3),('dark:mark',4),('dark:black',4),('dark:sticky',5)]}
  deck=['dark:black','dark:sticky','dark:bite',None]
  conn.execute('update characters set xp=8,level=12,skill_points=7,ranks=?,slots=?,starter_choice=0,dream_wins=? where id=?',(json.dumps(ranks),json.dumps(deck),'["spider-dream"]',cid));conn.commit()
  def row():return tuple(conn.execute('select * from characters where id=?',(cid,)).fetchone())
  old=row()
  status,reply=g.join(dict(school='light',progression=True,skillTreeV3Ui=1));assert status==409 and reply['error']=='update_required'
  status,reply=g.join(dict(school='light',progression=True));assert status==200 and reply['skillTreeVersion']==1
  legacy=dict(profileKey=key,characterId=cid,skillTreeV3Ui=1,passiveSlotsUi=1)
  status,reply=g.join(legacy);assert status==409 and reply['error']=='update_required' and row()==old
  modern=legacy|{'darkSkillsRevision':1}
  status,j=g.join(modern);assert status==200 and j['ranks']==ranks and j['slots']==deck and j['skillPoints']==7 and j['me']['xp']==8 and j['me']['level']==12 and row()==old
  p=g.players[j['token']];g.train(p,dict(spell='dark:stinkbomb',upgrade='power'))
  assert p['ranks']==ranks|{'dark:stinkbomb':{'power':1,'haste':0}} and p['points']==6
  assert p['deck']==deck[:3]+['dark:stinkbomb']
  new=row();status,reply=g.join(legacy|{'resume':True});assert status==409 and reply['error']=='update_required' and row()==new
  assert j['token'] in g.players
  status,j2=g.join(modern|{'resume':True});assert status==200 and j2['ranks']==ranks|{'dark:stinkbomb':{'power':1,'haste':0}} and j2['slots']==deck[:3]+['dark:stinkbomb']
  assert row()==new and conn.execute('pragma integrity_check').fetchone()[0]=='ok'
  conn.close()
print('PASS synthetic persistent old ranks/slots/XP/level/points unchanged; explicit new training only; stale-client guard before takeover, new-client reload and SQLite integrity')
