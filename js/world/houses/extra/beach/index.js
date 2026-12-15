// 海边小屋：白墙 + 浅海蓝，漂白木地板，藤编/浮木家具，条纹软垫，海浪蓝和珊瑚橙点缀，船舱圆窗、绳圈、救生圈、冲浪板。
// 屋外：一大片沙滩，房子后面（左上方远处）是海，海边有救生员高椅、沙丘、棕榈树，右边一条木栈道通到屋后，远处小帆船。
// 房子前面和右边（镜头那一侧）只放矮的：沙栅栏、躺椅、沙堡、小船、草丛；高的（棕榈、救生椅、竖插的冲浪板）放墙后和左边。
const kit = require('../../../kit')
const { mulberry32 } = require('../../../../game/rng')
const { B, rod, palm, grass, surfboard, lifebuoy } = require('./helpers')

const GY = -0.22
// 海岸线：沿镜头视线方向（yaw 0.75）往远处 SHORE 米是水边，海在更远处（画面上方），像一道海平线
const YAW = 0.75
const SHORE = 20
const VX = -Math.sin(YAW)
const VZ = -Math.cos(YAW)
function depth(x, z) { return x * VX + z * VZ } // 越大越靠海

function sailboat(root, x, z, s, rotY, sail2) {
  const g = kit.group(root, [x, GY + 0.02, z], rotY)
  // 船身侧面轮廓（上宽下窄），沿 z 挤出
  kit.extrude(g, [[-1.3 * s, 0.45 * s], [1.5 * s, 0.45 * s], [1.0 * s, -0.05 * s], [-1.0 * s, -0.05 * s]], 0.7 * s, [0, 0, -0.35 * s], B.white, { cast: false })
  kit.box(g, [2.86 * s, 0.1 * s, 0.74 * s], [0.1 * s, 0.33 * s, 0], B.coral, { cast: false, outline: false })
  rod(g, [0, 0.4 * s, 0], [0, 3.3 * s, 0], 0.05 * s, B.driftDark, { cast: false })
  kit.extrude(g, [[0.08 * s, 0.6 * s], [1.45 * s, 0.6 * s], [0.08 * s, 3.1 * s]], 0.03, [0, 0, 0.05 * s], B.white, { cast: false })
  kit.extrude(g, [[-0.08 * s, 0.6 * s], [-0.08 * s, 2.7 * s], [-1.1 * s, 0.6 * s]], 0.03, [0, 0, 0.05 * s], sail2, { cast: false })
  kit.extrude(g, [[0, 0], [0.4 * s, 0.12 * s], [0, 0.24 * s]], 0.02, [0, 3.2 * s, 0.05 * s], B.coral, { cast: false, bevel: false })
}

function lifeguardTower(root, x, z, rotY) {
  const g = kit.group(root, [x, GY, z], rotY)
  const P = 1.9
  ;[[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) {
    rod(g, [c[0] * 0.8, 0, c[1] * 0.8], [c[0] * 0.55, P, c[1] * 0.55], 0.07, B.white, { cast: false, seg: 10 })
  })
  rod(g, [-0.72, 0.6, 0.72], [0.62, 1.4, 0.62], 0.04, B.white, { cast: false })
  rod(g, [0.72, 0.6, 0.72], [-0.62, 1.4, 0.62], 0.04, B.white, { cast: false })
  rod(g, [-0.72, 0.6, -0.72], [-0.62, 1.4, 0.62], 0.04, B.white, { cast: false })
  kit.box(g, [1.5, 0.12, 1.5], [0, P, 0], B.drift, { cast: false })
  // 椅子（座 + 高靠背）
  kit.box(g, [1.0, 0.1, 0.55], [0, P + 0.42, -0.15], B.coral, { cast: false })
  kit.box(g, [0.1, 0.42, 0.5], [-0.48, P + 0.12, -0.15], B.white, { cast: false })
  kit.box(g, [0.1, 0.42, 0.5], [0.48, P + 0.12, -0.15], B.white, { cast: false })
  kit.box(g, [1.0, 0.8, 0.1], [0, P + 0.42, -0.45], B.coral, { cast: false })
  kit.box(g, [1.0, 0.1, 0.12], [0, P + 0.75, -0.45], B.white, { cast: false })
  // 梯子（前面斜靠）
  ;[-0.28, 0.28].forEach(function (dx) { rod(g, [dx, 0, 1.45], [dx, P, 0.7], 0.035, B.driftDark, { cast: false }) })
  for (let i = 1; i < 6; i++) {
    const t = i / 6
    kit.box(g, [0.6, 0.04, 0.08], [0, P * t - 0.02, 1.45 - 0.75 * t], B.driftDark, { cast: false, r: 0.01 })
  }
  // 小顶棚（四根细柱撑一块板）
  ;[[-0.65, -0.65], [0.65, -0.65], [-0.65, 0.65], [0.65, 0.65]].forEach(function (c) {
    rod(g, [c[0], P + 0.06, c[1]], [c[0], P + 1.7, c[1]], 0.03, B.white, { cast: false })
  })
  kit.box(g, [1.7, 0.1, 1.7], [0, P + 1.7, 0], B.coral, { cast: false })
  kit.box(g, [1.74, 0.12, 0.12], [0, P + 1.6, 0.85], B.white, { cast: false })
  // 旗杆 + 旗
  rod(g, [0.62, P + 1.8, -0.62], [0.62, P + 2.7, -0.62], 0.025, B.white, { cast: false })
  kit.extrude(g, [[0, 0], [0.55, 0.15], [0, 0.32]], 0.02, [0.64, P + 2.35, -0.62], B.coral, { cast: false, bevel: false })
  lifebuoy(g, [0, P - 0.35, 0.68], 0.22)
}

