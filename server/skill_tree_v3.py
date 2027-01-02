# Authoritative fixed-axis skill rules derived from approved V3 HTML.
from pathlib import Path
import json,math
from mob_geometry import mob_hit_pad,spawn_body_pad
DATA=json.loads(Path(__file__).with_name('skill-tree-v3.json').read_text(encoding='utf8'))
NODES={n['id']:n for t in DATA['trees'] for n in t['nodes']}
PASSIVE_BALANCE=json.loads(Path(__file__).with_name('passive-balance-v1.json').read_text(encoding='utf8'))
PASSIVE_REBALANCE=True # isolated candidate policy; false is the exact tested slot gate
METRE=32.; HP_UNIT=25.
FIRE='fire'; ICE='ice'; VOLT='volt'; EARTH='earth'; LIGHT='light'; DARK='dark'
# Explicit per-node gameplay values not encoded as the changing stat in the HTML.
# Runtime types are not UI labels; the canonical HTML node data remains unchanged.
R={}
def define(tree,entries):
 for key,spec in entries.items():R[tree+':'+key]=spec

def cfg(mode,**kw):return dict(mode=mode,**kw)
define(FIRE,dict(spark=cfg('target'),coal=cfg('target',damage=12),needle=cfg('target'),ball=cfg('area',damage=30),ash=cfg('resist',element='fire'),flame=cfg('line',range=150,width=18),trail=cfg('trail',duration=2.5,burn=1.5),crown=cfg('pulse',damage=8,interval=2,softCap=4),hearth=cfg('target',delay=.7),burst=cfg('firewall',duration=4,burn=2),seal=cfg('meteors',interval=3,range=3,radius=.6,delay=.5,count=2),rift=cfg('line',range=250,width=12,falloff=.45)))
define(ICE,dict(frost=cfg('target',slow=.25,slowTime=1.4),lash=cfg('target',damage=18,push=.8),shard=cfg('target',frozenBonus=.2),pond=cfg('iceTrail',slow=.30,freeze=.6,freezeCD=4),shell=cfg('resist',element='ice'),breath=cfg('line',damage=36,range=160,width=20,slow=.35,slowTime=1.5),mist=cfg('pulse',damage=7,interval=2,slow=.2,slowTime=1),veil=cfg('teamResist',resist=8),blizzard=cfg('areaTicks',radius=1.8,duration=3,freeze=1),wave=cfg('line',range=160,width=36,push=1.8),still=cfg('target',damage=55),tide=cfg('line',range=180,width=36,push=1.8,freeze=1)))
define(VOLT,dict(spark=cfg('target',damage=10),jump=cfg('chain',ratios=[1,.65,.4]),snap=cfg('target'),wire=cfg('line',range=250,width=10,falloff=.65),fan=cfg('selfArea',radius=2.4,damage=22),rhythm=cfg('targetTicks',damage=48,duration=1.2,ticks=3),step=cfg('weaponProc',interval=3),rod=cfg('areaTicks',radius=1.8,duration=4),flash=cfg('target'),ring=cfg('pulse',damage=7,interval=2,count=2),cloud=cfg('pulse',damage=9,interval=2.4),storm=cfg('chain',ratios=[1,.8,.65,.55,.45])))
define(EARTH,dict(flint=cfg('target'),root=cfg('target',damage=15,immobilize=.8),split=cfg('line',range=200,width=20),moss=cfg('selfHeal',quiet=3),wall=cfg('stoneWall',duration=4),thorns=cfg('thornWall',duration=4,damage=16,cap=32),flower=cfg('healAreaTicks',heal=12,duration=4),shift=cfg('line',range=180,width=40,push=1.5),sap=cfg('rotate',interval=1.6,radius=2.8,slow=.2,slowTime=1),tree=cfg('healAreaTicks',radius=2.7,duration=6),meteor=cfg('golem',interval=2.6,radius=4),grove=cfg('grove',duration=5,heal=18)))
define(LIGHT,dict(palm=cfg('healTarget'),sign=cfg('shieldTarget',duration=3),spark=cfg('target'),thread=cfg('healTargetTicks',heal=28,duration=2),lightness=cfg('bonusHeal'),chime=cfg('cleanse',radius=2.4),seal=cfg('target',delay=.3),wash=cfg('healAreaTicks',heal=19,duration=4),door=cfg('resistArea',duration=3,radius=2.4),ray=cfg('line',range=250,width=18,falloff=.6),presence=cfg('healAura',radius=2.6),well=cfg('healAreaTicks',radius=2.4,duration=5),ward=cfg('shieldArea',radius=2.6,duration=4,cleanse=True),arrow=cfg('target',damage=72),roof=cfg('teamWard',shield=10,interval=8),sun=cfg('area',radius=2.5),spear=cfg('target',delay=.7),harbor=cfg('teamHealBonus',bonusHeal=10),banner=cfg('teamDamage',radius=3)))
define(DARK,dict(bite=cfg('target',life=.2,lifeCap=5),mark=cfg('target',damage=12,mark=5,markHits=2),slice=cfg('line',range=132,width=18,falloff=.5),black=cfg('curseChain',jumpRange=90,falloff=.7,minRatio=.25),pulse=cfg('lowHpDamage'),sticky=cfg('poison',duration=5,ticks=5),stinkbomb=cfg('poisonCloud',radius=1.8,delay=.55,duration=4.5,poisonDuration=5,ticks=5),dash=cfg('blink',range=2),ring=cfg('selfArea',damage=27,life=.25,lifeCap=12),mirror=cfg('decoy',duration=2.5),price=cfg('target',healthCost=8),hunger=cfg('lifePassive',life=.15,interval=3),draw=cfg('selfArea',radius=2.2,pull=1.8),double=cfg('echo'),heart=cfg('target',life=.3,lifeCap=24),eclipse=cfg('line',range=240,width=20,falloff=.6,slow=.2,slowTime=2),debt=cfg('revive',delay=2,teamCD=60,healthCost=20),silent=cfg('pulse',damage=9,interval=2,count=3),oath=cfg('teamLowHpDamage',bonusDmg=8),feast=cfg('selfArea',radius=2.5,life=.25,lifeCap=24),promise=cfg('teamPromise',shield=14,duration=3,interval=18)))
R['light:raise']=cfg('revive',delay=2,teamCD=60)
assert set(R)==set(NODES)

