// 城市公寓·卧室（左墙靠后）：暖粉墙 + 燕麦色地毯。后墙一张矮平台床（墨绿拱形软包床头、奶白被子、芥末黄盖毯），
// 两边芥末黄圆床头柜 + 壁灯，床头上方几何画；左后角琴叶榕 + 两层小浮板；右后橡木门大衣柜；
// 右边鼠尾草绿矮斗柜，右前奶白圆椅，前面一只赭橙小墩；床尾陶红长凳压在鼠尾草绿条纹地毯上。
// 本房间转了 90°：镜头在局部 (-x,+z) 方向（左前方）。右边一溜正挡在厨房前沿前面，只放矮东西（≤0.7 米），
// 高的（衣柜、琴叶榕）都贴后墙。
const H = require('./helpers')
const C = H.C

module.exports = {
  id: 'bedroom',
  name: '卧室',
  style: { wall: C.wallBlush, floor: '#ECDDCB', floorKind: 'plain', trim: C.white },

  build: function (root, kit) {
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }
    const PI = Math.PI

    // —— 地毯（床尾到前面一大块，鼠尾草绿 + 奶白条纹） ——
    kit.plane(root, [2.6, 1.7], [-0.3, 0.012, 0.55], C.sage)
    ;[-0.25, 0.25].forEach(function (dz) {
      kit.plane(root, [2.6, 0.16], [-0.3, 0.024, 0.55 + dz], C.paper, { outline: false })
    })

    // —— 矮平台床 ——
    const BX = -0.2
    const BW = 1.6
    kit.box(root, [BW + 0.1, 0.2, 2.0], [BX, 0.02, -0.6], C.oak, { r: 0.04 })
    kit.box(root, [BW + 0.14, 0.04, 2.04], [BX, 0.0, -0.6], C.walnut, { r: 0.01, cast: false })
    kit.box(root, [BW, 0.2, 1.9], [BX, 0.22, -0.62], C.white, { r: 0.07 })
    kit.box(root, [BW + 0.08, 0.1, 1.4], [BX, 0.36, -0.33], C.paper, { r: 0.05 })
    kit.box(root, [BW + 0.1, 0.12, 0.5], [BX, 0.36, 0.1], C.mustard, { r: 0.05 })
    kit.box(root, [BW + 0.09, 0.08, 0.24], [BX, 0.42, -0.98], C.white, { r: 0.04 })
    kit.box(root, [0.6, 0.18, 0.34], [BX - 0.38, 0.42, -1.32], C.white, { r: 0.08, rot: [-0.25, 0.05, 0] })
    kit.box(root, [0.6, 0.18, 0.34], [BX + 0.38, 0.42, -1.32], C.white, { r: 0.08, rot: [-0.25, -0.05, 0] })
    kit.box(root, [0.38, 0.3, 0.12], [BX - 0.2, 0.5, -1.12], C.terra, { r: 0.06, rot: [-0.3, 0.1, 0] })
    kit.box(root, [0.34, 0.28, 0.12], [BX + 0.22, 0.5, -1.12], C.sage, { r: 0.06, rot: [-0.3, -0.1, 0] })
    // 拱形软包床头（墨绿，竖条压线）
    kit.box(root, [BW + 0.2, 0.6, 0.1], [BX, 0.2, -1.55], C.forest, { r: 0.04 })
    kit.cyl(root, [(BW + 0.2) / 2, (BW + 0.2) / 2, 0.1], [BX, 0.8, -1.55], C.forest, { rot: [PI / 2, 0, 0], center: true, scale: [1, 1, 0.5], seg: 32 })
    ;[-0.6, -0.3, 0, 0.3, 0.6].forEach(function (dx) {
      const top = 0.8 + 0.45 * Math.sqrt(Math.max(0, 1 - (dx / 0.9) * (dx / 0.9))) - 0.08
      kit.box(root, [0.02, top - 0.26, 0.02], [BX + dx, 0.26, -1.495], C.forestL, { r: 0.006, cast: false, outline: false })
    })
    S('bed', BX - 0.42, 0.46, -0.55, { easy: true })
    S('bed', BX + 0.36, 0.46, -0.42)
    S('bed', BX - 0.35, 0.48, 0.12, { easy: true })
    S('bed', BX + 0.4, 0.48, 0.1)

    // —— 芥末黄圆床头柜 ×2 + 壁灯 ——
    ;[BX - BW / 2 - 0.32, BX + BW / 2 + 0.32].forEach(function (x, i) {
      ;[0, 2.09, 4.19].forEach(function (a) { H.leg(root, x + Math.cos(a) * 0.12, -1.32 + Math.sin(a) * 0.12, 0.42) })
      kit.cyl(root, [0.2, 0.2, 0.1], [x, 0.42, -1.32], C.mustard, { seg: 20, r: 0.02 })
      kit.cyl(root, [0.05, 0.05, 0.02], [x, 1.12, -1.585], C.metal, { rot: [PI / 2, 0, 0], center: true, seg: 10 })
      H.rod(root, [x, 1.12, -1.58], [x, 1.12, -1.46], 0.012, C.metal)
      kit.sphere(root, 0.08, [x, 1.1, -1.42], C.bulb, { emissive: C.glow, emissiveIntensity: 0.6, seg: 12 })
      S('nightstand', x + (i ? -0.04 : 0.04), 0.52, -1.28, { stand: true })
    })
    H.geoArt(root, [BX, 1.48, -1.6], 0.9, 0.6, 0)

    // —— 左后角：琴叶榕 + 两层小浮板 ——
    H.figTree(root, [-1.76, 0, -1.36], 1.55, C.terra)
    ;[1.42, 1.86].forEach(function (y) {
      kit.box(root, [0.5, 0.04, 0.22], [-1.28, y, -1.49], C.oak, { r: 0.012 })
      kit.box(root, [0.03, 0.1, 0.16], [-1.08, y - 0.1, -1.52], C.metal, { r: 0.008 })
    })
    kit.books(root, [-1.5, 1.46, -1.49], 3, [C.forest, C.mustard, C.terra], { h: 0.24, d: 0.18 })
    S('shelf', -1.2, 1.46, -1.48, { r: 0.16 })
    S('shelf', -1.3, 1.9, -1.48, { deep: true, r: 0.16 })

    // —— 右后：橡木门大衣柜 ——
    const WX = 1.6
    const WZ = -1.31
    kit.box(root, [0.7, 2.0, 0.56], [WX, 0.04, WZ], C.white, { r: 0.04 })
    kit.box(root, [0.74, 0.06, 0.6], [WX, 0.0, WZ], C.walnut, { r: 0.015 })
    ;[-1, 1].forEach(function (s) {
      kit.box(root, [0.31, 1.86, 0.03], [WX + s * 0.165, 0.1, WZ + 0.28], C.oak, { r: 0.02 })
      for (let i = 0; i < 3; i++) {
        kit.box(root, [0.015, 1.7, 0.012], [WX + s * 0.165 - 0.08 + i * 0.08, 0.18, WZ + 0.3], C.wood, { r: 0, cast: false, outline: false })
      }
      kit.box(root, [0.025, 0.24, 0.03], [WX + s * 0.035, 0.95, WZ + 0.31], C.mustard, { r: 0.01 })
    })
    S('wardrobe', WX, 2.04, WZ, { deep: true, r: 0.22 })

    // —— 右边鼠尾草绿矮斗柜（不做镜子：高了会挡厨房前沿） ——
    const DX = 1.72
    const DZ = 0.45
    ;[[-0.15, -0.45], [0.15, -0.45], [-0.15, 0.45], [0.15, 0.45]].forEach(function (p) { H.leg(root, DX + p[0], DZ + p[1], 0.12) })
    kit.box(root, [0.42, 0.54, 1.0], [DX, 0.12, DZ], C.sage, { r: 0.03 })
    ;[0.16, 0.38].forEach(function (y) {
      kit.box(root, [0.025, 0.18, 0.92], [DX - 0.215, y, DZ], C.sage, { r: 0.015 })
      kit.sphere(root, 0.025, [DX - 0.235, y + 0.09, DZ - 0.2], C.mustard, { seg: 8 })
      kit.sphere(root, 0.025, [DX - 0.235, y + 0.09, DZ + 0.2], C.mustard, { seg: 8 })
    })
    kit.box(root, [0.46, 0.04, 1.04], [DX, 0.66, DZ], C.oak, { r: 0.015 })
    kit.cyl(root, [0.07, 0.06, 0.1], [DX, 0.7, DZ + 0.36], C.white, { seg: 12 })
    kit.sphere(root, 0.09, [DX, 0.86, DZ + 0.36], C.leafL, { seg: 10 })
    S('dresser', DX, 0.7, DZ - 0.3)
    S('dresser', DX, 0.7, DZ + 0.06, { easy: true })

    // —— 右前：奶白圆椅；前面赭橙小墩 ——
    const ac = kit.group(root, [0.85, 0, 1.12], -0.8)
    ;[[-0.22, -0.2], [0.22, -0.2], [-0.22, 0.2], [0.22, 0.2]].forEach(function (p) { H.leg(ac, p[0], p[1], 0.12, { color: C.walnut }) })
    kit.cyl(ac, [0.34, 0.34, 0.22], [0, 0.12, 0], C.paper, { seg: 24 })
    kit.box(ac, [0.66, 0.42, 0.2], [0, 0.26, -0.22], C.paper, { r: 0.1 })
    kit.cyl(ac, [0.28, 0.28, 0.08], [0, 0.34, 0.04], C.white, { seg: 22 })
    S('armchair', 0.85 + 0.02, 0.42, 1.12 + 0.03, { stand: true })
    kit.cyl(root, [0.22, 0.24, 0.32], [0.05, 0, 1.3], C.ochre, { seg: 18, r: 0.03 })
    S('pouf', 0.05, 0.32, 1.3)

    // —— 床尾陶红长凳 ——
    ;[[-0.5, -0.14], [0.5, -0.14], [-0.5, 0.14], [0.5, 0.14]].forEach(function (p) { H.leg(root, BX + p[0], 0.72 + p[1], 0.3) })
    kit.box(root, [1.2, 0.14, 0.38], [BX, 0.3, 0.72], C.terra, { r: 0.06 })
    S('bench', BX - 0.3, 0.44, 0.72, { stand: true })
    S('bench', BX + 0.3, 0.44, 0.72, { stand: true })

    // —— 地面空位 ——
    S('floor', -1.55, 0.02, -0.55, { deep: true })
    S('floor', -1.55, 0.03, 0.45, { easy: true })
    S('floor', -1.0, 0.03, 1.15)
    S('floor', -0.6, 0.03, 1.32, { easy: true })
    S('floor', 1.05, 0.02, 0.25)
    S('floor', -1.65, 0.02, 1.32)
    S('floor', 1.12, 0.02, -0.7, { deep: true })
    S('floor', 1.62, 0.02, 1.32)

    return spots
  },
}
