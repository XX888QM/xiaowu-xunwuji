// 海洋浴室：沙白墙 + 海蓝护墙板，白/沙色地砖。左后浮木洗手台 + 绳框圆镜，中后马桶（上方船舱圆窗），右后海蓝爪脚浴缸
// 横搭一块浮木托板、左端收着蓝白条纹浴帘；左边白色矮格柜放卷毛巾，前面木条防滑垫、绳编圆地毯、柚木长凳、藤编脏衣篮、大叶盆栽。
const { B, rod, porthole, potPalm } = require('./helpers')

module.exports = {
  id: 'bath',
  name: '浴室',
  style: { wall: '#FFF4E4', wainscot: B.shallow, wainscotH: 1.05, floor: B.white, floor2: B.sand, floorKind: 'tile', trim: B.white },

  build: function (root, kit) {
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }
    const PI = Math.PI

    // —— 左后：浮木洗手台 + 绳框圆镜 ——
    const VX = -1.46
    const VZ = -1.3
    kit.box(root, [0.88, 0.74, 0.48], [VX, 0.08, VZ], B.white, { r: 0.03 })
    kit.box(root, [0.84, 0.08, 0.44], [VX, 0, VZ - 0.01], B.navy, { r: 0.01, cast: false })
    ;[-0.21, 0.21].forEach(function (dx) {
      kit.box(root, [0.38, 0.6, 0.03], [VX + dx, 0.12, VZ + 0.245], B.sea, { r: 0.03 })
      kit.box(root, [0.03, 0.14, 0.04], [VX + dx * 0.25, 0.48, VZ + 0.27], B.rope, { r: 0.012 })
    })
    // 台面拆块，中间留水槽
    kit.box(root, [0.24, 0.06, 0.52], [VX - 0.34, 0.82, VZ], B.drift, { r: 0.015 })
    kit.box(root, [0.24, 0.06, 0.52], [VX + 0.34, 0.82, VZ], B.drift, { r: 0.015 })
    kit.box(root, [0.46, 0.06, 0.1], [VX, 0.82, VZ - 0.21], B.drift, { r: 0.015 })
    kit.box(root, [0.46, 0.06, 0.08], [VX, 0.82, VZ + 0.22], B.drift, { r: 0.015 })
    kit.box(root, [0.44, 0.02, 0.34], [VX, 0.7, VZ], B.foam, { r: 0.006 })
    kit.cyl(root, [0.035, 0.03, 0.04], [VX, 0.88, -1.5], B.driftDark, { seg: 10 })
    kit.cyl(root, [0.018, 0.018, 0.14], [VX, 0.92, -1.5], B.driftDark, { seg: 8 })
    kit.cyl(root, [0.016, 0.016, 0.12], [VX, 1.06, -1.45], B.driftDark, { rot: [PI / 2, 0, 0], center: true, seg: 8 })
    S('sink', VX, 0.72, VZ + 0.04, { deep: true, stand: true, r: 0.14 })
    S('sink', VX - 0.34, 0.88, VZ + 0.04, { easy: true, stand: true, r: 0.14 })
    S('sink', VX + 0.34, 0.88, VZ + 0.04, { stand: true, r: 0.14 })
    // 绳框圆镜
    kit.cyl(root, [0.28, 0.28, 0.02], [VX, 1.62, -1.585], kit.pal.skyLight, { rot: [PI / 2, 0, 0], center: true, seg: 26, emissive: '#9FDCFF', emissiveIntensity: 0.55 })
    kit.box(root, [0.05, 0.26, 0.01], [VX - 0.09, 1.52, -1.57], B.white, { rot: [0, 0, -0.6], cast: false, outline: false })
    kit.torus(root, 0.31, 0.04, [VX, 1.62, -1.56], B.rope)
    kit.torus(root, 0.37, 0.022, [VX, 1.62, -1.57], B.rattan)
    kit.box(root, [0.04, 0.22, 0.03], [VX, 1.98, -1.58], B.rope, { r: 0.01, cast: false })

    // —— 中后：马桶（水箱靠墙）+ 上方船舱圆窗 ——
    const TX = -0.42
    const tw = { emissive: '#FFFFFF', emissiveIntensity: 0.15 }
    kit.box(root, [0.46, 0.42, 0.2], [TX, 0.42, -1.47], B.white, Object.assign({ r: 0.05 }, tw))
    kit.box(root, [0.5, 0.05, 0.24], [TX, 0.84, -1.47], B.white, Object.assign({ r: 0.02 }, tw))
    kit.cyl(root, [0.13, 0.11, 0.22], [TX, 0, -1.2], B.white, Object.assign({ scale: [1, 1, 1.2], seg: 18 }, tw))
    kit.cyl(root, [0.17, 0.21, 0.18], [TX, 0.22, -1.17], B.white, Object.assign({ scale: [1, 1, 1.25], seg: 20 }, tw))
    kit.cyl(root, [0.21, 0.21, 0.025], [TX, 0.4, -1.17], B.white, Object.assign({ scale: [1, 1, 1.25], seg: 20 }, tw))
    kit.cyl(root, [0.2, 0.19, 0.04], [TX, 0.425, -1.17], B.sea, { scale: [1, 1, 1.25], seg: 20 })
    kit.box(root, [0.08, 0.03, 0.03], [TX + 0.14, 0.76, -1.36], B.rope, { r: 0.01 })
    S('toilet', TX, 0.89, -1.47, { r: 0.16 })
    S('toilet', TX, 0.465, -1.12, { easy: true })
    porthole(root, [TX, 1.66, -1.6], 0.24)

    // —— 右后：海蓝爪脚浴缸 ——
    const BX0 = 0.26
    const BX1 = 1.86
    const BCX = (BX0 + BX1) / 2
    const BZ = -1.18
    const BL = BX1 - BX0
    kit.box(root, [BL, 0.5, 0.11], [BCX, 0.14, -1.49], B.sea, { r: 0.05 })
    kit.box(root, [BL, 0.5, 0.11], [BCX, 0.14, -0.87], B.sea, { r: 0.05 })
    kit.box(root, [0.12, 0.5, 0.72], [BX0 + 0.06, 0.14, BZ], B.sea, { r: 0.05 })
    kit.box(root, [0.12, 0.5, 0.72], [BX1 - 0.06, 0.14, BZ], B.sea, { r: 0.05 })
    kit.box(root, [BL - 0.2, 0.32, 0.52], [BCX, 0.14, BZ], B.seaLight, { r: 0.02 }) // 水面 y=0.46
    kit.box(root, [BL + 0.04, 0.05, 0.15], [BCX, 0.64, -1.49], B.white, { r: 0.02 })
    kit.box(root, [BL + 0.04, 0.05, 0.15], [BCX, 0.64, -0.87], B.white, { r: 0.02 })
    kit.box(root, [0.16, 0.05, 0.76], [BX0 + 0.06, 0.64, BZ], B.white, { r: 0.02 })
    kit.box(root, [0.16, 0.05, 0.76], [BX1 - 0.06, 0.64, BZ], B.white, { r: 0.02 })
    kit.box(root, [BL - 0.1, 0.05, 0.02], [BCX, 0.34, -0.81], B.white, { r: 0.01, cast: false })
    ;[[BX0 + 0.14, -1.46], [BX1 - 0.14, -1.46], [BX0 + 0.14, -0.9], [BX1 - 0.14, -0.9]].forEach(function (p) {
      kit.sphere(root, 0.07, [p[0], 0.07, p[1]], B.sun, { seg: 10, scale: [1, 1, 1] })
    })
    // 横搭的浮木托板
    kit.box(root, [0.2, 0.04, 0.84], [BCX + 0.38, 0.69, BZ], B.drift, { r: 0.012 })
    S('tub', BCX - 0.45, 0.46, BZ, { deep: true })
    S('tub', BCX - 0.05, 0.46, BZ + 0.02)
    S('tub', BCX + 0.38, 0.73, BZ + 0.02, { stand: true, r: 0.16 })
    S('tub', BX1 - 0.07, 0.69, BZ + 0.05, { stand: true, r: 0.14 })
    // 花洒 + 条纹浴帘（收在左端）
    kit.cyl(root, [0.022, 0.022, 1.3], [BCX + 0.3, 0.72, -1.56], B.driftDark, { seg: 8 })
    kit.box(root, [0.05, 0.05, 0.16], [BCX + 0.3, 2.0, -1.5], B.driftDark, { r: 0.015 })
    kit.cyl(root, [0.05, 0.11, 0.07], [BCX + 0.3, 1.9, -1.41], B.driftDark, { seg: 14 })
    rod(root, [BX0, 2.12, -0.82], [BX1, 2.12, -0.82], 0.018, B.driftDark, { seg: 8 })
    rod(root, [BX0, 2.12, -0.82], [BX0, 2.12, -1.58], 0.018, B.driftDark, { seg: 8 })
    for (let i = 0; i < 5; i++) {
      kit.box(root, [0.05, 1.42, 0.2], [BX0 + 0.04 + i * 0.045, 0.7, -0.84 - (i % 2) * 0.04], i % 2 ? B.white : B.navy, { r: 0.02, outline: i === 0 || i === 4 })
    }

    // —— 左边白色矮格柜（卷毛巾） ——
    const CX = -1.74
    const CZ = -0.25
    kit.box(root, [0.42, 0.04, 0.96], [CX, 0, CZ], B.navy, { r: 0.01, cast: false })
    kit.box(root, [0.42, 0.04, 0.96], [CX, 0.5, CZ], B.white, { r: 0.01 })
    kit.box(root, [0.46, 0.05, 1.0], [CX, 1.0, CZ], B.drift, { r: 0.018 })
    ;[-0.46, 0.46].forEach(function (dz) { kit.box(root, [0.42, 1.0, 0.04], [CX, 0.02, CZ + dz], B.white, { r: 0.01 }) })
    kit.box(root, [0.02, 1.0, 0.96], [-1.95, 0.02, CZ], B.aqua, { r: 0.004 })
    ;[[-0.36, B.coralLight], [-0.2, B.white]].forEach(function (t) {
      kit.cyl(root, [0.075, 0.075, 0.36], [CX - 0.02, 0.115, CZ + t[0]], t[1], { rot: [0, 0, PI / 2], center: true, seg: 14 })
    })
    kit.cyl(root, [0.075, 0.075, 0.36], [CX - 0.02, 0.615, CZ + 0.32], B.sea, { rot: [0, 0, PI / 2], center: true, seg: 14 })
    S('cabinet', CX + 0.02, 1.05, CZ - 0.24, { easy: true })
    S('cabinet', CX + 0.02, 1.05, CZ + 0.22)
    S('cubby', CX + 0.1, 0.54, CZ - 0.22, { r: 0.16 })
    S('cubby', CX + 0.1, 0.04, CZ + 0.2, { deep: true, r: 0.16 })

    // —— 浴缸前木条防滑垫 ——
    for (let i = 0; i < 6; i++) {
      kit.box(root, [1.0, 0.03, 0.08], [BCX - 0.05, 0.0, -0.66 + i * 0.12 - 0.12], B.drift, { r: 0.008, cast: false })
    }
    ;[-0.4, 0.3].forEach(function (dx) { kit.box(root, [0.06, 0.02, 0.66], [BCX - 0.05 + dx, 0, -0.48], B.driftDark, { r: 0, cast: false, outline: false }) })
    S('floor', BCX - 0.35, 0.03, -0.48, { easy: true })
    S('floor', BCX + 0.15, 0.03, -0.44)

    // —— 绳编圆地毯 ——
    kit.plane(root, [1.5, 1.1], [-0.35, 0.002, 0.35], B.rope, { round: true })
    ;[1.2, 0.86, 0.5].forEach(function (w, i) {
      kit.torus(root, w / 2, 0.012, [-0.35, 0.016, 0.35], i % 2 ? B.rattan : B.rattanDark, { rot: [PI / 2, 0, 0], scale: [1, 1.1 / 1.5, 1], cast: false, outline: false })
    })
    S('floor', -0.62, 0.02, 0.3)
    S('floor', -0.15, 0.02, 0.5, { easy: true })

    // —— 小圆凳（洗手台前） ——
    const kx = -0.95
    const kz = -0.55
    ;[0, 2.09, 4.19].forEach(function (a) {
      rod(root, [kx + Math.cos(a) * 0.15, 0, kz + Math.sin(a) * 0.15], [kx + Math.cos(a) * 0.1, 0.34, kz + Math.sin(a) * 0.1], 0.022, B.driftDark, { seg: 8 })
    })
    kit.cyl(root, [0.19, 0.19, 0.06], [kx, 0.34, kz], B.coral, { seg: 18, r: 0.02 })
    S('stool', kx, 0.4, kz, { r: 0.16 })

    // —— 右前：柚木长凳 + 藤编脏衣篮 ——
    const nx = 1.3
    const nz = 0.3
    ;[-0.42, 0.42].forEach(function (dx) {
      kit.box(root, [0.06, 0.36, 0.34], [nx + dx, 0, nz], B.driftDark, { r: 0.02 })
    })
    ;[-0.11, 0, 0.11].forEach(function (dz) {
      kit.box(root, [1.0, 0.05, 0.095], [nx, 0.36, nz + dz], B.rattan, { r: 0.02 })
    })
    S('bench', nx - 0.25, 0.41, nz, { easy: true, stand: true, r: 0.16 })
    S('bench', nx + 0.2, 0.41, nz, { stand: true, r: 0.16 })
    const hx = 1.58
    const hz = 1.05
    kit.lathe(root, [[0.19, 0], [0.21, 0.04], [0.24, 0.5]], [hx, 0, hz], B.rattan, { seg: 18 })
    kit.torus(root, 0.24, 0.03, [hx, 0.5, hz], B.rattanDark, { rot: [PI / 2, 0, 0] })
    kit.torus(root, 0.22, 0.015, [hx, 0.25, hz], B.rattanDark, { rot: [PI / 2, 0, 0], cast: false })
    kit.cyl(root, [0.21, 0.21, 0.3], [hx, 0, hz], B.aquaLight, { seg: 14, outline: false })
    S('hamper', hx, 0.3, hz, { deep: true, r: 0.18 })

    // —— 左前大叶盆栽 ——
    potPalm(root, [-1.62, 0, 1.05], 0.9, { pot: B.white, rim: B.sea })

    // —— 其余地面空位 ——
    S('floor', -1.1, 0.02, 1.2)
    S('floor', 0.55, 0.02, 1.2, { easy: true })
    S('floor', 0.55, 0.02, 0.75)
    S('floor', -0.2, 0.02, -0.75, { deep: true })
    S('floor', -1.4, 0.02, 0.5)
    S('floor', -1.0, 0.02, -0.15)
    S('floor', 1.65, 0.02, -0.35, { deep: true })

    return spots
  },
}
