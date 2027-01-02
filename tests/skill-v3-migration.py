import sys,pathlib,sqlite3,tempfile,json,os
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/'server'))
from game import Game
from skill_tree_v3_migration import migrate,PREVIOUS,VERSION
with tempfile.TemporaryDirectory() as d:
 db=pathlib.Path(d)/'profiles.sqlite3';backup=pathlib.Path(d)/'backup.sqlite3';g=Game(db_path=str(db))
 with g.cond:
  _,profile=g.profile({});key=profile['profileKey'];owner=g.profiles.owner(key)
  def create(name,side,starter,v3=False):
   _,r=g.create_character(dict(profileKey=key,name=name,school=side,starterUi=int(starter),skillTreeV3Ui=int(v3)));return r['character']['id']
  a=create('Legacy one','light',False);b=create('Modern two','dark',True);c=create('Already V3','light',True,True)
  conn=g.profiles.conn
  conn.execute('create table skill_migrations(version text primary key)');conn.execute('insert into skill_migrations values(?)',(PREVIOUS,))
  fixtures=[(a,5,{'ray':{'power':3,'haste':1}},['ray',None,None,None]),(b,7,{'shadow':{'power':2,'haste':0}},['shadow',None,None,None]),(c,2,{'fire:spark':{'power':1,'haste':0}},['fire:spark',None,None,None])]
  for cid,points,ranks,deck in fixtures:conn.execute('update characters set xp=8,level=12,skill_points=?,ranks=?,slots=?,dream_wins=? where id=?',(points,json.dumps(ranks),json.dumps(deck),'["spider-dream"]',cid))
  conn.commit();old=conn.execute('select id,owner_hash,xp,level,dream_wins from characters order by id').fetchall();old=[tuple(x) for x in old];conn.close()
 assert migrate(db)=={'status':'planned','characters':2,'refunded':5}
 assert migrate(db,True,backup,True)=={'status':'applied','characters':2,'refunded':5}
 assert migrate(db,True,backup,True)['status']=='already_applied'
 with sqlite3.connect(db) as conn:
  assert conn.execute('select id,owner_hash,xp,level,dream_wins from characters order by id').fetchall()==old
  for cid,points,ranks in [(a,8,{'light:spark':{'power':1,'haste':0}}),(b,9,{}),(c,2,{'fire:spark':{'power':1,'haste':0}})]:
   row=conn.execute('select skill_points,ranks,skill_tree_version from characters where id=?',(cid,)).fetchone();assert row[0]==points and json.loads(row[1])==ranks and row[2]==3
  assert conn.execute('select count(*) from skill_tree_v3_archive').fetchone()[0]==2
  assert conn.execute('select count(*) from skill_migrations').fetchone()[0]==2
  assert conn.execute('pragma integrity_check').fetchone()[0]=='ok'
 conn.close()
 g=Game(db_path=str(db))
 with g.cond:
  for cid in (a,b,c):
   status,_=g.join(dict(profileKey=key,characterId=cid));assert status==409
   status,j=g.join(dict(profileKey=key,characterId=cid,skillTreeV3Ui=1,darkSkillsRevision=1));assert status==200 and j['skillTreeVersion']==3
  _,p=g.profile(dict(profileKey=key));assert len(p['characters'])==3
  g.profiles.conn.close()
 with sqlite3.connect(backup) as x:assert x.execute('select count(*) from skill_migrations').fetchone()[0]==1;assert x.execute('pragma integrity_check').fetchone()[0]=='ok'
 x.close();assert os.name=='nt' or backup.stat().st_mode&0o777==0o600
print('PASS same-account old/new heroes, refunds only new allocation, free starter preserved, no duplicate existing respec, restart and legacy-client write guard')