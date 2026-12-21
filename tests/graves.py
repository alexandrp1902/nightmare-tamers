#!/usr/bin/env python3
"""Bone graves, truly protected emergence, layout negotiation and safe fallback."""
import json
import math
import random
import sys
import threading
from pathlib import Path
from urllib.request import Request,urlopen

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import BONE_GRAVES,BOUNDS,DREAMS,GRAVE_EMERGENCE,Game,blocked,distance,line_of_sight,make_http

clock=[100.]
g=Game(clock=lambda:clock[0],rng=random.Random(182))
origin='https://example.test'
http=make_http('127.0.0.1',0,origin,g)
threading.Thread(target=http.serve_forever,daemon=True).start()

def api(path,**data):
    req=Request(f'http://127.0.0.1:{http.server_port}/api/{path}',json.dumps(data).encode(),
        {'Origin':origin,'Content-Type':'application/json'})
    with urlopen(req,timeout=4) as r:
        return json.load(r)

def step(t,action='poll',**data):
    with g.cond:
        clock[0]+=.08
        p=g.players[t]
        seq=p['seq']+1
        room=p['room']
    return api('step',token=t,seq=seq,room=room,action=action,**data)

def advance(dt):
    with g.cond:
        clock[0]+=dt
        for p in g.players.values():
            p['seen']=clock[0]
        g.advance()

def portal(d,tokens):
    for i,t in enumerate(tokens):
        g.players[t].update(x=d['x']+i*8,y=d['y'],seen=clock[0])
    entered=step(tokens[0],'enter')
    r=g.rooms[entered['room']['id']]
    r.update(med=1e9,spawn=1e9)
    return entered,r

try:
    assert 60<=len(BONE_GRAVES)<=130
    assert len({z['id'] for z in BONE_GRAVES})==len(BONE_GRAVES)
    assert max(z['x'] for z in BONE_GRAVES)-min(z['x'] for z in BONE_GRAVES)>.75*(BOUNDS['r']-BOUNDS['l'])
    assert max(z['y'] for z in BONE_GRAVES)-min(z['y'] for z in BONE_GRAVES)>.75*(BOUNDS['d']-BOUNDS['u'])
    assert all(not blocked(z['x'],z['y'],18) and all(distance(z,d)>d['r']+20 for d in DREAMS) for z in BONE_GRAVES)
    a=api('join',bossUi=1,pauseUi=1,progression=True)['token']
    b=api('join',bossUi=1,pauseUi=1)['token']
    old=api('join')['token']
    p,q=g.players[a],g.players[b]
    d=DREAMS[3]
    entered,r=portal(d,(a,b))
    assert tuple(entered['room']['graves'])==BONE_GRAVES
    assert entered['room']['graveLayout']=='bone-v1'
    for _ in range(3):
        assert 'graves' in step(a)['room']
    assert 'graves' not in step(a)['room'] and step(a)['room']['graveLayout']=='bone-v1'
    assert tuple(step(b)['room']['graves'])==BONE_GRAVES

    p.update(x=180,y=245)
    q.update(x=193,y=245)
    r['spawn']=g.room_now(r,clock[0])
    advance(.05)
    warned=step(a)['room']
    assert len(warned['spawnWarnings'])>=2 and not warned['mobs']
    assert any(z['grave'] for z in warned['spawnWarnings'])
    assert all(1.49<=z['at']-z['start']<=1.51 for z in warned['spawnWarnings'])
    advance(r['spawn']-g.room_now(r,clock[0])+.001)
    snap=step(a)['room']
    assert len(snap['mobs'])>=2
    created={m['grave']:m for m in snap['mobs'] if 'grave' in m}
    assert created and all(0<=m['emerge']<.2 for m in created.values())
    coords={z['id']:z for z in BONE_GRAVES}
    assert all(m['x']==coords[key]['x'] and m['y']==coords[key]['y'] for key,m in created.items())
    assert all(distance(m,p)>90 and distance(m,q)>90 for m in r['mobs'])

    m=next(m for m in r['mobs'] if 'grave' in m)
    r['mobs']=[m]
    r['spawn']=1e9
    p.update(x=m['x'],y=m['y'])
    before=(m['x'],m['y'],m['hp'])
    advance(.10)
    assert (m['x'],m['y'],m['hp'])==before and p['hp']==100
    x,y=next((m['x']+dx,m['y']+dy) for dx,dy in ((25,0),(-25,0),(0,25),(0,-25))
             if not blocked(m['x']+dx,m['y']+dy) and line_of_sight(m['x']+dx,m['y']+dy,m['x'],m['y']))
    p.update(x=x,y=y)
    step(a,'cast',spell='ray',x=m['x'],y=m['y'])
    assert m['hp']==before[2]
    paused=step(b,'pause')['room']
    progress=paused['mobs'][0]['emerge']
    advance(4.)
    still=step(a)['room']
    assert still['paused'] and abs(still['mobs'][0]['emerge']-progress)<.0001
    peer_still=step(b)['room']['mobs'][0]
    assert peer_still['grave']==still['mobs'][0]['grave'] and peer_still['emerge']==still['mobs'][0]['emerge']
    step(b,'resume')
    resumed=step(a)['room']['mobs'][0]
    peer_resumed=step(b)['room']['mobs'][0]
    assert resumed['grave']==peer_resumed['grave']==peer_still['grave']
    assert progress<resumed['emerge']<=peer_resumed['emerge']<1
    advance(GRAVE_EMERGENCE+.02)
    resolved=step(a)['room']['mobs'][0]
    assert 'emerge' not in resolved and 'grave' not in resolved
    assert (m['x'],m['y'])!=before[:2]
    p['cd'].clear()
    step(a,'cast',spell='ray',x=m['x'],y=m['y'])
    assert m['hp']<before[2]
    assert not g.room_now(r,clock[0])<m['emerge_until']

    # Exhaustion has a safe normal-spawn fallback and never affects a boss.
    now=g.room_now(r,clock[0])
    r['grave_ready']={z['id']:now+90 for z in BONE_GRAVES}
    extra=g.make_mob(r,p,False,3,now)
    boss=g.make_mob(r,p,True,5,now)
    assert 'grave' not in extra and not blocked(extra['x'],extra['y'])
    assert 'grave' not in boss and boss['boss']
    ids=r['id']
    step(a,'exit');step(b,'exit')
    assert ids not in g.rooms

    entered,mixed=portal(d,(a,old))
    assert 'graves' not in entered['room'] and 'graveLayout' not in entered['room']
    assert all('grave' not in g.make_mob(mixed,p,False,3,clock[0]) for _ in range(12))
    step(a,'exit');step(old,'exit')
    later,other=portal(DREAMS[0],(a,b))
    assert 'graveLayout' not in later['room']
    assert 'grave' not in g.make_mob(other,p,False,4,clock[0])
finally:
    http.shutdown()
    http.server_close()
print(f'PASS: {len(BONE_GRAVES)} usable graves, modern bone only, asynchronous nonmoving safe emergence, pause, finite fallback, unchanged bosses')

