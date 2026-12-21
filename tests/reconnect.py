#!/usr/bin/env python3
"""Actual HTTP regression for retaining a living hero in the same dream."""
import json
from pathlib import Path
import random
import sys
import threading
from tempfile import TemporaryDirectory
from urllib.error import HTTPError
from urllib.request import Request, urlopen

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import BATTLE_RECONNECT_LEASE, DREAMS, Game, LEASE, make_http

def run(db):
    time=[100.]
    g=Game(clock=lambda:time[0],rng=random.Random(75),db_path=db)
    origin='https://example.test'
    http=make_http('127.0.0.1',0,origin,g)
    server=threading.Thread(target=http.serve_forever)
    server.start()

    def api(path, status=200, **body):
        req=Request(f'http://127.0.0.1:{http.server_port}/api/{path}',json.dumps(body).encode(),
                    {'Content-Type':'application/json','Origin':origin})
        try:
            resp=urlopen(req,timeout=4)
        except HTTPError as error:
            resp=error
        with resp:
            assert resp.code==status,(path,resp.code,status)
            return json.load(resp)

    def hero(i):
        key=api('profile')['profileKey']
        cid=api('character',201,profileKey=key,name=f'Hero {i}',school='light')['character']['id']
        return dict(profileKey=key,characterId=cid,reconnectUi=1,pauseUi=1,rewardUi=1)

    def step(token, status=200, **kwargs):
        with g.cond:
            time[0]+=.09
            p=g.players.get(token)
            body=dict(token=token,seq=p['seq']+1 if p else 1,room=p['room'] if p else None)
            body.update(kwargs)
        return api('step',status,**body)

    def next_time(seconds, keep=()):
        with g.cond:
            time[0]+=seconds
            for token in keep:
                g.players[token]['seen']=time[0]
            g.advance()

    def enter(*tokens):
        d=DREAMS[0]
        with g.cond:
            for t in tokens:
                g.players[t].update(x=d['x'],y=d['y'],seen=time[0])
        return step(tokens[0],action='enter')['room']['id']

    try:
        roster=[hero(i) for i in range(10)]
        tokens=[api('join',**h)['token'] for h in roster]
        rid=enter(*tokens)
        a,b,c,d=tokens[:4]
        with g.cond:
            assert len(g.members(g.rooms[rid]))==10
            g.rooms[rid].update(spawn=time[0]+100,med=time[0]+100)
            aid=g.players[a]['id']; xy=(g.players[a]['x'],g.players[a]['y'])
            g.players[a].update(hp=57,kills=4,cd={'ray':time[0]+100})
            g.players[b].update(hp=72)
        next_time(LEASE+12,keep=tokens[2:])
        peers=step(c)
        assert peers['room']['id']==rid and peers['room']['elapsed']>LEASE
        assert api('join',409,**roster[0])['error']=='battle_reconnect'
        same=step(a,mx=0)
        assert same['room']['id']==rid and same['me']['id']==aid and same['me']['hp']==57
        assert (same['me']['x'],same['me']['y'])==xy
        assert same['me']['kills']==4 and 52<same['cooldowns']['ray']<60
        # A reload authorizes a takeover without allocating a new room or resetting HP.
        bid=g.players[b]['id']
        renewed=api('join',resume=True,**roster[1])
        assert renewed['token']!=b and renewed['me']['id']==bid
        assert renewed['room']['id']==rid and renewed['me']['hp']==72 and renewed['ackSeq']==0
        assert step(b,401)['error']=='expired'
        assert step(renewed['token'])['room']['id']==rid
        # Confirmed leave is permanent for this battle; other members remain.
        assert step(a,action='exit')['room'] is None
        assert api('join',409,**roster[0])['error']=='character_active'
        assert api('join',resume=True,**roster[0])['room'] is None
        with g.cond:
            g.players[d]['hp']=0
        assert api('join',409,**roster[3])['error']=='character_active'
        assert api('join',resume=True,**roster[3])['room'] is None
        assert step(c)['room']['id']==rid

        lone=hero(11)
        solo=api('join',**lone)['token']
        rid2=enter(solo)
        with g.cond:
            g.rooms[rid2].update(spawn=time[0]+100,med=time[0]+100)
            g.players[solo]['hp']=46
        next_time(9)
        frozen=g.room_now(g.rooms[rid2],time[0])-g.rooms[rid2]['start']
        next_time(47)
        assert g.room_now(g.rooms[rid2],time[0])-g.rooms[rid2]['start']==frozen
        reloaded=api('join',resume=True,**lone)
        assert reloaded['room']['id']==rid2 and reloaded['me']['hp']==46
        assert abs(reloaded['room']['elapsed']-frozen)<1e-8
        paused=step(reloaded['token'],action='pause')
        assert paused['room']['paused']
        next_time(BATTLE_RECONNECT_LEASE+1)
        assert rid2 not in g.rooms
        assert step(reloaded['token'],401)['error']=='expired'
        assert api('join',resume=True,**lone)['room'] is None
        print('PASS: 10-player battle, 42-second outage via same token and reload, HP/position actor/score/cooldown retained, no return after exit/death, empty battle freezes, grace expires.')
    finally:
        http.shutdown()
        server.join()
        http.server_close()
        g.profiles.conn.close()

if __name__=='__main__':
    with TemporaryDirectory() as tmp:
        run(Path(tmp)/'profiles.sqlite3')

