# 介面測試，分段同時跑：ui.py <grow|skir|wipe|base|safari|raid|land|local|net|size|zoom|flow|depot> <輸出資料夾>
import asyncio,http.server,threading,functools,sys,os
from playwright.async_api import async_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PART,OUT=sys.argv[1:3]
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
U=f'http://127.0.0.1:{srv.server_port}/index.html?test=1'; say=lambda *a:print(f'[{PART}]',*a,flush=True)
class P:
  def __init__(s,g,tag=''): s.g=g; s.ev=g.evaluate; s.w=g.wait_for_timeout; s.c=g.click; s.tag=tag; g.set_default_timeout(15000); g.on('pageerror',lambda e:say('ERR',tag,e)); g.on('console',lambda m:m.type=='error' and say('CON',tag,m.text[:200])); g.on('response',lambda r:r.status>=400 and say('HTTP',r.status,r.url[:120]))
  async def open(s,shadow=False):
    await s.g.goto(U); await s.g.wait_for_function('window.__g')
    if not shadow: await s.ev('__g.view.sun.castShadow=false')
  async def shot(s,n): await s.g.screenshot(path=f'{OUT}/{n}.png')
  async def pos(s,x,y): return await s.ev(f'__g.view.screen({x},{y},0)')
  async def tap(s,x,y): await s.g.mouse.click(*(await s.pos(x,y)))
  async def build(s,k,x,y): await s.c(f'[data-k={k}]'); await s.tap(x,y); await s.c('#ok-y')
  async def drag(s,*cs):
    ps=[await s.pos(*c) for c in cs]; await s.g.mouse.move(*ps[0]); await s.g.mouse.down()
    for q in ps[1:]: await s.g.mouse.move(*q,steps=5)
    await s.g.mouse.up()
  async def ok(s,name,js): say('OK ' if await s.ev(js) else '失敗',s.tag,name)
  async def run(s,ph): await s.ev(f'(()=>{{for(let i=0;i<6000&&__g.s.phase=="{ph}";i++)__g.sim.step(.1)}})()')
  async def start(s,role,slot=1): await s.c(f'#slots [data-n="{slot}"]'); await s.c(f'[data-r={role}]'); await s.c('#card [data-go]')
  async def tower(s,k): x,y=await s.ev(f'(()=>{{const [d]=__g.autoPlace([{{k:"{k}"}}],__g.F);return [d.x,d.y]}})()'); await s.tap(x,y); return x,y
  async def go(s): await s.c('#card [data-go]')
  # 直接擺好第 7 天的狀態
  async def week(s,big,small,_=0):
    await s.ev(f'''(()=>{{const s=__g.s;s.day=7;s.phase="raid";s.coins=3000;s.tech={{big:1,top:1,dmg:2}};s.stock={{steel:90,fuel:90,plank:60,ammo:60,napalm:60}};let i=900;s.fort=__g.autoPlace([..."bbbbssssssss"].map((c,n)=>({{k:c=="b"?"{big}":"{small}",id:i++,lv:1,paid:30}})),__g.F);__g.save()}})()''')
