// 前線補給站：玩法核心（不含畫面，可在 node 直接測）
export const W = 14, H = 10;
// . 草地  w 礦石  b 原油  t 樹林  ~ 池塘  # 岩石  S 指揮部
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
  ore:   { name: '礦石', color: 0xe8823f, coin: 1 },
  oil:   { name: '原油', color: 0x3a3550, coin: 1 },
  wood:  { name: '木材', color: 0xa8703f, coin: 1 },
  steel: { name: '鋼材', color: 0xc3cede, coin: 2 },
  fuel:  { name: '燃料', color: 0xe0483a, coin: 3 },
  plank: { name: '木板', color: 0xe0b070, coin: 3 },
  ammo:  { name: '彈藥', color: 0xe9b93c, coin: 7 },
};
const RAW = { w: 'ore', b: 'oil', t: 'wood' };
export const KINDS = {
  drill:  { name: '採集站', cost: 20, desc: '蓋在礦石、原油或樹林上，自動採收', day: 1, time: 3 },
  smelt:  { name: '煉鋼廠', cost: 40, desc: '1 份礦石做 1 份鋼材', day: 1, stage: 'chal', time: 4, in: { ore: 1 }, out: 'steel' },
  refine: { name: '煉油廠', cost: 40, desc: '2 份原油做 1 桶燃料', day: 2, time: 4, in: { oil: 2 }, out: 'fuel' },
  arms:   { name: '兵工廠', cost: 80, desc: '1 份鋼材加 1 桶燃料，做 1 箱彈藥', day: 3, time: 5, in: { steel: 1, fuel: 1 }, out: 'ammo' },
  saw:    { name: '木工廠', cost: 40, desc: '2 份木材做 1 捆木板', day: 4, time: 4, in: { wood: 2 }, out: 'plank' },
};
// 防禦：除了金幣，還要用指揮部倉庫裡的資源
export const TOWERS = {
  gun:    { name: '機槍塔', cost: 30, res: { steel: 8 }, day: 2, range: 2.4, dmg: 5, every: .33, desc: '射得很快，一次打一隻' },
  fire:   { name: '噴火塔', cost: 30, res: { fuel: 8 }, day: 2, range: 1.6, dmg: 3, every: .25, desc: '射程短，旁邊的殭屍全部燒到' },
  mortar: { name: '迫擊砲', cost: 50, res: { ammo: 8 }, day: 3, range: 4.6, dmg: 26, every: 2.2, splash: 1.1, desc: '射程很遠，會炸一片' },
  wall:   { name: '路障', cost: 10, res: { plank: 3 }, day: 4, desc: '殭屍走過去會變得很慢' },
};
export const DECOS = { tree: { name: '櫻花樹', cost: 15 }, lamp: { name: '探照燈', cost: 12 }, bench: { name: '野餐桌', cost: 15 } };
export const PROPS = { ...TOWERS, ...DECOS };
export const PERKS = {
  speed: { name: '渦輪引擎', desc: '所有卡車快 25%' },
  cap:   { name: '大貨斗', desc: '每台卡車多載 1 箱' },
  fast:  { name: '上油齒輪', desc: '所有機器快 20%' },
  crop:  { name: '強力鑽頭', desc: '採集站快 20%' },
  power: { name: '穿甲彈', desc: '所有砲塔傷害多 20%' },
  far:   { name: '望遠鏡', desc: '所有砲塔射程多 15%' },
  cat:   { name: '軍貓', desc: '在基地散步的橘貓' },
  peng:  { name: '企鵝二等兵', desc: '搖搖晃晃巡邏' },
  fox:   { name: '狐狸斥候', desc: '在基地到處跑' },
};
export const EVENTS = [
  null,
  { name: '建立據點', desc: '指揮部剛蓋好，先把第一條補給路接起來。' },
  { name: '道路乾燥', desc: '所有卡車快 20%。偵察兵說附近有動靜。', train: 1.2 },
  { name: '援軍進駐', desc: '燃料和彈藥的金幣變 1.5 倍。', sweet: 1.5 },
  { name: '警報響起', desc: '採集站快 30%，趕快囤資源。', crop: 1.3 },
  { name: '最終決戰', desc: '殭屍王正往基地過來。' },
];
export const DAYS = [
  null,
  { main: { title: '第一車補給', text: '把 10 份礦石送到指揮部', need: { ore: 10 }, coins: 60 },
    chal: { title: '鋼材急件', text: '礦石先送到煉鋼廠做成鋼材，再把鋼材送到指揮部', type: 'count',
      tiers: [{ need: { steel: 20 }, coins: 50 }, { need: { steel: 32 }, coins: 60 }, { need: { steel: 45 }, coins: 70 }] } },
  { main: { title: '燃料補給', text: '原油先送到煉油廠做成燃料，再送到指揮部', need: { fuel: 20 }, coins: 70 },
    chal: { title: '精簡路線', text: '全區道路要在上限以內，送到的貨才算。太多就拆掉一些', type: 'rail',
      tiers: [{ need: { steel: 14, fuel: 14 }, limit: 26, coins: 60 }, { need: { steel: 17, fuel: 17 }, limit: 19, coins: 70 }, { need: { steel: 20, fuel: 20 }, limit: 14, coins: 80 }] } },
  { main: { title: '開始造彈藥', text: '鋼材和燃料都送到兵工廠，做好彈藥再送到指揮部', need: { ammo: 18 }, coins: 100 },
    chal: { title: '緊急運補', text: '2 分鐘內送到這麼多彈藥。沒趕上不會輸，可以一直試', type: 'rate',
      tiers: [{ need: { ammo: 9 }, coins: 80 }, { need: { ammo: 14 }, coins: 90 }, { need: { ammo: 20 }, coins: 100 }] } },
  { main: { title: '加強工事', text: '木材先送到木工廠做成木板，再送到指揮部', need: { plank: 25 }, coins: 100 },
    chal: { title: '備戰物資', text: '三種貨都送到指揮部，數量都要夠', type: 'count',
      tiers: [{ need: { fuel: 10, plank: 16, ammo: 16 }, coins: 90 }, { need: { fuel: 15, plank: 24, ammo: 24 }, coins: 100 }, { need: { fuel: 22, plank: 34, ammo: 34 }, coins: 110 }] } },
  { main: { title: '決戰儲備', text: '三種貨都送到指揮部，準備迎戰殭屍王', need: { steel: 20, plank: 30, ammo: 32 }, coins: 150 },
    chal: { title: '全線動員', text: '2 分鐘內三種貨都送夠。沒趕上不會輸，可以一直試', type: 'rate',
      tiers: [{ need: { steel: 5, plank: 5, ammo: 6 }, coins: 100 }, { need: { steel: 8, plank: 8, ammo: 9 }, coins: 110 }, { need: { steel: 10, plank: 10, ammo: 13 }, coins: 120 }] } },
];
// 突發狀況（哪幾天會有殭屍）。waves：每波 [種類, 數量]；from：從哪些地方來
export const RAIDS = {
  2: { name: '迷路的殭屍', text: '一小群殭屍從西邊走過來，先練習防守。', hp: 10, coins: 60, from: ['W'], waves: [[['walk', 7]], [['walk', 12]]] },
  4: { name: '屍潮來襲', text: '殭屍從西邊和北邊一起來，有些跑得很快。', hp: 15, x: 1.6, coins: 120, from: ['W', 'N'], waves: [[['walk', 8]], [['run', 9]], [['walk', 10], ['big', 2]], [['run', 8], ['walk', 10], ['big', 3]]] },
  5: { name: '殭屍王', text: '三面都有殭屍，最後一波殭屍王會親自出現。', hp: 20, x: 1.4, coins: 200, from: ['W', 'N', 'S'], waves: [[['walk', 12]], [['run', 12], ['walk', 6]], [['big', 5], ['walk', 10]], [['run', 14], ['big', 4]], [['walk', 14], ['big', 3], ['king', 1]]] },
};
export const GATES = { W: [[0, 3], [0, 5]], N: [[5, 0], [8, 0]], S: [[0, 9], [3, 9]] };
export const LAST_DAY = 5, NIGHT_SEC = 150, RATE_WIN = 120, BUF = 8;
const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export const key = (x, y) => x + ',' + y;
export const terrain = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? '~' : MAP[y][x];
export const rawAt = (x, y) => RAW[terrain(x, y)] || null;

