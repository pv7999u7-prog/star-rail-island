// 星空鐵道島：操作、每日流程、存檔、家長專區
import { Sim, newState, W, H, ITEMS, KINDS, DECOS, PERKS, EVENTS, DAYS, LAST_DAY, BUF, terrain, rawAt, key } from './sim.js?v=3';
import { View } from './view.js?v=3';
import { ICON, kindIcon } from './icons.js?v=3';
const $ = q => document.querySelector(q), ic = k => `<span class="ic">${ICON[k]}</span>`, kic = k => `<span class="ic">${KINDS[k] ? kindIcon(k) : ICON[k]}</span>`;
const Q = new URLSearchParams(location.search), FAST = Q.has('test') ? +(Q.get('test') || 1) : 1;
document.querySelectorAll('[data-i]').forEach(e => { e.innerHTML = ICON[e.dataset.i]; });
const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };
const gap = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { toast('這台裝置沒辦法存檔'); return false; } };
const SAVE = n => 'star-rail-v1-' + n;
const view = new View($('#cv'));
let slot = 0, sim = new Sim(newState()), s = sim.s, playing = false, frozen = false, tool = null, ghost = null, drag = null, sel = null, hintOn = false, warned = false, saveT = 0;

// ── 聲音 ──
let ac, snd = get('star-rail-snd', true);
const tone = (f, t = 0, d = .12, v = .07, type = 'triangle') => { if (!snd || !ac) return; const o = ac.createOscillator(), g = ac.createGain(), a = ac.currentTime + t; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, a); g.gain.exponentialRampToValueAtTime(.0001, a + d); o.connect(g).connect(ac.destination); o.start(a); o.stop(a + d); };
const sfx = { tap: () => tone(620, 0, .06), put: () => { tone(220, 0, .1, .12); tone(440, .06, .1); }, rail: () => [523, 659, 784].forEach((f, i) => tone(f, i * .06)), coin: () => { tone(988, 0, .07, .035); tone(1319, .06, .12, .035); }, no: () => tone(170, 0, .16, .08, 'square'), win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * .12, .25, .09)), horn: () => [330, 415].forEach(f => { tone(f, 0, .35, .06, 'sawtooth'); tone(f, .45, .7, .06, 'sawtooth'); }) };
addEventListener('pointerdown', () => { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); }, true);
const sndLabel = () => { $('#b-snd').textContent = snd ? '聲音開' : '聲音關'; };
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
  if (frozen || !playing) return;
  if (t === 'deliver') { floatText(ICON[d.item] + '+' + d.n, 11.5, 6.5, 1.9); sfx.coin(); }
  if (t === 'order') { rec().orders++; save(); sfx.win(); view.burst(11.5, 6.5, 0xffd45e); view.burst(11.5, 7, 0xff7ba8); setTimeout(flow, 900); }
};
function load(n) { slot = n; s = get(SAVE(n), null); if (!s || s.v !== 1) s = newState(); sim = new Sim(s, onSim); view.clear(); view.sync(sim); }

