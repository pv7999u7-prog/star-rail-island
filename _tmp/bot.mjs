// 電腦試玩：驗證 10 張訂單、三種難度都過得了，也量每張訂單要幾分鐘
import { Sim, newState, DAYS, KINDS } from '../sim.js?v=4';
import { Battle } from '../battle.js';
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
  // 防守：先確認「什麼都不蓋會輸」，再蓋得起多少就蓋多少、完全不點殭屍也要能贏；另記錄只蓋一半的結果
  const SPOTS = []; for (let y = 0; y < 10; y++) for (let x = 0; x < 14; x++) SPOTS.push([x, y]); SPOTS.sort((a, b) => Math.abs(Math.hypot(a[0] - 9.5, a[1] - 5.5) - 1) - Math.abs(Math.hypot(b[0] - 9.5, b[1] - 5.5) - 1));
  const fight = (n, help) => { const q = new Sim(structuredClone(s)); let c = 0; for (const [x, y] of SPOTS) { if (c >= n) break; const k = ['gun', 'fire', 'mortar'].slice(c % 3).concat(['gun', 'fire', 'mortar']).find(k => q.unlocked(k) && !q.short(k)); if (k && q.canPlace(k, x, y)) { q.place(k, x, y); c++; } }
    const b = new Battle(q); let m = 0, w = 0; while (!b.over && m++ < 9000) { q.step(.05); b.step(.05); if (help && (w -= .05) < 0) { w = .5; const z = b.z.slice().sort((a, e) => a.d - e.d)[0]; if (z) { b.snipe(z.x, z.y); if (b.z.length > 4 || z.k === 'king') b.support('bomb', z.x, z.y) || b.support('ice', z.x, z.y); } } }
    return { win: b.over === 'win', c, hp: b.hp, m: (b.t / 60).toFixed(1) }; };
  const raid = () => { ok(s.phase === 'raid', '沒進防守 ' + s.phase); const min = h => { for (let n = 0; n <= 18; n++) { const r = fight(n, h); if (r.win) return r; if (r.c < n) return null; } return null; };
    const a = min(false), h = min(true); ok(a && a.c >= 1, `T${tier} 第${s.day}天：只靠砲塔守不住`); ok(s.day === 2 || (h && h.c >= 1), `T${tier} 第${s.day}天：不蓋砲塔也守得住`);
    out.push(`\n   第${s.day}天防守：只靠砲塔要${a?.c}座(${a?.m}分,剩${a?.hp})、有幫忙點要${h?.c}座 倉庫${JSON.stringify(s.stock)}\n  `); s.phase = 'free'; };
  const chal = () => g.startPhase('chal', tier);
  const f1 = put('drill', 7, 9); const l0 = link(f1, st); run('主'); chal();
  g.remove(l0); const smelt = put('smelt', 9, 9); link(f1, smelt); const lm = link(smelt, st); run('挑');
  g.nextDay(); const f2 = put('drill', 3, 8), pot = put('refine', 5, 8); link(f2, pot); const lp = link(pot, st); run('主'); chal(); out.push('軌' + g.railCount()); run('挑'); raid();
  g.nextDay(); g.remove(lp); g.remove(lm); const bk = put('arms', 9, 7); link(smelt, bk); link(pot, bk); link(bk, st); run('主'); chal();
  if (tier > 0) { const f3 = put('drill', 2, 9); link(f3, pot); } if (tier > 1) { up(f1); up(pot); up(bk); for (const l of [...s.lines]) car(l); } run('挑');
  g.nextDay(); const f4 = put('drill', 3, 1), wd = put('saw', 5, 1); link(f4, wd); const lw = link(wd, st); if (tier) car(lw); run('主'); chal(); link(pot, st); run('挑'); raid();
  g.nextDay(); link(smelt, st); if (tier) { const f5 = put('drill', 12, 1), m2 = put('smelt', 13, 3); link(f5, m2); link(m2, st); up(smelt); } run('主'); chal();
  if (tier) { const f6 = put('drill', 2, 2); link(f6, wd); up(f1); up(wd); up(bk); up(pot); for (const l of [...s.lines]) if (!l.cars) car(l); } run('挑'); raid();
  console.log('難度' + (tier + 1), out.join('  '), '| 最低金幣', minCoin, '剩', s.coins, '軌', g.railCount());
  const r = g.offline(5); console.log('   兩晚收成', JSON.stringify(r));
  const all = s.coins + s.b.reduce((n, b) => n + (b.paid || 0), 0) + s.decos.reduce((n, d) => n + d.paid, 0) + s.lines.reduce((n, l) => n + l.paid, 0);
  while (s.b.length > 1) g.remove(s.b[1]); while (s.decos.length) g.remove(s.decos[0]); ok(s.coins === all, '退費不對'); ok(!s.lines.length, '補給路沒清掉');
}
console.log(bad ? `失敗 ${bad} 項` : '全部通過'); process.exit(bad ? 1 : 0);
