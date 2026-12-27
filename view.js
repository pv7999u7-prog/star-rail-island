// 星空鐵道島：3D 畫面（全部用程式做的低多邊形模型）
import * as THREE from './lib/three.module.min.js';
import { W, H, ITEMS, KINDS, terrain, rawAt, key, BUF } from './sim.js?v=1';
import { ICON } from './icons.js?v=1';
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
  if (raw === 'wheat') for (let i = 0; i < (small ? 5 : 16); i++) {
    const x = small ? rnd(.42, -.42) : -.36 + (i % 4) * .24 + rnd(.05, -.05), z = small ? rnd(.44, .34) : -.36 + (i >> 2) * .24 + rnd(.05, -.05), h = rnd(.34, .24);
    kit.add(G.cyl(.02, .025, h, 4), 0xc9a03a, x, h / 2, z).add(G.cone(.065, .2, 5), 0xf6c94f, x, h + .06, z);
  } else if (raw === 'berry') for (const [x, z, r] of small ? [[-.36, .36, .13], [.36, .36, .13]] : [[-.2, -.18, .25], [.2, -.05, .28], [-.12, .22, .23]]) {
    kit.add(G.ball(r), 0x4d9a57, x, r * .8, z);
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + x, e = i % 2 ? .5 : .95; kit.add(G.ball(.055, 0), i % 3 ? 0x6c5bd6 : 0x8f7ff0, x + Math.cos(a) * r * .9, r * (.7 + e * .7), z + Math.sin(a) * r * .8 + .03); }
  } else for (const [x, z, s] of small ? [[-.37, -.32, .62], [.37, -.3, .55]] : [[-.2, -.18, 1.05], [.22, .05, .85], [-.14, .3, .66]])
    kit.add(G.cyl(.05 * s, .07 * s, .3 * s, 5), C.brown, x, .15 * s, z).add(G.cone(.3 * s, .5 * s, 7), 0x2f7d58, x, .5 * s, z).add(G.cone(.24 * s, .44 * s, 7), 0x3f9468, x, .76 * s, z).add(G.cone(.16 * s, .34 * s, 7), 0x57ab78, x, 1 * s, z);
}
const roofGeo = (w, h, d) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(0, h); s.lineTo(w / 2, 0); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g; };
function building(k, raw) {
  const o = new THREE.Group(), K = new Kit(); let spin = null, axis = 'z';
  K.add(G.box(.94, .08, .94), 0xe9d3a4, 0, .04, 0);
  if (k === 'farm') {
    K.add(G.box(.56, .36, .46), C.red, 0, .26, -.06).add(roofGeo(.7, .26, .56), C.cream, 0, .44, -.06).add(G.box(.22, .26, .02), C.cream, 0, .21, .18)
      .add(G.box(.03, .3, .03), C.red, 0, .21, .19, [0, 0, .7]).add(G.box(.03, .3, .03), C.red, 0, .21, .19, [0, 0, -.7]);
    crop(K, raw, true);
  } else if (k === 'mill') {
    K.add(G.cyl(.24, .35, .72, 8), C.cream, 0, .44, 0).add(G.cyl(.36, .37, .08, 8), C.stone, 0, .12, 0).add(G.cone(.33, .32, 8), C.roof, 0, .96, 0).add(G.box(.16, .24, .04), C.brown, 0, .2, .33).add(G.box(.1, .1, .04), C.dark, 0, .52, .285);
    const b = new Kit(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; b.add(G.box(.05, .56, .03), C.brown, Math.sin(a) * -.28, Math.cos(a) * .28, 0, [0, 0, a]).add(G.box(.15, .4, .02), 0xffe9bd, Math.sin(a) * -.34 + Math.cos(a) * .07, Math.cos(a) * .34 + Math.sin(a) * .07, 0, [0, 0, a]); }
    b.add(G.ball(.07), C.gold); spin = b.mesh(); spin.position.set(0, .8, .36);
  } else if (k === 'jampot') {
    K.add(G.cyl(.38, .3, .4, 10), 0x5a5f86, 0, .34, 0).add(G.cyl(.41, .41, .07, 10), 0x7a80a8, 0, .55, 0).add(G.cyl(.35, .35, .03, 10), 0xe0457b, 0, .585, 0);
    for (const x of [-.44, .44]) K.add(G.box(.12, .06, .16), C.dark, x, .46, 0);
    for (let i = 0; i < 4; i++) K.add(G.cone(.07, .14, 5), C.orange, -.21 + i * .14, .13, .3);
    const b = new Kit(); b.add(G.cyl(.025, .025, .6, 5), C.tan, .14, .28, 0, [0, 0, -.35]).add(G.ball(.05), C.tan, .24, .56, 0); for (const [x, z] of [[-.15, .1], [.05, -.18], [-.08, -.1]]) b.add(G.ball(.06), 0xff7ba8, x, .03, z);
    spin = b.mesh(); spin.position.y = .6; axis = 'y';
  } else if (k === 'bakery') {
    K.add(G.box(.76, .42, .56), 0xf4d9a8, 0, .29, -.08).add(G.box(.84, .1, .64), 0xc96f2c, 0, .55, -.08).add(G.box(.2, .3, .03), 0x8d4a2a, -.2, .23, .21).add(G.box(.26, .18, .03), 0xffe38a, .17, .3, .21)
      .add(G.cyl(.08, .1, .42, 6), 0xb5543c, .24, .76, -.2).add(G.ball(.17), 0xf4a94f, -.12, .66, -.05, [0, 0, 0], [1.3, .8, .9]);
    for (let i = 0; i < 6; i++) K.add(G.box(.14, .035, .2), i % 2 ? C.cream : C.orange, -.35 + i * .14, .47, .28, [.45, 0, 0]);
  } else if (k === 'wood') {
    K.add(G.box(.6, .36, .5), 0xc48a48, -.06, .26, -.12).add(roofGeo(.76, .28, .62), 0x4d7a4a, -.06, .44, -.12);
    for (const [x, y] of [[-.3, .14], [-.12, .14], [-.21, .28]]) K.add(G.cyl(.075, .075, .24, 7), C.brown, x, y, .33, [Math.PI / 2, 0, 0]).add(G.cyl(.055, .055, .01, 7), 0xf0cc99, x, y, .456, [Math.PI / 2, 0, 0]);
    const b = new Kit(); b.add(G.cyl(.19, .19, .025, 12), 0xdfe4f2, 0, 0, 0, [Math.PI / 2, 0, 0]); for (let i = 0; i < 8; i++) b.add(G.box(.05, .05, .025), 0xdfe4f2, Math.cos(i * .785) * .19, Math.sin(i * .785) * .19, 0, [0, 0, i * .785 + .5]); b.add(G.ball(.04), C.dark, 0, 0, .02);
    K.add(G.box(.36, .12, .16), C.tan, .24, .14, .3); spin = b.mesh(); spin.position.set(.24, .26, .3);
  } else { // 車站 2x2
    K.pos = []; K.col = []; K.nor = [];
    K.add(G.box(1.96, .12, 1.96), 0xe9d3a4, 0, .06, 0).add(G.box(1.96, .03, .1), C.gold, 0, .13, .88).add(G.box(1.3, .62, .8), C.cream, 0, .43, -.3).add(roofGeo(1.02, .4, 1.5), C.roof, 0, .73, -.3, [0, Math.PI / 2, 0])
      .add(G.box(.5, .95, .5), C.cream, 0, .6, .05).add(G.cone(.45, .45, 4), C.red, 0, 1.3, .05, [0, Math.PI / 4, 0]).add(G.cyl(.17, .17, .04, 14), 0xffffff, 0, .86, .31, [Math.PI / 2, 0, 0]).add(G.box(.025, .12, .02), C.dark, 0, .9, .34).add(G.box(.09, .025, .02), C.dark, .035, .86, .34)
      .add(G.box(.26, .36, .03), C.brown, 0, .3, .31);
    for (const x of [-.47, .47]) K.add(G.box(.24, .24, .03), 0xffe38a, x, .46, .11);
    for (const x of [-.82, .82]) { K.add(G.cyl(.02, .025, .6, 5), C.dark, x, .42, .7).add(G.ball(.08), 0xffe38a, x, .76, .7); }
    K.add(G.box(.2, .18, .2), C.tan, -.5, .21, .62).add(G.box(.16, .14, .16), 0xe0457b, -.3, .19, .7).add(G.box(.42, .05, .13), C.brown, .45, .26, .62);
  }
  o.add(K.mesh()); if (spin) { o.add(spin); o.userData = { spin, axis }; } return o;
}
function decoration(k) {
  const K = new Kit();
  if (k === 'tree') { K.add(G.cyl(.05, .08, .4, 6), C.brown, 0, .2, 0); for (const [x, y, z, r, c] of [[0, .72, 0, .3, 0xffb9d0], [-.2, .55, .08, .22, 0xff9dbd], [.21, .54, -.05, .23, 0xf783a8], [.05, .5, .2, .18, 0xffc9db]]) K.add(G.ball(r), c, x, y, z); }
  else if (k === 'flower') { K.add(G.cyl(.36, .4, .1, 10), 0xb98650, 0, .05, 0).add(G.cyl(.33, .33, .03, 10), C.leaf, 0, .11, 0); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .08 * Math.sqrt(i) + .02; K.add(G.cyl(.012, .012, .14, 4), C.leaf, Math.cos(a) * r, .18, Math.sin(a) * r).add(G.ball(.06, 0), [0xffd45e, 0xff7ba8, 0xffffff][i % 3], Math.cos(a) * r, .27, Math.sin(a) * r); } }
  else if (k === 'lamp') K.add(G.cyl(.12, .14, .06, 8), C.dark, 0, .03, 0).add(G.cyl(.025, .03, .7, 6), C.dark, 0, .4, 0).add(G.ball(.12), 0xffe38a, 0, .82, 0).add(G.cone(.13, .1, 8), C.dark, 0, .95, 0);
  else K.add(G.box(.6, .05, .3), C.tan, 0, .3, 0).add(G.box(.6, .04, .13), 0xb67c38, 0, .17, .28).add(G.box(.6, .04, .13), 0xb67c38, 0, .17, -.28).add(G.box(.05, .3, .5), C.brown, -.2, .15, 0).add(G.box(.05, .3, .5), C.brown, .2, .15, 0).add(G.cyl(.07, .05, .08, 7), C.red, .1, .36, 0).add(G.ball(.06), 0xf4a94f, -.1, .35, .03);
  return K.mesh();
}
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
const engine = c => { const K = new Kit(); K.add(G.box(.26, .06, .46), C.dark, 0, .1, 0).add(G.cyl(.1, .1, .28, 8), c, 0, .22, .08, [Math.PI / 2, 0, 0]).add(G.cyl(.104, .104, .03, 8), C.gold, 0, .22, .16, [Math.PI / 2, 0, 0]).add(G.box(.25, .24, .18), c, 0, .25, -.13).add(G.box(.3, .04, .24), C.cream, 0, .39, -.13).add(G.cyl(.045, .03, .13, 7), C.dark, 0, .36, .15).add(G.ball(.035), 0xffe38a, 0, .24, .24); wheels(K, .14); return K.mesh(); };
const wheels = (K, d) => { for (const x of [-.14, .14]) for (const z of [-d, d]) K.add(G.cyl(.06, .06, .04, 8), 0x2a2d4a, x, .07, z, [0, 0, Math.PI / 2]); };
const wagon = c => { const K = new Kit(); K.add(G.box(.28, .05, .36), C.dark, 0, .11, 0).add(G.box(.28, .1, .03), c, 0, .18, .17).add(G.box(.28, .1, .03), c, 0, .18, -.17).add(G.box(.03, .1, .36), c, .13, .18, 0).add(G.box(.03, .1, .36), c, -.13, .18, 0); wheels(K, .11); return K.mesh(); };
export const LINE_COLORS = [0xd9583f, 0x3f7fb5, 0x4fa35a, 0xe8873a, 0x8a5fc9, 0x2ba3a0, 0xd65a96, 0x6b7fd6];

