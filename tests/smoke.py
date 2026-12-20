#!/usr/bin/env python3
"""Smoke-test the public request path without changing persistent data."""
import argparse
import json
import time
from urllib.request import Request, urlopen

p=argparse.ArgumentParser()
p.add_argument('base',nargs='?',default='http://127.0.0.1:5187')
p.add_argument('--origin',default='https://alexandrp1902.github.io')
args=p.parse_args()
base=args.base.rstrip('/')
def call(path,body=None):
    request=Request(base+'/api/'+path,
        None if body is None else json.dumps(body).encode(),
        {'Origin':args.origin,'Content-Type':'application/json'})
    with urlopen(request,timeout=5) as response:
        assert response.headers['Access-Control-Allow-Origin']==args.origin
        return json.load(response)
users=[]
def join():
    data=call('join',{'school':'light','progression':True})
    assert data['slots']==['ray'] and data['ranks']['ray']=={'power':1,'haste':0}
    pair=[data['token'],0,data,time.monotonic()]
    users.append(pair)
    return pair
def step(pair,**payload):
    time.sleep(max(0,.081-(time.monotonic()-pair[3])))
    pair[1]+=1
    state=call('step',{'token':pair[0],'seq':pair[1],'room':(pair[2].get('room') or {}).get('id'),'mx':0,'my':0,**payload})
    pair[2:]=[state,time.monotonic()]
    return state
def walk(team):
    # Slow down close to the center so TLS round-trip latency cannot overshoot the portal.
    for _ in range(65):
        for u in team:
            delta = -22 - u[2]['me']['x']
            step(u, mx=0 if abs(delta)<18 else max(-.55,min(.55,delta/150)))
        if all(abs(u[2]['me']['x']+22)<18 for u in team):
            for u in team:
                step(u,mx=0)
            if all(abs(u[2]['me']['x']+22)<22 and abs(u[2]['me']['y']-243)<18 for u in team):
                return
        time.sleep(.045)
    raise AssertionError('Could not walk into portal: '+str([round(u[2]['me']['x'],1) for u in team]))
start=call('health')
try:
    a,b=join(),join()
    assert step(a)['me']['id'] in [p['id'] for p in step(b)['players']]
    walk((a,b))
    one=step(a,action='enter')['room']
    b_room=step(b)['room']
    assert one and b_room, [(u[2]['me'],u[2]['message']) for u in (a,b)]
    assert one['id']==b_room['id'] and one['dream']=='spider-dream'
    c=join()
    assert set(m['id'] for m in c[2]['players']).isdisjoint({a[2]['me']['id'],b[2]['me']['id']})
    walk((c,))
    two=step(c,action='enter')['room']
    assert one['id']!=two['id'] and one['dream']==two['dream']
    assert step(b,action='exit')['room'] is None
    assert step(a)['room']['id']==one['id']
    assert step(c)['room']['id']==two['id']
    assert step(a,action='exit')['room'] is None
    print('PASS: public API, shared hub, A/B together, late C separate, exit affects only the requester')
finally:
    for u in users:
        try:
            step(u,action='disconnect')
        except Exception as exc:
            print('Cleanup warning:',type(exc).__name__)
after=call('health')
if start['players']==0 and after['players']==0:
    assert after['state']=='sleeping' and after['rooms']==0
    print('PASS: last exit leaves no world active; HTTP stays available')
