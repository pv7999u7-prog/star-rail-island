// 星空鐵道島：玩法核心（不含畫面，可在 node 直接測）
export const W = 14, H = 10;
// . 草地  w 小麥  b 莓果  t 樹林  ~ 池塘  # 岩石  S 車站
export const MAP = [
  '..tt......ww..',
  '.ttt...#..www.',
  '..t.......ww..',
  '......~~......',
  '.#...~~~...#..',
  '......~.......',
  '...........SS.',
  '.bb....#...SS.',
  '.bbb..........',
  '..b...ww......',
];
export const ITEMS = {
  wheat: { name: '小麥', color: 0xf2c14e, coin: 1 },
  berry: { name: '莓果', color: 0x6c5bd6, coin: 1 },
  wood:  { name: '木材', color: 0xa8703f, coin: 1 },
  flour: { name: '麵粉', color: 0xfff4dc, coin: 2 },
  jam:   { name: '果醬', color: 0xe0457b, coin: 3 },
  box:   { name: '木箱', color: 0xd99a4e, coin: 3 },
  bread: { name: '果醬麵包', color: 0xe8873a, coin: 7 },
};
const RAW = { w: 'wheat', b: 'berry', t: 'wood' };
export const KINDS = {
  farm:   { name: '採集站', cost: 20, desc: '放在小麥、莓果或樹林上，自動採收', day: 1, time: 3 },
  mill:   { name: '磨坊',   cost: 40, desc: '1 份小麥做 1 包麵粉', day: 1, stage: 'chal', time: 4, in: { wheat: 1 }, out: 'flour' },
  jampot: { name: '果醬鍋', cost: 40, desc: '2 份莓果做 1 罐果醬', day: 2, time: 4, in: { berry: 2 }, out: 'jam' },
  bakery: { name: '烘焙坊', cost: 80, desc: '1 包麵粉加 1 罐果醬，做 1 個果醬麵包', day: 3, time: 5, in: { flour: 1, jam: 1 }, out: 'bread' },
  wood:   { name: '木工坊', cost: 40, desc: '2 份木材做 1 個木箱', day: 4, time: 4, in: { wood: 2 }, out: 'box' },
};
export const DECOS = {
  tree: { name: '櫻花樹', cost: 15 }, flower: { name: '花圃', cost: 10 },
  lamp: { name: '路燈', cost: 12 }, bench: { name: '野餐桌', cost: 15 },
};
export const PERKS = {
  speed: { name: '流線車頭', desc: '所有火車快 25%' },
  cap:   { name: '大車廂', desc: '每列火車多載 1 箱' },
  fast:  { name: '上油齒輪', desc: '所有機器快 20%' },
  crop:  { name: '肥沃土壤', desc: '採集站快 20%' },
  cheap: { name: '省料鐵軌', desc: '鐵軌每格只要 1 枚金幣' },
  cat:   { name: '站長貓', desc: '在島上散步的橘貓' },
  peng:  { name: '站長企鵝', desc: '搖搖晃晃的企鵝' },
  fox:   { name: '站長狐狸', desc: '愛追火車的狐狸' },
};
export const EVENTS = [
  null,
  { name: '開張日', desc: '新島開張，先把第一條鐵路接起來。' },
  { name: '順風日', desc: '順風！所有火車快 20%。', train: 1.2 },
  { name: '旅行團來訪', desc: '果醬和果醬麵包的金幣變 1.5 倍。', sweet: 1.5 },
  { name: '春雨', desc: '採集站快 30%。', crop: 1.3 },
  { name: '星星夜', desc: '銀河列車在車站等著出發。' },
];
export const DAYS = [
  null,
  { main: { title: '第一班車', text: '把 10 份小麥送到車站', need: { wheat: 10 }, coins: 60 },
    chal: { title: '麵粉急件', text: '小麥先送到磨坊磨成麵粉，再把麵粉送到車站', type: 'count',
      tiers: [{ need: { flour: 20 }, coins: 50 }, { need: { flour: 32 }, coins: 60 }, { need: { flour: 45 }, coins: 70 }] } },
  { main: { title: '甜甜的味道', text: '莓果先送到果醬鍋煮成果醬，再送到車站', need: { jam: 20 }, coins: 70 },
    chal: { title: '省鐵軌大賽', text: '全島鐵軌要在上限以內，送到的貨才算。太多就拆掉一些', type: 'rail',
      tiers: [{ need: { flour: 14, jam: 14 }, limit: 26, coins: 60 }, { need: { flour: 17, jam: 17 }, limit: 19, coins: 70 }, { need: { flour: 20, jam: 20 }, limit: 14, coins: 80 }] } },
  { main: { title: '果醬麵包開賣', text: '麵粉和果醬都送到烘焙坊，做好麵包再送到車站', need: { bread: 18 }, coins: 100 },
    chal: { title: '尖峰時刻', text: '2 分鐘內送到這麼多麵包。沒趕上不會輸，可以一直試', type: 'rate',
      tiers: [{ need: { bread: 9 }, coins: 80 }, { need: { bread: 14 }, coins: 90 }, { need: { bread: 20 }, coins: 100 }] } },
  { main: { title: '森林的木箱', text: '木材先送到木工坊做成木箱，再送到車站', need: { box: 25 }, coins: 100 },
    chal: { title: '野餐禮盒', text: '三種貨都送到車站，數量都要夠', type: 'count',
      tiers: [{ need: { jam: 10, box: 16, bread: 16 }, coins: 90 }, { need: { jam: 15, box: 24, bread: 24 }, coins: 100 }, { need: { jam: 22, box: 34, bread: 34 }, coins: 110 }] } },
  { main: { title: '銀河列車補給', text: '把銀河列車裝滿，再通過測試就能發車', need: { flour: 20, box: 30, bread: 32 }, coins: 150 },
    chal: { title: '發車測試', text: '2 分鐘內三種貨都送夠，就能發車。可以一直試', type: 'rate',
      tiers: [{ need: { flour: 5, box: 5, bread: 6 }, coins: 100 }, { need: { flour: 8, box: 8, bread: 9 }, coins: 110 }, { need: { flour: 10, box: 10, bread: 13 }, coins: 120 }] } },
];
export const LAST_DAY = 5, NIGHT_SEC = 150, RATE_WIN = 120, BUF = 8;
const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export const key = (x, y) => x + ',' + y;
export const terrain = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? '~' : MAP[y][x];
export const rawAt = (x, y) => RAW[terrain(x, y)] || null;

