#!/usr/bin/env python3
"""Guest-only shared simulation. Serve behind a TLS reverse proxy."""
import argparse
from collections import defaultdict
import json
import math
import os
from pathlib import Path
import random
import secrets
from http.server import BaseHTTPRequestHandler, HTTPServer
from socketserver import ThreadingMixIn
import threading
import time

WORLD = json.loads(Path(__file__).with_name('world.json').read_text(encoding='utf-8'))
BOUNDS = WORLD['bounds']
SPAWN = (180, 245)
DREAMS = WORLD['dreams']
SPELLS = WORLD['spells']
DURATION = 300
LEASE = 30
STALE_INPUT = .55
MAX_USERS = 40
GRID = defaultdict(list)
for rect in WORLD['solid']:
    x,y,w,h = rect
    for j in range(int((y-18)//64),int((y+h+18)//64)+1):
        for i in range(int((x-18)//64),int((x+w+18)//64)+1):
            GRID[i,j].append(rect)

def blocked(x, y, r=10):
    if x < BOUNDS['l']+r or x > BOUNDS['r']-r or y < BOUNDS['u']+r or y > BOUNDS['d']-r:
        return True
    for ox,oy,w,h in GRID[x//64,y//64]:
        px,py = max(ox,min(x,ox+w)),max(oy,min(y,oy+h))
        if (x-px)**2+(y-py)**2 < r*r:
            return True
    return False

def line_of_sight(x,y,xx,yy):
    n=max(1,math.ceil(math.hypot(xx-x,yy-y)/9))
    return not any(blocked(x+(xx-x)*i/n,y+(yy-y)*i/n,3) for i in range(1,n))

def move(p, dx, dy, r=10):
    n=max(1,math.ceil(math.hypot(dx,dy)/6))
    for _ in range(n):
        if not blocked(p['x']+dx/n,p['y'],r):
            p['x']+=dx/n
        if not blocked(p['x'],p['y']+dy/n,r):
            p['y']+=dy/n

def distance(p,q):
    return math.hypot(p['x']-q['x'],p['y']-q['y'])

def number(data,key,lo,hi,default=0.):
    a=data.get(key)
    try:
        if type(a) in (int,float) and math.isfinite(a):
            return min(hi,max(lo,float(a)))
    except OverflowError:
        pass
    return default

def free_near(x,y,rng,lo,hi,tries=24):
    for _ in range(tries):
        a=rng.uniform(0,2*math.pi)
        d=rng.uniform(lo,hi)
        xx,yy=x+math.cos(a)*d,y+math.sin(a)*d
        if not blocked(xx,yy):
            return xx,yy
    return x,y

def direction(dx,dy):
    d=math.hypot(dx,dy) or 1
    return dx/d,dy/d

class Game:
    def __init__(self, clock=time.monotonic, rng=None):
        self.now=clock
        self.rng=rng or random.Random()
        self.players={}
        self.rooms={}
        self.last=clock()
        self.sequence=0
        self.cond=threading.Condition()

    def next_id(self):
        self.sequence+=1
        return self.sequence

    def serve_ticks(self):
        with self.cond:
            while True:
                if not self.players:
                    self.cond.wait_for(lambda:bool(self.players))
                self.advance()
                if self.players:
                    self.cond.wait(.05)

    def advance(self):
        now=self.now()
        for token,p in list(self.players.items()):
            if now-p['seen']>LEASE:
                self.disconnect(token,p)
        dt=min(.10,max(0,now-self.last))
        self.last=now
        if not self.players:
            return
        for p in self.players.values():
            if now-p['input_at']<=STALE_INPUT and p['hp']>0:
                move(p,p['mx']*136*dt,p['my']*136*dt)
                if abs(p['mx'])>.06:
                    p['face']=1 if p['mx']>0 else -1
        for r in list(self.rooms.values()):
            self.combat(r,now,dt)

    def join(self,data):
        if len(self.players)>=MAX_USERS:
            return 503, {'error':'full'}
        now=self.now()
        if not self.players:
            self.last=now
        token=secrets.token_urlsafe(24)
        shade=data.get('school')=='dark'
        allowed=(*WORLD['schools']['dark' if shade else 'light'],*WORLD['shared'])
        requested=data.get('slots')
        deck=[]
        for name in requested[:4] if isinstance(requested,list) else ():
            if isinstance(name,str) and name in allowed and name not in deck:
                deck.append(name)
        if not deck:
            deck=['shadow','mist','veil','ice'] if shade else ['ray','wave','shield','ice']
        p=dict(id=self.next_id(),x=SPAWN[0],y=SPAWN[1],hp=100,face=1,color=self.rng.randrange(6),mx=0,my=0,seen=now,input_at=now,seq=0,room=None,origin=SPAWN,deck=deck,cd={},inv=0,shield=0,message=None,kills=0)
        self.players[token]=p
        self.cond.notify_all()
        return 200, dict(self.state(p), token=token, slots=deck)

    def disconnect(self,token,p):
        self.players.pop(token,None)
        r=self.rooms.get(p['room'])
        if r and not self.members(r):
            self.rooms.pop(r['id'],None)

    def members(self,r):
        return [p for p in self.players.values() if p['room']==r['id']]

    def step(self,data):
        now=self.now()
        token=data.get('token')
        p=self.players.get(token) if isinstance(token,str) else None
        if not p:
            return 401, {'error':'expired'}
        seq=data.get('seq',0)
        if type(seq) is not int or seq<=p['seq'] or seq>p['seq']+100:
            return 400, {'error':'sequence'}
        if now-p['seen']<.065:
            return 429, {'error':'rate'}
        p.update(seen=now,seq=seq,input_at=now)
        mx,my=number(data,'mx',-1,1),number(data,'my',-1,1)
        d=max(1,math.hypot(mx,my))
        p.update(mx=mx/d,my=my/d)
        action=data.get('action')
        # Match the old snapshot the client acted in; a delayed quit/cast must
        # not affect a new dream auto-entered by this guest in the meantime.
        if action=='disconnect':
            self.disconnect(token,p)
            return 200, {'ok':True}
        if action=='enter' and p['room'] is None:
            self.enter(p,now)
        elif p['room'] is not None and type(data.get('room')) is int and data['room']==p['room']:
            r=self.rooms[p['room']]
            if action=='exit':
                self.finish(r,'exit')
            elif action=='cast' and p['hp']>0:
                self.cast(p,r,data,now)
        return 200,self.state(p)

    def enter(self,p,now):
        d=next((d for d in DREAMS if distance(d,p)<=d['r']),None)
        if not d:
            p['message']='outside'
            return
        peers=[q for q in self.players.values() if q['room'] is None and now-q['seen']<=2.5 and distance(d,q)<=d['r']]
        if len(self.rooms)>=MAX_USERS:
            return
        rid=self.next_id()
        r=dict(id=rid,dream=d,start=now,mobs=[],warnings=[],fx=[],spawn=now+2.8,med=now+15,drops=[],boss=False,kills=0)
        self.rooms[rid]=r
        for q in peers:
            q.update(origin=(q['x'],q['y']),room=rid,hp=100,mx=0,my=0,cd={},inv=0,shield=0,message='entered',kills=0)

    def finish(self,r,reason):
        for p in self.members(r):
            x,y=p['origin']
            p.update(x=x,y=y,room=None,hp=100,mx=0,my=0,cd={},shield=0,inv=0,message=reason)
        self.rooms.pop(r['id'],None)

    def state(self,p):
        now=self.now()
        r=self.rooms.get(p['room'])
        players=[{k:q[k] for k in ('id','x','y','hp','color','face')} for q in self.players.values() if q is not p and q['room']==p['room']]
        snap=dict(me={k:p[k] for k in ('id','x','y','hp','face','kills')},players=players,room=None,cooldowns={k:max(0,v-now) for k,v in p['cd'].items()},shield=max(0,p['shield']-now),message=p['message'])
        p['message']=None
        if r:
            snap['room']=dict(id=r['id'],dream=r['dream']['id'],elapsed=now-r['start'],remaining=max(0,DURATION-(now-r['start'])),kills=r['kills'],
              mobs=[{k:m[k] for k in ('id','x','y','theme','hp','max','boss','phase')} for m in r['mobs']],
              warnings=[{**z,'at':z['at']-r['start'],'start':z['start']-r['start']} for z in r['warnings']],
              effects=[f for f in r['fx']],drops=[{'x':d['x'],'y':d['y']} for d in r['drops']])
        return snap

    def make_mob(self,r,p,is_boss,wave,now):
        d=r['dream']
        x,y=free_near(p['x'],p['y'],self.rng,110 if is_boss else 140,180 if is_boss else 280)
        th=d['theme']
        if not is_boss and th=='bat' and wave>=2 and self.rng.random()<.29:
            th='vampire'
        hp=d['hp'] if is_boss else (3 if wave>=4 else 2)+(th in ('bone','vampire'))
        return dict(id=self.next_id(),x=x,y=y,theme=th,hp=hp,max=hp,s=d['s'] if is_boss else 43+self.rng.random()*19+wave*4+d['pace'],phase=self.rng.random()*9,boss=is_boss,next=now+1.2,cycle=0,slow=0)

    def add_warnings(self,r,m,p,now):
        a=math.atan2(p['y']-m['y'],p['x']-m['x'])
        th=m['theme']; cycle=m['cycle']%4; m['cycle']+=1
        def circle(x,y,rad,delay,kind):
            r['warnings'].append(dict(x=x,y=y,r=rad,at=now+delay,start=now,kind=kind,damage=16))
        if cycle==0:
            patterns={'spider':(-.30,0,.30),'bat':(-.38,.38),'snake':(0,.31),'bone':(0,math.pi/2,math.pi,-math.pi/2),'mirror':(-.46,0,.46)}
            for offset in patterns[th]:
                q=a+offset
                L=next((max(4,dist-4) for dist in range(8,221,8) if blocked(m['x']+math.cos(q)*dist,m['y']+math.sin(q)*dist,4)),220)
                r['warnings'].append(dict(x=m['x'],y=m['y'],r=18,at=now+1.43,start=now,kind='strip',a=q,size=L,damage=16))
        elif cycle==1:
            circle(p['x'],p['y'],48,1.55,'web' if th=='spider' else th)
        elif cycle==2:
            circle(m['x']+math.cos(a)*34,m['y']+math.sin(a)*34,40,1.12,'paw')
        else:
            circle(p['x'],p['y'],40,1.7,'web' if th=='spider' else th)
            n={'spider':8,'bat':7,'snake':5,'bone':8,'mirror':6}[th]
            for j in range(n):
                q=a+2*math.pi*j/n
                x,y=m['x']+math.cos(q)*96,m['y']+math.sin(q)*96
                if not blocked(x,y,4) and line_of_sight(m['x'],m['y'],x,y):
                    circle(x,y,27,1.63+(j%3)*.08,'web' if th=='spider' else th)
        m['next']=max(z['at'] for z in r['warnings'])+1.1

    def combat(self,r,now,dt):
        peers=self.members(r)
        if not peers:
            self.rooms.pop(r['id'],None)
            return
        live=[p for p in peers if p['hp']>0 and now-p['seen']<8]
        if not live:
            if all(p['hp']<=0 for p in peers):
                self.finish(r,'lose')
            return
        elapsed=now-r['start']
        wave=min(5,1+int(elapsed/(DURATION/5)))
        if elapsed>=DURATION and not r['boss']:
            m=self.make_mob(r,self.rng.choice(live),True,wave,now)
            r.update(boss=True,mobs=[m])
        elif not r['boss'] and now>=r['spawn']:
            cap=min(44,18+len(peers)*6)
            for i in range(min(wave+2+len(peers)-1,max(0,cap-len(r['mobs'])))):
                r['mobs'].append(self.make_mob(r,live[i%len(live)],False,wave,now))
            r['spawn']=now+max(2.15,5.6-wave*.58)
        if now>=r['med']:
            p=self.rng.choice(live)
            x,y=free_near(p['x'],p['y'],self.rng,48,115)
            r['drops'].append(dict(x=x,y=y,end=now+20))
            r['med']=now+16
        r['fx']=[f for f in r['fx'] if f['at']+.85>elapsed]
        r['drops']=[d for d in r['drops'] if d['end']>now]
        for d in r['drops'][:]:
            p=next((p for p in live if p['hp']<100 and distance(p,d)<22),None)
            if p:
                p['hp']=min(100,p['hp']+22);r['drops'].remove(d)
        for z in r['warnings'][:]:
            if now<z['at']:
                continue
            for p in live:
                x,y=p['x']-z['x'],p['y']-z['y']
                if z['kind']=='strip':
                    u,v=math.cos(z['a']),math.sin(z['a']); off=x*u+y*v
                    hit=0<=off<=z['size'] and abs(-x*v+y*u)<=z['r']
                else:
                    hit=math.hypot(x,y)<=z['r']
                if hit and p['inv']<=now and p['shield']<=now and line_of_sight(z['x'],z['y'],p['x'],p['y']):
                    p.update(hp=max(0,p['hp']-z['damage']),inv=now+.72)
            r['warnings'].remove(z)
        for m in r['mobs']:
            p=min(live,key=lambda p:distance(p,m))
            d=distance(p,m)
            seeing=line_of_sight(m['x'],m['y'],p['x'],p['y'])
            if m['boss']:
                if r['warnings']:
                    continue
                if now>=m['next'] and seeing and d<=(66 if m['cycle']%4==2 else 216):
                    self.add_warnings(r,m,p,now)
                    continue
            speed=m['s']*dt*(.5 if m['slow']>now else 1)
            if d>(33 if m['boss'] else 11):
                dx,dy=direction(p['x']-m['x'],p['y']-m['y'])
                ox,oy=m['x'],m['y']
                move(m,dx*speed,dy*speed,7)
                if math.hypot(ox-m['x'],oy-m['y'])<speed*.2:
                    sign=-1 if m['id']%2 else 1
                    move(m,-dy*speed*sign,dx*speed*sign,7)
            if not m['boss'] and d<22 and seeing and p['inv']<=now and p['shield']<=now:
                p.update(hp=max(0,p['hp']-(6+wave)),inv=now+.84)

    def cast(self,p,r,data,now):
        k=data.get('spell')
        if not isinstance(k,str) or k not in p['deck'] or p['cd'].get(k,0)>now:
            return
        mode=SPELLS[k][3]
        x,y=number(data,'x',BOUNDS['l']-800,BOUNDS['r']+800,p['x']),number(data,'y',BOUNDS['u']-800,BOUNDS['d']+800,p['y'])
        d=math.hypot(x-p['x'],y-p['y'])
        if mode=='ground' and (d>162 or not line_of_sight(p['x'],p['y'],x,y)) or mode=='line' and d<8:
            return
        targets=[]
        dmg=1
        if mode=='line':
            dx,dy=direction(x-p['x'],y-p['y'])
            for m in r['mobs']:
                xx,yy=m['x']-p['x'],m['y']-p['y']
                if 0<=xx*dx+yy*dy<=(94 if k=='dash' else 250) and abs(yy*dx-xx*dy)<(34 if m['boss'] else 21) and line_of_sight(p['x'],p['y'],m['x'],m['y']):
                    targets.append(m)
            dmg=2 if k in ('dash','shards','voltline','fire') else 1
        elif mode=='ground':
            targets=[m for m in r['mobs'] if math.hypot(x-m['x'],y-m['y'])<60 and line_of_sight(x,y,m['x'],m['y'])]
            dmg=2 if k=='ember' else 0 if k=='earth' else 1
        elif mode=='target':
            choices=[m for m in r['mobs'] if distance(p,m)<=180 and line_of_sight(p['x'],p['y'],m['x'],m['y'])]
            if not choices:
                return
            target_id=data.get('target')
            target=min(choices,key=lambda m:(m['id']!=target_id,distance(p,m)))
            x,y=target['x'],target['y']
            targets=[target]
            if k=='chain':
                targets+=sorted((m for m in choices if m is not target and distance(m,target)<76),key=lambda m:distance(m,target))[:3]
            dmg=3
        elif k in ('shield','veil'):
            p['shield']=now+3.5
        elif k=='heal':
            p['hp']=min(100,p['hp']+24)
        else:
            targets=[m for m in r['mobs'] if distance(p,m)<95 and line_of_sight(p['x'],p['y'],m['x'],m['y'])]
            dmg=2
        if len(r['fx'])<80:
            r['fx'].append(dict(id=self.next_id(),spell=k,x=x,y=y,ox=p['x'],oy=p['y'],at=now-r['start']))
        if k=='dash':
            dx,dy=direction(x-p['x'],y-p['y'])
            move(p,dx*92,dy*92)
            p['inv']=now+.32
        p['cd'][k]=now+SPELLS[k][2]
        for i,m in enumerate(targets):
            if k in ('ice','earth','frostline','shards'):
                m['slow']=now+2.6
            m['hp']-=1 if i and k=='chain' else dmg
            if m['hp']<=0:
                r['kills']+=1;p['kills']+=1
                if m['boss']:
                    self.finish(r,'win')
                    return
        r['mobs']=[m for m in r['mobs'] if m['hp']>0]

class HttpServer(ThreadingMixIn,HTTPServer):
    daemon_threads=True
    def __init__(self,*args):
        self.limiter=threading.BoundedSemaphore(32)
        super().__init__(*args)
    def process_request(self,req,addr):
        if not self.limiter.acquire(blocking=False):
            self.close_request(req)
            return
        try:
            return super().process_request(req,addr)
        except BaseException:
            self.limiter.release()
            raise
    def process_request_thread(self,req,addr):
        try:
            super().process_request_thread(req,addr)
        finally:
            self.limiter.release()

def make_http(host,port,origin,g):
    class Handler(BaseHTTPRequestHandler):
        protocol_version='HTTP/1.0'
        server_version='Nightmares'
        sys_version=''
        def setup(self):
            self.request.settimeout(4)
            super().setup()
        def log_message(self,*args):
            pass
        def respond(self,status,body=None):
            self.send_response(status)
            if self.headers.get('Origin')==origin:
                self.send_header('Access-Control-Allow-Origin',origin)
                self.send_header('Access-Control-Allow-Methods','GET, POST, OPTIONS')
                self.send_header('Access-Control-Allow-Headers','Content-Type')
                self.send_header('Vary','Origin')
            data=json.dumps(body,separators=(',',':'),allow_nan=False).encode() if body is not None else b''
            self.send_header('Content-Type','application/json')
            self.send_header('Cache-Control','no-store')
            self.send_header('X-Content-Type-Options','nosniff')
            self.send_header('Content-Length',str(len(data)))
            self.end_headers()
            try:
                self.wfile.write(data)
            except OSError:
                pass
        def do_GET(self):
            if self.path!='/api/health':
                return self.respond(404,{'error':'not_found'})
            with g.cond:
                out=dict(ok=True,state='awake' if g.players else 'sleeping',players=len(g.players),rooms=len(g.rooms))
            self.respond(200,out)
        def do_OPTIONS(self):
            self.respond(204 if self.path in ('/api/join','/api/step','/api/health') and self.headers.get('Origin')==origin else 403)
        def do_POST(self):
            if self.path not in ('/api/join','/api/step'):
                return self.respond(404,{'error':'not_found'})
            if self.headers.get('Origin')!=origin:
                return self.respond(403,{'error':'origin'})
            if self.headers.get_content_type()!='application/json':
                return self.respond(415,{'error':'format'})
            try:
                n=int(self.headers.get('Content-Length',0))
                if not 0<n<=4096:
                    return self.respond(413,{'error':'body_size'})
                body=json.loads(self.rfile.read(n))
                if not isinstance(body,dict):
                    raise ValueError()
            except (ValueError,RecursionError,UnicodeError,OSError):
                return self.respond(400,{'error':'json'})
            with g.cond:
                status,result=g.join(body) if self.path=='/api/join' else g.step(body)
            self.respond(status,result)
    return HttpServer((host,port),Handler)

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--host',default='127.0.0.1')
    parser.add_argument('--port',default=5187,type=int)
    parser.add_argument('--origin',default=os.getenv('NIGHTMARES_ORIGIN','https://alexandrp1902.github.io'))
    a=parser.parse_args()
    g=Game()
    threading.Thread(target=g.serve_ticks,daemon=True).start()
    make_http(a.host,a.port,a.origin,g).serve_forever()
