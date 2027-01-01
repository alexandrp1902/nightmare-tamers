"""Short-lived world effects, advanced only on the room's effective clock."""
import math
from mob_geometry import mob_hit_pad

HEAL_ZONES=('bloomField','lifeTree')
MAX_CASTS=120
MAX_TRAIL_DOTS=5
_ZONE_KEYS=('id','kind','owner','x','y','radius','start','end')

def activates(kind):
    return kind in ('stormCharge','fireOrbit','fireTrail','fireWall','stormCloud',*HEAL_ZONES)

def projectile_walls(r):
    return [w for w in r['walls'] if w.get('kind') not in ('thornWall','grove')]

def segment_contact(x,y,x0,y0,x1,y1):
    dx,dy=x1-x0,y1-y0
    ratio=max(0.,min(1.,((x-x0)*dx+(y-y0)*dy)/(dx*dx+dy*dy or 1.)))
    return x0+ratio*dx,y0+ratio*dy

def fire_wall(p,r,x,y,spec,blocked,sight):
    walls=r['walls']
    dx=x-p['x']
    dy=y-p['y']
    d=math.hypot(dx,dy)
    half=spec.get('length',98)/2
    if (not 8<=d<=spec['range'] or blocked(x,y,7,walls)
            or not sight(p['x'],p['y'],x,y,walls)):
        return None
    tx,ty=-dy/d,dx/d
    ends=[]
    for direction in (-1,1):
        t=0.
        while t<half:
            nxt=min(half,t+5.)
            end=x+tx*nxt*direction,y+ty*nxt*direction
            if blocked(*end,7,walls):
                break
            t=nxt
        ends.append((x+tx*t*direction,y+ty*t*direction,t))
    if ends[0][2]+ends[1][2]<30:
        return None
    return ends[0][:2],ends[1][:2]

def effect(g,r,s,p,now,targets=(),pulse=False,x=None,y=None,healed=()):
    if len(r['fx'])>=80:
        return
    if x is None:
        x=s['cx']
        y=s['cy']
    r['fx'].append(dict(id=g.next_id(),spell=s['kind'],pulse=pulse,caster=p['id'],zoneId=s['id'],
        at=now-r['start'],ox=p['x'],oy=p['y'],x=x,y=y,radius=s['radius'],
        targets=[m['id'] for m in targets],healedIds=[m['id'] for m in healed]))

def activate(g,r,p,kind,spec,x,y,now,bonus,blocked,sight):
    active=r['magic']=[s for s in r.get('magic',()) if s['end']>now or any(d['end']>now for d in s.get('dots',()))]
    if len(active)>=MAX_CASTS or any(s['owner']==p['id'] and s['kind']==kind for s in active):
        return False
    is_wall=kind=='fireWall'
    duration=spec['duration']
    if is_wall:
        ends=fire_wall(p,r,x,y,spec,blocked,sight)
        if not ends:
            return False
        (xx,yy),(wx,wy)=ends
    elif kind=='stormCloud' or kind in HEAL_ZONES:
        if (math.hypot(x-p['x'],y-p['y'])>spec['range'] or blocked(x,y,5,r['walls'])
                or (math.hypot(x-p['x'],y-p['y'])>1 and not sight(p['x'],p['y'],x,y))):
            return False
        xx,yy=x,y
    else:
        x,y=p['x'],p['y']
        xx,yy=x,y
    s=dict(id=g.next_id(),kind=kind,owner=p['id'],x=xx,y=yy,cx=x,cy=y,start=now,end=now+duration,
           radius=spec['radius'],damage=spec['damage']*bonus,interval=spec['pulseInterval'],
           next=now+(.45 if kind=='stormCloud' or kind in HEAL_ZONES else spec['pulseInterval']),ready={},
           heal=spec.get('heal',0)*bonus)
    if is_wall:
        s.update(wx=wx,wy=wy)
    if kind=='fireTrail':
        s.update(dots=[],drop_interval=spec['trailInterval'],dot_life=spec['trailLifetime'],
                 space=spec['trailSpacing'],next_dot=now+spec['trailInterval'],lx=x,ly=y)
    active.append(s)
    effect(g,r,s,p,now)
    return True

