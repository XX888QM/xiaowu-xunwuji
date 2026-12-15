// 城市公寓·书房：浅灰墙 + 下半截粉陶色墙裙，错缝宽木板地。后墙左边长书桌（橡木桌面、黑色 A 字细腿）+ 黑框窗
// + 芥末黄洞洞板，芥末黄壳椅；右后白色格子柜（彩色格背），格子柜上方几何画；后墙中间一盆虎皮兰；
// 左前圆地毯上雾蓝懒人沙发 + 小圆边几；右前墨绿小推车。
const H = require('./helpers')
const C = H.C

module.exports = {
  id: 'study',
  name: '书房',
  style: { wall: C.wallGray, wainscot: C.blush, wainscotH: 1.0, floor: C.wood, floorKind: 'plain', trim: C.white },

  build: function (root, kit) {
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }
    const PI = Math.PI

    H.brickFloor(root, -2, 2, -1.6, 1.6, 1.2, 0.2, '#F3DDB8', C.oak, 9)

    // —— 长书桌（A 字细腿）+ 小抽屉柜 ——
    const DX = -1.0
    const DZ = -1.29
    const DW = 1.7
    ;[DX - DW / 2 + 0.08, DX + DW / 2 - 0.08].forEach(function (x) {
      H.rod(root, [x, 0, DZ - 0.24], [x, 0.7, DZ], 0.018, C.metal)
      H.rod(root, [x, 0, DZ + 0.24], [x, 0.7, DZ], 0.018, C.metal)
      H.rod(root, [x, 0.25, DZ - 0.16], [x, 0.25, DZ + 0.16], 0.014, C.metal)
    })
    kit.box(root, [DW, 0.045, 0.62], [DX, 0.7, DZ], C.oak, { r: 0.015 })
    kit.box(root, [0.38, 0.52, 0.48], [DX + 0.58, 0.06, DZ - 0.02], C.white, { r: 0.03 })
    ;[0.1, 0.27, 0.44].forEach(function (y) {
      kit.box(root, [0.32, 0.14, 0.025], [DX + 0.58, y, DZ + 0.225], C.terra, { r: 0.015 })
      kit.box(root, [0.1, 0.02, 0.025], [DX + 0.58, y + 0.1, DZ + 0.245], C.white, { r: 0.008 })
    })
    ;[[-0.14, 0.14], [0.14, 0.14], [-0.14, -0.18], [0.14, -0.18]].forEach(function (p) {
      kit.sphere(root, 0.03, [DX + 0.58 + p[0], 0.03, DZ + p[1]], C.metal, { seg: 8 })
    })
    // 桌上：一摞书 + 小盆栽
    kit.books(root, [DX + 0.58, 0.745, DZ - 0.1], 3, [C.forest, C.mustard, C.mist], { h: 0.2, d: 0.2 })
    kit.cyl(root, [0.06, 0.05, 0.09], [DX - 0.78, 0.745, DZ - 0.18], C.white, { seg: 12 })
    kit.sphere(root, 0.07, [DX - 0.78, 0.88, DZ - 0.18], C.leafL, { seg: 10 })
    S('desk', DX - 0.52, 0.745, DZ + 0.08)
    S('desk', DX - 0.1, 0.745, DZ + 0.1, { easy: true })
    S('desk', DX + 0.32, 0.745, DZ + 0.12)

    // 芥末黄壳椅（面朝书桌）
    const ch = kit.group(root, [DX - 0.1, 0, -0.55], PI)
    ;[[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) {
      H.leg(ch, p[0] * 0.17, p[1] * 0.17, 0.4, { splay: [p[0] * 0.04, p[1] * 0.04], color: C.walnut, r: 0.02 })
    })
    kit.box(ch, [0.48, 0.07, 0.46], [0, 0.4, 0.02], C.mustard, { r: 0.03 })
    kit.box(ch, [0.48, 0.36, 0.07], [0, 0.42, -0.22], C.mustard, { r: 0.03, rot: [-0.12, 0, 0] })
    S('chair', DX - 0.1, 0.47, -0.53, { deep: true, stand: true })

    // —— 黑框窗（书桌左上）+ 窄窗台 ——
    H.cityWindow(root, -1.35, 1.12, 0.8, 0.95, { cols: 2 })
    kit.box(root, [0.92, 0.04, 0.16], [-1.35, 1.04, -1.52], C.oak, { r: 0.012 })
    S('sill', -1.55, 1.08, -1.52, { deep: true, r: 0.16 })
    S('sill', -1.15, 1.08, -1.52, { r: 0.16 })

    // —— 芥末黄洞洞板 + 小搁板 ——
    const PX = -0.48
    kit.box(root, [0.72, 0.82, 0.03], [PX, 1.08, -1.585], C.mustard, { r: 0.012 })
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 7; j++) {
        if (j === 3) continue
        kit.cyl(root, [0.012, 0.012, 0.005], [PX - 0.3 + i * 0.12, 1.14 + j * 0.11, -1.568], C.walnut, { rot: [PI / 2, 0, 0], center: true, seg: 6, outline: false, cast: false })
      }
    }
    kit.box(root, [0.6, 0.03, 0.16], [PX, 1.42, -1.5], C.oak, { r: 0.01 })
    kit.torus(root, 0.07, 0.014, [PX + 0.2, 1.7, -1.55], C.forest)
    kit.box(root, [0.12, 0.16, 0.02], [PX - 0.2, 1.62, -1.55], C.terra, { r: 0.01 })
    S('shelf', PX, 1.45, -1.5, { deep: true, r: 0.16 })

    // —— 白色格子柜（右后）：2 列 3 层，彩色格背 ——
    const KX0 = 0.85
    const KX1 = 1.95
    const KCX = (KX0 + KX1) / 2
    const KZ = -1.4
    kit.box(root, [KX1 - KX0, 0.06, 0.4], [KCX, 0, KZ], C.white, { r: 0.012 })
    ;[KX0 + 0.02, KCX, KX1 - 0.02].forEach(function (x) {
      kit.box(root, [0.04, 1.52, 0.4], [x, 0, KZ], C.white, { r: 0.012 })
    })
    ;[0.52, 1.0, 1.48].forEach(function (y) {
      kit.box(root, [KX1 - KX0, 0.04, 0.4], [KCX, y, KZ], C.white, { r: 0.012 })
    })
    const backs = [C.mist, C.sage, C.mustardL, C.blush, C.forestL, C.mist]
    ;[0.06, 0.56, 1.04].forEach(function (y, j) {
      ;[KX0 + 0.29, KX1 - 0.29].forEach(function (x, i) {
        kit.box(root, [0.5, 0.44, 0.02], [x, y, -1.585], backs[j * 2 + i], { r: 0.004, cast: false })
      })
    })
    kit.books(root, [KX0 + 0.08, 0.06, KZ], 5, [C.terra, C.mustard, C.forest, C.mist, C.ochre], { h: 0.34, d: 0.26 })
    kit.box(root, [0.42, 0.3, 0.32], [KX1 - 0.29, 0.56, KZ + 0.02], C.forestL, { r: 0.04 })
    kit.box(root, [0.12, 0.04, 0.02], [KX1 - 0.29, 0.78, KZ + 0.185], C.forest, { r: 0.015 })
    S('cubby', KX0 + 0.29, 0.56, KZ + 0.06)
    S('cubby', KX1 - 0.29, 0.06, KZ + 0.06, { deep: true })
    S('cubby', KX0 + 0.29, 1.04, KZ + 0.06)
    S('cubby', KX1 - 0.29, 1.04, KZ + 0.06, { easy: true })
    kit.cyl(root, [0.08, 0.07, 0.12], [KX1 - 0.15, 1.52, KZ], C.terra, { seg: 12 })
    kit.sphere(root, 0.1, [KX1 - 0.15, 1.7, KZ], C.leaf, { seg: 10 })
    S('shelf', KX0 + 0.22, 1.52, KZ + 0.02)
    S('shelf', KX0 + 0.62, 1.52, KZ + 0.02, { deep: true })
    H.geoArt(root, [KCX, 1.82, -1.6], 0.62, 0.56, 2)

    // —— 后墙中间：虎皮兰 + 一幅小画 ——
    H.snakePlant(root, [0.38, 0, -1.36], 1.25, C.white)
    H.geoArt(root, [0.38, 1.72, -1.6], 0.42, 0.52, 1)
    S('plant', 0.62, 0.02, -0.98)

    // —— 左前：圆地毯 + 雾蓝懒人沙发 + 小圆边几 ——
    kit.plane(root, [1.9, 1.5], [-0.85, 0.012, 0.75], C.mustardL, { round: true })
    kit.plane(root, [1.4, 1.05], [-0.85, 0.024, 0.75], C.paper, { round: true, outline: false })
    kit.sphere(root, 1, [-1.35, 0.26, 0.8], C.mist, { scale: [0.46, 0.28, 0.42], seg: 18 })
    kit.sphere(root, 1, [-1.52, 0.48, 0.66], C.mist, { scale: [0.36, 0.26, 0.24], seg: 16 })
    S('pouf', -1.3, 0.53, 0.86, { easy: true, stand: true })
    ;[0, 2.09, 4.19].forEach(function (a) {
      H.leg(root, -0.55 + Math.cos(a) * 0.12, 1.12 + Math.sin(a) * 0.12, 0.44)
    })
    kit.cyl(root, [0.2, 0.2, 0.04], [-0.55, 0.44, 1.12], C.white, { seg: 20 })
    S('table', -0.55, 0.48, 1.12)

    // —— 右前：墨绿小推车（上下两层） ——
    const TX = 1.55
    const TZ = 0.55
    ;[[-0.2, -0.3], [0.2, -0.3], [-0.2, 0.3], [0.2, 0.3]].forEach(function (p) {
      kit.box(root, [0.03, 0.74, 0.03], [TX + p[0], 0.06, TZ + p[1]], C.forest, { r: 0.008 })
      kit.sphere(root, 0.035, [TX + p[0], 0.035, TZ + p[1]], C.metal, { seg: 8 })
    })
    ;[0.12, 0.74].forEach(function (y) {
      kit.box(root, [0.46, 0.04, 0.66], [TX, y, TZ], C.forest, { r: 0.015 })
      kit.box(root, [0.46, 0.06, 0.03], [TX, y + 0.03, TZ - 0.32], C.forest, { r: 0.01 })
      kit.box(root, [0.03, 0.06, 0.66], [TX + 0.22, y + 0.03, TZ], C.forest, { r: 0.01 })
    })
    S('cart', TX - 0.02, 0.78, TZ + 0.02, { easy: true })

    // —— 地面空位 ——
    S('floor', 0.25, 0.02, -0.55)
    S('floor', 0.55, 0.02, 0.35)
    S('floor', -0.6, 0.04, 0.45, { easy: true })
    S('floor', 0.35, 0.02, 1.3, { easy: true })
    S('floor', -1.35, 0.02, 1.38)
    S('floor', 1.05, 0.02, 1.32)
    S('floor', 1.05, 0.02, -0.7)
    S('floor', -0.4, 0.02, -0.4)

    return spots
  },
}
