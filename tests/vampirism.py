#!/usr/bin/env python3
"""Real HTTP coverage for weak dark healing and fractional enemy lifesteal."""
import json
import math
import random
import sys
import threading
from pathlib import Path
from urllib.request import Request,urlopen

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import BOOK,DREAMS,WORLD,Game,blocked,line_of_sight,make_http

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

def move_time(sec):
    clock[0]+=sec
    for peer in g.players.values():
        if clock[0]-peer['seen']>8:
            peer['seen']=clock[0]-.15

def step(t,action,**data):
    with g.cond:
        move_time(.08)
        p=g.players[t]
        seq=p['seq']+1
        room=p['room']
    return api('step',token=t,seq=seq,room=room,action=action,**data)

def cover_pair():
    for x,y,w,h in WORLD['solid']:
        if w<=h:
            a,b=(x-12,y+h/2),(x+w+12,y+h/2)
        else:
            a,b=(x+w/2,y-12),(x+w/2,y+h+12)
        if (math.dist(a,b)<69 and not blocked(*a,10) and not blocked(*b,7)
                and not line_of_sight(*a,*b)):
            return a,b
    raise AssertionError('map needs a testable wall')

try:
    td=api('join',school='dark',progression=True)['token']
    tl=api('join',school='light',progression=True)['token']
    p,q=g.players[td],g.players[tl]
    p['points']=12
    q['points']=12
    for k in ('siphon','bloodRing','darkMercy'):
        assert k not in step(tl,'upgrade',spell=k,upgrade='power')['ranks']
    for k in ('veil','siphon','bloodRing','darkMercy'):
        assert step(td,'upgrade',spell=k,upgrade='power')['ranks'][k]['power']==1
    assert step(td,'loadout',slots=['siphon','bloodRing','darkMercy'])['slots']==['siphon','bloodRing','darkMercy']
    portal=DREAMS[0]
    p.update(x=portal['x'],y=portal['y'])
    q.update(x=portal['x']+10,y=portal['y'])
    rid=step(td,'enter')['room']['id']
    assert q['room']==rid
    r=g.rooms[rid]
    p.update(x=180,y=245,hp=50)
    q.update(x=200,y=245,hp=40)
    def mob(x,y,hp):
        m=g.make_mob(r,p,False,1,clock[0])
        m.update(x=x,y=y,hp=hp,max=hp)
        return m

    one=mob(208,245,1)
    r['mobs']=[one]
    got=step(td,'cast',spell='siphon',target=one['id'])
    assert math.isclose(got['me']['hp'],50.9)
    cast=got['room']['effects'][-1]
    assert cast['caster']==p['id'] and cast['healedIds']==[p['id']] and math.isclose(cast['lifesteal'],.9)
    assert got['room']['mobs']==[] and len(got['room']['orbs'])==1
    assert q['hp']==40

    move_time(6)
    good=mob(169,245,8)
    behind=mob(226,245,8)
    r['mobs']=[good,behind]
    r['walls']=[dict(id=g.next_id(),x=207,y=245,rect=(201,216,12,58),end=clock[0]+30)]
    hp=p['hp']
    blocked_cast=step(td,'cast',spell='siphon',target=behind['id'])
    assert blocked_cast['me']['hp']==hp and good['hp']==behind['hp']==8
    ally_cast=step(td,'cast',spell='siphon',target=q['id'])
    assert ally_cast['me']['hp']==hp and q['hp']==40 and good['hp']==8
    rising=mob(181,245,8)
    rising['emerge_until']=clock[0]+2
    r['mobs'].append(rising)
    automatic=step(td,'cast',spell='siphon')
    assert math.isclose(automatic['me']['hp'],hp+6*.9)
    assert good['hp']==2 and behind['hp']==8 and rising['hp']==8

    r['walls']=[]
    a,b=cover_pair()
    p.update(x=a[0],y=a[1],hp=52)
    r['mobs']=[mob(*b,8)]
    assert step(td,'cast',spell='bloodRing')['me']['hp']==52
    assert r['mobs'][0]['hp']==8
    move_time(10)
    r['mobs']=[]
    assert step(td,'cast',spell='bloodRing')['me']['hp']==52

    move_time(10)
    p.update(x=180,y=245,hp=52)
    q.update(x=187,y=245,hp=40)
    r['mobs']=[mob(177,245,8),mob(208,245,1)]
    got=step(td,'cast',spell='bloodRing')
    assert math.isclose(got['me']['hp'],52+(2.2+1)*.65)
    assert q['hp']==40
    move_time(10)
    p['hp']=52
    r['mobs']=[mob(200,245,8) for _ in range(30)]
    capped=step(td,'cast',spell='bloodRing')
    assert math.isclose(capped['me']['hp'],65)
    assert all(math.isclose(m['hp'],5.8) for m in capped['room']['mobs'])

    move_time(6)
    p['hp']=99.25
    full=mob(199,245,9)
    r['mobs']=[full]
    topped=step(td,'cast',spell='siphon',target=full['id'])
    assert topped['me']['hp']==100 and full['hp']==3
    assert math.isclose(topped['room']['effects'][-1]['lifesteal'],.75)
    p['hp']=65
    direct=step(td,'cast',spell='darkMercy',ally=q['id'])
    assert math.isclose(direct['me']['hp'],77) and q['hp']==40
    cast=direct['room']['effects'][-1]
    assert cast['healedIds']==[p['id']] and 'lifesteal' not in cast
    assert BOOK['darkMercy']['heal']<BOOK['dawn']['heal']
    assert step(tl,'cast',spell='darkMercy',ally=p['id'])['me']['hp']==40

    # Spark is deliberately a true single-target hard hit; the first
    # Chain Lightning hit is weaker in exchange for another nearby hit.
    for k in ('spark','chain'):
        assert step(tl,'upgrade',spell=k,upgrade='power')['ranks'][k]['power']==1
    assert step(tl,'loadout',slots=['spark','chain'])['slots']==['spark','chain']
    first,second=mob(211,245,12),mob(224,245,12)
    r['mobs']=[first,second]
    step(tl,'cast',spell='spark',target=first['id'])
    assert math.isclose(first['hp'],8.85) and second['hp']==12
    first['hp']=12
    step(tl,'cast',spell='chain',target=first['id'])
    assert math.isclose(first['hp'],9.4) and math.isclose(second['hp'],11.05)
finally:
    http.shutdown()
    http.server_close()
print('PASS: overkill-safe lifesteal, party safety, dynamic and static cover, missing targets, AoE cap, dark-only low healing')

