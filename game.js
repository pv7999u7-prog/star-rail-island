// 前線補給站：操作、每日流程、存檔、家長專區
import { Sim, isHq, sizeOf, newState, W, H, ITEMS, KINDS, DECOS, TOWERS, PROPS, ROLES, PERKS, EVENTS, WEEK, BUY, RATE, RAW, TECHS, LANDS, ZONES, FOES, PARTS, DROPS, foesOf, skirOf, dropsOf, dropReady, takeDrop, dropMod, partName, okPart, lootPart, addPart, mergePart, fitPart, frontState, migrate, autoPlace, labGoal, ordersOf, powerGoal, raidGoal, sendGoal, daysLeft, dow, weekOf, raidOf, powerOf, key } from './sim.js?v=15';
import { View } from './view.js?v=15';
import { ICON } from './icons.js?v=15';
import { Battle, Remote, SUPPORT, ZOMBIES } from './battle.js?v=15';
const $ = q => document.querySelector(q), ic = k => `<span class="ic">${ICON[k]}</span>`, kic = k => `<span class="ic">${ICON[k]}</span>`;
const Q = new URLSearchParams(location.search), FAST = Q.has('test') ? +(Q.get('test') || 1) : 1;
document.querySelectorAll('[data-i]').forEach(e => { e.innerHTML = ICON[e.dataset.i]; });
const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };
const gap = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { toast('這台裝置沒辦法存檔'); return false; } };
const SAVE = n => 'front-base-v2-' + n;
const view = new View($('#cv'));
let moving = null, slot = 0, sim = new Sim(newState()), s = sim.s, playing = false, frozen = false, tool = null, ghost = null, drag = null, sel = null, hintOn = false, B = null, aid = null, warned = false, saveT = 0;
let F = new Sim(frontState(s)), A = sim; // sim＝基地、F＝前線、A＝現在畫面上的那一個
const front = () => A === F, hqAt = () => [A.s.b[0].x + .5, A.s.b[0].y + .5];
function newFront(w) { const f = front(); F = new Sim(frontState(s, w)); if (f) A = F; mateFort(); }

// ── 聲音 ──
let ac, snd = get('star-rail-snd', true);
const tone = (f, t = 0, d = .12, v = .07, type = 'triangle') => { if (!snd || !ac) return; const o = ac.createOscillator(), g = ac.createGain(), a = ac.currentTime + t; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, a); g.gain.exponentialRampToValueAtTime(.0001, a + d); o.connect(g).connect(ac.destination); o.start(a); o.stop(a + d); };
const sfx = { tap: () => tone(620, 0, .06), put: () => { tone(220, 0, .1, .12); tone(440, .06, .1); }, rail: () => [523, 659, 784].forEach((f, i) => tone(f, i * .06)), coin: () => { tone(988, 0, .07, .035); tone(1319, .06, .12, .035); }, no: () => tone(170, 0, .16, .08, 'square'), win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * .12, .25, .09)), shot: () => tone(1200, 0, .03, .02, 'square'), boom: () => { tone(90, 0, .3, .14, 'sawtooth'); tone(55, .05, .35, .12); }, alarm: () => [0, .35, .7].forEach(t => { tone(700, t, .15, .05, 'square'); tone(520, t + .16, .15, .05, 'square'); }), horn: () => [330, 415].forEach(f => { tone(f, 0, .35, .06, 'sawtooth'); tone(f, .45, .7, .06, 'sawtooth'); }) };
addEventListener('pointerdown', () => { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); }, true);
const sndLabel = () => { $('#b-snd').innerHTML = ic(snd ? 'snd' : 'mute'); };
$('#b-snd').onclick = () => { snd = !snd; put('star-rail-snd', snd); sndLabel(); sfx.tap(); }; sndLabel();

let toastT; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2300); }
function floatText(html, x, y, h = 1) { const [px, py] = view.screen(x, y, h), e = document.createElement('span'); e.innerHTML = html; e.style.left = px + 'px'; e.style.top = py + 'px'; $('#float').append(e); setTimeout(() => e.remove(), 1250); }
let modalOpen = false;
function modal(html, on = {}) { cancelTool(); modalOpen = true; $('#card').innerHTML = html; $('#modal').hidden = false; $('#card').scrollTop = 0; for (const q in on) $('#card').querySelectorAll(q).forEach(e => { e.onclick = () => { sfx.tap(); on[q](e); }; }); }
function closeModal() { modalOpen = false; $('#modal').hidden = true; }
const ask = (title, text, yes, fn, back = closeModal) => modal(`<h2>${title}</h2><p>${text}</p><div class="row"><button class="btn sub" data-n>先不要</button><button class="btn" data-y>${yes}</button></div>`, { '[data-n]': back, '[data-y]': () => { closeModal(); fn(); } });

// ── 存檔與每日紀錄 ──
const rec = () => { let r = s.log.find(l => l.date === s.date && l.day === s.day); if (!r) s.log.push(r = { date: s.date, day: s.day, sec: 0, built: 0, lines: 0, orders: 0, hints: 0, face: 0 }); return r; };
function save() { if (slot && !frozen) put(SAVE(slot), s); }
addEventListener('pagehide', save);
addEventListener('visibilitychange', () => { if (document.hidden) save(); else if (playing && gap(s.date, today()) > 0) enter(slot); });

const onSim = (t, d) => {
  if (t === 'tech' && playing) { sfx.win(); toast(`研發完成：${TECHS[d].name(s.role)}`); setTimeout(() => { hello('fort'); save(); if (!modalOpen) { bar(); ui(); } }, 0); }
  if (frozen || !playing) return;
  if (t === 'deliver' && d.sim !== A) return;
  if (t === 'deliver') { floatText(ICON[d.item] + '+' + d.n, ...hqAt(), 1.9); sfx.coin(); }
  if (t === 'order') { rec().orders++; save(); sfx.win(); view.burst(...hqAt(), 0xffd45e); setTimeout(flow, 900); }
};
function load(n) { D = null; slot = n; s = migrate(get(SAVE(n), null)); if (!s || s.v !== 3) s = newState(); sim = new Sim(s, onSim); F = new Sim(frontState(s)); A = sim; mateFort(); view.load(sim); view.sync(sim); }

