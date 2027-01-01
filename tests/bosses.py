#!/usr/bin/env python3
"""Boss variants, telegraphed damage and effective-clock frost via real HTTP."""
import json
import math
import random
import sys
import threading
from pathlib import Path
from urllib.request import Request,urlopen

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import DREAMS,DURATION,Game,blocked,make_http

clock=[100.]
g=Game(clock=lambda:clock[0],rng=random.Random(53))
origin='https://example.test'
http=make_http('127.0.0.1',0,origin,g)
threading.Thread(target=http.serve_forever,daemon=True).start()

def api(endpoint,**data):
    req=Request(f'http://127.0.0.1:{http.server_port}/api/{endpoint}',json.dumps(data).encode(),
        {'Origin':origin,'Content-Type':'application/json'})
    with urlopen(req,timeout=4) as response:
        return json.load(response)

def step(t,action='poll',**data):
    with g.cond:
        clock[0]+=.08
        p=g.players[t]
        seq=p['seq']+1
        room=p['room']
    return api('step',token=t,seq=seq,room=room,action=action,**data)

def tick(at):
    with g.cond:
        assert at>=clock[0],(at,clock[0])
        clock[0]=at
        for p in g.players.values():
            p['seen']=clock[0]
        g.advance()

def event(r,rel,offset=.015):
    tick(r['start']+r['paused_total']+rel+offset)

def enter(d,tokens,flags=True):
    with g.cond:
        for i,t in enumerate(tokens):
            g.players[t].update(x=d['x']+i*8,y=d['y'],seen=clock[0])
    snap=step(tokens[0],'enter')
    assert snap['room']['dream']==d['id']
    r=g.rooms[snap['room']['id']]
    r.update(spawn=1e9,med=1e9)
    for t in tokens:
        assert g.players[t]['room']==r['id']
    event(r,DURATION)
    return r

def telegraph(r,m,p,q,case):
    p.update(x=230,y=245,vx=0,vy=0,mx=0,my=0)
    q.update(x=195,y=300,vx=0,vy=0,mx=0,my=0)
    m.update(x=180,y=245,next=g.room_now(r,clock[0]),s=0)
    if case is not None:
        m['cycle']=case
    tick(clock[0]+.03)
    return r['warnings']

def leave(*tokens):
    for t in tokens:
        assert step(t,'exit')['room'] is None

