#!/usr/bin/env python3
"""Exercise ownership, multi-character roles, and state across an unclean kill."""
from contextlib import closing
import json
import multiprocessing
import sqlite3
import sys
import tempfile
import threading
import time
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request,urlopen

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import Game,DREAMS,MAX_CHARACTERS,make_http

ORIGIN='https://example.test'

def backend(path,pipe):
    g=Game(db_path=path)
    http=make_http('127.0.0.1',0,ORIGIN,g)
    threading.Thread(target=g.serve_ticks,daemon=True).start()
    threading.Thread(target=http.serve_forever,daemon=True).start()
    pipe.send(http.server_port)
    while True:
        command,token=pipe.recv()
        with g.cond:
            p=g.players[token]
            if command=='portal':
                p.update(x=DREAMS[0]['x'],y=DREAMS[0]['y'])
            elif command=='victory':
                room=g.rooms[p['room']]
                g.defeat_boss(room,p,g.now())
            elif command=='orbs':
                r=g.rooms[p['room']]
                for _ in range(5):
                    r['orbs'].append(dict(id=g.next_id(),x=p['x'],y=p['y'],end=g.now()+20))
        pipe.send('ok')

class Running:
    def __init__(self,path):
        ctx=multiprocessing.get_context('spawn')
        self.pipe,child=ctx.Pipe()
        self.p=ctx.Process(target=backend,args=(path,child),daemon=True)
        self.p.start()
        child.close()
        assert self.pipe.poll(8),'game backend did not start'
        self.port=self.pipe.recv()
    def fixture(self,command,token):
        self.pipe.send((command,token))
        assert self.pipe.poll(5) and self.pipe.recv()=='ok'
    def close(self):
        if self.p.is_alive():
            self.p.terminate()
        self.p.join(8)
        self.pipe.close()
    def api(self,path,want=200,origin=ORIGIN,**data):
        req=Request(f'http://127.0.0.1:{self.port}/api/{path}',json.dumps(data).encode(),
            {'Origin':origin,'Content-Type':'application/json'})
        try:
            with urlopen(req,timeout=4) as response:
                status,result=response.status,json.load(response)
        except HTTPError as err:
            status,result=err.code,json.load(err)
        assert status==want,(path,status,result,want)
        return result
    def step(self,token,seq,want=200,**data):
        time.sleep(.07)
        return self.api('step',want,token=token,seq=seq,**data)