def allowed(side,k):return k in NODES and (k.split(':')[0] not in ('light','dark') or k.split(':')[0]==side)
def root(side):return 'dark:bite' if side=='dark' else 'light:spark'
def rank(p,k):return p.get('ranks',{}).get(k,{}).get('power',0)
def stats(k,rr):
 n=NODES[k];r=dict(R[k]);r.update(id=k,rank=rr,school=k.split(':')[0],passive=n['passive'],cd=n['cd'] or r.get('cd',0));r[n['stat']]=n['ranks'][max(0,min(4,rr-1))]
 if PASSIVE_REBALANCE and n['passive']:
  for field,value in PASSIVE_BALANCE['profiles'][k].items():r[field]=value[max(0,min(4,rr-1))] if isinstance(value,list) else value
 return r

def effective_stats(p,k,rr,r=None):
    from inventory import gear_magic_modifiers
    s=stats(k,rr);mods=gear_magic_modifiers(p,r)
    rf=1+mods['rangePct']/100;af=1+mods['radiusPct']/100
    if 'range' in s:s['range']*=rf
    if 'radius' in s:s['radius']*=af
    elif s['mode']=='decoy':s['radius']=168/METRE*af
    s['_rangeFactor']=rf;s['_radiusFactor']=af
    return s

def roots(side):return [k for k,n in NODES.items() if allowed(side,k) and not n['requires'] and not n['passive']]
def can_learn(p,k):return allowed(p['side'],k) and rank(p,k)<5 and all(rank(p,a)>=1 for a in NODES[k]['requires'])
def passive_rank(p,k):
    # Raw rank remains available only for progression and prerequisite checks.
    if not p.get('tree_v3') or p.get('hp',0)<=0 or not allowed(p['side'],k) or not NODES[k]['passive']:
        return 0
    if k not in p.get('deck',[])[:4] or k not in p.get('v3_active_passives',()):
        return 0
    return rank(p,k)

def learned(p,r=None):
    # All live effect paths enumerate the same learned+slotted+activated gate.
    return [(k,effective_stats(p,k,passive_rank(p,k),r)) for k in p.get('deck',[])[:4] if isinstance(k,str) and passive_rank(p,k)]

def active_passives(p):
    return [k for k,_ in learned(p)]

def _refresh_defense(g,r):
    if not r:return
    peers=g.members(r)
    wards=[(q,s) for q in peers if q['hp']>0 for _,s in learned(q,r) if s['mode']=='teamResist']
    for q in peers:
        q['v3_resist_map']={s['element']:s['resist'] for _,s in learned(q,r) if s['mode']=='resist'}
        q['v3_team_resist']=max([s['resist'] for owner,s in wards if _distance(q,owner)<=s['radius']*METRE] or [0])

def reconcile_passives(g,p,r):
    previous=set(p.get('v3_active_passives',()))
    valid={k for k in previous if passive_rank(p,k)}
    p['v3_active_passives']=valid
    removed=previous-valid
    if not r or not removed:return
    _cancel_passives(g,p,r,removed)

def _cancel_passives(g,p,r,removed):
    owner=p['id']
    r['skillv3_events']=[z for z in r.get('skillv3_events',[]) if not (z['owner']==owner and z['k'] in removed)]
    r['v3_visual_packets']=[z for z in r.get('v3_visual_packets',[]) if not(z.get('caster')==owner and z.get('spell') in removed)]
    r['fx']=[z for z in r.get('fx',[]) if not(z.get('caster')==owner and z.get('spell') in removed)]
    if 'earth:meteor' in removed:r.get('v3_companions',{}).pop(owner,None)
    for q in g.members(r):
        source=q.get('v3_passive_shield_source')
        if source and source[0]==owner and source[1] in removed:
            q['v3_shield']=q['v3_shield_until']=0
            q.pop('v3_passive_shield_source',None)
    # Already inflicted finite hit/status consequences expire normally.
    _refresh_defense(g,r)

def set_passive(g,r,p,k,enabled):
    # Explicit desired state is idempotent under retransmission and room binding.
    if type(enabled) is not bool or not isinstance(k,str) or not p.get('tree_v3') or not p.get('passive_slots_ui') or p['hp']<=0 or p.get('room')!=r['id'] or r.get('completed'):
        return False
    if not allowed(p['side'],k) or not NODES[k]['passive'] or rank(p,k)<=0 or k not in p.get('deck',[])[:4]:
        return False
    current=p.setdefault('v3_active_passives',set())
    if enabled:current.add(k);_refresh_defense(g,r)
    elif k in current:
        current.remove(k);_cancel_passives(g,p,r,{k})
    return True
def radial(x,y,qx,qy,r):return math.hypot(x-qx,y-qy)<=r
def _distance(a,b):return math.hypot(a['x']-b['x'],a['y']-b['y'])
def _unit(dx,dy):
 d=math.hypot(dx,dy);return (dx/d,dy/d) if d>1e-9 else (0.,0.)
def _mobs(r,p,now,x=None,y=None,radius=180,sight=None,exclude=None):
 x=p['x'] if x is None else x;y=p['y'] if y is None else y
 return sorted([m for m in r['mobs'] if m['hp']>0 and (exclude is None or m['id'] not in exclude) and now>=m.get('emerge_until',0) and radial(x,y,m['x'],m['y'],radius+mob_hit_pad(m)) and (sight is None or sight(x,y,m['x'],m['y']))],key=lambda m:(math.hypot(m['x']-x,m['y']-y),m['id']))
def _peers(g,r,p,x,y,radius):return [q for q in g.members(r) if q['hp']>0 and radial(x,y,q['x'],q['y'],radius)]
def _vfx_points(targets):
 return [[round(q['x'],2),round(q['y'],2)] for q in targets[:5]]

