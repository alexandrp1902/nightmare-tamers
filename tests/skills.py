#!/usr/bin/env python3
"""Exercise authoritative skills through the real HTTP API on loopback."""
import json
import math
import random
import sys
import threading
from pathlib import Path
from urllib.request import Request, urlopen

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import Game, BOOK, DREAMS, blocked, make_http

clock=[100.]
g=Game(clock=lambda:clock[0],rng=random.Random(5))
origin='https://example.test'
http=make_http('127.0.0.1',0,origin,g)
threading.Thread(target=http.serve_forever,daemon=True).start()

def api(path,payload):
    data=json.dumps(payload).encode()
    req=Request('http://127.0.0.1:'+str(http.server_port)+'/api/'+path,data,{'Origin':origin,'Content-Type':'application/json'})
    with urlopen(req,timeout=4) as r:
        return json.load(r)

def entered(side, progression=True):
    a=api('join',{'school':side,'progression':progression})
    return a['token'],a

def action(t,op,**kwargs):
    clock[0]+=.08
    with g.cond:
        p=g.players[t]
        room=p['room']
        seq=p['seq']+1
    return api('step',dict(token=t,seq=seq,action=op,room=kwargs.pop('room',room),**kwargs))

def grant(t, points):
    with g.cond:
        g.players[t]['points']+=points

