// 玩具类物品的 3D 模型（规矩见 index.js 顶部）：单位米，最长边约 0.3，底面贴 y=0，正面朝 +z
const P = Math.PI

// 两点之间一根圆棍（绳子、鼓槌、脖子、尾巴）。r 可传 [a 端半径, b 端半径]
function rod(g, kit, a, b, r, color, o) {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const dz = b[2] - a[2]
  const L = Math.hypot(dx, dy, dz)
  const rr = Array.isArray(r) ? r : [r, r]
  // 先绕 z 把 y 轴歪到 x 分量，再绕 x 转到 z 分量（Euler XYZ）
  const rot = [Math.atan2(dz, dy), 0, -Math.asin(dx / L)]
  return kit.cyl(g, [rr[0], rr[1], L], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], color,
    Object.assign({ rot: rot, center: true, seg: 10 }, o))
}

// 一串点连成的软绳
function cord(g, kit, pts, r, color, o) {
  for (let i = 1; i < pts.length; i++) rod(g, kit, pts[i - 1], pts[i], r, color, o)
  for (let i = 1; i < pts.length - 1; i++) kit.sphere(g, r, pts[i], color, Object.assign({ seg: 8 }, o))
}

// 贴在曲面上的小高光（白色扁椭圆，不描边）。dir=从物体中心指向高光的方向
function shine(g, kit, c, R, dir, size, o) {
  const len = Math.hypot(dir[0], dir[1], dir[2])
  const d = [dir[0] / len, dir[1] / len, dir[2] / len]
  const b = Math.asin(d[0])
  const a = Math.atan2(-d[1], d[2])
  const s = (o && o.scale) || [1.3, 0.8, 0.3]
  kit.sphere(g, size, [c[0] + d[0] * R, c[1] + d[1] * R, c[2] + d[2] * R], '#FFFFFF', { scale: s, rot: [a, b, (o && o.roll) || 0], seg: 12, outline: false })
}

