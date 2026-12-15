// 大厅（整栋中间的开放空间，像一块海边木平台）：沙色宽木板地。左边浮木长餐桌 + 两条长凳压在编织地毯上；
// 右边矮藤沙发 + 冲浪板茶几 + 两个条纹针织坐墩压在蓝白圆地毯上；前面正中一张条纹吊床（木架）；
// 左前两个大方坐垫 + 矮托盘桌，右前一个平放两块冲浪板的矮板架；靠后一条矮木箱架（别挡后面的房间），
// 四角冷藏箱、浴巾筐、矮棕榈。家具都矮，规则见 rooms/hall.js。
const { B, rod, surfboard, potPalm } = require('./helpers')

module.exports = {
  id: 'hall',
  name: '大厅',
  style: { wall: B.white, floor: B.sand, floor2: B.sandDark, floorKind: 'wood', trim: B.white, size: [12.8, 8] },

  build: function (root, kit) {
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }
    const PI = Math.PI

    // —— 左：编织地毯 + 浮木长餐桌 + 两条长凳 ——
    const TX = -2.9
    const TZ = -0.7
    kit.plane(root, [3.6, 2.6], [TX, 0.012, TZ], B.navy, { r: 0.04 })
    kit.plane(root, [3.36, 2.36], [TX, 0.024, TZ], B.sand, { r: 0.04, outline: false })
    ;[-0.9, -0.3, 0.3, 0.9].forEach(function (dz) {
      kit.box(root, [3.2, 0.006, 0.05], [TX, 0.03, TZ + dz], B.sandDark, { r: 0, cast: false, outline: false })
    })
    kit.box(root, [1.96, 0.07, 0.86], [TX, 0.68, TZ], B.drift, { r: 0.03 })
    ;[-1, 1].forEach(function (s) {
      // 两端 X 形桌腿
      rod(root, [TX + s * 0.78, 0.0, TZ - 0.34], [TX + s * 0.78, 0.68, TZ + 0.34], 0.04, B.driftDark, { seg: 8 })
      rod(root, [TX + s * 0.78, 0.0, TZ + 0.34], [TX + s * 0.78, 0.68, TZ - 0.34], 0.04, B.driftDark, { seg: 8 })
    })
    rod(root, [TX - 0.78, 0.34, TZ], [TX + 0.78, 0.34, TZ], 0.03, B.driftDark, { seg: 8 })
    kit.box(root, [1.7, 0.01, 0.32], [TX, 0.75, TZ], B.sea, { r: 0.004, cast: false })
    // 桌上一只玻璃浮球灯（绳网兜着）
    kit.sphere(root, 0.1, [TX + 0.15, 0.86, TZ - 0.12], B.aquaLight, { seg: 14, emissive: '#BFF5EC', emissiveIntensity: 0.55 })
    kit.torus(root, 0.1, 0.008, [TX + 0.15, 0.86, TZ - 0.12], B.rope, { rot: [PI / 2, 0, 0], cast: false, outline: false })
    kit.torus(root, 0.1, 0.008, [TX + 0.15, 0.86, TZ - 0.12], B.rope, { cast: false, outline: false })
    S('table', TX - 0.55, 0.755, TZ + 0.1, { easy: true })
    S('table', TX + 0.6, 0.755, TZ + 0.12)
    S('table', TX - 0.2, 0.755, TZ - 0.2, { deep: true })
    function bench(z) {
      ;[-1.1, 1.1].forEach(function (dx) { kit.box(root, [0.08, 0.4, 0.34], [TX + dx, 0, z], B.driftDark, { r: 0.02 }) })
      kit.box(root, [2.5, 0.06, 0.38], [TX, 0.4, z], B.drift, { r: 0.025 })
      kit.box(root, [2.2, 0.04, 0.06], [TX, 0.16, z], B.driftDark, { r: 0.012 })
    }
    bench(TZ - 0.76)
    bench(TZ + 0.76)
    S('bench', TX + 1.08, 0.46, TZ - 0.76, { stand: true })
    S('bench', TX - 0.7, 0.46, TZ + 0.76, { easy: true, stand: true })
    S('bench', TX + 0.35, 0.46, TZ + 0.76, { stand: true })

    // —— 右：蓝白圆地毯 + 矮藤沙发 + 冲浪板茶几 + 两个条纹坐墩 ——
    const LX = 3.1
    kit.plane(root, [4.6, 2.9], [LX, 0.012, -0.45], B.sea, { round: true })
    kit.plane(root, [4.1, 2.5], [LX, 0.024, -0.45], B.white, { round: true, outline: false })
    kit.plane(root, [3.4, 1.95], [LX, 0.036, -0.45], B.seaLight, { round: true, outline: false })
    const SZ = -1.42
    kit.box(root, [2.6, 0.26, 0.78], [LX, 0.06, SZ], B.rattan, { r: 0.05 })
    kit.box(root, [2.6, 0.3, 0.16], [LX, 0.3, SZ - 0.33], B.rattan, { r: 0.06 })
    kit.box(root, [0.16, 0.44, 0.8], [LX - 1.3, 0.06, SZ], B.rattanDark, { r: 0.06 })
    kit.box(root, [0.16, 0.44, 0.8], [LX + 1.3, 0.06, SZ], B.rattanDark, { r: 0.06 })
    ;[[-1.2, -0.3], [1.2, -0.3], [-1.2, 0.3], [1.2, 0.3]].forEach(function (p) {
      kit.cyl(root, [0.035, 0.03, 0.06], [LX + p[0], 0, SZ + p[1]], B.rattanDark, { seg: 8 })
    })
    const cushC = [B.sea, B.coralLight, B.aqua]
    ;[-0.8, 0, 0.8].forEach(function (dx, i) {
      kit.box(root, [0.76, 0.12, 0.6], [LX + dx, 0.32, SZ + 0.06], B.white, { r: 0.05 })
      kit.box(root, [0.7, 0.32, 0.12], [LX + dx, 0.4, SZ - 0.2], cushC[i], { r: 0.06, rot: [-0.2, 0, 0] })
    })
    S('sofa', LX - 0.8, 0.44, SZ + 0.12, { easy: true })
    S('sofa', LX + 0.05, 0.44, SZ + 0.14)
    S('sofa', LX + 0.85, 0.44, SZ + 0.12)
    // 冲浪板茶几
    const CZ = -0.3
    ;[[-0.55, -0.14], [0.55, -0.14], [-0.55, 0.14], [0.55, 0.14]].forEach(function (p) {
      kit.cyl(root, [0.03, 0.03, 0.4], [LX + p[0], 0.03, CZ + p[1]], B.driftDark, { seg: 8 })
    })
    surfboard(root, [LX, 0.44, CZ], 2.0, 0.62, B.coral, B.white, { rot: [-PI / 2, 0, 0], band: B.sun })
    S('coffee', LX - 0.5, 0.475, CZ, { easy: true })
    S('coffee', LX + 0.02, 0.475, CZ)
    S('coffee', LX + 0.52, 0.475, CZ)
    // 条纹坐墩
    ;[[LX - 1.85, 0.25, B.navy], [LX + 1.9, 0.3, B.coral]].forEach(function (c) {
      // 鼓鼓的扁圆针织坐墩（别做成直筒，像小鼓）
      kit.sphere(root, 0.36, [c[0], 0.2, c[1]], B.white, { scale: [1, 0.55, 1], seg: 20 })
      kit.torus(root, 0.335, 0.03, [c[0], 0.24, c[1]], c[2], { rot: [PI / 2, 0, 0], cast: false, outline: false })
      kit.torus(root, 0.355, 0.03, [c[0], 0.16, c[1]], c[2], { rot: [PI / 2, 0, 0], cast: false, outline: false })
      S('pouf', c[0], 0.398, c[1])
    })

    // —— 前面正中：条纹吊床（木架） ——
    const HX = -0.5
    const HZ = 2.45
    const HL = 1.45
    kit.box(root, [3.3, 0.08, 0.12], [HX, 0, HZ], B.driftDark, { r: 0.02 })
    ;[-1, 1].forEach(function (s) {
      kit.box(root, [0.12, 0.08, 0.95], [HX + s * 1.55, 0, HZ], B.driftDark, { r: 0.02 })
      rod(root, [HX + s * 1.2, 0.06, HZ], [HX + s * 1.62, 1.1, HZ], 0.05, B.drift, { seg: 10 })
      kit.sphere(root, 0.06, [HX + s * 1.62, 1.12, HZ], B.driftDark, { seg: 10 })
    })
    const sag = function (x) { return 0.42 + 0.48 * (x / HL) * (x / HL) }
    const hc = [B.coral, B.white, B.sun, B.white]
    const N = 10
    for (let i = 0; i < N; i++) {
      const x0 = -HL + (2 * HL * i) / N
      const x1 = -HL + (2 * HL * (i + 1)) / N
      const y0 = sag(x0)
      const y1 = sag(x1)
      kit.box(root, [Math.hypot(x1 - x0, y1 - y0) + 0.01, 0.04, 0.8], [HX + (x0 + x1) / 2, (y0 + y1) / 2, HZ], hc[i % 4],
        { center: true, r: 0.012, rot: [0, 0, Math.atan2(y1 - y0, x1 - x0)], outline: i === 0 || i === N - 1 || i === 4 || i === 5 })
    }
    ;[-1, 1].forEach(function (s) {
      ;[-0.36, 0, 0.36].forEach(function (dz) {
        rod(root, [HX + s * HL, sag(HL) + 0.01, HZ + dz], [HX + s * 1.6, 1.08, HZ], 0.01, B.rope, { seg: 5, cast: false })
      })
    })
    kit.box(root, [0.3, 0.16, 0.5], [HX - 1.05, sag(1.05) + 0.1, HZ], B.sea, { r: 0.07, rot: [0, 0, -0.45] })
    S('cushion', HX + 0.05, sag(0) + 0.02, HZ, { easy: true, stand: true })

    // —— 靠后一条矮木箱架（0.5 米，别挡后面的房间） ——
    const RX = 0.0
    const RZ = -3.25
    ;[-1.1, 0, 1.1].forEach(function (dx, i) {
      const c = i % 2 ? B.drift : B.driftDark
      kit.box(root, [1.04, 0.04, 0.46], [RX + dx, 0, RZ], c, { r: 0.01 })
      kit.box(root, [1.04, 0.04, 0.46], [RX + dx, 0.52, RZ], c, { r: 0.01 })
      kit.box(root, [0.04, 0.52, 0.46], [RX + dx - 0.5, 0.02, RZ], c, { r: 0.01 })
      kit.box(root, [0.04, 0.52, 0.46], [RX + dx + 0.5, 0.02, RZ], c, { r: 0.01 })
      kit.box(root, [0.98, 0.48, 0.02], [RX + dx, 0.04, RZ - 0.22], c, { r: 0.004 })
    })
    kit.box(root, [0.36, 0.22, 0.32], [RX - 1.3, 0.04, RZ], B.rattan, { r: 0.04 })
    kit.books(root, [RX + 0.75, 0.04, RZ - 0.02], 4, [B.sea, B.coral, B.sun, B.navy], { h: 0.32, d: 0.26 })
    S('shelf', RX - 1.1, 0.56, RZ, { easy: true })
    S('shelf', RX, 0.56, RZ)
    S('shelf', RX + 1.1, 0.56, RZ)
    S('shelf', RX - 0.8, 0.04, RZ + 0.1, { deep: true, r: 0.16 })
    S('shelf', RX + 0.15, 0.04, RZ + 0.1, { deep: true, r: 0.16 })

    // —— 左前：两个大方坐垫 + 矮圆托盘桌 ——
    ;[[-4.55, 2.95, B.sea, 0.3], [-3.55, 3.2, B.coral, -0.2]].forEach(function (c) {
      kit.box(root, [0.7, 0.14, 0.7], [c[0], 0, c[1]], B.white, { r: 0.07, rot: c[3] })
      ;[-0.2, 0, 0.2].forEach(function (d) {
        kit.box(root, [0.1, 0.145, 0.68], [c[0] + d * Math.cos(c[3]), -0.0025, c[1] - d * Math.sin(c[3])], c[2], { r: 0.04, rot: c[3], cast: false, outline: false })
      })
    })
    S('cushion', -4.55, 0.145, 2.95, { easy: true })
    kit.cyl(root, [0.36, 0.36, 0.05], [-4.05, 0.26, 2.3], B.rattan, { seg: 22, r: 0.02 })
    kit.torus(root, 0.36, 0.025, [-4.05, 0.32, 2.3], B.rattanDark, { rot: [PI / 2, 0, 0], cast: false })
    ;[0, 2.09, 4.19].forEach(function (a) {
      rod(root, [-4.05 + Math.cos(a) * 0.26, 0, 2.3 + Math.sin(a) * 0.26], [-4.05 + Math.cos(a) * 0.2, 0.27, 2.3 + Math.sin(a) * 0.2], 0.022, B.driftDark, { seg: 6 })
    })
    S('coffee', -4.05, 0.31, 2.3, { stand: true, r: 0.18 })

    // —— 右前：矮冲浪板架（两块板平放） ——
    const KX = 3.95
    const KZ = 3.15
    ;[-0.75, 0.75].forEach(function (dx) {
      kit.box(root, [0.08, 0.5, 0.56], [KX + dx, 0, KZ], B.driftDark, { r: 0.02 })
      kit.box(root, [0.12, 0.04, 0.6], [KX + dx, 0.24, KZ], B.drift, { r: 0.01 })
    })
    surfboard(root, [KX, 0.29, KZ], 2.0, 0.5, B.aqua, B.white, { rot: [-PI / 2, 0, 0], band: B.coral })
    surfboard(root, [KX + 0.05, 0.55, KZ], 1.8, 0.46, B.sun, B.coral, { rot: [-PI / 2, 0, 0.0], band: B.white })

    // —— 四角：冷藏箱、浴巾筐、矮棕榈 ——
    kit.box(root, [0.66, 0.42, 0.44], [5.55, 0, -3.3], B.aqua, { r: 0.06 })
    kit.box(root, [0.7, 0.08, 0.48], [5.55, 0.42, -3.3], B.white, { r: 0.03 })
    kit.box(root, [0.3, 0.04, 0.05], [5.55, 0.3, -3.05], B.white, { r: 0.015 })
    S('chest', 5.55, 0.5, -3.3, { r: 0.22 })
    kit.cyl(root, [0.26, 0.3, 0.38], [-5.6, 0, 3.3], B.rattan, { seg: 16 })
    kit.torus(root, 0.3, 0.025, [-5.6, 0.38, 3.3], B.rattanDark, { rot: [PI / 2, 0, 0], cast: false })
    ;[[-0.1, 0.05, B.coral], [0.1, -0.06, B.sea]].forEach(function (t) {
      kit.cyl(root, [0.08, 0.08, 0.3], [-5.6 + t[0], 0.36, 3.3 + t[1]], t[2], { rot: [PI / 2, 0, 0.4], center: true, seg: 12 })
    })
    S('basket', -5.6, 0.46, 3.3, { deep: true, stand: true, r: 0.2 })
    potPalm(root, [5.7, 0, 3.4], 0.75, { pot: B.white, rim: B.sea })
    potPalm(root, [-6.0, 0, -2.4], 0.6, { pot: B.coralLight, rim: B.coral })

    // —— 地面空位 ——
    S('floor', -5.2, 0.02, 0.6, { easy: true })
    S('floor', -4.9, 0.02, 2.3)
    S('floor', -3.0, 0.02, 2.4)
    S('floor', -1.4, 0.04, -0.2)
    S('floor', 1.0, 0.02, 1.0, { easy: true })
    S('floor', 3.3, 0.04, 0.55)
    S('floor', 4.6, 0.02, 2.1)
    S('floor', 2.2, 0.02, 3.2)
    S('floor', 5.7, 0.02, 0.2, { easy: true })
    S('floor', 5.4, 0.02, -1.9, { deep: true })
    S('floor', -4.6, 0.02, -2.6, { deep: true })
    S('floor', 1.5, 0.02, -2.4)
    S('floor', -2.4, 0.02, 1.2)
    S('floor', 2.3, 0.02, 2.25)

    return spots
  },
}
