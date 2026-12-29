#!/usr/bin/env python3
"""Indoor school isolation, door routing, eye beams, exact return and saved school gear."""
import json
import math
import random
import sys
import tempfile
import threading
from pathlib import Path
from urllib.request import Request,urlopen

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import DREAMS,SCHOOL_ARENA,DREAM_TIERS,Game,arena_block,arena_sight,blocked,distance,make_http
from inventory import SCHOOL_GEAR,EFFECTIVE_TIERS,armor_points

ORIGIN='https://example.test'

def run(path):
    clock=[100.]
    g=Game(clock=lambda:clock[0],rng=random.Random(65),db_path=path)
    http=make_http('127.0.0.1',0,ORIGIN,g)
    threading.Thread(target=http.serve_forever,daemon=True).start()
    def api(endpoint,**data):
        req=Request(f'http://127.0.0.1:{http.server_port}/api/{endpoint}',json.dumps(data).encode(),
            {'Origin':ORIGIN,'Content-Type':'application/json'})
        with urlopen(req,timeout=4) as r:
            return json.load(r)
    def login(key,cid,school):
        return api('join',profileKey=key,characterId=cid,inventoryUi=1,rewardUi=1,lootUi=1,
                   gearFxUi=1,bossUi=1,expansionUi=1,pauseUi=1,schoolUi=int(school))['token']
    def hero(name,school):
        key=api('profile')['profileKey']
        cid=api('character',profileKey=key,school='light',name=name)['character']['id']
        return key,cid,login(key,cid,school)
    def step(t,action='poll',**data):
        with g.cond:
            clock[0]+=.08
            p=g.players[t]
            seq=p['seq']+1
            room=p['room']
        return api('step',token=t,seq=seq,room=room,action=action,**data)
    def tick(at):
        assert at>=clock[0]
        with g.cond:
            clock[0]=at
            for p in g.players.values():
                p['seen']=clock[0]
            g.advance()
    def advance(duration):
        end=clock[0]+duration
        while clock[0]<end-1e-8:
            tick(min(end,clock[0]+.05))
    def hit_at(r,relative):
        tick(r['start']+r['paused_total']+relative+.02)
    try:
        assert DREAMS[-1]['id']=='school-dream' and DREAMS[-2]['id']=='mirror-dream'
        assert DREAM_TIERS['school-dream']==7 and DREAM_TIERS['mirror-dream']==5
        assert EFFECTIVE_TIERS[7]==5.5 and len(SCHOOL_GEAR)==4
        school=DREAMS[-1]
        akey,acid,a=hero('Class visitor',True)
        _,_,b=hero('Class friend',True)
        _,_,old=hero('Older game client',False)
        p,q,o=(g.players[t] for t in (a,b,old))
        original={}
        for i,v in enumerate((p,q,o)):
            original[v['id']]=(school['x']-i*6,school['y']+i*9)
            v.update(x=original[v['id']][0],y=original[v['id']][1],seen=clock[0])
        denied=step(old,'enter')
        assert denied['room'] is None and denied['message']=='outside'
        inside=step(a,'enter')
        r=g.rooms[inside['room']['id']]
        assert inside['room']['arena']=='school' and r['loot_tier']==7
        assert (p['x'],p['y'])==(q['x'],q['y'])==(SCHOOL_ARENA.spawn['x'],SCHOOL_ARENA.spawn['y'])
        assert o['room'] is None and (o['x'],o['y'])==original[o['id']]
        assert not step(old)['players']
        assert step(b)['room']['id']==r['id']
        r.update(spawn=1e9,med=1e9)
        # Identical numbers mean different solid geometry outside this room.
        point=next((x,y) for x in range(-200,520,7) for y in range(-360,340,7)
                   if blocked(x,y,10)!=SCHOOL_ARENA.blocked(x,y,10))
        assert arena_block(r)(*point,10)!=arena_block(None)(*point,10)
        assert not arena_sight(r)(131,65,65,65)
        p.update(x=126,y=72)
        step(a,mx=-1)
        advance(.36)
        assert 109.9<=p['x']<112, p['x']
        step(a,mx=0)

        p.update(x=160,y=69,inv=1e9)
        q.update(x=170,y=79,inv=1e9)
        ordinary=[g.make_mob(r,p,False,3,clock[0]) for _ in range(100)]
        assert {m['theme'] for m in ordinary}=={'ghost','book'}
        assert all(not SCHOOL_ARENA.blocked(m['x'],m['y'],10) and min(distance(m,u) for u in (p,q))>=48 for m in ordinary)
        teacher_at_stage=g.make_mob(r,p,True,5,clock[0])
        assert (teacher_at_stage['x'],teacher_at_stage['y'])==(180,254)
        ghost=next(m for m in ordinary if m['theme']=='ghost')
        ghost.update(x=67,y=70,hp=4,s=75)
        r['mobs']=[ghost]
        p['cd'].clear()
        step(a,'cast',spell='ray',x=ghost['x'],y=ghost['y'])
        assert ghost['hp']==4
        advance(8.0)
        assert ghost['x']>100 and not SCHOOL_ARENA.blocked(ghost['x'],ghost['y'],7),ghost

        p.update(x=180,y=147,hp=100,inv=0)
        q.update(x=310,y=147,hp=100,inv=0)
        boss=g.make_mob(r,p,True,5,clock[0])
        assert boss['theme']==boss['variant']=='teacher'
        boss.update(x=180,y=254,s=0,next=clock[0])
        r.update(boss=True,mobs=[boss])
        advance(.06)
        warn=step(a)['room']['warnings']
        assert len(warn)==2 and {z['eye'] for z in warn}=={-1,1}
        assert all(z['kind']=='teacherBeam' and z['at']-z['start']>=1.4 and z['r']==9 for z in warn)
        assert step(b)['room']['warnings']==warn
        paused=step(b,'pause')['room']
        tick(clock[0]+4)
        still=step(a)
        assert still['room']['paused'] and still['room']['elapsed']==paused['elapsed']
        assert still['room']['warnings']==warn and still['me']['hp']==100
        step(b,'resume')
        hit_at(r,max(z['at'] for z in warn))
        assert p['hp']==77 and q['hp']==100 # 17 base + 6 final-tier damage

        # Draw a beam into the corridor wall: it clips before the adjacent
        # classroom, and the person beyond it cannot take an eye-beam hit.
        p.update(x=66,y=65,hp=100,inv=0)
        q.update(x=200,y=65,hp=100,inv=0)
        boss.update(x=135,y=65,cycle=0,next=1e9,s=0)
        g.teacher_warnings(r,boss,p,g.room_now(r,clock[0]))
        clipped=step(a)['room']['warnings']
        assert len(clipped)==2 and all(z['size']<41 for z in clipped)
        hit_at(r,max(z['at'] for z in clipped))
        assert p['hp']==100 and q['hp']==100
        assert not step(a)['room']['warnings']

        p.update(x=180,y=220,hp=100,inv=0)
        boss.update(x=180,y=253,hp=1,next=1e9,s=0)
        advance(.10)
        assert p['hp']==100, 'teacher must not deliver normal mob contact damage'
        p['cd'].clear()
        won=step(a,'cast',spell='ray',x=boss['x'],y=boss['y'])
        item=won['groundItems'][0]
        assert won['room']['completed'] and item['kind'] in SCHOOL_GEAR
        assert step(a,'inventory',op='pickup',item=item['id'])['inventoryResult']['error'] is None
        assert step(a,'inventory',op='equip',item=item['id'])['inventoryResult']['error'] is None
        exit_one=step(a,'exit')
        assert exit_one['room'] is None and (exit_one['me']['x'],exit_one['me']['y'])==original[p['id']]
        exit_two=step(b,'exit')
        assert exit_two['room'] is None and (exit_two['me']['x'],exit_two['me']['y'])==original[q['id']]

        # Dedicated school loot stays saved but invisible, unequippable and
        # stat-inactive while the same player runs a client preceding school.
        step(a,'disconnect')
        downgraded=login(akey,acid,False)
        snap=step(downgraded)
        assert item['kind'] not in snap['me']['equipment'].values()
        assert armor_points(g.players[downgraded])==0
        assert step(downgraded,'inventory',op='unequip',item=item['id'])['inventoryResult']['error']=='unknown_item'
        step(downgraded,'disconnect')
        newer=login(akey,acid,True)
        assert item['kind'] in step(newer)['me']['equipment'].values()
    finally:
        http.shutdown()
        http.server_close()
        g.profiles.conn.close()

if __name__=='__main__':
    with tempfile.TemporaryDirectory(prefix='night-school-test-') as tmp:
        run(str(Path(tmp)/'school.sqlite3'))
    print('PASS: school-only collisions, navigation through doors, entry compatibility, books/ghosts, actual twin eye damage, beam clipping and pause, exact return, hidden persisted t7')
