"""Offline migration from the deployed old tree to the approved V3 tree.
Never changes XP/level/inventory/wins or refunds the already-refunded archive.
Only ranks currently held, less the legacy free rank, are refunded.
"""
import argparse,json,sqlite3,os
from pathlib import Path
from contextlib import closing
from skill_tree_v3 import root,NODES
VERSION='approved-skill-tree-v3-schema'
PREVIOUS='approved-skill-tree-respec-v1'
def has_table(c,n):return bool(c.execute('select 1 from sqlite_master where type=? and name=?',('table',n)).fetchone())
def versioned(c):return 'skill_tree_version' in {r[1] for r in c.execute('pragma table_info(characters)')}
def marker(c,v):return has_table(c,'skill_migrations') and bool(c.execute('select 1 from skill_migrations where version=?',(v,)).fetchone())
def plan(c):
 if not marker(c,PREVIOUS):raise ValueError('previous respec marker missing; refuse duplicate or ambiguous refund')
 cols='id,school,skill_points,ranks,slots,starter_choice'+(',skill_tree_version' if versioned(c) else '')
 out=[]
 for row in c.execute('select '+cols+' from characters order by id'):
  cid,school,points,ranks,slots,starter=row[:6];version=row[6] if len(row)>6 else 1
  if version==3:continue
  if version!=1 or type(points) is not int or points<0:raise ValueError('unknown schema or corrupt points')
  rr=json.loads(ranks);deck=json.loads(slots);free=0 if starter else 1;initial='shadow' if school=='dark' else 'ray'
  if not isinstance(rr,dict) or not isinstance(deck,list):raise ValueError('invalid rank/deck shape')
  for k,r in rr.items():
   if k in NODES or not isinstance(r,dict) or set(r)!=set(('power','haste')) or any(type(q) is not int or q<0 for q in r.values()) or sum(r.values())>5:raise ValueError('invalid old allocation')
  if free and rr.get(initial,{}).get('power',0)<1:raise ValueError('free starter missing; cannot safely calculate refund')
  refund=sum(sum(r.values()) for r in rr.values())-free
  if refund<0:raise ValueError('negative refund')
  new={} if starter else {root(school):{'power':1,'haste':0}}
  newdeck=[None]*4 if starter else [root(school),None,None,None]
  out.append((cid,points,ranks,slots,refund,json.dumps(new,separators=(',',':')),json.dumps(newdeck,separators=(',',':'))))
 return out
def migrate(db,apply=False,backup=None,offline=False):
 p=Path(db).resolve();assert p.is_file();c=sqlite3.connect(p.as_uri()+('?mode=rw' if apply else '?mode=ro'),uri=True)
 try:
  if marker(c,VERSION):return {'status':'already_applied','characters':0,'refunded':0}
  rows=plan(c);summary={'status':'planned','characters':len(rows),'refunded':sum(r[4] for r in rows)}
  if not apply:return summary
  if not offline or backup is None:raise ValueError('stopped-server confirmation and unique backup required')
  dst=Path(backup).resolve();assert dst!=p;fd=os.open(dst,os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600);os.close(fd)
  with closing(sqlite3.connect(dst)) as b:c.backup(b);assert b.execute('pragma integrity_check').fetchone()[0]=='ok';assert plan(b)==rows
  c.execute('begin immediate')
  try:
   if marker(c,VERSION) or plan(c)!=rows:raise ValueError('concurrent schema/allocation change')
   if not versioned(c):c.execute('alter table characters add column skill_tree_version integer not null default 1')
   c.execute('create table skill_tree_v3_archive(character_id text primary key,old_points integer,old_ranks text,old_slots text,refund integer)')
   for cid,points,ranks,slots,refund,new,newdeck in rows:
    c.execute('insert into skill_tree_v3_archive values(?,?,?,?,?)',(cid,points,ranks,slots,refund))
    q=c.execute('update characters set skill_points=?,ranks=?,slots=?,skill_tree_version=3 where id=? and skill_tree_version=1 and skill_points=? and ranks=? and slots=?',(points+refund,new,newdeck,cid,points,ranks,slots));assert q.rowcount==1
   c.execute('insert into skill_migrations values(?)',(VERSION,));c.commit()
  except:c.rollback();raise
  return {**summary,'status':'applied'}
 finally:c.close()
if __name__=='__main__':
 a=argparse.ArgumentParser();a.add_argument('db');a.add_argument('--apply',action='store_true');a.add_argument('--backup');a.add_argument('--offline-confirmed',action='store_true');x=a.parse_args();print(json.dumps(migrate(x.db,x.apply,x.backup,x.offline_confirmed)))