function enter(n, skip) {
  save(); playing = false; frozen = false; closeModal(); cancelTool(); select(null); load(n); const t = today(), first = !s.date, nights = skip ? 1 : first ? 0 : gap(s.date, t);
  let got = null;
  if (nights > 0) { got = sim.offline(nights); if (s.phase === 'free' && !s.bp && !s.launched) sim.nextDay(); s.date = t; s.active = 0; s.closed = false; s.bonus = 0; }
  if (first) s.date = t;
  playing = true; warned = false; hintOn = true; rec(); save(); view.sync(sim); view.night(false); document.body.classList.remove('night');
  $('#title').hidden = true; for (const q of ['#top', '#bar', '#order']) $(q).hidden = false; bar(); ui(); layout();
  if (s.closed) return closed();
  if (got) return harvest(got); flow();
}
function harvest(g) {
  const L = Object.entries(g.got);
  modal(`<h2>早安，站長！</h2><p>${L.length ? '昨晚火車沒有停，車站收到了這些貨：' : '昨晚沒有貨送到車站。把路線接到車站，明天就會有收成。'}</p><div class="goods">${L.map(([i, n]) => `<div>${ic(i)}${n}</div>`).join('')}</div>${g.coins ? `<div class="goods"><div>${ic('coin')}+${g.coins}</div></div>` : ''}<button class="btn">開始今天的工作</button>`, { button: () => { closeModal(); sfx.coin(); flow(); } });
}
// 依目前狀態決定要跳什麼視窗
function flow() {
  if (!playing || frozen) return; bar(); ui();
  if (modalOpen) return void setTimeout(flow, 600);
  if (s.bp) return blueprint();
  if (s.phase === 'pick') return pickTier();
  if (s.phase === 'free' && s.day === LAST_DAY && !s.launched) return launch();
  const o = sim.order(), k = s.day + s.phase;
  if (s.phase === 'main' && s.seen !== k) {
    s.seen = k; const nk = Object.keys(KINDS).find(x => KINDS[x].day === s.day && s.day > 1), e = EVENTS[s.day];
    modal(`<h2>第 ${s.day} 天・${e.name}</h2><p>${e.desc}</p>${nk ? `<div class="next">${kic(nk)}<div><b>新機器：${KINDS[nk].name}</b><br>${KINDS[nk].desc}</div></div>` : ''}<p><b>今天的訂單：${o.title}</b><br>${o.text}</p><div class="goods">${Object.entries(o.need).map(([i, n]) => `<div>${ic(i)}${n}</div>`).join('')}</div>${flowOf(Object.keys(o.need))}<button class="btn" data-go>開工</button>`, { '[data-go]': () => { closeModal(); sfx.horn(); ui(); } });
  } else if (s.phase === 'chal' && s.seen !== k) {
    s.seen = k; modal(`<h2>挑戰單：${o.title}</h2><p>${o.text}</p><div class="goods">${Object.entries(o.need).map(([i, n]) => `<div>${ic(i)}${n}</div>`).join('')}</div>${o.limit ? `<p><b>鐵軌最多 ${o.limit} 格，現在有 ${sim.railCount()} 格</b></p>` : ''}${flowOf(Object.keys(o.need))}<button class="btn" data-go>開始挑戰</button>`, { '[data-go]': () => { closeModal(); ui(); } });
  }
}
// 配方列（row）和做法列（flowOf）；做法的一列就是一條鐵路
const chip = (i, n) => `<span>${ic(i)}${n ? n + ' ' : ''}${ITEMS[i].name}</span>`;
const row = k => { const d = KINDS[k]; return `<div>${Object.entries(d.in).map(([i, n]) => chip(i, n)).join('＋')}<b>→</b><span>${kic(k)}${d.name}</span><b>→</b>${chip(d.out, 1)}</div>`; };
function flowOf(items) {
  const rails = [], recipes = [], from = i => { const mk = Object.keys(KINDS).find(k => KINDS[k].out === i); return mk ? `<span>${kic(mk)}${KINDS[mk].name}</span>` : `<span>${kic('farm')}${ITEMS[i].name}採集站</span>`; };
  const add = (i, to) => { const mk = Object.keys(KINDS).find(k => KINDS[k].out === i); if (mk) { for (const n of Object.keys(KINDS[mk].in)) add(n, `<span>${kic(mk)}${KINDS[mk].name}</span>`); if (!recipes.includes(KINDS[mk].desc)) recipes.push(KINDS[mk].desc); }
    const h = `<div>${from(i)}<b>→</b>${chip(i)}<b>→</b>${to}</div>`; if (!rails.includes(h)) rails.push(h); };
  items.forEach(i => add(i, `<span>${ic('rail')}車站</span>`));
  return `<p class="note"><b>要鋪 ${rails.length} 條鐵路</b>，一列就是一條。手指按住左邊的機器，拖到右邊再放開。</p><div class="flow">${rails.join('')}</div>${recipes.length ? `<p class="note">${recipes.join('；')}</p>` : ''}`;
}
function help() {
  modal(`<h2>怎麼玩</h2><div class="help"><h3>目標</h3><p>把訂單要的貨送到車站。左邊的卡片會寫要送什麼、還差多少。</p>
  <h3>蓋機器</h3><p>點下面的機器，再點島上的格子，按「蓋在這裡」。採集站只能蓋在小麥、莓果或樹林上，其他機器蓋在空草地。</p>
  <h3>鋪鐵路</h3><p>手指按住一座機器，一路拖到另一座機器或車站再放開。火車會自己來回載貨。直接接到車站的小麥，不會變成麵粉。</p>
  <h3>配方</h3><div class="flow">${Object.keys(KINDS).filter(k => KINDS[k].in).map(row).join('')}</div>
  <h3>機器上面冒出圖示</h3><p>圖示在閃：機器缺這種原料。圖示不閃：做好的貨堆滿了，要鋪鐵路運走。點機器可以看原因。</p>
  <h3>想要更快</h3><p>點機器可以升級，點鐵路可以加車廂，也可以多蓋一座採集站。</p>
  <h3>蓋錯了</h3><p>點它，再按「拆除」，金幣全部退還。</p></div><button class="btn" data-go>知道了</button>`, { '[data-go]': () => { closeModal(); ui(); } });
}
$('#b-help').onclick = () => { sfx.tap(); if (playing && !modalOpen) help(); };
function pickTier() {
  const c = DAYS[s.day].chal;
  modal(`<h2>訂單完成！</h2><p>接著選一張挑戰單：<b>${c.title}</b><br>${c.text}。三種都能拿藍圖，想換也可以再選。</p><div class="pick">${c.tiers.map((t, i) => `<button data-t="${i}"><span class="stars">${ic('star').repeat(i + 1)}</span><span class="mini">${Object.entries(t.need).map(([k, n]) => `<span>${ic(k)}${n}</span>`).join('')}</span>${t.limit ? `<small>鐵軌最多 ${t.limit} 格</small>` : ''}<span class="mini"><span>${ic('coin')}${t.coins}</span></span></button>`).join('')}</div><button class="btn sub" data-l>先逛逛，等等再選</button>`,
    { '[data-t]': e => { sim.startPhase('chal', +e.dataset.t); closeModal(); save(); flow(); }, '[data-l]': () => { closeModal(); ui(); } });
}
function blueprint() {
  if (!s.offer?.length) { const pool = Object.keys(PERKS).filter(p => !sim.has(p)); s.offer = []; while (pool.length && s.offer.length < 3) s.offer.push(pool.splice(Math.random() * pool.length | 0, 1)[0]); save(); }
  modal(`<h2>挑戰成功！</h2><p>選一張藍圖，效果永久有效</p><div class="pick">${s.offer.map(p => `<button data-p="${p}">${ic(p)}${PERKS[p].name}<small>${PERKS[p].desc}</small></button>`).join('')}</div>`,
    { '[data-p]': e => { s.perks.push(e.dataset.p); s.bp--; s.offer = null; closeModal(); save(); view.sync(sim); sfx.win(); toast('拿到「' + PERKS[e.dataset.p].name + '」'); flow(); } });
}
function launch() {
  select(null); cancelTool(); s.launched = true; save(); ui(); $('#order').hidden = $('#bar').hidden = true; view.night(true); document.body.classList.add('night'); sfx.horn(); toast('銀河列車，發車！'); frozen = true;
  view.launch(() => { frozen = false; view.night(false); document.body.classList.remove('night'); sfx.win(); $('#order').hidden = $('#bar').hidden = false;
    const n = Object.values(s.total).reduce((a, b) => a + b, 0), st = s.stars.reduce((a, b) => a + b[1], 0);
    modal(`<h2>銀河列車出發了！</h2><p>站長，草原島完成了。你一共送出 <b>${n}</b> 箱貨，拿到 <b>${st}</b> 顆星。</p><div class="goods"><div>${ic('star')}${st}</div><div>${ic('coin')}${s.coins}</div></div><p>之後可以自由建造，把島改成你喜歡的樣子。</p><button class="btn">繼續建造</button>`, { button: () => { closeModal(); bar(); ui(); layout(); } }); });
}
// ── 收班 ──
const LIM = 'star-rail-limit2', free = () => !get(LIM, 0); // 0＝不限時間（試玩預設）
const limit = () => free() ? Infinity : (get(LIM, 0) + (s.bonus || 0)) * 60;
function endDay() { if (s.phase === 'free' || s.launched) return closed(true); ask('要收班了嗎？', '訂單還沒完成。火車會跑一個晚上，之後再接著做同一張訂單。' + (free() ? '' : '今天就不能再玩了。'), '收班', () => closed(true)); }
$('#b-end').onclick = () => { sfx.tap(); if (playing && !modalOpen) endDay(); };
function closed(now) {
  if (now) { s.closed = true; save(); sfx.horn(); }
  select(null); cancelTool(); frozen = true; view.night(true); document.body.classList.add('night'); for (const q of ['#bar', '#order', '#tip']) $(q).hidden = true;
  const r = rec(), done = s.phase === 'free', nx = done && !s.launched && s.day < LAST_DAY ? s.day + 1 : 0, nk = nx && Object.keys(KINDS).find(x => KINDS[x].day === nx);
  const next = nx ? `<div class="next hide">${kic(nk)}<div><b>明天是「${EVENTS[nx].name}」</b><br>${EVENTS[nx].desc}<br>還會送來一台新機器，猜猜是什麼？</div></div>` : s.launched ? '' : `<div class="next">${ic('rail')}<div>訂單明天繼續。今晚先想想，路線要怎麼改？</div></div>`;
  modal(`<h2>今天收班囉</h2><p>火車今晚會繼續跑，明天來看收成。</p>${next}<div id="ask">${r.face ? '<p>謝謝站長，明天見！</p>' : `<p>今天好玩嗎？</p><div class="row"><button class="btn sub" data-f="3">很好玩</button><button class="btn sub" data-f="2">還可以</button><button class="btn sub" data-f="1">不好玩</button></div>`}</div>${free() ? '<button class="btn" data-next>馬上玩下一天</button><button class="btn sub" data-x>回到標題</button>' : '<button class="btn" data-x>回到標題</button>'}`,
    { '[data-f]': e => { r.face = +e.dataset.f; put(SAVE(slot), s0()); $('#ask').innerHTML = '<p>謝謝站長，明天見！</p>'; }, '[data-x]': home, '[data-next]': () => enter(slot, true) });
  frozenState = JSON.stringify(s);
}
// 收班後畫面上的火車照跑，但不能把這段的金幣存進去
let frozenState = null; const s0 = () => { const o = JSON.parse(frozenState); const r = o.log.find(l => l.date === o.date && l.day === o.day); if (r) r.face = rec().face; frozenState = JSON.stringify(o); return o; };
function home() { save(); playing = false; frozen = false; slot = 0; closeModal(); select(null); cancelTool(); for (const q of ['#top', '#bar', '#order', '#tip', '#panel']) $(q).hidden = true; title(); }

