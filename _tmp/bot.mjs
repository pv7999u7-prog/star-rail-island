// 電腦試玩：驗證 10 張訂單、三種難度都過得了，也量每張訂單要幾分鐘
import { Sim, newState, DAYS, KINDS } from '../sim.js';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('✗', m); } };
for (let tier = 0; tier < 3; tier++) {
  const s = newState(), g = new Sim(s), out = [];
  const st = s.b[0]; let minCoin = 1e9;
  const put = (k, x, y) => { let w = 0; while (s.coins < KINDS[k].cost && w++ < 9000) g.step(.1); const b = g.place(k, x, y); ok(b, `T${tier} 第${s.day}天 放不下 ${k} ${x},${y} 錢${s.coins}`); minCoin = Math.min(minCoin, s.coins); return b; };
  const link = (a, b) => { const c = g.cells(b)[0]; let best = null; for (const q of g.cells(b)) { const r = g.extend(a, [], q[0], q[1], 40); if (r?.done && (!best || r.path.length < best.path.length)) best = r; }
    ok(best, `接不到 ${a.k}→${b.k}`); if (!best) return; let w = 0; while (s.coins < best.path.length * 2 && w++ < 9000) g.step(.1); const l = g.addLine(a, b, best.path, best.z); ok(l, '鋪軌失敗 ' + a.k + b.k + ' 錢' + s.coins); return l; };
  const car = l => { let w = 0; while (s.coins < g.carCost(l) && w++ < 9000) g.step(.1); g.addCar(l); };
  const up = b => { let w = 0; while (s.coins < g.upgradeCost(b) && w++ < 9000) g.step(.1); g.upgrade(b); };
  const run = n => { const t0 = s.t, ph = s.phase, d = s.day; while (s.phase === ph && s.t - t0 < 1500) g.step(.1); const m = (s.t - t0) / 60; ok(s.phase !== ph, `T${tier} 第${d}天 ${n} 過不了 ${JSON.stringify(g.progress())} 軌${g.railCount()}`); out.push(`${d}${n}:${m.toFixed(1)}分`); };
  const chal = () => g.startPhase('chal', tier);
  const f1 = put('farm', 7, 9); const l0 = link(f1, st); run('主'); chal();
  g.remove(l0); const mill = put('mill', 9, 9); link(f1, mill); const lm = link(mill, st); run('挑');
  g.nextDay(); const f2 = put('farm', 3, 8), pot = put('jampot', 5, 8); link(f2, pot); const lp = link(pot, st); run('主'); chal(); out.push('軌' + g.railCount()); run('挑');
  g.nextDay(); g.remove(lp); g.remove(lm); const bk = put('bakery', 9, 7); link(mill, bk); link(pot, bk); link(bk, st); run('主'); chal();
  if (tier > 0) { const f3 = put('farm', 2, 9); link(f3, pot); } if (tier > 1) { up(f1); up(pot); up(bk); for (const l of [...s.lines]) car(l); } run('挑');
  g.nextDay(); const f4 = put('farm', 3, 1), wd = put('wood', 5, 1); link(f4, wd); const lw = link(wd, st); if (tier) car(lw); run('主'); chal(); link(pot, st); run('挑');
  g.nextDay(); link(mill, st); if (tier) { const f5 = put('farm', 12, 1), m2 = put('mill', 13, 3); link(f5, m2); link(m2, st); up(mill); } run('主'); chal();
  if (tier) { const f6 = put('farm', 2, 2); link(f6, wd); up(f1); up(wd); up(bk); up(pot); for (const l of [...s.lines]) if (!l.cars) car(l); } run('挑');
  console.log('難度' + (tier + 1), out.join('  '), '| 最低金幣', minCoin, '剩', s.coins, '軌', g.railCount());
  const r = g.offline(5); console.log('   兩晚收成', JSON.stringify(r));
  const all = s.coins + s.b.reduce((n, b) => n + (b.paid || 0), 0) + s.lines.reduce((n, l) => n + l.paid, 0);
  while (s.b.length > 1) g.remove(s.b[1]); ok(s.coins === all, '退費不對'); ok(!s.lines.length, '鐵路沒清掉');
}
console.log(bad ? `失敗 ${bad} 項` : '全部通過'); process.exit(bad ? 1 : 0);