function enter(n, skip) {
  if (!(get(SAVE(n), null)?.v >= 2)) return chooseRole(n);
  save(); playing = false; frozen = false; if (B) stopRaid(); closeModal(); cancelTool(); select(null); load(n); const t = today(), first = !s.date, nights = skip ? 1 : first ? 0 : gap(s.date, t);
  let got = null, moved = false;
  if (nights > 0) { got = sim.offline(nights); moved = sim.nextDay(); s.date = t; s.active = 0; s.closed = false; s.bonus = 0; newFront(); }
  if (first) s.date = t;
  const mail = s.inbox.splice(0).filter(m => sim.receive(m));
  D = null; playing = true; warned = false; hintOn = true; rec(); save(); view.sync(sim); view.night(false); document.body.classList.remove('night');
  $('#title').hidden = true; for (const q of ['#top', '#bar', '#order']) $(q).hidden = false; bar(); ui(); layout(); settle(); hello();
  if (s.closed) return closed();
  if (got || mail.length) return harvest(got || { got: {}, coins: 0 }, mail); flow();
}
function chooseRole(n) {
  const other = get(SAVE(3 - n), null)?.role;
  modal(`<h2>選你的基地</h2><p>兩種基地的資源不一樣。一個人也能做出全部的武器，互相寄送可以做更多。兄弟兩人請<b>各選一種</b>。</p><div class="pick two">${Object.entries(ROLES).map(([k, d]) => `<button data-r="${k}">${ic(d.P)}${d.name}<small>生產${ITEMS[d.P].name}和${ITEMS[d.X].name}<br>專長：${TOWERS[d.small].name}、${TOWERS[d.big].name}${other === k ? `<br><b>${3 - n} 號基地已經選了這種</b>` : ''}</small></button>`).join('')}</div><button class="btn sub" data-x>返回</button>`,
    { '[data-r]': e => { put(SAVE(n), newState(e.dataset.r)); enter(n); }, '[data-x]': closeModal });
}
function harvest(g, mail = []) {
  const L = Object.entries(g.got);
  modal(`<h2>早安，指揮官！</h2>${mail.length ? `<p><b>隊友寄來：</b></p><div class="goods">${mail.map(m => `<div>${ic(m.item)}${m.n}</div>`).join('')}</div>` : ''}<p>${L.length ? '昨晚卡車沒有停，指揮部收到了：' : '昨晚沒有貨送到指揮部。把補給路接到指揮部，明天就會有收成。'}</p><div class="goods">${L.map(([i, n]) => `<div>${ic(i)}${n}</div>`).join('')}${g.coins ? `<div>${ic('coin')}+${g.coins}</div>` : ''}</div><button class="btn" data-go>開始今天的工作</button>`, { '[data-go]': () => { closeModal(); sfx.coin(); flow(); } });
}
// 依目前狀態決定要跳什麼視窗
function flow() {
  if (!playing || frozen || B) return; bar(); ui();
  if (modalOpen) return void setTimeout(flow, 600);
  if (s.bp) return blueprint();
  if (dropReady(s)) return airdrop();
  if (s.phase === 'pick') return orderDone();
  if (s.phase === 'raid') return raidIntro();
  const o = sim.order(), k = s.day + s.phase; if (!o || s.seen === k) return; s.seen = k; const need = `<div class="goods">${Object.entries(o.need).map(([i, n]) => `<div>${ic(i)}${n}</div>`).join('')}</div>`;
  if (s.phase === 'main') {
    const zn = ZONES.find(z => z.day === s.day && z.day > 1), nk = [...Object.keys(KINDS), ...Object.keys(TOWERS)].filter(x => sim.dayOf(x) === s.day && s.day > 1 && sim.mine(x)), lg = labGoal(s.day), e = dow(s.day) === 1 && s.day > 1 ? { name: '新的一週', desc: '重新擺塔，繼續擴建基地。' } : EVENTS[dow(s.day) - 1], sg = sendGoal(s.day);
    modal(`<h2>第 ${s.day} 天・${e.name}</h2><p>${e.desc}</p><div class="next">${ic('zed')}<div><b>殭屍還有 ${daysLeft(s.day)} 天到</b><br>決戰要戰力 ${raidGoal(s.day)}，今天要到 ${powerGoal(s.day)}，現在 ${sim.power()}</div></div>${foeRow(s.day, '今天突襲')}${dow(s.day) === 1 && s.day > 1 ? `<div class="next">${ic('castle')}<div><b>新的路線！</b><br>殭屍這週走不同的路。你的塔都收回庫存了，到前線免費重新擺。</div></div>` : ''}${zn ? `<div class="next">${ic('base')}<div><b>地圖開放：${zn.name}</b><br>霧散了，新的原料和工廠今天就用得到。</div></div>` : ''}${nk.map(x => `<div class="next">${ic(x)}<div><b>新解鎖：${DEF(x).name}</b><br>${DEF(x).desc}</div></div>`).join('')}${Object.entries(LANDS).map(([k, L]) => L.day === s.day ? `<div class="next">${ic(k)}<div><b>可以開墾新土地：${L.name}</b><br>${L.tip}。按上面的「土地」。</div></div>` : L.day === s.day + 1 ? `<div class="next hide">${ic(k)}<div><b>明天開放一塊新土地</b><br>先存 ${L.coins} 金幣和${Object.keys(L.res(ROLES[s.role])).map(i => ITEMS[i].name).join('、')}。</div></div>` : '').join('')}<h3>今天的任務</h3><div class="help"><p>1. 訂單「${o.title}」：${o.text}</p><p>2. 到前線蓋攻擊塔，戰力達到 ${powerGoal(s.day)}</p><p>3. 在前線按「開始突襲」，守住拿改造零件</p>${sg ? `<p>4. 寄 ${sg} 份${ITEMS[ROLES[s.role].P].name}給隊友</p>` : ''}${lg ? `<p>${sg ? 5 : 4}. 到研究所研發一項</p>` : ''}<p>全部完成多拿 60 金幣。</p></div>${need}${flowOf(Object.keys(o.need))}<button class="btn" data-go>開工</button>`, { '[data-go]': () => { closeModal(); sfx.horn(); ui(); } });
  } else modal(`<h2>挑戰單：${o.title}</h2><p>${o.text}</p>${need}${flowOf(Object.keys(o.need))}<button class="btn" data-go>開始挑戰</button>`, { '[data-go]': () => { closeModal(); ui(); } });
}
// 配方列（row）和做法列（flowOf）；做法的一列就是一條補給路
const chip = (i, n) => `<span>${ic(i)}${n ? n + ' ' : ''}${ITEMS[i].name}</span>`;
const row = k => { const d = KINDS[k]; return `<div>${Object.entries(sim.need(k)).map(([i, n]) => chip(i, n)).join('＋')}<b>→</b><span>${kic(k)}${d.name}</span><b>→</b>${chip(d.out, 1)}</div>`; };
const maker = i => Object.keys(KINDS).find(k => KINDS[k].out === i);
function flowOf(items) {
  const rails = [], recipes = [], hq = `<span>${ic('hq')}指揮部</span>`, has = (i, a, b) => s.lines.some(l => { const f = sim.byId.get(l.from), t = sim.byId.get(l.to); return sim.itemOf(l) === i && isHq(f) === a && (b ? KINDS[t.k]?.out === b : isHq(t)); });
  const put = (from, i, to, ok) => { if (!rails.some(r => r.from === from && r.i === i && r.to === to)) rails.push({ from, i, to, ok }); };
  const add = i => { // 把 i 做出來送回指揮部
    const mk = maker(i), me = mk ? `<span>${kic(mk)}${KINDS[mk].name}</span>` : `<span>${kic('drill')}${ITEMS[i].name}採集站</span>`;
    if (mk) { for (const n of Object.keys(KINDS[mk].in)) if (RAW.includes(n)) put(`<span>${kic('drill')}${ITEMS[n].name}採集站</span>`, n, me, has(n, false, i)); else { add(n); put(hq, n, me, has(n, true, i)); } if (!recipes.includes(KINDS[mk].desc)) recipes.push(KINDS[mk].desc); }
    put(me, i, hq, has(i, false));
  };
  items.forEach(add); const left = rails.filter(r => !r.ok).length, { X, Q } = ROLES[s.role];
  return `<p class="note"><b>${left ? `還要鋪 ${left} 條補給路` : '路都接好了'}</b>，一列就是一條。手指按住左邊的機器，拖到右邊再放開。</p><div class="flow">${rails.map(r => `<div class="${r.ok ? 'ok' : ''}">${r.from}<b>→</b>${chip(r.i)}<b>→</b>${r.to}${r.ok ? '<em>已接好</em>' : ''}</div>`).join('')}</div>${recipes.length ? `<p class="note">${recipes.join('；')}</p>` : ''}${items.includes(X) ? `<p class="note"><b>${ITEMS[Q].name}可以自己做</b>，但你的地圖只有 1 格${ITEMS[sim.need(maker(Q)) && Object.keys(sim.need(maker(Q)))[0]].name}。請隊友寄會更多。</p>` : ''}`;
}
function help() {
  modal(`<h2>怎麼玩</h2><div class="help"><h3>目標</h3><p>把訂單要的貨送到指揮部。左邊的卡片會寫要送什麼、還差多少。</p>
  <h3>蓋機器</h3><p>點下面的機器，再點地圖上的格子，按「蓋在這裡」。採集站只能蓋在礦石、原油或樹林上，其他機器蓋在空地。建築之間至少要空一格，讓路可以通過。研究所、倉庫分站、兵工廠這些大建築要 2×2 的空地。</p>
  <h3>地圖會慢慢變大</h3><p>一開始只開放指揮部附近，第 2～6 天每天散開一塊霧，新的原料和它的工廠同一天來。</p>
  <h3>不知道蓋哪裡</h3><p>地上的虛線框是建議的位置，圖案是適合蓋的機器。不照著蓋也可以。</p>
  <h3>蓋錯位置</h3><p>點那座建築，按「搬家」，再點新的位置。不用錢，等級會留著，路會自動重接。</p>
  <h3>指揮部旁邊太擠</h3><p>第 4 天起可以蓋「倉庫分站」，它和指揮部共用倉庫。蓋在工廠旁邊，收貨、出貨都可以接它，每塊土地最多 3 座。</p>
  <h3>放大地圖</h3><p>兩指張開可以放大，放大後用一指拖空地可以移動。也可以按右邊的 ＋ 和 －。</p>
  <h3>鋪補給路</h3><p>手指按住一座機器，一路拖到另一座機器或指揮部再放開。卡車會自己載貨。直接接到指揮部的原料，不會變成加工品。</p>
  <h3>每分鐘做多少、運多少</h3><p>採集站、工廠、道路用同一張表，<b>三個都同一級就剛剛好</b>。路長路短都一樣。</p><table class="rates"><tr><th></th><th>1 級</th><th>2 級</th><th>3 級</th></tr><tr><td>採集站、小工廠、道路</td>${RATE.map(n => `<td>${n}</td>`).join('')}</tr><tr><td>大煉製廠（兩條路合計）</td>${RATE.map(n => `<td>${n * 2}</td>`).join('')}</tr></table><p>研發、藍圖和好天氣會讓整條線一起變快，所以還是剛剛好。</p>
  <h3>一座建築接幾條路</h3><table class="rates"><tr><th></th><th>佔地</th><th>進</th><th>出</th></tr><tr><td>採集站</td><td>1 格</td><td>0</td><td>1</td></tr><tr><td>煉鋼、煉油、木工、軍糧</td><td>1 格</td><td>1</td><td>1</td></tr><tr><td>大煉鋼、大煉油</td><td>2×2</td><td>2</td><td>2</td></tr><tr><td>兵工、化工、晶片</td><td>2×2</td><td>兩種原料各 1</td><td>1</td></tr><tr><td>指揮部、倉庫分站</td><td>2×2</td><td>不限</td><td>不限</td></tr></table><p>鋼材、燃料這些加工品都要先送回倉庫，再從倉庫運去下一座工廠。想把貨留著研發或蓋塔，就點那條路按「暫停運送」。</p>
  <h3>配方</h3><div class="flow">${Object.keys(KINDS).filter(k => KINDS[k].in && sim.mine(k)).map(row).join('')}</div>
  <h3>每天的空投和突襲</h3><p>第 2 天起，每天一開始有空投，三個選一個。寫「冒險」的獎勵比較好，但當天的殭屍會變強。</p><p>到前線按「開始突襲」，只靠自己的塔守 2 波。每天來的殭屍不一樣，換對塔就好打。輸了不會損失東西，可以一直再打。</p><div class="flow">${Object.entries(FOES).map(([k, f]) => `<div><span>${ic('foe_' + k)}${f.name}</span>${f.tip(s.role)}</div>`).join('')}</div>
  <h3>改造零件</h3><p>守住突襲會拿到零件。在前線點一座塔，按「裝零件」。隨時可以換，拆塔時零件會拿回來。兩個一樣的可以合成下一級，最高 3 級。</p><div class="flow">${Object.values(PARTS).map(p => `<div><span>${ic(p.icon)}${p.name}</span>${p.desc(0)}</div>`).join('')}</div>
  <h3>每週一次決戰</h3><p>第 7 天殭屍會沿著彎彎的路走向主堡，一共 6 波，最後一波有王。平常每天到前線，把攻擊塔蓋在路旁邊，戰力補到上面寫的數字。每週的路線都不一樣，塔會收回庫存，可以免費重新擺。</p><div class="flow">${Object.entries(TOWERS).filter(([k]) => sim.mine(k)).map(([k, d]) => `<div><span>${ic(k)}${d.name}</span>${d.tech ? '（要研發）' : ''}${d.desc}</div>`).join('')}</div>
  <h3>新土地</h3><p>第 5、8、15、22 天各開放一塊新土地，有的農作物多，有的礦產多。按上面的「土地」開墾和切換。</p><div class="flow">${['mess', 'fab'].map(row).join('')}</div><p>有的土地整塊都比較快，採集、加工、運送一起加速。</p>
  <h3>研發</h3><p>第 2 天可以蓋研究所。研發會用掉倉庫的資源，能解鎖更強的攻擊塔，還能增加傷害、射速和射程。</p>
  <h3>和隊友互相幫忙</h3><p>你的${ITEMS[ROLES[s.role].P].name}多，隊友的${ITEMS[ROLES[s.role].Q].name}多。自己的地圖只夠養 1 座${KINDS[ROLES[s.role].xf].name}，互相寄就能多開好幾座。按上面的「隊友」可以寄資源、連線一起守。打殭屍時點牠們就能幫忙，兩個人一起點更快。守不住也不會損失東西。</p>
  <h3>機器上面冒出圖示</h3><p>圖示在閃：機器缺這種原料。圖示不閃：做好的貨堆滿了，要鋪補給路運走。點機器可以看原因。</p>
  <h3>想要更快</h3><p>點機器或補給路都可以升級。整條線一起升同一級才會變快，只升一個會被最慢的那個卡住。點工廠可以看到是誰最慢。</p>
  <h3>不要了</h3><p>點它，再按「拆除」，金幣全部退還。</p><h3>想從頭開始</h3><button class="btn sub" data-wipe>清除重來</button></div><button class="btn" data-go>知道了</button>`, { '[data-wipe]': () => { if (B) return toast('先守住！'); wipe(slot, help); }, '[data-go]': () => { closeModal(); ui(); } });
}
$('#b-help').onclick = () => { sfx.tap(); if (playing && !modalOpen) help(); };
// ── 空投、突襲、零件 ──
const foeRow = (day, label) => { const [a, b] = foesOf(day); return `<div class="next">${ic('foe_' + a)}<div><b>${label}：${FOES[a].name}</b><br>${FOES[a].tip(s.role)}${a !== b ? `。還混了一些${b === 'walk' ? '普通殭屍' : FOES[b].name}` : ''}</div></div>`; };
function airdrop() {
  sfx.horn(); modal(`<h2>空投到了！選一個</h2>${foeRow(s.day, '今天突襲')}<div class="pick">${dropsOf(s).map(k => `<button data-d="${k}">${ic(k === 'tower' ? ROLES[s.role][s.tech.big ? 'big' : 'small'] : k === 'goods' ? ROLES[s.role].Q : DROPS[k].icon)}${DROPS[k].name}<small>${DROPS[k].desc(s)}</small>${DROPS[k].safe ? '' : '<em>冒險</em>'}</button>`).join('')}</div><p class="note">效果只有今天，拿到的東西會留著。</p>`,
    { '[data-d]': e => { const k = e.dataset.d; if (!takeDrop(s, k)) return; closeModal(); save(); sfx.win(); toast('選了「' + DROPS[k].name + '」'); flow(); } });
}
function orderDone() { // 交完訂單就去打突襲，挑戰單想做再做
  const k = s.day + 'done'; if (s.seen === k || s.won === s.day) return; s.seen = k;
  modal(`<h2>訂單完成！</h2>${foeRow(s.day, '今天突襲')}<p>把塔準備好就去打突襲，守住可以拿改造零件。</p><div class="row"><button class="btn sub" data-c>加碼挑戰單，拿藍圖</button><button class="btn" data-f>去前線</button></div><button class="btn sub" data-x>先留在基地</button>`, { '[data-c]': pickTier, '[data-f]': () => { closeModal(); setView(true); }, '[data-x]': () => { closeModal(); ui(); } });
}
function startSkir() {
  if (B || s.phase === 'raid' || dow(s.day) === WEEK) return; if (!s.fort.length) return toast(storeN() ? '先把庫存的塔擺出來' : '先蓋一座攻擊塔');
  cancelTool(); select(null); if (!front()) setView(true); F.s.mate = []; F.index(); view.sync(F); rec().sk = (rec().sk || 0) + 1; save();
  B = new Battle(F, weekOf(s.day), onRaid, { ...skirOf(s), tries: s.tries || 0, again: s.won === s.day }); view.battle = B; view.route(null); view.night(true); document.body.classList.add('night'); sfx.alarm(); bar(); ui(); layout(); settle();
}
const partCard = p => `<div class="who">${ic(PARTS[p.k].icon)}<div><b>${partName(p)}</b><br>${PARTS[p.k].desc(p.lv)}</div></div>`;
function skirEnd(res) {
  const { hp, hpMax, kills, raid } = B; stopRaid(); mateFort(); view.sync(A); route(); bar(); layout();
  if (res === 'win') {
    if (raid.again) { sfx.win(); return modal(`<h2>又守住了！</h2><p>打倒 ${kills} 隻，主堡剩 ${hp}/${hpMax}。</p><p>今天的零件已經拿過了，這場是練習。</p><button class="btn" data-go>好</button>`, { '[data-go]': () => { closeModal(); ui(); flow(); } }); }
    const m = dropMod(s), full = hp === hpMax, coins = raid.coins + (full ? 20 : 0), got = []; for (let i = 0; i < 1 + (m.parts || 0); i++) got.push(lootPart(s, m.lv || 0)); s.won = s.day; s.coins += coins; save(); sfx.horn(); view.burst(...hqAt(), 0xffd45e);
    modal(`<h2>${full ? '完美守住！' : '守住了！'}</h2><p>打倒 ${kills} 隻，主堡剩 ${hp}/${hpMax}。拿到 ${coins} 金幣${full ? '（完美多 20）' : ''}和零件：</p>${got.map(partCard).join('')}<p class="note">每座塔裝一個。兩個一樣的可以合成更強的。</p><div class="row"><button class="btn sub" data-go>等等再裝</button><button class="btn" data-p>去裝零件</button></div>`, { '[data-go]': () => { closeModal(); ui(); flow(); }, '[data-p]': () => { ui(); parts(); } });
  } else { s.tries = (s.tries || 0) + 1; save(); sfx.no(); modal(`<h2>差一點！</h2><p>打倒了 ${kills} 隻。東西都還在，可以馬上再打。</p>${foeRow(s.day, '敵人是')}<p>${raid.again ? '' : '下一次殭屍會弱一點。'}換一種塔、裝零件，或打的時候多點殭屍。</p><div class="row"><button class="btn sub" data-go>先準備</button><button class="btn" data-y>再打一次</button></div>`, { '[data-go]': () => { closeModal(); ui(); }, '[data-y]': () => { closeModal(); startSkir(); } }); }
}
// 零件櫃。有給塔 d 就是幫它裝
const partN = () => Object.values(s.parts || {}).reduce((n, l) => n + l[0] + l[1] + l[2], 0);
function parts(d) {
  const L = Object.entries(s.parts || {}).flatMap(([k, l]) => l.map((n, lv) => ({ k, lv, n }))).filter(p => p.n > 0).sort((a, b) => b.lv - a.lv), back = () => { closeModal(); if (d) select(d); ui(); flow(); };
  modal(`<h2>${d ? `幫${TOWERS[d.k].name}裝零件` : '改造零件'}</h2>${d ? d.part ? `<p>現在裝的是：</p>${partCard(d.part).replace(/<\/div>$/, '<button class="btn sub" data-off>拆下</button></div>')}` : '<p>這座塔還沒有零件。</p>' : '<p>到前線點一座攻擊塔，就能幫它裝零件。</p>'}<h3>零件櫃</h3>${L.length ? L.map(p => `<div class="who">${ic(PARTS[p.k].icon)}<div><b>${partName(p)}　×${p.n}</b><br>${PARTS[p.k].desc(p.lv)}</div>${p.n > 1 && p.lv < 2 ? `<button class="btn sub" data-m="${p.k},${p.lv}">2 個合成</button>` : ''}${d ? `<button class="btn" data-p="${p.k},${p.lv}">裝上</button>` : ''}</div>`).join('') : '<p>還沒有多的零件。每天守住突襲就會拿到。</p>'}<button class="btn sub" data-x>關閉</button>`, {
    '[data-x]': back, '[data-off]': () => { fitPart(s, d); fortChanged(); parts(d); }, '[data-m]': e => { const [k, lv] = e.dataset.m.split(','), p = mergePart(s, k, +lv); if (p) { save(); sfx.win(); toast('合成了 ' + partName(p)); } parts(d); },
    '[data-p]': e => { const [k, lv] = e.dataset.p.split(','); if (fitPart(s, d, k, +lv)) { fortChanged(); sfx.put(); toast(`${TOWERS[d.k].name}裝上${partName(d.part)}`); back(); } } });
}
function pickTier() {
  const c = ordersOf(s.day, s.role).chal;
  modal(`<h2>訂單完成！</h2><p>接著選一張挑戰單：<b>${c.title}</b><br>${c.text}。三種都能拿藍圖，想換也可以再選。</p><div class="pick">${c.tiers.map((t, i) => `<button data-t="${i}"><span class="stars">${ic('star').repeat(i + 1)}</span><span class="mini">${Object.entries(t.need).map(([k, n]) => `<span>${ic(k)}${n}</span>`).join('')}</span><span class="mini"><span>${ic('coin')}${t.coins}</span></span></button>`).join('')}</div><button class="btn sub" data-l>不用了</button>`,
    { '[data-t]': e => { sim.startPhase('chal', +e.dataset.t); closeModal(); save(); flow(); }, '[data-l]': () => { closeModal(); ui(); } });
}
function blueprint() {
  if (!s.offer?.length) { const pool = Object.keys(PERKS).filter(p => !sim.has(p)); s.offer = []; if (!pool.length) { s.bp = 0; s.coins += 100; toast('藍圖都收集完了，改送 100 金幣'); return flow(); } while (pool.length && s.offer.length < 3) s.offer.push(pool.splice(Math.random() * pool.length | 0, 1)[0]); save(); }
  modal(`<h2>挑戰成功！</h2><p>選一張藍圖，效果永久有效</p><div class="pick">${s.offer.map(p => `<button data-p="${p}">${ic(p)}${PERKS[p].name}<small>${PERKS[p].desc}</small></button>`).join('')}</div>`,
    { '[data-p]': e => { s.perks.push(e.dataset.p); s.bp--; s.offer = null; closeModal(); save(); view.sync(A); sfx.win(); toast('拿到「' + PERKS[e.dataset.p].name + '」'); flow(); } });
}
// ── 前線與隊友 ──
const net = { on: false, code: '', host: false, peer: null, mod: null };
const okFort = l => Array.isArray(l) ? l.slice(0, 80).filter(d => d && TOWERS[d.k] && Number.isInteger(d.x) && Number.isInteger(d.y) && d.x >= 0 && d.x < W && d.y >= 0 && d.y < H).map(d => ({ k: d.k, x: d.x, y: d.y, lv: Math.max(0, Math.min(2, d.lv | 0)), part: okPart(d.part) })) : [];
const localMate = () => { const o = slot && get(SAVE(3 - slot), null); return o?.v === 3 && o.date ? o : null; };
function mateInfo() { // 隊友是誰：連線的 > 同一台的另一個基地 > 總部派來的機器人
  if (net.peer) return { type: 'net', name: '隊友', ...net.peer };
  const o = localMate(); if (o) return { type: 'local', name: `${3 - slot} 號基地`, role: o.role, fort: okFort(o.fort), day: o.day, tech: okTech(o.tech) };
  return { type: 'bot', name: '機器人小隊', role: s.role, fort: s.fort, day: s.day, tech: s.tech };
}
const okTech = t => Object.fromEntries(Object.keys(TECHS).map(k => [k, Math.max(0, Math.min(TECHS[k].lv, t?.[k] | 0))]));
const sameWeek = m => weekOf(m.day) === F.s.week;
let mate = mateInfo();
function mateFort() {
  if (B?.raid.daily) return; // 突襲只靠自己的塔，打完再把隊友的塔放回來
  mate = mateInfo(); F.s.mate = []; F.index(); let l = mate.fort;
  if (mate.type !== 'bot' && !sameWeek(mate)) { l = []; if (mate.type === 'local') { mate = { type: 'bot', name: '機器人小隊', role: s.role, fort: s.fort, day: s.day, tech: s.tech, other: mate }; } }
  if (mate.type === 'bot') l = autoPlace(s.fort, F);
  else { // 兩人蓋在同一格：房主的不動，另一方的自動移到旁邊
    const hit = d => l.some(o => o.x === d.x && o.y === d.y), mine = s.fort.filter(hit);
    if (mine.length && (mate.type === 'local' || !net.host)) { const all = new Sim({ ...F.s, front: true, map: F.map, path: F.s.path, b: F.s.b, lines: [], decos: s.fort.concat(l), role: s.role }); for (const d of mine) { const [p] = autoPlace([{ k: d.k }], all); if (p) { d.x = p.x; d.y = p.y; all.s.decos = s.fort.concat(l); all.index(); } } toast(`${mine.length} 座塔和隊友重疊，已移到旁邊`); setTimeout(() => { view.reset(); view.sync(A); hello('fort'); save(); }, 0); }
    else l = l.filter(d => !s.fort.some(o => o.x === d.x && o.y === d.y));
  }
  F.s.mate = l.map(d => ({ k: d.k, x: d.x, y: d.y, lv: d.lv || 0, part: d.part, id: `m${d.k}${d.x}_${d.y}`, mate: true, paid: 0 })); F.s.mateTech = mate.tech; F.index();
}
function fortChanged() { mateFort(); view.sync(A); route(); hello('fort'); save(); }
const route = () => view.route(front() && !B ? F.s.path : null);
function setView(f) { if (B) return; cancelTool(); select(null); A = f === true ? F : f || sim; if (f) mateFort(); view.load(A); view.sync(A); route(); bar(); ui(); layout(); settle(); }
const swap = () => { if (!modalOpen && playing && !frozen) { if (B) return toast('先守住！'); sfx.tap(); setView(!front()); } };
$('#pw').onclick = swap;
// 寄送：連線時直接送；同一台就放進另一個基地的信箱；都沒有就先留在待寄
function flush() {
  if (!s.outbox.length) return ''; if (net.peer) { s.outbox.forEach(g => net.mod.send('gift', g)); return 'net'; }
  const o = localMate(); if (!o) return ''; o.inbox = (o.inbox || []).concat(s.outbox); s.outbox = []; put(SAVE(3 - slot), o); return 'local';
}
function give(item, n) { const g = sim.send(item, n); if (!g) return toast(`倉庫沒有${ITEMS[item].name}可以寄`); const how = flush(); save(); sfx.coin(); toast(`寄出 ${g.n} 份${ITEMS[item].name}，謝禮 ${g.n * 2} 金幣${how ? '' : '。連線後就會送到'}`); ui(); }
function team(msg = '') {
  mateFort(); const R = ROLES[s.role], m = mate, st = i => s.stock[i] || 0;
  const line = (i) => `<div class="who">${ic(i)}<div><b>${ITEMS[i].name}</b><br>倉庫有 ${st(i)}</div>${[10, 20].map(n => `<button class="btn sub" data-give="${i}" data-n="${n}" ${st(i) < n ? 'disabled' : ''}>寄 ${n}</button>`).join('')}</div>`;
  modal(`<h2>隊友</h2><div class="who">${ic(m.type === 'bot' ? 'bot' : 'mate')}<div><b>${m.type === 'net' ? '已連線：' + ROLES[m.role].name : m.type === 'local' ? `同一台的 ${m.name}（${ROLES[m.role].name}）` : '還沒有隊友，先由機器人守另一半'}</b><br>${m.type === 'bot' ? '機器人的戰力和你一樣' : `第 ${m.day} 天，戰力 ${powerOf(m.fort, m.tech)}`}</div>${(m.other || m).day > s.day ? `<button class="btn" data-catch>跟上第 ${(m.other || m).day} 天</button>` : ''}</div>${m.other || (m.type === 'net' && !sameWeek(m)) ? '<p class="note"><b>你們在不同週，路線不一樣</b>，要同一週才能一起守。落後的人可以按「跟上」，會附補給包。</p>' : ''}${m.type !== 'bot' && m.role === s.role ? '<p class="note"><b>你們選了同一種基地</b>，可以一起守，但寄來的東西和自己做的一樣。</p>' : ''}${msg ? `<p><b>${msg}</b></p>` : ''}
  <h3>兩台連線</h3>${net.on ? `<p class="note">房號</p><div class="code">${net.code}</div><p class="note">${net.peer ? '連線中，可以一起防守' : '等隊友輸入這個房號…'}</p><button class="btn sub" data-off>離開連線</button>` : `<p class="note">一台按「開房間」，另一台輸入 4 位數字。</p><div class="row"><button class="btn" data-host>開房間</button><input id="room" inputmode="numeric" maxlength="4" placeholder="房號" aria-label="房號"><button class="btn" data-join>加入</button></div>`}
  <h3>寄給隊友</h3>${line(R.P)}${line('plank')}<p class="note">${s.outbox.length ? `還有 ${s.outbox.reduce((a, b) => a + b.n, 0)} 份在等隊友連線。` : `今天寄了 ${s.sent} 份。寄 1 份有 2 金幣謝禮。`}</p>
  <h3>需要${ITEMS[R.Q].name}</h3><div class="who">${ic(R.Q)}<div><b>自己做，或請隊友寄</b><br>倉庫有 ${st(R.Q)}</div><button class="btn sub" data-buy>向總部買 ${BUY.n} 份</button></div>
  <button class="btn sub" data-x>關閉</button>`, {
    '[data-x]': () => { closeModal(); ui(); flow(); }, '[data-give]': e => { give(e.dataset.give, +e.dataset.n); team(); }, '[data-host]': () => connect(), '[data-catch]': () => { const d = (mate.other || mate).day; if (sim.catchUp(d)) { newFront(); save(); hello(); sfx.win(); toast(`跟上了，現在是第 ${d} 天`); if (front()) setView(true); } team(); }, '[data-join]': () => connect($('#room').value), '[data-off]': async () => { await drop(); team(); },
    '[data-buy]': () => ask(`向總部買${ITEMS[R.Q].name}`, `${BUY.n} 份要 ${BUY.cost} 金幣，你有 ${s.coins} 金幣。自己做或請隊友寄都不用錢。`, '買', () => { if (sim.buy()) { sfx.coin(); save(); } else toast('金幣不夠'); team(); }, () => team()) });
  $('#card').dataset.team = 1;
}
const teamOpen = () => modalOpen && $('#card').dataset.team && $('#card').querySelector('[data-give]');
$('#b-team').onclick = () => { sfx.tap(); if (B) return toast('先守住！'); if (playing && !modalOpen) team(); };
async function drop() { const m = net.mod; Object.assign(net, { on: false, code: '', peer: null }); mateFort(); if (m) await m.leave().catch(() => {}); if (front() && !B) { view.sync(A); route(); } }
async function connect(code) {
  if (code !== undefined && !/^\d{4}$/.test(code)) return toast('請輸入 4 個數字'); modal('<h2>連線中…</h2><p>第一次要等幾秒</p>');
  try {
    if (!net.mod) { net.mod = await import('./net.js?v=15'); net.mod.onMessage(onNet); }
    const me = { cls: 'knight', name: ROLES[s.role].name, lv: 1, stage: 1 }, cb = { onPeer: () => { hello(); clearTimeout(net.t); net.t = setTimeout(() => { if (net.on && !net.peer) drop().then(() => { toast('對方不是前線補給站，已離開'); if (teamOpen()) team(); }); }, 15000); }, onDisconnect: lost, onError: m => toast(m) };
    const got = code === undefined ? await net.mod.createRoom(me, cb) : await net.mod.joinRoom(code, me, cb); if (!got) throw new Error('連線取消'); Object.assign(net, { on: true, code: got.code, host: code === undefined }); hello(); team();
  } catch (e) { net.on = false; team(String(e.message || e).replace(/[<>&]/g, '')); }
}
function lost() { const was = net.peer; net.on = false; net.peer = null; net.mod?.leave().catch(() => {}); toast('隊友離線了'); if (B?.remote) { stopRaid(); closeModal(); modal('<h2>連線斷了</h2><p>這場不算輸，東西都還在。重新連線就可以再打。</p><button class="btn" data-go>知道了</button>', { '[data-go]': () => { closeModal(); setView(false); flow(); } }); } else if (was) { if (!B) mateFort(); if (front()) view.sync(A); if (teamOpen()) team(); else if (net.asking) { net.asking = false; closeModal(); flow(); } } }
function hello(type = 'hello') { if (net.on && slot) net.mod.send(type, { g: 'front-base', role: s.role, day: s.day, raid: s.phase === 'raid', tech: s.tech, fort: s.fort.map(d => ({ k: d.k, x: d.x, y: d.y, lv: d.lv || 0, part: d.part })) }); }
function onNet(t, d) {
  if (!net.on && t !== 'hello') return; if (!slot) return;
  if (t === 'hello' || t === 'fort') { if (d?.g !== 'front-base' || !ROLES[d.role]) return; const fresh = !net.peer; net.peer = { role: d.role, day: d.day | 0, raid: !!d.raid, fort: okFort(d.fort), tech: okTech(d.tech) }; mateFort(); if (front()) { view.sync(A); route(); } if (fresh) { hello(); flush(); sfx.win(); toast(`連上隊友的${ROLES[d.role].name}了`); } if (teamOpen()) team(); return ui(); }
  if (!net.peer) return;
  if (t === 'gift' && d) { const n = +d.n, g = { id: String(d.id).slice(0, 60), item: d.item, n }; net.mod.send('got', g.id); if (Number.isInteger(n) && sim.receive(g)) { save(); sfx.coin(); toast(`隊友寄來 ${n} 份${ITEMS[g.item].name}！`); if (teamOpen()) team(); } return; }
  if (t === 'got') { s.outbox = s.outbox.filter(g => g.id !== d); save(); if (teamOpen()) team(); return; }
  if (t === 'raid?') { if (B || frozen || (modalOpen && !teamOpen())) return net.mod.send('raid-', 0); const w = Math.max(1, Math.min(60, d | 0)); if (w !== F.s.week) return net.mod.send('raid-', 0); return modal(`<h2>隊友請你一起守！</h2><div class="goods"><div>${ic('zed')}</div></div><p>第 ${w} 週的${raidOf(w).name}。你現在戰力 ${sim.power()}。</p><div class="row"><button class="btn sub" data-n>等一下</button><button class="btn" data-y>一起守</button></div>`, { '[data-n]': () => { net.mod.send('raid-', 0); closeModal(); }, '[data-y]': () => { net.mod.send('raid+', w); closeModal(); goRaid(w); } }); }
  if (t === 'raid+' && net.asking) { net.asking = false; closeModal(); return goRaid(Math.max(1, d | 0)); }
  if (t === 'raid-' && net.asking) { net.asking = false; closeModal(); toast('隊友還沒準備好'); return ui(); }
  if (!B || B.raid.daily) return; const my = y => +y;
  if (B.remote) {
    if (t === 'snap') { B.apply(d); for (const [tx, ty, x, y] of (d.s || []).slice(0, 40)) { const o = F.deco.get(key(tx, my(ty))); if (o) onRaid('shot', { d: o, x, y: my(y) }); } }
    if (t === 'ev' && Array.isArray(d)) { const e = { ...d[1] }; if (e.y !== undefined) e.y = my(+e.y); if (d[0] === 'end') { B.hp = +e.hp || 0; B.kills = +e.kills || 0; B.over = e.r === 'win' ? 'win' : 'lose'; onRaid('end', B.over); } else if (d[0] === 'wave' ? e.n > 0 : d[0] === 'support' ? SUPPORT[e.k] : ZOMBIES[e.k]) onRaid(d[0], e.n ? { n: +e.n, of: +e.of } : { k: e.k, x: +e.x, y: +e.y }); }
  } else { if (t === 'tap') { const z = B.z.find(z => z.id === d); if (z) B.tap(z); } if (t === 'x2') { B.speed = d === 2 ? 2 : 1; ui(); } if (t === 'aid' && d && SUPPORT[d.k]) B.support(d.k, +d.x || 0, +d.y || 0); }
}
// ── 土地 ──
const landName = g => g === F ? '前線' : g.main ? LANDS[g.land].name : '主基地';
const fastOf = k => `。整塊地快 ${Math.round(LANDS[k].rich * 100 - 100)}%`;
function lands() {
  const R = ROLES[s.role], own = [sim, ...sim.subs].map((g, i) => `<div class="who">${ic(i ? g.land : 'base')}<div><b>${landName(g)}</b><br>${i ? LANDS[g.land].tip + fastOf(g.land) : `生產${ITEMS[R.P].name}和${ITEMS[R.X].name}，有研究所`}</div>${g === A ? '<b>在這裡</b>' : `<button class="btn" data-go2="${i}">前往</button>`}</div>`).join('');
  const more = Object.entries(LANDS).filter(([k]) => !s.lands.some(l => l.id === k)).map(([k, L]) => { const err = sim.landError(k), c = L.res(R), wait = s.day < L.day; return `<div class="who ${wait ? 'done' : ''}">${ic(k)}<div><b>${L.name}</b><br>${L.tip}${fastOf(k)}<div class="res"><span class="${s.coins < L.coins ? 'no' : ''}">${ic('coin')}${L.coins}</span>${Object.entries(c).map(([i, n]) => `<span class="${(s.stock[i] || 0) < n ? 'no' : ''}">${ic(i)}${s.stock[i] || 0}/${n}</span>`).join('')}</div></div>${wait ? `<b>第 ${L.day} 天開放</b>` : `<button class="btn ${err ? 'sub' : ''}" data-open="${k}">開墾</button>`}</div>`; }).join('');
  modal(`<h2>我的土地</h2><p>每塊土地產的東西不一樣，全部送回同一個倉庫。沒在看的土地也會繼續生產。</p><div class="tech">${own}</div>${more ? `<h3>可以開墾</h3><div class="tech">${more}</div>` : ''}<button class="btn sub" data-go>關閉</button>`, {
    '[data-go2]': e => { const g = [sim, ...sim.subs][+e.dataset.go2]; closeModal(); setView(g); flow(); }, '[data-go]': () => { closeModal(); ui(); flow(); },
    '[data-open]': e => { const k = e.dataset.open, no = sim.landError(k), L = LANDS[k]; if (no) return toast(no); ask(`開墾${L.name}？`, `要用掉 ${L.coins} 金幣和 ${Object.entries(L.res(R)).map(([i, n]) => n + ' 份' + ITEMS[i].name).join('、')}。`, '開墾', () => { const g = sim.openLand(k); if (g) { save(); sfx.win(); setView(g); toast(`${L.name}開墾完成！`); } }, lands); } });
}
$('#b-land').onclick = () => { sfx.tap(); if (B) return toast('先守住！'); if (playing && !modalOpen) lands(); };
// ── 研發 ──
function lab() {
  const has = s.b.some(b => b.k === 'lab'), row = id => { const t = TECHS[id], l = s.tech[id] || 0, max = l >= t.lv, c = sim.techCost(id), err = sim.techError(id), on = s.lab?.id === id;
    return `<div class="who ${max ? 'done' : ''}">${ic(id === 'big' || id === 'top' ? ROLES[s.role][id] : id === 'laser' ? 'laser' : { dmg: 'power', spd: 'fast', rng: 'far', prod: 'smelt', hq: 'castle' }[id])}<div><b>${t.name(s.role)}${t.lv > 1 ? `　${l} 級` : ''}</b><br>${t.desc}${max ? '' : `<div class="res"><span class="${s.coins < c.coins ? 'no' : ''}">${ic('coin')}${c.coins}</span>${Object.entries(c.res).map(([k, n]) => `<span class="${(s.stock[k] || 0) < n ? 'no' : ''}">${ic(k)}${s.stock[k] || 0}/${n}</span>`).join('')}</div>`}</div>${max ? '<b>完成</b>' : on ? `<b>還要 ${Math.ceil(s.lab.left)} 秒</b>` : `<button class="btn ${err ? 'sub' : ''}" data-t="${id}">研發</button>`}</div>`; };
  modal(`<h2>研發</h2><p>${has ? s.lab ? '研究所忙碌中，一次只能研發一項。收班後也會繼續。' : '選一項開始，會用掉倉庫的資源。' : '<b>要先在基地蓋一座研究所。</b>'}</p><div class="tech">${Object.keys(TECHS).map(row).join('')}</div><button class="btn" data-go>關閉</button>`, {
    '[data-t]': e => { const id = e.dataset.t, no = sim.techError(id); if (no) return toast(no + ([sim, ...sim.subs].some(g => g.s.lines.some(l => !l.off && isHq(g.byId.get(l.from)) && no.includes(ITEMS[g.itemOf(l)].name))) ? '。點運往工廠的路可以暫停，先存起來' : '')); const c = sim.techCost(id); ask(TECHS[id].name(s.role), `${TECHS[id].desc}。要用掉 ${c.coins} 金幣和 ${Object.entries(c.res).map(([k, n]) => n + ' 份' + ITEMS[k].name).join('、')}，需要 ${Math.round(c.time)} 秒。`, '開始研發', () => { if (sim.research(id)) { sfx.rail(); save(); } ui(); lab(); }, lab); },
    '[data-go]': () => { closeModal(); ui(); flow(); } });
}
$('#b-lab').onclick = () => { sfx.tap(); if (B) return toast('先守住！'); if (playing && !modalOpen) lab(); };
// ── 每週決戰 ──
function raidIntro() {
  if (B) return; const w = weekOf(s.day), k = s.day + 'raid' + (s.raidTry || 0); if (!front()) setView(true); if (s.seen === k) return; s.seen = k; const G = raidGoal(s.day), p = sim.power(); sfx.alarm();
  modal(`<h2>第 ${w} 週決戰：${raidOf(w).name}</h2><div class="goods"><div>${ic('zed')}</div></div><p>一共 6 波，最後一波是<b>${ZOMBIES[raidOf(w).boss].boss}</b>：${ZOMBIES[raidOf(w).boss].tip}。</p><div class="next">${ic(p >= G ? 'star' : 'gun')}<div><b>你的戰力 ${p}，需要 ${G}</b><br>${p >= G ? '準備好了！' : `還差 ${G - p}。${advice()}`}</div></div><div class="help"><p><b>兩個人一起蓋塔。</b>路旁邊的空地都可以蓋，現在的隊友是${mate.name}。</p><p><b>先找隊友。</b>按上面的「隊友」兩台連線，或兩個人一起用這一台。</p><p><b>準備好再按「開始防守」。</b>開打後一起點殭屍，也能用空襲和冷凍彈。</p></div><button class="btn" data-go>去準備</button>`, { '[data-go]': () => { closeModal(); ui(); } });
}
const storeN = () => s.store.length;
function advice() { if (storeN()) return `庫存還有 ${storeN()} 座塔，先免費擺出來。`; const G = powerGoal(s.day), d = G - sim.power(); if (d <= 0) return `今天的戰力夠了。`; const R = ROLES[s.role], k = [R.top, R.big, R.small].find(x => F.unlocked(x)), no = F.short(k); return `再蓋 ${Math.ceil(d / (TOWERS[k].power * powerOf([{ k: 'gun' }], s.tech) / 10))} 座${TOWERS[k].name}就夠${no ? `（${no}）` : ''}，也可以升級或研發。`; }
function startRaid() {
  if (B || s.phase !== 'raid') return; if (net.peer && !sameWeek(net.peer)) { toast('你們在不同週，先讓落後的人跟上'); return team(); } const w = weekOf(s.day), p = sim.power(), G = raidGoal(s.day);
  const go = () => { if (!net.peer) return goRaid(w); net.asking = true; net.mod.send('raid?', w); modal('<h2>等隊友準備…</h2><p>隊友那台會跳出邀請，請他按「一起守」。</p><button class="btn sub" data-x>取消</button>', { '[data-x]': () => { net.asking = false; closeModal(); } }); };
  if (p < G * .8) ask('戰力不夠', `現在 ${p}，建議 ${G}。${advice()}要直接開始嗎？`, '直接開始', go); else go();
}
let shots = [];
function goRaid(w) {
  cancelTool(); select(null); A = F; mateFort(); view.load(F); view.sync(F); shots = [];
  B = net.peer && !net.host ? new Remote(w, (t, d) => net.mod.send(t, d)) : new Battle(F, w, (t, d) => { onRaid(t, d); if (!net.peer) return; if (t === 'hop') return; if (t === 'shot') shots.push([d.d.x, d.d.y, +d.x.toFixed(1), +d.y.toFixed(1)]); else net.mod.send('ev', [t, t === 'end' ? { r: d, hp: B.hp, kills: B.kills } : t === 'wave' ? d : { k: d.k, x: d.x, y: d.y }]); });
  view.battle = B; view.route(null); view.night(true); document.body.classList.add('night'); sfx.alarm(); bar(); ui(); layout(); settle();
}
// 支援用誰的資源：自己的；兩人同一台時，另一種由另一個基地出
const aidStock = k => { const d = SUPPORT[k]; return !d.role || d.role === s.role ? s.stock[d.item] || 0 : mate.type === 'local' && mate.role === d.role ? localMate()?.stock[d.item] || 0 : -1; };
function aidPay(k) { const d = SUPPORT[k]; if (!d.role || d.role === s.role) s.stock[d.item] -= d.n; else { const o = localMate(); o.stock[d.item] -= d.n; put(SAVE(3 - slot), o); } }
function onRaid(t, d) {
  const [hx, hy] = hqAt();
  if (t === 'shot') { view.shot(d); if (TOWERS[d.d.k].splash) { if (Math.random() < .5) sfx.boom(); } else if (Math.random() < .2) sfx.shot(); }
  if (t === 'hop') view.hop(d);
  if (t === 'kill' && B?.raid.daily) view.boom(d.x, d.y, 5, [0x8fc46a, 0xffffff]);
  else if (t === 'kill') { s.coins += ZOMBIES[d.k].coin; floatText(ICON.coin + '+' + ZOMBIES[d.k].coin, d.x, d.y, .9); view.boom(d.x, d.y, 5, [0x8fc46a, 0xffffff]); }
  if (t === 'hit') { sfx.no(); view.boom(hx, hy, 8); floatText('−' + Math.min(99, ZOMBIES[d.k].hit), hx, hy, 2); }
  if (t === 'wave') { sfx.alarm(); toast(d.n === d.of ? B.raid.daily ? "最後一波！" : `最後一波，${ZOMBIES[B.raid.boss].boss}來了！` : `第 ${d.n} 波，共 ${d.of} 波`); }
  if (t === 'support') { if (d.k === 'horn') { sfx.horn(); return toast('衝鋒！所有塔射速加倍'); } d.k === 'bomb' ? (view.boom(d.x, d.y, 26), sfx.boom()) : (view.boom(d.x, d.y, 22, [0x9fe0ff, 0xffffff]), sfx.coin()); }
  if (t === 'end') setTimeout(() => raidEnd(d), 700);
}
function stopRaid() { B = null; aid = null; view.battle = null; view.route(null); view.night(false); document.body.classList.remove('night'); }
const reward = (o, w) => { o.phase = 'free'; o.wins = (o.wins || 0) + 1; o.coins += raidOf(w).coins; o.bp++; o.raidTry = 0; return lootPart(o, 1); };
function raidEnd(res) {
  if (!B) return; if (B.raid.daily) return skirEnd(res); const { hp, hpMax, kills, week: w } = B, mine = s.phase === 'raid'; stopRaid(); closeModal(); const q = rec(); q.raid = (q.raid || '') + (res === 'win' ? '勝' : '敗');
  if (res === 'win') {
    let loot; if (mine) loot = reward(s, w); else s.coins += 100; const o = !net.peer && localMate(); if (o && o.phase === 'raid') { reward(o, w); put(SAVE(3 - slot), o); } save(); hello('fort'); sfx.horn(); frozen = true; $('#order').hidden = $('#bar').hidden = true; toast('守住了！援軍也到了');
    view.victory(() => { frozen = false; sfx.win(); $('#order').hidden = $('#bar').hidden = false; modal(`<h2>第 ${w} 週守住了！</h2><p>打倒 ${kills} 隻殭屍，主堡還剩 ${hp}/${hpMax} 點。</p><div class="goods"><div>${ic('coin')}+${mine ? raidOf(w).coins : 100}</div>${mine ? `<div>${ic('star')}藍圖</div><div>${ic(PARTS[loot.k].icon)}${partName(loot)}</div>` : ''}</div><p>${mine ? `下週的殭屍更強，決戰要戰力 ${raidGoal(s.day + 1)}。路線也會換，塔會收回庫存讓你免費重擺。` : '謝謝你來幫忙！'}</p><button class="btn" data-go>太好了</button>`, { '[data-go]': () => { closeModal(); setView(false); flow(); } }); });
  } else { if (mine) { s.raidTry = (s.raidTry || 0) + 1; s.seen = s.day + 'raid' + s.raidTry; } save(); sfx.no(); modal(`<h2>這次被突破了</h2><p>打倒了 ${kills} 隻。東西都還在，沒有損失。</p><p>${mine ? '下一次殭屍會弱一點。' : ''}可以多蓋幾座攻擊塔、升級或研發，或請隊友寄資源來。</p><button class="btn" data-go>再準備一次</button>`, { '[data-go]': () => { closeModal(); route(); bar(); ui(); } }); }
}
// ── 收班 ──
const LIM = 'star-rail-limit2', free = () => !get(LIM, 0); // 0＝不限時間（試玩預設）
const limit = () => free() ? Infinity : (get(LIM, 0) + (s.bonus || 0)) * 60;
function endDay() { if (B) return toast('殭屍還在，先守住！'); if (s.phase === 'free' || s.phase === 'pick') return closed(true); ask('要收班了嗎？', (s.phase === 'raid' ? '還沒打決戰。殭屍會等你，下次進來再打。' : '今天的訂單還沒完成，明天會換新的訂單。') + (free() ? '' : '今天就不能再玩了。'), '收班', () => closed(true)); }
$('#b-end').onclick = () => { sfx.tap(); if (playing && !modalOpen) endDay(); };
function closed(now) {
  if (now) { s.closed = true; save(); sfx.horn(); }
  select(null); cancelTool(); frozen = true; view.night(true); document.body.classList.add('night'); for (const q of ['#bar', '#order', '#tip']) $(q).hidden = true;
  if (A !== sim) { A = sim; view.load(sim); view.sync(sim); view.night(true); }
  const r = rec(), nx = s.phase === 'raid' ? s.day : s.day + 1, nk = Object.keys(KINDS).find(x => sim.dayOf(x) === nx && sim.mine(x)), last = dow(nx) === WEEK;
  const next = `<div class="next">${ic('zed')}<div><b>${last ? '明天就是決戰！' : `殭屍還有 ${daysLeft(nx)} 天到`}</b><br>你的戰力 ${sim.power()}，明天要到 ${powerGoal(nx)}。</div></div>${last || s.phase === 'raid' ? '' : foeRow(nx, '明天來的是')}${ZONES.some(z => z.day === nx) && nx > s.day ? `<div class="next">${ic('base')}<div><b>明天地圖開放：${ZONES.find(z => z.day === nx).name}</b></div></div>` : ''}${nk && nx > 1 ? `<div class="next hide">${ic(nk)}<div><b>明天會送來一台新機器</b><br>猜猜是什麼？</div></div>` : ''}`;
  modal(`<h2>今天收班囉</h2><p>卡車今晚會繼續跑，明天來看收成，還有新的空投。</p>${next}<div id="ask">${r.face ? '<p>謝謝指揮官，明天見！</p>' : `<p>今天好玩嗎？</p><div class="row"><button class="btn sub" data-f="3">很好玩</button><button class="btn sub" data-f="2">還可以</button><button class="btn sub" data-f="1">不好玩</button></div>`}</div>${free() ? '<button class="btn" data-next>馬上玩下一天</button><button class="btn sub" data-x>回到標題</button>' : '<button class="btn" data-x>回到標題</button>'}`,
    { '[data-f]': e => { r.face = +e.dataset.f; put(SAVE(slot), s0()); $('#ask').innerHTML = '<p>謝謝指揮官，明天見！</p>'; }, '[data-x]': home, '[data-next]': () => enter(slot, true) });
  frozenState = JSON.stringify(s);
}
// 收班後畫面上的卡車照跑，但不能把這段的金幣存進去
let frozenState = null; const s0 = () => { const o = JSON.parse(frozenState); const r = o.log.find(l => l.date === o.date && l.day === o.day); if (r) r.face = rec().face; frozenState = JSON.stringify(o); return o; };
function home() { save(); if (B) stopRaid(); drop(); playing = false; frozen = false; slot = 0; closeModal(); select(null); cancelTool(); for (const q of ['#top', '#bar', '#order', '#tip', '#panel']) $(q).hidden = true; title(); }