// ── 畫面資訊 ──
function bar() {
  $('#bar').innerHTML = [...Object.keys(KINDS), ...Object.keys(DECOS)].map(k => { const d = KINDS[k] || DECOS[k], un = !KINDS[k] || sim.unlocked(k); return `<button data-k="${k}" class="${un ? '' : 'lock'}">${kic(k)}${d.name}<small>${un ? ic('coin') + d.cost : s.day === d.day ? '等訂單' : `第 ${d.day} 天`}</small></button>`; }).join('');
  $('#bar').querySelectorAll('button').forEach(b => { b.onclick = () => chooseTool(b.dataset.k); }); barState();
}
function barState() { const h = hint?.kind; $('#bar').querySelectorAll('button').forEach(b => { const k = b.dataset.k; b.classList.toggle('on', tool === k); b.classList.toggle('poor', s.coins < (KINDS[k] || DECOS[k]).cost); b.classList.toggle('pulse', !tool && h === k); }); }
let orderHtml = '';
function ui() {
  if (!playing) return; $('#day').textContent = s.launched ? '自由建造' : `第 ${s.day} 天`; $('#ev').textContent = s.launched ? '' : EVENTS[s.day].name; $('#coins').textContent = s.coins;
  $('#clock').hidden = free(); const left = free() ? 0 : Math.max(0, limit() - s.active); $('#left').textContent = `剩 ${left / 60 | 0}:${String(left % 60 | 0).padStart(2, '0')}`; $('#clock').classList.toggle('low', left < 120);
  const o = sim.order(), p = sim.progress(o); let h;
  if (o) { const rc = sim.railCount();
    h = `<h2>${o.title}</h2><p>${o.text}</p>${Object.entries(o.need).map(([i, n]) => { const v = Math.min(n, p[i] || 0); return `<div class="need">${ic(i)}<span>${ITEMS[i].name}</span><em>${v}/${n}</em><div class="meter"><u style="width:${v / n * 100}%"></u></div></div>`; }).join('')}${o.type === 'rail' ? `<div class="limit ${rc > o.limit ? 'bad' : ''}">${ic('rail')}鐵軌 ${rc}/${o.limit}${rc > o.limit ? '，太多了' : ''}</div>` : ''}${o.type === 'rate' ? '<div class="limit">只算最近 2 分鐘送達的</div>' : ''}${s.day > 1 || s.phase !== 'main' ? `<button class="sub" data-a="hint">${hintOn ? '關掉提示' : '打開提示'}</button>` : ''}${s.phase === 'chal' ? '<button class="sub" data-a="pick">換一張挑戰</button>' : ''}`;
  } else if (s.phase === 'pick' && !s.launched) h = '<h2>訂單完成</h2><p>準備好了就選一張挑戰單。</p><button data-a="pick">選挑戰</button>';
  else h = `<h2>${s.launched ? '自由建造' : '今天的訂單都完成了'}</h2><p>可以升級機器、佈置小島，或調整路線讓今晚收成更多。</p><button data-a="end">收班</button>`;
  if (h !== orderHtml) { orderHtml = h; $('#order').innerHTML = h; }
  findHint(); barState(); if (sel) panel();
}
$('#order').addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a || modalOpen) return; sfx.tap(); if (a === 'hint') { hintOn = !hintOn; if (hintOn) rec().hints++; ui(); } if (a === 'pick') pickTier(); if (a === 'end') endDay(); });

