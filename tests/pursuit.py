#!/usr/bin/env python3
"""Pursuit roles, short predictions, patrol hysteresis and party split."""
import math
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from game import Game

game=Game()
room={'walls':[]}
def open_ground(x,y,r=8,walls=()): return False
def all_visible(x,y,xx,yy,walls=(),r=3): return True
def barrier(x,y,r=8,walls=()): return x>225
def mob(i,role,x=0,y=0): return dict(id=i,pursuit_role=role,x=x,y=y,home_x=0,home_y=0)
player=dict(id=1,x=160,y=0,vx=132,vy=0)
mobs=[mob(i,i) for i in range(5)]
plan=lambda m,p,now=3.,blocked=open_ground,visible=True: game.pursuit(room,m,p,math.hypot(m['x']-p['x'],m['y']-p['y']),visible,now,blocked,all_visible)
results=[plan(m,player)[0] for m in mobs]
assert results[:2]==[player,player]
assert 220<results[2]['x']<=232 and results[2]['y']==0
assert results[3]['x']>160 and results[3]['y']<0<results[4]['y']
assert plan(mobs[2],player,blocked=barrier)[0]==player
assert [plan(m,dict(player,vx=0))[0]['x'] for m in mobs]==[160]*5
assert all(plan(m,dict(player,x=42))[0]['x']==42 for m in mobs)
laggard=mob(15,4,x=125)
goal,patrol=plan(laggard,dict(player,x=690))
assert patrol and goal=={'x':0,'y':0}
laggard.update(x=10,y=0)
goal,patrol=plan(laggard,dict(player,x=660),now=10.)
assert patrol and 45<math.hypot(goal['x'],goal['y'])<60
assert plan(laggard,dict(player,x=305),now=11.)[1], 'stay in sector through the large re-entry gap'
goal,patrol=plan(laggard,dict(player,x=130),now=12.)
assert not patrol
ally=dict(player,id=2,x=180,y=10)
assert game.pursuit_target(mob(0,0),[player,ally]) is player
assert game.pursuit_target(mob(3,3),[player,ally]) is ally
assert game.pursuit_target(mob(3,3),[player,dict(ally,x=300)]) is player
print('PASS server direct, intercept and flank roles, player re-target, wall fallback, regrouping and sector patrol')

