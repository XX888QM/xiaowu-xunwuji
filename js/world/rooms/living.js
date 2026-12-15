// 客厅（样板间）：其它房间照这里的画风做——圆润色块、糖果色、家具要“胖”、细节少而清楚。
// 每个房间文件导出 { id, name, style, build(root, kit) → spots[] }，规则见 kit.js 顶部。
module.exports = {
  id: 'living',
  name: '客厅',
  style: { wall: '#FFE2C6', floor: '#F6CC90', floor2: '#EFBB78', floorKind: 'wood', trim: '#FFFFFF' },

  build: function (root, kit) {
    const pal = kit.pal
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }

    // —— 窗 + 窗帘 + 窗台 ——
    kit.windowPane(root, [-1.0, 1.05, -1.6], 0.95, 0.9, 'back')
    kit.box(root, [0.3, 1.45, 0.1], [-1.0 - 0.475 - 0.22, 0.65, -1.52], pal.coral, { r: 0.04 })
    kit.box(root, [0.3, 1.45, 0.1], [-1.0 + 0.475 + 0.22, 0.65, -1.52], pal.coral, { r: 0.04 })
    kit.cyl(root, [0.03, 0.03, 1.9], [-1.0, 2.15, -1.52], pal.woodDark, { rot: [0, 0, Math.PI / 2], center: true })
    S('sill', -1.25, 0.99, -1.47, { deep: true })
    S('sill', -0.75, 0.99, -1.47, { deep: true })

    // —— 墙上：画、钟 ——
    kit.picture(root, [0.1, 1.3, -1.6], 0.7, 0.55, pal.skyLight, { motif: pal.butter, motif2: pal.moss })
    kit.torus(root, 0.22, 0.035, [0.4, 2.1, -1.56], pal.white)
    kit.cyl(root, [0.2, 0.2, 0.03], [0.4, 2.1, -1.585], '#FFF8EE', { rot: [Math.PI / 2, 0, 0], center: true })
    kit.box(root, [0.025, 0.12, 0.02], [0.4, 2.1, -1.53], pal.ink, { r: 0.004 })
    kit.box(root, [0.09, 0.025, 0.02], [0.44, 2.1, -1.53], pal.ink, { r: 0.004 })

    // —— 沙发 ——
    const sofaC = '#69D6BE'
    const sofaD = '#4FBFA8'
    kit.box(root, [1.9, 0.4, 0.72], [-0.55, 0.1, -1.2], sofaC, { r: 0.08 })
    kit.box(root, [1.9, 0.62, 0.22], [-0.55, 0.3, -1.48], sofaC, { r: 0.08 })
    kit.box(root, [0.24, 0.6, 0.78], [-1.5, 0.1, -1.18], sofaD, { r: 0.09 })
    kit.box(root, [0.24, 0.6, 0.78], [0.4, 0.1, -1.18], sofaD, { r: 0.09 })
    ;[-1.06, -0.55, -0.04].forEach(function (x) {
      kit.box(root, [0.48, 0.14, 0.6], [x, 0.5, -1.1], '#8CE6D0', { r: 0.05 })
    })
    ;[[-1.5, -1.5], [0.4, -1.5], [-1.5, -0.88], [0.4, -0.88]].forEach(function (p) {
      kit.cyl(root, [0.05, 0.04, 0.1], [p[0], 0, p[1]], pal.woodDark, { seg: 10 })
    })
    kit.box(root, [0.4, 0.36, 0.12], [-1.0, 0.64, -1.33], pal.coral, { r: 0.06, rot: [-0.22, 0.1, 0.1] })
    kit.box(root, [0.38, 0.34, 0.12], [-0.1, 0.64, -1.33], pal.butter, { r: 0.06, rot: [-0.22, -0.12, -0.08] })
    S('sofa', -1.05, 0.64, -1.0, { easy: true })
    S('sofa', -0.55, 0.64, -1.0)
    S('sofa', -0.02, 0.64, -1.0, { easy: true })

    // —— 茶几 + 圆地毯 ——
    kit.plane(root, [2.5, 1.7], [-0.55, 0.012, 0.1], '#FFB3C4', { round: true })
    kit.plane(root, [1.9, 1.25], [-0.55, 0.024, 0.1], '#FFD2DC', { round: true })
    kit.box(root, [1.3, 0.08, 0.62], [-0.55, 0.36, 0.0], pal.woodLight, { r: 0.035 })
    ;[[-1.12, -0.24], [0.02, -0.24], [-1.12, 0.24], [0.02, 0.24]].forEach(function (p) {
      kit.cyl(root, [0.045, 0.04, 0.36], [p[0], 0, p[1]], pal.wood, { seg: 10 })
    })
    kit.box(root, [1.1, 0.04, 0.46], [-0.55, 0.12, 0.0], pal.wood, { r: 0.02 })
    S('table', -0.98, 0.44, 0.0, { easy: true })
    S('table', -0.55, 0.44, 0.02, { easy: true })
    S('table', -0.12, 0.44, 0.0)
    // 茶几上的杯子和书（装饰）
    kit.cyl(root, [0.05, 0.045, 0.09], [-0.8, 0.44, 0.17], pal.coral, { seg: 12 })
    kit.box(root, [0.26, 0.04, 0.2], [-0.3, 0.44, 0.17], pal.sky, { r: 0.012, rot: 0.3 })

    // —— 书架（贴后墙右侧） ——
    const sx0 = 0.92
    const sx1 = 2.0
    const sw = sx1 - sx0
    const sz = -1.41
    kit.box(root, [sw, 2.25, 0.03], [(sx0 + sx1) / 2, 0.1, -1.585], pal.woodDark, { r: 0.004 })
    kit.box(root, [0.06, 2.25, 0.38], [sx0 + 0.03, 0.1, sz], pal.wood, { r: 0.02 })
    kit.box(root, [0.06, 2.25, 0.38], [sx1 - 0.03, 0.1, sz], pal.wood, { r: 0.02 })
    const boards = [0.1, 0.7, 1.3, 1.9, 2.3]
    boards.forEach(function (y) {
      kit.box(root, [sw, 0.05, 0.4], [(sx0 + sx1) / 2, y, sz], pal.woodLight, { r: 0.02 })
    })
    const bookColors = [pal.coral, pal.sky, pal.butter, pal.moss, pal.lilac, pal.amber]
    ;[0.15, 0.75, 1.35, 1.95].forEach(function (top, i) {
      kit.books(root, [sx0 + 0.1, top, sz + 0.02], 3 + (i % 2), bookColors, { shift: i * 2, h: 0.34, d: 0.24 })
      S('shelf', sx0 + 0.5, top, sz + 0.02, { deep: i >= 2 })
      // 顶层右半格不放：上面贴着顶板、右边是侧板，从右前方看只露一小半
      if (i < 3) S('shelf', sx0 + 0.85, top, sz + 0.02, { deep: i >= 2 })
    })
    S('shelf', (sx0 + sx1) / 2, 2.35, sz + 0.02, { deep: true })

    // —— 落地灯 ——
    kit.cyl(root, [0.16, 0.16, 0.04], [0.72, 0, -1.0], pal.woodDark, { seg: 14 })
    kit.cyl(root, [0.025, 0.025, 1.45], [0.72, 0.04, -1.0], pal.woodDark, { seg: 8 })
    kit.cyl(root, [0.3, 0.2, 0.34], [0.72, 1.45, -1.0], pal.butter, { emissive: '#FFD35A', emissiveIntensity: 0.5, seg: 16 })

    // —— 角落大盆栽 ——
    kit.plant(root, [-1.65, 0, -1.25], 1.25, { pot: pal.coral })
    S('plant', -1.45, 0.02, -0.7, { deep: true })

    // —— 软凳 + 玩具篮 ——
    kit.cyl(root, [0.3, 0.32, 0.34], [0.75, 0, 0.45], pal.coral, { seg: 20, r: 0.02 })
    kit.cyl(root, [0.27, 0.27, 0.05], [0.75, 0.34, 0.45], '#FFA3B5', { seg: 20 })
    S('pouf', 0.75, 0.39, 0.45)
    kit.cyl(root, [0.26, 0.3, 0.32], [1.55, 0, 0.75], pal.wood, { seg: 18 })
    kit.cyl(root, [0.3, 0.3, 0.04], [1.55, 0.32, 0.75], pal.woodDark, { seg: 18 })
    S('basket', 1.55, 0.3, 0.75, { deep: true, r: 0.24 })

    // —— 地面空位 ——
    S('floor', -1.65, 0.02, 0.3, { easy: true })
    S('floor', -1.4, 0.02, 1.0)
    S('floor', -0.3, 0.02, 1.05, { easy: true })
    S('floor', 0.5, 0.02, 1.15)
    S('floor', 1.35, 0.02, 1.2)
    S('floor', 1.1, 0.02, -0.45, { deep: true })
    S('floor', 0.2, 0.02, 0.3, { stand: true })
    S('floor', -1.7, 0.02, -0.4)

    return spots
  },
}
