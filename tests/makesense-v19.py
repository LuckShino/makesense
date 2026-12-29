from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import json,sys,os
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(Path(__file__).resolve().parents[1])))
Thread(target=server.serve_forever,daemon=True).start(); url=f'http://127.0.0.1:{server.server_port}/pixel-v19/'
STORE='makesense-rpg-pixel-v12'; results=[]
def log(x):results.append(x);print(x,flush=True)
def read(p):return p.evaluate(f'JSON.parse(localStorage.getItem({json.dumps(STORE)}))')
def act(p,a,id=None):
 q=f'[data-action="{a}"]'+(f'[data-id="{id}"]' if id else '')
 p.locator(q).first.click(timeout=5000)
def scene(p,s):assert p.locator('body').get_attribute('data-scene')==s, (s,p.locator('body').get_attribute('data-scene'))
def answer(p,out):
 word=p.evaluate('''out=>{const t=MSRPG_TEST,s=JSON.parse(localStorage.getItem('makesense-rpg-pixel-v12')),q=s.step<5?t.cfg.tutorial[s.step]:s.step===5&&s.screen==='battle'&&s.question?.kind!=='explore'?t.cfg.randomizer:s.question;const e=t.area2(q.enemy);return [...document.querySelectorAll('[data-action="answer"]')].map(b=>b.dataset.word).find(w=>Math.sign(t.area2(w)-e)===out)}''',out)
 if word is None:return False
 p.locator(f'[data-action="answer"][data-word="{word}"]').click();return True
def boss(p,w):
 for c in w:p.locator(f'[data-action="kana"][data-word="{c}"]').click()
 act(p,'boss-submit');scene(p,'result')
def check_width(p,w,label):
 p.wait_for_function('document.body.dataset.scene');p.evaluate('document.fonts.ready');m=p.evaluate('''()=>({scroll:document.documentElement.scrollWidth,client:document.documentElement.clientWidth,broken:[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src)})''')
 assert m['scroll']<=m['client']+2,(w,label,m);assert not m['broken'],(w,label,m)
def start(p):
 act(p,'begin');scene(p,'story');act(p,'next-story');scene(p,'battle')
 for i in range(5):
  assert answer(p,1);scene(p,'result');act(p,'next-tutorial')
 scene(p,'randa-intro');act(p,'randa-start');scene(p,'battle')