// ── 畫面資訊 ──
const DEF = k => KINDS[k] || PROPS[k];
function bar() {
  const T = Object.keys(TOWERS), M = Object.keys(KINDS), list = (front() ? T : [...M, ...Object.keys(DECOS)]).filter(k => A.mine(k));
  $('#bar').innerHTML = (B ? Object.entries(SUPPORT).filter(([k]) => aidStock(k) >= 0 && (k !== 'horn' || s.lands.length)).map(([k, d]) => `<button data-aid="${k}">${ic(k)}${d.name}<small>${ic(d.item)}<span data-cd></span></small></button>`).join('') : '') + list.map(k => { const d = DEF(k), un = A.unlocked(k); return `<button data-k="${k}" class="${un ? '' : 'lock'}">${kic(k)}${d.name}${A.stored(k) ? `<span class="badge">${A.stored(k)}</span>` : ''}<small>${un ? A.stored(k) ? '庫存免費擺' : ic('coin') + d.cost + Object.entries(d.res || {}).map(([i, n]) => ic(i) + n).join('') : d.tech ? '要研發' : s.day === A.dayOf(k) ? '等訂單' : `第 ${A.dayOf(k)} 天`}</small></button>`; }).join('');
  $('#bar').querySelectorAll('[data-k]').forEach(b => { b.onclick = () => chooseTool(b.dataset.k); });
  $('#bar').querySelectorAll('[data-aid]').forEach(b => { b.onclick = () => { const k = b.dataset.aid, d = SUPPORT[k]; if (!B) return; cancelTool(); if (aid === k) aid = null; else if (B.cd[k] > 0) toast(`還要等 ${Math.ceil(B.cd[k])} 秒`); else if (aidStock(k) < d.n) toast(`倉庫的${ITEMS[d.item].name}不夠，要 ${d.n} 份`); else if (k === 'horn') { if (B.support(k, 0, 0)) aidPay(k); } else { aid = k; toast('點地圖上要' + (k === 'bomb' ? '轟炸' : '冷凍') + '的地方'); } sfx.tap(); barState(); }; }); barState();
}
function barState() {
  const h = hint?.kind; $('#bar').querySelectorAll('[data-k]').forEach(b => { const k = b.dataset.k; b.classList.toggle('on', tool === k); b.classList.toggle('poor', !!A.short(k)); b.classList.toggle('pulse', !tool && h === k); });
  if (B) $('#bar').querySelectorAll('[data-aid]').forEach(b => { const k = b.dataset.aid, c = B.cd[k]; b.classList.toggle('on', aid === k); b.classList.toggle('lock', c > 0 || aidStock(k) < SUPPORT[k].n); b.querySelector('[data-cd]').textContent = c > 0 ? Math.ceil(c) + ' 秒' : `${SUPPORT[k].n}/${aidStock(k)}`; });
}
let orderHtml = '';
const bar2 = (icon, name, v, n) => `<div class="need">${ic(icon)}<span>${name}</span><em>${v}/${n}</em><div class="meter"><u style="width:${Math.min(100, v / n * 100)}%"></u></div></div>`;
function ui() {
  if (!playing) return; const pw = sim.power(), pg = powerGoal(s.day), sg = sendGoal(s.day), dl = daysLeft(s.day);
  $('#day').textContent = `第 ${s.day} 天`; $('#ev').textContent = dow(s.day) === 1 && s.day > 1 ? '新的一週' : EVENTS[dow(s.day) - 1].name; $('#coins').textContent = s.coins;
  const P = $('#pw'); P.textContent = B ? '防守中' : `${s.phase === 'raid' ? '決戰日' : dl ? `殭屍還有 ${dl} 天` : '本週已守住'}・戰力 ${pw}/${pg}　${front() ? '回基地' : '去前線'}`; P.className = pw >= pg ? 'good' : dl < 2 ? 'bad' : '';
  $('#b-land').hidden = s.day < 4; $('#b-land').textContent = front() ? '土地' : landName(A); $('#b-lab').hidden = s.day < 2; $('#b-lab').textContent = s.lab ? `研發 ${Math.ceil(s.lab.left)} 秒` : '研發'; $('#clock').hidden = free(); const left = free() ? 0 : Math.max(0, limit() - s.active); $('#left').textContent = `剩 ${left / 60 | 0}:${String(left % 60 | 0).padStart(2, '0')}`; $('#clock').classList.toggle('low', left < 120);
  const todo = dow(s.day) < WEEK ? [[s.phase !== 'main', '訂單'], [pw >= pg, `戰力 ${pw}/${pg}`], [s.won === s.day, '突襲'], ...(sg ? [[s.sent >= sg, `寄出 ${s.sent}/${sg}`]] : []), ...(labGoal(s.day) ? [[s.labbed > 0, '研發']] : [])] : [];
  if (todo.length && todo.every(t => t[0]) && s.done !== s.day) { s.done = s.day; s.coins += 60; rec().done = 1; save(); sfx.win(); toast('今天的任務全部完成！+60 金幣'); }
  const list = todo.length ? `<div class="todo">${todo.map(([ok, t]) => `<span class="${ok ? 'ok' : ''}">${t}</span>`).join('')}</div>` : '';
  const o = sim.order(), p = sim.progress(o); let h, many = false;
  if (B) h = `<h2>${B.raid.name}</h2><p>第 ${Math.max(1, B.wave + 1)} 波，共 ${B.of} 波。點殭屍幫忙打！</p>${bar2('castle', '主堡', B.hp, B.hpMax)}<div class="need">${ic('zed')}<span>還有殭屍</span><em>${B.left}</em></div><button class="sub" data-a="speed">${B.speed === 2 ? '恢復正常速度' : '加速 2 倍'}</button>`;
  else if (front() && s.phase !== 'raid' && dl) { const [a] = foesOf(s.day); h = `<h2>今天：${FOES[a].name}</h2><p>${s.won === s.day ? '今天守住了！想試新零件可以再打。' : FOES[a].tip(s.role) + '。'}</p>${bar2('gun', '我的戰力', pw, pg)}<button data-a="skir">${s.won === s.day ? '再打一次（練習）' : '開始突襲'}</button><button class="sub" data-a="parts">改造零件${partN() ? ` ${partN()} 個` : ''}</button><button class="sub" data-a="swap">回基地</button>`; }
  else if (front()) h = `<h2>前線陣地</h2><p>${advice()}</p>${bar2('gun', '我的戰力', pw, pg)}<div class="need">${ic(mate.type === 'bot' ? 'bot' : 'mate')}<span>${mate.name}</span><em>${powerOf(mate.fort, mate.tech)}</em></div>${s.phase === 'raid' ? '<button data-a="raid">開始防守</button><button class="sub" data-a="swap">回基地</button>' : '<button data-a="swap">回基地</button>'}`;
  else if (A.main) { const L = LANDS[A.land], st = [...new Set([...A.s.b.map(b => A.outOf(b)), ...Object.keys(KINDS).filter(k => A.mine(k) && KINDS[k].out).map(k => KINDS[k].out)])].filter(Boolean).slice(0, 3); h = `<h2>${L.name}</h2><p>${L.tip}。送到運輸站就會回到倉庫。</p>${st.map(i => `<div class="need">${ic(i)}<span>${ITEMS[i].name}</span><em>${s.stock[i] || 0}</em></div>`).join('')}${o ? `<p><b>訂單：</b>${Object.entries(o.need).map(([i, n]) => `${ITEMS[i].name} ${Math.min(n, p[i] || 0)}/${n}`).join('、')}</p>` : ''}<button data-a="home">回主基地</button>`; }
  else if (o) { many = Object.keys(o.need).length > 2;
    h = `<h2>${o.title}</h2><p>${o.text}</p>${Object.entries(o.need).map(([i, n]) => bar2(i, ITEMS[i].name, Math.min(n, p[i] || 0), n)).join('')}${o.type === 'rate' ? '<div class="limit">只算最近 2 分鐘送達的</div>' : ''}${list}<button class="sub" data-a="hint">${hintOn ? '關掉提示' : '打開提示'}</button>${s.phase === 'chal' ? '<button class="sub" data-a="pick">換一張挑戰</button>' : ''}`;
  } else if (s.phase === 'raid') h = `<h2>決戰日</h2><p>殭屍到了。到前線按「開始防守」，也可以先多生產一點資源。</p><button data-a="swap">去前線</button>`;
  else if (s.phase === 'pick') h = `<h2>訂單完成</h2><p>${s.won === s.day ? '今天的突襲守住了。' : '去前線打突襲，守住拿零件。'}</p>${list}${s.won === s.day ? '' : '<button data-a="swap">去打突襲</button>'}<button class="sub" data-a="pick">加碼挑戰單</button>${s.won === s.day ? '<button data-a="end">收班</button>' : ''}`;
  else h = `<h2>${dl ? '訂單都完成了' : '本週守住了'}</h2><p>可以去前線蓋攻擊塔、寄資源給隊友，或升級機器。</p>${list}${dl && s.won !== s.day ? '<button data-a="swap">去打突襲</button><button class="sub" data-a="end">收班</button>' : '<button data-a="end">收班</button>'}`;
  $('#order').classList.toggle('many', many); if (h !== orderHtml) { orderHtml = h; $('#order').innerHTML = h; }
  findHint(); barState(); if (sel) panel();
}
$('#order').addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a || modalOpen) return; sfx.tap(); if (a === 'hint') { hintOn = !hintOn; if (hintOn) rec().hints++; ui(); } if (a === 'pick') pickTier(); if (a === 'end') endDay(); if (a === 'raid') startRaid(); if (a === 'skir') startSkir(); if (a === 'parts') parts(); if (a === 'home') setView(false); if (a === 'swap') swap(); if (a === 'speed' && B) { B.speed = B.speed === 2 ? 1 : 2; if (B.remote) net.mod.send('x2', B.speed); ui(); } });