async def base(p):
  await p.open(); await p.shot(PART+'_title') ; await p.c('#slots [data-n="1"]'); await p.w(200); await p.shot(PART+'_role'); await p.c('[data-r=steel]'); await p.w(200); await p.shot(PART+'_day1'); await p.go()
  await p.build('drill',7,9); await p.ok('蓋採集站','__g.s.b.length==2&&__g.s.coins==90')
  await p.drag((7,9),(8,9),(9,9)); await p.ok('半路放手不鋪','__g.s.lines.length==0')
  await p.drag((7,9),(8,9),(9,9),(8,9),(8,8),(9,8),(10,8),(11,7)); await p.ok('倒退改道','__g.s.lines.length==1&&__g.s.lines[0].path.length==5')
  await p.build('smelt',5,8); await p.drag((7,9),(6,9),(5,9),(5,8)); await p.ok('問要不要改接','__g.modal&&document.querySelector("#card").textContent.includes("改接")'); await p.shot(PART+'_swap'); await p.c('[data-y]'); await p.ok('改接成功','__g.s.lines.length==1&&__g.s.lines[0].item=="ore"&&__g.s.lines[0].to==__g.s.b[2].id'); await p.drag((5,8),(5,7),(8,7),(11,7)); await p.ok('兩條路','__g.s.lines.length==2')
  await p.run('main'); await p.c('#card [data-c]'); await p.c('[data-t="0"]'); await p.go(); await p.run('chal'); await p.c('[data-p]'); await p.ok('藍圖','__g.s.perks.length==1&&__g.s.phase=="free"')
  await p.w(700); await p.c('#pw'); await p.w(300); await p.ok('切到前線','__g.front()'); await p.c('[data-k=gun]'); x,y=await p.ev('__g.F.s.path[8]'); await p.tap(x,y); await p.ok('塔不能蓋在路上','__g.s.fort.length==0&&document.querySelector("#ok").hidden'); await p.tower('gun'); await p.w(200); await p.shot(PART+'_front'); await p.c('#ok-y')
  await p.w(400); await p.ok('戰力 10、扣鋼材','__g.F.power()==10&&__g.s.fort.length==1&&__g.s.done==0'); await p.c('[data-a=skir]'); await p.ok('第 1 天突襲守得住','(()=>{const b=__g.B;for(let i=0;i<9000&&!b.over;i++)b.step(.05);return b.over})()=="win"'); await p.g.wait_for_selector('#card [data-p]'); await p.go(); await p.w(400); await p.ok('任務完成','__g.s.done==1'); await p.c('[data-a=swap]'); await p.ok('回基地','!__g.front()&&__g.s.b.length==3'); await p.w(300); await p.shot(PART+'_base')
  await p.c('#b-help'); await p.w(200); await p.shot(PART+'_help'); await p.go()
  await p.c('#b-end'); await p.w(300); await p.shot(PART+'_close'); await p.c('[data-f="3"]'); await p.c('[data-next]'); await p.go(); await p.w(300); await p.shot(PART+'_drop'); await p.ok('空投三選一','document.querySelectorAll("#card [data-d]").length==3'); await p.g.locator('#card [data-d]').first.click(); await p.ok('只能選一次','__g.s.mod.day==2'); await p.w(300); await p.shot(PART+'_day2'); await p.go(); await p.ok('第 2 天','__g.s.day==2&&__g.s.phase=="main"&&__g.s.fort.length==1')
  await p.ev('__g.s.coins=900;__g.s.stock.steel=60;__g.s.stock.fuel=60'); await p.c('#b-lab'); await p.c('[data-t=big]'); await p.ok('沒研究所不能研發','!__g.s.lab'); await p.go(); await p.build('lab',8,4); await p.c('#b-lab'); await p.c('[data-t=big]'); await p.c('[data-y]'); await p.w(200); await p.shot(PART+'_lab'); await p.ok('研發扣資源','__g.s.lab.id=="big"&&__g.s.stock.steel<60&&__g.s.stock.fuel==50'); await p.go(); await p.ev('for(let i=0;i<500;i++)__g.sim.step(.1)'); await p.ok('解鎖迫擊砲','__g.s.tech.big==1&&__g.F.unlocked("mortar")')
async def grow(p): # 分區、建議位置、搬家
  T='document.querySelector("#toast").textContent.includes'
  await p.open(True); await p.start('steel'); await p.w(500); await p.shot('grow_1'); await p.ok('第 1 天只有煉鋼廠的建議位置','__g.sim.plots().map(p=>p.k).join()=="smelt"'); await p.ok('提示先蓋採集站','document.querySelector("#tip").textContent.includes("採集站")')
  await p.c('[data-k=drill]'); await p.tap(11,2) if (await p.pos(11,2))[1]>130 else await p.ev('0'); await p.c('#z-out'); await p.w(200); await p.c('#z-out') if not await p.ev('document.querySelector("#z-out").disabled') else None; await p.tap(11,3); await p.ok('點霧會說哪天開放',T+'("第 2 天才開放")'); await p.ok('霧裡沒蓋成','document.querySelector("#ok").hidden'); await p.tap(7,9); await p.c('#ok-y'); await p.build('smelt',9,8); await p.drag((7,9),(8,9),(9,9),(9,8)); await p.drag((9,8),(10,8),(11,7)); await p.ok('兩條路','__g.s.lines.length==2'); await p.shot('grow_1b')
  await p.tap(9,8); c=await p.ev('__g.s.coins'); await p.c('#panel [data-a=move]'); await p.w(200); await p.shot('grow_move'); await p.c('#ok-n') if not await p.ev('document.querySelector("#ok").hidden') else None; await p.tap(9,5); await p.c('#ok-y'); await p.w(300); await p.ok('搬家後路還在、沒花錢',f'__g.s.b[2].x==9&&__g.s.b[2].y==5&&__g.s.lines.length==2&&__g.s.coins>={c}&&__g.s.lines.every(l=>l.path.length>0)'); await p.ok('畫面跟著搬','Math.abs(__g.view.objs.get(__g.s.b[2].id).position.x-(9-9.5))<.01'); await p.ev('for(let i=0;i<600;i++)__g.sim.step(.1)'); await p.ok('搬完照樣生產','__g.s.total.steel>5')
  while await p.ev('__g.modal'): await p.g.locator('#card .btn').last.click(); await p.w(200)
  await p.tap(9,5); await p.c('#panel [data-a=move]'); await p.c('[data-k=smelt]'); await p.ok('取消搬家不會不見','!__g.sim.hold&&!!__g.sim.cell.get("9,5")&&__g.s.lines.length==2')
  for d in (2,3,4,6):
    await p.ev(f'__g.s.day={d};__g.s.phase="main";__g.s.mod={{day:{d},k:"cash"}};__g.s.seen="";__g.setView(false);__g.flow()'); await p.w(300); d<4 and await p.shot(f'grow_m{d}'); await p.go(); await p.w(300); await p.shot(f'grow_{d}')
    if d==4: await p.ok('第 4 天先提示隊友的原料','document.querySelector("#tip").textContent.includes("原油")'); await p.c('[data-k=arms]') if await p.ev('__g.s.coins=900') else None; await p.w(200); await p.shot('grow_plot'); await p.c('[data-k=arms]')
  await p.ok('第 6 天沒有霧','!__g.view.fog?.children.length'); await p.g.set_viewport_size({'width':390,'height':844}); await p.ev('__g.s.day=1;__g.setView(false)'); await p.w(400); await p.shot('grow_phone')
