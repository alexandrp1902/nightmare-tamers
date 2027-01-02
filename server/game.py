#!/usr/bin/env python3
"""Guest-only shared simulation. Serve behind a TLS reverse proxy."""
import argparse
import base64
import hashlib
import hmac
import ipaddress
from collections import OrderedDict, defaultdict, deque
import json
import math
import os
from pathlib import Path
import random
import secrets
import select
import socket
import sqlite3
import struct
from http.server import BaseHTTPRequestHandler, HTTPServer
from socketserver import ThreadingMixIn
import threading
import time
import unicodedata
from inventory import ALIEN_GEAR, SCHOOL_GEAR, V2_ITEMS, Inventory, ally_damage_boost, hurt_player, melee, gear_magic_modifiers
import sustained
from mob_geometry import mob_body_scale,mob_body_radius,mob_hit_pad,spawn_body_pad
import skill_tree_v3 as skillv3

WORLD = json.loads(Path(__file__).with_name('world.json').read_text(encoding='utf-8'))
BOUNDS = WORLD['bounds']
SPAWN = (180, 245)
DREAMS = WORLD['dreams']
import difficulty_candidate as difficulty
PASSIVE_SLOTS_FROM_START = False # independent test/developer override
DREAM_TIERS = {'spider-dream':1,'bat-dream':2,'snake-dream':3,'bone-dream':4,'mirror-dream':5,'alien-dream':6,'school-dream':7}
# Legacy player spells use 1.0 combat unit = 25 design HP points.
# Keep this unit conversion at mob construction; damage, healing, saved
# characters and existing combat formulas require no migration.
BALANCE = WORLD['progressionBalance']
BALANCE_TIERS = {t['id']: t for t in BALANCE['tiers']}
def balance_tier(r):
    key=r['dream']['id'];return {**BALANCE_TIERS[key],**difficulty.tier_override(key)}
def wave_count(r,party,wave):
    party=max(1,min(10,party))
    solo=balance_tier(r).get('soloCount',BALANCE['soloCount'])[wave-1]
    if party>=5:
        count=wave+1+party
    else:
        # Interpolate between the easier solo baseline and unchanged 5-player pacing.
        count=math.floor(solo+(wave+6-solo)*(party-1)/4+.5)
    return count+(DREAM_TIERS[r['dream']['id']]-1)//3 if wave>=3 else count
def wave_interval(r,party,wave):
    party=max(1,min(10,party)); mix=min(1,(party-1)/4)
    solo=BALANCE['soloInterval'][wave-1]
    party_delay=max(2.15,5.6-wave*.58)
    return max(2.15,(solo+(party_delay-solo)*mix)*balance_tier(r)['interval']/100)
def role_stats(r,wave):
    tier=balance_tier(r)
    ranged=False
    if r.get('ranged_ui'):
        credit=r.get('ranged_credit',100-tier['ranged'])+tier['ranged']
        ranged=credit>=100
        r['ranged_credit']=credit-100 if ranged else credit
    elite=False
    if wave>=3:
        credit=r.get('elite_credit',0)+tier['elite']
        if not ranged and credit>=100:
            elite=True;credit-=100
        r['elite_credit']=credit
    role='elite' if elite else 'ranged' if ranged else 'normal'
    points=BALANCE['eliteHP'][wave-3] if elite else BALANCE['rangedHP' if ranged else 'normalHP'][wave-1]
    hp=round(points*tier['scale']/100/BALANCE['hpPointsPerUnit'],4)
    return role,hp
def boss_windup(delay,r=None):
    # The owner explicitly accepted the fourth nightmare at its live timing.
    if r and r.get('dream',{}).get('id')=='bone-dream':return delay
    return max(.8,delay*(2/3))

def scaled_boss_damage(r,damage):
    return damage+balance_tier(r)['bossDamage']
def boss_health(r,party):
    return round(balance_tier(r)['bossHP']/BALANCE['hpPointsPerUnit']*(1+BALANCE['bossPartyStep']*(max(1,min(10,party))-1)),4)

SCHOOL_PATH = Path(__file__).with_name('school.json')
TOWN_PATH = Path(__file__).with_name('town.json')
TOWN_V2_PATH = Path(__file__).with_name('town-v2.json')
TOWN_V3_PATH = Path(__file__).with_name('town-v3.json')
SPELLS = WORLD['spells']
BOOK_PATH = Path(__file__).with_name('spellbook.json')
BOOK = json.loads(BOOK_PATH.read_text(encoding='utf-8')) if BOOK_PATH.exists() else {}

DURATION = 300
AMBIENT_WARNINGS = ('meteor','puddle')
BOSS_STRIPS = ('strip','dragonBreath','iceShard','stormBolt','teacherBeam','bossSun')
# Authoritative map-unit geometry and tell times; mirrored by the offline client.
EXTENDED_BOSS = dict(iceRadius=330,iceDelay=6,iceConeRange=620,iceConeAngle=35,
                     sunRays=8,sunWidth=18,sunInner=64,sunRange=620,sunDelay=2.5,
                     coneRange=620,coneAngle=30,coneDelay=3.2,
                     zoneRadius=32,zoneSpacing=88,zoneDelay=5,zoneMin=4,zoneMax=6)
BOSS_EXTRA_KINDS = ('bossSun','bossCone','bossZone')
BOSS_CONES = ('bossCone','iceCone')
BOSS_EXTENDED = (*BOSS_EXTRA_KINDS,'iceCone')
def extended_shape_hits(z,x,y,padding=0):
    """Center-point hit shape; padding expands risk for escape planning only."""
    dx,dy=x-z['x'],y-z['y']
    d=math.hypot(dx,dy)
    if z['kind']=='bossSun' or z['kind'] in BOSS_CONES:
        u,v=math.cos(z['a']),math.sin(z['a'])
        along=dx*u+dy*v
        across=abs(dy*u-dx*v)
        if z['kind']=='bossSun':
            return z['inner']-padding<=along<=z['size']+padding and across<=z['r']+padding and z['size']>z['inner']
        h=z['halfAngle']
        return d<=z['r']+padding and along>=-padding and across<=max(0,along)*math.tan(h)+padding/math.cos(h)
    return d<=z['r']+padding

def extended_escape_exists(zones,p,collider,walls):
    # Intentionally conservative: do not assume a player can rely on line-of-
    # sight protection, unverified buffs, or spawning another wall. There must
    # be a physically walkable path outside ALL fixed damage shapes, including
    # 12 units of margin, at slowed player speed with 0.6s reaction reserve.
    if not zones:return False
    delay=min(z['at']-z['start'] for z in zones)
    budget=max(0.,(delay-.6)*136*.55)
    x,y=p['x'],p['y']
    def safe(a,b):return not any(extended_shape_hits(z,a,b,12) for z in zones)
    if safe(x,y):return True
    def free(a,b):return not collider(a,b,10,walls)
    def segment(ax,ay,bx,by):
        n=max(1,math.ceil(math.hypot(bx-ax,by-ay)/4))
        return all(free(ax+(bx-ax)*i/n,ay+(by-ay)*i/n) for i in range(1,n+1))
    # Fast direct spokes first; search a bounded 16u grid if buildings require
    # a turn. Grid edges are individually collision-checked.
    for i in range(24):
        a=i*math.tau/24;dx,dy=math.cos(a),math.sin(a)
        px,py=x,y
        for j in range(16,int(budget)+1,16):
            qx,qy=x+dx*j,y+dy*j
            if not segment(px,py,qx,qy):break
            if safe(qx,qy):return True
            px,py=qx,qy
    step=16
    queue=deque([(0,0,0)])
    visited={(0,0)}
    while queue and len(visited)<3500:
        dx,dy,cost=queue.popleft()
        if cost+step>budget:continue
        for ox,oy in ((1,0),(-1,0),(0,1),(0,-1)):
            q=(dx+ox,dy+oy)
            if q in visited:continue
            visited.add(q)
            ax,ay=x+dx*step,y+dy*step
            bx,by=x+q[0]*step,y+q[1]*step
            if not segment(ax,ay,bx,by):continue
            if safe(bx,by):return True
            queue.append((*q,cost+step))
    return False

MOB_ANIMATION_SWING = .36
GRAVE_EMERGENCE = .85
SPAWN_WARNING_TIME = 1.5
SPAWN_INITIAL_CLEARANCE = 120
SPAWN_FINAL_CLEARANCE = 80
SPAWN_SPACING = 28
SPAWN_SECTOR_SIZE = 190
SPAWN_SECTOR_CAP = 7
SPAWN_LOCAL_RADIUS = 335
SPAWN_RETIRE_DIST = 510
SPAWN_RETIRE_GRACE = 7.5
GRAVE_SPACING = 156
DRAGON_WARNINGS = ('dragonBreath','dragonWind','dragonMeteor')
ELEMENTAL_BOSS_WARNINGS = (*DRAGON_WARNINGS,'iceFreeze','iceShard','stormBolt','stormBurst','iceCone')
UPGRADED_BOSSES = ('spider','candy','vampire','dragon','iceking','mirror','alien')
DEFAULT_BOSS_VARIANTS = dict(spider='spider',bat='vampire',snake='dragon',bone='iceking',mirror='mirror',alien='alien')
# Target-acquisition distances, not the length of a fired ray.
BOSS_LINE_ENGAGE = 420
ELEMENTAL_ATTACK_RANGES = {'candy':(240,210,260),'dragon':(440,116,225),'iceking':(330,400,620),
                           'mirror':(420,420,208),'teacher':(385,385,385)}
