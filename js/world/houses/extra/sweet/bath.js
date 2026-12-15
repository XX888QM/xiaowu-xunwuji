// 浴室（甜品屋）：奶油黄墙 + 薄荷圆点，薄荷墙裙顶上奶油滴；奶油/薄荷格子地砖。
// 右后“焦糖布丁”椭圆浴缸（顶上焦糖往下滴、一堆奶油泡泡、拐杖糖龙头），上方两块饼干置物架；
// 中后纸杯蛋糕立柱洗手台 + 花边饼干圆镜；左后粉色马桶 + 小窗；右前香芋洗衣机、纸杯蛋糕脏衣篓；
// 左前闪电泡芙长凳，中间小蛋糕凳、圆点浴室垫。
// 布局（俯视）：后墙 马桶 x[-1.8,-1.2] | 洗手台 x[-0.91,-0.19] | 浴缸 椭圆心(1.05,-1.12) 半轴 0.85×0.46
const { C, PI, arc, dripRow, dripRing, cake, cupcake, cookieWall, backWall } = require('./candy')

module.exports = {
  id: 'bath',
  name: '浴室',
  style: { wall: '#FFEFB5', floor: '#FFF7EC', floor2: '#CBF6E2', floorKind: 'tile', trim: C.cream },

  build: function (root, kit) {
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }

    backWall(root, { wains: C.mint, h: 0.95, drip: C.cream, dot: C.mint, dot2: C.peach })

    // —— 左后：马桶 + 小窗 ——
    const TX = -1.5
    kit.cyl(root, [0.2, 0.24, 0.38], [TX, 0, -1.08], C.cream, { seg: 20 })
    kit.cyl(root, [0.27, 0.27, 0.05], [TX, 0.38, -1.08], C.pink, { seg: 22 })
    kit.box(root, [0.52, 0.44, 0.22], [TX, 0.33, -1.46], C.pink, { r: 0.07 })
    kit.box(root, [0.56, 0.05, 0.26], [TX, 0.77, -1.46], C.cream, { r: 0.02 })
    kit.sphere(root, 0.035, [TX + 0.16, 0.65, -1.34], C.lemon, { seg: 10 })
    S('toilet', TX, 0.43, -1.02)
    S('toilet', TX - 0.04, 0.82, -1.46, { deep: true, r: 0.17 })
    kit.windowPane(root, [TX, 1.45, -1.6], 0.6, 0.6, 'back', { frame: C.cream })
    kit.box(root, [0.8, 0.09, 0.08], [TX, 2.15, -1.53], C.mint, { r: 0.04 })
    dripRow(root, TX - 0.36, TX + 0.36, 2.16, -1.49, C.mint, { size: 0.035, step: 0.14 })
    S('sill', TX - 0.19, 1.39, -1.47, { deep: true, r: 0.17 })
    S('sill', TX + 0.19, 1.39, -1.47, { r: 0.17 })

    // —— 中后：纸杯蛋糕立柱洗手台 + 饼干圆镜 ——
    const WX = -0.55
    const WZ = -1.32
    cupcake(root, WX, WZ, 0.2, 0.62, C.mint, C.cream, null, { n: 10, frost: false })
    kit.box(root, [0.74, 0.24, 0.5], [WX, 0.62, WZ], C.cream, { r: 0.08 })
    kit.plane(root, [0.36, 0.26], [WX, 0.861, WZ + 0.02], C.blue, { round: true, outline: false })
    kit.cyl(root, [0.025, 0.025, 0.18], [WX, 0.86, -1.54], C.red, { seg: 10 })
    arc(root, 0.07, 0.025, PI, [WX, 1.04, -1.47], C.red, { rot: [0, PI / 2, 0], seg: 10 })
    kit.sphere(root, 0.03, [WX - 0.14, 0.9, -1.52], C.berry, { seg: 10 })
    kit.sphere(root, 0.03, [WX + 0.14, 0.9, -1.52], C.blue, { seg: 10 })
    S('sink', WX - 0.27, 0.86, -1.24, { easy: true, r: 0.17 })
    S('sink', WX + 0.27, 0.86, -1.24, { r: 0.17 })
    cookieWall(root, 0.33, 0.03, [WX, 1.52, -1.59], C.biscuit, { n: 14 })
    kit.cyl(root, [0.24, 0.24, 0.02], [WX, 1.52, -1.54], C.blue, { rot: [PI / 2, 0, 0], center: true, seg: 28, emissive: '#BFE8FF', emissiveIntensity: 0.25, cast: false })
    kit.box(root, [0.05, 0.24, 0.01], [WX - 0.08, 1.45, -1.525], C.cream, { rot: [0, 0, -0.6], outline: false, cast: false })

    // —— 右后：焦糖布丁椭圆浴缸 ——
    const BX = 1.05
    const BZ = -1.12
    ;[[-0.6, -1.4], [0.6, -1.4], [-0.6, -0.84], [0.6, -0.84]].forEach(function (p) {
      kit.sphere(root, 0.06, [BX + p[0], 0.05, p[1]], C.milk, { seg: 10 })
    })
    kit.cyl(root, [1, 1, 0.48], [BX, 0.04, BZ], C.lemon, { scale: [0.85, 1, 0.46], seg: 32 })
    kit.cyl(root, [1, 1, 0.07], [BX, 0.5, BZ], C.biscuitDeep, { scale: [0.87, 1, 0.48], seg: 32 })
    const dg = kit.group(root, [BX, 0, BZ], 0)
    dg.scale.set(1.74, 1, 0.96)
    dripRing(dg, 0, 0, 0.5, 0.53, C.biscuitDeep, { n: 22, size: 0.038 })
    kit.cyl(root, [1, 1, 0.012], [BX, 0.565, BZ], C.blue, { scale: [0.73, 1, 0.35], seg: 32, outline: false, emissive: '#9ED4FF', emissiveIntensity: 0.15 })
    // 奶油泡泡：堆在右端和后沿，中间留给物品
    ;[[1.82, 0.66, -1.15, 0.12], [1.78, 0.74, -0.98, 0.08], [1.85, 0.62, -1.32, 0.09], [1.66, 0.78, -1.2, 0.07],
      [1.2, 0.62, -1.44, 0.08], [0.9, 0.63, -1.45, 0.09], [0.62, 0.62, -1.42, 0.07], [0.42, 0.64, -1.3, 0.08], [1.05, 0.72, -1.47, 0.06],
    ].forEach(function (b, i) {
      kit.sphere(root, b[3], [b[0], b[1], b[2]], i % 3 ? C.cream : C.pink, { seg: 12 })
    })
    S('tub', 0.62, 0.577, -1.04, { easy: true })
    S('tub', 1.02, 0.577, -1.04)
    S('tub', 1.42, 0.577, -1.02)
    S('tub', 1.72, 0.57, -0.72, { deep: true, r: 0.17 })
    // 拐杖糖龙头（红白相间，从墙里伸出来弯向浴缸）
    ;[0, 1, 2, 3].forEach(function (i) {
      kit.cyl(root, [0.035, 0.035, 0.12], [0.45, 0.62 + i * 0.12, -1.55], i % 2 ? C.red : C.cream, { seg: 10 })
    })
    arc(root, 0.1, 0.035, PI, [0.55, 1.1, -1.55], C.red, { seg: 12 })

    // —— 浴缸上方两块饼干置物架 + 小罐子 ——
    ;[1.3, 1.82].forEach(function (y, i) {
      kit.box(root, [1.0, 0.05, 0.26], [1.05, y - 0.05, -1.47], C.biscuit, { r: 0.02 })
      dripRow(root, 0.57, 1.53, y - 0.04, -1.335, C.biscuit, { size: 0.03, step: 0.1, shift: i })
      ;[0.65, 1.45].forEach(function (x) { kit.box(root, [0.04, 0.12, 0.14], [x, y - 0.17, -1.53], C.choco, { r: 0.012 }) })
      const jx = i ? 1.4 : 0.7
      kit.cyl(root, [0.08, 0.08, 0.2], [jx, y, -1.47], i ? C.taroLight : C.mintLight, { seg: 16 })
      kit.cyl(root, [0.09, 0.09, 0.04], [jx, y + 0.2, -1.47], i ? C.taro : C.berry, { seg: 16 })
    })
    S('shelf', 1.05, 1.3, -1.47, { r: 0.17 })
    S('shelf', 1.42, 1.3, -1.47, { deep: true, r: 0.17 })
    S('shelf', 0.85, 1.82, -1.47, { deep: true, r: 0.17 })

    // —— 圆点浴室垫（浴缸前） ——
    kit.plane(root, [1.4, 0.62], [0.75, 0.012, -0.36], C.pink, { round: true })
    ;[[0.3, -0.42], [0.6, -0.25], [0.95, -0.48], [1.2, -0.3], [0.75, -0.55]].forEach(function (d) {
      kit.cyl(root, [0.05, 0.05, 0.006], [d[0], 0.024, d[1]], C.cream, { seg: 12, outline: false, cast: false })
    })

    // —— 右前：香芋洗衣机 + 纸杯蛋糕脏衣篓 ——
    const MX = 1.62
    const MZ = 0.32
    kit.box(root, [0.62, 0.8, 0.6], [MX, 0.02, MZ], C.taroLight, { r: 0.08 })
    kit.box(root, [0.64, 0.05, 0.62], [MX, 0.8, MZ], C.taro, { r: 0.02 })
    kit.torus(root, 0.19, 0.05, [MX, 0.38, MZ + 0.31], C.taro)
    kit.cyl(root, [0.16, 0.16, 0.02], [MX, 0.38, MZ + 0.3], C.blue, { rot: [PI / 2, 0, 0], center: true, seg: 22, cast: false })
    ;[-0.18, -0.08].forEach(function (d, i) {
      kit.cyl(root, [0.03, 0.03, 0.02], [MX + d, 0.7, MZ + 0.31], i ? C.berry : C.mint, { rot: [PI / 2, 0, 0], center: true, seg: 10 })
    })
    S('washer', MX, 0.85, MZ, { easy: true })
    const ht = cupcake(root, 1.66, 1.2, 0.2, 0.42, C.berry, C.cream, C.mintLight, { n: 12, fh: 0.06 })
    S('hamper', 1.66, ht, 1.2, { r: 0.17 })

    // —— 中间小蛋糕凳 ——
    const st = cake(root, 0.6, 0.32, 0.18, [[C.mint, 0.16], [C.cream, 0.04], [C.mint, 0.14]], C.cream, { seg: 20 })
    S('stool', 0.6, st, 0.32)

    // —— 左前：闪电泡芙长凳（饼干色长条 + 巧克力淋面 + 奶油细线） ——
    ;[-1.6, -0.8].forEach(function (x) { kit.box(root, [0.08, 0.18, 0.26], [x, 0, 0.82], C.choco, { r: 0.02 }) })
    kit.box(root, [1.08, 0.2, 0.36], [-1.2, 0.17, 0.82], C.biscuit, { r: 0.09 })
    kit.box(root, [1.02, 0.05, 0.32], [-1.2, 0.36, 0.82], C.choco, { r: 0.02 })
    for (let i = 0; i < 7; i++) {
      kit.box(root, [0.1, 0.006, 0.03], [-1.62 + i * 0.14, 0.41, 0.82 + (i % 2 ? 0.05 : -0.05)], C.cream, { r: 0, rot: i % 2 ? 0.6 : -0.6, outline: false, cast: false })
    }
    S('bench', -1.45, 0.41, 0.82, { stand: true })
    S('bench', -0.95, 0.41, 0.82, { stand: true, easy: true })

    // —— 地面空位 ——
    S('floor', -1.62, 0.02, -0.45, { deep: true })
    S('floor', -0.75, 0.02, -0.62)
    S('floor', 0.3, 0.03, -0.38)
    S('floor', 1.75, 0.02, -0.4)
    S('floor', -0.05, 0.02, 0.35)
    S('floor', -0.4, 0.02, 1.25, { easy: true })
    S('floor', 0.55, 0.02, 1.2)
    S('floor', 1.1, 0.02, 0.8, { stand: true })
    S('floor', -1.7, 0.02, 0.15)

    return spots
  },
}
