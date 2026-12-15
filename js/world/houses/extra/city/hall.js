// 城市公寓·大厅：一整块暖白水磨石地。左边长条餐桌（橡木桌面、黑细腿）+ 四把彩色壳椅 + 前面一条长凳，压在雾蓝地毯上；
// 右后一张赭橙低背模块沙发 + 两只圆茶几 + 色块大地毯 + 两只软墩；后墙中间一条矮开放柜；
// 左前圆地毯上一张矮圆桌 + 三只坐垫（阅读角）；右前门口一条换鞋凳 + 地垫；右边一盆矮龟背竹。
// 局部坐标：x∈[-6.4,6.4]，z∈[-4,4]。家具都矮（≤0.8 米），左边 1.5 米和后边 1 米只铺地毯，别挡后面和左边的房间。
const H = require('./helpers')
const C = H.C

module.exports = {
  id: 'hall',
  name: '大厅',
  style: { wall: C.wallGray, floor: '#F2ECE3', floorKind: 'plain', trim: C.white, size: [12.8, 8] },

  build: function (root, kit) {
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }
    const PI = Math.PI

    H.terrazzo(root, -6.4, 6.4, -4, 4, 760, [C.mustard, C.blush, C.sage, C.mist, C.concrete, C.terra, C.sage, C.mist, C.concrete, C.slate], 17)

    // —— 餐区：雾蓝地毯 + 长条餐桌 + 壳椅 + 长凳 ——
    const TX = -2.7
    const TZ = -1.1
    kit.plane(root, [3.4, 2.6], [TX, 0.012, TZ + 0.1], C.mist, { r: 0.1 })
    kit.plane(root, [3.0, 2.2], [TX, 0.024, TZ + 0.1], C.wallMist, { r: 0.08, outline: false })
    ;[[-0.82, -0.32], [0.82, -0.32], [-0.82, 0.32], [0.82, 0.32]].forEach(function (p) {
      H.leg(root, TX + p[0], TZ + p[1], 0.72, { splay: [p[0] * 0.04, p[1] * 0.1], r: 0.022 })
    })
    kit.box(root, [1.9, 0.05, 0.86], [TX, 0.72, TZ], C.oak, { r: 0.02 })
    kit.cyl(root, [0.07, 0.06, 0.12], [TX + 0.05, 0.77, TZ - 0.08], C.white, { seg: 12 })
    kit.sphere(root, 0.09, [TX + 0.05, 0.94, TZ - 0.08], C.leafL, { seg: 10 })
    S('table', TX - 0.55, 0.77, TZ + 0.05, { easy: true })
    S('table', TX + 0.55, 0.77, TZ + 0.05)
    S('table', TX - 0.2, 0.77, TZ + 0.22)
    // 壳椅：座面 + 弯靠背 + 细木腿（rot 朝向桌子）
    function shellChair(x, z, rot, color, o) {
      const g = kit.group(root, [x, 0, z], rot)
      ;[[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) {
        H.leg(g, p[0] * 0.16, p[1] * 0.15, 0.4, { splay: [p[0] * 0.05, p[1] * 0.05], color: C.walnut, r: 0.02 })
      })
      kit.box(g, [0.46, 0.07, 0.44], [0, 0.4, 0.02], color, { r: 0.03 })
      kit.box(g, [0.46, 0.34, 0.07], [0, 0.44, -0.21], color, { r: 0.03, rot: [-0.14, 0, 0] })
      S('chair', x + Math.sin(rot) * 0.03, 0.47, z + Math.cos(rot) * 0.03, Object.assign({ stand: true }, o))
    }
    shellChair(TX - 0.45, TZ - 0.72, 0, C.mustard)
    shellChair(TX + 0.45, TZ - 0.72, 0, C.forest, { deep: true })
    shellChair(TX - 1.3, TZ, PI / 2, C.terra)
    shellChair(TX + 1.3, TZ, -PI / 2, C.sage, { easy: true })
    // 前面一条长凳（矮，背对镜头也不挡桌面）
    ;[[-0.65, -0.12], [0.65, -0.12], [-0.65, 0.12], [0.65, 0.12]].forEach(function (p) {
      H.leg(root, TX + p[0], TZ + 0.78 + p[1], 0.4, { color: C.walnut, r: 0.02 })
    })
    kit.box(root, [1.6, 0.06, 0.36], [TX, 0.4, TZ + 0.78], C.wood, { r: 0.02 })
    S('bench', TX - 0.4, 0.46, TZ + 0.78, { stand: true })
    S('bench', TX + 0.35, 0.46, TZ + 0.78, { stand: true })
    S('floor', TX - 0.1, 0.04, TZ - 0.05, { deep: true })

    // —— 右后：赭橙低背沙发 + 色块大地毯 + 两只圆茶几 ——
    const SX = 2.7
    const SZ = -2.35
    kit.plane(root, [3.8, 2.8], [SX, 0.012, -1.2], C.paper, { r: 0.1 })
    kit.plane(root, [1.6, 2.8], [SX + 1.1, 0.024, -1.2], C.mustardL, { outline: false })
    kit.plane(root, [1.3, 1.3], [SX - 1.0, 0.024, -0.6], C.sage, { round: true, outline: false })
    ;[[-1.2, -0.3], [1.2, -0.3], [-1.2, 0.32], [1.2, 0.32]].forEach(function (p) { H.leg(root, SX + p[0], SZ + p[1], 0.1) })
    kit.box(root, [2.7, 0.3, 0.9], [SX, 0.1, SZ], C.ochre, { r: 0.1 })
    kit.box(root, [2.7, 0.3, 0.24], [SX, 0.38, SZ - 0.33], C.ochre, { r: 0.1 })
    kit.box(root, [0.26, 0.38, 0.9], [SX - 1.24, 0.1, SZ], C.ochre, { r: 0.11 })
    kit.box(root, [0.26, 0.38, 0.9], [SX + 1.24, 0.1, SZ], C.ochre, { r: 0.11 })
    ;[-0.74, 0, 0.74].forEach(function (dx) {
      kit.box(root, [0.7, 0.1, 0.62], [SX + dx, 0.38, SZ + 0.08], C.mustardL, { r: 0.05 })
    })
    kit.box(root, [0.36, 0.3, 0.12], [SX - 0.85, 0.5, SZ - 0.2], C.forest, { r: 0.06, rot: [-0.25, 0.12, 0.1] })
    kit.box(root, [0.34, 0.3, 0.12], [SX + 0.85, 0.5, SZ - 0.2], C.mustardL, { r: 0.06, rot: [-0.25, -0.12, -0.1] })
    S('sofa', SX - 0.55, 0.48, SZ + 0.12, { easy: true })
    S('sofa', SX + 0.05, 0.48, SZ + 0.15)
    S('sofa', SX + 0.6, 0.48, SZ + 0.12, { deep: true })
    // 圆茶几：大的白水磨石面，小的墨绿
    function roundTable(x, z, r, h, top) {
      ;[0, 2.09, 4.19].forEach(function (a) {
        H.leg(root, x + Math.cos(a) * r * 0.55, z + Math.sin(a) * r * 0.55, h, { splay: [Math.cos(a) * 0.05, Math.sin(a) * 0.05] })
      })
      kit.cyl(root, [r, r, 0.05], [x, h, z], top, { seg: 26 })
    }
    roundTable(SX - 0.25, -1.05, 0.5, 0.36, C.white)
    roundTable(SX + 0.65, -0.75, 0.32, 0.28, C.forest)
    kit.box(root, [0.28, 0.04, 0.2], [SX + 0.02, 0.41, -1.22], C.terra, { r: 0.01, rot: 0.3 })
    kit.box(root, [0.24, 0.035, 0.18], [SX + 0.02, 0.45, -1.22], C.mustard, { r: 0.01, rot: 0.15 })
    S('coffee', SX - 0.45, 0.41, -1.0, { easy: true })
    S('coffee', SX - 0.1, 0.41, -0.75)
    S('coffee', SX + 0.68, 0.33, -0.72)
    // 两只软墩
    kit.cyl(root, [0.3, 0.32, 0.36], [SX + 1.6, 0, -0.6], C.mustard, { seg: 20, r: 0.04 })
    kit.cyl(root, [0.28, 0.3, 0.32], [SX - 1.55, 0, -0.35], C.terra, { seg: 20, r: 0.04 })
    S('pouf', SX + 1.6, 0.36, -0.6)
    S('pouf', SX - 1.55, 0.32, -0.35, { easy: true })

    // —— 后墙中间：一条矮开放柜（两格 + 顶面） ——
    const KX = -0.1
    const KZ = -3.05
    kit.box(root, [2.0, 0.05, 0.42], [KX, 0.0, KZ], C.walnut, { r: 0.012 })
    ;[-0.98, 0, 0.98].forEach(function (dx) { kit.box(root, [0.04, 0.48, 0.42], [KX + dx, 0.05, KZ], C.walnut, { r: 0.012 }) })
    kit.box(root, [2.04, 0.05, 0.44], [KX, 0.5, KZ], C.oak, { r: 0.015 })
    kit.books(root, [KX - 0.9, 0.05, KZ], 5, [C.terra, C.forest, C.mustard, C.mist, C.sage], { h: 0.32, d: 0.26 })
    kit.box(root, [0.5, 0.28, 0.32], [KX + 0.5, 0.05, KZ], C.forestL, { r: 0.04 })
    S('shelf', KX - 0.6, 0.55, KZ, { easy: true })
    S('shelf', KX + 0.1, 0.55, KZ)
    S('shelf', KX + 0.7, 0.55, KZ)
    S('shelf', KX - 0.25, 0.05, KZ + 0.12, { deep: true })

    // —— 左前：圆地毯 + 矮圆桌 + 三只坐垫（阅读角） ——
    const RX = -2.6
    const RZ = 2.2
    kit.plane(root, [2.8, 2.2], [RX, 0.012, RZ], C.blush, { round: true })
    kit.plane(root, [2.2, 1.7], [RX, 0.024, RZ], C.paper, { round: true, outline: false })
    kit.cyl(root, [0.18, 0.2, 0.3], [RX, 0, RZ], C.walnut, { seg: 14 })
    kit.cyl(root, [0.5, 0.5, 0.05], [RX, 0.3, RZ], C.oak, { seg: 26 })
    S('table', RX - 0.2, 0.35, RZ - 0.12, { easy: true })
    S('table', RX + 0.22, 0.35, RZ + 0.1)
    ;[[-0.85, 0.35, C.mustardL], [0.8, -0.45, C.sage], [0.55, 0.8, C.mist]].forEach(function (c) {
      kit.cyl(root, [0.28, 0.28, 0.13], [RX + c[0], 0.024, RZ + c[1]], c[2], { seg: 20, r: 0.05 })
    })
    S('cushion', RX - 0.85, 0.154, RZ + 0.35)
    S('cushion', RX + 0.8, 0.154, RZ - 0.45)
    S('cushion', RX + 0.55, 0.154, RZ + 0.8)

    // —— 前面正中：陶红地毯 + 两把帆布躺椅（木架、朝前）+ 白色小圆几 ——
    kit.plane(root, [2.5, 1.7], [1.45, 0.012, 2.3], C.terra, { r: 0.08 })
    kit.plane(root, [2.1, 1.3], [1.45, 0.024, 2.3], C.paper, { r: 0.06, outline: false })
    function slingChair(x, z, rot, color) {
      const g = kit.group(root, [x, 0, z], rot)
      ;[-1, 1].forEach(function (s) {
        H.rod(g, [s * 0.27, 0, 0.26], [s * 0.27, 0.42, 0.22], 0.022, C.wood)
        H.rod(g, [s * 0.27, 0, -0.26], [s * 0.27, 0.74, -0.32], 0.022, C.wood)
        H.rod(g, [s * 0.27, 0.42, 0.22], [s * 0.27, 0.46, -0.3], 0.02, C.wood)
      })
      H.rod(g, [-0.27, 0.12, 0.25], [0.27, 0.12, 0.25], 0.016, C.wood)
      kit.box(g, [0.5, 0.05, 0.44], [0, 0.32, 0.0], color, { r: 0.02 })
      kit.box(g, [0.5, 0.36, 0.05], [0, 0.38, -0.27], color, { r: 0.02, rot: [-0.22, 0, 0] })
      S('armchair', x + Math.sin(rot) * 0.03, 0.37, z + Math.cos(rot) * 0.03, { stand: true })
    }
    slingChair(0.75, 2.25, 0.45, C.forest)
    slingChair(2.2, 2.3, -0.45, C.mustard)
    ;[0, 2.09, 4.19].forEach(function (a) { H.leg(root, 1.47 + Math.cos(a) * 0.12, 1.95 + Math.sin(a) * 0.12, 0.42) })
    kit.cyl(root, [0.24, 0.24, 0.04], [1.47, 0.42, 1.95], C.white, { seg: 20 })
    S('table', 1.47, 0.46, 1.95, { easy: true })

    // —— 右前门口：换鞋凳 + 地垫 ——
    const BX = 5.85
    const BZ = 2.4
    ;[[-0.15, -0.65], [0.15, -0.65], [-0.15, 0.65], [0.15, 0.65]].forEach(function (p) {
      kit.box(root, [0.04, 0.44, 0.04], [BX + p[0], 0, BZ + p[1]], C.metal, { r: 0.01 })
    })
    kit.box(root, [0.36, 0.04, 1.36], [BX, 0.14, BZ], C.oak, { r: 0.012 })
    kit.box(root, [0.38, 0.06, 1.4], [BX, 0.42, BZ], C.oak, { r: 0.015 })
    kit.box(root, [0.34, 0.06, 0.6], [BX, 0.48, BZ + 0.32], C.sage, { r: 0.03 })
    kit.box(root, [0.28, 0.18, 0.34], [BX, 0.18, BZ - 0.35], C.wood, { r: 0.04 })
    kit.box(root, [0.28, 0.18, 0.34], [BX, 0.18, BZ + 0.3], C.wood, { r: 0.04 })
    S('bench', BX, 0.48, BZ - 0.3, { stand: true })
    S('bench', BX, 0.54, BZ + 0.32, { stand: true, easy: true })
    kit.plane(root, [1.0, 0.65], [5.1, 0.012, 3.4], C.forest, { r: 0.05 })
    kit.plane(root, [0.8, 0.12], [5.1, 0.024, 3.4], C.mustard, { outline: false })

    // —— 右边：矮龟背竹 + 编织毯篮 ——
    H.monstera(root, [5.85, 0, -1.2], 0.75, C.white)
    kit.lathe(root, [[0.2, 0], [0.22, 0.04], [0.26, 0.36]], [5.8, 0, 0.3], C.wood, { seg: 16 })
    kit.torus(root, 0.26, 0.025, [5.8, 0.36, 0.3], C.walnut, { rot: [PI / 2, 0, 0] })
    kit.cyl(root, [0.22, 0.22, 0.24], [5.8, 0, 0.3], C.terra, { seg: 14, outline: false })
    S('basket', 5.8, 0.24, 0.3, { deep: true, r: 0.22 })

    // —— 地面空位 ——
    S('floor', -5.2, 0.02, 0.6, { easy: true })
    S('floor', -4.9, 0.02, 3.0)
    S('floor', -0.4, 0.02, 1.4, { easy: true })
    S('floor', 0.9, 0.02, 3.1)
    S('floor', 1.9, 0.02, 1.4)
    S('floor', 3.6, 0.02, 2.6)
    S('floor', 4.6, 0.02, 0.9)
    S('floor', 0.6, 0.02, -0.4)
    S('floor', 4.3, 0.04, -1.6, { deep: true })
    S('floor', -0.7, 0.02, -1.6)
    S('floor', 5.2, 0.02, -3.2, { deep: true })
    S('floor', -4.8, 0.02, -2.6)

    return spots
  },
}
