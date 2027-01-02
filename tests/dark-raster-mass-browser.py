"""Actual 390x844 offline/online game canvas: 90 statuses and authored drawImage frames.
Server fixtures are in-memory, local loopback, no real players/network.
"""
from pathlib import Path
import argparse,functools,threading,os,sys,json,random
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'server'))
import game as gm,skill_tree_v3 as v
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
def fixture():
 clock=[100.]
 g=gm.Game(clock=lambda:clock[0],rng=random.Random(27),db_path=None)
 with g.cond:
  _,j=g.join(dict(school='dark',progression=True,skillTreeV3Ui=1,darkSkillsRevision=1));p=g.players[j['token']]
  g.select_starter_skills(p,v.roots('dark')[:3]);d=gm.DREAMS[0];p.update(x=d['x'],y=d['y']);g.enter(p,100.);r=g.rooms[p['room']]
  sight,block=gm.arena_sight(r),gm.arena_block(r);x,y=next((x,y) for x in range(-200,300,25) for y in range(-250,340,25) if not block(x,y,55,[]) and not block(x+65,y,40,[]) and sight(x,y,x+65,y))
  def mobs():return [dict(id=1000+i,x=x+25+i%10*4,y=y-16+i//10*4,hp=100,max=100,boss=False,slow=0,theme='spider',phase=0) for i in range(90)]
  def reset(k):
   p.update(x=x,y=y,hp=100,cd={},deck=[k,None,None,None],ranks={k:{'power':5,'haste':0}},v3_echo=0,v3_ready={},v3_active_passives=set())
   r.update(completed=False,warnings=[],fx=[],walls=[],skillv3_events=[],v3_visual_packets=[],v3_decoys=[],mobs=mobs(),orbs=[],kills=0)
  reset('dark:black');assert v.cast(g,r,p,'dark:black',dict(x=x+45,y=y),101.)
  curse=dict(packet=r['fx'][-1].copy(),mobs=[dict(m) for m in r['mobs']]);assert len(curse['packet']['vfxLinks'])==90 and all(m['hp']<100 for m in r['mobs'])
  reset('dark:stinkbomb');assert v.cast(g,r,p,'dark:stinkbomb',dict(x=x+45,y=y),101.)
  cast=r['fx'][-1].copy();clock[0]=101.55;v.tick(g,r,[p],101.55,.1)
  for i,m in enumerate(r['mobs']):m.update(x=x+105+i%10*9,y=y-34+i//10*8)
  clock[0]=102.55;v.tick(g,r,[p],102.55,.1)
  snap=g.state(p);zones=snap['room']['skillV3Zones'];assert len([z for z in zones if z['kind']=='poison'])==90
  return dict(spot=[x,y],curse=curse,cast=cast,mobs=[{k:m[k] for k in ('id','x','y','hp','max')} for m in r['mobs']],zones=zones,elapsed=snap['room']['elapsed'],health=[m['hp'] for m in r['mobs']])
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--out',type=Path,required=True);a=ap.parse_args();a.out.mkdir(parents=True,exist_ok=True)
 f=fixture();srv=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT/'client')));threading.Thread(target=srv.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{srv.server_port}'
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-gpu','--mute-audio','--disable-background-networking'])
  page=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.add_init_script('window.requestAnimationFrame=()=>0;let seed=246117;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)')
  page.route('**/*',lambda r:r.abort() if not r.request.url.startswith(url) or any(s in r.request.url for s in ('nightmare-music.js','nightmare-audio.js','nightmare-sfx.js','/audio/','.mp3','.wav','.ogg','.m4a')) else r.continue_())
  page.goto(url,wait_until='load');page.wait_for_function("typeof fire==='function'&&!!NightmareSkillV3Solo&&Object.values(NightmareVfxV3.darkMediaLoaded()).length===4&&Object.values(NightmareVfxV3.darkMediaLoaded()).every(Boolean)");page.evaluate("begin(300)")
  result=page.evaluate("""f=>{
    const S=NightmareSkillV3Solo,rawDraw=CanvasRenderingContext2D.prototype.drawImage,records=[];
    let route,part,draws=[];
    CanvasRenderingContext2D.prototype.drawImage=function(img,...args){if(img?.src?.includes('/dark-raster-art/')){const m=this.getTransform();draws.push({file:img.src.split('/').at(-1),frame:[args[0],args[1]],x:m.e,y:m.f,part});}return rawDraw.call(this,img,...args)};
    const paint=S.paint,effects=S.paintEffects;
    S.paint=()=>{part='field';if(route==='online'){net={s:{me:{id:999},activePassives:[]}};try{paint()}finally{net=null}}else paint();part=null};
    S.paintEffects=()=>{part='effect';effects();part=null};
    mode='play';twilight=1;activeDream={id:dreamSites[0].id};boss=null;soloWon=false;mage='dark';
    const [x,y]=f.spot;
    const plain=(m)=>({id:m.id,x:m.x,y:m.y,hp:m.hp,max:m.max,boss:false,theme:'spider',phase:0,s:0});
    const setup=(k)=>{S.reset();net=null;t=100;cd={};walls=[];fx=[];marks=[];drops=[];essence=[];player.x=x;player.y=y;player.hp=100;ranks={[k]:{power:5,haste:0}};slots=[k,null,null,null];cast='';aim=null;target=null;mobs=Array.from({length:90},(_,i)=>({id:1000+i,x:x+25+i%10*4,y:y-16+Math.floor(i/10)*4,hp:100,max:100,boss:false,theme:'spider',phase:0,s:0}))};
    const take=(label,file,expected,partName)=>{draws=[];draw();const hits=draws.filter(d=>d.file===file&&d.part===partName);if(hits.length<expected)throw Error(label+': '+hits.length+' < '+expected);records.push({label,count:hits.length,distinctPositions:new Set(hits.map(q=>q.x+','+q.y)).size,frameCells:[...new Set(hits.map(q=>q.frame.join(',')))],allGeneratedDraws:draws.length});return hits};
    route='offline';setup('dark:black');press('dark:black');if(mobs.some(m=>m.hp===100))throw Error('offline mass curse incomplete');t=100.27;take('offline 90 connected curse targets','curse-01.png',90,'effect');
    route='online';setup('dark:black');mobs=f.curse.mobs.map(plain);t=f.curse.packet.at;S.onlineEffect(f.curse.packet);t+=.27;take('online authoritative 90 chain links','curse-01.png',90,'effect');
    route='offline';setup('dark:stinkbomb');press('dark:stinkbomb');fire('dark:stinkbomb',{x:x+45,y});t=100.55;S.tick(.1);
    if(mobs.some(m=>!m.v3Poison))throw Error('offline poison mass incomplete');t=100.98;take('offline 90 poisoned inside cloud','poison-01.png',90,'field');
    mobs.forEach((m,i)=>{m.x=x+105+i%10*9;m.y=y-34+Math.floor(i/10)*8});player.x=x+125;t=101.55;S.tick(.1);t=101.75;
    let before=take('offline 90 poisoned after leaving','poison-01.png',90,'field');if(new Set(before.map(q=>q.x+','+q.y)).size!==90)throw Error('offline plume centers missing');
    for(let i=2;i<=5;i++){t=100.55+i;S.tick(.1)}if(mobs.some(m=>Math.abs(m.hp-98)>1e-7))throw Error('mass tick mismatch');
    route='online';setup('dark:stinkbomb');t=f.cast.at;S.onlineEffect(f.cast);t+=.31;take('online authoritative thrown flask','bomb-01.png',1,'effect');
    S.reset();mobs=f.mobs.map(plain);player.x=x+125;t=f.elapsed+.12;S.onlineZones(f.zones,{companions:[],auras:[]});let online=take('online reconnect snapshot 90 individual poisoned targets','poison-01.png',90,'field');if(online.length!==90||new Set(online.map(q=>q.x+','+q.y)).size!==90)throw Error('online per-mob positions lost');
    t+=.25;take('online moving animation next frame','poison-01.png',90,'field');
    CanvasRenderingContext2D.prototype.drawImage=rawDraw;S.paint=paint;S.paintEffects=effects;return {mediaLoaded:NightmareVfxV3.darkMediaLoaded(),records,viewport:[innerWidth,innerHeight]};
  }""",f)
  assert result['viewport']==[390,844] and not errors,errors
  assert all(result['mediaLoaded'].values())
  assert result['records'][-1]['frameCells']!=result['records'][-2]['frameCells']
  (a.out/'dark-raster-mass.json').write_text(json.dumps(result,indent=2));print('PASS actual 390x844 offline and authoritative online DTO 90 target render counts:',json.dumps(result,ensure_ascii=False))
  b.close()
 srv.shutdown()
if __name__=='__main__':main()