export class View {
  constructor(canvas) {
    this.canvas = canvas; const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(26, 1, 1, 120);
    this.hemi = new THREE.HemisphereLight(0xe8f0ff, 0xc98f7a, 1.9); this.sun = new THREE.DirectionalLight(0xffe2b8, 2.5);
    this.sun.position.set(-9, 14, 7); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -.0006; this.sun.shadow.normalBias = .03;
    Object.assign(this.sun.shadow.camera, { left: -10, right: 10, top: 9, bottom: -9, near: 1, far: 36 });
    this.scene.add(this.hemi, this.sun); this.objs = new Map(); this.trains = new Map(); this.crops = new Map(); this.puffs = []; this.pets = []; this.time = 0;
    this.tex = {}; for (const i in ITEMS) { const im = new Image(), t = this.tex[i] = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; im.onload = () => { t.needsUpdate = true; }; im.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(ICON[i]); }
    this.island(); this.overlay();
  }
  island() {
    seed = 7; const K = new Kit(), rock = new Kit();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const t = terrain(x, y), X = wx(x), Z = wz(y), odd = (x + y) % 2;
      if (t === '~') { K.add(G.box(1, .3, 1), odd ? 0x4fb3d9 : 0x59bde0, X, -.33, Z); continue; }
      const soil = t === 'w' ? (odd ? 0xb98c52 : 0xb08349) : t === 'b' ? (odd ? 0x86b85f : 0x7eb058) : t === 't' ? (odd ? 0x6aa85d : 0x63a157) : (odd ? 0x9bd06c : 0x91c863);
      K.add(G.box(1, .36, 1), soil, X, -.18, Z);
      if (t === '#') K.add(G.ball(.34, 0), C.stone, X - .1, .16, Z, [.4, .3, 0]).add(G.ball(.24, 0), 0xa7adc6, X + .22, .1, Z + .16, [0, .8, .3]).add(G.ball(.16, 0), 0x767c98, X + .05, .06, Z + .34);
      else if (t === '.' && rnd() < .35) { const a = rnd(.35, -.35), b = rnd(.35, -.35); for (let i = 0; i < 3; i++) K.add(G.cone(.03, .13, 3), 0x6fb04e, X + a + i * .05, .05, Z + b, [0, 0, (i - 1) * -.35]); }
      const raw = rawAt(x, y);
      if (raw) { const c = new Kit(); crop(c, raw); const m = c.mesh(); m.position.set(X, 0, Z); this.scene.add(m); this.crops.set(key(x, y), m); }
    }
    for (const [x, z] of [[6, 3.5], [6.3, 4.3], [5.4, 4.1]]) K.add(G.cyl(.16, .16, .02, 8), 0x67ad60, wx(x), -.17, wz(z));
    K.add(G.box(W + .24, .1, H + .24), 0x7fb857, 0, -.4, 0); K.add(G.box(W + .1, .5, H + .1), 0xa9714a, 0, -.7, 0);
    rock.add(G.box(W - .3, .5, H - .4), 0x8f5d42, 0, -1.15, 0);
    for (let i = 0; i < 46; i++) { const x = rnd(W / 2 - .7, -W / 2 + .7), z = rnd(H / 2 - .5, -H / 2 + .5), e = 1 - Math.max(Math.abs(x) / (W / 2), Math.abs(z) / (H / 2)), h = 1.2 + e * 5 + rnd(1); rock.add(G.cone(1.1 + rnd(.8), h, 6), [0x7c5046, 0x6b4650, 0x8a5a48][i % 3], x, -1.2 - h / 2, z, [Math.PI, rnd(3), 0]); }
    for (let i = 0; i < 12; i++) rock.add(G.cone(.8, 1.3 + rnd(1), 6), i % 2 ? 0x8a5a48 : 0x7c5046, -W / 2 + .8 + i * 1.13, -1.8, H / 2 - .55, [Math.PI, i, 0]);
    this.scene.add(K.mesh(), rock.mesh(MAT, false));
    this.clouds = []; const cm = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, transparent: true, opacity: .82 });
    for (let i = 0; i < 7; i++) { const c = new Kit(); for (let j = 0; j < 5; j++) c.add(G.ball(.7 + rnd(.6)), 0xffe6e0, (j - 2) * .95, rnd(.3), rnd(.5), [0, 0, 0], [1.2, .6, 1]); const m = c.mesh(cm, false); m.receiveShadow = false; m.position.set(-14 + i * 4.8, -4.4 - rnd(2), [-9, 7.5][i % 2] + rnd(1.5)); m.userData.v = .08 + rnd(.12); this.clouds.push(m); this.scene.add(m); }
  }
  overlay() {
    const flat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false });
    this.hl = new THREE.InstancedMesh(new THREE.PlaneGeometry(.9, .9).rotateX(-Math.PI / 2), flat(0xffffff, .42), W * H); this.hl.count = 0; this.hl.frustumCulled = false;
    this.pathM = new THREE.InstancedMesh(G.box(.62, .07, .62), flat(0xffffff, .85), W * H); this.pathM.count = 0; this.pathM.frustumCulled = false;
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(.62, .045, 6, 28).rotateX(Math.PI / 2), flat(0xffd45e, 1)); this.ring.visible = false;
    this.mark = new THREE.Group(); const a = new Kit(); a.add(G.cone(.2, .36, 4), 0xffd45e, 0, .2, 0, [Math.PI, 0, 0]).add(G.box(.14, .26, .14), 0xffd45e, 0, .46, 0); this.mark.add(a.mesh(new THREE.MeshBasicMaterial({ vertexColors: true }), false)); this.mark.visible = false;
    this.hand = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 8), flat(0xffffff, .9)); this.hand.visible = false;
    this.scene.add(this.hl, this.pathM, this.ring, this.mark, this.hand);
  }
  inst(m, cells, y) { const M = new THREE.Matrix4(); cells.forEach(([x, z], i) => m.setMatrixAt(i, M.makeTranslation(wx(x), y, wz(z)))); m.count = cells.length; m.instanceMatrix.needsUpdate = true; }
  cells(list) { this.inst(this.hl, list || [], .03); }
  path(list, bad) { this.inst(this.pathM, list || [], .1); this.pathM.material.color.set(bad ? 0xff5a4d : 0xffe38a); }
  select(p) { this.ring.visible = !!p; if (p) { this.ring.position.set(wx(p.x), .12, wz(p.y)); this.ring.scale.setScalar(p.s || 1); } }
  point(p) { this.mark.visible = !!p; if (p) this.mark.position.set(wx(p.x), p.h || 1, wz(p.y)); }
  guide(cells) { this.guideC = cells; this.hand.visible = !!cells; }
  ghost(k, x, y, ok) {
    if (this.gh) { this.scene.remove(this.gh); this.gh = null; } if (!k) return;
    this.gh = KINDS[k] ? building(k, rawAt(x, y)) : decoration(k); this.gh.position.set(wx(x), 0, wz(y)); this.scene.add(this.gh); this.ghCrop = key(x, y);
    this.select({ x, y }); if (!ok) this.ring.material.color.set(0xff5a4d); else this.ring.material.color.set(0xffd45e);
  }
  // 版面：把整座島塞進 UI 之間的空位
  resize(pad) {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return; this.pad = pad;
    this.r.setSize(w, h, false); const c = this.cam; c.aspect = w / h; c.clearViewOffset(); c.updateProjectionMatrix();
    const aw = (w - pad.l - pad.r) / w, ah = (h - pad.t - pad.b) / h, el = .98, v = new THREE.Vector3(); let box;
    const fit = d => { c.position.set(0, Math.sin(el) * d, Math.cos(el) * d); c.lookAt(0, 0, 0); c.updateMatrixWorld(); box = [9, -9, 9, -9];
      for (const x of [-W / 2 - .1, W / 2 + .1]) for (const [y, z] of [[1, -H / 2], [-.9, H / 2]]) { v.set(x, y, z).project(c); box = [Math.min(box[0], v.x), Math.max(box[1], v.x), Math.min(box[2], v.y), Math.max(box[3], v.y)]; }
      return (box[1] - box[0]) / 2 <= aw && (box[3] - box[2]) / 2 <= ah; };
    let lo = 8, hi = 100; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (fit(m)) hi = m; else lo = m; } fit(hi);
    const cx = (box[0] + box[1]) / 2, cy = (box[2] + box[3]) / 2, tx = (pad.l + (w - pad.r)) / 2, ty = (pad.t + (h - pad.b)) / 2;
    c.setViewOffset(w, h, (cx + 1) / 2 * w - tx, (1 - cy) / 2 * h - ty, w, h); c.updateMatrixWorld();
  }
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
      keep.add(o.id); if (this.objs.has(o.id)) continue;
      const m = o.k in KINDS || o.k === 'station' ? building(o.k, rawAt(o.x, o.y)) : decoration(o.k), st = o.k === 'station' ? .5 : 0;
      m.position.set(wx(o.x) + st, 0, wz(o.y) + st); m.userData.born = this.fresh ? this.time : -9; m.userData.o = o;
      if (o.k in KINDS) { const sp = m.userData.bub = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, transparent: true })); sp.scale.setScalar(.52); sp.position.set(.3, 1.35, 0); sp.visible = false; sp.renderOrder = 5; m.add(sp); }
      this.scene.add(m); this.objs.set(o.id, m);
    }
    for (const [id, m] of this.objs) if (!keep.has(id)) { this.scene.remove(m); this.objs.delete(id); }
    for (const [k, m] of this.crops) m.visible = !sim.cell.has(k) && k !== (this.gh && this.ghCrop);
    const K = new Kit();
    s.lines.forEach(l => {
      const n = l.path.length, c = LINE_COLORS[l.id % 8];
      for (let p = .5; p < n + .5; p += .2) { const [x, y, a] = this.at(l, p + .1); K.add(G.box(.4, .05, .09), 0x9a6a42, wx(x), .03, wz(y), [0, a, 0]);
        for (const q of [-.12, .12]) K.add(G.box(.04, .05, .215), 0xb9c0da, wx(x) + Math.cos(a) * q, .075, wz(y) - Math.sin(a) * q, [0, a, 0]); }
      for (const p of [.62, n + .38]) { const [x, y, a] = this.at(l, p); K.add(G.box(.5, .035, .09), c, wx(x), .075, wz(y), [0, a, 0]); }
    });
    if (this.railM) { this.scene.remove(this.railM); this.railM.geometry.dispose(); } this.railM = K.mesh(); this.railM.castShadow = false; if (K.pos.length) this.scene.add(this.railM);
    const live = new Set();
    for (const l of s.lines) {
      live.add(l.id); let t = this.trains.get(l.id); const nw = 1 + (l.cars || 0);
      if (t && t.w.length === nw) { t.l = l; continue; } if (t) this.scene.remove(t.g);
      const g = new THREE.Group(), c = LINE_COLORS[l.id % 8], e = engine(c), w = []; g.add(e);
      const item = sim.outOf(sim.byId.get(l.from));
      for (let i = 0; i < nw; i++) { const m = wagon(c), b = new Kit(); b.add(G.box(.2, .15, .13), ITEMS[item].color, 0, .22, .075).add(G.box(.2, .15, .13), ITEMS[item].color, 0, .22, -.075); m.userData.cargo = b.mesh(); m.add(m.userData.cargo); g.add(m); w.push(m); }
      this.scene.add(g); this.trains.set(l.id, { g, e, w, l });
    }
    for (const [id, t] of this.trains) if (!live.has(id)) { this.scene.remove(t.g); this.trains.delete(id); }
    for (const k of ['cat', 'peng', 'fox']) if (sim.has(k) && !this.pets.some(p => p.k === k)) { const m = pet(k); m.scale.setScalar(1.25); m.position.set(wx(10), 0, wz(8)); this.scene.add(m); this.pets.push({ k, m, x: 10, y: 8, tx: 10, ty: 8, w: 1 }); }
    this.pets = this.pets.filter(p => sim.has(p.k) || (this.scene.remove(p.m), false));
    this.fresh = true;
  }
  clear() { for (const m of this.objs.values()) this.scene.remove(m); for (const t of this.trains.values()) this.scene.remove(t.g); for (const p of this.pets) this.scene.remove(p.m); this.objs.clear(); this.trains.clear(); this.pets = []; this.fresh = false; }
  puff(X, Y, Z, c = 0xffffff, r = .09, up = .5) {
    if (this.puffs.length > 50) return; const m = new THREE.Mesh(this.pg ||= G.ball(1), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .75 }));
    m.position.set(X, Y, Z); m.scale.setScalar(r); m.userData = { t: 0, r, vx: Math.random() * .3 - .15, vy: up + Math.random() * .2, vz: Math.random() * .3 - .15 }; this.scene.add(m); this.puffs.push(m);
  }
  burst(x, y, c) { for (let i = 0; i < 9; i++) this.puff(wx(x) + Math.random() * .6 - .3, .3 + Math.random() * .4, wz(y) + Math.random() * .6 - .3, c, .08, .7); }
  night(on) { this.hemi.intensity = on ? 1.1 : 1.9; this.hemi.color.set(on ? 0x8fa4ff : 0xe8f0ff); this.sun.intensity = on ? .9 : 2.5; this.sun.color.set(on ? 0xa9b8ff : 0xffe2b8); }
  launch(done) {
    const g = new THREE.Group(), e = engine(0x5b6be0); e.scale.setScalar(2.4); g.add(e); const ws = [0xffd45e, 0xff7ba8, 0x59bde0].map((c, i) => { const w = wagon(c); w.scale.setScalar(2.4); g.add(w); return w; });
    this.scene.add(g); const cv = new THREE.CatmullRomCurve3([[9, .1, 4.6], [5, .1, 4.6], [0, .4, 4.4], [-5, 2, 2], [-5, 4, -3], [2, 5.5, -4], [8, 8, -2], [14, 14, -6]].map(p => new THREE.Vector3(...p)));
    this.show = { g, parts: [e, ...ws], cv, t: 0, done };
  }
  frame(sim, dt) {
    this.time += dt; const T = this.time;
    for (const m of this.objs.values()) {
      const u = m.userData, a = T - u.born, b = u.o; const sc = a < .35 ? 1 + Math.sin(a / .35 * Math.PI) * .18 * (1 - a / .35) - (1 - Math.min(1, a / .15)) * .5 : 1;
      m.scale.set(sc, sc * (b.busy ? 1 + Math.sin(T * 7 + b.id) * .018 : 1), sc);
      if (u.spin && b.busy) u.spin.rotation[u.axis] += dt * (2.2 + (b.lv || 0) * 1.4);
      if (b.busy && (b.k === 'bakery' || b.k === 'jampot') && Math.random() < dt * 1.6) this.puff(m.position.x + (b.k === 'bakery' ? .24 : 0), b.k === 'bakery' ? 1 : .75, m.position.z - (b.k === 'bakery' ? .2 : 0), b.k === 'bakery' ? 0xfff6ea : 0xff9dbd, .08);
      if (u.bub) { // 泡泡：缺料顯示缺什麼；塞滿顯示自己的產品
        let need = null; const d = KINDS[b.k]; if (d.in && !b.busy && b.out < BUF) for (const i in d.in) if ((b.inb[i] || 0) < d.in[i]) need = need || i;
        u.wait = need || b.out >= BUF ? (u.wait || 0) + dt : 0; const item = need || sim.outOf(b);
        u.bub.visible = u.wait > 2.5; if (u.bub.visible) { if (u.bub.material.map !== this.tex[item]) { u.bub.material.map = this.tex[item]; u.bub.material.needsUpdate = true; } u.bub.material.opacity = need ? .55 + .45 * Math.sin(T * 5) ** 2 : 1; u.bub.position.y = 1.35 + Math.sin(T * 3) * .05; }
      }
    }
    const v = sim.speed();
    for (const t of this.trains.values()) {
      const l = t.l, len = l.path.length + 1, p = .6 + l.pos / len * (len - 1.2), put = (m, q) => { const [x, y, a] = this.at(l, Math.max(0, q)); m.position.set(wx(x), .06, wz(y)); m.rotation.y = a; };
      put(t.e, p); t.w.forEach((m, i) => { put(m, p - .44 * (i + 1)); m.visible = p - .44 * (i + 1) > .3; const c = m.userData.cargo; c.visible = l.load > i * 2; }); t.e.visible = true;
      if (l.wait <= 0 && l.pos > 0 && Math.random() < dt * v * .9) this.puff(t.e.position.x, .55, t.e.position.z, 0xffffff, .06, .35);
    }
    for (const p of this.pets) {
      const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy);
      if (d < .05) { p.w -= dt; if (p.w < 0) { const o = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [Math.round(p.x) + a, Math.round(p.y) + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < W && b < H && !'~#wbt'.includes(terrain(a, b)) && !sim.cell.has(key(a, b)) && !sim.rails.has(key(a, b)) && !sim.deco.has(key(a, b))); if (o.length) [p.tx, p.ty] = o[Math.random() * o.length | 0]; p.w = Math.random() * 2.5; } }
      else { const st = Math.min(d, dt * .8); p.x += dx / d * st; p.y += dy / d * st; p.m.rotation.y = Math.atan2(dx, dy); }
      p.m.position.set(wx(p.x), d > .05 ? Math.abs(Math.sin(T * 9)) * .05 : 0, wz(p.y)); p.m.rotation.z = d > .05 ? Math.sin(T * 9) * (p.k === 'peng' ? .16 : .05) : 0;
    }
    this.puffs = this.puffs.filter(m => { const u = m.userData; u.t += dt; const k = u.t / 1.1; if (k >= 1) { this.scene.remove(m); m.material.dispose(); return false; } m.position.x += u.vx * dt; m.position.y += u.vy * dt; m.position.z += u.vz * dt; m.scale.setScalar(u.r * (1 + k * 1.2)); m.material.opacity = .75 * (1 - k); return true; });
    for (const c of this.clouds) { c.position.x += c.userData.v * dt; if (c.position.x > 18) c.position.x = -18; }
    if (this.mark.visible) this.mark.children[0].position.y = Math.abs(Math.sin(T * 4)) * .25; if (this.ring.visible) this.ring.rotation.y = T;
    if (this.guideC) { const g = this.guideC, u = (T * 2.2) % (g.length + 1), i = Math.min(g.length - 1, u | 0), f = i === g.length - 1 ? 0 : u - i, a = g[i], b = g[i + 1] || a; this.hand.position.set(wx(a[0] + (b[0] - a[0]) * f), .4, wz(a[1] + (b[1] - a[1]) * f)); this.hand.visible = true; } else this.hand.visible = false;
    if (this.show) { const s = this.show; s.t += dt / 9; const e = Math.min(1, s.t) ** 1.6; s.parts.forEach((m, i) => { const q = Math.max(0, e - i * .045); m.position.copy(s.cv.getPoint(q)); const t = s.cv.getTangent(q); m.lookAt(m.position.clone().add(t)); }); const b = s.parts[3].position; this.puff(b.x, b.y + .3, b.z, [0xffd45e, 0xffffff, 0xff9dbd][Math.random() * 3 | 0], .13, .1); if (s.t >= 1) { this.scene.remove(s.g); this.show = null; s.done(); } }
    this.r.render(this.scene, this.cam);
  }
}