def map_route(p):
 assert answer(p,-1) or answer(p,0);scene(p,'result');act(p,'explore-intro');scene(p,'story');act(p,'map');scene(p,'map')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('MAKESENSE_CHROMIUM') or None,headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 for width in [1440,1024,700,390,320]:
  ctx=b.new_context(viewport={'width':width,'height':900},is_mobile=width<700,has_touch=width<700)
  p=ctx.new_page();errors=[];bad=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('response',lambda r:bad.append((r.status,r.url)) if r.status>=400 and r.url.startswith(url) else None)
  p.goto(url,wait_until='domcontentloaded');p.wait_for_function('window.MSRPG_TEST&&document.body.dataset.scene');scene(p,'intro');check_width(p,width,'intro');
  if width in [1440,1024,700,390,320]:
   start(p);check_width(p,width,'randa battle');map_route(p);check_width(p,width,'map');
   for n in range(5):
    if n==0:act(p,'place','veg');scene(p,'place');check_width(p,width,'place');act(p,'fight','veg')
    else:act(p,'next-explore')
    scene(p,'battle');check_width(p,width,'battle');assert answer(p,1);scene(p,'result');check_width(p,width,'result')
    if n==3:assert '研究室が解放されました' in p.locator('#app').inner_text()
   assert 'veg' in read(p)['stars'] and read(p)['labUnlocked'];act(p,'map');act(p,'lab-gate');scene(p,'lab');check_width(p,width,'lab')
   words=read(p)['discovered'];assert len(words)>=5
   for i in range(1,5):
    p.locator('#lab-left').select_option(words[0]);p.locator('#lab-right').select_option(words[i]);act(p,'compare')
   assert len(read(p)['compared'])==4
   act(p,'map');act(p,'place','fish');act(p,'quest-open','fish');scene(p,'quests');check_width(p,width,'quests');
   opts=p.locator('#quest-word option').evaluate_all('(els)=>els.map(e=>e.value)');correct=p.evaluate('''words=>words.find(w=>MSRPG_TEST.questCandidates(MSRPG_TEST.cfg.places[1].quest,w))''',opts);wrong=p.evaluate('''words=>words.find(w=>w&&!MSRPG_TEST.questCandidates(MSRPG_TEST.cfg.places[1].quest,w))''',opts)
   assert correct and wrong,(correct,wrong);p.locator('#quest-word').select_option(wrong);act(p,'submit-quest');assert 'fish' not in read(p)['questDone'];p.locator('#quest-word').select_option(correct);act(p,'submit-quest');assert 'fish' in read(p)['questDone']
   # Every facility actually starts a battle and returns to the map.
   for id in ['fish','animal','goods','print']:
    act(p,'map') if p.locator('[data-action="map"]').count() else (act(p,'place','fish') or act(p,'map'))
    act(p,'place',id);act(p,'fight',id);scene(p,'battle');assert answer(p,1);scene(p,'result')
   act(p,'map');act(p,'boss-start');scene(p,'boss');check_width(p,width,'boss');
   # Draw with a previously undiscovered legal term; ensure it is not quest eligible.
   dw=p.evaluate('''()=>{const t=MSRPG_TEST,s=JSON.parse(localStorage.getItem('makesense-rpg-pixel-v12'));return [...t.bossDictionary].find(w=>w!=='いろん'&&t.area2(w)===t.area2('いろん')&&!s.discovered.includes(w))}''');assert dw
   before=read(p)['bossMs'];boss(p,dw);r=read(p);assert r['pending']['outcome']=='DRAW' and 0<r['bossMs']<before and dw in r['discovered'] and dw not in r['questEligibleWords']; act(p,'boss-draw');scene(p,'boss');assert read(p)['bossMs']<60000
   lose=p.evaluate('''()=>[...MSRPG_TEST.bossDictionary].find(w=>MSRPG_TEST.area2(w)<MSRPG_TEST.area2('いろん'))''');boss(p,lose);assert read(p)['pending']['outcome']=='LOSE';act(p,'explore-intro');scene(p,'map');
   act(p,'boss-start');winner=p.evaluate('''()=>[...MSRPG_TEST.bossWinners][0]''');boss(p,winner);assert read(p)['pending']['outcome']=='WIN';act(p,'clear');scene(p,'clear');check_width(p,width,'clear');act(p,'map');scene(p,'map');s=read(p);p.reload(wait_until='domcontentloaded');p.wait_for_function('window.MSRPG_TEST');scene(p,'map');assert read(p)['questDone']==s['questDone'] and read(p)['stars']==s['stars'] and read(p)['cleared'];
   log(f'{width}px: tutorial, map, 5 streak, 4-battle lab, 4 comparisons, quest wrong/correct, all facilities, boss draw/lose/win, postgame, save reload PASS')
  else:log(f'{width}px: startup / horizontal layout PASS')
  assert not errors and not bad,(width,errors,bad);ctx.close()
 # Direct randomizer route, timeout and audio.
 ctx=b.new_context(viewport={'width':390,'height':850});p=ctx.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(url,wait_until='domcontentloaded');p.wait_for_function('window.MSRPG_TEST');act(p,'begin');p.wait_for_function("MS_AUDIO.snapshot().active==='town'",timeout=15000);act(p,'next-story');
 for i in range(5):assert answer(p,1);act(p,'next-tutorial')
 p.wait_for_function("MS_AUDIO.snapshot().active==='randa'",timeout=15000);act(p,'randa-start');assert answer(p,1);act(p,'first-boss');scene(p,'boss');p.wait_for_function("MS_AUDIO.snapshot().active==='boss'",timeout=15000)
 # timeout accelerated through Playwright virtual clock; real timer logic runs.
 p.clock.install();p.clock.fast_forward(61000);p.wait_for_function("document.body.dataset.scene==='result'");assert read(p)['pending']['outcome']=='LOSE';assert p.evaluate('MS_AUDIO.snapshot().desired') is None;act(p,'explore-intro');scene(p,'story');act(p,'map');scene(p,'map');p.wait_for_function("MS_AUDIO.snapshot().active==='town'",timeout=15000)
 starts=p.evaluate('MS_AUDIO.snapshot().starts');act(p,'place','veg');p.wait_for_timeout(200);assert p.evaluate('MS_AUDIO.snapshot().starts')==starts
 p.locator('.audio-settings summary').click();p.locator('[data-audio="bgm"]').fill('17');p.locator('[data-audio="se"]').fill('39');p.locator('[data-audio="toggle"]').click();assert not p.evaluate('MS_AUDIO.snapshot().enabled');p.reload(wait_until='domcontentloaded');p.wait_for_function('window.MS_AUDIO&&window.MSRPG_TEST');snap=p.evaluate('MS_AUDIO.snapshot()');assert not snap['enabled'] and snap['bgm']==.17 and snap['se']==.39;assert not errors,errors;log('Direct boss route, accelerated 60-second timeout, silence, BGM transitions / continuous town, audio settings reload PASS');ctx.close()
 # Old V18 save without eligibility: preserve progression and reconstruct known presented words.
 ctx=b.new_context();p=ctx.new_page();p.goto(url,wait_until='domcontentloaded');p.wait_for_function('window.MSRPG_TEST');start(p);assert answer(p,1);act(p,'first-boss');scene(p,'boss');
 w='いわし';assert p.evaluate('(w)=>MSRPG_TEST.bossDictionary.has(w)&&MSRPG_TEST.area2(w)<MSRPG_TEST.area2("いろん")',w);assert w not in read(p)['discovered'];boss(p,w);assert w in read(p)['discovered'] and w not in read(p)['questEligibleWords'];act(p,'explore-intro');scene(p,'story');act(p,'map');scene(p,'map');
 # Test the same storage key through an older save that has no source tracking.
 legacy=read(p);old_total=legacy['total'];old_history=legacy['history'];legacy.pop('questEligibleWords');legacy.pop('explorationIntroSeen');p.evaluate('s=>localStorage.setItem("makesense-rpg-pixel-v12",JSON.stringify(s))',legacy);p.reload(wait_until='domcontentloaded');p.wait_for_function('window.MSRPG_TEST');migrated=read(p);assert migrated['total']==old_total and migrated['history']==old_history and w in migrated['discovered'] and w not in migrated['questEligibleWords'] and migrated['explorationIntroSeen'];
 act(p,'place','fish');act(p,'fight','fish');assert w in read(p)['questEligibleWords'];log('Legacy V18 save reconstruction (same key, counters and history) and boss-only word promotion on normal exploration PASS');ctx.close()
 # Data audit and randomized bank invariants.
 ctx=b.new_context();p=ctx.new_page();p.goto(url,wait_until='domcontentloaded');p.wait_for_function('window.MSRPG_TEST');data=p.evaluate('''()=>{const t=MSRPG_TEST,d=MS_CATEGORY_DATA;const bad=[];for(const [id,qs]of Object.entries(t.bank))for(const q of qs){const ws=[q.enemy,...q.options];if(!q.options.some(w=>t.area2(w)>t.area2(q.enemy)))bad.push(q.id+' no winner');if(id!=='print'){const groups=id==='veg'?['fruit','vegetable']:[id];if(!groups.some(g=>ws.every(w=>t.battleWords[g].includes(w))))bad.push(q.id+' unsafe');}}return {bad,category:Object.fromEntries(Object.entries(t.categoryWords).map(([k,v])=>[k,v.length])),battle:Object.fromEntries(Object.entries(t.battleWords).map(([k,v])=>[k,v.length])),excluded:Object.fromEntries(Object.entries(d.battleUnsafe).map(([k,v])=>[k,v.filter(w=>t.categoryWords[k].includes(w)&&!t.battleWords[k].includes(w))])),boss:t.bossWinners.size,bank:Object.fromEntries(Object.entries(t.bank).map(([k,v])=>[k,v.length])),multi:[['せいか','fruit','vegetable'],['あおな','vegetable','fish'],['おかめ','fish','goods'],['きんこ','fish','goods'],['たわら','fish','goods'],['こうし','animal','goods'],['まうす','animal','goods']].every(([w,a,b])=>t.categoryWords[a].includes(w)&&t.categoryWords[b].includes(w)),removed:['かいこ','けむし','ほたる'].every(w=>!t.categoryWords.animal.includes(w))}}''');assert not data['bad'] and data['boss']==6 and data['multi'] and data['removed'],data;log('Category / battle-safe / six boss winners / bank test PASS '+json.dumps(data,ensure_ascii=False));ctx.close();b.close()
Path('test-report.txt').write_text('\n'.join(results)+'\n')