// 找出訂單還缺哪一步（新手引導和提示共用）
let hint = null, stuck = 0, progKey = '';
function missing(item, to) {
  const mk = Object.keys(KINDS).find(k => KINDS[k].out === item), src = s.b.filter(b => b.k !== 'station' && sim.outOf(b) === item);
  if (!src.length) {
    if (mk) return { kind: mk, text: `先蓋一座${KINDS[mk].name}（${KINDS[mk].desc}）` };
    let best = null; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (rawAt(x, y) === item && sim.canPlace('farm', x, y)) { const d = Math.abs(x - to.x) + Math.abs(y - to.y); if (d > 1 && (!best || d < best.d)) best = { x, y, d }; }
    return { kind: 'farm', at: best, text: tool === 'farm' ? `點發亮的${ITEMS[item].name}格子` : `點下面的「採集站」，蓋在${ITEMS[item].name}上` };
  }
  const linked = src.find(b => s.lines.some(l => l.from === b.id && l.to === to.id));
  if (!linked) { const b = src[0]; return { link: [b, to], text: `手指從${KINDS[b.k].name}拖到${to.k === 'station' ? '車站' : KINDS[to.k].name}，鋪一條鐵路` }; }
  if (mk) for (const i in KINDS[mk].in) { const m = missing(i, linked); if (m) return m; }
  return null;
}
function findHint() {
  const o = sim.order(), was = hint?.text; hint = null; const auto = s.day === 1 && s.phase === 'main';
  if (o && (auto || hintOn || stuck > 25)) { for (const i in o.need) if ((hint = missing(i, s.b[0]))) break;
    if (!hint) { const rc = sim.railCount(); hint = { text: o.type === 'rail' && rc > o.limit ? `鐵軌多了 ${rc - o.limit} 格。點用不到的鐵路，把它拆掉（金幣全退）` : o.type === 'rate' ? '想更快：升級機器、加車廂，或多蓋一座採集站' : '路線接好了，等火車把貨送到車站' }; } }
  $('#tip').hidden = !hint || modalOpen || !!drag || !!ghost || !$('#panel').hidden && innerWidth < 1000; if (hint && was !== hint.text) $('#tip').textContent = hint.text; else if (hint) $('#tip').textContent = hint.text;
  let g = null; if (hint?.link && !drag) { const [a, b] = hint.link; let best = null; for (const c of sim.cells(b)) { const r = sim.extend(a, [], c[0], c[1], 30); if (r?.done && (!best || r.path.length < best.path.length)) best = r; } if (best) g = [[a.x, a.y], ...best.path, best.z]; }
  view.guide(g); view.point(hint?.at && tool === 'farm' && !ghost ? { ...hint.at, h: .9 } : null);
}

