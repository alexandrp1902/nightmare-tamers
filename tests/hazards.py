#!/usr/bin/env python3
"""Fourth-nightmare hazards via game clock, actual HTTP and server snapshots."""
import json
import random
import sys
import threading
from pathlib import Path
from urllib.request import Request,urlopen

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import AMBIENT_WARNINGS,BOUNDS,DREAMS,DURATION,Game,make_http

clock=[100.]
g=Game(clock=lambda:clock[0],rng=random.Random(219))
origin='https://example.test'
http=make_http('127.0.0.1',0,origin,g)
threading.Thread(target=http.serve_forever,daemon=True).start()

def api(path,**data):
    req=Request(f'http://127.0.0.1:{http.server_port}/api/{path}',json.dumps(data).encode(),
        {'Origin':origin,'Content-Type':'application/json'})
    with urlopen(req,timeout=4) as response:
        return json.load(response)

def step(token,**data):
    clock[0]+=.08
    with g.cond:
        seq=g.players[token]['seq']+1
    return api('step',token=token,seq=seq,**data)

def enter(dream,guests):
    assert dream['theme'] in ('bone','spider')
    with g.cond:
        for i,token in enumerate(guests):
            g.players[token].update(x=dream['x']+i*8,y=dream['y'],seen=clock[0])
    snap=step(guests[0],action='enter')
    assert snap['room']['dream']==dream['id']
    with g.cond:
        local=g.rooms[snap['room']['id']]
        local.update(spawn=1e9,med=1e9)
        for i,token in enumerate(guests):
            p=g.players[token]
            assert p['room']==local['id']
            p.update(x=180+i*13,y=245)
    return local

def tick(abs_stamp):
    with g.cond:
        assert abs_stamp>=clock[0]
        clock[0]=abs_stamp
        for p in g.players.values():
            p['seen']=clock[0]
        g.advance()

def place(p,x,y):
    with g.cond:
        p.update(x=x,y=y)

try:
    a=api('join',hazardUi=1)['token']
    b=api('join',hazardUi=1)['token']
    p,q=g.players[a],g.players[b]
    d=DREAMS[3]
    assert d['theme']=='bone'
    r=enter(d,(a,b))
    assert r['hazard_ui']
    start=r['start']
    tick(start+119.8)
    assert not step(a)['room']['warnings']
    assert all(g.make_mob(r,p,False,2,clock[0])['theme']=='bone' for _ in range(50))
    tick(start+120)
    assert not step(a)['room']['warnings']
    later=[g.make_mob(r,p,False,3,clock[0]) for _ in range(120)]
    zombies=[m for m in later if m['theme']=='zombie']
    bones=[m for m in later if m['theme']=='bone']
    assert 10<len(zombies)<60
    assert all(any(m['role']==b['role'] and abs(m['max']-b['max']-1)<1e-8 for b in bones) for m in zombies)
    for role in {m['role'] for m in zombies}:
        assert max(m['s'] for m in zombies if m['role']==role)<min(m['s'] for m in bones if m['role']==role)

    tick(start+179.5)
    assert step(a)['room']['warnings']==[]
    place(p,BOUNDS['l']+12,BOUNDS['u']+12)
    place(q,BOUNDS['l']+17,BOUNDS['u']+12)
    tick(start+180)
    assert step(a)['room']['warnings']==[], 'blocked escape must suppress a telegraph'
    place(p,180,245)
    place(q,193,245)
    tick(r['hazard_at'])
    first=step(a)['room']['warnings'][0]
    assert first['kind']=='meteor' and abs(first['at']-first['start']-1.6)<.001
    place(p,first['x'],first['y'])
    place(q,first['x']+first['r']+24,first['y'])
    tick(start+first['at']-.10)
    assert p['hp']==q['hp']==100
    tick(start+first['at']+.01)
    impact=step(a)
    assert impact['me']['hp']==82 and q['hp']==100
    assert not impact['room']['warnings'] and not impact['room']['hazards']

    place(p,180,245)
    place(q,190,245)
    tick(r['hazard_at'])
    danger=step(a)['room']['warnings'][0]
    assert danger['kind']=='puddle' and abs(danger['at']-danger['start']-1.6)<.001
    place(p,danger['x'],danger['y'])
    place(q,danger['x']+5,danger['y'])
    done=start+danger['at']
    tick(done+.01)
    active=step(a)['room']['hazards'][0]
    assert set(active)=={'id','x','y','r','kind','start','end'}
    assert active['kind']=='puddle' and abs(active['end']-active['start']-4)<.001
    assert p['hp']==76 and q['hp']==94
    tick(done+.4)
    assert p['hp']==76 and q['hp']==94
    place(q,danger['x']+danger['r']+15,danger['y'])
    tick(done+1.04)
    assert p['hp']==70 and q['hp']==94
    tick(done+4.01)
    assert not step(a)['room']['hazards']

    place(p,180,245)
    place(q,190,245)
    tick(start+DURATION-.6)
    pending=step(a)['room']['warnings'][0]
    assert pending['kind']=='meteor'
    tick(start+DURATION)
    boss=step(a)['room']
    assert boss['mobs'][0]['boss'] and boss['mobs'][0]['theme']=='bone'
    assert not boss['hazards'] and boss['warnings']==[pending]
    m=r['mobs'][0]
    place(p,180,245)
    place(q,190,245)
    with g.cond:
        m.update(x=240,y=245,next=clock[0],s=0)
    tick(start+pending['at']-.1)
    assert all(w['kind']=='meteor' for w in step(a)['room']['warnings'])
    tick(start+pending['at']+.01)
    attack=step(a)['room']['warnings']
    assert attack and all(w['kind'] not in AMBIENT_WARNINGS for w in attack)
    with g.cond:
        # Ambient is ready but must wait for the boss warning to end.
        r['hazard_at']=clock[0]
    tick(clock[0]+.02)
    prior=step(a)['room']['warnings']
    assert prior and all(w['kind'] not in AMBIENT_WARNINGS for w in prior)
    tick(start+max(w['at'] for w in prior)+.02)
    resumed=step(a)['room']['warnings']
    assert len(resumed)==1 and resumed[0]['kind']=='puddle'
    tick(start+resumed[0]['at']+.02)
    assert step(a)['room']['hazards'][0]['kind']=='puddle'
    assert step(a,action='exit',room=r['id'])['room'] is None
    assert step(b)['room']['id']==r['id']
    assert step(b,action='exit',room=r['id'])['room'] is None

    old=api('join')['token']
    mixed=enter(d,(a,b,old))
    assert not mixed['hazard_ui']
    tick(mixed['start']+190)
    assert not step(a)['room']['warnings']
    assert all(g.make_mob(mixed,p,False,5,clock[0])['theme']=='bone' for _ in range(50))
    for t in (a,b,old):
        assert step(t,action='exit',room=mixed['id'])['room'] is None

    other=enter(DREAMS[0],(a,b))
    tick(other['start']+190)
    assert not step(a)['room']['warnings']
    assert all(g.make_mob(other,p,False,5,clock[0])['theme']=='spider' for _ in range(50))
finally:
    http.shutdown()
    http.server_close()
print('PASS: hazard-capable room negotiation, zombie wave gate, meteor safety/impact, independent puddle ticks and expiry, boss telegraph coordination, old clients and other dreams')

