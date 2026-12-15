// 童房（森林木屋，左列靠前那间）：草绿地毯。左后墙上一棵“大树书架”（树干 + 三根树枝搁板 + 树冠），树下芥末黄矮格柜；
// 后墙一张靠墙的小原木床（绿格子被），床头一棵假树撑起一团树冠，窗上挂彩旗；右前一顶浅绿 A 字小帐篷（门朝镜头）；
// 左前树桩小桌 + 两个小树桩凳，地上两片大树叶坐垫，前面一只敞口玩具木箱。
// 本房间整间转 90° 贴左墙：镜头在房间局部的左前方（-x, +z），左边（-x）是整栋房子的前沿，只放矮东西。
const H = require('./helpers')
const F = H.F

module.exports = {
  id: 'kids',
  name: '童房',
  style: { wall: F.chink, floor: F.greenL, floorKind: 'plain', trim: F.trim },

  build: function (root, kit) {
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }
    const HALF = Math.PI / 2

    // —— 原木墙 + 窗 + 彩旗 ——
    const hole = H.win(root, kit, 0.1, 1.31, 0.7, 0.81)
    H.logWall(root, kit, { holes: [hole] })
    S('sill', -0.1, 1.25, -1.46, { deep: true })
    S('sill', 0.3, 1.25, -1.46)
    kit.cyl(root, [0.008, 0.008, 1.3], [0.1, 2.3, -1.47], F.iron, { rot: [0, 0, HALF], center: true, seg: 6, cast: false })
    const flagC = [F.red, F.mustard, F.green, F.cream, F.red, F.mustard, F.green]
    flagC.forEach(function (c, i) {
      const x = 0.1 - 0.54 + i * 0.18
      kit.extrude(root, [[-0.07, 0], [0.07, 0], [0, -0.14]], 0.01, [x, 2.3, -1.47], c, { cast: false, bevel: false })
    })

    // —— 左后：芥末黄矮格柜 + 大树书架 ——
    const CZ = -1.3
    kit.box(root, [1.05, 0.52, 0.03], [-1.425, 0.02, -1.465], F.mustard, { r: 0.004 })
    kit.box(root, [1.05, 0.04, 0.36], [-1.425, 0, CZ], F.ring, { r: 0.01 })
    kit.box(root, [1.09, 0.05, 0.38], [-1.425, 0.52, CZ], F.ring, { r: 0.015 })
    ;[-1.93, -1.425, -0.92].forEach(function (x) {
      kit.box(root, [0.04, 0.52, 0.36], [x, 0, CZ], F.wood, { r: 0.01 })
    })
    S('cubby', -1.68, 0.04, CZ + 0.02, { deep: true })
    S('cubby', -1.17, 0.04, CZ + 0.02, { deep: true })
    S('shelf', -1.73, 0.57, CZ)
    S('shelf', -1.12, 0.57, CZ)
    // 树干贴墙，三根树枝当搁板，顶上一团树冠
    kit.box(root, [0.2, 1.75, 0.12], [-1.425, 0.57, -1.44], F.bark, { r: 0.05 })
    ;[[1.05, 1], [1.55, -1], [2.02, 1]].forEach(function (b) {
      const y = b[0]
      const x = -1.425 + b[1] * 0.33
      kit.box(root, [0.52, 0.06, 0.28], [x, y - 0.06, -1.35], F.woodD, { r: 0.025 })
      kit.box(root, [0.1, 0.12, 0.06], [-1.425 + b[1] * 0.12, y - 0.16, -1.44], F.bark, { r: 0.02, rot: [0, 0, b[1] * 0.6] })
      kit.sphere(root, 0.09, [x + b[1] * 0.27, y + 0.02, -1.38], F.greenL, { scale: [1, 0.8, 0.7], seg: 10 })
    })
    S('shelf', -1.09, 1.05, -1.33)
    S('shelf', -1.76, 1.55, -1.33, { deep: true })
    S('shelf', -1.09, 2.02, -1.33, { deep: true })
    ;[[-1.425, 2.48, 0.36, F.green], [-1.72, 2.36, 0.24, F.greenD], [-1.12, 2.4, 0.26, F.greenL]].forEach(function (c) {
      kit.sphere(root, c[2], [c[0], c[1], -1.36], c[3], { scale: [1, 0.85, 0.45], seg: 16 })
    })

    // —— 后墙小原木床（靠墙横放）+ 床头的假树 ——
    const BX = 0.15
    const BZ = -1.07
    kit.box(root, [1.7, 0.16, 0.84], [BX, 0.06, BZ], F.woodD, { r: 0.02 })
    ;[[-0.85, -1.42], [-0.85, -0.66], [0.85, -1.42], [0.85, -0.66]].forEach(function (p, i) {
      const h = p[1] < -1 ? 0.62 : 0.5
      kit.cyl(root, [0.06, 0.06, h], [BX + p[0], 0, p[1]], F.wood, { seg: 10 })
      kit.sphere(root, 0.065, [BX + p[0], h + 0.02, p[1]], F.wood, { seg: 10 })
    })
    kit.cyl(root, [0.05, 0.05, 1.7], [BX, 0.3, -0.66], F.logB, { rot: [0, 0, HALF], center: true, seg: 10 })
    ;[-0.85, 0.85].forEach(function (dx) {
      kit.cyl(root, [0.045, 0.045, 0.76], [BX + dx, 0.42, BZ], F.logB, { rot: [HALF, 0, 0], center: true, seg: 10 })
    })
    kit.box(root, [1.6, 0.16, 0.76], [BX, 0.22, BZ], F.cream, { r: 0.05 })
    const quiltTop = H.plaidBox(root, kit, [1.3, 0.12, 0.86], [BX - 0.18, 0.28, BZ], { gap: 0.32, bw: 0.09, r: 0.05, base: F.green, band: F.red })
    kit.box(root, [0.3, 0.13, 0.5], [BX + 0.62, 0.36, BZ], F.cream, { r: 0.06, rot: [0, 0, 0.2] })
    S('bed', BX - 0.6, quiltTop, BZ + 0.06, { easy: true })
    S('bed', BX - 0.18, quiltTop, BZ + 0.06, { easy: true })
    S('bed', BX + 0.24, quiltTop, BZ + 0.06)
    kit.cyl(root, [0.075, 0.09, 2.15], [1.15, 0, -1.4], F.bark, { seg: 10 })
    kit.cyl(root, [0.045, 0.05, 0.6], [0.95, 1.78, -1.38], F.bark, { rot: [0, 0, 0.9], seg: 8 })
    ;[[1.12, 2.33, 0.42, F.green], [0.78, 2.18, 0.28, F.greenD], [1.5, 2.12, 0.3, F.greenL], [1.2, 2.0, 0.26, F.greenD]].forEach(function (c) {
      kit.sphere(root, c[2], [c[0], c[1], -1.32], c[3], { scale: [1, 0.85, 0.5], seg: 16 })
    })

    // —— 右前：浅绿 A 字小帐篷（门朝镜头，里面铺格子垫）——
    const TX = 1.2
    const TZ = 0.6
    const TA = -0.82
    const tent = kit.group(root, [TX, 0, TZ], TA)
    const W = 0.65
    const TH = 1.1
    // 门口不动，帐篷后缘收进 12 厘米，留出看向墙边地板的视线。
    const back = -0.34
    const front = 0.46
    const depth = front - back
    const centerZ = (front + back) / 2
    const slant = Math.hypot(W, TH)
    const ang = Math.atan2(TH, W)
    kit.box(tent, [slant, 0.03, depth], [-W / 2, TH / 2, centerZ], F.greenL, { r: 0.012, center: true, rot: [0, 0, ang] })
    kit.box(tent, [slant, 0.03, depth], [W / 2, TH / 2, centerZ], F.greenL, { r: 0.012, center: true, rot: [0, 0, -ang] })
    kit.extrude(tent, [[-W, 0], [W, 0], [0, TH]], 0.02, [0, 0, back], F.green, { bevel: false })
    kit.cyl(tent, [0.025, 0.025, depth + 0.12], [0, TH + 0.01, centerZ], F.woodD, { rot: [HALF, 0, 0], center: true, seg: 8 })
    ;[back, front].forEach(function (z) {
      kit.sphere(tent, 0.04, [0, TH + 0.02, z + (z > 0 ? 0.06 : -0.06)], F.red, { seg: 8 })
    })
    ;[[-1, F.red], [1, F.mustard]].forEach(function (f) {
      kit.extrude(tent, [[0, 0], [0.16 * f[0], 0], [0, 0.28]], 0.012, [f[0] * 0.5, 0.0, front], f[1], { bevel: false, cast: false })
    })
    H.plaidFlat(tent, kit, 1.0, 0.82, [0, 0, 0.02], { base: F.red, band: F.green, cross: F.greenD, gap: 0.33, bw: 0.1 })
    function inRoom(lx, lz) {
      return [TX + lx * Math.cos(TA) + lz * Math.sin(TA), TZ - lx * Math.sin(TA) + lz * Math.cos(TA)]
    }
    const t1 = inRoom(-0.2, 0.08)
    const t2 = inRoom(0.2, 0.08)
    S('tent', t1[0], 0.021, t1[1])
    S('tent', t2[0], 0.021, t2[1], { deep: true })

    // —— 左前：树桩小桌 + 两个小树桩凳 ——
    const tTop = H.stump(root, kit, [-1.15, 0, 0.8], 0.42, 0.42)
    S('table', -1.32, tTop, 0.7, { easy: true })
    S('table', -0.98, tTop, 0.9)
    ;[[-1.75, 1.35], [-0.55, 1.35]].forEach(function (p) {
      const top = H.stump(root, kit, [p[0], 0, p[1]], 0.16, 0.28, { roots: false })
      kit.cyl(root, [0.14, 0.14, 0.04], [p[0], top - 0.006, p[1]], F.red, { seg: 14 })
      S('stool', p[0], top + 0.034, p[1], { stand: true })
    })

    // —— 两片大树叶坐垫 ——
    const LEAF = [[0, -0.5], [0.12, -0.36], [0.22, -0.16], [0.26, 0.04], [0.22, 0.22], [0.13, 0.38], [0, 0.5], [-0.13, 0.38], [-0.22, 0.22], [-0.26, 0.04], [-0.22, -0.16], [-0.12, -0.36]]
    ;[[-0.2, 0.05, 1.2, F.green, F.greenD], [0.7, 1.2, 0.8, F.mustard, F.woodD]].forEach(function (l, i) {
      const pts = LEAF.map(function (p) { return [p[0] * 1.22, p[1] * 1.0] })
      const g = kit.group(root, [l[0], 0.015, l[1]], l[2])
      kit.extrude(g, pts, 0.08, [0, 0, 0], l[3], { rot: [-HALF, 0, 0] })
      kit.box(g, [0.035, 0.012, 0.84], [0, 0.094, 0], l[4], { r: 0.004, cast: false, outline: false })
      S('cushion', l[0], 0.11, l[1], { easy: i === 0 })
    })

    // —— 前面一只敞口玩具木箱（里面几块积木靠后）——
    const KX = 0.05
    const KZ = 1.33
    kit.box(root, [0.64, 0.04, 0.42], [KX, 0, KZ], F.woodD, { r: 0.01 })
    kit.box(root, [0.64, 0.3, 0.03], [KX, 0.04, KZ - 0.195], F.wood, { r: 0.008 })
    kit.box(root, [0.64, 0.3, 0.03], [KX, 0.04, KZ + 0.195], F.wood, { r: 0.008 })
    kit.box(root, [0.03, 0.3, 0.42], [KX - 0.305, 0.04, KZ], F.wood, { r: 0.008 })
    kit.box(root, [0.03, 0.3, 0.42], [KX + 0.305, 0.04, KZ], F.wood, { r: 0.008 })
    kit.box(root, [0.58, 0.16, 0.36], [KX, 0.04, KZ], F.ring, { r: 0.01, outline: false })
    ;[[0.2, -0.1, F.red], [0.2, 0.06, F.mustard], [0.21, -0.02, F.green, 0.12]].forEach(function (b) {
      kit.box(root, [0.1, 0.1, 0.1], [KX + b[0], 0.2 + (b[3] || 0), KZ + b[1]], b[2], { r: 0.02, rot: b[3] ? 0.5 : 0 })
    })
    S('chest', KX - 0.1, 0.2, KZ, { easy: true })

    // —— 地面空位 ——
    S('floor', -0.55, 0.02, -0.38)
    S('floor', 0.35, 0.02, -0.42)
    S('floor', -1.62, 0.02, -0.55)
    S('floor', 0.2, 0.02, 0.62)
    S('floor', -1.75, 0.02, 0.15)
    S('floor', 1.65, 0.02, -1.22, { deep: true })
    S('floor', 1.72, 0.02, -0.55, { deep: true })

    return spots
  },
}
