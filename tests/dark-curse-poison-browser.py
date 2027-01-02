"""Actual mobile browser input/canvas, no external requests or production data."""
import argparse,functools,threading,os,io,base64,json,subprocess
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw,ImageFont
import numpy as np
ROOT=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
def dec(s):return Image.open(io.BytesIO(base64.b64decode(s.split(',')[1]))).convert('RGB')
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--out',type=Path,required=True);ap.add_argument('--baseline-ref');a=ap.parse_args();a.out.mkdir(parents=True,exist_ok=True)
 srv=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT/'client')));threading.Thread(target=srv.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{srv.server_port}'
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-gpu','--mute-audio','--disable-background-networking'])
  page=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True)
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.add_init_script('window.requestAnimationFrame=()=>0;let seed=246117;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)')
  baseline=subprocess.check_output(['git','show',f'{a.baseline_ref}:client/skill-tree-v3-vfx.js'],cwd=ROOT) if a.baseline_ref else None
  def route(r):
   if not r.request.url.startswith(url) or any(s in r.request.url for s in ('nightmare-music.js','nightmare-audio.js','nightmare-sfx.js','/audio/','.mp3','.wav','.ogg','.m4a')):r.abort()
   elif baseline and 'skill-tree-v3-vfx.js?' in r.request.url:r.fulfill(body=baseline,content_type='application/javascript')
   else:r.continue_()
  page.route('**/*',route)
  page.goto(url,wait_until='load');page.wait_for_function("typeof fire==='function' && !!NightmareSkillV3Solo && !!NightmareVfxV3");
  if not baseline:page.wait_for_function("Object.values(NightmareVfxV3.darkMediaLoaded()).length===4 && Object.values(NightmareVfxV3.darkMediaLoaded()).every(Boolean)")
  else:page.wait_for_timeout(1000)
  page.evaluate("begin(300)")
  result=page.evaluate("""()=>{
 const S=NightmareSkillV3Solo,allDraws=[]; const originalDraw=CanvasRenderingContext2D.prototype.drawImage;
 CanvasRenderingContext2D.prototype.drawImage=function(img,...args){if(img?.src?.includes('/dark-raster-art/'))allDraws.push({src:img.src.split('/').at(-1),sx:args[0],sy:args[1],x:args[4],y:args[5]});return originalDraw.call(this,img,...args)};
 mode='play';twilight=1;activeDream={id:dreamSites[0].id};boss=null;soloWon=false;net=null;mage='dark';progression=true;
 let spot;outer:for(let y=bounds.u+50;y<bounds.d-50;y+=20)for(let x=bounds.l+50;x<bounds.r-370;x+=20){if(Array.from({length:19},(_,i)=>i*20).every(i=>!blocked(x+i,y,12))&&combatSight(x,y,x+360,y)){spot=[x,y];break outer}}
 if(!spot)throw Error('no clear corridor');const [x,y]=spot;
 const sp=()=>({x,y});const mob=(id,dx,dy=0,hp=100)=>({id,x:x+dx,y:y+dy,hp,max:hp,boss:false,theme:'spider',s:0,phase:0});
 const setup=(k,rank,targets)=>{S.reset();t=100;cd={};walls=[];fx=[];marks=[];drops=[];essence=[];target=null;cast='';aim=null;player.x=x;player.y=y;player.hp=100;ranks={[k]:{power:rank,haste:0}};slots=[k,null,null,null];mobs=targets;};
 const tick=q=>{t=q;S.tick(.1)},eq=(a,b,detail)=>{if(Math.abs(a-b)>1e-7)throw Error(detail+': '+a+' != '+b)},snap=()=>{let before=allDraws.length;draw();const authored=allDraws.slice(before),actual=c.toDataURL(),paint=S.paint,fx=S.paintEffects;S.paint=()=>{};S.paintEffects=()=>{};try{draw();return {a:actual,b:c.toDataURL(),authored}}finally{S.paint=paint;S.paintEffects=fx}};
 const results=[],images=[];
 for(const rank of [1,5]){
  let a=mob(8,35),b=mob(3,35),c=mob(6,115),d=mob(7,195),e=mob(9,330);
  setup('dark:black',rank,[a,b,c,d,e]);target=9;
  press('dark:black');if(!(cd['dark:black']>100)||cast)throw Error('curse requires aim');
  let hit=V3.stats('dark:black',rank).damage/25;eq(100-b.hp,hit,'nearest tie');eq(100-a.hp,hit*.7,'same position');eq(100-c.hp,hit*.7,'chain1');eq(100-d.hp,hit*.49,'chain2');eq(e.hp,100,'disconnected');
  if(rank===5){t=100.27;images.push(['Порча: цепь',snap()])}
  a=mob(1,35);b=mob(2,65);setup('dark:sticky',rank,[a,b]);target=2;press('dark:sticky');if(!(cd['dark:sticky']>100))throw Error('poison cast failed');
  let total=V3.stats('dark:sticky',rank).damage/25;eq(b.hp,100,'no initial damage');player.x=x-350;
  for(let i=1;i<=5;i++){b.x=x+100+i*10;tick(100+i-.01);eq(b.hp,100-total*(i-1)/5,'no early tick');tick(100+i);eq(b.hp,100-total*i/5,'one tick');if(rank===5&&i===2){player.x=x+85;player.y=y;t+=.1;images.push(['Яд на движущейся цели',snap()]);player.x=x-350}}
  tick(106);eq(b.hp,100-total,'no sixth tick');eq(a.hp,100,'untargeted');
  a=mob(1,45);b=mob(2,150);c=mob(3,165);d=mob(4,250);setup('dark:stinkbomb',rank,[a,b,c,d]);
  press('dark:stinkbomb');if(cast!=='dark:stinkbomb')throw Error('bomb ground aim mode');fire('dark:stinkbomb',{x:x+45,y});
  if(!(cd['dark:stinkbomb']>100))throw Error('cloud cast failed');
  if(rank===5){t=100.33;images.push(['Бомба-вонючка летит',snap()])}
  tick(100.54);eq(a.hp,100,'pre-landing');tick(100.55);
  if(rank===5){t=100.98;images.push(['Зелёное облако',snap()])}
  b.x=x+55;tick(101);b.x=x+170;a.x=x+160;tick(101.55);a.x=x+45;tick(102);a.x=x+180;c.x=x+55;tick(104.95);c.x=x+180;
  total=V3.stats('dark:stinkbomb',rank).damage/25;
  tick(105.05);if(rank===5){player.x=x+130;t+=.12;images.push(['Яд после выхода из облака',snap()])}
  for(const v of [105.55,106,107,108,109,110])tick(v);
  for(const m of [a,b,c])eq(m.hp,100-total,'cloud five ticks');eq(d.hp,100,'outside cloud');
  results.push({rank,curseDamage:hit*25,poisonDamage:V3.stats('dark:sticky',rank).damage,cloudDamage:total*25});
 }
 const a=mob(1,45,0,2.65);setup('dark:sticky',5,[a]);const old=kills;press('dark:sticky');player.x=x-200;
 for(let i=1;i<=5;i++){a.x=x+50+i*10;tick(100+i)}
 if(!a.gone||kills!==old+1||essence.length!==1||essence[0].x!==a.x)throw Error('solo kill credit/orb mismatch');
 const crowd=Array.from({length:8},(_,i)=>mob(300+i,30+(i%4)*13,Math.floor(i/4)*22-8));
 setup('dark:stinkbomb',5,crowd);press('dark:stinkbomb');fire('dark:stinkbomb',{x:x+45,y});tick(100.55);
 if(crowd.some(m=>!m.v3Poison))throw Error('mass cloud did not infect every fixture mob');
 t=100.93;images.push(['Облако: 8 заражённых',snap()]);
 crowd.forEach((m,i)=>{m.x=x+107+(i%4)*29;m.y=y+Math.floor(i/4)*38-18});player.x=x+120;tick(101.55);t=101.80;images.push(['Все заражённые вне облака',snap()]);
 for(let i=2;i<=5;i++)tick(100.55+i);for(const m of crowd)eq(m.hp,98,'mass five tick');
 CanvasRenderingContext2D.prototype.drawImage=originalDraw;
 return {results,images,loaded:NightmareVfxV3.darkMediaLoaded?.()||{}};
 }""")
  # An older server cannot receive any mutation from this new client.
  calls=[]
  def old_server(route):
   calls.append((route.request.method,route.request.url.split('/')[-1]))
   route.fulfill(status=200,content_type='application/json',body=json.dumps({'ok':True,'players':0,'rooms':0}))
  page.route('**/api/**',old_server)
  denied=page.evaluate('''async api=>{const failures=[];for(const path of ['join','profile','register','login','character','logout']){try{await apiPost(api,path,{})}catch(e){failures.push(e.code)}}return failures}''',url)
  assert denied==['server_update_pending']*6 and calls==[('GET','health')]*6,(denied,calls)
  page.unroute('**/api/**',old_server)
  assert not errors,errors
  canvas=Image.new('RGB',(1120,760),'#121827');draw=ImageDraw.Draw(canvas);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16);metrics=[]
  for i,(name,s) in enumerate(result['images']):
   A,B=dec(s['a']),dec(s['b']);diff=np.asarray(A,dtype=np.int16)-np.asarray(B,dtype=np.int16);strong=int((abs(diff).max(2)>=40).sum());green=int(((diff[:,:,1]>30)&(diff[:,:,1]>diff[:,:,0]+12)&(diff[:,:,1]>diff[:,:,2]+12)).sum())
   assert strong>45,(name,strong)
   if i>0:assert green>15,(name,green)
   if not baseline:assert s['authored'],(name,'generated image never drawn');
   if i>=5 and not baseline:assert sum(q['src']=='poison-01.png' for q in s['authored'])>=8,(name,s['authored']);
   metrics.append(dict(name=name,strong=strong,green=green,generated_draws=s['authored']))
   w,h=A.size;A=A.crop((int(w*.21),int(h*.32),int(w*.90),int(h*.75)));A.thumbnail((260,335));xx=(i%4)*280+10;yy=(i//4)*380;canvas.paste(A,(xx,yy+32));draw.text((xx,yy+8),name,fill='white',font=font)
  canvas.save(a.out/'dark-curse-poison.png');(a.out/'dark-curse-poison.json').write_text(json.dumps(dict(ranks=result['results'],pixels=metrics,mediaLoaded=result['loaded']),ensure_ascii=False,indent=2))
  print('PASS actual mobile press/fire, rank1/5 3 mechanics, exact ticks and kill credit/orb, visible purple/green pixels',metrics)
  b.close()
 srv.shutdown()
if __name__=='__main__':main()
