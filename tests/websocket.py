#!/usr/bin/env python3
"""Exercise real loopback WebSocket guests and the same-token HTTP fallback."""
import base64
import hashlib
import json
import secrets
import socket
import struct
import sys
import threading
import time
from pathlib import Path
from urllib.request import Request,urlopen

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import Game,DREAMS,make_http

g=Game()
origin='https://example.test'
http=make_http('127.0.0.1',0,origin,g)
threading.Thread(target=g.serve_ticks,daemon=True).start()
threading.Thread(target=http.serve_forever,daemon=True).start()
port=http.server_port

def api(endpoint,**data):
    req=Request(f'http://127.0.0.1:{port}/api/{endpoint}',json.dumps(data).encode(),
        {'Origin':origin,'Content-Type':'application/json'})
    with urlopen(req,timeout=4) as response:
        return json.load(response)

class GuestSocket:
    def __init__(self,outside_origin=origin):
        self.conn=socket.create_connection(('127.0.0.1',port),timeout=3)
        self.r=self.conn.makefile('rb')
        key=base64.b64encode(secrets.token_bytes(16)).decode()
        self.conn.sendall((
            f'GET /api/live HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\nOrigin: {outside_origin}\r\n'
            f'Connection: keep-alive, Upgrade\r\nUpgrade: websocket\r\n'
            f'Sec-WebSocket-Version: 13\r\nSec-WebSocket-Key: {key}\r\n\r\n'
        ).encode())
        self.status=int(self.r.readline().split()[1])
        headers={}
        while (line:=self.r.readline().strip()):
            k,v=line.decode().split(':',1)
            headers[k.lower()]=v.strip()
        if outside_origin==origin:
            assert self.status==101
            digest=hashlib.sha1((key+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').encode()).digest()
            assert headers['sec-websocket-accept']==base64.b64encode(digest).decode()
    def emit(self,opcode,data=b'',fin=True):
        mask=secrets.token_bytes(4)
        n=len(data)
        prefix=bytes(((128 if fin else 0)|opcode,128|n)) if n<126 else bytes(((128 if fin else 0)|opcode,128|126))+struct.pack('!H',n)
        self.conn.sendall(prefix+mask+bytes(x^mask[i%4] for i,x in enumerate(data)))
    def cast(self,**data):
        self.emit(1,json.dumps(data).encode())
    def recv(self):
        header=self.r.read(2)
        assert len(header)==2
        op,size=header
        assert not size&128
        if size==126:
            size=struct.unpack('!H',self.r.read(2))[0]
        elif size==127:
            size=struct.unpack('!Q',self.r.read(8))[0]
        return op&15,self.r.read(size)
    def until(self,check):
        deadline=time.monotonic()+3
        while time.monotonic()<deadline:
            op,data=self.recv()
            assert op==1,(op,data)
            snap=json.loads(data)
            if check(snap):
                return snap
        raise AssertionError('did not receive expected snapshot')
    def end(self):
        self.r.close()
        self.conn.close()

a,b,invalid=None,None,None
ta=tb=None
try:
    invalid=GuestSocket('https://unapproved.test')
    assert invalid.status==403
    invalid.end();invalid=None
    ta=api('join',progression=True,look={'hair':3})['token']
    tb=api('join',look={'hair':1})['token']
    a,b=GuestSocket(),GuestSocket()
    a.cast(token=ta)
    # Legal fragmented initial text exercises incremental parser.
    raw=json.dumps({'token':tb}).encode()
    b.emit(1,raw[:9],False)
    b.emit(0,raw[9:])
    sa=a.until(lambda s:'me' in s)
    sb=b.until(lambda s:'me' in s)
    assert sa['ackSeq']==sb['ackSeq']==0
    assert sa['players'][0]['look']['hair']==1 and sb['players'][0]['look']['hair']==3
    times=[a.until(lambda s:'me' in s)['simTime'] for _ in range(7)]
    assert all(v>u for u,v in zip(times,times[1:]))
    assert .20<=times[-1]-times[0]<=.65, times
    a.cast(seq=1,mx=1)
    moved=b.until(lambda s:s['players'][0]['vx']>100)
    assert moved['players'][0]['x']>sa['me']['x']
    a.emit(9,b'hello')
    for _ in range(20):
        op,data=a.recv()
        if op==10:
            assert data==b'hello'
            break
    else:
        raise AssertionError('missing pong')
    with g.cond:
        d=DREAMS[0]
        g.players[ta].update(x=d['x'],y=d['y'],mx=0,my=0)
        g.players[tb].update(x=d['x']+10,y=d['y'],mx=0,my=0)
    a.cast(seq=2,action='enter')
    ra=a.until(lambda s:s.get('room'))
    rb=b.until(lambda s:s.get('room'))
    rid=ra['room']['id']
    assert ra['ackSeq']==2 and ra['message']=='entered'
    assert rb['room']['id']==rid
    # Abrupt transport close is not a logout. An HTTP input can continue
    # the authentic guest in the same room with the next sequence number.
    a.end();a=None
    time.sleep(.075)  # Keep the original HTTP input throttle.
    resumed=api('step',token=ta,seq=3,mx=0)
    assert resumed['room']['id']==rid and resumed['ackSeq']==3
    b.cast(seq=1,action='exit',room=rid)
    returned=b.until(lambda s:s['room'] is None)
    assert returned['ackSeq']==1 and returned['message']=='exit'
    time.sleep(.075)
    assert api('step',token=ta,seq=4,mx=0)['room']['id']==rid
    closure=struct.pack('!H',1000)
    b.emit(8,closure)
    for _ in range(8):
        op,data=b.recv()
        if op==8:
            assert data==closure
            break
    else:
        raise AssertionError('missing close')
finally:
    for ws in (a,b,invalid):
        if ws:
            ws.end()
    http.shutdown()
    http.server_close()
print('PASS: live WebSocket in allowed origin, avatars, 20 Hz snapshots, live movement, isolated room, HTTP resume and close/pong')