export function newState() {
  return { v: 1, coins: 110, nid: 2, day: 1, phase: 'main', tier: 0, prog: {}, recent: [], t: 0,
    b: [{ id: 1, k: 'hq', x: 11, y: 6 }], lines: [], decos: [], perks: [], stars: [], bp: 0, stock: {}, raidTry: 0,
    date: '', active: 0, closed: false, launched: false, limitMin: 12, log: [], total: {} };
}

export class Sim {
  constructor(s, on = () => {}) { this.s = s; this.on = on; this.index(); }
  index() {
    this.cell = new Map(); this.rails = new Map(); this.byId = new Map();
    for (const b of this.s.b) {
      this.byId.set(b.id, b);
      if (b.k === 'hq') for (let i = 0; i < 4; i++) this.cell.set(key(b.x + i % 2, b.y + (i >> 1)), b);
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
  railCost() { return 2; }
  railCount() { return this.s.lines.reduce((n, l) => n + l.path.length, 0); }
  outOf(b) { return b.k === 'drill' ? rawAt(b.x, b.y) : KINDS[b.k]?.out || null; }
  accepts(b, item) { return b.k === 'hq' || !!KINDS[b.k].in?.[item]; }
  speed() { return 2 * (this.has('speed') ? 1.25 : 1) * (this.ev().train || 1); }
  cap(l) { return 2 + (l.cars || 0) * 2 + (this.has('cap') ? 1 : 0); }
  time(b) {
    let t = KINDS[b.k].time / (1 + 0.5 * (b.lv || 0));
    if (b.k === 'drill') t /= (this.has('crop') ? 1.2 : 1) * (this.ev().crop || 1);
    else if (this.has('fast')) t /= 1.2;
    return t;
  }
  unlocked(k) {
    const d = KINDS[k] || PROPS[k], s = this.s; if (!d.day) return true;
    return s.launched || s.day > d.day || (s.day === d.day && (d.stage !== 'chal' || s.phase !== 'main'));
  }
  // ── 建造 ──
  canPlace(k, x, y) {
    const c = key(x, y), t = terrain(x, y);
    if (this.cell.has(c) || this.rails.has(c) || this.deco.has(c) || '~#S'.includes(t)) return false;
    return k === 'drill' ? !!RAW[t] : !RAW[t];
  }
  short(k) { // 還缺什麼（金幣或倉庫資源），不缺回傳空字串
    const d = KINDS[k] || PROPS[k], s = this.s; if (s.coins < d.cost) return `還差 ${d.cost - s.coins} 枚金幣`;
    for (const i in d.res) if ((s.stock[i] || 0) < d.res[i]) return `倉庫還差 ${d.res[i] - (s.stock[i] || 0)} 份${ITEMS[i].name}，先運到指揮部`;
    return '';
  }
  place(k, x, y) {
    const deco = PROPS[k], cost = (deco || KINDS[k]).cost, s = this.s;
    if (!this.canPlace(k, x, y) || this.short(k) || !this.unlocked(k)) return null;
    s.coins -= cost; for (const i in deco?.res) s.stock[i] -= deco.res[i];
    const o = { id: s.nid++, k, x, y, paid: cost }; if (TOWERS[k]) o.lv = 0;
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
  refund(o) { // 拆除：全額退費，相連的補給路一起退
    let r = o.paid;
    if (o.k && !PROPS[o.k]) for (const l of this.s.lines) if (l.from === o.id || l.to === o.id) r += l.paid;
    return r;
  }
  remove(o) {
    const s = this.s; s.coins += this.refund(o);
    if (o.path) s.lines = s.lines.filter(l => l !== o);
    else if (PROPS[o.k]) { s.decos = s.decos.filter(d => d !== o); for (const i in PROPS[o.k].res) s.stock[i] = (s.stock[i] || 0) + PROPS[o.k].res[i]; }
    else { s.b = s.b.filter(b => b !== o); s.lines = s.lines.filter(l => l.from !== o.id && l.to !== o.id); }
    this.index();
  }
  // 從 (x,y) 往方向 d 走一步，能不能鋪道路；dIn 是走進 (x,y) 的方向（起點為 null）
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
  cells(b) { return b.k === 'hq' ? [0, 1, 2, 3].map(i => [b.x + i % 2, b.y + (i >> 1)]) : [[b.x, b.y]]; }
  touch(b, x, y) { return this.cells(b).find(c => Math.abs(c[0] - x) + Math.abs(c[1] - y) === 1); }
  lineError(from, to) {
    const item = this.outOf(from);
    if (!item) return '指揮部只收貨，請從機器拉出來';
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
      if (b.k === 'hq') continue;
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
        if (to.k === 'hq') { this.deliver(item, l.load); l.load = 0; }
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
    const s = this.s, sweet = (item === 'fuel' || item === 'ammo') ? (this.ev().sweet || 1) : 1;
    const c = Math.round(ITEMS[item].coin * n * sweet); s.coins += c; s.total[item] = (s.total[item] || 0) + n; s.stock[item] = (s.stock[item] || 0) + n;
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
    if (was === 'main') this.startPhase('pick'); else { s.stars.push([s.day, s.tier + 1]); s.bp++; s.raidTry = 0; this.startPhase(RAIDS[s.day] ? 'raid' : 'free'); }
    this.on('order', { was, o });
  }
  nextDay() { const s = this.s; if (s.day < LAST_DAY) { s.day++; this.startPhase('main'); return true; } return false; }
  offline(nights) { // 離線時卡車照跑，最多算兩晚
    const before = { ...this.s.total }, c = this.s.coins, sec = Math.min(2, nights) * NIGHT_SEC;
    for (let i = 0; i < sec * 10; i++) this.step(.1);
    const got = {}; for (const i in this.s.total) { const n = this.s.total[i] - (before[i] || 0); if (n) got[i] = n; }
    return { got, coins: this.s.coins - c };
  }
}