function loungeChair(root, x, z, rotY) {
  const g = kit.group(root, [x, GY, z], rotY)
  ;[[-0.3, -0.8], [0.3, -0.8], [-0.3, 0.75], [0.3, 0.75]].forEach(function (c) {
    kit.box(g, [0.07, 0.24, 0.07], [c[0], 0, c[1]], B.driftDark, { cast: false, r: 0.02 })
  })
  kit.box(g, [0.7, 0.08, 1.2], [0, 0.24, 0.2], B.drift, { cast: false })
  // 靠背斜着翘起来
  kit.box(g, [0.7, 0.08, 0.7], [0, 0.42, -0.52], B.drift, { cast: false, center: true, rot: [0.75, 0, 0] })
  ;[[0, 0.33, 0.2, 1.15, 0], [0, 0.48, -0.5, 0.66, 0.75]].forEach(function (p) {
    const cg = kit.group(g, [p[0], p[1], p[2]], 0)
    cg.rotation.x = p[4]
    for (let i = 0; i < 5; i++) {
      kit.box(cg, [0.64, 0.06, p[3] / 5 - 0.005], [0, 0, -p[3] / 2 + (p[3] / 5) * (i + 0.5)], i % 2 ? B.white : B.coral, { cast: false, r: 0.02, outline: i === 0 || i === 4 })
    }
  })
}

