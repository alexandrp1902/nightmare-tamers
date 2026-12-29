#!/usr/bin/env python3
"""Ordinary ranged enemies: volleys, positioning, cover and protocol compatibility."""
import json
import random
import sys
import threading
from pathlib import Path
from urllib.request import Request, urlopen

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import DREAMS, Game, arena_block, arena_sight, make_http

clock=[100.]
g=Game(clock=lambda:clock[0],rng=random.Random(651))
origin='https://example.test'
http=make_http('127.0.0.1',0,origin,g)
threading.Thread(target=http.serve_forever,daemon=True).start()

def api(path,**data):
    req=Request(f'http://127.0.0.1:{http.server_port}/api/{path}',json.dumps(data).encode(),
        {'Origin':origin,'Content-Type':'application/json'})
    with urlopen(req,timeout=4) as r:
        return json.load(r)

def step(token,action='poll'):
    with g.cond:
        clock[0]+=.09
        g.advance()
        p=g.players[token]
        seq=p['seq']+1
        room=p['room']
    return api('step',token=token,seq=seq,room=room,action=action)

def positions(room):
    collider=arena_block(room);sight=arena_sight(room)
    for y in range(-400,600,18):
        for x in range(-210,500,18):
            if all(not collider(xx,yy,12) and sight(x,y,xx,yy) for xx,yy in ((x+100,y),(x+100,y+22),(x+55,y))):
                return x,y
    raise AssertionError('No projectile test lane')

try:
    token=api('join',rangedUi=1,bossUi=1,schoolUi=1,expansionUi=1)['token']
    p=g.players[token]
    for d in DREAMS:
        with g.cond:
            p.update(x=d['x'],y=d['y'],seen=clock[0])
        entry=step(token,'enter')
        assert entry['room']['dream']==d['id']
        r=g.rooms[entry['room']['id']]
        now=g.room_now(r,clock[0])
        x,y=positions(r)
        with g.cond:
            r.update(spawn=1e9,med=1e9)
            p.update(x=x+100,y=y,hp=100,inv=0,shield=0)
            created=[g.make_mob(r,p,False,1,now) for _ in range(6)]
            assert [bool(m.get('ranged')) for m in created]==([True,False,False,False,False,True] if d['theme'] in ('spider','bat','snake') else [True,False,False,False,True,False])
            m=created[0];m.update(x=x,y=y,ranged_ready=now,emerge_until=0)
            r['mobs']=[m]
        telegraph=step(token)
        assert telegraph['room']['mobs'][0]['rangedAim'][:2]==[x+100,y], telegraph['room']['mobs']
        assert telegraph['room']['mobs'][0]['x']==x
        assert 'enemyShots' not in telegraph['room']
        with g.cond:
            p['y']=y+24
        shot=None
        for _ in range(10):
            state=step(token)
            if state['room'].get('enemyShots'):
                shot=state['room']['enemyShots'][0]
                break
        assert shot is not None
        assert len(shot)==5 and shot[-1]==d['theme'] and shot[2]==168 and shot[3]==0
        with g.cond:
            g.ranged_shots(r,[p],clock[0],.72,arena_block(r))
            assert p['hp']==100,'Player can side-step a locked projectile'
            r['shots']=[]
            p.update(x=x+100,y=y,hp=100,inv=0,shield=0)
            m.update(ranged_aim=(x+100,y,clock[0]-.1))
            g.ranged_turn(r,m,p,100,True,clock[0],1)
            g.ranged_shots(r,[p],clock[0],.72,arena_block(r))
            assert p['hp']==94-{'spider':0,'bat':1,'snake':1,'bone':2,'mirror':2,'alien':3,'school':3}[d['theme']] and not r['shots'],'Stationary target is hit, projectile consumed'
            if d['theme']=='spider':
                assert p['slow_until']>clock[0]
            m.update(ranged_aim=(x+100,y,clock[0]-.1))
            r['walls']=[{'x':x+54,'y':y,'rect':(x+54,y-12,7,24),'id':999,'end':clock[0]+5}]
            p.update(hp=100,inv=0)
            g.ranged_turn(r,m,p,100,True,clock[0],1)
            g.ranged_shots(r,[p],clock[0],.72,arena_block(r))
            assert p['hp']==100 and not r['shots'],'An intervening magic wall stops the projectile'
        assert step(token,'exit')['room'] is None
    old=api('join',bossUi=1)['token']
    old_p=g.players[old]
    d=DREAMS[0]
    with g.cond:
        old_p.update(x=d['x'],y=d['y'],seen=clock[0])
        p.update(x=d['x']+8,y=d['y'],seen=clock[0])
    entry=step(token,'enter')
    r=g.rooms[entry['room']['id']]
    assert not r['ranged_ui'] and not g.make_mob(r,p,False,1,clock[0]).get('ranged')
    print('PASS 7 themed ranged maps, locked telegraph, side-step, hit, web slow, wall collision, old-client negotiation')
finally:
    http.shutdown()
    http.server_close()

