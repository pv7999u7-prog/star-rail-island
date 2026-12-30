// 電腦試玩：兩種基地一起過 4 週，檢查訂單做得到、戰力目標蓋得到、決戰難度合理
import { Sim, newState, frontState, KINDS, TOWERS, ROLES, WEEK, dow, weekOf, powerGoal, sendGoal, labGoal, powerOf, autoPlace, frontMap, TECHS, migrate, skirOf, foesOf, dropsOf, takeDrop, dropReady, lootPart, mergePart, fitPart, addPart, PARTS } from '../sim.js?v=15';
import { Battle } from '../battle.js?v=15';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('✗', m); } };
class Player {
  constructor(role, tier) { this.s = newState(role); this.g = new Sim(this.s); this.R = ROLES[role]; this.tier = tier; this.log = []; this.fronts(); }
  fronts() { this.f = new Sim(frontState(this.s)); }
  wait(cond, max = 9000) { let n = 0; while (!cond() && n++ < max) { this.g.step(.1); } return cond(); }
  put(k, x, y) { this.wait(() => this.s.coins >= KINDS[k].cost); const b = this.g.place(k, x, y); ok(b, `${this.s.role} 第${this.s.day}天放不下 ${k} ${x},${y}`); return b; }
  link(a, b) { const g = this.g; let best = null; for (const c of g.cells(b)) { const r = g.extend(a, [], ...c, 40); if (r?.done && (!best || r.path.length < best.path.length)) best = r; } ok(best, `接不到 ${a.k}→${b.k}`); if (!best) return; this.wait(() => this.s.coins >= best.path.length * 2); const l = g.addLine(a, b, best.path, best.z); ok(l, `鋪路失敗 ${a.k}→${b.k}`); return l; }
  run(n) { const s = this.s, t = s.t, p = s.phase; ok(this.wait(() => s.phase !== p, 15000), `${s.role} T${this.tier} 第${s.day}天 ${n} 過不了 ${JSON.stringify(this.g.progress())}`); this.log.push(`${s.day}${n}${((s.t - t) / 60).toFixed(1)}`); }
  day() {
    if (dow(this.s.day) < 7) this.money = [...(this.money || []), this.s.coins];
    const { s, g, R } = this, hq = s.b[0], d = s.day; if (s.phase === 'raid') return;
    if (d === 1) { this.a = this.put('drill', 7, 9); this.m = this.put(R.pf, 9, 8); this.link(this.a, this.m); this.link(this.m, hq); }
    if (d === 2) { const u = this.put('drill', 12, 1), v = this.put('drill', 10, 0), m = this.put(R.pf + '2', 12, 3); this.link(u, m); this.link(m, hq); this.link(v, m); this.link(m, hq); }
    if (d === 3) { this.w = this.put('drill', 17, 4); this.sw = this.put('saw', 15, 5); this.link(this.w, this.sw); this.link(this.sw, hq); }
    if (d === 4) { const q = this.put('drill', 11, 13), qf = this.put(R.pf === 'smelt' ? 'refine' : 'smelt', 11, 11); this.link(q, qf); this.link(qf, hq); this.x = this.put(R.xf, 14, 8); const dp = this.put('depot', 14, 11); this.link(hq, this.x); this.link(dp, this.x); this.link(this.x, dp); }
    if (d === 5) { const e = this.put('drill', 18, 9), m2 = this.put(R.pf + '2', 17, 6); this.link(e, m2); this.link(m2, hq); }
    if (d > 4 && this.s.coins > 700) for (const b of s.b.slice(1)) if (s.coins > 500) g.upgrade(b); if (d > 4) for (const l of s.lines) if (s.coins > 500) g.addCar(l);
    if (s.phase === 'main') this.run('主'); g.startPhase('chal', this.tier); this.run('挑');
  }
  up(...bs) { for (const b of bs) { this.wait(() => this.s.coins >= 80); this.g.upgrade(b); for (const l of this.g.outs(b)) { this.wait(() => this.s.coins >= 50); this.g.addCar(l); } } }
  build() { // 補到今天的戰力目標；研發沒在忙就研發
    const s = this.s, goal = powerGoal(s.day), t0 = s.t; let n = 0; if (s.day >= 2 && !s.b.some(b => b.k === 'lab')) this.put('lab', 5, 0); if (s.day >= 3) this.labs(); this.fronts();
    while (powerOf(s.fort, s.tech) < goal && n++ < 200) {
      if (s.day >= 2) this.labs(); const R = this.R, k = [R.top, R.big, R.small].find(k => this.f.unlocked(k) && (this.f.stored(k) || !this.f.short(k)));
      if (k && s.fort.length < 26) { const at = autoPlace([{ k }], this.f)[0]; if (at) { this.f.place(k, at.x, at.y); continue; } }
      const u = s.fort.find(d => TOWERS[d.k].range && d.lv < 2 && s.coins > this.f.upgradeCost(d) + 60); if (u && s.fort.length > 8) { this.f.upgrade(u); continue; }
      for (let i = 0; i < 150; i++) this.g.step(.1);
    }
    ok(powerOf(s.fort, s.tech) >= goal, `${s.role} T${this.tier} 第${s.day}天戰力 ${powerOf(s.fort, s.tech)}/${goal} 金幣${s.coins} ${JSON.stringify(s.stock)}`); if (labGoal(s.day)) ok(s.labbed > 0, `${s.role} 第${s.day}天沒研發`); this.log.push(`戰${powerOf(s.fort, s.tech)}/${goal}(${s.fort.length}塔,等${((s.t - t0) / 60).toFixed(1)})`);
  }
  labs() { const hold = !this.s.tech.top && this.s.tech.big && !this.s.lab && this.s.day > 5, lx = this.s.lines.find(l => l.to === this.x?.id && this.g.itemOf(l) === this.R.Q); if (lx) lx.off = hold; if (hold && this.g.techError('top').startsWith('倉庫')) { for (let i = 0; i < 1200 && this.g.techError('top'); i++) this.g.step(.1); } if (hold) ok(this.g.research('top'), '第三階研發不了：' + this.g.techError('top')); if (lx) lx.off = false; for (const id of ['big', 'dmg', 'top', 'spd', 'prod', 'rng', 'dmg', 'hq']) if ((id !== 'dmg' || (this.s.tech.dmg || 0) < weekOf(this.s.day) + 1) && !this.g.techError(id)) return this.g.research(id); }
}
const fight = (s, mate, tech, week, help) => { const f = new Sim(frontState(structuredClone(s), week)); f.s.mate = autoPlace(mate, f).map((d, i) => ({ ...d, id: 'm' + i, mate: true })); f.s.mateTech = tech; f.index(); const b = new Battle(f, week); let n = 0, w = 0; while (!b.over && n++ < 20000) { b.step(.05); if (help && (w -= .05) < 0) { w = .3; const z = b.z.slice().sort((a, c) => c.p - a.p)[0]; if (z) { b.tap(z); b.support('bomb', z.x, z.y); b.support('ice', z.x, z.y); } } } return { r: b.over, hp: b.hp, m: +(b.t / 60).toFixed(1), w: b.wave + 1 }; };
// 每日突襲：只靠自己的塔
const daily = (s, m = {}) => { const f = new Sim(frontState(structuredClone(s))); f.s.mate = []; f.index(); const r = { ...skirOf(s), tries: 0, ...m }, b = new Battle(f, weekOf(s.day), () => {}, r); let n = 0; while (!b.over && n++ < 9000) b.step(.05); return { r: b.over, hp: b.hp, m: Math.round(b.t) }; };
const times = [];
for (const tier of [0, 2]) {
  const A = new Player('steel', tier), B = new Player('fuel', tier);
  for (let d = 1; d <= 28; d++) {
    for (const p of [A, B]) { p.day(); if (p.s.phase !== 'raid') p.build(); }
    if (dow(d) < 7) for (const p of [A, B]) { const r = daily(p.s); times.push(r.m); ok(r.r === 'win', `${p.s.role} 第${d}天突襲（${foesOf(d)[0]}）達標還輸`); ok(r.m < 150, `第${d}天突襲太久 ${r.m} 秒`); ok(daily({ ...p.s, fort: [] }).r === 'lose', `第${d}天沒有塔也守住`); }
    for (const [p, q] of [[A, B], [B, A]]) { const n = sendGoal(d); if (n) { let w = 0; while ((p.s.stock[p.R.P] || 0) < n && w++ < 40) for (let i = 0; i < 100; i++) p.g.step(.1); const g = p.g.send(p.R.P, n); ok(g && g.n === n, `${p.s.role} 第${d}天寄不出 ${n}`); ok(q.g.receive(g), '收件失敗'); ok(!q.g.receive(g), '重複收件沒擋'); } }
    if (dow(d) === 7) {
      const w = weekOf(d), a = A.s, c = B.s, hv = l => l.slice(0, Math.max(1, Math.round(l.length * .35))), full = fight(a, c.fort, c.tech, w, false), help = fight(a, c.fort, c.tech, w, true), hf = fight({ ...a, fort: hv(a.fort) }, hv(c.fort), c.tech, w, false), none = fight({ ...a, fort: [] }, [], {}, w, true), solo = fight(a, a.fort, a.tech, w, false), soloB = fight(c, c.fort, c.tech, w, false);
      console.log(`T${tier + 1} 第${w}週 路長${frontMap(w).path.length} 戰力${powerOf(a.fort, a.tech)}+${powerOf(c.fort, c.tech)} ${a.fort.length}+${c.fort.length}塔 不動手:`, full, '一起點:', help, '約三分之一塔:', hf, '只用點的:', none, '單人鋼:', solo, '單人燃:', soloB);
      ok(help.r === 'win', `第${w}週達標還輸`); ok(solo.r === 'win' && soloB.r === 'win', `第${w}週達標單人輸`); ok(none.r === 'lose', `第${w}週不蓋也贏`); ok(hf.r === 'lose', `第${w}週三分之一的塔也贏`); for (const p of [A, B]) p.s.phase = 'free';
    }
    for (const p of [A, B]) { p.g.offline(1); p.g.nextDay(); ok(p.s.day === d + 1, '沒換天'); }
    if (d === 7 || d === 28) for (const p of [A, B]) console.log(p.s.role, '每天開始金幣', p.money.slice(0, 6).join('/'), p.log.join(' '), '金幣', p.s.coins, JSON.stringify(p.s.stock), JSON.stringify(p.s.tech));
  }
}
// 四塊新土地：各蓋一條生產線，確認貨會回到倉庫、離線也會算
import { LANDS } from '../sim.js?v=15';
for (const role of ['steel', 'fuel']) {
  const s = newState(role), g = new Sim(s); s.day = 30; s.coins = 99999; for (const i of ['plank', 'steel', 'fuel', 'ration', 'chip']) s.stock[i] = 500; ok(new Sim({ ...newState(role), day: 4, coins: 9999 }).landError('farm'), '太早就能開墾');
  const line = (h, a, b) => { let m; for (const c of h.cells(b)) { const r = h.extend(a, [], ...c, 40); if (r?.done && (!m || r.path.length < m.path.length)) m = r; } const l = m && h.addLine(a, b, m.path, m.z); ok(l, `${h.land} 接不到 ${a.k}→${b.k}`); return l; };
  const PLAN = { farm: [[3, 1], 'mess', [5, 5], 'ration'], mine: [[11, 1], 'fab', [9, 3], 'chip'], forest: [[5, 1], 'saw', [8, 1], 'plank'], port: [[7, 1], 'mess', [7, 3], 'ration'] };
  for (const id in LANDS) {
    const h = g.openLand(id); ok(h, `開墾不了 ${id}`); const [d, k, f, item] = PLAN[id], a = h.place('drill', ...d), m = h.place(k, ...f), hq = h.s.b[0]; ok(a && m, `${id} 放不下`); if (!a || !m) continue; line(h, a, m); line(h, m, hq); if (k === 'fab') line(h, hq, m);
    ok(!h.place('lab', 0, 9) && !h.place('lab', 8, 5), '研究所不該蓋在新土地'); const n = s.stock[item]; for (let i = 0; i < 1200; i++) g.step(.1); ok(s.stock[item] > n, `${id} 沒產出 ${item}`); console.log(role, LANDS[id].name, '2 分鐘', item, s.stock[item] - n);
  }
  const c = JSON.parse(JSON.stringify(s)), q = new Sim(c), n = c.stock.ration; ok(q.subs.length === 4 && q.subs[0].s.lines.length === 2, '存檔讀回土地不見'); q.offline(1); ok(c.stock.ration > n, '離線沒生產');
}
{ // 突襲剋制、零件、空投
  console.log('突襲秒數', Math.min(...times), '～', Math.max(...times)); for (let w = 1; w < 6; w++) ok(new Set([1, 2, 3, 4, 5, 6].map(i => foesOf(w * 7 - 7 + i)[0])).size === 6, `第${w}週敵人沒輪齊`);
  const army = (role, day, k, tech = { big: 1 }, part) => { const s = newState(role); s.day = day; s.tech = tech; const l = []; while (powerOf(l, tech) < powerGoal(day)) l.push({ k }); s.fort = autoPlace(l, new Sim(frontState(s))).map((o, i) => ({ ...o, lv: 0, id: i, part: part && { k: part, lv: 1 } })); return daily(s); };
  ok(army('steel', 4, 'gun').r === 'lose', '盾牌擋不住機槍'); ok(army('steel', 4, 'mortar').r === 'win', '迫擊砲打不贏盾牌'); ok(army('steel', 4, 'gun', { big: 1 }, 'pierce').r === 'win', '破甲彈沒用'); ok(army('steel', 5, 'mortar').r === 'lose', '迫擊砲打得到飛行'); ok(army('steel', 5, 'mortar', { big: 1 }, 'air').r === 'win', '對空彈沒用'); ok(army('steel', 5, 'gun').r === 'win', '機槍守不住飛行');
  const s = newState('steel'); s.fort = [{ id: 5, k: 'gun', x: 1, y: 1, lv: 0, paid: 30 }]; const got = new Set(); for (let i = 0; i < 7; i++) got.add(lootPart(s).k); ok(got.size === 7, '前 7 個零件沒有都不同'); addPart(s, 'ice'); ok(mergePart(s, 'ice', 0).lv === 1 && s.parts.ice.join() === '0,1,0' && !mergePart(s, 'ice', 0), '合成不對');
  const d = s.fort[0]; ok(fitPart(s, d, 'ice', 1) && d.part.k === 'ice' && s.parts.ice[1] === 0, '裝不上'); ok(fitPart(s, d, 'twin', 0) && s.parts.ice[1] === 1, '換零件沒拿回舊的'); ok(!fitPart(s, d, 'ice', 2), '沒有的也能裝'); const g = new Sim(frontState(s)); g.remove(g.s.decos[0]); ok(s.parts.twin[0] === 1 && !s.fort.length, '拆塔沒退零件');
  for (const k in PARTS) { const f = new Sim(frontState(newState('steel'))), a = f.towerStats({ k: 'gun', part: { k, lv: 0 } }), b = f.towerStats({ k: 'gun' }); ok(JSON.stringify(a) !== JSON.stringify(b), k + ' 沒有效果'); for (const t in TOWERS) if (TOWERS[t].range) { const v = f.towerStats({ k: t, part: { k, lv: 2 } }); ok(v.dmg > 0 && v.every > 0 && v.range > 0, t + k + ' 數值壞了'); } }
  for (const role of ['steel', 'fuel']) for (let day = 1; day < 40; day++) { const s = newState(role); s.day = day; if (day === 1 || dow(day) === 7) { ok(!dropReady(s), '不該有空投'); continue; } const l = dropsOf(s); ok(new Set(l).size === 3, '空投重複'); for (const k of l) { const c = structuredClone(s); ok(takeDrop(c, k) && !takeDrop(c, k), '空投拿不到或能拿兩次'); ok(new Sim(c).boost() >= new Sim(s).boost(), k); ok(skirOf(c).x >= skirOf(s).x, k); } }
}
{ // 產量規則：同等級剛好、和路長無關、單人自給自足、隊友寄料能多開一座
  const near = (a, b, m) => ok(Math.abs(a - b) <= b * .06, `${m}：${a.toFixed(1)}，應該是 ${b}`), mk = role => { const s = newState(role), g = new Sim(s); s.day = 9; s.coins = 99999; g.ev = () => ({}); return [s, g]; };
  const join = (g, a, b, via) => { let m; if (via) { let p = []; for (const c of via) p = g.extend(a, p, ...c, 60).path; m = g.extend(a, p, b.x, b.y, 60); } else for (const c of g.cells(b)) { const r = g.extend(a, [], ...c, 60); if (r?.done && (!m || r.path.length < m.path.length)) m = r; } const l = m?.done && g.addLine(a, b, m.path, m.z); ok(l, `接不到 ${a.k}→${b.k} ${m?.done ? g.lineError(a, b) : '沒路'}`); return l; };
  const rate = (g, i, min = 5) => { for (let n = 0; n < 1200; n++) g.step(.1); const a = g.s.total[i] || 0; for (let n = 0; n < min * 600; n++) g.step(.1); return ((g.s.total[i] || 0) - a) / min; }, lift = (s, v) => { for (const b of s.b) if (b.lv !== undefined) b.lv = v; for (const l of s.lines) l.cars = v; };
  for (const lv of [0, 1, 2]) for (const far of [false, true]) { const [s, g] = mk('steel'), a = g.place('drill', 7, 9), m = g.place('smelt', far ? 5 : 9, far ? 0 : 7); join(g, a, m); const l = join(g, m, s.b[0], far && [[9, 0], [9, 2], [15, 2], [15, 10], [12, 10]]); lift(s, lv); near(rate(g, 'steel'), [20, 30, 40][lv], `小煉鋼 ${lv + 1} 級 路長 ${l?.path.length}`); }
  for (const lv of [0, 1, 2]) { const [s, g] = mk('steel'), hq = s.b[0], a = g.place('drill', 7, 9), b = g.place('drill', 11, 2), m = g.place('smelt2', 8, 5); join(g, a, m); join(g, b, m); join(g, m, hq); join(g, m, hq); lift(s, lv); near(rate(g, 'steel'), [40, 60, 80][lv], `大煉鋼 ${lv + 1} 級`); ok(g.lineError(m, hq).includes('2 條'), '大廠能接第 3 條'); }
  for (const role of ['steel', 'fuel']) for (const lv of [0, 1, 2]) {
    const [s, g] = mk(role), R = ROLES[role], hq = s.b[0], a = g.place('drill', 7, 9), m = g.place(R.pf, 9, 8), q = g.place('drill', 11, 13), qf = g.place(R.pf === 'smelt' ? 'refine' : 'smelt', 11, 10), x = g.place(R.xf, 14, 6);
    join(g, a, m); join(g, m, hq); join(g, q, qf); join(g, qf, hq); join(g, hq, x); join(g, hq, x); join(g, x, hq); ok(new Set(g.ins(x).map(l => g.itemOf(l))).size === 2, '兩條路沒有各運一種'); ok(g.lineError(hq, x), '能接第 3 條進料'); ok(g.lineError(m, x), '加工品能直接送工廠'); ok(g.lineError(a, hq), '採集站能接第 2 條');
    lift(s, lv); near(rate(g, R.X), [20, 30, 40][lv], `${role} 單人 ${R.X} ${lv + 1} 級`); if (role === 'steel' && !lv) { s.tech.prod = 6; s.perks = ['speed', 'fast', 'crop']; near(rate(g, R.X), 20 * 1.72 * 1.331, '加速後'); }
  }
  let qn = 0; const [, g] = mk('steel'); for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (g.raw(x, y) === 'oil') qn++; ok(qn === 1, '隊友原料不是 1 格');
  // 舊存檔：一座小煉鋼廠接兩條進、兩條出，照跑不變慢，但不能再加
  const o = newState('steel'); delete o.flow; o.day = 9; const B = (id, k, x, y, lv) => ({ id, k, x, y, lv, inb: {}, out: 0, p: 0, paid: 40 }), L = (id, from, to, a, path, z, load, dir) => ({ id, from, to, path, a, z, cars: 0, paid: 9, pos: .5, dir, load, wait: 0 });
  o.b.push(B(2, 'drill', 7, 9, 2), B(3, 'drill', 11, 9, 0), B(4, 'smelt', 9, 8, 2), B(5, 'arms', 14, 6, 1)); o.lines.push(L(10, 2, 4, [7, 9], [[8, 9], [9, 9]], [9, 8], 2, 1), L(11, 3, 4, [11, 9], [[10, 9], [10, 8]], [9, 8], 0, -1), L(12, 4, 1, [9, 8], [[9, 7], [10, 7]], [11, 7], 2, 1), L(13, 4, 5, [9, 8], [[8, 8], [8, 5], [14, 5]], [14, 6], 0, 1), L(14, 1, 5, [12, 6], [[13, 6]], [14, 6], 2, 1));
  migrate(o); const og = new Sim(o); ok(o.lines[0].cars === 2 && o.lines[4].item === 'fuel' && o.lines[4].cars === 1 && o.lines[0].run[0].n === 2 && !o.lines[1].run.length && o.lines[0].pos === undefined, '舊路沒轉好'); o.stock.fuel = 200; for (let i = 0; i < 1200; i++) og.step(.1); ok(o.total.steel > 20 && og.byId.get(5).inb.steel > 0, '舊路不會動'); ok(og.lineError(og.byId.get(4), o.b[0]), '舊工廠還能再加路'); const again = JSON.stringify(o); migrate(o); ok(JSON.stringify(o) === again, '重複轉換');
}
{ // 分區、建議位置、搬家
  const s = newState('steel'), g = new Sim(s); s.coins = 9999; ok(!g.place('drill', 11, 1) && !g.place('drill', 3, 1), '霧裡能蓋'); ok(!g.extend(s.b[0], [], 11, 3), '路能鋪進霧裡'); for (const [k, d] of [['smelt', 1], ['smelt2', 2], ['saw', 3], ['refine', 4], ['arms', 4]]) { s.day = d; const raw = { smelt: 'ore', smelt2: 'ore', saw: 'wood', refine: 'oil', arms: null }[k]; let n = 0; for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (raw && g.open(x, y) && g.raw(x, y) === raw) n++; ok(!raw || n, `第${d}天有${k}沒原料`); if (d > 1) { s.day = d - 1; ok(!g.unlocked(k), k + ' 太早解鎖'); if (raw && raw !== 'ore') { let e = 0; for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (g.open(x, y) && g.raw(x, y) === raw) e++; ok(!e, `第${d - 1}天就看得到${raw}`); } } s.day = d; ok(g.plots().some(p => p.k === k), k + ' 沒有建議位置'); }
  s.day = 5; const P = g.plots(); ok(P.length === 8, '建議位置只有 ' + P.length); for (const p of P) ok(g.place(p.k, p.x, p.y), `建議位置互相擋到 ${p.k}`);
  const t = newState('steel'), h = new Sim(t); t.day = 9; t.coins = 500; const J = (a, b) => { const r = h.best(a, b); return h.addLine(a, b, r.path, r.z); }, hq = t.b[0], a = h.place('drill', 7, 9), m = h.place('smelt', 9, 8), x = h.place('arms', 14, 8); J(a, m); J(m, hq); J(hq, x); J(hq, x); J(x, hq); h.upgrade(m); h.addCar(h.outs(m)[0]); const c = t.coins, all = c + t.b.concat(t.lines).reduce((n, o) => n + (o.paid || 0), 0);
  let r = h.move(m, 9, 4); ok(r?.lost === 0 && m.lv === 1 && m.x === 9 && h.outs(m)[0].cars === 1 && t.coins === c && t.lines.length === 5, '搬煉鋼廠'); r = h.move(x, 14, 2); ok(r?.lost === 0 && new Set(h.ins(x).map(l => h.itemOf(l))).size === 2, '搬兵工廠 ' + JSON.stringify(r)); ok(h.move(m, 14, 3) === null && m.x === 9 && t.lines.length === 5 && !h.hold, '搬到不能蓋的地方要不動'); r = h.move(a, 17, 4); ok(r && r.lost === 1 && !h.outs(a).length, '採集站換原料，路要拿掉'); ok(t.coins + t.b.concat(t.lines).reduce((n, o) => n + (o.paid || 0), 0) === all, '搬家金幣不對'); ok(h.move(x, 14, 3)?.lost === 0, '搬到和自己重疊的位置'); for (let i = 0; i < 600; i++) h.step(.1);
}
{ // 佔格與間距
  const s = newState('steel'), g = new Sim(s); s.day = 9; s.coins = 9999; s.stock.fuel = 99; const a = g.place('arms', 14, 1);
  ok(a && a.n === 2 && g.cells(a).length === 4, '兵工廠不是 2×2'); ok(!g.place('saw', 16, 1) && !g.place('saw', 13, 0), '太近也能蓋'); ok(g.place('saw', 14, 4), '隔一格應該能蓋'); ok(g.fit('depot', 15, 4) === null, '分站放到太近的地方'); ok(!g.place('depot', 18, 13), '超出地圖也能蓋');
  const old = newState('steel'); old.day = 9; old.b.push({ id: 90, k: 'arms', x: 9, y: 6, lv: 0, inb: {}, out: 0, p: 0, paid: 80 }, { id: 91, k: 'depot', x: 8, y: 5, lv: 0, inb: {}, out: 0, p: 0, paid: 80 }); const o = new Sim(old); ok(o.cells(o.byId.get(90)).length === 1 && o.cell.size === 6, '舊建築被改大'); o.offline(1);
}
console.log(bad ? `失敗 ${bad} 項` : '全部通過'); process.exit(bad ? 1 : 0);
