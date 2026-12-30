// 前線補給站：3D 畫面（全部用程式做的低多邊形模型）
import * as THREE from './lib/three.module.min.js';
import { ZONES, sizeOf, ITEMS, KINDS, TOWERS, PARTS, key } from './sim.js?v=15';
import { ICON } from './icons.js?v=15';
let W = 14, H = 10; // 目前這張地圖的大小，換地圖時會變
const wx = x => x - (W - 1) / 2, wz = y => y - (H - 1) / 2;
const G = {
  box: (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl: (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n),
  ball: (r, d = 1) => new THREE.IcosahedronGeometry(r, d), cone: (r, h, n = 6) => new THREE.ConeGeometry(r, h, n),
};
let seed = 7; const rnd = (a = 1, b = 0) => { seed = (seed * 16807) % 2147483647; return b + (a - b) * (seed / 2147483647); };
const MAT = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
// 把很多零件併成一個 mesh，iPad 才會順
class Kit {
  constructor() { this.pos = []; this.col = []; this.nor = []; }
  add(g, c, x = 0, y = 0, z = 0, r = [0, 0, 0], s = 1) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)),
      Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
    const n = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(m), k = new THREE.Color(c), p = n.attributes.position;
    for (let i = 0; i < p.count; i++) { this.pos.push(p.getX(i), p.getY(i), p.getZ(i)); this.nor.push(n.attributes.normal.getX(i), n.attributes.normal.getY(i), n.attributes.normal.getZ(i)); this.col.push(k.r, k.g, k.b); }
    return this;
  }
  mesh(mat = MAT, shadow = true) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    const m = new THREE.Mesh(g, mat); m.castShadow = shadow; m.receiveShadow = true; return m;
  }
}
const C = { cream: 0xfff1d6, red: 0xd9583f, roof: 0x3f7fb5, brown: 0x8d5a30, tan: 0xd99a4e, dark: 0x3b3f63, steel: 0xaab2d0, gold: 0xffc94d, green: 0x5fae5b, leaf: 0x3f8f58, stone: 0x8d93ad, orange: 0xe8873a };
function crop(kit, raw, small) {
  if (raw === 'ore') for (const [x, z, q] of small ? [[-.36, .36, .5], [.36, .38, .45]] : [[-.18, -.16, 1.1], [.22, .02, .9], [-.14, .28, .75], [.24, -.3, .6]]) {
    kit.add(G.ball(.2 * q, 0), 0x8d879c, x, .1 * q, z, [q, q * 2, 0], [1.2, .9, 1]);
    for (let i = 0; i < 3; i++) kit.add(G.cone(.1 * q, .36 * q, 4), i % 2 ? 0xffb066 : 0xe8823f, x + (i - 1) * .11 * q, .27 * q, z + (i % 2) * .06, [0, i, (i - 1) * -.4]);
  } else if (raw === 'grain') for (let i = 0; i < (small ? 5 : 14); i++) {
    const x = small ? rnd(.42, -.42) : -.36 + (i % 4) * .24 + rnd(.05, -.05), z = small ? rnd(.44, .34) : -.36 + (i >> 2) * .24 + rnd(.05, -.05), h = rnd(.34, .24); kit.add(G.cyl(.02, .025, h, 4), 0xc9a03a, x, h / 2, z).add(G.cone(.065, .2, 5), 0xf6c94f, x, h + .06, z);
  } else if (raw === 'crystal') for (const [x, z, q] of small ? [[-.36, .36, .55], [.36, .38, .5]] : [[-.15, -.12, 1.1], [.22, .08, .85], [-.12, .28, .7]]) {
    kit.add(G.ball(.18 * q, 0), 0x7d7890, x, .05, z); for (const [a, h, c] of [[0, .62, 0xb9f0ff], [-.45, .42, 0x7fd4f5], [.45, .46, 0x6cc4ec]]) kit.add(G.cyl(.0, .09 * q, h * q, 5), c, x + a * -.18, h * q * .5, z, [0, 0, a]);
  } else if (raw === 'oil') {
    if (!small) kit.add(G.cyl(.4, .43, .03, 12), 0x24202f, 0, .02, 0).add(G.cyl(.2, .2, .032, 10), 0x4a4270, -.08, .025, .06).add(G.cyl(.06, .06, .034, 8), 0x8f86c4, -.12, .028, .02);
    for (const [x, z] of small ? [[-.36, .36]] : [[.27, -.26]]) kit.add(G.cyl(.1, .1, .24, 9), 0x3f7f86, x, .12, z).add(G.cyl(.105, .105, .03, 9), 0xe9b93c, x, .15, z);
  } else for (const [x, z, q] of small ? [[-.37, -.32, .62], [.37, -.3, .55]] : [[-.2, -.18, 1.05], [.22, .05, .85], [-.14, .3, .66]])
    kit.add(G.cyl(.05 * q, .07 * q, .3 * q, 5), C.brown, x, .15 * q, z).add(G.cone(.3 * q, .5 * q, 7), 0x2c6b55, x, .5 * q, z).add(G.cone(.24 * q, .44 * q, 7), 0x3a8162, x, .76 * q, z).add(G.cone(.16 * q, .34 * q, 7), 0x4f9a72, x, 1 * q, z);
}
const roofGeo = (w, h, d) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(0, h); s.lineTo(w / 2, 0); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g; };
const PAD = 0x9a988c, OLIVE = 0x6f7d4a, SAND = 0xd9c08a;
function building(k, raw) {
  k = k.replace('2', ''); // 大煉鋼廠、大煉油廠用同一個模型放大
  const o = new THREE.Group(), K = new Kit(); let spin = null, axis = 'z';
  K.add(G.box(.94, .08, .94), PAD, 0, .04, 0);
  if (k === 'drill') {
    for (const [x, z] of [[-.2, -.2], [.2, -.2], [-.2, .16], [.2, .16]]) K.add(G.box(.05, .9, .05), C.gold, x * .7, .5, z * .7, [z * -.35, 0, x * .35]);
    K.add(G.box(.3, .06, .3), C.dark, 0, .92, -.01).add(G.box(.36, .05, .36), C.gold, 0, .4, -.01).add(G.box(.26, .26, .22), OLIVE, .28, .21, .28).add(G.box(.12, .08, .02), 0xffe38a, .28, .26, .395); crop(K, raw, true);
    const b = new Kit(); b.add(G.cyl(.045, .045, .7, 6), C.steel, 0, 0, 0).add(G.cone(.11, .22, 6), C.stone, 0, -.42, 0, [Math.PI, 0, 0]); for (let i = 0; i < 3; i++) b.add(G.box(.2, .03, .05), C.red, 0, -.2 + i * .16, 0, [0, i, .3]); spin = b.mesh(); spin.position.set(0, .55, -.01); axis = 'y';
  } else if (k === 'smelt') {
    K.add(G.box(.7, .42, .56), 0x7a7f96, -.06, .29, -.08).add(G.box(.76, .07, .62), C.dark, -.06, .53, -.08).add(G.cyl(.09, .13, .62, 8), 0xb5543c, .22, .82, -.2).add(G.cyl(.1, .1, .06, 8), C.cream, .22, 1.02, -.2).add(G.cyl(.07, .1, .42, 8), 0xb5543c, -.05, .74, -.2)
      .add(G.box(.26, .24, .03), 0x2a2530, -.18, .22, .205).add(G.box(.2, .15, .035), 0xff8a2a, -.18, .19, .21).add(G.box(.1, .07, .04), 0xffe38a, -.18, .17, .215).add(G.box(.3, .06, .12), 0xc3cede, .24, .12, .34).add(G.box(.22, .06, .12), 0xe3eaf4, .24, .18, .34);
  } else if (k === 'refine') {
    K.add(G.cyl(.21, .21, .5, 12), 0xe6e2d4, -.2, .33, -.14).add(G.cyl(.215, .215, .08, 12), C.red, -.2, .42, -.14).add(G.ball(.2), 0xe6e2d4, -.2, .56, -.14, [0, 0, 0], [1, .4, 1]).add(G.cyl(.14, .14, .74, 10), 0xaab2d0, .2, .45, -.2).add(G.cyl(.15, .15, .04, 10), C.gold, .2, .6, -.2)
      .add(G.cyl(.03, .03, .42, 6), C.gold, 0, .56, -.16, [0, 0, 1.57]).add(G.cyl(.1, .1, .2, 9), C.red, .12, .18, .3).add(G.cyl(.1, .1, .2, 9), C.red, .33, .18, .28).add(G.box(.2, .2, .16), OLIVE, -.24, .18, .3);
    const b = new Kit(); b.add(G.cyl(.09, .09, .03, 8), C.red, 0, 0, 0, [1.57, 0, 0]); for (let i = 0; i < 4; i++) b.add(G.box(.2, .025, .035), C.cream, 0, 0, .015, [0, 0, i * .785]); spin = b.mesh(); spin.position.set(-.2, .3, .1);
  } else if (k === 'arms') {
    K.add(G.box(.8, .4, .6), OLIVE, 0, .28, -.1); for (let i = 0; i < 3; i++) K.add(roofGeo(.27, .16, .62), i % 2 ? 0x59663a : 0x4d5933, -.265 + i * .265, .48, -.1);
    K.add(G.box(.28, .28, .03), C.dark, -.16, .22, .21); for (let i = 0; i < 4; i++) K.add(G.box(.05, .28, .032), C.gold, -.25 + i * .07, .22, .212, [0, 0, .5], [.5, .8, 1]);
    for (const x of [.16, .28, .4]) K.add(G.cyl(.045, .045, .2, 8), C.gold, x - .02, .18, .34).add(G.cone(.045, .12, 8), 0xb5543c, x - .02, .34, .34);
    K.add(G.cyl(.05, .06, .3, 6), C.stone, .3, .7, -.28);
  } else if (k === 'chem') {
    K.add(G.box(.8, .3, .6), OLIVE, 0, .23, -.1).add(G.box(.84, .05, .64), 0x4d5933, 0, .4, -.1);
    for (const [x, h] of [[-.22, .5], [.18, .36]]) K.add(G.cyl(.15, .15, h, 10), 0xe6e2d4, x, .42 + h / 2, -.14).add(G.ball(.15), 0xe6e2d4, x, .42 + h, -.14, [0, 0, 0], [1, .5, 1]).add(G.cyl(.155, .155, .07, 10), 0xff7a2a, x, .42 + h * .7, -.14);
    K.add(G.cyl(.03, .03, .3, 6), C.gold, 0, .66, -.14, [0, 0, 1.571]); for (const x of [-.26, 0, .26]) K.add(G.cyl(.08, .08, .22, 9), C.dark, x, .19, .32).add(G.cyl(.083, .083, .07, 9), 0xff7a2a, x, .2, .32);
  } else if (k === 'saw') {
    K.add(G.box(.6, .36, .5), 0xb98650, -.06, .26, -.12).add(roofGeo(.76, .28, .62), 0x59663a, -.06, .44, -.12);
    for (const [x, y] of [[-.3, .14], [-.12, .14], [-.21, .28]]) K.add(G.cyl(.075, .075, .24, 7), C.brown, x, y, .33, [1.571, 0, 0]).add(G.cyl(.055, .055, .01, 7), 0xf0cc99, x, y, .456, [1.571, 0, 0]);
    const b = new Kit(); b.add(G.cyl(.19, .19, .025, 12), 0xdfe4f2, 0, 0, 0, [1.571, 0, 0]); for (let i = 0; i < 8; i++) b.add(G.box(.05, .05, .025), 0xdfe4f2, Math.cos(i * .785) * .19, Math.sin(i * .785) * .19, 0, [0, 0, i * .785 + .5]); b.add(G.ball(.04), C.dark, 0, 0, .02);
    K.add(G.box(.36, .12, .16), C.tan, .24, .14, .3); spin = b.mesh(); spin.position.set(.24, .26, .3);
  } else if (k === 'depot') {
    K.add(G.box(.66, .34, .5), OLIVE, 0, .25, -.12).add(G.box(.74, .07, .58), 0x4d5933, 0, .45, -.12).add(G.box(.3, .24, .03), C.dark, 0, .2, .14).add(G.box(.3, .04, .035), C.gold, 0, .33, .142).add(G.cyl(.018, .02, .6, 5), C.stone, .27, .75, -.28).add(G.box(.24, .15, .02), C.red, .4, .97, -.28)
      .add(G.box(.18, .16, .18), C.tan, -.3, .16, .3).add(G.box(.15, .13, .15), 0xc3cede, -.12, .145, .36).add(G.box(.18, .16, .18), 0xe0483a, .3, .16, .3);
  } else if (k === 'mess') {
    K.add(G.box(.76, .36, .56), 0xf4d9a8, 0, .26, -.08).add(roofGeo(.9, .26, .66), 0x9a7b4a, 0, .44, -.08).add(G.cyl(.07, .08, .34, 6), 0xb5543c, .24, .72, -.2).add(G.box(.18, .26, .03), 0x5a4a3a, -.2, .21, .21).add(G.box(.2, .14, .03), 0xffe38a, .14, .28, .21).add(G.box(.2, .16, .18), 0x9a7b4a, .3, .16, .32).add(G.box(.16, .13, .15), 0xe8873a, .1, .15, .36);
  } else if (k === 'fab') {
    K.add(G.box(.8, .4, .6), 0xdfe7f2, 0, .28, -.08).add(G.box(.82, .08, .62), 0x3fae7a, 0, .36, -.08).add(G.box(.2, .26, .03), C.dark, -.2, .21, .23).add(G.box(.22, .1, .03), 0x9fe0ff, .16, .24, .23).add(G.box(.3, .03, .3), 0x3fae7a, .2, .1, .34).add(G.box(.13, .04, .13), 0x24344a, .2, .12, .34);
    const q = new Kit(); q.add(G.cyl(.0, .1, .28, 5), 0xb9f0ff, 0, .14, 0).add(G.cyl(.1, 0, .16, 5), 0x7fd4f5, 0, -.08, 0); spin = q.mesh(); spin.position.set(0, .72, -.08); axis = 'y';
  } else if (k === 'lab') {
    K.add(G.box(.72, .34, .56), 0xe6e2d4, 0, .25, -.08).add(G.box(.78, .06, .62), 0x8a5fc9, 0, .45, -.08).add(G.ball(.24), 0xbfe6ff, -.12, .5, -.1, [0, 0, 0], [1, .8, 1]).add(G.box(.18, .24, .03), C.dark, .18, .2, .21).add(G.box(.2, .12, .03), 0x9fe0ff, -.14, .27, .21).add(G.cyl(.09, .12, .2, 8), 0x8a5fc9, .34, .18, .3).add(G.cyl(.03, .04, .12, 6), 0xdff1ff, .34, .33, .3);
    const q = new Kit(); q.add(G.cyl(.02, .02, .3, 5), C.stone, 0, -.1, 0).add(G.cyl(.16, .05, .08, 10), 0xe6e2d4, 0, .1, .03, [.6, 0, 0]).add(G.ball(.035), C.red, 0, .17, .08); spin = q.mesh(); spin.position.set(.22, .66, -.16); axis = 'y';
  } else if (k === 'castle') { // 主堡 2x2
    const st = 0xaab2c4, dk = 0x8790a6, rf = 0x2f8f8a; K.pos = []; K.col = []; K.nor = [];
    K.add(G.box(1.96, .16, 1.96), dk, 0, .08, 0).add(G.box(1.5, .6, 1.5), st, 0, .44, 0).add(G.cyl(.5, .56, .8, 10), st, 0, 1, -.08).add(G.cyl(.58, .58, .1, 10), dk, 0, 1.4, -.08).add(G.ball(.52, 2), rf, 0, 1.42, -.08, [0, 0, 0], [1, .8, 1]).add(G.cone(.08, .3, 6), C.gold, 0, 1.95, -.08);
    for (const x of [-.76, .76]) for (const z of [-.76, .76]) K.add(G.cyl(.2, .23, 1, 8), st, x, .55, z).add(G.cyl(.25, .25, .08, 8), dk, x, 1.06, z).add(G.cone(.27, .38, 8), rf, x, 1.28, z);
    for (let i = -2; i < 3; i++) for (const [x, z] of [[i * .24, .74], [i * .24, -.74], [.74, i * .24], [-.74, i * .24]]) K.add(G.box(.12, .12, .12), st, x, .8, z);
    K.add(G.box(.42, .46, .04), 0x5a4a3a, 0, .36, .76).add(G.box(.05, .46, .05), C.gold, 0, .36, .77); for (const x of [-.4, .4]) K.add(G.box(.12, .2, .03), 0xffe38a, x, .5, .76); for (const a of [-.25, .25]) K.add(G.box(.12, .22, .04), 0xffe38a, a, 1.05, .42);
    K.add(G.cyl(.02, .02, .7, 5), C.brown, .76, 1.7, .76).add(G.box(.32, .2, .02), C.red, .93, 1.93, .76);
  } else { // 指揮部 2x2
    K.pos = []; K.col = []; K.nor = [];
    K.add(G.box(1.96, .12, 1.96), PAD, 0, .06, 0).add(G.box(1.4, .5, .96), OLIVE, 0, .37, -.3).add(G.box(1.5, .08, 1.06), 0x4d5933, 0, .65, -.3).add(G.box(.7, .4, .6), 0x7f8d57, -.25, .88, -.34).add(G.box(.78, .07, .68), 0x4d5933, -.25, 1.1, -.34)
      .add(G.box(.5, .14, .02), 0x9fe0ff, -.25, .93, -.03).add(G.box(.3, .36, .03), C.dark, 0, .3, .19).add(G.cyl(.02, .025, 1.3, 5), C.stone, .56, 1.3, -.6).add(G.box(.42, .26, .02), C.red, .78, 1.8, -.6).add(G.ball(.06, 0), 0xffe38a, .78, 1.8, -.58);
    for (const x of [-.48, .48]) K.add(G.box(.3, .12, .03), 0xffe38a, x, .44, .19);
    for (const [x, z, a] of [[-.8, .62, 0], [-.52, .72, .1], [.52, .72, -.1], [.8, .62, 0], [-.66, .66, 0], [.66, .66, 0]]) K.add(G.ball(.13), SAND, x, x * x > .4 && x * x < .5 ? .3 : .19, z, [0, a, 0], [1.25, .65, .8]);
    K.add(G.box(.2, .18, .2), C.tan, -.86, .21, .1).add(G.box(.2, .18, .2), 0x59663a, .86, .21, .1);
    const b = new Kit(); b.add(G.cyl(.02, .02, .2, 5), C.stone, 0, -.05, 0).add(G.cone(.2, .12, 10), 0xe6e2d4, 0, .12, .05, [-2.1, 0, 0]).add(G.ball(.03), C.red, 0, .16, .14); spin = b.mesh(); spin.position.set(.36, .82, -.3); axis = 'y';
  }
  o.add(K.mesh()); if (spin) { o.add(spin); o.userData = { spin, axis }; } return o;
}
function decoration(k) {
  const K = new Kit(), o = new THREE.Group(); let h = null;
  if (k === 'tree') { K.add(G.cyl(.05, .08, .4, 6), C.brown, 0, .2, 0); for (const [x, y, z, r, c] of [[0, .72, 0, .3, 0xffb9d0], [-.2, .55, .08, .22, 0xff9dbd], [.21, .54, -.05, .23, 0xf783a8], [.05, .5, .2, .18, 0xffc9db]]) K.add(G.ball(r), c, x, y, z); }
  else if (k === 'lamp') K.add(G.cyl(.16, .2, .08, 8), C.dark, 0, .04, 0).add(G.cyl(.03, .04, .62, 6), C.stone, 0, .38, 0).add(G.cyl(.15, .1, .16, 10), C.dark, 0, .76, .02, [1.1, 0, 0]).add(G.cyl(.13, .13, .02, 10), 0xffe38a, 0, .72, .1, [1.1, 0, 0]);
  else if (k === 'bench') K.add(G.box(.6, .05, .3), C.tan, 0, .3, 0).add(G.box(.6, .04, .13), 0xb67c38, 0, .17, .28).add(G.box(.6, .04, .13), 0xb67c38, 0, .17, -.28).add(G.box(.05, .3, .5), C.brown, -.2, .15, 0).add(G.box(.05, .3, .5), C.brown, .2, .15, 0).add(G.cyl(.07, .05, .08, 7), C.red, .1, .36, 0).add(G.ball(.06), 0xf4a94f, -.1, .35, .03);
  else if (k === 'wall') { for (const z of [-.24, .24]) K.add(G.box(.07, .72, .07), C.brown, -.28, .28, z, [.75, 0, 0]).add(G.box(.07, .72, .07), C.brown, -.28, .28, z, [-.75, 0, 0]).add(G.box(.07, .72, .07), C.tan, .28, .28, z, [.75, 0, 0]).add(G.box(.07, .72, .07), C.tan, .28, .28, z, [-.75, 0, 0]); K.add(G.cyl(.035, .035, .92, 6), C.brown, 0, .3, -.24, [0, 0, 1.571]).add(G.cyl(.035, .035, .92, 6), C.brown, 0, .3, .24, [0, 0, 1.571]); for (let i = 0; i < 5; i++) K.add(G.cone(.03, .13, 4), C.steel, -.4 + i * .2, .38, i % 2 ? .24 : -.24); }
  else { // 砲塔：底座＋會轉的砲頭
    K.add(G.cyl(.36, .42, .16, 8), PAD, 0, .08, 0); for (let i = 0; i < 7; i++) K.add(G.ball(.12), i % 2 ? SAND : 0xc7ab72, Math.cos(i * .9) * .36, .2, Math.sin(i * .9) * .36, [0, -i * .9, 0], [.8, .65, 1.2]);
    const b = new Kit();
    if (k === 'gun') { b.add(G.cyl(.16, .2, .2, 8), OLIVE, 0, 0, 0).add(G.box(.26, .2, .3), 0x59663a, 0, .16, -.03); for (const x of [-.07, .07]) b.add(G.cyl(.03, .03, .46, 6), C.dark, x, .18, .3, [1.571, 0, 0]); b.add(G.box(.12, .12, .14), C.gold, .19, .14, -.02); }
    else if (k === 'fire') b.add(G.cyl(.15, .19, .22, 8), C.dark, 0, 0, 0).add(G.cyl(.09, .09, .34, 8), C.red, -.1, .2, -.1).add(G.cyl(.09, .09, .34, 8), C.red, .1, .2, -.1).add(G.cyl(.04, .07, .36, 8), C.stone, 0, .16, .2, [1.571, 0, 0]).add(G.cyl(.075, .05, .08, 8), C.gold, 0, .16, .4, [1.571, 0, 0]);
    else if (k === 'missile') { b.add(G.cyl(.2, .24, .16, 8), C.dark, 0, 0, 0).add(G.box(.52, .34, .42), OLIVE, 0, .27, 0, [-.35, 0, 0]); for (const x of [-.14, .14]) for (const y of [-.08, .09]) b.add(G.cyl(.065, .065, .44, 8), 0xe6e2d4, x, .3 + y, .1, [1.22, 0, 0]).add(G.cone(.065, .14, 8), C.red, x, .4 + y, .38, [1.22, 0, 0]); }
    else if (k === 'laser') { b.add(G.cyl(.15, .22, .22, 8), C.dark, 0, 0, 0).add(G.box(.22, .22, .52), 0xdfe7f2, 0, .24, 0).add(G.box(.23, .08, .3), 0x3fae7a, 0, .26, -.05).add(G.cyl(.06, .08, .26, 8), 0x5a5f86, 0, .24, .36, [1.571, 0, 0]).add(G.ball(.065), 0xff5a8a, 0, .24, .5); for (const x of [-.16, .16]) b.add(G.cone(.05, .26, 5), 0x8fe3ff, x, .38, -.12); }
    else if (k === 'tesla') { b.add(G.cyl(.14, .22, .2, 8), C.dark, 0, 0, 0).add(G.cyl(.07, .1, .6, 8), 0x5a5f86, 0, .36, 0); for (let i = 0; i < 4; i++) b.add(G.cyl(.17 - i * .02, .17 - i * .02, .045, 10), 0xe8823f, 0, .16 + i * .13, 0); b.add(G.ball(.17), 0x9fe0ff, 0, .75, 0); }
    else b.add(G.cyl(.2, .22, .14, 10), k === 'burn' ? C.dark : OLIVE, 0, 0, 0).add(G.cyl(.11, .15, .56, 10), k === 'burn' ? 0xc04a30 : 0x4d5933, 0, .22, .1, [.65, 0, 0]).add(G.cyl(.13, .13, .07, 10), C.dark, 0, .43, .25, [.65, 0, 0]);
    if (k !== 'tesla' && k !== 'laser') { const z = -.27, x = k === 'gun' ? 0 : .2; b.add(G.box(.16, .2, .12), 0x59663a, x, .1, z).add(G.ball(.085), 0xe8c39a, x, .29, z).add(G.ball(.105), k === 'fire' || k === 'burn' ? 0x9c3a28 : 0x4d5933, x, .32, z - .01, [0, 0, 0], [1, .72, 1.05]); }
    h = b.mesh(); h.position.y = .32; o.userData.head = h; o.add(h);
  }
  o.add(K.mesh()); return o;
}
// 卡通殭屍：綠皮膚、破衣服、手往前伸
function zombie(k) {
  const K = new Kit(), skin = { walk: 0x8fc46a, run: 0xb7cf5e, big: 0x6fa58a, king: 0x9a7fc9, racer: 0xc9d85a, doctor: 0x7fc9a4, mini: 0xb9e06a, shield: 0x86b478, fly: 0xb39adf, split: 0xe39a86 }[k], cloth = { walk: 0x4f6fa8, run: 0xd97b3a, big: 0x7a5a48, king: 0x8a2f4a, racer: 0xd9583f, doctor: 0xf2f2ee, mini: 0xe9b93c, shield: 0x5a5f86, fly: 0x4a3a6a, split: 0x9a4a5a }[k], fat = k === 'big' || k === 'king' || k === 'doctor' ? 1.35 : 1;
  for (const x of [-1, 1]) K.add(G.box(.1, .24, .11), 0x4a4458, x * .075 * fat, .12, x * .04).add(G.box(.08, .08, .34), skin, x * .16 * fat, .42 + x * .03, .17).add(G.box(.09, .1, .12), cloth, x * .16 * fat, .42, .03);
  K.add(G.box(.25 * fat, .28, .18 * fat), cloth, 0, .37, 0).add(G.box(.09, .08, .19 * fat), skin, .05, .3, .005).add(G.box(.27, .25, .25), skin, 0, .63, .02).add(G.box(.28, .06, .26), 0x4a5a3a, 0, .77, .0).add(G.box(.08, .1, .1), 0x4a5a3a, -.08, .82, .02);
  K.add(G.ball(.055), 0xffffff, -.07, .65, .145).add(G.ball(.042), 0xffffff, .07, .64, .145).add(G.ball(.02), 0x222233, -.07, .65, .196).add(G.ball(.02), 0x222233, .07, .64, .185).add(G.box(.13, .035, .02), 0x3a2a35, 0, .55, .147).add(G.box(.03, .035, .025), 0xffffff, .03, .56, .15);
  if (k === 'run' || k === 'racer') K.add(G.box(.29, .05, .27), k === 'run' ? C.red : 0xffffff, 0, .73, .02);
  if (k === 'racer') K.add(G.box(.04, .28, .19), C.gold, 0, .37, .003).add(G.cone(.1, .3, 5), 0xffd45e, -.1, .3, -.2, [-1.9, 0, 0]).add(G.cone(.1, .3, 5), 0xff8a2a, .1, .3, -.2, [-1.9, 0, 0]);
  if (k === 'doctor') { for (const x of [-.07, .07]) K.add(G.cyl(.075, .075, .03, 10), 0x3b3f63, x, .65, .15, [1.571, 0, 0]).add(G.cyl(.055, .055, .035, 10), 0x9fe0ff, x, .65, .155, [1.571, 0, 0]); K.add(G.cyl(.05, .07, .16, 7), 0x8a5fc9, .24, .46, .36).add(G.box(.3, .1, .26), 0xf2f2ee, 0, .8, 0); }
  if (k === 'shield') K.add(G.box(.42, .5, .05), 0xaab2d0, 0, .4, .38).add(G.box(.06, .4, .06), C.gold, 0, .4, .39).add(G.box(.32, .06, .06), C.gold, 0, .45, .39).add(G.box(.3, .1, .28), 0x8790a6, 0, .77, .02);
  if (k === 'fly') for (const x of [-1, 1]) K.add(G.box(.46, .03, .24), 0x7a5fa8, x * .34, .52, -.12, [0, 0, x * .45]).add(G.box(.26, .03, .16), 0x9a80c8, x * .6, .7, -.14, [0, 0, x * .9]);
  if (k === 'split') K.add(G.box(.03, .7, .3), 0xffffff, 0, .45, .01, [0, 0, .12]);
  if (k === 'big') K.add(G.cyl(.17, .18, .1, 8), C.gold, 0, .8, .02).add(G.box(.2, .02, .12), C.gold, 0, .76, .17);
  if (k === 'king') { K.add(G.cyl(.17, .15, .08, 8), 0xffc94d, 0, .84, .02); for (let i = 0; i < 6; i++) K.add(G.cone(.04, .13, 4), 0xffc94d, Math.cos(i * 1.05) * .14, .93, .02 + Math.sin(i * 1.05) * .14); K.add(G.box(.34, .4, .03), 0xb23a58, 0, .32, -.15, [.15, 0, 0]); }
  return K.mesh().geometry;
}
const ZMAT = MAT.clone(), ZHIT = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: 0xaa3322 }), ZICE = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: 0x2a6fb0 });
function pet(k) {
  const K = new Kit(), c = { cat: 0xf0a04b, peng: 0x3b3f63, fox: 0xe8703a }[k];
  if (k === 'peng') { K.add(G.ball(.17), c, 0, .2, 0, [0, 0, 0], [1, 1.25, .95]).add(G.ball(.14), 0xffffff, 0, .18, .06, [0, 0, 0], [.95, 1.15, .8]).add(G.cone(.035, .09, 5), C.gold, 0, .27, .2, [1.57, 0, 0]); for (const x of [-1, 1]) K.add(G.ball(.022), 0x1c1e33, x * .06, .32, .15).add(G.box(.09, .03, .12), C.gold, x * .07, .015, .06).add(G.ball(.08), c, x * .17, .2, 0, [0, 0, x * .4], [.4, 1.1, .7]); }
  else {
    K.add(G.ball(.13), c, 0, .18, -.05, [0, 0, 0], [.9, .85, 1.35]).add(G.ball(.13), c, 0, .32, .15);
    for (const x of [-1, 1]) K.add(G.cone(.05, k === 'fox' ? .15 : .11, 4), c, x * .075, .45, .14).add(G.ball(.02), 0x1c1e33, x * .055, .34, .265).add(G.cyl(.03, .03, .12, 5), c, x * .07, .06, .06).add(G.cyl(.03, .03, .12, 5), c, x * .07, .06, -.17);
    K.add(G.ball(.06), C.cream, 0, .29, .26, [0, 0, 0], [1, .7, k === 'fox' ? 1.3 : .7]);
    K.add(k === 'fox' ? G.ball(.09) : G.cyl(.025, .03, .26, 5), c, 0, .27, -.27, [k === 'fox' ? .8 : -.5, 0, 0], k === 'fox' ? [.8, .8, 1.7] : 1); if (k === 'fox') K.add(G.ball(.06), C.cream, 0, .37, -.38);
  }
  K.add(G.cyl(.09, .1, .05, 8), 0x2c4c8a, 0, k === 'peng' ? .42 : .45, k === 'peng' ? 0 : .13).add(G.box(.13, .015, .08), C.dark, 0, k === 'peng' ? .4 : .43, k === 'peng' ? .1 : .23);
  return K.mesh();
}
const wheels = (K, d) => { for (const x of [-.14, .14]) for (const z of [-d, d]) K.add(G.cyl(.075, .075, .05, 9), 0x23222e, x, .075, z, [0, 0, Math.PI / 2]); };
const engine = c => { const K = new Kit(); K.add(G.box(.27, .06, .44), C.dark, 0, .12, 0).add(G.box(.28, .26, .2), c, 0, .28, -.02).add(G.box(.25, .13, .17), c, 0, .21, .15).add(G.box(.24, .11, .02), 0xbfe6ff, 0, .33, .085).add(G.box(.285, .09, .1), 0xbfe6ff, 0, .33, 0).add(G.box(.24, .04, .03), C.stone, 0, .14, .24).add(G.box(.26, .2, .1), OLIVE, 0, .24, -.17); for (const x of [-.08, .08]) K.add(G.ball(.028), 0xffe38a, x, .22, .24); wheels(K, .13); return K.mesh(); };
const wagon = c => { const K = new Kit(); K.add(G.box(.28, .05, .36), C.dark, 0, .13, 0).add(G.box(.28, .1, .03), c, 0, .2, .17).add(G.box(.28, .1, .03), c, 0, .2, -.17).add(G.box(.03, .1, .36), c, .13, .2, 0).add(G.box(.03, .1, .36), c, -.13, .2, 0).add(G.box(.05, .03, .14), C.dark, 0, .11, .23); wheels(K, .1); return K.mesh(); };
export const LINE_COLORS = [0xd9583f, 0x3f7fb5, 0x4fa35a, 0xe8873a, 0x8a5fc9, 0x2ba3a0, 0xd65a96, 0x6b7fd6];

