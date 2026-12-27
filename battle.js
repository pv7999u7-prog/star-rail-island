// 殭屍來襲：路線、殭屍、砲塔、支援（不含畫面）
import { W, H, TOWERS, raidOf, GATES, flip, key } from './sim.js?v=5';
export const ZOMBIES = {
  walk: { hp: 40, v: .55, hit: 1, coin: 2 }, run: { hp: 26, v: 1.1, hit: 1, coin: 2 },
  big: { hp: 170, v: .38, hit: 3, coin: 6 }, king: { hp: 900, v: .26, hit: 20, coin: 80 },
};
export const SUPPORT = {
  bomb: { name: '空襲', role: 'steel', item: 'ammo', n: 4, r: 1.4, dmg: 60, cd: 12, desc: '炸一片' },
  ice:  { name: '冷凍彈', role: 'fuel', item: 'fuel', n: 6, r: 1.8, stop: 4, cd: 12, desc: '凍住 4 秒' },
};
export const SNIPE = { dmg: 4, r: .75, cd: .25 };
const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]];
// 殭屍走這一格的速度倍率：建築會擋路變慢，路障最慢，但都不會被破壞
const drag = (sim, x, y) => { const d = sim.deco.get(key(x, y)); if (d) return d.k === 'wall' ? .18 : .5; return sim.cell.has(key(x, y)) ? .5 : 1; };
export function field(sim) { // 每一格到指揮部的最短時間與下一步
  const dist = new Map(), next = new Map(), hq = sim.s.b[0], open = [];
  for (const [x, y] of sim.cells(hq)) { dist.set(key(x, y), 0); open.push([0, x, y]); }
  while (open.length) {
    open.sort((a, b) => b[0] - a[0]); const [d, x, y] = open.pop(); if (d > dist.get(key(x, y))) continue;
    for (const [a, b] of DIR) { const nx = x + a, ny = y + b, k = key(nx, ny); if (nx < 0 || ny < 0 || nx >= W || ny >= H || '~#'.includes(sim.terrain(nx, ny))) continue;
      const nd = d + 1 / drag(sim, nx, ny); if (nd < (dist.get(k) ?? 1e9) - 1e-9) { dist.set(k, nd); next.set(k, [x, y]); open.push([nd, nx, ny]); } }
  }
  return { dist, next };
}
export function routes(sim) { const f = field(sim); return GATES.map(p => { const r = [p]; let n; while ((n = f.next.get(key(...r[r.length - 1]))) && r.length < 60) r.push(n); return r; }); }

