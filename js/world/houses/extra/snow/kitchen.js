// 雪山小屋·厨房：奶油墙 + 松绿格子地砖。左后角芥末黄复古冰箱，后墙莓红橱柜 + 白瓷水槽 + 雪景窗，
// 右后黑铁柴火灶（烟囱管、暖架、炉门里有火光），最右松绿高柜；左墙奶油矮柜 + 松枝花环；
// 中间长木桌 + 两条长凳压在北欧地毯上，右前一篮松果、一只踏脚凳。
const { C, GLOW, rod, nordicRug, snowWindow } = require('./helpers')

module.exports = {
  id: 'kitchen',
  name: '厨房',
  style: { wall: C.cream, floor: C.cream, floor2: '#D3E8C9', floorKind: 'tile', trim: C.berry },

  build: function (root, kit) {
    const pal = kit.pal
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }
    const HALF = Math.PI / 2

    // —— 复古冰箱（左后角，芥末黄，圆胖） ——
    const fx = -1.62
    const fz = -1.27
    ;[[-0.24, -0.2], [0.24, -0.2], [-0.24, 0.2], [0.24, 0.2]].forEach(function (p) {
      kit.cyl(root, [0.035, 0.03, 0.07], [fx + p[0], 0, fz + p[1]], C.iron, { seg: 8 })
    })
    kit.box(root, [0.66, 1.62, 0.6], [fx, 0.07, fz], C.mustard, { r: 0.14 })
    kit.box(root, [0.58, 0.012, 0.02], [fx, 1.22, -0.965], C.iron, { r: 0.004, outline: false, cast: false })
    kit.box(root, [0.05, 0.22, 0.05], [fx + 0.22, 1.32, -0.95], C.cream, { r: 0.02 })
    kit.box(root, [0.05, 0.36, 0.05], [fx + 0.22, 0.72, -0.95], C.cream, { r: 0.02 })
    kit.cyl(root, [0.07, 0.07, 0.02], [fx - 0.12, 1.42, -0.965], C.berry, { rot: [HALF, 0, 0], center: true, seg: 14 })
    kit.box(root, [0.1, 0.03, 0.02], [fx - 0.12, 1.42, -0.95], C.cream, { r: 0.008, outline: false })
    S('fridge', fx, 1.69, fz + 0.04, { deep: true, r: 0.22 })

    // —— 后墙一排莓红地柜 + 木台面 + 白瓷水槽 ——
    const cx0 = -1.24
    const cx1 = 0.38
    const ccx = (cx0 + cx1) / 2
    const BZ = -1.0
    kit.box(root, [cx1 - cx0, 0.08, 0.54], [ccx, 0, -1.32], C.berryD, { r: 0.01, cast: false })
    kit.box(root, [cx1 - cx0, 0.8, 0.58], [ccx, 0.06, -1.3], C.berry, { r: 0.03 })
    // 柜门：奶油色面板 + 芥末圆钮；中间水槽下面是一块挡板
    ;[[-1.02, 0.38], [0.15, 0.38]].forEach(function (d) {
      kit.box(root, [d[1], 0.6, 0.03], [d[0], 0.14, BZ + 0.012], C.cream, { r: 0.03 })
      kit.sphere(root, 0.026, [d[0] + d[1] / 2 - 0.06, 0.62, BZ + 0.04], C.mustard, { seg: 10 })
    })
    // 台面（水槽处断开）
    const TT = 0.94
    kit.box(root, [0.42, 0.06, 0.64], [-1.03, 0.88, -1.28], pal.woodLight, { r: 0.015 })
    kit.box(root, [0.61, 0.06, 0.64], [0.085, 0.88, -1.28], pal.woodLight, { r: 0.015 })
    // 白瓷围裙水槽（前脸凸出一点）
    const skx = -0.53
    kit.box(root, [0.6, 0.36, 0.62], [skx, 0.58, -1.29], pal.white, { r: 0.04 })
    kit.box(root, [0.48, 0.02, 0.44], [skx, 0.928, -1.27], C.water, { r: 0.01, cast: false, outline: false })
    kit.cyl(root, [0.035, 0.04, 0.05], [skx, TT, -1.52], C.mustard, { seg: 10 })
    rod(root, [skx, TT + 0.04, -1.52], [skx, TT + 0.22, -1.52], 0.018, C.mustard)
    rod(root, [skx, TT + 0.22, -1.52], [skx, TT + 0.22, -1.38], 0.018, C.mustard)
    kit.sphere(root, 0.028, [skx + 0.1, TT + 0.04, -1.52], C.berry, { seg: 8 })
    S('sink', skx, 0.94, -1.2, { stand: true, r: 0.18 })
    S('counter', -1.03, TT, -1.18, { r: 0.18 })
    S('counter', 0.12, TT, -1.16, { easy: true })

    // —— 雪景窗（水槽上方）+ 松枝花环 ——
    snowWindow(root, [skx, 1.35, -1.6], 0.74, 0.68, 'back')
    S('sill', skx - 0.19, 1.29, -1.47, { deep: true, r: 0.17 })
    S('sill', skx + 0.19, 1.29, -1.47, { deep: true, r: 0.17 })
    for (let i = 0; i <= 8; i++) {
      const u = i / 8
      const x = skx - 0.5 + u
      const y = 2.2 - Math.sin(u * Math.PI) * 0.13
      kit.sphere(root, 0.065, [x, y, -1.53], i % 2 ? C.pineL : C.pine, { seg: 10, scale: [1, 0.85, 0.7] })
      if (i % 2 === 0 && i > 0 && i < 8) kit.sphere(root, 0.03, [x, y - 0.06, -1.47], C.berry, { seg: 8 })
    }

    // —— 黑铁柴火灶（右后） ——
    const sx = 0.95
    const sz = -1.27
    ;[[-0.4, -0.25], [0.4, -0.25], [-0.4, 0.25], [0.4, 0.25]].forEach(function (p) {
      kit.cyl(root, [0.045, 0.035, 0.09], [sx + p[0], 0, sz + p[1]], C.iron, { seg: 8 })
    })
    kit.box(root, [0.94, 0.76, 0.64], [sx, 0.09, sz], C.iron, { r: 0.05 })
    kit.box(root, [0.98, 0.05, 0.68], [sx, 0.85, sz], C.ironL, { r: 0.02 })
    ;[-0.21, 0.21].forEach(function (dx) {
      kit.cyl(root, [0.15, 0.15, 0.015], [sx + dx, 0.9, sz + 0.06], C.iron, { seg: 18 })
      kit.cyl(root, [0.035, 0.035, 0.02], [sx + dx, 0.9, sz + 0.06], C.ironL, { seg: 10 })
    })
    // 炉门（左：火光小窗；右：烤箱门 + 黄铜把手）
    const FZ = sz + 0.32
    kit.box(root, [0.34, 0.32, 0.03], [sx - 0.22, 0.4, FZ + 0.01], C.ironL, { r: 0.03 })
    kit.box(root, [0.22, 0.14, 0.014], [sx - 0.22, 0.48, FZ + 0.03], C.fire, Object.assign({ r: 0.02, cast: false, outline: false }, GLOW.fire))
    kit.box(root, [0.12, 0.06, 0.012], [sx - 0.22, 0.5, FZ + 0.035], C.flame, Object.assign({ r: 0.02, cast: false, outline: false }, GLOW.flame))
    kit.box(root, [0.4, 0.44, 0.03], [sx + 0.2, 0.2, FZ + 0.01], C.ironL, { r: 0.03 })
    rod(root, [sx + 0.04, 0.58, FZ + 0.06], [sx + 0.36, 0.58, FZ + 0.06], 0.016, C.mustard)
    kit.box(root, [0.34, 0.08, 0.03], [sx - 0.22, 0.17, FZ + 0.01], C.ironL, { r: 0.02 })
    // 灶台前沿的黄铜横杆
    rod(root, [sx - 0.5, 0.78, FZ + 0.07], [sx + 0.5, 0.78, FZ + 0.07], 0.016, C.mustard)
    ;[-0.48, 0.48].forEach(function (dx) {
      kit.box(root, [0.03, 0.03, 0.08], [sx + dx, 0.765, FZ + 0.035], C.mustard, { r: 0.008 })
    })
    S('stove', sx - 0.21, 0.915, sz + 0.07, { r: 0.17 })
    S('stove', sx + 0.21, 0.915, sz + 0.07, { r: 0.17 })
    // 烟囱管
    kit.cyl(root, [0.085, 0.085, 1.9], [sx, 0.9, -1.48], C.iron, { seg: 14 })
    ;[1.75, 2.5].forEach(function (y) { kit.cyl(root, [0.105, 0.105, 0.05], [sx, y, -1.48], C.ironL, { seg: 14 }) })

    // —— 一长条木搁板（窗右边一直到灶台上方，烟囱管从中间穿过）+ 上面一小条 ——
    const shY = 1.45
    kit.box(root, [1.56, 0.045, 0.26], [0.67, shY, -1.47], pal.wood, { r: 0.015 })
    ;[0.0, 0.62, 1.34].forEach(function (x) {
      kit.box(root, [0.04, 0.14, 0.16], [x, shY - 0.14, -1.52], pal.woodDark, { r: 0.01 })
    })
    kit.box(root, [0.52, 0.045, 0.24], [0.15, 1.9, -1.48], pal.wood, { r: 0.015 })
    kit.box(root, [0.04, 0.12, 0.14], [0.15, 1.78, -1.53], pal.woodDark, { r: 0.01 })
    // 搁板上的玻璃罐（木盖）和小盆香草
    ;[[-0.02, shY + 0.045, 0.16], [0.36, 1.945, 0.13]].forEach(function (j) {
      kit.cyl(root, [0.065, 0.065, j[2]], [j[0], j[1], -1.5], C.ice, { seg: 12 })
      kit.cyl(root, [0.07, 0.07, 0.03], [j[0], j[1] + j[2], -1.5], pal.woodDark, { seg: 12 })
    })
    kit.cyl(root, [0.06, 0.07, 0.1], [1.32, shY + 0.045, -1.5], C.berry, { seg: 12 })
    kit.sphere(root, 0.08, [1.32, shY + 0.2, -1.5], C.pineL, { seg: 10 })
    S('shelf', 0.3, shY + 0.045, -1.46, { r: 0.17 })
    S('shelf', 0.67, shY + 0.045, -1.46, { r: 0.17 })
    S('shelf', 1.12, shY + 0.045, -1.46, { r: 0.17 })
    S('shelf', 0.08, 1.945, -1.47, { deep: true, r: 0.17 })

    // —— 松绿高柜（右后角） ——
    const px = 1.74
    kit.box(root, [0.46, 1.9, 0.5], [px, 0.04, -1.33], C.pine, { r: 0.03 })
    kit.box(root, [0.52, 0.06, 0.55], [px, 1.94, -1.33], pal.woodDark, { r: 0.02 })
    kit.box(root, [0.38, 0.8, 0.03], [px, 1.02, -1.07], C.pineL, { r: 0.03 })
    kit.box(root, [0.38, 0.8, 0.03], [px, 0.14, -1.07], C.pineL, { r: 0.03 })
    kit.extrude(root, [[0, -0.08], [0.09, 0.01], [0.05, 0.06], [0, 0.03], [-0.05, 0.06], [-0.09, 0.01]], 0.01, [px, 1.48, -1.06], C.berry, { cast: false })
    kit.sphere(root, 0.026, [px - 0.14, 1.06, -1.04], C.cream, { seg: 8 })
    kit.sphere(root, 0.026, [px - 0.14, 0.86, -1.04], C.cream, { seg: 8 })
    S('cabinet', px, 2.0, -1.33, { deep: true, r: 0.18 })

    // —— 左墙奶油矮柜 + 上方松枝花环 ——
    const lx = -1.79
    kit.box(root, [0.4, 0.8, 1.1], [lx, 0.02, -0.05], C.cream, { r: 0.03 })
    kit.box(root, [0.44, 0.05, 1.16], [lx, 0.82, -0.05], pal.wood, { r: 0.02 })
    ;[-0.32, 0.22].forEach(function (z) {
      kit.box(root, [0.03, 0.5, 0.42], [lx + 0.205, 0.14, z], C.berryL, { r: 0.03 })
      kit.sphere(root, 0.024, [lx + 0.23, 0.56, z + 0.15], C.berry, { seg: 8 })
    })
    S('cabinet', lx, 0.87, -0.36, { r: 0.18 })
    S('cabinet', lx, 0.87, 0.24, { easy: true, r: 0.18 })
    const wreath = kit.group(root, [-1.97, 1.6, -0.05], HALF)
    kit.torus(wreath, 0.26, 0.075, [0, 0, 0.05], C.pine)
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2
      kit.sphere(wreath, 0.06, [Math.cos(a) * 0.26, Math.sin(a) * 0.26, 0.1], i % 2 ? C.pineL : C.pine, { seg: 8, scale: [1, 1, 0.7] })
      if (i % 3 === 0) kit.sphere(wreath, 0.032, [Math.cos(a + 0.3) * 0.3, Math.sin(a + 0.3) * 0.3, 0.14], C.berry, { seg: 8 })
    }
    kit.extrude(wreath, [[0, 0], [0.1, 0.06], [0.1, -0.06]], 0.02, [0, -0.27, 0.1], C.berry, { cast: false })
    kit.extrude(wreath, [[0, 0], [-0.1, 0.06], [-0.1, -0.06]], 0.02, [0, -0.27, 0.1], C.berry, { cast: false })

    // —— 北欧地毯 + 长木桌 + 两条长凳 ——
    const tx = 0.1
    const tz = 0.45
    nordicRug(root, [tx, 0.004, tz + 0.05], 2.5, 1.75, [C.berry, C.cream, C.pine, C.berryL])
    ;[[-0.6, -0.27], [0.6, -0.27], [-0.6, 0.27], [0.6, 0.27]].forEach(function (p) {
      kit.box(root, [0.08, 0.68, 0.08], [tx + p[0], 0, tz + p[1]], pal.woodDark, { r: 0.02 })
    })
    kit.box(root, [1.24, 0.06, 0.6], [tx, 0.6, tz], pal.woodDark, { r: 0.015 })
    ;[-0.25, 0, 0.25].forEach(function (dz) {
      kit.box(root, [1.42, 0.06, 0.24], [tx, 0.68, tz + dz], pal.woodLight, { r: 0.02 })
    })
    S('table', tx - 0.42, 0.74, tz - 0.02, { easy: true })
    S('table', tx + 0.02, 0.74, tz + 0.05, { easy: true })
    S('table', tx + 0.45, 0.74, tz - 0.04)
    function bench(z, n) {
      ;[-0.55, 0.55].forEach(function (dx) {
        kit.box(root, [0.07, 0.38, 0.28], [tx + dx, 0, z], pal.wood, { r: 0.02 })
      })
      kit.box(root, [1.3, 0.05, 0.32], [tx, 0.38, z], pal.woodLight, { r: 0.02 })
      return n
    }
    bench(1.12)
    bench(-0.22)
    S('bench', tx - 0.33, 0.43, 1.12, { stand: true, r: 0.17 })
    S('bench', tx + 0.33, 0.43, 1.12, { stand: true, easy: true, r: 0.17 })
    S('bench', tx - 0.35, 0.43, -0.22, { stand: true, deep: true, r: 0.17 })

    // —— 一篮松果（右前） ——
    const bx = 1.58
    const bz = 0.85
    kit.cyl(root, [0.22, 0.26, 0.28], [bx, 0, bz], pal.wood, { seg: 16 })
    kit.torus(root, 0.26, 0.028, [bx, 0.28, bz], pal.woodDark, { rot: [HALF, 0, 0] })
    kit.torus(root, 0.24, 0.016, [bx, 0.12, bz], pal.woodDark, { rot: [HALF, 0, 0], cast: false })
    kit.cyl(root, [0.23, 0.23, 0.26], [bx, 0, bz], pal.walnut, { seg: 14, outline: false })
    ;[[-0.14, -0.1], [0.12, -0.12], [0.0, -0.17]].forEach(function (p, i) {
      kit.sphere(root, 1, [bx + p[0], 0.3, bz + p[1]], i % 2 ? pal.woodDark : pal.walnut, { scale: [0.06, 0.08, 0.06], seg: 8 })
    })
    S('basket', bx, 0.27, bz + 0.05, { r: 0.22 })

    // —— 两级踏脚凳（高柜前） ——
    const kx = 1.3
    const kz = -0.55
    kit.box(root, [0.4, 0.22, 0.34], [kx, 0, kz + 0.08], pal.wood, { r: 0.025 })
    kit.box(root, [0.4, 0.44, 0.18], [kx, 0, kz - 0.08], pal.wood, { r: 0.025 })
    kit.box(root, [0.42, 0.03, 0.2], [kx, 0.44, kz - 0.08], C.berry, { r: 0.012 })
    S('stool', kx, 0.47, kz - 0.08, { stand: true, r: 0.15 })

    // —— 角落小盆栽（左前，矮） ——
    kit.plant(root, [-1.72, 0, 1.25], 0.55, { pot: C.berry, leaf: C.pine, leaf2: C.pineL })

    // —— 地面空位 ——
    S('floor', -1.35, 0.02, -0.6)
    S('floor', 0.85, 0.02, -0.55)
    S('floor', 1.0, 0.02, 1.32, { easy: true })
    S('floor', -0.92, 0.04, 0.55)
    S('floor', 1.65, 0.02, 0.2)
    S('floor', -1.25, 0.03, 0.85)

    return spots
  },
}
