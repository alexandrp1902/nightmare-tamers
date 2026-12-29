#!/usr/bin/env python3
"""All seven dreams, 5 wave minutes and 1/2/5/10-player party balance."""
import collections,json,math,random,re,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import Game,DREAMS,DREAM_TIERS,BALANCE,role_stats,wave_count,wave_interval,boss_health,SPAWN_WARNING_TIME,DURATION
from game import scaled_boss_damage
root=Path(__file__).resolve().parents[1]
client=(root/'client/index.html').read_text()
assert json.loads(re.search(r'const PROGRESSION_BALANCE=(\{.*?\});',client).group(1))==BALANCE
units=BALANCE['hpPointsPerUnit']
ordered=sorted(DREAMS,key=lambda d:DREAM_TIERS[d['id']])
for party in (1,2,5,10):
    previous_pressure=[0]*5;previous_boss=0
    for d in ordered:
        profile=dict(dream=d,ranged_ui=True)
        stats=[]
        for wave in range(1,6):
            roles=collections.Counter()
            hp_by={}
            for i in range(1000):
                role,hp=role_stats(profile,wave)
                roles[role]+=1;hp_by[role]=hp
            assert abs(roles['ranged']/1000-BALANCE['tiers'][DREAM_TIERS[d['id']]-1]['ranged']/100)<=.003
            assert roles['elite']==0 if wave<3 else abs(roles['elite']/1000-BALANCE['tiers'][DREAM_TIERS[d['id']]-1]['elite']/100)<=.004
            pressure=wave_count(profile,party,wave)*sum(roles[r]*hp_by[r] for r in hp_by)/1000/wave_interval(profile,party,wave)
            assert pressure>previous_pressure[wave-1],(party,d['id'],wave,pressure)
            previous_pressure[wave-1]=pressure
            stats.append((wave_count(profile,party,wave),round(wave_interval(profile,party,wave),2)))
        b=boss_health(profile,party)
        assert b>previous_boss;previous_boss=b
        # Real server join / room / telegraphed spawn / timed boss.
        now=[100.];g=Game(clock=lambda:now[0],rng=random.Random(27))
        with g.cond:
            peers=[]
            for _ in range(party):
                status,q=g.join(dict(bossUi=1,expansionUi=1,schoolUi=1,rangedUi=1))
                assert status==200
                p=g.players[q['token']];p.update(x=d['x'],y=d['y']);peers.append(p)
            leader=peers[0];g.enter(leader,now[0]);r=g.rooms[leader['room']]
            assert r['dream']['id']==d['id']
            now[0]=r['spawn']-SPAWN_WARNING_TIME+.001;g.combat(r,now[0],0)
            planned=len(r.get('spawn_warnings',[]))
            assert 0<planned<=stats[0][0],(d['id'],party,planned)
            now[0]=r['spawn']+.001;g.combat(r,now[0],0)
            assert len(r['mobs'])==planned
            assert all(m['hp']>0 for m in r['mobs'])
            now[0]=r['start']+DURATION
            for p in peers:p['seen']=now[0]
            g.combat(r,now[0],0)
            assert r['boss'] and len(r['mobs'])==1 and abs(r['mobs'][0]['hp']-b)<1e-8
            boss=r['mobs'][0]
            # Actual boss attack generation with safe existing geometries.
            for _ in range(3):
                r['warnings']=[]
                g.add_warnings(r,boss,leader,now[0])
                assert r['warnings'],(d['id'],party)
                assert all(z['at']-now[0]>=1.0 and 0<z['damage']<=26 for z in r['warnings'])
        print(f"{d['id']:15} p{party:2}  waves={stats}  boss={round(b*units)} HP  first={planned}")
assert wave_count(dict(dream=ordered[0]),1,5)==3
assert wave_interval(dict(dream=ordered[0]),1,5)==4.2
print('PASS: 28 actual rooms, 140 wave configurations, role mixes, increasing expected pressure, locked party boss HP, telegraphs, client/server parity')