module.exports = {
  id: 'beach',
  name: '海边小屋',
  // 每个物品位置提前量好的表（node tools/build-spots.mjs）
  spotData: require('./spots'),
  rooms: {
    kitchen: require('./kitchen'),
    living: require('./living'),
    study: require('./study'),
    bath: require('./bath'),
    bedroom: require('./bedroom'),
    kids: require('./kids'),
    hall: require('./hall'),
  },
  shell: { eave: B.sea, base: '#FFF4E4', edge: B.driftDark },
  sky: ['#33C8F2', '#BFF2FF', '#FFF0CF'],

  scenery: function (root, H) {
    const Z1 = H.z1
    const rng = mulberry32(31415)
    // 沙滩（前、右两边和 classic 的草地一样远，拉到最远看不到边；左后角收进来一点，整块藏在海平线以内）
    kit.box(root, [79, 0.7, 73], [6.5, GY - 1.17, 5.5], B.driftDark, { r: 0.25, cast: false })
    kit.box(root, [79.4, 0.3, 73.4], [6.5, GY - 0.3, 5.5], B.sand, { r: 0.2, cast: false })
    // 沙面上深浅不一的斑块（互相不重叠：同高的两片叠在一起远看会闪成条纹）
    const patches = []
    for (let i = 0; i < 40 && patches.length < 24; i++) {
      const back = i % 2 === 0
      const x = back ? -30 + rng() * 44 : 6 + rng() * 18
      const z = back ? -12 + rng() * 6 - (rng() * 12) : 8 + rng() * 16
      const r = 1.0 + rng() * 2.0
      const sz = 0.5 + rng() * 0.4
      if (depth(x, z) > SHORE - 2.5 - r) continue
      if (patches.some(function (q) { return Math.hypot(q[0] - x, q[1] - z) < q[2] + r + 0.3 })) continue
      patches.push([x, z, r])
      kit.cyl(root, [1, 1, 0.02], [x, GY, z], i % 3 ? '#FBEAC4' : B.sandDark, { scale: [r, 1, r * sz], cast: false, recv: false, outline: false, seg: 18 })
    }

    // —— 海：一组转到视线方向（局部 -z 往海里），水边湿沙、浅水带、白浪、远处的海平线 ——
    const sea = kit.group(root, [0, GY, 0], YAW)
    kit.box(sea, [220, 0.03, 2.2], [0, 0, -SHORE + 1.1], B.sandDark, { r: 0, cast: false, outline: false })
    kit.box(sea, [220, 0.3, 28], [0, -0.26, -SHORE - 14], B.sea, { r: 0, cast: false, outline: false })
    kit.box(sea, [220, 0.3, 3.4], [0, -0.25, -SHORE - 1.7], B.shallow, { r: 0, cast: false, outline: false })
    for (let x = -64; x <= 64; x += 2.4) {
      kit.sphere(sea, 1, [x + rng() * 0.6, 0.06, -SHORE - 0.05 + rng() * 0.2], B.white, { scale: [1.35, 0.07, 0.32], cast: false, recv: false, seg: 8 })
    }
    for (let i = 0; i < 26; i++) {
      kit.sphere(sea, 1, [-60 + i * 4.8 + rng() * 2, 0.05, -SHORE - 6 - rng() * 14], B.white, { scale: [1.2 + rng(), 0.05, 0.18], cast: false, recv: false, seg: 8, outline: false })
    }
    // 远处小帆船（帆面朝镜头）
    sailboat(sea, -9, -SHORE - 12, 1.0, 0, B.coral)
    sailboat(sea, 13, -SHORE - 20, 0.8, Math.PI, B.sun)
    sailboat(sea, -26, -SHORE - 26, 0.7, 0, B.sea)

    // —— 沙丘（墙后、左边，长着海滩草） ——
    ;[[-17, -6, 4.5], [-22, 5, 5], [-7, -13.5, 4.2], [5, -14, 3.8], [15, -12.5, 3.5], [-15, 14, 3.6], [-25, -4, 3.2]].forEach(function (d) {
      if (depth(d[0], d[1]) > SHORE - d[2] * 0.4) return
      kit.sphere(root, 1, [d[0], GY - 0.3, d[1]], B.sandDark, { scale: [d[2], d[2] * 0.26, d[2] * 0.7], cast: false, seg: 18 })
      for (let i = 0; i < 4; i++) grass(root, d[0] + (rng() - 0.5) * d[2], d[1] + (rng() - 0.5) * d[2] * 0.6, 1.3, i % 2 ? B.palmLight : B.palm)
    })

    // —— 棕榈树：墙后、左边，越远越密；右边两角各一两棵矮的 ——
    const palms = [[-11.5, -9.6, 1.0], [-5, -10.6, 0.85], [1.5, -9.8, 1.0], [7.5, -10.8, 0.9], [12.8, -10, 1.0],
      [-12.8, -3, 0.9], [-13.6, 3.5, 1.05], [-12.6, 10.5, 0.9], [-11.8, 14.5, 0.8], [17.2, -7, 0.75], [19.6, -2, 0.62]]
    for (let i = 0; i < 26 && palms.length < 30; i++) {
      const x = i % 3 === 2 ? -15 - rng() * 9 : -24 + rng() * 44
      const z = i % 3 === 2 ? -6 + rng() * 22 : -12.5 - rng() * 8
      if (depth(x, z) > SHORE - 2.2) continue
      palms.push([x, z, 0.85 + rng() * 0.4])
    }
    palms.forEach(function (p, i) { palm(root, p[0], p[1], p[2], rng() * Math.PI * 2, { turn: i }) })

    // —— 救生员高椅（墙后左边，靠水边，侧对镜头） ——
    lifeguardTower(root, -12, -11.5, 2.2)
    // 左边沙里竖插的两块冲浪板
    surfboard(root, [-13.4, 1.0, 8.2], 2.3, 0.6, B.sun, B.coral, { rot: [0, 1.0, 0.12], cast: false, band: B.white })
    surfboard(root, [-13.6, 0.95, 7.3], 2.1, 0.56, B.sea, B.white, { rot: [0, 0.9, -0.1], cast: false, band: B.coral })

    // —— 木栈道：从屋前右边一直通到屋后（低，镜头这侧也不挡） ——
    const BX = 10.8
    const BZ = -7.8
    const plankY = GY + 0.08
    for (let z = Z1 + 3.2; z > BZ + 0.7; z -= 0.34) {
      kit.box(root, [1.5, 0.06, 0.28], [BX, plankY, z], (Math.round(z * 3) % 2) ? B.drift : '#F2E2C4', { r: 0, cast: false })
    }
    for (let x = BX + 0.75; x > -9; x -= 0.34) {
      kit.box(root, [0.28, 0.06, 1.5], [x, plankY, BZ], (Math.round(x * 3) % 2) ? B.drift : '#F2E2C4', { r: 0, cast: false })
    }
    ;[[BX - 0.85, Z1 + 3.2, BX - 0.85, BZ - 0.75], [BX + 0.85, Z1 + 3.2, BX + 0.85, BZ - 0.75], [BX + 0.85, BZ - 0.85, -9, BZ - 0.85]].forEach(function (s) {
      const len = Math.hypot(s[2] - s[0], s[3] - s[1])
      const n = Math.max(1, Math.round(len / 2.4))
      for (let i = 0; i <= n; i++) {
        const px = s[0] + ((s[2] - s[0]) * i) / n
        const pz = s[1] + ((s[3] - s[1]) * i) / n
        kit.cyl(root, [0.07, 0.07, 0.62], [px, GY, pz], B.driftDark, { cast: false, seg: 8 })
      }
      rod(root, [s[0], GY + 0.52, s[1]], [s[2], GY + 0.52, s[3]], 0.025, B.rope, { cast: false, seg: 6 })
    })

    // —— 屋前沙栅栏（几段，歪歪扭扭的木条 + 两道铁丝） ——
    const FZ = Z1 + 8
    ;[[-10, -3.2], [-1.6, 6.2], [12.6, 17.5]].forEach(function (seg) {
      for (let x = seg[0]; x <= seg[1]; x += 0.17) {
        const h = 0.62 + rng() * 0.2
        kit.box(root, [0.08, h, 0.03], [x, GY, FZ + Math.sin(x * 0.7) * 0.15], (Math.round(x * 6) % 3) ? B.driftDark : B.drift, { r: 0, cast: false, rot: [0, 0, (rng() - 0.5) * 0.12] })
      }
      ;[0.18, 0.5].forEach(function (y) {
        rod(root, [seg[0], GY + y, FZ + Math.sin(seg[0] * 0.7) * 0.15], [seg[1], GY + y, FZ + Math.sin(seg[1] * 0.7) * 0.15], 0.012, B.driftDark, { cast: false, seg: 5, outline: false })
      })
    })

    // —— 右前：两张条纹躺椅 + 冷藏箱 ——
    loungeChair(root, 13.4, 3.6, -0.5)
    loungeChair(root, 15.2, 4.6, -0.5)
    kit.box(root, [0.62, 0.42, 0.42], [14.6, GY, 6.3], B.aqua, { cast: false, r: 0.06 })
    kit.box(root, [0.66, 0.08, 0.46], [14.6, GY + 0.42, 6.3], B.white, { cast: false, r: 0.03 })

    // —— 屋前：沙堡 ——
    const cs = kit.group(root, [3.8, GY, 11.6], 0.3)
    kit.cyl(cs, [0.75, 0.68, 0.32], [0, 0, 0], B.sandDark, { cast: false, seg: 20 })
    kit.box(cs, [0.6, 0.3, 0.6], [0, 0.3, 0], B.sandDark, { cast: false, r: 0.04 })
    ;[[-0.38, -0.38], [0.38, -0.38], [-0.38, 0.38], [0.38, 0.38]].forEach(function (c) {
      kit.cyl(cs, [0.15, 0.13, 0.5], [c[0], 0.28, c[1]], B.sand, { cast: false, seg: 12 })
      kit.cone(cs, 0.17, 0.18, [c[0], 0.78, c[1]], B.sandDark, { cast: false, seg: 12 })
    })
    rod(cs, [0, 0.6, 0], [0, 1.0, 0], 0.012, B.white, { cast: false, seg: 5 })
    kit.extrude(cs, [[0, 0], [0.2, 0.06], [0, 0.12]], 0.01, [0.01, 0.87, 0], B.coral, { cast: false, bevel: false })

    // —— 左前：搁浅的小划艇（拉长的碗形船身 + 横座板） ——
    const boat = kit.group(root, [-4.4, GY, 11.2], 0.5)
    kit.lathe(boat, [[0.001, 0], [0.22, 0.03], [0.4, 0.18], [0.47, 0.42]], [0, 0, 0], B.navy, { scale: [2.6, 1, 1], cast: false, seg: 20 })
    kit.torus(boat, 0.47, 0.04, [0, 0.42, 0], B.white, { rot: [Math.PI / 2, 0, 0], scale: [2.6, 1, 1], cast: false })
    ;[-0.45, 0.4].forEach(function (x) { kit.box(boat, [0.16, 0.05, 0.84], [x, 0.3, 0], B.drift, { cast: false, r: 0.01 }) })
    rod(boat, [-0.9, 0.36, 0.2], [0.9, 0.38, -0.1], 0.025, B.driftDark, { cast: false })

    // —— 草席（编织）——
    kit.plane(root, [1.4, 2.0], [7.6, GY + 0.04, 12.6], B.rattan, { rot: 0.4 })
    ;[-0.45, 0, 0.45].forEach(function (dx) {
      kit.box(root, [0.12, 0.012, 1.9], [7.6 + dx * Math.cos(0.4), GY + 0.052, 12.6 - dx * Math.sin(0.4)], B.coral, { r: 0, rot: 0.4, cast: false, outline: false })
    })

    // —— 散落的海滩草 ——
    ;[[-7.5, 8.6], [-1.2, 9.6], [9.6, 12.2], [12.2, 9.6], [16.6, 10.2], [6.4, 15.6], [-2.5, 16.4], [12, -2.6], [13.6, -6.2], [16.4, 1.2], [-8.8, 12.8], [1.4, 8.4]].forEach(function (g, i) {
      grass(root, g[0], g[1], 1.0 + (i % 3) * 0.2, i % 2 ? B.palmLight : B.palm)
      grass(root, g[0] + 0.5, g[1] + 0.3, 0.8, B.palmLight)
    })

    // —— 云 + 海鸥 ——
    ;[[-22, 12, -28, 1.3], [-6, 14, -34, 1.0], [8, 11, -26, 0.9], [20, 14, -36, 1.3], [32, 11, -30, 1.0], [-36, 15, -32, 1.4], [-30, 9, -6, 1.1], [30, 13, -10, 1.2]].forEach(function (c) {
      const s = c[3]
      kit.sphere(root, 1.0 * s, [c[0], c[1], c[2]], B.white, { scale: [1.3, 0.8, 0.8], cast: false, recv: false })
      kit.sphere(root, 0.8 * s, [c[0] + 1.1 * s, c[1] - 0.12, c[2]], B.white, { scale: [1.2, 0.8, 0.8], cast: false, recv: false })
      kit.sphere(root, 0.7 * s, [c[0] - 1.1 * s, c[1] - 0.2, c[2]], B.white, { scale: [1.2, 0.75, 0.8], cast: false, recv: false })
    })
    ;[[-8, 7, -14], [-5.5, 7.6, -15.5], [6, 8.5, -18], [-18, 6.5, -8]].forEach(function (b) {
      const g = kit.group(root, b, YAW)
      kit.box(g, [0.55, 0.06, 0.12], [-0.25, 0, 0], B.white, { center: true, rot: [0, 0, 0.4], cast: false, r: 0.02 })
      kit.box(g, [0.55, 0.06, 0.12], [0.25, 0, 0], B.white, { center: true, rot: [0, 0, -0.4], cast: false, r: 0.02 })
    })
  },
}
