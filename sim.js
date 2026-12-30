// 前線補給站：玩法核心（不含畫面，可在 node 直接測）
export const W = 14, H = 10; // 決戰地圖的大小；基地和新土地是 20×14
// 原本的 14×10 往右加 6 欄、往下加 4 列，舊存檔的建築位置不用動
const grow = (m, right, down) => m.map((l, i) => l + right[i]).concat(down);
// . 空地  w／b 本基地的主要原料  q 隊友那種原料（只有 1 格）  t 樹林  ~ 池塘  # 岩石  S 指揮部
export const BASE_MAP = grow([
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
], ['..#...', '......', '...tt.', '..ttt.', '...t..', '......', '......', '..#...', '....ww', '...www'], ['..................w.', '....#....tt.........', '.bb.....ttt......~~.', 'bbb......t.q.....~~~']);
// 主基地分區開放：看得到的東西當天都用得上，原料和它的工廠同一天來。r＝[左, 上, 右, 下]
export const ZONES = [
  { day: 1, name: '指揮部', r: [[5, 5, 13, 10]] }, { day: 2, name: '上方礦區', r: [[5, 0, 13, 4]] }, { day: 3, name: '樹林', r: [[14, 0, 19, 6]] },
  { day: 4, name: '隊友的原料', r: [[5, 11, 13, 13], [14, 7, 16, 13]] }, { day: 5, name: '右邊礦區', r: [[17, 7, 19, 13]] }, { day: 6, name: '左邊礦區和樹林', r: [[0, 0, 4, 13]] },
];
const ZONE_DAY = BASE_MAP.map((l, y) => [...l].map((_, x) => ZONES.find(z => z.r.some(([a, b, c, d]) => x >= a && x <= c && y >= b && y <= d)).day));
// 建議位置：k 可以寫 pf（自己的煉製廠）、qf（隊友那種）、big（大煉製廠）、xf（武器工廠）
export const PLOTS = [['pf', 9, 8], ['big', 12, 3], ['lab', 5, 0], ['saw', 15, 5], ['qf', 11, 11], ['xf', 14, 8], ['depot', 14, 11], ['big', 17, 6]];
// 可以開墾的新土地：每塊產的東西不一樣，挖到的都送回同一個倉庫。g 小麥  c 水晶
export const LANDS = {
  farm:   { name: '農場平原', day: 5, coins: 150, res: r => ({ plank: 20 }), rich: 1.3, tip: '農作物很多，可以做軍糧', hq: [1, 6], map: grow([
    '..gggg....gg..', '.ggggg..#.ggg.', '..ggg......gg.', '.....~~.......', '..#..~~~..gg..', '......~...ggg.', '.SS.......gg..', '.SS..ggg......', '....ggggg..t..', '.....ggg..ttt.'], ['...gg.', '..gggg', '...gg.', '.#....', '......', '...tt.', '..ttt.', '...t..', '......', '.ggg..'], ['..#..........ggggg..', '.....tt.......ggg...', '.gg...t....#........', 'gggg................']) },
  mine:   { name: '礦山高地', day: 8, coins: 400, res: r => ({ [r.P]: 60, plank: 20 }), rich: 1.5, tip: '礦產很多，還有水晶可以做晶片', hq: [6, 4], map: grow([
    '.ww..#..#..cc.', 'www....#..cccc', '.ww.#......cc.', '..#..........#', '......SS...#..', '#.....SS......', '..#........ww.', '.cc...#...wwww', 'ccc..#.....ww.', '.cc.....#.....'], ['...#..', '.ww...', 'wwww..', '.ww..#', '......', '...cc.', '..cccc', '...cc.', '#.....', '...ww.'], ['......ww.......wwww.', '..#..wwww...#...ww..', '......ww............', '.cc......#.....#....']) },
  forest: { name: '森林谷', day: 15, coins: 700, res: r => ({ ration: 30, [r.P]: 60 }), rich: 2, tip: '樹又多又大，適合大量做木板', hq: [11, 1], map: grow([
    'ttttt..t......', 'tttttt.....SS.', '.tttt..~~..SS.', '..tt..~~~.....', '.......~...t..', '.tt.......ttt.', 'tttt..#..tttt.', 'ttttt....ttttt', '.ttt..t...ttt.', '..t.......t...'], ['..ttt.', '.ttttt', '..ttt.', '......', '...tt.', '.#.ttt', '....t.', '......', '.ttt..', 'tttttt'], ['..~~..........ttttt.', '.~~~~..tttt.....t...', '..~~..tttttt........', '.......ttt....#.....']) },
  port:   { name: '海港', day: 22, coins: 1200, res: r => ({ chip: 25, plank: 60 }), rich: 1.2, sell: 2, tip: '什麼都有，送到這裡的貨金幣加倍', hq: [6, 6], map: grow([
    '.ww....g...tt.', '.www..ggg..ttt', '..w....gg...t.', '......#.......', '.ww........tt.', '.ww..........t', '......SS......', '......SS......', '~~~~......~~~~', '~~~~~~..~~~~~~'], ['..ww..', '.wwww.', '..ww..', '......', '.ggg..', 'gggggg', '.ggg..', '......', '~~~~~~', '~~~~~~'], ['~~~~~~~..~~~~~~~~~~~', '~~~~~~~..~~~~~~~~~~~', '~~~~~~~~~~~~~~~~~~~~', '~~~~~~~~~~~~~~~~~~~~']) },
};
// 決戰地圖：每週一條新的蜿蜒路線，終點是主堡。同一週的兩個人看到的一樣
const seeded = n => () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const maps = new Map();
export function frontMap(week) {
  if (maps.has(week)) return maps.get(week);
  const rnd = seeded(week * 7919 + 13), GX = 7, GY = 5, want = week === 1 ? [15, 18] : [18, 24]; let nodes = null;
  while (!nodes) { // 在 7×5 的粗格上隨機走、不走回頭路，所以每段路中間都留得下蓋塔的空地
    const end = [4 + Math.floor(rnd() * 3), Math.floor(rnd() * GY)], p = [[0, Math.floor(rnd() * GY)]], used = new Set([p[0] + '']);
    while (p.length <= want[1]) {
      const [x, y] = p[p.length - 1]; if (x === end[0] && y === end[1]) break;
      const o = [[1, 0], [0, 1], [0, -1], [-1, 0]].map(([a, b]) => [x + a, y + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < GX && b < GY && !used.has([a, b] + '') && (p.length + 1 >= want[0] || a !== end[0] || b !== end[1]));
      if (!o.length) break; const n = o[Math.floor(rnd() * o.length)]; used.add(n + ''); p.push(n);
    }
    const l = p[p.length - 1]; if (l[0] === end[0] && l[1] === end[1] && p.length >= want[0]) nodes = p;
  }
  const flipX = week % 2 === 0, hx = nodes[nodes.length - 1][0] * 2, hy = nodes[nodes.length - 1][1] * 2, path = [], inHq = (x, y) => x >= hx && x <= hx + 1 && y >= hy && y <= hy + 1;
  nodes.forEach(([x, y], i) => { const a = nodes[i - 1]; if (a) path.push([a[0] + x, a[1] + y]); path.push([x * 2, y * 2]); });
  while (path.length && inHq(...path[path.length - 1])) path.pop();
  const m = ([x, y]) => [flipX ? W - 1 - x : x, y], P = path.map(m), hq = [flipX ? W - 2 - hx : hx, hy], g = Array.from({ length: H }, () => Array(W).fill('.'));
  P.forEach(([x, y]) => { g[y][x] = 'p'; }); for (let i = 0; i < 4; i++) g[hq[1] + (i >> 1)][hq[0] + i % 2] = 'S';
  for (let i = 0; i < 13; i++) { const x = Math.floor(rnd() * W), y = Math.floor(rnd() * H); if (g[y][x] === '.') g[y][x] = i % 3 ? 't' : '#'; }
  const out = { map: g.map(l => l.join('')), path: P, hq }; maps.set(week, out); return out;
}
export const HQ = { base: [11, 6] };
export const ITEMS = {
  ore:    { name: '礦石', color: 0xe8823f, coin: 1 },
  oil:    { name: '原油', color: 0x3a3550, coin: 1 },
  wood:   { name: '木材', color: 0xa8703f, coin: 1 },
  steel:  { name: '鋼材', color: 0xc3cede, coin: 1 },
  fuel:   { name: '燃料', color: 0xe0483a, coin: 1 },
  plank:  { name: '木板', color: 0xe0b070, coin: 2 },
  ammo:   { name: '彈藥', color: 0xe9b93c, coin: 3 },
  napalm: { name: '燃燒彈', color: 0xff7a2a, coin: 3 },
  grain:  { name: '小麥', color: 0xf2c14e, coin: 1 },
  ration: { name: '軍糧', color: 0x9a7b4a, coin: 3 },
  crystal:{ name: '水晶', color: 0x8fe3ff, coin: 2 },
  chip:   { name: '晶片', color: 0x3fae7a, coin: 5 },
};
export const RAW = ['ore', 'oil', 'wood', 'grain', 'crystal']; // 原料直接送工廠；其他加工品一律先回倉庫
// 兩種基地：自己的原料很多，隊友那種只有 1 格。一個人夠養 1 座兵工廠，想要更多就互相寄
export const ROLES = {
  steel: { name: '鋼鐵基地', R: 'ore', P: 'steel', Q: 'fuel', X: 'ammo', pf: 'smelt', xf: 'arms', small: 'gun', big: 'mortar', top: 'missile', aid: 'bomb' },
  fuel:  { name: '燃料基地', R: 'oil', P: 'fuel', Q: 'steel', X: 'napalm', pf: 'refine', xf: 'chem', small: 'fire', big: 'burn', top: 'tesla', aid: 'ice' },
};
// 產量規則：採集站、工廠、道路都是 1／2／3 級＝每分鐘 20／30／40 份，同等級就剛好。配方全部 1 換 1
// io＝[進來的路, 出去的路]。1 格的小建築一進一出；2×2 的大工廠一次處理兩條
export const RATE = [20, 30, 40], GAP = 6; // 每 6 秒發一台車，1／2／3 級載 2／3／4 份
export const KINDS = {
  drill:  { name: '採集站', cost: 20, desc: '蓋在原料上，自動採收', day: 1, time: 3, io: [0, 1] },
  smelt:  { name: '煉鋼廠', on: ['base', 'mine', 'port'], pf: 'steel', cost: 40, desc: '1 份礦石做 1 份鋼材', day: 1, time: 3, io: [1, 1], in: { ore: 1 }, out: 'steel' },
  refine: { name: '煉油廠', on: ['base', 'mine', 'port'], pf: 'fuel', cost: 40, desc: '1 份原油做 1 桶燃料', day: 1, time: 3, io: [1, 1], in: { oil: 1 }, out: 'fuel' },
  smelt2: { name: '大煉鋼廠', size: 2, on: ['base', 'mine', 'port'], role: 'steel', cost: 100, desc: '同時處理兩座採集站的礦石', day: 2, time: 1.5, io: [2, 2], in: { ore: 1 }, out: 'steel' },
  refine2:{ name: '大煉油廠', size: 2, on: ['base', 'mine', 'port'], role: 'fuel', cost: 100, desc: '同時處理兩座採集站的原油', day: 2, time: 1.5, io: [2, 2], in: { oil: 1 }, out: 'fuel' },
  depot:  { name: '倉庫分站', size: 2, cost: 80, max: 3, desc: '和指揮部共用倉庫，蓋在工廠旁邊收貨、出貨', day: 4 },
  lab:    { name: '研究所', size: 2, on: ['base'], cost: 60, desc: '研發新武器和強化，會用掉倉庫的資源', day: 2 },
  mess:   { name: '軍糧廠', on: ['farm', 'port'], cost: 60, desc: '1 份小麥做 1 份軍糧', day: 1, time: 3, io: [1, 1], in: { grain: 1 }, out: 'ration' },
  fab:    { name: '晶片廠', size: 2, on: ['mine'], cost: 120, desc: '1 份水晶加 1 份基地資源，做 1 片晶片', day: 1, time: 3, io: [2, 1], in: { crystal: 1 }, out: 'chip' },
  saw:    { name: '木工廠', on: ['base', 'forest', 'port', 'farm'], cost: 40, desc: '1 份木材做 1 捆木板', day: 3, time: 3, io: [1, 1], in: { wood: 1 }, out: 'plank' },
  arms:   { name: '兵工廠', size: 2, on: ['base', 'port'], role: 'steel', cost: 80, desc: '1 份鋼材加 1 桶燃料，做 1 箱彈藥', day: 4, time: 3, io: [2, 1], in: { steel: 1, fuel: 1 }, out: 'ammo' },
  chem:   { name: '化工廠', size: 2, on: ['base', 'port'], role: 'fuel', cost: 80, desc: '1 桶燃料加 1 份鋼材，做 1 箱燃燒彈', day: 4, time: 3, io: [2, 1], in: { fuel: 1, steel: 1 }, out: 'napalm' },
};
// 攻擊塔：用金幣和倉庫資源蓋。tech＝要先研發；power 是戰力，每升一級多一半
export const TOWERS = {
  gun:     { name: '機槍塔', role: 'steel', cost: 30, res: { steel: 8 }, day: 1, power: 10, range: 2.3, dmg: 5, every: .33, desc: '射得很快，一次打一隻' },
  fire:    { name: '噴火塔', role: 'fuel', cost: 30, res: { fuel: 8 }, day: 1, power: 10, range: 1.7, dmg: 4.4, every: .25, desc: '射程短，旁邊的殭屍全部燒到' },
  mortar:  { name: '迫擊砲', role: 'steel', cost: 50, res: { steel: 6, ammo: 6 }, tech: 'big', power: 20, range: 3.8, dmg: 26, every: 1.8, splash: 1.1, desc: '射程遠，會炸一片' },
  burn:    { name: '燃燒砲', role: 'fuel', cost: 50, res: { fuel: 6, napalm: 6 }, tech: 'big', power: 20, range: 3.6, dmg: 27, every: 1.8, splash: 1.4, desc: '燒的範圍很大' },
  missile: { name: '飛彈塔', role: 'steel', cost: 120, res: { ammo: 14, plank: 8 }, tech: 'top', power: 45, range: 5.5, dmg: 95, every: 2.4, splash: 1.3, desc: '射程超遠、威力最大' },
  tesla:   { name: '電磁塔', role: 'fuel', cost: 120, res: { napalm: 14, plank: 8 }, tech: 'top', power: 45, range: 3.1, dmg: 36, every: .5, multi: 4, desc: '一次電 4 隻，還會讓牠們變慢' },
  laser:   { name: '雷射塔', cost: 200, res: { chip: 10, plank: 8 }, tech: 'laser', power: 90, range: 4.3, dmg: 70, every: .45, multi: 3, desc: '一次射穿 3 隻，威力驚人' },
  wall:    { name: '拒馬', cost: 10, res: { plank: 3 }, day: 3, power: 3, desc: '放在路上，殭屍經過會變慢' },
};
// 研發：lv 是最高等級，cost(目前等級) 是下一級要花的東西
const up = (o, l, g = 1.45) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.round(v * g ** l)]));
export const TECHS = {
  big:  { name: r => `解鎖${TOWERS[ROLES[r].big].name}`, desc: '第二階武器', lv: 1, coins: 60, time: 45, cost: (r, l) => ({ [r.P]: 20, [r.Q]: 10 }) },
  top:  { name: r => `解鎖${TOWERS[ROLES[r].top].name}`, desc: '第三階武器，威力最強', lv: 1, req: 'big', coins: 200, time: 150, cost: r => ({ [r.X]: 40, [r.Q]: 30, plank: 25 }) },
  laser:{ name: () => '解鎖雷射塔', desc: '第四階武器，要用礦山的晶片', lv: 1, req: 'top', coins: 400, time: 200, cost: r => ({ chip: 30, [r.X]: 40, ration: 20 }) },
  dmg:  { name: () => '火力強化', desc: '所有攻擊塔傷害 +15%', lv: 12, coins: 40, time: 60, cost: (r, l) => up({ [r.P]: 20, [r.X]: l ? 8 : 0, chip: l > 4 ? 2 : 0 }, l) },
  spd:  { name: () => '快速裝填', desc: '所有攻擊塔射速 +10%', lv: 8, coins: 40, time: 60, cost: (r, l) => up({ [r.Q]: 15, plank: 6, ration: l > 2 ? 4 : 0 }, l) },
  rng:  { name: () => '遠程瞄準', desc: '所有攻擊塔射程 +8%', lv: 4, coins: 50, time: 60, cost: (r, l) => up({ plank: 15, [r.P]: 10 }, l, 1.7) },
  prod: { name: () => '自動化生產', desc: '採集、加工、運送全部快 12%', lv: 6, coins: 40, time: 45, cost: (r, l) => up({ [r.P]: 15, plank: l ? 10 : 0 }, l) },
  hq:   { name: () => '主堡加固', desc: '主堡耐久 +3', lv: 6, coins: 40, time: 45, cost: (r, l) => up({ plank: 12 }, l) },
};
export const WALL_MAX = 5; // 最多 5 個拒馬算戰力，避免只蓋拒馬
export const DECOS = { tree: { name: '櫻花樹', cost: 15 }, lamp: { name: '探照燈', cost: 12 }, bench: { name: '野餐桌', cost: 15 } };
export const PROPS = { ...TOWERS, ...DECOS };
export const PERKS = {
  speed: { name: '渦輪引擎', desc: '採集、加工、運送全部快 10%' },
  cap:   { name: '大貨斗', desc: '送到倉庫的貨，金幣多 20%' },
  fast:  { name: '上油齒輪', desc: '採集、加工、運送全部快 10%' },
  crop:  { name: '強力鑽頭', desc: '採集、加工、運送全部快 10%' },
  cat:   { name: '軍貓', desc: '在基地散步的橘貓' },
  peng:  { name: '企鵝二等兵', desc: '搖搖晃晃巡邏' },
  fox:   { name: '狐狸斥候', desc: '在基地到處跑' },
};
export const EVENTS = [
  { name: '建立據點', desc: '先把原料運回指揮部，準備開始生產。' },
  { name: '道路乾燥', desc: '採集、加工、運送全部快 20%。', all: 1.2 },
  { name: '伐木日', desc: '採集、加工、運送全部快 20%。', all: 1.2 },
  { name: '聯合生產', desc: '新武器要用兩種資源。自己能做一點，互相寄就能做更多。' },
  { name: '好天氣', desc: '採集、加工、運送全部快 30%，趕快囤資源。', all: 1.3 },
  { name: '最後準備', desc: '明天殭屍就到了，把戰力補滿。全部快 20%。', all: 1.2 },
  { name: '殭屍來襲', desc: '今天是決戰日。' },
];
export const WEEK = 7, weekOf = d => Math.ceil(d / WEEK), dow = d => (d - 1) % WEEK + 1;
// 每天結束前要有的戰力（每人），第 7 天開打
const POWER = [10, 30, 60, 110, 170, 240, 240], SEND = [0, 10, 10, 15, 20, 20, 0], LAB = [0, 1, 0, 1, 0, 1, 0];
export const labGoal = d => LAB[dow(d) - 1];
const GROW = .5, wk = w => 1 + GROW * (w - 1);
export const powerGoal = d => { const w = weekOf(d), k = dow(d); return Math.round((w === 1 ? POWER[k - 1] : k > 5 ? 240 * wk(w) : 240 * (wk(w - 1) * .6 + (wk(w) - wk(w - 1) * .6) * k / 6)) / 5) * 5; };
export const raidGoal = d => powerGoal(weekOf(d) * WEEK);
export const sendGoal = d => SEND[dow(d) - 1];
export const daysLeft = d => WEEK - dow(d);
export function ordersOf(day, role) {
  const { R, P, X } = ROLES[role], n = i => ITEMS[i].name, w = weekOf(day), m = 1 + .25 * Math.min(4, w - 1), q = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.round(v * m)]));
  const pf = KINDS[ROLES[role].pf].name, xf = KINDS[ROLES[role].xf].name, T = (c, ...a) => a.map((x, i) => ({ need: dow(day) === 2 || dow(day) === 4 || dow(day) === 6 ? x.need : q(x.need), coins: c + i * 10 }));
  return [
    { main: w > 1 ? { title: '重新補貨', text: `把${n(P)}運到指揮部`, need: q({ [P]: 20 }), coins: 80 } : { title: '第一車補給', text: `採${n(R)}，送到${pf}做成${n(P)}，再送到指揮部`, need: { [P]: 12 }, coins: 60 },
      chal: { title: `${n(P)}急件`, text: `再送更多${n(P)}到指揮部`, type: 'count', tiers: T(50, { need: { [P]: 20 } }, { need: { [P]: 30 } }, { need: { [P]: 40 } }) } },
    { main: { title: '囤積資源', text: `運${n(P)}回來，蓋攻擊塔和寄給隊友都要用`, need: q({ [P]: 25 }), coins: 70 },
      chal: { title: '加速生產', text: `2 分鐘內送到這麼多${n(P)}。多蓋採集站和工廠會更快，沒趕上可以一直試`, type: 'rate', tiers: T(60, { need: { [P]: 20 } }, { need: { [P]: 32 } }, { need: { [P]: 50 } }) } },
    { main: { title: '加強工事', text: '木材先送到木工廠，做成木板再送到指揮部', need: q({ plank: 20 }), coins: 80 },
      chal: { title: '雙線運補', text: '兩種貨都送到指揮部，數量都要夠', type: 'count', tiers: T(70, { need: { [P]: 15, plank: 10 } }, { need: { [P]: 25, plank: 16 } }, { need: { [P]: 35, plank: 24 } }) } },
    { main: { title: '開始造新武器', text: `${xf}要${n(P)}和${n(ROLES[role].Q)}。從指揮部拖兩條路過去，再拖一條回來`, need: q({ [X]: 12 }), coins: 100 },
      chal: { title: '緊急運補', text: `2 分鐘內送到這麼多${n(X)}。沒趕上不會輸，可以一直試`, type: 'rate', tiers: T(80, { need: { [X]: 10 } }, { need: { [X]: 20 } }, { need: { [X]: 32 } }) } },
    { main: { title: '備戰物資', text: '兩種貨都送到指揮部', need: q({ plank: 15, [X]: 15 }), coins: 110 },
      chal: { title: '全面生產', text: '三種貨都送到指揮部，數量都要夠', type: 'count', tiers: T(90, { need: { [P]: 12, plank: 10, [X]: 10 } }, { need: { [P]: 20, plank: 15, [X]: 15 } }, { need: { [P]: 28, plank: 22, [X]: 22 } }) } },
    { main: { title: '決戰儲備', text: '三種貨都送到指揮部，明天就要用', need: q({ [P]: 20, plank: 15, [X]: 20 }), coins: 130 },
      chal: { title: '全線動員', text: '2 分鐘內三種貨都送夠。沒趕上不會輸，可以一直試', type: 'rate', tiers: T(100, { need: { [P]: 10, plank: 10, [X]: 10 } }, { need: { [P]: 18, plank: 18, [X]: 18 } }, { need: { [P]: 30, plank: 30, [X]: 30 } }) } },
    null,
  ][dow(day) - 1];
}
const RAID_X = w => 7.2 + 8.5 * (w - 1) + 2.7 * (w - 1) ** 2;
const RAIDS = [['殭屍王來襲', 'king'], ['飛毛腿來襲', 'racer'], ['瘋狂博士來襲', 'doctor']];
export const raidOf = w => { const [name, boss] = RAIDS[(w - 1) % 3], n = v => Math.round(v * 1.5 * (1 + .06 * (w - 1))); return { name, boss, hp: 20, coins: 200, x: RAID_X(w),
  waves: [[['walk', n(8)]], [['run', n(9)]], [['walk', n(10)], ['big', 2]], [['run', n(8)], ['walk', n(8)]], [['big', n(5)], ['walk', n(8)]], [['walk', n(10)], ['run', n(6)], [boss, 1]]] }; };
