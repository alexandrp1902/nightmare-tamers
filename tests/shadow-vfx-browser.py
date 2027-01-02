#!/usr/bin/env python3
"""Disposable, actual canvas frames from V3 solo cast and server-generated co-op DTOs.
Uses a local-only browser/server, blocks all external requests/music, no player data.
Requires Chromium and Python playwright/Pillow/numpy. Run with optional --baseline-ref.
"""
import hashlib,argparse,base64,functools,io,json,os,random,subprocess,sys,threading
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'server'))
from game import Game,DREAMS,arena_sight,arena_block
import skill_tree_v3 as v
DARK=[k for k,n in v.NODES.items() if k.startswith('dark:') and not n['passive']]
assert len(DARK)==16
PASSIVES=[k for k,n in v.NODES.items() if k.startswith('dark:') and n['passive']]
assert len(PASSIVES)==5

def fixtures():
 clock=[100.]
 g=Game(clock=lambda:clock[0],rng=random.Random(27),db_path=None)
 with g.cond:
  _,j=g.join(dict(school='dark',progression=True,skillTreeV3Ui=1,darkSkillsRevision=1,bossUi=1));p=g.players[j['token']]
  g.select_starter_skills(p,v.roots('dark')[:3])
  d=DREAMS[0];p.update(x=d['x'],y=d['y']);g.enter(p,100.)
  r=g.rooms[p['room']]
  _,qj=g.join(dict(school='light',progression=True,skillTreeV3Ui=1,darkSkillsRevision=1));q=g.players[qj['token']];q['room']=r['id']
  sight=arena_sight(r);block=arena_block(r)
  x,y=next((x,y) for x in range(-200,300,25) for y in range(-250,340,25) if not block(x,y,55,[]) and not block(x+65,y,30,[]) and sight(x,y,x+65,y))
  result={}
  for rank in (1,5):
   for k in DARK:
    p.update(x=x,y=y,hp=100,cd={},deck=[k,None,None,None],ranks={k:{'power':rank,'haste':0}},v3_echo=0,v3_ready={})
    q.update(x=x+25,y=y+10,hp=0 if k=='dark:debt' else 50,inv=0,shield=0)
    r.update(completed=False,warnings=[],fx=[],walls=[],skillv3_events=[],v3_visual_packets=[],v3_decoys=[],v3_revive_ready=0)
    m=dict(id=123,x=x+50,y=y,hp=100,max=100,boss=False,slow=0,theme='spider',phase=0);r['mobs']=[m]
    assert v.cast(g,r,p,k,dict(x=x+50,y=y,target=123,ally=q['id']),101.),k
    packet=r['fx'][-1].copy()
    assert packet['spell']==k
    assert packet['vfxOrigin']==(x,y),k
    if k=='dark:debt':
     assert q['hp']==0 and packet['vfxPhase']=='charge'
     v.tick(g,r,[p,q],102.9,.1);assert q['hp']==0
     v.tick(g,r,[p,q],103.1,.1);assert q['hp']>0
     impact=v.visuals(r,103.1)[-1];assert impact['spell']==k and impact['vfxPhase']=='impact'
    elif k in ('dark:sticky','dark:stinkbomb'):
     v.tick(g,r,[p,q],102.1,.1)
     impact=v.visuals(r,102.1)[-1];assert impact['spell']==k and impact['vfxPhase']=='tick'
    elif k=='dark:double':
     p['ranks']['dark:bite']={'power':rank,'haste':0};p['deck'][1]='dark:bite'
     assert v.cast(g,r,p,'dark:bite',dict(x=x+50,y=y,target=123),101.1)
     before=m['hp'];v.tick(g,r,[p,q],101.4,.1);assert m['hp']<before
     impact=next(f for f in v.visuals(r,101.4) if f['spell']==k and f['vfxPhase']=='impact')
    else: impact=None
    result[(rank,k)]=dict(spot=[x,y],packet=packet,impact=impact,mob=[m['x'],m['y'],m['hp']],player=[p['x'],p['y'],p['hp']],zones=v.zones(r,101.1))
 return result

class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass

def decode(s):return Image.open(io.BytesIO(base64.b64decode(s.split(',')[1]))).convert('RGB')
def pixels(a,b):
 d=np.abs(np.asarray(a,dtype=np.int16)-np.asarray(b,dtype=np.int16))
 return dict(changed=int((d.max(2)>=12).sum()),strong=int((d.max(2)>=40).sum()),peak=int(d.max()),sum=int(d.sum()))

