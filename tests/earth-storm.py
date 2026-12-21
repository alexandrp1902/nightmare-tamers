#!/usr/bin/env python3
"""Exercise new earth/storm spells through the HTTP game entry point."""
import json
import math
import random
import sys
import threading
from pathlib import Path
from urllib.request import Request, urlopen

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import BOOK, DREAMS, Game, make_http, blocked

clock=[100.]
g=Game(clock=lambda:clock[0],rng=random.Random(9))
origin='https://spells.test'
http=make_http('127.0.0.1',0,origin,g)
threading.Thread(target=http.serve_forever,daemon=True).start()

def api(endpoint,**data):
    req=Request(f'http://127.0.0.1:{http.server_port}/api/{endpoint}',
        json.dumps(data).encode(),{'Origin':origin,'Content-Type':'application/json'})
    with urlopen(req,timeout=4) as response:
        return json.load(response)

def step(token,action='poll',**data):
    with g.cond:
        clock[0]+=.09
        p=g.players[token]
        q=dict(token=token,seq=p['seq']+1,room=p['room'])
    return api('step',action=action,**q,**data)

def run(seconds):
    with g.cond:
        end=clock[0]+seconds
        while clock[0]<end-.0001:
            clock[0]=min(end,clock[0]+.05)
            for p in g.players.values():
                p.update(seen=clock[0],inv=1e9)
            g.advance()

def eq(a,b):
    assert math.isclose(a,b,abs_tol=1e-6),(a,b)

try:
    tok=api('join',school='light',progression=True,pauseUi=1,rewardUi=1)['token']
    p=g.players[tok];p['points']=20
    keys=['stoneWall','thornWall','stormBurst','stormCloud']
    for k in ('earth','thorn','staticTap',*keys):
        assert step(tok,'upgrade',spell=k,upgrade='power')['ranks'][k]['power']==1
    assert step(tok,'loadout',slots=keys)['slots']==keys
    d=DREAMS[0];p.update(x=d['x'],y=d['y'])
    r=g.rooms[step(tok,'enter')['room']['id']]
    r.update(spawn=1e9,med=1e9)
    p.update(x=175,y=245,inv=1e9)
    def mob(x,y,speed=0):
        m=g.make_mob(r,p,False,1,g.room_now(r,clock[0]))
        m.update(x=x,y=y,hp=20,max=20,s=speed,ranged=False,emerge_until=0)
        return m
    m=mob(266,245,68);r['mobs']=[m]
    assert not step(tok,'cast',spell='thornWall',x=180,y=245)['room']['walls']
    wall=step(tok,'cast',spell='thornWall',x=211,y=245)['room']['walls'][0]
    assert (wall['kind'],wall['w'],wall['h'])==('thornWall',12,104)
    assert 'stoneWall' not in step(tok,'cast',spell='stoneWall',x=211,y=245)['cooldowns']
    rounded=False
    for _ in range(84):
        run(.05)
        assert not blocked(m['x'],m['y'],7,r['walls'])
        if m['x']<wall['x']-7:
            rounded=True
    assert rounded and 0<m['hp']<=20
    run(2.2);assert not step(tok)['room']['walls']
    r['mobs']=[]
    stone=step(tok,'cast',spell='stoneWall',x=210,y=245)['room']['walls'][0]
    assert stone['kind']=='stoneWall'
    left=mob(145,245);right=mob(210+24,245);high=mob(175,279);r['mobs']=[left,right,high]
    step(tok,'cast',spell='stormBurst')
    eq(left['hp'],20-BOOK['stormBurst']['damage']);eq(high['hp'],20-BOOK['stormBurst']['damage']);eq(right['hp'],20)
    r['walls']=[];p.update(x=175,y=245)
    inside=mob(221,260);enter=mob(302,245);outside=mob(340,245)
    r['mobs']=[inside,enter,outside]
    snap=step(tok,'cast',spell='stormCloud',x=209,y=245)
    zone=next(z for z in snap['room']['magicZones'] if z['kind']=='stormCloud')
    assert (zone['x'],zone['y'],zone['radius'])==(209,245,65)
    eq(zone['end']-zone['start'],6)
    p.update(x=150,y=245)
    run(.55)
    eq(inside['hp'],20-BOOK['stormCloud']['damage']);eq(enter['hp'],20);eq(outside['hp'],20)
    snap=step(tok)
    assert (snap['room']['magicZones'][0]['x'],snap['room']['magicZones'][0]['y'])==(209,245)
    enter.update(x=229,y=250)
    run(1.05);eq(inside['hp'],20-2*BOOK['stormCloud']['damage']);eq(enter['hp'],20-BOOK['stormCloud']['damage'])
    step(tok,'pause');run(3)
    eq(inside['hp'],20-2*BOOK['stormCloud']['damage']);eq(enter['hp'],20-BOOK['stormCloud']['damage'])
    step(tok,'resume');run(5)
    assert not step(tok)['room']['magicZones']
    assert inside['hp']<20-2*BOOK['stormCloud']['damage']
    eq(outside['hp'],20)
    print('PASS: HTTP for thorn/stone obstacle detours, all-direction lightning, fixed storm area and later entrants, pause and expiration')
finally:
    http.shutdown()

