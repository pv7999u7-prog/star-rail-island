# 介面測試，分段同時跑：ui.py <flow|late|size|safari> <輸出資料夾>
import asyncio,http.server,threading,functools,sys,os,json
from playwright.async_api import async_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PART,OUT=sys.argv[1:3]
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
U=f'http://127.0.0.1:{srv.server_port}/index.html?test=1'; say=lambda *a:print(f'[{PART}]',*a,flush=True)
async def main():
  async with async_playwright() as p:
    b=await (p.webkit if PART=='safari' else p.chromium).launch(); g=await b.new_page(viewport={'width':1180,'height':820}); g.set_default_timeout(12000)
    g.on('pageerror',lambda e:say('ERR',e)); g.on('console',lambda m:m.type=='error' and say('CON',m.text[:200])); g.on('response',lambda r:r.status>=400 and say('HTTP',r.status,r.url))
    ev=g.evaluate; w=g.wait_for_timeout; shot=lambda n:g.screenshot(path=f'{OUT}/{n}.png')
    async def tap(x,y): await g.mouse.click(*(await ev(f'__g.view.screen({x},{y},0)')))
    async def build(k,x,y): await g.click(f'[data-k={k}]'); await tap(x,y); await g.click('#ok-y')
    async def drag(*cs):
      ps=[await ev(f'__g.view.screen({x},{y},0)') for x,y in cs]; await g.mouse.move(*ps[0]); await g.mouse.down()
      for q in ps[1:]: await g.mouse.move(*q,steps=5)
      await g.mouse.up()
    async def ok(name,js): say('OK ' if await ev(js) else '失敗',name)
    run=lambda ph:ev(f'(()=>{{for(let i=0;i<6000&&__g.s.phase=="{ph}";i++)__g.sim.step(.1)}})()')
    await g.goto(U); await g.wait_for_function('window.__g')
    if PART in('flow','late','boss'): await ev('__g.view.sun.castShadow=false') # 測操作不看陰影，跑得比較快
    if PART=='size': await w(800); await shot('title')
    await g.click('#slots button'); await g.click('#card button')
    if PART in('flow','safari'):
      await g.click('[data-k=drill]'); await tap(7,9); await w(200); await shot(PART+'_ghost'); await g.click('#ok-y'); await ok('蓋採集站','__g.s.b.length==2&&__g.s.coins==90')
      await drag((7,9),(8,9),(9,9)); await ok('半路放手不鋪','__g.s.lines.length==0&&__g.s.coins==90')
      await drag((7,9),(8,9),(9,9),(8,9),(8,8),(9,8),(10,8),(11,7)); await ok('倒退改道','__g.s.lines.length==1&&__g.s.lines[0].path.length==5')
      await run('main'); await g.click('[data-t="0"]'); await w(300); await shot(PART+'_chal'); await g.click('[data-go]'); await tap(9,8); await g.click('#panel [data-a=del]'); await ok('拆補給路全退','__g.s.lines.length==0')
      await build('smelt',9,8); await drag((7,9),(8,9),(9,9),(9,8)); await drag((9,8),(10,8),(11,7)); await tap(9,8); await w(300); await shot(PART+'_panel')
      await ok('兩條路','__g.s.lines.length==2'); await run('chal'); await g.click('[data-p]'); await ok('藍圖','__g.s.perks.length==1&&__g.s.phase=="free"')
      await g.click('#b-help'); await w(200); await shot(PART+'_help'); await g.click('[data-go]'); await ok('試玩不限時間','document.querySelector("#clock").hidden'); await w(700); await g.click('#b-end'); await g.click('[data-f="3"]'); c=await ev('JSON.parse(localStorage["front-base-v1-1"]).coins'); await w(1500); await g.click('[data-x]')
      say('OK ' if c==await ev('JSON.parse(localStorage["front-base-v1-1"]).coins') else '失敗','收班後不再賺錢')
      await g.click('#slots button'); await ok('重開仍是收班','__g.modal&&__g.s.closed'); await g.click('[data-next]'); await w(300); await g.click('#card button'); await w(300); await shot(PART+'_next'); await ok('馬上玩下一天','__g.s.day==2&&__g.s.phase=="main"&&!__g.s.closed'); await g.click('[data-go]')
      await ev('localStorage["star-rail-limit2"]="12";__g.s.active=719.5'); await w(2500); await ok('設 12 分鐘會準時收班','__g.s.closed&&!document.querySelector("[data-next]")')
    if PART=='late':
      await ev('__g.s.day=5;__g.s.coins=5000;__g.s.phase="main";__g.save()'); await g.reload(); await g.wait_for_function('window.__g'); await g.click('#slots button'); await w(200); await shot('late_day5'); await g.click('#card button')
      await ev('__g.s.phase="free";__g.flow()'); await w(4000); await shot('late_launch'); await g.wait_for_selector('#card button',timeout=40000); await w(300); await shot('late_end'); await g.click('#card button'); await g.reload(); await g.wait_for_function('window.__g')
      await g.click('#b-parent'); await g.fill('#pin','1234'); await g.click('[data-y]'); await g.click('[data-skip="1"]'); await shot('late_parent'); await g.click('[data-x]'); await g.click('#slots button'); await w(300); await ok('發車後隔天仍可玩','__g.s.launched&&!__g.s.closed')
    if PART=='stuck': # 重現：採集站都直接接指揮部，煉鋼廠沒料；手機橫拿；畫布大小改變但視窗沒通知
      await g.set_viewport_size({'width':844,'height':390}); await build('drill',7,9); await drag((7,9),(8,9),(9,9),(10,8),(11,7)); await run('main'); await g.click('[data-t="0"]'); await w(300); await shot(PART+'_chal'); await g.click('[data-go]'); await build('smelt',9,7); await drag((9,7),(10,7),(11,7))
      await tap(9,7); await w(300); await ok('面板說缺礦石','document.querySelector("#panel").textContent.includes("缺礦石")'); await shot('stuck_panel'); await g.click('#panel [data-a=x]')
      await ev('history.replaceState(0,"","?test=5")'); await g.reload(); await g.wait_for_function('window.__g'); await g.click('#slots button'); await w(12000); await ok('卡住自動提示','!document.querySelector("#tip").hidden&&document.querySelector("#tip").textContent.includes("拖到煉鋼廠")'); await shot('stuck_tip')
      await ok('訂單卡沒被擋','document.querySelector("#order").getBoundingClientRect().bottom<=document.querySelector("#bar").getBoundingClientRect().top')
      await ev('document.querySelector("#cv").style.width="600px"'); await w(400); await ok('不變形','Math.abs(__g.view.cam.aspect-600/390)<.01')
      await ev('document.querySelector("#cv").style.width=""')
      for d,ph in((2,'main'),(2,'chal'),(3,'chal'),(4,'chal'),(5,'main'),(5,'chal')):
        await ev(f'__g.s.day={d};__g.s.phase="{ph}"'); await w(500); await ok(f'第{d}天{ph}訂單卡沒被擋','document.querySelector("#order").getBoundingClientRect().bottom<=document.querySelector("#bar").getBoundingClientRect().top')
      await shot('stuck_day5')
    if PART in('raid','boss'):
      day=2 if PART=='raid' else 5
      await ev(f'__g.s.day={day};__g.s.phase="raid";__g.s.coins=5000;__g.s.stock={{steel:300,fuel:300,ammo:300,plank:300}};__g.flow()'); await w(300); await shot(PART+'_intro'); await g.click('[data-go]'); await w(400)
      if PART=='raid': # 沒蓋砲塔 → 輸了沒損失，可以再來
        await g.click('[data-a=raid]'); await g.click('[data-y]'); await ev('(()=>{const b=__g.B;for(let i=0;i<9000&&!b.over;i++)b.step(.05)})()'); await g.wait_for_selector('#card [data-go]'); await ok('輸了可重來','__g.s.phase=="raid"&&__g.s.raidTry==1&&!__g.B'); await w(300); await shot('raid_lose'); await g.click('#card [data-go]')
      spots=[('gun',9,5),('fire',10,5),('gun',8,6)]+([] if PART=='raid' else [('mortar',13,5),('gun',10,3),('fire',9,7),('mortar',13,8),('wall',4,3),('gun',11,8),('mortar',12,8),('gun',9,3),('fire',10,8),('mortar',12,4)])
      for i,(k,x,y) in enumerate(spots):
        await g.click(f'[data-k={k}]'); await tap(x,y)
        if i==2: await w(300); await shot(PART+'_place')
        await g.click('#ok-y')
      await ok('砲塔蓋好',f'__g.s.decos.length=={len(spots)}'); await ok('扣了倉庫資源','__g.s.stock.steel<300&&__g.s.stock.fuel<300')
      await g.click('[data-a=raid]'); await ev(f'(()=>{{const b=__g.B;for(let i=0;i<{260 if PART=="raid" else 1000};i++)b.step(.05)}})()'); await w(500); await shot(PART+'_fight')
      await ok('打得到殭屍','(()=>{const z=__g.B.z[0];if(!z)return false;const h=z.hp,[x,y]=__g.view.screen(z.x,z.y,.45);document.querySelector("#cv").dispatchEvent(new PointerEvent("pointerdown",{clientX:x,clientY:y,pointerId:7}));document.querySelector("#cv").dispatchEvent(new PointerEvent("pointerdown",{clientX:x,clientY:y,pointerId:8}));return __g.B.z[0]!==z||z.hp<=h-8+.01})()')
      f=await ev('__g.s.stock.fuel'); await g.click('[data-aid=ice]'); await tap(5,3); await ok('冷凍彈扣燃料',f'__g.s.stock.fuel=={f}-6')
      if PART=='boss':
        await ev('(()=>{const b=__g.B;for(let i=0;i<9000&&!b.over&&!b.z.some(z=>z.k=="king"&&z.x>4);i++)b.step(.05)})()'); await w(400); await shot('boss_king')
      await ev('(()=>{const b=__g.B;for(let i=0;i<9000&&!b.over;i++)b.step(.05)})()'); await g.wait_for_selector('#card [data-go]'); await ok('守住了','__g.s.phase=="free"&&!__g.B'); await w(300); await shot(PART+'_win'); await g.click('#card [data-go]')
      if PART=='boss': await w(3500); await shot('boss_victory'); await g.wait_for_selector('#card button',timeout=40000); await ok('破關','__g.s.launched')
    if PART=='size':
      say('GPU',await ev('(()=>{const c=__g.view.r.getContext(),x=c.getExtension("WEBGL_debug_renderer_info");return c.getParameter(x.UNMASKED_RENDERER_WEBGL)})()'),'繪製次數/三角形',await ev('[__g.view.r.info.render.calls,__g.view.r.info.render.triangles]'))
      for n,x,y in(('phone',390,844),('land',844,390),('port',820,1180),('mini',1024,768)): await g.set_viewport_size({'width':x,'height':y}); await w(500); await shot('size_'+n)
      await ev('__g.s.day=4;__g.s.phase="raid";__g.s.coins=900;__g.s.stock={steel:90,fuel:90,ammo:90,plank:90};__g.flow()'); await g.click('[data-go]')
      for n,x,y in(('rphone',390,844),('rland',844,390)): await g.set_viewport_size({'width':x,'height':y}); await w(500); await shot('size_'+n)
    await b.close(); say('完成')
asyncio.run(main())
