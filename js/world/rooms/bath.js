// 浴室（右列三楼）：明亮干净的水蓝色调。左后泡泡浴缸 + 帘子，中后立柱洗手台 + 圆镜，右后洗衣机 + 置物架，
// 左前矮马桶，右墙毛巾架，前部只放浴室垫、小凳、盆栽这类矮东西。规则见 kit.js 顶部。
module.exports = {
  id: 'bath',
  name: '浴室',
  style: { wall: '#D4F3F5', wainscot: '#A6E2EA', wainscotH: 1.0, floor: '#FFFFFF', floor2: '#BDE6EE', floorKind: 'tile', trim: '#FFFFFF' },

  build: function (root, kit) {
    const pal = kit.pal
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }
    const PI = Math.PI
    const chrome = '#C9D6DE'

    // —— 泡泡浴缸（左后，x -1.95..-0.45，z -1.58..-0.82） ——
    const tubC = '#FFA9C0'
    const tx = -1.2
    const tz = -1.2
    kit.box(root, [1.5, 0.5, 0.12], [tx, 0.1, -1.52], tubC, { r: 0.05 })
    kit.box(root, [1.5, 0.5, 0.12], [tx, 0.1, -0.88], tubC, { r: 0.05 })
    kit.box(root, [0.1, 0.5, 0.76], [-1.9, 0.1, tz], tubC, { r: 0.04 })
    kit.box(root, [0.28, 0.5, 0.76], [-0.59, 0.1, tz], tubC, { r: 0.05 })
    kit.box(root, [1.14, 0.32, 0.54], [-1.29, 0.1, tz], '#9FE3F5', { r: 0.02 }) // 水面 y=0.42
    // 白色缸沿（顶 y=0.65），右端是宽台面
    kit.box(root, [1.56, 0.05, 0.16], [tx, 0.6, -1.52], pal.white, { r: 0.02 })
    kit.box(root, [1.56, 0.05, 0.16], [tx, 0.6, -0.88], pal.white, { r: 0.02 })
    kit.box(root, [0.15, 0.05, 0.8], [-1.9, 0.6, tz], pal.white, { r: 0.02 })
    kit.box(root, [0.32, 0.05, 0.8], [-0.59, 0.6, tz], pal.white, { r: 0.02 })
    kit.box(root, [1.5, 0.06, 0.02], [tx, 0.3, -0.815], pal.coral, { r: 0.008, cast: false })
    ;[[-1.83, -1.5], [-0.57, -1.5], [-1.83, -0.9], [-0.57, -0.9]].forEach(function (p) {
      kit.sphere(root, 0.065, [p[0], 0.065, p[1]], pal.butter, { seg: 12 })
    })
    // 泡泡：堆在左端和水面前后两边，中间留给物品
    const foam = [
      [-1.74, 0.5, -1.22, 0.14], [-1.72, 0.62, -1.38, 0.1], [-1.76, 0.48, -1.0, 0.1], [-1.66, 0.7, -1.18, 0.08],
      [-1.3, 0.46, -1.38, 0.08], [-1.12, 0.48, -1.4, 0.1], [-0.88, 0.46, -1.39, 0.09], [-1.0, 0.58, -1.42, 0.07],
      [-1.24, 0.44, -1.0, 0.065], [-0.82, 0.45, -1.0, 0.075],
    ]
    foam.forEach(function (b, i) {
      kit.sphere(root, b[3], [b[0], b[1], b[2]], i % 3 ? pal.white : '#E6F6FF', { seg: 12 })
    })
    S('tub', -1.45, 0.42, -1.2, { deep: true })
    S('tub', -1.0, 0.42, -1.2)
    S('tub', -0.58, 0.65, -1.15)
    S('tub', -1.22, 0.65, -0.88, { easy: true, r: 0.18 })

    // 龙头 + 花洒（贴后墙）
    kit.cyl(root, [0.022, 0.022, 1.1], [-1.48, 0.72, -1.55], chrome, { seg: 10 })
    kit.box(root, [0.06, 0.05, 0.14], [-1.48, 0.76, -1.5], chrome, { r: 0.015 })
    kit.sphere(root, 0.035, [-1.6, 0.8, -1.55], pal.coral, { seg: 10 })
    kit.sphere(root, 0.035, [-1.36, 0.8, -1.55], pal.sky, { seg: 10 })
    kit.box(root, [0.04, 0.04, 0.2], [-1.48, 1.8, -1.48], chrome, { r: 0.012 })
    kit.cyl(root, [0.05, 0.11, 0.08], [-1.48, 1.72, -1.38], chrome, { seg: 14 })

    // —— 小窗（浴缸上方） ——
    kit.windowPane(root, [-0.85, 1.3, -1.6], 0.62, 0.62, 'back')
    S('sill', -1.05, 1.24, -1.5, { deep: true, r: 0.18 })
    S('sill', -0.65, 1.24, -1.5, { deep: true, r: 0.18 })

    // —— 立柱洗手台 + 圆镜（中后） ——
    const sx = 0.2
    const sz = -1.33
    kit.lathe(root, [[0.17, 0], [0.13, 0.06], [0.09, 0.22], [0.08, 0.52], [0.13, 0.74], [0.001, 0.74]], [sx, 0, sz], pal.white, { seg: 18 })
    kit.box(root, [0.8, 0.16, 0.5], [sx, 0.72, sz], pal.white, { r: 0.07 })
    kit.plane(root, [0.36, 0.26], [sx, 0.882, -1.31], '#BFE9F5', { round: true, outline: false })
    kit.cyl(root, [0.03, 0.03, 0.15], [sx, 0.88, -1.52], chrome, { seg: 10 })
    kit.box(root, [0.04, 0.04, 0.13], [sx, 1.0, -1.47], chrome, { r: 0.015, center: true })
    kit.sphere(root, 0.035, [sx - 0.12, 0.92, -1.52], pal.coral, { seg: 10 })
    kit.sphere(root, 0.035, [sx + 0.12, 0.92, -1.52], pal.sky, { seg: 10 })
    S('sink', -0.07, 0.88, -1.25, { easy: true, r: 0.18 })
    S('sink', 0.47, 0.88, -1.25, { r: 0.18 })
    kit.torus(root, 0.3, 0.045, [sx, 1.52, -1.55], pal.coral)
    kit.cyl(root, [0.29, 0.29, 0.02], [sx, 1.52, -1.565], '#BDE9FF', { rot: [PI / 2, 0, 0], center: true, emissive: '#BFE8FF', emissiveIntensity: 0.12 })
    kit.box(root, [0.05, 0.28, 0.01], [sx - 0.1, 1.42, -1.55], pal.white, { rot: [0, 0, -0.6], outline: false, cast: false })
    kit.box(root, [0.42, 0.07, 0.1], [sx, 1.92, -1.53], pal.butter, { r: 0.03, emissive: '#FFE27A', emissiveIntensity: 0.5 })

    // —— 滚筒洗衣机（右后） ——
    const wx = 1.02
    kit.box(root, [0.62, 0.84, 0.6], [wx, 0, -1.28], pal.white, { r: 0.06 })
    kit.box(root, [0.54, 0.12, 0.03], [wx, 0.66, -0.98], pal.lilac, { r: 0.012 })
    kit.cyl(root, [0.045, 0.045, 0.04], [wx + 0.16, 0.72, -0.96], pal.white, { rot: [PI / 2, 0, 0], center: true, seg: 12 })
    kit.sphere(root, 0.022, [wx - 0.12, 0.72, -0.965], pal.coral, { seg: 8 })
    kit.sphere(root, 0.022, [wx - 0.04, 0.72, -0.965], pal.moss, { seg: 8 })
    kit.torus(root, 0.19, 0.045, [wx, 0.33, -0.965], chrome)
    kit.cyl(root, [0.17, 0.17, 0.02], [wx, 0.33, -0.975], '#8FD8F5', { rot: [PI / 2, 0, 0], center: true, emissive: '#A8E4FF', emissiveIntensity: 0.3 })
    kit.sphere(root, 0.1, [wx - 0.04, 0.27, -1.0], pal.rose, { scale: [1, 0.6, 0.25], seg: 12, outline: false })
    S('washer', wx, 0.84, -1.28, { easy: true, r: 0.22 })

    // —— 置物架（右后角，x 1.42..1.97） ——
    const hx = 1.695
    const hz = -1.4
    kit.box(root, [0.55, 2.3, 0.02], [hx, 0.02, -1.585], '#A8E6EE', { r: 0.004 })
    kit.box(root, [0.04, 2.36, 0.36], [1.44, 0, hz], pal.white, { r: 0.015 })
    kit.box(root, [0.04, 2.36, 0.36], [1.95, 0, hz], pal.white, { r: 0.015 })
    ;[0.08, 0.64, 1.2, 1.76, 2.3].forEach(function (y) {
      kit.box(root, [0.55, 0.04, 0.38], [hx, y, hz], pal.woodLight, { r: 0.015 })
    })
    const towelC = [pal.rose, pal.sky, pal.butter, pal.mint, pal.lilac]
    ;[[0.68, 3], [1.24, 2], [1.8, 2]].forEach(function (b, k) {
      for (let i = 0; i < b[1]; i++) {
        kit.box(root, [0.2, 0.075, 0.28], [1.83, b[0] + i * 0.075, hz + 0.02], towelC[(i + k * 2) % towelC.length], { r: 0.03 })
      }
    })
    ;[-1.47, -1.33].forEach(function (z, i) {
      kit.cyl(root, [0.06, 0.06, 0.2], [1.83, 0.18, z], i ? pal.coral : pal.sky, { rot: [0, 0, PI / 2], center: true, seg: 12 })
    })
    S('shelf', 1.58, 0.12, hz + 0.02, { deep: true, r: 0.14 })
    S('shelf', 1.58, 0.68, hz + 0.02, { r: 0.14 })
    S('shelf', 1.58, 1.24, hz + 0.02, { r: 0.14 })
    S('shelf', 1.58, 1.8, hz + 0.02, { r: 0.14 })
    S('shelf', hx, 2.34, hz + 0.02, { deep: true, r: 0.16 })

    // —— 洗衣篮（置物架前） ——
    const bx = 1.62
    const bz = -0.82
    kit.lathe(root, [[0.2, 0], [0.22, 0.04], [0.25, 0.5]], [bx, 0, bz], '#EBBE7E', { seg: 18 })
    kit.torus(root, 0.25, 0.03, [bx, 0.5, bz], pal.woodDark, { rot: [PI / 2, 0, 0] })
    kit.torus(root, 0.235, 0.018, [bx, 0.2, bz], pal.wood, { rot: [PI / 2, 0, 0] })
    kit.torus(root, 0.245, 0.018, [bx, 0.36, bz], pal.wood, { rot: [PI / 2, 0, 0] })
    kit.cyl(root, [0.22, 0.22, 0.3], [bx, 0, bz], pal.lilac, { seg: 14, outline: false })
    // 搭在篮沿上的毛巾（外垂一片 + 沿上一截，别做成小方块免得像贴纸）
    kit.box(root, [0.26, 0.26, 0.03], [bx - 0.06, 0.25, bz + 0.3], pal.mint, { r: 0.012, rot: [-0.08, 0, 0] })
    kit.box(root, [0.26, 0.03, 0.12], [bx - 0.06, 0.505, bz + 0.24], pal.mint, { r: 0.012 })
    kit.box(root, [0.26, 0.04, 0.035], [bx - 0.06, 0.31, bz + 0.31], pal.white, { r: 0.01, rot: [-0.08, 0, 0], cast: false })
    S('hamper', bx, 0.3, bz, { deep: true, r: 0.2 })

    // —— 马桶（左前，侧放贴左墙，矮） ——
    const tz2 = -0.1
    // 马桶在左墙阴影里，白瓷带一点自发光，别发灰
    const tw = { emissive: '#FFFFFF', emissiveIntensity: 0.18 }
    kit.box(root, [0.2, 0.36, 0.46], [-1.86, 0.42, tz2], pal.white, Object.assign({ r: 0.05 }, tw))
    kit.box(root, [0.24, 0.05, 0.5], [-1.85, 0.78, tz2], pal.white, Object.assign({ r: 0.02 }, tw))
    kit.cyl(root, [0.025, 0.025, 0.03], [-1.74, 0.68, tz2 + 0.15], chrome, { rot: [0, 0, PI / 2], center: true, seg: 10 })
    kit.cyl(root, [0.15, 0.11, 0.24], [-1.5, 0, tz2], pal.white, Object.assign({ scale: [1.2, 1, 1], seg: 18 }, tw))
    kit.cyl(root, [0.17, 0.23, 0.17], [-1.48, 0.23, tz2], pal.white, Object.assign({ scale: [1.3, 1, 1], seg: 20 }, tw))
    kit.cyl(root, [0.235, 0.235, 0.025], [-1.47, 0.4, tz2], pal.white, Object.assign({ scale: [1.28, 1, 1], seg: 20 }, tw)) // 座圈
    kit.cyl(root, [0.22, 0.2, 0.04], [-1.48, 0.425, tz2], pal.sky, { scale: [1.28, 1, 1], seg: 20 }) // 盖子
    S('toilet', -1.84, 0.83, tz2, { r: 0.14 })
    S('toilet', -1.46, 0.465, tz2)
    // —— 浴室垫 + 洗手台前小圆垫 ——
    kit.plane(root, [0.85, 0.42], [-0.85, 0.012, -0.55], '#B39CFF', { r: 0.05 })
    kit.plane(root, [0.7, 0.32], [-0.85, 0.022, -0.55], '#DCD0FF', { r: 0.05, outline: false })
    kit.plane(root, [0.72, 0.46], [sx, 0.012, -0.8], pal.rose, { round: true })
    S('floor', -1.05, 0.03, -0.55, { easy: true })
    S('floor', -0.6, 0.03, -0.55)
    S('floor', 0.25, 0.03, -0.8)

    // —— 小凳子 ——
    const kx = 0.55
    const kz = 0.3
    ;[0, 2.09, 4.19].forEach(function (a) {
      kit.cyl(root, [0.028, 0.024, 0.34], [kx + Math.cos(a) * 0.12, 0, kz + Math.sin(a) * 0.12], pal.wood, { seg: 10 })
    })
    kit.cyl(root, [0.2, 0.2, 0.07], [kx, 0.33, kz], pal.butter, { seg: 20, r: 0.02 })
    S('stool', kx, 0.4, kz, { easy: true })

    // —— 角落盆栽（右前，矮） ——
    kit.plant(root, [1.7, 0, 1.22], 0.55, { pot: pal.sky })

    // —— 中前部大圆毛绒地毯（小凳就站在上面，让前半屋不空） ——
    kit.plane(root, [1.6, 1.1], [0.3, 0.012, 0.48], '#9EE6D2', { round: true })
    kit.plane(root, [1.2, 0.78], [0.3, 0.024, 0.48], '#CFF5E8', { round: true, outline: false })

    // —— 左墙前段木条长凳（矮 0.41，顺着左墙放，低角度也不挡马桶和浴室垫） ——
    const bnx = -1.72
    const bnz = 0.92
    const bench = kit.group(root, [bnx, 0, bnz], PI / 2) // 局部 x = 长凳长度方向（世界 -z）
    ;[-0.38, 0.38].forEach(function (dx) {
      kit.box(bench, [0.07, 0.36, 0.32], [dx, 0, 0], pal.wood, { r: 0.02 })
    })
    kit.box(bench, [0.7, 0.04, 0.04], [0, 0.12, 0], pal.woodDark, { r: 0.012 })
    ;[-0.11, 0, 0.11].forEach(function (dz) {
      kit.box(bench, [0.96, 0.05, 0.095], [0, 0.36, dz], pal.woodLight, { r: 0.02 })
    })
    S('bench', bnx, 0.41, bnz - 0.22, { r: 0.16, stand: true })
    S('bench', bnx, 0.41, bnz + 0.22, { easy: true, r: 0.16, stand: true })

    // —— 地面空位 ——
    S('floor', -0.25, 0.03, 0.55, { easy: true })
    S('floor', 0.4, 0.03, 0.82)
    S('floor', -0.85, 0.02, 0.4)
    S('floor', 1.05, 0.02, 1.05, { easy: true })
    S('floor', -1.1, 0.02, 1.05)
    S('floor', 0.0, 0.02, 1.25, { stand: true })
    S('floor', 1.4, 0.02, 0.3)
    S('floor', 1.05, 0.02, -0.65)
    S('floor', -0.15, 0.02, -1.25, { deep: true, r: 0.16 }) // 浴缸和洗手台之间；洗手台和洗衣机之间那条缝被洗衣机挡死
    S('floor', -1.4, 0.02, -0.68, { deep: true, r: 0.16, stand: true }) // 浴缸前、马桶后：再靠左墙，小件会被马桶挡住

    return spots
  },
}