try:
    tl,sl=entered('light')
    td,sd=entered('dark')
    old,so=entered('dark',False)
    assert so['slots']==['shadow','mist','veil','ice']
    assert sl['slots']==['ray'] and sd['slots']==['shadow']
    assert sl['ranks']=={'ray':{'power':1,'haste':0}} and sl['skillPoints']==0
    assert 'firefly' not in action(tl,'upgrade',spell='firefly',upgrade='power')['ranks']
    assert 'firefly' not in action(tl,'loadout',slots=['firefly'])['slots']
    grant(tl,40)
    assert 'veil' not in action(tl,'upgrade',spell='veil',upgrade='power')['ranks']
    assert 'inferno' not in action(tl,'upgrade',spell='inferno',upgrade='power')['ranks']
    assert 'firefly' not in action(tl,'upgrade',spell='firefly',upgrade='haste')['ranks']
    for spell in ('earth','stoneWall','firefly','shield','heal','dawn','renewal','sanctuary','staticTap','blink'):
        assert action(tl,'upgrade',spell=spell,upgrade='power')['ranks'][spell]['power']==1
    for stat in ('power','power','haste','haste','haste'):
        update=action(tl,'upgrade',spell='firefly',upgrade=stat)
    assert update['ranks']['firefly']=={'power':3,'haste':2}
    assert 'dawn' not in action(td,'upgrade',spell='dawn',upgrade='power')['ranks']
    assert action(tl,'loadout',slots=['stoneWall','firefly','dawn','blink'])['slots']==['stoneWall','firefly','dawn','blink']
    with g.cond:
        p,q=g.players[tl],g.players[td]
        portal=DREAMS[0]
        p.update(x=portal['x'],y=portal['y'])
        q.update(x=portal['x']+12,y=portal['y'])
    rid=action(tl,'enter')['room']['id']
    assert rid==action(td,'ping')['room']['id']
    assert action(tl,'loadout',room=rid+9,slots=['ray'])['slots'][0]=='stoneWall'
    assert action(tl,'upgrade',room=None,spell='ray',upgrade='power')['ranks']['ray']['power']==1
    assert action(tl,'loadout',slots=['ray'])['slots']==['ray']
    with g.cond:
        p['hp']=0
    assert action(tl,'upgrade',spell='ray',upgrade='power')['ranks']['ray']['power']==1
    assert action(tl,'loadout',slots=['dawn'])['slots']==['ray']
    with g.cond:
        p['hp']=100
    update=action(tl,'upgrade',spell='ray',upgrade='power')
    assert update['room']['id']==rid and update['ranks']['ray']['power']==2
    assert action(tl,'loadout',slots=['stoneWall','firefly','dawn','blink'])['slots'][0]=='stoneWall'
    assert action(td,'ping')['room']['elapsed']>update['room']['elapsed']
    with g.cond:
        r=g.rooms[p['room']]
        p.update(x=157,y=243,hp=100,mx=0,my=0)
        q.update(x=172,y=252,hp=64,mx=0,my=0)
        r.update(med=999.,spawn=999.)
    assert action(tl,'cast',spell='dawn',ally=q['id'])['cooldowns']['dawn']>5.6
    assert action(td,'ping')['me']['hp']==93
    assert action(tl,'cast',spell='blink',x=-500,y=-500)['me']['x']==157
    assert action(tl,'cast',spell='blink',x=175,y=245)['me']['x']==175
    with g.cond:
        m=g.make_mob(r,p,False,1,clock[0]);m.update(x=266,y=245,hp=4,s=68)
        r['mobs']=[m]
    wall=action(tl,'cast',spell='stoneWall',x=208,y=245)['room']['walls'][0]
    assert (wall['w'],wall['h'])==(14,96) and m['hp']==4
    detour=False
    with g.cond:
        p.update(x=175,y=245,mx=0,my=0)
        q.update(x=166,y=252,mx=0,my=0)
        for _ in range(75):
            clock[0]+=.05
            p['seen']=q['seen']=clock[0]
            g.advance()
            assert not blocked(m['x'],m['y'],7,r['walls'])
            if m['x']<wall['x']-7:
                assert abs(m['y']-245)>=40 or detour
                detour=True
    assert detour and m['hp']==4
    with g.cond:
        m.update(x=200,y=245,hp=1)
        r['walls'].clear()
        p.update(x=172,y=245,hp=100)
        q.update(x=150,y=245,hp=100)
        r['orbs']=[dict(id=g.next_id(),x=p['x'],y=p['y'],end=clock[0]+10) for _ in range(7)]
    hit=action(tl,'cast',spell='firefly')
    assert len(hit['room']['orbs'])==8 and abs(hit['cooldowns']['firefly']-1.52)<.001
    with g.cond:
        p.update(x=196,y=245)
        for o in r['orbs']:
            o.update(x=197,y=245)
        clock[0]+=.05
        g.advance()
    leveled=action(tl,'ping')
    assert leveled['me']['level']==2 and leveled['me']['xp']==0 and not leveled['room']['orbs']
    assert leveled['skillPoints']==update['skillPoints']+1
    shared=action(td,'ping')
    assert shared['me']['level']==2 and shared['me']['xp']==0 and shared['skillPoints']==1
    assert action(tl,'exit')['room'] is None
    assert action(tl,'upgrade',room=rid,spell='ray',upgrade='power')['ranks']['ray']['power']==2
    assert action(td,'ping')['room']['id']==rid
    assert action(td,'exit')['room'] is None
    assert action(tl,'loadout',slots=['renewal','sanctuary','dawn','blink'])['slots'][0]=='renewal'
    assert action(tl,'enter')['room']
    with g.cond:
        p.update(x=156,y=243,hp=41)
        q.update(x=168,y=244,hp=54)
    assert action(tl,'cast',spell='renewal')['me']['hp']==63
    assert action(td,'ping')['me']['hp']==76
    assert action(tl,'cast',spell='sanctuary',x=168,y=245)['me']['hp']==89
    assert action(td,'ping')['me']['hp']==100
    before=action(tl,'ping')
    room=before['room']['id']
    assert action(tl,'resetSkills',room=room+1)['ranks']==before['ranks']
    with g.cond:
        p['hp']=0
    assert action(tl,'resetSkills')['ranks']==before['ranks']
    with g.cond:
        p['hp']=89
    respec=action(tl,'resetSkills')
    refund=sum(sum(r.values()) for r in before['ranks'].values())-1
    assert respec['skillPoints']==before['skillPoints']+refund
    assert respec['ranks']=={'ray':{'power':1,'haste':0}}
    assert respec['slots']==['ray',None,None,None] and respec['room']['id']==room
    assert respec['me']['hp']==89 and respec['cooldowns']['sanctuary']>0
    assert action(td,'ping')['ranks']==sd['ranks']
    assert action(old,'resetSkills')['slots']==so['slots']
finally:
    http.shutdown()
    http.server_close()
print('PASS: HTTP progression, faction gating, prerequisites, ranks, cooldowns, mobility, wall detour, orbs and shared party healing')