def _effect(g,r,p,k,x,y,now,targets=(),**kw):
 if len(r['fx'])<80:r['fx'].append(dict(id=g.next_id(),spell=k,x=x,y=y,ox=p['x'],oy=p['y'],at=now-r['start'],caster=p['id'],targets=[m['id'] for m in targets],vfxPoints=_vfx_points(targets),**kw))

def _visual(r,p,k,x,y,now,targets=(),*,phase='impact',radius=18):
 # Cosmetic queue and sequence are independent of gameplay event slots, IDs and RNG.
 at=now-r['start'];seq=r.get('v3_visual_seq',0)+1;r['v3_visual_seq']=seq
 packets=[f for f in r.get('v3_visual_packets',()) if f['at']+.85>at][-23:]
 packets.append(dict(id=seq,spell=k,x=x,y=y,ox=p['x'],oy=p['y'],at=at,radius=radius,caster=p['id'],vfxPhase=phase,vfxPoints=_vfx_points(targets)))
 r['v3_visual_packets']=packets

def visuals(r,now):
 return [f for f in r.get('v3_visual_packets',()) if f['at']+.85>now-r['start']]

def _visual_once(r,p,k,now,period=1):
 q=r.setdefault('v3_visual_ready',{});key=(p['id'],k)
 if q.get(key,0)>now:return
 q[key]=now+period;_visual(r,p,k,p['x'],p['y'],now,phase='tick')
def _schedule(r,**event):
 es=r.setdefault('skillv3_events',[])
 if len(es)>=400:return False
 es.append(event);return True
def _shield(q,amount,now,duration,source=None):
 if q.get('v3_shield_until',0)<=now or amount>=q.get('v3_shield',0):
  q['v3_shield']=amount;q['v3_shield_until']=now+duration
  if source:q['v3_passive_shield_source']=source
  else:q.pop('v3_passive_shield_source',None)

def _heal(g,r,p,q,amount,now,active=True):
 if q['hp']<=0:return
 own=stats('light:lightness',passive_rank(p,'light:lightness'))['bonusHeal'] if passive_rank(p,'light:lightness') else 0
 team=max([v['bonusHeal'] for owner in g.members(r) if owner['hp']>0 and passive_rank(owner,'light:harbor') for v in [effective_stats(owner,'light:harbor',passive_rank(owner,'light:harbor'),r)] if _distance(owner,q)<=v['radius']*METRE] or [0])
 before=q['hp'];q['hp']=min(100,q['hp']+amount*(1+(own+team)/100 if active else 1))
 if active and q['hp']>before:
  if own:_visual_once(r,q,'light:lightness',now,.36)
  if team:_visual_once(r,q,'light:harbor',now,.36)

def _slow(m,ratio,until,now):
 if ratio>0:
  if m.get('v3_slow_until',0)<=now or ratio>=m.get('v3_slow',0):m['v3_slow']=ratio;m['v3_slow_until']=until

def _reference_rank(p):
    # Static pre-measured spell-only reference, never dependent on buffed damage.
    from inventory import V2_ITEMS,TIER_GEAR,EFFECTIVE_TIERS
    values=[1]+[v.get('power',0) for v in p.get('ranks',{}).values()]
    for item in (p.get('item_inventory') or {}).get('equipped',{}).values():
        if item:
            kind=item['kind'];values.append(V2_ITEMS.get(kind,{}).get('rank',EFFECTIVE_TIERS.get(TIER_GEAR.get(kind,(0,None))[0],0)))
    return max(1,min(5,math.ceil(max(values))))

def _budget(item,rate,capacity,now):
    tokens,at=item if item is not None else (capacity,now)
    return min(capacity,tokens+max(0,now-at)*rate)

def limit_autonomous(p,m,amount,now):
    if not PASSIVE_REBALANCE or not p.get('tree_v3'):return amount
    rate=PASSIVE_BALANCE['referenceSpellDps'][_reference_rank(p)-1]*PASSIVE_BALANCE['autonomousRate']/HP_UNIT
    cap=rate*PASSIVE_BALANCE['autonomousBurstSeconds'];count=PASSIVE_BALANCE['maxAutonomousTargets']
    per=p.setdefault('v3_autonomous_budget',{})
    # Bound room-local per-enemy bookkeeping; stale/dead target ids are never shared.
    if len(per)>=64 and m['id'] not in per:
        oldest=min(per,key=lambda key:per[key][1]);per.pop(oldest,None)
    one=_budget(per.get(m['id']),rate,cap,now)
    total=_budget(p.get('v3_autonomous_total'),rate*count,cap*count,now)
    actual=max(0,min(amount,one,total));per[m['id']]=(one-actual,now);p['v3_autonomous_total']=(total-actual,now)
    return actual

def passive_heal(p,amount,now):
    if p['hp']<=0:return 0
    if PASSIVE_REBALANCE and p.get('tree_v3'):
        rate=PASSIVE_BALANCE['passiveHealPerSecond'];cap=PASSIVE_BALANCE['passiveHealBurst']
        tokens=_budget(p.get('v3_passive_heal_budget'),rate,cap,now)
        actual=max(0,min(amount,tokens,100-p['hp']))
        p['v3_passive_heal_budget']=(tokens-actual,now)
    else:actual=max(0,min(amount,100-p['hp']))
    p['hp']+=actual;return actual

