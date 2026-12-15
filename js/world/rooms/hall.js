// 大厅：整栋房子中间连通的开放空间（没有墙，周围是几个房间的家具区）。
// 局部坐标：地板 y=0；x∈[-6.4,6.4]，z∈[-4,4]（12.8×8 米）。家具要“矮”，别挡住后面的房间。
module.exports = {
  id: 'hall',
  name: '大厅',
  style: { wall: '#FFE2C6', floor: '#F7DCAE', floor2: '#F0CF98', floorKind: 'wood', trim: '#FFFFFF', size: [12.8, 8] },

  build: function (root, kit) {
    const pal = kit.pal
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }

    // —— 地毯：阅读角一块大的（带花边），餐桌下一块黄的 ——
    kit.plane(root, [6.4, 4.0], [2.6, 0.012, 0.0], '#BDE8FF', { round: true })
    kit.plane(root, [5.6, 3.3], [2.6, 0.024, 0.0], '#E4F6FF', { round: true })
    kit.plane(root, [4.4, 2.4], [2.6, 0.036, 0.0], '#FFD6DD', { round: true })
    kit.plane(root, [3.8, 3.8], [-3.0, 0.036, -0.9], '#FFE08A', { round: true })

    // —— 圆餐桌 + 四张圆凳 ——
    const tx = -3.0
    const tz = -0.9
    kit.cyl(root, [0.5, 0.5, 0.06], [tx, 0, tz], pal.woodDark, { seg: 20 })
    // 立柱顶离桌面顶留 12 厘米：描边外扩最多约 5 厘米，靠太近会从桌面冒出一圈黑点
    kit.cyl(root, [0.12, 0.14, 0.6], [tx, 0.06, tz], pal.wood, { seg: 12 })
    kit.cyl(root, [0.95, 0.95, 0.08], [tx, 0.7, tz], pal.woodLight, { seg: 28 })
    S('table', tx - 0.5, 0.78, tz - 0.12, { easy: true })
    S('table', tx + 0.45, 0.78, tz - 0.2)
    S('table', tx, 0.78, tz + 0.5)
    const stoolColors = [pal.coral, pal.butter, pal.mint, pal.sky]
    ;[[-1.45, 0], [1.45, 0], [0, -1.45], [0, 1.45]].forEach(function (d, i) {
      const x = tx + d[0]
      const z = tz + d[1]
      ;[[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]].forEach(function (l) {
        kit.cyl(root, [0.03, 0.025, 0.4], [x + l[0], 0, z + l[1]], pal.woodDark, { seg: 8 })
      })
      kit.cyl(root, [0.26, 0.26, 0.07], [x, 0.4, z], stoolColors[i], { seg: 18 })
      S('stool', x, 0.47, z, { deep: i === 2 })
    })

    // —— 阅读角：两个软凳 + 矮茶几 ——
    kit.cyl(root, [0.46, 0.5, 0.42], [2.4, 0, 0.7], pal.coral, { seg: 20 })
    kit.cyl(root, [0.42, 0.42, 0.05], [2.4, 0.42, 0.7], '#FFA3B5', { seg: 20 })
    S('pouf', 2.4, 0.47, 0.7, { easy: true })
    kit.cyl(root, [0.46, 0.5, 0.42], [3.9, 0, 0.0], pal.sky, { seg: 20 })
    kit.cyl(root, [0.42, 0.42, 0.05], [3.9, 0.42, 0.0], '#B7E6FF', { seg: 20 })
    S('pouf', 3.9, 0.47, 0.0)
    kit.box(root, [1.5, 0.08, 0.7], [3.2, 0.36, -1.7], pal.woodLight, { r: 0.035 })
    ;[[-0.65, -0.28], [0.65, -0.28], [-0.65, 0.28], [0.65, 0.28]].forEach(function (l) {
      kit.cyl(root, [0.045, 0.04, 0.36], [3.2 + l[0], 0, -1.7 + l[1]], pal.wood, { seg: 10 })
    })
    ;[[1.1, -0.2, pal.butter], [1.4, 1.5, pal.mint], [4.4, 1.2, pal.lilac]].forEach(function (c) {
      kit.cyl(root, [0.42, 0.42, 0.14], [c[0], 0, c[1]], c[2], { seg: 20, r: 0.02 })
      kit.cyl(root, [0.36, 0.36, 0.03], [c[0], 0.14, c[1]], '#FFFFFF', { seg: 20, cast: false })
    })
    S('coffee', 2.8, 0.44, -1.7, { easy: true })
    S('coffee', 3.6, 0.44, -1.7)

    // —— 矮的开放书架（只有两层、0.67 米高：原来 1.27 米，正好横在书房前面，拉近书房时占掉小半屏） ——
    const sx = 0.4
    const sz = -3.0
    kit.box(root, [0.06, 0.67, 0.5], [sx - 1.5, 0, sz], pal.wood, { r: 0.02 })
    kit.box(root, [0.06, 0.67, 0.5], [sx + 1.5, 0, sz], pal.wood, { r: 0.02 })
    ;[0.02, 0.62].forEach(function (y) {
      kit.box(root, [3.06, 0.05, 0.52], [sx, y, sz], pal.woodLight, { r: 0.02 })
    })
    kit.books(root, [sx - 1.4, 0.07, sz - 0.05], 3, null, { h: 0.34, d: 0.26 })
    S('shelf', sx - 0.6, 0.67, sz, { easy: true })
    S('shelf', sx + 0.4, 0.67, sz)
    S('shelf', sx + 1.15, 0.67, sz)
    S('shelf', sx - 0.1, 0.07, sz, { deep: true })
    S('shelf', sx + 0.75, 0.07, sz, { deep: true })

    // —— 盆栽（矮款 ≤0.75 米：原来 1.5 米的两盆正好挡在厨房、浴室前面，拉近时糊满屏）、玩具篮 ——
    kit.plant(root, [-5.7, 0, -3.3], 0.75, { pot: pal.sky })
    kit.plant(root, [5.8, 0, -3.4], 0.75, { pot: pal.coral })
    kit.plant(root, [-5.7, 0, 3.4], 0.75, { pot: pal.butter })
    kit.cyl(root, [0.3, 0.34, 0.34], [0.8, 0, 2.9], pal.wood, { seg: 18 })
    kit.cyl(root, [0.34, 0.34, 0.04], [0.8, 0.34, 2.9], pal.woodDark, { seg: 18 })
    S('basket', 0.8, 0.38, 2.9, { deep: true, r: 0.24 })

    // —— 地面空位（地毯上和地板上） ——
    S('floor', -5.3, 0.02, 0.9, { easy: true })
    S('floor', -5.0, 0.02, 2.5)
    S('floor', -3.4, 0.02, 2.8)
    S('floor', -1.7, 0.02, 2.0, { easy: true })
    S('floor', 1.1, 0.19, -0.2)
    S('floor', 1.4, 0.19, 1.5, { easy: true })
    S('floor', 4.4, 0.19, 1.2)
    S('floor', 3.1, 0.04, 2.2, { stand: true })
    S('floor', -0.4, 0.02, 0.9)
    S('floor', 5.7, 0.02, 0.2, { easy: true })
    S('floor', 5.4, 0.02, -1.5)
    S('floor', 1.4, 0.03, -1.3)
    S('floor', -0.6, 0.03, -1.9, { deep: true })
    S('floor', 5.9, 0.02, -2.5, { deep: true })
    S('floor', -4.9, 0.02, -2.2, { deep: true })

    return spots
  },
}
