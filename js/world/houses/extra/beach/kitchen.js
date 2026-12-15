// 海边厨房：浅海蓝墙 + 蓝白格地砖。左后角珊瑚色复古冰箱，后墙白柜海蓝门 + 浮木台面（水槽上方船舱圆窗、浪花护墙），
// 右后角三只摞起来的木箱当架子，灶台上方两块绳吊浮木板；中间海绿色厨房岛 + 三只藤编高凳；左墙矮储物柜 + 救生圈、绳圈。
const { B, rod, arc, porthole, lifebuoy, oars, stripeRug } = require('./helpers')

module.exports = {
  id: 'kitchen',
  name: '厨房',
  style: { wall: '#D3F1F8', floor: B.white, floor2: B.seaLight, floorKind: 'tile', trim: B.white },

  build: function (root, kit) {
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }
    const PI = Math.PI

    // —— 左后角复古冰箱（圆角大胖子） ——
    const FX = -1.6
    const FZ = -1.22
    kit.box(root, [0.7, 1.72, 0.64], [FX, 0.06, FZ], B.coral, { r: 0.16 })
    kit.box(root, [0.6, 0.5, 0.03], [FX, 1.22, FZ + 0.31], B.coralLight, { r: 0.08 })
    kit.box(root, [0.6, 0.98, 0.03], [FX, 0.16, FZ + 0.31], B.coralLight, { r: 0.08 })
    kit.box(root, [0.05, 0.3, 0.06], [FX + 0.24, 1.32, FZ + 0.33], B.white, { r: 0.02 })
    kit.box(root, [0.05, 0.4, 0.06], [FX + 0.24, 0.66, FZ + 0.33], B.white, { r: 0.02 })
    kit.sphere(root, 0.055, [FX - 0.12, 1.5, FZ + 0.32], B.sun, { seg: 10, scale: [1, 1, 0.35] })
    ;[[-0.26, -0.24], [0.26, -0.24], [-0.26, 0.24], [0.26, 0.24]].forEach(function (p) {
      kit.cyl(root, [0.035, 0.03, 0.06], [FX + p[0], 0, FZ + p[1]], B.navy, { seg: 8 })
    })
    S('fridge', FX - 0.17, 1.78, FZ, { deep: true, r: 0.16 })
    S('fridge', FX + 0.17, 1.78, FZ, { deep: true, r: 0.16 })

    // —— 后墙地柜：白柜身 + 海蓝柜门，浮木台面；水槽 x=-0.55，灶台 x=0.5 ——
    const C0 = -1.2
    const C1 = 0.92
    const CZ = -1.26
    const TT = 0.94
    kit.box(root, [C1 - C0, 0.08, 0.5], [(C0 + C1) / 2, 0, CZ - 0.02], B.navy, { r: 0.01, cast: false })
    kit.box(root, [C1 - C0, 0.78, 0.58], [(C0 + C1) / 2, 0.08, CZ], B.white, { r: 0.02 })
    ;[[-1.15, -0.85], [-0.8, -0.3], [-0.25, 0.22], [0.25, 0.87]].forEach(function (d, i) {
      const w = d[1] - d[0] - 0.04
      const cx = (d[0] + d[1]) / 2
      if (i === 3) {
        // 烤箱门：白框 + 深蓝玻璃
        kit.box(root, [w, 0.5, 0.03], [cx, 0.14, CZ + 0.3], B.white, { r: 0.03 })
        kit.box(root, [w - 0.14, 0.26, 0.012], [cx, 0.22, CZ + 0.318], B.navy, { r: 0.03, cast: false })
        kit.cyl(root, [0.016, 0.016, w - 0.16], [cx, 0.58, CZ + 0.36], B.driftDark, { rot: [0, 0, PI / 2], center: true, seg: 8 })
        ;[-0.18, -0.06, 0.06, 0.18].forEach(function (dx) {
          kit.cyl(root, [0.024, 0.024, 0.03], [cx + dx, 0.75, CZ + 0.31], B.navy, { rot: [PI / 2, 0, 0], center: true, seg: 8 })
        })
        return
      }
      kit.box(root, [w, 0.62, 0.03], [cx, 0.14, CZ + 0.3], B.sea, { r: 0.03 })
      kit.box(root, [w - 0.12, 0.48, 0.01], [cx, 0.21, CZ + 0.318], B.seaLight, { r: 0.02, cast: false, outline: false })
      kit.sphere(root, 0.026, [cx + (i % 2 ? -1 : 1) * (w / 2 - 0.07), 0.66, CZ + 0.33], B.white, { seg: 8 })
    })
    // 台面（水槽处挖洞：拆四块）
    kit.box(root, [0.64, 0.06, 0.64], [-0.88, 0.88, CZ], B.drift, { r: 0.015 })
    kit.box(root, [1.2, 0.06, 0.64], [0.32, 0.88, CZ], B.drift, { r: 0.015 })
    kit.box(root, [0.48, 0.06, 0.14], [-0.32 - 0.24, 0.88, CZ - 0.25], B.drift, { r: 0.015 })
    kit.box(root, [0.48, 0.06, 0.12], [-0.32 - 0.24, 0.88, CZ + 0.26], B.drift, { r: 0.015 })
    // 水槽盆 + 龙头
    kit.box(root, [0.46, 0.02, 0.36], [-0.56, 0.78, CZ + 0.01], B.foam, { r: 0.006 })
    kit.box(root, [0.02, 0.14, 0.38], [-0.79, 0.77, CZ + 0.01], B.foam, { r: 0.006 })
    kit.box(root, [0.02, 0.14, 0.38], [-0.33, 0.77, CZ + 0.01], B.foam, { r: 0.006 })
    kit.cyl(root, [0.04, 0.035, 0.04], [-0.56, TT, -1.5], B.driftDark, { seg: 10 })
    kit.cyl(root, [0.02, 0.02, 0.16], [-0.56, TT + 0.04, -1.5], B.driftDark, { seg: 8 })
    kit.cyl(root, [0.018, 0.018, 0.14], [-0.56, TT + 0.2, -1.44], B.driftDark, { rot: [PI / 2, 0, 0], center: true, seg: 8 })
    S('sink', -0.56, 0.8, CZ + 0.1, { deep: true, stand: true, r: 0.16 })
    // 灶台
    kit.box(root, [0.56, 0.02, 0.48], [0.55, TT, CZ], B.navy, { r: 0.008 })
    ;[[-0.14, -0.11], [0.14, -0.11], [-0.14, 0.11], [0.14, 0.11]].forEach(function (p, i) {
      kit.cyl(root, [0.08, 0.08, 0.012], [0.55 + p[0], TT + 0.02, CZ + p[1]], B.ink, { seg: 14, cast: false })
      kit.cyl(root, [0.04, 0.04, 0.014], [0.55 + p[0], TT + 0.02, CZ + p[1]], i === 1 ? B.sun : B.foam, i === 1 ? { seg: 10, cast: false, emissive: '#FFD45C', emissiveIntensity: 0.6 } : { seg: 10, cast: false })
    })
    S('stove', 0.38, TT + 0.02, CZ + 0.06, { r: 0.16 })
    S('stove', 0.72, TT + 0.02, CZ + 0.06, { r: 0.16 })
    S('counter', -1.0, TT, CZ + 0.06, { easy: true })
    S('counter', -0.08, TT, CZ + 0.06)

    // 浪花护墙：海绿底 + 一排白色半圆浪
    kit.box(root, [C1 - C0, 0.42, 0.012], [(C0 + C1) / 2, TT, -1.594], B.aquaLight, { r: 0, cast: false, outline: false })
    for (let x = C0 + 0.12; x < C1 - 0.05; x += 0.22) {
      arc(root, 0.08, 0.016, 0, PI, [x, TT + 0.18, -1.585], B.white, { cast: false, outline: false })
    }
    // 船舱圆窗（水槽上方）
    porthole(root, [-0.56, 1.66, -1.6], 0.3)

    // —— 灶台上方两块绳吊浮木板（挂在墙钉上） ——
    const RX0 = 0.08
    const RX1 = 0.98
    ;[1.58, 2.06].forEach(function (y, i) {
      kit.box(root, [RX1 - RX0, 0.05, 0.26], [(RX0 + RX1) / 2, y, -1.46], B.driftDark, { r: 0.018 })
      ;[RX0 + 0.06, RX1 - 0.06].forEach(function (x) {
        rod(root, [x, y + 0.05, -1.36], [x, y + 0.46, -1.58], 0.012, B.rope, { seg: 5, cast: false })
      })
      // 板上一排小罐子（海玻璃色）
      const jx = RX1 - 0.13
      kit.cyl(root, [0.05, 0.05, 0.16], [jx, y + 0.05, -1.46], i ? B.sea : B.aqua, { seg: 12 })
      kit.cyl(root, [0.052, 0.052, 0.03], [jx, y + 0.21, -1.46], B.rattan, { seg: 12 })
    })
    kit.sphere(root, 0.025, [RX0 + 0.06, 2.53, -1.58], B.rattanDark, { seg: 8 })
    kit.sphere(root, 0.025, [RX1 - 0.06, 2.53, -1.58], B.rattanDark, { seg: 8 })
    S('shelf', 0.3, 1.63, -1.46, { r: 0.18 })
    S('shelf', 0.62, 1.63, -1.46, { deep: true, r: 0.14 })
    S('shelf', 0.4, 2.11, -1.46, { deep: true, r: 0.18 })

    // —— 右后角：三只摞起来的木箱（开口朝前当格子） ——
    const KX = 1.55
    const KZ = -1.36
    ;[0, 0.5, 1.0].forEach(function (y, i) {
      const c = i % 2 ? B.drift : B.driftDark
      kit.box(root, [0.7, 0.04, 0.4], [KX, y, KZ], c, { r: 0.01 })
      kit.box(root, [0.7, 0.04, 0.4], [KX, y + 0.44, KZ], c, { r: 0.01 })
      kit.box(root, [0.04, 0.48, 0.4], [KX - 0.33, y, KZ], c, { r: 0.01 })
      kit.box(root, [0.04, 0.48, 0.4], [KX + 0.33, y, KZ], c, { r: 0.01 })
      kit.box(root, [0.62, 0.44, 0.02], [KX, y + 0.02, KZ - 0.19], c, { r: 0.004 })
      kit.box(root, [0.72, 0.05, 0.02], [KX, y + 0.2, KZ + 0.205], i % 2 ? B.driftDark : B.drift, { r: 0.006, cast: false })
      S('cubby', KX - 0.12, y + 0.04, KZ + 0.08, { deep: i === 0, r: 0.16 })
    })
    S('shelf', KX, 1.48, KZ, { deep: true, r: 0.18 })

    // —— 中间厨房岛 + 三只藤编高凳 ——
    const IX = 0.22
    const IZ = 0.1
    kit.box(root, [1.36, 0.82, 0.58], [IX, 0.04, IZ - 0.04], B.aqua, { r: 0.03 })
    for (let x = IX - 0.56; x < IX + 0.6; x += 0.14) {
      kit.box(root, [0.012, 0.74, 0.01], [x, 0.08, IZ + 0.255], B.white, { r: 0, cast: false, outline: false })
    }
    kit.box(root, [1.5, 0.07, 0.76], [IX, 0.86, IZ + 0.02], B.drift, { r: 0.025 })
    S('counter', IX - 0.45, 0.93, IZ, { easy: true })
    S('counter', IX, 0.93, IZ + 0.05, { easy: true })
    S('counter', IX + 0.45, 0.93, IZ)
    ;[IX - 0.48, IX, IX + 0.48].forEach(function (x, i) {
      const z = IZ + 0.72
      ;[0, 2.09, 4.19].forEach(function (a) {
        rod(root, [x + Math.cos(a) * 0.15, 0, z + Math.sin(a) * 0.15], [x + Math.cos(a) * 0.09, 0.6, z + Math.sin(a) * 0.09], 0.022, B.rattanDark, { seg: 8 })
      })
      kit.torus(root, 0.12, 0.014, [x, 0.25, z], B.rattanDark, { rot: [PI / 2, 0, 0], cast: false })
      kit.cyl(root, [0.18, 0.19, 0.07], [x, 0.58, z], B.rattan, { seg: 18, r: 0.02 })
      kit.torus(root, 0.18, 0.02, [x, 0.62, z], B.rattanDark, { rot: [PI / 2, 0, 0], cast: false })
      S('stool', x, 0.65, z, { easy: i === 1, stand: true, r: 0.16 })
    })

    // —— 左墙矮储物柜（开放格，里面放两只藤筐）+ 墙上救生圈和绳圈 ——
    const LX = -1.76
    kit.box(root, [0.44, 0.04, 1.3], [LX, 0, -0.1], B.navy, { r: 0.01, cast: false })
    kit.box(root, [0.44, 0.05, 1.34], [LX, 0.92, -0.1], B.drift, { r: 0.02 })
    kit.box(root, [0.42, 0.04, 1.26], [LX, 0.46, -0.1], B.white, { r: 0.01 })
    kit.box(root, [0.42, 0.88, 0.04], [LX, 0.04, -0.75], B.white, { r: 0.01 })
    kit.box(root, [0.42, 0.88, 0.04], [LX, 0.04, 0.55], B.white, { r: 0.01 })
    kit.box(root, [0.02, 0.88, 1.26], [-1.97, 0.04, -0.1], B.sea, { r: 0.004 })
    kit.box(root, [0.32, 0.24, 0.42], [LX - 0.03, 0.5, -0.35], B.rattan, { r: 0.04 })
    kit.box(root, [0.32, 0.24, 0.42], [LX - 0.03, 0.04, 0.2], B.rattan, { r: 0.04 })
    S('cabinet', LX + 0.02, 0.97, -0.42, { easy: true })
    S('cabinet', LX + 0.02, 0.97, 0.22)
    S('cubby', -1.63, 0.5, 0.2, { deep: true, r: 0.16 })
    S('cubby', -1.63, 0.04, -0.38, { deep: true, r: 0.16 })
    const lw = kit.group(root, [-2.0, 0, 0], PI / 2)
    lifebuoy(lw, [0.4, 1.6, 0.06], 0.24)
    oars(lw, [-0.4, 1.7, 0.05], 1.1, B.driftDark, B.sea)

    // —— 地上：条纹长地毯（岛和储物柜之间）、藤编篮 ——
    stripeRug(root, 0.7, 1.7, [-1.05, 0.002, 0.45], B.white, B.navy, 3)
    S('floor', -1.05, 0.02, 0.95, { easy: true })
    S('floor', -1.05, 0.02, 0.0)
    kit.cyl(root, [0.24, 0.28, 0.34], [1.6, 0, 1.05], B.rattan, { seg: 16 })
    kit.torus(root, 0.28, 0.025, [1.6, 0.34, 1.05], B.rattanDark, { rot: [PI / 2, 0, 0], cast: false })
    kit.torus(root, 0.26, 0.016, [1.6, 0.17, 1.05], B.rattanDark, { rot: [PI / 2, 0, 0], cast: false })
    kit.cyl(root, [0.25, 0.25, 0.04], [1.6, 0.26, 1.05], B.rattanDark, { seg: 16, cast: false, outline: false })
    S('basket', 1.6, 0.3, 1.05, { r: 0.22 })

    // —— 其余地面空位 ——
    S('floor', 0.72, 0.02, -0.62)
    S('floor', -0.2, 0.02, 1.3, { easy: true })
    S('floor', 0.65, 0.02, 1.32)
    S('floor', 1.45, 0.02, 0.3)
    S('floor', 1.3, 0.02, -0.65, { deep: true })
    S('floor', 1.55, 0.02, -0.18)
    S('floor', -0.52, 0.02, 1.02)

    return spots
  },
}
