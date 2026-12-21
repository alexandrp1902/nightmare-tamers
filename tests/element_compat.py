#!/usr/bin/env python3
"""Verify multi-element saved loadouts across an update from the preceding release."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile
BASE=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else None
CURRENT=Path(__file__).resolve().parents[1]
if not BASE:
    raise SystemExit('Pass previous release checkout as the first argument')
FIXTURE=r'''
import json,sys
from pathlib import Path
sys.path.insert(0,str(Path(sys.argv[1])/'server'))
from game import Game,BOOK
g=Game(db_path=sys.argv[2])
def snapshot(p):
 return {k:p[k] for k in ('id','xp','level','skillPoints','dreamWins','ranks','slots')}
mode=sys.argv[3]
with g.cond:
 if mode=='seed':
  teams=[]
  cases=(('light',('firefly','frostline','stoneWall','staticTap')),('dark',('inferno','shadow','glacier','stormCharge')))
  for i,(side,skills) in enumerate(cases):
   _,profile=g.profile({}); key=profile['profileKey']
   _,made=g.create_character({'profileKey':key,'name':f'Upgrade fixture {i}','school':side})
   cid=made['character']['id']
   status,live=g.join({'profileKey':key,'characterId':cid,'reconnectUi':1,'gearV2Ui':1})
   assert status==200
   p=g.players[live['token']]
   assert all(k in BOOK for k in skills),skills
   ranks={k:{'power':2+i,'haste':1} for k in skills}
   assert g.save_progress(p,ranks=ranks,deck=list(skills),xp=2.2,level=9,points=4,dream_wins=['spider-dream'])
   _,profile=g.profile({'profileKey':key})
   teams.append((key,cid,snapshot(profile['characters'][0])))
  print(json.dumps(teams))
 else:
  teams=json.load(sys.stdin)
  for key,cid,want in teams:
   _,profile=g.profile({'profileKey':key})
   assert snapshot(profile['characters'][0])==want
   status,s=g.join({'profileKey':key,'characterId':cid,'reconnectUi':1,'gearV2Ui':1})
   assert status==200 and s['ranks']==want['ranks'] and s['slots']==want['slots']
   assert s['dreamWins']==want['dreamWins'] and s['me']['xp']==want['xp'] and s['me']['level']==9
  _,profile=g.profile({})
  key=profile['profileKey']
  _,made=g.create_character({'profileKey':key,'name':'New control hero','school':'light','starterUi':1})
  cid=made['character']['id']
  status,s=g.join({'profileKey':key,'characterId':cid,'reconnectUi':1})
  assert status==200
  beginner=g.players[s['token']]
  g.select_starter_skills(beginner,['frostline','ray','firefly'])
  assert beginner['deck']==['frostline','ray','firefly',None] and beginner['points']==0
g.profiles.conn.close()
'''
with tempfile.TemporaryDirectory() as td:
    db=str(Path(td)/'old-profiles.sqlite3')
    state=subprocess.check_output([sys.executable,'-c',FIXTURE,str(BASE),db,'seed'],text=True,timeout=150)
    subprocess.run([sys.executable,'-c',FIXTURE,str(CURRENT),db,'load'],input=state,text=True,check=True,timeout=150)
print('PASS: existing dark/light profiles retain exact equipped skills, ranks, XP, wins and levels across releases')

