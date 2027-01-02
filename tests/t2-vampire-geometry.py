"""T2 body compatibility, actual online mob snapshots and collision; no saved data."""
import random,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import Game,DREAMS,arena_block,arena_sight,blocked,wave_count,wave_interval,boss_health
from mob_geometry import mob_body_scale,mob_body_radius,mob_hit_pad,spawn_body_pad
from skill_tree_v3 import _mobs
from inventory import _in_reach
d=next(d for d in DREAMS if d['id']=='bat-dream')
def make_round(flag,peer=None):
    clock=[100.]
    g=Game(clock=lambda:clock[0],rng=random.Random(17),db_path=None)
    base=dict(approvedArtUi=1,bossUi=1,expansionUi=1,rangedUi=1,hazardUi=1)
    with g.cond:
        _,j=g.join(dict(base,vampireBodyUi=flag))
        p=g.players[j['token']];p.update(x=d['x'],y=d['y'])
        if peer is not None:
            _,k=g.join(dict(base,vampireBodyUi=peer));q=g.players[k['token']];q.update(x=d['x']+1,y=d['y'])
        g.enter(p,clock[0]);r=g.rooms[p['room']]
    return g,p,r,clock
for flag,peer,scale in [(1,None,1.5),(0,None,1),(1,0,1),(1,1,1.5)]:
    g,p,r,clock=make_round(flag,peer)
    with g.cond:
        assert spawn_body_pad(r)==(3.5 if scale==1.5 else 0)
        x,y=next((x,y) for x in range(-380,580,24) for y in range(-500,1020,24) if all(not blocked(x+i,y,30) for i in (0,24,53,80)))
        p.update(x=x,y=y,hp=100,inv=0,shield=0)
        # Generate the real role assignment and T2 variants rather than inventing a mob record.
        v=[g.make_mob(r,p,False,5,clock[0]) for _ in range(100)]
        elite=[m for m in v if m.get('elite')]
        assert elite and any(m['theme']=='bat' for m in elite) and any(m['theme']=='hand' for m in elite)
        assert all(mob_body_scale(m)==scale for m in elite)
        assert all(mob_body_scale(m)==1 for m in v if not m.get('elite'))
        m=elite[0];b=g.make_mob(r,p,True,5,clock[0])
        assert b['variant']=='candy' and mob_body_radius(b)==7
        before=(m['hp'],m['s'],m['max']);assert mob_body_radius(m)==7*scale and mob_hit_pad(m)==7*(scale-1)
        s=g.mob_snapshot(r,m,clock[0]);assert s.get('vampireBodyScale',1)==scale
        assert g.mob_snapshot(r,b,clock[0]).get('vampireBodyScale',1)==1
        for z in v:
            if not z.get('elite'):assert g.mob_snapshot(r,z,clock[0]).get('vampireBodyScale',1)==1
        m.update(x=x+53,y=y);r['mobs']=[m]
        assert bool(_mobs(r,p,clock[0],radius=50))==(scale==1.5)
        assert bool(_in_reach(r,p,50,arena_sight(r),clock[0]))==(scale==1.5)
        assert (m['hp'],m['s'],m['max'])==before
        assert all(not blocked(m['x'],m['y'],mob_body_radius(m)) for m in r['mobs'])
        r.update(mobs=[],walls=[],spawn=clock[0]+1.5);g.prepare_spawn_wave(r,[p],1,5,clock[0])
        marks={(z['x'],z['y']) for z in r['spawn_warnings']};assert marks
        assert all(not arena_block(r)(xx,yy,13+spawn_body_pad(r),[]) for xx,yy in marks)
        g.release_spawn_wave(r,[p],5,r['spawn']);assert {(m['x'],m['y']) for m in r['mobs']}==marks
# Exact wave count, interval, boss HP, mob role HP/speed with old and new capability.
old,p0,r0,_=make_round(0);new,p1,r1,_=make_round(1)
with old.cond,new.cond:
    assert [(wave_count(r0,1,w),wave_interval(r0,1,w),boss_health(r0,1)) for w in range(1,6)]==[(wave_count(r1,1,w),wave_interval(r1,1,w),boss_health(r1,1)) for w in range(1,6)]
    a=[old.make_mob(r0,p0,False,5,100.) for _ in range(40)]
    b=[new.make_mob(r1,p1,False,5,100.) for _ in range(40)]
    assert [(m['theme'],m['role'],m['hp'],m['s'],m['max']) for m in a]==[(m['theme'],m['role'],m['hp'],m['s'],m['max']) for m in b]
print('PASS T2 actual spawned elites only: body radius 7→10.5, V3/gear edge hit, warning placement, snapshots, all-old/mixed/new compatibility; exact HP/speed/wave/boss budget unchanged')