// 找出訂單還缺哪一步（新手引導和提示共用）
let hint = null, stuck = 0, progKey = '';
const nm = b => b.k === 'hq' ? '指揮部' : KINDS[b.k].name;
function missing(item, to) {
  if (!isHq(to) && !RAW.includes(item)) { // 加工品從倉庫拿
    if (!(s.stock[item] > 0)) return missing(item, s.b[0]);
    return s.lines.some(l => l.to === to.id && sim.itemOf(l) === item) ? null : { link: [s.b[0], to], text: `手指從指揮部拖到${nm(to)}，把${ITEMS[item].name}運過去` };
  }
  const mk = maker(item), src = s.b.filter(b => !isHq(b) && sim.outOf(b) === item), ok = b => s.lines.some(l => l.from === b.id && (l.to === to.id || (isHq(to) && isHq(sim.byId.get(l.to)))));
  const linked = src.find(ok); if (linked) { if (mk) for (const i in KINDS[mk].in) { const m = missing(i, linked); if (m) return m; } return null; }
  const spare = src.find(b => !sim.full(b)) || src.find(b => !mk && sim.outs(b).every(l => isHq(sim.byId.get(l.to)))); // 還沒接路的，或只是把原料送回指揮部的
  if (spare) return { link: [spare, to], text: `手指從${nm(spare)}拖到${nm(to)}，鋪一條補給路` };
  const rw = mk && Object.keys(KINDS[mk].in).find(i => RAW.includes(i) && !s.b.some(b => sim.outOf(b) === i)); if (rw) return missing(rw, to); // 先採原料再蓋工廠
  const md = mk && Object.keys(sim.need(mk)).find(i => !RAW.includes(i) && !(s.stock[i] > 0) && !s.b.some(b => sim.outOf(b) === i)); if (md) return missing(md, s.b[0]); // 加工品也要先有
  if (mk) return { kind: mk, at: sim.plots().find(p => p.k === mk), text: `先蓋一座${KINDS[mk].name}（${KINDS[mk].desc}）` };
  let best = null; for (let y = 0; y < sim.h; y++) for (let x = 0; x < sim.w; x++) if (sim.raw(x, y) === item && sim.canPlace('drill', x, y)) { const d = Math.abs(x - to.x) + Math.abs(y - to.y); if (d > 1 && (!best || d < best.d)) best = { x, y, d }; }
  return { kind: 'drill', at: best, text: tool === 'drill' ? `點發亮的${ITEMS[item].name}格子` : `點下面的「採集站」，蓋在${ITEMS[item].name}上` };
}
function findHint() {
  const o = A === sim && sim.order(), was = hint?.text; hint = null; if (front() && !B && hintOn) hint = tool ? { text: tool === 'wall' ? '放在路上，殭屍經過會變慢' : '蓋在路旁邊，圈圈碰到越多路越好' } : sim.power() < powerGoal(s.day) ? { text: '點下面的攻擊塔，再點路旁邊的空地' } : null;
  if (A.main && hintOn && !A.s.lines.length) hint = tool === 'drill' ? { text: '點發亮的原料格' } : A.s.b.length < 2 ? { kind: 'drill', text: `先蓋採集站：${LANDS[A.land].tip}` } : { text: '從採集站拖到工廠或運輸站。運輸站會把貨送回主基地' };
  const auto = s.day === 1;
  if (o && (auto || hintOn || stuck > 25)) { for (const i in o.need) if ((hint = missing(i, s.b[0]))) break;
    if (!hint) { hint = { text: o.type === 'rate' ? '想更快：採集站、工廠、道路一起升級，或再接一條新的生產線' : '路線接好了，等卡車把貨送到指揮部' }; } }
  $('#tip').hidden = !hint || modalOpen || !!drag || !!ghost || !$('#panel').hidden && innerWidth < 1000; if (hint && was !== hint.text) $('#tip').textContent = hint.text; else if (hint) $('#tip').textContent = hint.text;
  let g = null; if (hint?.link && !drag) { const [a, b] = hint.link; let best = null; let A0 = a; const hubs = b => isHq(b) ? s.b.filter(isHq) : [b]; for (const p of hubs(a)) for (const q of hubs(b)) for (const c of sim.cells(q)) { const r = sim.extend(p, [], c[0], c[1], 30); if (r?.done && (!best || r.path.length < best.path.length)) { best = r; A0 = p; } } if (best) g = [[A0.x, A0.y], ...best.path, best.z]; else if (isHq(a) || isHq(b)) { hint = { kind: 'depot', text: '指揮部旁邊太擠，接不過去。在工廠旁邊蓋一座「倉庫分站」，改接它就好' }; $('#tip').textContent = hint.text; } }
  view.guide(g); const pt = moving ? null : A === sim && tool && tool !== 'drill' ? A.plots().find(p => p.k === tool) : tool === 'drill' && hint?.kind === 'drill' && hint.at; view.point(pt && !ghost ? { x: pt.x + (KINDS[tool].size === 2 ? .5 : 0), y: pt.y + (KINDS[tool].size === 2 ? .5 : 0), h: .9 } : null);
}

