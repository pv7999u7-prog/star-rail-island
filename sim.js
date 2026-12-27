// 前線補給站：玩法核心（不含畫面，可在 node 直接測）
export const W = 14, H = 10;
// . 空地  w／b 本基地的主要原料  t 樹林  ~ 池塘  # 岩石  S 指揮部
export const BASE_MAP = [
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
// 前線陣地：上半歸鋼鐵基地、下半歸燃料基地，上下對稱才公平
const half = ['.......#......', '..............', '...##....~....', '.......#~.....', '...#####....SS'];
export const FRONT_MAP = [...half, ...[...half].reverse()];
export const HQ = { base: [11, 6], front: [12, 4] };
export const ITEMS = {
  ore:    { name: '礦石', color: 0xe8823f, coin: 1 },
  oil:    { name: '原油', color: 0x3a3550, coin: 1 },
  wood:   { name: '木材', color: 0xa8703f, coin: 1 },
  steel:  { name: '鋼材', color: 0xc3cede, coin: 2 },
  fuel:   { name: '燃料', color: 0xe0483a, coin: 2 },
  plank:  { name: '木板', color: 0xe0b070, coin: 3 },
  ammo:   { name: '彈藥', color: 0xe9b93c, coin: 7 },
  napalm: { name: '燃燒彈', color: 0xff7a2a, coin: 7 },
};
// 兩種基地：各自只有一種原料，做進階武器一定要用到對方的東西
export const ROLES = {
  steel: { name: '鋼鐵基地', R: 'ore', P: 'steel', Q: 'fuel', X: 'ammo', pf: 'smelt', xf: 'arms', small: 'gun', big: 'mortar', aid: 'bomb', side: 0 },
  fuel:  { name: '燃料基地', R: 'oil', P: 'fuel', Q: 'steel', X: 'napalm', pf: 'refine', xf: 'chem', small: 'fire', big: 'burn', aid: 'ice', side: 1 },
};
export const KINDS = {
  drill:  { name: '採集站', cost: 20, desc: '蓋在原料上，自動採收', day: 1, time: 3 },
  smelt:  { name: '煉鋼廠', role: 'steel', cost: 40, desc: '1 份礦石做 1 份鋼材', day: 1, stage: 'chal', time: 4, in: { ore: 1 }, out: 'steel' },
  refine: { name: '煉油廠', role: 'fuel', cost: 40, desc: '1 份原油做 1 桶燃料', day: 1, stage: 'chal', time: 4, in: { oil: 1 }, out: 'fuel' },
  saw:    { name: '木工廠', cost: 40, desc: '2 份木材做 1 捆木板', day: 3, time: 4, in: { wood: 2 }, out: 'plank' },
  arms:   { name: '兵工廠', role: 'steel', cost: 80, desc: '1 份鋼材加 1 桶燃料，做 1 箱彈藥', day: 4, time: 5, in: { steel: 1, fuel: 1 }, out: 'ammo' },
  chem:   { name: '化工廠', role: 'fuel', cost: 80, desc: '1 桶燃料加 1 份鋼材，做 1 箱燃燒彈', day: 4, time: 5, in: { fuel: 1, steel: 1 }, out: 'napalm' },
};
// 前線防禦：用金幣和倉庫資源蓋。power 是戰力，每升一級多一半
export const TOWERS = {
  gun:    { name: '機槍塔', role: 'steel', cost: 30, res: { steel: 8 }, day: 1, power: 10, range: 2.4, dmg: 5, every: .33, desc: '射得很快，一次打一隻' },
  fire:   { name: '噴火塔', role: 'fuel', cost: 30, res: { fuel: 8 }, day: 1, power: 10, range: 2.1, dmg: 3, every: .25, desc: '射程短，旁邊的殭屍全部燒到' },
  mortar: { name: '迫擊砲', role: 'steel', cost: 50, res: { ammo: 8 }, day: 4, power: 20, range: 4.6, dmg: 26, every: 2.2, splash: 1.1, desc: '射程很遠，會炸一片' },
  burn:   { name: '燃燒砲', role: 'fuel', cost: 50, res: { napalm: 8 }, day: 4, power: 20, range: 4.4, dmg: 24, every: 2.2, splash: 1.5, desc: '射程遠，燒的範圍很大' },
  wall:   { name: '路障', cost: 10, res: { plank: 3 }, day: 3, power: 3, desc: '放在紅色箭頭上，殭屍會走得很慢' },
};
export const WALL_MAX = 5; // 最多 5 個路障算戰力，避免只蓋路障
export const DECOS = { tree: { name: '櫻花樹', cost: 15 }, lamp: { name: '探照燈', cost: 12 }, bench: { name: '野餐桌', cost: 15 } };
export const PROPS = { ...TOWERS, ...DECOS };
export const PERKS = {
  speed: { name: '渦輪引擎', desc: '所有卡車快 25%' },
  cap:   { name: '大貨斗', desc: '每台卡車多載 1 箱' },
  fast:  { name: '上油齒輪', desc: '所有工廠快 20%' },
  crop:  { name: '強力鑽頭', desc: '採集站快 20%' },
  power: { name: '穿甲彈', desc: '所有砲塔傷害多 20%' },
  far:   { name: '望遠鏡', desc: '所有砲塔射程多 15%' },
  cat:   { name: '軍貓', desc: '在基地散步的橘貓' },
  peng:  { name: '企鵝二等兵', desc: '搖搖晃晃巡邏' },
  fox:   { name: '狐狸斥候', desc: '在基地到處跑' },
};
export const EVENTS = [
  { name: '建立據點', desc: '先把原料運回指揮部，準備開始生產。' },
  { name: '道路乾燥', desc: '所有卡車快 20%。', train: 1.2 },
  { name: '伐木日', desc: '採集站快 20%。', crop: 1.2 },
  { name: '聯合生產', desc: '新武器要用到隊友的資源，記得互相寄送。' },
  { name: '好天氣', desc: '採集站快 30%，趕快囤資源。', crop: 1.3 },
  { name: '最後準備', desc: '明天殭屍就到了，把戰力補滿。', train: 1.2 },
  { name: '殭屍來襲', desc: '今天是決戰日。' },
];
export const WEEK = 7, weekOf = d => Math.ceil(d / WEEK), dow = d => (d - 1) % WEEK + 1;
// 每天結束前要有的戰力（每人），第 7 天開打
const POWER = [10, 20, 35, 55, 75, 100, 100], SEND = [0, 10, 10, 15, 20, 20, 0];
export const powerGoal = d => Math.round(POWER[dow(d) - 1] * (1 + .35 * (weekOf(d) - 1)) + (dow(d) < 7 && weekOf(d) > 1 ? (100 * (1 + .35 * (weekOf(d) - 2)) - POWER[dow(d) - 1]) * (1 - dow(d) / 7) : 0));
export const raidGoal = d => powerGoal(weekOf(d) * WEEK);
export const sendGoal = d => SEND[dow(d) - 1];
export const daysLeft = d => WEEK - dow(d);
export function ordersOf(day, role) {
  const { R, P, X } = ROLES[role], n = i => ITEMS[i].name, w = weekOf(day), m = 1 + .25 * Math.min(4, w - 1), q = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.round(v * m)]));
  const pf = KINDS[ROLES[role].pf].name, xf = KINDS[ROLES[role].xf].name, T = (c, ...a) => a.map((x, i) => ({ need: dow(day) === 4 || dow(day) === 6 ? x.need : q(x.need), limit: x.limit, coins: c + i * 10 }));
  return [
    { main: w > 1 ? { title: '重新補貨', text: `把${n(P)}運到指揮部`, need: q({ [P]: 20 }), coins: 80 } : { title: '第一車補給', text: `把 10 份${n(R)}運到指揮部`, need: { [R]: 10 }, coins: 60 },
      chal: { title: `${n(P)}急件`, text: `${n(R)}先送到${pf}，做成${n(P)}再送到指揮部`, type: 'count', tiers: T(50, { need: { [P]: 20 } }, { need: { [P]: 30 } }, { need: { [P]: 40 } }) } },
    { main: { title: '囤積資源', text: `運${n(P)}回來，蓋砲塔和寄給隊友都要用`, need: q({ [P]: 25 }), coins: 70 },
      chal: { title: '精簡路線', text: '全區道路要在上限以內，送到的貨才算。太多就拆掉一些', type: 'rail', tiers: T(60, { need: { [P]: 15 }, limit: 12 + (w > 1 ? 30 : 0) }, { need: { [P]: 18 }, limit: 8 + (w > 1 ? 26 : 0) }, { need: { [P]: 22 }, limit: 5 + (w > 1 ? 23 : 0) }) } },
    { main: { title: '加強工事', text: '木材先送到木工廠，做成木板再送到指揮部', need: q({ plank: 20 }), coins: 80 },
      chal: { title: '雙線運補', text: '兩種貨都送到指揮部，數量都要夠', type: 'count', tiers: T(70, { need: { [P]: 15, plank: 10 } }, { need: { [P]: 25, plank: 16 } }, { need: { [P]: 35, plank: 24 } }) } },
    { main: { title: '開始造新武器', text: `隊友寄來的${n(ROLES[role].Q)}在指揮部。從指揮部拖一條路到${xf}`, need: q({ [X]: 12 }), coins: 100 },
      chal: { title: '緊急運補', text: `2 分鐘內送到這麼多${n(X)}。沒趕上不會輸，可以一直試`, type: 'rate', tiers: T(80, { need: { [X]: 6 } }, { need: { [X]: 9 } }, { need: { [X]: 13 } }) } },
    { main: { title: '備戰物資', text: '兩種貨都送到指揮部', need: q({ plank: 15, [X]: 15 }), coins: 110 },
      chal: { title: '全面生產', text: '三種貨都送到指揮部，數量都要夠', type: 'count', tiers: T(90, { need: { [P]: 12, plank: 10, [X]: 10 } }, { need: { [P]: 20, plank: 15, [X]: 15 } }, { need: { [P]: 28, plank: 22, [X]: 22 } }) } },
    { main: { title: '決戰儲備', text: '三種貨都送到指揮部，明天就要用', need: q({ [P]: 20, plank: 15, [X]: 20 }), coins: 130 },
      chal: { title: '全線動員', text: '2 分鐘內三種貨都送夠。沒趕上不會輸，可以一直試', type: 'rate', tiers: T(100, { need: { [P]: 4, plank: 4, [X]: 4 } }, { need: { [P]: 6, plank: 6, [X]: 7 } }, { need: { [P]: 8, plank: 8, [X]: 10 } }) } },
    null,
  ][dow(day) - 1];
}
const RAID_X = w => 2.4 + .9 * (w - 1);
const RAID_NAMES = ['殭屍王來襲', '屍潮來襲', '黑夜圍城', '殭屍大軍'];
export const raidOf = w => ({ name: RAID_NAMES[(w - 1) % 4], hp: 20, coins: 200, x: RAID_X(w), waves: [[['walk', 10]], [['run', 10], ['walk', 4]], [['walk', 12], ['big', 2]], [['run', 10], ['walk', 6], ['big', 4]], [['walk', 12], ['big', 3], ['king', 1]]] });
export const GATES = [[0, 1], [0, 8], [0, 3], [0, 6]];
export const powerOf = fort => { let w = 0, p = 0; for (const d of fort) { const t = TOWERS[d.k]; if (!t) continue; if (d.k === 'wall' && ++w > WALL_MAX) continue; p += t.power * (1 + .5 * (d.lv || 0)); } return Math.round(p); };
export const flip = l => l.map(d => ({ ...d, y: H - 1 - d.y }));
export const BUY = { n: 10, cost: 40 };
export const NIGHT_SEC = 150, RATE_WIN = 120, BUF = 8;
const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export const key = (x, y) => x + ',' + y;
export function newState(role = 'steel') {
  return { v: 2, role, coins: 110, nid: 2, day: 1, phase: 'main', tier: 0, prog: {}, recent: [], t: 0,
    b: [{ id: 1, k: 'hq', x: HQ.base[0], y: HQ.base[1] }], lines: [], decos: [], fort: [], perks: [], stars: [], bp: 0, stock: {}, raidTry: 0,
    inbox: [], outbox: [], sent: 0, done: 0, wins: 0, date: '', active: 0, closed: false, log: [], total: {} };
}
// 前線陣地的狀態：砲塔分開放，但金幣、倉庫、藍圖都和基地共用
export function frontState(s, mate = []) {
  const f = { front: true, map: FRONT_MAP, lines: [], b: [{ id: -1, k: 'hq', x: HQ.front[0], y: HQ.front[1] }], mate };
  for (const k of ['coins', 'nid', 'stock', 'perks', 'day', 'phase', 'role', 'raidTry', 'total']) Object.defineProperty(f, k, { get: () => s[k], set: v => { s[k] = v; }, enumerable: true });
  Object.defineProperty(f, 'decos', { get: () => s.fort.concat(f.mate), set: v => { s.fort = v.filter(d => !d.mate); }, enumerable: true });
  return f;
}

