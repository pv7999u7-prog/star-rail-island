// 塔防決戰：殭屍沿著蜿蜒的路走向主堡（不含畫面）
import { TOWERS, raidOf, powerOf, key } from './sim.js?v=15';
export const ZOMBIES = {
  walk: { hp: 40, v: .8, hit: 1, coin: 2 }, run: { hp: 28, v: 1.45, hit: 1, coin: 2 }, big: { hp: 190, v: .55, hit: 3, coin: 6 },
  king: { hp: 1500, v: .42, hit: 999, coin: 80, boss: '殭屍王', tip: '血非常厚' },
  racer: { hp: 900, v: .8, hit: 999, coin: 80, boss: '飛毛腿', tip: '走得很快，用拒馬和冷凍彈擋住牠' },
  doctor: { hp: 1150, v: .45, hit: 999, coin: 80, boss: '瘋狂博士', tip: '會幫旁邊的殭屍補血，先打牠' },
  mini: { hp: 15, v: 1.1, hit: 1, coin: 1 }, shield: { hp: 60, v: .7, hit: 2, coin: 3 }, fly: { hp: 32, v: 1.05, hit: 1, coin: 3 }, split: { hp: 60, v: .75, hit: 2, coin: 3 },
};
export const SUPPORT = {
  bomb: { name: '空襲', role: 'steel', item: 'ammo', n: 4, r: 1.4, dmg: 60, cd: 12, desc: '炸一片' },
  horn: { name: '衝鋒號', item: 'ration', n: 8, r: 0, cd: 25, desc: '8 秒內所有塔射速加倍' },
  ice:  { name: '冷凍彈', role: 'fuel', item: 'fuel', n: 6, r: 1.8, stop: 4, cd: 12, desc: '凍住 4 秒' },
};
const KIND = Object.keys(ZOMBIES);
export class Battle {
  constructor(sim, week, on = () => {}, raid = raidOf(week)) { // raid 可以換成每日突襲（skirOf）
    this.sim = sim; this.on = on; this.raid = raid; this.born = []; this.week = week; this.path = sim.s.path; const s = sim.s;
    this.hp = this.hpMax = this.raid.hp + 3 * ((s.tech.hq || 0) + (s.mateTech.hq || 0)); this.t = 0; this.wave = -1; this.queue = []; this.z = []; this.wait = 2; this.over = ''; this.id = 1; this.kills = 0; this.speed = 1;
    this.ease = 1 - .12 * Math.min(3, (raid.daily ? raid.tries : s.raidTry) || 0); this.cd = { bomb: 0, ice: 0, horn: 0 }; this.boost = 0; this.tw = new Map();
  }
  get left() { return this.z.length + this.queue.length; }
  get of() { return this.raid.waves.length; }
  nextWave() {
    this.wave++; this.queue = []; let at = 0;
    for (const [k, n] of this.raid.waves[this.wave]) for (let j = 0; j < n; j++) { this.queue.push({ k, at: this.t + (ZOMBIES[k].boss ? 5 : at) }); at += k === 'mini' ? .4 : k === 'run' || k === 'fly' ? .55 : k === 'big' ? 2.2 : .9; }
    this.queue.sort((a, b) => a.at - b.at); this.on('wave', { n: this.wave + 1, of: this.of });
  }
  spawn(q) { const hp = ZOMBIES[q.k].hp * this.ease * (this.raid.x || 1), id = this.id++, z = { id, k: q.k, p: 0, hp, max: hp, ice: 0, slow: 0, off: ((id * 37) % 10 / 10 - .5) * .4 }; this.z.push(z); this.move(z); }
  move(z) { const P = this.path, i = Math.min(P.length - 1, Math.floor(z.p)), a = P[i], b = P[i + 1] || [this.hx(0), this.hx(1)], f = z.p - i, d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; z.x = a[0] + (b[0] - a[0]) * f; z.y = a[1] + (b[1] - a[1]) * f; z.fx = (b[0] - a[0]) / d; z.fy = (b[1] - a[1]) / d; z.c = f > .5 ? b : a; }
  hx(i) { const h = this.sim.s.b[0], l = this.path[this.path.length - 1]; const c = [h.x, h.y][i]; return Math.max(c, Math.min(c + 1, l[i])); }
  // 盾牌擋掉一半，除非是爆炸或破甲；飛行的地面砲打不到，除非裝對空彈
  hit(d, st, z) { this.hurt(z, st.dmg * (z.k === 'shield' && !TOWERS[d.k].splash && !st.pierce ? .5 : 1) * (z.k === 'fly' && st.sky ? st.sky : 1)); if (st.slow) z.slow = Math.max(z.slow, st.slow); }
  can(d, st, z) { return z.k !== 'fly' || !!st.sky || !(d.k === 'mortar' || d.k === 'burn'); }
  hurt(z, n) { if (z.dead) return; z.hp -= n; z.flash = .12; if (z.hp <= 0) { z.dead = true; this.kills++; if (z.k === 'split') this.born.push(z.p, Math.max(0, z.p - .5)); this.on('kill', z); } }
  near(x, y, r) { return this.z.filter(z => !z.dead && Math.hypot(z.x - x, z.y - y) <= r); }
  support(k, x, y) { // 資源由出手的那一方自己扣
    if (this.cd[k] > 0) return false; const d = SUPPORT[k]; this.cd[k] = d.cd; if (k === 'horn') this.boost = 8;
    for (const z of this.near(x, y, d.r)) { if (d.dmg) this.hurt(z, d.dmg * (this.raid.x || 1)); if (d.stop) z.ice = ZOMBIES[z.k].boss ? 1.5 : d.stop; }
    this.on('support', { k, x, y }); return true;
  }
  tap(z) { this.hurt(z, 3 * (this.raid.x || 1)); }
  step(dt) {
    if (this.over) return; this.t += dt; for (const k in this.cd) this.cd[k] -= dt;
    if (!this.queue.length && !this.z.length) { if (this.wave + 1 >= this.of) return this.end('win'); this.wait -= dt; if (this.wait <= 0) { this.wait = 4; this.nextWave(); } }
    while (this.queue.length && this.queue[0].at <= this.t) this.spawn(this.queue.shift());
    for (const z of this.z) {
      if (z.flash > 0) z.flash -= dt; if (z.dead) continue; if (z.slow > 0) z.slow -= dt; if (z.ice > 0) { z.ice -= dt; continue; }
      if (z.k === 'doctor') for (const o of this.near(z.x, z.y, 2)) if (o !== z) o.hp = Math.min(o.max, o.hp + o.max * .06 * dt);
      const wall = this.sim.deco.get(key(...z.c))?.k === 'wall' && z.k !== 'fly'; z.p += ZOMBIES[z.k].v * (wall ? .4 : 1) * (z.slow > 0 ? .65 : 1) * dt;
      if (z.p >= this.path.length - .3) { z.dead = true; this.hp = Math.max(0, this.hp - ZOMBIES[z.k].hit); this.on('hit', z); if (!this.hp) return this.end('lose'); } else this.move(z);
    }
    if (this.boost > 0) this.boost -= dt;
    for (const d of this.sim.s.decos) {
      if (!TOWERS[d.k]?.range) continue; const st = this.sim.towerStats(d), c = (this.tw.get(d.id) || 0) - dt * (this.boost > 0 ? 2 : 1); this.tw.set(d.id, c); if (c > 0) continue;
      const a = this.near(d.x, d.y, st.range).filter(z => this.can(d, st, z)); if (!a.length) continue; this.tw.set(d.id, st.every);
      const t = a.reduce((m, z) => z.p > m.p ? z : m);
      if (d.k === 'fire') a.forEach(z => this.hit(d, st, z)); else if (st.multi) a.sort((m, n) => n.p - m.p).slice(0, st.multi).forEach(z => { z.slow = Math.max(z.slow, .6); this.hit(d, st, z); this.on('shot', { d, x: z.x, y: z.y }); });
      else if (st.splash) this.near(t.x, t.y, st.splash).filter(z => this.can(d, st, z)).forEach(z => this.hit(d, st, z)); else this.hit(d, st, t);
      if (st.hop) { const o = this.near(t.x, t.y, 2).find(z => z !== t && this.can(d, st, z)); if (o) { this.hit(d, { ...st, dmg: st.dmg * st.hop }, o); this.on('hop', { x: t.x, y: t.y, x2: o.x, y2: o.y }); } }
      if (!st.multi) this.on('shot', { d, x: t.x, y: t.y });
    }
    this.z = this.z.filter(z => !z.dead); for (const p of this.born.splice(0)) { this.spawn({ k: 'mini' }); const z = this.z[this.z.length - 1]; z.p = p; this.move(z); }
  }
  snap(shots) { return { w: this.wave, h: this.hp, m: this.hpMax, v: this.speed, q: this.left, c: [this.cd.bomb, this.cd.ice, this.cd.horn].map(v => +Math.max(0, v).toFixed(1)), s: shots, z: this.z.map(z => [z.id, KIND.indexOf(z.k), +z.x.toFixed(2), +z.y.toFixed(2), Math.ceil(z.hp / z.max * 100), z.ice > 0 ? 1 : 0]) }; }
  end(r) { this.over = r; this.on('end', r); }
}
// 隊友那一台：不自己計算，照房主送來的畫面顯示
export class Remote {
  constructor(week, send) { this.raid = raidOf(week); this.week = week; this.hp = this.hpMax = this.raid.hp; this.of = this.raid.waves.length; this.wave = -1; this.left = 0; this.z = []; this.cd = { bomb: 0, ice: 0, horn: 0 }; this.send = send; this.kills = 0; this.over = ''; this.remote = true; this.speed = 1; }
  apply(p) {
    if (!p || !Array.isArray(p.z) || !Array.isArray(p.c)) return; this.wave = +p.w; this.hp = +p.h; this.hpMax = +p.m || 20; this.speed = p.v === 2 ? 2 : 1; this.left = +p.q; this.cd = { bomb: +p.c[0], ice: +p.c[1], horn: +p.c[2] || 0 }; const old = new Map(this.z.map(z => [z.id, z]));
    this.z = p.z.filter(a => KIND[a[1]]).map(([id, k, x, y, hp, ice]) => { const o = old.get(id) || { id, k: KIND[k], x, y, max: 100, off: ((id * 37) % 10 / 10 - .5) * .4 }; if (o.hp > hp) o.flash = .12; const dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy); if (d > .02) { o.fx = dx / d; o.fy = dy / d; } o.tx = x; o.ty = y; o.hp = hp; o.ice = ice; return o; });
  }
  tap(z) { this.send('tap', z.id); z.flash = .12; }
  support(k, x, y) { if (this.cd[k] > 0) return false; this.cd[k] = SUPPORT[k].cd; this.send('aid', { k, x, y }); return true; }
  step(dt) { const q = Math.min(1, dt * 9); for (const z of this.z) { z.x += (z.tx - z.x) * q; z.y += (z.ty - z.y) * q; if (z.flash > 0) z.flash -= dt; } for (const k in this.cd) this.cd[k] -= dt; }
}
