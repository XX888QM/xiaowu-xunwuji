// 书房（森林木屋）：后墙左中原木腿写字桌（窗在桌上方，格子帘头）+ 树桩凳；右后一架原木框大书架（墨绿背板）；
// 左前一张红格子高背扶手椅 + 芥末黄脚凳 + 树桩小边几；左后高盆栽、墙上山景小画；右前一只绿色旅行箱；中间格子地毯。
const H = require('./helpers')
const F = H.F

module.exports = {
  id: 'study',
  name: '书房',
  style: { wall: F.chink, floor: '#E3AE72', floor2: '#D89F62', floorKind: 'wood', trim: F.trim },

  build: function (root, kit) {
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }
    const HALF = Math.PI / 2
    const bookC = [F.red, F.green, F.mustard, F.cream, F.redD, F.greenD]

    // —— 原木墙 + 窗（桌子上方）——
    const hole = H.win(root, kit, -0.45, 1.31, 0.8, 0.81)
    H.logWall(root, kit, { holes: [hole] })
    H.plaidBox(root, kit, [1.08, 0.15, 0.1], [-0.45, 2.2, -1.46], { axis: 'x', gap: 0.2, bw: 0.07, r: 0.04, base: F.green, band: F.red })
    S('sill', -0.65, 1.25, -1.46, { deep: true })
    S('sill', -0.25, 1.25, -1.46)

    // —— 墙上山景小画（窗左边） ——
    const pic = kit.group(root, [-1.45, 1.42, -1.5], 0)
    kit.box(pic, [0.52, 0.44, 0.04], [0, 0, 0.02], F.woodD, { r: 0.012 })
    kit.box(pic, [0.42, 0.34, 0.02], [0, 0.05, 0.045], F.water, { r: 0.004, cast: false })
    kit.extrude(pic, [[-0.2, 0], [0.04, 0], [-0.08, 0.2]], 0.01, [0, 0.06, 0.055], F.greenD, { cast: false, bevel: false })
    kit.extrude(pic, [[-0.06, 0], [0.2, 0], [0.08, 0.16]], 0.01, [0, 0.06, 0.058], F.green, { cast: false, bevel: false })
    kit.sphere(pic, 0.045, [0.12, 0.31, 0.06], F.mustard, { scale: [1, 1, 0.3], cast: false })

    // —— 原木腿写字桌 ——
    const DX = -0.45
    const DZ = -1.16
    ;[[-0.69, -0.26], [0.69, -0.26], [-0.69, 0.26], [0.69, 0.26]].forEach(function (p) {
      kit.cyl(root, [0.048, 0.048, 0.73], [DX + p[0], 0, DZ + p[1]], F.bark, { seg: 10 })
    })
    kit.box(root, [1.38, 0.1, 0.04], [DX, 0.6, DZ - 0.26], F.woodD, { r: 0.012 })
    kit.box(root, [0.5, 0.15, 0.56], [DX - 0.4, 0.58, DZ], F.wood, { r: 0.02 })
    kit.sphere(root, 0.028, [DX - 0.4, 0.655, DZ + 0.29], F.woodD, { seg: 8 })
    kit.box(root, [1.5, 0.05, 0.66], [DX, 0.73, DZ], F.woodD, { r: 0.02 })
    kit.box(root, [0.24, 0.05, 0.18], [DX - 0.6, 0.78, DZ - 0.2], F.red, { r: 0.012, rot: 0.15 })
    kit.box(root, [0.21, 0.05, 0.16], [DX - 0.6, 0.83, DZ - 0.2], F.green, { r: 0.012, rot: -0.1 })
    H.lantern(root, kit, [DX + 0.6, 0.78, DZ - 0.22], 0.9)
    S('desk', DX - 0.35, 0.78, DZ + 0.08, { easy: true })
    S('desk', DX + 0.05, 0.78, DZ + 0.06)
    S('desk', DX + 0.45, 0.78, DZ + 0.11)
    // 树桩凳 + 红坐垫
    const stTop = H.stump(root, kit, [DX, 0, -0.5], 0.19, 0.42)
    kit.cyl(root, [0.17, 0.17, 0.05], [DX, stTop - 0.006, -0.5], F.red, { seg: 16 })
    S('stool', DX, stTop + 0.044, -0.5, { stand: true })

    // —— 原木框大书架（右后） ——
    const B0 = 0.62
    const B1 = 1.95
    const BZ = -1.29
    kit.box(root, [B1 - B0, 2.2, 0.03], [(B0 + B1) / 2, 0.05, -1.48], F.greenD, { r: 0.004 })
    ;[0.67, 1.285, 1.9].forEach(function (x) {
      kit.cyl(root, [0.055, 0.055, 2.3], [x, 0, -1.13], F.bark, { seg: 10 })
      kit.cyl(root, [0.05, 0.05, 2.3], [x, 0, -1.44], F.bark, { seg: 8 })
    })
    const tops = [0.13, 0.67, 1.21, 1.75]
    tops.concat([2.27]).forEach(function (t) {
      kit.box(root, [B1 - B0, 0.05, 0.38], [(B0 + B1) / 2, t - 0.05, BZ], F.wood, { r: 0.015 })
    })
    const LC = 0.735 // 左格左沿
    const RC = 1.345 // 右格左沿
    tops.forEach(function (t, i) {
      // 每格一半放书一半空着放物品；左右两列交错
      // 物品都放每格的左半边：右边紧挨着的原木柱在镜头那一侧，放右半边会被挡住
      kit.books(root, [LC + 0.26, t, BZ - 0.02], 3, bookC, { shift: i + 1, h: 0.33 - (i % 2) * 0.02, d: 0.26 })
      if (i % 2 === 0) {
        kit.books(root, [RC + 0.27, t, BZ - 0.02], 3, bookC, { shift: i + 2, h: 0.32, d: 0.26 })
        S('shelf', RC + 0.12, t, BZ + 0.02, { deep: i === 0 })
      } else {
        kit.books(root, [RC, t, BZ - 0.02], 4, bookC, { shift: i + 3, h: 0.34, d: 0.26 })
      }
      S('shelf', LC + 0.12, t, BZ + 0.02, { deep: i >= 2 })
    })
    S('shelf', 1.0, 2.27, BZ, { deep: true })
    H.pinecone(root, kit, [1.6, 2.27, BZ], 1.1)
    H.pinecone(root, kit, [1.72, 2.27, BZ + 0.05], 0.9)

    // —— 中间格子地毯 ——
    H.plaidFlat(root, kit, 2.4, 1.7, [-0.15, 0, 0.45], { base: F.green, band: F.red, cross: F.redD, line: F.mustard })

    // —— 左前：红格子高背扶手椅（斜对镜头）+ 脚凳 ——
    const ac = kit.group(root, [-1.25, 0, 0.5], 0.64)
    ;[[-0.32, -0.28], [0.32, -0.28], [-0.32, 0.28], [0.32, 0.28]].forEach(function (p) {
      kit.cyl(ac, [0.04, 0.03, 0.1], [p[0], 0, p[1]], F.bark, { seg: 8 })
    })
    kit.box(ac, [0.82, 0.3, 0.72], [0, 0.08, 0], F.redD, { r: 0.06 })
    kit.box(ac, [0.82, 0.67, 0.18], [0, 0.3, -0.29], F.redD, { r: 0.08 })
    ;[-1, 1].forEach(function (s) {
      kit.box(ac, [0.15, 0.34, 0.74], [s * 0.39, 0.26, 0.0], F.red, { r: 0.07 })
      kit.box(ac, [0.12, 0.3, 0.26], [s * 0.37, 0.65, -0.2], F.red, { r: 0.05 })
    })
    H.plaidBox(ac, kit, [0.58, 0.1, 0.56], [0, 0.38, 0.06], { gap: 0.3, bw: 0.08, r: 0.04 })
    H.plaidBox(ac, kit, [0.56, 0.41, 0.1], [0, 0.5, -0.17], { rot: [-0.12, 0, 0], gap: 0.3, bw: 0.07, r: 0.04, axis: 'y' })
    S('armchair', -1.19, 0.49, 0.58, { easy: true })
    kit.cyl(root, [0.25, 0.27, 0.3], [-0.62, 0, 1.15], F.mustard, { seg: 20, r: 0.02 })
    kit.cyl(root, [0.23, 0.23, 0.05], [-0.62, 0.3, 1.15], '#FFE08A', { seg: 20 })
    kit.torus(root, 0.26, 0.022, [-0.62, 0.15, 1.15], F.woodD, { rot: [HALF, 0, 0] })
    S('pouf', -0.62, 0.35, 1.15, { easy: true })

    // —— 树桩小边几（扶手椅左前）+ 左后高盆栽 ——
    const sideTop = H.stump(root, kit, [-1.72, 0, 1.3], 0.22, 0.5)
    S('table', -1.72, sideTop, 1.3, { stand: true })
    kit.plant(root, [-1.7, 0, -1.25], 1.3, { pot: F.mustard, leaf: F.green, leaf2: F.greenL })
    S('plant', -1.32, 0.022, -0.76, { deep: true })

    // —— 右前：绿色旅行箱（木条箍、铜包角）——
    const TX = 1.4
    const TZ = 0.78
    kit.box(root, [0.9, 0.42, 0.5], [TX, 0, TZ], F.green, { r: 0.04 })
    kit.box(root, [0.93, 0.09, 0.53], [TX, 0.41, TZ], F.greenD, { r: 0.04 })
    ;[-0.26, 0.26].forEach(function (dx) {
      kit.box(root, [0.07, 0.51, 0.54], [TX + dx, -0.005, TZ], F.woodD, { r: 0.02 })
    })
    kit.box(root, [0.1, 0.1, 0.03], [TX, 0.32, TZ + 0.265], kit.pal.amber, { r: 0.015 })
    S('chest', TX - 0.2, 0.5, TZ)
    S('chest', TX + 0.2, 0.5, TZ, { easy: true })

    // —— 地面空位 ——
    S('floor', 0.25, 0.022, 0.3)
    S('floor', 0.55, 0.022, 1.05)
    S('floor', -0.5, 0.022, 0.4)
    S('floor', 1.0, 0.022, -0.55)
    S('floor', 0.35, 0.022, -0.6)
    S('floor', 1.72, 0.022, -0.6)
    S('floor', -0.15, 0.022, 1.42, { easy: true })

    return spots
  },
}