export class Sim {
  constructor(s, on = () => {}) { this.s = s; this.on = on; this.map = s.map || BASE_MAP; this.index(); }
  terrain(x, y) { return (x < 0 || y < 0 || x >= W || y >= H) ? '~' : this.map[y][x]; }
  raw(x, y) { const t = this.terrain(x, y), r = ROLES[this.s.role]; return t === 'w' || t === 'b' ? r.R : t === 't' ? 'wood' : null; }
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
  ev() { return EVENTS[dow(this.s.day) - 1]; }
  railCost() { return 2; }
  railCount() { return this.s.lines.reduce((n, l) => n + l.path.length, 0); }
  outOf(b, to) { return b.k === 'drill' ? this.raw(b.x, b.y) : b.k === 'hq' ? (to && KINDS[to.k]?.in?.[ROLES[this.s.role].Q] ? ROLES[this.s.role].Q : null) : KINDS[b.k]?.out || null; }
  itemOf(l) { return this.outOf(this.byId.get(l.from), this.byId.get(l.to)); }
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
    const d = KINDS[k] || PROPS[k], s = this.s; if (!d.day || s.day > WEEK) return true;
    return s.day > d.day || (s.day === d.day && (d.stage !== 'chal' || s.phase !== 'main'));
  }
  mine(k) { const d = KINDS[k] || PROPS[k]; return !d.role || d.role === this.s.role; }
  // ── 建造 ──
  canPlace(k, x, y) {
    const c = key(x, y), t = this.terrain(x, y); if (this.s.front && (!TOWERS[k] || (y >= H / 2 ? 1 : 0) !== ROLES[this.s.role].side)) return false;
    if (this.cell.has(c) || this.rails.has(c) || this.deco.has(c) || '~#S'.includes(t)) return false;
    const raw = this.raw(x, y); return k === 'drill' ? !!raw : !raw;
  }
  short(k) { // 還缺什麼（金幣或倉庫資源），不缺回傳空字串
    const d = KINDS[k] || PROPS[k], s = this.s; if (s.coins < d.cost) return `還差 ${d.cost - s.coins} 枚金幣`;
    for (const i in d.res) if ((s.stock[i] || 0) < d.res[i]) return `倉庫還差 ${d.res[i] - (s.stock[i] || 0)} 份${ITEMS[i].name}，先運到指揮部`;
    return '';
  }
  place(k, x, y) {
    const deco = PROPS[k], cost = (deco || KINDS[k]).cost, s = this.s;
    if (!this.canPlace(k, x, y) || this.short(k) || !this.unlocked(k) || !this.mine(k)) return null;
    s.coins -= cost; for (const i in deco?.res) s.stock[i] -= deco.res[i];
    const o = { id: s.nid++, k, x, y, paid: cost }; if (TOWERS[k]) o.lv = 0;
    if (deco) s.decos = s.decos.concat(o); else s.b.push(Object.assign(o, { lv: 0, inb: {}, out: 0, p: 0 }));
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
    if (nx < 0 || ny < 0 || nx >= W || ny >= H || own.has(c) || this.cell.has(c) || this.deco.has(c) || '~#'.includes(this.terrain(nx, ny))) return false;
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
    const item = this.outOf(from, to), Q = ITEMS[ROLES[this.s.role].Q].name;
    if (!item) return `指揮部只能把${Q}送去${KINDS[ROLES[this.s.role].xf].name}`;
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
  room(l) { const to = this.byId.get(l.to); return to.k === 'hq' || (to.inb[this.itemOf(l)] || 0) < BUF; }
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
        const f = this.byId.get(l.from), hq = f.k === 'hq', item = this.itemOf(l), to = hq && this.byId.get(l.to);
        const n = Math.min(hq ? Math.min(s.stock[item] || 0, Math.max(0, BUF - (to.inb[item] || 0))) : f.out, this.cap(l));
        if (!n) continue;
        // 同一座工廠接好幾條路時輪流載，太久沒載到的先載
        if (s.lines.some(o => o !== l && o.from === l.from && !o.load && o.pos === 0 && o.wait <= 0 && (o.last || 0) < (l.last || 0) && this.room(o))) continue;
        l.last = s.t;
        if (hq) s.stock[item] -= n; else f.out -= n; l.load = n; l.wait = .4; continue;
      }
      l.pos += l.dir * v * dt;
      if (l.pos >= len) {
        l.pos = len; const to = this.byId.get(l.to), item = this.itemOf(l);
        if (to.k === 'hq') { this.deliver(item, l.load); l.load = 0; }
        else { const n = Math.min(l.load, BUF - (to.inb[item] || 0)); to.inb[item] = (to.inb[item] || 0) + n; l.load -= n; }
        if (l.load <= 0) { l.dir = -1; l.wait = .3; }
      } else if (l.pos <= 0) { l.pos = 0; l.dir = 1; }
    }
  }
  order() {
    const s = this.s, D = ordersOf(s.day, s.role); if (!D) return null;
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
    if (was === 'main') this.startPhase('pick'); else { s.stars.push([s.day, s.tier + 1]); s.bp++; this.startPhase('free'); }
    this.on('order', { was, o });
  }
  nextDay() { // 新的一天。決戰沒打贏就停在第 7 天，不會被跳過
    const s = this.s; if (s.phase === 'raid') return false;
    s.day++; s.sent = 0; s.done = 0; s.raidTry = 0; this.startPhase(dow(s.day) === WEEK ? 'raid' : 'main'); return true;
  }
  // ── 互相幫忙 ──
  send(item, n) { // 只能寄自己基地做的東西；寄出去有金幣謝禮
    const s = this.s, P = ROLES[s.role].P; if (item !== P && item !== 'plank') return null; n = Math.min(n, s.stock[item] || 0); if (n < 1) return null;
    s.stock[item] -= n; s.coins += n * 2; s.sent += n; const g = { id: s.role + s.nid++ + '-' + Math.floor(Math.random() * 1e9), item, n }; s.outbox.push(g); return g;
  }
  receive(g) { const s = this.s; s.got ||= []; if (!ITEMS[g.item] || !(g.n > 0 && g.n <= 999) || s.got.includes(g.id)) return false; s.got.push(g.id); if (s.got.length > 200) s.got.shift(); s.stock[g.item] = (s.stock[g.item] || 0) + g.n; return true; }
  buy() { const s = this.s, Q = ROLES[s.role].Q; if (s.coins < BUY.cost) return false; s.coins -= BUY.cost; s.stock[Q] = (s.stock[Q] || 0) + BUY.n; return true; }
  power() { return powerOf(this.s.front ? this.s.decos.filter(d => !d.mate) : this.s.fort); }
  offline(nights) { // 離線時卡車照跑，最多算兩晚
    const before = { ...this.s.total }, c = this.s.coins, sec = Math.min(2, nights) * NIGHT_SEC;
    for (let i = 0; i < sec * 10; i++) this.step(.1);
    const got = {}; for (const i in this.s.total) { const n = this.s.total[i] - (before[i] || 0); if (n) got[i] = n; }
    return { got, coins: this.s.coins - c };
  }
}
