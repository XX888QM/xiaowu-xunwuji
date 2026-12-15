// 厨房：奶油黄墙 + 桃色格子地砖。后墙一整排天蓝橱柜（水槽/灶台/烤箱），吊柜、抽油烟机，
// 右后角珊瑚粉冰箱，左墙开放储物架，右墙小推车，中前部小圆桌 + 两只圆凳。
module.exports = {
  id: 'kitchen',
  name: '厨房',
  style: { wall: '#FFE7A6', floor: '#FFF6E6', floor2: '#FFC9A2', floorKind: 'tile', trim: '#FFFFFF' },

  build: function (root, kit) {
    const pal = kit.pal
    const THREE = kit.THREE
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }

    const cab = '#7FCBEB'
    const cabL = '#B4E4F8'
    const cabD = '#5AA9CC'
    const top = pal.woodLight
    const steel = '#D9E8F0'
    const dark = '#4B4F63'

    // 四棱台（抽油烟机罩）。kit 没有，自己写；pos=底面中心，底 wB×d，顶宽 wT。
    function frustum(parent, wB, wT, d, h, pos, color) {
      let geo = new THREE.CylinderGeometry(wT / wB / Math.SQRT2, 1 / Math.SQRT2, 1, 4, 1)
      geo.rotateY(Math.PI / 4)
      geo = geo.toNonIndexed()
      geo.computeVertexNormals()
      const m = new THREE.Mesh(geo, kit.mat(color))
      m.scale.set(wB, h, d)
      m.position.set(pos[0], pos[1] + h / 2, pos[2])
      m.castShadow = true
      m.receiveShadow = true
      parent.add(m)
      return m
    }
    // 柜门：前脸面板 + 圆钮。z=柜体前表面。
    function door(cx, y0, w, h, z, knobX) {
      kit.box(root, [w, h, 0.03], [cx, y0, z + 0.015], cabL, { r: 0.02 })
      kit.sphere(root, 0.026, [knobX == null ? cx : knobX, y0 + h - 0.08, z + 0.04], pal.butter, { seg: 10 })
    }
    function drawer(cx, y0, w, h, z) {
      kit.box(root, [w, h, 0.03], [cx, y0, z + 0.015], cabL, { r: 0.02 })
      kit.box(root, [Math.min(0.2, w * 0.4), 0.03, 0.03], [cx, y0 + h / 2 - 0.015, z + 0.045], pal.white, { r: 0.012 })
    }

    // —— 后墙瓷砖护墙（台面到吊柜之间） ——
    const tx0 = -1.98
    const tx1 = 1.08
    const cols = 20
    const rows = 5
    const tw = (tx1 - tx0) / cols
    const th = 0.7 / rows
    kit.box(root, [tx1 - tx0, 0.7, 0.008], [(tx0 + tx1) / 2, 0.92, -1.596], pal.white, { r: 0, outline: false, cast: false })
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        kit.box(root, [tw - 0.014, th - 0.014, 0.012], [tx0 + tw * (i + 0.5), 0.92 + th * j + 0.007, -1.588],
          (i + j) % 2 ? '#CDEBFA' : '#FFFFFF', { r: 0, outline: false, cast: false })
      }
    }

    // —— 地柜一整排 ——
    const BZ = -1.02 // 柜体前表面
    kit.box(root, [3.06, 0.08, 0.5], [-0.45, 0, -1.35], cabD, { r: 0.01, cast: false })
    const mods = [
      [-1.98, -1.25, 'drawers'],
      [-1.25, -0.65, 'sink'],
      [-0.65, 0.03, 'drawers'],
      [0.03, 0.68, 'oven'],
      [0.68, 1.08, 'door'],
    ]
    mods.forEach(function (m) {
      const x0 = m[0]
      const x1 = m[1]
      const w = x1 - x0
      const cx = (x0 + x1) / 2
      if (m[2] === 'sink') {
        kit.box(root, [w - 0.01, 0.62, 0.58], [cx, 0.08, -1.31], cab, { r: 0.02 })
        kit.box(root, [w - 0.01, 0.16, 0.04], [cx, 0.7, -1.04], cab, { r: 0.015 })
        door(cx - w / 4, 0.13, w / 2 - 0.05, 0.62, BZ, cx - 0.06)
        door(cx + w / 4, 0.13, w / 2 - 0.05, 0.62, BZ, cx + 0.06)
        return
      }
      kit.box(root, [w - 0.01, 0.78, 0.58], [cx, 0.08, -1.31], cab, { r: 0.02 })
      if (m[2] === 'drawers') {
        drawer(cx, 0.66, w - 0.07, 0.15, BZ)
        door(cx - w / 4, 0.13, w / 2 - 0.05, 0.48, BZ, cx - 0.06)
        door(cx + w / 4, 0.13, w / 2 - 0.05, 0.48, BZ, cx + 0.06)
      } else if (m[2] === 'door') {
        drawer(cx, 0.66, w - 0.07, 0.15, BZ)
        door(cx, 0.13, w - 0.07, 0.48, BZ, x0 + 0.08)
      } else {
        // 烤箱：白色门 + 深色玻璃窗 + 横把手 + 一排旋钮
        kit.box(root, [w - 0.06, 0.13, 0.03], [cx, 0.68, BZ + 0.015], pal.white, { r: 0.02 })
        ;[-0.18, -0.06, 0.06, 0.18].forEach(function (dx) {
          kit.cyl(root, [0.026, 0.026, 0.03], [cx + dx, 0.745, BZ + 0.045], dark, { rot: [Math.PI / 2, 0, 0], center: true, seg: 10 })
        })
        kit.box(root, [w - 0.08, 0.5, 0.03], [cx, 0.13, BZ + 0.015], pal.white, { r: 0.03 })
        kit.box(root, [w - 0.2, 0.26, 0.012], [cx, 0.2, BZ + 0.034], '#5D6A8A', { r: 0.03, cast: false })
        kit.cyl(root, [0.018, 0.018, w - 0.18], [cx, 0.56, BZ + 0.07], steel, { rot: [0, 0, Math.PI / 2], center: true, seg: 10 })
        kit.box(root, [0.03, 0.04, 0.05], [cx - (w - 0.22) / 2, 0.54, BZ + 0.05], steel, { r: 0.008 })
        kit.box(root, [0.03, 0.04, 0.05], [cx + (w - 0.22) / 2, 0.54, BZ + 0.05], steel, { r: 0.008 })
      }
    })

    // —— 台面（水槽处挖洞：拆成四块） ——
    const TY = 0.86
    const TT = 0.92
    kit.box(root, [0.74, 0.06, 0.64], [-1.61, TY, -1.28], top, { r: 0.015 })
    kit.box(root, [1.74, 0.06, 0.64], [0.21, TY, -1.28], top, { r: 0.015 })
    kit.box(root, [0.58, 0.06, 0.16], [-0.95, TY, -1.52], top, { r: 0.015 })
    kit.box(root, [0.58, 0.06, 0.1], [-0.95, TY, -1.01], top, { r: 0.015 })
    // 水槽盆
    kit.box(root, [0.56, 0.02, 0.36], [-0.95, 0.7, -1.25], steel, { r: 0.006 })
    kit.box(root, [0.02, 0.2, 0.38], [-1.23, 0.72, -1.25], steel, { r: 0.006 })
    kit.box(root, [0.02, 0.2, 0.38], [-0.67, 0.72, -1.25], steel, { r: 0.006 })
    kit.box(root, [0.58, 0.2, 0.02], [-0.95, 0.72, -1.43], steel, { r: 0.006 })
    kit.box(root, [0.58, 0.2, 0.02], [-0.95, 0.72, -1.07], steel, { r: 0.006 })
    kit.cyl(root, [0.035, 0.035, 0.006], [-0.8, 0.72, -1.36], '#9AAAB5', { seg: 10, cast: false })
    // 水龙头（矮，别顶到窗台）
    kit.cyl(root, [0.045, 0.04, 0.04], [-0.95, TT, -1.52], steel, { seg: 12 })
    kit.cyl(root, [0.022, 0.022, 0.13], [-0.95, TT + 0.04, -1.52], steel, { seg: 10 })
    kit.sphere(root, 0.03, [-0.95, TT + 0.17, -1.52], steel, { seg: 10 })
    kit.cyl(root, [0.02, 0.02, 0.15], [-0.95, TT + 0.17, -1.445], steel, { rot: [Math.PI / 2, 0, 0], center: true, seg: 10 })
    kit.cyl(root, [0.024, 0.02, 0.04], [-0.95, TT + 0.13, -1.375], steel, { seg: 10 })
    kit.box(root, [0.1, 0.03, 0.04], [-0.83, TT + 0.04, -1.52], pal.coral, { r: 0.012 })
    S('counter', -0.95, 0.72, -1.2, { deep: true, stand: true })

    // 台面上的位置
    S('counter', -1.7, TT, -1.15)
    S('counter', -0.4, TT, -1.15, { easy: true })
    S('counter', 0.88, TT, -1.15)

    // —— 灶台 ——
    const SX = 0.355
    kit.box(root, [0.58, 0.02, 0.5], [SX, TT, -1.29], dark, { r: 0.008 })
    ;[[-0.15, -0.12], [0.15, -0.12], [-0.15, 0.12], [0.15, 0.12]].forEach(function (p, i) {
      kit.cyl(root, [0.09, 0.09, 0.012], [SX + p[0], TT + 0.02, -1.29 + p[1]], '#2E3142', { seg: 16, cast: false })
      kit.cyl(root, [0.045, 0.045, 0.016], [SX + p[0], TT + 0.02, -1.29 + p[1]], i === 2 ? '#FF7A4A' : '#6C7088',
        i === 2 ? { seg: 12, cast: false, emissive: '#FF5A2A', emissiveIntensity: 0.6 } : { seg: 12, cast: false })
    })
    S('stove', 0.18, 0.94, -1.18)
    S('stove', 0.53, 0.94, -1.18)

    // —— 抽油烟机 ——
    kit.box(root, [0.66, 0.06, 0.5], [SX, 1.6, -1.35], pal.coral, { r: 0.02 })
    frustum(root, 0.62, 0.3, 0.48, 0.26, [SX, 1.66, -1.36], pal.white)
    kit.box(root, [0.3, 0.9, 0.28], [SX, 1.9, -1.45], pal.white, { r: 0.02 })

    // —— 吊柜（底边 1.62） ——
    const UY = 1.62
    const UH = 0.68
    const UZ = -1.43
    const UF = UZ + 0.17
    ;[[-1.98, -1.52], [-0.42, 0.0], [0.7, 1.08]].forEach(function (u) {
      const w = u[1] - u[0]
      const cx = (u[0] + u[1]) / 2
      kit.box(root, [w, UH, 0.34], [cx, UY, UZ], cab, { r: 0.02 })
      kit.box(root, [w + 0.04, 0.04, 0.38], [cx, UY + UH, UZ + 0.01], cabD, { r: 0.012 })
      kit.box(root, [w - 0.06, UH - 0.08, 0.03], [cx, UY + 0.04, UF + 0.015], cabL, { r: 0.025 })
      kit.sphere(root, 0.026, [cx + (u[0] < -1 ? w / 2 - 0.08 : -w / 2 + 0.08), UY + 0.12, UF + 0.04], pal.butter, { seg: 10 })
      S('cabinet', cx, UY + UH + 0.04, UZ, { deep: true })
    })

    // —— 窗（水槽上方）+ 小帘头 ——
    kit.windowPane(root, [-0.95, 1.32, -1.6], 0.8, 0.72, 'back', { frame: pal.white })
    kit.box(root, [1.0, 0.13, 0.08], [-0.95, 2.1, -1.53], pal.coral, { r: 0.05 })
    ;[-1.35, -1.15, -0.95, -0.75, -0.55].forEach(function (x) {
      kit.sphere(root, 0.04, [x, 2.1, -1.49], '#FFB3BE', { seg: 10, scale: [1, 1, 0.6] })
    })
    S('sill', -1.15, 1.26, -1.44, { deep: true })
    S('sill', -0.75, 1.26, -1.44)

    // —— 冰箱（右后角） ——
    const FX = 1.54
    const fridge = '#FF8C9B'
    kit.box(root, [0.8, 1.8, 0.66], [FX, 0.06, -1.26], fridge, { r: 0.1 })
    kit.box(root, [0.72, 0.5, 0.04], [FX, 1.28, -0.93], '#FFA6B2', { r: 0.05 })
    kit.box(root, [0.72, 1.07, 0.04], [FX, 0.14, -0.93], '#FFA6B2', { r: 0.05 })
    kit.box(root, [0.045, 0.28, 0.05], [FX - 0.28, 1.36, -0.89], pal.white, { r: 0.02 })
    kit.box(root, [0.045, 0.42, 0.05], [FX - 0.28, 0.66, -0.89], pal.white, { r: 0.02 })
    kit.sphere(root, 0.06, [FX + 0.18, 1.55, -0.905], pal.butter, { seg: 12, scale: [1, 1, 0.35] })
    kit.sphere(root, 0.05, [FX + 0.06, 1.62, -0.905], pal.sky, { seg: 12, scale: [1, 1, 0.35] })
    ;[[-0.32, -1.52], [0.32, -1.52], [-0.32, -1.0], [0.32, -1.0]].forEach(function (p) {
      kit.cyl(root, [0.035, 0.035, 0.06], [FX + p[0], 0, p[1]], dark, { seg: 10 })
    })
    S('fridge', FX - 0.19, 1.86, -1.26, { deep: true })
    S('fridge', FX + 0.19, 1.86, -1.26, { deep: true })

    // —— 左墙开放储物架 ——
    const PX = -1.79
    const PZ = -0.67
    kit.box(root, [0.02, 1.86, 0.5], [-1.97, 0, PZ], pal.butter, { r: 0.004 })
    kit.box(root, [0.38, 1.86, 0.04], [PX, 0, PZ - 0.23], pal.wood, { r: 0.012 })
    // 朝玩家这一侧不封板，只留一根细柱，不然正面看不到格子里的东西
    kit.box(root, [0.05, 1.86, 0.05], [-1.625, 0, PZ + 0.225], pal.wood, { r: 0.015 })
    ;[0.12, 0.68, 1.24].forEach(function (y) {
      kit.box(root, [0.38, 0.04, 0.46], [PX, y - 0.04, PZ], pal.woodLight, { r: 0.01 })
    })
    kit.box(root, [0.42, 0.05, 0.56], [PX, 1.86, PZ], pal.woodDark, { r: 0.015 })
    S('shelf', PX + 0.03, 0.12, PZ, { deep: true })
    S('shelf', PX + 0.03, 0.68, PZ)
    S('shelf', PX + 0.03, 1.24, PZ)
    S('shelf', PX, 1.91, PZ, { deep: true })

    // —— 左墙挂钟 ——
    const clk = kit.group(root, [-1.985, 2.05, 0.05], Math.PI / 2)
    kit.cyl(clk, [0.17, 0.17, 0.03], [0, 0, 0.02], pal.paper, { rot: [Math.PI / 2, 0, 0], center: true, seg: 20 })
    kit.torus(clk, 0.17, 0.035, [0, 0, 0.03], pal.coral)
    kit.box(clk, [0.025, 0.11, 0.02], [0, 0, 0.045], pal.ink, { r: 0.004 })
    kit.box(clk, [0.08, 0.025, 0.02], [0.035, 0, 0.045], pal.ink, { r: 0.004 })

    // —— 右墙小推车（矮） ——
    const CX = 1.72
    const cart = pal.lilac
    kit.box(root, [0.46, 0.05, 1.0], [CX, 0.75, 0], cart, { r: 0.02 })
    kit.box(root, [0.42, 0.04, 0.94], [CX, 0.16, 0], '#E1D4FF', { r: 0.015 })
    ;[[-0.19, -0.45], [0.19, -0.45], [-0.19, 0.45], [0.19, 0.45]].forEach(function (p) {
      kit.cyl(root, [0.025, 0.025, 0.7], [CX + p[0], 0.06, p[1]], '#A88EEA', { seg: 10 })
      kit.sphere(root, 0.04, [CX + p[0], 0.04, p[1]], dark, { seg: 10 })
    })
    S('cart', CX, 0.8, -0.24)
    S('cart', CX, 0.8, 0.24, { easy: true })
    S('cart', CX, 0.2, 0.0, { deep: true })

    // —— 地垫（水槽前） ——
    kit.plane(root, [1.15, 0.52], [-0.95, 0.002, -0.62], pal.coral, { r: 0.006 })
    kit.plane(root, [0.95, 0.34], [-0.95, 0.014, -0.62], '#FFD2D9', { r: 0.006 })
    S('floor', -1.25, 0.03, -0.62)

    // —— 小圆桌 + 两只圆凳 ——
    const TX = -0.25
    const TZ = 0.35
    // 餐区圆地毯（天蓝，呼应橱柜），把桌凳“框”成一组，前部地面不再一片空
    kit.plane(root, [2.0, 1.36], [TX, 0.002, 0.5], '#9EDCF5', { round: true })
    kit.plane(root, [1.6, 1.04], [TX, 0.014, 0.5], '#D9F3FD', { round: true })
    kit.cyl(root, [0.26, 0.24, 0.05], [TX, 0, TZ], pal.woodDark, { seg: 18 })
    kit.cyl(root, [0.06, 0.06, 0.55], [TX, 0.05, TZ], pal.wood, { seg: 12 }) // 顶离桌面留够距离，描边不冒出桌面
    kit.cyl(root, [0.48, 0.48, 0.05], [TX, 0.66, TZ], top, { seg: 26 })
    kit.cyl(root, [0.36, 0.36, 0.012], [TX, 0.71, TZ], '#FFFFFF', { seg: 24, cast: false })
    S('table', TX - 0.2, 0.72, TZ - 0.1, { easy: true })
    S('table', TX + 0.2, 0.72, TZ - 0.1, { easy: true })
    S('table', TX, 0.72, TZ + 0.22)
    S('floor', 0.05, 0.026, 0.48, { deep: true })

    ;[[-0.97, 0.62, pal.butter, '#FFF1A8'], [0.47, 0.62, pal.mint, '#DDF8E8']].forEach(function (s) {
      ;[[-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12], [0.12, 0.12]].forEach(function (p) {
        kit.cyl(root, [0.024, 0.03, 0.4], [s[0] + p[0], 0, s[1] + p[1]], pal.woodDark, { seg: 8 })
      })
      kit.box(root, [0.28, 0.03, 0.03], [s[0], 0.16, s[1] - 0.12], pal.woodDark, { r: 0.01 })
      kit.box(root, [0.28, 0.03, 0.03], [s[0], 0.16, s[1] + 0.12], pal.woodDark, { r: 0.01 })
      kit.cyl(root, [0.21, 0.21, 0.06], [s[0], 0.39, s[1]], s[2], { seg: 20, r: 0.02 })
      kit.cyl(root, [0.19, 0.2, 0.05], [s[0], 0.45, s[1]], s[3], { seg: 20 })
    })
    S('chair', -0.97, 0.5, 0.62, { easy: true })
    S('chair', 0.47, 0.5, 0.62)

    // 不做吊灯：顶面敞开，吊线没处挂；而且从任何角度看都正好挡在窗和吊柜前面。

    // —— 垃圾桶 ——
    kit.cyl(root, [0.17, 0.19, 0.44], [1.7, 0, 1.12], pal.moss, { seg: 18 })
    kit.cyl(root, [0.2, 0.2, 0.05], [1.7, 0.44, 1.12], '#3FAF6E', { seg: 18 })
    kit.box(root, [0.12, 0.03, 0.08], [1.7, 0.01, 1.32], dark, { r: 0.01 })
    S('bin', 1.7, 0.49, 1.12)

    // —— 角落盆栽（矮） ——
    kit.plant(root, [-1.7, 0, 0.55], 0.6, { pot: pal.sky })

    // —— 其余地面空位 ——
    // 前沿两个地面位往里收：再靠前会被卧室梳妆台、大厅大盆栽挡住
    S('floor', -1.4, 0.02, 1.0, { easy: true })
    S('floor', -1.4, 0.02, -0.12)
    S('floor', 0.78, 0.02, -0.62)
    S('floor', 0.95, 0.02, 0.95)

    return spots
  },
}
