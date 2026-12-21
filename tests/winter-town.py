#!/usr/bin/env python3
"""Map, town boundaries, house doors, and isolated sessions through real HTTP."""
from collections import deque
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.request import Request,urlopen
import json,math,random,sys,threading
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'server'))
from game import Game, DREAMS, TOWN_ARENA, WORLD, arena_block, blocked, make_http
from inventory import STASH_POSITION, _item

layout=json.loads((ROOT/'server/town.json').read_text(encoding='utf-8'))
mirrored=(ROOT/'client/town-layout.js').read_text(encoding='utf-8').split('window.NightmareTownLayout=',1)[1].strip().removesuffix(';')
assert json.loads(mirrored)==layout
assert [{'id':p['id'],'x':p['x'],'y':p['y'],'r':p['r']} for p in DREAMS]==layout['portals']
step=8;bounds=layout['bounds'];start=layout['spawn']
def openwalk(x,y):return not TOWN_ARENA.blocked(x,y,10)
walked={(start['x'],start['y'])}
queue=deque(walked)
while queue:
    x,y=queue.popleft()
    for dx,dy in ((step,0),(-step,0),(0,step),(0,-step)):
        v=(x+dx,y+dy)
        if v in walked or not openwalk(*v):continue
        walked.add(v);queue.append(v)
def connects(x,y):
    return any((xx,yy) in walked for xx in range(x-step,x+step+1) for yy in range(y-step,y+step+1))
assert len(layout['homes'])==35 and len(layout['roads'])==8
for h in layout['homes']:
    door,=h['doors']
    assert connects(door['x']+door['w']//2,door['y']+door['h']//2),(h,'door')
    assert connects(h['x']+h['w']//2,h['y']+h['h']//2),(h,'interior')
    for h2 in layout['homes']:
        if h2['id']==h['id']:continue
        assert not (h['x']<h2['x']+h2['w'] and h2['x']<h['x']+h['w']
                    and h['y']<h2['y']+h2['h'] and h2['y']<h['y']+h['h']),(h['id'],h2['id'])
for marker in (*DREAMS,STASH_POSITION):
    assert connects(marker['x'],marker['y']) and openwalk(marker['x'],marker['y']),marker
    if 'id' in marker:
        assert not blocked(marker['x'],marker['y'],10),marker
        free=sum(openwalk(marker['x']+dx,marker['y']+dy)
                 for dx in range(-48,49,8) for dy in range(-48,49,8) if dx*dx+dy*dy<=48**2)
        assert free>=103,(marker['id'],'ring lost walkable capacity',free)

with TemporaryDirectory(prefix='winter-town-test-') as tmp:
    now=[100.];g=Game(clock=lambda:now[0],rng=random.Random(43),db_path=str(Path(tmp)/'test.db'))
    host=make_http('127.0.0.1',0,'https://example.test',g)
    threading.Thread(target=host.serve_forever,daemon=True).start()
    def request(endpoint,**kw):
        req=Request(f'http://127.0.0.1:{host.server_port}/api/{endpoint}',data=json.dumps(kw).encode(),
                    headers={'Origin':'https://example.test','Content-Type':'application/json'})
        with urlopen(req,timeout=5) as f:return json.load(f)
    def join(town):
        key=request('profile')['profileKey']
        c=request('character',profileKey=key,name='Local Guide',school='light')['character']
        return request('join',profileKey=key,characterId=c['id'],townUi=int(town),inventoryUi=1,schoolUi=1,expansionUi=1)
    def act(session,action=None,mx=0,my=0,**kw):
        token=session['token'];p=g.players[token]
        with g.cond:now[0]+=.09
        data=request('step',token=token,seq=p['seq']+1,action=action,mx=mx,my=my,room=p['room'],**kw)
        with g.cond:g.advance()
        return data
    try:
        new=join(True);friend=join(True);old=join(False)
        pn=g.players[new['token']];po=g.players[old['token']];pf=g.players[friend['token']]
        assert new['townLayout']==friend['townLayout']==1 and 'townLayout' not in old
        assert pn['id'] not in {p['id'] for p in act(old)['players']}
        assert {p['id'] for p in act(new)['players']}=={pf['id']}
        # Prove actual moves through a doorway, and then wall collisions.
        h=next(h for h in layout['homes'] if h['id']=='r1')
        door=h['doors'][0];axis=door['y']+door['h']/2
        pn.update(x=h['x']+h['w']+23,y=axis)
        for _ in range(5):act(new,mx=-1)
        assert pn['x']<h['x']+h['w']-14
        pn.update(x=h['x']+h['w']+23,y=h['y']+26)
        for _ in range(5):act(new,mx=-1)
        assert pn['x']>=h['x']+h['w']+9
        pn.update(x=180,y=245);po.update(x=180,y=245)
        obj=pn['item_inventory']['bag'][0]
        assert act(new,'inventory',op='drop',item=obj['id'])['inventoryResult']['error'] is None
        assert not act(old)['groundItems']
        assert act(old,'inventory',op='pickup',item=obj['id'])['inventoryResult']['error']=='unknown_item'
        assert act(new,'inventory',op='pickup',item=obj['id'])['inventoryResult']['error'] is None
        for i,d in enumerate([*DREAMS,DREAMS[0],DREAMS[-1]]):
            offsets=[(24,0),(0,24),(-24,0),(0,-24),(0,0)]
            if i>=len(DREAMS):offsets.reverse();offsets=[(-24,0),(0,-24),*offsets]
            px,py=next((d['x']+dx,d['y']+dy) for dx,dy in offsets if openwalk(d['x']+dx,d['y']+dy))
            pn.update(x=px,y=py);po.update(x=d['x'],y=d['y'],seen=now[0])
            pf.update(x=px,y=py,seen=now[0])
            result=act(new,'enter')
            assert result['room']['dream']==d['id'] and po['room'] is None and pf['room']==pn['room']
            r=g.rooms[pn['room']]
            if d['id']=='school-dream':
                assert r['arena'] is not TOWN_ARENA and (pn['x'],pn['y'])==(r['arena'].spawn['x'],r['arena'].spawn['y'])
            else:
                assert arena_block(r) is blocked and not blocked(pn['x'],pn['y'],10)
            act(new,'exit')
            assert (pn['x'],pn['y'])==(px,py) and pf['room']==r['id']
            act(friend,'exit')
    finally:
        host.shutdown();host.server_close();g.profiles.conn.close()
print(f'PASS: {len(layout["homes"])} enterable homes, {len(walked)} reachable samples, all seven portals, town collisions and loot isolation, exact returns and unchanged dream geometry')