# Real game global names, matching existing solo fixture. Capture the same exact
# world and time with only the V3 renderer disabled in the comparison frame.
BODY="""({k,rank,route,fixture,phase,dt})=>{
 const S=NightmareSkillV3Solo,n=V3.nodes[k],A=bounds;
 mode='play';twilight=1;activeDream={id:dreamSites[0].id};boss=null;soloWon=false;net=null;
 mage='dark';S.reset();t=100;cd={};walls=[];fx=[];marks=[];drops=[];essence=[];ranks={[k]:{power:rank,haste:0}};slots=[k,null,null,null];target=123;
 const spot=fixture.spot;player.x=spot[0];player.y=spot[1];player.hp=100;
 mobs=[{id:123,x:spot[0]+50,y:spot[1],hp:100,max:100,boss:false,theme:'spider',s:0,phase:0}];
 let ok,baseT=100;
 if(route==='solo'){
   fire(k,{x:spot[0]+50,y:spot[1]});ok=cd[k]>100;
 }else{
   const f=phase==='cast'?fixture.packet:fixture.impact;
   if(!f)throw Error('missing DTO '+k);
   t=f.at;baseT=t;
   player.x=fixture.player[0];player.y=fixture.player[1];player.hp=fixture.player[2];
   mobs[0].x=fixture.mob[0];mobs[0].y=fixture.mob[1];mobs[0].hp=fixture.mob[2];
   S.onlineEffect(f);ok=true;
   // Reproduce real sustained zone painting using the canonical server DTO.
   if(fixture.zones?.length)S.onlineZones(fixture.zones,{companions:[],auras:[]})
 }
 if(!ok)throw Error('cast failed '+k);
 t=baseT+dt;
 const painter=S.paintEffects,fields=S.paint;
 if(route==='online'&&fixture.zones?.length)S.paint=()=>{net={s:{me:{id:999},activePassives:[]}};try{fields()}finally{net=null}};
 draw();const a=c.toDataURL();
 S.paintEffects=()=>{};S.paint=()=>{};try{draw()}finally{S.paintEffects=painter;S.paint=fields}
 const b=c.toDataURL();net=null;
 return {a,b,applied:true,health:mobs[0]?.hp,playerHP:player.hp,xy:[player.x,player.y],camera:[cam.x,cam.y,cam.span,cam.high],size:[c.width,c.height]};
}"""

