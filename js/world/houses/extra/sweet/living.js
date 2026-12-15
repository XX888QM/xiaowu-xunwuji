// 客厅（甜品屋）：草莓奶油粉墙 + 奶油/草莓圆点，奶油墙裙顶上淋巧克力；巧克力块地砖。
// 左后“千层蛋糕”书架，右后薄荷马卡龙沙发（扶手是两卷瑞士卷），中间棒棒糖落地灯、墙上甜甜圈挂饰，
// 前面饼干形茶几压在薄荷条纹地毯上，左前香芋马卡龙墩、右前纸杯蛋糕软凳。
// 布局（俯视）：后墙 书架 x[-1.95,-0.7] | 灯 x-0.34 | 沙发 x[0.05,1.95] z[-1.58,-0.86]（窗在沙发右半上方）
const { C, PI, swirl, dripRow, dripRing, macaron, cupcake, cookieTable, backWall } = require('./candy')

module.exports = {
  id: 'living',
  name: '客厅',
  style: { wall: '#FFD3E0', floor: '#C99470', floor2: '#B98260', floorKind: 'tile', trim: C.cream },

  build: function (root, kit) {
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }

    backWall(root, { wains: C.cream, h: 0.85, drip: C.milk, dot: C.cream, dot2: C.berry })

    // —— 左后：千层蛋糕书架（巧克力侧板、粉色背板、奶油隔板、顶上奶油往下滴） ——
    const x0 = -1.95
    const x1 = -0.7
    const cx = (x0 + x1) / 2
    const sz = -1.39
    kit.box(root, [x1 - x0, 2.2, 0.03], [cx, 0.06, -1.585], C.pink, { r: 0.004 })
    kit.box(root, [x1 - x0, 0.07, 0.4], [cx, 0, sz], C.choco, { r: 0.02 })
    ;[x0 + 0.035, x1 - 0.035].forEach(function (x) {
      kit.box(root, [0.07, 2.2, 0.4], [x, 0.06, sz], C.choco, { r: 0.025 })
    })
    const levels = [0.12, 0.64, 1.16, 1.68]
    levels.forEach(function (top) {
      kit.box(root, [x1 - x0 - 0.1, 0.05, 0.38], [cx, top - 0.05, sz], C.cream, { r: 0.015 })
    })
    kit.box(root, [x1 - x0 + 0.06, 0.08, 0.44], [cx, 2.26, sz], C.cream, { r: 0.03 })
    dripRow(root, x0 - 0.02, x1 + 0.02, 2.28, sz + 0.225, C.cream, { size: 0.045, step: 0.15 })
    ;[-0.4, -0.2, 0, 0.2, 0.4].forEach(function (d, i) {
      kit.sphere(root, 0.035, [cx + d, 2.37, sz + 0.12], i % 2 ? C.mint : C.berry, { seg: 10 })
    })
    const bookC = [C.berry, C.mint, C.lemon, C.taro, C.blue, C.peach]
    levels.forEach(function (top, i) {
      kit.books(root, [x0 + 0.09, top, sz + 0.02], i === 3 ? 4 : 3, bookC, { shift: i * 2, h: 0.34, d: 0.24 })
      // 右侧板会挡住紧挨着它的东西（镜头在右前方），右边那个位置离侧板留 0.25
      if (i < 3) {
        S('shelf', x0 + 0.55, top, sz + 0.02, { deep: i === 2 })
        S('shelf', x0 + 0.94, top, sz + 0.02, { deep: i === 0 })
      } else {
        S('shelf', x0 + 0.75, top, sz + 0.02, { deep: true })
      }
    })
    S('shelf', cx, 2.34, sz, { deep: true })

    // —— 棒棒糖落地灯 ——
    kit.cyl(root, [0.15, 0.17, 0.05], [-0.34, 0, -1.3], C.choco, { seg: 16 })
    kit.cyl(root, [0.025, 0.025, 1.55], [-0.34, 0.05, -1.3], C.cream, { seg: 8 })
    swirl(root, 0.26, [-0.34, 1.82, -1.3], C.lemon, C.berry, { rotY: 0.35, emissive: '#FFD86A', emissiveIntensity: 0.35 })

    // —— 墙上甜甜圈挂饰 ——
    kit.torus(root, 0.2, 0.085, [0.45, 1.55, -1.52], C.biscuit)
    kit.torus(root, 0.2, 0.06, [0.45, 1.55, -1.47], C.berry, { scale: [1, 1, 0.8] })
    ;[[0.3, 1.62, C.cream], [0.57, 1.7, C.lemon], [0.62, 1.46, C.mint], [0.32, 1.42, C.cream]].forEach(function (d) {
      kit.box(root, [0.05, 0.016, 0.016], [d[0], d[1], -1.415], d[2], { r: 0.006, rot: [0, 0, d[0] * 4], outline: false, cast: false })
    })

    // —— 窗（沙发右半上方）+ 草莓帘头 ——
    kit.windowPane(root, [1.28, 1.25, -1.6], 0.7, 0.68, 'back', { frame: C.cream })
    kit.box(root, [0.92, 0.1, 0.08], [1.28, 2.03, -1.53], C.berry, { r: 0.04 })
    dripRow(root, 0.84, 1.72, 2.04, -1.49, C.berry, { size: 0.04, step: 0.15, shift: 1 })
    S('sill', 1.1, 1.19, -1.47, { deep: true, r: 0.17 })
    S('sill', 1.46, 1.19, -1.47, { r: 0.17 })

    // —— 薄荷马卡龙沙发：壳色底座 + 奶油夹心线 + 坐垫，扶手是两卷瑞士卷 ——
    const SX = 1.0
    kit.box(root, [1.9, 0.22, 0.72], [SX, 0.05, -1.22], C.mint, { r: 0.08 })
    kit.box(root, [1.86, 0.06, 0.74], [SX, 0.25, -1.22], C.cream, { r: 0.03 })
    kit.box(root, [1.6, 0.66, 0.24], [SX, 0.27, -1.47], C.mint, { r: 0.1 })
    kit.box(root, [1.56, 0.05, 0.26], [SX, 0.62, -1.47], C.cream, { r: 0.025 })
    ;[-0.6, -0.3, 0, 0.3, 0.6].forEach(function (d) {
      kit.sphere(root, 0.04, [SX + d, 0.95, -1.45], C.cream, { seg: 10 })
    })
    kit.box(root, [0.58, 0.16, 0.6], [SX - 0.3, 0.3, -1.12], C.mintLight, { r: 0.06 })
    kit.box(root, [0.58, 0.16, 0.6], [SX + 0.3, 0.3, -1.12], C.mintLight, { r: 0.06 })
    // 瑞士卷扶手：躺着的饼干色圆柱，前端一面奶油螺旋
    ;[SX - 0.77, SX + 0.77].forEach(function (x) {
      kit.cyl(root, [0.18, 0.18, 0.74], [x, 0.4, -1.22], C.biscuit, { rot: [PI / 2, 0, 0], center: true, seg: 22 })
      swirl(root, 0.17, [x, 0.4, -0.85], C.biscuit, C.cream, { t: 0.02, back: false, seg: 22 })
    })
    // 两个圆鼓鼓的小马卡龙靠垫
    kit.sphere(root, 1, [SX - 0.45, 0.66, -1.3], C.berry, { scale: [0.2, 0.2, 0.08], rot: [-0.25, 0.15, 0], seg: 18 })
    kit.sphere(root, 1, [SX + 0.48, 0.66, -1.3], C.lemon, { scale: [0.19, 0.19, 0.08], rot: [-0.25, -0.15, 0], seg: 18 })
    S('sofa', SX - 0.4, 0.46, -1.06, { easy: true })
    S('sofa', SX, 0.46, -1.02)
    S('sofa', SX + 0.4, 0.46, -1.06, { easy: true })
    S('sofa', SX - 0.77, 0.58, -1.08, { stand: true, r: 0.17 })

    // —— 薄荷条纹地毯 + 饼干茶几 ——
    kit.plane(root, [2.1, 1.4], [-0.35, 0.012, 0.32], C.mint, { r: 0.05 })
    for (let i = 0; i < 5; i++) {
      kit.box(root, [0.2, 0.012, 1.36], [-1.15 + i * 0.4, 0.016, 0.32], C.cream, { r: 0.004, outline: false, cast: false })
    }
    const ct = cookieTable(root, -0.3, 0.28, 0.62, 0.42, null, { legs: 4, n: 14 })
    kit.cyl(root, [0.05, 0.05, 0.006], [-0.62, ct - 0.002, 0.5], C.biscuitDeep, { seg: 10, outline: false, cast: false })
    ;[[-0.3, 0.28], [0.05, 0.42], [-0.62, 0.05], [0.1, -0.05], [-0.35, 0.72], [-0.3, -0.18]].forEach(function (d) {
      kit.cyl(root, [0.03, 0.03, 0.006], [d[0], ct - 0.002, d[1]], C.biscuitDeep, { seg: 10, outline: false, cast: false })
    })
    S('table', -0.5, ct, 0.16, { easy: true })
    S('table', -0.08, ct, 0.12)
    S('table', -0.3, ct, 0.52)

    // —— 左前：香芋马卡龙墩；右前：纸杯蛋糕软凳 ——
    const mt = macaron(root, -1.48, 0.024, 0.95, 0.32, 0.38, C.taro, C.cream)
    S('cushion', -1.48, mt, 0.95)
    const pt = cupcake(root, 1.35, 0.8, 0.3, 0.28, C.berry, C.cream, C.cream, { n: 14, fh: 0.08 })
    dripRing(root, 1.35, 0.8, 0.3, 0.29, C.cream, { n: 12, size: 0.035 })
    S('pouf', 1.35, pt, 0.8, { easy: true })

    // —— 地面空位 ——
    S('floor', -1.6, 0.02, -0.68, { deep: true })
    S('floor', 0.45, 0.02, -0.55)
    S('floor', 1.6, 0.02, -0.15)
    S('floor', 0.7, 0.02, 0.45)
    S('floor', 0.35, 0.03, 1.2)
    S('floor', -0.9, 0.02, 1.25, { easy: true })
    S('floor', -1.62, 0.02, 0.15)
    S('floor', 1.7, 0.02, 1.35)

    return spots
  },
}
