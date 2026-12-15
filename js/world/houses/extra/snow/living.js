// 雪山小屋·客厅：莓果红墙 + 木墙裙。后墙中间大石头壁炉（炉火、木壁炉台、松枝花环、上面挂雪山画），
// 左边一桶竖放的木柴、墙上交叉挂一对老木滑雪板；右边雪景窗 + 窗下芥末黄坐榻；右后角挂小彩球的盆栽松树。
// 前面：左前莓红高背扶手椅、圆形北欧地毯上的树墩茶几、奶油针织软墩、莓红地坐垫。
const { C, GLOW, rod, nordicRug, snowWindow, log, stump, knitPouf, potPine } = require('./helpers')

module.exports = {
  id: 'living',
  name: '客厅',
  style: { wall: '#F08C97', wainscot: '#F2CB8E', wainscotH: 0.85, floor: '#E0A56A', floor2: '#D69A5D', floorKind: 'wood', trim: C.cream },

  build: function (root, kit) {
    const pal = kit.pal
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }
    const HALF = Math.PI / 2

    // —— 石头壁炉 ——
    const fx = -0.6
    kit.box(root, [1.5, 1.12, 0.48], [fx, 0, -1.36], C.stone, { r: 0.05 })
    // 前脸凸起的石块（避开炉口）
    ;[[-0.62, 0.12, 0.2, 0.15], [-0.6, 0.42, 0.17, 0.2], [-0.63, 0.78, 0.19, 0.15], [0.6, 0.18, 0.18, 0.17],
      [0.62, 0.52, 0.16, 0.15], [0.59, 0.84, 0.2, 0.16]].forEach(function (s) {
      kit.box(root, [s[2], s[3], 0.04], [fx + s[0], s[1], -1.105], C.stoneD, { r: 0.02, cast: false })
    })
    // 炉口：拱形黑洞
    kit.box(root, [0.76, 0.6, 0.03], [fx, 0.06, -1.115], C.iron, { r: 0.01, cast: false })
    kit.cyl(root, [0.38, 0.38, 0.03], [fx, 0.66, -1.115], C.iron, { rot: [HALF, 0, 0], center: true, seg: 24, cast: false })
    // 炉火：交叉两根柴 + 三簇火苗
    log(root, 0.5, 0.055, [fx, 0.13, -1.0], 0.3)
    log(root, 0.5, 0.055, [fx, 0.13, -1.0], -0.3)
    kit.cone(root, 0.13, 0.36, [fx, 0.13, -1.03], C.fire, Object.assign({ seg: 10, cast: false }, GLOW.fire))
    kit.cone(root, 0.08, 0.24, [fx - 0.15, 0.13, -1.02], C.fire, Object.assign({ seg: 10, cast: false }, GLOW.fire))
    kit.cone(root, 0.08, 0.26, [fx + 0.14, 0.13, -1.02], C.fire, Object.assign({ seg: 10, cast: false }, GLOW.fire))
    kit.cone(root, 0.07, 0.2, [fx, 0.15, -0.97], C.flame, Object.assign({ seg: 10, cast: false, outline: false }, GLOW.flame))
    // 炉前石台
    kit.box(root, [1.7, 0.08, 0.45], [fx, 0, -0.9], C.stoneD, { r: 0.02 })
    S('floor', fx - 0.62, 0.08, -0.86, { stand: true, r: 0.17 })
    S('floor', fx + 0.64, 0.08, -0.86, { stand: true, r: 0.17 })
    // 木壁炉台 + 上面窄一点的石烟囱
    kit.box(root, [1.8, 0.1, 0.36], [fx, 1.12, -1.42], pal.walnut, { r: 0.025 })
    kit.box(root, [0.9, 1.58, 0.24], [fx, 1.22, -1.48], C.stone, { r: 0.03 })
    ;[[-0.3, 1.32, 0.18, 0.12], [0.28, 2.42, 0.2, 0.13], [-0.25, 2.5, 0.16, 0.12], [0.3, 1.3, 0.16, 0.11]].forEach(function (s) {
      kit.box(root, [s[2], s[3], 0.04], [fx + s[0], s[1], -1.355], C.stoneD, { r: 0.02, cast: false })
    })
    S('shelf', fx - 0.66, 1.22, -1.42, { easy: true, r: 0.18 })
    S('shelf', fx + 0.68, 1.22, -1.42, { r: 0.18 })
    // 壁炉台前沿垂下来一串松枝（带红果）
    for (let i = 0; i <= 10; i++) {
      const u = i / 10
      const x = fx - 0.85 + u * 1.7
      const y = 1.12 - Math.sin(u * Math.PI * 2) ** 2 * 0.07
      kit.sphere(root, 0.055, [x, y, -1.23], i % 2 ? C.pineL : C.pine, { seg: 8, scale: [1, 0.8, 0.6] })
      if (i % 3 === 1) kit.sphere(root, 0.028, [x + 0.04, y - 0.05, -1.2], C.berry, { seg: 8, outline: false })
    }
    // 烟囱上的雪山画
    const pg = kit.group(root, [fx, 1.62, -1.36], 0)
    kit.box(pg, [0.64, 0.5, 0.03], [0, 0, 0.015], pal.walnut, { r: 0.01 })
    kit.box(pg, [0.54, 0.4, 0.01], [0, 0.05, 0.032], C.ice, { r: 0.004, cast: false, outline: false })
    kit.extrude(pg, [[-0.06, 0], [0.26, 0], [0.1, 0.27]], 0.004, [0, 0.07, 0.037], C.ironL, { bevel: false, cast: false, outline: false })
    kit.extrude(pg, [[0.035, 0.155], [0.165, 0.155], [0.1, 0.27]], 0.004, [0, 0.07, 0.042], C.snow, { bevel: false, cast: false, outline: false })
    kit.extrude(pg, [[-0.26, 0], [0.06, 0], [-0.1, 0.31]], 0.004, [0, 0.07, 0.045], C.blue, { bevel: false, cast: false, outline: false })
    kit.extrude(pg, [[-0.175, 0.165], [-0.025, 0.165], [-0.1, 0.31]], 0.004, [0, 0.07, 0.05], C.snow, { bevel: false, cast: false, outline: false })
    kit.box(pg, [0.54, 0.05, 0.01], [0, 0.05, 0.052], C.snow, { r: 0.004, cast: false, outline: false })
    kit.cyl(pg, [0.04, 0.04, 0.008], [0.19, 0.36, 0.04], C.mustard, { rot: [HALF, 0, 0], center: true, seg: 12, cast: false, outline: false })

    // —— 左边：一桶竖放的木柴 + 墙上一对交叉的老木滑雪板 ——
    const lx = -1.72
    const lz = -1.3
    kit.cyl(root, [0.24, 0.24, 0.06], [lx, 0, lz], C.iron, { seg: 18 })
    ;[[0, 0], [0.13, 0.02], [-0.12, 0.04], [0.05, 0.13], [-0.06, -0.12], [0.08, -0.11], [-0.11, 0.13]].forEach(function (p, i) {
      kit.cyl(root, [0.062, 0.062, 0.42], [lx + p[0], 0.06, lz + p[1]], i % 2 ? pal.walnut : pal.woodDark, { seg: 10 })
      kit.cyl(root, [0.05, 0.05, 0.012], [lx + p[0], 0.48, lz + p[1]], pal.woodLight, { seg: 10, cast: false, outline: false })
    })
    kit.torus(root, 0.215, 0.02, [lx, 0.26, lz], C.iron, { rot: [HALF, 0, 0], cast: false })
    S('basket', lx, 0.49, lz, { deep: true, r: 0.2 })
    ;[0.24, -0.24].forEach(function (a, i) {
      const g = kit.group(root, [lx, 1.72, -1.575], 0)
      kit.box(g, [0.085, 1.5, 0.025], [i ? 0.02 : -0.02, 0, 0], pal.woodDark, { center: true, r: 0.012, rot: [0, 0, a] })
      kit.box(g, [0.02, 1.3, 0.01], [i ? 0.02 : -0.02, 0, 0.015], C.cream, { center: true, r: 0.004, rot: [0, 0, a], cast: false, outline: false })
      kit.box(g, [0.11, 0.08, 0.04], [i ? 0.02 : -0.02, -0.1, 0.02], C.iron, { center: true, r: 0.01, rot: [0, 0, a] })
    })

    // —— 右边：雪景窗 + 窗帘 + 芥末黄坐榻 ——
    const wx = 0.95
    snowWindow(root, [wx, 1.12, -1.6], 0.85, 0.8, 'back')
    S('sill', wx - 0.2, 1.06, -1.47, { deep: true, r: 0.17 })
    S('sill', wx + 0.2, 1.06, -1.47, { deep: true, r: 0.17 })
    kit.cyl(root, [0.025, 0.025, 1.6], [wx, 2.22, -1.53], pal.woodDark, { rot: [0, 0, HALF], center: true, seg: 8 })
    ;[-1, 1].forEach(function (s) {
      const cx = wx + s * 0.64
      kit.box(root, [0.22, 1.2, 0.07], [cx, 1.0, -1.53], C.cream, { r: 0.035 })
      ;[1.3, 1.85].forEach(function (y) {
        kit.box(root, [0.225, 0.05, 0.075], [cx, y, -1.53], C.berry, { r: 0.02, cast: false, outline: false })
      })
    })
    kit.box(root, [1.2, 0.38, 0.55], [wx, 0, -1.325], pal.woodLight, { r: 0.03 })
    ;[-0.3, 0.3].forEach(function (dx) {
      kit.box(root, [0.5, 0.22, 0.03], [wx + dx, 0.08, -1.04], C.cream, { r: 0.02 })
      kit.sphere(root, 0.024, [wx + dx, 0.19, -1.02], C.berry, { seg: 8 })
    })
    kit.box(root, [1.16, 0.1, 0.5], [wx, 0.38, -1.33], C.mustard, { r: 0.04 })
    kit.box(root, [0.28, 0.3, 0.11], [wx - 0.47, 0.46, -1.47], C.berry, { r: 0.05, rot: [-0.25, 0.3, 0] })
    kit.box(root, [0.28, 0.3, 0.11], [wx + 0.47, 0.46, -1.47], C.cream, { r: 0.05, rot: [-0.25, -0.3, 0] })
    kit.box(root, [0.29, 0.05, 0.115], [wx + 0.47, 0.6, -1.465], C.berry, { r: 0.02, rot: [-0.25, -0.3, 0], cast: false, outline: false })
    S('cushion', wx - 0.16, 0.48, -1.25, { easy: true, r: 0.17, stand: true })
    S('cushion', wx + 0.19, 0.48, -1.25, { r: 0.17, stand: true })

    // —— 右后角：挂小彩球的盆栽松树 ——
    potPine(root, [1.72, 0, -0.85], 1.25, C.berry)
    S('plant', 1.68, 0.02, -0.38, { deep: true })

    // —— 圆形北欧地毯 + 树墩茶几 ——
    nordicRug(root, [-0.3, 0.004, 0.45], 2.5, 1.8, [C.pine, C.cream, C.berry, C.mustard], { round: true, n: 16, center: false })
    stump(root, [-0.3, 0, 0.42], 0.4, 0.42)
    S('coffee', -0.5, 0.42, 0.34, { easy: true, r: 0.18 })
    S('coffee', -0.08, 0.42, 0.5, { easy: true, r: 0.18 })

    // —— 左前：莓红高背扶手椅（斜对镜头）+ 搭着的芥末针织毯 ——
    const ag = kit.group(root, [-1.3, 0, 0.55], 0.55)
    ;[[-0.3, -0.26], [0.3, -0.26], [-0.3, 0.26], [0.3, 0.26]].forEach(function (p) {
      kit.cyl(ag, [0.035, 0.03, 0.1], [p[0], 0, p[1]], pal.walnut, { seg: 8 })
    })
    kit.box(ag, [0.8, 0.32, 0.7], [0, 0.1, 0], C.berry, { r: 0.08 })
    kit.box(ag, [0.56, 0.1, 0.56], [0, 0.4, 0.06], C.cream, { r: 0.05 })
    kit.box(ag, [0.8, 0.74, 0.2], [0, 0.36, -0.27], C.berry, { r: 0.08 })
    kit.box(ag, [0.92, 0.16, 0.24], [0, 0.98, -0.27], C.berryD, { r: 0.07 })
    ;[-1, 1].forEach(function (s) {
      kit.box(ag, [0.14, 0.32, 0.66], [s * 0.36, 0.38, 0.02], C.berryD, { r: 0.06 })
    })
    kit.box(ag, [0.16, 0.05, 0.46], [0.36, 0.7, 0.04], C.mustard, { r: 0.02 })
    kit.box(ag, [0.03, 0.36, 0.44], [0.445, 0.36, 0.04], C.mustard, { r: 0.012 })
    const toRoom = function (g, x, z) {
      const c = Math.cos(g.rotation.y)
      const s = Math.sin(g.rotation.y)
      return [g.position.x + x * c + z * s, g.position.z - x * s + z * c]
    }
    const ap = toRoom(ag, 0, 0.1)
    S('armchair', ap[0], 0.5, ap[1], { r: 0.2 })

    // —— 针织软墩 + 莓红地坐垫 ——
    const py = knitPouf(root, [0.75, 0, 0.8], 0.3, 0.38, C.cream)
    S('pouf', 0.75, py, 0.8)
    kit.box(root, [0.55, 0.12, 0.55], [1.4, 0, 0.3], C.berry, { r: 0.05, rot: 0.3 })
    kit.sphere(root, 0.03, [1.4, 0.12, 0.3], C.cream, { seg: 8 })
    S('cushion', 1.32, 0.12, 0.24, { r: 0.2 })

    // —— 地面空位 ——
    S('floor', -1.0, 0.02, -0.4)
    S('floor', 0.3, 0.02, -0.52)
    S('floor', 1.05, 0.02, -0.45)
    S('floor', -0.95, 0.03, 1.15, { easy: true })
    S('floor', -0.3, 0.04, 1.22)
    S('floor', 0.25, 0.04, 1.02)
    S('floor', 1.05, 0.02, 1.35, { easy: true })
    S('floor', 1.72, 0.02, 0.85)
    S('floor', -1.75, 0.02, 1.38)

    return spots
  },
}
