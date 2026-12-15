// 温馨小屋（最早的那栋）：粉色屋檐、糖果色房间；屋外草地、树、白栅栏小院、池塘。
// 一栋房子 = 7 个房间槽位各放一个房间文件 + 外壳颜色 + 屋外风景（槽位和规则见 houses/index.js）。
const kit = require('../kit')
const { mulberry32 } = require('../../game/rng')
const { tree, pine, shrubs, flowerBed, FLOWERS } = require('../scenery')
const pal = kit.pal

module.exports = {
  id: 'classic',
  name: '温馨小屋',
  // 每个物品位置提前量好的表（node tools/build-spots.mjs）
  spotData: require('./classic-spots'),
  rooms: {
    kitchen: require('../rooms/kitchen'),
    living: require('../rooms/living'),
    study: require('../rooms/study'),
    bath: require('../rooms/bath'),
    bedroom: require('../rooms/bedroom'),
    kids: require('../rooms/kids'),
    hall: require('../rooms/hall'),
  },
  // 外壳：屋檐、地基板、地基前缘
  shell: { eave: pal.coral, base: '#FFF1DC', edge: pal.woodLight },

  // 草地、树、花坛、小路、池塘、远山、云——背景，不挡房子：房子前面和右边（镜头那一侧）只放矮的东西，
  // 高树只放在墙后、左右两角。位置用固定种子随机抖动，不排成一字长队。
  scenery: function (root, H) {
    const X1 = H.x1
    const Z1 = H.z1
    const gy = -0.22
    const rng = mulberry32(20260)
    // 草地够大：全屋视角（镜头拉到最远）时画面下沿和两侧都看不到草地的边
    kit.box(root, [84, 0.7, 76], [4, gy - 1.17, 4], '#9A6B45', { r: 0.25, cast: false })
    kit.box(root, [84.4, 0.3, 76.4], [4, gy - 0.3, 4], '#7ED86C', { r: 0.2, cast: false })
    // 草地上深浅不一的色斑（扁圆片），打破一整块平铺的绿
    for (let i = 0; i < 26; i++) {
      const back = i % 2 === 0
      const x = back ? -30 + rng() * 44 : 6 + rng() * 16
      const z = back ? -30 + rng() * 22 : 8 + rng() * 14
      const r = 1.2 + rng() * 2.2
      kit.cyl(root, [1, 1, 0.02], [x, gy, z], i % 3 ? '#74D163' : '#8BE07A', { scale: [r, 1, r * (0.6 + rng() * 0.4)], cast: false, recv: false, outline: false, seg: 18 })
    }
    // 远处一圈缓坡小山（挡住草地的后边沿，全屋视角画面上部是山和树，不是空草地）
    ;[[-34, -30, 12, '#6FD27A'], [-14, -34, 14, '#62C96F'], [6, -32, 11, '#6FD27A'], [-36, -10, 10, '#62C96F'], [-38, 8, 9, '#6FD27A']].forEach(function (h) {
      kit.sphere(root, 1, [h[0], gy - 0.4, h[1]], h[3], { scale: [h[2], h[2] * 0.32, h[2] * 0.8], cast: false, seg: 20 })
    })
    // 墙后的树：离墙 4 米以外（单间视角里树冠只从墙后探个头），越远越大、越密，圆冠和松树混着
    const backTrees = [[-12, -9.5, 1.0], [-6.5, -10.5, 0.85], [-1, -9.8, 0.95], [4.5, -10.6, 1.0], [10, -9.6, 0.85], [14, -11, 1.1],
      [-12.8, -3, 0.9], [-13.6, 3.5, 1.05], [-12.6, 10.5, 0.9]]
    for (let i = 0; i < 22; i++) {
      const a = rng()
      // 后面一条（z -13…-26）和左面一条（x -15…-26）
      if (i % 3 === 2) backTrees.push([-15 - rng() * 11, -6 + a * 22, 0.9 + rng() * 0.7])
      else backTrees.push([-28 + a * 44, -13 - rng() * 13, 0.9 + rng() * 0.8])
    }
    backTrees.forEach(function (t, i) {
      const tone = i % 3 === 0 ? '#5ED08A' : i % 3 === 1 ? '#4CC77F' : '#3DB873'
      if (i > 8 && i % 4 === 1) pine(root, t[0], t[1], t[2], '#3FAE70')
      else tree(root, t[0], t[1], t[2], tone)
    })
    // 左下角、右边两侧的小树（画面两角，不压房子）
    ;[[-11.5, 14, 0.8], [-14, 9, 0.7], [17, -7, 0.8], [19, -2, 0.65]].forEach(function (t, i) {
      tree(root, t[0], t[1], t[2], i % 2 ? '#5ED08A' : '#4CC77F')
    })
    // 门前一条弯弯的石板小路（从大厅前沿往右前方去）
    for (let i = 0; i < 11; i++) {
      const u = i / 10
      const x = 2.6 + u * 11 + Math.sin(u * Math.PI * 1.4) * 1.6
      const z = Z1 + 1.0 + u * 9
      const r = 0.36 + (i % 2) * 0.06
      kit.cyl(root, [1, 1, 0.06], [x, gy, z], '#F4E6CC', { scale: [r * 1.25, 1, r], rot: rng() * 3, cast: false, seg: 12 })
    }
    // 花坛和灌木丛（3–4 团一簇，散开放）
    ;[[-4.5, 10.2, 1.4], [12.4, 1.2, 1.2], [15.5, 9.5, 1.5], [-9.6, 12.4, 1.0]].forEach(function (f) { flowerBed(root, rng, f[0], f[1], f[2]) })
    ;[[-7, 8.6, 3], [-1, 9.4, 4], [10.4, 11.6, 3], [11.2, 7.4, 3], [11.6, -3.6, 4], [10.8, -6.8, 2], [6.5, 15.5, 3], [16.5, 4.2, 3], [-2.5, 16.2, 2]].forEach(function (b) {
      shrubs(root, rng, b[0], b[1], b[2])
    })
    // 院子：一圈白色矮栅栏（和房子前沿、右沿平行，小路那里留个门），院子里一块野餐布、一个沙坑、一张长凳
    const FZ = Z1 + 8
    const FX = X1 + 8
    const posts = []
    for (let x = -10; x <= FX; x += 0.9) if (x < 11.4 || x > 13.8) posts.push([x, FZ])
    for (let z = FZ - 0.9; z >= -8; z -= 0.9) posts.push([FX, z])
    posts.forEach(function (q) { kit.box(root, [0.1, 0.62, 0.1], [q[0], gy, q[1]], pal.white, { r: 0.03, cast: false }) })
    ;[0.22, 0.46].forEach(function (y) {
      kit.box(root, [11.4 + 10, 0.07, 0.05], [(-10 + 11.4) / 2, gy + y, FZ], pal.white, { r: 0.02, cast: false })
      kit.box(root, [FX - 13.8, 0.07, 0.05], [(13.8 + FX) / 2, gy + y, FZ], pal.white, { r: 0.02, cast: false })
      kit.box(root, [0.05, 0.07, FZ + 8], [FX, gy + y, (FZ - 8) / 2], pal.white, { r: 0.02, cast: false })
    })
    // 野餐布（红白格）+ 小篮子
    const blanket = kit.group(root, [12.2, gy, 9.6], 0.5)
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        kit.box(blanket, [0.5, 0.03, 0.5], [-0.75 + i * 0.5, 0, -0.75 + j * 0.5], (i + j) % 2 ? pal.white : pal.coral, { r: 0, cast: false, outline: false })
      }
    }
    kit.box(blanket, [2.04, 0.02, 2.04], [0, -0.004, 0], pal.ink, { r: 0, cast: false, outline: false })
    kit.box(blanket, [0.42, 0.28, 0.3], [0.4, 0.03, -0.3], pal.woodLight, { r: 0.05, cast: false })
    kit.sphere(blanket, 1, [-0.3, 0.14, 0.35], '#FF4D5E', { scale: [0.12, 0.12, 0.12], cast: false, seg: 10 })
    // 沙坑：木框 + 沙子 + 小桶
    const sand = kit.group(root, [3.4, gy, 12.6], -0.2)
    kit.box(sand, [2.2, 0.22, 1.6], [0, 0, 0], pal.wood, { r: 0.04, cast: false })
    kit.box(sand, [1.95, 0.24, 1.35], [0, 0, 0], '#FBE3A6', { r: 0.03, cast: false, outline: false })
    kit.cyl(sand, [0.13, 0.16, 0.24], [0.5, 0.22, 0.2], pal.sky, { cast: false, seg: 12 })
    kit.sphere(sand, 1, [-0.4, 0.3, -0.2], '#FBD98A', { scale: [0.28, 0.14, 0.28], cast: false, seg: 10, outline: false })
    // 长凳
    const bench = kit.group(root, [8.6, gy, 13.2], 0)
    kit.box(bench, [1.6, 0.08, 0.42], [0, 0.4, 0], pal.wood, { r: 0.03, cast: false })
    kit.box(bench, [1.6, 0.36, 0.06], [0, 0.48, -0.2], pal.wood, { r: 0.02, cast: false })
    ;[-0.65, 0.65].forEach(function (x) { kit.box(bench, [0.1, 0.4, 0.38], [x, 0, 0], pal.woodDark, { r: 0.02, cast: false }) })
    // 栅栏外两角的树
    ;[[-4, 19, 0.9], [20.5, 5, 0.85], [19, 12.5, 0.7]].forEach(function (t, i) { tree(root, t[0], t[1], t[2], i % 2 ? '#4CC77F' : '#5ED08A') })
    // 右边一个小池塘，漂两片荷叶
    kit.cyl(root, [1, 1, 0.08], [14.6, gy, -1.4], '#FFF1DC', { scale: [2.3, 1, 1.6], cast: false, seg: 28 })
    kit.cyl(root, [1, 1, 0.1], [14.6, gy + 0.01, -1.4], '#7ED4FF', { scale: [2.0, 1, 1.35], cast: false, seg: 28, outline: false })
    ;[[14.0, -1.8, 0.32], [15.3, -0.9, 0.24]].forEach(function (l) {
      kit.cyl(root, [1, 1, 0.03], [l[0], gy + 0.11, l[1]], '#4CC77F', { scale: [l[2], 1, l[2]], cast: false, seg: 12 })
    })
    // 云
    const clouds = [[-22, 12, -28, 1.3], [-6, 14, -34, 1.0], [8, 11, -26, 0.9], [20, 14, -36, 1.3], [32, 11, -30, 1.0], [-36, 15, -32, 1.4], [-30, 9, -6, 1.1], [30, 13, -10, 1.2], [-26, 12, 14, 1.0]]
    clouds.forEach(function (c) {
      const s = c[3]
      kit.sphere(root, 1.0 * s, [c[0], c[1], c[2]], '#FFFFFF', { scale: [1.3, 0.8, 0.8], cast: false, recv: false })
      kit.sphere(root, 0.8 * s, [c[0] + 1.1 * s, c[1] - 0.12, c[2]], '#FFFFFF', { scale: [1.2, 0.8, 0.8], cast: false, recv: false })
      kit.sphere(root, 0.7 * s, [c[0] - 1.1 * s, c[1] - 0.2, c[2]], '#FFFFFF', { scale: [1.2, 0.75, 0.8], cast: false, recv: false })
    })
  },
}
