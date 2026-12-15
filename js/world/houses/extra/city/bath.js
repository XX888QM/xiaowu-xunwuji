// 城市公寓·浴室：浅水蓝墙，下半截鼠尾草绿地铁砖，白/水蓝小方块马赛克地。左后白色椭圆独立浴缸（黑色落地龙头、
// 橡木浴缸托板），上方横向黑框窗；中后陶红悬空洗手柜 + 芥末黄圆镜；挂墙马桶；右后滚筒洗衣机 + 两层浮板；
// 前面浴室垫、橡木小圆凳、编织脏衣篮，左前角一大盆龟背竹。
const H = require('./helpers')
const C = H.C

module.exports = {
  id: 'bath',
  name: '浴室',
  style: { wall: C.wallAqua, floor: C.steel, floorKind: 'plain', trim: C.white },

  build: function (root, kit) {
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }
    const PI = Math.PI

    H.mosaic(root, -2, 2, -1.6, 1.6, 0.25, C.white, C.wallAqua, C.mustardL, 21)
    // 后墙下半截地铁砖
    kit.box(root, [4, 1.2, 0.008], [0, 0.1, -1.597], C.white, { r: 0, outline: false, cast: false })
    H.subway(root, -2, 2, 0.1, 1.3, 0.25, 0.1, C.sage, -1.59)
    kit.box(root, [4, 0.05, 0.05], [0, 1.3, -1.575], C.white, { r: 0.012 })

    // —— 椭圆独立浴缸（左后） ——
    const TX = -1.15
    const TZ = -1.02
    const SC = [1.95, 1, 1]
    ;[[-0.55, -0.22], [0.55, -0.22], [-0.55, 0.22], [0.55, 0.22]].forEach(function (p) {
      kit.sphere(root, 0.045, [TX + p[0], 0.045, TZ + p[1]], C.metal, { seg: 8 })
    })
    kit.cyl(root, [0.34, 0.39, 0.52], [TX, 0.06, TZ], C.white, { scale: SC, seg: 30 })
    kit.torus(root, 0.385, 0.04, [TX, 0.58, TZ], C.white, { rot: [PI / 2, 0, 0], scale: SC })
    kit.cyl(root, [0.35, 0.35, 0.02], [TX, 0.46, TZ], '#9FDCF5', { scale: SC, seg: 30, outline: false })
    // 泡泡（只堆在两端，中间留给物品）
    ;[[-0.66, 0.5, 0.0, 0.08], [-0.6, 0.53, 0.12, 0.06], [0.62, 0.5, -0.1, 0.07], [0.66, 0.52, 0.08, 0.06]].forEach(function (b) {
      kit.sphere(root, b[3], [TX + b[0], b[1], TZ + b[2]], C.white, { seg: 10 })
    })
    // 橡木托板横跨缸沿
    kit.box(root, [0.26, 0.03, 0.86], [TX + 0.18, 0.61, TZ], C.oak, { r: 0.01 })
    // 黑色落地龙头（缸尾右边）
    H.rod(root, [TX + 0.86, 0, TZ - 0.2], [TX + 0.86, 0.86, TZ - 0.2], 0.022, C.metal)
    H.rod(root, [TX + 0.86, 0.86, TZ - 0.2], [TX + 0.64, 0.86, TZ - 0.2], 0.02, C.metal)
    H.rod(root, [TX + 0.64, 0.86, TZ - 0.2], [TX + 0.64, 0.76, TZ - 0.2], 0.018, C.metal)
    kit.cyl(root, [0.07, 0.08, 0.03], [TX + 0.86, 0, TZ - 0.2], C.metal, { seg: 12 })
    S('tub', TX - 0.42, 0.48, TZ, { deep: true })
    S('tub', TX + 0.18, 0.64, TZ, { easy: true, r: 0.16 })
    S('tub', TX + 0.52, 0.48, TZ + 0.08)

    // —— 横向黑框窗 + 窗台 ——
    H.cityWindow(root, TX, 1.5, 1.0, 0.55, { cols: 2 })
    kit.box(root, [1.12, 0.04, 0.16], [TX, 1.42, -1.52], C.oak, { r: 0.012 })
    S('sill', TX - 0.25, 1.46, -1.52, { deep: true, r: 0.16 })
    S('sill', TX + 0.22, 1.46, -1.52, { deep: true, r: 0.16 })

    // —— 陶红悬空洗手柜 + 圆镜 ——
    const VX = 0.2
    const VZ = -1.36
    kit.box(root, [0.9, 0.42, 0.48], [VX, 0.4, VZ], C.terra, { r: 0.03 })
    kit.box(root, [0.84, 0.02, 0.02], [VX, 0.6, VZ + 0.245], C.walnut, { r: 0.006 })
    kit.box(root, [0.16, 0.025, 0.03], [VX, 0.72, VZ + 0.25], C.mustard, { r: 0.01 })
    kit.box(root, [0.16, 0.025, 0.03], [VX, 0.5, VZ + 0.25], C.mustard, { r: 0.01 })
    kit.box(root, [0.94, 0.05, 0.5], [VX, 0.82, VZ], C.white, { r: 0.015 })
    kit.box(root, [0.42, 0.006, 0.28], [VX, 0.87, VZ + 0.03], C.wallAqua, { r: 0.06, cast: false })
    H.rod(root, [VX, 1.0, -1.6], [VX, 1.0, -1.46], 0.018, C.metal)
    H.rod(root, [VX, 1.0, -1.46], [VX, 0.95, -1.46], 0.016, C.metal)
    S('sink', VX - 0.32, 0.87, VZ + 0.06, { easy: true })
    S('sink', VX + 0.33, 0.87, VZ + 0.06)
    H.roundMirror(root, [VX, 1.58, -1.6], 0.3, C.mustard)

    // —— 挂墙马桶 ——
    const WX = 0.97
    kit.box(root, [0.3, 0.42, 0.03], [WX, 0.75, -1.585], C.white, { r: 0.01 })
    kit.box(root, [0.16, 0.08, 0.02], [WX, 0.95, -1.565], C.steel, { r: 0.01 })
    kit.box(root, [0.3, 0.26, 0.2], [WX, 0.16, -1.48], C.white, { r: 0.06 })
    kit.cyl(root, [0.14, 0.18, 0.26], [WX, 0.15, -1.24], C.white, { scale: [1, 1, 1.3], seg: 20 })
    kit.cyl(root, [0.185, 0.185, 0.035], [WX, 0.41, -1.24], C.sage, { scale: [1, 1, 1.3], seg: 20 })
    S('toilet', WX, 0.445, -1.2)

    // —— 滚筒洗衣机 + 两层浮板 ——
    const LX = 1.6
    kit.box(root, [0.6, 0.86, 0.58], [LX, 0, -1.3], C.white, { r: 0.06 })
    kit.box(root, [0.52, 0.1, 0.03], [LX, 0.7, -1.0], C.mist, { r: 0.012 })
    kit.sphere(root, 0.025, [LX - 0.16, 0.75, -0.98], C.terra, { seg: 8 })
    kit.cyl(root, [0.045, 0.045, 0.04], [LX + 0.14, 0.75, -0.98], C.white, { rot: [PI / 2, 0, 0], center: true, seg: 12 })
    kit.torus(root, 0.19, 0.04, [LX, 0.36, -0.995], C.steel)
    kit.cyl(root, [0.17, 0.17, 0.02], [LX, 0.36, -1.0], C.glass, { rot: [PI / 2, 0, 0], center: true, emissive: C.glassGlow, emissiveIntensity: 0.55, seg: 18 })
    S('washer', LX, 0.86, -1.3, { easy: true, r: 0.22 })
    ;[1.32, 1.78].forEach(function (y) {
      kit.box(root, [0.66, 0.04, 0.24], [LX, y, -1.48], C.oak, { r: 0.012 })
      kit.box(root, [0.03, 0.1, 0.18], [LX - 0.25, y - 0.1, -1.5], C.metal, { r: 0.008 })
      kit.box(root, [0.03, 0.1, 0.18], [LX + 0.25, y - 0.1, -1.5], C.metal, { r: 0.008 })
    })
    ;[C.mustardL, C.white, C.sage].forEach(function (c, i) {
      kit.box(root, [0.22, 0.07, 0.18], [LX + 0.16, 1.36 + i * 0.07, -1.48], c, { r: 0.03 })
    })
    kit.cyl(root, [0.06, 0.05, 0.1], [LX + 0.18, 1.82, -1.48], C.terra, { seg: 12 })
    kit.sphere(root, 0.08, [LX + 0.18, 1.97, -1.48], C.leaf, { seg: 10 })
    kit.sphere(root, 0.06, [LX + 0.22, 1.76, -1.4], C.leafL, { scale: [0.7, 1.7, 0.7], seg: 8 })
    S('shelf', LX - 0.13, 1.36, -1.47, { r: 0.16 })
    S('shelf', LX - 0.13, 1.82, -1.47, { deep: true, r: 0.16 })

    // 马桶上方：毛巾挂钩 + 一条挂着的毛巾
    kit.box(root, [0.5, 0.05, 0.03], [WX, 1.42, -1.585], C.oak, { r: 0.012 })
    ;[-0.15, 0.0, 0.15].forEach(function (dx) { kit.sphere(root, 0.025, [WX + dx, 1.38, -1.56], C.mustard, { seg: 8 }) })
    kit.box(root, [0.2, 0.42, 0.03], [WX - 0.15, 0.98, -1.555], C.mustardL, { r: 0.015 })
    kit.box(root, [0.2, 0.04, 0.035], [WX - 0.15, 1.08, -1.553], C.white, { r: 0.01, cast: false })

    // —— 浴室垫 + 橡木小圆凳 ——
    kit.plane(root, [0.95, 0.5], [-0.75, 0.012, -0.32], C.sage, { r: 0.12 })
    kit.plane(root, [0.75, 0.32], [-0.75, 0.024, -0.32], C.paper, { r: 0.08, outline: false })
    ;[0, 2.09, 4.19].forEach(function (a) {
      H.rod(root, [0.55 + Math.cos(a) * 0.15, 0, 0.12 + Math.sin(a) * 0.15], [0.55 + Math.cos(a) * 0.1, 0.38, 0.12 + Math.sin(a) * 0.1], 0.022, C.wood)
    })
    kit.cyl(root, [0.2, 0.2, 0.06], [0.55, 0.38, 0.12], C.oak, { seg: 20, r: 0.02 })
    S('stool', 0.55, 0.44, 0.12, { easy: true })

    // —— 编织脏衣篮（右边） ——
    const BX = 1.6
    const BZ = -0.3
    kit.lathe(root, [[0.19, 0], [0.21, 0.04], [0.24, 0.5]], [BX, 0, BZ], C.wood, { seg: 16 })
    kit.torus(root, 0.24, 0.026, [BX, 0.5, BZ], C.walnut, { rot: [PI / 2, 0, 0] })
    kit.torus(root, 0.225, 0.016, [BX, 0.24, BZ], C.oak, { rot: [PI / 2, 0, 0] })
    kit.cyl(root, [0.21, 0.21, 0.3], [BX, 0, BZ], C.paper, { seg: 14, outline: false })
    S('hamper', BX, 0.3, BZ, { deep: true, r: 0.2 })

    // —— 左前角大龟背竹 ——
    H.monstera(root, [-1.62, 0, 1.22], 1.2, C.white)

    // —— 地面空位 ——
    S('floor', -1.0, 0.03, -0.32, { easy: true })
    S('floor', -0.5, 0.03, -0.32)
    S('floor', -0.2, 0.02, 0.45)
    S('floor', 0.25, 0.02, -0.65)
    S('floor', 1.1, 0.02, 0.45)
    S('floor', 0.6, 0.02, 1.2, { easy: true })
    S('floor', -0.75, 0.02, 1.0)
    S('floor', 1.5, 0.02, 1.2)
    S('floor', -0.15, 0.02, -1.0, { deep: true })
    S('floor', 0.75, 0.02, -0.72)

    return spots
  },
}
