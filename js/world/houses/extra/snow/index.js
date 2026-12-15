// 雪山小屋：屋里暖（奶油白、莓果红、暖木、毛毯、北欧花纹、壁炉和铁炉），屋顶边压着一层雪；
// 屋外是雪地、戴雪帽的松树、远处雪山、冰湖、雪橇、靠在栅栏上的滑雪板、雪堆和一路小灯笼。
// 一栋房子 = 7 个房间槽位各放一个房间文件 + 外壳颜色 + 屋外风景（槽位和规则见 houses/index.js）。
const kit = require('../../../kit')
const { mulberry32 } = require('../../../../game/rng')
const { C, GLOW, arc, log } = require('./helpers')
const pal = kit.pal

const GROUND = '#DCE8FF'
const SHADE = '#C9DAF6'
const BRIGHT = '#EEF4FF'
const MTN_A = '#8FA3DA'
const MTN_B = '#A9B8E8'

// 戴雪帽的松树：三层绿锥，每层上半截盖一层白（下面露一圈绿裙边）
function snowPine(root, x, z, s, tone) {
  const gy = -0.22
  kit.cyl(root, [0.15 * s, 0.19 * s, 0.7 * s], [x, gy, z], pal.woodDark, { cast: false, seg: 8 })
  ;[[1.05, 1.45, 0.45, 0.6], [0.8, 1.2, 1.12, 0.6], [0.56, 1.0, 1.72, 0.52]].forEach(function (t) {
    const r = t[0] * s
    const h = t[1] * s
    const y0 = gy + t[2] * s
    const k = t[3]
    kit.cone(root, r, h, [x, y0, z], tone, { cast: false, seg: 12 })
    kit.cone(root, r * k * 1.1, h * k * 1.03, [x, y0 + h * (1 - k) - 0.01 * s, z], C.snow, { cast: false, seg: 12 })
  })
}

// 一团雪堆（2–4 个扁白球），有的插一小枝冬青（绿叶 + 红果）
function snowPile(root, rng, x, z, n) {
  const gy = -0.22
  for (let i = 0; i < n; i++) {
    const r = 0.3 + rng() * 0.28
    const bx = x + (rng() - 0.5) * 1.5
    const bz = z + (rng() - 0.5) * 1.1
    kit.sphere(root, 1, [bx, gy + r * 0.3, bz], i % 2 ? BRIGHT : GROUND, { scale: [r * 1.35, r * 0.7, r], cast: false, seg: 12 })
    if (i === 0 && rng() < 0.6) {
      kit.sphere(root, 1, [bx + 0.1, gy + r * 0.95, bz + 0.05], C.pine, { scale: [0.12, 0.05, 0.08], cast: false, seg: 8, rot: 0.6 })
      kit.sphere(root, 1, [bx - 0.05, gy + r * 0.95, bz + 0.08], C.pine, { scale: [0.12, 0.05, 0.08], cast: false, seg: 8, rot: -0.5 })
      kit.sphere(root, 0.045, [bx + 0.02, gy + r * 1.0, bz + 0.12], C.berry, { cast: false, seg: 8, outline: false })
      kit.sphere(root, 0.045, [bx + 0.08, gy + r * 1.0, bz + 0.1], C.berry, { cast: false, seg: 8, outline: false })
    }
  }
}

// 雪山：大圆锥 + 山顶白帽（白帽下沿不加雪团：远看像一排面包）
function mountain(root, x, z, r, h, color) {
  const gy = -0.22
  kit.cone(root, r, h, [x, gy - 0.6, z], color, { cast: false, recv: false, seg: 28 })
  const k = 0.36
  const capY = gy - 0.6 + h * (1 - k)
  kit.cone(root, r * k * 1.05, h * k * 1.03, [x, capY - 0.02, z], C.snow, { cast: false, recv: false, seg: 28 })
}