async def wipe(p):
  await p.open(); await p.ok('沒存檔不顯示','document.querySelector("#b-wipe").hidden'); await p.start('steel'); await p.open(); await p.start('fuel',2); await p.ev('__g.s.day=5;__g.save()'); await p.c('#b-help') if not await p.ev('__g.modal') else await p.go() or await p.c('#b-help')
  await p.c('[data-wipe]'); await p.c('#card [data-n]'); await p.ok('取消回到說明、進度還在','__g.s.day==5&&!!document.querySelector("[data-wipe]")'); await p.c('[data-wipe]'); await p.w(200); await p.shot('wipe_ask'); await p.c('[data-y]'); await p.ok('清掉 2 號、留下 1 號','!localStorage["front-base-v2-2"]&&!!localStorage["front-base-v2-1"]&&!!document.querySelector("#card [data-r]")')
  await p.c('[data-r=steel]'); await p.go(); await p.ok('重新從第 1 天','__g.s.day==1&&__g.s.coins==110&&__g.s.b.length==1'); await p.open(); await p.ok('重開還是第 1 天','JSON.parse(localStorage["front-base-v2-2"]).day==1'); await p.shot('wipe_title'); await p.c('#b-wipe'); await p.c('[data-w="1"]'); await p.c('[data-y]'); await p.ok('標題清掉 1 號','!localStorage["front-base-v2-1"]&&!!localStorage["front-base-v2-2"]'); await p.g.set_viewport_size({'width':390,'height':844}); await p.c('[data-x]'); await p.w(300); await p.shot('wipe_phone')
async def skir(p):
  sim='(()=>{const b=__g.B;for(let i=0;i<9000&&!b.over;i++)b.step(.05);return b.over})()'
  await p.open(True); await p.start('steel'); await p.ev('__g.s.day=5;__g.s.phase="pick";__g.s.mod={day:5,k:"loot"};__g.s.tech={big:1};__g.s.coins=900;__g.s.stock={steel:90,fuel:60,plank:60,ammo:60};__g.setView(true)'); await p.c('[data-a=skir]'); await p.ok('沒有塔不能打','!__g.B')
  await p.ev('__g.s.fort=__g.autoPlace([..."mmmmmm"].map((c,i)=>({k:"mortar",id:700+i,lv:0,paid:50})),__g.F);__g.setView(true);__g.flow()'); await p.w(300); await p.shot('skir_done'); await p.c('#card [data-f]'); await p.w(400); await p.shot('skir_front')
  await p.c('[data-a=skir]'); await p.ok('只有自己的塔','__g.B.raid.daily&&__g.F.s.mate.length==0'); await p.ev('(()=>{const b=__g.B;for(let i=0;i<9000&&b.z.length<5;i++)b.step(.05)})()'); await p.w(300); await p.shot('skir_fly'); a=await p.ev('[__g.s.coins,__g.s.b.length]'); await p.ok('迫擊砲守不住飛行',sim+'=="lose"'); await p.g.wait_for_selector('#card [data-y]'); await p.shot('skir_lose'); await p.ok('輸了沒損失',f'__g.s.tries==1&&__g.s.coins=={a[0]}&&__g.s.fort.length==6'); await p.go()
  await p.ev('__g.s.fort=__g.autoPlace([..."gggggggggggggggggg"].map((c,i)=>({k:i<14?"gun":"mortar",id:800+i,lv:0,paid:50})),__g.F);__g.setView(true)'); await p.c('[data-a=skir]'); await p.ok('機槍守住',sim+'=="win"'); await p.g.wait_for_selector('#card [data-p]'); await p.shot('skir_win'); await p.ok('懸賞拿到 2 個零件、不同種','__g.s.won==5&&Object.keys(__g.s.parts).length==2'); await p.c('#card [data-p]'); await p.shot('skir_parts'); await p.c('[data-x]')
  await p.ev('__g.addPart("ice");__g.addPart("ice");__g.addPart("ice")'); await p.w(300)
  while await p.ev('__g.modal'): await p.g.locator('#card .btn').last.click(); await p.w(200)
  x,y=await p.ev('[__g.s.fort[0].x,__g.s.fort[0].y]'); await p.tap(x,y); pw=await p.ev('__g.F.power()'); await p.c('#panel [data-a=part]'); await p.c('#card [data-m="ice,0"]'); await p.shot('skir_fit'); await p.c('#card [data-p="ice,1"]'); await p.ok('合成後裝上，戰力變高',f'__g.s.fort[0].part.k=="ice"&&__g.s.fort[0].part.lv==1&&__g.F.power()>{pw}'); await p.w(400); await p.shot('skir_gem')
  await p.c('#panel [data-a=x]'); await p.c('[data-a=skir]'); c=await p.ev('__g.s.coins'); await p.ev(sim); await p.g.wait_for_selector('#card [data-go]'); await p.ok('練習不再給獎',f'__g.s.coins=={c}&&Object.values(__g.s.parts).flat().reduce((a,b)=>a+b)<=3'); await p.go(); await p.ev('__g.save()'); await p.open(True); await p.c('#slots [data-n="1"]'); await p.w(400); await p.ok('重開零件還在','__g.s.fort[0].part.k=="ice"&&__g.s.won==5')
  for n,x,y in(('land',844,390),('phone',390,844)):
    if await p.ev('__g.modal'): await p.g.locator('#card .btn').last.click()
    await p.ev('__g.s.won=0;__g.setView(true)'); await p.g.set_viewport_size({'width':x,'height':y}); await p.w(400); await p.ok(n+' 開始突襲按得到','(()=>{const b=document.querySelector("#order [data-a=skir]").getBoundingClientRect(),q=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return q?.dataset.a=="skir"})()'); await p.shot('skir_'+n)
  await p.ev('__g.s.day=9;__g.s.mod=null;__g.flow()'); await p.w(300); await p.shot('skir_drop_phone')
