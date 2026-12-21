#!/usr/bin/env python3
"""Actual HTTP combat: burst/cadence, rank parity, multi-hit and no hostile healing."""
import json, math, random, sys, threading
from pathlib import Path
from urllib.request import Request, urlopen

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import BOOK, DREAMS, Game, make_http

clock=[100.]
game=Game(clock=lambda:clock[0],rng=random.Random(222))
origin='https://example.test'
http=make_http('127.0.0.1',0,origin,game)
threading.Thread(target=http.serve_forever,daemon=True).start()

def post(endpoint,**data):
    req=Request(f'http://127.0.0.1:{http.server_port}/api/{endpoint}',
                json.dumps(data).encode(),{'Origin':origin,'Content-Type':'application/json'})
    with urlopen(req,timeout=4) as resp:
        return json.load(resp)

def step(token,action,**kw):
    with game.cond:
        clock[0]+=.09
        p=game.players[token]
        defaults={'token':token,'seq':p['seq']+1,'room':p['room'],'action':action}
    return post('step',**(defaults|kw))

def close(actual,expected):
    assert math.isclose(actual,expected,abs_tol=1e-8),(actual,expected)

try:
    for rank in (1,3,5):
        for power,quick in [('firefly','staticTap'),('fire','voltline'),('inferno','thunder'),('scatterfire','stormBurst')]:
            f,e=BOOK[power],BOOK[quick]
            scale=1+.22*(rank-1)
            assert f['damage']>e['damage'] and f['cd']>e['cd']
            ratio=(e['damage']*scale/e['cd'])/(f['damage']*scale/f['cd'])
            assert .95<=ratio<=1.65,(power,quick,ratio)

    a=post('join',school='light',progression=True)['token']
    b=post('join',school='light',progression=True)['token']
    p,q=game.players[a],game.players[b]
    gate=DREAMS[0]
    p.update(x=gate['x'],y=gate['y'])
    q.update(x=gate['x']+8,y=gate['y'])
    r=game.rooms[step(a,'enter')['room']['id']]
    p.update(x=180,y=245,hp=45)
    q.update(x=205,y=245,hp=23)
    p['deck']=['fire','ember','spark','staticTap']
    p['ranks'].update({k:{'power':3,'haste':1} for k in p['deck']})
    foes=[]
    for x,y in [(205,245),(216,252)]:
        m=game.make_mob(r,p,False,1,clock[0]);m.update(x=x,y=y,hp=38,max=40,s=0)
        foes.append(m)
    r['mobs']=foes
    fire=step(a,'cast',spell='fire',x=250,y=245)
    close(fire['cooldowns']['fire'],5.6*.9)
    for m in foes:
        close(m['hp'],38-4.8*1.44)
    shot=step(a,'cast',spell='ember',x=208,y=245)
    close(shot['cooldowns']['ember'],8.4*.9)
    for m in foes:
        close(m['hp'],38-(4.8+6.4)*1.44)
    spark=step(a,'cast',spell='spark',target=foes[0]['id'])
    close(spark['cooldowns']['spark'],1.3*.9)
    close(foes[0]['hp'],38-(4.8+6.4+3.15)*1.44)
    close(foes[1]['hp'],38-(4.8+6.4)*1.44)
    first=foes[0]['hp']
    zap=step(a,'cast',spell='staticTap',target=foes[0]['id'])
    close(zap['cooldowns']['staticTap'],.72*.9)
    close(foes[0]['hp'],first-1.4*1.44)
    step(a,'cast',spell='staticTap',target=foes[0]['id'])
    close(foes[0]['hp'],first-1.4*1.44)
    clock[0]+=.58
    again=step(a,'cast',spell='staticTap',target=foes[0]['id'])
    close(foes[0]['hp'],first-2*1.4*1.44)
    assert again['cooldowns']['fire']>3

    # Both wounded enemies are inside all three healing footprints. Even an
    # enemy ID supplied as 'ally' cannot access the player-only healing path.
    damage=[m['hp'] for m in foes]
    p['deck']=['dawn','renewal','sanctuary','heal']
    for k in p['deck']:
        s=step(a,'cast',spell=k,x=205,y=245,ally=foes[0]['id'])
        assert [m['hp'] for m in foes]==damage
        assert all(m['id'] not in s['room']['effects'][-1].get('healedIds',[]) for m in foes)
    assert p['hp']==q['hp']==100
finally:
    http.shutdown()
    http.server_close()
print('PASS: ranked fire/electric burst vs cadence, exact cooldown and area/target damage, enemies untouched by healing')

