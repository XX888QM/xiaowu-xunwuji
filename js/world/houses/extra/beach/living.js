// 海景客厅：淡海绿墙 + 漂白木地板。左边海景百叶窗（窗里看得到海），窗下浮木矮书柜；后墙右边藤编沙发配条纹靠垫，
// 墙上横挂一块冲浪板；右后角藤筐大棕榈；左前藤编圆碗椅（papasan），中间浮木圆茶几压在海浪圈圆地毯上，右前绳编坐墩。
const { B, rod, surfboard, shutterWindow, potPalm } = require('./helpers')

module.exports = {
  id: 'living',
  name: '客厅',
  style: { wall: '#D2F2EE', floor: '#F6E8D0', floor2: B.drift, floorKind: 'wood', trim: B.white },

  build: function (root, kit) {
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }
    const PI = Math.PI

    // —— 海景百叶窗 + 窗下浮木矮书柜（左后） ——
    const WX = -1.27
    shutterWindow(root, [WX, 1.42, -1.6], 0.72, 0.86, B.sea)
    S('sill', WX - 0.2, 1.36, -1.48, { deep: true, r: 0.16 })
    S('sill', WX + 0.2, 1.36, -1.48, { deep: true, r: 0.16 })
    const BX0 = -1.92
    const BX1 = -0.62
    const BCX = (BX0 + BX1) / 2
    const BZ = -1.38
    kit.box(root, [BX1 - BX0, 0.98, 0.03], [BCX, 0, -1.565], B.driftDark, { r: 0.004 })
    kit.box(root, [0.05, 0.98, 0.38], [BX0 + 0.025, 0, BZ], B.drift, { r: 0.015 })
    kit.box(root, [0.05, 0.98, 0.38], [BX1 - 0.025, 0, BZ], B.drift, { r: 0.015 })
    kit.box(root, [0.05, 0.94, 0.36], [BCX, 0.02, BZ], B.drift, { r: 0.015 })
    ;[0.02, 0.5].forEach(function (y) { kit.box(root, [BX1 - BX0, 0.04, 0.38], [BCX, y, BZ], B.drift, { r: 0.012 }) })
    kit.box(root, [BX1 - BX0 + 0.06, 0.05, 0.42], [BCX, 0.98, BZ + 0.01], B.driftDark, { r: 0.018 })
    kit.books(root, [BX0 + 0.08, 0.06, BZ - 0.03], 4, [B.sea, B.coral, B.sun, B.navy, B.aqua], { h: 0.34, d: 0.24 })
    kit.box(root, [0.42, 0.26, 0.3], [BCX + 0.33, 0.54, BZ], B.rattan, { r: 0.04 })
    kit.box(root, [0.42, 0.02, 0.3], [BCX + 0.33, 0.75, BZ], B.rattanDark, { r: 0.006, cast: false })
    S('shelf', BX0 + 0.3, 1.03, BZ + 0.04, { easy: true })
    S('shelf', BX1 - 0.3, 1.03, BZ + 0.04)
    S('shelf', BCX + 0.32, 0.06, BZ + 0.08, { deep: true, r: 0.16 })
    S('shelf', BX0 + 0.3, 0.54, BZ + 0.08, { deep: true, r: 0.16 })

    // —— 藤编沙发（后墙右边） ——
    const SX = 0.48
    const SZ = -1.18
    const SW = 1.86
    kit.box(root, [SW, 0.3, 0.74], [SX, 0.1, SZ], B.rattan, { r: 0.05 })
    ;[0.17, 0.27].forEach(function (y) {
      kit.box(root, [SW - 0.1, 0.02, 0.01], [SX, y, SZ + 0.37], B.rattanDark, { r: 0, cast: false, outline: false })
    })
    kit.box(root, [SW, 0.62, 0.16], [SX, 0.3, -1.5], B.rattan, { r: 0.06 })
    kit.box(root, [0.16, 0.58, 0.78], [SX - SW / 2 + 0.08, 0.1, SZ + 0.01], B.rattanDark, { r: 0.07 })
    kit.box(root, [0.16, 0.58, 0.78], [SX + SW / 2 - 0.08, 0.1, SZ + 0.01], B.rattanDark, { r: 0.07 })
    ;[[-0.8, -0.3], [0.8, -0.3], [-0.8, 0.3], [0.8, 0.3]].forEach(function (p) {
      kit.cyl(root, [0.04, 0.035, 0.1], [SX + p[0], 0, SZ + p[1]], B.rattanDark, { seg: 8 })
    })
    ;[-0.52, 0, 0.52].forEach(function (dx) {
      kit.box(root, [0.5, 0.14, 0.6], [SX + dx, 0.4, SZ + 0.05], B.white, { r: 0.05 })
      // 靠垫：白底两道海军蓝条纹
      kit.box(root, [0.48, 0.42, 0.13], [SX + dx, 0.5, -1.38], B.white, { r: 0.06, rot: [-0.18, 0, 0] })
      ;[-0.08, 0.08].forEach(function (dy) {
        kit.box(root, [0.44, 0.045, 0.01], [SX + dx, 0.71 + dy, -1.302 + dy * 0.18], B.navy, { r: 0, rot: [-0.18, 0, 0], center: true, cast: false, outline: false })
      })
    })
    kit.box(root, [0.34, 0.32, 0.11], [SX - 0.62, 0.56, -1.22], B.coral, { r: 0.06, rot: [-0.2, 0.2, 0.08] })
    kit.box(root, [0.32, 0.3, 0.11], [SX + 0.66, 0.56, -1.22], B.sun, { r: 0.06, rot: [-0.2, -0.2, -0.08] })
    S('sofa', SX - 0.32, 0.54, SZ + 0.15, { easy: true })
    S('sofa', SX + 0.12, 0.54, SZ + 0.15)
    S('sofa', SX + 0.52, 0.54, SZ + 0.2, { easy: true })

    // 沙发上方横挂冲浪板 + 两个小木钉
    surfboard(root, [SX, 1.7, -1.55], 1.7, 0.44, B.aqua, B.white, { band: B.coral })

    // —— 右后角藤筐大棕榈 ——
    potPalm(root, [1.56, 0, -1.25], 1.35, { turn: 0.3 })

    // —— 海浪圈圆地毯 + 浮木圆茶几 ——
    const TX = 0.45
    const TZ = 0.12
    kit.plane(root, [2.5, 1.7], [TX - 0.15, 0.012, TZ + 0.05], B.sea, { round: true })
    kit.plane(root, [2.18, 1.44], [TX - 0.15, 0.024, TZ + 0.05], B.white, { round: true, outline: false })
    kit.plane(root, [1.8, 1.14], [TX - 0.15, 0.036, TZ + 0.05], B.sand, { round: true, outline: false })
    ;[0.4, 2.0, 3.6, 5.2].forEach(function (a) {
      rod(root, [TX + Math.cos(a) * 0.32, 0.03, TZ + Math.sin(a) * 0.26], [TX + Math.cos(a) * 0.2, 0.36, TZ + Math.sin(a) * 0.16], 0.03, B.driftDark, { seg: 8 })
    })
    kit.torus(root, 0.24, 0.02, [TX, 0.18, TZ], B.rope, { rot: [PI / 2, 0, 0], scale: [1, 0.8, 1], cast: false })
    kit.cyl(root, [0.5, 0.5, 0.07], [TX, 0.36, TZ], B.drift, { seg: 26, scale: [1, 1, 0.8] })
    kit.cyl(root, [0.46, 0.46, 0.012], [TX, 0.43, TZ], '#F2E2C4', { seg: 26, scale: [1, 1, 0.8], cast: false, outline: false })
    S('coffee', TX - 0.25, 0.44, TZ - 0.05, { easy: true })
    S('coffee', TX + 0.17, 0.44, TZ - 0.12)
    S('coffee', TX + 0.08, 0.44, TZ + 0.24)

    // —— 左前：藤编圆碗椅（papasan） ——
    const PX = -1.2
    const PZ = 0.62
    kit.cyl(root, [0.3, 0.36, 0.16], [PX, 0, PZ], B.rattanDark, { seg: 18, r: 0.03 })
    kit.lathe(root, [[0.06, 0], [0.34, 0.04], [0.52, 0.14], [0.6, 0.3], [0.62, 0.34]], [PX, 0.14, PZ], B.rattan, { seg: 26 })
    ;[0.26, 0.38].forEach(function (y, i) {
      kit.torus(root, 0.53 + i * 0.05, 0.014, [PX, y, PZ], B.rattanDark, { rot: [PI / 2, 0, 0], cast: false, outline: false })
    })
    kit.torus(root, 0.61, 0.035, [PX, 0.48, PZ], B.rattanDark, { rot: [PI / 2, 0, 0] })
    // 鼓鼓的大坐垫高出碗沿，一眼看出是椅子
    kit.cyl(root, [0.5, 0.56, 0.22], [PX, 0.36, PZ], B.coralLight, { seg: 24, r: 0.09 })
    kit.box(root, [0.42, 0.38, 0.14], [PX - 0.2, 0.52, PZ - 0.32], B.sea, { r: 0.07, rot: [-0.35, 0.5, 0] })
    S('armchair', PX + 0.2, 0.58, PZ + 0.06, { easy: true, stand: true })
    S('armchair', PX - 0.16, 0.58, PZ + 0.2, { stand: true })

    // —— 右前：绳编坐墩、藤编毯子筐 ——
    const OX = 1.52
    const OZ = 0.6
    kit.cyl(root, [0.28, 0.3, 0.36], [OX, 0, OZ], B.rope, { seg: 20, r: 0.04 })
    ;[0.08, 0.16, 0.24].forEach(function (y) {
      kit.torus(root, 0.297, 0.012, [OX, y, OZ], B.rattan, { rot: [PI / 2, 0, 0], cast: false, outline: false })
    })
    S('pouf', OX, 0.36, OZ)
    kit.cyl(root, [0.2, 0.24, 0.36], [1.62, 0, 1.25], B.rattan, { seg: 16 })
    kit.torus(root, 0.24, 0.022, [1.62, 0.36, 1.25], B.rattanDark, { rot: [PI / 2, 0, 0], cast: false })
    kit.box(root, [0.3, 0.12, 0.24], [1.62, 0.3, 1.25], B.navy, { r: 0.05, rot: 0.4 })
    kit.box(root, [0.31, 0.03, 0.25], [1.62, 0.36, 1.25], B.white, { r: 0.01, rot: 0.4, cast: false })

    // —— 地面空位 ——
    S('floor', -1.5, 0.02, -0.5, { easy: true })
    S('floor', -0.45, 0.02, -0.6)
    S('floor', -0.35, 0.04, 0.55)
    S('floor', 0.55, 0.04, 0.72)
    S('floor', -0.4, 0.02, 1.25)
    S('floor', 0.6, 0.02, 1.3)
    S('floor', -1.55, 0.02, 1.25, { easy: true })
    S('floor', 1.25, 0.02, -0.45, { deep: true })
    S('floor', 1.0, 0.02, 1.2)

    return spots
  },
}