async def raid(p):
  await p.open(); await p.start('steel'); await p.week('missile','gun',0); await p.ev('__g.s.fort=[];__g.save()'); await p.open(True); await p.c('#slots [data-n="1"]'); await p.w(400); await p.shot('raid_intro'); await p.go()
  await p.c('[data-a=raid]'); await p.c('[data-y]'); await p.ev('(()=>{const b=__g.B;for(let i=0;i<9000&&!b.over;i++)b.step(.05)})()'); await p.go(); await p.ok('輸了可重來','__g.s.phase=="raid"&&__g.s.raidTry==1&&!__g.B&&__g.front()')
  await p.week('missile','gun',0); await p.open(True); await p.c('#slots [data-n="1"]'); await p.w(500)
  if await p.ev('__g.modal'): await p.go()
  await p.w(300); await p.shot('raid_ready'); await p.c('[data-a=raid]'); await p.ok('機器人守另一半','__g.F.s.mate.length==__g.s.fort.length')
  await p.ev('(()=>{const b=__g.B;for(let i=0;i<9000&&!(b.wave==5&&b.z.some(z=>z.k=="king"));i++)b.step(.05)})()'); await p.w(400); a=await p.ev('__g.s.stock.ammo'); await p.c('[data-aid=bomb]'); x,y=await p.ev('__g.B.path[8]'); await p.tap(x,y); await p.w(300); await p.shot('raid_fight'); await p.c('[data-a=speed]'); await p.ok('加速','__g.B.speed==2'); await p.ok('空襲扣彈藥',f'__g.s.stock.ammo=={a}-4')
  await p.ev('(()=>{const b=__g.B;for(let i=0;i<9000&&!b.over;i++)b.step(.05)})()'); await p.g.wait_for_selector('#card [data-go]',timeout=45000); await p.w(200); await p.shot('raid_win'); await p.ok('贏了','__g.s.phase=="free"&&__g.s.wins==1&&__g.s.bp==1'); await p.go(); await p.c('[data-p]'); await p.w(600)
  await p.c('#b-end'); await p.c('[data-next]'); await p.go(); await p.w(300); await p.g.locator('#card [data-d]').first.click(); await p.w(300); await p.ok('進第 2 週、塔收回庫存','__g.s.day==8&&__g.s.phase=="main"&&__g.s.fort.length==0&&__g.s.store.length==12'); await p.shot('raid_week2'); await p.go(); await p.c('#pw'); c=await p.ev('__g.s.coins'); await p.c('[data-k=missile]'); await p.tower('missile'); await p.c('#ok-y'); await p.w(300); await p.ok('庫存免費重擺',f'__g.s.fort.length==1&&__g.s.store.length==11&&__g.s.coins=={c}'); await p.shot('raid_front2')
