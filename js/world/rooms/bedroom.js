// 卧室（左列二楼）：大床靠后墙居中，左后角大衣柜，右墙梳妆台+小凳，右前矮书柜，床尾凳压在圆地毯上。
// 布局（俯视，x 向右、z 朝玩家）：
//   后墙：衣柜 x[-1.95,-1.25] | 左床头柜 x[-1.22,-0.8] | 床 x[-0.8,0.7] z[-1.55,0.42] | 右床头柜 x[0.7,1.12]
//   右墙：梳妆台 z[-1.45,-0.55]（镜子在 z<-0.4 区域），矮书柜 z[0.05,0.95] 高 0.75
//   前部只放矮东西：床尾凳、软墩、地毯、盆栽。
module.exports = {
  id: 'bedroom',
  name: '卧室',
  style: { wall: '#E6DBFF', floor: '#F2C98A', floor2: '#E6B574', floorKind: 'wood', trim: '#FFFFFF' },

  build: function (root, kit) {
    const pal = kit.pal
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }
    const HALF = Math.PI / 2

    const lilacDeep = '#9C86EC'
    const pink = '#FFB8CC'
    const pinkDeep = '#FF8FAE'

    // —— 窗 + 窗帘（窗在床头上方）——
    const wx = -0.05
    kit.windowPane(root, [wx, 1.45, -1.6], 0.9, 0.75, 'back')
    kit.cyl(root, [0.03, 0.03, 1.6], [wx, 2.42, -1.52], pal.woodDark, { rot: [0, 0, HALF], center: true, seg: 10 })
    kit.sphere(root, 0.05, [wx - 0.82, 2.42, -1.52], pal.woodDark, { seg: 10 })
    kit.sphere(root, 0.05, [wx + 0.82, 2.42, -1.52], pal.woodDark, { seg: 10 })
    ;[-1, 1].forEach(function (s) {
      const cx = wx + s * 0.63
      kit.box(root, [0.24, 1.12, 0.09], [cx, 1.28, -1.5], pinkDeep, { r: 0.04 })
      // 窗帘绑带
      kit.box(root, [0.27, 0.06, 0.12], [cx, 1.62, -1.5], pal.butter, { r: 0.025 })
    })
    S('sill', wx - 0.28, 1.39, -1.48, { deep: true })
    S('sill', wx + 0.28, 1.39, -1.48, { deep: true })

    // —— 大床 ——
    const bx = -0.05
    // 云朵床头板
    kit.box(root, [1.5, 0.72, 0.1], [bx, 0.18, -1.53], lilacDeep, { r: 0.05 })
    kit.cyl(root, [0.3, 0.3, 0.1], [bx, 0.88, -1.53], lilacDeep, { rot: [HALF, 0, 0], center: true })
    kit.cyl(root, [0.22, 0.22, 0.1], [bx - 0.5, 0.86, -1.53], lilacDeep, { rot: [HALF, 0, 0], center: true })
    kit.cyl(root, [0.22, 0.22, 0.1], [bx + 0.5, 0.86, -1.53], lilacDeep, { rot: [HALF, 0, 0], center: true })
    ;[-0.4, 0, 0.4].forEach(function (dx) {
      kit.sphere(root, 0.03, [bx + dx, 0.72, -1.475], pal.butter, { seg: 8 })
    })
    // 床架 + 床脚
    kit.box(root, [1.5, 0.22, 1.9], [bx, 0.08, -0.55], pal.woodLight, { r: 0.05 })
    ;[[-0.68, -1.42], [0.58, -1.42], [-0.68, 0.32], [0.58, 0.32]].forEach(function (p) {
      kit.cyl(root, [0.05, 0.04, 0.08], [p[0], 0, p[1]], pal.woodDark, { seg: 10 })
    })
    // 床尾板（矮）
    kit.box(root, [1.5, 0.42, 0.08], [bx, 0.08, 0.38], lilacDeep, { r: 0.04 })
    // 床垫
    kit.box(root, [1.4, 0.2, 1.8], [bx, 0.3, -0.6], pal.cream, { r: 0.06 })
    // 厚被子（盖住床垫两侧往下垂）
    kit.box(root, [1.52, 0.32, 1.3], [bx, 0.26, -0.3], pink, { r: 0.07 })
    // 被子上的两道花边（横跨被面）
    kit.box(root, [1.54, 0.33, 0.07], [bx, 0.255, -0.22], pinkDeep, { r: 0.03, cast: false })
    kit.box(root, [1.54, 0.33, 0.07], [bx, 0.255, 0.26], pinkDeep, { r: 0.03, cast: false })
    // 被头翻边
    kit.box(root, [1.55, 0.1, 0.24], [bx, 0.52, -0.9], pal.white, { r: 0.04 })
    // 枕头
    kit.box(root, [0.58, 0.17, 0.34], [bx - 0.36, 0.5, -1.28], '#ECE4FF', { r: 0.08, rot: [-0.25, 0.06, 0] })
    kit.box(root, [0.58, 0.17, 0.34], [bx + 0.33, 0.5, -1.28], '#ECE4FF', { r: 0.08, rot: [-0.25, -0.06, 0] })
    kit.box(root, [0.36, 0.3, 0.12], [bx - 0.02, 0.56, -1.12], pal.butter, { r: 0.06, rot: [-0.3, 0, 0] })
    S('bed', bx - 0.42, 0.58, -0.58, { easy: true })
    S('bed', bx + 0.38, 0.58, -0.5)
    S('bed', bx - 0.3, 0.58, 0.1, { easy: true })
    S('bed', bx + 0.42, 0.58, 0.12)

    // —— 床头柜 ×2 + 圆球夜灯 ——
    function nightstand(cx, lampX) {
      ;[[-0.16, -1.53], [0.16, -1.53], [-0.16, -1.22], [0.16, -1.22]].forEach(function (p) {
        kit.cyl(root, [0.03, 0.025, 0.08], [cx + p[0], 0, p[1]], pal.woodDark, { seg: 8 })
      })
      kit.box(root, [0.42, 0.42, 0.38], [cx, 0.08, -1.38], pal.white, { r: 0.04 })
      kit.box(root, [0.46, 0.05, 0.42], [cx, 0.5, -1.38], pal.woodLight, { r: 0.02 })
      kit.box(root, [0.34, 0.15, 0.03], [cx, 0.28, -1.185], '#E9DEFF', { r: 0.02 })
      kit.box(root, [0.34, 0.14, 0.03], [cx, 0.11, -1.185], '#E9DEFF', { r: 0.02 })
      kit.sphere(root, 0.025, [cx, 0.355, -1.165], pinkDeep, { seg: 8 })
      kit.sphere(root, 0.025, [cx, 0.18, -1.165], pinkDeep, { seg: 8 })
      kit.cyl(root, [0.075, 0.06, 0.05], [lampX, 0.55, -1.48], pal.woodDark, { seg: 12 })
      kit.sphere(root, 0.1, [lampX, 0.69, -1.48], pal.butter, { emissive: '#FFE07A', emissiveIntensity: 0.6, seg: 14 })
    }
    // 夜灯靠外侧放，贴纸放内侧，别互相挡
    nightstand(-1.01, -1.15)
    nightstand(0.91, 1.05)
    S('nightstand', -0.93, 0.55, -1.27, { stand: true })
    S('nightstand', 0.83, 0.55, -1.27, { stand: true })

    // —— 左后角大衣柜 ——
    const wcx = -1.6
    const wcz = -1.29
    kit.box(root, [0.7, 1.9, 0.58], [wcx, 0.1, wcz], pal.white, { r: 0.04 })
    kit.box(root, [0.76, 0.07, 0.62], [wcx, 2.0, wcz], pal.woodLight, { r: 0.025 })
    kit.box(root, [0.74, 0.1, 0.6], [wcx, 0.02, wcz], pal.woodLight, { r: 0.025 })
    ;[-1, 1].forEach(function (s) {
      kit.box(root, [0.31, 1.7, 0.03], [wcx + s * 0.165, 0.18, -0.995], '#BFA8FF', { r: 0.03 })
      kit.box(root, [0.21, 0.6, 0.02], [wcx + s * 0.165, 1.12, -0.975], '#F3EDFF', { r: 0.03 })
      kit.box(root, [0.21, 0.6, 0.02], [wcx + s * 0.165, 0.38, -0.975], '#F3EDFF', { r: 0.03 })
      kit.sphere(root, 0.03, [wcx + s * 0.05, 1.0, -0.965], pal.butter, { seg: 8 })
    })
    S('wardrobe', wcx, 2.07, wcz, { deep: true, r: 0.22 })
    // 衣柜旁墙上的小画
    kit.picture(root, [-1.01, 1.3, -1.6], 0.34, 0.42, pal.skyLight, { frame: pal.white, motif: pal.butter, motif2: pinkDeep })

    // —— 右墙梳妆台 + 椭圆镜 + 小凳（组转 -90°，组内按“贴后墙朝 +z”来摆）——
    const dg = kit.group(root, [1.75, 0, -1.0], -HALF)
    ;[[-0.38, -0.17], [0.38, -0.17], [-0.38, 0.17], [0.38, 0.17]].forEach(function (p) {
      kit.cyl(dg, [0.035, 0.025, 0.15], [p[0], 0, p[1]], pal.woodDark, { seg: 8 })
    })
    kit.box(dg, [0.9, 0.6, 0.44], [0, 0.15, 0], pal.white, { r: 0.04 })
    kit.box(dg, [0.96, 0.05, 0.48], [0, 0.75, 0], pal.woodLight, { r: 0.02 })
    ;[-0.215, 0.215].forEach(function (dx) {
      kit.box(dg, [0.39, 0.22, 0.03], [dx, 0.47, 0.225], pink, { r: 0.025 })
      kit.box(dg, [0.39, 0.22, 0.03], [dx, 0.21, 0.225], pink, { r: 0.025 })
      kit.sphere(dg, 0.025, [dx, 0.58, 0.245], pal.white, { seg: 8 })
      kit.sphere(dg, 0.025, [dx, 0.32, 0.245], pal.white, { seg: 8 })
    })
    // 镜子：竖椭圆，立在台面后沿，往房间前方转一点，默认镜头也看得见镜面
    const mg = kit.group(dg, [0, 0.8, -0.12], 0.5)
    kit.cyl(mg, [0.07, 0.09, 0.05], [0, 0, 0], pal.woodDark, { seg: 12 })
    kit.cyl(mg, [0.24, 0.24, 0.05], [0, 0.38, 0], lilacDeep, { rot: [HALF, 0, 0], center: true, scale: [1, 1, 1.3], seg: 28 })
    kit.cyl(mg, [0.195, 0.195, 0.02], [0, 0.38, 0.03], pal.skyLight, { rot: [HALF, 0, 0], center: true, scale: [1, 1, 1.3], seg: 28, emissive: '#BFE6FF', emissiveIntensity: 0.45, cast: false })
    kit.box(mg, [0.06, 0.24, 0.015], [-0.07, 0.3, 0.045], pal.white, { r: 0.006, rot: [0, 0, -0.5], cast: false })
    kit.sphere(mg, 0.04, [0, 0.72, 0], pal.butter, { seg: 10 })
    S('dresser', 1.7, 0.8, -1.32)
    S('dresser', 1.7, 0.8, -0.68, { easy: true })
    // 小圆凳
    kit.cyl(root, [0.13, 0.15, 0.32], [1.2, 0, -0.82], pal.woodLight, { seg: 16 })
    kit.cyl(root, [0.18, 0.18, 0.1], [1.2, 0.32, -0.82], pinkDeep, { seg: 18, r: 0.03 })
    S('stool', 1.2, 0.42, -0.82, { deep: true, r: 0.17, stand: true })

    // —— 右墙矮书柜 ——
    const bg = kit.group(root, [1.79, 0, 0.5], -HALF)
    kit.box(bg, [0.9, 0.03, 0.36], [0, 0.0, -0.01], pal.woodDark, { r: 0.004 })
    kit.box(bg, [0.9, 0.7, 0.03], [0, 0.04, -0.175], '#D8C8FF', { r: 0.004 })
    kit.box(bg, [0.05, 0.72, 0.38], [-0.425, 0.03, 0], pal.wood, { r: 0.02 })
    kit.box(bg, [0.05, 0.72, 0.38], [0.425, 0.03, 0], pal.wood, { r: 0.02 })
    kit.box(bg, [0.05, 0.68, 0.36], [0, 0.04, 0], pal.wood, { r: 0.02 })
    ;[0.03, 0.37].forEach(function (y) {
      kit.box(bg, [0.9, 0.04, 0.38], [0, y, 0], pal.woodLight, { r: 0.015 })
    })
    kit.box(bg, [0.96, 0.05, 0.42], [0, 0.7, 0], pal.woodLight, { r: 0.02 })
    const bookC = [pal.coral, pal.sky, pal.butter, pal.moss, lilacDeep, pal.amber]
    kit.books(bg, [-0.39, 0.07, 0], 4, bookC, { h: 0.26, d: 0.22 })
    kit.books(bg, [0.04, 0.07, 0], 3, bookC, { h: 0.26, d: 0.22, shift: 3 })
    kit.books(bg, [-0.39, 0.41, 0], 3, bookC, { h: 0.25, d: 0.22, shift: 2 })
    kit.books(bg, [0.18, 0.41, 0], 3, bookC, { h: 0.25, d: 0.22, shift: 5 })
    S('shelf', 1.78, 0.75, 0.27)
    S('shelf', 1.78, 0.75, 0.73, { easy: true })

    // —— 右床头柜上方的小墙架 ——
    kit.box(root, [0.5, 0.05, 0.2], [1.22, 1.5, -1.5], pal.woodLight, { r: 0.02 })
    ;[-0.17, 0.17].forEach(function (dx) {
      kit.box(root, [0.04, 0.12, 0.12], [1.22 + dx, 1.38, -1.54], pal.woodDark, { r: 0.012 })
    })
    S('shelf', 1.22, 1.55, -1.49, { deep: true })

    // —— 圆地毯 + 床尾凳 ——
    kit.plane(root, [2.6, 1.3], [-0.1, 0.012, 0.92], '#B9A2FF', { round: true })
    kit.plane(root, [2.05, 0.98], [-0.1, 0.024, 0.92], '#E2D6FF', { round: true })
    ;[[-0.55, 0.55], [0.45, 0.55], [-0.55, 0.81], [0.45, 0.81]].forEach(function (p) {
      kit.cyl(root, [0.035, 0.03, 0.28], [p[0], 0, p[1]], pal.wood, { seg: 10 })
    })
    kit.box(root, [1.16, 0.06, 0.38], [-0.05, 0.27, 0.68], pal.woodLight, { r: 0.025 })
    kit.box(root, [1.12, 0.12, 0.36], [-0.05, 0.33, 0.68], pal.butter, { r: 0.05 })
    ;[-0.35, 0.05, 0.4].forEach(function (dx) {
      kit.sphere(root, 0.02, [-0.05 + dx, 0.39, 0.86], pinkDeep, { seg: 8 })
    })
    S('bench', -0.35, 0.45, 0.68, { easy: true, stand: true })
    S('bench', 0.25, 0.45, 0.68, { stand: true })

    // —— 左边的胖软墩 ——
    kit.cyl(root, [0.3, 0.27, 0.3], [-1.4, 0, -0.25], '#5FD3BC', { seg: 20, r: 0.03 })
    kit.cyl(root, [0.26, 0.26, 0.07], [-1.4, 0.3, -0.25], '#C6F5E5', { seg: 20 })
    kit.torus(root, 0.29, 0.03, [-1.4, 0.15, -0.25], pal.butter, { rot: [HALF, 0, 0] })
    S('pouf', -1.4, 0.37, -0.25)
    // —— 右前角盆栽 ——
    kit.plant(root, [1.68, 0, 1.3], 0.6, { pot: pinkDeep })

    // —— 地面空位 ——
    S('floor', -1.35, 0.02, 0.75, { easy: true })
    S('floor', -1.1, 0.02, 1.28)
    S('floor', -0.45, 0.02, 1.28, { easy: true })
    S('floor', 0.05, 0.02, 1.12)
    S('floor', 0.55, 0.02, 1.25)
    S('floor', 1.2, 0.02, -0.15)
    S('floor', 1.25, 0.02, 1.0)
    S('floor', -1.68, 0.02, 0.35)
    S('floor', -0.97, 0.02, -0.82, { deep: true })
    // 床和右床头柜/梳妆台之间那条窄缝不放：镜头在本房间的左前方，整条缝被床挡住

    return spots
  },
}