def _damage(g,r,p,k,s,targets,now,ratios=None):
 if not targets:return
 if PASSIVE_REBALANCE and s.get('passive'):targets=targets[:PASSIVE_BALANCE['maxAutonomousTargets']]
 damage=s.get('damage',0)/HP_UNIT;ratios=ratios or [1]*len(targets)
 before=[max(0,m['hp']) for m in targets]
 values=[]
 for i,m in enumerate(targets):
  amount=damage*ratios[i]
  if s.get('frozenBonus') and m.get('frozen_until',0)>now:amount*=1+s['frozenBonus']
  if s.get('echoScale'):amount*=s['echoScale']
  values.append(amount)
  if s.get('slow'):_slow(m,s['slow'],now+s.get('slowTime',1),now)
  if s.get('immobilize') and not m['boss']:m['v3_root_until']=max(m.get('v3_root_until',0),now+s['immobilize'])
  duration=s.get('freezeTime',s.get('freeze',0))
  if duration and not s.get('echoScale'):
   if g.freeze_mob(m,duration,now) and not m['boss']:
    m.pop('ranged_aim',None);m.pop('elite_aim',None)
  if not s.get('echoScale') and (s.get('push') or s.get('pull')):
   u,v=_unit(m['x']-p['x'],m['y']-p['y']);mult=-1 if s.get('pull') else 1
   g.push_mob(r,m,u*mult,v*mult,abs(s.get('push',s.get('pull',0)))*METRE)
 g.damage_mobs(p,r,targets,lambda i:values[i],0,now,autonomous=bool(s.get('passive')))
 removed=sum(max(0,min(b,b-max(0,m['hp']))) for b,m in zip(before,targets))*HP_UNIT
 if s.get('life') and not s.get('echoScale'):_heal(g,r,p,p,min(removed*s['life'],s.get('lifeCap',0)),now,False)
 if s.get('mark') and targets[0]['hp']>0:targets[0].setdefault('v3_marks',{})[p['id']]=[s['mark']/HP_UNIT,s['markHits']]
 if p.get('v3_echo',0)>0 and not s.get('noEcho') and not s.get('echoScale') and damage>0 and not s.get('passive'):
  echo=p.pop('v3_echo')/100
  _schedule(r,owner=p['id'],k=k,kind='echo',at=now+.22,ids=[m['id'] for m in targets],ratios=ratios,spec={**s,'echoScale':echo,'slow':0,'freeze':0,'freezeTime':0,'push':0,'pull':0,'life':0,'mark':0})

def _poison(r,p,k,m,now,s,*,refresh=False):
 # Status is bounded by actual live mob × room member, independent of the
 # generic 400-event queue. One timer per caster and target for both skills.
 owner=p['id'];statuses=m.setdefault('v3_poison',{})
 active=statuses.get(owner)
 if active and active['end']>now and not refresh:return False
 duration=s.get('poisonDuration',s['duration'])
 statuses[owner]=dict(k=k,at=now+1,end=now+duration,spec={**s,'damage':s['damage']/s['ticks'],'noEcho':True})
 return True

def _tick_poison(g,r,owners,now):
 for m in list(r['mobs']):
  statuses=m.get('v3_poison')
  if not statuses:continue
  for owner,z in sorted(list(statuses.items())):
   p=owners.get(owner)
   if p is None or p['hp']<=0 or m['hp']<=0:
    statuses.pop(owner,None);continue
   while z['at']<=now+1e-6 and z['at']<=z['end']+1e-6 and m['hp']>0:
    _damage(g,r,p,z['k'],z['spec'],[m],now)
    _visual(r,p,z['k'],m['x'],m['y'],now,[m],phase='tick',radius=18)
    z['at']+=1
    if r.get('completed'):return
   if z['at']>z['end']+1e-6 or m['hp']<=0:statuses.pop(owner,None)
  if not statuses:m.pop('v3_poison',None)

