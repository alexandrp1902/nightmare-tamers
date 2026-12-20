#!/usr/bin/env python3
"""Exercise timed magic through HTTP, the effective room clock and real damage."""
import json
import math
import random
import sys
import threading
from pathlib import Path
from urllib.request import Request,urlopen

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import DREAMS,Game,make_http

clock=[100.]
g=Game(clock=lambda:clock[0],rng=random.Random(17))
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

def run(sec):
    with g.cond:
        stop=clock[0]+sec
        while clock[0]<stop-.0001:
            clock[0]=min(stop,clock[0]+.05)
            for p in g.players.values():
                p['seen']=clock[0]
            g.advance()

def close(got,expected):
    assert math.isclose(got,expected,abs_tol=.000001),(got,expected)

try:
    a=api('join',school='light',progression=True,pauseUi=1,rewardUi=1)['token']
    b=api('join',school='dark',progression=True,pauseUi=1,rewardUi=1)['token']
    p,q=g.players[a],g.players[b]
    p['points']=32
    for k in ('spark','chain','stormCharge','fire','firefly','scatterfire','inferno','fireOrbit','fireTrail','fireWall'):
        assert step(a,'upgrade',spell=k,upgrade='power')['ranks'][k]['power']==1
    skills=['stormCharge','fireOrbit','fireTrail','fireWall']
    assert step(a,'loadout',slots=skills)['slots']==skills
    assert step(b,'loadout',slots=skills)['slots']==['shadow']
    d=DREAMS[0]
    p.update(x=d['x'],y=d['y'])
    q.update(x=d['x']+9,y=d['y'])
    rid=step(a,'enter')['room']['id']
    r=g.rooms[rid]
    assert r['pause_ui'] and r['reward_ui'] and q['room']==rid
    r.update(spawn=1e9,med=1e9)
    p.update(x=180,y=245,inv=1e9)
    q.update(x=307,y=245,inv=1e9)

    def mob(x,y,hp=20,boss=False):
        m=g.make_mob(r,p,boss,1,g.room_now(r,clock[0]))
        m.update(x=x,y=y,hp=hp,max=hp,s=0)
        return m

    near=mob(215,245)
    clear=mob(140,245)
    r['mobs']=[near,clear]
    r['walls']=[dict(id=g.next_id(),x=197,y=245,rect=(193,218,8,55),end=1e9)]
    activated=step(a,'cast',spell='stormCharge')
    zone=activated['room']['magicZones'][0]
    assert zone['kind']=='stormCharge' and zone['owner']==p['id'] and zone['radius']==120
    assert not activated['room']['effects'][-1]['pulse']
    close(zone['end']-zone['start'],7)
    run(1.07)
    assert near['hp']==clear['hp']==20
    run(.06)
    close(clear['hp'],18.85)
    assert near['hp']==20
    snap=step(b)
    pulse=snap['room']['effects'][-1]
    assert pulse['pulse'] and pulse['targets']==[clear['id']] and pulse['zoneId']==zone['id']
    assert pulse['x']==clear['x'] and pulse['caster']==p['id']
    paused=step(b,'pause')
    paused_cd=paused['room']['elapsed']
    run(6)
    still=step(a)
    assert still['room']['paused'] and still['room']['elapsed']==paused_cd
    assert still['room']['magicZones']==[zone] and near['hp']==20
    close(clear['hp'],18.85)
    assert not step(a,'resume')['room']['paused']
    r['walls']=[]
    run(1.2)
    close(near['hp'],18.85)
    run(6)
    assert not step(a)['room']['magicZones']

    behind=mob(149,245)
    around=mob(250,245)
    r['mobs']=[behind,around]
    p.update(x=180,y=245)
    act=step(a,'cast',spell='fireOrbit')
    assert act['room']['magicZones'][0]['x']==180
    p.update(x=220,y=245)
    run(.90)
    assert step(a)['room']['magicZones'][0]['x']==220 and behind['hp']==20
    close(around['hp'],19.25)
    run(.93)
    close(around['hp'],18.5)
    run(6)
    assert not step(a)['room']['magicZones']

    p.update(x=180,y=245)
    r['mobs']=[]
    assert not step(a,'cast',spell='fireTrail')['room']['magicZones']
    run(1.)
    assert not step(a)['room']['magicZones'], 'no fire if standing still'
    p.update(x=207,y=245)
    run(.50)
    assert len(step(a)['room']['magicZones'])==1
    p.update(x=231,y=245)
    run(.51)
    dots=step(a)['room']['magicZones']
    assert len(dots)==2 and all(z['kind']=='fireTrail' and z['radius']==21 for z in dots)
    assert abs(dots[0]['end']-dots[0]['start']-2.1)<.001
    victim=mob(220,245)
    r['mobs']=[victim]
    run(.06)
    close(victim['hp'],19.45)
    run(.60)
    close(victim['hp'],19.45)
    run(.20)
    close(victim['hp'],18.90)
    assert q['hp']==100
    r['mobs']=[]
    run(8)
    assert not step(a)['room']['magicZones']

    p.update(x=180,y=245)
    r['mobs']=[]
    invalid=step(a,'cast',spell='fireWall',x=500,y=245)
    assert 'fireWall' not in invalid['cooldowns']
    wall=step(a,'cast',spell='fireWall',x=208,y=245)['room']['magicZones'][0]
    assert wall['kind']=='fireWall' and wall['x']==wall['wx']==208
    assert wall['wy']-wall['y']>=30 and not r['walls']
    victim=mob(223,245)
    r['mobs']=[victim]
    run(.06)
    assert victim['hp']==20
    victim.update(x=215)
    run(.06)
    close(victim['hp'],19.1)
    run(.50)
    close(victim['hp'],19.1)
    run(.30)
    close(victim['hp'],18.2)

    step(a,'loadout',slots=['ray','fireWall'])
    boss=mob(208,245,1,boss=True)
    r['mobs']=[boss]
    win=step(a,'cast',spell='ray',x=208,y=245)
    assert win['room']['completed'] and not win['room']['magicZones']
    assert step(a,'exit')['room'] is None
    assert step(b,'exit')['room'] is None

    # Old clients do not unlock new actions but can share the safe visuals
    # and normal enemy state with a modern caster in a mixed room.
    old=api('join',school='dark')['token']
    p.update(x=d['x'],y=d['y'])
    g.players[old].update(x=d['x']+9,y=d['y'])
    mixed=step(a,'enter')
    r=g.rooms[mixed['room']['id']]
    assert g.players[old]['room']==r['id']
    assert not mixed['room']['pauseSupported']
    step(a,'loadout',slots=['fireOrbit'])
    p.update(x=180,y=245)
    assert step(a,'cast',spell='fireOrbit')['room']['magicZones']
    observed=step(old)
    assert observed['room']['magicZones'][0]['owner']==p['id'] and observed['me']['hp']==100
    assert step(a,'exit')['room'] is None
    assert step(old)['room']['magicZones']==[]
finally:
    http.shutdown()
    http.server_close()
print('PASS: timed strikes, moving aura, movement-only fire trail, once-per-caster pulses, nonblocking fire wall, pause, win/exit and mixed legacy clients')