// ── 蓋東西 ──
function chooseTool(k) {
  if (modalOpen) return; sfx.tap(); if (tool === k) return cancelTool(); cancelTool(); select(null); aid = null; const d = DEF(k), no = A.short(k);
  if (!A.unlocked(k)) return toast(d.tech ? '先到「研發」解鎖這座塔' : s.day === A.dayOf(k) ? '先完成今天的第一張訂單' : `${d.name}第 ${A.dayOf(k)} 天才會送來`);
  if (no) return toast(no);
  tool = k; spots(k); if (!hint) toast(k === 'drill' ? '點發亮的原料格' : TOWERS[k] ? d.name + '：' + d.desc : d.size === 2 ? `${d.name}佔 2×2 格，點一塊空地` : '點一格空地'); ui();
}
function spots(k) { const c = []; for (let y = 0; y < A.h; y++) for (let x = 0; x < A.w; x++) if (A.fit(k, x, y)) c.push([x, y]); view.cells(c); }
function startMove(o) { cancelTool(); select(null); moving = o; A.lift(o); tool = o.k; spots(o.k); toast('點新的位置，路會自動重接'); $('#ok-y').textContent = '搬到這裡'; barState(); }
const rangeOf = d => A.towerStats(d).range;
function reroute() { if (front()) fortChanged(); }
function cancelTool() { view.range(null); if (moving) { moving = null; A.lift(null); } $('#ok-y').textContent = '蓋在這裡'; tool = null; ghost = null; drag = null; view.cells(null); view.path(null); view.ghost(null); view.sync(A); if (!sel) view.select(null); $('#ok').hidden = true; if (playing) barState(); }
function setGhost(x, y) { const at = A.fit(tool, x, y); if (at) [x, y] = at; else { sfx.no(); return toast(!A.open(x, y) ? `這裡第 ${ZONES.find(z => z.r.some(([a, b, c, d]) => x >= a && x <= c && y >= b && y <= d)).day} 天才開放` : !front() && A.blocked(tool, x, y) === 'near' ? '建築之間至少要空一格' : KINDS[tool]?.size === 2 ? `${KINDS[tool].name}要 2×2 的空地` : tool === 'drill' ? '採集站要蓋在原料或樹林上' : front() ? (tool === 'wall' ? '拒馬要放在路上' : '攻擊塔要蓋在路旁的空地') : '這一格不能蓋'); } ghost = [x, y]; view.ghost(tool, x, y, true, A.raw(x, y)); view.sync(A); if (TOWERS[tool]?.range) view.range({ x, y }, rangeOf({ k: tool, lv: 0 })); sfx.tap(); $('#ok').hidden = false; placeOk(); findHint(); }
$('#ok-n').onclick = () => { sfx.tap(); cancelTool(); ui(); };
$('#ok-y').onclick = () => { if (!ghost) return; const k = tool, [x, y] = ghost; if (moving) { const o = moving; cancelTool(); const r = A.move(o, x, y); if (!r) return toast('這裡蓋不了'); view.drop(o.id); view.sync(A); view.burst(x, y, 0xfff1d6); sfx.put(); toast(r.lost ? `搬好了，有 ${r.lost} 條路接不過去，已退錢，請重新拖` : r.n ? '搬好了，路也接好了' : '搬好了'); save(); return ui(); } const b = A.place(k, x, y); cancelTool(); if (front() && A.stored(k)) setTimeout(() => { if (!tool && front() && A.stored(k)) chooseTool(k); }, 60); if (!b) return toast('這裡蓋不了'); view.sync(A); view.burst(x, y, 0xfff1d6); sfx.put(); rec().built++; reroute(); save(); ui(); };