// ── 蓋東西 ──
function chooseTool(k) {
  if (modalOpen) return; sfx.tap(); if (tool === k) return cancelTool(); cancelTool(); select(null); const d = KINDS[k] || DECOS[k];
  if (KINDS[k] && !sim.unlocked(k)) return toast(s.day === d.day ? '先完成今天的第一張訂單' : `${d.name}第 ${d.day} 天才會送來`);
  if (s.coins < d.cost) return toast(`還差 ${d.cost - s.coins} 枚金幣`);
  tool = k; const c = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (sim.canPlace(k, x, y)) c.push([x, y]); view.cells(c); if (!hint) toast(k === 'farm' ? '點一格小麥、莓果或樹林' : '點一格空草地'); ui();
}
function cancelTool() { tool = null; ghost = null; drag = null; view.cells(null); view.path(null); view.ghost(null); view.sync(sim); if (!sel) view.select(null); $('#ok').hidden = true; if (playing) barState(); }
function setGhost(x, y) { if (!sim.canPlace(tool, x, y)) { sfx.no(); return toast(tool === 'farm' ? '採集站要蓋在小麥、莓果或樹林上' : '這一格不能蓋'); } ghost = [x, y]; view.ghost(tool, x, y, true); view.sync(sim); sfx.tap(); const [px, py] = view.screen(x, y + .6), e = $('#ok'); e.hidden = false; e.style.left = Math.max(125, Math.min(innerWidth - 125, px)) + 'px'; e.style.top = Math.min(innerHeight - 180, py) + 'px'; findHint(); }
$('#ok-n').onclick = () => { sfx.tap(); cancelTool(); ui(); };
$('#ok-y').onclick = () => { if (!ghost) return; const k = tool, [x, y] = ghost, b = sim.place(k, x, y); cancelTool(); if (!b) return toast('這裡蓋不了'); view.sync(sim); view.burst(x, y, 0xfff1d6); sfx.put(); if (KINDS[k]) rec().built++; save(); ui(); };