export class View {
  constructor(canvas) {
    this.canvas = canvas; const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(26, 1, 1, 400);
    this.hemi = new THREE.HemisphereLight(0xe8f0ff, 0xc98f7a, 1.9); this.sun = new THREE.DirectionalLight(0xffe2b8, 2.5);
    this.sun.position.set(-9, 14, 7); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -.0006; this.sun.shadow.normalBias = .03;
    Object.assign(this.sun.shadow.camera, { left: -10, right: 10, top: 9, bottom: -9, near: 1, far: 36 });
    this.scene.add(this.hemi, this.sun); this.objs = new Map(); this.trains = new Map(); this.crops = new Map(); this.puffs = []; this.pets = []; this.time = 0;
    this.tex = {}; for (const i in ITEMS) { const im = new Image(), t = this.tex[i] = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; im.onload = () => { t.needsUpdate = true; }; im.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(ICON[i]); }
    this.z = 1; this.px = this.py = 0; this.sky(); this.overlay();
  }
  load(sim) { // 換地圖：基地或前線
    W = sim.w; H = sim.h; this.zoomReset(); this.clear(); const big = W / 14; Object.assign(this.sun.shadow.camera, { left: -10 * big, right: 10 * big, top: 9 * big, bottom: -9 * big, far: 36 * big }); this.sun.position.set(-9 * big, 14 * big, 7 * big); this.sun.shadow.camera.updateProjectionMatrix(); if (this.land) { this.scene.remove(this.land); this.land.traverse(o => o.geometry?.dispose()); } this.land = new THREE.Group(); this.scene.add(this.land); this.crops.clear();
    const terrain = (x, y) => sim.terrain(x, y), front = sim.s.front; seed = 7; const K = new Kit(), rock = new Kit();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const t = terrain(x, y), X = wx(x), Z = wz(y), odd = (x + y) % 2;
      if (t === '~') { K.add(G.box(1, .3, 1), odd ? 0x4fb3d9 : 0x59bde0, X, -.33, Z); continue; }
      if (t === 'p') { K.add(G.box(1, .3, 1), odd ? 0xc08a52 : 0xb9824b, X, -.19, Z); continue; }
      if (front && t === 't') { K.add(G.box(1, .36, 1), odd ? 0x86b95a : 0x7eb153, X, -.18, Z); const c = new Kit(); crop(c, 'wood'); const m = c.mesh(); m.position.set(X, 0, Z); this.land.add(m); continue; }
      const TH = { front: [0x93c763, 0x8abf5b], farm: [0xa5cf62, 0x9cc659], mine: [0xb5a58c, 0xab9b82], forest: [0x86b063, 0x7da75b], port: [0xdcc88c, 0xd3be80] }[sim.land] || [0xb3bd72, 0xaab56a];
      const soil = t === 'w' || t === 'g' ? (odd ? 0xa98a6a : 0xa08160) : t === 'b' || t === 'q' ? (odd ? 0x9c9468 : 0x948c60) : t === 'c' ? (odd ? 0x8d8aa3 : 0x85829a) : t === 't' ? (odd ? 0x74985a : 0x6d9154) : TH[odd];
      K.add(G.box(1, .36, 1), soil, X, -.18, Z);
      if (t === '#') K.add(G.ball(.34, 0), C.stone, X - .1, .16, Z, [.4, .3, 0]).add(G.ball(.24, 0), 0xa7adc6, X + .22, .1, Z + .16, [0, .8, .3]).add(G.ball(.16, 0), 0x767c98, X + .05, .06, Z + .34);
      else if (t === '.' && rnd() < .35) { const a = rnd(.35, -.35), b = rnd(.35, -.35); for (let i = 0; i < 3; i++) K.add(G.cone(.03, .13, 3), 0x8a9a4a, X + a + i * .05, .05, Z + b, [0, 0, (i - 1) * -.35]); }
      const raw = sim.raw(x, y);
      if (raw) { const c = new Kit(); crop(c, raw); const m = c.mesh(); m.position.set(X, 0, Z); this.land.add(m); this.crops.set(key(x, y), m); }
    }
    if (front) { // 土路邊緣的小石頭、起點的殭屍洞
      for (const [x, y] of sim.s.path) for (let i = 0; i < 3; i++) K.add(G.ball(.05 + rnd(.04), 0), [0x9c6f42, 0xd2a56b, 0x8d6038][i], wx(x) + rnd(.42, -.42), -.02, wz(y) + rnd(.42, -.42));
      const [a, c] = sim.s.path, X = wx(a[0]), Z = wz(a[1]); K.add(G.ball(.62, 0), 0x6a5a66, X, .12, Z - .28, [0, .4, 0], [1.1, 1, .55]).add(G.ball(.42, 0), 0x7d6b78, X - .42, .08, Z, [.3, 0, 0]).add(G.ball(.4, 0), 0x5c4e59, X + .42, .08, Z - .05, [0, .5, .2]).add(G.box(.5, .5, .1), 0x1e1722, X, .2, Z + .05).add(G.cone(.07, .5, 4), 0x9adf6a, X - .3, .6, Z - .1).add(G.cone(.07, .4, 4), 0x9adf6a, X + .32, .55, Z - .1);
    }
    else if (sim.land === 'base') for (const [x, z] of [[6, 3.5], [6.3, 4.3], [5.4, 4.1]]) K.add(G.cyl(.16, .16, .02, 8), 0x67ad60, wx(x), -.17, wz(z));
    K.add(G.box(W + .24, .1, H + .24), 0x96a35a, 0, -.4, 0); K.add(G.box(W + .1, .5, H + .1), 0xa9714a, 0, -.7, 0);
    rock.add(G.box(W - .3, .5, H - .4), 0x8f5d42, 0, -1.15, 0);
    for (let i = 0; i < W * H / 3; i++) { const x = rnd(W / 2 - .7, -W / 2 + .7), z = rnd(H / 2 - .5, -H / 2 + .5), e = 1 - Math.max(Math.abs(x) / (W / 2), Math.abs(z) / (H / 2)), h = 1.2 + e * 5 + rnd(1); rock.add(G.cone(1.1 + rnd(.8), h, 6), [0x7c5046, 0x6b4650, 0x8a5a48][i % 3], x, -1.2 - h / 2, z, [Math.PI, rnd(3), 0]); }
    for (let i = 0; i < W - 2; i++) rock.add(G.cone(.8, 1.3 + rnd(1), 6), i % 2 ? 0x8a5a48 : 0x7c5046, -W / 2 + .8 + i * 1.13, -1.8, H / 2 - .55, [Math.PI, i, 0]);
    this.land.add(K.mesh(), rock.mesh(MAT, false));
  }
  sky() {
    this.clouds = []; const cm = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, transparent: true, opacity: .82 });
    for (let i = 0; i < 7; i++) { const c = new Kit(); for (let j = 0; j < 5; j++) c.add(G.ball(.7 + rnd(.6)), 0xffe6e0, (j - 2) * .95, rnd(.3), rnd(.5), [0, 0, 0], [1.2, .6, 1]); const m = c.mesh(cm, false); m.receiveShadow = false; m.position.set(-14 + i * 4.8, -4.4 - rnd(2), [-9, 7.5][i % 2] + rnd(1.5)); m.userData.v = .08 + rnd(.12); this.clouds.push(m); this.scene.add(m); }
  }
  overlay() {
    const flat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false });
    this.hl = new THREE.InstancedMesh(new THREE.PlaneGeometry(.9, .9).rotateX(-Math.PI / 2), flat(0xffffff, .42), 400); this.hl.count = 0; this.hl.frustumCulled = false;
    this.pathM = new THREE.InstancedMesh(G.box(.62, .07, .62), flat(0xffffff, .85), 400); this.pathM.count = 0; this.pathM.frustumCulled = false;
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(.62, .045, 6, 28).rotateX(Math.PI / 2), flat(0xffd45e, 1)); this.ring.visible = false;
    this.mark = new THREE.Group(); const a = new Kit(); a.add(G.cone(.2, .36, 4), 0xffd45e, 0, .2, 0, [Math.PI, 0, 0]).add(G.box(.14, .26, .14), 0xffd45e, 0, .46, 0); this.mark.add(a.mesh(new THREE.MeshBasicMaterial({ vertexColors: true }), false)); this.mark.visible = false;
    this.hand = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 8), flat(0xffffff, .9)); this.hand.visible = false;
    this.scene.add(this.hl, this.pathM, this.ring, this.mark, this.hand);
  }
  inst(m, cells, y) { const M = new THREE.Matrix4(); cells.forEach(([x, z], i) => m.setMatrixAt(i, M.makeTranslation(wx(x), y, wz(z)))); m.count = cells.length; m.instanceMatrix.needsUpdate = true; }
  label(text) { // 地圖上的說明牌
    const c = document.createElement('canvas'), g = c.getContext('2d'), f = 'bold 34px "PingFang TC","Noto Sans TC",sans-serif', L = text.split('\n'); g.font = f; c.width = Math.max(...L.map(l => g.measureText(l).width)) + 44; c.height = L.length * 42 + 26;
    g.fillStyle = '#fff6e0'; g.beginPath(); g.roundRect(0, 0, c.width, c.height, 18); g.fill(); g.fillStyle = '#2a2d4a'; g.font = f; g.textAlign = 'center'; L.forEach((l, i) => g.fillText(l, c.width / 2, 47 + i * 42));
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); m.scale.set(c.width / 88, c.height / 88, 1); m.renderOrder = 4; return m;
  }
  fogs(sim) { // 還沒開放的區域蓋上雲霧
    const key0 = sim.land + sim.s.role + Math.min(9, sim.s.day); if (this.fogKey === key0) return; this.fogKey = key0; this.wipe('fog'); if (sim.land !== 'base') return; const o = this.fog = new THREE.Group(), K = new Kit(); let n = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!sim.open(x, y)) { const r = ((x * 73 + y * 151) % 17) / 17; n++; K.add(G.box(1, .5, 1), (x + y) % 2 ? 0xc3ccd9 : 0xbac4d3, wx(x), .16, wz(y)); if (r > .45) K.add(G.ball(.3 + r * .25), 0xd8dfe8, wx(x) + r - .7, .42, wz(y) + .3 - r * .5, [0, 0, 0], [1.3, .55, 1.1]); }
    if (n) { const m = K.mesh(); m.castShadow = false; o.add(m); for (const z of ZONES) if (z.day > sim.s.day) { const [a, b, c, d] = z.r[z.r.length - 1], l = this.label(`第 ${z.day} 天\n${z.name}`); l.position.set(wx((a + c) / 2), 1, wz((b + d) / 2)); o.add(l); } } this.scene.add(o);
  }
  hints(sim) { // 建議位置：虛線框＋小圖
    const L = sim.s.front || this.gh ? [] : sim.plots(), key0 = L.map(p => p.k + p.x + ',' + p.y).join(' '); if (this.plotKey === key0) return; this.plotKey = key0; this.wipe('plot'); if (!L.length) return; const o = this.plot = new THREE.Group(), K = new Kit();
    for (const p of L) { const n = KINDS[p.k].size || 1, X = wx(p.x) + (n - 1) / 2, Z = wz(p.y) + (n - 1) / 2, e = n / 2 - .07; for (let i = 0; i < n * 3; i++) { const q = -e + (i + .5) * (2 * e / (n * 3)), w = 2 * e / (n * 3) * .6; for (const v of [-e, e]) K.add(G.box(w, .02, .06), 0xfff6e0, X + q, .03, Z + v).add(G.box(.06, .02, w), 0xfff6e0, X + v, .03, Z + q); }
      if (!this.tex[p.k]) { const im = new Image(), t = this.tex[p.k] = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; im.onload = () => { t.needsUpdate = true; }; im.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(ICON[p.k]); }
      const m = new THREE.Mesh(this.plotG ||= new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: this.tex[p.k], transparent: true, opacity: .6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40 })); m.scale.setScalar(n * .62); m.position.set(X, .06, Z); o.add(m); }
    const m = K.mesh(); m.castShadow = false; o.add(m); this.scene.add(o);
  }
  wipe(k) { const o = this[k]; if (!o) return; this.scene.remove(o); o.traverse(m => { if (m.geometry && m.geometry !== this.plotG && !m.isSprite) m.geometry.dispose(); if (m.isSprite) { m.material.map.dispose(); m.material.dispose(); } }); this[k] = null; }
  drop(id) { const m = this.objs.get(id); if (m) { this.scene.remove(m); this.objs.delete(id); } }
  cells(list) { this.inst(this.hl, list || [], .03); }
  path(list, bad) { this.inst(this.pathM, list || [], .1); this.pathM.material.color.set(bad ? 0xff5a4d : 0xffe38a); }
  select(p) { this.ring.visible = !!p; if (p) { this.ring.position.set(wx(p.x), .12, wz(p.y)); this.ring.scale.setScalar(p.s || 1); } }
  point(p) { this.mark.visible = !!p; if (p) this.mark.position.set(wx(p.x), p.h || 1, wz(p.y)); }
  guide(cells) { this.guideC = cells; this.hand.visible = !!cells; }
  ghost(k, x, y, ok, raw) {
    if (this.gh) { this.scene.remove(this.gh); this.gh = null; } if (!k) return;
    this.gh = KINDS[k] ? building(k, raw) : decoration(k); const n2 = KINDS[k]?.size === 2; this.gh.position.set(wx(x) + (n2 ? .5 : 0), 0, wz(y) + (n2 ? .5 : 0)); if (n2) this.gh.scale.setScalar(1.95); this.scene.add(this.gh); this.ghCrop = key(x, y);
    this.select(n2 ? { x: x + .5, y: y + .5, s: 1.9 } : { x, y }); if (!ok) this.ring.material.color.set(0xff5a4d); else this.ring.material.color.set(0xffd45e);
  }
  // 版面：把整座島塞進 UI 之間的空位
  resize(pad) {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return; this.pad = pad;
    this.r.setSize(w, h, false); const c = this.cam; c.aspect = w / h; c.clearViewOffset(); c.updateProjectionMatrix();
    const aw = (w - pad.l - pad.r) / w, ah = (h - pad.t - pad.b) / h, el = .98, v = new THREE.Vector3(); let box;
    const fit = d => { c.position.set(0, Math.sin(el) * d, Math.cos(el) * d); c.lookAt(0, 0, 0); c.updateMatrixWorld(); box = [9, -9, 9, -9];
      for (const x of [-W / 2 - .1, W / 2 + .1]) for (const [y, z] of [[1, -H / 2], [-.9, H / 2]]) { v.set(x, y, z).project(c); box = [Math.min(box[0], v.x), Math.max(box[1], v.x), Math.min(box[2], v.y), Math.max(box[3], v.y)]; }
      return (box[1] - box[0]) / 2 <= aw && (box[3] - box[2]) / 2 <= ah; };
    let lo = 8, hi = 260; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (fit(m)) hi = m; else lo = m; } fit(hi);
    const cx = (box[0] + box[1]) / 2, cy = (box[2] + box[3]) / 2, tx = (pad.l + (w - pad.r)) / 2, ty = (pad.t + (h - pad.b)) / 2;
    this.off = [(cx + 1) / 2 * w - tx, (1 - cy) / 2 * h - ty]; this.window(); c.updateMatrixWorld();
  }
  // 縮放與移動：z 倍率，px、py 是可視範圍左上角
  window() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight, z = this.z, k = 1 - 1 / z, lim = (p, n) => Math.max(-n * k * .3, Math.min(n * k * 1.3, p));
    this.px = lim(this.px, w); this.py = lim(this.py, h); this.cam.setViewOffset(w, h, this.off[0] + this.px, this.off[1] + this.py, w / z, h / z);
  }
  zoomAt(z, sx, sy) { const bx = this.px + sx / this.z, by = this.py + sy / this.z; this.z = Math.max(1, Math.min(6, z)); this.px = bx - sx / this.z; this.py = by - sy / this.z; this.window(); }
  panBy(dx, dy) { this.px -= dx / this.z; this.py -= dy / this.z; this.window(); }
  home(b, box) { // 格子太小時自動放大到好點的大小，對準指揮部。box＝只開放一小塊時，對準那一塊
    this.zoomReset(); if (box) { const [x0, y0, x1, y1] = box, c = [[x0 - .6, y0 - .6], [x1 + .6, y0 - .6], [x0 - .6, y1 + .6], [x1 + .6, y1 + .6]].map(q => this.screen(...q)), X = c.map(q => q[0]), Y = c.map(q => q[1]), l = Math.min(...X), r = Math.max(...X), t = Math.min(...Y), u = Math.max(...Y), p = { ...this.pad, t: this.pad.t + 14, b: this.pad.b + 52 }, // 下面留給提示框
        w = this.canvas.clientWidth - p.l - p.r, h = this.canvas.clientHeight - p.t - p.b, z = Math.min(4, w / (r - l), h / (u - t));
      if (z > 1.1 && z * (this.screen(b.x + 1, b.y)[0] - this.screen(b.x, b.y)[0]) >= 40) { this.z = z; this.px = (l + r) / 2 - (p.l + w / 2) / z; this.py = (t + u) / 2 - (p.t + h / 2) / z; return this.window(); } } const [x] = this.screen(b.x, b.y), [x2] = this.screen(b.x + 1, b.y), cell = x2 - x; if (cell >= 40) return;
    const p = this.pad, w = this.canvas.clientWidth, h = this.canvas.clientHeight, [sx, sy] = this.screen(b.x + .5, b.y + .5); this.z = Math.min(6, 42 / cell); this.px = sx - (p.l + w - p.r) / 2 / this.z; this.py = sy - (p.t + h - p.b) / 2 / this.z; this.window();
  }
  zoomReset() { this.z = 1; this.px = this.py = 0; if (this.off) this.window(); }
  screen(x, y, h = 0) { const v = new THREE.Vector3(wx(x), h, wz(y)).project(this.cam); return [(v.x + 1) / 2 * this.canvas.clientWidth, (1 - v.y) / 2 * this.canvas.clientHeight]; }
  pick(px, py) {
    const v = new THREE.Vector2(px / this.canvas.clientWidth * 2 - 1, 1 - py / this.canvas.clientHeight * 2), rc = new THREE.Raycaster(); rc.setFromCamera(v, this.cam);
    const p = rc.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3()); if (!p) return null;
    const x = Math.round(p.x + (W - 1) / 2), y = Math.round(p.z + (H - 1) / 2); return x >= 0 && y >= 0 && x < W && y < H ? [x, y] : null;
  }
  // 路線上的位置：彎道走圓弧
  at(l, p) {
    const N = [l.a, ...l.path, l.z], i = Math.max(0, Math.min(N.length - 1, Math.round(p))), c = N[i], u = p - i;
    const a = N[i - 1] || c, b = N[i + 1] || c;
    if (!N[i - 1] || !N[i + 1]) { const n = N[i + 1] || c, m = N[i - 1] || c, dx = n[0] - m[0], dy = n[1] - m[1]; return [c[0] + dx * u, c[1] + dy * u, Math.atan2(dx, dy)]; }
    const A = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], B = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2], t = u + .5, q = 1 - t;
    const dx = 2 * q * (c[0] - A[0]) + 2 * t * (B[0] - c[0]), dy = 2 * q * (c[1] - A[1]) + 2 * t * (B[1] - c[1]);
    return [q * q * A[0] + 2 * q * t * c[0] + t * t * B[0], q * q * A[1] + 2 * q * t * c[1] + t * t * B[1], Math.atan2(dx, dy)];
  }
  sync(sim) {
    const s = sim.s, keep = new Set();
    for (const o of [...s.b, ...s.decos]) {
      keep.add(o.id); if (this.objs.has(o.id)) { this.objs.get(o.id).userData.o = o; continue; }
      const m = o.k in KINDS || o.k === 'hq' ? building(sim.s.front ? 'castle' : o.k, sim.raw(o.x, o.y)) : decoration(o.k), st = sizeOf(o) === 2 ? .5 : 0; if (o.k !== 'hq' && st) m.userData.big = 1.95;
      m.position.set(wx(o.x) + st, 0, wz(o.y) + st); m.userData.born = this.fresh ? this.time : -9; m.userData.o = o;
      if (KINDS[o.k]?.out || o.k === 'drill') { const sp = m.userData.bub = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, transparent: true })); sp.scale.setScalar(.52); sp.position.set(.3, 1.35, 0); sp.visible = false; sp.renderOrder = 5; m.add(sp); }
      this.scene.add(m); this.objs.set(o.id, m);
    }
    for (const [id, m] of this.objs) if (!keep.has(id)) { this.scene.remove(m); this.objs.delete(id); }
    for (const [k, m] of this.crops) m.visible = !sim.cell.has(k) && k !== (this.gh && this.ghCrop) && sim.open(...k.split(',').map(Number));
    this.fogs(sim); this.hints(sim);
    const K = new Kit();
    s.lines.forEach(l => {
      const n = l.path.length, c = LINE_COLORS[l.id % 8];
      for (let p = .5, q = 0; p < n + .49; p += .125, q++) { const [x, y, a] = this.at(l, p + .0625); K.add(G.box(.56, .035, .19), 0x5d5a63, wx(x), .02, wz(y), [0, a, 0]); if (q % 4 < 2) K.add(G.box(.035, .012, .125), 0xf3e2a8, wx(x), .043, wz(y), [0, a, 0]); }
      if (l.cars) for (let p = .5; p < n + .49; p += .125) { const [x, y, a] = this.at(l, p + .0625), e = l.cars > 1 ? 0xffc94d : 0xf4f1e6; for (const u of [-.25, .25]) K.add(G.box(.05, .016, .19), e, wx(x) + Math.cos(a) * u, .043, wz(y) - Math.sin(a) * u, [0, a, 0]); } // 2 級白邊、3 級金邊
      for (const p of [.6, n + .4]) { const [x, y, a] = this.at(l, p); K.add(G.box(.56, .02, .09), c, wx(x), .043, wz(y), [0, a, 0]); }
    });
    if (this.railM) { this.scene.remove(this.railM); this.railM.geometry.dispose(); } this.railM = K.mesh(); this.railM.castShadow = false; if (K.pos.length) this.scene.add(this.railM);
    const live = new Set();
    for (const l of s.lines) {
      live.add(l.id); if (this.trains.has(l.id)) { this.trains.get(l.id).l = l; continue; }
      const c = LINE_COLORS[l.id % 8], g = new THREE.Group(), box = new Kit(); box.add(G.box(.2, .15, .13), ITEMS[sim.itemOf(l)].color, 0, .22, 0); this.scene.add(g);
      this.trains.set(l.id, { g, l, e: engine(c), w: wagon(c), box: box.mesh(), pool: [] });
    }
    for (const [id, t] of this.trains) if (!live.has(id)) { this.scene.remove(t.g); this.trains.delete(id); }
    for (const k of ['cat', 'peng', 'fox']) if (!sim.s.front && sim.has(k) && !this.pets.some(p => p.k === k)) { const m = pet(k); m.scale.setScalar(1.25); m.position.set(wx(10), 0, wz(8)); this.scene.add(m); this.pets.push({ k, m, x: 10, y: 8, tx: 10, ty: 8, w: 1 }); }
    this.pets = this.pets.filter(p => sim.has(p.k) || (this.scene.remove(p.m), false));
    this.fresh = true;
  }
  reset() { for (const m of this.objs.values()) this.scene.remove(m); this.objs.clear(); }
  clear() { this.battle = null; for (const k of ['fog', 'plot']) this.wipe(k); this.fogKey = this.plotKey = ''; for (const m of this.puffs) this.scene.remove(m); this.puffs = []; this.route(null); this.range(null); for (const m of this.objs.values()) this.scene.remove(m); for (const t of this.trains.values()) this.scene.remove(t.g); for (const p of this.pets) this.scene.remove(p.m); this.objs.clear(); this.trains.clear(); this.pets = []; this.fresh = false; }
  puff(X, Y, Z, c = 0xffffff, r = .09, up = .5) {
    if (this.puffs.length > 110) return; const m = new THREE.Mesh(this.pg ||= G.ball(1), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .75 }));
    m.position.set(X, Y, Z); m.scale.setScalar(r); m.userData = { t: 0, r, vx: Math.random() * .3 - .15, vy: up + Math.random() * .2, vz: Math.random() * .3 - .15 }; this.scene.add(m); this.puffs.push(m);
  }
  burst(x, y, c) { for (let i = 0; i < 9; i++) this.puff(wx(x) + Math.random() * .6 - .3, .3 + Math.random() * .4, wz(y) + Math.random() * .6 - .3, c, .08, .7); }
  night(on) { this.hemi.intensity = on ? 1.75 : 1.9; this.hemi.color.set(on ? 0xb9c8ff : 0xe8f0ff); this.sun.intensity = on ? 1.5 : 2.5; this.sun.color.set(on ? 0xd3dcff : 0xffe2b8); }
  victory(done) { // 援軍直升機飛過，放煙火
    const mk = c => { const g = new THREE.Group(), K = new Kit(); K.add(G.ball(.42), c, 0, 0, 0, [0, 0, 0], [.85, .85, 1.3]).add(G.ball(.3), 0xbfe6ff, 0, .04, .32, [0, 0, 0], [.8, .75, .8]).add(G.cyl(.05, .1, .95, 7), c, 0, .08, -.85, [1.571, 0, 0]).add(G.box(.04, .34, .2), C.red, 0, .22, -1.3).add(G.cyl(.03, .03, .2, 5), C.dark, 0, .42, 0); for (const x of [-.26, .26]) K.add(G.box(.05, .05, .95), C.dark, x, -.46, 0).add(G.box(.04, .2, .04), C.dark, x, -.36, .2).add(G.box(.04, .2, .04), C.dark, x, -.36, -.2);
      const b = new Kit(); b.add(G.box(2, .025, .1), C.dark, 0, 0, 0).add(G.box(.1, .025, 2), C.dark, 0, 0, 0); const r = b.mesh(); r.position.y = .53; g.add(K.mesh(), r); g.userData.r = r; g.scale.setScalar(1.15); this.scene.add(g); return g; };
    const cv = new THREE.CatmullRomCurve3([[-15, 5, 1], [-6, 3.2, 1.5], [0, 2.6, 0], [4.5, 2.6, 2], [9, 4, -1], [16, 8, -5]].map(p => new THREE.Vector3(...p)));
    this.show = { parts: [OLIVE, 0x5b6be0, 0xe8873a].map(mk), cv, t: 0, done };
  }
  // ── 防守戰 ──
  route(path) { // 路上的箭頭標出殭屍行進方向
    if (this.rt) { this.scene.remove(this.rt); this.rt.geometry.dispose(); this.rt = null; } if (!path?.length) return; const K = new Kit();
    path.forEach(([x, y], i) => { const n = path[i + 1]; if (!n || i % 2) return; K.add(G.cone(.16, .4, 3), 0xff5a4d, wx(x), .06, wz(y), [1.571, 0, -Math.atan2(n[0] - x, n[1] - y)], [1, 1, .3]); });
    this.rt = K.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .8 }), false); this.scene.add(this.rt);
  }
  range(d, r) { if (!this.rg) { this.rg = new THREE.Mesh(new THREE.RingGeometry(.96, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .75, depthWrite: false })); this.scene.add(this.rg); } this.rg.visible = !!d; if (d) { this.rg.position.set(wx(d.x), .1, wz(d.y)); this.rg.scale.setScalar(r + .25); } }
  shot(e) {
    const m = this.objs.get(e.d.id), h = m?.userData.head; if (!h) return; const X = wx(e.x), Z = wz(e.y), a = Math.atan2(X - m.position.x, Z - m.position.z); h.rotation.y = a; m.userData.kick = .1;
    const bx = m.position.x + Math.sin(a) * .5, bz = m.position.z + Math.cos(a) * .5;
    if (e.d.k === 'laser') { const t = this.tracer(true); t.position.set((bx + X) / 2, .55, (bz + Z) / 2); t.scale.set(2, 2, Math.hypot(X - bx, Z - bz)); t.rotation.y = a; t.visible = true; t.userData.t = .12; this.puff(X, .5, Z, 0xff8ab0, .12, .3); }
    else if (e.d.k === 'gun') { const t = this.tracer(); t.position.set((bx + X) / 2, .48, (bz + Z) / 2); t.scale.set(1, 1, Math.hypot(X - bx, Z - bz)); t.rotation.y = a; t.visible = true; t.userData.t = .06; }
    else if (e.d.k === 'tesla') { const t = this.tracer(); t.position.set((m.position.x + X) / 2, .85, (m.position.z + Z) / 2); t.scale.set(1.6, 1.6, Math.hypot(X - m.position.x, Z - m.position.z)); t.rotation.y = a; t.visible = true; t.userData.t = .1; this.puff(X, .6, Z, 0x9fe0ff, .12, .2); }
    else if (e.d.k === 'fire') for (let i = 1; i < 4; i++) this.puff(m.position.x + Math.sin(a) * i * .42, .45, m.position.z + Math.cos(a) * i * .42, [0xffd45e, 0xff8a2a, 0xe0483a][i - 1], .07 + i * .05, .3);
    else { this.puff(bx, .8, bz, 0xffffff, .16, .4); this.boom(e.x, e.y, e.d.k === 'missile' ? 18 : 8, e.d.k === 'burn' ? [0xff8a2a, 0xe0483a, 0xffd45e] : undefined); }
  }
  tracer(hot) { this.tr ||= []; let t = this.tr.find(x => !x.visible); if (!t) { t = new THREE.Mesh(G.box(.035, .035, 1), new THREE.MeshBasicMaterial({ color: 0xfff0a0 })); this.scene.add(t); this.tr.push(t); } t.material.color.set(hot ? 0xff4d88 : 0xfff0a0); return t; }
  hop(e) { const t = this.tracer(), X = wx(e.x), Z = wz(e.y), X2 = wx(e.x2), Z2 = wz(e.y2); t.position.set((X + X2) / 2, .6, (Z + Z2) / 2); t.scale.set(1.6, 1.6, Math.hypot(X2 - X, Z2 - Z)); t.rotation.y = Math.atan2(X2 - X, Z2 - Z); t.visible = true; t.userData.t = .1; this.puff(X2, .6, Z2, 0xb58cff, .12, .2); }
  boom(x, y, n = 14, c = [0xffd45e, 0xff8a2a, 0x8a8490]) { for (let i = 0; i < n; i++) this.puff(wx(x) + (Math.random() - .5) * 1.2, .2 + Math.random() * .5, wz(y) + (Math.random() - .5) * 1.2, c[i % c.length], .16, .8); }
  zombies(B, dt) {
    this.zm ||= new Map(); this.zg ||= {}; const live = new Set(), T = this.time;
    if (B) for (const z of B.z) {
      live.add(z.id); let m = this.zm.get(z.id);
      if (!m) { m = new THREE.Mesh(this.zg[z.k] ||= zombie(z.k), ZMAT); m.castShadow = true; m.scale.setScalar({ walk: 1.3, run: 1.2, big: 1.7, king: 2.5, racer: 2, doctor: 2.2, mini: .85, shield: 1.4, fly: 1.25, split: 1.5 }[z.k]); const b = new THREE.Mesh(this.bg ||= G.box(.5, .05, .05), new THREE.MeshBasicMaterial({ color: 0xff5a4d })); b.position.y = 1.02; b.visible = false; m.add(b); this.scene.add(m); this.zm.set(z.id, m); }
      const ice = z.ice > 0, w = ice ? 0 : T * (z.k === 'run' || z.k === 'racer' ? 13 : 7) + z.id; m.position.set(wx(z.x) + z.off * (z.fy ? 1 : 0), Math.abs(Math.sin(w)) * .06 + (z.k === 'fly' ? .55 + Math.sin(T * 5 + z.id) * .08 : 0), wz(z.y) + z.off * (z.fx ? 1 : 0)); if (z.fx !== undefined) m.rotation.y = Math.atan2(z.fx, z.fy); m.rotation.z = Math.sin(w) * .13; m.material = z.flash > 0 ? ZHIT : ice ? ZICE : ZMAT;
      const b = m.children[0], q = Math.max(0, z.hp / z.max); b.visible = q < 1; b.scale.x = q || .01;
    }
    for (const [id, m] of this.zm) if (!live.has(id)) { this.scene.remove(m); this.zm.delete(id); }
    for (const t of this.tr || []) if (t.visible && (t.userData.t -= dt) <= 0) t.visible = false;
  }
  frame(sim, dt) {
    this.time += dt; const T = this.time;
    for (const m of this.objs.values()) {
      const u = m.userData, a = T - u.born, b = u.o; const sc = a < .35 ? 1 + Math.sin(a / .35 * Math.PI) * .18 * (1 - a / .35) - (1 - Math.min(1, a / .15)) * .5 : 1;
      const pk = b.part ? b.part.k + b.part.lv : ''; if ((u.pk || '') !== pk) { u.pk = pk; if (u.gem) m.remove(u.gem); u.gem = null; if (pk) { u.gem = new THREE.Mesh(this.gg ||= new THREE.OctahedronGeometry(.15), new THREE.MeshLambertMaterial({ color: PARTS[b.part.k].color, emissive: PARTS[b.part.k].color, emissiveIntensity: .35, flatShading: true })); u.gem.scale.setScalar(1 + b.part.lv * .25); m.add(u.gem); } } // 裝了零件的塔上面有寶石
      if (u.gem) { u.gem.position.set(0, 1.25 + Math.sin(T * 2.5) * .04, 0); u.gem.rotation.y = T * 2; }
      if (u.head) { u.kick = Math.max(0, (u.kick || 0) - dt); u.head.position.y = .32 - u.kick * .4; }
      const bg = u.big || 1; m.scale.set(bg * sc * (1 + (TOWERS[b.k] ? (b.lv || 0) * .1 : 0)), bg * sc * (b.busy ? 1 + Math.sin(T * 7 + b.id) * .018 : 1), bg * sc);
      if (u.spin && (b.busy || b.k === 'hq')) u.spin.rotation[u.axis] += dt * (b.k === 'hq' ? .8 : 2.4 + (b.lv || 0) * 1.4);
      if (b.busy && (b.k.startsWith('smelt') || b.k.startsWith('refine') || b.k === 'mess') && Math.random() < dt * 1.6) this.puff(m.position.x + (b.k === 'smelt' ? .22 : .2), b.k === 'smelt' ? 1.1 : .9, m.position.z - (b.k === 'smelt' ? .2 : .2), b.k === 'smelt' ? 0xb9b4bd : 0xe6e2d4, .08);
      if (u.bub) { // 泡泡：缺料顯示缺什麼；塞滿顯示自己的產品
        let need = null; const nd = sim.need(b.k); if (nd && !b.busy && b.out < sim.buf(b)) for (const i in nd) if ((b.inb[i] || 0) < nd[i]) need = need || i;
        u.wait = need || b.out >= sim.buf(b) ? (u.wait || 0) + dt : 0; const item = need || sim.outOf(b);
        u.bub.visible = u.wait > 2.5; if (u.bub.visible) { if (u.bub.material.map !== this.tex[item]) { u.bub.material.map = this.tex[item]; u.bub.material.needsUpdate = true; } u.bub.material.opacity = need ? .55 + .45 * Math.sin(T * 5) ** 2 : 1; u.bub.position.y = 1.35 + Math.sin(T * 3) * .05; }
      }
    }
    const v = sim.speed();
    for (const t of this.trains.values()) { // 一條路同時有好幾台車，都往同一個方向開
      const l = t.l, len = l.path.length + 1, run = l.run || [];
      while (t.pool.length < run.length) { const g = new THREE.Group(), e = t.e.clone(), w = [0, 1].map(() => { const m = t.w.clone(); m.userData.c = [.075, -.075].map(z => { const b = t.box.clone(); b.position.z = z; m.add(b); return b; }); g.add(m); return m; }); g.add(e); t.g.add(g); t.pool.push({ g, e, w }); }
      t.pool.forEach((q, j) => {
        const c = run[j]; q.g.visible = !!c; if (!c) return; const p = .6 + Math.min(1, c.p / len) * (len - 1.2), put = (m, u) => { const [x, y, a] = this.at(l, Math.max(0, u)); m.position.set(wx(x), .035, wz(y)); m.rotation.y = a; };
        put(q.e, p); q.w.forEach((m, i) => { put(m, p - .44 * (i + 1)); m.visible = c.n > i * 2 && p - .44 * (i + 1) > .3; m.userData.c.forEach((b, k) => { b.visible = c.n > i * 2 + k; }); });
        if (Math.random() < dt * v * .4) this.puff(q.e.position.x, .15, q.e.position.z, 0xd9c9a0, .05, .2);
      });
    }
    for (const p of this.pets) {
      const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy);
      if (d < .05) { p.w -= dt; if (p.w < 0) { const o = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [Math.round(p.x) + a, Math.round(p.y) + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < W && b < H && !'~#wbtgc'.includes(sim.terrain(a, b)) && !sim.cell.has(key(a, b)) && !sim.rails.has(key(a, b)) && !sim.deco.has(key(a, b))); if (o.length) [p.tx, p.ty] = o[Math.random() * o.length | 0]; p.w = Math.random() * 2.5; } }
      else { const st = Math.min(d, dt * .8); p.x += dx / d * st; p.y += dy / d * st; p.m.rotation.y = Math.atan2(dx, dy); }
      p.m.position.set(wx(p.x), d > .05 ? Math.abs(Math.sin(T * 9)) * .05 : 0, wz(p.y)); p.m.rotation.z = d > .05 ? Math.sin(T * 9) * (p.k === 'peng' ? .16 : .05) : 0;
    }
    this.puffs = this.puffs.filter(m => { const u = m.userData; u.t += dt; const k = u.t / 1.1; if (k >= 1) { this.scene.remove(m); m.material.dispose(); return false; } m.position.x += u.vx * dt; m.position.y += u.vy * dt; m.position.z += u.vz * dt; m.scale.setScalar(u.r * (1 + k * 1.2)); m.material.opacity = .75 * (1 - k); return true; });
    for (const c of this.clouds) { c.position.x += c.userData.v * dt; if (c.position.x > 18) c.position.x = -18; }
    if (this.mark.visible) this.mark.children[0].position.y = Math.abs(Math.sin(T * 4)) * .25; if (this.ring.visible) this.ring.rotation.y = T;
    if (this.guideC) { const g = this.guideC, u = (T * 2.2) % (g.length + 1), i = Math.min(g.length - 1, u | 0), f = i === g.length - 1 ? 0 : u - i, a = g[i], b = g[i + 1] || a; this.hand.position.set(wx(a[0] + (b[0] - a[0]) * f), .4, wz(a[1] + (b[1] - a[1]) * f)); this.hand.visible = true; } else this.hand.visible = false;
    if (this.show) { const w = this.show; w.t += dt / 8; w.parts.forEach((m, i) => { const q = Math.min(1, Math.max(0, w.t * 1.25 - i * .12)); m.position.copy(w.cv.getPoint(q)); m.position.z += (i - 1) * 1.3; const t = w.cv.getTangent(q); m.rotation.set(.12, Math.atan2(t.x, t.z), 0); m.userData.r.rotation.y = T * 25; }); if (Math.random() < dt * 5) this.boom(Math.random() * W, Math.random() * H, 9, [0xffd45e, 0xff7ba8, 0x9fe0ff]); if (w.t >= 1) { w.parts.forEach(m => this.scene.remove(m)); this.show = null; w.done(); } }
    this.zombies(this.battle, dt);
    this.r.render(this.scene, this.cam);
  }
}