// ── 選取與升級 ──
function select(o) { sel = o; view.select(o && !o.path ? { x: o.x + (sizeOf(o) === 2 ? .5 : 0), y: o.y + (sizeOf(o) === 2 ? .5 : 0), s: sizeOf(o) === 2 ? 1.9 : 1 } : null); view.path(o?.path || null); view.range(o && TOWERS[o.k]?.range ? o : null, o && TOWERS[o.k]?.range ? rangeOf(o) : 0); $('#panel').hidden = !o; panelHtml = ''; if (o) panel(); if (playing) findHint(); }
let panelHtml = '';
const lvN = l => (l.cars || 0) + 1, part = (name, i, v, slow) => `<div class="${slow ? 'slow' : ''}"><small>${name}</small><span>${i ? ic(i) : ''}<b>${v}</b></span></div>`;
function why(b) { // 進料、加工、運走三段的速度並排，標出最慢的那一段
  const make = A.perMin(b), need = Object.keys(A.need(b.k) || {}), outs = A.outs(b), out = outs.reduce((n, l) => n + A.haul(l), 0), seg = [];
  for (const i of need) { const ls = A.ins(b).filter(l => A.itemOf(l) === i); seg.push({ name: '送進來', i, ls, v: ls.reduce((n, l) => { const f = A.byId.get(l.from); return n + Math.min(A.haul(l), isHq(f) ? 1e9 : A.perMin(f) / Math.max(1, A.outs(f).length)); }, 0) }); }
  seg.push({ name: b.k === 'drill' ? '採收' : '加工', v: make, me: true }, { name: '運走', i: A.outOf(b), v: out, ls: outs, out: true }); const v = Math.round(Math.min(...seg.map(x => x.v))), even = seg.every(x => Math.round(x.v) === v);
  const h = `<p class="note"><b>每分鐘幾份</b></p><div class="rate">${seg.map(x => part(x.name, x.i, Math.round(x.v), !even && Math.round(x.v) === v)).join('<i>→</i>')}</div>`, miss = lack(b); if (miss) return h + miss;
  if (!outs.length) return h + '<p class="warn">做好的沒有路運走。拖一條路到' + (RAW.includes(A.outOf(b)) && b.k === 'drill' ? '工廠或' : '') + (A.main ? '運輸站' : '指揮部') + '。</p>';
  if (A.ins(b).some(l => l.off)) return h + '<p class="warn">有一條進來的路暫停了。點那條路，按「繼續運送」。</p>';
  const dry = need.find(i => !RAW.includes(i) && !((s.stock[i] || 0) + (b.inb[i] || 0))); if (dry) return h + `<p class="warn">倉庫沒有${ITEMS[dry].name}了，要多做一點或請隊友寄。</p>`;
  if (even) return h + `<p class="tipc">剛剛好，每分鐘 ${v} 份。${A.upgradeCost(b) ? '想更快就整條線一起升級。' : ''}</p>`;
  const x = seg.find(x => Math.round(x.v) === v); let fix;
  if (x.me) fix = A.upgradeCost(b) ? `路還有空，升級這座${KINDS[b.k].name}就能做更多。` : `這座已經最高級。想要更多，再開一條新的生產線。`;
  else { const io = KINDS[b.k].io, max = x.out ? io[1] : io[0] / need.length, low = x.ls.find(l => lvN(l) < b.lv + 1), f = !x.out && x.ls.map(l => A.byId.get(l.from)).find(f => !isHq(f) && (f.lv || 0) < b.lv);
    fix = x.ls.length < max ? `${x.out ? '出去' : '進來'}的路只接了 ${x.ls.length} 條，還可以再接 1 條。` : low ? `${x.out ? '出去' : '進來'}的路是 ${lvN(low)} 級，點那條路升到 ${b.lv + 1} 級。` : f ? `前面的${KINDS[f.k].name}是 ${f.lv + 1} 級，升到 ${b.lv + 1} 級。` : '前面那一段比較慢。'; }
  return h + `<p class="${x.me ? 'tipc' : 'warn'}">現在每分鐘 ${v} 份。${fix}</p>`;
}
function lack(b) { // 說清楚缺什麼、要從哪裡接過來
  const need = Object.keys(A.need(b.k) || {}).filter(i => !A.s.lines.some(l => l.to === b.id && A.itemOf(l) === i)), hub = A.main ? '運輸站' : '指揮部';
  return need.map(i => RAW.includes(i) ? `<p class="warn">缺${ITEMS[i].name}！從${ITEMS[i].name}採集站拖一條路到這裡。</p>` : `<p class="warn">缺${ITEMS[i].name}！從${hub}或倉庫分站拖一條路到這裡。</p>`).join('');
}
function roadInfo(l) { // 這條路和兩頭的機器對得上嗎
  const f = A.byId.get(l.from), t = A.byId.get(l.to), v = A.haul(l), ends = [[f, KINDS[f.k]?.io?.[1]], [t, isHq(t) ? 0 : KINDS[t.k].io[0] / Object.keys(A.need(t.k)).length]].filter(([b, n]) => !isHq(b) && n).map(([b, n]) => ({ b, v: Math.round(A.perMin(b) / n) }));
  const top = ends.sort((a, b) => b.v - a.v)[0]; if (!top) return ''; const h = `<div class="rate">${part(nm(f), '', isHq(f) ? '倉庫' : Math.round(A.perMin(f) / KINDS[f.k].io[1]), false)}<i>→</i>${part(`道路 ${lvN(l)} 級`, A.itemOf(l), v, top.v > v)}<i>→</i>${part(nm(t), '', isHq(t) ? '倉庫' : ends.find(e => e.b === t).v, false)}</div>`;
  return h + (top.v > v ? `<p class="warn">${nm(top.b)}一條路要 ${top.v} 份，這條路只能運 ${v} 份。把路升級就對得上。</p>` : ends.every(e => e.v === v) ? '<p class="tipc">剛剛好，全部對得上。</p>' : '<p class="tipc">這條路夠用。要更快的話，先升級比較慢的機器。</p>');
}
function panel() {
  const o = sel; let h = '<button class="x" data-a="x" aria-label="關閉">×</button>';
  if (o.mate) h += `<h3>${TOWERS[o.k].name}　${o.lv + 1} 級</h3><p>這是${mate.name}的。</p>`;
  else if (o.path) { const c = A.carCost(o); h += `<h3>${nm(A.byId.get(o.from))} → ${nm(A.byId.get(o.to))}</h3><p>${lvN(o)} 級道路，每分鐘運 ${A.haul(o)} 份${ITEMS[A.itemOf(o)].name}</p>${o.off ? '<p class="warn">暫停中，貨留在倉庫。</p>' : roadInfo(o)}${c ? `<button class="btn" data-a="car">升到 ${lvN(o) + 1} 級　${c} 金幣</button>` : '<p>已升到最高級</p>'}${isHq(A.byId.get(o.from)) ? `<button class="btn sub" data-a="off">${o.off ? '繼續運送' : '暫停運送，貨留在倉庫'}</button>` : ''}`; }
  else if (o.k === 'hq') h += `<h3>${A.main ? '運輸站' : '指揮部'}</h3><p>什麼貨都收，送到就有金幣，也會存進倉庫。</p><p><b>倉庫</b></p><div class="stock">${Object.entries(s.stock).map(([i, n]) => `<span>${ic(i)}${n}</span>`).join('')}</div>`;
  else if (TOWERS[o.k]) { const d = TOWERS[o.k], c = d.range && A.upgradeCost(o); h += `<h3>${d.name}${d.range ? `　${o.lv + 1} 級` : ''}</h3><p>${d.desc}<br>戰力 ${powerOf([o], s.tech)}</p>${d.range ? `<div class="stock"><span>${o.part ? ic(PARTS[o.part.k].icon) + partName(o.part) : '沒有零件'}</span></div>${partN() || o.part ? `<button class="btn sub" data-a="part">${o.part ? '換零件' : '裝零件'}</button>` : ''}` : ''}${c ? `<button class="btn" data-a="up">升級，戰力 +${d.power / 2}　${c} 金幣</button>` : d.range ? '<p>已升到最高級</p>' : ''}`; }
  else if (DECOS[o.k]) h += `<h3>${DECOS[o.k].name}</h3>`;
  else if (o.k === 'depot') h += `<h3>倉庫分站</h3><p>和指揮部共用倉庫。工廠做好的貨可以送來這裡，也能從這裡把${ITEMS[ROLES[s.role].P].name}和${ITEMS[ROLES[s.role].Q].name}送去工廠。接幾條路都可以。</p>`;
  else if (o.k === 'lab') h += `<h3>研究所</h3><p>${s.lab ? `正在研發：${TECHS[s.lab.id].name(s.role)}，還要 ${Math.ceil(s.lab.left)} 秒` : '現在沒有研發'}</p><button class="btn" data-a="lab">打開研發</button>`;
  else { const d = KINDS[o.k], c = A.upgradeCost(o), out = A.outOf(o), [a, b] = d.io, n = Object.keys(A.need(o.k) || {}).length; h += `<h3>${d.name}　${o.lv + 1} 級</h3><p>${o.k === 'drill' ? '採收' + ITEMS[out].name : d.desc}。${a ? `進 ${n > 1 ? '2 條，各運一種' : a + ' 條'}，` : ''}出 ${b} 條。</p>${why(o)}<div class="stock">${Object.keys(A.need(o.k) || {}).map(i => `<span>${ic(i)}${o.inb[i] || 0}</span>`).join('')}${d.in ? '→' : ''}<span>${ic(out)}${o.out}</span></div>${c ? `<button class="btn" data-a="up">升到 ${o.lv + 2} 級　${c} 金幣</button>` : '<p>已升到最高級</p>'}`; }
  if (KINDS[o.k]) h += '<button class="btn sub" data-a="move">搬家（免費）</button>';
  if (TOWERS[o.k] && !o.mate) h += '<button class="btn sub" data-a="stow">收回庫存，可免費重擺</button>';
  else if (o.k !== 'hq' && !o.mate) h += `<button class="btn sub" data-a="del">拆除，退 ${A.refund(o)} 金幣${TOWERS[o.k] ? '和資源' : ''}</button>`;
  if (h !== panelHtml) { panelHtml = h; $('#panel').innerHTML = h; }
}
$('#panel').addEventListener('click', e => {
  const a = e.target.closest('[data-a]')?.dataset.a, o = sel; if (!a || modalOpen) return; sfx.tap(); if (a === 'x') return select(null); if (a === 'part') return parts(o); if (a === 'move') return startMove(o); if (a === 'stow') { A.stow(o); select(null); sfx.put(); fortChanged(); bar(); return ui(); } if (a === 'lab') { select(null); return lab(); }
  const buy = (cost, name, fn) => { if (s.coins < cost) return toast(`還差 ${cost - s.coins} 枚金幣`); ask(name, `要花 ${cost} 枚金幣，你現在有 ${s.coins} 枚。`, '確定', () => { if (fn()) { sfx.win(); view.sync(A); save(); } select(o); ui(); }); };
  if (a === 'car') buy(A.carCost(o), '升級道路', () => A.addCar(o)); if (a === 'up') buy(A.upgradeCost(o), '升級' + DEF(o.k).name, () => { const k = A.upgrade(o); if (k && front()) fortChanged(); return k; });
  if (a === 'off') { o.off = !o.off; toast(o.off ? '暫停了，貨會留在倉庫' : '繼續運送'); save(); return ui(); }
  if (a === 'del') { const go = () => { A.remove(o); select(null); view.sync(A); sfx.put(); reroute(); save(); ui(); }; if (o.path || PROPS[o.k]) go(); else ask('拆掉這座' + KINDS[o.k].name + '？', '連著它的補給路也會一起拆，金幣全部退還。', '拆掉', go); }
});