async def local(p):
  await p.open(); await p.start('steel'); await p.ev('__g.s.stock.steel=50;__g.s.stock.fuel=0;__g.save()'); await p.c('#b-team'); await p.ok('還沒有隊友','document.querySelector("#card").textContent.includes("機器人")'); await p.c('[data-x]'); await p.open()
  await p.start('fuel',2); await p.open(); await p.c('#slots [data-n="1"]'); await p.w(300)
  if await p.ev('__g.modal'): await p.go()
  await p.c('#b-team'); await p.c('[data-give=steel][data-n="20"]'); await p.w(200); await p.shot('local_team'); await p.ok('寄出扣倉庫、有謝禮','__g.s.stock.steel==30&&__g.s.sent==20&&__g.s.outbox.length==0'); c=await p.ev('__g.s.coins'); await p.c('[data-buy]'); await p.c('[data-y]'); await p.ok('向總部買',f'__g.s.stock.fuel==10&&__g.s.coins=={c}-40'); await p.c('[data-x]'); await p.open()
  await p.c('#slots [data-n="2"]'); await p.w(400); await p.shot('local_mail'); await p.ok('2 號收到鋼材','__g.s.stock.steel==20&&__g.s.inbox.length==0'); await p.go()
  # 出貨：指揮部 → 化工廠
  await p.ev('__g.s.day=4;__g.s.coins=999;__g.s.stock.steel=30'); await p.build('chem',14,6); await p.drag((12,6),(13,6),(14,6)); await p.ok('指揮部可以出貨','__g.s.lines.length==1'); await p.ev('for(let i=0;i<60;i++)__g.sim.step(.1)'); await p.tap(13,6); await p.w(200); await p.c('#panel [data-a=off]'); await p.ok('可以暫停運送','(()=>{const a=__g.s.stock.steel;for(let i=0;i<200;i++)__g.sim.step(.1);return __g.s.lines[0].off&&__g.s.stock.steel==a})()'); await p.shot('local_off'); await p.g.set_viewport_size({'width':844,'height':390}); await p.w(400); await p.shot('local_off_s'); await p.ok('手機橫放面板按得到','(()=>{const p=document.querySelector("#panel"),r=p.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+1})()'); await p.g.set_viewport_size({'width':1180,'height':820}); await p.w(400); await p.c('#panel [data-a=off]'); await p.c('#panel [data-a=x]'); await p.drag((12,7),(13,7),(14,7)); await p.ev('__g.s.stock.fuel=30;for(let i=0;i<200;i++)__g.sim.step(.1)'); await p.ok('化工廠做出燃燒彈','__g.s.b.find(b=>b.k=="chem").out>0'); await p.tap(14,6); await p.w(200); await p.shot('local_chem')
async def land(p):
  await p.open(); await p.start('fuel'); await p.ev('__g.s.day=8;__g.s.phase="main";__g.s.coins=2000;__g.s.stock={plank:90,fuel:99,steel:50};__g.save()'); await p.open(); await p.c('#slots [data-n="1"]'); await p.w(300)
  await p.g.locator('#card [data-d]').first.click(); await p.w(200); await p.ev('__g.s.coins=2000;__g.s.stock.plank=90')
  while await p.ev('__g.modal'): await p.shot('land_day8'); await p.go(); await p.w(200)
  await p.c('#b-land'); await p.w(200); await p.shot('land_list'); await p.c('[data-open=farm]'); await p.c('[data-y]'); await p.w(500); await p.ok('開墾農場','__g.s.lands.length==1&&__g.s.coins==1850&&__g.s.stock.plank==70&&__g.A.land=="farm"'); await p.w(400); await p.shot('land_farm0')
  await p.build('drill',9,5) if False else None
  await p.build('drill',5,7); await p.c('[data-k=mess]'); await p.tap(3,7); await p.ok('太近不能蓋','document.querySelector("#toast").textContent.includes("空一格")'); await p.c('[data-k=mess]'); await p.build('mess',4,5); await p.drag((5,7),(5,6),(4,6),(4,5)); await p.drag((4,5),(3,5),(3,6),(2,6)); await p.ok('農場鋪路','__g.s.lands[0].lines.length==2&&__g.s.lines.length==0'); await p.ev('for(let i=0;i<900;i++)__g.sim.step(.1)'); await p.ok('做出軍糧','__g.s.stock.ration>5'); await p.w(400); await p.tap(4,5); await p.w(200); await p.shot('land_farm')
  await p.c('#b-land'); await p.c('[data-open=mine]'); await p.c('[data-y]'); await p.w(400); await p.build('drill',10,1); await p.build('fab',9,3); await p.drag((10,1),(10,2),(10,3)); await p.drag((7,4),(8,4),(9,4)); await p.drag((9,3),(8,3),(7,3),(7,4)); await p.ok('礦山三條路','__g.s.lands[1].lines.length==3'); await p.ev('for(let i=0;i<900;i++)__g.sim.step(.1)'); await p.ok('做出晶片','__g.s.stock.chip>3'); await p.w(400); await p.shot('land_mine')
  await p.c('[data-a=home]'); await p.ok('回主基地','__g.A===__g.sim'); await p.c('#pw'); await p.ok('到前線','__g.front()'); await p.ev('__g.save()'); await p.open(); await p.c('#slots [data-n="1"]'); await p.w(300); await p.ok('重開還在','__g.s.lands.length==2&&__g.sim.subs[1].s.lines.length==3')
  for i,k in enumerate(('forest','port')): await p.ev(f'__g.s.day=30;__g.s.coins=9999;Object.assign(__g.s.stock,{{ration:99,fuel:99,chip:99,plank:99}});__g.setView(__g.sim.openLand("{k}"))'); await p.w(400); await p.shot('land_'+k)