def cast(g,r,p,k,data,now):
 from game import arena_bounds,arena_block,arena_sight,number
 import sustained
 if not allowed(p['side'],k) or not rank(p,k) or NODES[k]['passive'] or k not in p['deck'] or p['hp']<=0 or p['cd'].get(k,0)>now:return False
 s=effective_stats(p,k,rank(p,k),r);mode=s['mode'];B=arena_bounds(r);sight=arena_sight(r);block=arena_block(r);vfx_origin=(p['x'],p['y'])
 proj_sight=lambda ax,ay,bx,by:sight(ax,ay,bx,by,sustained.projectile_walls(r))
 x=number(data,'x',B['l']-800,B['r']+800,p['x']);y=number(data,'y',B['u']-800,B['d']+800,p['y']);d=math.hypot(x-p['x'],y-p['y']);targets=[];links=[];radius=s.get('radius',1.8*s['_radiusFactor'])*METRE
 if s.get('healthCost',0)>=p['hp']:return False
 if mode in ('curseChain','poison'):
  available=_mobs(r,p,now,radius=180*s['_rangeFactor'],sight=proj_sight)
  if not available:return False
  m=available[0] if mode=='curseChain' else next((m for m in available if m['id']==data.get('target')),available[0])
  targets=[m];x,y=m['x'],m['y']
  if mode=='curseChain':
   # BFS visits every eligible connected target once, with deterministic nearest/id order.
   seen={m['id']};depths=[0];jump=s['jumpRange']*s['_radiusFactor'];links=[(p['x'],p['y'],x,y)]
   for parent,depth in zip(targets,depths):
    for q in _mobs(r,p,now,parent['x'],parent['y'],jump,proj_sight,seen):
     if q['id'] in seen:continue
     seen.add(q['id']);targets.append(q);depths.append(depth+1);links.append((parent['x'],parent['y'],q['x'],q['y']))
   _damage(g,r,p,k,s,targets,now,[max(s['minRatio'],s['falloff']**d) for d in depths])
  else:
   # One independent schedule per caster/target. Already landed poison follows its target.
   echo=p.get('v3_echo',0)/100
   if not _poison(r,p,k,m,now,{**s,'damage':s['damage']*(1+echo)},refresh=True):return False
   if echo:p.pop('v3_echo',None)
 elif mode=='poisonCloud':
  if d>192*s['_rangeFactor'] or not proj_sight(p['x'],p['y'],x,y):return False
  echo=p.get('v3_echo',0)/100
  land=now+s['delay']
  if not _schedule(r,owner=p['id'],k=k,kind='poisonCloud',at=land,end=land+s['duration'],interval=.1,x=x,y=y,radius=radius,born=land,spec={**s,'damage':s['damage']*(1+echo),'noEcho':True},hit=set(),landed=False):return False
  if echo:p.pop('v3_echo',None)
 elif mode in ('target','chain','targetTicks'):
  available=_mobs(r,p,now,radius=180*s['_rangeFactor'],sight=proj_sight)
  if not available:return False
  m=next((m for m in available if m['id']==data.get('target')),available[0]);targets=[m];x,y=m['x'],m['y']
  if mode=='chain':
   for _ in range(len(s['ratios'])-1):
    rest=[m for m in _mobs(r,p,now,targets[-1]['x'],targets[-1]['y'],90*s['_rangeFactor'],proj_sight) if m not in targets]
    if not rest:break
    targets.append(rest[0])
  if mode=='targetTicks' or s.get('delay'):
   count=s.get('ticks',1);interval=s.get('duration',0)/count
   for i in range(count):_schedule(r,owner=p['id'],k=k,kind='damage',at=now+s.get('delay',0)+interval*(i+1),ids=[m['id'] for m in targets],spec={**s,'damage':s.get('damage',0)/count})
  else:_damage(g,r,p,k,s,targets,now,s.get('ratios'))
 elif mode=='line':
  if d<5:return False
  u,v=_unit(x-p['x'],y-p['y']);L=min(s.get('range',200*s['_rangeFactor']),g.boss_line(r,p['x'],p['y'],math.atan2(v,u)));width=s.get('width',18)
  targets=sorted([m for m in _mobs(r,p,now,radius=L,sight=proj_sight) if -mob_hit_pad(m)<=(m['x']-p['x'])*u+(m['y']-p['y'])*v<=L+mob_hit_pad(m) and abs((m['y']-p['y'])*u-(m['x']-p['x'])*v)<=width+mob_hit_pad(m)],key=lambda m:_distance(m,p))
  x,y=p['x']+u*L,p['y']+v*L;_damage(g,r,p,k,s,targets,now,[1]+[s.get('falloff',1)]*(max(0,len(targets)-1)))
 elif mode in ('area','selfArea','areaTicks'):
  if mode=='selfArea':x,y=p['x'],p['y']
  elif d>192*s['_rangeFactor'] or not sight(p['x'],p['y'],x,y):return False
  if mode=='areaTicks':
   _schedule(r,owner=p['id'],k=k,kind='areaTicks',at=now+1,end=now+s['duration'],interval=1,x=x,y=y,radius=radius,spec={**s,'damage':s['damage']/s['duration']})
  else:
   targets=_mobs(r,p,now,x,y,radius,sight);_damage(g,r,p,k,s,targets,now)
 elif mode in ('healTarget','healTargetTicks','shieldTarget','revive'):
  living=mode!='revive';available=[q for q in g.members(r) if (q['hp']>0)==living and _distance(q,p)<=160*s['_rangeFactor'] and sight(p['x'],p['y'],q['x'],q['y'])]
  if not available:return False
  q=next((q for q in available if q['id']==data.get('ally')),min(available,key=lambda q:q['hp']));x,y=q['x'],q['y'];targets=[q]
  if mode=='healTarget':_heal(g,r,p,q,s['heal'],now)
  elif mode=='shieldTarget':_shield(q,s['shield'],now,s['duration'])
  elif mode=='healTargetTicks':
   _schedule(r,owner=p['id'],k=k,kind='healTargetTicks',at=now+1,end=now+s['duration'],interval=1,ids=[q['id']],spec={**s,'heal':s['heal']/s['duration']})
  elif mode=='revive':
   if q is p or r.get('v3_revive_ready',0)>now:return False
   r['v3_revive_ready']=now+s['teamCD'];_schedule(r,owner=p['id'],k=k,kind='revive',at=now+s['delay'],ids=[q['id']],spec=s)
 elif mode in ('healAreaTicks','resistArea','shieldArea','cleanse'):
  if mode in ('shieldArea','cleanse'):x,y=p['x'],p['y']
  elif d>192*s['_rangeFactor'] or not sight(p['x'],p['y'],x,y):return False
  targets=_peers(g,r,p,x,y,radius)
  if mode=='healAreaTicks':_schedule(r,owner=p['id'],k=k,kind='healAreaTicks',at=now+1,end=now+s['duration'],interval=1,x=x,y=y,radius=radius,spec={**s,'heal':s['heal']/s['duration']})
  for q in targets:
   if mode=='resistArea':q['v3_active_resist']=(s['resist'],now+s['duration'])
   if mode=='shieldArea':_shield(q,s['shield'],now,s['duration'])
   if mode=='cleanse' or s.get('cleanse'):q['slow_until']=now
 elif mode in ('stoneWall','thornWall'):
  if d>192*s['_rangeFactor']:return False
  spec={'duration':s['duration'],'length':96,'thickness':14,'damage':s.get('damage',0)/HP_UNIT}
  if not g.put_wall(r,p,x,y,spec,now,1,'thornWall' if mode=='thornWall' else 'stoneWall'):return False
  r['walls'][-1]['vfxSkill']=k
  if mode=='thornWall':r['walls'][-1]['v3_cap']=s['cap']/HP_UNIT;r['walls'][-1]['v3_hits']={}
 elif mode=='firewall':
  if d>192*s['_rangeFactor'] or not sight(p['x'],p['y'],x,y):return False
  _schedule(r,owner=p['id'],k=k,kind='firewall',at=now,end=now+s['duration'],interval=.18,x=x,y=y,dx=(1 if abs(x-p['x'])<=abs(y-p['y']) else 0),radius=1.5*METRE*s['_radiusFactor'],spec=s,hit=set())
 elif mode=='grove':
  if d>192*s['_rangeFactor'] or not sight(p['x'],p['y'],x,y):return False
  # Three wall segments, leave the side nearest caster open. Reject whole placement if any segment collides.
  from game import overlap,WORLD,hit_rect
  half=radius;th=8;rects=[(x-half,y-half,2*half,th),(x-half,y-half,th,2*half),(x+half-th,y-half,th,2*half)]
  if len(r['walls'])+3>14:return False
  solid=r['arena'].solid if r.get('arena') else WORLD['solid']
  if any(any(overlap(rect,z,2) for z in solid) or any(overlap(rect,z['rect'],2) for z in r['walls']) or any(hit_rect(m['x'],m['y'],9+mob_hit_pad(m),rect) for m in r['mobs']) or any(hit_rect(z['x'],z['y'],13+spawn_body_pad(r),rect) for z in r.get('spawn_warnings',[])) for rect in rects):return False
  for rect in rects:r['walls'].append(dict(id=g.next_id(),x=x,y=y,rect=rect,end=now+s['duration'],kind='grove'))
  _schedule(r,owner=p['id'],k=k,kind='healAreaTicks',at=now+1,end=now+s['duration'],interval=1,x=x,y=y,radius=radius,spec={**s,'heal':s['heal']/s['duration']})
 elif mode=='blink':
  if d<8:return False
  u,v=_unit(x-p['x'],y-p['y']);length=min(d,s['range']*METRE);x,y=p['x']+u*length,p['y']+v*length
  if not sight(p['x'],p['y'],x,y,radius=10) or block(x,y,10):return False
  p.update(x=x,y=y,vx=0,vy=0)
 elif mode=='decoy':
  if d>192*s['_rangeFactor'] or not sight(p['x'],p['y'],x,y):return False
  r.setdefault('v3_decoys',[]).append(dict(id=g.next_id(),x=x,y=y,owner=p['id'],radius=radius,end=now+s['duration']))
 elif mode=='echo':p['v3_echo']=s['echo'];x,y=p['x'],p['y']
 else:raise AssertionError('unhandled active V3 mode '+mode)
 p['hp']-=s.get('healthCost',0);p['cd'][k]=now+s['cd']
 vfx_life=s.get('delay',.24 if mode=='targetTicks' else 0)
 _effect(g,r,p,k,x,y,now,targets,radius=radius,vfxOrigin=vfx_origin,vfxPhase='charge' if vfx_life else 'cast',vfxLife=vfx_life or None,vfxHalfWidth=s.get('width'),**({'vfxLinks':links} if links else {}))
 return True

