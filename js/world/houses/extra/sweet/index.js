// 甜品童话屋：童话里用甜点盖的房子。巧克力屋檐往屋里淋、檐顶一排彩色糖珠；房间墙是草莓奶油、薄荷、香芋、奶油黄，
// 墙裙顶上一圈奶油滴；家具都是抽象的甜点造型（蛋糕层、马卡龙、纸杯蛋糕、饼干、威化、巧克力排块、棒棒糖螺旋）。
// 屋外：粉绿草地撒糖粉、棉花糖树和棒棒糖树、墙后远处一道彩虹和冰淇淋球小山、右边一条巧克力小河 + 饼干桥、
// 拐杖糖栅栏、饼干石子路、门前大甜甜圈、华夫饼野餐垫、冰淇淋甜筒花盆、软糖灌木。
// 不做物品贴纸里有的东西（草莓、西瓜、蘑菇、面包、蜡烛……见设计说明的清单）。
const kit = require('../../../kit')
const { mulberry32 } = require('../../../../game/rng')
const { C, PI, arc, swirl, dripRow, cake, macaron } = require('./candy')

const GRASS = '#A9E9B9'

module.exports = {
  id: 'sweet',
  name: '甜品童话屋',
  // 每个物品位置提前量好的表（node tools/build-spots.mjs）
  spotData: require('./spots'),
  rooms: {
    kitchen: require('./kitchen'),
    living: require('./living'),
    study: require('./study'),
    bath: require('./bath'),
    bedroom: require('./bedroom'),
    kids: require('./kids'),
    hall: require('./hall'),
  },
  // 外壳：巧克力屋檐、饼干地基板、巧克力前缘
  shell: { eave: C.choco, base: C.biscuit, edge: C.choco },
  // 天空：香芋紫 → 草莓粉 → 奶油
  sky: ['#C9A8F5', '#F9CDEB', '#FFF0DC'],

  // 屋外风景。规矩同 classic：房子前面和右边（z > 6.4 或 x > 8）只放 1 米以下的东西，高的放墙后（z < -9）和左边（x < -12）。
  scenery: function (root, H) {
    const gy = -0.22
    const rng = mulberry32(52011)
    const X0 = H.x0
    const X1 = H.x1
    const Z0 = H.z0
    const Z1 = H.z1

    // —— 屋檐：墙顶一圈巧克力淋面往屋里滴，檐顶一排彩色糖珠 ——
    kit.box(root, [X1 - X0 + 0.14, 0.07, 0.17], [0, 2.78, Z0 + 0.06], C.choco, { r: 0.03, cast: false })
    dripRow(root, X0 + 0.15, X1, 2.8, Z0 + 0.14, C.choco, { size: 0.075, step: 0.36 })
    kit.box(root, [0.17, 0.07, Z1 - Z0], [X0 + 0.06, 2.78, (Z0 + Z1) / 2], C.choco, { r: 0.03, cast: false })
    dripRow(kit.group(root, [X0 + 0.14, 0, 0], PI / 2), -Z1, -Z0 - 0.15, 2.8, 0, C.choco, { size: 0.075, step: 0.36, shift: 2 })
    const beads = [C.berry, C.lemon, C.mint, C.blue, C.cream, C.taro]
    let bi = 0
    for (let x = X0 - 0.2; x <= X1 + 0.2; x += 0.6) kit.sphere(root, 0.07, [x, 2.98, Z0 - 0.24], beads[bi++ % 6], { seg: 6, cast: false })
    for (let z = Z0 + 0.4; z <= Z1 + 0.1; z += 0.6) kit.sphere(root, 0.07, [X0 - 0.24, 2.98, z], beads[bi++ % 6], { seg: 6, cast: false })

    // —— 地面：粉绿草地（下面一层巧克力蛋糕坯），撒一片片粉色、浅薄荷“糖粉” ——
    kit.box(root, [84, 0.7, 76], [4, gy - 1.17, 4], C.milk, { r: 0.25, cast: false })
    kit.box(root, [84.4, 0.3, 76.4], [4, gy - 0.3, 4], GRASS, { r: 0.2, cast: false })
    for (let i = 0; i < 28; i++) {
      const back = i % 2 === 0
      const x = back ? -30 + rng() * 44 : 3 + rng() * 8
      const z = back ? -30 + rng() * 22 : 8 + rng() * 14
      const r = 0.9 + rng() * 1.8
      // 粉色片永远比薄荷片高一点：两种颜色叠在一起不打架闪烁（同色叠着看不出来）
      kit.cyl(root, [1, 1, 0.02], [x, gy + (i % 3 ? 0 : 0.012), z], i % 3 ? C.mintLight : C.pink, { scale: [r, 1, r * (0.6 + rng() * 0.4)], cast: false, recv: false, outline: false, seg: 18 })
    }

    // —— 远处冰淇淋球小山（顶上一团奶油） ——
    ;[[-34, -30, 12, C.pink], [-14, -35, 14, C.taroLight], [7, -33, 11, C.pink], [-37, -10, 10, C.taroLight], [-38, 8, 9, C.pink], [22, -36, 12, C.taroLight]].forEach(function (h) {
      kit.sphere(root, 1, [h[0], gy - 0.4, h[1]], h[3], { scale: [h[2], h[2] * 0.34, h[2] * 0.8], cast: false, seg: 20 })
      kit.sphere(root, 1, [h[0] + h[2] * 0.1, gy - 0.4 + h[2] * 0.3, h[1] + h[2] * 0.1], C.cream, { scale: [h[2] * 0.42, h[2] * 0.12, h[2] * 0.34], cast: false, seg: 16 })
    })

    // —— 墙后远处的彩虹，两脚踩在棉花糖云里 ——
    const RB = kit.group(root, [-3, gy, -22], 0.45)
    ;[C.berry, C.peach, C.lemon, C.mint, C.blue, C.taro].forEach(function (c, i) {
      arc(RB, 8.8 - i * 0.52, 0.27, PI, [0, 0, 0], c, { seg: 40, radial: 8, cast: false })
    })
    ;[-1, 1].forEach(function (s) {
      ;[[0, 0.3, 1.5], [s * 1.1, 0.1, 1.1], [-s * 0.9, 0.0, 1.0]].forEach(function (p, i) {
        kit.sphere(RB, 1, [s * 7.5 + p[0], p[1], 0.4], i === 1 ? C.pink : C.cream, { scale: [p[2], p[2] * 0.75, p[2] * 0.8], cast: false, seg: 14 })
      })
    })

    // —— 树：棉花糖树（白棍 + 三团粉/紫/蓝棉花糖）和棒棒糖树（细棍 + 螺旋圆盘，盘面朝镜头） ——
    const puffs = [[C.pink, C.cream], [C.taroLight, C.pink], [C.blue, C.taroLight], [C.pink, C.taroLight]]
    function cottonTree(x, z, s, k) {
      const p = puffs[k % puffs.length]
      kit.cyl(root, [0.11 * s, 0.15 * s, 1.7 * s], [x, gy, z], C.cream, { cast: false, seg: 8 })
      kit.sphere(root, 1, [x, 2.15 * s + gy, z], p[0], { scale: [1.2 * s, 1.0 * s, 1.15 * s], cast: false, seg: 12 })
      kit.sphere(root, 1, [x + 0.75 * s, 1.75 * s + gy, z + 0.3], p[1], { scale: [0.75 * s, 0.68 * s, 0.75 * s], cast: false, seg: 10 })
      kit.sphere(root, 1, [x - 0.7 * s, 1.9 * s + gy, z - 0.2], p[0], { scale: [0.65 * s, 0.6 * s, 0.65 * s], cast: false, seg: 10 })
    }
    const lollies = [[C.berry, C.cream], [C.mint, C.cream], [C.lemon, C.berry], [C.taro, C.cream], [C.blue, C.lemon]]
    function lolliTree(x, z, s, k) {
      const c = lollies[k % lollies.length]
      kit.cyl(root, [0.07 * s, 0.07 * s, 2.5 * s], [x, gy, z], C.cream, { cast: false, seg: 8 })
      swirl(root, 0.95 * s, [x, gy + 2.5 * s + 0.9 * s, z], c[0], c[1], { rotY: 0.75, back: false, seg: 20, tube: 40, cast: false })
    }
    const backTrees = [[-12, -9.5, 1.0], [-6.5, -10.5, 0.85], [-1, -9.8, 0.95], [4.5, -10.6, 1.0], [10, -9.6, 0.85], [14.5, -11, 1.1],
      [-12.8, -3, 0.9], [-13.6, 3.5, 1.05], [-12.6, 10.5, 0.9]]
    for (let i = 0; i < 20; i++) {
      const a = rng()
      if (i % 3 === 2) backTrees.push([-15 - rng() * 11, -6 + a * 22, 0.9 + rng() * 0.7])
      else backTrees.push([-28 + a * 44, -13 - rng() * 12, 0.9 + rng() * 0.8])
    }
    backTrees.forEach(function (t, i) {
      if (i % 3 === 1) lolliTree(t[0], t[1], t[2], i)
      else cottonTree(t[0], t[1], t[2], i)
    })
    // 左下角、右边远处的小树（画面两角，不压房子）
    ;[[-11.5, 14, 0.8], [-14, 9, 0.7], [20.5, -8, 0.8], [21.5, -2.5, 0.65], [-4.5, 20, 0.85], [22, 6, 0.7]].forEach(function (t, i) {
      if (i % 2) lolliTree(t[0], t[1], t[2], i + 2)
      else cottonTree(t[0], t[1], t[2], i + 1)
    })

    // —— 右边一条弯弯的巧克力小河（奶油河岸），漂着几圈牛奶漩涡 ——
    const riverX = function (z) { return 12.6 + 1.4 * Math.sin(z * 0.17 + 0.8) }
    for (let z = -38; z <= 40; z += 0.8) {
      const x = riverX(z)
      kit.cyl(root, [1.15, 1.15, 0.04], [x, gy, z], C.cream, { cast: false, outline: false, seg: 14 })
      kit.cyl(root, [0.9, 0.9, 0.06], [x, gy, z], C.choco, { cast: false, outline: false, seg: 14 })
    }
    ;[-14, -6, 2.5, 16, 24].forEach(function (z, i) {
      kit.torus(root, 0.28 + (i % 2) * 0.1, 0.045, [riverX(z) + (i % 2 ? 0.25 : -0.2), gy + 0.065, z], C.milk, { rot: [PI / 2, 0, 0], scale: [1, 1, 0.3], cast: false, outline: false })
    })
    // 饼干小桥（矮）+ 两边拐杖糖小栏杆
    const bz = 9
    const bx = riverX(bz)
    const bridge = kit.group(root, [bx, gy, bz], 0.25)
    for (let i = 0; i < 6; i++) kit.box(bridge, [0.44, 0.1, 1.1], [-1.25 + i * 0.5, 0.06, 0], C.biscuit, { r: 0.04, cast: false })
    ;[-0.6, 0.6].forEach(function (dz) {
      kit.box(bridge, [2.9, 0.06, 0.06], [0, 0.5, dz], C.pink, { r: 0.025, cast: false })
      ;[-1.3, 0, 1.3].forEach(function (dx) { candyCane(bridge, dx, dz, 0.55, 0) })
    })

    // —— 拐杖糖栅栏：前面一排（小路口、河口留空）、右边一排 ——
    // y0：柱脚高度（默认草地面）
    function candyCane(parent, x, z, h, y0) {
      const b = y0 == null ? gy : y0
      const n = 3
      for (let i = 0; i < n; i++) kit.cyl(parent, [0.045, 0.045, h / n], [x, b + (i * h) / n, z], i % 2 ? C.cream : C.red, { cast: false, seg: 6 })
      arc(parent, 0.08, 0.045, PI, [x - 0.08, b + h, z], C.red, { seg: 6, radial: 5, cast: false })
      kit.cyl(parent, [0.045, 0.045, 0.06], [x - 0.16, b + h - 0.06, z], C.red, { cast: false, seg: 6 })
    }
    const FZ = Z1 + 8
    const FX = X1 + 8
    const gate = [4.4, 6.2]
    const riverGap = [riverX(FZ) - 1.4, riverX(FZ) + 1.4]
    const inGap = function (x) { return (x > gate[0] && x < gate[1]) || (x > riverGap[0] && x < riverGap[1]) }
    for (let x = -10; x <= FX; x += 0.9) if (!inGap(x)) candyCane(root, x, FZ, 0.62)
    for (let z = FZ - 0.9; z >= -8; z -= 0.9) candyCane(root, FX, z, 0.62)
    ;[0.22, 0.42].forEach(function (y) {
      ;[[-10, gate[0]], [gate[1], riverGap[0]], [riverGap[1], FX]].forEach(function (seg) {
        kit.box(root, [seg[1] - seg[0], 0.06, 0.05], [(seg[0] + seg[1]) / 2, gy + y, FZ], C.pink, { r: 0.02, cast: false })
      })
      kit.box(root, [0.05, 0.06, FZ + 8], [FX, gy + y, (FZ - 8) / 2], C.pink, { r: 0.02, cast: false })
    })

    // —— 饼干石子路：从大厅前沿弯到栅栏口，再往外 ——
    for (let i = 0; i < 13; i++) {
      const u = i / 12
      const x = 2.0 + u * 4.6 + Math.sin(u * PI * 1.2) * 1.2
      const z = Z1 + 0.9 + u * 12
      const r = 0.36 + (i % 2) * 0.05
      kit.cyl(root, [1, 1, 0.06], [x, gy, z], C.biscuit, { scale: [r * 1.2, 1, r], rot: rng() * 3, cast: false, seg: 14 })
      ;[[0.12, 0.05], [-0.1, -0.08], [0.02, 0.14]].forEach(function (d) {
        kit.cyl(root, [0.04, 0.04, 0.01], [x + d[0] * r * 2.4, gy + 0.06, z + d[1] * r * 2.4], C.choco, { cast: false, outline: false, seg: 8 })
      })
    }

    // —— 软糖灌木（2–4 颗一簇） ——
    const drops = [C.berry, C.mint, C.lemon, C.taro, C.peach]
    function gumdrops(x, z, n) {
      for (let i = 0; i < n; i++) {
        const r = 0.26 + rng() * 0.22
        kit.sphere(root, 1, [x + (rng() - 0.5) * 1.5, gy + r * 0.3, z + (rng() - 0.5) * 1.1], drops[Math.floor(rng() * drops.length)], { scale: [r * 1.15, r * 0.9, r * 1.15], cast: false, seg: 10 })
      }
    }
    ;[[-7, 8.6, 3], [-1, 9.4, 3], [10.2, 12.6, 3], [9.4, 6.8, 2], [10.4, -3.6, 3], [9.8, -7.2, 2], [7.5, 17, 3], [17.5, 3, 3], [-2.5, 16.5, 2], [18, 11, 2], [-9.5, 3.5, 3]].forEach(function (b) {
      gumdrops(b[0], b[1], b[2])
    })

    // —— 棒棒糖花坛：粉色小土包上插一圈小棒棒糖（矮） ——
    function lolliBed(x, z, r) {
      kit.sphere(root, 1, [x, gy - 0.05, z], C.pink, { scale: [r, 0.3, r * 0.8], cast: false, seg: 14 })
      const n = Math.round(3 + r * 3)
      for (let i = 0; i < n; i++) {
        const a = rng() * PI * 2
        const d = Math.sqrt(rng()) * r * 0.7
        const fx = x + Math.cos(a) * d
        const fz = z + Math.sin(a) * d * 0.8
        const c = lollies[Math.floor(rng() * lollies.length)]
        kit.cyl(root, [0.02, 0.02, 0.42], [fx, gy, fz], C.cream, { cast: false, seg: 5, outline: false })
        const g = kit.group(root, [fx, gy + 0.5, fz], 0.75)
        kit.sphere(g, 1, [0, 0, 0], c[0], { scale: [0.12, 0.12, 0.04], cast: false, seg: 8 })
        kit.sphere(g, 1, [0, 0, 0.025], c[1], { scale: [0.06, 0.06, 0.03], cast: false, seg: 6, outline: false })
      }
    }
    ;[[-4.6, 10.4, 1.3], [12.2, 1.4, 1.0], [15.5, 13.6, 1.0], [-9.6, 12.4, 1.0]].forEach(function (f) { lolliBed(f[0], f[1], f[2]) })

    // —— 门前一只大甜甜圈（躺在草地上） ——
    const dx = -2.2
    const dz = 12.2
    kit.torus(root, 0.85, 0.36, [dx, gy + 0.3, dz], C.biscuit, { rot: [PI / 2, 0, 0], cast: false })
    kit.torus(root, 0.85, 0.34, [dx, gy + 0.42, dz], C.berry, { rot: [PI / 2, 0, 0], scale: [1, 1, 0.62], cast: false })
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * 2 * PI
      const rr = 0.72 + (i % 3) * 0.12
      kit.box(root, [0.16, 0.03, 0.05], [dx + Math.sin(a) * rr, gy + 0.64, dz + Math.cos(a) * rr], beads[i % 6], { r: 0.012, rot: a * 2, cast: false, outline: false })
    }

    // —— 华夫饼野餐垫 + 下午茶（小马卡龙、小蛋糕） ——
    const pic = kit.group(root, [8.3, gy, 10.6], 0.4)
    kit.box(pic, [2.1, 0.06, 2.1], [0, 0, 0], C.biscuit, { r: 0.04, cast: false })
    for (let i = -2; i <= 2; i++) {
      kit.box(pic, [0.06, 0.03, 2.0], [i * 0.42, 0.06, 0], C.biscuitDeep, { r: 0.01, cast: false, outline: false })
      kit.box(pic, [2.0, 0.03, 0.06], [0, 0.06, i * 0.42], C.biscuitDeep, { r: 0.01, cast: false, outline: false })
    }
    macaron(pic, -0.45, 0.06, 0.4, 0.16, 0.16, C.mint, C.cream, { seg: 14 })
    macaron(pic, -0.1, 0.06, 0.6, 0.16, 0.16, C.berry, C.cream, { seg: 14 })
    cake(pic, 0.45, -0.35, 0.24, [[C.choco, 0.1], [C.cream, 0.03], [C.pink, 0.08]], C.cream, { y: 0.06, seg: 18, drips: 8, dripSize: 0.03 })

    // —— 冰淇淋甜筒花盆（饼干筒尖朝下插在草里，顶上一球冰淇淋，矮） ——
    ;[[8.8, 7.6, C.mint], [-5.6, 9.2, C.berry], [3.2, 15.8, C.lemon], [-6.5, 15.2, C.taroLight]].forEach(function (c) {
      kit.cyl(root, [0.0001, 0.26, 0.48], [c[0], gy, c[1]], C.biscuit, { cast: false, seg: 12 })
      kit.sphere(root, 0.27, [c[0], gy + 0.6, c[1]], c[2], { cast: false, seg: 14 })
      kit.torus(root, 0.25, 0.05, [c[0], gy + 0.5, c[1]], c[2], { rot: [PI / 2, 0, 0], cast: false })
    })

    // —— 棉花糖云（白、粉） ——
    const clouds = [[-22, 12, -28, 1.3], [-6, 14, -36, 1.0], [8, 11, -26, 0.9], [20, 14, -36, 1.3], [32, 11, -30, 1.0], [-36, 15, -32, 1.4], [-30, 9, -6, 1.1], [30, 13, -10, 1.2], [-26, 12, 14, 1.0]]
    clouds.forEach(function (c, i) {
      const s = c[3]
      const col = i % 3 === 1 ? C.pink : C.cream
      kit.sphere(root, 1.0 * s, [c[0], c[1], c[2]], col, { scale: [1.3, 0.8, 0.8], cast: false, recv: false, seg: 12 })
      kit.sphere(root, 0.8 * s, [c[0] + 1.1 * s, c[1] - 0.12, c[2]], col, { scale: [1.2, 0.8, 0.8], cast: false, recv: false, seg: 10 })
      kit.sphere(root, 0.7 * s, [c[0] - 1.1 * s, c[1] - 0.2, c[2]], col, { scale: [1.2, 0.75, 0.8], cast: false, recv: false, seg: 10 })
    })
  },
}