export class Battle {
  constructor(sim, week, on = () => {}) {
    this.sim = sim; this.on = on; this.raid = raidOf(week); this.week = week; this.hp = this.hpMax = this.raid.hp; this.t = 0; this.wave = -1; this.queue = []; this.z = []; this.wait = 2; this.over = ''; this.id = 1; this.kills = 0;
    this.f = field(sim); this.gates = GATES; this.ease = 1 - .12 * Math.min(3, sim.s.raidTry || 0); this.cd = { bomb: 0, ice: 0 }; this.tw = new Map();
  }
  stats(d) { const t = TOWERS[d.k], s = this.sim; return { range: t.range * (s.has('far') ? 1.15 : 1), dmg: t.dmg * (1 + .6 * (d.lv || 0)) * (s.has('power') ? 1.2 : 1), every: t.every, splash: t.splash }; }
  nextWave() {
    this.wave++; const w = this.raid.waves[this.wave]; let i = 0; this.queue = [];
    for (const [k, n] of w) for (let j = 0; j < n; j++) this.queue.push({ k, at: this.t + (k === 'king' ? 6 : j * (k === 'run' ? .7 : k === 'big' ? 3 : 1.1)), g: k === 'king' ? this.gates[0] : this.gates[i++ % this.gates.length] });
    this.queue.sort((a, b) => a.at - b.at); this.on('wave', { n: this.wave + 1, of: this.raid.waves.length });
  }
  spawn(q) { const d = ZOMBIES[q.k], hp = d.hp * this.ease * (this.raid.x || 1); this.z.push({ id: this.id++, k: q.k, x: q.g[0], y: q.g[1], c: q.g, n: this.f.next.get(key(...q.g)), hp, max: hp, ice: 0, off: ((this.id * 37) % 10 / 10 - .5) * .5, d: 99 }); }
  hurt(z, n) { if (z.dead) return; z.hp -= n; z.flash = .12; if (z.hp <= 0) { z.dead = true; this.kills++; this.on('kill', z); } }
  near(x, y, r) { return this.z.filter(z => !z.dead && Math.hypot(z.x - x, z.y - y) <= r); }
  snipe(x, y) { const z = this.near(x, y, SNIPE.r).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]; if (!z || this.t - (this.last ?? -9) < SNIPE.cd) return false; this.last = this.t; this.hurt(z, SNIPE.dmg); return z; }
  support(k, x, y) { // 資源由出手的那一方自己扣
    if (this.cd[k] > 0) return false; const d = SUPPORT[k]; this.cd[k] = d.cd;
    for (const z of this.near(x, y, d.r)) { if (d.dmg) this.hurt(z, d.dmg); if (d.stop) z.ice = z.k === 'king' ? 1.5 : d.stop; }
    this.on('support', { k, x, y }); return true;
  }
  get left() { return this.z.length + this.queue.length; }
  get of() { return this.raid.waves.length; }
  refield() { this.f = field(this.sim); for (const z of this.z) z.n = this.f.next.get(key(...z.c)); }
  snap(shots) { return { w: this.wave, h: this.hp, q: this.left, c: [Math.max(0, this.cd.bomb), Math.max(0, this.cd.ice)].map(v => +v.toFixed(1)), s: shots, z: this.z.map(z => [z.id, KIND.indexOf(z.k), +z.x.toFixed(2), +z.y.toFixed(2), Math.ceil(z.hp / z.max * 100), z.ice > 0 ? 1 : 0]) }; }
  step(dt) {
    if (this.over) return; this.t += dt; for (const k in this.cd) this.cd[k] -= dt;
    if (!this.queue.length && !this.z.length) { if (this.wave + 1 >= this.raid.waves.length) return this.end('win'); this.wait -= dt; if (this.wait <= 0) { this.wait = 3; this.nextWave(); } }
    while (this.queue.length && this.queue[0].at <= this.t) this.spawn(this.queue.shift());
    for (const z of this.z) {
      if (z.flash > 0) z.flash -= dt; if (z.ice > 0) { z.ice -= dt; continue; } if (!z.n || z.dead) continue;
      const v = ZOMBIES[z.k].v * drag(this.sim, Math.round(z.x), Math.round(z.y)) * dt, dx = z.n[0] - z.x, dy = z.n[1] - z.y, d = Math.hypot(dx, dy);
      if (d <= v) { z.x = z.n[0]; z.y = z.n[1]; z.c = z.n; z.n = this.f.next.get(key(...z.c)); } else { z.x += dx / d * v; z.y += dy / d * v; z.fx = dx / d; z.fy = dy / d; }
      z.d = (this.f.dist.get(key(...z.c)) ?? 0) + (z.n ? 0 : -1) - (1 - Math.min(1, d));
      const t = z.n && this.sim.cell.get(key(...z.n)); if (t && t.k === 'hq' && Math.hypot(z.n[0] - z.x, z.n[1] - z.y) < .75) { z.dead = true; this.hp = Math.max(0, this.hp - ZOMBIES[z.k].hit); this.on('hit', z); if (!this.hp) return this.end('lose'); }
    }
    for (const d of this.sim.s.decos) {
      if (!TOWERS[d.k]?.range) continue; const st = this.stats(d), c = (this.tw.get(d.id) || 0) - dt; this.tw.set(d.id, c); if (c > 0) continue;
      const a = this.near(d.x, d.y, st.range); if (!a.length) continue; this.tw.set(d.id, st.every);
      const t = a.reduce((m, z) => z.d < m.d ? z : m); if (d.k === 'fire') a.forEach(z => this.hurt(z, st.dmg)); else if (st.splash) this.near(t.x, t.y, st.splash).forEach(z => this.hurt(z, st.dmg)); else this.hurt(t, st.dmg);
      this.on('shot', { d, x: t.x, y: t.y });
    }
    this.z = this.z.filter(z => !z.dead);
  }
  end(r) { this.over = r; this.on('end', r); }
}
const KIND = Object.keys(ZOMBIES);
// 隊友那一台：不自己計算，照房主送來的畫面顯示
export class Remote {
  constructor(week, mirror, send) { this.raid = raidOf(week); this.week = week; this.hp = this.hpMax = this.raid.hp; this.of = this.raid.waves.length; this.wave = -1; this.left = 0; this.z = []; this.cd = { bomb: 0, ice: 0 }; this.mirror = mirror; this.send = send; this.kills = 0; this.over = ''; this.remote = true; }
  y(v) { return this.mirror ? H - 1 - v : v; }
  apply(p) {
    if (!p || !Array.isArray(p.z)) return; this.wave = p.w; this.hp = p.h; this.left = p.q; this.cd = { bomb: p.c[0], ice: p.c[1] }; const old = new Map(this.z.map(z => [z.id, z]));
    this.z = p.z.map(([id, k, x, y, hp, ice]) => { y = this.y(y); const o = old.get(id) || { id, k: KIND[k], x, y, max: 100, off: ((id + 1) * 37 % 10 / 10 - .5) * .5 }; if (o.hp > hp) o.flash = .12; const dx = x - o.x, dy = y - o.y; if (Math.hypot(dx, dy) > .02) { const d = Math.hypot(dx, dy); o.fx = dx / d; o.fy = dy / d; } o.tx = x; o.ty = y; o.hp = hp; o.ice = ice; return o; });
  }
  hurt(z) { this.send('tap', z.id); z.flash = .12; }
  support(k, x, y) { if (this.cd[k] > 0) return false; this.cd[k] = SUPPORT[k].cd; this.send('aid', { k, x, y: this.y(y) }); return true; }
  step(dt) { const q = Math.min(1, dt * 9); for (const z of this.z) { z.x += (z.tx - z.x) * q; z.y += (z.ty - z.y) * q; if (z.flash > 0) z.flash -= dt; } for (const k in this.cd) this.cd[k] -= dt; }
  refield() {}
}
