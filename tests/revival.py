#!/usr/bin/env python3
"""Real HTTP: only a trained late revive can restore a current player's life."""
import json
import random
import sys
import threading
from pathlib import Path
from urllib.request import Request, urlopen

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import BOOK, DREAMS, Game, make_http

clock=[100.]
g=Game(clock=lambda:clock[0],rng=random.Random(301))
origin='https://example.test'
http=make_http('127.0.0.1',0,origin,g)
threading.Thread(target=http.serve_forever,daemon=True).start()

def api(endpoint,**data):
    req=Request(f'http://127.0.0.1:{http.server_port}/api/{endpoint}',json.dumps(data).encode(),{'Origin':origin,'Content-Type':'application/json'})
    with urlopen(req,timeout=4) as resp:
        return json.load(resp)

def step(token,action,**data):
    with g.cond:
        clock[0]+=.10
        p=g.players[token]
        defaults={'token':token,'seq':p['seq']+1,'room':p['room'],'action':action}
    return api('step',**(defaults|data))

def setup(token,level=8):
    p=g.players[token]
    p.update(points=80,level=level)
    return p

def rank(token,key):
    return step(token,'upgrade',spell=key,upgrade='power')['ranks']

def cast(token,k,ally=None):
    target={} if ally is None else {'ally':ally}
    return step(token,'cast',spell=k,x=202,y=245,**target)

try:
    lt=api('join',school='light',progression=True,lootUI=True)['token']
    dt=api('join',school='dark',progression=True,lootUI=True)['token']
    vt=api('join',school='light',progression=True,lootUI=True)['token']
    xt=api('join',school='light',progression=True,lootUI=True)['token']
    l,d,v,outsider=setup(lt,7),setup(dt),setup(vt),setup(xt)
    for k in ('shield','heal','dawn','renewal','sanctuary'):
        assert rank(lt,k)[k]['power']==1
    assert 'rebirth' not in rank(lt,'rebirth')
    l['level']=8
    assert 'soulRecall' not in rank(lt,'soulRecall')
    assert rank(lt,'rebirth')['rebirth']['power']==1
    for k in ('veil','darkMercy','siphon','bloodRing','mist','dusk','eclipse','soulRecall'):
        assert rank(dt,k)[k]['power']==1
    assert 'rebirth' not in rank(dt,'rebirth')
    step(lt,'loadout',slots=['dawn','renewal','sanctuary','rebirth'])
    step(dt,'loadout',slots=['darkMercy','soulRecall'])
    gate=DREAMS[0]
    for p in (l,d,v):
        p.update(x=gate['x'],y=gate['y'])
    rid=step(lt,'enter')['room']['id']
    assert v['room']==d['room']==rid and outsider['room'] is None
    r=g.rooms[rid]
    l.update(x=180,y=245,hp=60);d.update(x=196,y=235,hp=60)
    v.update(x=204,y=245,hp=0,battle_downed=True)
    outsider.update(x=202,y=245,hp=0)
    for spell in ('dawn','renewal','sanctuary'):
        cast(lt,spell,v['id'])
        assert v['hp']==0 and outsider['hp']==0
    d['hp']=51
    cast(dt,'darkMercy',v['id'])
    assert d['hp']==63 and v['hp']==0
    for invalid in (None,l['id'],d['id'],outsider['id']):
        s=cast(lt,'rebirth',invalid)
        assert s['message']=='revive_invalid' and 'rebirth' not in s['cooldowns'] and v['hp']==0
    v['x']=410
    assert cast(lt,'rebirth',v['id'])['message']=='revive_invalid'
    v['x']=204
    r['walls']=[dict(id=g.next_id(),x=194,y=245,rect=(191,218,6,54),end=clock[0]+20)]
    assert cast(lt,'rebirth',v['id'])['message']=='revive_invalid'
    r['walls']=[]
    v['seen']=clock[0]-10
    assert cast(lt,'rebirth',v['id'])['message']=='revive_invalid'
    v['seen']=clock[0]
    assert 'rebirth' not in cast(vt,'rebirth',l['id'])['cooldowns']
    s=cast(lt,'rebirth',v['id'])
    assert s['cooldowns']['rebirth']>=44.99
    assert v['hp']==40 and not v['battle_downed'] and v['inv']>clock[0]+1.9
    assert s['room']['effects'][-1]['revived']==v['id']
    assert step(vt,'ping')['message']=='revived'
    before=v['x']
    assert step(vt,'ping',mx=1,my=0)['me']['hp']==40
    with g.cond:
        clock[0]+=.10
        g.advance()
    assert v['x']>before
    v['hp']=0
    assert cast(dt,'soulRecall',v['id'])['message']=='revive_wait'
    r['revive_lock'].clear()
    d['hp']=12
    assert cast(dt,'soulRecall',v['id'])['message']=='revive_cost' and d['hp']==12
    d['hp']=60
    s=cast(dt,'soulRecall',v['id'])
    assert s['me']['hp']==48 and v['hp']==30 and s['cooldowns']['soulRecall']>=54.99
    assert not v['battle_downed']
    # Slow affects eligible enemies, is reported to clients, and times out.
    l['deck'][0]='frostline';l['ranks']['frostline']={'power':2,'haste':0}
    m=g.make_mob(r,l,False,1,clock[0]);m.update(x=239,y=245,hp=20,max=20)
    r['mobs']=[m]
    shot=step(lt,'cast',spell='frostline',x=270,y=245)
    assert 3.8<shot['room']['mobs'][0]['slow']<=4
    m['slow']=clock[0]-.1
    assert 'slow' not in step(lt,'ping')['room']['mobs'][0]
finally:
    http.shutdown()
    http.server_close()
print('PASS: late explicit revival, healing excludes downed, team/LOS/reconnect bounds, cooldown and dark cost, movement restored and ice slow published')