def damage_context(g,r,p):
 own=stats('dark:pulse',passive_rank(p,'dark:pulse'))['bonusDmg'] if passive_rank(p,'dark:pulse') else 0
 team=oath=0
 for q in g.members(r):
  if q['hp']<=0:continue
  distance=_distance(p,q)
  for key in ('light:banner','dark:oath'):
   rr=passive_rank(q,key)
   if not rr:continue
   s=effective_stats(q,key,rr,r)
   if distance<=s['radius']*METRE:
    if key=='light:banner':team=max(team,s['bonusDmg'])
    else:oath=max(oath,s['bonusDmg'])
 return own,team,oath

def damage_multiplier(g,r,p,m,now,context=None,gear_team=0):
 low=m['hp']<m['max']/3
 own,team,oath=damage_context(g,r,p) if context is None else context
 mark=m.get('v3_marks',{}).get(p['id']);extra=0
 if mark and mark[1]>0:extra=mark[0];mark[1]-=1
 bonus=(own if low else 0)+max(team,oath if low else 0,gear_team if PASSIVE_REBALANCE else 0)
 return 1+(min(PASSIVE_BALANCE['maxDamageBonus'],bonus) if PASSIVE_REBALANCE else bonus)/100,extra

def damage_passives(p,removed,now):
 if not p.get('tree_v3') or not removed:return
 rr=passive_rank(p,'dark:hunger')
 if rr and now>=p.get('v3_hunger_ready',0):
  s=stats('dark:hunger',rr);passive_heal(p,min(removed*HP_UNIT*s['life'],s['healCap']),now);p['v3_hunger_ready']=now+s['interval']

def weapon_proc(g,r,p,m,now):
 rr=passive_rank(p,'volt:step')
 if rr and now>=p.get('v3_weapon_ready',0) and m.get('hp',0)>0:
  s=stats('volt:step',rr);p['v3_weapon_ready']=now+s['interval'];_damage(g,r,p,'volt:step',s,[m],now);_effect(g,r,p,'volt:step',m['x'],m['y'],now,[m])

def _golem(g,r,p,k,s,now,dt,sight,block):
    group=r.setdefault('v3_companions',{})
    if p['id'] not in group:group[p['id']]={'x':p['x'],'y':p['y'],'owner':p['id'],'id':g.next_id(),'next':max(now,p.setdefault('v3_ready',{}).get(k,0)),'target':None,'last':None,'strike':0}
    q=group[p['id']]
    available=_mobs(r,p,now,radius=s['radius']*METRE,sight=sight)
    target=next((m for m in available if m['id']==q['target']),None)
    if target is None and available:target=next((m for m in available if m['id']!=q['last']),available[0]);q['target']=target['id']
    tx,ty=(target['x'],target['y']) if target else (p['x']-18,p['y']+8)
    dx,dy=_unit(tx-q['x'],ty-q['y']);length=min(max(0,math.hypot(tx-q['x'],ty-q['y'])-12),dt*100)
    nx,ny=q['x']+dx*length,q['y']+dy*length
    if not block(nx,ny,6) and radial(nx,ny,p['x'],p['y'],s['radius']*METRE+12):q.update(x=nx,y=ny)
    elif _distance(q,p)>s['radius']*METRE+16:
        dx,dy=_unit(p['x']-q['x'],p['y']-q['y']);nx,ny=q['x']+dx*min(dt*136,_distance(q,p)),q['y']+dy*min(dt*136,_distance(q,p))
        if not block(nx,ny,6):q.update(x=nx,y=ny)
    if target and now>=q['next'] and _distance(q,target)<25+mob_hit_pad(target) and sight(q['x'],q['y'],target['x'],target['y']):
        _damage(g,r,p,k,s,[target],now);q.update(next=now+s['interval'],last=target['id'],target=None,strike=now+.32);p.setdefault('v3_ready',{})[k]=q['next'];_effect(g,r,p,k,target['x'],target['y'],now,[target],companion=q['id'],vfxOrigin=(q['x'],q['y']),vfxPhase='impact')

def actors(r,peers,now):
    owners={p['id']:p for p in peers if p['hp']>0}
    companions=[{k:q[k] for k in ('id','owner','x','y')}|{'strike':max(0,q['strike']-now)} for q in r.get('v3_companions',{}).values() if q['owner'] in owners and passive_rank(owners[q['owner']],'earth:meteor')]
    auras=[]
    for p in peers:
        if p['hp']<=0:continue
        for k,s in learned(p,r):
            if k in ('fire:crown','ice:mist','volt:cloud','dark:silent','volt:ring','light:presence','light:banner','ice:veil','dark:oath'):
                auras.append(dict(owner=p['id'],x=p['x'],y=p['y'],skill=k,radius=s.get('radius',2.4)*METRE))
    return {'companions':companions,'auras':auras}