// ── 手指操作：從機器拖曳就是鋪補給路，點一下就是選取 ──
const cv = $('#cv'), same = (a, b) => a && b && a[0] === b[0] && a[1] === b[1]; let down = null;
// 兩指縮放、空地單指拖曳移動。點到殭屍的手指不算，所以兩人同時點殭屍不會變成縮放
const pts = new Map(); let pinch = null;
function placeOk() { if (!ghost) return; const [px, py] = view.screen(ghost[0], ghost[1] + .6), e = $('#ok'); e.style.left = Math.max(125, Math.min(innerWidth - 125, px)) + 'px'; e.style.top = Math.max(70, Math.min(innerHeight - 180, py)) + 'px'; }
function settle() { const Z = A === sim && s.day < 5 && ZONES.filter(z => z.day <= s.day).flatMap(z => z.r), lim = (i, f) => f(...Z.map(r => r[i])); front() ? view.zoomReset() : view.home(A.s.b[0], Z && [lim(0, Math.min), lim(1, Math.min), lim(2, Math.max), lim(3, Math.max)]); zoomed(); }
function zoomed() { placeOk(); $('#z-out').disabled = view.z <= 1.01; $('#z-in').disabled = view.z >= 5.99; }
const zoomBtn = k => () => { sfx.tap(); if (!playing || modalOpen) return; const p = view.pad, cx = (p.l + innerWidth - p.r) / 2, cy = (p.t + innerHeight - p.b) / 2; view.zoomAt(view.z * k, cx, cy); if (view.z < 1.05) view.zoomReset(); zoomed(); };
$('#z-in').onclick = zoomBtn(1.5); $('#z-out').onclick = zoomBtn(1 / 1.5);
const spread = () => { const [a, b] = [...pts.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
cv.addEventListener('wheel', e => { e.preventDefault(); if (playing && !modalOpen) { view.zoomAt(view.z * Math.exp(-e.deltaY * .0015), e.clientX, e.clientY); zoomed(); } }, { passive: false });
const lift = e => { pts.delete(e.pointerId); if (pinch && !pts.size) { pinch = null; if (view.z < 1.05) view.zoomReset(); zoomed(); return true; } return !!pinch; };
cv.addEventListener('pointerdown', e => {
  if (!playing || modalOpen || frozen) return;
  if (B && !tool) {
    if (aid) { const p = view.pick(e.clientX, e.clientY); if (p && aidStock(aid) >= SUPPORT[aid].n && B.support(aid, p[0], p[1])) { aidPay(aid); aid = null; barState(); } return; }
    let best = null; for (const z of B.z) { const [x, y] = view.screen(z.x, z.y, ZOMBIES[z.k].boss ? .9 : .45), d = Math.hypot(x - e.clientX, y - e.clientY); if (d < 52 && (!best || d < best.d)) best = { z, d }; }
    if (best) { B.tap(best.z); view.puff((best.z.x - (W - 1) / 2), .6, best.z.y - (H - 1) / 2, 0xffffff, .12, .3); sfx.shot(); return; }
  }
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pts.size === 2) { drag = null; down = null; view.path(null); const m = spread(); pinch = { ...m, z: view.z }; try { cv.setPointerCapture(e.pointerId); } catch {} return; }
  if (down || pinch) return; const c = view.pick(e.clientX, e.clientY); down = { id: e.pointerId, c, x: e.clientX, y: e.clientY }; try { cv.setPointerCapture(e.pointerId); } catch {}
  if (tool || !c) return; const b = A.cell.get(key(...c)); if (b) drag = { from: b, path: [], done: null, last: c, moved: false };
});
cv.addEventListener('pointermove', e => {
  const q = pts.get(e.pointerId); if (q) { const dx = e.clientX - q.x, dy = e.clientY - q.y; q.x = e.clientX; q.y = e.clientY;
    if (pinch) { if (pts.size === 2) { const m = spread(); view.panBy(m.x - pinch.x, m.y - pinch.y); view.zoomAt(pinch.z * m.d / pinch.d, m.x, m.y); pinch.x = m.x; pinch.y = m.y; placeOk(); } return; }
    if (down && !drag && down.id === e.pointerId && view.z > 1) { if (down.pan || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10) { if (!down.pan) { down.pan = true; view.panBy(e.clientX - down.x, e.clientY - down.y); } else view.panBy(dx, dy); placeOk(); } return; } }
  if (!down || e.pointerId !== down.id || !drag) return; const c = view.pick(e.clientX, e.clientY); if (!c || same(c, drag.last)) return; drag.last = c;
  const d = drag, at = A.cell.get(key(...c)); if (at === d.from) { d.path = []; d.done = null; view.path(null); return; }
  if (!d.moved) { d.moved = true; select(null); if (front() || (isHq(d.from) && !A.s.b.some(b => A.takes(b)))) { drag = null; sfx.no(); return toast(front() ? '前線不用鋪路' : '要從機器拖到指揮部'); } }
  const i = d.path.findIndex(p => same(p, c)); if (i >= 0) { d.path.length = i + 1; d.done = null; } else { const r = A.extend(d.from, d.path, c[0], c[1]); if (r) { if (r.path.length > d.path.length || r.done) sfx.tap(); d.path = r.path; d.done = r.done; d.z = r.z; } }
  d.err = d.done ? A.lineError(d.from, d.done) : ''; view.path(d.path, !!d.err || d.path.length * A.railCost() > s.coins); findHint();
});
const up = e => {
  if (lift(e)) return; if (!down || e.pointerId !== down.id) return; if (down.pan) { down = null; return; } const c = down.c, d = drag; down = null; drag = null; view.path(null); if (e.type === 'pointercancel' || modalOpen) return; if (!c) return select(null);
  if (tool) { const u = view.pick(e.clientX, e.clientY); if (u) setGhost(...u); return; }
  if (d?.moved) {
    if (!d.done) { if (d.path.length) { sfx.no(); toast(isHq(d.from) && sim.unlocked('depot') ? '接不過去的話，在工廠旁邊蓋「倉庫分站」' : '要一路拖到另一座機器或指揮部'); } return ui(); }
    const old = d.done !== d.from && !isHq(d.from) && KINDS[d.from.k].io?.[1] === 1 && A.outs(d.from).length === 1 && A.outs(d.from)[0];
    if (old && d.err && old.to !== d.done.id) { A.s.lines = A.s.lines.filter(l => l !== old); const e = A.lineError(d.from, d.done); A.s.lines = [...A.s.lines, old]; // 只差在出去的路滿了：問要不要改接
      if (!e && s.coins + old.paid < d.path.length * A.railCost()) { sfx.no(); toast('金幣不夠改接'); return ui(); } if (!e) return ask('改接到這裡？', `${KINDS[d.from.k].name}只能接 1 條出去的路。原本接到${nm(A.byId.get(old.to))}的路會拆掉，退 ${old.paid} 金幣。新的路要 ${d.path.length * A.railCost()} 金幣。`, '改接', () => { A.remove(old); if (A.addLine(d.from, d.done, d.path, d.z)) { rec().lines++; sfx.rail(); } view.sync(A); save(); ui(); }); }
    if (d.err) { sfx.no(); toast(d.err); return ui(); }
    const cost = d.path.length * A.railCost(); if (cost > s.coins) { sfx.no(); toast(`這條路要 ${cost} 金幣，還差 ${cost - s.coins}`); return ui(); }
    if (A.addLine(d.from, d.done, d.path, d.z)) { rec().lines++; sfx.rail(); view.sync(A); save(); } return ui();
  }
  const b = A.cell.get(key(...c)) || A.deco.get(key(...c)); if (b) { sfx.tap(); return select(b); }
  const r = A.rails.get(key(...c)); if (r) { sfx.tap(); const L = r.map(x => x.l); return select(L[(L.indexOf(sel) + 1) % L.length]); }
  select(null);
};
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
for (const t of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(t, e => e.preventDefault());

// ── 標題與家長專區 ──
function title() {
  view.night(false); document.body.classList.remove('night'); $('#title').hidden = false;
  const saves = [1, 2].map(n => get(SAVE(n), null));
  sim = new Sim(newState()); s = sim.s; demo(); layout();
  $('#slots').innerHTML = saves.map((x, i) => `<button data-n="${i + 1}">${i + 1} 號基地<small>${!(x?.v >= 2) ? '新指揮官報到' : `${ROLES[x.role].name}・第 ${x.day} 天・戰力 ${powerOf(x.fort, x.tech)}`}</small></button>`).join('');
  $('#slots').querySelectorAll('button').forEach(b => { b.onclick = () => { sfx.horn(); enter(+b.dataset.n); }; }); $('#b-wipe').hidden = !saves.some(x => x?.v >= 2);
}
// 清除重來：只刪選到的那座基地，另一座不動
function wipe(n, back) { const x = get(SAVE(n), null); ask(`清除 ${n} 號基地？`, `${x?.role ? `${ROLES[x.role].name}，玩到第 ${x.day} 天。` : ''}建築、金幣、倉庫和紀錄都會刪除，<b>不能復原</b>。`, '清除重來', () => { home(); localStorage.removeItem(SAVE(n)); title(); toast(`${n} 號基地已清除`); chooseRole(n); }, back); }
$('#b-wipe').onclick = () => { sfx.tap(); const L = [1, 2].filter(n => get(SAVE(n), null)?.v >= 2); if (L.length === 1) return wipe(L[0]);
  modal(`<h2>要清除哪一座？</h2><p>只會清除選到的這一座。</p><div class="row">${L.map(n => `<button class="btn sub" data-w="${n}">${n} 號基地</button>`).join('')}</div><button class="btn" data-x>返回</button>`, { '[data-w]': e => wipe(+e.dataset.w), '[data-x]': closeModal }); };
let D = null; // 標題畫面背後的示範防守
function demo() {
  s.day = 15; F = new Sim(frontState(s, 2)); const l = []; for (const k of ['missile', 'tesla', 'gun', 'mortar', 'burn', 'gun', 'fire', 'tesla', 'gun', 'mortar', 'fire', 'gun', 'wall', 'gun', 'burn', 'wall', 'missile', 'fire', 'gun']) l.push({ k }); F.s.mate = autoPlace(l, F).map((d, i) => ({ ...d, lv: i % 3, id: 'd' + i, mate: true })); F.s.mateTech = { dmg: 1 }; F.index(); A = F;
  D = new Battle(F, 2, (t, d) => { if (t === 'shot') view.shot(d); if (t === 'kill') view.boom(d.x, d.y, 5, [0x8fc46a, 0xffffff]); }); D.raid = { ...D.raid, x: 5 }; D.wait = 0; view.load(F); view.battle = D; view.sync(F); for (let i = 0; i < 160; i++) D.step(.05);
}
$('#b-parent').onclick = () => { sfx.tap(); const pin = get('star-rail-pin', null);
  modal(`<h2>家長專區</h2><p>${pin ? '請輸入 4 位數密碼' : '第一次使用，請設定 4 位數密碼'}</p><input id="pin" type="password" inputmode="numeric" maxlength="4" autocomplete="off" aria-label="密碼"><div class="row"><button class="btn sub" data-n>返回</button><button class="btn" data-y>確定</button></div>`,
    { '[data-n]': closeModal, '[data-y]': () => { const v = $('#pin').value; if (!/^\d{4}$/.test(v)) return toast('請輸入 4 個數字'); if (pin && v !== pin) return toast('密碼不對'); if (!pin) put('star-rail-pin', v); parent(); } }); };
function parent() {
  const lim = get(LIM, 0), F = ['—', '不好玩', '還可以', '很好玩'];
  const rows = [1, 2].map(n => { const x = get(SAVE(n), null); return `<h3>${n} 號基地</h3>${x?.v >= 2 && x.log.length ? `<table><tr><th>日期</th><th>關卡</th><th>分鐘</th><th>蓋</th><th>鋪路</th><th>訂單</th><th>提示</th><th>突襲次數</th><th>任務</th><th>決戰</th><th>感想</th></tr>${x.log.map(l => `<tr><td>${l.date.slice(5)}</td><td>第${l.day}天</td><td>${(l.sec / 60).toFixed(1)}</td><td>${l.built}</td><td>${l.lines}</td><td>${l.orders}</td><td>${l.hints}</td><td>${l.sk || 0}</td><td>${l.done ? '完成' : '—'}</td><td>${l.raid || '—'}</td><td>${F[l.face]}</td></tr>`).join('')}</table><div class="row"><button class="btn sub" data-more="${n}">今天多玩 5 分鐘</button><button class="btn sub" data-skip="${n}">跳到明天</button><button class="btn sub" data-reset="${n}">重新開始</button></div>` : '<p>還沒開始玩</p>'}`; }).join('');
  modal(`<h2>家長專區</h2><p>每天可以玩幾分鐘？選「不限」時，收班後可以馬上玩下一天</p><div class="row">${[0, 10, 12, 15, 20].map(m => `<button class="btn ${m === lim ? '' : 'sub'}" data-m="${m}">${m || '不限'}</button>`).join('')}</div>${rows}<button class="btn" data-x>完成</button>`, {
    '[data-m]': e => { put(LIM, +e.dataset.m); parent(); }, '[data-x]': () => { closeModal(); title(); },
    '[data-more]': e => { const k = SAVE(e.dataset.more), x = get(k); x.bonus = (x.bonus || 0) + 5; x.closed = false; x.bonusDay = today(); put(k, x); toast('已加 5 分鐘'); },
    '[data-skip]': e => { const k = SAVE(e.dataset.skip), x = get(k), d = new Date(Date.parse(today()) - 864e5).toISOString().slice(0, 10); const r = x.log.find(l => l.date === x.date && l.day === x.day); if (r) r.date = d; x.date = d; put(k, x); toast('下次進基地就是新的一天'); },
    '[data-reset]': e => ask(`${e.dataset.reset} 號基地要重新開始？`, '這座基地的建築、金幣和紀錄都會刪除，不能復原。', '刪除並重來', () => { localStorage.removeItem(SAVE(e.dataset.reset)); parent(); }, parent) });
}
function layout() {
  const t = !$('#title').hidden, sh = innerHeight < 520, n = innerWidth <= 760 || innerHeight > innerWidth; if (!t) document.documentElement.style.setProperty('--top', $('#top').offsetTop + $('#top').offsetHeight + 8 + 'px');
  const o = $('#order'), top = t ? 0 : $('#top').offsetTop + $('#top').offsetHeight;
  view.resize(t ? { l: 20, r: 20, t: innerHeight * .2, b: 130 } : n ? { l: 8, r: 8, t: top + 215, b: 130 } : { l: o.hidden ? (sh ? 225 : 256) : o.offsetLeft + o.offsetWidth + 12, r: Math.max(14, parseFloat(getComputedStyle($('#top')).right) || 0), t: top + 4, b: sh ? 84 : 118 });
}
addEventListener('resize', layout); { const o = new ResizeObserver(layout); o.observe($('#cv')); o.observe($('#top')); } // 手機轉向、網址列收合時畫面才不會變形

// ── 主迴圈 ──
let snapT = 0, last = performance.now(), uiT = 0, acc = 0;
function loop(now) {
  requestAnimationFrame(loop); const dt = Math.min(.1, (now - last) / 1000); last = now;
  if (!modalOpen || frozen || !playing) { acc += dt * (playing ? FAST : 1); while (acc >= .05) { sim.step(.05); acc -= .05; } }
  if (playing && !frozen && !modalOpen) {
    s.active += dt * FAST; rec().sec += dt * FAST; const left = limit() - s.active;
    if (left < 120 && !warned && left > 0) { warned = true; toast('再 2 分鐘就收班囉'); }
    if (left <= 0 && !drag && !B) closed(true);
    if ((saveT += dt) > 5) { saveT = 0; save(); if (gap(s.date, today()) > 0) enter(slot); }
  }
  if (playing && !frozen && !modalOpen) { const k = s.day + s.phase + JSON.stringify(sim.progress()); if (k !== progKey) { progKey = k; stuck = 0; } else stuck += dt * FAST; }
  if (B && !frozen) { let n = dt * FAST * (B.remote ? 1 : B.speed); while (n > 0 && B) { B.step(Math.min(.05, n)); n -= .05; } if (B && !B.remote && !B.raid.daily && net.peer && (snapT += dt) > .1) { snapT = 0; net.mod.send('snap', B.snap(shots.splice(0, 40)), { reliable: false }); } }
  if ((uiT += dt) > .25) { uiT = 0; if (playing && !frozen) ui(); }
  if (drag?.moved && view.z > 1 && down) { const q = pts.get(down.id); if (q) { const p = view.pad, m = 30, sp = 260 * dt, far = 40, mx = q.x < p.l + m && q.x < down.x - far ? sp : q.x > innerWidth - p.r - m && q.x > down.x + far ? -sp : 0, my = q.y < p.t + m && q.y < down.y - far ? sp : q.y > innerHeight - p.b - m && q.y > down.y + far ? -sp : 0; if (mx || my) view.panBy(mx, my); } }
  if (D && !playing) { D.step(dt); if (D.over) demo(); }
  view.frame(A, dt);
}
title(); $('#boot').remove(); requestAnimationFrame(loop);
if (Q.has('test')) window.__g = { get sim() { return sim; }, get s() { return s; }, view, flow, save, get modal() { return modalOpen; }, get B() { return B; }, get F() { return F; }, get A() { return A; }, net, autoPlace, lands, setView, connect, goRaid, front, startSkir, parts, addPart: k => addPart(s, k) };