export function newState() {
  return { v: 1, coins: 110, nid: 2, day: 1, phase: 'main', tier: 0, prog: {}, recent: [], t: 0,
    b: [{ id: 1, k: 'station', x: 11, y: 6 }], lines: [], decos: [], perks: [], stars: [], bp: 0,
    date: '', active: 0, closed: false, launched: false, limitMin: 12, log: [], total: {} };
}

export class Sim {
  constructor(s, on = () => {}) { this.s = s; this.on = on; this.index(); }
  index() {
    this.cell = new Map(); this.rails = new Map(); this.byId = new Map();
    for (const b of this.s.b) {
      this.byId.set(b.id, b);
      if (b.k === 'station') for (let i = 0; i < 4; i++) this.cell.set(key(b.x + i % 2, b.y + (i >> 1)), b);
      else this.cell.set(key(b.x, b.y), b);
    }
    this.deco = new Map(this.s.decos.map(d => [key(d.x, d.y), d]));
    for (const l of this.s.lines) this.addRails(l);
  }
  addRails(l) {
    l.path.forEach(([x, y], i) => {
      const [ax, ay] = l.path[i - 1] || l.a, [bx, by] = l.path[i + 1] || l.z;
      const k = key(x, y), e = { l, i, in: [x - ax, y - ay], out: [bx - x, by - y] };
      if (!this.rails.has(k)) this.rails.set(k, []);
      this.rails.get(k).push(e);
    });
  }
  // ── 數值 ──
  has(p) { return this.s.perks.includes(p); }
  ev() { return this.s.launched ? {} : (EVENTS[this.s.day] || {}); }
  railCost() { return this.has('cheap') ? 1 : 2; }
  railCount() { return this.s.lines.reduce((n, l) => n + l.path.length, 0); }
  outOf(b) { return b.k === 'farm' ? rawAt(b.x, b.y) : KINDS[b.k]?.out || null; }
  accepts(b, item) { return b.k === 'station' || !!KINDS[b.k].in?.[item]; }
  speed() { return 2 * (this.has('speed') ? 1.25 : 1) * (this.ev().train || 1); }
  cap(l) { return 2 + (l.cars || 0) * 2 + (this.has('cap') ? 1 : 0); }
  time(b) {
    let t = KINDS[b.k].time / (1 + 0.5 * (b.lv || 0));
    if (b.k === 'farm') t /= (this.has('crop') ? 1.2 : 1) * (this.ev().crop || 1);
    else if (this.has('fast')) t /= 1.2;
    return t;
  }
  unlocked(k) {
    const d = KINDS[k], s = this.s;
    return s.launched || s.day > d.day || (s.day === d.day && (d.stage !== 'chal' || s.phase !== 'main'));
  }
  // ── 建造 ──
  canPlace(k, x, y) {
    const c = key(x, y), t = terrain(x, y);
    if (this.cell.has(c) || this.rails.has(c) || this.deco.has(c) || '~#S'.includes(t)) return false;
    return k === 'farm' ? !!RAW[t] : !RAW[t];
  }
  place(k, x, y) {
    const deco = DECOS[k], cost = (deco || KINDS[k]).cost, s = this.s;
    if (!this.canPlace(k, x, y) || s.coins < cost || (!deco && !this.unlocked(k))) return null;
    s.coins -= cost;
    const o = { id: s.nid++, k, x, y, paid: cost };
    if (deco) s.decos.push(o); else s.b.push(Object.assign(o, { lv: 0, inb: {}, out: 0, p: 0 }));
    this.index(); return o;
  }
  upgradeCost(b) { return [80, 200][b.lv || 0]; }
  upgrade(b) {
    const c = this.upgradeCost(b); if (!c || this.s.coins < c) return false;
    this.s.coins -= c; b.paid += c; b.lv++; return true;
  }
  carCost(l) { return [50, 120][l.cars || 0]; }
  addCar(l) {
    const c = this.carCost(l); if (!c || this.s.coins < c) return false;
    this.s.coins -= c; l.paid += c; l.cars = (l.cars || 0) + 1; return true;
  }
  refund(o) { // 拆除：全額退費，相連的鐵路一起退
    let r = o.paid;
    if (o.k && !DECOS[o.k]) for (const l of this.s.lines) if (l.from === o.id || l.to === o.id) r += l.paid;
    return r;
  }
  remove(o) {
    const s = this.s; s.coins += this.refund(o);
    if (o.path) s.lines = s.lines.filter(l => l !== o);
    else if (DECOS[o.k]) s.decos = s.decos.filter(d => d !== o);
    else { s.b = s.b.filter(b => b !== o); s.lines = s.lines.filter(l => l.from !== o.id && l.to !== o.id); }
    this.index();
  }
  // 從 (x,y) 往方向 d 走一步，能不能鋪鐵軌；dIn 是走進 (x,y) 的方向（起點為 null）
  stepOk(x, y, dIn, d, own) {
    const nx = x + d[0], ny = y + d[1], here = own.has(key(x, y)) ? null : this.rails.get(key(x, y));
    if (here && dIn && (dIn[0] !== d[0] || dIn[1] !== d[1])) return false; // 交叉點只能直走
    const c = key(nx, ny);
    if (nx < 0 || ny < 0 || nx >= W || ny >= H || own.has(c) || this.cell.has(c) || this.deco.has(c) || '~#'.includes(terrain(nx, ny))) return false;
    const r = this.rails.get(c);
    if (!r) return true;
    if (r.length > 1) return false;
    const { in: i, out: o } = r[0];
    return i[0] === o[0] && i[1] === o[1] && i[0] * d[0] + i[1] * d[1] === 0; // 只能垂直穿過直軌
  }
  // 從目前路徑尾端接到 (tx,ty)；target 是建築時走到它旁邊
  extend(from, path, tx, ty, max = 12) {
    const own = new Set(path.map(p => key(p[0], p[1]))), target = this.cell.get(key(tx, ty));
    const starts = path.length ? [path[path.length - 1]] : this.cells(from);
    let q = [];
    for (const [x, y] of starts) {
      const pr = path[path.length - 2] || (path.length ? this.touch(from, x, y) : null);
      q.push({ x, y, d: path.length ? [x - pr[0], y - pr[1]] : null, n: null, len: 0 });
    }
    const seen = new Set();
    while (q.length) {
      const nq = [];
      for (const c of q) {
        for (const d of DIR) {
          const nx = c.x + d[0], ny = c.y + d[1];
          if (target && target !== from && this.cell.get(key(nx, ny)) === target && c.len + path.length > 0) {
            const here = own.has(key(c.x, c.y)) && c.len ? null : this.rails.get(key(c.x, c.y));
            if (here && (c.d[0] !== d[0] || c.d[1] !== d[1])) continue;
            return { path: path.concat(this.trace(c)), done: target, z: [nx, ny] };
          }
          if (!this.stepOk(c.x, c.y, c.d, d, own)) continue;
          const k = nx + ',' + ny + ',' + d; if (seen.has(k)) continue; seen.add(k);
          const nn = { x: nx, y: ny, d, n: c, len: c.len + 1 };
          if (!target && nx === tx && ny === ty) return { path: path.concat(this.trace(nn)), done: null };
          if (nn.len < max) nq.push(nn);
        }
      }
      q = nq;
    }
    return null;
  }
  trace(n) { const r = []; while (n && n.len) { r.unshift([n.x, n.y]); n = n.n; } return r; }
  cells(b) { return b.k === 'station' ? [0, 1, 2, 3].map(i => [b.x + i % 2, b.y + (i >> 1)]) : [[b.x, b.y]]; }
  touch(b, x, y) { return this.cells(b).find(c => Math.abs(c[0] - x) + Math.abs(c[1] - y) === 1); }
  lineError(from, to) {
    const item = this.outOf(from);
    if (!item) return '車站只收貨，請從機器拉出來';
    if (!this.accepts(to, item)) return `${KINDS[to.k].name}不收${ITEMS[item].name}`;
    return '';
  }
  addLine(from, to, path, z) {
    if (this.lineError(from, to) || !path.length) return null;
    const cost = path.length * this.railCost(); if (this.s.coins < cost) return null;
    if (new Set(path.map(p => key(...p))).size !== path.length) return null;
    this.s.coins -= cost;
    const l = { id: this.s.nid++, from: from.id, to: to.id, path, a: this.touch(from, ...path[0]), z: z || this.touch(to, ...path[path.length - 1]),
      cars: 0, paid: cost, pos: 0, dir: 1, load: 0, wait: 0 };
    this.s.lines.push(l); this.index(); return l;
  }
  // ── 時間 ──
  step(dt) {
    const s = this.s; s.t += dt;
    for (const b of s.b) {
      if (b.k === 'station') continue;
      const d = KINDS[b.k]; b.busy = false;
      if (b.out >= BUF) continue;
      if (d.in && b.p === 0) {
        let ok = true; for (const i in d.in) if ((b.inb[i] || 0) < d.in[i]) ok = false;
        if (!ok) continue;
        for (const i in d.in) b.inb[i] -= d.in[i];
      }
      b.busy = true; b.p += dt / this.time(b);
      if (b.p >= 1) { b.p = 0; b.out++; }
    }
    const v = this.speed();
    for (const l of s.lines) {
      const len = l.path.length + 1;
      if (l.wait > 0) { l.wait -= dt; continue; }
      if (l.dir === 1 && l.pos === 0 && !l.load) {
        const f = this.byId.get(l.from), n = Math.min(f.out, this.cap(l));
        if (!n) continue;
        f.out -= n; l.load = n; l.wait = .4; continue;
      }
      l.pos += l.dir * v * dt;
      if (l.pos >= len) {
        l.pos = len; const to = this.byId.get(l.to), item = this.outOf(this.byId.get(l.from));
        if (to.k === 'station') { this.deliver(item, l.load); l.load = 0; }
        else { const n = Math.min(l.load, BUF - (to.inb[item] || 0)); to.inb[item] = (to.inb[item] || 0) + n; l.load -= n; }
        if (l.load <= 0) { l.dir = -1; l.wait = .3; }
      } else if (l.pos <= 0) { l.pos = 0; l.dir = 1; }
    }
  }
  order() {
    const s = this.s, D = DAYS[s.day]; if (s.launched || !D) return null;
    if (s.phase === 'main') return { ...D.main, type: 'count' };
    if (s.phase === 'chal') return { ...D.chal, ...D.chal.tiers[s.tier] };
    return null;
  }
  startPhase(p, tier = 0) { Object.assign(this.s, { phase: p, tier, prog: {}, recent: [] }); }
  deliver(item, n) {
    const s = this.s, sweet = (item === 'jam' || item === 'bread') ? (this.ev().sweet || 1) : 1;
    const c = Math.round(ITEMS[item].coin * n * sweet); s.coins += c; s.total[item] = (s.total[item] || 0) + n;
    this.on('deliver', { item, n, coins: c });
    const o = this.order(); if (!o || !o.need[item]) return;
    if (o.type === 'rail' && this.railCount() > o.limit) return;
    if (o.type === 'rate') s.recent.push([s.t, item, n]); else s.prog[item] = (s.prog[item] || 0) + n;
    this.check(o);
  }
  progress(o = this.order()) {
    if (!o) return {};
    if (o.type !== 'rate') return this.s.prog;
    this.s.recent = this.s.recent.filter(r => r[0] > this.s.t - RATE_WIN);
    const p = {}; for (const [, i, n] of this.s.recent) p[i] = (p[i] || 0) + n; return p;
  }
  check(o) {
    const p = this.progress(o); for (const i in o.need) if ((p[i] || 0) < o.need[i]) return;
    const s = this.s, was = s.phase; s.coins += o.coins;
    if (was === 'main') this.startPhase('pick'); else { s.stars.push([s.day, s.tier + 1]); s.bp++; this.startPhase('free'); }
    this.on('order', { was, o });
  }
  nextDay() { const s = this.s; if (s.day < LAST_DAY) { s.day++; this.startPhase('main'); return true; } return false; }
  offline(nights) { // 離線時火車照跑，最多算兩晚
    const before = { ...this.s.total }, c = this.s.coins, sec = Math.min(2, nights) * NIGHT_SEC;
    for (let i = 0; i < sec * 10; i++) this.step(.1);
    const got = {}; for (const i in this.s.total) { const n = this.s.total[i] - (before[i] || 0); if (n) got[i] = n; }
    return { got, coins: this.s.coins - c };
  }
}