// ── 每日突襲：每天一種主要敵人，剋牠的塔不一樣 ──
export const FOES = {
  walk:   { name: '殭屍小隊', x: 14, n: 10, tip: () => '普通殭屍，任何塔都有效' },
  run:    { name: '飛奔殭屍', x: 7.5, n: 10, tip: () => '跑得很快，塔蓋在轉彎的地方可以打比較久，拒馬也能擋' },
  mini:   { name: '小鬼大軍', x: 12, n: 20, tip: r => `數量很多，會打一整片的${TOWERS[ROLES[r].big].name}最有效` },
  shield: { name: '盾牌殭屍', x: 7.5, n: 8, tip: r => `${TOWERS[ROLES[r].small].name}只剩一半傷害，用${TOWERS[ROLES[r].big].name}或裝「破甲彈」` },
  fly:    { name: '飛行殭屍', x: 4.8, n: 10, tip: r => `${TOWERS[ROLES[r].big].name}打不到牠，用${TOWERS[ROLES[r].small].name}或裝「對空彈」` },
  split:  { name: '分裂殭屍', x: 6, n: 8, tip: () => '打倒後會變成兩隻小鬼，要早一點打倒牠' },
};
export function foesOf(day) { // 每週六種都會出現一次；第 2 週起順序打亂，還會混第二種
  const w = weekOf(day), i = Math.min(5, dow(day) - 1), l = Object.keys(FOES); if (w === 1) return [l[i], i ? l[i - 1] : 'walk'];
  const r = seeded(w * 131 + 7); for (let j = 5; j > 0; j--) { const k = Math.floor(r() * (j + 1)); [l[j], l[k]] = [l[k], l[j]]; } return [l[i], l[(i + 1) % 6]];
}
export const dropMod = s => s.mod?.day === s.day ? DROPS[s.mod.k] : {};
export function skirOf(s) {
  const [a, b] = foesOf(s.day), m = dropMod(s), n = FOES[a].n, w = weekOf(s.day), few = s.day === 1 ? .5 : 1, q = v => Math.max(1, Math.round(v * few));
  return { daily: true, day: s.day, name: `${FOES[a].name}突襲`, foe: a, hp: 5 + (m.hp || 0), coins: 30 + 10 * w, x: SKIR_X(s.day, a, s.role) * (m.foe || 1), waves: [[[a, q(n * .4)]], [[b, q(FOES[b].n * .3)], [a, q(n * .6)]]] };
}
// 強度＝當天戰力目標 × 每種敵人的係數；用 _tmp/bot.mjs 校準：大小塔混搭守得住，只蓋被剋的塔會輸
const SKIR_X = (d, foe, role) => powerGoal(d) / 100 * FOES[foe].x * (role === 'fuel' ? 1.35 : 1) * Math.min(1.4, 1 + .2 * Math.max(0, weekOf(d) - 2));
// ── 改造零件：一座塔裝一個，兩個一樣的可以合成下一級 ──
export const PARTS = {
  ice:    { name: '冰凍彈', icon: 'ice', color: 0x9fe0ff, desc: l => `打中會變慢 ${[1, 1.6, 2.4][l]} 秒`, slow: [1, 1.6, 2.4] },
  twin:   { name: '雙管', icon: 'twin', color: 0xffc94d, desc: l => `射速 +${[25, 40, 60][l]}%`, rate: [.25, .4, .6] },
  blast:  { name: '爆炸彈', icon: 'bomb', color: 0xff8a2a, desc: () => '一次打到更多殭屍', area: [1, 2, 3] },
  chain:  { name: '連鎖閃電', icon: 'power', color: 0xb58cff, desc: l => `會跳到旁邊另一隻，傷害 ${[40, 60, 80][l]}%`, hop: [.4, .6, .8] },
  scope:  { name: '長程瞄準鏡', icon: 'far', color: 0x4fc38a, desc: l => `射程 +${[15, 25, 35][l]}%`, far: [.15, .25, .35] },
  pierce: { name: '破甲彈', icon: 'pierce', color: 0xd9583f, desc: l => `傷害 +${[15, 25, 40][l]}%，盾牌擋不住`, dmg: [.15, .25, .4] },
  air:    { name: '對空彈', icon: 'air', color: 0xffffff, desc: l => `打得到飛行殭屍，對牠傷害 ×${[2, 2.5, 3][l]}`, sky: [2, 2.5, 3] },
};
export const partName = p => `${PARTS[p.k].name} ${p.lv + 1} 級`;
export const okPart = p => p && PARTS[p.k] && [0, 1, 2].includes(p.lv) ? { k: p.k, lv: p.lv } : undefined;
export function addPart(s, k, lv = 0) { s.parts ||= {}; (s.parts[k] ||= [0, 0, 0])[lv]++; return { k, lv }; }
export function lootPart(s, lv = 0) { // 先給還沒有的，再隨機
  const own = new Set([...Object.keys(s.parts || {}), ...s.fort.concat(s.store).map(d => d.part?.k)]), l = Object.keys(PARTS), fresh = l.filter(k => !own.has(k)), from = fresh.length ? fresh : l; return addPart(s, from[Math.floor(Math.random() * from.length)], lv);
}
export function mergePart(s, k, lv) { const p = s.parts?.[k]; if (!p || lv > 1 || p[lv] < 2) return null; p[lv] -= 2; return addPart(s, k, lv + 1); }
export function fitPart(s, d, k, lv) { // 裝上；原本的零件會拿回來。k 空白＝拆下
  if (!TOWERS[d.k]?.range || (k && !(s.parts?.[k]?.[lv] > 0))) return false; if (d.part) addPart(s, d.part.k, d.part.lv); delete d.part; if (k) { s.parts[k][lv]--; d.part = { k, lv }; } return true;
}
// ── 空投三選一：safe 沒有代價，其他的會讓突襲變難 ──
export const DROPS = {
  tower: { name: '免費攻擊塔', icon: 'gun', safe: 1, desc: s => `拿一座${TOWERS[dropTower(s)].name}，收進庫存` },
  cash:  { name: '軍費', icon: 'coin', safe: 1, desc: s => `拿 ${dropCash(s)} 金幣` },
  goods: { name: '隊友物資', icon: 'mate', safe: 1, desc: s => `拿 30 份${ITEMS[ROLES[s.role].Q].name}` },
  guard: { name: '援軍駐守', icon: 'castle', safe: 1, hp: 8, desc: () => '今天突襲，主堡耐久 +8' },
  rush:  { name: '全力趕工', icon: 'speed', make: 2, foe: 1.25, desc: () => '今天產量加倍，但突襲的殭屍強 25%' },
  loot:  { name: '懸賞突襲', icon: 'crate', parts: 1, foe: 1.25, desc: () => '守住多拿 1 個零件，但殭屍強 25%' },
  elite: { name: '菁英突襲', icon: 'star', lv: 1, foe: 1.5, desc: () => '守住改拿 2 級零件，但殭屍強 50%' },
};
const dropTower = s => ROLES[s.role][s.tech.big ? 'big' : 'small'], dropCash = s => 50 + 20 * weekOf(s.day);
export function dropsOf(s) { // 每天固定兩個安全、一個冒險，重開不會變
  const r = seeded(s.day * 977 + (s.role === 'steel' ? 1 : 2)), pick = (l, n) => { const o = []; while (o.length < n) o.push(l.splice(Math.floor(r() * l.length), 1)[0]); return o; }, K = Object.keys(DROPS); return [...pick(K.filter(k => DROPS[k].safe), 2), ...pick(K.filter(k => !DROPS[k].safe), 1)];
}
export const dropReady = s => s.day > 1 && dow(s.day) < WEEK && s.mod?.day !== s.day;
export function takeDrop(s, k) {
  if (!dropReady(s) || !dropsOf(s).includes(k)) return false; s.mod = { day: s.day, k };
  if (k === 'tower') s.store = s.store.concat({ id: s.nid++, k: dropTower(s), x: 0, y: 0, lv: 0, paid: 0 }); if (k === 'cash') s.coins += dropCash(s); if (k === 'goods') { const Q = ROLES[s.role].Q; s.stock[Q] = (s.stock[Q] || 0) + 30; } return true;
}
export const techMul = (t = {}) => (1 + .15 * (t.dmg || 0)) * (1 + .1 * (t.spd || 0)) * (1 + .04 * (t.rng || 0));
export const powerOf = (fort, tech) => { let w = 0, p = 0; for (const d of fort) { const t = TOWERS[d.k]; if (!t) continue; if (d.k === 'wall') { if (++w <= WALL_MAX) p += 3; continue; } p += t.power * (1 + .5 * (d.lv || 0)) * (d.part ? 1.1 + .1 * d.part.lv : 1) * techMul(tech); } return Math.round(p); };
export const BUY = { n: 10, cost: 40 };
export const NIGHT_SEC = 150, RATE_WIN = 120, BUF = 8;
const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export const key = (x, y) => x + ',' + y;
export function newState(role = 'steel') {
  return { v: 3, flow: 1, role, coins: 110, nid: 2, day: 1, phase: 'main', tier: 0, prog: {}, recent: [], t: 0,
    b: [{ id: 1, k: 'hq', x: HQ.base[0], y: HQ.base[1] }], lines: [], decos: [], fort: [], perks: [], stars: [], bp: 0, stock: {}, raidTry: 0,
    inbox: [], outbox: [], sent: 0, done: 0, wins: 0, lands: [], store: [], tech: {}, lab: null, labbed: 0, date: '', active: 0, closed: false, log: [], total: {}, parts: {}, mod: null, won: 0, tries: 0 };
}
// 舊存檔換成新的產量規則：道路升到和兩頭的機器同級，不會變慢；已經接好的路全部保留
function reflow(s) {
  if (s.flow) return; s.flow = 1; const R = ROLES[s.role];
  for (const g of [s, ...s.lands]) for (const l of g.lines) {
    const f = g.b.find(b => b.id === l.from), t = g.b.find(b => b.id === l.to); if (!f || !t) continue;
    if (isHq(f)) l.item = t.k === 'fab' ? R.P : R.Q; l.cars = Math.max(l.cars || 0, isHq(f) ? t.lv || 0 : f.lv || 0);
    l.run = l.load > 0 && l.dir === 1 ? [{ p: l.pos, n: l.load }] : []; l.wait = 0; delete l.pos; delete l.dir; delete l.load;
  }
}
export function migrate(s) { // 舊存檔：攻擊塔收進庫存重新擺，望遠鏡、穿甲彈換成研發等級
  if (s) { s.lands ||= []; reflow(s); } if (s?.v !== 2) return s; Object.assign(s, { v: 3, store: s.fort || [], fort: [], tech: {}, lab: null, labbed: 0 }); if (s.day > 4) s.tech.big = 1;
  for (const [p, t] of [['power', 'dmg'], ['far', 'rng']]) if (s.perks.includes(p)) { s.perks = s.perks.filter(x => x !== p); s.tech[t] = 1; } return s;
}
// 新土地的狀態：建築和道路分開，其他（金幣、倉庫、訂單、研發）都共用
export function landState(s, land) { const own = ['id', 'b', 'lines', 'decos']; return new Proxy(s, { get: (t, k) => k === 'land' ? land.id : own.includes(k) ? land[k] : t[k], set: (t, k, v) => { (own.includes(k) ? land : t)[k] = v; return true; } }); }
export const newLand = (id, nid) => ({ id, b: [{ id: nid, k: 'hq', x: LANDS[id].hq[0], y: LANDS[id].hq[1] }], lines: [], decos: [] });
// 決戰地圖的狀態：塔分開放，但金幣、倉庫、研發都和基地共用
export function frontState(s, week = weekOf(s.day)) {
  const m = frontMap(week), f = { front: true, week, map: m.map, path: m.path, lines: [], b: [{ id: -1, k: 'hq', x: m.hq[0], y: m.hq[1] }], mate: [], mateTech: {} };
  for (const k of ['coins', 'nid', 'stock', 'perks', 'day', 'phase', 'role', 'raidTry', 'total', 'tech', 'store', 'parts', 'mod']) Object.defineProperty(f, k, { get: () => s[k], set: v => { s[k] = v; }, enumerable: true });
  Object.defineProperty(f, 'decos', { get: () => s.fort.concat(f.mate), set: v => { s.fort = v.filter(d => !d.mate); }, enumerable: true });
  return f;
}
// 幫機器人找位置：每座塔放在打得到最多路的空格
export function autoPlace(list, sim) {
  const used = new Set(), P = sim.s.path, out = [], free = (x, y) => !used.has(key(x, y)) && sim.terrain(x, y) === '.' && !sim.deco.has(key(x, y));
  let wi = 0; for (const d of list) {
    let best = null; if (d.k === 'wall') { for (let i = Math.floor(P.length * .45) + wi; i < P.length; i++) if (!used.has(key(...P[i])) && !sim.deco.has(key(...P[i]))) { best = P[i]; wi += 2; break; } }
    else { const R = TOWERS[d.k].range; let bs = -1; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (free(x, y)) { const v = P.reduce((n, [a, b]) => n + (Math.hypot(a - x, b - y) <= R ? 1 : 0), 0); if (v > bs) { bs = v; best = [x, y]; } } }
    if (best) { used.add(key(...best)); out.push({ ...d, x: best[0], y: best[1] }); }
  } return out;
}