PASSIVE_BODY="""({k,spot,route,phase,dt})=>{
 const S=NightmareSkillV3Solo;
 mode='play';twilight=1;activeDream={id:dreamSites[0].id};boss=null;soloWon=false;net=null;
 mage='dark';S.reset();t=100;cd={};walls=[];fx=[];marks=[];drops=[];essence=[];
 ranks={[k]:{power:5,haste:0}};slots=[k,null,null,null];target=123;
 player.x=spot[0];player.y=spot[1];player.hp=20;
 mobs=[{id:123,x:spot[0]+15,y:spot[1],hp:30,max:100,boss:false,theme:'spider',s:0,phase:0}];
 if(route==='solo'){
   if(!S.setPassive(k,true))throw Error('activation failed '+k);
   if(phase==='pulse'){t=101;S.gearDamage(mobs[0],1);S.tick(.1)}
   if(phase==='stop'){t=101;if(!S.setPassive(k,false))throw Error('deactivation failed '+k)}
 }else{
   if(phase==='activation')S.passiveVisual(k,true,42);
   else if(phase==='stop')S.passiveVisual(k,false,42);
   else S.onlineEffect({spell:k,at:t,caster:42,x:player.x,y:player.y,ox:player.x,oy:player.y,radius:25,vfxPhase:'pulse',vfxPoints:[[mobs[0].x,mobs[0].y]]});
   S.onlineZones([],{companions:[],auras:['dark:silent','dark:oath'].includes(k)&&phase!=='stop'?[{skill:k,owner:42,x:player.x,y:player.y,radius:54}]:[]});
 }
 t+=dt;
 const painter=S.paintEffects,fields=S.paint;
 if(route==='online')S.paint=()=>{net={s:{me:{id:999},activePassives:[]}};try{fields()}finally{net=null}};
 draw();const a=c.toDataURL();
 S.paintEffects=()=>{};S.paint=()=>{};try{draw()}finally{S.paintEffects=painter;S.paint=fields}
 const b=c.toDataURL();net=null;
 return {a,b,health:mobs[0]?.hp,playerHP:player.hp};
}"""
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--out',required=True,type=Path);ap.add_argument('--baseline-ref');a=ap.parse_args()
 a.out.mkdir(parents=True,exist_ok=True);data=fixtures()
 srv=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT/'client')));threading.Thread(target=srv.serve_forever,daemon=True).start()
 url=f'http://127.0.0.1:{srv.server_port}'
 modes=['candidate']+(['baseline'] if a.baseline_ref else [])
 records=[];images={};passive={}
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=os.environ.get('CHROME_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-gpu','--mute-audio','--disable-background-networking'])
  for variant in modes:
   page=browser.new_page(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True)
   errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.add_init_script('window.requestAnimationFrame=()=>0;let seed=246117;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)')
   src=subprocess.check_output(['git','show',f'{a.baseline_ref}:client/skill-tree-v3-vfx.js'],cwd=ROOT) if variant=='baseline' else None
   def route(r):
    req=r.request.url
    if not req.startswith(url) or any(s in req for s in ('nightmare-music.js','nightmare-audio.js','nightmare-sfx.js','/audio/','.mp3','.wav','.ogg','.m4a')):r.abort()
    elif src and 'skill-tree-v3-vfx.js?' in req:r.fulfill(body=src,content_type='application/javascript; charset=utf-8')
    else:r.continue_()
   page.route('**/*',route);page.goto(url,wait_until='load')
   page.wait_for_function("typeof fire==='function' && !!NightmareSkillV3Solo && !!NightmareVfxV3")
   page.wait_for_timeout(1100)
   page.evaluate("begin(300)")
   for rank in (1,5):
    for k in DARK:
     for route_name in (['online'] if k=='dark:debt' else ['solo','online']):
      phases=(['cast','impact'] if k in ('dark:debt','dark:double') else ['cast','tick'] if k=='dark:sticky' else ['cast']) if route_name=='online' else ['cast']
      for phase in phases:
       best=None;bestim=None;previous=None;motion=0
       for dt in (.05,.17,.29):
        out=page.evaluate(BODY,dict(k=k,rank=rank,route=route_name,fixture=data[(rank,k)],phase=phase,dt=dt))
        im,empty=decode(out['a']),decode(out['b']);stats=pixels(im,empty)
        residual=np.asarray(im,dtype=np.int16)-np.asarray(empty,dtype=np.int16)
        if previous is not None:motion=max(motion,int((np.abs(residual-previous).max(2)>=12).sum()))
        previous=residual
        if best is None or stats['strong']>best['strong']:best=stats|dict(dt=dt,health=out['health'],playerHP=out['playerHP'],xy=out['xy']);bestim=im
       assert best['changed']>0,(variant,k,route_name,phase,best)
       if variant=='candidate':
        assert best['strong']>=120,(k,rank,route_name,phase,best)
        assert motion>=30,(k,rank,route_name,phase,'static',motion)
       records.append(dict(variant=variant,k=k,rank=rank,route=route_name,phase=phase,motion=motion,**best))
       if rank==5 and route_name=='online' and phase=='cast':images[(variant,k)]=bestim
   for k in PASSIVES:
    for route_name in ('solo','online'):
     for phase in ('activation','pulse','stop'):
      for dt in (.05,.17,.29):
       out=page.evaluate(PASSIVE_BODY,dict(k=k,spot=data[(1,DARK[0])]['spot'],route=route_name,phase=phase,dt=dt))
       im,empty=decode(out['a']),decode(out['b'])
       residual=np.asarray(im,dtype=np.int16)-np.asarray(empty,dtype=np.int16)
       key=(k,route_name,phase,dt)
       passive[(variant,*key)]=(hashlib.sha256(residual.tobytes()).hexdigest(),pixels(im,empty),out['health'],out['playerHP'])
   assert not errors,errors
   page.close()
  browser.close()
 srv.shutdown()
 (a.out/'records.json').write_text(json.dumps(records,indent=2))
 # real screenshot tiles, without adding any text inside the actual playfield.
 W,H=1240,1310;thumb=(150,190)
 canvas=Image.new('RGB',(W,H),'#121827');draw=ImageDraw.Draw(canvas)
 font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',17)
 title=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',24)
 draw.text((15,8),'ТЬМА: реальные кадры заклинаний, ранг 5, 16 активных навыков',font=title,fill='#f3e7ff')
 for i,k in enumerate(DARK):
  col,row=i%5,i//5;xx=10+col*246;yy=50+row*313
  name=v.NODES[k]['name'];draw.text((xx,yy),name,font=font,fill='#ffeaff')
  for j,variant in enumerate(reversed(modes)):
   # Portrait world frame: crop central combat area around target/player.
   im=images[(variant,k)];w,h=im.size;im=im.crop((int(w*.31),int(h*.27),int(w*.79),int(h*.73)))
   im.thumbnail((118,250));canvas.paste(im,(xx+j*120,yy+29))
   draw.text((xx+j*120,yy+286),'До' if variant=='baseline' else 'После',font=font,fill='#d1c2ee')
 canvas.save(a.out/'shadow-comparison.png')
 print('PASS',len(records),'rank/route/phase canvas records; source game cast and real server DTOs; errors=0')
 if len(modes)==2:
  old={(x['k'],x['rank'],x['route'],x['phase']):x for x in records if x['variant']=='baseline'}
  for new in (x for x in records if x['variant']=='candidate'):
   before=old[(new['k'],new['rank'],new['route'],new['phase'])]
   assert [before['health'],before['playerHP'],before['xy']]==[new['health'],new['playerHP'],new['xy']],new
  print('PASS all candidate gameplay snapshots identical to baseline')
  for key,value in passive.items():
   if key[0]=='candidate':
    assert value==passive[('baseline',*key[1:])],(key,value,passive[('baseline',*key[1:])])
  (a.out/'passive-parity.json').write_text(json.dumps([dict(variant=k[0],skill=k[1],route=k[2],phase=k[3],dt=k[4],residual_sha256=z[0],metrics=z[1],mob_hp=z[2],player_hp=z[3]) for k,z in passive.items()],indent=2))
  print('PASS',len(passive)//2,'passive activation/pulse/stop snapshots exactly identical across five passives, both routes')
  print('median strong pixels before/after',*[round(float(np.median([x['strong'] for x in records if x['variant']==v]))) for v in reversed(modes)])
if __name__=='__main__':main()
