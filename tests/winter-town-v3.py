#!/usr/bin/env python3
"""Verify enlarged holiday homes, physical city perimeter and mixed-version HTTP clients."""
from collections import deque
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.request import Request, urlopen
import json, math, random, sys, threading
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'server'))
from game import Game,DREAMS,TOWN_ARENA,TOWN_V3_ARENA,arena_block,blocked,make_http
from inventory import STASH_POSITION

def read(path):
    return json.loads((ROOT/path).read_text(encoding='utf-8'))

town=read('server/town-v3.json')
previous=read('server/town-v2.json')
old=read('server/town.json')
js=(ROOT/'client/town-layout-v3.js').read_text(encoding='utf-8').split('window.NightmareTownLayout=',1)[1]
assert json.loads(js.strip().removesuffix(';'))==town
assert town['version']==3 and old['version']==1
assert all(town[k]==old[k] for k in ('spawn','portals'))
assert town['plaza']['w']*town['plaza']['h']>=old['plaza']['w']*old['plaza']['h']*1.8
assert len(town['homes'])==len(old['homes'])==35 and len(town['roads'])>=len(old['roads'])==8
assert len({h['plan'] for h in town['homes']})>=5
openwalk=lambda x,y:not TOWN_V3_ARENA.blocked(x,y,10)
start=(town['spawn']['x'],town['spawn']['y'])
walked={start}
q=deque([start])
while q:
    x,y=q.popleft()
    for dx,dy in ((8,0),(-8,0),(0,8),(0,-8)):
        v=(x+dx,y+dy)
        if v not in walked and openwalk(*v):
            walked.add(v);q.append(v)
def connects(x,y):
    return any((i,j) in walked for i in range(round(x)-8,round(x)+9) for j in range(round(y)-8,round(y)+9))
def check_line(a,b):
    n=max(1,math.ceil(math.dist(a,b)/3))
    return all(openwalk(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n) for i in range(n+1))
def doorway(d):
    return d['x']+d['w']/2,d['y']+d['h']/2
through=0
# Play alterations are additive: the three bridge drives and all original house plans remain.
assert 'playAreas' not in previous
assert all(town[k]==previous[k] for k in ('homes','roads','bounds','plaza','river','rink','yards','portals','spawn'))
assert town['solid'][:len(previous['solid'])]==previous['solid']
areas={a['id']:a for a in town['playAreas']}
assert set(areas)=={'west-play','south-snowfort'}
props={z['id']:z for z in town['props'] if z.get('id','').startswith(('west-','fort-','lawn-drift-'))}
assert len(props)==18
assert sum(k.startswith('lawn-drift-') for k in props)==5
assert {p['sprite'] for p in props.values() if p['kind']=='playground'} == set(range(8))
for p in props.values():
    base=p['base']; rect=[base[k] for k in ('x','y','w','h')]
    assert rect in town['solid'] and not openwalk(base['x']+base['w']/2,base['y']+base['h']/2)
    assert any(openwalk(p['x']+dx,p['y']+dy) and connects(p['x']+dx,p['y']+dy)
               for dx,dy in [(0,38),(0,-38),(45,0),(-45,0)]),p
for v in areas.values():
    assert all(openwalk(x,y) and connects(x,y) for x,y in v['anchors']),v
assert check_line((579,1116),(579,1245)), 'snow fort center remains walkable'
assert check_line((-258,36),(-81,36)), 'walk between the two playground rows'
for h in town['homes']:
    assert h['w']>=185 and h['h']>=135,h['id']
    assert all(54<=max(d['w'],d['h'])<=62 and connects(*doorway(d)) for d in h['doors']),h['id']
    samples=[(x,y) for x in range(h['x']+23,h['x']+h['w']-23,16)
                     for y in range(h['y']+23,h['y']+h['h']-23,16) if openwalk(x,y)]
    assert len(samples)>=18 and all(connects(*p) for p in samples),(h['id'],[p for p in samples if not connects(*p)])
    if len(h['doors'])==2:
        assert check_line(*map(doorway,h['doors'])),h['id']
        through+=1
