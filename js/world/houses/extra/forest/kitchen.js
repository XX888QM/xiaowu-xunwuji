// 厨房（森林木屋）：原木墙 + 赤陶地砖。左后角奶油色圆角老冰箱；后墙一排森林绿橱柜 + 白瓷农家大水槽（上面开窗，红绿格子帘头）；
// 右后红色烧柴炉 + 黑烟囱管 + 暖菜架，炉边一箱柴火；中间木台面切菜岛 + 两张红垫高凳；左墙矮餐边柜 + 两层挂墙木板架（果酱罐）；左前小木桶。
const H = require('./helpers')
const F = H.F

module.exports = {
  id: 'kitchen',
  name: '厨房',
  style: { wall: F.chink, floor: '#F4BC92', floor2: '#E8A274', floorKind: 'tile', trim: F.trim },

  build: function (root, kit) {
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }
    const cab = F.green
    const panel = F.greenL

    // —— 墙：后墙 + 左墙（整栋房子里左墙就是西墙的最后一段）都是原木 ——
    const hole = H.win(root, kit, -0.3, 1.31, 0.8, 0.81)
    H.logWall(root, kit, { holes: [hole] })
    H.logWall(root, kit, { side: 'left' })
    H.plaidBox(root, kit, [1.08, 0.15, 0.1], [-0.3, 2.2, -1.46], { axis: 'x', gap: 0.2, bw: 0.07, r: 0.04 })
    S('sill', -0.5, 1.25, -1.46, { deep: true })
    S('sill', -0.1, 1.25, -1.46)

    // —— 左后角：奶油色圆角老冰箱 ——
    const FX = -1.53
    const FZ = -1.17
    ;[[-0.27, -0.24], [0.27, -0.24], [-0.27, 0.24], [0.27, 0.24]].forEach(function (p) {
      kit.cyl(root, [0.035, 0.035, 0.05], [FX + p[0], 0, FZ + p[1]], F.iron, { seg: 8 })
    })
    kit.box(root, [0.7, 1.72, 0.62], [FX, 0.05, FZ], F.cream, { r: 0.12 })
    kit.box(root, [0.6, 0.025, 0.02], [FX, 1.2, FZ + 0.31], F.stoneD, { r: 0.008, cast: false })
    kit.box(root, [0.05, 0.36, 0.05], [FX + 0.24, 0.66, FZ + 0.33], F.woodD, { r: 0.02 })
    kit.box(root, [0.05, 0.2, 0.05], [FX + 0.24, 1.3, FZ + 0.33], F.woodD, { r: 0.02 })
    H.leaf(root, kit, [FX - 0.08, 1.48, FZ + 0.31], 0.4, F.green, { tilt: 0.3 })
    H.leaf(root, kit, [FX + 0.05, 1.0, FZ + 0.31], 0.3, F.mustard, { tilt: -0.4 })
    S('fridge', FX - 0.18, 1.77, FZ, { deep: true })
    S('fridge', FX + 0.18, 1.77, FZ, { deep: true })

    // —— 后墙一排绿橱柜 + 白瓷农家水槽 ——
    kit.box(root, [1.76, 0.08, 0.54], [-0.24, 0, -1.2], F.trim, { r: 0.01, cast: false })
    function knob(x, y, z) { kit.sphere(root, 0.028, [x, y, z], F.woodD, { seg: 10 }) }
    // 左：三层抽屉
    kit.box(root, [0.34, 0.78, 0.56], [-0.945, 0.08, -1.2], cab, { r: 0.02 })
    ;[0.14, 0.38, 0.62].forEach(function (y) {
      kit.box(root, [0.28, 0.2, 0.03], [-0.945, y, -0.905], panel, { r: 0.02 })
      kit.box(root, [0.1, 0.03, 0.03], [-0.945, y + 0.13, -0.88], F.woodD, { r: 0.012 })
    })
    // 中：水槽下的双门柜
    kit.box(root, [0.94, 0.5, 0.56], [-0.3, 0.08, -1.2], cab, { r: 0.02 })
    ;[-0.53, -0.07].forEach(function (x) {
      kit.box(root, [0.42, 0.4, 0.03], [x, 0.13, -0.905], panel, { r: 0.02 })
    })
    knob(-0.36, 0.45, -0.88)
    knob(-0.24, 0.45, -0.88)
    // 右：单门 + 抽屉
    kit.box(root, [0.47, 0.78, 0.56], [0.405, 0.08, -1.2], cab, { r: 0.02 })
    kit.box(root, [0.41, 0.48, 0.03], [0.405, 0.13, -0.905], panel, { r: 0.02 })
    knob(0.25, 0.53, -0.88)
    kit.box(root, [0.41, 0.15, 0.03], [0.405, 0.65, -0.905], panel, { r: 0.02 })
    kit.box(root, [0.12, 0.03, 0.03], [0.405, 0.71, -0.88], F.woodD, { r: 0.012 })
    // 木台面（水槽处断开）
    kit.box(root, [0.39, 0.06, 0.6], [-0.945, 0.86, -1.2], F.ring, { r: 0.015 })
    kit.box(root, [0.51, 0.06, 0.6], [0.405, 0.86, -1.2], F.ring, { r: 0.015 })
    kit.box(root, [0.9, 0.06, 0.14], [-0.3, 0.86, -1.43], F.ring, { r: 0.015 })
    S('counter', -0.945, 0.92, -1.15)
    S('counter', 0.4, 0.92, -1.15, { easy: true })
    // 白瓷水槽：前面一整块“围裙”往外凸
    kit.box(root, [0.76, 0.14, 0.4], [-0.3, 0.58, -1.13], kit.pal.white, { r: 0.01 })
    kit.box(root, [0.84, 0.34, 0.05], [-0.3, 0.58, -0.925], kit.pal.white, { r: 0.02 })
    kit.box(root, [0.84, 0.34, 0.04], [-0.3, 0.58, -1.34], kit.pal.white, { r: 0.01 })
    kit.box(root, [0.05, 0.34, 0.46], [-0.695, 0.58, -1.13], kit.pal.white, { r: 0.01 })
    kit.box(root, [0.05, 0.34, 0.46], [0.095, 0.58, -1.13], kit.pal.white, { r: 0.01 })
    S('sink', -0.3, 0.72, -1.13, { deep: true, stand: true })
    // 铜色鹅颈龙头（矮，别顶到窗台）
    kit.cyl(root, [0.04, 0.045, 0.04], [-0.3, 0.92, -1.45], kit.pal.amber, { seg: 12 })
    kit.cyl(root, [0.02, 0.02, 0.14], [-0.3, 0.96, -1.45], kit.pal.amber, { seg: 10 })
    kit.sphere(root, 0.026, [-0.3, 1.1, -1.45], kit.pal.amber, { seg: 10 })
    kit.cyl(root, [0.018, 0.018, 0.13], [-0.3, 1.1, -1.385], kit.pal.amber, { rot: [Math.PI / 2, 0, 0], center: true, seg: 10 })
    kit.cyl(root, [0.022, 0.018, 0.04], [-0.3, 1.04, -1.32], kit.pal.amber, { seg: 10 })

    // 窗右边的小木画（一棵树）
    kit.picture(root, [0.42, 1.36, -1.5], 0.36, 0.44, F.cream, { frame: F.woodD, motif: F.mustard, motif2: F.green })

    // —— 右后：红色烧柴炉 + 烟囱管 + 暖菜架 ——
    const SX = 1.1
    const SZ = -1.18
    ;[[-0.32, -0.24], [0.32, -0.24], [-0.32, 0.24], [0.32, 0.24]].forEach(function (p) {
      kit.cyl(root, [0.04, 0.03, 0.12], [SX + p[0], 0, SZ + p[1]], F.iron, { seg: 8 })
    })
    kit.box(root, [0.76, 0.66, 0.58], [SX, 0.12, SZ], F.red, { r: 0.05 })
    kit.box(root, [0.82, 0.06, 0.62], [SX, 0.78, SZ], F.iron, { r: 0.02 })
    ;[-0.18, 0.18].forEach(function (dx) {
      kit.cyl(root, [0.13, 0.13, 0.012], [SX + dx, 0.84, SZ + 0.08], F.stoneD, { seg: 18, cast: false })
      kit.cyl(root, [0.07, 0.07, 0.014], [SX + dx, 0.84, SZ + 0.08], F.iron, { seg: 14, cast: false, outline: false })
    })
    S('stove', SX - 0.18, 0.854, SZ + 0.08)
    S('stove', SX + 0.18, 0.854, SZ + 0.08, { easy: true })
    // 前脸：烧火门（一道火光缝）、烤箱门、铜横杆
    kit.box(root, [0.26, 0.24, 0.03], [SX - 0.18, 0.38, -0.875], F.iron, { r: 0.02 })
    kit.box(root, [0.16, 0.035, 0.012], [SX - 0.18, 0.5, -0.856], '#FF8A3D', { r: 0.005, emissive: '#FF6A1A', emissiveIntensity: 0.85, cast: false })
    kit.box(root, [0.28, 0.4, 0.03], [SX + 0.18, 0.2, -0.875], F.cream, { r: 0.03 })
    kit.box(root, [0.16, 0.03, 0.03], [SX + 0.18, 0.54, -0.85], F.iron, { r: 0.01 })
    kit.cyl(root, [0.016, 0.016, 0.8], [SX, 0.72, -0.84], kit.pal.amber, { rot: [0, 0, Math.PI / 2], center: true, seg: 8 })
    // 烟囱管（一直通到房顶）
    kit.cyl(root, [0.065, 0.065, 1.96], [SX, 0.84, -1.38], F.iron, { seg: 12 })
    kit.cyl(root, [0.08, 0.08, 0.05], [SX, 1.9, -1.38], F.iron, { seg: 12 })
    // 暖菜架：两边铁支架 + 一块搁板
    ;[-0.37, 0.37].forEach(function (dx) {
      kit.box(root, [0.03, 0.46, 0.2], [SX + dx, 0.84, -1.38], F.iron, { r: 0.008 })
    })
    kit.box(root, [0.8, 0.04, 0.24], [SX, 1.3, -1.37], F.iron, { r: 0.012 })
    S('shelf', SX - 0.26, 1.34, -1.37, { deep: true })
    S('shelf', SX + 0.26, 1.34, -1.37, { deep: true })

    // —— 炉边的柴火箱 ——
    const CX = 1.76
    const CZ = -1.2
    kit.box(root, [0.4, 0.05, 0.5], [CX, 0, CZ], F.woodD, { r: 0.01 })
    kit.box(root, [0.4, 0.3, 0.03], [CX, 0.05, CZ + 0.235], F.woodD, { r: 0.008 })
    kit.box(root, [0.4, 0.3, 0.03], [CX, 0.05, CZ - 0.235], F.woodD, { r: 0.008 })
    kit.box(root, [0.03, 0.3, 0.5], [CX - 0.185, 0.05, CZ], F.woodD, { r: 0.008 })
    kit.box(root, [0.03, 0.3, 0.5], [CX + 0.185, 0.05, CZ], F.woodD, { r: 0.008 })
    ;[[-0.1, 0.12], [0, 0.12], [0.1, 0.12], [-0.05, 0.25], [0.05, 0.25], [0, 0.38]].forEach(function (p, i) {
      kit.cyl(root, [0.062, 0.062, 0.46], [CX + p[0], p[1], CZ], i % 2 ? F.bark : F.woodD, { rot: [Math.PI / 2, 0, 0], center: true, seg: 10 })
      kit.cyl(root, [0.05, 0.05, 0.01], [CX + p[0], p[1], CZ + 0.232], F.ring, { rot: [Math.PI / 2, 0, 0], center: true, seg: 10, cast: false, outline: false })
    })
    S('bin', CX, 0.442, CZ, { deep: true })

    // —— 中间：切菜岛（木台面、绿柜身）+ 两张红垫高凳 ——
    const IX = 0.0
    const IZ = 0.3
    kit.box(root, [1.36, 0.08, 0.56], [IX, 0, IZ], F.trim, { r: 0.01, cast: false })
    kit.box(root, [1.36, 0.74, 0.56], [IX, 0.08, IZ], cab, { r: 0.02 })
    ;[-0.44, 0, 0.44].forEach(function (dx) {
      kit.box(root, [0.38, 0.58, 0.03], [IX + dx, 0.15, IZ + 0.29], panel, { r: 0.02 })
      knob(IX + dx + 0.13, 0.62, IZ + 0.315)
    })
    kit.box(root, [1.5, 0.08, 0.7], [IX, 0.82, IZ], F.ring, { r: 0.02 })
    S('counter', IX - 0.45, 0.9, IZ, { easy: true })
    S('counter', IX, 0.9, IZ + 0.05)
    S('counter', IX + 0.45, 0.9, IZ, { easy: true })
    ;[-0.38, 0.38].forEach(function (dx, i) {
      const x = IX + dx
      const z = IZ + 0.64
      ;[[-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12], [0.12, 0.12]].forEach(function (p) {
        kit.cyl(root, [0.024, 0.03, 0.58], [x + p[0], 0, z + p[1]], F.woodD, { seg: 8 })
      })
      kit.box(root, [0.28, 0.03, 0.03], [x, 0.22, z + 0.12], F.woodD, { r: 0.01 })
      kit.cyl(root, [0.2, 0.2, 0.06], [x, 0.58, z], F.wood, { seg: 18 })
      kit.cyl(root, [0.18, 0.18, 0.045], [x, 0.64, z], F.red, { seg: 18 })
      S('stool', x, 0.685, z, { stand: true, easy: i === 1 })
    })

    // —— 凳子下的编织地毯 ——
    H.braidRug(root, kit, [IX, 0, 1.15], 1.8, 0.8, [F.red, F.cream, F.green, F.mustard])

    // —— 左墙：矮餐边柜 + 两层挂墙木板架 ——
    const BX = -1.69
    const BZ = -0.05
    ;[[-0.14, -0.5], [0.14, -0.5], [-0.14, 0.4], [0.14, 0.4]].forEach(function (p) {
      kit.cyl(root, [0.03, 0.025, 0.06], [BX + p[0], 0, BZ + p[1]], F.iron, { seg: 8 })
    })
    kit.box(root, [0.38, 0.72, 1.1], [BX, 0.06, BZ], F.woodD, { r: 0.02 })
    ;[-0.27, 0.27].forEach(function (dz) {
      kit.box(root, [0.03, 0.54, 0.48], [BX + 0.195, 0.14, BZ + dz], F.cream, { r: 0.025 })
      knob(BX + 0.225, 0.5, BZ + dz + (dz < 0 ? 0.17 : -0.17))
    })
    kit.box(root, [0.44, 0.05, 1.16], [BX, 0.78, BZ], F.ring, { r: 0.015 })
    S('cabinet', BX + 0.07, 0.83, BZ - 0.27)
    S('cabinet', BX + 0.07, 0.83, BZ + 0.27, { easy: true })
    ;[1.3, 1.8].forEach(function (y) {
      kit.box(root, [0.25, 0.04, 0.96], [-1.77, y, BZ], F.ring, { r: 0.012 })
      ;[-0.44, 0.44].forEach(function (dz) {
        kit.box(root, [0.18, 0.12, 0.03], [-1.8, y - 0.12, BZ + dz], F.woodD, { r: 0.01 })
      })
    })
    // 果酱罐（玻璃罐 + 木盖），挤在架子两头
    function jar(x, y, z, c) {
      kit.cyl(root, [0.05, 0.05, 0.12], [x, y, z], c, { seg: 12 })
      kit.cyl(root, [0.054, 0.054, 0.03], [x, y + 0.12, z], F.ring, { seg: 12 })
    }
    jar(-1.77, 1.34, BZ + 0.36, F.red)
    jar(-1.77, 1.34, BZ + 0.24, F.mustard)
    jar(-1.77, 1.84, BZ - 0.36, F.green)
    jar(-1.77, 1.84, BZ - 0.24, F.redD)
    S('shelf', -1.77, 1.34, BZ - 0.12)
    S('shelf', -1.77, 1.84, BZ + 0.12, { deep: true })

    // —— 左前：小木桶 ——
    const KX = -1.55
    const KZ = 1.05
    kit.lathe(root, [[0.001, 0], [0.22, 0], [0.255, 0.15], [0.268, 0.3], [0.255, 0.45], [0.22, 0.6], [0.001, 0.6]], [KX, 0, KZ], F.wood, { seg: 18, double: false })
    kit.cyl(root, [0.258, 0.258, 0.035], [KX, 0.1, KZ], F.iron, { seg: 18, cast: false })
    kit.cyl(root, [0.262, 0.262, 0.035], [KX, 0.46, KZ], F.iron, { seg: 18, cast: false })
    kit.cyl(root, [0.215, 0.215, 0.03], [KX, 0.6, KZ], F.woodD, { seg: 18 })
    S('bin', KX, 0.63, KZ)

    // —— 地面空位 ——
    S('floor', 1.35, 0.02, -0.45)
    S('floor', 0.3, 0.02, -0.5, { deep: true })
    S('floor', 1.45, 0.02, 0.55)
    S('floor', 1.15, 0.02, 1.3, { easy: true })
    S('floor', -1.25, 0.02, 0.55)
    S('floor', -1.15, 0.02, 1.42)
    S('floor', 0.45, 0.028, 1.3, { easy: true })

    return spots
  },
}

