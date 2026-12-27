// 電腦試玩：兩種基地一起過 4 週，檢查訂單做得到、戰力目標蓋得到、決戰難度合理
import { Sim, newState, frontState, KINDS, TOWERS, ROLES, WEEK, dow, weekOf, powerGoal, sendGoal, labGoal, powerOf, autoPlace, frontMap, TECHS } from '../sim.js?v=11';
import { Battle } from '../battle.js?v=11';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('✗', m); } };
class Player {
  constructor(role, tier) { this.s = newState(role); this.g = new Sim(this.s); this.R = ROLES[role]; this.tier = tier; this.log = []; this.fronts(); }
  fronts() { this.f = new Sim(frontState(this.s)); }
  wait(cond, max = 9000) { let n = 0; while (!cond() && n++ < max) { this.g.step(.1); if (this.s.day > 3 && (this.s.stock[this.R.Q] || 0) < 5) this.g.buy(); } return cond(); }
  put(k, x, y) { this.wait(() => this.s.coins >= KINDS[k].cost); const b = this.g.place(k, x, y); ok(b, `${this.s.role} 第${this.s.day}天放不下 ${k} ${x},${y}`); return b; }
  link(a, b) { const g = this.g; let best = null; for (const c of g.cells(b)) { const r = g.extend(a, [], ...c, 40); if (r?.done && (!best || r.path.length < best.path.length)) best = r; } ok(best, `接不到 ${a.k}→${b.k}`); if (!best) return; this.wait(() => this.s.coins >= best.path.length * 2); const l = g.addLine(a, b, best.path, best.z); ok(l, `鋪路失敗 ${a.k}→${b.k}`); return l; }
  run(n) { const s = this.s, t = s.t, p = s.phase; ok(this.wait(() => s.phase !== p, 15000), `${s.role} T${this.tier} 第${s.day}天 ${n} 過不了 ${JSON.stringify(this.g.progress())}`); this.log.push(`${s.day}${n}${((s.t - t) / 60).toFixed(1)}`); }
  day() {
    const { s, g, R } = this, hq = s.b[0], d = s.day; if (s.phase === 'raid') return;
    if (d === 1) { this.a = this.put('drill', 7, 9); this.l0 = this.link(this.a, hq); this.run('主'); g.remove(this.l0); this.m = this.put(R.pf, 9, 8); this.link(this.a, this.m); this.link(this.m, hq); }
    if (d === 3) { this.w = this.put('drill', 3, 1); this.sw = this.put('saw', 5, 2); this.link(this.w, this.sw); this.link(this.sw, hq); }
    if (d === 4) { this.x = this.put(R.xf, 14, 6); this.link(this.m, this.x); this.link(hq, this.x); this.link(this.x, hq); }
    if (d === 5) { const e = this.put('drill', 11, 1), m2 = this.put(R.pf, 13, 3); this.link(e, m2); this.link(m2, hq); }
    if (d > 4 && this.s.coins > 700) for (const b of s.b.slice(1)) if (s.coins > 500) g.upgrade(b); if (d > 4) for (const l of s.lines) if (s.coins > 500) g.addCar(l);
    if (s.phase === 'main') this.run('主'); g.startPhase('chal', this.tier); this.run('挑');
  }
  build() { // 補到今天的戰力目標；研發沒在忙就研發
    const s = this.s, goal = powerGoal(s.day), t0 = s.t; let n = 0; if (s.day >= 2 && !s.b.some(b => b.k === 'lab')) this.put('lab', 8, 4); if (s.day >= 3) this.labs(); this.fronts();
    while (powerOf(s.fort, s.tech) < goal && n++ < 200) {
      if (s.day >= 2) this.labs(); const R = this.R, k = [R.top, R.big, R.small].find(k => this.f.unlocked(k) && (this.f.stored(k) || !this.f.short(k)));
      if (k && s.fort.length < 26) { const at = autoPlace([{ k }], this.f)[0]; if (at) { this.f.place(k, at.x, at.y); continue; } }
      const u = s.fort.find(d => TOWERS[d.k].range && d.lv < 2 && s.coins > this.f.upgradeCost(d) + 60); if (u && s.fort.length > 8) { this.f.upgrade(u); continue; }
      for (let i = 0; i < 150; i++) this.g.step(.1);
    }
    ok(powerOf(s.fort, s.tech) >= goal, `${s.role} T${this.tier} 第${s.day}天戰力 ${powerOf(s.fort, s.tech)}/${goal} 金幣${s.coins} ${JSON.stringify(s.stock)}`); if (labGoal(s.day)) ok(s.labbed > 0, `${s.role} 第${s.day}天沒研發`); this.log.push(`戰${powerOf(s.fort, s.tech)}/${goal}(${s.fort.length}塔,等${((s.t - t0) / 60).toFixed(1)})`);
  }
  labs() { for (const id of ['big', 'dmg', 'top', 'spd', 'prod', 'rng', 'dmg', 'hq']) if ((id !== 'dmg' || (this.s.tech.dmg || 0) < weekOf(this.s.day) + 1) && !this.g.techError(id)) return this.g.research(id); }
}
const fight = (s, mate, tech, week, help) => { const f = new Sim(frontState(structuredClone(s), week)); f.s.mate = autoPlace(mate, f).map((d, i) => ({ ...d, id: 'm' + i, mate: true })); f.s.mateTech = tech; f.index(); const b = new Battle(f, week); let n = 0, w = 0; while (!b.over && n++ < 20000) { b.step(.05); if (help && (w -= .05) < 0) { w = .3; const z = b.z.slice().sort((a, c) => c.p - a.p)[0]; if (z) { b.tap(z); b.support('bomb', z.x, z.y); b.support('ice', z.x, z.y); } } } return { r: b.over, hp: b.hp, m: +(b.t / 60).toFixed(1), w: b.wave + 1 }; };
for (const tier of [0, 2]) {
  const A = new Player('steel', tier), B = new Player('fuel', tier);
  for (let d = 1; d <= 28; d++) {
    for (const p of [A, B]) { if (d >= 4 && dow(d) < 7) { const Q = p.R.Q; let n = 0; while ((p.s.stock[Q] || 0) < 60 && n++ < 8) if (!p.g.buy()) for (let i = 0; i < 300; i++) p.g.step(.1); } p.day(); if (p.s.phase !== 'raid') p.build(); }
    for (const [p, q] of [[A, B], [B, A]]) { const n = sendGoal(d); if (n) { let w = 0; while ((p.s.stock[p.R.P] || 0) < n && w++ < 40) for (let i = 0; i < 100; i++) p.g.step(.1); const g = p.g.send(p.R.P, n); ok(g && g.n === n, `${p.s.role} 第${d}天寄不出 ${n}`); ok(q.g.receive(g), '收件失敗'); ok(!q.g.receive(g), '重複收件沒擋'); } }
    if (dow(d) === 7) {
      const w = weekOf(d), a = A.s, c = B.s, hv = l => l.slice(0, Math.max(1, Math.round(l.length * .35))), full = fight(a, c.fort, c.tech, w, false), help = fight(a, c.fort, c.tech, w, true), hf = fight({ ...a, fort: hv(a.fort) }, hv(c.fort), c.tech, w, false), none = fight({ ...a, fort: [] }, [], {}, w, true), solo = fight(a, a.fort, a.tech, w, false), soloB = fight(c, c.fort, c.tech, w, false);
      console.log(`T${tier + 1} 第${w}週 路長${frontMap(w).path.length} 戰力${powerOf(a.fort, a.tech)}+${powerOf(c.fort, c.tech)} ${a.fort.length}+${c.fort.length}塔 不動手:`, full, '一起點:', help, '約三分之一塔:', hf, '只用點的:', none, '單人鋼:', solo, '單人燃:', soloB);
      ok(help.r === 'win', `第${w}週達標還輸`); ok(solo.r === 'win' && soloB.r === 'win', `第${w}週達標單人輸`); ok(none.r === 'lose', `第${w}週不蓋也贏`); ok(hf.r === 'lose', `第${w}週三分之一的塔也贏`); for (const p of [A, B]) p.s.phase = 'free';
    }
    for (const p of [A, B]) { p.g.offline(1); p.g.nextDay(); ok(p.s.day === d + 1, '沒換天'); }
    if (d === 7 || d === 28) for (const p of [A, B]) console.log(p.s.role, p.log.join(' '), '金幣', p.s.coins, JSON.stringify(p.s.stock), JSON.stringify(p.s.tech));
  }
}
// 四塊新土地：各蓋一條生產線，確認貨會回到倉庫、離線也會算
import { LANDS } from '../sim.js?v=11';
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
{ // 佔格與間距
  const s = newState('steel'), g = new Sim(s); s.day = 9; s.coins = 9999; s.stock.fuel = 99; const a = g.place('arms', 14, 1);
  ok(a && a.n === 2 && g.cells(a).length === 4, '兵工廠不是 2×2'); ok(!g.place('saw', 16, 1) && !g.place('saw', 13, 0), '太近也能蓋'); ok(g.place('saw', 14, 4), '隔一格應該能蓋'); ok(g.fit('depot', 15, 4) === null, '分站放到太近的地方'); ok(!g.place('depot', 18, 13), '超出地圖也能蓋');
  const old = newState('steel'); old.day = 9; old.b.push({ id: 90, k: 'arms', x: 9, y: 6, lv: 0, inb: {}, out: 0, p: 0, paid: 80 }, { id: 91, k: 'depot', x: 8, y: 5, lv: 0, inb: {}, out: 0, p: 0, paid: 80 }); const o = new Sim(old); ok(o.cells(o.byId.get(90)).length === 1 && o.cell.size === 6, '舊建築被改大'); o.offline(1);
}
console.log(bad ? `失敗 ${bad} 項` : '全部通過'); process.exit(bad ? 1 : 0);