assert through>=8
assert any(h['plan']=='crossing' and abs(h['x']-start[0])<180 and h['y']<=start[1]<=h['y']+h['h'] for h in town['homes'])
for loc in (*DREAMS,STASH_POSITION):
    assert openwalk(loc['x'],loc['y']) and connects(loc['x'],loc['y']),loc
bounds=town['bounds']; l,t,r,d=(bounds[k] for k in ('l','u','r','d'))
for barrier in town['barriers']:
    assert [barrier[k] for k in ('x','y','w','h')] in town['solid']
for x in range(l+13,r-12,3):
    assert not openwalk(x,t+18) and not openwalk(x,d-18)
for y in range(t+13,d-12,3):
    assert not openwalk(l+18,y) and not openwalk(r-18,y)
# Landscaped town elements have the same physical and visual extent.
rink=town['rink']
assert connects(rink['x']+rink['w']//2,rink['y']+rink['h']//2)
assert all(openwalk(z['x'],z['y']) and connects(z['x'],z['y']) for z in rink['loop'])
assert check_line((65,245),(275,245)), 'plaza must remain open to gather'
river=town['river']
assert len(river['bridges'])>=2
for bridge in river['bridges']:
    x=bridge['x']+bridge['w']//2
    assert check_line((x,bridge['y']-5),(x,bridge['y']+bridge['h']+5))
    assert connects(x,bridge['y']+bridge['h']+5)
for x,y,w,h in river['water']:
    assert not openwalk(x+w//2,y+h//2)
for bank in river['banks']:
    assert not openwalk(bank['x']+bank['w']//2,bank['y']+bank['h']//2)
yards={z['homeId']:z for z in town['yards']}
assert len(yards)>=4
for h in town['homes']:
    if h['id'] not in yards:continue
    for door,yard_gate in ((door,next(z for z in yards[h['id']]['gates'] if z['side']==door['side'])) for door in h['doors']):
        assert check_line(doorway(door),doorway(yard_gate)),h['id']
        assert connects(*doorway(yard_gate)),h['id']
for q in town['props']:
    if q['kind'] not in ('pine','tree-plaza'):continue
    assert [q['base'][k] for k in ('x','y','w','h')] in town['solid']
    assert not openwalk(q['x'],q['y'])
q=next(q for q in town['props'] if q['kind']=='tree-plaza')
assert openwalk(q['x'],q['y']-25) and connects(q['x'],q['y']-25)
figures={'ded-moroz','santa','reindeer','gnomes','snowman'}
present=set()
for q in town['props']:
    if q['kind'] not in figures:continue
    present.add(q['kind'])
    assert [q['base'][k] for k in ('x','y','w','h')] in town['solid']
    assert not openwalk(q['x'],q['y'])
    assert openwalk(q['x'],q['y']-27) and connects(q['x'],q['y']-27),q
assert present==figures
# Walkability extends beyond the old invisible magin.
assert any(not (old['bounds']['l']+10<x<old['bounds']['r']-10 and old['bounds']['u']+10<y<old['bounds']['d']-10) for x,y in walked)

with TemporaryDirectory(prefix='winter-v2-test-') as tmp:
    now=[100.];g=Game(clock=lambda:now[0],rng=random.Random(68),db_path=str(Path(tmp)/'test.db'))
    host=make_http('127.0.0.1',0,'https://example.test',g)
    threading.Thread(target=host.serve_forever,daemon=True).start()
    def api(endpoint,**kw):
        req=Request(f'http://127.0.0.1:{host.server_port}/api/{endpoint}',data=json.dumps(kw).encode(),
                    headers={'Origin':'https://example.test','Content-Type':'application/json'})
        with urlopen(req,timeout=5) as f:return json.load(f)
    def join(version):
        key=api('profile')['profileKey']
        c=api('character',profileKey=key,name='Walking Guide',school='light')['character']
        return api('join',profileKey=key,characterId=c['id'],townUi=version,inventoryUi=1,schoolUi=1,expansionUi=1)
    def p(session):return g.players[session['token']]
    def act(session,action=None,mx=0,my=0,**kw):
        token=session['token'];target=p(session)
        with g.cond:now[0]+=.09
        data=api('step',token=token,seq=target['seq']+1,action=action,mx=mx,my=my,room=target['room'],**kw)
        with g.cond:g.advance()
        return data
    try:
        v2=join(3); ally=join(3); prior=join(2); v1=join(1); legacy=join(0); bad=join(True)
        assert v2['townLayout']==ally['townLayout']==3 and prior['townLayout']==2 and v1['townLayout']==1
        assert 'townLayout' not in legacy and 'townLayout' not in bad
        assert {peer['id'] for peer in act(v2)['players']}=={p(ally)['id']}
        assert not act(v1)['players'] and not act(prior)['players']
        # Actually walk a wide two-door house end-to-end, via normal step messages.
        a10=next(h for h in town['homes'] if h['id']=='a10')
        yy=doorway(a10['doors'][0])[1]
        p(v2).update(x=a10['x']-20,y=yy)
        for _ in range(25):act(v2,mx=1)
        assert p(v2)['x']>a10['x']+a10['w']+15,p(v2)
        bridge=river['bridges'][1]
        x=bridge['x']+bridge['w']//2
        p(v2).update(x=x,y=bridge['y']-25)
        for _ in range(15):act(v2,my=1)
        assert p(v2)['y']>bridge['y']+bridge['h']
        outside=river['water'][1]
        p(v2).update(x=outside[0]+outside[2]//2,y=1380)
        for _ in range(15):act(v2,my=1)
        assert p(v2)['y']<river['banks'][0]['y']
        # Physical perimeter stops movement before the old implicit bound.
        p(v2).update(x=l+61,y=245)
        for _ in range(9):act(v2,mx=-1)
        assert l+40<=p(v2)['x']<=l+55
        p(v2).update(x=180,y=245)
        obj=p(v2)['item_inventory']['bag'][0]
        assert not act(v1)['groundItems']
        assert act(v2,'inventory',op='drop',item=obj['id'])['inventoryResult']['error'] is None
        assert len(act(ally)['groundItems'])==1 and not act(v1)['groundItems'] and not act(legacy)['groundItems'] and not act(prior)['groundItems']
        assert act(v1,'inventory',op='pickup',item=obj['id'])['inventoryResult']['error']=='unknown_item'
        assert act(v2,'inventory',op='pickup',item=obj['id'])['inventoryResult']['error'] is None
        for i,portal in enumerate([*DREAMS,DREAMS[0],DREAMS[-1]]):
            dx=24 if i<len(DREAMS) else -24; pos=dict(x=portal['x']+dx,y=portal['y'])
            assert openwalk(*pos.values())
            for sess in (v2,ally,v1,legacy,prior):p(sess).update(pos);p(sess)['seen']=now[0]
            entered=act(v2,'enter')['room']
            assert entered['dream']==portal['id'] and p(ally)['room']==entered['id'] and p(v1)['room'] is None and p(legacy)['room'] is None and p(prior)['room'] is None
            game_room=g.rooms[entered['id']]
            if portal['id']=='school-dream':
                assert game_room['arena'] not in (TOWN_ARENA,TOWN_V3_ARENA)
            else:
                assert arena_block(game_room) is blocked and not blocked(p(v2)['x'],p(v2)['y'],10)
            act(v2,'exit');act(ally,'exit')
            assert (p(v2)['x'],p(v2)['y'])==tuple(pos.values())
        assert act(v1)['townLayout']==1 and act(prior)['townLayout']==2
    finally:
        host.shutdown();host.server_close();g.profiles.conn.close()
print(f'PASS: {len(town["homes"])} large enterable homes, {through} straight through-houses, {len(walked)} connected cells; physical perimeter, isolated releases, portals/returns through HTTP')