def tick(g,r,live,now,dt):
 from game import arena_sight,arena_block
 if not any(p.get('tree_v3') for p in live):return
 for p in g.members(r):
  if p.get('tree_v3'):reconcile_passives(g,p,r)
 base_sight=arena_sight(r);block=arena_block(r);owners={p['id']:p for p in live if p['hp']>0};peers=g.members(r)
 sight_cache={}
 def sight(x,y,xx,yy):
  key=(x,y,xx,yy)
  if key not in sight_cache:sight_cache[key]=base_sight(x,y,xx,yy)
  return sight_cache[key]
 aura_sources=[(q,s) for q in owners.values() for _,s in learned(q,r) if s['mode'] in ('teamResist','teamWard','teamPromise','healAura')]
 for p in live:
  p['v3_now']=now;p['v3_team_resist']=0;p['v3_resist_map']={}
  for k,s in learned(p,r):
   if s['mode']=='resist':p['v3_resist_map'][s['element']]=s['resist']
  if p['hp']<=0:continue
  near=[(q,s) for q,s in aura_sources if _distance(p,q)<=s['radius']*METRE]
  healrate=max([s['healRate'] for q,s in near if s['mode']=='healAura'] or [0])
  p['v3_team_resist']=max([s['resist'] for q,s in near if s['mode']=='teamResist'] or [0])
  for mode,key,condition in (('teamWard','v3_ward_ready',True),('teamPromise','v3_promise_ready',p['hp']<30)):
   if not condition or now<p.get(key,0):continue
   options=[(q,s) for q,s in near if s['mode']==mode]
   if options:
    q,s=max(options,key=lambda pair:(pair[1]['shield'],-pair[0]['id']))
    _shield(p,s['shield'],now,s.get('duration',s['interval']),(q['id'],s['id']))
    p[key]=now+s['interval'];_visual_once(r,p,s['id'],now,.8)
  teamheal=healrate;moss=passive_rank(p,'earth:moss') and now-p.get('v3_last_hit',0)>=3
  if moss:healrate+=stats('earth:moss',passive_rank(p,'earth:moss'))['healRate']
  if healrate:
   gained=passive_heal(p,(min(PASSIVE_BALANCE['passiveHealPerSecond'],healrate) if PASSIVE_REBALANCE else healrate)*dt,now)
   if gained:
    if moss:_visual_once(r,p,'earth:moss',now,1.1)
    if teamheal:_visual_once(r,p,'light:presence',now,1.1)
 for p in owners.values():
  ready=p.setdefault('v3_ready',{})
  for k,s in learned(p,r):
   mode=s['mode'];interval=s.get('interval',.4 if mode in ('trail','iceTrail') else 9999)
   if mode=='golem':_golem(g,r,p,k,s,now,dt,sight,block);continue
   if mode not in ('pulse','rotate','golem','meteors','trail','iceTrail') or now<ready.get(k,0):continue
   ready[k]=now+interval
   if mode in ('pulse','rotate','golem'):
    targets=_mobs(r,p,now,radius=s.get('radius',2.4)*METRE,sight=sight)
    if mode in ('rotate','golem'):
     if targets:
      previous=p.setdefault('v3_last_target',{}).get(k);chosen=next((m for m in targets if m['id']!=previous),targets[0]);p['v3_last_target'][k]=chosen['id'];targets=[chosen]
    elif s.get('count'):targets=targets[:s['count']]
    ratios=[1 if i<s.get('softCap',999) else .5 for i in range(len(targets))]
    _damage(g,r,p,k,s,targets,now,ratios);_effect(g,r,p,k,p['x'],p['y'],now,targets,radius=s.get('radius',2.4)*METRE,vfxPhase='pulse')
   elif mode=='meteors':
    targets=_mobs(r,p,now,radius=s['range']*METRE,sight=sight)[:s['count']]
    points=[(m['x'],m['y']) for m in targets]
    if points:_schedule(r,owner=p['id'],k=k,kind='meteors',at=now+s['delay'],points=points,radius=s['radius']*METRE,spec=s);[_effect(g,r,p,k,x,y,now,(),radius=s['radius']*METRE,warning=s['delay']) for x,y in points]
   elif mode in ('trail','iceTrail') and math.hypot(p.get('vx',0),p.get('vy',0))>5:
    _schedule(r,owner=p['id'],k=k,kind=mode,born=now,at=now,end=now+s.get('duration',s.get('trailTime',2.5)),interval=.2,x=p['x'],y=p['y'],radius=16*s['_radiusFactor'],spec=s,hit=set())
 if r.get('completed'):return
 _tick_poison(g,r,owners,now)
 if r.get('completed'):return
 events=r.get('skillv3_events',[]);r['skillv3_events']=[]
 for z in events:
  p=owners.get(z['owner']);k=z['k'];s=z['spec'];kind=z['kind']
  if p is None or (NODES[k]['passive'] and not passive_rank(p,k)):continue
  if z['at']>now:r['skillv3_events'].append(z);continue
  if kind in ('damage','echo','burn'):
   targets=[m for i in z['ids'] for m in r['mobs'] if m['id']==i and m['hp']>0];ratios=z.get('ratios')
   if k=='dark:black' and ratios:ratios=[ratios[z['ids'].index(m['id'])] for m in targets]
   _damage(g,r,p,k,s,targets,now,ratios)
   for m in targets[:5]:_visual(r,p,'dark:double' if kind=='echo' else k,m['x'],m['y'],now,[m])
  elif kind=='areaTicks':
   targets=_mobs(r,p,now,z['x'],z['y'],z['radius'],sight);last=z['at']+z.get('interval',1)>z['end'];_damage(g,r,p,k,{**s,'freeze':s.get('freeze',0) if last else 0},targets,now)
   _visual(r,p,k,z['x'],z['y'],now,targets,phase='tick',radius=z['radius'])
  elif kind in ('healAreaTicks','healTargetTicks'):
   targets=_peers(g,r,p,z['x'],z['y'],z['radius']) if kind=='healAreaTicks' else [q for q in owners.values() if q['id'] in z['ids']]
   for q in targets:
    before=q['hp'];_heal(g,r,p,q,s['heal'],now)
    if q['hp']>before:_visual(r,p,k,q['x'],q['y'],now,[q],phase='tick')
  elif kind=='revive':
   q=next((q for q in peers if q['id'] in z['ids'] and q['hp']<=0 and _distance(q,p)<=160*s['_rangeFactor'] and sight(p['x'],p['y'],q['x'],q['y'])),None)
   if q:
    q.update(hp=s['revive'],battle_downed=False,inv=now+2,shield=0,slow_until=0,mx=0,my=0,vx=0,vy=0,message='revived')
    _visual(r,p,k,q['x'],q['y'],now,[q])
  elif kind=='meteors':
   targets=[]
   for x,y in z['points']:
    for m in _mobs(r,p,now,x,y,z['radius'],sight):
     if m not in targets:targets.append(m)
   _damage(g,r,p,k,s,targets,now)
   for x,y in z['points']:_visual(r,p,k,x,y,now,radius=z['radius'])
  elif kind=='poisonCloud':
   if now>z['end']+1e-6:continue
   if not z['landed']:
    z['landed']=True;_visual(r,p,k,z['x'],z['y'],now,phase='impact',radius=z['radius'])
   for m in _mobs(r,p,now,z['x'],z['y'],z['radius'],sight):
    if m['id'] in z['hit']:continue
    z['hit'].add(m['id'])
    if _poison(r,p,k,m,now,s):_visual(r,p,k,m['x'],m['y'],now,[m],phase='tick',radius=18)
  elif kind=='burnTicks':
   targets=[m for m in r['mobs'] if m['id'] in z['ids'] and m['hp']>0];_damage(g,r,p,k,s,targets,now)
   for m in targets[:5]:_visual(r,p,k,m['x'],m['y'],now,[m],phase='tick')
  elif kind in ('trail','iceTrail','firewall'):
   targets=_mobs(r,p,now,z['x'],z['y'],z['radius']+8,sight)
   if kind=='firewall':targets=[m for m in targets if (abs(m['y']-z['y'])<=8+mob_hit_pad(m) if z['dx'] else abs(m['x']-z['x'])<=8+mob_hit_pad(m))]
   for m in targets:
    if kind=='iceTrail':
     _slow(m,s['slow'],now+.4,now)
     if m.get('v3_trail_freeze',0)<=now and not m['boss']:
      g.freeze_mob(m,s['freeze'],now);m.pop('ranged_aim',None);m.pop('elite_aim',None);m['v3_trail_freeze']=now+s['freezeCD']
    elif m['id'] not in z['hit']:
     z['hit'].add(m['id']);burns=m.setdefault('v3_burn_until',{});key=(p['id'],k)
     if burns.get(key,0)<=now:
      burns[key]=now+s['burn'];_schedule(r,owner=p['id'],k=k,kind='burnTicks',at=now+.5,end=now+s['burn'],interval=.5,ids=[m['id']],spec={**s,'damage':s['damage']*.5/s['burn']})
     elif kind=='trail':
      burns[key]=now+s['burn']
      for e in events+r['skillv3_events']:
       if e.get('kind')=='burnTicks' and e.get('k')==k and e.get('owner')==p['id'] and m['id'] in e.get('ids',[]):e['end']=max(e['end'],burns[key])
  if r.get('completed'):return
  if z.get('interval') and z['at']+z['interval']<=z['end']+1e-6:z['at']+=z['interval'];r['skillv3_events'].append(z)
 r['v3_decoys']=[q for q in r.get('v3_decoys',[]) if q['end']>now and q['owner'] in owners]
 r['v3_companions']={i:q for i,q in r.get('v3_companions',{}).items() if i in owners and passive_rank(owners[i],'earth:meteor')>0}