def drop_owner(r,player_id):
    if r.get('magic'):
        r['magic']=[s for s in r['magic'] if s['owner']!=player_id]

def zones(r,now):
    out=[]
    for s in r.get('magic',()):
        display=s['dots'] if s['kind']=='fireTrail' else (s,)
        for z in display:
            if z['end']<=now:
                continue
            view={k:z[k] for k in _ZONE_KEYS}
            view['start']-=r['start']
            view['end']-=r['start']
            if 'wx' in z:
                view.update(wx=z['wx'],wy=z['wy'])
            out.append(view)
    return out

def dot_spawn(g,r,s,p,now,blocked):
    dots=s['dots']
    if (now<s['end'] and now>=s['next_dot'] and len(dots)<MAX_TRAIL_DOTS
            and math.hypot(p['x']-s['lx'],p['y']-s['ly'])>=s['space']
            and not blocked(p['x'],p['y'],5,r['walls'])):
        s.update(lx=p['x'],ly=p['y'],next_dot=now+s['drop_interval'])
        dots.append(dict(id=g.next_id(),kind=s['kind'],owner=s['owner'],x=p['x'],y=p['y'],
                         radius=s['radius'],start=now,end=now+s['dot_life']))

def update(g,r,live,now,blocked,sight):
    # 'now' excludes paused real time. Never catch up several strikes on a
    # late tick: networks and low-frame devices must not multiply damage.
    owners={p['id']:p for p in live if p['hp']>0}
    keep=[]
    for s in r.get('magic',()):
        p=owners.get(s['owner'])
        if not p:
            continue
        kind=s['kind']
        if kind=='fireTrail':
            s['dots']=[d for d in s['dots'] if d['end']>now]
            dot_spawn(g,r,s,p,now,blocked)
            if now>=s['end'] and not s['dots']:
                continue
        elif now>=s['end']:
            continue
        keep.append(s)
        ready=s['ready']
        radius=s['radius']
        x,y=s['cx'],s['cy']
        if kind in HEAL_ZONES:
            if now<s['next']:
                continue
            s['next']=now+s['interval']
            healed=[]
            for q in live:
                if 0<q['hp']<100 and math.hypot(q['x']-x,q['y']-y)<=radius and sight(x,y,q['x'],q['y']):
                    q['hp']=min(100,q['hp']+s['heal'])
                    healed.append(q)
            if healed:
                effect(g,r,s,p,now,pulse=True,healed=healed)
            continue
        if kind in ('stormCharge','fireOrbit','stormCloud'):
            if kind!='stormCloud':
                x,y=p['x'],p['y']
                s.update(x=x,y=y,cx=x,cy=y)
            if now<s['next']:
                continue
            s['next']=now+s['interval']
            targets=[m for m in r['mobs'] if math.hypot(m['x']-x,m['y']-y)<=radius+mob_hit_pad(m) and sight(x,y,m['x'],m['y'],projectile_walls(r) if kind=='stormCharge' else ())]
            if kind=='stormCharge':
                targets=sorted(targets,key=lambda m:(math.hypot(m['x']-x,m['y']-y),m['id']))[:1]
                if targets:
                    x,y=targets[0]['x'],targets[0]['y']
        else:
            targets=[]
            for m in r['mobs']:
                if now<ready.get(m['id'],0.):
                    continue
                mx,my=m['x'],m['y']
                if kind=='fireWall':
                    contacts=(segment_contact(mx,my,s['x'],s['y'],s['wx'],s['wy']),)
                else:
                    contacts=((d['x'],d['y']) for d in s['dots'])
                for cx,cy in contacts:
                    if math.hypot(mx-cx,my-cy)<=radius+mob_hit_pad(m) and sight(cx,cy,mx,my,r['walls']):
                        targets.append(m)
                        ready[m['id']]=now+s['interval']
                        x,y=cx,cy
                        break
        if targets:
            effect(g,r,s,p,now,targets,pulse=True,x=x,y=y)
            g.damage_mobs(p,r,targets,lambda _:s['damage'],0,now)
            if r['completed'] or r['id'] not in g.rooms:
                return
    if r.get('magic'):
        r['magic']=keep