module.exports = {
  id: 'snow',
  name: '雪山小屋',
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
  // 外壳：深木屋檐（上面另压一层雪，见 scenery）、石色地基、木色前缘
  shell: { eave: pal.walnut, base: C.stone, edge: pal.woodDark },
  // 清冷的淡蓝紫天空
  sky: ['#8FA5EA', '#D6DEFA', '#F6EFFA'],

  scenery: function (root, H) {
    const X1 = H.x1
    const Z1 = H.z1
    const gy = -0.22
    const rng = mulberry32(20261)

    // 屋檐上的积雪（两面墙顶），一路鼓几个雪包
    kit.box(root, [16.62, 0.1, 0.5], [0, 2.93, -5.04], C.snow, { r: 0.05, cast: false })
    kit.box(root, [0.5, 0.1, 11.86], [-8.24, 2.93, 0.73], C.snow, { r: 0.05, cast: false })
    for (let x = -7.6; x <= 8; x += 1.25) {
      kit.sphere(root, 1, [x + (rng() - 0.5) * 0.4, 3.02, -5.02], C.snow, { scale: [0.42 + rng() * 0.2, 0.09, 0.22], cast: false, seg: 10 })
    }
    for (let z = -4.2; z <= 6.4; z += 1.3) {
      kit.sphere(root, 1, [-8.22, 3.02, z + (rng() - 0.5) * 0.4], C.snow, { scale: [0.22, 0.09, 0.42 + rng() * 0.2], cast: false, seg: 10 })
    }

    // 雪地（够大：镜头拉到最远也看不到边）+ 深浅雪斑
    kit.box(root, [84, 0.7, 76], [4, gy - 1.17, 4], SHADE, { r: 0.25, cast: false })
    kit.box(root, [84.4, 0.3, 76.4], [4, gy - 0.3, 4], GROUND, { r: 0.2, cast: false })
    for (let i = 0; i < 24; i++) {
      const back = i % 2 === 0
      const x = back ? -30 + rng() * 44 : 6 + rng() * 16
      const z = back ? -30 + rng() * 22 : 8 + rng() * 14
      const r = 1.2 + rng() * 2.2
      kit.cyl(root, [1, 1, 0.02], [x, gy, z], i % 3 ? SHADE : BRIGHT, { scale: [r, 1, r * (0.6 + rng() * 0.4)], cast: false, recv: false, outline: false, seg: 18 })
    }

    // 远处雪山（墙后和左边），前面一圈缓坡雪丘挡住雪地的边
    ;[[-26, -31, 13, 8.5, MTN_A], [-6, -35, 15, 10, MTN_B], [14, -31, 12, 8, MTN_A], [31, -29, 10, 7, MTN_B],
      [-38, -14, 12, 9, MTN_B], [-40, 6, 10, 7.5, MTN_A]].forEach(function (m) { mountain(root, m[0], m[1], m[2], m[3], m[4]) })
    ;[[-34, -24, 10, BRIGHT], [-14, -27, 12, GROUND], [6, -25, 10, BRIGHT], [-30, -6, 9, GROUND], [-32, 10, 8, BRIGHT]].forEach(function (h) {
      kit.sphere(root, 1, [h[0], gy - 0.4, h[1]], h[3], { scale: [h[2], h[2] * 0.3, h[2] * 0.8], cast: false, seg: 20 })
    })

    // 墙后、左边的雪松（离墙 4 米以外），越远越大越密
    const backTrees = [[-12, -9.5, 1.0], [-6.5, -10.5, 0.85], [-1, -9.8, 0.95], [4.5, -10.6, 1.0], [10, -9.6, 0.85], [14, -11, 1.1],
      [-12.8, -3, 0.9], [-13.6, 3.5, 1.05], [-12.6, 10.5, 0.9]]
    for (let i = 0; i < 24; i++) {
      const a = rng()
      if (i % 3 === 2) backTrees.push([-15 - rng() * 11, -6 + a * 22, 0.9 + rng() * 0.7])
      else backTrees.push([-28 + a * 44, -13 - rng() * 13, 0.9 + rng() * 0.8])
    }
    backTrees.forEach(function (t, i) { snowPine(root, t[0], t[1], t[2], i % 3 ? C.pine : C.pineL) })
    // 两角和右边远处的小松树
    ;[[-11.5, 14, 0.75], [-14, 9, 0.7], [17, -7, 0.8], [19, -2, 0.65], [20.5, 5, 0.8], [19, 12.5, 0.7], [-4, 19.5, 0.8]].forEach(function (t, i) {
      snowPine(root, t[0], t[1], t[2], i % 3 ? C.pine : C.pineL)
    })

    // 远处山坡上一间小红木屋（不画烟：一串白球竖着像雪人）
    const cab = kit.group(root, [-21, gy, -17], 0.35)
    kit.box(cab, [3.2, 2.0, 2.4], [0, 0, 0], C.berry, { r: 0.05, cast: false })
    kit.extrude(cab, [[-1.9, 0], [1.9, 0], [0, 1.5]], 2.6, [0, 1.95, -1.3], pal.walnut, { cast: false })
    kit.extrude(cab, [[-1.75, 0.1], [1.75, 0.1], [0, 1.45]], 2.75, [0, 2.0, -1.37], C.snow, { cast: false })
    kit.box(cab, [0.7, 1.2, 0.05], [-0.6, 0, 1.21], C.cream, { r: 0.02, cast: false })
    kit.box(cab, [0.6, 0.55, 0.05], [0.8, 0.8, 1.21], C.flame, Object.assign({ r: 0.02, cast: false }, GLOW.flame))
    kit.box(cab, [0.4, 1.4, 0.4], [1.0, 2.4, -0.4], C.stoneD, { r: 0.03, cast: false })

    // 门前一条踩出来的石板小路 + 路边小灯笼（矮，0.9 米）
    for (let i = 0; i < 11; i++) {
      const u = i / 10
      const x = 2.6 + u * 11 + Math.sin(u * Math.PI * 1.4) * 1.6
      const z = Z1 + 1.0 + u * 9
      const r = 0.36 + (i % 2) * 0.06
      kit.cyl(root, [1, 1, 0.06], [x, gy, z], C.stoneD, { scale: [r * 1.25, 1, r], rot: rng() * 3, cast: false, seg: 12 })
    }
    ;[0.12, 0.48, 0.84].forEach(function (u) {
      const x = 2.6 + u * 11 + Math.sin(u * Math.PI * 1.4) * 1.6 + 1.0
      const z = Z1 + 1.0 + u * 9 - 0.4
      kit.cyl(root, [0.05, 0.06, 0.55], [x, gy, z], pal.woodDark, { cast: false, seg: 8 })
      kit.box(root, [0.22, 0.04, 0.22], [x, gy + 0.55, z], C.iron, { r: 0.01, cast: false })
      kit.box(root, [0.15, 0.18, 0.15], [x, gy + 0.59, z], C.flame, Object.assign({ r: 0.02, cast: false }, GLOW.flame))
      ;[[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) {
        kit.box(root, [0.025, 0.2, 0.025], [x + p[0] * 0.085, gy + 0.58, z + p[1] * 0.085], C.iron, { r: 0.006, cast: false })
      })
      kit.cone(root, 0.17, 0.14, [x, gy + 0.78, z], C.iron, { cast: false, seg: 10 })
      kit.sphere(root, 1, [x, gy + 0.86, z], C.snow, { scale: [0.12, 0.05, 0.12], cast: false, seg: 10 })
    })

    // 雪堆（有的插冬青）
    ;[[-8.4, 8.6, 3], [0.4, 8.1, 2], [10.4, 11.6, 3], [11.2, 7.4, 2], [11.6, -3.8, 3], [10.8, -7, 2], [6.5, 15.8, 3], [16.5, 4.4, 2], [-1.0, 16.4, 3], [-9.8, 13.2, 2], [13.8, -2.2, 3], [15.5, 9.5, 3]].forEach(function (b) {
      snowPile(root, rng, b[0], b[1], b[2])
    })

    // 院子：一圈木栅栏（柱头顶雪、上横杆压一条雪），小路那里留个门
    const FZ = Z1 + 8
    const FX = X1 + 8
    const posts = []
    for (let x = -10; x <= FX; x += 0.9) if (x < 11.4 || x > 13.8) posts.push([x, FZ])
    for (let z = FZ - 0.9; z >= -8; z -= 0.9) posts.push([FX, z])
    posts.forEach(function (q) {
      kit.box(root, [0.11, 0.66, 0.11], [q[0], gy, q[1]], pal.woodDark, { r: 0.03, cast: false })
      kit.sphere(root, 1, [q[0], gy + 0.68, q[1]], C.snow, { scale: [0.1, 0.06, 0.1], cast: false, seg: 8 })
    })
    ;[0.22, 0.48].forEach(function (y, k) {
      const parts = [[11.4 + 10, (-10 + 11.4) / 2, FZ, 'x'], [FX - 13.8, (13.8 + FX) / 2, FZ, 'x'], [FZ + 8, FX, (FZ - 8) / 2, 'z']]
      parts.forEach(function (p) {
        const size = p[3] === 'x' ? [p[0], 0.07, 0.05] : [0.05, 0.07, p[0]]
        const pos = p[3] === 'x' ? [p[1], gy + y, p[2]] : [p[1], gy + y, p[2]]
        kit.box(root, size, pos, pal.wood, { r: 0.02, cast: false })
        if (k === 1) {
          const snow = p[3] === 'x' ? [p[0], 0.03, 0.08] : [0.08, 0.03, p[0]]
          kit.box(root, snow, [pos[0], gy + y + 0.07, pos[2]], C.snow, { r: 0.012, cast: false, outline: false })
        }
      })
    })

    // 靠在前栅栏上的两副滑雪板 + 雪杖（板子斜靠在上横杆上，板尖探过栅栏，顶端不到 1 米）
    ;[[8.62, C.berry], [8.3, C.blue]].forEach(function (s, i) {
      const L = 1.05
      const tilt = -0.36
      // 组内 +x 朝栅栏（世界 +z）
      const g = kit.group(root, [s[0], gy, FZ - 0.26], -Math.PI / 2)
      kit.box(g, [0.09, L, 0.025], [Math.sin(-tilt) * L / 2, Math.cos(tilt) * L / 2, 0], s[1], { center: true, r: 0.012, rot: [0, 0, tilt], cast: false })
      kit.box(g, [0.1, 0.07, 0.04], [Math.sin(-tilt) * L * 0.42, Math.cos(tilt) * L * 0.42, 0.02], C.iron, { center: true, r: 0.012, rot: [0, 0, tilt], cast: false })
      kit.box(g, [0.09, L * 0.92, 0.025], [Math.sin(-tilt) * L * 0.46 + 0.02, Math.cos(tilt) * L * 0.46, 0.05], s[1], { center: true, r: 0.012, rot: [0, 0, tilt], cast: false })
      if (i === 0) {
        ;[0.97, 1.07].forEach(function (dz) {
          kit.cyl(g, [0.012, 0.012, 0.95], [0.18, 0.44, dz], C.ironL, { center: true, rot: [0, 0, -0.22], cast: false, seg: 6 })
          kit.cyl(g, [0.05, 0.05, 0.012], [0.08, 0.04, dz], C.iron, { cast: false, seg: 10 })
        })
      }
    })

    // 小红雪橇（院子里）
    const sled = kit.group(root, [9.8, gy, 10.6], 0.55)
    ;[-0.22, 0.22].forEach(function (dz) {
      kit.box(sled, [1.1, 0.04, 0.04], [0, 0.0, dz], pal.woodDark, { r: 0.015, cast: false })
      arc(sled, 0.16, 0.022, Math.PI * 0.9, [0.55, 0.16, dz], [0, 0, -Math.PI / 2], pal.woodDark, { cast: false })
      ;[-0.35, 0.05, 0.4].forEach(function (dx) {
        kit.box(sled, [0.04, 0.2, 0.04], [dx, 0.02, dz], pal.woodDark, { r: 0.01, cast: false })
      })
    })
    ;[-0.36, -0.12, 0.12, 0.36].forEach(function (dx) {
      kit.box(sled, [0.2, 0.04, 0.56], [dx, 0.22, 0], C.berry, { r: 0.015, cast: false })
    })
    kit.box(sled, [0.06, 0.12, 0.5], [-0.5, 0.26, 0], C.berry, { r: 0.02, cast: false })

    // 柴火垛（左前角，矮）
    const wp = kit.group(root, [-10.8, gy, 8.4], 0.3)
    ;[[3, 0.12], [2, 0.32], [1, 0.52]].forEach(function (row) {
      for (let i = 0; i < row[0]; i++) {
        const z = (i - (row[0] - 1) / 2) * 0.24
        log(wp, 0.9, 0.11, [0, row[1], z], 0, { bark: i % 2 ? pal.woodDark : pal.walnut })
      }
    })
    kit.sphere(wp, 1, [0, 0.62, 0], C.snow, { scale: [0.5, 0.08, 0.2], cast: false, seg: 10 })
    kit.sphere(wp, 1, [-0.2, 0.44, 0.2], C.snow, { scale: [0.3, 0.06, 0.12], cast: false, seg: 10 })

    // 前院左边结冰的小湖（平的，不挡房子）：雪白湖岸 + 冰面 + 几道亮冰纹
    const lx = -1.4
    const lz = 11.2
    kit.cyl(root, [1, 1, 0.08], [lx, gy, lz], C.snow, { scale: [3.2, 1, 2.2], cast: false, seg: 28 })
    kit.cyl(root, [1, 1, 0.1], [lx, gy + 0.01, lz], C.ice, { scale: [2.85, 1, 1.9], cast: false, seg: 28, outline: false })
    ;[[-0.8, -0.4, 1.4, 0.5], [0.7, 0.3, 1.0, -0.4], [0.1, 0.9, 0.7, 0.2]].forEach(function (s) {
      kit.box(root, [s[2], 0.012, 0.06], [lx + s[0], gy + 0.11, lz + s[1]], C.snow, { r: 0.005, rot: s[3], cast: false, outline: false })
    })
    kit.sphere(root, 1, [lx + 2.6, gy + 0.05, lz - 1.2], C.snow, { scale: [0.6, 0.25, 0.45], cast: false, seg: 12 })
    kit.sphere(root, 1, [lx - 2.7, gy + 0.05, lz + 1.0], C.snow, { scale: [0.5, 0.2, 0.4], cast: false, seg: 12 })
    // ponytail: 不画云——暖光下一团团奶白球描了边像面包；天空靠房子的 sky 渐变
  },
}
