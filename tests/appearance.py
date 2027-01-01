#!/usr/bin/env python3
"""Round-trip appearance, physical velocity and input ack in the guest API."""
import json
import random
import sys
import threading
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request,urlopen

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import Game, DREAMS, LEGACY_LOOK_OPTIONS, STALE_INPUT, make_http, LOOK_OPTIONS, sanitize_look

assert LOOK_OPTIONS['face']==32 and LOOK_OPTIONS['hat']==11
assert sanitize_look({'face':31,'hat':10,'skin':9,'hair':9})==dict(face=31,hat=10,skin=9,hair=9,dye=0,top=0,fit=0,pants=0,lower=0)
assert sanitize_look({'face':400,'hat':400})['face']==6 and sanitize_look({'face':400,'hat':400})['hat']==4

clock=[100.]
g=Game(clock=lambda:clock[0],rng=random.Random(5))
origin='https://example.test'
http=make_http('127.0.0.1',0,origin,g)
threading.Thread(target=http.serve_forever,daemon=True).start()

def api(endpoint,**payload):
    req=Request(f'http://127.0.0.1:{http.server_port}/api/{endpoint}',
      json.dumps(payload).encode(),{'Origin':origin,'Content-Type':'application/json'})
    with urlopen(req,timeout=4) as r:
        return json.load(r)

def step(a,**payload):
    clock[0]+=.08
    with g.cond:
        p=g.players[a['token']]
        return_payload=dict(token=a['token'],seq=p['seq']+1,room=p['room'],**payload)
    return api('step',**return_payload)

def remote(response,guest):
    return next(p for p in response['players'] if p['id']==guest['me']['id'])

try:
    allowed=Request(f'http://127.0.0.1:{http.server_port}/api/step',method='OPTIONS',headers={
        'Origin':origin,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type'})
    with urlopen(allowed,timeout=4) as response:
        assert response.status==204 and response.headers['Access-Control-Max-Age']=='600'
        assert response.headers['Access-Control-Allow-Origin']==origin
    rejected=Request(allowed.full_url,method='OPTIONS',headers={'Origin':'https://invalid.test'})
    try:
        urlopen(rejected,timeout=4)
        raise AssertionError('wrong origin accepted')
    except HTTPError as err:
        assert err.code==403 and 'Access-Control-Max-Age' not in err.headers

    avatar=dict(face=5,skin=3,hair=2,dye=4,hat=3,top=7,fit=2,pants=6,lower=2)
    a=api('join',progression=True,look=avatar)
    b=api('join',look=dict(face=400,skin=-5,hair=True,dye='<a>',hat=2,top=3.5,fit=2,pants=5,lower=1,html='junk'))
    old=api('join')
    clean=dict(face=LEGACY_LOOK_OPTIONS['face']-1,skin=0,hair=0,dye=0,hat=2,top=0,fit=2,pants=5,lower=1)
    assert a['me']['look']==avatar and b['me']['look']==clean
    assert all('face' in q and q['face'] in (-1,1) for q in old['players'])
    assert old['ackSeq']==0 and 'look' not in old['me']
    start=step(b)
    assert remote(start,a)['look']==avatar and 'look' not in remote(start,old)
    moving=step(a,mx=-1,my=0,look=dict(face=0))
    assert moving['ackSeq']==1 and moving['simTime']>start['simTime']
    with g.cond:
        g.advance()
    moving_other=step(b)
    seen=remote(moving_other,a)
    assert seen['face']==-1 and seen['vx']==-136 and seen['vy']==0
    assert seen['look']==avatar and moving_other['simTime']>moving['simTime']
    with g.cond:
        q=g.players[a['token']]
        # Push the hero against the west map boundary: desired left movement
        # is still nonzero, but actual motion must be zero.
        from game import BOUNDS
        q.update(x=BOUNDS['l']+10,y=243)
        clock[0]+=.05
        g.advance()
    hit_wall=remote(step(b),a)
    assert hit_wall['vx']==0 and hit_wall['x']==BOUNDS['l']+10
    step(a,mx=1)
    with g.cond:
        clock[0]+=.05
        g.advance()
        assert q['vx']==136
        clock[0]+=STALE_INPUT+.01
        g.advance()
    assert remote(step(b),a)['vx']==0
    with g.cond:
        d=DREAMS[0]
        q.update(x=d['x'],y=d['y'],vx=120)
        g.players[b['token']].update(x=d['x']+11,y=d['y'])
    room=step(a,action='enter')
    assert room['room'] and room['me']['vx']==0
    inside=step(b)
    assert remote(inside,a)['look']==avatar and not inside['players'][0]['vx']
    assert not step(old)['players']
    town=step(a,action='exit')
    assert town['room'] is None and town['me']['vx']==0
    clock[0]+=.09
    gap=town['ackSeq']+300
    recovered=api('step',token=a['token'],seq=gap)
    assert recovered['ackSeq']==gap
    clock[0]+=.09
    try:
        api('step',token=a['token'],seq=gap-1)
        raise AssertionError('delayed input accepted')
    except HTTPError as err:
        assert err.code==400
    assert api('step',token=a['token'],seq=gap+1)['ackSeq']==gap+1
    try:
        api('step',token=a['token'],seq=gap+2)
        raise AssertionError('throttled input accepted')
    except HTTPError as err:
        # Invalid stale input above does not refresh the 65 ms clock.
        assert err.code==429, err.code

finally:
    http.shutdown()
    http.server_close()
print('PASS: HTML-customizer choices, malformed input bounds, legacy peers, actual velocity, stop/collision, acknowledgments and room isolation')