// ── 選取與升級 ──
function select(o) { sel = o; view.select(o && !o.path ? { x: o.x + (o.k === 'station' ? .5 : 0), y: o.y + (o.k === 'station' ? .5 : 0), s: o.k === 'station' ? 1.9 : 1 } : null); view.path(o?.path || null); $('#panel').hidden = !o; panelHtml = ''; if (o) panel(); if (playing) findHint(); }
let panelHtml = '';
function lack(b) { // 說清楚缺什麼、要從哪裡接過來
  const need = Object.keys(KINDS[b.k].in || {}).filter(i => !s.lines.some(l => l.to === b.id && sim.outOf(sim.byId.get(l.from)) === i));
  return need.map(i => { const mk = Object.keys(KINDS).find(k => KINDS[k].out === i) || 'farm'; return `<p class="warn">缺${ITEMS[i].name}！從${ITEMS[i].name}的${KINDS[mk].name}拖一條鐵路到這裡。</p>`; }).join('');
}
function panel() {
  const o = sel; let h = '<button class="x" data-a="x" aria-label="關閉">×</button>';
  if (o.path) { const f = sim.byId.get(o.from), t = sim.byId.get(o.to), c = sim.carCost(o); h += `<h3>${KINDS[f.k].name} → ${t.k === 'station' ? '車站' : KINDS[t.k].name}</h3><p>${o.path.length} 格，一趟載 ${sim.cap(o)} 箱${ITEMS[sim.outOf(f)].name}</p>${c ? `<button class="btn" data-a="car">加車廂　${c} 金幣</button>` : '<p>車廂已加滿</p>'}`; }
  else if (o.k === 'station') h += `<h3>車站</h3><p>什麼貨都收，送到就有金幣。</p><div class="stock">${Object.entries(s.total).map(([i, n]) => `<span>${ic(i)}${n}</span>`).join('')}</div>`;
  else if (DECOS[o.k]) h += `<h3>${DECOS[o.k].name}</h3>`;
  else { const d = KINDS[o.k], c = sim.upgradeCost(o), out = sim.outOf(o); h += `<h3>${d.name}　${o.lv + 1} 級</h3><p>${o.k === 'farm' ? '採收' + ITEMS[out].name : d.desc}<br>每 ${sim.time(o).toFixed(1)} 秒做 1 個</p><div class="stock">${Object.keys(d.in || {}).map(i => `<span>${ic(i)}${o.inb[i] || 0}/${BUF}</span>`).join('')}${d.in ? '→' : ''}<span>${ic(out)}${o.out}/${BUF}</span></div>${lack(o)}${o.out >= BUF ? '<p class="warn">塞滿了，快把貨運走。</p>' : ''}${c ? `<button class="btn" data-a="up">升級加快　${c} 金幣</button>` : '<p>已升到最高級</p>'}`; }
  if (o.k !== 'station') h += `<button class="btn sub" data-a="del">拆除，退 ${sim.refund(o)} 金幣</button>`;
  if (h !== panelHtml) { panelHtml = h; $('#panel').innerHTML = h; }
}
$('#panel').addEventListener('click', e => {
  const a = e.target.closest('[data-a]')?.dataset.a, o = sel; if (!a || modalOpen) return; sfx.tap(); if (a === 'x') return select(null);
  const buy = (cost, name, fn) => { if (s.coins < cost) return toast(`還差 ${cost - s.coins} 枚金幣`); ask(name, `要花 ${cost} 枚金幣，你現在有 ${s.coins} 枚。`, '確定', () => { if (fn()) { sfx.win(); view.sync(sim); save(); } select(o); ui(); }); };
  if (a === 'car') buy(sim.carCost(o), '加一節車廂', () => sim.addCar(o)); if (a === 'up') buy(sim.upgradeCost(o), '升級' + KINDS[o.k].name, () => sim.upgrade(o));
  if (a === 'del') { const go = () => { sim.remove(o); select(null); view.sync(sim); sfx.put(); save(); ui(); }; if (o.path || DECOS[o.k]) go(); else ask('拆掉這座' + KINDS[o.k].name + '？', '連著它的鐵路也會一起拆，金幣全部退還。', '拆掉', go); }
});

