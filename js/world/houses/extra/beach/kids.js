// 小水手童房（左墙靠前那间，整间转 90°，镜头在局部左前方）：阳光黄墙 + 海蓝地毯当“大海”，中间一块沙色小岛地毯。
// 左后珊瑚色小船床（墙上一面大白帆），后墙右边矮格子柜（上方两个船舱圆窗），右后角红白灯塔落地灯；
// 中前方方桌两把小凳，左前藏宝箱，前面两个条纹方坐垫，右前珊瑚色懒人沙发，墙顶一串航海三角旗、墙脚一排浪花。
const { B, rod, arc, porthole, lighthouse } = require('./helpers')

module.exports = {
  id: 'kids',
  name: '童房',
  style: { wall: '#FFF0BE', floor: B.shallow, floorKind: 'plain', trim: B.white },

  build: function (root, kit) {
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }
    const PI = Math.PI

    // —— 墙脚一排浪花（半圆）+ 墙顶航海三角旗 ——
    for (let x = -1.9; x < 2; x += 0.3) {
      const pts = []
      for (let i = 0; i <= 8; i++) pts.push([Math.cos(PI - (i / 8) * PI) * 0.15, Math.sin(PI - (i / 8) * PI) * 0.15])
      kit.extrude(root, pts, 0.01, [x + 0.15, 0.04, -1.6], B.sea, { cast: false, bevel: false, outline: false })
    }
    kit.box(root, [4, 0.04, 0.012], [0, 0.04, -1.595], B.sea, { r: 0, cast: false, outline: false })
    rod(root, [-1.95, 2.45, -1.57], [1.95, 2.45, -1.57], 0.012, B.rope, { seg: 5, cast: false })
    const flagC = [B.navy, B.white, B.coral, B.sun]
    for (let i = 0; i < 13; i++) {
      const x = -1.8 + i * 0.3
      kit.extrude(root, [[-0.1, 0], [0.1, 0], [0, -0.2]], 0.008, [x, 2.44 - Math.sin((i / 12) * PI) * 0.12, -1.57], flagC[i % 4], { cast: false, bevel: false })
    }

    // —— 左后：珊瑚色小船床 + 墙上大白帆 ——
    const BX = -1.18
    const BZ0 = -1.56
    const BZ1 = -0.76
    // 床沿向船头平缓下凹，让贴着床面的尺子和铅笔也看得见。
    const prof = [[-0.78, 0.04], [0.45, 0.04], [0.74, 0.48], [0.78, 0.72], [0.56, 0.57], [-0.78, 0.62]]
    kit.extrude(root, prof, 0.06, [BX, 0, BZ1 - 0.06], B.coral)
    kit.extrude(root, prof, 0.06, [BX, 0, BZ0], B.coral)
    kit.box(root, [1.3, 0.3, BZ1 - BZ0 - 0.1], [BX - 0.1, 0.04, (BZ0 + BZ1) / 2], B.coral, { r: 0.03 })
    kit.box(root, [0.08, 0.6, BZ1 - BZ0], [BX - 0.76, 0.02, (BZ0 + BZ1) / 2], B.coral, { r: 0.03 })
    // 船身的白腰线、海军蓝船底
    kit.box(root, [1.3, 0.06, 0.012], [BX - 0.1, 0.3, BZ1 + 0.008], B.white, { r: 0, cast: false, outline: false })
    kit.box(root, [1.22, 0.1, 0.012], [BX - 0.14, 0.06, BZ1 + 0.009], B.navy, { r: 0, cast: false, outline: false })
    kit.box(root, [1.3, 0.16, 0.58], [BX - 0.1, 0.34, (BZ0 + BZ1) / 2], B.white, { r: 0.05 })
    kit.box(root, [0.86, 0.06, 0.6], [BX + 0.08, 0.48, (BZ0 + BZ1) / 2], B.sea, { r: 0.03 })
    kit.box(root, [0.3, 0.12, 0.46], [BX - 0.56, 0.5, (BZ0 + BZ1) / 2], B.foam, { r: 0.05 })
    // 桅杆 + 帆（贴墙）
    rod(root, [BX - 0.15, 0.62, -1.52], [BX - 0.15, 2.3, -1.52], 0.03, B.driftDark, { seg: 8 })
    kit.extrude(root, [[0, 0], [0.7, 0], [0, 1.4]], 0.02, [BX - 0.1, 0.8, -1.585], B.white, { cast: false })
    kit.extrude(root, [[0, 0], [0.7, 0], [0.55, 0.3], [0, 0.3]], 0.01, [BX - 0.1, 0.8, -1.56], B.coral, { cast: false, bevel: false, outline: false })
    kit.extrude(root, [[0, 0], [-0.5, 0], [0, 1.1]], 0.02, [BX - 0.2, 0.85, -1.585], B.sea, { cast: false })
    kit.extrude(root, [[0, 0], [0.3, 0.09], [0, 0.18]], 0.01, [BX - 0.15, 2.18, -1.52], B.coral, { cast: false, bevel: false })
    S('bed', BX - 0.25, 0.51, -1.12, { easy: true, stand: true, r: 0.18 })
    S('bed', BX + 0.15, 0.54, -1.2, { r: 0.18 })
    S('bed', BX + 0.5, 0.51, -1.04, { deep: true, stand: true, r: 0.16 })

    // —— 后墙右边：矮格子柜 + 两个船舱圆窗 ——
    const C0 = 0.05
    const C1 = 1.25
    const CZ = -1.36
    const cw = (C1 - C0 - 0.2) / 3
    kit.box(root, [C1 - C0, 0.04, 0.4], [(C0 + C1) / 2, 0, CZ], B.navy, { r: 0.01, cast: false })
    ;[0.04, 0.68].forEach(function (y) { kit.box(root, [C1 - C0, 0.04, 0.42], [(C0 + C1) / 2, y, CZ], B.white, { r: 0.012 }) })
    for (let i = 0; i < 4; i++) kit.box(root, [0.05, 0.64, 0.42], [C0 + 0.025 + i * (cw + 0.05), 0.04, CZ], B.white, { r: 0.012 })
    const cellC = [B.sea, B.sun, B.coral]
    for (let i = 0; i < 3; i++) {
      const x = C0 + 0.05 + cw / 2 + i * (cw + 0.05)
      kit.box(root, [cw, 0.64, 0.02], [x, 0.04, CZ - 0.2], cellC[i], { r: 0.004 })
      S('cubby', x + 0.04, 0.08, CZ + 0.08, { deep: i === 2, r: 0.14 })
      S('shelf', x, 0.72, CZ + 0.04, { easy: i === 0, r: 0.16 })
    }
    porthole(root, [0.25, 1.45, -1.6], 0.2, { rim: B.coral })
    porthole(root, [0.9, 1.45, -1.6], 0.2, { rim: B.coral })

    // —— 右后角：灯塔落地灯 ——
    lighthouse(root, [1.62, 0, -1.25], 2.1)

    // —— 中间：沙色小岛地毯（几块椭圆拼）+ 方桌两把小凳 ——
    ;[[0.45, 0.35, 1.7, 1.2], [-0.2, 0.6, 1.2, 0.9], [0.95, 0.75, 0.9, 0.7]].forEach(function (p, i) {
      kit.plane(root, [p[2], p[3]], [p[0], 0.004 + i * 0.002, p[1]], B.sand, { round: true, outline: i === 0 ? undefined : false })
    })
    kit.plane(root, [0.6, 0.4], [-0.3, 0.012, 0.85], B.palmLight, { round: true, outline: false })
    const TX = 0.55
    const TZ = 0.25
    kit.box(root, [0.78, 0.05, 0.62], [TX, 0.48, TZ], B.white, { r: 0.025 })
    kit.box(root, [0.72, 0.012, 0.56], [TX, 0.53, TZ], B.aquaLight, { r: 0.004, cast: false, outline: false })
    ;[[-0.33, -0.25], [0.33, -0.25], [-0.33, 0.25], [0.33, 0.25]].forEach(function (p) {
      kit.cyl(root, [0.035, 0.03, 0.48], [TX + p[0], 0, TZ + p[1]], B.sea, { seg: 10 })
    })
    S('table', TX - 0.18, 0.54, TZ - 0.04, { easy: true })
    S('table', TX + 0.18, 0.54, TZ + 0.08)
    ;[[TX - 0.62, TZ + 0.02, B.sun], [TX + 0.1, TZ + 0.62, B.coral]].forEach(function (c) {
      ;[[-0.1, -0.1], [0.1, -0.1], [-0.1, 0.1], [0.1, 0.1]].forEach(function (p) {
        kit.cyl(root, [0.022, 0.02, 0.26], [c[0] + p[0], 0, c[1] + p[1]], B.white, { seg: 8 })
      })
      kit.box(root, [0.3, 0.05, 0.3], [c[0], 0.26, c[1]], c[2], { r: 0.02 })
      S('chair', c[0], 0.31, c[1], { stand: true, r: 0.15 })
    })

    // —— 左前：藏宝箱（圆拱盖，金色箍） ——
    const KX = -1.45
    const KZ = 0.55
    const kg = kit.group(root, [KX, 0, KZ], 0.35)
    kit.box(kg, [0.72, 0.36, 0.46], [0, 0.02, 0], B.driftDark, { r: 0.03 })
    kit.cyl(kg, [0.23, 0.23, 0.72], [0, 0.38, 0], B.rattanDark, { rot: [0, 0, PI / 2], center: true, scale: [0.6, 1, 1], seg: 18 })
    ;[-0.26, 0.26].forEach(function (x) {
      kit.box(kg, [0.06, 0.38, 0.48], [x, 0.01, 0], B.sun, { r: 0.01 })
      kit.cyl(kg, [0.24, 0.24, 0.07], [x, 0.38, 0], B.sun, { rot: [0, 0, PI / 2], center: true, scale: [0.6, 1, 1], seg: 18 })
    })
    kit.box(kg, [0.12, 0.14, 0.04], [0, 0.3, 0.24], B.sun, { r: 0.02 })
    ;[-0.17, 0.17].forEach(function (lx) {
      S('chest', KX + lx * Math.cos(0.35), 0.52, KZ - lx * Math.sin(0.35), { stand: true, r: 0.16 })
    })

    // —— 前面两个条纹方坐垫 ——
    ;[[-0.55, 1.15, B.sea], [0.35, 1.25, B.coral]].forEach(function (c) {
      // 方坐垫：白底三道粗条纹，四角一个小绳结
      kit.box(root, [0.56, 0.12, 0.56], [c[0], 0, c[1]], B.white, { r: 0.06, rot: 0.3 })
      ;[-0.17, 0, 0.17].forEach(function (d) {
        kit.box(root, [0.08, 0.125, 0.54], [c[0] + d * Math.cos(0.3), -0.0025, c[1] - d * Math.sin(0.3)], c[2], { r: 0.03, rot: 0.3, cast: false, outline: false })
      })
      S('cushion', c[0], 0.125, c[1], { easy: true })
    })

    // —— 右前：珊瑚色懒人沙发 + 绳编玩具筐 ——
    kit.sphere(root, 0.42, [1.4, 0.26, 0.8], B.coralLight, { scale: [1, 0.62, 1], seg: 20 })
    kit.sphere(root, 0.3, [1.52, 0.46, 0.66], B.coralLight, { scale: [1, 0.7, 0.7], seg: 16 })
    S('pouf', 1.3, 0.48, 0.9, { stand: true, r: 0.18 })
    kit.cyl(root, [0.2, 0.22, 0.3], [1.65, 0, -0.3], B.rope, { seg: 16, r: 0.03 })
    kit.torus(root, 0.22, 0.02, [1.65, 0.3, -0.3], B.rattanDark, { rot: [PI / 2, 0, 0], cast: false })
    kit.box(root, [0.16, 0.16, 0.16], [1.6, 0.22, -0.34], B.sea, { r: 0.03, rot: 0.4 })
    S('basket', 1.7, 0.32, -0.22, { deep: true, stand: true, r: 0.14 })

    // —— 地面空位 ——
    S('floor', -1.7, 0.02, -0.4, { deep: true })
    S('floor', -0.6, 0.02, -0.35)
    S('floor', -0.45, 0.02, 0.38)
    S('floor', 0.3, 0.02, -0.65)
    S('floor', -1.1, 0.02, 1.3, { easy: true })
    S('floor', 1.0, 0.02, 1.3)
    S('floor', 1.1, 0.02, -0.75, { deep: true })

    return spots
  },
}