// 佔幾格：記在建築自己身上（n），舊存檔的小建築維持 1 格
export const sizeOf = b => b.k === 'hq' ? 2 : b.n || 1;
export const isHq = b => b.k === 'hq' || b.k === 'depot';
export class Sim {
  constructor(s, on = () => {}) { this.s = s; this.on = on; this.land = s.front ? 'front' : s.land || 'base'; this.L = LANDS[this.land]; this.map = s.map || this.L?.map || BASE_MAP; this.w = this.map[0].length; this.h = this.map.length; this.subs = []; this.index();
    if (this.land === 'base') this.subs = (s.lands || []).map(l => this.sub(l)); }
  sub(l) { const g = new Sim(landState(this.s, l), this.on); g.main = this; return g; }
  terrain(x, y) { return (x < 0 || y < 0 || x >= this.w || y >= this.h) ? '~' : this.map[y][x]; }
  open(x, y) { return this.land !== 'base' || this.s.day >= (ZONE_DAY[y]?.[x] || 0); }
  // 還空著的建議位置
  plots() { const R = ROLES[this.s.role], K = { pf: R.pf, big: R.pf + '2', xf: R.xf, qf: R.pf === 'smelt' ? 'refine' : 'smelt' }; return this.land !== 'base' ? [] : PLOTS.map(([k, x, y]) => ({ k: K[k] || k, x, y })).filter(p => this.unlocked(p.k) && !(p.k === 'lab' && this.s.b.some(b => b.k === 'lab')) && this.canPlace(p.k, p.x, p.y)); }
  raw(x, y) { const t = this.terrain(x, y), r = ROLES[this.s.role]; if (this.s.front) return null; return t === 'w' || t === 'b' ? r.R : t === 'q' ? ROLES[r === ROLES.steel ? 'fuel' : 'steel'].R : t === 't' ? 'wood' : t === 'g' ? 'grain' : t === 'c' ? 'crystal' : null; }
  index() {
    this.cell = new Map(); this.rails = new Map(); this.byId = new Map();
    for (const b of this.s.b) {
      this.byId.set(b.id, b); if (b === this.hold) continue; // 正在搬家的建築先不佔位置
      for (const c of this.cells(b)) this.cell.set(key(...c), b);
    }
    this.deco = new Map(this.s.decos.map(d => [key(d.x, d.y), d]));
    for (const l of this.s.lines) if (!this.hold || (l.from !== this.hold.id && l.to !== this.hold.id)) this.addRails(l);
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
  outOf(b, to) { return b.k === 'drill' ? this.raw(b.x, b.y) : isHq(b) ? this.supply(to) : KINDS[b.k]?.out || null; }
  need(k) { const d = KINDS[k]; return k === 'fab' ? { crystal: 1, [ROLES[this.s.role].P]: 1 } : d.in; } // 晶片廠要用自己基地的資源
  // 倉庫可以出哪一種貨給這座工廠：還沒接到的加工品，一條路運一種
  supply(to) { const n = to && !isHq(to) && this.need(to.k); return n && Object.keys(n).find(i => !RAW.includes(i) && !this.s.lines.some(l => l.to === to.id && this.itemOf(l) === i)) || null; }
  takes(to) { return !isHq(to) && Object.keys(this.need(to.k) || {}).some(i => !RAW.includes(i)); }
  itemOf(l) { return l.item || this.outOf(this.byId.get(l.from), this.byId.get(l.to)); }
  accepts(b, item) { return isHq(b) || !!this.need(b.k)?.[item]; }
// 加速一律乘在整塊土地上（採集、加工、卡車一起），所以同等級永遠剛好
  boost() { let k = (this.L?.rich || 1) * (dropMod(this.s).make || 1) * (this.ev().all || 1) * (1 + .12 * (this.s.tech?.prod || 0)); for (const p of ['speed', 'fast', 'crop']) if (this.has(p)) k *= 1.1; return k; }
  speed() { return 2 * this.boost(); }
  cap(l) { return 2 + (l.cars || 0); }
  time(b) { return KINDS[b.k].time / (1 + .5 * (b.lv || 0)); }
  buf(b) { return KINDS[b.k].time < 3 ? BUF * 2 : BUF; }
  // 每分鐘做幾份、每分鐘最多運幾份（和路長無關）
  perMin(b) { return Math.round(60 / this.time(b) * this.boost()); }
  haul(l) { return Math.round(RATE[l.cars || 0] * this.boost()); }
  ins(b) { return this.s.lines.filter(l => l.to === b.id); }
  outs(b) { return this.s.lines.filter(l => l.from === b.id); }
  stuck(b) { // 工廠卡在哪裡
    const need = this.need(b.k); if (b.out >= this.buf(b)) return 'out'; if (need && !b.busy) for (const i in need) if ((b.inb[i] || 0) < need[i]) return 'in'; return '';
  }
  dayOf(k) { const d = KINDS[k] || PROPS[k]; return d.pf && d.pf !== ROLES[this.s.role].P ? 4 : d.day; } // 隊友那種煉製廠第 4 天才送來
  unlocked(k) {
    const d = KINDS[k] || PROPS[k], s = this.s; if (d.tech) return !!s.tech[d.tech]; const D = this.dayOf(k); if (!D || s.day > WEEK) return true;
    return s.day >= D;
  }
  mine(k) { const d = KINDS[k] || PROPS[k]; return (!d.role || d.role === this.s.role) && (!d.pf || d.pf === ROLES[this.s.role].P || this.land === 'base') && (!d.on || this.s.front || d.on.includes(this.land)); }
  // ── 建造 ──
  spotOk(k, x, y) {
    const c = key(x, y), t = this.terrain(x, y); if (this.s.front) return !!TOWERS[k] && !this.deco.has(c) && t === (k === 'wall' ? 'p' : '.');
    if (this.cell.has(c) || this.rails.has(c) || this.deco.has(c) || '~#S'.includes(t) || !this.open(x, y)) return false;
    const raw = this.raw(x, y); return k === 'drill' ? !!raw : !raw;
  }
  blocked(k, x, y) { // 這樣蓋不行的原因：'spot' 格子不能用、'near' 離別的建築太近
    const n = KINDS[k]?.size || 1; for (let i = 0; i < n * n; i++) if (!this.spotOk(k, x + i % n, y + (i / n | 0))) return 'spot';
    if (KINDS[k]) for (let b = y - 1; b <= y + n; b++) for (let a = x - 1; a <= x + n; a++) if (this.cell.has(key(a, b))) return 'near';
    return '';
  }
  // 兩座建築之間最短的路
  best(a, b) { let m = null; for (const c of this.cells(b)) { const r = this.extend(a, [], ...c, 60); if (r?.done && (!m || r.path.length < m.path.length)) m = r; } return m; }
  lift(b) { this.hold = b; this.index(); }
  // 搬家：免費、等級保留，原本的路自動重接。接不通的退錢，回傳幾條沒接上
  move(b, x, y) {
    this.lift(b); if (!this.canPlace(b.k, x, y)) { this.lift(null); return null; }
    const s = this.s, old = s.lines.filter(l => l.from === b.id || l.to === b.id).sort((p, q) => p.path.length - q.path.length); s.lines = s.lines.filter(l => !old.includes(l)); if (this.raw(b.x, b.y) !== this.raw(x, y)) { b.out = 0; b.p = 0; }
    b.x = x; b.y = y; this.lift(null); let lost = 0;
    for (const l of old) {
      const f = this.byId.get(l.from), t = this.byId.get(l.to), hubs = c => isHq(c) && c !== b ? [c, ...s.b.filter(o => isHq(o) && o !== c)] : [c]; let n = null;
      for (const p of hubs(f)) for (const q of hubs(t)) if (!n && p !== q && !this.lineError(p, q)) { const r = this.best(p, q); if (r) { s.coins += r.path.length * this.railCost(); n = this.addLine(p, q, r.path, r.z); } }
      if (n) Object.assign(n, { cars: l.cars, paid: l.paid, off: l.off, item: isHq(f) ? l.item : n.item }); else { s.coins += l.paid; lost++; }
    } return { lost, n: old.length };
  }
  canPlace(k, x, y) { return !this.blocked(k, x, y); }
  fit(k, x, y) { // 點到的格子算在建築裡面就好，自動找放得下的位置
    const n = KINDS[k]?.size || 1; for (const [a, b] of n === 2 ? [[0, 0], [1, 0], [0, 1], [1, 1]] : [[0, 0]]) if (this.canPlace(k, x - a, y - b)) return [x - a, y - b]; return null;
  }
  short(k) { // 還缺什麼（金幣或倉庫資源），不缺回傳空字串
    const d = KINDS[k] || PROPS[k], s = this.s; if (this.stored(k)) return ''; if (d.max && s.b.filter(b => b.k === k).length >= d.max) return `每塊土地最多 ${d.max} 座${d.name}`; if (s.coins < d.cost) return `還差 ${d.cost - s.coins} 枚金幣`;
    for (const i in d.res) if ((s.stock[i] || 0) < d.res[i]) return `倉庫還差 ${d.res[i] - (s.stock[i] || 0)} 份${ITEMS[i].name}，先運到指揮部`;
    return '';
  }
  stored(k) { return this.s.front ? this.s.store.filter(d => d.k === k).length : 0; }
  place(k, x, y) {
    const deco = PROPS[k], cost = (deco || KINDS[k]).cost, s = this.s;
    if (!this.canPlace(k, x, y) || this.short(k) || !this.unlocked(k) || !this.mine(k)) return null;
    if (this.stored(k)) { // 庫存裡有就免費拿出來擺，先拿等級高的
      const o = s.store.filter(d => d.k === k).sort((a, b) => (b.lv || 0) - (a.lv || 0) || !!b.part - !!a.part)[0]; s.store = s.store.filter(d => d !== o); Object.assign(o, { x, y }); delete o.mate; s.decos = s.decos.concat(o); this.index(); return o;
    }
    s.coins -= cost; for (const i in deco?.res) s.stock[i] -= deco.res[i];
    const o = { id: s.nid++, k, x, y, paid: cost }; if (TOWERS[k]) o.lv = 0; if (KINDS[k]?.size) o.n = KINDS[k].size;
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
  stow(o) { this.s.decos = this.s.decos.filter(d => d !== o); this.s.store = this.s.store.concat(o); this.index(); }
  refund(o) { // 拆除：全額退費，相連的補給路一起退
    let r = o.paid;
    if (o.k && !PROPS[o.k]) for (const l of this.s.lines) if (l.from === o.id || l.to === o.id) r += l.paid;
    return r;
  }
  remove(o) {
    const s = this.s; s.coins += this.refund(o);
    if (o.path) s.lines = s.lines.filter(l => l !== o);
    else if (PROPS[o.k]) { if (o.part) addPart(s, o.part.k, o.part.lv); s.decos = s.decos.filter(d => d !== o); for (const i in PROPS[o.k].res) s.stock[i] = (s.stock[i] || 0) + PROPS[o.k].res[i]; }
    else { s.b = s.b.filter(b => b !== o); s.lines = s.lines.filter(l => l.from !== o.id && l.to !== o.id); }
    this.index();
  }
  // 從 (x,y) 往方向 d 走一步，能不能鋪道路；dIn 是走進 (x,y) 的方向（起點為 null）
  stepOk(x, y, dIn, d, own) {
    const nx = x + d[0], ny = y + d[1], here = own.has(key(x, y)) ? null : this.rails.get(key(x, y));
    if (here && dIn && (dIn[0] !== d[0] || dIn[1] !== d[1])) return false; // 交叉點只能直走
    const c = key(nx, ny);
    if (nx < 0 || ny < 0 || nx >= this.w || ny >= this.h || own.has(c) || this.cell.has(c) || this.deco.has(c) || '~#'.includes(this.terrain(nx, ny)) || !this.open(nx, ny)) return false;
    const r = this.rails.get(c);
    if (!r) return true;
    if (r.length > 1) return false;
    const { in: i, out: o } = r[0];
    return i[0] === o[0] && i[1] === o[1] && i[0] * d[0] + i[1] * d[1] === 0; // 只能垂直穿過直軌
  }
  // 從目前路徑尾端接到 (tx,ty)；target 是建築時走到它旁邊
  extend(from, path, tx, ty, max = 20) {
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
  cells(b) { return sizeOf(b) === 2 ? [0, 1, 2, 3].map(i => [b.x + i % 2, b.y + (i >> 1)]) : [[b.x, b.y]]; }
  touch(b, x, y) { return this.cells(b).find(c => Math.abs(c[0] - x) + Math.abs(c[1] - y) === 1); }
  full(from) { return !isHq(from) && this.outs(from).length >= KINDS[from.k].io[1]; }
  lineError(from, to) {
    const item = this.outOf(from, to), hub = this.main ? '運輸站' : '指揮部', T = KINDS[to.k];
    if (isHq(from)) return isHq(to) ? '倉庫之間共用存貨，不用接路' : item ? '' : this.takes(to) ? `${T.name}要的加工品都接好了` : `${T.name || '這裡'}不用從倉庫拿東西`;
    if (!item) return '研究所不用接路，會直接用倉庫的資源';
    if (!this.accepts(to, item)) return `${T.name}不收${ITEMS[item].name}`;
    if (!isHq(to) && !RAW.includes(item)) return `${ITEMS[item].name}要先送回${hub}或倉庫分站，再從那裡接路到${T.name}`;
    if (this.full(from)) return `${KINDS[from.k].name}只能接 ${KINDS[from.k].io[1]} 條出去的路`;
    if (!isHq(to)) { const n = this.ins(to).filter(l => this.itemOf(l) === item).length, m = T.io[0] / Object.keys(this.need(to.k)).length; if (n >= m) return `${T.name}只能接 ${m} 條${ITEMS[item].name}的路${m === 1 && T.size !== 2 ? '。兩座採集站要接大工廠，或再蓋一座' : ''}`; }
    return '';
  }
  addLine(from, to, path, z) {
    if (this.lineError(from, to) || !path.length) return null;
    const cost = path.length * this.railCost(); if (this.s.coins < cost) return null;
    if (new Set(path.map(p => key(...p))).size !== path.length) return null;
    this.s.coins -= cost;
    const l = { id: this.s.nid++, from: from.id, to: to.id, path, a: this.touch(from, ...path[0]), z: z || this.touch(to, ...path[path.length - 1]),
      item: this.outOf(from, to), cars: 0, paid: cost, run: [], wait: 0 };
    this.s.lines.push(l); this.index(); return l;
  }
// 下一站收得下嗎：庫存＋路上的貨。路越長，路上的貨越多，所以上限跟著放寬，長路才不會變慢
  room(l, n = this.cap(l)) {
    const to = this.byId.get(l.to); if (isHq(to)) return true;
    return (to.inb[this.itemOf(l)] || 0) + l.run.reduce((a, c) => a + c.n, 0) + n <= this.buf(to) + Math.ceil((l.path.length + 1) / 2 * RATE[l.cars || 0] / 60);
  }
  // ── 時間 ──
  step(dt) {
    const s = this.s, fast = dt * this.boost(); if (!this.main) s.t += dt;
    for (const b of s.b) {
      if (isHq(b)) continue;
      b.busy = false; if (b.k === 'lab') { if (s.lab) { b.busy = true; s.lab.left -= dt; if (s.lab.left <= 0) { const id = s.lab.id; s.lab = null; s.tech[id] = (s.tech[id] || 0) + 1; this.on('tech', id); } } continue; }
      if (b.out >= this.buf(b)) continue;
      const need = this.need(b.k), take = () => { for (const i in need) if ((b.inb[i] || 0) < need[i]) return false; for (const i in need) b.inb[i] -= need[i]; return true; };
      if (!b.on && !(b.p > 0) && !take()) continue; // on＝原料已經放進去了
      b.on = b.busy = true; b.p += fast / this.time(b);
      if (b.p >= 1) { b.out++; b.p -= 1; b.on = take(); if (!b.on) b.p = 0; } // 多出來的進度留給下一份，才不會越做越慢
    }
    const v = this.speed();
    for (const l of s.lines) {
      const len = l.path.length + 1, to = this.byId.get(l.to), item = this.itemOf(l); l.run ||= [];
      for (const c of l.run) c.p += v * dt;
      while (l.run[0]?.p >= len) { const { n } = l.run.shift(); if (isHq(to)) this.deliver(item, n); else to.inb[item] = (to.inb[item] || 0) + n; }
      if ((l.wait -= fast) > 0 || l.off) continue; // off＝玩家按了暫停，貨留在倉庫
      l.wait = Math.max(l.wait, -GAP);
      // 裝滿才發車；等超過 3 秒還沒滿就先載現有的
      const f = this.byId.get(l.from), hub = isHq(f), n = Math.min(hub ? s.stock[item] || 0 : f.out, this.cap(l));
      if (!n || (n < this.cap(l) && l.wait > -GAP / 2) || !this.room(l, n)) continue;
      if (!hub && s.lines.some(o => o !== l && o.from === l.from && o.wait <= 0 && (o.last || 0) < (l.last || 0) && this.room(o))) continue; // 兩條出去的路輪流載
      l.last = s.t; if (hub) s.stock[item] -= n; else f.out -= n; l.run.push({ p: 0, n }); l.wait = Math.max(l.wait, -1) + GAP;
    }
    for (const g of this.subs) g.step(dt);
  }
  order() {
    const s = this.s, D = ordersOf(s.day, s.role); if (!D) return null;
    if (s.phase === 'main') return { ...D.main, type: 'count' };
    if (s.phase === 'chal') return { ...D.chal, ...D.chal.tiers[s.tier] };
    return null;
  }
  startPhase(p, tier = 0) { Object.assign(this.s, { phase: p, tier, prog: {}, recent: [] }); }
  deliver(item, n) {
    const s = this.s, c = Math.ceil(ITEMS[item].coin * n * (this.has('cap') ? 1.2 : 1) * (this.L?.sell || 1)); s.coins += c; s.total[item] = (s.total[item] || 0) + n; s.stock[item] = (s.stock[item] || 0) + n;
    this.on('deliver', { item, n, coins: c, sim: this });
    const o = this.order(); if (!o || !o.need[item]) return;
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
    s.day++; s.sent = 0; s.labbed = 0; if (dow(s.day) === 1) { s.store = s.store.concat(s.fort); s.fort = []; } // 新的一週換路線，塔收回庫存重新擺
     s.done = 0; s.raidTry = s.tries = 0; this.startPhase(dow(s.day) === WEEK ? 'raid' : 'main'); return true;
  }
  // ── 開墾新土地 ──
  landError(id) {
    const s = this.s, L = LANDS[id], c = L.res(ROLES[s.role]); if (s.lands.some(l => l.id === id)) return '已經開墾'; if (s.day < L.day) return `第 ${L.day} 天才能開墾`;
    for (const k in c) if ((s.stock[k] || 0) < c[k]) return `倉庫還差 ${c[k] - (s.stock[k] || 0)} 份${ITEMS[k].name}`; return s.coins < L.coins ? `還差 ${L.coins - s.coins} 枚金幣` : '';
  }
  openLand(id) { if (this.landError(id)) return null; const s = this.s, L = LANDS[id], c = L.res(ROLES[s.role]); for (const k in c) s.stock[k] -= c[k]; s.coins -= L.coins; const l = newLand(id, s.nid++); s.lands.push(l); const g = this.sub(l); this.subs.push(g); return g; }
  // ── 研發 ──
  techCost(id) { const l = this.s.tech[id] || 0, t = TECHS[id], c = t.cost(ROLES[this.s.role], l); for (const k in c) if (!c[k]) delete c[k]; return { res: c, coins: Math.round(t.coins * 1.3 ** l), time: t.time * (1 + .25 * l) }; }
  techError(id) {
    const s = this.s, t = TECHS[id]; if ((s.tech[id] || 0) >= t.lv) return '已經研發完成'; if (t.req && !s.tech[t.req]) return `要先研發「${TECHS[t.req].name(s.role)}」`;
    if (!s.b.some(b => b.k === 'lab')) return '要先蓋一座研究所'; if (s.lab) return '研究所正在忙'; const c = this.techCost(id);
    for (const k in c.res) if ((s.stock[k] || 0) < c.res[k]) return `倉庫還差 ${c.res[k] - (s.stock[k] || 0)} 份${ITEMS[k].name}`; return s.coins < c.coins ? `還差 ${c.coins - s.coins} 枚金幣` : '';
  }
  research(id) { if (this.techError(id)) return false; const s = this.s, c = this.techCost(id); for (const k in c.res) s.stock[k] -= c.res[k]; s.coins -= c.coins; s.lab = { id, left: c.time, all: c.time }; s.labbed++; return true; }
  towerStats(d) { const t = TOWERS[d.k], T = (d.mate ? this.s.mateTech : this.s.tech) || {}; const l = d.part?.lv, P = d.part ? PARTS[d.part.k] : {}, a = P.area?.[l] || 0;
    return { range: t.range * (1 + .08 * (T.rng || 0)) * (1 + (P.far?.[l] || 0)), dmg: t.dmg * (1 + .6 * (d.lv || 0)) * (1 + .15 * (T.dmg || 0)) * (1 + (P.dmg?.[l] || 0)) * (d.k === 'fire' ? 1 + .15 * a : 1), every: t.every / (1 + .1 * (T.spd || 0)) / (1 + (P.rate?.[l] || 0)),
      splash: t.splash ? t.splash * (1 + .2 * a) : a && !t.multi && d.k !== 'fire' ? .5 + .2 * a : undefined, multi: t.multi && t.multi + a, slow: P.slow?.[l], hop: P.hop?.[l], pierce: !!P.dmg, sky: P.sky?.[l] }; }
  // ── 互相幫忙 ──
  send(item, n) { // 只能寄自己基地做的東西；寄出去有金幣謝禮
    const s = this.s, P = ROLES[s.role].P; if (item !== P && item !== 'plank') return null; n = Math.min(n, s.stock[item] || 0); if (n < 1) return null;
    s.stock[item] -= n; s.coins += n * 2; s.sent += n; const g = { id: s.role + s.nid++ + '-' + Math.floor(Math.random() * 1e9), item, n }; s.outbox.push(g); return g;
  }
  receive(g) { const s = this.s; s.got ||= []; if (!ITEMS[g.item] || !(g.n > 0 && g.n <= 999) || s.got.includes(g.id)) return false; s.got.push(g.id); if (s.got.length > 200) s.got.shift(); s.stock[g.item] = (s.stock[g.item] || 0) + g.n; return true; }
  catchUp(day) { // 落後時跟上隊友的進度，附補給包
    const s = this.s, n = day - s.day; if (n < 1) return false; const wk = weekOf(day) !== weekOf(s.day); s.day = day; s.sent = s.labbed = s.done = 0; s.coins += n * 80; const P = ROLES[s.role].P; s.stock[P] = (s.stock[P] || 0) + n * 15; s.stock.plank = (s.stock.plank || 0) + n * 8;
    if (wk) { s.store = s.store.concat(s.fort); s.fort = []; } this.startPhase(dow(day) === WEEK ? 'raid' : 'main'); return true;
  }
  buy() { const s = this.s, Q = ROLES[s.role].Q; if (s.coins < BUY.cost) return false; s.coins -= BUY.cost; s.stock[Q] = (s.stock[Q] || 0) + BUY.n; return true; }
  power() { return powerOf(this.s.front ? this.s.decos.filter(d => !d.mate) : this.s.fort, this.s.tech); }
  offline(nights) { // 離線時卡車照跑，最多算兩晚
    const before = { ...this.s.total }, c = this.s.coins, sec = Math.min(2, nights) * NIGHT_SEC;
    for (let i = 0; i < sec * 10; i++) this.step(.1);
    const got = {}; for (const i in this.s.total) { const n = this.s.total[i] - (before[i] || 0); if (n) got[i] = n; }
    return { got, coins: this.s.coins - c };
  }
}
