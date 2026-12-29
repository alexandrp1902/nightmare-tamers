"""One-time, explicit offline respec. Default dry-run; never triggered by login.
Backup contains private DB contents: keep local, mode 0600, never upload.
"""
import argparse,json,os,sqlite3
from pathlib import Path
MIGRATION='approved-skill-tree-respec-v1'
def plan(c):
 result=[]
 for cid,school,points,ranks,slots,starter in c.execute('select id,school,skill_points,ranks,slots,starter_choice from characters'):
  decoded=json.loads(ranks);deck=json.loads(slots)
  if not isinstance(decoded,dict) or not isinstance(deck,list) or type(points) is not int or points<0:raise ValueError('invalid skill state; no changes')
  for r in decoded.values():
   if not isinstance(r,dict) or any(type(r.get(k)) is not int or not 0<=r[k]<=5 for k in ('power','haste')):raise ValueError('invalid skill rank; no changes')
  initial='shadow' if school=='dark' else 'ray'
  free=0 if starter else 1
  if free and decoded.get(initial,{}).get('power',0)<1:raise ValueError('legacy free spell missing; no changes')
  refund=sum(r['power']+r['haste'] for r in decoded.values())-free
  nr={} if starter else {initial:{'power':1,'haste':0}}
  ns=[None]*4 if starter else [initial,None,None,None]
  result.append((cid,points,ranks,slots,refund,points+refund,json.dumps(nr,separators=(',',':')),json.dumps(ns,separators=(',',':'))))
 return result
def marker(c):
 exists=c.execute("SELECT 1 FROM sqlite_master WHERE name='skill_migrations' and type='table'").fetchone();return exists and c.execute('SELECT 1 FROM skill_migrations WHERE version=?',(MIGRATION,)).fetchone()
def migrate(db,apply=False,backup=None,offline=False):
 p=Path(db).resolve()
 if not p.is_file():raise FileNotFoundError('existing database required')
 con=sqlite3.connect(p.as_uri()+('?mode=rw' if apply else '?mode=ro'),uri=True)
 try:
  if marker(con):return {'status':'already_applied','characters':0,'refunded':0}
  rows=plan(con);summary={'status':'planned','characters':len(rows),'refunded':sum(x[4] for x in rows)}
  if not apply:return summary
  if not offline or backup is None:raise ValueError('apply requires stopped server confirmation and unique private backup path')
  b=Path(backup).resolve()
  if b==p:raise ValueError('backup path must differ')
  fd=os.open(b,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600);os.close(fd)
  with sqlite3.connect(b) as saved:
   con.backup(saved);assert saved.execute('PRAGMA integrity_check').fetchone()[0]=='ok'
   assert list(saved.execute('select id,skill_points,ranks,slots from characters order by id'))==list(con.execute('select id,skill_points,ranks,slots from characters order by id'))
  con.execute('BEGIN IMMEDIATE')
  try:
   if marker(con):raise RuntimeError('migration already committed elsewhere')
   if plan(con)!=rows:raise RuntimeError('DB changed after backup; stop server and retry safely')
   con.execute('CREATE TABLE IF NOT EXISTS skill_migrations(version TEXT PRIMARY KEY)')
   con.execute('CREATE TABLE IF NOT EXISTS skill_respec_archive(version TEXT,character_id TEXT,old_points INTEGER,old_ranks TEXT,old_slots TEXT,new_points INTEGER,PRIMARY KEY(version,character_id))')
   for cid,points,ranks,slots,refund,newpoints,nr,ns in rows:
    con.execute('INSERT INTO skill_respec_archive VALUES(?,?,?,?,?,?)',(MIGRATION,cid,points,ranks,slots,newpoints))
    q=con.execute('UPDATE characters SET skill_points=?, ranks=?, slots=? WHERE id=? AND skill_points=? AND ranks=? AND slots=?',(newpoints,nr,ns,cid,points,ranks,slots))
    if q.rowcount!=1:raise RuntimeError('concurrent character edit')
   con.execute('INSERT INTO skill_migrations VALUES(?)',(MIGRATION,));con.commit()
  except:con.rollback();raise
  return {**summary,'status':'applied'}
 finally:con.close()
if __name__=='__main__':
 a=argparse.ArgumentParser();a.add_argument('db');a.add_argument('--apply',action='store_true');a.add_argument('--backup');a.add_argument('--offline-confirmed',action='store_true');x=a.parse_args()
 print(json.dumps(migrate(x.db,x.apply,x.backup,x.offline_confirmed)))
