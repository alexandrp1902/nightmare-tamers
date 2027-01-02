"""Real Chromium mobile touch protocol, actual client/solo runtime and cast queue.
No live server, account, or production data. Run: python tests/spell-drag-aim-browser.py --out /tmp/drag-aim
"""
import argparse, functools, json, math, os, threading
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('--out',type=Path,required=True)
    a=ap.parse_args();a.out.mkdir(parents=True,exist_ok=True)
    srv=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT/'client')))
    threading.Thread(target=srv.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{srv.server_port}'
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=os.environ.get('CHROME_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-gpu','--mute-audio','--disable-background-networking'])
        page=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True)
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.add_init_script('window.requestAnimationFrame=()=>0;let seed=72813;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)')
        def route(r):
            if not r.request.url.startswith(url) or any(x in r.request.url for x in ('nightmare-music.js','nightmare-audio.js','nightmare-sfx.js','/audio/','.mp3','.wav','.ogg','.m4a')):r.abort()
            else:r.continue_()
        page.route('**/*',route)
        page.goto(url,wait_until='load');page.wait_for_function("typeof refreshSlotAim==='function'&&!!NightmareSkillV3Solo")
        page.evaluate("""()=>{
          displayFront('play');begin(300);mage='dark';progression=true;starterChoice=false;skillPoints=0;
          mode='play';twilight=1;activeDream={id:dreamSites[0].id};soloWon=false;boss=null;spawnAt=Infinity;
          let spot;outer:for(let y=bounds.u+300;y<bounds.d-60;y+=20)for(let x=bounds.l+220;x<bounds.r-50;x+=20){
            if(Array.from({length:11},(_,i)=>i*20).every(v=>!blocked(x-v,y,12))&&combatSight(x,y,x-200,y)){spot={x,y};break outer}}
          if(!spot)throw Error('no clear corridor');window.qaSpot=spot;
          window.qaSlots=['fire:flame','fire:ball','dark:slice','dark:stinkbomb'];
          window.qaSetup=(slotList=qaSlots)=>{stopContacts();net=null;mode='play';$('modal').hidden=true;$('pause').disabled=false;twilight=1;soloWon=false;NightmareSkillV3Solo.reset();t=100;cd={};cast='';aim=null;boss=null;spawnAt=Infinity;player.x=qaSpot.x;player.y=qaSpot.y;player.hp=100;mobs=[];marks=[];drops=[];walls=[];fx=[];target=null;allyTarget=null;slots=[...slotList];learnedSlots=[...slots];ranks=Object.fromEntries(slotList.map(k=>[k,{power:5,haste:0}]));bindSlots();draw();};
          window.qaState=()=>({cast,aim,cd,player:{x:player.x,y:player.y},stick:{x:stick.x,y:stick.y,id:stick.touchId},active:slotAimDrag?{id:slotAimDrag.id,touchId:slotAimDrag.touchId,moved:slotAimDrag.moved,k:slotAimDrag.k}:null,queue:net?.q||null});
          window.qaMob=(x,y,id=1001)=>({id,x,y,hp:100,max:100,boss:false,theme:'spider',s:0,phase:0});
          qaSetup();
        }""")
        cdp=page.context.new_cdp_session(page)
        def point(sel):
            r=page.locator(sel).bounding_box()
            assert r and r['width']>0,(sel,r)
            return [r['x']+r['width']/2,r['y']+r['height']/2]
        def inp(event,pts):
            cdp.send('Input.dispatchTouchEvent',{'type':event,'touchPoints':[{'x':x,'y':y,'id':i,'radiusX':3,'radiusY':3}for i,x,y in pts]})
        def state():return page.evaluate('qaState()')
        def button(i):return point(f'.controls .spell:nth-child({i+1})')
        def setup():page.evaluate('qaSetup()')
        def tap(x,y,id=11):inp('touchStart',[(id,x,y)]);inp('touchEnd',[])
        def assert_clean():
            assert not state()['active'],state()
        records=[]
        for i,k in enumerate(['fire:flame','fire:ball','dark:slice','dark:stinkbomb']):
            setup();x,y=button(i);inp('touchStart',[(11,x,y)])
            st=state();assert st['cast']==k and st['active'] and not st['active']['moved'] and not st['cd'],st
            inp('touchMove',[(11,x-30,y)]);first=state();assert first['aim'] and first['active']['moved'] and not first['cd'],first
            inp('touchMove',[(11,x-65,y)]);second=state();assert second['aim'] and not second['cd'],second
            d1=math.dist(tuple(first['aim'].values()),tuple(first['player'].values()));d2=math.dist(tuple(second['aim'].values()),tuple(second['player'].values()))
            reach=page.evaluate(f'slotAimGeometry({json.dumps(k)}).range')
            assert 0<d1<=reach and 0<d2<=reach and second['aim']['x']<second['player']['x'],(d1,d2,reach)
            if i in (1,3):assert d2>d1,(d1,d2)
            else:assert abs(d2-d1)<1e-5,(d1,d2)
            # Genuine canvas drawing; ensure the guide is not just a state variable.
            q=second['aim']
            page.evaluate("""q=>{mobs=[qaMob(q.x,q.y)];draw()}""",q)
            visible=page.evaluate("""()=>{const a=aim,drag=slotAimDrag;draw();const before=c.toDataURL();slotAimDrag=null;aim=null;draw();const after=c.toDataURL();slotAimDrag=drag;aim=a;draw();return before!==after}""")
            assert visible,k
            if i in (0,3):page.evaluate("hud()");page.screenshot(path=str(a.out/f'aim-{i+1}.png'))
            inp('touchEnd',[]);st=state()
            assert not st['active'] and st['aim'] is None and st['cd'].get(k,0)>100,(k,st)
            hp=page.evaluate('mobs[0]?.hp')
            if i!=3:assert hp<100,(k,hp)
            else:assert hp==100;page.evaluate('t=100.55;NightmareSkillV3Solo.tick(.05);t=101.55;NightmareSkillV3Solo.tick(.05)');assert page.evaluate('mobs[0].hp')<100
            records.append({'slot':i+1,'skill':k,'first':round(d1,2),'second':round(d2,2),'range':reach,'cast':True})
        # Old press then world tap; stationary touch never casts.
        setup();x,y=button(1);tap(x,y);assert state()['cast']=='fire:ball' and not state()['cd'];assert_clean()
        q=page.evaluate("({x:player.x-40,y:player.y})")
        page.evaluate('q=>{mobs=[qaMob(q.x,q.y)];draw()}',q)
        screen=page.evaluate("q=>{const r=c.getBoundingClientRect();return [r.left+(q.x-cam.x)*r.width/cam.span,r.top+(q.y-cam.y)*r.height/cam.high]}",q)
        tap(*screen,12);assert state()['cd'].get('fire:ball',0)>100
        # A world finger already owns its selected skill; a second pad
        # contact must not alter the selected ability under its release.
        setup();x,y=button(1);tap(x,y);assert state()['cast']=='fire:ball'
        q=page.evaluate("({x:player.x-40,y:player.y})")
        screen=page.evaluate("q=>{const r=c.getBoundingClientRect();return [r.left+(q.x-cam.x)*r.width/cam.span,r.top+(q.y-cam.y)*r.height/cam.high]}",q)
        inp('touchStart',[(31,*screen)])
        x,y=button(0);inp('touchStart',[(31,*screen),(32,x,y)]);inp('touchMove',[(31,*screen),(32,x-55,y)])
        assert state()['cast']=='fire:ball' and not state()['active']
        inp('touchEnd',[(32,x-55,y)]);assert not state()['cd']
        inp('touchEnd',[]);assert state()['cd'].get('fire:ball',0)>100 and 'fire:flame' not in state()['cd']
        # Cancellation does not attack or stick; re-acquiring a new slot works.
        for reason in ('pointercancel','lostpointercapture','blur','slot-change','cooldown','return-origin'):
            setup();x,y=button(0);inp('touchStart',[(11,x,y)]);inp('touchMove',[(11,x-55,y)]);assert state()['active'] and state()['active']['moved'],(reason,state())
            if reason in ('pointercancel','lostpointercapture'):page.evaluate("r=>dispatchEvent(new PointerEvent(r,{pointerId:slotAimDrag.id,pointerType:'touch',bubbles:true}))",reason)
            elif reason=='blur':page.evaluate("dispatchEvent(new Event('blur'))")
            elif reason=='slot-change':page.evaluate("slots[0]='ice:frost';bindSlots()")
            elif reason=='cooldown':page.evaluate("cd['fire:flame']=150;refreshSlotAim()")
            else:inp('touchMove',[(11,x,y)])
            inp('touchEnd',[]);assert_clean()
            st=state();assert st['aim'] is None and (not st['cd'] or reason=='cooldown' and st['cd']=={'fire:flame':150}),(reason,st)
        # True multitouch: movement joystick remains held while skill releases.
        setup();jx,jy=point('#stick');x,y=button(0)
        inp('touchStart',[(21,jx+22,jy)])
        inp('touchStart',[(21,jx+22,jy),(22,x,y)])
        inp('touchMove',[(21,jx+22,jy),(22,x-60,y)])
        st=state();assert st['active']['moved'] and st['stick']['x']>0,st
        before=st['player']['x'];page.evaluate('tick(.05);draw()');st=state()
        assert st['player']['x']>before and abs(math.dist(tuple(st['player'].values()),tuple(st['aim'].values()))-150)<.001,st
        inp('touchEnd',[(22,x-60,y)]);st=state()
        assert st['stick']['x']>0 and not st['active'] and st['cd'].get('fire:flame',0)>100,st
        inp('touchEnd',[]);assert state()['stick']['x']==0
        # Same real button gestures into the unchanged online queue (no real network).
        for i,k in [(0,'fire:flame'),(3,'dark:stinkbomb')]:
            setup();page.evaluate("""()=>{net={alive:false,room:'qa',q:null,s:{room:{completed:false},me:{magicModifiers:{rangePct:20,radiusPct:15}},darkSkillsRevision:1,skillTreeVersion:3},peers:new Map()};}""")
            x,y=button(i);inp('touchStart',[(11,x,y)]);inp('touchMove',[(11,x-100,y)]);st=state();q=st['aim']
            assert q and st['queue'] is None,st
            g=page.evaluate(f'slotAimGeometry({json.dumps(k)})')
            assert math.dist(tuple(q.values()),tuple(st['player'].values()))<=g['range']
            inp('touchEnd',[]);st=state();payload=st['queue'];assert payload and payload['action']=='cast' and payload['room']=='qa' and payload['spell']==k and abs(payload['x']-q['x'])<1e-6 and abs(payload['y']-q['y'])<1e-6,payload
            page.evaluate('net.q=null');page.evaluate("(a)=>press(a.spell,{x:a.x,y:a.y})",payload)
            assert state()['queue']==payload
            page.evaluate('net=null')
        # Non-directional active and passive exactly once, regardless of a drag.
        setup();page.evaluate("qaSetup(['dark:bite','fire:crown','dark:slice','dark:stinkbomb']);mobs=[qaMob(player.x-20,player.y)]")
        x,y=button(0);inp('touchStart',[(11,x,y)]);hp=page.evaluate('mobs[0].hp');assert hp<100;inp('touchMove',[(11,x-60,y)]);inp('touchEnd',[]);assert page.evaluate('mobs[0].hp')==hp and not state()['active']
        x,y=button(1);inp('touchStart',[(12,x,y)]);assert page.evaluate("passiveOn('fire:crown')");inp('touchMove',[(12,x-60,y)]);inp('touchEnd',[]);assert page.evaluate("passiveOn('fire:crown')") and not state()['active']
        assert not errors,errors
        (a.out/'results.json').write_text(json.dumps({'slots':records,'cancellation':6,'multitouch':True,'online_payload_parity':True,'ordinary_tap':True,'passive_and_direct':True},ensure_ascii=False,indent=2))
        print('PASS real mobile touch input: 4 slots, line/area, move/range, tap, 6 cancellations, simultaneous joystick, genuine online queue parity, passive/direct, visible canvas',records)
        b.close()
    srv.shutdown()
if __name__=='__main__':main()
