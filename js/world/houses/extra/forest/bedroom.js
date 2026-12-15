// 卧室（森林木屋，左列靠后那间）：后墙正中一张原木床（圆木床柱、红绿格子厚被），窗在床头上方挂格子窗帘；
// 两边树桩床头柜（左边一盏提灯），左后绿漆五斗柜 + 树皮框椭圆镜，右后原木大衣柜（门上刻小松树），右边墙板架；
// 床尾木箱压在编织地毯上，右前绿色小扶手椅，左边芥末黄毛线墩，地毯上一只格子坐垫。
// 本房间整间转 90° 贴左墙：镜头在房间局部的左前方（-x, +z），左边（-x）是整栋房子的前沿，只放矮东西。
const H = require('./helpers')
const F = H.F

module.exports = {
  id: 'bedroom',
  name: '卧室',
  style: { wall: F.chink, floor: '#E3AE72', floor2: '#D89F62', floorKind: 'wood', trim: F.trim },

  build: function (root, kit) {
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }
    const HALF = Math.PI / 2

    // —— 原木墙 + 床头上方的窗 + 格子窗帘 ——
    const hole = H.win(root, kit, 0, 1.5, 0.8, 0.81)
    H.logWall(root, kit, { holes: [hole] })
    ;[-0.6, 0.6].forEach(function (x) {
      H.plaidBox(root, kit, [0.22, 1.12, 0.08], [x, 1.3, -1.45], { axis: 'y', gap: 0.28, bw: 0.06, r: 0.035 })
    })
    kit.cyl(root, [0.025, 0.025, 1.5], [0, 2.47, -1.45], F.woodD, { rot: [0, 0, HALF], center: true, seg: 10 })
    S('sill', -0.2, 1.44, -1.46, { deep: true })
    S('sill', 0.2, 1.44, -1.46, { deep: true })

    // —— 原木床 ——
    ;[-0.78, 0.78].forEach(function (x) {
      kit.cyl(root, [0.075, 0.075, 1.15], [x, 0, -1.42], F.woodD, { seg: 12 })
      kit.sphere(root, 0.085, [x, 1.18, -1.42], F.woodD, { seg: 12 })
      kit.cyl(root, [0.07, 0.07, 0.72], [x, 0, 0.36], F.woodD, { seg: 12 })
      kit.sphere(root, 0.08, [x, 0.75, 0.36], F.woodD, { seg: 12 })
      kit.cyl(root, [0.065, 0.065, 1.72], [x, 0.24, -0.53], F.wood, { rot: [HALF, 0, 0], center: true, seg: 12 })
    })
    ;[0.62, 0.84, 1.04].forEach(function (y, i) {
      kit.cyl(root, [0.055, 0.055, 1.5], [0, y, -1.42], i % 2 ? F.wood : F.logB, { rot: [0, 0, HALF], center: true, seg: 12 })
    })
    kit.cyl(root, [0.055, 0.055, 1.5], [0, 0.58, 0.36], F.logB, { rot: [0, 0, HALF], center: true, seg: 12 })
    kit.box(root, [1.46, 0.2, 1.8], [0, 0.24, -0.53], F.cream, { r: 0.06 })
    H.plaidBox(root, kit, [1.58, 0.3, 1.24], [0, 0.22, -0.2], { gap: 0.4, bw: 0.12, r: 0.07 })
    kit.box(root, [1.6, 0.1, 0.22], [0, 0.46, -0.9], F.cream, { r: 0.04 })
    ;[-0.35, 0.35].forEach(function (x, i) {
      kit.box(root, [0.56, 0.18, 0.34], [x, 0.44, -1.2], F.cream, { r: 0.08, rot: [-0.25, i ? -0.06 : 0.06, 0] })
    })
    H.plaidBox(root, kit, [0.36, 0.3, 0.12], [0.02, 0.5, -1.04], { rot: [-0.3, 0, 0], gap: 0.18, bw: 0.06, r: 0.05, base: F.green, band: F.red })
    S('bed', -0.38, 0.53, -0.45, { easy: true })
    S('bed', 0.38, 0.53, -0.45)
    S('bed', -0.35, 0.53, 0.12, { easy: true })
    S('bed', 0.35, 0.53, 0.12)

    // —— 两个树桩床头柜（左边一盏提灯）——
    const nsTop = H.stump(root, kit, [-1.12, 0, -1.18], 0.22, 0.5)
    H.stump(root, kit, [1.12, 0, -1.18], 0.22, 0.5)
    H.lantern(root, kit, [-1.12, nsTop, -1.33], 0.9)
    S('nightstand', -1.12, nsTop, -1.05, { stand: true })
    S('nightstand', 1.12, nsTop, -1.18, { stand: true })

    // —— 左后：绿漆五斗柜 + 树皮框椭圆镜 ——
    const DX = -1.675
    const DZ = -1.26
    ;[[-0.22, -0.18], [0.22, -0.18], [-0.22, 0.18], [0.22, 0.18]].forEach(function (p) {
      kit.sphere(root, 0.045, [DX + p[0], 0.04, DZ + p[1]], F.woodD, { seg: 8 })
    })
    kit.box(root, [0.55, 0.84, 0.48], [DX, 0.08, DZ], F.green, { r: 0.03 })
    ;[0.16, 0.42, 0.68].forEach(function (y) {
      kit.box(root, [0.47, 0.2, 0.03], [DX, y, DZ + 0.245], F.greenL, { r: 0.02 })
      kit.sphere(root, 0.026, [DX, y + 0.1, DZ + 0.27], F.woodD, { seg: 8 })
    })
    kit.box(root, [0.6, 0.05, 0.52], [DX, 0.92, DZ], F.ring, { r: 0.015 })
    S('dresser', DX, 0.97, DZ + 0.04)
    const mg = kit.group(root, [DX, 1.62, -1.5], 0)
    kit.cyl(mg, [0.2, 0.2, 0.04], [0, 0, 0.02], F.bark, { rot: [HALF, 0, 0], center: true, scale: [1, 1, 1.35], seg: 24 })
    kit.cyl(mg, [0.155, 0.155, 0.02], [0, 0, 0.045], kit.pal.skyLight, { rot: [HALF, 0, 0], center: true, scale: [1, 1, 1.35], seg: 24, emissive: '#BFE6FF', emissiveIntensity: 0.45, cast: false })

    // —— 右后：原木大衣柜（门上刻小松树）——
    const WX = 1.68
    const WZ = -1.17
    kit.box(root, [0.6, 1.88, 0.62], [WX, 0.07, WZ], F.wood, { r: 0.03 })
    kit.box(root, [0.66, 0.07, 0.66], [WX, 1.95, WZ], F.woodD, { r: 0.025 })
    kit.box(root, [0.64, 0.07, 0.64], [WX, 0, WZ], F.woodD, { r: 0.02 })
    ;[-1, 1].forEach(function (s) {
      kit.box(root, [0.26, 1.66, 0.03], [WX + s * 0.14, 0.17, WZ + 0.315], F.ring, { r: 0.03 })
      kit.sphere(root, 0.026, [WX + s * 0.04, 1.0, WZ + 0.34], F.woodD, { seg: 8 })
      kit.extrude(root, [[-0.08, 0], [0.08, 0], [0, 0.2]], 0.01, [WX + s * 0.14, 1.3, WZ + 0.33], F.green, { cast: false, bevel: false })
      kit.extrude(root, [[-0.065, 0], [0.065, 0], [0, 0.16]], 0.01, [WX + s * 0.14, 1.42, WZ + 0.333], F.greenD, { cast: false, bevel: false })
    })
    S('wardrobe', WX, 2.02, WZ, { deep: true, r: 0.22 })

    // —— 右床头柜上方的墙板架 ——
    kit.box(root, [0.54, 0.05, 0.22], [1.07, 1.55, -1.39], F.wood, { r: 0.015 })
    ;[0.86, 1.28].forEach(function (x) { kit.box(root, [0.04, 0.13, 0.13], [x, 1.42, -1.44], F.woodD, { r: 0.01 }) })
    S('shelf', 1.07, 1.6, -1.38, { deep: true })

    // —— 编织地毯 + 床尾木箱 ——
    H.braidRug(root, kit, [-0.3, 0, 1.1], 2.4, 0.9, [F.green, F.cream, F.red, F.mustard])
    kit.box(root, [1.2, 0.42, 0.44], [0, 0, 0.75], F.wood, { r: 0.03 })
    kit.box(root, [1.26, 0.07, 0.48], [0, 0.42, 0.75], F.woodD, { r: 0.03 })
    ;[-0.42, 0.42].forEach(function (dx) {
      kit.box(root, [0.06, 0.495, 0.5], [dx, -0.005, 0.75], F.iron, { r: 0.015 })
    })
    kit.box(root, [0.1, 0.12, 0.03], [0, 0.3, 0.98], kit.pal.amber, { r: 0.015 })
    S('chest', -0.24, 0.49, 0.75, { easy: true })
    S('chest', 0.24, 0.49, 0.75)

    // —— 右前绿色小扶手椅（朝镜头）——
    const ac = kit.group(root, [1.42, 0, 0.62], -0.82)
    ;[[-0.3, -0.26], [0.3, -0.26], [-0.3, 0.26], [0.3, 0.26]].forEach(function (p) {
      kit.cyl(ac, [0.035, 0.03, 0.08], [p[0], 0, p[1]], F.bark, { seg: 8 })
    })
    kit.box(ac, [0.72, 0.32, 0.66], [0, 0.06, 0], F.green, { r: 0.06 })
    kit.box(ac, [0.72, 0.6, 0.16], [0, 0.3, -0.26], F.green, { r: 0.07 })
    ;[-1, 1].forEach(function (s) { kit.box(ac, [0.13, 0.26, 0.66], [s * 0.3, 0.3, 0], F.greenD, { r: 0.06 }) })
    const acTop = H.plaidBox(ac, kit, [0.46, 0.08, 0.48], [0, 0.38, 0.06], { gap: 0.24, bw: 0.07, r: 0.03, base: F.cream, band: F.red })
    S('armchair', 1.36, acTop, 0.675)

    // —— 左边：芥末黄毛线墩 + 小松树盆栽；地毯上格子坐垫 ——
    kit.cyl(root, [0.25, 0.27, 0.32], [-1.45, 0, 0.3], F.mustard, { seg: 20, r: 0.02 })
    kit.cyl(root, [0.23, 0.23, 0.05], [-1.45, 0.32, 0.3], '#FFE08A', { seg: 20 })
    kit.torus(root, 0.265, 0.02, [-1.45, 0.16, 0.3], F.woodD, { rot: [HALF, 0, 0] })
    S('pouf', -1.45, 0.37, 0.3, { easy: true })
    H.pinePot(root, kit, [-1.78, 0, -0.42], 0.66, F.red)
    const cTop = H.plaidBox(root, kit, [0.46, 0.12, 0.46], [0.45, 0.026, 1.25], { rotY: -0.25, gap: 0.23, bw: 0.07, r: 0.05, base: F.green, band: F.red })
    S('cushion', 0.45, cTop, 1.25)

    // —— 地面空位 ——
    S('floor', -1.15, 0.02, -0.5)
    S('floor', -1.5, 0.02, 0.95, { easy: true })
    S('floor', -0.95, 0.028, 1.25)
    S('floor', -0.25, 0.04, 1.32)
    S('floor', 1.05, 0.02, 1.4)
    S('floor', -1.62, 0.02, -0.82)
    S('floor', -1.05, 0.02, 0.55)

    return spots
  },
}
