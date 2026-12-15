// 书房（甜品屋）：香芋紫墙 + 细条纹，深香芋墙裙顶上奶油滴；奶油/黄油格子地砖。
// 左后“巧克力排块”高柜（下面巧克力格门、上面两层开放格），后墙中间威化饼书桌（腿是巧克力棒）+ 窗 + 蛋糕圆凳，
// 右后三层蛋糕抽屉柜 + 上方两块饼干吊架，右前香芋奶油泡芙扶手椅 + 马卡龙脚凳，左前条纹地毯、软糖坐垫、饼干小圆桌。
// 布局（俯视）：后墙 高柜 x[-1.95,-1.0] | 书桌 x[-0.85,0.55] z[-1.58,-0.94] | 抽屉柜 x[0.8,1.95]
//   前部只放矮东西（左前要矮：客厅右前的位置从这里看过去）。
const { C, PI, dripRow, dripRing, cake, macaron, cookieTable, chocoBar, backWall } = require('./candy')

module.exports = {
  id: 'study',
  name: '书房',
  style: { wall: '#E0CFFA', floor: '#FFF7EC', floor2: '#FFE7A8', floorKind: 'tile', trim: C.cream },

  build: function (root, kit) {
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }

    backWall(root, { wains: C.taroDeep, h: 0.8, drip: C.cream, stripe: C.taroLight, sw: 0.07 })

    // —— 左后：巧克力排块高柜 ——
    const cx = -1.475
    const cz = -1.36
    // 下半截巧克力格门（到 0.9），上面两层开放格各高 ~0.5（贴纸 0.41 高，顶板的滴不挡脸）
    kit.box(root, [0.95, 0.9, 0.44], [cx, 0, cz], C.choco, { r: 0.03 })
    chocoBar(root, 0.42, 0.74, [cx - 0.225, 0.08, cz + 0.22], 2, 3, C.choco, C.milk)
    chocoBar(root, 0.42, 0.74, [cx + 0.225, 0.08, cz + 0.22], 2, 3, C.choco, C.milk)
    kit.sphere(root, 0.03, [cx - 0.05, 0.5, cz + 0.29], C.cream, { seg: 10 })
    kit.sphere(root, 0.03, [cx + 0.05, 0.5, cz + 0.29], C.cream, { seg: 10 })
    kit.box(root, [0.95, 1.12, 0.03], [cx, 0.9, -1.585], C.milk, { r: 0.004 })
    ;[-1.92, -1.03].forEach(function (x) { kit.box(root, [0.06, 1.12, 0.44], [x, 0.9, cz], C.choco, { r: 0.02 }) })
    kit.box(root, [0.86, 0.05, 0.42], [cx, 1.4, cz], C.choco, { r: 0.015 })
    kit.box(root, [1.01, 0.08, 0.48], [cx, 2.02, cz], C.cream, { r: 0.03 })
    dripRow(root, cx - 0.5, cx + 0.5, 2.04, cz + 0.245, C.cream, { size: 0.035, step: 0.14 })
    const bookC = [C.berry, C.mint, C.lemon, C.blue, C.peach, C.taro]
    kit.books(root, [-1.32, 1.45, cz + 0.02], 4, bookC, { h: 0.34, d: 0.26, shift: 3 })
    // 右侧板会挡住紧挨着它的东西（镜头在右前方），右边那个位置离侧板留 0.29
    S('shelf', -1.71, 0.9, cz + 0.04)
    S('shelf', -1.32, 0.9, cz + 0.04, { easy: true })
    S('shelf', -1.62, 1.45, cz + 0.04, { deep: true })
    S('shelf', cx, 2.1, cz, { deep: true })

    // —— 威化饼书桌：三层夹心桌面 + 巧克力棒桌腿 + 巧克力排块抽屉 ——
    const DX = -0.15
    const DZ = -1.26
    ;[[-0.62, -0.28], [0.62, -0.28], [-0.62, 0.26], [0.62, 0.26]].forEach(function (p) {
      kit.cyl(root, [0.035, 0.035, 0.73], [DX + p[0], 0, DZ + p[1]], C.biscuit, { seg: 10 })
      kit.cyl(root, [0.043, 0.043, 0.4], [DX + p[0], 0.33, DZ + p[1]], C.choco, { seg: 10 })
    })
    kit.box(root, [1.4, 0.028, 0.64], [DX, 0.73, DZ], C.biscuit, { r: 0.012 })
    kit.box(root, [1.38, 0.018, 0.62], [DX, 0.758, DZ], C.cream, { r: 0.008 })
    kit.box(root, [1.4, 0.028, 0.64], [DX, 0.776, DZ], C.biscuit, { r: 0.012 })
    for (let i = 1; i < 7; i++) kit.box(root, [0.012, 0.004, 0.6], [DX - 0.7 + i * 0.2, 0.804, DZ], C.biscuitDeep, { r: 0, outline: false, cast: false })
    kit.box(root, [0.46, 0.2, 0.54], [DX + 0.38, 0.53, DZ - 0.02], C.choco, { r: 0.02 })
    chocoBar(root, 0.42, 0.16, [DX + 0.38, 0.55, DZ + 0.25], 2, 1, C.choco, C.milk, { t: 0.02 })
    const DT = 0.806
    // 平躺的贴纸是斜着放的，离桌边至少留 0.29
    S('desk', DX - 0.4, DT, DZ + 0.04, { easy: true })
    S('desk', DX - 0.01, DT, DZ + 0.06)
    S('desk', DX + 0.38, DT, DZ + 0.04, { easy: true })

    // —— 窗 + 香芋帘头 ——
    kit.windowPane(root, [DX, 1.32, -1.6], 0.84, 0.66, 'back', { frame: C.cream })
    kit.box(root, [1.08, 0.1, 0.08], [DX, 2.08, -1.53], C.taro, { r: 0.04 })
    dripRow(root, DX - 0.5, DX + 0.5, 2.09, -1.49, C.taro, { size: 0.04, step: 0.15, shift: 2 })
    S('sill', DX - 0.22, 1.26, -1.47, { deep: true, r: 0.17 })
    S('sill', DX + 0.2, 1.26, -1.47, { r: 0.17 })

    // —— 蛋糕圆凳（书桌前） ——
    const st = cake(root, -0.45, -0.58, 0.2, [[C.taro, 0.17], [C.cream, 0.04], [C.taro, 0.15]], C.cream, { seg: 20 })
    S('stool', -0.45, st, -0.58)

    // —— 右后：三层蛋糕抽屉柜（巧克力、草莓、柠檬三层，夹奶油）+ 奶油顶 ——
    const FX = 1.375
    const FZ = -1.35
    let y = 0
    kit.box(root, [1.1, 0.05, 0.42], [FX, 0, FZ], C.choco, { r: 0.015, cast: false })
    y = 0.05
    ;[C.choco, C.berry, C.lemon].forEach(function (c, i) {
      kit.box(root, [1.12, 0.24, 0.46], [FX, y, FZ], c, { r: 0.03 })
      kit.box(root, [0.32, 0.05, 0.04], [FX, y + 0.1, FZ + 0.24], C.cream, { r: 0.02 })
      y += 0.24
      if (i < 2) {
        kit.box(root, [1.13, 0.04, 0.47], [FX, y, FZ], C.cream, { r: 0.015 })
        y += 0.04
      }
    })
    kit.box(root, [1.16, 0.06, 0.5], [FX, y, FZ], C.cream, { r: 0.025 })
    dripRow(root, FX - 0.56, FX + 0.56, y + 0.01, FZ + 0.255, C.cream, { size: 0.042, step: 0.16 })
    const FT = y + 0.06
    S('cabinet', FX - 0.3, FT, FZ + 0.06, { easy: true })
    S('cabinet', FX + 0.24, FT, FZ + 0.06)

    // —— 抽屉柜上方两块饼干吊架 ——
    ;[1.5, 2.06].forEach(function (yy, i) {
      kit.box(root, [0.9, 0.05, 0.26], [1.4, yy - 0.05, -1.47], C.biscuit, { r: 0.02 })
      dripRow(root, 0.97, 1.83, yy - 0.04, -1.335, C.biscuit, { size: 0.03, step: 0.1, shift: i })
      ;[1.05, 1.75].forEach(function (x) { kit.box(root, [0.04, 0.12, 0.14], [x, yy - 0.17, -1.53], C.choco, { r: 0.012 }) })
      kit.books(root, [i ? 1.0 : 1.5, yy, -1.47], 3, bookC, { h: 0.3, d: 0.2, shift: i * 2 + 1 })
    })
    S('shelf', 1.18, 1.5, -1.47, { deep: true, r: 0.17 })
    S('shelf', 1.6, 2.06, -1.47, { deep: true, r: 0.17 })

    // —— 右前：香芋奶油泡芙扶手椅（转向房间中间）+ 马卡龙脚凳 ——
    const ag = kit.group(root, [1.35, 0, 0.55], -0.5)
    kit.box(ag, [0.82, 0.3, 0.72], [0, 0.04, 0], C.taro, { r: 0.1 })
    kit.box(ag, [0.62, 0.12, 0.58], [0, 0.32, 0.05], C.cream, { r: 0.05 })
    kit.box(ag, [0.82, 0.52, 0.2], [0, 0.3, -0.28], C.taro, { r: 0.09 })
    ;[-0.36, 0.36].forEach(function (x) { kit.box(ag, [0.17, 0.26, 0.66], [x, 0.3, 0.01], C.taroDeep, { r: 0.07 }) })
    ;[-0.3, -0.1, 0.1, 0.3].forEach(function (x) { kit.sphere(ag, 0.045, [x, 0.84, -0.28], C.cream, { seg: 10 }) })
    dripRow(ag, -0.3, 0.3, 0.33, 0.37, C.cream, { size: 0.035, step: 0.12 })
    S('armchair', 1.32, 0.44, 0.6, { easy: true })
    const ft = macaron(root, 0.65, 0, 1.12, 0.22, 0.26, C.mint, C.cream, { seg: 20 })
    S('pouf', 0.65, ft, 1.12)

    // —— 左前：香芋条纹地毯 + 两颗软糖坐垫 + 饼干小圆桌 ——
    kit.plane(root, [1.7, 1.2], [-0.95, 0.012, 0.75], C.taro, { r: 0.05 })
    for (let i = 0; i < 4; i++) kit.box(root, [1.66, 0.012, 0.13], [-0.95, 0.016, 0.33 + i * 0.28], C.taroLight, { r: 0.004, outline: false, cast: false })
    ;[[-1.45, 1.05, C.berry], [-0.5, 1.15, C.mint]].forEach(function (g, i) {
      kit.sphere(root, 1, [g[0], 0.09, g[1]], g[2], { scale: [0.3, 0.16, 0.3], seg: 20 })
      ;[[0.1, 0.05], [-0.12, 0.08], [0.02, -0.14], [-0.08, -0.06], [0.16, -0.08]].forEach(function (d) {
        kit.sphere(root, 0.018, [g[0] + d[0], 0.24 - Math.hypot(d[0], d[1]) * 0.3, g[1] + d[1]], C.cream, { seg: 6, outline: false, cast: false })
      })
      S('cushion', g[0], 0.25, g[1], { easy: i === 1, stand: true })
    })
    const tt = cookieTable(root, -1.45, 0.3, 0.34, 0.45, C.pink, { dots: C.cream })
    S('table', -1.45, tt, 0.3)

    // —— 地面空位 ——
    S('floor', -1.6, 0.02, -0.72, { deep: true })
    S('floor', 0.3, 0.02, -0.62)
    S('floor', 0.45, 0.02, 0.3)
    S('floor', -0.6, 0.03, 0.55)
    S('floor', -1.0, 0.02, 1.38)
    S('floor', 0.0, 0.02, 1.3, { easy: true })
    S('floor', 1.75, 0.02, -0.72, { deep: true })

    return spots
  },
}
