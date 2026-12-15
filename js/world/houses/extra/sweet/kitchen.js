// 厨房（甜品屋）：薄荷奶油条纹墙 + 华夫饼格子地砖。左后角“巧克力淋面”奶油冰箱，后墙粉色橱柜顶上淋巧克力，
// 冰淇淋旋涡抽油烟机，右后角三层蛋糕架，左墙饼干边吊架，中间一块“草莓夹心蛋糕”料理岛 + 两只蛋糕圆凳。
// 布局（俯视，x 向右、z 朝玩家）：
//   后墙：冰箱 x[-1.94,-1.16] | 橱柜 x[-1.1,1.1]（水槽 -0.55、灶台 0.55）| 蛋糕架 圆心(1.6,-1.15) r0.4
//   左墙：吊架 z[-0.75,0.35]；中间：料理岛 x[-0.8,0.5] z[0,0.6]；前排凳子、右前垃圾桶。
const { C, PI, arc, dripRow, dripRing, cake, cupcake, cookie, backWall, wallpaper } = require('./candy')

module.exports = {
  id: 'kitchen',
  name: '厨房',
  style: { wall: '#C8F2DC', floor: '#F6D095', floor2: '#EAB66E', floorKind: 'tile', trim: C.cream },

  build: function (root, kit) {
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }

    // —— 墙纸：后墙 + 左墙（左墙在整栋里是真墙）：粉墙裙 + 奶油滴边 + 奶油竖条纹 ——
    const paper = { wains: C.pink, h: 0.9, drip: C.cream, stripe: C.cream, sw: 0.14 }
    backWall(root, paper)
    wallpaper(kit.group(root, [-2, 0, 0], PI / 2), -1.6, 1.6, paper)

    // —— 冰箱（左后角）：奶油色箱体、粉色门、顶上淋巧克力往下滴 ——
    const FX = -1.55
    kit.box(root, [0.78, 1.8, 0.62], [FX, 0.06, -1.25], C.cream, { r: 0.1 })
    ;[[-0.3, -1.5], [0.3, -1.5], [-0.3, -1.0], [0.3, -1.0]].forEach(function (p) {
      kit.cyl(root, [0.035, 0.035, 0.06], [FX + p[0], 0, p[1]], C.choco, { seg: 10 })
    })
    kit.box(root, [0.7, 0.52, 0.04], [FX, 1.2, -0.93], C.pink, { r: 0.05 })
    kit.box(root, [0.7, 1.0, 0.04], [FX, 0.14, -0.93], C.pink, { r: 0.05 })
    kit.box(root, [0.05, 0.3, 0.05], [FX + 0.27, 1.26, -0.89], C.berryDeep, { r: 0.02 })
    kit.box(root, [0.05, 0.42, 0.05], [FX + 0.27, 0.62, -0.89], C.berryDeep, { r: 0.02 })
    kit.box(root, [0.84, 0.08, 0.68], [FX, 1.86, -1.25], C.choco, { r: 0.04 })
    dripRow(root, FX - 0.38, FX + 0.38, 1.88, -0.905, C.choco, { size: 0.05, step: 0.15 })
    dripRow(kit.group(root, [FX + 0.405, 0, -1.25], PI / 2), -0.3, 0.3, 1.88, 0, C.choco, { size: 0.05, step: 0.15, shift: 2 })
    S('fridge', FX - 0.17, 1.94, -1.25, { deep: true, r: 0.17 })
    S('fridge', FX + 0.18, 1.94, -1.25, { deep: true, r: 0.17 })

    // —— 后墙橱柜：粉色柜体、奶油门、巧克力台面往前滴 ——
    const TY = 0.82
    const TT = 0.9
    kit.box(root, [2.2, 0.08, 0.56], [0, 0, -1.3], C.choco, { r: 0.02, cast: false })
    kit.box(root, [0.25, 0.74, 0.58], [-0.975, 0.08, -1.29], C.pink, { r: 0.02 })
    kit.box(root, [0.6, 0.5, 0.58], [-0.55, 0.08, -1.29], C.pink, { r: 0.02 })
    kit.box(root, [1.35, 0.74, 0.58], [0.425, 0.08, -1.29], C.pink, { r: 0.02 })
    // 门板 + 小圆钮
    function door(cx, y0, w, h, knobX) {
      kit.box(root, [w, h, 0.03], [cx, y0, -0.985], C.cream, { r: 0.03 })
      kit.sphere(root, 0.028, [knobX, y0 + h - 0.09, -0.955], C.berryDeep, { seg: 10 })
    }
    door(-0.7, 0.14, 0.27, 0.6, -0.61)
    door(-0.4, 0.14, 0.27, 0.6, -0.49)
    door(-0.975, 0.14, 0.2, 0.6, -0.975)
    door(1.0, 0.14, 0.17, 0.6, 0.95)
    door(-0.08, 0.14, 0.3, 0.6, -0.02)
    // 烤箱（灶台下）：奶油门 + 巧克力圆窗 + 横把手
    kit.box(root, [0.6, 0.6, 0.03], [0.55, 0.14, -0.985], C.cream, { r: 0.03 })
    kit.cyl(root, [0.17, 0.17, 0.02], [0.55, 0.4, -0.965], C.choco, { rot: [PI / 2, 0, 0], center: true, seg: 22, cast: false })
    kit.cyl(root, [0.018, 0.018, 0.42], [0.55, 0.66, -0.94], C.berryDeep, { rot: [0, 0, PI / 2], center: true, seg: 10 })
    // 台面（水槽处留洞：拆四块）
    kit.box(root, [0.27, 0.08, 0.64], [-0.985, TY, -1.28], C.choco, { r: 0.02 })
    kit.box(root, [1.37, 0.08, 0.64], [0.415, TY, -1.28], C.choco, { r: 0.02 })
    kit.box(root, [0.6, 0.08, 0.14], [-0.55, TY, -1.53], C.choco, { r: 0.02 })
    kit.box(root, [0.6, 0.08, 0.1], [-0.55, TY, -1.01], C.choco, { r: 0.02 })
    dripRow(root, -1.1, 1.1, TY + 0.01, -0.955, C.choco, { size: 0.042, step: 0.17 })
    // 水槽盆 + 龙头
    kit.box(root, [0.58, 0.04, 0.36], [-0.55, 0.62, -1.27], C.cream, { r: 0.01 })
    kit.box(root, [0.02, 0.24, 0.38], [-0.84, 0.62, -1.27], C.cream, { r: 0.006 })
    kit.box(root, [0.02, 0.24, 0.38], [-0.26, 0.62, -1.27], C.cream, { r: 0.006 })
    kit.box(root, [0.6, 0.24, 0.02], [-0.55, 0.62, -1.08], C.cream, { r: 0.006 })
    kit.cyl(root, [0.03, 0.03, 0.006], [-0.42, 0.66, -1.35], C.milk, { seg: 10, cast: false })
    kit.cyl(root, [0.035, 0.035, 0.16], [-0.55, TT, -1.52], C.cream, { seg: 12 })
    arc(root, 0.08, 0.025, PI, [-0.55, TT + 0.16, -1.44], C.cream, { rot: [0, PI / 2, 0], seg: 10 })
    kit.sphere(root, 0.035, [-0.68, TT + 0.04, -1.52], C.berry, { seg: 10 })
    S('sink', -0.55, 0.66, -1.24, { deep: true, stand: true, r: 0.17 })
    S('counter', -0.985, TT, -1.2, { stand: true, r: 0.17 })
    S('counter', -0.02, TT, -1.18, { easy: true })

    // —— 灶台 ——
    kit.box(root, [0.64, 0.02, 0.48], [0.55, TT, -1.28], C.milk, { r: 0.01 })
    ;[[-0.17, -0.11], [0.17, -0.11], [-0.17, 0.13], [0.17, 0.13]].forEach(function (p, i) {
      kit.cyl(root, [0.09, 0.09, 0.012], [0.55 + p[0], TT + 0.02, -1.28 + p[1]], C.choco, { seg: 16, cast: false })
      if (i === 1) kit.cyl(root, [0.045, 0.045, 0.014], [0.55 + p[0], TT + 0.02, -1.28 + p[1]], C.peach, { seg: 12, cast: false, emissive: '#FF8A5A', emissiveIntensity: 0.5 })
    })
    S('stove', 0.37, TT + 0.03, -1.17)
    S('stove', 0.73, TT + 0.03, -1.17)

    // —— 冰淇淋旋涡抽油烟机 ——
    ;[[0.36, 0.3, 1.58], [0.29, 0.22, 1.7], [0.21, 0.13, 1.82]].forEach(function (l, i) {
      kit.cyl(root, [l[0], l[1], 0.13], [0.55, l[2], -1.32], i % 2 ? C.pink : C.cream, { seg: 24 })
    })
    kit.cyl(root, [0.09, 0.09, 0.85], [0.55, 1.95, -1.42], C.cream, { seg: 14 })

    // —— 窗（水槽上方）+ 粉色滴边帘头 ——
    kit.windowPane(root, [-0.55, 1.3, -1.6], 0.74, 0.7, 'back', { frame: C.cream })
    kit.box(root, [0.98, 0.1, 0.08], [-0.55, 2.08, -1.53], C.berry, { r: 0.04 })
    dripRow(root, -1.0, -0.1, 2.09, -1.49, C.berry, { size: 0.04, step: 0.15 })
    S('sill', -0.75, 1.24, -1.47, { deep: true, r: 0.17 })
    S('sill', -0.36, 1.24, -1.47, { r: 0.17 })

    // —— 右后角三层蛋糕架 ——
    const KX = 1.6
    const KZ = -1.18
    kit.cyl(root, [0.3, 0.3, 0.06], [KX, 0, KZ], C.choco, { seg: 22 })
    kit.cyl(root, [0.04, 0.04, 1.86], [KX, 0.06, KZ], C.cream, { seg: 10 })
    const tiers = [[0.38, 0.5], [0.32, 1.1], [0.26, 1.66]]
    tiers.forEach(function (t, i) {
      const top = cookie(root, KX, t[1], KZ, t[0], 0.04, i % 2 ? C.pink : C.biscuit)
      dripRing(root, KX, KZ, t[0] * 0.93, top - 0.01, i % 2 ? C.berry : C.cream, { size: 0.03, n: 14 })
      t.push(top)
    })
    kit.sphere(root, 0.07, [KX, 1.98, KZ], C.berry, { seg: 12 })
    S('shelf', KX + 0.06, tiers[0][2], KZ + 0.24, { easy: true, r: 0.17 })
    S('shelf', KX + 0.06, tiers[1][2], KZ + 0.2, { r: 0.17 })
    S('shelf', KX + 0.04, tiers[2][2], KZ + 0.15, { deep: true, r: 0.17 })

    // —— 左墙饼干边吊架 + 糖果罐 ——
    ;[1.0, 1.48].forEach(function (y, i) {
      kit.box(root, [0.3, 0.05, 1.1], [-1.84, y, -0.2], C.biscuit, { r: 0.02 })
      dripRow(kit.group(root, [-1.69, 0, -0.2], PI / 2), -0.52, 0.52, y + 0.01, 0, C.cream, { size: 0.03, step: 0.13, shift: i })
      ;[[-1.86, 0.06], [-1.86, -0.68]].forEach(function (b) {
        kit.box(root, [0.18, 0.12, 0.04], [b[0] + 0.05, y - 0.12, b[1] + 0.01], C.choco, { r: 0.015 })
      })
      // 糖果罐：矮胖圆罐 + 彩色盖子
      const jx = -1.84
      const jz = i ? 0.2 : -0.62
      kit.cyl(root, [0.09, 0.09, 0.2], [jx, y + 0.05, jz], C.mintLight, { seg: 16 })
      kit.cyl(root, [0.1, 0.1, 0.04], [jx, y + 0.25, jz], i ? C.taro : C.berry, { seg: 16 })
      kit.sphere(root, 0.035, [jx, y + 0.31, jz], i ? C.taro : C.berry, { seg: 10 })
    })
    S('shelf', -1.82, 1.05, 0.12, { r: 0.17 })
    S('shelf', -1.82, 1.05, -0.26, { r: 0.17 })
    S('shelf', -1.82, 1.53, -0.2, { deep: true, r: 0.17 })
    S('shelf', -1.82, 1.53, -0.6, { r: 0.17 })

    // —— 中间料理岛：一块“草莓夹心蛋糕”（巧克力底座、饼干层、奶油夹心、粉色蛋糕层、奶油顶往下滴） ——
    const IX = -0.15
    const IZ = 0.3
    kit.box(root, [1.24, 0.06, 0.54], [IX, 0, IZ], C.choco, { r: 0.02, cast: false })
    kit.box(root, [1.3, 0.34, 0.6], [IX, 0.06, IZ], C.biscuit, { r: 0.03 })
    kit.box(root, [1.32, 0.06, 0.62], [IX, 0.4, IZ], C.cream, { r: 0.03 })
    kit.box(root, [1.3, 0.32, 0.6], [IX, 0.46, IZ], C.pink, { r: 0.03 })
    kit.box(root, [1.36, 0.07, 0.66], [IX, 0.78, IZ], C.cream, { r: 0.03 })
    dripRow(root, IX - 0.66, IX + 0.66, 0.8, IZ + 0.335, C.cream, { size: 0.045, step: 0.16 })
    dripRow(kit.group(root, [IX + 0.685, 0, IZ], PI / 2), -0.3, 0.3, 0.8, 0, C.cream, { size: 0.045, step: 0.16, shift: 3 })
    S('table', IX - 0.42, 0.85, IZ, { easy: true })
    S('table', IX, 0.85, IZ + 0.04)
    S('table', IX + 0.42, 0.85, IZ, { easy: true })

    // —— 两只蛋糕圆凳 ——
    ;[[-0.62, 1.0, C.pink], [0.3, 1.02, C.mint]].forEach(function (s, i) {
      const top = cake(root, s[0], s[1], 0.2, [[C.biscuit, 0.18], [C.cream, 0.04], [s[2], 0.15]], C.cream, { seg: 20 })
      S('stool', s[0], top, s[1], { easy: i === 0 })
    })

    // —— 前面一块华夫纹地垫（橱柜前） ——
    kit.plane(root, [1.5, 0.5], [-0.2, 0.002, -0.62], C.berry, { r: 0.04 })
    for (let i = 0; i < 5; i++) {
      kit.box(root, [0.24, 0.012, 0.36], [-0.8 + i * 0.3, 0.014, -0.62], C.pink, { r: 0.01, outline: false, cast: false })
    }
    S('floor', 0.35, 0.03, -0.62)

    // —— 右前纸杯蛋糕垃圾桶 ——
    const binTop = cupcake(root, 1.68, 1.18, 0.18, 0.38, C.mint, C.cream, C.berry, { n: 10, fh: 0.06 })
    S('bin', 1.68, binTop, 1.18, { r: 0.17 })

    // —— 地面空位 ——
    S('floor', -1.45, 0.02, 1.05, { easy: true })
    S('floor', -1.55, 0.02, 0.55)
    S('floor', 1.0, 0.02, 0.15)
    S('floor', 1.15, 0.02, 0.85)
    S('floor', -0.15, 0.02, 1.3)
    S('floor', 1.55, 0.02, -0.38, { deep: true })
    S('floor', 0.95, 0.02, -0.55)

    return spots
  },
}
