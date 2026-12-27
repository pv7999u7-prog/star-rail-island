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
    if PART=='size': await w(800); await shot('title')
    await g.click('#slots button'); await g.click('#card button')
    if PART in('flow','safari'):
      await g.click('[data-k=farm]'); await tap(7,9); await w(200); await shot(PART+'_ghost'); await g.click('#ok-y'); await ok('蓋採集站','__g.s.b.length==2&&__g.s.coins==90')
      await drag((7,9),(8,9),(9,9)); await ok('半路放手不鋪','__g.s.lines.length==0&&__g.s.coins==90')
      await drag((7,9),(8,9),(9,9),(8,9),(8,8),(9,8),(10,8),(11,7)); await ok('倒退改道','__g.s.lines.length==1&&__g.s.lines[0].path.length==5')
      await run('main'); await g.click('[data-t="0"]'); await tap(9,8); await g.click('#panel [data-a=del]'); await ok('拆鐵路全退','__g.s.lines.length==0')
      await build('mill',9,8); await drag((7,9),(8,9),(9,9),(9,8)); await drag((9,8),(10,8),(11,7)); await tap(9,8); await w(300); await shot(PART+'_panel')
      await ok('兩條路','__g.s.lines.length==2'); await run('chal'); await g.click('[data-p]'); await ok('藍圖','__g.s.perks.length==1&&__g.s.phase=="free"')
      await w(700); await g.click('#b-end'); await g.click('[data-f="3"]'); c=await ev('JSON.parse(localStorage["star-rail-v1-1"]).coins'); await w(1500); await g.click('[data-x]')
      say('OK ' if c==await ev('JSON.parse(localStorage["star-rail-v1-1"]).coins') else '失敗','收班後不再賺錢')
      await g.click('#slots button'); await ok('當天不能再玩','__g.modal&&__g.s.closed'); await g.click('[data-x]')
    if PART=='late':
      await ev('__g.s.day=5;__g.s.coins=5000;__g.s.phase="main";__g.save()'); await g.reload(); await g.wait_for_function('window.__g'); await g.click('#slots button'); await w(200); await shot('late_day5'); await g.click('#card button')
      await ev('__g.s.phase="free";__g.flow()'); await w(4000); await shot('late_launch'); await g.wait_for_selector('#card button',timeout=40000); await w(300); await shot('late_end'); await g.click('#card button'); await g.reload(); await g.wait_for_function('window.__g')
      await g.click('#b-parent'); await g.fill('#pin','1234'); await g.click('[data-y]'); await g.click('[data-skip="1"]'); await shot('late_parent'); await g.click('[data-x]'); await g.click('#slots button'); await w(300); await ok('發車後隔天仍可玩','__g.s.launched&&!__g.s.closed')
    if PART=='size':
      say('GPU',await ev('(()=>{const c=__g.view.r.getContext(),x=c.getExtension("WEBGL_debug_renderer_info");return c.getParameter(x.UNMASKED_RENDERER_WEBGL)})()'),'繪製次數/三角形',await ev('[__g.view.r.info.render.calls,__g.view.r.info.render.triangles]'))
      for n,x,y in(('phone',390,844),('land',844,390),('port',820,1180),('mini',1024,768)): await g.set_viewport_size({'width':x,'height':y}); await w(500); await shot('size_'+n)
    await b.close(); say('完成')
asyncio.run(main())