async def zoom(p):
  await p.g.set_viewport_size({'width':844,'height':390}); await p.open(); await p.start('steel'); gap='(()=>{const a=__g.view.screen(7,9,0),b=__g.view.screen(8,9,0);return b[0]-a[0]})()'; g0=await p.ev(gap)
  z0=await p.ev('__g.view.z'); say('進場倍率',z0); await p.shot('big_start'); await p.ok('進場就夠大',gap+'>38'); await p.c('#z-in'); g1=await p.ev(gap); say('一格寬度',round(g0),'→',round(g1)); await p.ok('按鈕放大',f'__g.view.z>{z0}*1.4')
  # 用合成觸控：手指 a、b
  await p.ev('''window.T=(t,id,x,y)=>document.querySelector("#cv").dispatchEvent(new PointerEvent(t,{pointerId:id,clientX:x,clientY:y,bubbles:true}));window.at=(x,y)=>__g.view.screen(x,y,0)''')
  await p.ev('(()=>{const a=at(6,5);T("pointerdown",1,500,200);for(let i=1;i<=10;i++)T("pointermove",1,500-i*9,200-i*8);T("pointerup",1,410,120);const b=at(6,5);window.pan=[b[0]-a[0],b[1]-a[1]]})()'); await p.ok('單指移動跟著手指','Math.abs(pan[0]+90)<2&&Math.abs(pan[1]+80)<2&&__g.s.b.length==1')
  await p.ev('(()=>{const h=[[7,9],[8,9]];for(let i=0;i<30&&(at(7,9)[1]>240||at(7,9)[0]<300);i++)__g.view.panBy(at(7,9)[0]<300?20:0,at(7,9)[1]>240?-20:0)})()')
  await p.build('drill',7,9); await p.ok('放大後蓋得準','__g.s.b.length==2&&__g.s.b[1].x==7&&__g.s.b[1].y==9'); await p.shot('zoom_in')
  n='__g.s.lines.length'; await p.ev('window.z9=__g.view.z'); await p.ev('(()=>{const a=at(7,9);T("pointerdown",1,a[0],a[1]);T("pointerdown",2,a[0]+120,a[1]);for(let i=1;i<=10;i++){T("pointermove",1,a[0]+i*3,a[1]);T("pointermove",2,a[0]+120-i*3,a[1])}T("pointerup",1,0,0);T("pointerup",2,0,0)})()'); await p.ok('從機器上兩指縮小，不會誤鋪路',n+'==0&&__g.view.z<window.z9&&!__g.modal')
  for i in range(5):
    if await p.ev('document.querySelector("#z-out").disabled'): break
    await p.c('#z-out')
  await p.ok('可以看全圖','__g.view.z==1'); await p.w(300); await p.shot('big_all'); await p.ev('__g.setView(false)'); await p.ok('回到好點的大小',f'Math.abs({gap}-{g0})<.5'); await p.drag((7,9),(8,9),(9,9),(10,8),(11,7)); await p.ok('正常大小照樣鋪路',n+'==1')
  # 決戰：兩人同時點兩隻殭屍不會縮放
  await p.week('missile','gun'); await p.open(); await p.c('#slots [data-n="1"]'); await p.w(400)
  while await p.ev('__g.modal'): await p.go(); await p.w(200)
  await p.ev('__g.goRaid(1);__g.B.raid.x=900;for(let i=0;i<120;i++)__g.B.step(.05)'); await p.ev('''window.T=(t,id,x,y)=>document.querySelector("#cv").dispatchEvent(new PointerEvent(t,{pointerId:id,clientX:x,clientY:y,bubbles:true}))''')
  await p.ev('(()=>{const [a,b]=[__g.B.z[0],__g.B.z.at(-1)];window.H=[a,b,a.hp,b.hp];const s=[a,b].map(z=>__g.view.screen(z.x,z.y,.45));s.forEach((q,i)=>T("pointerdown",i+1,...q));s.forEach((q,i)=>T("pointermove",i+1,q[0]+40*i,q[1]));s.forEach((q,i)=>T("pointerup",i+1,...q))})()'); await p.ok('兩人同點殭屍不縮放','__g.view.z==1&&H[0].hp<H[2]&&H[1].hp<H[3]')
