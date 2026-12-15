// 城市公寓·客厅：雾蓝墙 + 编篮纹拼花木地板。后墙一整面黑细框落地窗（玻璃上映着楼影），窗下一条矮窗台凳；
// 芥末黄沙发顺着左边摆（背对厨房，当半个隔断），中间水磨石圆茶几 + 色块地毯，右后胡桃木矮柜 + 圆镜，
// 左后角大龟背竹，左前角弧形落地灯伸到茶几上方，右边墨绿圆扶手椅、赭橙针织墩、编织毯篮。
const H = require('./helpers')
const C = H.C

module.exports = {
  id: 'living',
  name: '客厅',
  style: { wall: C.wallMist, floor: C.walnut, floorKind: 'plain', trim: C.white },

  build: function (root, kit) {
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }
    const PI = Math.PI

    H.parquet(root, -2, 2, -1.6, 1.6, 0.4, C.oak, C.wood)

    // —— 落地窗 + 窗台凳 + 纱帘 ——
    const WX = -0.2
    H.cityWindow(root, WX, 0.12, 1.9, 2.36, { cols: 3, transom: 1.9, view: true })
    kit.box(root, [1.96, 0.34, 0.28], [WX, 0, -1.45], C.paper, { r: 0.03 })
    kit.box(root, [2.0, 0.06, 0.32], [WX, 0.34, -1.44], C.oak, { r: 0.02 })
    kit.box(root, [0.5, 0.08, 0.26], [WX + 0.7, 0.4, -1.45], C.sage, { r: 0.04 })
    kit.box(root, [0.3, 0.26, 0.1], [WX + 0.82, 0.46, -1.52], C.terra, { r: 0.05, rot: [-0.2, 0, 0.1] })
    H.rod(root, [-1.62, 2.62, -1.5], [1.0, 2.62, -1.5], 0.016, C.metal)
    kit.box(root, [0.3, 2.5, 0.08], [-1.32, 0.08, -1.5], C.paper, { r: 0.04 })
    kit.box(root, [0.2, 2.5, 0.08], [0.9, 0.08, -1.5], C.paper, { r: 0.04 })
    S('sill', WX - 0.62, 0.4, -1.44)
    S('sill', WX - 0.12, 0.4, -1.44, { easy: true })
    S('sill', WX + 0.38, 0.4, -1.44)

    // —— 左后角大龟背竹 ——
    H.monstera(root, [-1.48, 0, -1.3], 1.5, C.terra)

    // —— 芥末黄沙发（顺着左边摆，面朝 +x） ——
    const sofa = kit.group(root, [-1.55, 0, -0.15], PI / 2) // 组内 x = 沙发长度方向（世界 -z），+z = 朝前（世界 +x）
    ;[[-0.88, -0.32], [0.88, -0.32], [-0.88, 0.32], [0.88, 0.32]].forEach(function (p) {
      H.leg(sofa, p[0], p[1], 0.12, { splay: [0, p[1] * 0.1] })
    })
    kit.box(sofa, [2.0, 0.3, 0.84], [0, 0.12, 0], C.mustard, { r: 0.1 })
    kit.box(sofa, [2.0, 0.4, 0.24], [0, 0.36, -0.3], C.mustard, { r: 0.11 })
    kit.box(sofa, [0.24, 0.48, 0.84], [-0.9, 0.12, 0], C.mustard, { r: 0.12 })
    kit.box(sofa, [0.24, 0.48, 0.84], [0.9, 0.12, 0], C.mustard, { r: 0.12 })
    ;[-0.53, 0, 0.53].forEach(function (x) {
      kit.box(sofa, [0.5, 0.14, 0.6], [x, 0.42, 0.08], C.mustardL, { r: 0.06 })
    })
    kit.box(sofa, [0.36, 0.32, 0.12], [-0.58, 0.58, -0.16], C.forest, { r: 0.06, rot: [-0.25, 0.1, 0.08] })
    kit.box(sofa, [0.34, 0.3, 0.12], [0.58, 0.58, -0.16], C.terra, { r: 0.06, rot: [-0.25, -0.1, -0.08] })
    ;[-0.53, 0, 0.53].forEach(function (x, i) {
      S('sofa', -1.55 + 0.14, 0.56, -0.15 - x, { easy: i === 1 })
    })

    // —— 色块地毯 + 水磨石圆茶几 + 芥末小边几 ——
    kit.plane(root, [2.3, 1.7], [-0.25, 0.012, 0.2], C.paper)
    kit.plane(root, [1.0, 1.7], [0.45, 0.024, 0.2], C.sage, { outline: false })
    kit.plane(root, [0.8, 0.8], [-0.95, 0.024, 0.65], C.terra, { round: true, outline: false })
    const TX = -0.4
    const TZ = 0.05
    ;[0, 2.09, 4.19].forEach(function (a) {
      H.leg(root, TX + Math.cos(a) * 0.26, TZ + Math.sin(a) * 0.26, 0.36, { splay: [Math.cos(a) * 0.06, Math.sin(a) * 0.06] })
    })
    kit.cyl(root, [0.46, 0.46, 0.06], [TX, 0.36, TZ], C.white, { seg: 28 })
    const chips = [[0.2, 0.12, C.terra], [-0.25, 0.2, C.mustard], [0.05, -0.3, C.forestL], [-0.3, -0.12, C.slate], [0.32, -0.18, C.mustard], [0.0, 0.33, C.forestL], [-0.12, -0.05, C.terra]]
    chips.forEach(function (c, i) {
      kit.cyl(root, [1, 1, 0.004], [TX + c[0], 0.42, TZ + c[1]], c[2], { scale: [0.03 + (i % 3) * 0.01, 1, 0.025], rot: i, seg: 6, outline: false, cast: false })
    })
    kit.box(root, [0.24, 0.05, 0.18], [TX + 0.22, 0.42, TZ - 0.18], C.forestL, { r: 0.012, rot: 0.4 })
    S('coffee', TX - 0.2, 0.42, TZ + 0.05, { easy: true })
    S('coffee', TX + 0.16, 0.42, TZ + 0.24)
    const NX = 0.32
    const NZ = 0.52
    ;[0, 2.09, 4.19].forEach(function (a) {
      H.leg(root, NX + Math.cos(a) * 0.15, NZ + Math.sin(a) * 0.15, 0.28)
    })
    kit.cyl(root, [0.25, 0.25, 0.04], [NX, 0.28, NZ], C.mustard, { seg: 22 })
    S('table', NX, 0.32, NZ)

    // —— 右后：胡桃木矮柜 + 圆镜 ——
    const CX = 1.5
    const CZ = -1.38
    ;[[-0.38, -0.14], [0.38, -0.14], [-0.38, 0.14], [0.38, 0.14]].forEach(function (p) { H.leg(root, CX + p[0], CZ + p[1], 0.14) })
    kit.box(root, [0.9, 0.48, 0.42], [CX, 0.14, CZ], C.walnut, { r: 0.03 })
    kit.box(root, [0.42, 0.42, 0.025], [CX - 0.215, 0.17, CZ + 0.21], C.wood, { r: 0.02 })
    kit.box(root, [0.42, 0.42, 0.025], [CX + 0.215, 0.17, CZ + 0.21], C.terra, { r: 0.02 })
    kit.sphere(root, 0.025, [CX - 0.05, 0.38, CZ + 0.235], C.mustard, { seg: 8 })
    kit.sphere(root, 0.025, [CX + 0.05, 0.38, CZ + 0.235], C.mustard, { seg: 8 })
    kit.box(root, [0.94, 0.04, 0.44], [CX, 0.62, CZ], C.wood, { r: 0.015 })
    kit.cyl(root, [0.07, 0.06, 0.12], [CX + 0.34, 0.66, CZ - 0.04], C.white, { seg: 12 })
    kit.sphere(root, 0.09, [CX + 0.34, 0.84, CZ - 0.04], C.leafL, { seg: 10 })
    S('cabinet', CX - 0.28, 0.66, CZ + 0.02, { deep: true })
    S('cabinet', CX + 0.08, 0.66, CZ + 0.02, { easy: true })
    H.roundMirror(root, [CX, 1.5, -1.6], 0.3, C.mustard)

    // —— 左前角弧形落地灯（灯罩伸到茶几上方） ——
    const lp = [[-1.75, 0.05, 1.28], [-1.74, 1.45, 1.22], [-1.55, 1.98, 1.02], [-1.2, 2.14, 0.78], [-0.9, 2.02, 0.56]]
    kit.cyl(root, [0.16, 0.17, 0.05], [-1.75, 0, 1.28], C.white, { seg: 16 })
    for (let i = 0; i < lp.length - 1; i++) H.rod(root, lp[i], lp[i + 1], 0.02, C.metal)
    kit.sphere(root, 0.2, [-0.9, 1.92, 0.56], C.white, { scale: [1, 0.6, 1], seg: 16 })
    kit.sphere(root, 0.1, [-0.9, 1.83, 0.56], C.bulb, { scale: [1, 0.5, 1], emissive: C.glow, emissiveIntensity: 0.7, seg: 10 })

    // —— 右边墨绿圆扶手椅（斜对着茶几） ——
    const ac = kit.group(root, [1.35, 0, -0.45], -0.8)
    ;[[-0.26, -0.22], [0.26, -0.22], [-0.26, 0.22], [0.26, 0.22]].forEach(function (p) { H.leg(ac, p[0], p[1], 0.14) })
    kit.box(ac, [0.76, 0.26, 0.7], [0, 0.14, 0], C.forest, { r: 0.12 })
    kit.box(ac, [0.76, 0.5, 0.2], [0, 0.3, -0.26], C.forest, { r: 0.1 })
    kit.box(ac, [0.18, 0.34, 0.66], [-0.31, 0.3, 0.01], C.forest, { r: 0.09 })
    kit.box(ac, [0.18, 0.34, 0.66], [0.31, 0.3, 0.01], C.forest, { r: 0.09 })
    kit.box(ac, [0.42, 0.1, 0.48], [0, 0.38, 0.06], C.forestL, { r: 0.05 })
    S('armchair', 1.35 + 0.05, 0.48, -0.45 + 0.05, { easy: true, stand: true })

    // —— 赭橙针织墩 + 编织毯篮 ——
    kit.cyl(root, [0.26, 0.28, 0.34], [0.75, 0, 1.0], C.ochre, { seg: 20, r: 0.03 })
    kit.torus(root, 0.27, 0.025, [0.75, 0.17, 1.0], C.mustard, { rot: [PI / 2, 0, 0] })
    S('pouf', 0.75, 0.34, 1.0)
    kit.lathe(root, [[0.2, 0], [0.22, 0.04], [0.25, 0.36]], [1.62, 0, 0.55], C.wood, { seg: 16 })
    kit.torus(root, 0.25, 0.025, [1.62, 0.36, 0.55], C.walnut, { rot: [PI / 2, 0, 0] })
    kit.cyl(root, [0.21, 0.21, 0.24], [1.62, 0, 0.55], C.mist, { seg: 14, outline: false })
    kit.box(root, [0.26, 0.24, 0.03], [1.56, 0.12, 0.81], C.mist, { r: 0.012, rot: [-0.08, 0, 0] })
    S('basket', 1.62, 0.24, 0.55, { deep: true, r: 0.2 })

    // —— 地面空位 ——
    S('floor', -0.85, 0.02, -0.82, { deep: true })
    S('floor', 0.55, 0.02, -0.75, { deep: true })
    S('floor', -1.0, 0.04, 0.72, { easy: true })
    S('floor', -0.2, 0.04, 0.85)
    S('floor', -0.35, 0.02, 1.38)
    S('floor', 0.95, 0.02, 0.3)
    S('floor', 1.3, 0.02, 1.3)
    S('floor', 0.45, 0.04, -0.3)
    S('floor', 1.2, 0.02, 0.8)

    return spots
  },
}