// ── 手指操作：從機器拖曳就是鋪鐵路，點一下就是選取 ──
const cv = $('#cv'), same = (a, b) => a && b && a[0] === b[0] && a[1] === b[1]; let down = null;
cv.addEventListener('pointerdown', e => {
  if (!playing || modalOpen || frozen || down) return; const c = view.pick(e.clientX, e.clientY); down = { id: e.pointerId, c }; try { cv.setPointerCapture(e.pointerId); } catch {}
  if (tool || !c) return; const b = sim.cell.get(key(...c)); if (b) drag = { from: b, path: [], done: null, last: c, moved: false };
});
cv.addEventListener('pointermove', e => {
  if (!down || e.pointerId !== down.id || !drag) return; const c = view.pick(e.clientX, e.clientY); if (!c || same(c, drag.last)) return; drag.last = c;
  const d = drag, at = sim.cell.get(key(...c)); if (at === d.from) { d.path = []; d.done = null; view.path(null); return; }
  if (!d.moved) { d.moved = true; select(null); if (d.from.k === 'station') { drag = null; sfx.no(); return toast('車站只收貨，請從機器拖到車站'); } }
  const i = d.path.findIndex(p => same(p, c)); if (i >= 0) { d.path.length = i + 1; d.done = null; } else { const r = sim.extend(d.from, d.path, c[0], c[1]); if (r) { if (r.path.length > d.path.length || r.done) sfx.tap(); d.path = r.path; d.done = r.done; d.z = r.z; } }
  d.err = d.done ? sim.lineError(d.from, d.done) : ''; view.path(d.path, !!d.err || d.path.length * sim.railCost() > s.coins); findHint();
});
const up = e => {
  if (!down || e.pointerId !== down.id) return; const c = down.c, d = drag; down = null; drag = null; view.path(null); if (e.type === 'pointercancel' || modalOpen) return; if (!c) return select(null);
  if (tool) { const u = view.pick(e.clientX, e.clientY); if (u) setGhost(...u); return; }
  if (d?.moved) {
    if (!d.done) { if (d.path.length) { sfx.no(); toast('要一路拖到另一座機器或車站'); } return ui(); }
    if (d.err) { sfx.no(); toast(d.err); return ui(); }
    const cost = d.path.length * sim.railCost(); if (cost > s.coins) { sfx.no(); toast(`這條路要 ${cost} 金幣，還差 ${cost - s.coins}`); return ui(); }
    if (sim.addLine(d.from, d.done, d.path, d.z)) { rec().lines++; sfx.rail(); view.sync(sim); save(); } return ui();
  }
  const b = sim.cell.get(key(...c)) || sim.deco.get(key(...c)); if (b) { sfx.tap(); return select(b); }
  const r = sim.rails.get(key(...c)); if (r) { sfx.tap(); const L = r.map(x => x.l); return select(L[(L.indexOf(sel) + 1) % L.length]); }
  select(null);
};
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
for (const t of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(t, e => e.preventDefault());

// ── 標題與家長專區 ──
function title() {
  view.night(false); document.body.classList.remove('night'); $('#title').hidden = false;
  const saves = [1, 2].map(n => get(SAVE(n), null)), demo = saves.find(x => x?.b?.length > 1);
  sim = new Sim(demo || showcase()); s = sim.s; view.clear(); view.sync(sim); layout();
  $('#slots').innerHTML = saves.map((x, i) => `<button data-n="${i + 1}">${i + 1} 號島<small>${!x ? '新站長報到' : x.launched ? '銀河列車已發車' : `第 ${x.day} 天${x.closed && gap(x.date, today()) <= 0 ? '，今天已收班' : ''}`}</small></button>`).join('');
  $('#slots').querySelectorAll('button').forEach(b => { b.onclick = () => { sfx.horn(); enter(+b.dataset.n); }; });
}
function showcase() { const o = newState(); o.coins = 9999; o.launched = true; const g = new Sim(o), P = (k, x, y) => g.place(k, x, y), L = (a, b) => { let m; for (const c of g.cells(b)) { const r = g.extend(a, [], ...c, 30); if (r?.done && (!m || r.path.length < m.path.length)) m = r; } if (m) g.addLine(a, b, m.path, m.z); };
  const st = o.b[0], a = P('farm', 7, 9), m = P('mill', 9, 9), f = P('farm', 3, 8), j = P('jampot', 5, 7), b = P('bakery', 9, 7), w = P('farm', 3, 1), d = P('wood', 6, 2); L(a, m); L(m, b); L(f, j); L(j, b); L(b, st); L(w, d); L(d, st);
  for (const [k, x, y] of [['tree', 13, 4], ['tree', 0, 6], ['flower', 13, 8], ['lamp', 10, 8], ['bench', 12, 9], ['flower', 8, 4], ['tree', 5, 0]]) P(k, x, y); o.perks.push('cat', 'peng'); for (let i = 0; i < 600; i++) g.step(.1); return o; }
$('#b-parent').onclick = () => { sfx.tap(); const pin = get('star-rail-pin', null);
  modal(`<h2>家長專區</h2><p>${pin ? '請輸入 4 位數密碼' : '第一次使用，請設定 4 位數密碼'}</p><input id="pin" type="password" inputmode="numeric" maxlength="4" autocomplete="off" aria-label="密碼"><div class="row"><button class="btn sub" data-n>返回</button><button class="btn" data-y>確定</button></div>`,
    { '[data-n]': closeModal, '[data-y]': () => { const v = $('#pin').value; if (!/^\d{4}$/.test(v)) return toast('請輸入 4 個數字'); if (pin && v !== pin) return toast('密碼不對'); if (!pin) put('star-rail-pin', v); parent(); } }); };
function parent() {
  const lim = get(LIM, 0), F = ['—', '不好玩', '還可以', '很好玩'];
  const rows = [1, 2].map(n => { const x = get(SAVE(n), null); return `<h3>${n} 號島</h3>${x?.log?.length ? `<table><tr><th>日期</th><th>關卡</th><th>分鐘</th><th>蓋</th><th>鋪路</th><th>訂單</th><th>提示</th><th>感想</th></tr>${x.log.map(l => `<tr><td>${l.date.slice(5)}</td><td>第${l.day}天</td><td>${(l.sec / 60).toFixed(1)}</td><td>${l.built}</td><td>${l.lines}</td><td>${l.orders}</td><td>${l.hints}</td><td>${F[l.face]}</td></tr>`).join('')}</table><div class="row"><button class="btn sub" data-more="${n}">今天多玩 5 分鐘</button><button class="btn sub" data-skip="${n}">跳到明天</button><button class="btn sub" data-reset="${n}">重新開始</button></div>` : '<p>還沒開始玩</p>'}`; }).join('');
  modal(`<h2>家長專區</h2><p>每天可以玩幾分鐘？選「不限」時，收班後可以馬上玩下一天</p><div class="row">${[0, 10, 12, 15, 20].map(m => `<button class="btn ${m === lim ? '' : 'sub'}" data-m="${m}">${m || '不限'}</button>`).join('')}</div>${rows}<button class="btn" data-x>完成</button>`, {
    '[data-m]': e => { put(LIM, +e.dataset.m); parent(); }, '[data-x]': () => { closeModal(); title(); },
    '[data-more]': e => { const k = SAVE(e.dataset.more), x = get(k); x.bonus = (x.bonus || 0) + 5; x.closed = false; x.bonusDay = today(); put(k, x); toast('已加 5 分鐘'); },
    '[data-skip]': e => { const k = SAVE(e.dataset.skip), x = get(k), d = new Date(Date.parse(today()) - 864e5).toISOString().slice(0, 10); const r = x.log.find(l => l.date === x.date && l.day === x.day); if (r) r.date = d; x.date = d; put(k, x); toast('下次進島就是新的一天'); },
    '[data-reset]': e => ask(`${e.dataset.reset} 號島要重新開始？`, '這座島的建築、金幣和紀錄都會刪除，不能復原。', '刪除並重來', () => { localStorage.removeItem(SAVE(e.dataset.reset)); parent(); }, parent) });
}
function layout() { const n = innerWidth <= 760 || innerHeight > innerWidth, t = !$('#title').hidden, sh = innerHeight < 520; view.resize(t ? { l: 20, r: 20, t: innerHeight * .2, b: 130 } : n ? { l: 8, r: 8, t: 270, b: 130 } : { l: $('#order').hidden ? (sh ? 225 : 256) : $('#order').offsetLeft + $('#order').offsetWidth + 12, r: Math.max(14, parseFloat(getComputedStyle($('#top')).right) || 0), t: 62, b: sh ? 84 : 118 }); }
addEventListener('resize', layout); new ResizeObserver(layout).observe($('#cv')); // 手機轉向、網址列收合時畫面才不會變形

// ── 主迴圈 ──
let last = performance.now(), uiT = 0, acc = 0;
function loop(now) {
  requestAnimationFrame(loop); const dt = Math.min(.1, (now - last) / 1000); last = now;
  if (!modalOpen || frozen || !playing) { acc += dt * (playing ? FAST : 1); while (acc >= .05) { sim.step(.05); acc -= .05; } }
  if (playing && !frozen && !modalOpen) {
    s.active += dt * FAST; rec().sec += dt * FAST; const left = limit() - s.active;
    if (left < 120 && !warned && left > 0) { warned = true; toast('再 2 分鐘就收班囉'); }
    if (left <= 0 && !drag) closed(true);
    if ((saveT += dt) > 5) { saveT = 0; save(); if (gap(s.date, today()) > 0) enter(slot); }
  }
  if (playing && !frozen && !modalOpen) { const k = s.day + s.phase + JSON.stringify(sim.progress()); if (k !== progKey) { progKey = k; stuck = 0; } else stuck += dt * FAST; }
  if ((uiT += dt) > .25) { uiT = 0; if (playing && !frozen) ui(); }
  view.frame(sim, dt);
}
title(); $('#boot').remove(); requestAnimationFrame(loop);
if (Q.has('test')) window.__g = { get sim() { return sim; }, get s() { return s; }, view, flow, save, get modal() { return modalOpen; } };
