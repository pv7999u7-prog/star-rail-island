// 電腦試玩：兩種基地一起過 4 週，檢查訂單做得到、戰力目標蓋得到、決戰難度合理
import { Sim, newState, frontState, KINDS, TOWERS, ROLES, WEEK, dow, weekOf, powerGoal, sendGoal, powerOf, flip } from '../sim.js?v=5';
import { Battle } from '../battle.js?v=5';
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
    if (d === 4) { this.x = this.put(R.xf, 9, 6); this.link(this.m, this.x); this.link(hq, this.x); this.link(this.x, hq); }
    if (d === 5) { const e = this.put('drill', 11, 1), m2 = this.put(R.pf, 13, 3); this.link(e, m2); this.link(m2, hq); }
    if (d > 4 && this.s.coins > 700) for (const b of s.b.slice(1)) if (s.coins > 500) g.upgrade(b); if (d > 4) for (const l of s.lines) if (s.coins > 500) g.addCar(l);
    if (s.phase === 'main') this.run('主'); g.startPhase('chal', this.tier); this.run('挑');
  }
  build() { // 補到今天的戰力目標
    const s = this.s, goal = powerGoal(s.day), t0 = s.t; let n = 0; const Y = this.R.side ? y => 9 - y : y => y;
    const spots = [[9, 3], [10, 2], [8, 1], [10, 4], [6, 2], [5, 0], [11, 3], [7, 1], [11, 1], [12, 3], [9, 1], [5, 1], [13, 2], [10, 0], [6, 3], [4, 0], [11, 2], [12, 2], [10, 1], [8, 0], [3, 1], [12, 1], [2, 2]];
    while (powerOf(s.fort) < goal && n++ < 60) {
      const big = s.day >= 4 && !this.f.short(this.R.big), k = big ? this.R.big : this.R.small, at = spots.find(([x, y]) => this.f.canPlace(k, x, Y(y)));
      const u = s.fort.find(d => TOWERS[d.k].range && d.lv < 2 && s.coins > this.f.upgradeCost(d) + 60); if (weekOf(s.day) > 1 && u) { this.f.upgrade(u); continue; }
      if (at && !this.f.short(k)) this.f.place(k, at[0], Y(at[1])); else if (!at) { if (u) this.f.upgrade(u); else this.g.step(.1); } else for (let i = 0; i < 300; i++) this.g.step(.1); this.f.index();
    }
    ok(powerOf(s.fort) >= goal, `${s.role} T${this.tier} 第${s.day}天戰力 ${powerOf(s.fort)}/${goal} 金幣${s.coins} ${JSON.stringify(s.stock)}`); this.log.push(`戰${powerOf(s.fort)}/${goal}(等${((s.t - t0) / 60).toFixed(1)})`);
  }
}
const fight = (s, mate, week, help) => { const f = new Sim(frontState(structuredClone(s), mate.map(d => ({ ...d, mate: true })))), b = new Battle(f, week); let n = 0, w = 0; while (!b.over && n++ < 12000) { b.step(.05); if (help && (w -= .05) < 0) { w = .3; const z = b.z.slice().sort((a, c) => a.d - c.d)[0]; if (z) { b.hurt(z, 4); b.support('bomb', z.x, z.y); b.support('ice', z.x, z.y); } } } return { r: b.over, hp: b.hp, m: +(b.t / 60).toFixed(1) }; };
for (const tier of [0, 2]) {
  const A = new Player('steel', tier), B = new Player('fuel', tier);
  for (let d = 1; d <= 28; d++) {
    for (const p of [A, B]) { if (d >= 4 && dow(d) < 7) { const Q = p.R.Q; let n = 0; while ((p.s.stock[Q] || 0) < 60 && n++ < 8) if (!p.g.buy()) for (let i = 0; i < 300; i++) p.g.step(.1); } p.day(); if (p.s.phase !== 'raid') p.build(); }
    for (const [p, q] of [[A, B], [B, A]]) { const n = sendGoal(d); if (n) { let w = 0; while ((p.s.stock[p.R.P] || 0) < n && w++ < 40) for (let i = 0; i < 100; i++) p.g.step(.1); const g = p.g.send(p.R.P, n); ok(g && g.n === n, `${p.s.role} 第${d}天寄不出 ${n}`); ok(q.g.receive(g), '收件失敗'); ok(!q.g.receive(g), '重複收件沒擋'); } }
    if (dow(d) === 7) {
      const w = weekOf(d), full = fight(A.s, B.s.fort, w, false), help = fight(A.s, B.s.fort, w, true), halfF = s => ({ ...s, fort: s.fort.filter((_, i) => i % 2) }), hf = fight(halfF(A.s), halfF(B.s).fort, w, false), none = fight({ ...A.s, fort: [] }, [], w, true), solo = fight(A.s, flip(A.s.fort), w, false), soloB = fight(B.s, flip(B.s.fort), w, false);
      console.log(`T${tier + 1} 第${w}週 戰力${powerOf(A.s.fort)}+${powerOf(B.s.fort)} 不動手:`, full, '一起點:', help, '一半戰力:', hf, '只用點的:', none, '單人鋼:', solo, '單人燃:', soloB);
      ok(help.r === 'win', `第${w}週達標還輸`); ok(solo.r === 'win' && soloB.r === 'win', `第${w}週達標單人輸`); ok(none.r === 'lose', `第${w}週不蓋也贏`); ok(hf.r === 'lose', `第${w}週一半戰力也贏`); for (const p of [A, B]) p.s.phase = 'free';
    }
    for (const p of [A, B]) { p.g.offline(1); p.g.nextDay(); ok(p.s.day === d + 1, '沒換天'); }
    if (d === 7) for (const p of [A, B]) console.log(p.s.role, p.log.join(' '), '金幣', p.s.coins, JSON.stringify(p.s.stock));
  }
}
console.log(bad ? `失敗 ${bad} 項` : '全部通過'); process.exit(bad ? 1 : 0);
