// 书房（左列三楼）：后墙中间大书桌+窗，左右两组高书架；右墙文件柜+软木板；左前扶手沙发+脚凳+地毯；右侧地球仪。
// 布局（俯视，x 向右、z 朝玩家）：
//   后墙：左书架 x[-1.95,-0.95] | 书桌 x[-0.8,0.8] z[-1.55,-0.83]（窗在桌上方）| 右书架 x[0.95,1.95]，书架深 z[-1.55,-1.17]
//   右墙：文件柜 z[-1.12,-0.56] 高 0.9，上方软木板；左墙：地图海报
//   前部只放矮东西：扶手沙发(背高 0.88)、脚凳、坐垫、地球仪(0.88)、地毯。
module.exports = {
  id: 'study',
  name: '书房',
  style: { wall: '#CFE3FF', floor: '#E0A86C', floor2: '#D29A5E', floorKind: 'wood', trim: '#FFFFFF' },

  build: function (root, kit) {
    const pal = kit.pal
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }
    const HALF = Math.PI / 2
    // 组内局部坐标 → 房间坐标（group 只绕 y 转）
    const toRoom = function (g, x, z) {
      const c = Math.cos(g.rotation.y)
      const s = Math.sin(g.rotation.y)
      return [g.position.x + x * c + z * s, g.position.z - x * s + z * c]
    }
    const SG = function (kind, g, x, y, z, o) {
      const p = toRoom(g, x, z)
      S(kind, p[0], y, p[1], o)
    }

    const shelfC = '#7C8FE0'
    const shelfBoard = '#FFF4E4'
    const shelfBack = '#FFE7A6'
    const deskC = pal.wood
    const drawerC = '#F6D49E'
    const cabC = '#FF8E9E'
    const cabDrawer = '#FFB7C1'
    const armC = '#FFAA55'
    const armLight = '#FFD08A'
    const chairC = '#4FC7B0'
    const chairLight = '#86E3CF'
    const metal = '#6E6A8A'
    const bookColors = [pal.coral, pal.butter, pal.moss, pal.lilac, pal.amber, pal.sky]

    // —— 窗 + 窗帘（书桌上方）——
    kit.windowPane(root, [0, 1.25, -1.6], 1.0, 0.8, 'back')
    kit.cyl(root, [0.028, 0.028, 1.8], [0, 2.3, -1.5], pal.woodDark, { rot: [0, 0, HALF], center: true, seg: 10 })
    kit.sphere(root, 0.05, [-0.9, 2.3, -1.5], pal.woodDark, { seg: 10 })
    kit.sphere(root, 0.05, [0.9, 2.3, -1.5], pal.woodDark, { seg: 10 })
    ;[-1, 1].forEach(function (s) {
      kit.box(root, [0.24, 1.22, 0.08], [s * 0.74, 1.04, -1.5], pal.butter, { r: 0.04 })
      kit.box(root, [0.27, 0.06, 0.1], [s * 0.74, 1.45, -1.49], pal.amber, { r: 0.025 })
    })
    S('sill', -0.3, 1.19, -1.46, { deep: true })
    S('sill', 0.3, 1.19, -1.46)

    // —— 两组高书架 ——
    // 底座顶 0.12，搁板顶 0.76 / 1.40，顶板顶 2.14；每格净高 ≥ 0.59
    const bookW = function (n) {
      let w = 0
      for (let i = 0; i < n; i++) w += 0.05 + ((i * 37) % 5) * 0.008 + 0.004
      return w
    }
    const SZ = -1.36
    const SD = 0.38
    function bookcase(x0, x1, flip, shift) {
      const w = x1 - x0
      const cx = (x0 + x1) / 2
      kit.box(root, [w - 0.04, 2.08, 0.03], [cx, 0, -1.535], shelfBack, { r: 0.004 })
      kit.box(root, [0.07, 2.08, SD], [x0 + 0.035, 0, SZ], shelfC, { r: 0.025 })
      kit.box(root, [0.07, 2.08, SD], [x1 - 0.035, 0, SZ], shelfC, { r: 0.025 })
      kit.box(root, [w + 0.06, 0.07, SD + 0.05], [cx, 2.07, SZ + 0.01], shelfC, { r: 0.03 })
      kit.box(root, [w - 0.06, 0.12, SD], [cx, 0, SZ], shelfC, { r: 0.02 })
      ;[0.71, 1.35].forEach(function (y) {
        kit.box(root, [w - 0.1, 0.05, SD - 0.02], [cx, y, SZ], shelfBoard, { r: 0.018 })
      })
      const rows = []
      ;[0.12, 0.76, 1.4].forEach(function (top, i) {
        const right = (i % 2 === 0) === flip
        const n = 3
        const bx = right ? x1 - 0.07 - bookW(n) : x0 + 0.07
        kit.books(root, [bx, top, SZ - 0.02], n, bookColors, { shift: shift + i * 2, h: 0.34 - i * 0.02, d: 0.26 })
        rows.push({ top: top, xs: right ? [x0 + 0.22, x0 + 0.565] : [x0 + 0.435, x0 + 0.78] })
      })
      return rows
    }
    const L = bookcase(-1.95, -0.95, false, 0)
    const R = bookcase(0.95, 1.95, true, 3)
    // 最底层：左书架右半格被书桌左腿挡住，右书架整层被文件柜挡住（镜头在右前方），都不放
    L.forEach(function (row, i) {
      S('shelf', row.xs[0], row.top, SZ + 0.02, { deep: i === 0 || i === 2 })
      if (i) S('shelf', row.xs[1], row.top, SZ + 0.02)
    })
    R.forEach(function (row, i) {
      if (!i) return
      S('shelf', row.xs[0], row.top, SZ + 0.02)
      S('shelf', row.xs[1], row.top, SZ + 0.02, { deep: i === 2 })
    })
    S('shelf', -1.45, 2.14, SZ + 0.02, { deep: true })
    kit.plant(root, [1.62, 2.14, SZ], 0.55, { pot: pal.coral })

    // —— 大书桌（两边抽屉柜腿）——
    kit.box(root, [1.62, 0.06, 0.72], [0, 0.7, -1.19], pal.woodLight, { r: 0.025 })
    kit.box(root, [0.72, 0.42, 0.03], [0, 0.28, -1.5], deskC, { r: 0.01 })
    ;[-1, 1].forEach(function (s) {
      const px = s * 0.58
      kit.box(root, [0.42, 0.7, 0.66], [px, 0, -1.2], deskC, { r: 0.03 })
      ;[0.05, 0.27, 0.49].forEach(function (y) {
        kit.box(root, [0.36, 0.19, 0.03], [px, y, -0.86], drawerC, { r: 0.012 })
        kit.box(root, [0.13, 0.035, 0.035], [px, y + 0.12, -0.84], pal.walnut, { r: 0.012 })
      })
    })
    kit.plane(root, [0.62, 0.4], [0, 0.76, -1.13], '#8C9BEA', { thick: 0.008 })
    S('desk', -0.6, 0.76, -1.13, { easy: true })
    S('desk', -0.19, 0.77, -1.15)
    S('desk', 0.19, 0.77, -1.15)
    S('desk', 0.6, 0.76, -1.13, { easy: true })
    // 桌子底下不放：前面有转椅、两边是抽屉柜，镜头看不进去

    // —— 转椅（面朝书桌，略转）——
    const ch = kit.group(root, [0.02, 0, -0.62], -1.0)
    for (let k = 0; k < 5; k++) {
      const a = (k * Math.PI * 2) / 5
      kit.box(ch, [0.05, 0.04, 0.26], [Math.sin(a) * 0.13, 0.045, Math.cos(a) * 0.13], metal, { rot: a, r: 0.015 })
      kit.sphere(ch, 0.035, [Math.sin(a) * 0.25, 0.035, Math.cos(a) * 0.25], pal.ink, { seg: 8 })
    }
    kit.cyl(ch, [0.06, 0.06, 0.07], [0, 0.04, 0], metal, { seg: 12 })
    kit.cyl(ch, [0.03, 0.03, 0.3], [0, 0.1, 0], '#B8B4CC', { seg: 10 })
    kit.box(ch, [0.52, 0.1, 0.5], [0, 0.4, -0.02], chairC, { r: 0.05 })
    kit.box(ch, [0.06, 0.24, 0.04], [0, 0.44, 0.24], metal, { r: 0.015 })
    kit.box(ch, [0.48, 0.38, 0.1], [0, 0.58, 0.25], chairC, { r: 0.06 })
    kit.box(ch, [0.36, 0.24, 0.03], [0, 0.65, 0.195], chairLight, { r: 0.012 })
    SG('chair', ch, 0, 0.5, -0.06, { deep: true })

    // —— 右墙：文件柜 + 软木板 ——
    kit.box(root, [0.5, 0.86, 0.56], [1.7, 0, -0.84], cabC, { r: 0.03 })
    kit.box(root, [0.54, 0.04, 0.6], [1.7, 0.86, -0.84], '#FF7489', { r: 0.015 })
    ;[0.05, 0.33, 0.61].forEach(function (y) {
      kit.box(root, [0.03, 0.24, 0.48], [1.445, y, -0.84], cabDrawer, { r: 0.012 })
      kit.box(root, [0.035, 0.035, 0.16], [1.425, y + 0.16, -0.84], pal.white, { r: 0.012 })
      kit.box(root, [0.012, 0.06, 0.13], [1.43, y + 0.06, -0.84], pal.paper, { r: 0.004 })
    })
    S('cabinet', 1.7, 0.9, -0.98)
    S('cabinet', 1.7, 0.9, -0.63, { easy: true })
    // —— 地毯 ——
    kit.plane(root, [2.3, 1.5], [-0.5, 0.012, 0.32], '#8C9BEA', { r: 0.006 })
    kit.plane(root, [2.0, 1.2], [-0.5, 0.024, 0.32], '#C4CDFF', { r: 0.006 })

    // —— 扶手沙发（左前，斜对房间）——
    const ac = kit.group(root, [-1.2, 0, 0.33], 0.55)
    ;[[-0.38, -0.32], [0.38, -0.32], [-0.38, 0.32], [0.38, 0.32]].forEach(function (p) {
      kit.cyl(ac, [0.045, 0.035, 0.09], [p[0], 0, p[1]], pal.walnut, { seg: 10 })
    })
    kit.box(ac, [0.95, 0.3, 0.82], [0, 0.08, 0], armC, { r: 0.1 })
    kit.box(ac, [0.95, 0.8, 0.24], [0, 0.08, -0.29], armC, { r: 0.11 })
    kit.box(ac, [0.22, 0.52, 0.8], [-0.365, 0.08, 0.01], armC, { r: 0.1 })
    kit.box(ac, [0.22, 0.52, 0.8], [0.365, 0.08, 0.01], armC, { r: 0.1 })
    kit.box(ac, [0.52, 0.13, 0.6], [0, 0.38, 0.07], armLight, { r: 0.06 })
    kit.box(ac, [0.5, 0.4, 0.12], [0, 0.46, -0.13], armLight, { r: 0.06, rot: [-0.15, 0, 0] })
    SG('armchair', ac, 0, 0.51, 0.14, { easy: true })
    SG('armchair', ac, 0.365, 0.6, 0.1, { stand: true })

    // 脚凳
    const os = toRoom(ac, 0, 0.88)
    ;[[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]].forEach(function (p) {
      kit.cyl(root, [0.03, 0.025, 0.07], [os[0] + p[0], 0.02, os[1] + p[1]], pal.walnut, { seg: 8 })
    })
    kit.cyl(root, [0.26, 0.26, 0.28], [os[0], 0.08, os[1]], armC, { r: 0.04, seg: 20 })
    kit.cyl(root, [0.25, 0.25, 0.06], [os[0], 0.36, os[1]], armLight, { seg: 20 })
    S('stool', os[0], 0.42, os[1], { easy: true })

    // 小圆边几
    const tx = -0.66
    const tz = -0.5
    kit.cyl(root, [0.17, 0.19, 0.04], [tx, 0, tz], pal.walnut, { seg: 14 })
    kit.cyl(root, [0.035, 0.035, 0.42], [tx, 0.03, tz], pal.walnut, { seg: 10 }) // 顶离桌面留够距离，描边不冒出桌面
    kit.cyl(root, [0.23, 0.23, 0.05], [tx, 0.5, tz], pal.white, { seg: 18 })
    S('table', tx, 0.55, tz)

    // —— 地球仪（右侧落地，矮款）——
    const gx = 1.2
    const gz = 0.3
    kit.cyl(root, [0.18, 0.21, 0.05], [gx, 0, gz], pal.walnut, { seg: 16 })
    kit.cyl(root, [0.035, 0.03, 0.34], [gx, 0.05, gz], pal.walnut, { seg: 10 })
    kit.cyl(root, [0.07, 0.04, 0.05], [gx, 0.36, gz], pal.woodDark, { seg: 12 })
    kit.sphere(root, 0.22, [gx, 0.63, gz], '#6CC8FF', { seg: 18 })
    ;[[0.6, 0.4, 0.5], [-0.3, 0.7, 0.4], [0.2, -0.3, 0.9], [-0.7, -0.1, 0.6], [0.1, 0.9, -0.2]].forEach(function (d) {
      const l = Math.hypot(d[0], d[1], d[2])
      kit.sphere(root, 0.085, [gx + (d[0] / l) * 0.15, 0.63 + (d[1] / l) * 0.15, gz + (d[2] / l) * 0.15], pal.moss, { seg: 10 })
    })
    // 子午圈：圈面含倾斜地轴，正面看是一道弯弧，不会像镜框
    kit.torus(root, 0.255, 0.02, [gx, 0.63, gz], pal.butter, { rot: [HALF, HALF - 0.4, 0] })

    // —— 大坐垫（右前）——
    kit.cyl(root, [0.3, 0.3, 0.12], [1.35, 0, 0.98], pal.lilac, { r: 0.05, seg: 20 })
    kit.sphere(root, 0.04, [1.35, 0.125, 0.98], pal.white, { seg: 8 })
    S('cushion', 1.35, 0.12, 0.98, { easy: true, r: 0.24 })

    // —— 地面空位 ——
    S('floor', -0.2, 0.02, 0.78, { easy: true })
    S('floor', 0.55, 0.02, 1.2)
    S('floor', 0.32, 0.02, 0.22)
    S('floor', -1.52, 0.02, -0.9, { deep: true })
    S('floor', 1.12, 0.02, -0.6)
    S('floor', -1.82, 0.02, 0.84, { deep: true })
    S('floor', 1.5, 0.02, -0.3)

    return spots
  },
}
