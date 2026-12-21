#!/usr/bin/env python3
"""HTTP entry-point regression for independent, negotiated multiplayer pause."""
import json
from pathlib import Path
import random
import sys
import threading
from tempfile import TemporaryDirectory
from urllib.request import Request,urlopen

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import Game,DREAMS,LEASE,make_http
from inventory import _item

def run(path):
    wall=[100.]
    g=Game(clock=lambda:wall[0],rng=random.Random(30),db_path=path)
    origin='https://example.test'
    http=make_http('127.0.0.1',0,origin,g)
    server=threading.Thread(target=http.serve_forever)
    server.start()
    def api(route, **body):
        req=Request(f'http://127.0.0.1:{http.server_port}/api/{route}',json.dumps(body).encode(),
                    {'Content-Type':'application/json','Origin':origin})
        with urlopen(req,timeout=4) as resp:
            return json.load(resp)
    def join(name, support=1):
        key=api('profile')['profileKey']
        cid=api('character',profileKey=key,name=name,school='light')['character']['id']
        return api('join',profileKey=key,characterId=cid,inventoryUi=1,rewardUi=1,pauseUi=support)['token']
    def step(token, **changes):
        with g.cond:
            wall[0]+=.071
            p=g.players[token]
            base=dict(token=token,room=p['room'],seq=p['seq']+1)
            base.update(changes)
        return api('step',**base)
    def enter(d,*tokens):
        with g.cond:
            for t in tokens:
                g.players[t].update(x=d['x'],y=d['y'],seen=wall[0])
        return step(tokens[0],action='enter')['room']['id']
    def tick(dt):
        with g.cond:
            wall[0]+=dt
            g.advance()
    def brief(snapshot):
        return (snapshot['room']['elapsed'],snapshot['room']['remaining'],
                snapshot['room']['warnings'],snapshot['room']['hazards'],snapshot['room']['mobs'],
                snapshot['room']['effects'],snapshot['room']['walls'],snapshot['groundItems'],
                snapshot['cooldowns'],snapshot['shield'],snapshot['me']['hp'],
                snapshot['me']['x'],snapshot['me']['y'])
    try:
        a,b,c,d,e=(join(name) for name in ('Leader','Helper','Other dream','City runner','Expired member'))
        rid=enter(DREAMS[0],a,b,e)
        oid=enter(DREAMS[1],c)
        with g.cond:
            r,o=g.rooms[rid],g.rooms[oid]
            p,q,other,city=(g.players[t] for t in (a,b,c,d))
            p.update(x=180,y=245,cd={'ray':wall[0]+2.5},shield=wall[0]+3.5)
            q.update(x=195,y=249,hp=0)
            o.update(spawn=wall[0]+.5,med=wall[0]+7)
            start=r['start']; now=wall[0]
            r['warnings']=[dict(kind='meteor',x=180,y=245,r=18,at=now+.70,start=now-.2,damage=12)]
            r['hazards']=[dict(id=91,kind='puddle',x=220,y=280,r=20,start=now-.6,end=now+2,ready={})]
            r['walls']=[dict(id=92,rect=[-80,242,20,10],end=now+1.1)]
            r['fx']=[dict(id=93,spell='ray',at=now-start,x=250,y=245)]
            r['mobs']=[g.make_mob(r,p,False,1,now)]
            r['item_ground']=[dict(_item('star-hat'),x=p['x'],y=p['y'],end=now+1.4)]
        assert not step(b,action='pause',room=oid)['room']['paused']
        assert not step(c,action='pause',room=True)['room']['paused']
        paused=step(b,action='pause')  # Downed member who didn't launch the room.
        assert paused['room']['paused'] and paused['room']['pauseSupported']
        a0=step(a)
        m0=brief(a0)
        assert a0['room']['paused'] and a0['room']['id']==rid
        city0=step(d,mx=-1)['me']['x']
        other0=step(c,mx=1)['room']['remaining']
        tick(.3)
        assert city['x']<city0
        tick(.4)
        assert brief(step(a,mx=1))==m0
        assert brief(step(a,action='cast',spell='ray',x=250,y=245))==m0
        assert brief(step(a,action='inventory',op='pickup',item=a0['groundItems'][0]['id']))==m0
        assert step(b,action='pause')['room']['elapsed']==m0[0]  # No reset on repeat.
        assert step(d)['me']['x']<city0
        other_state=step(c)
        assert not other_state['room']['paused'] and other_state['room']['remaining']<other0
        assert other_state['room']['spawnWarnings']  # The independent wave is warning.
        tick(1.55)
        assert step(c)['room']['mobs']  # Then the wave spawns while the first room is paused.
        a1=step(a)
        assert a1['simTime']>a0['simTime'] and brief(a1)==m0
        # The gameplay timer is still frozen while stale real-time leases expire.
        with g.cond:
            wall[0]+=LEASE+.1
            for token in (a,b,c,d):
                g.players[token]['seen']=wall[0]
            g.advance()
            assert e not in g.players and rid in g.rooms
        assert brief(step(a))==m0
        resumed=step(b,action='resume')
        assert not resumed['room']['paused'] and abs(resumed['room']['elapsed']-m0[0])<1e-9
        assert abs(resumed['room']['warnings'][0]['at']-m0[2][0]['at'])<1e-9
        same=step(b,action='resume')
        assert same['room']['elapsed']>resumed['room']['elapsed']
        still=step(a)
        assert abs(still['me']['x']-a0['me']['x'])<1e-9 and still['room']['warnings']
        assert 0<still['cooldowns']['ray']<a0['cooldowns']['ray']
        tick(.75)
        advanced=step(a,mx=1)
        assert not advanced['room']['warnings'] and advanced['groundItems']
        tick(.09)
        assert step(a)['me']['x']>advanced['me']['x']
        # Near the boss threshold, a long real-world pause still doesn't skip it.
        with g.cond:
            now=g.room_now(r,wall[0])
            r.update(start=now-299.69,boss=False,mobs=[],walls=[],orbs=[],hazards=[],warnings=[],spawn=now+20,med=now+20)
        frozen=step(a,action='pause')
        tick(2.1)
        assert not step(a)['room']['mobs'] and abs(step(a)['room']['elapsed']-frozen['room']['elapsed'])<1e-9
        step(b,action='resume')
        tick(.4)
        assert step(a)['room']['mobs'][0]['boss']
        assert step(a,action='pause')['room']['paused']
        assert step(a,action='exit')['room'] is None
        assert step(b)['room']['id']==rid and step(b)['room']['paused']
        assert not step(b,action='resume')['room']['paused']
        assert step(b,action='exit')['room'] is None
        assert step(c)['room']['id']==oid  # Neither exit paused/ended another dream.

        legacy=join('Legacy guest',True)     # Booleans do not negotiate support.
        mixed=enter(DREAMS[0],a,legacy)
        assert not step(a,action='pause')['room']['paused'] and not step(legacy)['room']['pauseSupported']
        assert step(legacy,action='exit')['room'] is None and step(a)['room']['id']==mixed
        assert step(a,action='exit')['room'] is None
        end=enter(DREAMS[0],a)
        with g.cond:
            g.rooms[end]['completed']=True
        win=step(a,action='pause')['room']
        assert not win['paused'] and not win['pauseSupported']
    finally:
        http.shutdown();server.join();http.server_close();g.profiles.conn.close()
if __name__=='__main__':
    with TemporaryDirectory() as d:
        run(str(Path(d)/'pause.sqlite'))
    print('PASS: group pause through HTTP, only current room, timer and combat clocks frozen, real leases, and personal exits')