try:
    a=api('join',bossUi=1,pauseUi=1)['token']
    b=api('join',bossUi=1,pauseUi=1)['token']
    old=api('join')['token']
    p,q=g.players[a],g.players[b]
    r=enter(DREAMS[2],(a,b))
    assert g.players[old]['room'] is None and not step(old)['room']
    boss=step(a)['room']['mobs'][0]
    assert boss['bossKind']==boss['theme']=='dragon'
    assert boss['max']==41.6 # 800 design HP × 1.30 party scale / 25 units
    assert all(g.make_mob(r,p,False,5,clock[0])['theme']=='snake' for _ in range(8))
    m=r['mobs'][0]
    telegraph(r,m,p,q,0)
    breath=step(a)['room']['warnings'][0]
    assert breath['kind']=='dragonBreath' and breath['r']==25 and breath['size']==g.boss_line(r,breath['x'],breath['y'],breath['a'])
    assert abs(breath['at']-breath['start']-1.65*2/3)<.001
    paused=step(b,'pause')['room']
    tick(clock[0]+5)
    still=step(a)['room']
    assert still['paused'] and still['elapsed']==paused['elapsed']
    assert still['warnings']==[breath] and p['hp']==q['hp']==100
    assert not step(a,'resume')['room']['paused']
    event(r,breath['at'])
    assert p['hp']==80 and q['hp']==100

    # A conjured obstacle dropped after the warning prevents damage behind it.
    telegraph(r,m,p,q,0)
    repeat=step(a)['room']['warnings'][0]
    r['walls']=[dict(id=g.next_id(),x=205,y=245,rect=(200,219,10,57),end=g.room_now(r,clock[0])+15)]
    event(r,repeat['at'])
    assert p['hp']==80 and q['hp']==100
    r['walls']=[]

    telegraph(r,m,p,q,1)
    wind=step(a)['room']['warnings'][0]
    assert wind['kind']=='dragonWind' and wind['inner']==55 and wind['r']==110
    p.update(x=260,y=245)
    q.update(x=170,y=245)
    event(r,wind['at'])
    assert p['hp']==63 and q['hp']==100

    telegraph(r,m,p,q,2)
    meteors=step(a)['room']['warnings']
    assert 2<=len(meteors)<=4 and {m['kind'] for m in meteors}=={'dragonMeteor'}
    assert [m['at'] for m in meteors]==sorted(m['at'] for m in meteors)
    for i,z in enumerate(meteors):
        assert all(math.hypot(z['x']-w['x'],z['y']-w['y'])>=65-1e-9 for w in meteors[:i])
    safe=next((x,y) for x in range(120,360,14) for y in range(170,340,14) if not blocked(x,y)
              and all(math.hypot(x-z['x'],y-z['y'])>z['r']+10 for z in meteors))
    p.update(x=safe[0],y=safe[1])
    q.update(x=meteors[0]['x'],y=meteors[0]['y'])
    event(r,max(z['at'] for z in meteors))
    assert p['hp']==63 and q['hp']==82
    leave(a,b)

    r=enter(DREAMS[3],(a,b))
    m=r['mobs'][0]
    assert step(a)['room']['mobs'][0]['bossKind']=='iceking'
    assert g.make_mob(r,p,False,4,clock[0])['theme']=='bone'
    telegraph(r,m,p,q,0)
    frost=step(a)['room']['warnings'][0]
    assert frost['kind']=='iceFreeze' and frost['slow']==2.3
    q.update(x=305,y=245)
    event(r,frost['at'])
    cold=step(a)
    assert cold['me']['hp']==85 and q['hp']==100 and cold['me']['slow']>2
    qpeer=step(b)['players'][0]
    assert qpeer['slow']>2
    step(a,mx=1)
    tick(clock[0]+.09)
    assert abs(p['vx']-74.8)<.01
    stopped=step(b,'pause')
    before=step(a)['me']['slow']
    tick(clock[0]+5)
    assert step(a)['me']['slow']==before
    step(b,'resume')
    m['next']=g.room_now(r,clock[0])+100
    tick(clock[0]+3)
    assert step(a,mx=1)['me']['slow']==0
    tick(clock[0]+.09)
    assert p['vx']==136
    telegraph(r,m,p,q,1)
    shards=step(a)['room']['warnings']
    assert len(shards)==3 and {z['kind'] for z in shards}=={'iceShard'}
    leave(a,b)

    r=enter(next(d for d in DREAMS if d['id']=='mirror-dream'),(a,b))
    m=r['mobs'][0]
    assert step(a)['room']['mobs'][0]['bossKind']=='mirror'
    telegraph(r,m,p,q,0)
    bolt=step(a)['room']['warnings'][0]
    assert bolt['kind']=='stormBolt' and 'a' in bolt
    event(r,bolt['at'])
    assert p['hp']==80 and q['hp']==100
    telegraph(r,m,p,q,2)
    assert {z['kind'] for z in step(a)['room']['warnings']}=={'stormBurst'}
    leave(a,b)

    for d,kind in zip(DREAMS[:2],('spider','vampire')):
        r=enter(d,(a,b))
        m=r['mobs'][0]
        assert step(a)['room']['mobs'][0]['bossKind']==kind
        telegraph(r,m,p,q,0)
        assert {z['kind'] for z in step(a)['room']['warnings']}=={'strip'}
        leave(a,b)

    r=enter(DREAMS[2],(a,old))
    m=r['mobs'][0]
    legacy=step(old)['room']['mobs'][0]
    assert legacy['theme']=='snake' and 'bossKind' not in legacy
    telegraph(r,m,p,g.players[old],0)
    assert {z['kind'] for z in step(old)['room']['warnings']}=={'strip'}
finally:
    http.shutdown()
    http.server_close()
print('PASS: modern boss variants, legacy fallback, dragon attack geometry and cover, freeze speed and pause, mirror lightning, approved party HP and tier damage scaling')

