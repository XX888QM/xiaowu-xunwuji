// 大厅（森林木屋）：中间连通的开放空间，家具都矮，不挡后面的房间。
// 左边红绿格子大地毯上一张原木长餐桌 + 两条树桩长凳；右边一大块编织圆地毯，树墩切片大茶几、三个毛线墩、后面一张原木靠背长凳；
// 右前一条红色独木舟（当储物筐），左前一架木雪橇（当矮桌），后中一只绿木箱 + 一筐柴，角落小松树盆栽、地上提灯。
// 局部坐标：地板 y=0；x∈[-6.4,6.4]，z∈[-4,4]。
const H = require('./helpers')
const F = H.F

module.exports = {
  id: 'hall',
  name: '大厅',
  style: { wall: F.chink, floor: F.ring, floor2: F.logA, floorKind: 'wood', trim: F.trim, size: [12.8, 8] },

  build: function (root, kit) {
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }
    const HALF = Math.PI / 2

    // 树桩托一块厚木板的长凳。返回凳面顶 y
    function logBench(x0, x1, z, legs) {
      const w = x1 - x0
      legs.forEach(function (x) { H.stump(root, kit, [x, 0, z], 0.14, 0.4, { roots: false }) })
      kit.box(root, [w, 0.06, 0.38], [(x0 + x1) / 2, 0.4, z], F.wood, { r: 0.02 })
      return 0.46
    }

    // —— 左：格子地毯 + 原木长餐桌 + 两条长凳 ——
    H.plaidFlat(root, kit, 4.2, 2.8, [-3.1, 0, -1.0], { gap: 0.6, bw: 0.2 })
    const TX = -3.2
    const TZ = -1.0
    ;[-1.0, 1.0].forEach(function (dx) {
      ;[-0.26, 0.26].forEach(function (dz) {
        kit.cyl(root, [0.06, 0.06, 0.7], [TX + dx, 0, TZ + dz], F.woodD, { seg: 10 })
      })
      kit.cyl(root, [0.055, 0.055, 0.7], [TX + dx, 0.06, TZ], F.bark, { rot: [HALF, 0, 0], center: true, seg: 10 })
    })
    kit.cyl(root, [0.05, 0.05, 2.0], [TX, 0.3, TZ], F.bark, { rot: [0, 0, HALF], center: true, seg: 10 })
    ;[-0.29, 0, 0.29].forEach(function (dz) {
      kit.box(root, [2.7, 0.07, 0.285], [TX, 0.69, TZ + dz], F.wood, { r: 0.02 })
    })
    // 桌子中间一盘松果（靠后，物品放前半边）
    kit.box(root, [0.5, 0.04, 0.26], [TX, 0.76, TZ - 0.24], F.woodD, { r: 0.015 })
    H.pinecone(root, kit, [TX - 0.12, 0.8, TZ - 0.24], 1.0)
    H.pinecone(root, kit, [TX + 0.04, 0.8, TZ - 0.27], 1.1)
    H.pinecone(root, kit, [TX + 0.16, 0.8, TZ - 0.2], 0.9)
    S('table', TX - 0.8, 0.76, TZ + 0.17, { easy: true })
    S('table', TX, 0.76, TZ + 0.2)
    S('table', TX + 0.8, 0.76, TZ + 0.17)
    const fb = logBench(-4.4, -2.0, -0.12, [-4.0, -2.4])
    S('bench', -3.8, fb, -0.12, { easy: true })
    S('bench', -2.6, fb, -0.12)
    const bb = logBench(-4.4, -1.5, -1.9, [-4.0, -1.9])
    S('bench', -1.75, bb, -1.9, { deep: true })

    // —— 右：编织大圆地毯 + 树墩切片大茶几 ——
    H.braidRug(root, kit, [2.4, 0, 0.2], 5.4, 3.6, [F.red, F.cream, F.green, F.mustard, F.cream, F.red])
    const CX = 2.4
    const CZ = 0.0
    kit.cyl(root, [0.34, 0.28, 0.33], [CX, 0, CZ], F.bark, { seg: 16 })
    kit.cyl(root, [0.76, 0.76, 0.08], [CX, 0.33, CZ], F.bark, { seg: 32 })
    kit.cyl(root, [0.7, 0.7, 0.012], [CX, 0.41, CZ], F.ring, { seg: 32, cast: false })
    kit.cyl(root, [0.48, 0.48, 0.003], [CX, 0.422, CZ], F.wood, { seg: 28, cast: false, outline: false })
    kit.cyl(root, [0.24, 0.24, 0.003], [CX, 0.425, CZ], F.ring, { seg: 20, cast: false, outline: false })
    S('coffee', CX, 0.428, CZ - 0.32, { easy: true })
    S('coffee', CX - 0.28, 0.428, CZ + 0.16)
    S('coffee', CX + 0.28, 0.428, CZ + 0.16, { easy: true })
    // 三个毛线墩
    ;[[0.75, 0.55, F.green, F.greenL], [4.05, 0.45, F.red, F.cream], [2.4, 1.55, F.mustard, '#FFE08A']].forEach(function (p) {
      kit.cyl(root, [0.36, 0.38, 0.4], [p[0], 0, p[1]], p[2], { seg: 20, r: 0.02 })
      kit.cyl(root, [0.33, 0.33, 0.05], [p[0], 0.4, p[1]], p[3], { seg: 20 })
      kit.torus(root, 0.375, 0.025, [p[0], 0.21, p[1]], F.woodD, { rot: [HALF, 0, 0] })
      S('pouf', p[0], 0.45, p[1])
    })
    // 茶几后面的原木靠背长凳（格子靠垫）
    const sb = logBench(1.3, 3.5, -1.45, [1.6, 2.4, 3.2])
    ;[1.45, 3.35].forEach(function (x) {
      kit.cyl(root, [0.055, 0.055, 0.42], [x, sb, -1.6], F.bark, { seg: 10 })
    })
    kit.cyl(root, [0.075, 0.075, 2.2], [2.4, 0.83, -1.6], F.logB, { rot: [0, 0, HALF], center: true, seg: 12 })
    H.plaidBox(root, kit, [0.42, 0.34, 0.12], [1.62, sb, -1.53], { rot: [-0.2, 0, 0.06], gap: 0.21, bw: 0.07, r: 0.05 })
    H.plaidBox(root, kit, [0.42, 0.34, 0.12], [3.18, sb, -1.53], { rot: [-0.2, 0, -0.06], gap: 0.21, bw: 0.07, r: 0.05, base: F.green, band: F.red })
    S('bench', 2.1, sb, -1.4)
    S('bench', 2.7, sb, -1.4)

    // —— 右前：红色独木舟（当储物筐）——
    const NX = 4.1
    const NZ = 2.95
    H.halfLathe(root, kit, [[0.001, -1.45], [0.15, -1.3], [0.28, -1.0], [0.37, -0.55], [0.4, 0], [0.37, 0.55], [0.28, 1.0], [0.15, 1.3], [0.001, 1.45]], [NX, 0.36, NZ], F.red, { depth: 0.85 })
    kit.box(root, [1.4, 0.03, 0.34], [NX, 0.06, NZ], F.ring, { r: 0.01, cast: false })
    ;[-0.85, 0.85].forEach(function (dx) {
      kit.box(root, [0.1, 0.03, 0.66], [NX + dx, 0.33, NZ], F.wood, { r: 0.01 })
    })
    S('basket', NX - 0.35, 0.09, NZ, { deep: true })
    S('basket', NX + 0.35, 0.09, NZ)

    // —— 左前：木雪橇（当矮桌）——
    const sled = kit.group(root, [-3.6, 0, 2.45], 0.12)
    ;[-0.26, 0.26].forEach(function (z) {
      kit.box(sled, [1.3, 0.04, 0.05], [0, 0, z], F.iron, { r: 0.015 })
      kit.box(sled, [0.2, 0.04, 0.05], [0.72, 0.06, z], F.iron, { r: 0.015, rot: [0, 0, 0.7] })
      ;[-0.45, 0.0, 0.45].forEach(function (x) {
        kit.box(sled, [0.05, 0.25, 0.05], [x, 0.03, z], F.woodD, { r: 0.012 })
      })
    })
    for (let i = 0; i < 6; i++) {
      kit.box(sled, [0.19, 0.04, 0.62], [-0.5 + i * 0.2, 0.28, 0], i % 2 ? F.wood : F.logB, { r: 0.012 })
    }
    S('table', -3.85, 0.32, 2.42)
    S('table', -3.35, 0.32, 2.48, { easy: true })

    // —— 后中：绿木箱 + 一筐柴 ——
    kit.box(root, [1.2, 0.42, 0.5], [0.4, 0, -3.1], F.green, { r: 0.04 })
    kit.box(root, [1.24, 0.08, 0.54], [0.4, 0.42, -3.1], F.greenD, { r: 0.04 })
    ;[-0.35, 0.35].forEach(function (dx) {
      kit.box(root, [0.07, 0.51, 0.55], [0.4 + dx, -0.005, -3.1], F.woodD, { r: 0.02 })
    })
    S('chest', 0.15, 0.5, -3.1, { easy: true })
    S('chest', 0.65, 0.5, -3.1)
    kit.cyl(root, [0.3, 0.33, 0.3], [1.65, 0, -3.15], F.wood, { seg: 18 })
    kit.torus(root, 0.32, 0.025, [1.65, 0.3, -3.15], F.woodD, { rot: [HALF, 0, 0] })
    ;[[-0.1, 0.0], [0.1, 0.02], [0, 0.12]].forEach(function (p) {
      kit.cyl(root, [0.06, 0.06, 0.5], [1.65 + p[0], 0.3 + p[1], -3.25], F.bark, { rot: [0, 0.3, HALF], center: true, seg: 8 })
    })
    S('basket', 1.65, 0.3, -3.0, { deep: true })

    // —— 两个小树桩凳 ——
    ;[[-0.7, 1.35], [0.35, 2.4]].forEach(function (p, i) {
      const top = H.stump(root, kit, [p[0], 0, p[1]], 0.2, 0.4)
      S('stool', p[0], top, p[1], { stand: true, deep: i === 0 })
    })

    // —— 角落小松树盆栽、地上提灯 ——
    H.pinePot(root, kit, [-5.8, 0, -3.3], 0.72, F.red)
    H.pinePot(root, kit, [5.9, 0, -3.4], 0.72, F.mustard)
    H.pinePot(root, kit, [-5.8, 0, 3.4], 0.72, F.green)
    H.lantern(root, kit, [5.6, 0, 1.6], 1.3)
    H.lantern(root, kit, [-0.9, 0, -2.7], 1.3)

    // —— 地面空位 ——
    S('floor', -5.3, 0.02, 0.9, { easy: true })
    S('floor', -5.0, 0.02, 2.6)
    S('floor', -1.4, 0.02, 2.0, { easy: true })
    S('floor', 0.9, 0.02, 3.3)
    S('floor', 5.8, 0.02, 0.2)
    S('floor', 5.5, 0.02, -1.6)
    S('floor', -0.5, 0.02, -2.0, { deep: true })
    S('floor', 5.9, 0.02, -2.6, { deep: true })
    S('floor', -4.9, 0.02, -2.6, { deep: true })
    S('floor', 0.7, 0.028, -0.7)
    S('floor', 4.0, 0.028, -0.9)
    S('floor', 3.5, 0.028, 1.3)

    return spots
  },
}