async def flow(p): # 面板要說出誰最慢
  txt=lambda s:f'document.querySelector("#panel").textContent.includes("{s}")'
  await p.open(); await p.start('steel'); await p.ev('__g.s.day=8;__g.s.phase="free";__g.s.coins=9999;__g.sim.ev=()=>({name:"",desc:""});__g.setView(false)'); await p.build('drill',7,9); await p.build('smelt',9,8); await p.drag((7,9),(7,8),(8,8),(9,8)); await p.drag((9,8),(10,8),(11,8),(11,7))
  await p.tap(9,8); await p.w(200); await p.ok('同級剛剛好',txt('剛剛好，每分鐘 20 份')); await p.shot('flow_even'); await p.c('#panel [data-a=up]'); await p.c('[data-y]'); await p.w(200); await p.ok('說出進來的路最慢',txt('進來的路是 1 級')); await p.shot('flow_slow'); await p.c('#panel [data-a=x]')
  await p.tap(10,8); await p.w(200); await p.ok('路的面板說不夠',txt('這條路只能運 20 份')); await p.shot('flow_road'); await p.c('#panel [data-a=car]'); await p.c('[data-y]'); await p.w(200); await p.ok('升級後對得上',txt('每分鐘運 30 份')); await p.c('#panel [data-a=x]')
  await p.build('drill',11,1); await p.drag((11,1),(10,2),(9,7),(9,8)); await p.ok('小工廠不能接第二條進料','__g.s.lines.length==2&&document.querySelector("#toast").textContent.includes("只能接 1 條")')
  await p.ev('__g.s.lines.forEach(l=>l.cars=2);__g.s.b.forEach(b=>b.lv=b.k=="hq"?undefined:2)'); n='(()=>{for(let i=0;i<600;i++)__g.sim.step(.1);const a=__g.s.total.steel;for(let i=0;i<1800;i++)__g.sim.step(.1);return Math.round((__g.s.total.steel-a)/3)})()'; v=await p.ev(n); say('3 級整條線每分鐘',v); await p.ok('3 級運得走',f'{v}>=38')
  await p.build('smelt2',13,2) ; await p.w(300); await p.ok('大煉鋼廠佔 2×2','__g.s.b.some(b=>b.k=="smelt2"&&b.n==2)'); await p.tap(13,2); await p.w(200); await p.shot('flow_big'); await p.c('#panel [data-a=x]'); await p.c('#b-help'); await p.w(200); await p.ev('document.querySelector(".rates").scrollIntoView()'); await p.shot('flow_help'); await p.go()
async def depot(p): # 重現：指揮部旁邊擠滿，兵工廠接不到燃料
  await p.open(); await p.start('steel'); await p.ev('__g.s.day=8;__g.s.phase="free";__g.s.coins=9999;__g.s.stock={fuel:90,steel:90,plank:90};__g.setView(false)')
  await p.build('arms',14,1); await p.build('depot',14,4); await p.drag((14,4),(14,3),(14,2)); await p.drag((14,4),(13,4),(13,2),(14,2)); await p.drag((15,2),(15,3),(15,4)); await p.ok('兩種料各一條、收貨一條','__g.s.lines.length==3&&__g.s.lines[0].item!=__g.s.lines[1].item&&__g.s.b.some(b=>b.k=="depot")')
  await p.ev('for(let i=0;i<500;i++)__g.sim.step(.1)'); await p.ok('兵工廠拿到燃料、彈藥回倉庫','__g.s.stock.ammo>=6&&__g.s.stock.fuel<90'); await p.tap(15,5); await p.w(300); await p.shot('depot'); await p.c('#panel [data-a=x]')
  await p.build('depot',4,5); await p.build('depot',6,10); await p.c('[data-k=depot]'); await p.ok('最多 3 座','document.querySelector("#toast").textContent.includes("最多 3 座")')
  await p.tap(4,5); await p.c('#panel [data-a=del]'); await p.c('[data-y]'); await p.ok('可以拆','__g.s.b.filter(b=>b.k=="depot").length==2')
