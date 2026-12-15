// 卧室（甜品屋）：草莓香芋粉紫墙 + 奶油竖条纹，香芋墙裙顶上奶油滴；淡紫地毯地面。
// 后墙中间“千层蛋糕”大床（饼干层、奶油夹心、粉色蛋糕层、奶油床垫往下滴，圆点被子）+ 花边饼干大床头，
// 两边圆蛋糕床头柜（右边一盏小棒棒糖夜灯），床头上方小窗；右后角薄荷冰淇淋大衣柜；左后两块饼干小吊架；
// 左边一排巧克力排块矮柜（面朝房间）；前面蛋糕长凳、纸杯蛋糕软凳、糖果条纹小箱子（右前要矮：厨房左前从这里看过去）。
// 布局（俯视）：后墙 吊架 x[-1.9,-1.2] | 床头柜 -1.35 | 床 x[-1.0,0.5] z[-1.55,0.35] | 床头柜 0.85 | 衣柜 x[1.25,1.95]
const { C, PI, swirl, dripRow, cake, macaron, cupcake, cookieWall, chocoBar, backWall } = require('./candy')

module.exports = {
  id: 'bedroom',
  name: '卧室',
  style: { wall: '#F6D6F2', floor: '#F0DDF7', floorKind: 'plain', trim: C.cream },

  build: function (root, kit) {
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }

    backWall(root, { wains: C.taro, h: 0.8, drip: C.cream, stripe: C.cream, sw: 0.12 })

    // —— 大床（千层蛋糕） ——
    const BX = -0.25
    const BZ = -0.6
    cookieWall(root, 0.74, 0.06, [BX, 0.92, -1.6], C.taro, { n: 14 })
    cookieWall(root, 0.56, 0.03, [BX, 0.92, -1.53], C.cream, { n: 14, amp: 0.07 })
    ;[-0.3, 0, 0.3].forEach(function (d, i) {
      kit.sphere(root, 0.05, [BX + d, 1.12 - Math.abs(d) * 0.3, -1.49], i === 1 ? C.berry : C.lemon, { seg: 12 })
    })
    kit.box(root, [1.5, 0.18, 1.9], [BX, 0, BZ], C.biscuit, { r: 0.04 })
    kit.box(root, [1.52, 0.04, 1.92], [BX, 0.18, BZ], C.cream, { r: 0.02 })
    kit.box(root, [1.5, 0.14, 1.9], [BX, 0.22, BZ], C.pink, { r: 0.04 })
    kit.box(root, [1.44, 0.14, 1.84], [BX, 0.36, BZ], C.cream, { r: 0.06 })
    dripRow(root, BX - 0.7, BX + 0.7, 0.42, BZ + 0.93, C.cream, { size: 0.04, step: 0.16 })
    dripRow(kit.group(root, [BX - 0.73, 0, BZ], -PI / 2), -0.85, 0.85, 0.42, 0, C.cream, { size: 0.04, step: 0.17, shift: 2 })
    // 圆点被子（盖住床的前 2/3）
    kit.box(root, [1.5, 0.12, 1.24], [BX, 0.44, BZ + 0.3], C.berry, { r: 0.05 })
    ;[[-0.5, -0.15], [-0.1, 0.1], [0.3, -0.2], [0.55, 0.3], [-0.45, 0.45], [0.05, 0.6], [-0.2, -0.05]].forEach(function (d) {
      kit.cyl(root, [0.05, 0.05, 0.008], [BX + d[0], 0.56, BZ + 0.3 + d[1]], C.cream, { seg: 12, outline: false, cast: false })
    })
    kit.box(root, [1.52, 0.08, 0.22], [BX, 0.5, BZ - 0.32], C.cream, { r: 0.04 })
    // 枕头 + 一卷瑞士卷靠枕
    kit.box(root, [0.56, 0.16, 0.32], [BX - 0.35, 0.48, -1.3], C.cream, { r: 0.08, rot: [-0.25, 0.06, 0] })
    kit.box(root, [0.56, 0.16, 0.32], [BX + 0.35, 0.48, -1.3], C.cream, { r: 0.08, rot: [-0.25, -0.06, 0] })
    kit.cyl(root, [0.09, 0.09, 0.6], [BX, 0.6, -1.12], C.mint, { rot: [0, 0, PI / 2], center: true, seg: 16 })
    swirl(root, 0.085, [BX + 0.3, 0.6, -1.12], C.mint, C.cream, { rotY: PI / 2, t: 0.01, back: false, seg: 16 })
    swirl(root, 0.085, [BX - 0.3, 0.6, -1.12], C.mint, C.cream, { rotY: -PI / 2, t: 0.01, back: false, seg: 16 })
    S('bed', BX - 0.4, 0.56, BZ + 0.1, { easy: true })
    S('bed', BX + 0.38, 0.56, BZ + 0.05)
    S('bed', BX - 0.3, 0.56, BZ + 0.62, { easy: true })
    S('bed', BX + 0.38, 0.56, BZ + 0.6)

    // —— 床头上方小窗 + 香芋帘头 ——
    kit.windowPane(root, [BX, 1.86, -1.6], 0.76, 0.52, 'back', { frame: C.cream })
    kit.box(root, [0.96, 0.09, 0.08], [BX, 2.48, -1.53], C.taro, { r: 0.04 })
    dripRow(root, BX - 0.45, BX + 0.45, 2.49, -1.49, C.taro, { size: 0.035, step: 0.15 })
    S('sill', BX - 0.2, 1.8, -1.47, { deep: true, r: 0.17 })
    S('sill', BX + 0.2, 1.8, -1.47, { deep: true, r: 0.17 })

    // —— 两个圆蛋糕床头柜 + 小棒棒糖夜灯 ——
    ;[[-1.35, C.lemon], [0.85, C.mint]].forEach(function (n, i) {
      const top = cake(root, n[0], -1.3, 0.24, [[C.biscuit, 0.22], [C.cream, 0.04], [n[1], 0.2]], C.cream, { seg: 22 })
      S('nightstand', n[0] + (i ? -0.06 : 0.06), top, -1.22, { stand: true, r: 0.17 })
      if (i) {
        kit.cyl(root, [0.012, 0.012, 0.3], [n[0] + 0.14, top, -1.42], C.cream, { seg: 6 })
        swirl(root, 0.1, [n[0] + 0.14, top + 0.36, -1.42], C.lemon, C.berry, { rotY: -0.5, emissive: '#FFD86A', emissiveIntensity: 0.4, seg: 18 })
      }
    })

    // —— 左后：两块饼干小吊架 ——
    ;[1.3, 1.82].forEach(function (y, i) {
      kit.box(root, [0.7, 0.05, 0.26], [-1.55, y - 0.05, -1.47], C.biscuit, { r: 0.02 })
      dripRow(root, -1.88, -1.22, y - 0.04, -1.335, C.biscuit, { size: 0.03, step: 0.1, shift: i })
      ;[-1.82, -1.28].forEach(function (x) { kit.box(root, [0.04, 0.12, 0.14], [x, y - 0.17, -1.53], C.choco, { r: 0.012 }) })
      kit.books(root, [i ? -1.86 : -1.42, y, -1.47], 3, [C.berry, C.mint, C.lemon, C.taro], { h: 0.28, d: 0.2, shift: i })
    })
    S('shelf', -1.68, 1.3, -1.47, { deep: true, r: 0.17 })
    S('shelf', -1.42, 1.82, -1.47, { deep: true, r: 0.17 })

    // —— 右后角：薄荷冰淇淋大衣柜（奶油顶 + 一圈彩色糖珠） ——
    const WX = 1.6
    const WZ = -1.29
    kit.box(root, [0.7, 1.92, 0.58], [WX, 0.08, WZ], C.mintLight, { r: 0.05 })
    kit.box(root, [0.74, 0.08, 0.6], [WX, 0, WZ], C.choco, { r: 0.025 })
    ;[-1, 1].forEach(function (s) {
      kit.box(root, [0.31, 1.66, 0.03], [WX + s * 0.165, 0.18, -0.995], C.mint, { r: 0.04 })
      kit.sphere(root, 0.032, [WX + s * 0.05, 0.95, -0.965], C.berry, { seg: 10 })
    })
    kit.box(root, [0.78, 0.08, 0.64], [WX, 2.0, WZ], C.cream, { r: 0.035 })
    dripRow(root, WX - 0.38, WX + 0.38, 2.02, -0.965, C.cream, { size: 0.045, step: 0.13 })
    ;[-0.28, -0.14, 0, 0.14, 0.28].forEach(function (d, i) {
      kit.sphere(root, 0.032, [WX + d, 2.11, WZ + 0.22], [C.berry, C.lemon, C.taro, C.blue, C.peach][i], { seg: 8 })
    })
    S('wardrobe', WX, 2.08, WZ - 0.05, { deep: true, r: 0.2 })

    // —— 左边：巧克力排块矮柜（面朝房间 +x）——
    const dg = kit.group(root, [-1.75, 0, -0.1], PI / 2)
    kit.box(dg, [0.96, 0.7, 0.4], [0, 0.02, 0], C.choco, { r: 0.03 })
    chocoBar(dg, 0.86, 0.56, [0, 0.09, 0.2], 4, 2, C.choco, C.milk)
    kit.box(dg, [1.0, 0.06, 0.44], [0, 0.72, 0], C.cream, { r: 0.025 })
    dripRow(dg, -0.48, 0.48, 0.74, 0.225, C.cream, { size: 0.035, step: 0.14 })
    S('dresser', -1.75, 0.78, -0.42)
    S('dresser', -1.75, 0.78, 0.2, { easy: true })

    // —— 香芋地毯 + 床尾蛋糕长凳 ——
    kit.plane(root, [2.5, 1.3], [-0.2, 0.012, 0.88], C.taro, { round: true })
    kit.plane(root, [2.05, 0.98], [-0.2, 0.024, 0.88], C.taroLight, { round: true })
    ;[-0.68, 0.18].forEach(function (x) { kit.box(root, [0.1, 0.16, 0.3], [BX + x + 0.25, 0.024, 0.7], C.choco, { r: 0.02 }) })
    kit.box(root, [1.1, 0.16, 0.38], [BX, 0.17, 0.7], C.lemon, { r: 0.06 })
    kit.box(root, [1.12, 0.06, 0.4], [BX, 0.33, 0.7], C.cream, { r: 0.03 })
    dripRow(root, BX - 0.52, BX + 0.52, 0.34, 0.905, C.cream, { size: 0.035, step: 0.13 })
    S('bench', BX - 0.3, 0.39, 0.7, { stand: true })
    S('bench', BX + 0.3, 0.39, 0.7, { stand: true, easy: true })

    // —— 左前：纸杯蛋糕软凳；右前：糖果条纹小箱子（矮） ——
    const pt = cupcake(root, -1.4, 1.08, 0.26, 0.26, C.taro, C.cream, C.pink, { n: 12, fh: 0.07 })
    S('pouf', -1.4, pt, 1.08)
    const XX = 1.45
    const XZ = 0.35
    kit.box(root, [0.7, 0.4, 0.46], [XX, 0, XZ], C.cream, { r: 0.04 })
    for (let i = 0; i < 4; i++) kit.box(root, [0.08, 0.38, 0.47], [XX - 0.24 + i * 0.16, 0.01, XZ], C.berry, { r: 0.01, outline: false, cast: false })
    kit.box(root, [0.74, 0.07, 0.5], [XX, 0.4, XZ], C.berry, { r: 0.03 })
    kit.box(root, [0.1, 0.075, 0.52], [XX, 0.4, XZ], C.lemon, { r: 0.01 })
    S('chest', XX + 0.18, 0.47, XZ)

    // —— 右边（床右侧）一只马卡龙小墩：游戏镜头在左前方，这一片地面被床挡住，只能放高一点的位置 ——
    const mt = macaron(root, 1.2, 0, -0.45, 0.22, 0.34, C.berry, C.cream, { seg: 20 })
    S('stool', 1.2, mt, -0.45, { deep: true })

    // —— 地面空位 ——
    S('floor', -1.4, 0.02, 0.55, { easy: true })
    S('floor', -0.95, 0.02, 1.32)
    S('floor', 0.6, 0.03, 1.2)
    S('floor', 0.15, 0.03, 1.15)
    S('floor', 1.25, 0.02, 1.15)
    S('floor', 0.95, 0.02, 0.75)
    S('floor', -0.45, 0.03, 1.3)

    return spots
  },
}