def zones(r,now):
 result=[]
 for z in r.get('skillv3_events',[]):
  if z['kind'] in ('trail','iceTrail','firewall','areaTicks','healAreaTicks'):
   result.append(dict(kind=z['kind'],skill=z['k'],owner=z['owner'],x=z['x'],y=z['y'],radius=z['radius'],end=z['end']-r['start'],**({'dx':bool(z['dx'])} if z['kind']=='firewall' else {'start':z.get('born',z['end']-z['spec'].get('trailTime',2.5))-r['start']} if z['kind']=='iceTrail' else {})))
  elif z['kind']=='poisonCloud' and z['born']<=now<z['end']:
   result.append(dict(kind='poisonCloud',skill=z['k'],owner=z['owner'],x=z['x'],y=z['y'],radius=z['radius'],end=z['end']-r['start']))
  elif z['kind']=='meteors':
   for x,y in z['points']:result.append(dict(kind='meteorWarning',skill=z['k'],owner=z['owner'],x=x,y=y,radius=z['radius'],end=z['at']-r['start']))
 # Authoritative per-mob status snapshot survives reconnect and never inherits
 # five-point visual packet truncation. Merge only visuals across casters.
 for m in r['mobs']:
  if m['hp']<=0:continue
  statuses=[(owner,z) for owner,z in m.get('v3_poison',{}).items() if z['end']>now]
  if statuses:
   owner,z=max(statuses,key=lambda pair:(pair[1]['end'],-pair[0]))
   result.append(dict(kind='poison',skill=z['k'],owner=owner,mob=m['id'],x=m['x'],y=m['y'],radius=18,end=z['end']-r['start']))
 for q in r.get('v3_decoys',()):
  if q['end']>now:result.append(dict(kind='decoy',skill='dark:mirror',owner=q['owner'],x=q['x'],y=q['y'],radius=24,end=q['end']-r['start']))
 return result


def reset_player(p):
    for k in list(p):
        if k.startswith('v3_'):p.pop(k,None)
