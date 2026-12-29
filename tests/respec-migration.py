import tempfile,sqlite3,json,sys,os
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from respec_migration import migrate
with tempfile.TemporaryDirectory() as d:
 db=Path(d)/'test.db';backup=Path(d)/'private.db'
 with sqlite3.connect(db) as c:
  c.execute('create table characters(id text primary key,school text,skill_points integer,ranks text,slots text,starter_choice integer,xp integer,level integer,inventory text,dream_wins text)')
  vals=[('legacy','light',2,{'ray':{'power':3,'haste':1},'fire':{'power':2,'haste':0}},['ray','fire'],0,3,6,'items','wins'),('modern','dark',3,{'shadow':{'power':2,'haste':1},'mist':{'power':1,'haste':0}},['shadow','mist'],1,4,7,'gear','story'),('new','light',3,{},[None]*4,1,0,1,'none','[]')]
  c.executemany('insert into characters values(?,?,?,?,?,?,?,?,?,?)',[(id,sc,pt,json.dumps(r),json.dumps(s),st,xp,lv,inv,wins) for id,sc,pt,r,s,st,xp,lv,inv,wins in vals])
  c.commit()
  old=c.execute('select * from characters order by id').fetchall()
  assert migrate(db)=={'status':'planned','characters':3,'refunded':9}
  assert c.execute('select * from characters order by id').fetchall()==old
  assert migrate(db,True,backup,True)['status']=='applied'
  rows=c.execute('select * from characters order by id').fetchall()
  assert [x[2] for x in rows]==[7,7,3]
  assert all(a[0:2]==b[0:2] and a[5:]==b[5:] for a,b in zip(old,rows))
  assert c.execute('select count(*) from skill_respec_archive').fetchone()[0]==3
  assert migrate(db,True,backup,True)['status']=='already_applied'
  assert c.execute('select * from characters order by id').fetchall()==rows
  with sqlite3.connect(backup) as b:assert b.execute('select * from characters order by id').fetchall()==old
  assert os.stat(backup).st_mode & 0o777==0o600
 print('PASS dry-run, exact refund, unchanged XP/level/inventory/story, backup and idempotent no-op')