module.exports = {
  // 皮球：珊瑚红沙滩球，三条奶白条纹（球面带，边缘干净）从右上的极点放射出来；两极白圆盖、气嘴、左上高光
  ball: function (g, kit) {
    const R = 0.15
    const red = '#FA5F52'
    const cream = '#FFEBD3'
    const b = kit.group(g, [0, R, 0])
    // 极点转到画面右上方的边缘附近，条纹像贴纸那样斜着弯过来
    b.rotation.set(-0.6, 0, -0.93)
    kit.sphere(b, R, [0, 0, 0], red, { seg: 32 })
    const w = 0.2
    for (let i = 0; i < 3; i++) {
      const rr = R * (1.008 + i * 0.004)
      const prof = []
      for (let k = 0; k <= 6; k++) {
        const f = -w + (2 * w * k) / 6
        prof.push([rr * Math.cos(f), rr * Math.sin(f)])
      }
      kit.lathe(b, prof, [0, 0, 0], cream, { rot: [0, i * P / 3, P / 2], seg: 40, double: false })
    }
    ;[1, -1].forEach(function (s) {
      kit.sphere(b, 0.04, [0, s * R * 1.015, 0], '#FFFFFF', { scale: [1, 0.25, 1], seg: 20, outline: false })
      kit.sphere(b, 0.013, [0, s * (R * 1.015 + 0.009), 0], red, { scale: [1, 0.4, 1], seg: 10, outline: false })
    })
    // 气嘴：赤道上一段红色瓣中间的小白钮
    const va = P / 6
    const dir = [Math.sin(va), 0, Math.cos(va)]
    rod(b, kit, [dir[0] * R * 0.97, 0, dir[2] * R * 0.97], [dir[0] * R * 1.06, 0, dir[2] * R * 1.06], 0.009, cream, { seg: 12, outline: false })
    shine(g, kit, [0, R, 0], R * 1.0, [-0.5, 0.62, 0.6], 0.03)
    shine(g, kit, [0, R, 0], R * 1.01, [-0.2, 0.75, 0.62], 0.012, { scale: [1, 1, 0.3] })
  },

  // 积木：三块原木色方块错落叠起，每块正面/侧面有浅色嵌板和彩色小图形（圆、三角、方块）
  blocks: function (g, kit) {
    const S = 0.1
    const woods = ['#F5B15C', '#F8C277', '#F2A651']
    const panel = '#FCDDA8'
    const icons = ['#FF6B5B', '#4FA8EE', '#4CC77F']
    const twist = [0.05, 0.42, -0.18]
    const off = [[0, 0], [0.008, -0.004], [-0.006, 0.004]]
    function icon(c, k, color, side) {
      // side 0 = 正面(+z)，1 = 右面(+x)
      const y = S / 2
      const o = { outline: false }
      const at = function (u) { return side ? [S / 2 + u, y, 0] : [0, y, S / 2 + u] }
      if (k === 0) kit.cyl(c, [0.021, 0.021, 0.008], at(0.004), color, Object.assign({ rot: side ? [0, 0, P / 2] : [P / 2, 0, 0], center: true, seg: 24 }, o))
      else if (k === 1) {
        const p = at(0.002)
        const tri = [[-0.024, -0.019], [0.024, -0.019], [0, 0.023]]
        if (side) kit.extrude(c, tri, 0.006, p, color, Object.assign({ rot: [0, P / 2, 0], bevel: false }, o))
        else kit.extrude(c, tri, 0.006, p, color, Object.assign({ bevel: false }, o))
      } else kit.box(c, side ? [0.008, 0.032, 0.032] : [0.032, 0.032, 0.008], at(0.004), color, Object.assign({ r: 0.006, rot: side ? [P / 4, 0, 0] : [0, 0, P / 4], center: true }, o))
    }
    for (let i = 0; i < 3; i++) {
      const c = kit.group(g, [off[i][0], i * S, off[i][1]], twist[i])
      kit.box(c, [S, S, S], [0, 0, 0], woods[i], { r: 0.014 })
      kit.box(c, [0.074, 0.074, 0.006], [0, 0.013, S / 2 - 0.002], panel, { r: 0.008, outline: false })
      kit.box(c, [0.006, 0.074, 0.074], [S / 2 - 0.002, 0.013, 0], panel, { r: 0.008, outline: false })
      icon(c, i, icons[i], 0)
      icon(c, (i + 1) % 3, icons[(i + 1) % 3], 1)
      if (i === 2) {
        kit.box(c, [0.074, 0.006, 0.074], [0, S - 0.004, 0], panel, { r: 0.008, outline: false })
        kit.cyl(c, [0.02, 0.02, 0.006], [0, S + 0.001, 0], icons[2], { seg: 24, outline: false })
      }
    }
  },

  // 机器人：站着的奶白色宇航员机器人，大圆头盔+天蓝面罩（黑豆眼），胸口蓝色面板，蓝耳机、护腕、鞋底，头顶天线
  robot: function (g, kit) {
    const w = '#F8F2E6'
    const blue = '#4AA6EE'
    const visor = '#6CC7FF'
    const ink = kit.pal.ink
    const gray = '#C9C0B4'
    ;[-1, 1].forEach(function (s) {
      kit.box(g, [0.058, 0.016, 0.074], [s * 0.036, 0, 0.008], blue, { r: 0.007 })
      kit.box(g, [0.052, 0.028, 0.062], [s * 0.036, 0.012, 0.004], w, { r: 0.012 })
      kit.cyl(g, [0.021, 0.022, 0.06], [s * 0.036, 0.035, 0], w, { seg: 20 })
      kit.cyl(g, [0.025, 0.025, 0.012], [s * 0.036, 0.04, 0], blue, { seg: 20, outline: false })
      // 胳膊：肩球、斜下的手臂、蓝护腕、圆手
      kit.sphere(g, 0.026, [s * 0.072, 0.162, 0], w, { seg: 12 })
      rod(g, kit, [s * 0.078, 0.16, 0], [s * 0.098, 0.11, 0.012], 0.019, w, { seg: 16 })
      rod(g, kit, [s * 0.096, 0.113, 0.011], [s * 0.1, 0.101, 0.013], 0.022, blue, { seg: 16, outline: false })
      kit.sphere(g, 0.023, [s * 0.101, 0.09, 0.014], w, { seg: 12 })
      // 耳机
      kit.cyl(g, [0.024, 0.024, 0.022], [s * 0.089, 0.247, 0], blue, { rot: [0, 0, P / 2], center: true, seg: 20 })
      kit.cyl(g, [0.012, 0.012, 0.024], [s * 0.091, 0.247, 0], '#9ED9FF', { rot: [0, 0, P / 2], center: true, seg: 12, outline: false })
      // 眼睛 + 白高光
      kit.sphere(g, 0.012, [s * 0.024, 0.25, 0.083], ink, { scale: [1, 1.15, 0.6], seg: 10, outline: false })
      kit.sphere(g, 0.004, [s * 0.024 + 0.004, 0.256, 0.09], '#FFFFFF', { seg: 8, outline: false })
    })
    // 身体、腰带、胸口面板和两颗指示灯
    kit.box(g, [0.13, 0.1, 0.09], [0, 0.088, 0], w, { r: 0.03 })
    kit.box(g, [0.134, 0.014, 0.094], [0, 0.098, 0], gray, { r: 0.007, outline: false })
    kit.box(g, [0.056, 0.04, 0.01], [0, 0.124, 0.042], blue, { r: 0.008 })
    kit.box(g, [0.04, 0.025, 0.006], [0, 0.131, 0.049], visor, { r: 0.005, outline: false })
    kit.sphere(g, 0.005, [-0.012, 0.143, 0.053], '#FFE56A', { seg: 8, outline: false })
    kit.sphere(g, 0.005, [0.004, 0.143, 0.053], '#FF6F82', { seg: 8, outline: false })
    // 脖子、头盔、面罩
    kit.cyl(g, [0.03, 0.03, 0.02], [0, 0.18, 0], gray, { seg: 20 })
    kit.sphere(g, 0.078, [0, 0.247, 0], w, { scale: [1.12, 0.96, 1], seg: 28 })
    kit.sphere(g, 0.06, [0, 0.244, 0.046], visor, { scale: [1.12, 0.78, 0.66], seg: 20 })
    kit.sphere(g, 0.012, [-0.03, 0.27, 0.078], '#FFFFFF', { scale: [1.4, 0.7, 0.4], rot: [0, 0, 0.4], seg: 10, outline: false })
    // 天线
    rod(g, kit, [0, 0.318, 0], [0, 0.345, 0], 0.005, gray, { seg: 8 })
    kit.sphere(g, 0.013, [0, 0.35, 0], blue, { seg: 12 })
  },

  // 悠悠球：立着的悠悠球，正面红、背面黄，正面中心奶白轴盖+暗红装饰圈+高光；白绳从中缝拖出，末端一个指环
  yoyo: function (g, kit) {
    const R = 0.135
    const red = '#F23A3A'
    const yel = '#FFC72C'
    const prof = [[0.001, 0], [0.11, 0], [0.128, 0.008], [0.135, 0.022], [0.131, 0.038], [0.116, 0.048], [0.06, 0.053], [0.001, 0.054]]
    const y = kit.group(g, [-0.02, 0, -0.01], -0.45)
    kit.lathe(y, prof, [0, R, 0.008], red, { rot: [P / 2, 0, 0], seg: 32, double: false })
    kit.lathe(y, prof, [0, R, -0.008], yel, { rot: [-P / 2, 0, 0], seg: 32, double: false })
    kit.cyl(y, [0.024, 0.024, 0.02], [0, R, 0], '#E8E0D4', { rot: [P / 2, 0, 0], center: true, seg: 16, outline: false })
    kit.sphere(y, 0.036, [0, R, 0.061], '#FFF1DC', { scale: [1, 1, 0.3], seg: 24 })
    kit.sphere(y, 0.013, [0, R, 0.07], red, { scale: [1, 1, 0.35], seg: 12, outline: false })
    kit.torus(y, 0.088, 0.006, [0, R, 0.061], '#C92A2A', { outline: false })
    kit.sphere(y, 0.02, [-0.06, R + 0.06, 0.06], '#FFFFFF', { scale: [1.4, 0.7, 0.25], rot: [0, 0, 0.75], seg: 12, outline: false })
    kit.sphere(y, 0.022, [0, R, -0.061], '#FFE69A', { scale: [1, 1, 0.3], seg: 16, outline: false })
    // 绳子：从中缝底下拉出，沿地面拐到右前方，末端指环
    const s = '#FFFFFF'
    cord(y, kit, [[0, R - 0.03, 0], [0.04, 0.03, 0], [0.11, 0.006, 0], [0.16, 0.006, 0.03], [0.175, 0.006, 0.07]], 0.0045, s)
    kit.torus(y, 0.026, 0.0055, [0.17, 0.006, 0.098], s, { rot: [P / 2, 0, 0] })
  },

  // 气球：天蓝色水滴形气球（打结+高光），白绳微微弯着垂下，拴在地上一块粉色小配重上
  balloon: function (g, kit) {
    const blue = '#5BBEFF'
    // 配重：粉色圆角小方块，白色系带一圈，顶上小环
    kit.box(g, [0.062, 0.042, 0.062], [0, 0, 0], '#FF7FA3', { r: 0.014 })
    kit.box(g, [0.066, 0.01, 0.066], [0, 0.014, 0], '#FFFFFF', { r: 0.006, outline: false })
    kit.torus(g, 0.009, 0.0035, [0, 0.048, 0], '#FFFFFF', { outline: false })
    cord(g, kit, [[0, 0.046, 0], [0.012, 0.07, 0.004], [-0.006, 0.092, -0.002], [0.004, 0.114, 0]], 0.0042, '#FFFFFF')
    // 结
    kit.cyl(g, [0.016, 0.005, 0.014], [0.004, 0.11, 0], blue, { seg: 16 })
    kit.sphere(g, 0.008, [0.004, 0.124, 0], blue, { seg: 10, outline: false })
    // 球身
    const prof = [[0.001, 0], [0.012, 0.004], [0.032, 0.02], [0.06, 0.052], [0.082, 0.092], [0.091, 0.128], [0.088, 0.158], [0.072, 0.188], [0.044, 0.208], [0.001, 0.216]]
    // 轮廓用样条加密一遍，侧影圆滑不起棱
    const smooth = new kit.THREE.CatmullRomCurve3(prof.map(function (p) { return new kit.THREE.Vector3(p[0], p[1], 0) })).getPoints(22).map(function (p) { return [Math.max(0.001, p.x), p.y] })
    kit.lathe(g, smooth, [0.004, 0.118, 0], blue, { seg: 32, double: false })
    shine(g, kit, [0.004, 0.25, 0], 0.09, [-0.32, 0.5, 0.8], 0.02, { scale: [0.7, 1.3, 0.2] })
    shine(g, kit, [0.004, 0.25, 0], 0.0915, [-0.1, 0.2, 0.97], 0.008, { scale: [1, 1, 0.25] })
  },

  // 风筝：平躺在台面上的红色菱形风筝（上角朝里、下角朝镜头），奶白梭形中条，深红包边，
  // 木色十字骨架 + 交叉处黄色绑结；下角拖一根奶白尾线，弯弯地挂三个蓝色蝴蝶结
  kite: function (g, kit) {
    const red = '#F2484B'
    const rim = '#C9302F'
    const cream = '#FFF0D8'
    const wood = '#D9A060'
    const blue = '#3FA0EE'
    const FLAT = [-P / 2, 0, 0] // 挤出的图形躺平：图形 +y 朝 -z，厚度朝上
    const z0 = -0.012 // 整体往里挪，连尾巴一起居中
    // 菱形四角（世界坐标 x,z）：上 下 左 右，最宽处在上 1/3
    const T = [0, z0 - 0.16]
    const B = [0, z0 + 0.14]
    const Lc = [-0.112, z0 - 0.055]
    const Rc = [0.112, z0 - 0.055]
    const yTop = 0.013
    kit.extrude(g, [B, Rc, T, Lc].map(function (p) { return [p[0], z0 - p[1]] }), 0.01, [0, 0.003, z0], red, { rot: FLAT, bevel: false })
    // 奶白梭形中条（同贴纸）
    const lens = [[0, -0.13], [0.017, -0.095], [0.031, -0.045], [0.04, 0.008], [0.039, 0.055], [0.027, 0.1], [0, 0.146]]
    const lensPts = lens.concat(lens.slice(1, -1).reverse().map(function (p) { return [-p[0], p[1]] }))
    kit.extrude(g, lensPts, 0.003, [0, yTop - 0.001, z0], cream, { rot: FLAT, bevel: false, outline: false })
    // 包边：四条深红圆棍 + 四角圆球，边缘胖胖圆圆
    const ry = 0.0085
    const corners = [T, Rc, B, Lc]
    for (let i = 0; i < 4; i++) {
      const a = corners[i]
      const b = corners[(i + 1) % 4]
      rod(g, kit, [a[0], ry, a[1]], [b[0], ry, b[1]], 0.0075, rim, { seg: 10 })
      kit.sphere(g, 0.0095, [a[0], ry, a[1]], rim, { seg: 12 })
    }
    // 十字骨架：竖骨从上角到下角，横骨在最宽处，交叉处黄色绑结
    const sy = yTop + 0.004
    rod(g, kit, [T[0], sy, T[1] + 0.012], [B[0], sy, B[1] - 0.014], 0.0045, wood, { seg: 8 })
    rod(g, kit, [Lc[0] + 0.012, sy, Lc[1]], [Rc[0] - 0.012, sy, Rc[1]], 0.0045, wood, { seg: 8 })
    kit.sphere(g, 0.011, [0, sy + 0.002, Lc[1]], '#FFD23F', { scale: [1, 0.55, 1], seg: 12 })
    // 尾线：从下角出来，S 形贴着台面往右前方飘
    const ty = 0.004
    const tail = [[B[0], ty + 0.002, B[1]], [0.014, ty, B[1] + 0.03], [0.045, ty, B[1] + 0.04], [0.075, ty, B[1] + 0.024], [0.1, ty, B[1] + 0.004], [0.125, ty, B[1] - 0.006], [0.15, ty, B[1] + 0.006]]
    // 尾线整条挤出成扁扁的一根（样条细分），描边干净不起节
    const pts = new kit.THREE.CatmullRomCurve3(tail.map(function (p) { return new kit.THREE.Vector3(p[0], 0, p[2]) })).getPoints(24)
    const side = [[], []]
    pts.forEach(function (p, i) {
      const a = pts[Math.max(i - 1, 0)]
      const b = pts[Math.min(i + 1, pts.length - 1)]
      const L = Math.hypot(b.x - a.x, b.z - a.z)
      const nx = -(b.z - a.z) / L * 0.0042
      const nz = (b.x - a.x) / L * 0.0042
      side[0].push([p.x + nx, -(p.z + nz)])
      side[1].push([p.x - nx, -(p.z - nz)])
    })
    kit.extrude(g, side[0].concat(side[1].reverse()), 0.006, [0, 0.001, 0], cream, { rot: FLAT, bevel: false })
    // 蓝蝴蝶结：两片三角翅膀（垂直于尾线）+ 中间结
    const bow = [[-0.023, -0.015], [-0.004, -0.004], [0.004, -0.004], [0.023, -0.015], [0.023, 0.015], [0.004, 0.004], [-0.004, 0.004], [-0.023, 0.015]]
    ;[2, 4, 6].forEach(function (i) {
      const p = tail[i]
      const q = tail[i - 1]
      const phi = Math.atan2(p[0] - q[0], p[2] - q[2])
      kit.extrude(g, bow, 0.006, [p[0], 0.002, p[2]], blue, { rot: [-P / 2, 0, phi], bevel: false })
      kit.sphere(g, 0.0075, [p[0], 0.009, p[2]], blue, { scale: [1, 0.7, 1], seg: 10 })
    })
  },

  // 小鼓：立着的红色小鼓（微微鼓肚），奶白上下鼓圈和鼓面，金色交叉绑绳和铆钉，两根木鼓槌搭在鼓面上
  drum: function (g, kit) {
    const red = '#EE3B3B'
    const cream = '#FFF0D8'
    const gold = '#FFC94A'
    const H = 0.15
    kit.lathe(g, [[0.001, 0.012], [0.108, 0.012], [0.114, 0.045], [0.117, 0.08], [0.114, 0.115], [0.108, H], [0.001, H]], [0, 0, 0], red, { seg: 32, double: false })
    kit.torus(g, 0.112, 0.014, [0, 0.014, 0], cream, { rot: [P / 2, 0, 0] })
    kit.torus(g, 0.112, 0.014, [0, H, 0], cream, { rot: [P / 2, 0, 0] })
    kit.cyl(g, [0.103, 0.103, 0.008], [0, H - 0.005, 0], '#FFF8EC', { seg: 32 })
    kit.sphere(g, 0.03, [-0.02, H + 0.002, 0.015], '#FFFFFF', { scale: [1.6, 0.12, 1], seg: 12, outline: false })
    // 绑绳：上下鼓圈之间的 Z 字，交点钉金色铆钉
    const n = 9
    const top = []
    const bot = []
    for (let i = 0; i < n; i++) {
      const a1 = (i / n) * 2 * P
      const a2 = ((i + 0.5) / n) * 2 * P
      top.push([Math.sin(a1) * 0.112, H - 0.016, Math.cos(a1) * 0.112])
      bot.push([Math.sin(a2) * 0.112, 0.03, Math.cos(a2) * 0.112])
    }
    for (let i = 0; i < n; i++) {
      rod(g, kit, top[i], bot[i], 0.0038, gold, { outline: false, seg: 6 })
      rod(g, kit, bot[i], top[(i + 1) % n], 0.0038, gold, { outline: false, seg: 6 })
      kit.sphere(g, 0.0065, top[i], gold, { seg: 8, outline: false })
      kit.sphere(g, 0.0065, bot[i], gold, { seg: 8, outline: false })
    }
    // 鼓槌：球头落在鼓面上，杆子搭着后右侧鼓圈伸出去
    const wood = '#E9B672'
    ;[[[-0.045, 0.03], [0.17, -0.05]], [[-0.01, 0.07], [0.18, 0.02]]].forEach(function (st) {
      const a = [st[0][0], H + 0.018, st[0][1]]
      const b = [st[1][0], H + 0.04, st[1][1]]
      rod(g, kit, a, b, 0.0095, wood, { seg: 12 })
      kit.sphere(g, 0.018, a, '#F6D49C', { seg: 16 })
    })
  },

  // 陀螺：微微歪着立在尖上，黄色陀螺身，蓝色宽腰带+两道细蓝圈，金黄色手柄，金属尖，高光
  top: function (g, kit) {
    const yel = '#FFCB2E'
    const blue = '#3D9CEE'
    const t = kit.group(g, [0, 0, 0])
    t.rotation.z = 0.12
    const B = 0.016
    const body = [[0.001, 0], [0.02, 0.008], [0.05, 0.035], [0.085, 0.075], [0.108, 0.108], [0.117, 0.126], [0.116, 0.142], [0.104, 0.162], [0.078, 0.182], [0.045, 0.195], [0.015, 0.2], [0.001, 0.2]]
    const rAt = function (y) {
      for (let i = 1; i < body.length; i++) {
        if (y <= body[i][1]) {
          const k = (y - body[i - 1][1]) / (body[i][1] - body[i - 1][1])
          return body[i - 1][0] + (body[i][0] - body[i - 1][0]) * k
        }
      }
      return 0.001
    }
    // 贴着陀螺身绕一圈的凸起色带（两头收进身体里）
    const band = function (y0, y1, bulge) {
      const prof = []
      for (let k = 0; k <= 6; k++) {
        const y = y0 + ((y1 - y0) * k) / 6
        prof.push([rAt(y) + bulge * Math.sin((P * k) / 6) - 0.002, y])
      }
      kit.lathe(t, prof, [0, B, 0], blue, { seg: 40, double: false })
    }
    kit.cyl(t, [0.002, 0.013, 0.024], [0, 0, 0], '#A39B90', { seg: 16 })
    kit.lathe(t, body, [0, B, 0], yel, { seg: 40, double: false })
    band(0.104, 0.158, 0.009)
    band(0.058, 0.074, 0.005)
    band(0.172, 0.184, 0.0045)
    kit.cyl(t, [0.019, 0.017, 0.036], [0, B + 0.196, 0], '#FFB21F', { seg: 20 })
    kit.lathe(t, [[0.001, 0], [0.028, 0.002], [0.032, 0.012], [0.027, 0.023], [0.001, 0.026]], [0, B + 0.228, 0], '#FFB21F', { seg: 24, double: false })
    kit.sphere(t, 0.006, [-0.012, B + 0.25, 0.012], '#FFFFFF', { seg: 8, outline: false })
    shine(t, kit, [0, B + 0.12, 0], 0.098, [-0.45, 0.55, 0.7], 0.016, { scale: [1.4, 0.7, 0.3], roll: 0.4 })
  },

  // 恐龙：四脚站着的绿色长脖子恐龙，侧身（头在左），大圆脑袋转过来朝镜头：黑豆眼+高光、腮红；身子下半截是奶白肚皮，粗脖子、圆头短腿、一根收尖的粗尾巴，背上几块深绿斑
  dino: function (g, kit) {
    const green = '#5CC98A'
    const belly = '#F6EBC8'
    const dark = '#3E9E6A'
    const ink = kit.pal.ink
    // 四条圆头短腿
    const leg = [[0.001, 0], [0.019, 0], [0.025, 0.005], [0.027, 0.018], [0.025, 0.07], [0.019, 0.082], [0.001, 0.086]]
    ;[[-0.038, 0.03], [0.072, 0.03], [-0.032, -0.03], [0.078, -0.03]].forEach(function (p) {
      kit.lathe(g, leg, [p[0], 0, p[1]], green, { seg: 16, double: false })
    })
    // 身子：一颗拉长的椭球，下半截奶白、上半截绿（上下两片旋转体在腰线接上，绿的往下压一道小边，接缝干净）
    const bc = [0.018, 0.105, 0]
    const bax = [0.1, 0.07, 0.068]
    const cut = 0.2
    const lower = []
    const upper = []
    for (let k = 0; k <= 5; k++) {
      const t = -P / 2 + ((cut + P / 2) * k) / 5
      lower.push([Math.max(0.001, Math.cos(t)), bax[1] * Math.sin(t)])
    }
    upper.push([Math.cos(cut - 0.07) + 0.012, bax[1] * Math.sin(cut - 0.07)])
    for (let k = 0; k <= 9; k++) {
      const t = cut + ((P / 2 - cut) * k) / 9
      upper.push([Math.max(0.001, Math.cos(t) + (k < 9 ? 0.012 : 0)), bax[1] * Math.sin(t) + 0.001])
    }
    kit.lathe(g, lower, bc, belly, { scale: [bax[0], 1, bax[2]], seg: 28, double: false })
    kit.lathe(g, upper, bc, green, { scale: [bax[0], 1, bax[2]], seg: 28, double: false })
    // 背上的深绿斑：贴着背的扁圆片
    ;[[0.02, 0.56, 0.015], [0.38, 0.6, 0.012], [-0.3, 0.58, 0.011], [0.2, 0.16, 0.012], [0.6, 0.24, 0.009]].forEach(function (q) {
      const t = Math.sqrt(1 - q[0] * q[0] - q[1] * q[1])
      const n = [q[0] / bax[0], t / bax[1], q[1] / bax[2]]
      const L = Math.hypot(n[0], n[1], n[2])
      kit.sphere(g, q[2], [bc[0] + bax[0] * q[0] * 1.012, bc[1] + bax[1] * t + 0.001, bc[2] + bax[2] * q[1] * 1.012], dark, { scale: [1, 0.28, 1], rot: [Math.atan2(n[2], n[1]), 0, -Math.asin(n[0] / L)], seg: 10, outline: false })
    })
    // 粗脖子
    rod(g, kit, [-0.052, 0.112, 0], [-0.098, 0.222, 0.006], [0.046, 0.034], green, { seg: 20 })
    // 脖子前侧一道奶白（从肚皮一直连到下巴）
    rod(g, kit, [-0.066, 0.094, 0.014], [-0.115, 0.212, 0.022], [0.03, 0.021], belly, { seg: 16 })
    kit.sphere(g, 0.03, [-0.066, 0.094, 0.014], belly, { seg: 14 })
    // 头：长轴朝左前（对着镜头的四分之三侧脸）
    const hc = [-0.116, 0.246, 0.012]
    const ax = [0.066, 0.053, 0.054]
    const u = [-0.75, 0, 0.66]
    const v = [0.66, 0, 0.75]
    kit.sphere(g, 1, hc, green, { scale: ax, rot: [0, 0.72, 0], seg: 24 })
    // 头表面上朝 e 方向的点（往外再推 lift）
    const onHead = function (e, lift) {
      const n = Math.hypot(e[0], e[1], e[2])
      const d = [e[0] / n, e[1] / n, e[2] / n]
      const du = d[0] * u[0] + d[2] * u[2]
      const dv = d[0] * v[0] + d[2] * v[2]
      const t = 1 / Math.sqrt(Math.pow(du / ax[0], 2) + Math.pow(d[1] / ax[1], 2) + Math.pow(dv / ax[2], 2)) + (lift || 0)
      return [hc[0] + d[0] * t, hc[1] + d[1] * t, hc[2] + d[2] * t]
    }
    ;[-1, 1].forEach(function (s) {
      kit.sphere(g, 0.0115, onHead([s * 0.36 - 0.12, 0.3, 0.92], -0.004), ink, { scale: [1, 1.2, 0.7], seg: 10, outline: false })
      kit.sphere(g, 0.004, onHead([s * 0.36 - 0.1, 0.36, 0.92], 0.003), '#FFFFFF', { seg: 6, outline: false })
      kit.sphere(g, 0.012, onHead([s * 0.62 - 0.12, 0.06, 0.8], -0.003), '#FF8FA0', { scale: [1.2, 0.7, 0.5], seg: 10, outline: false })
    })
    // 尾巴：从屁股往右下伸，拐个弯贴着地收尖、尖儿微翘
    const tj = [0.152, 0.05, 0.012]
    rod(g, kit, [0.085, 0.098, 0], tj, [0.04, 0.026], green, { seg: 20 })
    kit.sphere(g, 0.026, tj, green, { seg: 16 })
    kit.lathe(g, [[0.026, 0], [0.0245, 0.016], [0.02, 0.034], [0.013, 0.052], [0.006, 0.064], [0.001, 0.07]], tj, green, { rot: [0.2, 0, -(P / 2 - 0.18)], seg: 16, double: false })
  },

  // 火箭：立着的奶白胖火箭，红色尖头、底下一圈红裙边，正面蓝色舷窗配棕色窗框，三片胖胖的黄尾翼（一片朝前、两片在左右后方）当脚，灰色喷口
  rocket: function (g, kit) {
    const body = '#FFF3DF'
    const red = '#F2484B'
    const yel = '#FFC83A'
    const B = 0.03 // 箭身底离地（尾翼撑着）
    const r = kit.group(g, [0, 0, -0.018]) // 朝前的那片尾翼伸得远，整体往里挪一点居中
    // 箭身（下收上收的胖纺锤）+ 尖头（弧形收尖）
    kit.lathe(r, [[0.001, 0], [0.046, 0], [0.058, 0.03], [0.066, 0.068], [0.068, 0.1], [0.064, 0.132], [0.055, 0.16], [0.047, 0.178], [0.001, 0.178]], [0, B, 0], body, { seg: 28, double: false })
    kit.lathe(r, [[0.001, 0], [0.05, 0], [0.047, 0.016], [0.038, 0.042], [0.027, 0.064], [0.016, 0.08], [0.007, 0.089], [0.001, 0.091]], [0, B + 0.174, 0], red, { seg: 28, double: false })
    // 红裙边 + 喷口
    kit.lathe(r, [[0.001, 0], [0.047, 0], [0.052, 0.004], [0.061, 0.026], [0.059, 0.032], [0.001, 0.032]], [0, B - 0.004, 0], red, { seg: 28, double: false })
    kit.cyl(r, [0.036, 0.03, 0.02], [0, B - 0.022, 0], '#9A9189', { seg: 20 })
    // 舷窗：棕色窗框 + 蓝玻璃 + 高光
    const wy = B + 0.112
    kit.torus(r, 0.027, 0.0085, [0, wy, 0.064], '#C98A4E', {})
    kit.sphere(r, 0.027, [0, wy, 0.062], '#5CB8F5', { scale: [1, 1, 0.35], seg: 16, outline: false })
    kit.sphere(r, 0.0075, [-0.009, wy + 0.01, 0.071], '#FFFFFF', { scale: [1.3, 1, 0.4], seg: 8, outline: false })
    // 尾翼：压扁的水滴形（上圆下尖），上端斜着插进箭身、尖脚落地
    const fin = [[0.001, 0], [0.009, 0.004], [0.023, 0.026], [0.034, 0.056], [0.039, 0.082], [0.036, 0.104], [0.023, 0.119], [0.001, 0.124]]
    ;[0, P * 2 / 3, -P * 2 / 3].forEach(function (a) {
      const f = kit.group(r, [0, 0, 0], a)
      kit.lathe(f, fin, [0, 0, 0.098], yel, { scale: [0.4, 1, 1], rot: [-0.36, 0, 0], seg: 16, double: false })
    })
    // 箭身左上一道高光
    shine(r, kit, [0, B + 0.12, 0], 0.066, [-0.62, 0.3, 0.72], 0.016, { scale: [0.6, 1.6, 0.3] })
  },

  // 飞机：黄色胖头玩具飞机趴在台面上，机头朝左前——水滴形机身、两片后掠的蓝色长机翼（翼尖微翘）、蓝色垂尾和平尾、鼓出来的天蓝驾驶舱和圆舷窗
  plane: function (g, kit) {
    const yel = '#FFD23F'
    const blue = '#3FA0EE'
    const glass = '#BFEAFF'
    const cy = 0.064
    const x0 = -0.15
    const p = kit.group(g, [-0.02, 0, 0.037], 0.5)
    // 机身：胖头细尾的水滴（旋转体横放），[半径, 离机头多远]
    const body = [[0.001, 0], [0.012, 0.0015], [0.024, 0.006], [0.036, 0.015], [0.046, 0.028], [0.054, 0.046], [0.06, 0.072], [0.062, 0.105], [0.058, 0.14], [0.05, 0.18], [0.039, 0.22], [0.028, 0.255], [0.017, 0.282], [0.001, 0.292]]
    kit.lathe(p, body, [x0, cy, 0], yel, { rot: [0, 0, -P / 2], seg: 28, double: false })
    const rAt = function (x) {
      const d = x - x0
      for (let i = 1; i < body.length; i++) {
        if (d <= body[i][1]) return body[i - 1][0] + (body[i][0] - body[i - 1][0]) * (d - body[i - 1][1]) / (body[i][1] - body[i - 1][1])
      }
      return 0.001
    }
    // 驾驶舱（鼓出机背一截）+ 高光
    const cx = -0.078
    const top = cy + rAt(cx)
    kit.sphere(p, 0.04, [cx, top - 0.014, 0], glass, { scale: [1.25, 0.68, 0.85], seg: 18 })
    kit.sphere(p, 0.008, [cx - 0.012, top + 0.009, 0.014], '#FFFFFF', { scale: [1.5, 0.5, 1], seg: 8, outline: false })
    ;[-1, 1].forEach(function (s) {
      // 圆舷窗（贴着机身侧面）
      ;[-0.005, 0.036].forEach(function (x) {
        const r = rAt(x)
        kit.sphere(p, 0.012, [x, cy + 0.016, s * (Math.sqrt(r * r - 0.016 * 0.016) - 0.002)], glass, { scale: [1, 1, 0.4], seg: 10, outline: false })
      })
      // 机翼：后掠的长扁椭圆，翼尖微微上翘
      kit.sphere(p, 0.1, [0.04, cy - 0.006, s * 0.118], blue, { scale: [0.37, 0.1, 1], rot: [-s * 0.14, s * 0.5, 0], seg: 18 })
      // 平尾
      kit.sphere(p, 0.046, [0.118, cy + 0.008, s * 0.036], blue, { scale: [0.5, 0.15, 1], rot: [0, s * 0.45, 0], seg: 12 })
    })
    // 垂尾
    kit.sphere(p, 0.056, [0.114, cy + 0.046, 0], blue, { scale: [0.5, 1, 0.15], rot: [0, 0, -0.5], seg: 14 })
  },

  // 游戏手柄：平躺的紫色手柄（握把朝镜头），左十字键、右四色按键（带高光）、中下两个摇杆、两颗胶囊键、后沿肩键、蓝色指示灯
  gamepad: function (g, kit) {
    const purple = '#9B7BEA'
    const deep = '#5E4AB0'
    const dark = '#3A3333'
    const T = 0.05
    kit.box(g, [0.25, T, 0.122], [0, 0, -0.016], purple, { r: 0.024 })
    ;[-1, 1].forEach(function (s) {
      kit.sphere(g, 0.06, [s * 0.086, 0.025, 0.032], purple, { scale: [1, 0.415, 1.12], rot: [0, s * 0.32, 0], seg: 28 })
      kit.box(g, [0.062, 0.022, 0.022], [s * 0.078, 0.012, -0.074], deep, { r: 0.009 })
      // 摇杆：深色底圈 + 黑色杆帽 + 灰色顶面
      kit.cyl(g, [0.025, 0.025, 0.006], [s * 0.04, T - 0.002, 0.028], deep, { seg: 28, outline: false })
      kit.cyl(g, [0.019, 0.021, 0.016], [s * 0.04, T + 0.002, 0.028], dark, { seg: 28 })
      kit.cyl(g, [0.0135, 0.0135, 0.003], [s * 0.04, T + 0.017, 0.028], '#6B6262', { seg: 20, outline: false })
      // 胶囊键
      kit.box(g, [0.024, 0.007, 0.01], [s * 0.019, T - 0.002, -0.042], deep, { r: 0.0045, outline: false })
    })
    // 十字键
    kit.box(g, [0.064, 0.011, 0.021], [-0.08, T - 0.003, -0.014], deep, { r: 0.005 })
    kit.box(g, [0.021, 0.011, 0.064], [-0.08, T - 0.003, -0.014], deep, { r: 0.005 })
    kit.cyl(g, [0.006, 0.006, 0.003], [-0.08, T + 0.007, -0.014], '#7E68C8', { seg: 12, outline: false })
    // 四色按键
    ;[[0, -0.024, '#FF5E52'], [-0.024, 0, '#FFD23F'], [0.024, 0, '#4CC77F'], [0, 0.024, '#3FA0EE']].forEach(function (b) {
      kit.cyl(g, [0.0135, 0.0125, 0.012], [0.08 + b[0], T - 0.003, -0.014 + b[1]], b[2], { seg: 20 })
      kit.sphere(g, 0.0038, [0.0765 + b[0], T + 0.009, -0.0175 + b[1]], '#FFFFFF', { seg: 8, outline: false })
    })
    // 指示灯
    kit.cyl(g, [0.007, 0.007, 0.004], [0, T - 0.001, -0.06], '#7ED4FF', { seg: 12, outline: false, emissive: '#7ED4FF', emissiveIntensity: 0.5 })
  },

  // 毛绒兔：坐着的粉色兔子——大圆脑袋、往外撇的长耳朵带浅粉内耳，奶白鼓肚皮，胳膊顺着身子垂下，两只脚掌朝前（浅粉脚垫），蓝色领结，黑豆眼、粉鼻子、腮红、白尾巴球
  bunny: function (g, kit) {
    const pink = '#F7A6C2'
    const pale = '#FFE2EC'
    const cream = '#FFF3E4'
    const rose = '#FF7FA0'
    const blue = '#4FA8EE'
    const ink = kit.pal.ink
    kit.sphere(g, 0.086, [0, 0.088, 0], pink, { scale: [1, 1.03, 0.9], seg: 22 })
    // 肚皮：一块鼓起来的圆垫（边沿立着，和身子交出来的边干净）
    kit.lathe(g, [[0.046, 0], [0.046, 0.005], [0.0445, 0.009], [0.04, 0.013], [0.03, 0.018], [0.017, 0.021], [0.001, 0.022]], [0, 0.085, 0.06], cream, { rot: [P / 2, 0, 0], scale: [1, 1, 1.12], seg: 24, double: false })
    kit.sphere(g, 0.08, [0, 0.205, 0.008], pink, { scale: [1.08, 0.96, 1], seg: 22 })
    kit.sphere(g, 0.024, [0, 0.03, -0.078], '#FFFFFF', { seg: 8 })
    ;[-1, 1].forEach(function (s) {
      // 耳朵 + 内耳
      kit.sphere(g, 0.03, [s * 0.042, 0.303, -0.004], pink, { scale: [0.8, 2.2, 0.55], rot: [0, 0, -s * 0.24], seg: 14 })
      kit.sphere(g, 0.019, [s * 0.043, 0.302, 0.008], pale, { scale: [0.72, 2.3, 0.4], rot: [0, 0, -s * 0.24], seg: 10, outline: false })
      // 胳膊：从肩膀顺着身子垂到肚子两边
      kit.sphere(g, 0.027, [s * 0.081, 0.115, 0.03], pink, { scale: [1, 1.9, 1.05], rot: [-0.25, 0, s * 0.4], seg: 12 })
      // 腿朝前外撇，脚底一块浅粉脚垫 + 中间深粉圆点
      const th = s * 0.32
      const d = [Math.sin(th), Math.cos(th)]
      const c = [s * 0.058, 0.039, 0.054]
      kit.sphere(g, 0.04, c, pink, { scale: [1, 0.96, 1.3], rot: [0, th, 0], seg: 14 })
      kit.sphere(g, 0.028, [c[0] + d[0] * 0.041, c[1], c[2] + d[1] * 0.041], pale, { scale: [1, 1, 0.45], rot: [0, th, 0], seg: 12 })
      kit.cyl(g, [0.012, 0.01, 0.005], [c[0] + d[0] * 0.0535, c[1], c[2] + d[1] * 0.0535], rose, { rot: [P / 2, 0, -th], center: true, seg: 10, outline: false })
      // 眼睛 + 高光、腮红
      kit.sphere(g, 0.0115, [s * 0.032, 0.215, 0.079], ink, { scale: [1, 1.12, 0.6], seg: 10, outline: false })
      kit.sphere(g, 0.004, [s * 0.032 + 0.004, 0.22, 0.086], '#FFFFFF', { seg: 6, outline: false })
      kit.sphere(g, 0.013, [s * 0.056, 0.19, 0.066], rose, { scale: [1, 0.6, 0.4], rot: [0, s * 0.6, 0], seg: 8, outline: false })
      // 领结两翼
      kit.sphere(g, 0.019, [s * 0.02, 0.142, 0.07], blue, { scale: [1.2, 0.85, 0.55], rot: [0, 0, s * 0.25], seg: 10 })
    })
    kit.sphere(g, 0.009, [0, 0.142, 0.079], blue, { seg: 8, outline: false })
    kit.sphere(g, 0.009, [0, 0.198, 0.088], rose, { scale: [1.2, 0.8, 0.7], seg: 8, outline: false })
  },
}