ELEMENTAL_LINE_CYCLES = {'candy':(), 'dragon':(0,), 'iceking':(1,2), 'mirror':(0,1), 'teacher':(0,1,2)}
LEASE = 30
BATTLE_RECONNECT_LEASE = 150
STALE_INPUT = .55
MAX_USERS = 40
MAX_SCALING_PLAYERS = 10
MAX_CHARACTERS = 6
MAX_PROFILES = 100_000
PASSWORD_ITERATIONS = 600_000
ACCOUNT_SESSION_LIFETIME = 90*24*60*60
MAX_ACCOUNT_SESSIONS = 8
WS_SNAPSHOT_INTERVAL = .05
WS_AUTH_DEADLINE = 2.5
WS_BODY_LIMIT = 4096
WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11'
# Option counts from the character creator's pickDefs. Only these integer
# indexes cross the network; text, markup and arbitrary fields are discarded.
LEGACY_LOOK_OPTIONS = dict(face=7,skin=6,hair=4,dye=5,hat=5,top=8,fit=3,pants=7,lower=3)
LOOK_OPTIONS = dict(LEGACY_LOOK_OPTIONS,face=32,skin=10,hair=10,hat=11)
GRID = defaultdict(list)
for rect in WORLD['solid']:
    x,y,w,h = rect
    for j in range(int((y-18)//64),int((y+h+18)//64)+1):
        for i in range(int((x-18)//64),int((x+w+18)//64)+1):
            GRID[i,j].append(rect)

def hit_rect(x,y,r,rect):
    ox,oy,w,h=rect
    px,py=max(ox,min(x,ox+w)),max(oy,min(y,oy+h))
    return (x-px)**2+(y-py)**2 < r*r

def blocked(x, y, r=10, walls=()):
    if x < BOUNDS['l']+r or x > BOUNDS['r']-r or y < BOUNDS['u']+r or y > BOUNDS['d']-r:
        return True
    return any(hit_rect(x,y,r,rect) for rect in GRID.get((x//64,y//64),())) or any(hit_rect(x,y,r,w['rect']) for w in walls)

class SchoolArena:
    # Indoor collision and a compact navigation field are deliberately
    # separate from the city, despite overlapping numeric coordinates.
    STEP=16
    STEPS=((1,0),(-1,0),(0,1),(0,-1))

    def __init__(self,data):
        self.bounds=data['bounds']
        self.solid=tuple(tuple(r) for r in data['solid'])
        self.spawn=dict(x=data['spawn']['x'],y=data['spawn']['y'])
        self.boss_spawn=data.get('bossSpawn')
        self.grid=defaultdict(list)
        for rect in self.solid:
            x,y,w,h=rect
            for j in range(int((y-18)//64),int((y+h+18)//64)+1):
                for i in range(int((x-18)//64),int((x+w+18)//64)+1):
                    self.grid[i,j].append(rect)
        if self.blocked(self.spawn['x'],self.spawn['y'],10):
            raise ValueError('blocked school spawn')
        self.nav=None
        self.flow=OrderedDict()

    def blocked(self,x,y,r=10,walls=()):
        b=self.bounds
        if x<b['l']+r or x>b['r']-r or y<b['u']+r or y>b['d']-r:
            return True
        return any(hit_rect(x,y,r,rect) for rect in self.grid.get((x//64,y//64),())) or any(hit_rect(x,y,r,w['rect']) for w in walls)

    def sight(self,x,y,xx,yy,walls=(),radius=3):
        n=max(1,math.ceil(math.hypot(xx-x,yy-y)/4))
        return not any(self.blocked(x+(xx-x)*i/n,y+(yy-y)*i/n,radius,walls) for i in range(n+1))

    def _point(self,key):
        x,y=key
        return self.bounds['l']+self.STEP*(x+.5),self.bounds['u']+self.STEP*(y+.5)

    def _nav(self):
        if self.nav is None:
            b=self.bounds
            nodes={(i,j) for i in range(math.ceil((b['r']-b['l'])/self.STEP))
                   for j in range(math.ceil((b['d']-b['u'])/self.STEP))
                   if not self.blocked(*self._point((i,j)),8)}
            self.nav={k:tuple(v for dx,dy in self.STEPS if (v:=(k[0]+dx,k[1]+dy)) in nodes
                        and self.sight(*self._point(k),*self._point(v),radius=8)) for k in nodes}
        return self.nav

    def _snap(self,p):
        nav=self._nav()
        x,y=p['x'],p['y']
        i=int((x-self.bounds['l'])//self.STEP)
        j=int((y-self.bounds['u'])//self.STEP)
        found=[]
        for dx in range(-2,3):
            for dy in range(-2,3):
                k=i+dx,j+dy
                if k not in nav:
                    continue
                xx,yy=self._point(k)
                d=(x-xx)**2+(y-yy)**2
                found.append((d,k,xx,yy))
        for _,k,xx,yy in sorted(found):
            if self.sight(x,y,xx,yy,radius=7):
                return k
        return None

    def _distances(self,key):
        if key in self.flow:
            self.flow.move_to_end(key)
            return self.flow[key]
        nav=self._nav()
        todo=deque([key])
        steps={key:0}
        while todo:
            vertex=todo.popleft()
            for k in nav[vertex]:
                if k not in steps:
                    steps[k]=steps[vertex]+1
                    todo.append(k)
        self.flow[key]=steps
        if len(self.flow)>20:
            self.flow.popitem(last=False)
        return steps

    def spawn_monster(self,p,peers,walls,rng,boss):
        fixed=self.boss_spawn if boss else None
        if (fixed and not self.blocked(fixed['x'],fixed['y'],10,walls)
                and all(distance(fixed,q)>=100 for q in peers)):
            return fixed['x'],fixed['y']
        spacing=75 if boss else 48
        def unsuitable(x,y,r=10):
            return self.blocked(x,y,r,walls) or any(math.hypot(x-q['x'],y-q['y'])<spacing for q in peers)
        out=free_near(p['x'],p['y'],rng,110 if boss else 140,180 if boss else 280,tries=34,collider=unsuitable)
        if out!=(p['x'],p['y']):
            return out
        points=(self._point(k) for k in self._nav())
        return min(((x,y) for x,y in points if not unsuitable(x,y)),key=lambda xy:math.hypot(xy[0]-p['x'],xy[1]-p['y']),
                   default=(self.spawn['x'],self.spawn['y']))

    def waypoint(self,m,p,walls,flow_budget=None):
        x,y,xx,yy=m['x'],m['y'],p['x'],p['y']
        if self.sight(x,y,xx,yy,radius=7):
            return route_waypoint(m,p,walls,self.blocked,self.sight)
        start,target=self._snap(m),self._snap(p)
        if start is None or target is None:
            return xx,yy
        if flow_budget is not None and target not in self.flow:
            if flow_budget[0]<=0:
                return x,y
            flow_budget[0]-=1
        steps=self._distances(target)
        if start not in steps:
            return xx,yy
        val=steps[start]
        for k in self._nav()[start]:
            if steps.get(k,val)<val and self.sight(x,y,*self._point(k),walls,7):
                return self._point(k)
        if self.sight(x,y,*self._point(start),walls,7):
            return self._point(start)
        return xx,yy

SCHOOL_ARENA=SchoolArena(json.loads(SCHOOL_PATH.read_text(encoding='utf-8'))) if SCHOOL_PATH.exists() else None
TOWN_ARENA=SchoolArena(json.loads(TOWN_PATH.read_text(encoding='utf-8'))) if TOWN_PATH.exists() else None
TOWN_V2_ARENA=SchoolArena(json.loads(TOWN_V2_PATH.read_text(encoding='utf-8'))) if TOWN_V2_PATH.exists() else None
TOWN_V3_ARENA=SchoolArena(json.loads(TOWN_V3_PATH.read_text(encoding='utf-8'))) if TOWN_V3_PATH.exists() else None
TOWN_ARENAS={k:v for k,v in ((1,TOWN_ARENA),(2,TOWN_V2_ARENA),(3,TOWN_V3_ARENA)) if v is not None}

def town_arena(player,room):
    return None if room is not None else TOWN_ARENAS.get(player.get('town_ui'))


def arena_bounds(room):
    arena=room.get('arena') if room else None
    return arena.bounds if arena else BOUNDS

def arena_block(room):
    arena=room.get('arena') if room else None
    return arena.blocked if arena else blocked

def arena_sight(room):
    arena=room.get('arena') if room else None
    return arena.sight if arena else line_of_sight

def grave_layout():
    # Deterministic tile jitter shared with the offline map. Check alternate
    # positions to retain spots between buildings throughout the town.
    spots=[]
    for row,y in enumerate(range(BOUNDS['u']+78,BOUNDS['d']-77,GRAVE_SPACING)):
        for col,x in enumerate(range(BOUNDS['l']+78,BOUNDS['r']-77,GRAVE_SPACING)):
            jx=(col*53+row*17)%55-27
            jy=(col*23+row*43)%55-27
            for dx,dy in ((jx,jy),(0,0),(34,0),(-34,0),(0,34),(0,-34)):
                gx,gy=x+dx,y+dy
                if (not blocked(gx,gy,18)
                        and all(math.hypot(gx-d['x'],gy-d['y'])>d['r']+20 for d in DREAMS)):
                    spots.append(dict(id=f'g{row}-{col}',x=gx,y=gy))
                    break
    return tuple(spots)

BONE_GRAVES=grave_layout()

def line_of_sight(x,y,xx,yy,walls=(),radius=3):
    n=max(1,math.ceil(math.hypot(xx-x,yy-y)/(6 if walls else 9)))
    return not any(blocked(x+(xx-x)*i/n,y+(yy-y)*i/n,radius,walls) for i in range(1,n))

def move(p, dx, dy, r=10, walls=(), collider=blocked):
    n=max(1,math.ceil(math.hypot(dx,dy)/6))
    for _ in range(n):
        if not collider(p['x']+dx/n,p['y'],r,walls):
            p['x']+=dx/n
        if not collider(p['x'],p['y']+dy/n,r,walls):
            p['y']+=dy/n

def sanitize_look(value):
    if not isinstance(value,dict):
        return None
    look={}
    for key,count in LOOK_OPTIONS.items():
        choice=value.get(key)
        # Unknown values use the original bounds, not a newly appended cosmetic.
        look[key]=(choice if 0<=choice<count else max(0,min(choice,LEGACY_LOOK_OPTIONS[key]-1))) if type(choice) is int else 0
    return look

def player_snapshot(p,*extras):
    out={k:p[k] for k in ('id','x','y','hp','face',*extras)}
    if p.get('character_name'):
        out['name']=p['character_name']
    out['vx']=p['vx'] if p['hp']>0 else 0
    out['vy']=p['vy'] if p['hp']>0 else 0
    if p['look'] is not None:
        out['look']=p['look'].copy()
    return out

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

def free_near(x,y,rng,lo,hi,tries=24,collider=blocked,visible=None):
    for _ in range(tries):
        a=rng.uniform(0,2*math.pi)
        d=rng.uniform(lo,hi)
        xx,yy=x+math.cos(a)*d,y+math.sin(a)*d
        if not collider(xx,yy) and (visible is None or visible(x,y,xx,yy)):
            return xx,yy
    return x,y

def direction(dx,dy):
    d=math.hypot(dx,dy) or 1
    return dx/d,dy/d

def overlap(a,b,pad=0):
    x,y,w,h=a
    xx,yy,ww,hh=b
    return x-pad<xx+ww and x+w+pad>xx and y-pad<yy+hh and y+h+pad>yy

def route_waypoint(m,p,walls,blocked=blocked,line_of_sight=line_of_sight):
    # Use the expanded corners of the first small, temporary barrier in the
    # path. Prefer arrows with a clear final leg; commit to the corner until
    # directly visible again so pursuit cannot keep changing sides.
    x,y=m['x'],m['y']
    px,py=p['x'],p['y']
    radius=mob_body_radius(m)
    if not walls or line_of_sight(x,y,px,py,walls,radius):
        m.pop('detour',None)
        return px,py
    if not line_of_sight(x,y,px,py,radius=radius):
        m.pop('detour',None)
        return px,py
    for wall in sorted(walls,key=lambda w:distance(w,m)):
        if line_of_sight(x,y,px,py,(wall,),radius):
            continue
        l,t,w,h=wall['rect']; gap=10+mob_hit_pad(m)
        corners=((l-gap,t-gap),(l+w+gap,t-gap),(l-gap,t+h+gap),(l+w+gap,t+h+gap))
        prev=m.get('detour')
        if prev and prev[0]==wall['id'] and math.hypot(x-prev[1],y-prev[2])>4 and line_of_sight(x,y,prev[1],prev[2],walls,radius):
            return prev[1],prev[2]
        choices=[(cx,cy) for cx,cy in corners if math.hypot(x-cx,y-cy)>4 and not blocked(cx,cy,radius,walls) and line_of_sight(x,y,cx,cy,walls,radius)]
        if choices:
            cx,cy=min(choices,key=lambda c:(not line_of_sight(c[0],c[1],px,py,walls,radius),math.hypot(x-c[0],y-c[1])+math.hypot(px-c[0],py-c[1])))
            m['detour']=(wall['id'],cx,cy)
            return cx,cy
    return px,py

def display_name(raw):
    if not isinstance(raw,str) or len(raw)>96:
        return None
    name=unicodedata.normalize('NFKC',raw).strip(' ')
    if not 1<=len(name)<=24:
        return None
    tags=[unicodedata.category(c)[0] for c in name]
    if not any(c in ('L','N') for c in tags):
        return None
    if any(c not in (" ","-","'","’") and tag not in ('L','M','N') for c,tag in zip(name,tags)):
        return None
    return name

def account_name(raw):
    if not isinstance(raw,str) or len(raw)>96:
        return None,None
    value=unicodedata.normalize('NFKC',raw).strip(' ')
    if not 3<=len(value)<=24 or not value[0].isalnum():
        return None,None
    if any(c not in '_.-' and unicodedata.category(c)[0] not in ('L','N','M') for c in value):
        return None,None
    return value,unicodedata.normalize('NFKC',value.casefold())

def password_bytes(raw):
    if not isinstance(raw,str) or not 8<=len(raw)<=128:
        return None
    try:
        return raw.encode('utf-8')
    except UnicodeError:
        return None

def password_record(raw):
    salt=secrets.token_bytes(16)
    value=hashlib.pbkdf2_hmac('sha256',raw,salt,PASSWORD_ITERATIONS,32)
    return 'pbkdf2-sha256$%d$%s$%s'%(PASSWORD_ITERATIONS,base64.b64encode(salt).decode(),base64.b64encode(value).decode())

def verify_password(raw,stored):
    # Unknown usernames still spend the same password work and return the
    # same error as incorrect passwords.
    salt=bytes(16)
    expected=bytes(32)
    loops=PASSWORD_ITERATIONS
    valid=False
    if stored:
        try:
            scheme,iterations,salt64,expected64=stored.split('$')
            ss,ee=base64.b64decode(salt64,validate=True),base64.b64decode(expected64,validate=True)
            if scheme=='pbkdf2-sha256' and 600_000<=int(iterations)<=2_000_000 and len(ss)==16 and len(ee)==32:
                salt,expected,loops,valid=ss,ee,int(iterations),True
        except ValueError:
            pass
    actual=hashlib.pbkdf2_hmac('sha256',raw,salt,loops,32)
    return hmac.compare_digest(actual,expected) and valid

class Profiles:
    """One SQLite writer on the game lock. API keys themselves never touch disk."""
    def __init__(self,path):
        self.conn=sqlite3.connect(path,timeout=.75,check_same_thread=False)
        self.conn.row_factory=sqlite3.Row
        self.conn.execute('PRAGMA foreign_keys=ON')
        self.conn.execute('PRAGMA journal_mode=WAL')
        self.conn.execute('PRAGMA synchronous=FULL')
        self.conn.executescript("""
            CREATE TABLE IF NOT EXISTS profiles (
                key_hash TEXT PRIMARY KEY
            );
            CREATE TABLE IF NOT EXISTS characters (
                id TEXT PRIMARY KEY,
                owner_hash TEXT NOT NULL REFERENCES profiles(key_hash) ON DELETE CASCADE,
                name TEXT NOT NULL,
                name_key TEXT NOT NULL,
                school TEXT NOT NULL CHECK (school IN ('light','dark')),
                look TEXT NOT NULL,
                xp INTEGER NOT NULL DEFAULT 0,
                level INTEGER NOT NULL DEFAULT 1,
                skill_points INTEGER NOT NULL DEFAULT 0,
                ranks TEXT NOT NULL,
                slots TEXT NOT NULL,
                starter_choice INTEGER NOT NULL DEFAULT 0,
                dream_wins TEXT NOT NULL DEFAULT '[]',
                UNIQUE(owner_hash,name_key)
            );
            CREATE TABLE IF NOT EXISTS accounts (
                owner_hash TEXT PRIMARY KEY REFERENCES profiles(key_hash) ON DELETE CASCADE,
                username TEXT NOT NULL,
                username_key TEXT UNIQUE NOT NULL,
                password_record TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS account_sessions (
                key_hash TEXT PRIMARY KEY,
                owner_hash TEXT NOT NULL REFERENCES accounts(owner_hash) ON DELETE CASCADE,
                expires INTEGER NOT NULL
            );
            CREATE INDEX IF NOT EXISTS account_sessions_owner ON account_sessions(owner_hash);
        """)
        columns={c['name'] for c in self.conn.execute('PRAGMA table_info(characters)')}
        if 'starter_choice' not in columns:
            self.conn.execute('ALTER TABLE characters ADD COLUMN starter_choice INTEGER NOT NULL DEFAULT 0')
        if 'skill_tree_version' not in columns:
            self.conn.execute('ALTER TABLE characters ADD COLUMN skill_tree_version INTEGER NOT NULL DEFAULT 1')
        if 'dream_wins' not in columns:
            self.conn.execute("ALTER TABLE characters ADD COLUMN dream_wins TEXT NOT NULL DEFAULT '[]'")
        self.conn.commit()

    @staticmethod
    def key_hash(key):
        if not isinstance(key,str) or len(key)!=43 or not key.isascii():
            return None
        return hashlib.sha256(key.encode('ascii')).hexdigest()

    def owner(self,key):
        digest=self.key_hash(key)
        if not digest:
            return None
        user=self.conn.execute('SELECT owner_hash FROM account_sessions WHERE key_hash=? AND expires>?',(digest,int(time.time()))).fetchone()
        if user:
            return user['owner_hash']
        # A direct legacy browser key stops granting access as soon as an
        # account claims that roster; the roster row and all hero IDs stay.
        if self.conn.execute('SELECT 1 FROM profiles AS p WHERE key_hash=? AND NOT EXISTS (SELECT 1 FROM accounts WHERE owner_hash=p.key_hash)',(digest,)).fetchone():
            return digest
        return None

    def readable_account(self,owner):
        a=self.conn.execute('SELECT username FROM accounts WHERE owner_hash=?',(owner,)).fetchone()
        return a['username'] if a else None

    def lookup_account(self,name_key):
        return self.conn.execute('SELECT * FROM accounts WHERE username_key=?',(name_key,)).fetchone()

    def make_account_session(self,owner):
        # Caller holds the store transaction; limit retained device sessions.
        now=int(time.time())
        key=secrets.token_urlsafe(32)
        self.conn.execute('DELETE FROM account_sessions WHERE owner_hash=? AND expires<=?',(owner,now))
        self.conn.execute('INSERT INTO account_sessions(key_hash,owner_hash,expires) VALUES (?,?,?)',
            (self.key_hash(key),owner,now+ACCOUNT_SESSION_LIFETIME))
        self.conn.execute('DELETE FROM account_sessions WHERE owner_hash=? AND rowid NOT IN (SELECT rowid FROM account_sessions WHERE owner_hash=? ORDER BY rowid DESC LIMIT ?)',
            (owner,owner,MAX_ACCOUNT_SESSIONS))
        return key

    def register_account(self,name,name_key,password,guest):
        owner=guest
        with self.conn:
            if owner is None:
                if self.conn.execute('SELECT count(*) FROM profiles').fetchone()[0]>=MAX_PROFILES:
                    return None,None
                owner=secrets.token_hex(32)
                self.conn.execute('INSERT INTO profiles VALUES (?)',(owner,))
            self.conn.execute('INSERT INTO accounts(owner_hash,username,username_key,password_record) VALUES (?,?,?,?)',
                (owner,name,name_key,password))
            key=self.make_account_session(owner)
        return owner,key

    def merge_possible(self,owner,guest):
        size=self.conn.execute('SELECT count(*) FROM characters WHERE owner_hash IN (?,?)',(owner,guest)).fetchone()[0]
        conflict=self.conn.execute('SELECT 1 FROM characters AS a JOIN characters AS b ON a.name_key=b.name_key WHERE a.owner_hash=? AND b.owner_hash=? LIMIT 1',
            (owner,guest)).fetchone()
        return size<=MAX_CHARACTERS and not conflict

    def sign_in(self,owner,guest):
        with self.conn:
            if guest is not None:
                self.conn.execute('UPDATE characters SET owner_hash=? WHERE owner_hash=?',(owner,guest))
                self.conn.execute('DELETE FROM profiles WHERE key_hash=?',(guest,))
            return self.make_account_session(owner)

    def end_session(self,key):
        digest=self.key_hash(key)
        with self.conn:
            return self.conn.execute('DELETE FROM account_sessions WHERE key_hash=?',(digest,)).rowcount==1

    def new_key(self):
        if self.conn.execute('SELECT count(*) FROM profiles').fetchone()[0]>=MAX_PROFILES:
            return None
        key=secrets.token_urlsafe(32)
        with self.conn:
            self.conn.execute('INSERT INTO profiles VALUES (?)',(self.key_hash(key),))
        return key

    @staticmethod
    def view(row):
        return dict(id=row['id'],name=row['name'],school=row['school'],look=json.loads(row['look']),
                    xp=row['xp'],level=row['level'],skillPoints=row['skill_points'],starterChoice=bool(row['starter_choice']),skillTreeVersion=row['skill_tree_version'],
                    ranks=json.loads(row['ranks']),slots=json.loads(row['slots']),dreamWins=json.loads(row['dream_wins']))

    def list(self,owner):
        return [self.view(c) for c in self.conn.execute('SELECT * FROM characters WHERE owner_hash=? ORDER BY rowid',(owner,))]

    def read(self,owner,character_id):
        if not isinstance(character_id,str) or len(character_id)!=16:
            return None
        c=self.conn.execute('SELECT * FROM characters WHERE owner_hash=? AND id=?',(owner,character_id)).fetchone()
        return self.view(c) if c else None

    def create(self,owner,name,school,look,starter_choice=False,tree_version=1,initial_inventory=None):
        if self.conn.execute('SELECT count(*) FROM characters WHERE owner_hash=?',(owner,)).fetchone()[0]>=MAX_CHARACTERS:
            return 409,{'error':'character_limit'}
        name_key=unicodedata.normalize('NFKC',name.casefold())
        if self.conn.execute('SELECT 1 FROM characters WHERE owner_hash=? AND name_key=?',(owner,name_key)).fetchone():
            return 409,{'error':'name_taken'}
        cid=secrets.token_urlsafe(12)
        initial=skillv3.root(school) if tree_version==3 else 'shadow' if school=='dark' else 'ray'
        ranks={} if starter_choice else {initial:{'power':1,'haste':0}}
        deck=[None]*4 if starter_choice else [initial]
        with self.conn:
            self.conn.execute('INSERT INTO characters(id,owner_hash,name,name_key,school,look,ranks,slots,skill_points,starter_choice,skill_tree_version) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
                (cid,owner,name,name_key,school,json.dumps(look),json.dumps(ranks),json.dumps(deck),3 if starter_choice else 0,int(starter_choice),tree_version))
            if initial_inventory is not None:
                self.conn.execute('INSERT INTO character_inventory (character_id,contents) VALUES (?,?)', (cid,initial_inventory))
        return 201,{'character':self.read(owner,cid)}

    def progress(self,p,xp,level,points,ranks,deck,dream_wins):
        with self.conn:
            cursor=self.conn.execute('UPDATE characters SET xp=?,level=?,skill_points=?,ranks=?,slots=?,dream_wins=? WHERE id=? AND owner_hash=?',
                (xp,level,points,json.dumps(ranks),json.dumps(deck),json.dumps(dream_wins),p['character_id'],p['owner_hash']))
            if cursor.rowcount!=1:
                raise sqlite3.OperationalError('character does not exist')

    def xp_batch(self, changes):
        with self.conn:
            for p, xp, level, points in changes:
                cursor=self.conn.execute('UPDATE characters SET xp=?,level=?,skill_points=? WHERE id=? AND owner_hash=?',
                    (xp,level,points,p['character_id'],p['owner_hash']))
                if cursor.rowcount!=1:
                    raise sqlite3.OperationalError('character does not exist')

class Game:
    def __init__(self, clock=time.monotonic, rng=None, db_path=None):
        self.now=clock
        self.rng=rng or random.Random()
        self.players={}
        self.profiles=Profiles(db_path) if db_path else None
        self.inventory=Inventory(self.profiles)
        self.rooms={}
        self.started_at=self.last=clock()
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

    @staticmethod
    def room_now(room, real_now):
        if room is None:
            return real_now
        paused_at=room['paused_at']
        if paused_at is None:
            paused_at=room.get('offline_at')
        return (real_now if paused_at is None else paused_at)-room['paused_total']

    @staticmethod
    def room_delta(room, real_now, dt):
        if room is None:
            return dt
        if room['paused_at'] is not None or room.get('offline_at') is not None:
            return 0.
        return min(dt,max(0.,real_now-room['resumed_at']))

    def change_pause(self,room,real_now,paused):
        if not room['pause_ui'] or room['completed']:
            return
        if paused:
            if room['paused_at'] is not None:
                return
            room['paused_at']=real_now
        else:
            if room['paused_at'] is None:
                return
            room['paused_total']+=max(0.,real_now-room['paused_at'])
            room['paused_at']=None
            room['resumed_at']=real_now
        for player in self.members(room):
            player.update(mx=0,my=0,vx=0,vy=0)

    @staticmethod
    def wake_battle(room,now):
        offline_at=room.pop('offline_at',None)
        if offline_at is not None:
            room['paused_total']+=max(0.,now-offline_at)
            room['resumed_at']=now

    def resumable_battle(self,p,now):
        return (p.get('reconnect_ui') and p.get('character_id') and p['room'] in self.rooms
                and p['hp']>0 and not p.get('battle_downed') and now-p['seen']<=BATTLE_RECONNECT_LEASE)

    def advance(self):
        now=self.now()
        for token,p in list(self.players.items()):
            if now-p['seen']>LEASE and not self.resumable_battle(p,now):
                self.disconnect(token,p)
        dt=min(.10,max(0,now-self.last))
        self.last=now
        if not self.players:
            return
        for p in self.players.values():
            room=self.rooms.get(p['room'])
            delta=self.room_delta(room,now,dt)
            if now-p['input_at']<=STALE_INPUT and p['hp']>0 and delta>0:
                x,y=p['x'],p['y']
                town=town_arena(p,room)
                speed=136*(.55 if room and p.get('slow_until',0)>self.room_now(room,now) else 1)
                move(p,p['mx']*speed*delta,p['my']*speed*delta,collider=town.blocked if town else arena_block(room))
                p.update(vx=round((p['x']-x)/delta,2),vy=round((p['y']-y)/delta,2))
                if abs(p['mx'])>.06:
                    p['face']=1 if p['mx']>0 else -1
            elif now-p['input_at']>STALE_INPUT or p['hp']<=0 or delta<=0:
                p.update(vx=0,vy=0)
        for r in list(self.rooms.values()):
            self.combat(r,now,dt)

    def profile(self,data):
        if not self.profiles:
            return 503,{'error':'profiles_unavailable'}
        if 'profileKey' in data:
            key=data['profileKey']
        else:
            key=self.profiles.new_key()
            if not key:
                return 503,{'error':'profiles_full'}
        owner=self.profiles.owner(key)
        if not owner:
            return 401,{'error':'profile'}
        return 200,self.profile_view(key,owner)

    def profile_view(self,key,owner):
        out=dict(profileKey=key,characters=self.profiles.list(owner))
        name=self.profiles.readable_account(owner)
        if name:
            out['username']=name
        return out

    def authenticate(self,data,register=False):
        if not self.profiles:
            return 503,{'error':'profiles_unavailable'}
        username,name_key=account_name(data.get('username'))
        password=password_bytes(data.get('password'))
        if not username or not password:
            if not register:
                return 401,{'error':'credentials'}
            return 400,{'error':'username' if not username else 'password'}
        with self.cond:
            existing=self.profiles.lookup_account(name_key)
        if register and existing:
            return 409,{'error':'username_taken'}
        if register:
            record=password_record(password)
        elif not verify_password(password,existing['password_record'] if existing else None):
            return 401,{'error':'credentials'}
        with self.cond:
            # Recheck after hashing without holding the simulation lock.
            current=self.profiles.lookup_account(name_key)
            if register and current:
                return 409,{'error':'username_taken'}
            if not register and (not current or current['password_record']!=existing['password_record']):
                return 401,{'error':'credentials'}
            owner=current['owner_hash'] if current else None
            guest=None
            if 'profileKey' in data:
                candidate=self.profiles.owner(data['profileKey'])
                if candidate is None:
                    return 401,{'error':'profile'}
                if candidate!=owner:
                    if self.profiles.readable_account(candidate):
                        return 409,{'error':'profile_linked'}
                    if any(p.get('owner_hash')==candidate for p in self.players.values()):
                        return 409,{'error':'profile_active'}
                    if owner is not None and not self.profiles.merge_possible(owner,candidate):
                        return 409,{'error':'merge_conflict'}
                    guest=candidate
            if register:
                owner,key=self.profiles.register_account(username,name_key,record,guest)
                if key is None:
                    return 503,{'error':'profiles_full'}
            else:
                key=self.profiles.sign_in(owner,guest)
            return (201 if register else 200),self.profile_view(key,owner)

    def logout(self,data):
        if not self.profiles:
            return 503,{'error':'profiles_unavailable'}
        key=data.get('profileKey')
        owner=self.profiles.owner(key)
        if not owner:
            return 401,{'error':'profile'}
        if not self.profiles.end_session(key):
            return 409,{'error':'guest_profile'}
        digest=self.profiles.key_hash(key)
        for token,p in list(self.players.items()):
            if p.get('session_hash')==digest:
                self.disconnect(token,p)
        return 200,{'ok':True}

    def create_character(self,data):
        if not self.profiles:
            return 503,{'error':'profiles_unavailable'}
        owner=self.profiles.owner(data.get('profileKey'))
        if not owner:
            return 401,{'error':'profile'}
        name=display_name(data.get('name'))
        school=data.get('school')
        if not name:
            return 400,{'error':'name'}
        if school not in ('light','dark'):
            return 400,{'error':'school'}
        look=sanitize_look(data.get('look'))
        return self.profiles.create(owner,name,school,look if look is not None else dict.fromkeys(LOOK_OPTIONS,0),data.get('starterUi')==1,3 if data.get('skillTreeV3Ui')==1 else 1, self.inventory.new_character_starter() if data.get('skillTreeV3Ui')==1 else None)

    def join(self,data):
        # All V3 peers must understand the new spell id before any profile takeover.
        if data.get('skillTreeV3Ui')==1 and data.get('darkSkillsRevision')!=1:
            return 409,{'error':'update_required'}
        character=None
        owner=None
        if 'profileKey' in data or 'characterId' in data:
            if not self.profiles:
                return 503,{'error':'profiles_unavailable'}
            owner=self.profiles.owner(data.get('profileKey'))
            if not owner:
                return 401,{'error':'profile'}
            character=self.profiles.read(owner,data.get('characterId'))
            if not character:
                return 404,{'error':'character'}
            if character['skillTreeVersion']==3 and (data.get('skillTreeV3Ui')!=1 or
                    (any(k in skillv3.NODES and skillv3.NODES[k]['passive'] for k in character['slots'] if isinstance(k,str))
                     and not (type(data.get('passiveSlotsUi')) is int and data['passiveSlotsUi']==1))):
                return 409,{'error':'update_required'}
            if character['skillTreeVersion']==3 and data.get('darkSkillsRevision')!=1:
                return 409,{'error':'update_required'}
            prior=next(((token,q) for token,q in self.players.items() if q.get('character_id')==character['id']),None)
            if prior:
                old_token,p=prior
                now=self.now()
                battle_resume=data.get('reconnectUi')==1 and self.resumable_battle(p,now)
                if data.get('resume') is not True:
                    return 409,{'error':'battle_reconnect' if battle_resume else 'character_active'}
                if battle_resume:
                    token=secrets.token_urlsafe(24)
                    del self.players[old_token]
                    self.players[token]=p
                    p.update(session_hash=self.profiles.key_hash(data['profileKey']),seen=now,input_at=now,
                             seq=0,mx=0,my=0,vx=0,vy=0,message='reconnected')
                    room=self.rooms[p['room']]
                    p['passive_slots_ui']=type(data.get('passiveSlotsUi')) is int and data['passiveSlotsUi']==1
                    p['dark_skills_revision']=data.get('darkSkillsRevision')==1
                    # An older cached client reconnecting into an active room
                    # cannot display cones/sun geometry. Downgrade safely,
                    # cancel any extended tell, don't hit from unseen shapes.
                    p['extended_boss_ui']=type(data.get('extendedBossUi')) is int and data['extendedBossUi']==1
                    if room.get('extended_boss_ui') and not p['extended_boss_ui']:
                        room['extended_boss_ui']=False
                        room['warnings']=[z for z in room['warnings'] if z['kind'] not in BOSS_EXTENDED and not(z['kind']=='iceFreeze' and z.get('source'))]
                    p['approved_art_ui']=data.get('approvedArtUi')==1
                    p['vampire_body_ui']=data.get('vampireBodyUi')==1
                    if room.get('vampire_body_ui') and not p['vampire_body_ui']:
                        room['vampire_body_ui']=False
                        for mob in room['mobs']:
                            mob['vampire_body_ui']=False
                    if room.get('approved_art_ui') and not p['approved_art_ui']:
                        room['approved_art_ui']=False
                        room['shots']=[o for o in room.get('shots',[]) if o.get('kind','bolt')=='bolt']
                        for mob in room['mobs']:
                            mob.pop('elite_aim',None);mob.pop('ranged_fire',None)
                            if mob.get('variant')=='candy':
                                mob.update(variant='vampire',theme='vampire',cycle=0,next=now+1.2)
                        room['warnings']=[z for z in room['warnings'] if not z.get('candy')]
                    self.wake_battle(room,now)
                    self.cond.notify_all()
                    return 200,dict(self.state(p),token=token)
                # Takeover of town, a dead hero, or an expired lease starts in town.
                self.disconnect(old_token,p)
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
        progression=data.get('progression') is True
        tree_v3=data.get('skillTreeV3Ui')==1
        starter=skillv3.root('dark' if shade else 'light') if tree_v3 else 'shadow' if shade else 'ray'
        if progression:
            deck=[starter]
        elif not deck:
            deck=['shadow','mist','veil','ice'] if shade else ['ray','wave','shield','ice']
        p=dict(id=self.next_id(),x=SPAWN[0],y=SPAWN[1],hp=100,face=1,color=self.rng.randrange(6),mx=0,my=0,seen=now,input_at=now,seq=0,room=None,origin=SPAWN,deck=deck,cd={},inv=0,shield=0,message=None,kills=0,side='dark' if shade else 'light',progression=progression,xp=0,level=1,points=0,ranks={starter:{'power':1,'haste':0}} if progression else {})
        p.update(vx=0,vy=0,dream_wins=[],look=sanitize_look(data.get('look')),
                 hazard_ui=type(data.get('hazardUi')) is int and data['hazardUi']==1)
        p['tree_v3']=tree_v3
        p['dark_skills_revision']=data.get('darkSkillsRevision')==1
        p['passive_slots_ui']=type(data.get('passiveSlotsUi')) is int and data['passiveSlotsUi']==1
        if tree_v3 and progression and character is None:
            p.update(deck=[None]*4,starter_choice=True,points=3,ranks={})
        if character is not None:
            p['tree_v3']=character['skillTreeVersion']==3
            p.update(character_id=character['id'],owner_hash=owner,character_name=character['name'],session_hash=self.profiles.key_hash(data['profileKey']),
                     side=character['school'],look=character['look'],progression=True,xp=character['xp'],
                     level=character['level'],points=character['skillPoints'],ranks=character['ranks'],deck=character['slots'],starter_choice=character['starterChoice'],dream_wins=character['dreamWins'])
        p['reward_ui']=type(data.get('rewardUi')) is int and data['rewardUi']==1
        p['loot_ui']=type(data.get('lootUi')) is int and data['lootUi']==1
        p['gear_fx_ui']=type(data.get('gearFxUi')) is int and data['gearFxUi']==1
        p['dragon_ui']=type(data.get('dragonUi')) is int and data['dragonUi']==1
        p['boss_ui']=type(data.get('bossUi')) is int and data['bossUi']==1
        p['approved_art_ui']=data.get('approvedArtUi')==1
        p['vampire_body_ui']=data.get('vampireBodyUi')==1
        p['extended_boss_ui']=type(data.get('extendedBossUi')) is int and data['extendedBossUi']==1
        p['expansion_ui']=type(data.get('expansionUi')) is int and data['expansionUi']==1
        p['school_ui']=type(data.get('schoolUi')) is int and data['schoolUi']==1
        p['gear_v2_ui']=type(data.get('gearV2Ui')) is int and data['gearV2Ui']==1
        town_ui=data.get('townUi')
        p['town_ui']=town_ui if type(town_ui) is int and town_ui in TOWN_ARENAS else 0
        p['pause_ui']=type(data.get('pauseUi')) is int and data['pauseUi']==1
        p['ranged_ui']=type(data.get('rangedUi')) is int and data['rangedUi']==1
        p['inventory_ui']=bool(character is not None and type(data.get('inventoryUi')) is int and data['inventoryUi']==1)
        p['reconnect_ui']=bool(character is not None and type(data.get('reconnectUi')) is int and data['reconnectUi']==1)
        if p['inventory_ui']:
            try:
                self.inventory.load(p)
            except sqlite3.Error:
                return 503,{'error':'inventory_unavailable'}
        self.players[token]=p
        self.cond.notify_all()
        return 200, dict(self.state(p), token=token)

    def disconnect(self,token,p):
        self.players.pop(token,None)
        r=self.rooms.get(p['room'])
        if r:
            if p.get('tree_v3'):skillv3._cancel_passives(self,p,r,set(p.pop('v3_active_passives',())))
            sustained.drop_owner(r,p['id'])
            if not self.members(r):
                self.rooms.pop(r['id'],None)

    def members(self,r):
        return [p for p in self.players.values() if p['room']==r['id']]

    def spell_allowed(self,p,k):
        if p.get('tree_v3') or k in skillv3.NODES:
            return bool(p.get('tree_v3')) and skillv3.allowed(p['side'],k)
        if k in BOOK:
            school=BOOK[k].get('school')
            if school in ('light','dark'):
                return p['side']==school
            # Honor the original faction rule for legacy definitions without
            # school metadata as well.
            if k not in SPELLS or school:
                return True
        return k in WORLD['shared'] or k in WORLD['schools'][p['side']]

    def save_progress(self,p,**changes):
        if p.get('character_id'):
            snapshot={k:changes.get(k,p[k]) for k in ('xp','level','points','ranks','deck','dream_wins')}
            try:
                self.profiles.progress(p,**snapshot)
            except sqlite3.Error:
                p['message']='save_failed'
                return False
        p.update(changes)
        if p.get('tree_v3') and ('deck' in changes or 'ranks' in changes):
            skillv3.reconcile_passives(self,p,self.rooms.get(p['room']))
        return True

    @staticmethod
    def starter_pending(p):
        return p.get('starter_choice') and p['level']==1 and len(p['ranks'])<3

    def train(self,p,data):
        k=data.get('spell')
        stat=data.get('upgrade')
        if not p['progression'] or p['points']<1 or not isinstance(k,str) or not self.spell_allowed(p,k) or stat not in ('power','haste'):
            return
        ranks=p['ranks']
        if p.get('tree_v3'):
            if k in ('dark:black','dark:sticky','dark:stinkbomb') and not p.get('dark_skills_revision'):
                p['message']='trainingDenied';return
            if stat!='power' or self.starter_pending(p) or not skillv3.can_learn(p,k):return
            rr=skillv3.rank(p,k)+1; deck=(p['deck']+[None]*4)[:4]
            if rr==1 and not skillv3.NODES[k]['passive']:
                count=4 if PASSIVE_SLOTS_FROM_START or difficulty.slots_from_start() or p['dream_wins'] else 3
                if None in deck[:count]:deck[deck.index(None)]=k
            self.save_progress(p,points=p['points']-1,ranks={**ranks,k:{'power':rr,'haste':0}},deck=deck);return
        if p['level']<BOOK.get(k,{}).get('minLevel',1):
            return
        if self.starter_pending(p) and (k in ranks or BOOK.get(k,{}).get('requires')):
            return
        if any(ranks.get(req,{}).get('power',0)<1 for req in BOOK.get(k,{}).get('requires',[])):
            return
        r=ranks.get(k,{'power':0,'haste':0}).copy()
        if sum(r.values())>=5 or (stat=='haste' and r['power']==0):
            return
        r[stat]+=1
        deck=p['deck']
        if self.starter_pending(p):
            deck=(deck+[None]*4)[:4]
            if None in deck:
                deck[deck.index(None)]=k
        self.save_progress(p,points=p['points']-1,ranks={**ranks,k:r},deck=deck)

    def select_starter_skills(self,p,picks):
        if not p['progression'] or p['hp']<=0 or not self.starter_pending(p):
            return
        roots=set(skillv3.roots(p['side'])) if p.get('tree_v3') else {'shadow' if p['side']=='dark' else 'ray','firefly','fire','frostline','ice','earth','thorn','spark','staticTap'}
        if not isinstance(picks,list) or len(picks)!=3 or any(not isinstance(k,str) or k not in roots for k in picks) or len(set(picks))!=3:
            return
        # Older clients saved each pick immediately. Credit those already spent
        # ranks so a partially created hero can revise all three picks once.
        cost=3-len(p['ranks'])
        if p['points']<cost:
            return
        self.save_progress(p,points=p['points']-cost,ranks={k:{'power':1,'haste':0} for k in picks},deck=[*picks,None])

    def reset_skills(self,p):
        if not p['progression'] or p['hp']<=0:
            return
        starter=skillv3.root(p['side']) if p.get('tree_v3') else 'shadow' if p['side']=='dark' else 'ray'
        # The initial spell is free; all other power and haste ranks cost one point.
        free=not p.get('starter_choice')
        refund=sum(r['power']+r['haste'] for r in p['ranks'].values())-int(free)
        if refund>0:
            self.save_progress(p,points=p['points']+refund,
                               ranks={starter:{'power':1,'haste':0}} if free else {},
                               deck=[starter if free else None,None,None,None])

    def loadout(self,p,slots):
        if not p['progression'] or not isinstance(slots,list) or not 1<=len(slots)<=4:
            return
        if p.get('tree_v3') and not p.get('dark_skills_revision') and any(k in ('dark:black','dark:sticky','dark:stinkbomb') for k in slots):
            p['message']='trainingDenied';return
        if p.get('tree_v3') and not (PASSIVE_SLOTS_FROM_START or difficulty.slots_from_start()) and not p['dream_wins'] and len(slots)>3 and slots[3] is not None:return
        new=[]
        for k in slots:
            if k is None:
                new.append(None)
            elif (isinstance(k,str) and k not in new and self.spell_allowed(p,k)
                    and p['ranks'].get(k,{}).get('power',0)>0 and not (p.get('tree_v3') and skillv3.NODES[k]['passive'] and not p.get('passive_slots_ui'))):
                new.append(k)
            else:
                return
        # Four explicit empty positions are intentional. Keep older compact
        # spell lists, but don't silently interpret a partial empty write.
        if (len(new)==4 or any(new)) and new!=p['deck']:
            room=self.rooms.get(p['room'])
            added=bool(p.get('tree_v3') and any(isinstance(k,str) and skillv3.NODES[k]['passive'] and k not in p['deck'] for k in new))
            # Removing a passive, reordering, active-only updates, town and reward phase remain unblocked.
            if added and room and not room['completed']:
                now=self.room_now(room,self.now())
                if now<p.get('v3_loadout_ready',0):
                    p['message']='passive_swap_wait';return
                if self.save_progress(p,deck=new):p['v3_loadout_ready']=now+5
                return
            self.save_progress(p,deck=new)

    @staticmethod
    def xp_result(p, amount):
        xp=p['xp']+amount
        level=p['level']
        points=p['points']
        needed=4+(level-1)*3
        while xp+1e-8>=needed:
            xp=max(0,xp-needed)
            level+=1
            points+=1
            needed=4+(level-1)*3
        whole=round(xp)
        return (whole if abs(xp-whole)<1e-8 else xp),level,points

    def award_xp(self,p,amount,dream_id=None):
        xp,level,points=self.xp_result(p,amount)
        wins=p.get('dream_wins',[])
        if dream_id is not None and dream_id not in wins:
            wins=[*wins,dream_id]
        return self.save_progress(p,xp=xp,level=level,points=points,dream_wins=wins)

    def share_orb_xp(self, peers):
        team=[p for p in peers if p['progression']]
        if not team:
            return False
        share=1/len(team)
        changes=[(p,*self.xp_result(p,share)) for p in team]
        saved=[change for change in changes if change[0].get('character_id')]
        if saved:
            try:
                # Persist the whole payout once. A failed write must not
                # consume the orb or give a partial team a repeat reward.
                self.profiles.xp_batch(saved)
            except sqlite3.Error:
                for p,_,_,_ in saved:
                    p['message']='save_failed'
                return False
        for p,xp,level,points in changes:
            p.update(xp=xp,level=level,points=points)
        return True

    def step(self,data,*,snapshot=True,min_interval=.065):
        now=self.now()
        token=data.get('token')
        p=self.players.get(token) if isinstance(token,str) else None
        if not p:
            return 401, {'error':'expired'}
        if p.get('reconnect_ui') and now-p['seen']>LEASE and not self.resumable_battle(p,now):
            self.disconnect(token,p)
            return 401, {'error':'expired'}
        seq=data.get('seq',0)
        # A timeout can leave an arbitrary gap in the client's increasing
        # input counter. Only its ordering and safe integer range matter.
        if type(seq) is not int or not p['seq']<seq<=2**31-1:
            return 400, {'error':'sequence'}
        if now-p['seen']<min_interval:
            return 429, {'error':'rate'}
        p.update(seen=now,seq=seq,input_at=now)
        room=self.rooms.get(p['room'])
        if room is not None and p['hp']>0:
            self.wake_battle(room,now)
        paused=room is not None and room['paused_at'] is not None
        mx,my=(0.,0.) if paused else (number(data,'mx',-1,1),number(data,'my',-1,1))
        d=max(1,math.hypot(mx,my))
        p.update(mx=mx/d,my=my/d)
        if mx==my==0:
            p.update(vx=0,vy=0)
        action=data.get('action')
        # Bind dream actions to the snapshot's room. Stale inputs must not
        # affect town or a different dream after a peer moved the group.
        if action=='disconnect':
            self.disconnect(token,p)
            return 200, {'ok':True}
        if action=='inventory':
            if not paused:
                town=town_arena(p,room)
                self.inventory.apply(p,room,data,self.room_now(room,now),
                    town.sight if town else arena_sight(room))
                if p.get('tree_v3') and room:skillv3._refresh_defense(self,room)
        elif p['room'] is None and action=='enter':
            self.enter(p,now)
        elif p['room'] is None and data.get('room') is None:
            if action=='upgrade':
                self.train(p,data)
            elif action=='starterSkills':
                self.select_starter_skills(p,data.get('picks'))
            elif action=='loadout':
                self.loadout(p,data.get('slots'))
            elif action=='resetSkills':
                self.reset_skills(p)
        elif p['room'] is not None and type(data.get('room')) is int and data['room']==p['room']:
            r=self.rooms[p['room']]
            if action=='exit':
                self.leave_dream(p,r,'exit')
            elif action in ('pause','resume'):
                self.change_pause(r,now,action=='pause')
            elif p['hp']>0 and not paused:
                if action=='cast' and not r['completed']:
                    self.cast(p,r,data,self.room_now(r,now))
                elif action=='passiveSet' and not r['completed']:
                    skillv3.set_passive(self,r,p,data.get('spell'),data.get('enabled'))
                elif action=='upgrade':
                    self.train(p,data)
                elif action=='starterSkills':
                    self.select_starter_skills(p,data.get('picks'))
                elif action=='loadout':
                    self.loadout(p,data.get('slots'))
                elif action=='resetSkills':
                    self.reset_skills(p)
        return 200,self.state(p) if snapshot else {'ok':True}

    @staticmethod
    def can_enter(d,p):
        if Game.starter_pending(p):
            return False
        if d['id']=='alien-dream':
            return p.get('expansion_ui')
        if d['id']=='school-dream':
            return SCHOOL_ARENA is not None and p.get('school_ui')
        return True

    def enter(self,p,now):
        d=next((d for d in DREAMS if self.can_enter(d,p) and distance(d,p)<=d['r']),None)
        if not d:
            p['message']='outside'
            return
        peers=[q for q in self.players.values() if q['room'] is None and now-q['seen']<=2.5 and distance(d,q)<=d['r']
               and q.get('town_ui')==p.get('town_ui') and self.can_enter(d,q)]
        if len(self.rooms)>=MAX_USERS:
            return
        rid=self.next_id()
        r=dict(id=rid,dream=d,start=now,mobs=[],warnings=[],fx=[],spawn=now+2.8,med=now+difficulty.tier_override(d['id']).get('medFirst',15),drops=[],boss=False,kills=0,walls=[],orbs=[],hazards=[],hazard_index=0,hazard_at=0,
               hazard_ui=all(q['hazard_ui'] for q in peers),reward_ui=all(q['reward_ui'] for q in peers),completed=False,
               pause_ui=all(q['pause_ui'] for q in peers),ranged_ui=all(q.get('ranged_ui') for q in peers),paused_at=None,paused_total=0.,resumed_at=now,
               loot_tier=DREAM_TIERS.get(d['id'],0) if all(q['loot_ui'] for q in peers) else 0,
               gear_v2_ui=all(q['gear_v2_ui'] and q['loot_ui'] for q in peers),
               expansion_ui=all(q['expansion_ui'] for q in peers),
               gear_fx_ui=all(q['gear_fx_ui'] for q in peers),boss_ui=all(q['boss_ui'] for q in peers),
               extended_boss_ui=all(q.get('extended_boss_ui') for q in peers),approved_art_ui=all(q.get('approved_art_ui') for q in peers),
               vampire_body_ui=all(q.get('vampire_body_ui') for q in peers),
               dragon_ui=all(q['dragon_ui'] or q['boss_ui'] for q in peers))
        if d['id']=='school-dream':
            r['arena']=SCHOOL_ARENA
        self.rooms[rid]=r
        for q in peers:
            skillv3.reset_player(q)
            q.update(origin=(q['x'],q['y']),room=rid,hp=100,battle_downed=False,mx=0,my=0,vx=0,vy=0,cd={},inv=0,shield=0,frost_armor_until=0,frost_armor_ready=0,slow_until=0,grave_layout_packets=0,message='entered',kills=0)
            if r.get('arena'):
                q.update(r['arena'].spawn)
            elif q.get('town_ui') and blocked(q['x'],q['y'],10):
                # The outdoor nightmares deliberately keep their old geometry.
                # A clear winter-town doorway may overlap a legacy fence.
                q.update(x=d['x'],y=d['y'])

    def leave_dream(self,p,r,reason):
        if p.get('tree_v3'):
            old=set(p.pop('v3_active_passives',()))
            skillv3._cancel_passives(self,p,r,old)
        skillv3.reset_player(p)
        sustained.drop_owner(r,p['id'])
        if r.get('snowstorms'):
            r['snowstorms']=[z for z in r['snowstorms'] if z['owner']!=p['id']]
        x,y=p['origin']
        p.update(x=x,y=y,room=None,hp=100,mx=0,my=0,vx=0,vy=0,cd={},shield=0,inv=0,frost_armor_until=0,frost_armor_ready=0,slow_until=0,message=reason)
        if not self.members(r):
            self.rooms.pop(r['id'],None)

    def finish(self,r,reason):
        for p in self.members(r):
            self.leave_dream(p,r,reason)
        self.rooms.pop(r['id'],None)

    def defeat_boss(self,r,m,now):
        if r['completed']:
            return
        r['completed']=True
        r['snowstorms']=[]
        peers=self.members(r)
        for peer in peers:
            if peer['progression']:
                self.award_xp(peer,6,r['dream']['id'] if peer['hp']>0 else None)
        if not r['reward_ui']:
            self.finish(r,'win')
            return
        r.update(mobs=[],warnings=[],hazards=[],walls=[],drops=[],orbs=[],magic=[],shots=[],skillv3_events=[],v3_decoys=[],v3_companions={})
        if any(p.get('item_inventory') for p in peers):
            blocked,line_of_sight=arena_block(r),arena_sight(r)
            # Keep the actual drop on the boss if a living player can approach
            # it. Temporary walls are gone so the party can walk to the prize.
            x,y=m['x'],m['y']
            live=[p for p in peers if p['hp']>0]
            if live and (blocked(x,y,6) or not any(line_of_sight(p['x'],p['y'],x,y) for p in live)):
                near=min(live,key=lambda p:distance(m,p))
                x,y=near['x'],near['y']
            self.inventory.boss_reward(r,x,y,now,self.rng)
        for p in peers:
            p['battle_downed']=p.get('battle_downed',False) or p['hp']<=0
            p['hp']=max(1,p['hp'])
            p['message']='win'

    def mob_snapshot(self,r,m,now):
        snapshot={k:m[k] for k in ('id','x','y','theme','hp','max','boss','phase')}
        if m.get('slow',0)>now:
            snapshot['slow']=round(m['slow']-now,4)
        if m.get('variant'):
            snapshot['bossKind']=m['variant']
            if r['dream'].get('bossName'):
                snapshot['bossName']='Граф Дракула' if m['variant']=='vampire' and r['dream'].get('bossKind')=='candy' else r['dream']['bossName']
        if m.get('emerge_until',0)>now:
            snapshot['emerge']=max(0.,min(1.,1-(m['emerge_until']-now)/GRAVE_EMERGENCE))
            if m.get('grave'):
                snapshot['grave']=m['grave']
        if m.get('elite'):
            snapshot['elite']=True
        if m.get('vampire_body_ui') and mob_body_scale(m)==1.5:
            snapshot['vampireBodyScale']=1.5
        if (strike:=m.get('elite_aim')) is not None:
            snapshot['eliteAim']=[round(strike[0],1),round(strike[1],1),round(max(0,strike[2]-now),3)]
        if m.get('ranged'):
            snapshot['ranged']=True
            if (fire:=m.get('ranged_fire')) is not None and fire[2]>now:snapshot['rangedFire']=[round(fire[0],1),round(fire[1],1),round(fire[2]-now,3)]
            if (aim:=m.get('ranged_aim')) is not None:
                snapshot['rangedAim']=[round(aim[0],1),round(aim[1],1),round(max(0,aim[2]-now),3)]
        if m.get('frozen_until',0)>now:
            snapshot['frozen']=round(m['frozen_until']-now,3)
        swing=m.get('swing')
        if swing and swing[2]>now:
            snapshot['swing']=[round(swing[0],1),round(swing[1],1),round(swing[2]-now,4)]
        return snapshot

    def state(self,p):
        real_now=self.now()
        r=self.rooms.get(p['room'])
        now=self.room_now(r,real_now)
        peers=[q for q in self.players.values() if q['room']==p['room']
               and (r is not None or q.get('town_ui')==p.get('town_ui'))]
        players=[dict(player_snapshot(q,'color'),equipment=self.inventory.equipment(q,p['loot_ui'],p['expansion_ui'],p['school_ui'],p['gear_v2_ui']),
                      slow=max(0,q.get('slow_until',0)-now)) for q in peers if q is not p]
        snap=dict(me=dict(player_snapshot(p,'kills','xp','level'),slow=max(0,p.get('slow_until',0)-now)),players=players,room=None,simTime=round(real_now-self.started_at,6),ackSeq=p['seq'],slots=p['deck'][:],ranks={k:v.copy() for k,v in p['ranks'].items()},skillPoints=p['points'],cooldowns={k:max(0,v-now) for k,v in p['cd'].items()},shield=max(0,p['shield']-now),message=p['message'])
        if p.get('town_ui'):
            snap['townLayout']=p['town_ui']
        snap['me']['frostArmor']=max(0,p.get('frost_armor_until',0)-now)
        snap['starterChoice']=bool(p.get('starter_choice'));snap['skillTreeVersion']=3 if p.get('tree_v3') else 1
        snap['dreamWins']=p.get('dream_wins',[])[:]
        if p.get('tree_v3'):
            snap['activePassives']=skillv3.active_passives(p)
            snap['darkSkillsRevision']=1
            snap['me']['magicModifiers']=gear_magic_modifiers(p,r)
            snap['passiveSwapWait']=max(0,p.get('v3_loadout_ready',0)-now) if r and not r['completed'] else 0
            snap['passiveSlotsFromStart']=PASSIVE_SLOTS_FROM_START or difficulty.slots_from_start()
        p['message']=None
        if p.get('character_id'):
            snap['me'].update(characterId=p['character_id'],school=p['side'],equipment=self.inventory.equipment(p,p['loot_ui'],p['expansion_ui'],p['school_ui'],p['gear_v2_ui']))
        if r:
            for view,q in zip(players,(q for q in peers if q is not p)):
                view['frostArmor']=max(0,q.get('frost_armor_until',0)-now)
        if p['gear_v2_ui']:
            snap['me']['auraBoost']=0.
        if p['gear_v2_ui'] and r and r.get('gear_v2_ui'):
            sight=arena_sight(r)
            snap['me']['auraBoost']=ally_damage_boost(p,r,peers,sight,real_now)
            for view,q in zip(players,(q for q in peers if q is not p)):
                view['auraBoost']=ally_damage_boost(q,r,peers,sight,real_now)
        snap.update(self.inventory.snapshot(p,r,now))
        if r:
            snap['room']=dict(id=r['id'],dream=r['dream']['id'],elapsed=now-r['start'],remaining=0 if r['completed'] else max(0,DURATION-(now-r['start'])),kills=r['kills'],completed=r['completed'],paused=r['paused_at'] is not None,pauseSupported=r['pause_ui'] and not r['completed'],
              mobs=[self.mob_snapshot(r,m,now) for m in r['mobs']],
              warnings=[{**z,'at':z['at']-r['start'],'start':z['start']-r['start']} for z in r['warnings']],
              spawnWarnings=[dict(x=z['x'],y=z['y'],at=z['at']-r['start'],start=z['start']-r['start'],
                                  grave=bool(z.get('grave'))) for z in r.get('spawn_warnings') or []],
              effects=[f for f in r['fx'] if (f.get('gear') not in ALIEN_GEAR or (p['expansion_ui'] and p['loot_ui']))
                       and (f.get('gear') not in SCHOOL_GEAR or (p['school_ui'] and p['loot_ui']))
                       and (f.get('gear') not in V2_ITEMS or (p['gear_v2_ui'] and p['loot_ui']))],drops=[{'x':d['x'],'y':d['y']} for d in r['drops']],
              walls=[dict(id=w['id'],x=w['rect'][0],y=w['rect'][1],w=w['rect'][2],h=w['rect'][3],remaining=max(0,w['end']-now),kind=w.get('kind','stoneWall'),**({'vfxSkill':w['vfxSkill']} if w.get('vfxSkill') else {})) for w in r['walls'] if w['end']>now],
              orbs=[{k:o[k] for k in ('id','x','y')} for o in r['orbs']],
              hazards=[dict(id=h['id'],x=h['x'],y=h['y'],r=h['r'],kind=h['kind'],start=h['start']-r['start'],end=h['end']-r['start']) for h in r['hazards'] if h['end']>now],
              magicZones=sustained.zones(r,now)+[
                  {**{k:z[k] for k in ('id','kind','owner','x','y','radius')},'start':z['start']-r['start'],'end':z['end']-r['start']}
                  for z in r.get('snowstorms',()) if z['end']>now
              ])
            if p.get('tree_v3'):
                snap['room']['skillV3Zones']=skillv3.zones(r,now)
                snap['room']['skillV3Actors']=skillv3.actors(r,peers,now)
                snap['room']['skillV3Visuals']=skillv3.visuals(r,now)
            else:
                snap['room']['effects']=[f for f in snap['room']['effects'] if f.get('spell') not in skillv3.NODES]
            if r.get('shots'):
                snap['room']['enemyShots']=[
                    [round(o['x'],1),round(o['y'],1),round(o['vx'],1),round(o['vy'],1),o['theme']]
                    +([o.get('kind','bolt'),round(o.get('length',0),1),round(o['ticks'],3)] if r.get('approved_art_ui') else [])
                    for o in r['shots']]
            if r.get('arena'):
                snap['room']['arena']='school'
            if self.graves_enabled(r):
                snap['room']['graveLayout']='bone-v1'
                if p.get('grave_layout_packets',0)<4:
                    snap['room']['graves']=[g.copy() for g in BONE_GRAVES]
                    p['grave_layout_packets']=p.get('grave_layout_packets',0)+1
        return snap

    @staticmethod
    def graves_enabled(r):
        return r['dream']['theme']=='bone' and r.get('boss_ui')

    def choose_grave(self,r,p,now,clearance=90,placement_ok=None):
        ready=r.setdefault('grave_ready',{})
        players=[q for q in self.members(r) if q['hp']>0]
        nearby=[]
        fallback=[]
        for grave in BONE_GRAVES:
            d=distance(grave,p)
            if (not 90<d<=550 or ready.get(grave['id'],0)>now
                    or any(distance(grave,q)<=clearance for q in players)
                    or any(distance(grave,m)<19 for m in r['mobs'])
                    or placement_ok is not None and not placement_ok(grave['x'],grave['y'])
                    or blocked(grave['x'],grave['y'],12,r['walls'])):
                continue
            (nearby if 140<=d<=340 else fallback).append(grave)
        if not nearby and not fallback:
            return None
        chosen=self.rng.choice(nearby or fallback)
        ready[chosen['id']]=now+3.2
        return chosen

    @staticmethod
    def spawn_sector(x,y):
        return math.floor(x/SPAWN_SECTOR_SIZE),math.floor(y/SPAWN_SECTOR_SIZE)

    def track_spawn_distance(self,r,live,now):
        far2=SPAWN_RETIRE_DIST**2
        # A fallen hero still has a camera on the battlefield.
        observers=self.members(r) or live
        for m in r['mobs']:
            if all((m['x']-q['x'])**2+(m['y']-q['y'])**2>=far2 for q in observers):
                m.setdefault('spawn_far_since',now)
            else:
                m.pop('spawn_far_since',None)

    def prepare_spawn_wave(self,r,live,party_size,wave,now):
        planned=[]
        collider=arena_block(r)
        arena=r.get('arena')
        # Cluster nearby heroes so a wave never independently surrounds each
        # party member. Rotate coverage among truly separated groups.
        ordered=sorted(live,key=lambda q:-math.hypot(q.get('vx',0),q.get('vy',0)))
        groups=[]
        for p in ordered:
            existing=next((group for group in groups if distance(p,group[0])<470),None)
            if existing is None:
                groups.append([p])
            else:
                existing.append(p)
        headings={}
        for group in groups:
            p=group[0];vx,vy=p.get('vx',0),p.get('vy',0)
            headings[p['id']]=(math.atan2(vy,vx) if math.hypot(vx,vy)>25 else self.rng.uniform(-math.pi,math.pi),
                               -1 if self.rng.random()<.5 else 1)
        turn=r.get('spawn_turn',0)%len(groups)
        groups=groups[turn:]+groups[:turn]
        r['spawn_turn']=turn+1
        hard_cap=18+party_size*6
        room_count=lambda group:sum(distance(group[0],m)<=SPAWN_LOCAL_RADIUS for m in r['mobs'])
        group_cap=lambda group:13+2*min(8,len(group))
        requested=min(wave_count(r,party_size,wave),sum(max(0,group_cap(group)-room_count(group)) for group in groups))
        population=defaultdict(int)
        for m in r['mobs']:
            population[self.spawn_sector(m['x'],m['y'])]+=1
        self.track_spawn_distance(r,live,now)
        # Reclaim only old, offscreen stragglers from already occupied sectors,
        # only if the global budget would otherwise suppress a local wave.
        reclaim=requested if len(r['mobs'])>=hard_cap else 0
        if reclaim:
            furthest=lambda m:min(distance(m,q) for q in live)
            stale=sorted((m for m in r['mobs'] if not m['boss'] and
                          now-m.get('spawn_far_since',now)>=SPAWN_RETIRE_GRACE and not m.get('ranged_aim') and
                          m.get('emerge_until',0)<=now),
                         key=lambda m:(m['spawn_far_since'],-furthest(m)))
            removed=set()
            for m in stale:
                sector=self.spawn_sector(m['x'],m['y'])
                if population[sector]<2:
                    continue
                population[sector]-=1
                removed.add(m['id'])
                if len(removed)>=reclaim:
                    break
            if removed:
                r['mobs']=[m for m in r['mobs'] if m['id'] not in removed]
        count=min(requested,max(0,hard_cap-len(r['mobs'])))
        at=max(r['spawn'],now+SPAWN_WARNING_TIME)
        reserve_pad=spawn_body_pad(r)
        for i in range(count):
            group=groups[i%len(groups)]
            p=group[0]
            soft_cap=13+2*min(8,len(group))
            if sum(distance(p,m)<=SPAWN_LOCAL_RADIUS for m in r['mobs'])+sum(distance(p,m)<=SPAWN_LOCAL_RADIUS for m in planned)>=soft_cap:
                continue
            # The anchor's single heading is fixed throughout the wave. One
            # forward wedge and one adjacent wedge leave the rear side open.
            heading,side=headings[p['id']]
            center=heading+(side*.87 if (i//len(groups))%3==2 else side*.15)
            origin=arena._snap(p) if arena else None
            flow=arena._distances(origin) if origin is not None else set()
            def suitable(x,y):
                a=math.atan2(y-p['y'],x-p['x'])
                if math.cos(a-heading)<.25 or collider(x,y,13+reserve_pad,r['walls']):
                    return False
                if population[self.spawn_sector(x,y)]>=SPAWN_SECTOR_CAP:
                    return False
                if (any(math.hypot(x-q['x'],y-q['y'])<SPAWN_INITIAL_CLEARANCE for q in live)
                        or any(math.hypot(x-q['x'],y-q['y'])<SPAWN_SPACING+2*reserve_pad for q in planned)
                        or any(math.hypot(x-q['x'],y-q['y'])<SPAWN_SPACING+reserve_pad+mob_hit_pad(q) for q in r['mobs'])):
                    return False
                if arena:
                    key=(int((x-arena.bounds['l'])//arena.STEP),int((y-arena.bounds['u'])//arena.STEP))
                    return key in flow and arena.sight(x,y,*arena._point(key),r['walls'],8)
                return line_of_sight(p['x'],p['y'],x,y,r['walls'],7+reserve_pad)

            grave=self.choose_grave(r,p,now,SPAWN_INITIAL_CLEARANCE,placement_ok=suitable) if self.graves_enabled(r) else None
            if grave:
                x,y=grave['x'],grave['y']
            else:
                point=None
                for attempt in range(66):
                    a=center+self.rng.uniform(-.45,.45) if attempt<25 else heading+self.rng.uniform(-1.28,1.28)
                    reach=self.rng.uniform(151,290)
                    xx,yy=p['x']+math.cos(a)*reach,p['y']+math.sin(a)*reach
                    if suitable(xx,yy):
                        point=(xx,yy);break
                if point is None:
                    continue
                x,y=point
            population[self.spawn_sector(x,y)]+=1
            planned.append(dict(x=x,y=y,start=now,at=at,grave=grave,wave=wave))
        r['spawn_warnings']=planned
        r['spawn']=at

    def release_spawn_wave(self,r,live,wave,now):
        collider=arena_block(r)
        # Planning reserves the room and sector budget. Moving mobs or heroes
        # cannot invalidate a promised birth position. Walls also respect the
        # reservation; the collider check is defensive for impossible geometry.
        for z in r.pop('spawn_warnings',[]) or []:
            x,y=z['x'],z['y']
            if collider(x,y,13+spawn_body_pad(r),r['walls']):
                continue
            p=min(live,key=lambda q:distance(q,z))
            mob=self.make_mob(r,p,False,z['wave'],now,placement=z)
            mob['spawned_at']=now
            if distance(p,z)<SPAWN_FINAL_CLEARANCE+mob_hit_pad(mob):
                # A hero can run into the warning. Give the same harmless,
                # visibly emerging interval as a grave instead of a surprise hit.
                mob['emerge_until']=now+GRAVE_EMERGENCE
            r['mobs'].append(mob)
        r['spawn']=now+wave_interval(r,min(MAX_SCALING_PLAYERS,len(self.members(r))),wave)

    def make_mob(self,r,p,is_boss,wave,now,placement=None):
        d=r['dream']
        grave=placement.get('grave') if placement is not None else self.choose_grave(r,p,now) if not is_boss and self.graves_enabled(r) else None
        if placement is not None:
            x,y=placement['x'],placement['y']
        elif grave:
            x,y=grave['x'],grave['y']
        elif r.get('arena'):
            peers=[q for q in self.members(r) if q['hp']>0] or [p]
            x,y=r['arena'].spawn_monster(p,peers,r['walls'],self.rng,is_boss)
        else:
            x,y=free_near(p['x'],p['y'],self.rng,110 if is_boss else 140,180 if is_boss else 280,
                          collider=arena_block(r))
        th=d['theme']
        variant=None
        if is_boss:
            declared=d.get('bossKind',DEFAULT_BOSS_VARIANTS.get(th))
            if declared=='candy' and not r.get('approved_art_ui'):declared='vampire'
            if r.get('arena'):
                variant=th='teacher'
            elif declared in UPGRADED_BOSSES and (r.get('boss_ui') or (declared=='dragon' and r.get('dragon_ui'))
                    or (declared=='alien' and r.get('expansion_ui'))):
                variant=th=declared
        elif r.get('arena'):
            th='ghost' if self.rng.random()<(.25 if wave<=2 else .38) else 'book'
        if not is_boss and th=='bat' and wave>=2 and self.rng.random()<.29:
            th='hand' if r.get('expansion_ui') else 'vampire'
        if not is_boss and th=='bone' and r.get('hazard_ui') and wave>=3 and self.rng.random()<.24:
            th='zombie'
        role,hp=('boss',d['hp']) if is_boss else role_stats(r,wave)
        # Keep the pre-existing slower, tougher zombie subtype independently of role.
        if not is_boss and th=='zombie':hp=round(hp+1,4)
        speed=d['s'] if is_boss else 43+self.rng.random()*19+wave*4+d['pace']
        if role=='elite':
            speed*=.84
        if th=='zombie':
            speed*=.68
        elif th=='book':
            speed*=.85
        elif th=='ghost':
            speed*=1.08
        mob=dict(id=self.next_id(),x=x,y=y,theme=th,hp=hp,max=hp,s=speed,phase=self.rng.random()*9,boss=is_boss,variant=variant,next=now+1.2,cycle=0,slow=0)
        if not is_boss:
            # Home is the birth sector; never teleport a pursuer back there.
            pursuit_role=r.get('pursuit_cursor',0)%5
            r['pursuit_cursor']=pursuit_role+1
            mob.update(home_x=x,home_y=y,pursuit_role=pursuit_role)
        if not is_boss:
            mob['role']=role
            mob['vampire_body_ui']=bool(d['theme']=='bat' and r.get('vampire_body_ui'))
            if role=='ranged':
                mob.update(ranged=True,ranged_ready=now+0.9)
            elif role=='elite':
                mob['elite']=True
        if grave:
            mob.update(grave=grave['id'],emerge_until=now+GRAVE_EMERGENCE)
        return mob

    @staticmethod
    def pursuit_target(m,live):
        p=min(live,key=lambda q:distance(q,m))
        d=distance(p,m)
        if m.get('pursuit_role',0)>=3 and not m.get('patrol') and len(live)>1 and d>36:
            nearby=sorted((q for q in live if distance(q,m)<=min(242,d+42)),key=lambda q:q['id'])
            if nearby:
                return nearby[m['id']%len(nearby)]
        return p

    def pursuit(self,r,m,p,d,seeing,now,collider,sight):
        # Deliberately leave room to bunch a group: close and stationary
        # targets still converge. Only moving targets draw cutoff routes.
        home_x,home_y=m.get('home_x',m['x']),m.get('home_y',m['y'])
        home_d=math.hypot(p['x']-home_x,p['y']-home_y)
        patrol=m.get('patrol',False)
        if patrol and ((d<=145 and seeing) or (home_d<=255 and d<=235)):
            patrol=False
        elif not patrol and d>175 and (d>395 or home_d>395):
            patrol=True
            m.pop('patrol_goal',None)
        m['patrol']=patrol
        if patrol:
            if m.get('patrol_goal') is None:
                m.pop('detour',None)
            goal=m.get('patrol_goal')
            if not goal or now>=goal[2] or math.hypot(goal[0]-m['x'],goal[1]-m['y'])<11:
                end=now+3.1+(m['id']%5)*.37
                if math.hypot(m['x']-home_x,m['y']-home_y)>114:
                    goal=(home_x,home_y,end)
                else:
                    turn=m.get('patrol_turn',0)
                    m['patrol_turn']=turn+1
                    for i in range(8):
                        a=(m['id']*3+turn*5+i)*math.pi/4
                        x,y=home_x+math.cos(a)*57,home_y+math.sin(a)*57
                        if not collider(x,y,8+mob_hit_pad(m),r['walls']) and sight(home_x,home_y,x,y,r['walls'],mob_body_radius(m)):
                            goal=(x,y,end)
                            break
                    else:
                        goal=(home_x,home_y,end)
                m['patrol_goal']=goal
            return {'x':goal[0],'y':goal[1]},True
        role=m.get('pursuit_role',0)
        vx,vy=p.get('vx',0),p.get('vy',0)
        speed=math.hypot(vx,vy)
        if not seeing or role<2 or d<50 or d>290 or speed<24:
            return p,False
        walls=r['walls']
        route_tag=(p.get('id'),len(walls),walls[-1]['id'] if walls else None)
        cache=m.get('cut_cache')
        if cache and cache[0]==route_tag and now<cache[1]:
            goal=cache[2]
            if goal is None or collider(goal['x'],goal['y'],8+mob_hit_pad(m),walls):
                return p,False
            return goal,False
        ux,uy=vx/speed,vy/speed
        scale=min(1.,(d-50)/75)
        lead=min(72,speed*(.56 if role==2 else .29))*scale
        side=(0 if role==2 else -1 if role==3 else 1)*43*scale
        x,y=p['x']+ux*lead-uy*side,p['y']+uy*lead+ux*side
        goal=({'x':x,'y':y} if
              math.hypot(x-m['x'],y-m['y'])>15 and not collider(x,y,8+mob_hit_pad(m),walls)
              and sight(p['x'],p['y'],x,y,walls,7) and sight(m['x'],m['y'],x,y,walls,mob_body_radius(m)) else None)
        m['cut_cache']=(route_tag,now+.19+(m['id']%5)*.021,goal)
        return goal or p,False

    def ranged_turn(self,r,m,p,d,seeing,now,wave):
        if m.get('ranged_fire',(0,0,0))[2]>now:return True
        aim=m.get('ranged_aim')
        if aim:
            if now>=aim[2]:
                m.pop('ranged_aim')
                m['ranged_ready']=now+2.35+(m['id']%5)*.11
                dx,dy=direction(aim[0]-m['x'],aim[1]-m['y'])
                if dx or dy:
                    shots=r.setdefault('shots',[])
                    if len(shots)<24:
                        theme=r['dream']['theme']
                        kind={'spider':'stinger','bat':'beam','snake':'venom','bone':'ember','mirror':'ball','alien':'orb','school':'chalk'}.get(theme,'bolt') if r.get('approved_art_ui') else 'bolt'
                        damage=5+wave+balance_tier(r)['damage']
                        # Actual gameplay geometry projects the mouth/stinger onto the ground;
                        # the canvas draws the corresponding elevated anatomical sprite anchor.
                        if kind=='beam':
                            length=min(190.,self.boss_line(r,m['x'],m['y'],math.atan2(dy,dx)))
                            m['ranged_fire']=(aim[0],aim[1],now+.42)
                            shots.append(dict(x=m['x'],y=m['y'],vx=dx,vy=dy,ticks=.42,theme=theme,kind=kind,length=length,damage=damage,hit=set()))
                        else:
                            shots.append(dict(x=m['x'],y=m['y'],vx=dx*168,vy=dy*168,ticks=1.48,
                                              theme=theme,kind=kind,damage=damage))
            return True
        if 48<=d<=167 and (seeing or arena_sight(r)(m['x'],m['y'],p['x'],p['y'],sustained.projectile_walls(r))):
            if now>=m['ranged_ready']:
                # Aim once, behind cover or to either side the player can evade.
                m['ranged_aim']=(p['x'],p['y'],now+.66)
            return True
        return False

    def ranged_shots(self,r,live,now,dt,collider):
        if not r.get('shots'):
            return
        waiting=[]
        bolt_cover=sustained.projectile_walls(r)
        for o in r['shots']:
            age=min(dt,o['ticks'])
            o['ticks']-=dt
            if o.get('kind')=='beam':
                # One hit per target per beam; warning direction fixed, narrow safe sides,
                # actual ray is clipped by intervening cover and arena border.
                length=min(o['length'],self.boss_line(r,o['x'],o['y'],math.atan2(o['vy'],o['vx'])))
                o['length']=length
                for p in live:
                    xx,yy=p['x']-o['x'],p['y']-o['y']
                    if p.get('id') not in o['hit'] and 0<=xx*o['vx']+yy*o['vy']<=length and abs(yy*o['vx']-xx*o['vy'])<=12 and p['hp']>0:
                        o['hit'].add(p.get('id'))
                        if p['inv']<=now and p['shield']<=now:p.update(hp=self.hurt_player_visual(r,p,o['damage'],now,'fire' if o.get('kind')=='beam' else 'ice' if o.get('theme')=='bone' else None),inv=now+.65)
                if o['ticks']>0:waiting.append(o)
                continue
            dx,dy=o['vx']*age,o['vy']*age
            n=max(1,math.ceil(math.hypot(dx,dy)/3))
            stopped=False
            for _ in range(n):
                o['x']+=dx/n
                o['y']+=dy/n
                if collider(o['x'],o['y'],4,bolt_cover):
                    stopped=True
                    break
                chosen=next((p for p in live if p['hp']>0 and distance(o,p)<=13),None)
                if chosen is not None:
                    if chosen['inv']<=now and chosen['shield']<=now:
                        chosen.update(hp=self.hurt_player_visual(r,chosen,o['damage'],now,'fire' if o.get('theme')=='bone' else None),inv=now+.65)
                        if o['theme']=='spider':
                            chosen['slow_until']=max(chosen.get('slow_until',0),now+1.1)
                    stopped=True
                    break
            if not stopped and o['ticks']>0:
                waiting.append(o)
        r['shots']=waiting

    def elite_turn(self,r,m,p,d,seeing,live,now,wave):
        # A brief fixed-direction windup replaces instant touch hits for approved elites.
        # Damage stays at the existing elite budget, and each strike can hit at most one
        # player, preserving party balancing rather than adding free area damage.
        aim=m.get('elite_aim')
        if aim:
            if now>=aim[2]:
                m.pop('elite_aim')
                m['elite_ready']=now+.90
                dx,dy=direction(aim[0]-m['x'],aim[1]-m['y'])
                if not dx and not dy:dx=1.
                theme=r['dream']['theme']
                reach,width=(38,18) if theme in ('bone','school','alien') else (31,14)
                sight=arena_sight(r)
                choices=[]
                for q in live:
                    xx,yy=q['x']-m['x'],q['y']-m['y'];along=xx*dx+yy*dy
                    if q['hp']>0 and -5<=along<=reach and abs(yy*dx-xx*dy)<=width and sight(m['x'],m['y'],q['x'],q['y'],r['walls']):
                        choices.append(q)
                if choices:
                    q=min(choices,key=lambda q:distance(q,m))
                    if q['inv']<=now and q['shield']<=now:q.update(hp=self.hurt_player_visual(r,q,8+wave+balance_tier(r)['damage'],now),inv=now+.84)
                m['swing']=(aim[0],aim[1],now+MOB_ANIMATION_SWING)
            return True
        if d<=26 and seeing and now>=m.get('elite_ready',0):
            m['elite_aim']=(p['x'],p['y'],now+.52)
            return True
        return False

    def boss_line(self,r,x,y,a,*,temporary=True):
        # Ray-to-rect slab test: no stepping across thin cover or corners.
        dx,dy=math.cos(a),math.sin(a)
        bounds=arena_bounds(r)
        eps=1e-10
        end=math.inf
        if abs(dx)>eps:
            end=min(end,((bounds['r'] if dx>0 else bounds['l'])-x)/dx)
        if abs(dy)>eps:
            end=min(end,((bounds['d'] if dy>0 else bounds['u'])-y)/dy)
        arena=r.get('arena')
        solid=arena.solid if arena else WORLD['solid']
        cover=(*solid,*(z['rect'] for z in sustained.projectile_walls(r))) if temporary else solid
        for left,top,w,h in cover:
            near,far=0.,end
            for p,v,low,high in ((x,dx,left,left+w),(y,dy,top,top+h)):
                if abs(v)<=eps:
                    if p<=low or p>=high:
                        break
                else:
                    z1,z2=sorted(((low-p)/v,(high-p)/v))
                    near,far=max(near,z1),min(far,z2)
                    if far<=near+eps:
                        break
            else:
                end=min(end,near)
        return max(0.,end)

    def boss_band(self,r,x,y,a):
        maximum=self.boss_line(r,x,y,a,temporary=False)
        return dict(size=self.boss_line(r,x,y,a) if r['walls'] else maximum,maxSize=maximum)

    def extended_attack(self,r,m,p,now,kind):
        c=EXTENDED_BOSS
        x,y=m['x'],m['y']
        a=math.atan2(p['y']-y,p['x']-x)
        source=m.get('variant') or m['theme']
        zones=[]
        def zone(k,xx,yy,rad,delay,damage,**shape):
            zones.append(dict(kind=k,x=xx,y=yy,r=rad,start=now,at=now+boss_windup(delay,r),
                              damage=scaled_boss_damage(r,damage),source=source,**shape))
        if kind=='iceFreeze':
            zone(kind,x,y,c['iceRadius'],c['iceDelay'],12,slow=2.3)
        elif kind in BOSS_CONES:
            ice=kind=='iceCone'
            reach=c['iceConeRange'] if ice else c['coneRange']
            angle=c['iceConeAngle'] if ice else c['coneAngle']
            zone(kind,x,y,reach,c['coneDelay'],12 if ice else 16,
                 a=a,halfAngle=math.radians(angle),**({'slow':2.3} if ice else {}))
        elif kind=='bossSun':
            for i in range(c['sunRays']):
                q=a+i*math.tau/c['sunRays']
                cap=min(c['sunRange'],self.boss_line(r,x,y,q,temporary=False))
                length=min(cap,self.boss_line(r,x,y,q))
                if length<=c['sunInner']:continue
                zone(kind,x,y,c['sunWidth'],c['sunDelay'],16,a=q,inner=c['sunInner'],size=length,maxSize=cap)
        elif kind in ('candyScatter','candyRing','candyCluster'):
            collider=arena_block(r);count=6 if kind=='candyScatter' else 5 if kind=='candyRing' else 4
            for i in range(200):
                q=a+i*math.tau/count if i<count else self.rng.random()*math.tau
                distance=90 if kind=='candyRing' else 45+self.rng.random()*(125 if kind=='candyCluster' else 175)
                xx,yy=p['x']+math.cos(q)*distance,p['y']+math.sin(q)*distance
                if collider(xx,yy,30,r['walls']) or any(math.hypot(xx-z['x'],yy-z['y'])<64 for z in zones):continue
                zone('bossZone',xx,yy,25,3+.048*len(zones),16,candy=True,originX=x,originY=y)
                if len(zones)>=count:break
            if len(zones)<4:return False
        elif kind=='bossZone':
            # Random fixed circles in the target's reachable neighborhood,
            # never on blocked terrain or overlapping one another. A cramped
            # arena can skip this attack instead of inventing impossible exits.
            collider=arena_block(r)
            target_count=min(c['zoneMax'],c['zoneMin']+max(0,len(self.members(r))-1)//2)
            for _ in range(240):
                q=self.rng.random()*math.tau
                distance=math.sqrt(self.rng.random())*340
                xx,yy=p['x']+math.cos(q)*distance,p['y']+math.sin(q)*distance
                if collider(xx,yy,c['zoneRadius']+10,r['walls']):continue
                if any(math.hypot(xx-z['x'],yy-z['y'])<c['zoneSpacing'] for z in zones):continue
                zone(kind,xx,yy,c['zoneRadius'],c['zoneDelay'],16)
                if len(zones)>=target_count:break
            if len(zones)<c['zoneMin']:return False
        else:return False
        peers=[q for q in self.members(r) if q['hp']>0 and self.now()-q['seen']<8]
        if p not in peers:peers.append(p)
        if not zones or not all(extended_escape_exists(zones,q,arena_block(r),r['walls']) for q in peers):
            return False
        r['warnings'].extend(zones)
        return True

    def elemental_warnings(self,r,m,p,now):
        mx,my=m['x'],m['y']
        px,py=p['x'],p['y']
        a=math.atan2(py-my,px-mx)
        cycle=m['cycle']%3
        m['cycle']+=1
        def zone(kind,x,y,radius,delay,damage,**shape):
            r['warnings'].append(dict(x=x,y=y,r=radius,at=now+boss_windup(delay,r),start=now,kind=kind,damage=scaled_boss_damage(r,damage),**shape))
        def beam(kind,q,radius,delay,damage):
            zone(kind,mx,my,radius,delay,damage,a=q,**self.boss_band(r,mx,my,q))
        if m['variant']=='iceking':
            if cycle==1:
                for offset in (-.27,0.,.27):
                    beam('iceShard',a+offset,14,1.50,14)
            elif r.get('extended_boss_ui'):
                self.extended_attack(r,m,p,now,'iceFreeze' if cycle==0 else 'iceCone')
            else:
                zone('iceFreeze',mx,my,110 if cycle==0 else 124,1.65 if cycle==0 else 1.82,12,slow=2.3)
        elif cycle==0:
            beam('stormBolt',a,16,1.35,16)
        elif cycle==1:
            for i,offset in enumerate((-.30,.30)):
                beam('stormBolt',a+offset,13,1.48+i*.08,14)
        else:
            for i,(x,y) in enumerate(((px,py),(px-math.sin(a)*71,py+math.cos(a)*71),
                                      (px+math.sin(a)*71,py-math.cos(a)*71))):
                if not blocked(x,y,8,r['walls']) and line_of_sight(mx,my,x,y,r['walls']):
                    zone('stormBurst',x,y,27,1.55+i*.13,16)
        due=[z['at'] for z in r['warnings'] if z['kind'] in ELEMENTAL_BOSS_WARNINGS]
        m['next']=(max(due)+balance_tier(r)['recovery']) if due else now+.8

    def dragon_warnings(self,r,m,p,now):
        mx,my=m['x'],m['y']
        px,py=p['x'],p['y']
        walls=r['walls']
        a=math.atan2(py-my,px-mx)
        cycle=m['cycle']%3
        m['cycle']+=1
        def warning(kind,x,y,radius,delay,damage,**shape):
            r['warnings'].append(dict(x=x,y=y,r=radius,at=now+boss_windup(delay,r),start=now,kind=kind,damage=scaled_boss_damage(r,damage),**shape))
        if cycle==0:
            warning('dragonBreath',mx,my,25,1.65,18,a=a,**self.boss_band(r,mx,my,a))
        elif cycle==1:
            warning('dragonWind',mx,my,110,1.45,15,inner=55)
        else:
            # Look for several readable, nonoverlapping impacts in the open
            # around the target; don't paint isolated spots through buildings.
            spots=[]
            candidates=[(px,py)]
            for dist in (68,94,116):
                for i in range(8):
                    q=a+math.pi*i/4
                    candidates.append((px+math.cos(q)*dist,py+math.sin(q)*dist))
            for x,y in candidates:
                if (blocked(x,y,8,walls) or not line_of_sight(px,py,x,y,walls)
                        or any(math.hypot(x-xx,y-yy)<65 for xx,yy in spots)):
                    continue
                exits=0
                for i in range(8):
                    q=math.pi*i/4
                    xx,yy=x+math.cos(q)*35,y+math.sin(q)*35
                    if not blocked(xx,yy,9,walls) and line_of_sight(x,y,xx,yy,walls,6):
                        exits+=1
                if exits<3:
                    continue
                spots.append((x,y))
                warning('dragonMeteor',x,y,27,1.55+(len(spots)-1)*.11,16)
                if len(spots)==4:
                    break
        due=[z['at'] for z in r['warnings'] if z['kind'] in DRAGON_WARNINGS]
        m['next']=(max(due)+balance_tier(r)['recovery']) if due else now+.8

    def teacher_warnings(self,r,m,p,now):
        a=math.atan2(p['y']-m['y'],p['x']-m['x'])
        side_x,side_y=-math.sin(a),math.cos(a)
        cycle=m['cycle']%3
        m['cycle']+=1
        if cycle==0:
            specs=((-1,0,1.62),(1,0,1.62))
        elif cycle==1:
            specs=((-1,-.18,1.48),(1,.18,1.56))
        else:
            specs=((-1,-.28,1.62),(1,0,1.73),(-1,.28,1.84))
        blocked=arena_block(r)
        for eye,off,delay in specs:
            x,y=m['x']+eye*side_x*7,m['y']+eye*side_y*7
            if blocked(x,y,4,r['walls']):
                x,y=m['x'],m['y']
            q=a+off
            r['warnings'].append(dict(kind='teacherBeam',x=x,y=y,a=q,r=9,damage=scaled_boss_damage(r,17),
                                      start=now,at=now+boss_windup(delay,r),eye=eye,**self.boss_band(r,x,y,q)))
        m['next']=max(z['at'] for z in r['warnings'] if z['kind']=='teacherBeam')+balance_tier(r)['recovery']

    def add_warnings(self,r,m,p,now):
        # Keep each boss's original attack order; append three shared variants.
        # The long wind-up blocks all other attacks using the existing warning gate.
        base=3 if m.get('variant') in ELEMENTAL_ATTACK_RANGES else 4
        slot=m['cycle']%(base+(len(BOSS_EXTRA_KINDS) if r.get('extended_boss_ui') else 0))
        if slot>=base:
            m['cycle']+=1
            self.extended_attack(r,m,p,now,BOSS_EXTRA_KINDS[slot-base])
            due=[z['at'] for z in r['warnings'] if z['kind'] in BOSS_EXTRA_KINDS]
            m['next']=max(due)+balance_tier(r)['recovery'] if due else now+.8
            return
        if m.get('variant')=='candy':
            m['cycle']+=1
            self.extended_attack(r,m,p,now,('candyScatter','candyRing','candyCluster')[slot])
            due=[z['at'] for z in r['warnings'] if z.get('candy')]
            m['next']=max(due)+balance_tier(r)['recovery'] if due else now+.8
            return
        if m.get('variant')=='teacher':
            self.teacher_warnings(r,m,p,now)
            return
        if m.get('variant')=='dragon':
            self.dragon_warnings(r,m,p,now)
            return
        if m.get('variant') in ('iceking','mirror'):
            self.elemental_warnings(r,m,p,now)
            return
        a=math.atan2(p['y']-m['y'],p['x']-m['x'])
        th='bat' if m['theme']=='vampire' else m['theme']
        cycle=m['cycle']%(4+(len(BOSS_EXTRA_KINDS) if r.get('extended_boss_ui') else 0))
        m['cycle']+=1
        def circle(x,y,rad,delay,kind):
            r['warnings'].append(dict(x=x,y=y,r=rad,at=now+boss_windup(delay,r),start=now,kind=kind,damage=scaled_boss_damage(r,16)))
        if cycle==0:
            patterns={'spider':(-.30,0,.30),'bat':(-.38,.38),'snake':(0,.31),'bone':(0,math.pi/2,math.pi,-math.pi/2),'mirror':(-.46,0,.46),'alien':(-.36,0,.36)}
            for offset in patterns[th]:
                q=a+offset
                r['warnings'].append(dict(x=m['x'],y=m['y'],r=18,at=now+boss_windup(1.43,r),start=now,kind='strip',a=q,
                                          damage=scaled_boss_damage(r,16),**self.boss_band(r,m['x'],m['y'],q)))
        elif cycle==1:
            circle(p['x'],p['y'],48,1.55,'web' if th=='spider' else th)
        elif cycle==2:
            circle(m['x']+math.cos(a)*34,m['y']+math.sin(a)*34,40,1.12,'paw')
        else:
            circle(p['x'],p['y'],40,1.7,'web' if th=='spider' else th)
            n=min(7,3+DREAM_TIERS[r['dream']['id']])
            for j in range(n):
                q=a+2*math.pi*j/n
                x,y=m['x']+math.cos(q)*96,m['y']+math.sin(q)*96
                if not blocked(x,y,4) and line_of_sight(m['x'],m['y'],x,y):
                    circle(x,y,27,1.63+(j%3)*.08,'web' if th=='spider' else th)
        m['next']=max(z['at'] for z in r['warnings'] if z['kind'] not in AMBIENT_WARNINGS)+balance_tier(r)['recovery']

    def telegraph_ambient(self,r,live,now):
        kind=AMBIENT_WARNINGS[r['hazard_index']%2]
        radius=41 if kind=='meteor' else 38
        walls=r['walls']
        # One warning at once, in an open patch where a player can steer out
        # of the ring. Skip it while everyone is inside narrow rooms.
        targets=live[:]
        self.rng.shuffle(targets)
        for p in targets[:MAX_SCALING_PLAYERS]:
            offset=self.rng.random()*2*math.pi
            options=[(p['x'],p['y'])]
            for i in range(8):
                a=offset+i*math.pi/4
                options.append((p['x']+math.cos(a)*21,p['y']+math.sin(a)*21))
            for x,y in options:
                if blocked(x,y,10,walls) or not line_of_sight(p['x'],p['y'],x,y,walls):
                    continue
                for i in range(12):
                    a=i*math.pi/6
                    xx,yy=x+math.cos(a)*(radius+9),y+math.sin(a)*(radius+9)
                    if blocked(xx,yy,9,walls) or not line_of_sight(x,y,xx,yy,walls,6):
                        break
                else:
                    # Every sector can exit the telegraph without crossing a
                    # static obstacle or temporary wall.
                    r['warnings'].append(dict(x=x,y=y,r=radius,at=now+1.6,start=now,kind=kind,damage=18 if kind=='meteor' else 0))
                    r['hazard_index']+=1
                    r['hazard_at']=now+self.rng.uniform(8.5,11.5)
                    return
        r['hazard_at']=now+2.6

    def ambient_fields(self,r,live,now):
        r['hazards']=[h for h in r['hazards'] if h['end']>now]
        for h in r['hazards']:
            for p in live:
                if (p['hp']>0 and h['ready'].get(p['id'],0)<=now and p['inv']<=now and p['shield']<=now
                        and distance(p,h)<=h['r'] and line_of_sight(h['x'],h['y'],p['x'],p['y'],r['walls'])):
                    p.update(hp=self.hurt_player_visual(r,p,6,now),inv=now+.40)
                    h['ready'][p['id']]=now+1.

    def combat(self,r,now,dt):
        peers=self.members(r)
        if not peers:
            self.rooms.pop(r['id'],None)
            return
        if r['paused_at'] is not None:
            return
        real_now=now
        live=[p for p in peers if p['hp']>0 and real_now-p['seen']<8]
        if not live and not r['completed'] and any(self.resumable_battle(p,real_now) for p in peers):
            if r.get('offline_at') is None:
                r['offline_at']=real_now
            return
        self.wake_battle(r,real_now)
        dt=self.room_delta(r,real_now,dt)
        now=self.room_now(r,real_now)
        if r['completed']:
            self.inventory.prune(now,r)
            r['fx']=[f for f in r['fx'] if f['at']+.85>now-r['start']]
            return
        blocked,line_of_sight=arena_block(r),arena_sight(r)
        if not live:
            if all(p['hp']<=0 for p in peers):
                self.finish(r,'lose')
            return
        r['walls']=[w for w in r['walls'] if w['end']>now]
        r['orbs']=[o for o in r['orbs'] if o['end']>now]
        for o in r['orbs'][:]:
            collector=min((p for p in live if p['progression'] and distance(p,o)<20 and line_of_sight(p['x'],p['y'],o['x'],o['y'])),key=lambda p:distance(p,o),default=None)
            if collector and self.share_orb_xp(peers):
                r['orbs'].remove(o)
        elapsed=now-r['start']
        wave=min(5,1+int(elapsed/(DURATION/5)))
        party_size=min(MAX_SCALING_PLAYERS,len(peers))
        if elapsed>=DURATION and not r['boss']:
            m=self.make_mob(r,self.rng.choice(live),True,wave,now)
            # Lock party multiplier once; deaths/disconnects don't resize the boss.
            m['hp']=m['max']=boss_health(r,party_size)
            r.pop('spawn_warnings',None)
            r.update(boss=True,mobs=[m],shots=[])
        elif not r['boss']:
            self.track_spawn_distance(r,live,now)
            if 'spawn_warnings' not in r and now>=r['spawn']-SPAWN_WARNING_TIME:
                if elapsed+SPAWN_WARNING_TIME<DURATION:
                    self.prepare_spawn_wave(r,live,party_size,wave,now)
            if 'spawn_warnings' in r and now>=r['spawn']:
                self.release_spawn_wave(r,live,wave,now)
        if now>=r['med']:
            p=self.rng.choice(live)
            x,y=free_near(p['x'],p['y'],self.rng,48,115,collider=blocked,
                          visible=line_of_sight if r.get('arena') else None)
            r['drops'].append(dict(x=x,y=y,end=now+20))
            r['med']=now+balance_tier(r).get('medInterval',16)
        r['fx']=[f for f in r['fx'] if f['at']+.85>elapsed]
        r['drops']=[d for d in r['drops'] if d['end']>now]
        for d in r['drops'][:]:
            p=next((p for p in live if p['hp']<100 and distance(p,d)<22),None)
            if p:
                p['hp']=min(100,p['hp']+balance_tier(r).get('medHeal',22));r['drops'].remove(d)
        for z in r['warnings'][:]:
            if now<z['at']:
                continue
            if z['kind']=='puddle':
                r['hazards'].append(dict(id=self.next_id(),x=z['x'],y=z['y'],r=z['r'],kind='puddle',
                                         start=z['at'],end=z['at']+4.,ready={}))
                r['warnings'].remove(z)
                continue
            strip=z['kind'] in BOSS_STRIPS
            if strip:
                u,v=math.cos(z['a']),math.sin(z['a'])
                reach=z.get('maxSize',z['size'])
                if r['walls']:
                    reach=min(reach,self.boss_line(r,z['x'],z['y'],z['a']))
            for p in live:
                x,y=p['x']-z['x'],p['y']-z['y']
                if z['kind'] in BOSS_EXTENDED:
                    shape={**z,'size':reach} if strip else z
                    hit=extended_shape_hits(shape,p['x'],p['y'])
                elif strip:
                    off=x*u+y*v
                    hit=0<=off<=reach and abs(-x*v+y*u)<=z['r']
                elif z['kind']=='dragonWind':
                    hit=z['inner']<=math.hypot(x,y)<=z['r']
                else:
                    hit=math.hypot(x,y)<=z['r']
                walls=(sustained.projectile_walls(r) if z['kind'] in BOSS_EXTENDED else
                    r['walls'] if z['kind'] in ('meteor','teacherBeam') or z['kind'] in ELEMENTAL_BOSS_WARNINGS else ())
                if hit and p['inv']<=now and p['shield']<=now:
                    if strip or z['kind'] in BOSS_CONES:
                        # Recheck lateral cover and stone walls placed after
                        # the warning; neither can be hit through.
                        if math.hypot(x,y)>self.boss_line(r,z['x'],z['y'],math.atan2(y,x))+1e-8:
                            continue
                    elif not line_of_sight(z['x'],z['y'],p['x'],p['y'],walls):
                        continue
                    p.update(hp=self.hurt_player_visual(r,p,z['damage'],now,'ice' if z['kind'].startswith('ice') else 'fire' if z['kind'].startswith('dragon') else None),inv=now+.72)
                    if z.get('slow'):
                        p['slow_until']=max(p.get('slow_until',0),now+z['slow'])
            r['warnings'].remove(z)
        self.ambient_fields(r,live,now)
        self.tick_thorn_walls(r,live,now)
        if r['completed'] or r['id'] not in self.rooms:
            return
        sustained.update(self,r,live,now,blocked,line_of_sight)
        skillv3.tick(self,r,live,now,dt)
        if r['completed'] or r['id'] not in self.rooms:return
        self.snowstorm_tick(r,live,now,line_of_sight)
        if r['completed'] or r['id'] not in self.rooms:
            return
        melee(self,r,live,now,line_of_sight)
        if r['completed'] or r['id'] not in self.rooms:
            return
        self.ranged_shots(r,live,now,dt,blocked)
        live=[p for p in live if p['hp']>0]
        if not live:
            return
        patrol_flow_budget=[2]
        for m in r['mobs']:
            if now==m.get('spawned_at') or now<max(m.get('emerge_until',0),m.get('frozen_until',0)):
                continue
            p=self.pursuit_target(m,live)
            d=distance(p,m)
            seeing=line_of_sight(m['x'],m['y'],p['x'],p['y'],r['walls'])
            if m['boss']:
                if any(z['kind'] not in AMBIENT_WARNINGS for z in r['warnings']):
                    continue
                variant=m.get('variant')
                custom=ELEMENTAL_ATTACK_RANGES.get(variant)
                base=3 if custom else 4
                extended=r.get('extended_boss_ui')
                cycle=m['cycle']%(base+(len(BOSS_EXTRA_KINDS) if extended else 0))
                if cycle>=base:
                    extra=BOSS_EXTRA_KINDS[cycle-base]
                    line_attack=extra=='bossCone'
                    attack_range=EXTENDED_BOSS['coneRange'] if line_attack else 360
                else:
                    line_attack=cycle in ELEMENTAL_LINE_CYCLES[variant] if custom else cycle==0
                    attack_range=custom[cycle] if custom else (BOSS_LINE_ENGAGE if line_attack else 66 if cycle==2 else 216)
                    if variant=='iceking' and not extended:
                        line_attack=cycle==1
                        attack_range=(113,400,124)[cycle]
                if not r['warnings'] and now>=m['next'] and d<=attack_range:
                    clear=(d<=self.boss_line(r,m['x'],m['y'],math.atan2(p['y']-m['y'],p['x']-m['x']))+1e-8
                           if line_attack else seeing)
                    if clear:
                        self.add_warnings(r,m,p,now)
                        continue
            goal,patrol=(p,False) if m['boss'] else self.pursuit(r,m,p,d,seeing,now,blocked,line_of_sight)
            decoy=next((z for z in r.get('v3_decoys',[]) if not m['boss'] and distance(z,m)<z.get('radius',168) and line_of_sight(m['x'],m['y'],z['x'],z['y'],r['walls'])),None)
            if decoy:goal,patrol=decoy,True
            if m.get('ranged') and (m.get('ranged_fire',(0,0,0))[2]>now or not patrol or m.get('ranged_aim')) and self.ranged_turn(r,m,p,d,seeing,now,wave):
                continue
            if m.get('elite') and r.get('approved_art_ui') and (not patrol or m.get('elite_aim')) and self.elite_turn(r,m,p,d,seeing,live,now,wave):
                continue
            speed=m['s']*dt*min((.65 if m['boss'] else .5) if m['slow']>now else 1,1-m.get('v3_slow',0) if m.get('v3_slow_until',0)>now else 1)*(.58 if patrol and not decoy else 1)
            if m.get('v3_root_until',0)>now:speed=0
            if m['theme']=='book':
                speed*=.31+1.17*max(0,math.sin(elapsed*9.5+m['phase']))
            if distance(goal,m)>(33 if m['boss'] else 11):
                school=r.get('arena')
                tx,ty=school.waypoint(m,goal,r['walls'],patrol_flow_budget if patrol else None) if school else route_waypoint(m,goal,r['walls'])
                dx,dy=direction(tx-m['x'],ty-m['y'])
                ox,oy=m['x'],m['y']
                move(m,dx*speed,dy*speed,mob_body_radius(m),r['walls'],blocked)
                if math.hypot(ox-m['x'],oy-m['y'])<speed*.2:
                    sign=-1 if m['id']%2 else 1
                    move(m,-dy*speed*sign,dx*speed*sign,mob_body_radius(m),r['walls'],blocked)
            if not m['boss'] and not (m.get('elite') and r.get('approved_art_ui')) and not patrol and d<22+mob_hit_pad(m) and seeing and p['inv']<=now and p['shield']<=now:
                m['swing']=(p['x'],p['y'],now+MOB_ANIMATION_SWING)
                p.update(hp=self.hurt_player_visual(r,p,6+wave+balance_tier(r)['damage']+(2 if m.get('elite') else 0),now),inv=now+.84)
        # The boss gets first choice of each telegraph window. Do not schedule
        # a weather warning over a boss warning or another weather warning.
        if (r['dream']['theme']=='bone' and r['hazard_ui'] and wave>=4 and now>=r['hazard_at']
                and not r['hazards'] and not r['warnings']):
            remaining=[p for p in live if p['hp']>0]
            if remaining:
                self.telegraph_ambient(r,remaining,now)

    def cast(self,p,r,data,now):
        k=data.get('spell')
        if not isinstance(k,str) or k not in p['deck'] or p['cd'].get(k,0)>now:
            return
        if p.get('tree_v3'):
            if k in ('dark:black','dark:sticky','dark:stinkbomb') and (data.get('darkSkillsRevision')!=1 or not p.get('dark_skills_revision')):
                p['message']='dark_skills_update_required';return
            skillv3.cast(self,r,p,k,data,now);return
        trained=p['ranks'].get(k,{})
        bonus=1+.22*max(0,trained.get('power',1)-1)
        haste=1-.10*trained.get('haste',0)
        spec=BOOK.get(k,{}) if p['progression'] else {}
        if spec.get('mode'):
            self.cast_book(p,r,k,spec,data,now,bonus,haste)
            return
        mode=SPELLS[k][3]
        bounds=arena_bounds(r)
        line_of_sight=arena_sight(r)
        x,y=number(data,'x',bounds['l']-800,bounds['r']+800,p['x']),number(data,'y',bounds['u']-800,bounds['d']+800,p['y'])
        bolt_cover=sustained.projectile_walls(r)
        d=math.hypot(x-p['x'],y-p['y'])
        if mode=='ground' and (d>162 or not line_of_sight(p['x'],p['y'],x,y)) or mode=='line' and d<8:
            return
        targets=[]
        dmg=1
        if mode=='line':
            dx,dy=direction(x-p['x'],y-p['y'])
            for m in r['mobs']:
                xx,yy=m['x']-p['x'],m['y']-p['y']
                if -mob_hit_pad(m)<=xx*dx+yy*dy<=(94 if k=='dash' else 250)+mob_hit_pad(m) and abs(yy*dx-xx*dy)<(34 if m['boss'] else 21)+mob_hit_pad(m) and line_of_sight(p['x'],p['y'],m['x'],m['y'],bolt_cover):
                    targets.append(m)
            dmg=2 if k in ('dash','shards','voltline','fire') else 1
        elif mode=='ground':
            targets=[m for m in r['mobs'] if math.hypot(x-m['x'],y-m['y'])<60+mob_hit_pad(m) and line_of_sight(x,y,m['x'],m['y'])]
            dmg=2 if k=='ember' else 0 if k=='earth' else 1
        elif mode=='target':
            choices=[m for m in r['mobs'] if distance(p,m)<=180+mob_hit_pad(m) and line_of_sight(p['x'],p['y'],m['x'],m['y'],bolt_cover)]
            if not choices:
                return
            target_id=data.get('target')
            target=min(choices,key=lambda m:(m['id']!=target_id,distance(p,m)))
            x,y=target['x'],target['y']
            targets=[target]
            if k=='chain':
                targets+=sorted((m for m in choices if m is not target and distance(m,target)<76+mob_hit_pad(m) and line_of_sight(target['x'],target['y'],m['x'],m['y'],bolt_cover)),key=lambda m:distance(m,target))[:3]
            dmg=4.5 if k=='spark' else 3
        elif k in ('shield','veil'):
            p['shield']=now+3.5*bonus
        elif k=='heal':
            p['hp']=min(100,p['hp']+24*bonus)
        else:
            targets=[m for m in r['mobs'] if distance(p,m)<95+mob_hit_pad(m) and line_of_sight(p['x'],p['y'],m['x'],m['y'])]
            dmg=2
        if len(r['fx'])<80:
            r['fx'].append(dict(id=self.next_id(),spell=k,x=x,y=y,ox=p['x'],oy=p['y'],at=now-r['start']))
        if k=='dash':
            dx,dy=direction(x-p['x'],y-p['y'])
            move(p,dx*92,dy*92,collider=arena_block(r))
            p['inv']=now+.32
        tuning=BOOK.get(k,{})
        p['cd'][k]=now+tuning.get('cd',SPELLS[k][2])*haste
        dmg=tuning.get('damage',dmg)
        jump_dmg=tuning.get('jumpDamage',1.)
        slow={'ice':2.6,'earth':2.6,'frostline':3.2,'shards':2.4}.get(k,0)
        self.damage_mobs(p,r,targets,lambda i:(jump_dmg if i and k=='chain' else dmg)*bonus,slow*bonus,now)

    @staticmethod
    def freeze_mob(m,duration,now):
        if not duration or now<m.get('freeze_ready',0):
            return False
        length=min(.65 if m['boss'] else 2.,duration)
        m['frozen_until']=now+length
        m['freeze_ready']=m['frozen_until']+(4.5 if m['boss'] else .85)
        return True

    @staticmethod
    def push_mob(r,m,dx,dy,length):
        if m['boss'] or not length:
            return
        collider=arena_block(r)
        steps=math.ceil(length/4)
        for _ in range(steps):
            x,y=m['x']+dx*length/steps,m['y']+dy*length/steps
            if collider(x,y,mob_body_radius(m),r['walls']):
                break
            m.update(x=x,y=y)

    def hurt_player_visual(self,r,p,amount,now,element=None):
        # Render-only event when an activated elemental resistance is actually used.
        # HP, absorption, and existing invincibility are still handled by hurt_player.
        previously=p['hp']
        active=p.get('v3_active_resist',(0,0))
        other=max(p.get('v3_team_resist',0),active[0] if active[1]>p.get('v3_now',0) else 0)
        resist=p.get('v3_resist_map',{}).get(element,0)
        result=hurt_player(p,amount,element)
        k={'fire':'fire:ash','ice':'ice:shell'}.get(element)
        if previously>0 and amount>0 and k and skillv3.passive_rank(p,k)>0 and resist>other:
            from inventory import armor_points
            cap=skillv3.PASSIVE_BALANCE['maxCombinedReduction'] if skillv3.PASSIVE_REBALANCE else 100
            armor=armor_points(p) if skillv3.PASSIVE_REBALANCE else 0
            if min(cap,resist+armor)>min(cap,other+armor):
                skillv3._visual_once(r,p,k,now,.36)
        return result

    def damage_mobs(self,p,r,targets,amount,slow,now,*,life_fraction=0,life_cap=0,freeze=0,push=None,autonomous=False):
        if r['completed'] or r['id'] not in self.rooms:
            return 0
        power=1+ally_damage_boost(p,r,self.members(r),arena_sight(r),self.now()) if r.get('gear_v2_ui') else 1
        budget=life_cap
        recovered=0
        v3_context=skillv3.damage_context(self,r,p) if p.get('tree_v3') or any(q.get('tree_v3') for q in self.members(r)) else None
        for i,m in enumerate(targets):
            if now<m.get('emerge_until',0):
                continue
            if slow:
                m['slow']=max(m['slow'],now+slow)
            combined=skillv3.PASSIVE_REBALANCE and v3_context is not None
            mul,extra=skillv3.damage_multiplier(self,r,p,m,now,v3_context,(power-1)*100 if combined else 0) if v3_context is not None else (1,0)
            damage=max(0,(amount(i)*mul+extra)*(1 if combined else power))
            if autonomous:damage=skillv3.limit_autonomous(p,m,damage,now)
            removed=min(max(0,m['hp']),damage)
            low_before=bool(v3_context is not None and m['hp']<m['max']/3)
            m['hp']-=damage
            hp_before=p['hp']
            skillv3.damage_passives(p,removed,now)
            if removed and low_before and v3_context and v3_context[0]>0 and skillv3.passive_rank(p,'dark:pulse'):
                skillv3._visual_once(r,p,'dark:pulse',now,.36)
            if p['hp']>hp_before and skillv3.passive_rank(p,'dark:hunger'):
                skillv3._visual_once(r,p,'dark:hunger',now,.36)
            if m['hp']>0:
                if push:
                    self.push_mob(r,m,*push)
                self.freeze_mob(m,freeze,now)
            if life_fraction and removed and budget>0:
                stolen=min(removed*life_fraction,budget,max(0,100-p['hp']))
                p['hp']+=stolen
                budget-=stolen
                recovered+=stolen
            if m['hp']<=0:
                r['kills']+=1;p['kills']+=1
                if m['boss']:
                    self.defeat_boss(r,m,now)
                    return recovered
                if len(r['orbs'])<100 and any(q['progression'] for q in self.members(r)):
                    r['orbs'].append(dict(id=self.next_id(),x=m['x'],y=m['y'],end=now+35))
        r['mobs']=[m for m in r['mobs'] if m['hp']>0]
        return recovered

    def tick_thorn_walls(self,r,live,now):
        owners={p['id']:p for p in live if p['hp']>0}
        for wall in r['walls']:
            if wall.get('kind')!='thornWall' or not (p:=owners.get(wall.get('owner'))):
                continue
            ready=wall['ready']
            hits=[m for m in r['mobs'] if m['hp']>0 and now>=m.get('emerge_until',0)
                  and now>=ready.get(m['id'],0.) and hit_rect(m['x'],m['y'],10+mob_hit_pad(m),wall['rect'])]
            if hits:
                for m in hits:
                    ready[m['id']]=now+1.
                if 'v3_cap' in wall:
                    hits=[m for m in hits if wall['v3_hits'].get(m['id'],0)<wall['v3_cap']]
                    for m in hits:wall['v3_hits'][m['id']]=wall['v3_hits'].get(m['id'],0)+wall['contact_damage']
                self.damage_mobs(p,r,hits,lambda _:wall['contact_damage'],0,now)
                if r['completed'] or r['id'] not in self.rooms:
                    return

    def put_wall(self,r,p,x,y,spec,now,bonus,kind="stoneWall"):
        if math.hypot(x-p["x"],y-p["y"])<22 or not arena_sight(r)(p["x"],p["y"],x,y,r["walls"]):
            return False
        l=spec.get('length',96)
        t=spec.get('thickness',spec.get('width',14))
        # Perpendicular to the cast direction. A caster can still pass through
        # the magic; the wall routes enemies and deals no damage.
        w,h=(t,l) if abs(x-p['x'])>abs(y-p['y']) else (l,t)
        rect=(x-w/2,y-h/2,w,h)
        school=r.get('arena')
        blocked=arena_block(r)
        if len(r['walls'])>=14 or any(overlap(rect,raw,2) for raw in (school.solid if school else WORLD['solid'])) or any(overlap(rect,o['rect'],10) for o in r['walls']):
            return False
        if any(blocked(xx,yy,4) for xx in (rect[0],rect[0]+w) for yy in (rect[1],rect[1]+h)):
            return False
        if any(hit_rect(m['x'],m['y'],9+mob_hit_pad(m),rect) for m in r['mobs']):
            return False
        if any(hit_rect(z['x'],z['y'],13+spawn_body_pad(r),rect) for z in r.get('spawn_warnings',[])):
            return False
        wall=dict(id=self.next_id(),x=x,y=y,rect=rect,end=now+spec.get('duration',5)*bonus,kind=kind)
        if kind=='thornWall':
            wall.update(owner=p['id'],contact_damage=spec['damage']*bonus,ready={})
        r['walls'].append(wall)
        return True

    def cast_frost_armor(self,p,r,k,spec,now,haste):
        if p['hp']<=0 or p['room']!=r['id'] or r['completed'] or r['paused_at'] is not None:
            return False
        real_now=self.now()
        sight=arena_sight(r)
        origin=(p['x'],p['y'])
        radius=spec['radius']+8*max(0,p['ranks'].get(k,{}).get('power',1)-1)
        protected=[]
        for q in self.members(r):
            if q['hp']<=0 or q.get('frost_armor_ready',0)>now or real_now-q['seen']>=8:
                continue
            if q is not p and (distance(p,q)>radius or not sight(*origin,q['x'],q['y'],r['walls'])):
                continue
            until=now+spec['duration']
            q['shield']=max(q['shield'],until)
            q['frost_armor_until']=until
            q['frost_armor_ready']=now+spec['reapply']
            protected.append(q['id'])
        if not protected:
            return False
        p['cd'][k]=now+spec['cd']*haste
        if len(r['fx'])<80:
            r['fx'].append(dict(id=self.next_id(),spell=k,x=origin[0],y=origin[1],ox=origin[0],oy=origin[1],
                                radius=radius,at=now-r['start'],caster=p['id'],targets=protected))
        return True

    def snowstorm_effect(self,r,z,p,now,targets=(),pulse=False):
        if len(r['fx'])<80:
            r['fx'].append(dict(id=self.next_id(),spell='glacier',pulse=pulse,caster=p['id'],zoneId=z['id'],
                at=now-r['start'],ox=p['x'],oy=p['y'],x=z['x'],y=z['y'],radius=z['radius'],
                targets=[m['id'] for m in targets],healedIds=[]))

    def snowstorm_cast(self,r,p,x,y,spec,now,bonus,haste,blocked,sight):
        walls=sustained.projectile_walls(r)
        if math.hypot(x-p['x'],y-p['y'])>spec['range'] or blocked(x,y,5,walls) or not sight(p['x'],p['y'],x,y,walls):
            return False
        active=r.setdefault('snowstorms',[])
        if any(z['owner']==p['id'] and now<z['end'] for z in active):
            return False
        z=dict(id=self.next_id(),kind='glacier',owner=p['id'],x=x,y=y,start=now,end=now+spec['duration'],
               radius=spec['radius'],damage=spec['damage']*bonus,chill=spec['slow']*bonus,
               freeze=spec['freeze'],next=now+.45,interval=spec['pulseInterval'],seen=set())
        active.append(z)
        p['cd']['glacier']=now+spec['cd']*haste
        self.snowstorm_effect(r,z,p,now)
        return True

    def snowstorm_tick(self,r,live,now,sight):
        if not r.get('snowstorms') or r['completed'] or r['id'] not in self.rooms:
            return
        owners={p['id']:p for p in live if p['hp']>0}
        r['snowstorms']=[z for z in r['snowstorms'] if z['end']>now and z['owner'] in owners]
        walls=sustained.projectile_walls(r)
        for z in r['snowstorms']:
            if now<z['next'] or r['completed']:
                continue
            z['next']=now+z['interval']
            x,y=z['x'],z['y']
            targets=[m for m in r['mobs'] if (m['hp']>0 and now>=m.get('emerge_until',0)
                       and math.hypot(m['x']-x,m['y']-y)<=z['radius']+mob_hit_pad(m) and sight(x,y,m['x'],m['y'],walls))]
            p=owners[z['owner']]
            if targets:
                self.snowstorm_effect(r,z,p,now,targets,True)
            for m in targets:
                if m['id'] not in z['seen']:
                    z['seen'].add(m['id'])
                    self.freeze_mob(m,z['freeze'],now)
            if targets:
                self.damage_mobs(p,r,targets,lambda _:z['damage'],z['chill'],now)

    def cast_book(self,p,r,k,spec,data,now,bonus,haste):
        if spec.get('mode')=='armorAura':
            self.cast_frost_armor(p,r,k,spec,now,haste)
            return
        mode=spec['mode']
        if mode=='reviveTarget':
            self.revive_ally(p,r,k,spec,data,now,bonus,haste)
            return
        ox,oy=p['x'],p['y']
        bounds=arena_bounds(r)
        blocked,line_of_sight=arena_block(r),arena_sight(r)
        x=number(data,'x',bounds['l']-800,bounds['r']+800,ox)
        y=number(data,'y',bounds['u']-800,bounds['d']+800,oy)
        if k=='glacier':
            self.snowstorm_cast(r,p,x,y,spec,now,bonus,haste,blocked,line_of_sight)
            return
        if spec.get('sustain') and sustained.activates(k):
            if sustained.activate(self,r,p,k,spec,x,y,now,bonus,blocked,line_of_sight):
                p['cd'][k]=now+spec['cd']*haste
            return
        d=math.hypot(x-ox,y-oy)
        L=spec.get('range',250 if mode=='line' else 180 if mode in ('target','healTarget') else 162)
        rad=spec.get('radius',60)
        width=spec.get('width',21)
        healing=spec.get('heal',0)*bonus
        life_fraction=spec.get('lifesteal',0)
        sight_walls=sustained.projectile_walls(r) if spec.get('freeze') or mode in ('line','target') or life_fraction or k in ('darkMercy','stormBurst') else ()
        if mode in ('point','healPoint','wall','blink') and (d>L or not line_of_sight(ox,oy,x,y)):
            return
        targets=[]
        healed=[]
        end_x,end_y=x,y
        push=None
        if mode=='line':
            if d<8:
                return
            dx,dy=direction(x-ox,y-oy)
            if spec.get('frost'):
                clear=0.
                for i in range(1,math.ceil(L/4)+1):
                    reach=min(L,i*4.)
                    if blocked(ox+dx*reach,oy+dy*reach,3,sight_walls):
                        break
                    clear=reach
                L=clear
            end_x,end_y=ox+dx*L,oy+dy*L
            if spec.get('push'):
                push=(dx,dy,spec['push'])
            for m in r['mobs']:
                xx,yy=m['x']-ox,m['y']-oy
                if -mob_hit_pad(m)<=xx*dx+yy*dy<=L+mob_hit_pad(m) and abs(yy*dx-xx*dy)<width+(9 if m['boss'] else 0)+mob_hit_pad(m) and line_of_sight(ox,oy,m['x'],m['y'],sight_walls):
                    targets.append(m)
        elif mode in ('point','selfArea'):
            if mode=='selfArea':
                x,y=ox,oy
            targets=[m for m in r['mobs'] if math.hypot(x-m['x'],y-m['y'])<rad+mob_hit_pad(m) and line_of_sight(x,y,m['x'],m['y'],sight_walls)]
        elif mode=='target':
            available=[m for m in r['mobs'] if m['hp']>0 and (not life_fraction or now>=m.get('emerge_until',0))
                       and distance(m,p)<=L+mob_hit_pad(m) and line_of_sight(ox,oy,m['x'],m['y'],sight_walls)]
            if not available:
                return
            wanted=data.get('target')
            if life_fraction and type(wanted) is int:
                m=next((m for m in available if m['id']==wanted),None)
                if not m:
                    return
            else:
                m=min(available,key=lambda m:(m['id']!=wanted,distance(m,p)))
            x,y=m['x'],m['y']
            targets=[m]
            if healing:
                healed=[p]
        elif mode=='healSelf':
            if not 0<p['hp']<100:
                return
            x,y=ox,oy
            healed=[p]
        elif mode=='healTarget':
            available=[q for q in self.members(r) if q['hp']>0 and distance(q,p)<=L and line_of_sight(ox,oy,q['x'],q['y'],sight_walls)]
            ally=data.get('ally')
            q=next((q for q in available if type(ally) is int and q['id']==ally),None)
            if not q:
                q=min((q for q in available if q is not p and q['hp']<100),key=lambda q:distance(q,p),default=p)
            x,y=q['x'],q['y']
            healed=[q]
        elif mode in ('healPoint','healAura'):
            if mode=='healAura':
                x,y=ox,oy
            healed=[q for q in self.members(r) if q['hp']>0 and math.hypot(x-q['x'],y-q['y'])<=rad and line_of_sight(x,y,q['x'],q['y'])]
        elif mode=='wall':
            if not self.put_wall(r,p,x,y,spec,now,bonus,k):
                return
        elif mode=='blink':
            if d<8 or blocked(x,y,10):
                return
            # Don't jump through buildings or locked doors. Sample the
            # entire path at player radius before applying the endpoint.
            if not line_of_sight(ox,oy,x,y,radius=10):
                return
            p.update(x=x,y=y,vx=0,vy=0,inv=max(p['inv'],now+.25))
        else:
            return
        if mode!='line':
            end_x,end_y=x,y
        healed_ids=[]
        for q in healed:
            if q['hp']<=0:  # Ordinary healing may not revive a downed hero.
                continue
            before=q['hp']
            q['hp']=min(100,before+healing)
            if q['hp']>before:
                healed_ids.append(q['id'])
        effect=None
        if len(r['fx'])<80:
            effect=dict(id=self.next_id(),spell=k,x=x,y=y,ox=ox,oy=oy,at=now-r['start'],radius=rad,range=L,width=width,
                        targets=[q['id'] for q in healed]+[m['id'] for m in targets],endX=end_x,endY=end_y,caster=p['id'],healedIds=healed_ids)
            r['fx'].append(effect)
        p['cd'][k]=now+spec['cd']*haste
        if targets:
            recovered=self.damage_mobs(p,r,targets,lambda i:spec.get('damage',0)*bonus,spec.get('slow',0)*bonus,now,
                                       life_fraction=life_fraction,life_cap=spec.get('lifestealCap',0)*bonus,freeze=spec.get('freeze',0),push=push)
            if effect is not None and recovered>0:
                effect['lifesteal']=recovered
                if p['id'] not in healed_ids:
                    healed_ids.append(p['id'])

    def revive_ally(self,p,r,k,spec,data,now,bonus,haste):
        if p['hp']<=0 or p['room']!=r['id'] or r['completed'] or r['paused_at'] is not None or p['level']<spec['minLevel']:
            return
        ally=data.get('ally')
        real_now=self.now()
        q=next((q for q in self.members(r) if type(ally) is int and q['id']==ally and q is not p
                and q['hp']<=0 and real_now-q['seen']<8),None)
        if q is None or distance(p,q)>spec['range'] or not arena_sight(r)(p['x'],p['y'],q['x'],q['y'],r['walls']):
            p['message']='revive_invalid'
            return
        locks=r.setdefault('revive_lock',{})
        if locks.get(q['id'],0)>now:
            p['message']='revive_wait'
            return
        cost=spec.get('healthCost',0)
        if p['hp']<=cost:
            p['message']='revive_cost'
            return
        restored=min(spec['reviveMax'],round(spec['reviveHp']*(1+(bonus-1)*.32)))
        p['hp']-=cost
        p['cd'][k]=now+max(spec['minCooldown'],spec['cd']*haste)
        locks[q['id']]=now+38
        q.update(hp=restored,battle_downed=False,inv=now+2,shield=0,slow_until=0,mx=0,my=0,vx=0,vy=0,input_at=0.,message='revived')
        if len(r['fx'])<80:
            r['fx'].append(dict(id=self.next_id(),spell=k,x=q['x'],y=q['y'],ox=p['x'],oy=p['y'],at=now-r['start'],
                                caster=p['id'],targets=[q['id']],healedIds=[q['id']],revived=q['id'],reviveHp=restored))

class LiveClosed(Exception):
    def __init__(self,code):
        self.code=code

def write_ws(conn,opcode,payload=b''):
    size=len(payload)
    if size<126:
        header=bytes((0x80|opcode,size))
    elif size<65536:
        header=bytes((0x80|opcode,126))+struct.pack('!H',size)
    else:
        header=bytes((0x80|opcode,127))+struct.pack('!Q',size)
    conn.sendall(header+payload)

def take_ws(buf):
    if len(buf)<2:
        return None
    tag,size=buf[0],buf[1]&127
    final,op=bool(tag&128),tag&15
    if tag&0x70 or op not in (0,1,8,9,10) or not (buf[1]&128):
        raise LiveClosed(1002)
    pos=2
    if size==127:
        # Requests are tiny by design; no need to buffer an advertised body.
        raise LiveClosed(1009)
    if size==126:
        if len(buf)<4:
            return None
        size=struct.unpack_from('!H',buf,2)[0]
        pos=4
        if size<126:
            raise LiveClosed(1002)
    if size>WS_BODY_LIMIT:
        raise LiveClosed(1009)
    if op>=8 and (not final or size>125):
        raise LiveClosed(1002)
    end=pos+4+size
    if len(buf)<end:
        return None
    mask=buf[pos:pos+4]
    plain=bytes(b^mask[i%4] for i,b in enumerate(buf[pos+4:end]))
    del buf[:end]
    return final,op,plain

def play_live(conn,g,active):
    conn.settimeout(.8)
    conn.setsockopt(socket.IPPROTO_TCP,socket.TCP_NODELAY,1)
    buf=bytearray()
    fragments=None
    token=None
    now=time.monotonic()
    auth_by=now+WS_AUTH_DEADLINE
    window=now
    frames=0
    send_at=now
    try:
        while True:
            now=time.monotonic()
            if token is None:
                if now>=auth_by:
                    raise LiveClosed(1008)
                wait=auth_by-now
            else:
                if now>=send_at:
                    with g.cond:
                        p=g.players.get(token)
                        snap=g.state(p) if p else {'error':'expired'}
                    write_ws(conn,1,json.dumps(snap,separators=(',',':'),allow_nan=False).encode())
                    if not p:
                        raise LiveClosed(1008)
                    send_at=now+WS_SNAPSHOT_INTERVAL
                wait=max(0,send_at-time.monotonic())
            if not select.select([conn],[],[],wait)[0]:
                continue
            more=conn.recv(8192)
            if not more:
                return
            buf.extend(more)
            while True:
                frame=take_ws(buf)
                if frame is None:
                    break
                final,op,raw=frame
                now=time.monotonic()
                if now-window>=1:
                    window=now;frames=0
                frames+=1
                if frames>65:
                    raise LiveClosed(1008)
                if op==8:
                    if len(raw)==1:
                        raise LiveClosed(1002)
                    if len(raw)>=2:
                        code=struct.unpack_from('!H',raw)[0]
                        if code not in (1000,1001,1002,1003,1007,1008,1009,1010,1011,1012,1013,1014) and not 3000<=code<=4999:
                            raise LiveClosed(1002)
                        try:
                            raw[2:].decode('utf-8')
                        except UnicodeError:
                            raise LiveClosed(1007)
                    write_ws(conn,8,raw)
                    return
                if op==9:
                    write_ws(conn,10,raw)
                    continue
                if op==10:
                    continue
                if op==1:
                    if fragments is not None:
                        raise LiveClosed(1002)
                    if not final:
                        fragments=bytearray(raw)
                        continue
                else:
                    if fragments is None:
                        raise LiveClosed(1002)
                    if len(fragments)+len(raw)>WS_BODY_LIMIT:
                        raise LiveClosed(1009)
                    fragments.extend(raw)
                    if not final:
                        continue
                    raw=fragments;fragments=None
                try:
                    data=json.loads(raw.decode('utf-8'))
                    if not isinstance(data,dict):
                        raise ValueError()
                except (ValueError,RecursionError):
                    raise LiveClosed(1007)
                if token is None:
                    key=data.get('token')
                    if not isinstance(key,str) or not 16<=len(key)<=96:
                        raise LiveClosed(1008)
                    with g.cond:
                        denied='expired' if key not in g.players else 'busy' if key in active else None
                        if not denied:
                            active.add(key)
                            token=key
                    if denied:
                        write_ws(conn,1,json.dumps({'error':denied},separators=(',',':')).encode())
                        raise LiveClosed(1008)
                    send_at=0
                    continue
                data['token']=token
                with g.cond:
                    status,result=g.step(data,snapshot=False,min_interval=.030)
                if status==401:
                    write_ws(conn,1,b'{"error":"expired"}')
                    raise LiveClosed(1008)
                if status==200 and data.get('action')=='disconnect':
                    raise LiveClosed(1000)
                # Out-of-order packets and bursts never overwrite accepted
                # input; the next periodic snapshot includes the actual ack.
    except LiveClosed as exc:
        try:
            write_ws(conn,8,struct.pack('!H',exc.code))
        except OSError:
            pass
    except OSError:
        pass
    finally:
        if token is not None:
            with g.cond:
                active.discard(token)

class HttpServer(ThreadingMixIn,HTTPServer):
    daemon_threads=True
    def __init__(self,*args):
        self.limiter=threading.BoundedSemaphore(32)
        self.live_limiter=threading.BoundedSemaphore(MAX_USERS+4)
        self.live_tokens=set()
        self.auth_limiter=threading.BoundedSemaphore(2)
        self.auth_lock=threading.Lock()
        self.auth_buckets={}
        self.auth_window=0
        self.slot=threading.local()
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
    def allow_auth(self,addr):
        now=int(time.monotonic())//60
        with self.auth_lock:
            if now!=self.auth_window:
                self.auth_buckets.clear()
                self.auth_window=now
            since=self.auth_buckets.get(addr,0)
            if since>=12 or (not since and len(self.auth_buckets)>=2048):
                return False
            self.auth_buckets[addr]=since+1
            return True

    def handoff_live_slot(self):
        if not self.live_limiter.acquire(blocking=False):
            return False
        self.slot.live=True
        self.limiter.release()
        return True
    def process_request_thread(self,req,addr):
        self.slot.live=False
        try:
            super().process_request_thread(req,addr)
        finally:
            if self.slot.live:
                self.live_limiter.release()
            else:
                self.limiter.release()

def make_http(host,port,origin,g,*,trust_proxy=False):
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
                if self.command=='OPTIONS' and status==204:
                    self.send_header('Access-Control-Max-Age','600')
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
        def open_live(self):
            if self.headers.get('Origin')!=origin:
                return self.respond(403,{'error':'origin'})
            key=self.headers.get('Sec-WebSocket-Key','')
            connection={part.strip().lower() for part in self.headers.get('Connection','').split(',')}
            if (self.request_version!='HTTP/1.1' or self.headers.get('Upgrade','').lower()!='websocket'
                    or 'upgrade' not in connection or self.headers.get('Sec-WebSocket-Version')!='13'
                    or self.headers.get('Transfer-Encoding') or self.headers.get('Content-Length','0')!='0'):
                return self.respond(400,{'error':'websocket'})
            try:
                if len(key)!=24 or len(base64.b64decode(key,validate=True))!=16:
                    raise ValueError()
            except ValueError:
                return self.respond(400,{'error':'websocket'})
            if not self.server.handoff_live_slot():
                return self.respond(503,{'error':'full'})
            # SHA-1 here is the RFC 6455 handshake's fixed public transform,
            # not an authentication mechanism. Session tokens authenticate.
            accept=base64.b64encode(hashlib.sha1((key+WS_GUID).encode('ascii')).digest()).decode('ascii')
            self.protocol_version='HTTP/1.1'
            self.close_connection=True
            try:
                self.send_response(101)
                self.send_header('Upgrade','websocket')
                self.send_header('Connection','Upgrade')
                self.send_header('Sec-WebSocket-Accept',accept)
                self.end_headers()
                play_live(self.connection,g,self.server.live_tokens)
            except OSError:
                pass
        def do_GET(self):
            if self.path=='/api/live':
                return self.open_live()
            if self.path!='/api/health':
                return self.respond(404,{'error':'not_found'})
            with g.cond:
                out=dict(ok=True,state='awake' if g.players else 'sleeping',players=len(g.players),rooms=len(g.rooms),darkSkillsRevision=1,activeRounds=sum(1 for r in g.rooms.values() if not r['completed']))
            self.respond(200,out)
        def do_OPTIONS(self):
            self.respond(204 if self.path in ('/api/join','/api/step','/api/health','/api/profile','/api/character','/api/register','/api/login','/api/logout') and self.headers.get('Origin')==origin else 403)
        def do_POST(self):
            if self.path not in ('/api/join','/api/step','/api/profile','/api/character','/api/register','/api/login','/api/logout'):
                return self.respond(404,{'error':'not_found'})
            if self.headers.get('Origin')!=origin:
                return self.respond(403,{'error':'origin'})
            # /step accepts a CORS-simple content type, still requiring exact Origin, JSON, and valid token.
            types=('application/json','text/plain') if self.path=='/api/step' else ('application/json',)
            if self.headers.get_content_type() not in types:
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
            try:
                if self.path in ('/api/register','/api/login'):
                    addr=self.client_address[0]
                    if trust_proxy and ipaddress.ip_address(addr).is_loopback:
                        try:
                            addr=str(ipaddress.ip_address(self.headers.get('X-Real-IP','')))
                        except ValueError:
                            pass
                    if not self.server.allow_auth(addr) or not self.server.auth_limiter.acquire(blocking=False):
                        return self.respond(429,{'error':'rate'})
                    try:
                        status,result=g.authenticate(body,register=self.path=='/api/register')
                    finally:
                        self.server.auth_limiter.release()
                else:
                    with g.cond:
                        callback={'/api/join':g.join,'/api/step':g.step,'/api/profile':g.profile,'/api/character':g.create_character,'/api/logout':g.logout}[self.path]
                        status,result=callback(body)
            except sqlite3.Error:
                status,result=503,{'error':'profiles_unavailable'}
            self.respond(status,result)
    return HttpServer((host,port),Handler)

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--host',default='127.0.0.1')
    parser.add_argument('--port',default=5187,type=int)
    parser.add_argument('--origin',default=os.getenv('NIGHTMARES_ORIGIN','https://alexandrp1902.github.io'))
    a=parser.parse_args()
    g=Game(db_path=os.getenv('NIGHTMARES_DB_PATH'))
    if SCHOOL_ARENA:
        SCHOOL_ARENA._nav()
    threading.Thread(target=g.serve_ticks,daemon=True).start()
    make_http(a.host,a.port,a.origin,g,trust_proxy=os.getenv('NIGHTMARES_TRUST_PROXY')=='1').serve_forever()