async def net(b):
  A=P(await (await b.new_context(viewport={'width':820,'height':560})).new_page(),'甲'); B=P(await (await b.new_context(viewport={'width':820,'height':560})).new_page(),'乙')
  for p,r,args in((A,'steel',('missile','gun')),(B,'fuel',('tesla','fire'))): await p.open(); await p.start(r); await p.week(*args)
  await A.ev('__g.s.fort[0].part={k:"ice",lv:1};__g.save()'); await B.ev('__g.s.mod={day:3,k:"cash"};__g.s.fort[1].part={k:"twin",lv:2};__g.s.day=3;__g.s.phase="main";__g.save()') # 乙還在第 3 天，也能來幫忙
  await A.ev('__g.s.stock.steel=90'); await A.c('#b-team'); await A.c('[data-give=steel][data-n="20"]'); await A.ok('沒連線先待寄','__g.s.outbox.length==1'); await A.c('[data-host]'); await A.g.wait_for_selector('.code',timeout=30000); code=await A.g.inner_text('.code')
  await B.c('#b-team'); await B.g.fill('#room',code); s0=await B.ev('__g.s.stock.steel'); await B.c('[data-join]')
  for p in(A,B): await p.g.wait_for_function('__g.net.peer',timeout=30000)
  await A.w(1500); await A.shot('net_team'); await B.ok('連上後收到待寄',f'__g.s.stock.steel=={s0}+20'); await A.ok('待寄清空','__g.s.outbox.length==0')
  f0=await A.ev('__g.s.stock.fuel'); await B.c('[data-give=fuel][data-n="10"]'); await A.w(1200); await A.ok('即時收到燃料',f'__g.s.stock.fuel=={f0}+10')
  for p in(A,B): await p.c('#card [data-x]'); await p.w(400)
  await A.ev('__g.setView(true)'); await A.w(900)
  if await A.ev('__g.modal'): await A.go()
  await A.ok('看得到隊友砲塔','__g.F.s.mate.length>=11&&__g.F.s.mate.every(d=>["tesla","fire"].includes(d.k))&&!__g.F.s.mate.some(d=>__g.s.fort.some(o=>o.x==d.x&&o.y==d.y))')
  await A.ok('看得到隊友的零件','__g.F.s.mate.some(d=>d.part?.k=="twin"&&d.part.lv==2)'); await B.ok('對方也看得到','__g.F.s.mate.some(d=>d.part?.k=="ice")')
  if await B.ev('__g.modal'): await B.go()
  await A.c('[data-a=raid]'); await B.g.wait_for_selector('#card [data-y]'); await B.shot('net_ask'); await B.c('#card [data-y]'); await A.g.wait_for_function('__g.B'); await B.ok('乙是跟隨端','__g.B.remote'); await A.ok('甲是主機','!__g.B.remote')
  await A.ev('__g.B.raid.x=900'); await A.g.wait_for_function('__g.B.z.length>3',timeout=30000); await B.w(700); await B.ok('乙看得到殭屍','__g.B.z.length>2'); say('兩邊位置差',await A.ev('__g.B.z[0].x.toFixed(2)'),await B.ev('__g.B.z[0].x.toFixed(2)'))
  h=await A.ev('(()=>{const z=__g.B.z.at(-1);z.hp=z.max=9e5;window.zid=z.id;return z.id})()'); await B.w(500); await B.ev(f'(()=>{{const z=__g.B.z.find(z=>z.id=={h});for(let i=0;i<5;i++)__g.B.tap(z)}})()'); await A.w(700); await A.ok('乙點殭屍有扣血','(__g.B.z.find(z=>z.id==zid)?.hp??0)<9e5-5*2000')
  f=await B.ev('__g.s.stock.fuel'); await B.c('[data-aid=ice]'); x,y=await B.ev('__g.F.s.path[6]'); await B.tap(x,y); await A.w(600); await A.ok('乙的冷凍彈生效','__g.B.cd.ice>5'); await B.ok('乙扣自己的燃料',f'__g.s.stock.fuel=={f}-6'); await A.shot('net_fightA'); await B.shot('net_fightB')
  await A.ev('(()=>{const b=__g.B;b.raid.x=1;b.z.forEach(z=>z.hp=1);for(let i=0;i<9000&&!b.over;i++)b.step(.05)})()')
  for p in(A,B): await p.g.wait_for_selector('#card [data-go]',timeout=60000)
  await A.ok('甲過關','__g.s.phase=="free"&&__g.s.wins==1'); await B.ok('乙幫忙拿獎勵、進度不變','__g.s.phase=="main"&&__g.s.day==3&&!__g.s.wins'); await B.shot('net_winB')
  await A.g.close(); await B.g.wait_for_function('!__g.net.peer',timeout=30000); await B.ok('斷線後照常','!__g.net.on')
async def size(p):
  await p.open(True); await p.start('steel'); await p.w(500); say('繪製次數/三角形',await p.ev('[__g.view.r.info.render.calls,__g.view.r.info.render.triangles]'))
  clear='(()=>{const o=document.querySelector("#order").getBoundingClientRect(),b=document.querySelector("#bar").getBoundingClientRect(),t=document.querySelector("#top").getBoundingClientRect();return o.bottom<=b.top+1&&t.right<=innerWidth+1&&t.bottom<=o.top+1})()'
  for n,x,y in(('land',844,390),('phone',390,844),('port',820,1180),('ipad',1180,820)):
    await p.g.set_viewport_size({'width':x,'height':y})
    for d,ph in((1,'main'),(2,'chal'),(4,'main'),(4,'chal'),(5,'chal'),(6,'chal'),(6,'main')): await p.ev(f'__g.s.day={d};__g.s.phase="{ph}"'); await p.w(330); (await p.ev(clear)) or say('失敗',n,d,ph,'訂單卡被擋')
    await p.shot('size_'+n)
  await p.ev('__g.s.day=5;__g.s.phase="main";__g.setView(true)')
  for n,x,y in(('fland',844,390),('fphone',390,844)): await p.g.set_viewport_size({'width':x,'height':y}); await p.w(400); await p.ok(n+' 前線卡片','('+clear+')'); await p.shot('size_'+n)
async def main():
  async with async_playwright() as pw:
    b=await (pw.webkit if PART=='safari' else pw.chromium).launch()
    if PART=='net': await net(b)
    else: await {'grow':grow,'wipe':wipe,'skir':skir,'base':base,'safari':base,'raid':raid,'land':land,'zoom':zoom,'flow':flow,'depot':depot,'local':local,'size':size}[PART](P(await b.new_page(viewport={'width':1180,'height':820})))
    await b.close(); say('完成')
asyncio.run(main())