def main(path):
    first=Running(path)
    try:
        assert first.api('profile',403,origin='https://different.test')['error']=='origin'
        a=first.api('profile')['profileKey']
        b=first.api('profile')['profileKey']
        assert a!=b and len(a)==len(b)==43
        assert first.api('profile',401,profileKey='z'*43)['error']=='profile'
        assert first.api('character',400,profileKey=a,name='<hero>',school='light')['error']=='name'
        for f in ('x'*25,'\u202eAlice','--',''):
            assert first.api('character',400,profileKey=a,name=f,school='light')['error']=='name'
        one=first.api('character',201,profileKey=a,name='\u0401\u0436 \u041d\u043e\u0447\u0438',school='dark',look={'top':7,'hat':2})['character']
        two=first.api('character',201,profileKey=a,name='Dawn',school='light',look={'hair':3})['character']
        first.api('character',201,profileKey=b,name='Dawn',school='light')
        assert first.api('character',409,profileKey=a,name='dAwN',school='light')['error']=='name_taken'
        for i in range(MAX_CHARACTERS-2):
            first.api('character',201,profileKey=a,name=f'Hero {i}',school='light')
        assert first.api('character',409,profileKey=a,name='Too many',school='dark')['error']=='character_limit'
        assert first.api('join',404,profileKey=b,characterId=one['id'])['error']=='character'
        # Persistent selection disregards forged progression/faction/looks.
        j=first.api('join',profileKey=a,characterId=one['id'],school='light',
                    ranks={'ray':{'power':5}},slots=['ray'],xp=123,look={'top':0})
        assert j['slots']==['shadow'] and j['me']['school']=='dark' and j['me']['look']['top']==7
        assert j['me']['xp']==0 and 'profileKey' not in j and 'owner_hash' not in j['me']
        assert first.api('join',409,profileKey=a,characterId=one['id'])['error']=='character_active'
        assert first.api('join',404,profileKey=b,characterId=one['id'],resume=True)['error']=='character'
        newer=first.api('join',profileKey=a,characterId=one['id'],resume=True)
        old=j['token']; token=newer['token']
        assert old!=token and first.step(old,1,401)['error']=='expired'
        peer=first.api('join',progression=True)
        first.fixture('portal',token)
        room=first.step(token,1,action='enter')['room']['id']
        first.fixture('orbs',token)
        time.sleep(.20)
        gained=first.step(token,2)
        assert gained['me']['level']==2 and gained['me']['xp']==1 and gained['skillPoints']==1
        assert first.step(peer['token'],1)['me']['xp']==0
        first.step(token,3,action='exit',room=room)
        assert first.step(token,4,action='upgrade',spell='shadow',upgrade='power')['ranks']['shadow']['power']==2
        assert first.step(token,5,action='loadout',slots=[None,'shadow'])['slots']==[None,'shadow']
        latest=first.api('profile',profileKey=a)['characters']
        assert latest[0]['xp']==1 and latest[0]['skillPoints']==0 and latest[0]['slots']==[None,'shadow']
        assert latest[1]==two
    finally:
        # No disconnect or SQLite close: simulate an unclean service restart.
        first.close()

    with closing(sqlite3.connect(path)) as con:
        assert all(a not in key and b not in key for key, in con.execute('SELECT key_hash FROM profiles'))
        # Simulate the released pre-campaign schema; startup must add the new
        # column without changing ranks, experience, appearance or ownership.
        con.execute('ALTER TABLE characters DROP COLUMN dream_wins')
        con.commit()

    second=Running(path)
    try:
        restored=second.api('profile',profileKey=a)['characters']
        assert restored==latest
        assert second.step(token,6,401)['error']=='expired'
        again=second.api('join',profileKey=a,characterId=one['id'])
        assert again['slots']==[None,'shadow'] and again['ranks']['shadow']['power']==2
        assert again['me']['xp']==1 and again['me']['level']==2
        token2=again['token']
        empty=[None]*4
        sparse=[None,'shadow',None,None]
        second.fixture('portal',token2)
        room=second.step(token2,1,action='enter')['room']['id']
        assert second.step(token2,2,room=room,action='loadout',slots=sparse)['slots']==sparse
        malformed=([],None,[None,None],{},[None]*5,[None]*4+['shadow'],
                   [None,None,None,'ray'],[None,None,None,False],
                   [None,'shadow',None,'shadow'],['not-learned',None,None,None])
        for seq,bad in enumerate(malformed,3):
            assert second.step(token2,seq,room=room,action='loadout',slots=bad)['slots']==sparse
        seq+=1
        assert second.step(token2,seq,room=room+9,action='loadout',slots=empty)['slots']==sparse
        cleared=second.step(token2,seq+1,room=room,action='loadout',slots=empty)
        assert cleared['room']['id']==room and cleared['slots']==empty
        assert cleared['ranks']['shadow']['power']==2
        denied_cast=second.step(token2,seq+2,room=room,action='cast',spell='shadow',x=0,y=0)
        assert 'shadow' not in denied_cast['cooldowns']
        assert second.step(token2,seq+3,action='disconnect')['ok']
        rejoined=second.api('join',profileKey=a,characterId=one['id'],slots=['shadow'])
        assert rejoined['slots']==empty and rejoined['ranks']['shadow']['power']==2
        assert second.api('profile',profileKey=a)['characters'][0]['slots']==empty
        respec=second.step(rejoined['token'],1,action='resetSkills')
        assert respec['me']['level']==2 and respec['me']['xp']==1
        assert respec['skillPoints']==rejoined['skillPoints']+1
        assert respec['slots']==['shadow',None,None,None] and respec['ranks']=={'shadow':{'power':1,'haste':0}}
        assert second.step(rejoined['token'],2,action='resetSkills')['skillPoints']==respec['skillPoints']
        assert second.step(rejoined['token'],3,action='disconnect')['ok']
        restored_reset=second.api('join',profileKey=a,characterId=one['id'])
        assert restored_reset['slots']==respec['slots'] and restored_reset['ranks']==respec['ranks']
        assert restored_reset['skillPoints']==respec['skillPoints']
        changed=second.step(restored_reset['token'],1,action='upgrade',spell='firefly',upgrade='power')
        assert changed['ranks']['firefly']['power']==1
        assert second.step(restored_reset['token'],2,action='disconnect')['ok']
        alternative=second.api('join',profileKey=a,characterId=two['id'])
        assert alternative['me']['school']=='light' and alternative['me']['xp']==0
        assert alternative['slots']==['ray'] and alternative['me']['look']['hair']==3
        assert alternative['me']['name']=='Dawn'
        fresh=second.api('character',201,profileKey=b,name='First three',school='dark',starterUi=1)['character']
        assert fresh['starterChoice'] and fresh['skillPoints']==3 and fresh['slots']==[None]*4 and not fresh['ranks']
        new=second.api('join',profileKey=b,characterId=fresh['id'])
        assert new['starterChoice'] and new['skillPoints']==3
        nt=new['token']
        second.fixture('portal',nt)
        assert second.step(nt,1,action='enter')['room'] is None
        assert second.step(nt,2,action='upgrade',spell='ray',upgrade='power')['skillPoints']==3
        assert second.step(nt,3,action='upgrade',spell='fire',upgrade='power')['slots']==['fire',None,None,None]
        assert second.step(nt,4,action='upgrade',spell='fire',upgrade='power')['skillPoints']==2
        assert second.step(nt,5,action='upgrade',spell='ember',upgrade='power')['skillPoints']==2
        assert second.step(nt,6,action='disconnect')['ok']
        partial=second.api('join',profileKey=b,characterId=fresh['id'])
        assert partial['skillPoints']==2 and partial['slots']==['fire',None,None,None]
        nt=partial['token']
        for seq,invalid in enumerate((['fire','ice'],['fire','ice','ice'],['ice','ray','fire'],['ice','ember','fire'],['ice',{'invalid':0},'fire']),1):
            unchanged=second.step(nt,seq,action='starterSkills',picks=invalid)
            assert unchanged['skillPoints']==2 and unchanged['slots']==['fire',None,None,None]
        done=second.step(nt,6,action='starterSkills',picks=['ice','shadow','spark'])
        assert done['slots']==['ice','shadow','spark',None] and done['skillPoints']==0
        assert set(done['ranks'])=={'ice','shadow','spark'} and all(r=={'power':1,'haste':0} for r in done['ranks'].values())
        duplicate=second.step(nt,7,action='starterSkills',picks=['fire','ice','shadow'])
        assert duplicate['ranks']==done['ranks'] and duplicate['slots']==done['slots'] and duplicate['skillPoints']==0
        assert second.step(nt,8,action='disconnect')['ok']
        restored=second.api('join',profileKey=b,characterId=fresh['id'])
        assert restored['ranks']==done['ranks'] and restored['slots']==done['slots'] and restored['skillPoints']==0
        nt=restored['token']
        second.fixture('portal',nt)
        room=second.step(nt,1,action='enter')['room']['id']
        reset=second.step(nt,2,action='resetSkills',room=room)
        assert reset['skillPoints']==3 and reset['slots']==[None]*4 and not reset['ranks']
        second.fixture('victory',nt)
        after_boss=second.step(nt,3)
        assert after_boss['dreamWins']==[DREAMS[0]['id']]
        assert second.step(nt,4,action='disconnect')['ok']
        one_more=second.api('join',profileKey=b,characterId=fresh['id'])
        assert one_more['dreamWins']==after_boss['dreamWins']
        assert second.step(one_more['token'],1,action='disconnect')['ok']
        other_saved=second.api('profile',profileKey=b)['characters']
        assert all(not c['dreamWins'] for c in other_saved if c['id']!=fresh['id'])
        legacy=second.api('join',school='dark')
        assert len(legacy['players'])==1 and legacy['players'][0]['name']=='Dawn'
        peers=second.step(alternative['token'],1)['players']
        assert len(peers)==1 and 'name' not in peers[0] and peers[0]['hp']==100
        assert 'characterId' not in legacy['me'] and legacy['slots']==['shadow','mist','veil','ice']
    finally:
        second.close()

    third=Running(path)
    try:
        reloaded=third.api('join',profileKey=b,characterId=fresh['id'])
        assert reloaded['dreamWins']==[DREAMS[0]['id']]
    finally:
        third.close()

if __name__=='__main__':
    with tempfile.TemporaryDirectory(prefix='nightmare-profile-test-') as tmp:
        main(str(Path(tmp)/'profiles.sqlite3'))
    print('PASS: profile isolation, disputed name, cap, explicit takeover, distinct roster, persisted XP/points/skills/deck/dreams after backend termination, legacy schema migration, legacy guests')

