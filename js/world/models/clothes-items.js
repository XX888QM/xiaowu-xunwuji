// 衣物/家居布艺类物品的 3D 模型（写法同 index.js 的样品）。布料用圆润的块面表现柔软。
const P = Math.PI

// 子组：整体平移/转向/缩放一组零件
function part(g, kit, pos, rotY, s) {
  const h = kit.group(g, pos, rotY || 0)
  if (s) h.scale.setScalar(s)
  return h
}

// 让零件的局部 y 轴朝 ya（法线）、局部 x 轴尽量朝 xa，返回 rot
function orient(kit, ya, xa) {
  const T = kit.THREE
  const y = new T.Vector3().fromArray(ya).normalize()
  const x = new T.Vector3().fromArray(xa || [1, 0, 0])
  x.addScaledVector(y, -x.dot(y)).normalize()
  const z = new T.Vector3().crossVectors(x, y)
  const e = new T.Euler().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z))
  return [e.x, e.y, e.z]
}

// 挤出件用：让厚度方向（局部 +z）朝 n、局部 x 尽量朝 xa
function face(kit, n, xa) {
  const T = kit.THREE
  const z = new T.Vector3().fromArray(n).normalize()
  const x = new T.Vector3().fromArray(xa)
  x.addScaledVector(z, -x.dot(z)).normalize()
  const y = new T.Vector3().crossVectors(z, x)
  const e = new T.Euler().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z))
  return [e.x, e.y, e.z]
}

// 椭球上表面：球心 c、半轴 ax，给 x、z 求表面点和法线
function onTop(c, ax, x, z, sink) {
  const u = (x - c[0]) / ax[0]
  const w = (z - c[2]) / ax[2]
  const t = Math.sqrt(Math.max(0, 1 - u * u - w * w))
  return { p: [x, c[1] + ax[1] * t - (sink || 0), z], n: [u / ax[0], t / ax[1], w / ax[2]] }
}

// 平面轮廓（俯视画法：x 向右、y 向后）
function arcPts(cx, cy, r, w, a0, a1, n) {
  const pts = []
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n
    pts.push([cx + Math.cos(a) * (r + w / 2), cy + Math.sin(a) * (r + w / 2)])
  }
  for (let i = n; i >= 0; i--) {
    const a = a0 + ((a1 - a0) * i) / n
    pts.push([cx + Math.cos(a) * (r - w / 2), cy + Math.sin(a) * (r - w / 2)])
  }
  return pts
}
function starPts(R, r) {
  const pts = []
  for (let i = 0; i < 10; i++) {
    const a = P / 2 + (i * P) / 5
    const k = i % 2 ? r : R
    pts.push([Math.cos(a) * k, Math.sin(a) * k])
  }
  return pts
}
function heartPts(w) {
  const pts = []
  const s = w / 32
  for (let i = 0; i < 24; i++) {
    const t = (i / 24) * P * 2
    pts.push([-16 * Math.pow(Math.sin(t), 3) * s, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * s])
  }
  return pts
}
function moonPts(r) {
  const pts = []
  for (let i = 0; i <= 12; i++) {
    const a = P / 3 + ((P * 4) / 3) * (i / 12)
    pts.push([Math.cos(a) * r, Math.sin(a) * r])
  }
  for (let i = 12; i >= 0; i--) {
    const a = P / 3 + ((P * 4) / 3) * (i / 12)
    pts.push([r * 0.38 + Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.82])
  }
  return pts
}
// 平贴的小图案：轮廓躺平（2D y 朝 -z），厚 t
function flat(g, kit, pts, t, pos, color, o) {
  return kit.extrude(g, pts, t, pos, color, Object.assign({ rot: [-P / 2, 0, 0], bevel: false, outline: false }, o))
}

module.exports = {
  // 拖鞋（一双）：奶白洞洞鞋并排放，鞋头朝左前——焦糖色厚鞋底、圆鼓鞋头两排透气洞、后半截敞口露出橙色内里、口沿一圈胖翻边
  slipper: function (g, kit) {
    const cream = '#FFF1DA'
    const sole = '#F2AE6B'
    const lining = '#FF8A2E'
    const hole = '#EDBE88'
    const B = 0.022
    const tz = -0.04
    const ts = 1.75
    // 鞋头：半个椭球（轮廓正好是椭圆，透气洞按椭球算位置）
    const tc = [0, B, 0.055]
    const tax = [0.054, 0.066, 0.078]
    const prof = []
    for (let i = 0; i <= 7; i++) {
      const a = (i / 7) * P / 2
      prof.push([Math.max(0.001, tax[0] * Math.cos(a)), tax[1] * Math.sin(a)])
    }
    function one(x, z, ry) {
      const s = part(g, kit, [x, 0, z], ry)
      // 鞋底：圆边厚饼拉成椭圆
      kit.lathe(s, [[0.001, 0], [0.047, 0], [0.052, 0.004], [0.054, 0.012], [0.053, 0.02], [0.049, 0.025], [0.001, 0.025]], [0, 0, 0.002], sole, { scale: [1, 1, 2.38], seg: 24, double: false })
      // 后半截：带翻边的鞋口（旋转体拉成椭圆）+ 橙色内里（轮廓从上往下画，面朝里）
      kit.lathe(s, [[0.001, 0], [0.044, 0], [0.047, 0.007], [0.048, 0.024], [0.05, 0.033], [0.0505, 0.04], [0.047, 0.045], [0.041, 0.047], [0.036, 0.043], [0.034, 0.036]], [0, B, tz], cream, { scale: [1, 1, ts], seg: 24, double: false })
      kit.lathe(s, [[0.0358, 0.04], [0.0355, 0.025], [0.0345, 0.013], [0.03, 0.008], [0.001, 0.008]], [0, B, tz], lining, { scale: [1, 1, ts], seg: 20, double: false, outline: false })
      kit.lathe(s, prof, tc, cream, { scale: [1, 1, tax[2] / tax[0]], seg: 24, double: false })
      // 透气洞
      ;[[-0.024, 0.098], [0, 0.106], [0.024, 0.098], [-0.034, 0.066], [-0.012, 0.074], [0.012, 0.074], [0.034, 0.066]].forEach(function (q) {
        const o = onTop(tc, tax, q[0], q[1], 0.0018)
        kit.sphere(s, 0.0062, o.p, hole, { scale: [1, 0.45, 1], rot: orient(kit, o.n), seg: 8, outline: false })
      })
    }
    one(-0.04, -0.045, -0.8)
    one(0.045, 0.04, -0.68)
  },

  // 袜子：平放的 L 形黄袜（袜筒朝里、脚尖朝右）——压扁的软圆筒，奶白罗纹袜口，袜口下两道粉条，粉色脚跟和脚尖
  sock: function (g, kit) {
    const yel = '#FFD95A'
    const pink = '#FF6F8E'
    const cuffC = '#FFF3DC'
    const s = part(g, kit, [-0.018, 0, 0.022], 0)
    const R = 0.047 // 袜筒半宽
    const k = 0.5 // 压扁：厚度 = 宽度的一半
    const y = R * k
    const LEG = { rot: [P / 2, 0, 0], center: true } // 圆筒顺着 z 躺下
    const FOOT = { rot: [0, 0, P / 2], center: true } // 圆筒顺着 x 躺下
    const tube = function (r, len, pos, color, dir, o) {
      return kit.cyl(s, [r, r, len], pos, color, Object.assign({ scale: dir === LEG ? [1, 1, k] : [k, 1, 1], seg: 24 }, dir, o))
    }
    const hx = -0.05
    const hz = 0.06
    // 袜筒、脚掌，拐角一个圆球接上
    tube(R, 0.19, [hx, y, hz - 0.095], yel, LEG)
    tube(R, 0.12, [hx + 0.06, y, hz], yel, FOOT)
    kit.sphere(s, R, [hx, y, hz], yel, { scale: [1, k, 1], seg: 24 })
    // 脚跟：只从外拐角冒出来的粉球；脚尖：粉色圆头
    kit.sphere(s, R, [hx - 0.019, y, hz + 0.019], pink, { scale: [1, k, 1], seg: 24 })
    tube(R * 1.02, 0.03, [hx + 0.132, y, hz], pink, FOOT)
    kit.sphere(s, R * 1.02, [hx + 0.147, y, hz], pink, { scale: [1, k, 1], seg: 24 })
    // 袜口下的两道粉条
    ;[-0.122, -0.147].forEach(function (dz) {
      tube(R * 1.018, 0.013, [hx, y, hz + dz], pink, LEG, { outline: false })
    })
    // 罗纹袜口：圆边的胖圈（旋转体躺下压扁）+ 一道道竖纹
    const cz = hz - 0.19
    const cR = R * 1.1
    kit.lathe(s, [[0.001, 0], [cR - 0.008, 0], [cR - 0.002, 0.004], [cR, 0.011], [cR, 0.037], [cR - 0.002, 0.044], [cR - 0.008, 0.048], [0.001, 0.048]], [hx, y, cz - 0.024], cuffC, { rot: [P / 2, 0, 0], scale: [1, 1, k], seg: 24, double: false })
    ;[-0.8, -0.48, -0.16, 0.16, 0.48, 0.8].forEach(function (u) {
      const top = y + cR * k * Math.sqrt(1 - u * u)
      kit.box(s, [0.0045, 0.003, 0.03], [hx + u * cR, top - 0.0015, cz], '#E6CFA6', { r: 0, rot: [0, 0, -Math.atan(u * k / Math.sqrt(1 - u * u))], outline: false })
    })
  },

  // 帽子：草编遮阳帽，宽帽檐微翘，蓝丝带，左边一朵粉花、右边一个蝴蝶结，帽身有编织纹
  hat: function (g, kit) {
    const straw = '#EDBE62'
    const crown = '#F9D57A'
    const weave = '#D29A45'
    const blue = '#4AA6F0'
    kit.lathe(g, [[0.001, 0], [0.135, 0], [0.152, 0.005], [0.159, 0.015], [0.154, 0.024], [0.132, 0.02], [0.1, 0.017], [0.001, 0.017]], [0, 0, 0], straw, { seg: 32, double: false })
    kit.lathe(g, [[0.089, 0.012], [0.091, 0.04], [0.089, 0.07], [0.08, 0.098], [0.062, 0.118], [0.035, 0.13], [0.001, 0.134]], [0, 0, 0], crown, { seg: 32, double: false })
    kit.cyl(g, [0.0935, 0.092, 0.026], [0, 0.016, 0], blue, { seg: 32 })
    kit.torus(g, 0.118, 0.0024, [0, 0.0185, 0], weave, { rot: [P / 2, 0, 0], outline: false })
    kit.torus(g, 0.141, 0.0024, [0, 0.0215, 0], weave, { rot: [P / 2, 0, 0], outline: false })
    kit.torus(g, 0.0855, 0.0024, [0, 0.077, 0], weave, { rot: [P / 2, 0, 0], outline: false })
    // 粉花
    const a = -0.5
    const t = [Math.cos(a), 0, -Math.sin(a)]
    const c = [Math.sin(a) * 0.097, 0.03, Math.cos(a) * 0.097]
    for (let i = 0; i < 5; i++) {
      const th = (i / 5) * P * 2 + 0.3
      const k = 0.0135
      kit.sphere(g, 0.012, [c[0] + t[0] * Math.cos(th) * k, c[1] + Math.sin(th) * k, c[2] + t[2] * Math.cos(th) * k], '#FF86AC', { scale: [1, 1, 0.5], rot: [0, a, 0], seg: 10, outline: false })
    }
    kit.sphere(g, 0.0075, [Math.sin(a) * 0.104, 0.03, Math.cos(a) * 0.104], '#FFE56A', { seg: 8, outline: false })
    // 蝴蝶结
    const b = 0.75
    const tb = [Math.cos(b), 0, -Math.sin(b)]
    const cb = [Math.sin(b) * 0.098, 0.031, Math.cos(b) * 0.098]
    ;[-1, 1].forEach(function (s) {
      kit.sphere(g, 0.013, [cb[0] + tb[0] * s * 0.014, cb[1], cb[2] + tb[2] * s * 0.014], '#2F86DA', { scale: [1.35, 0.8, 0.5], rot: [0, b, s * 0.35], seg: 10, outline: false })
      kit.box(g, [0.008, 0.026, 0.004], [cb[0] + tb[0] * s * 0.008, cb[1] - 0.028, cb[2] + tb[2] * s * 0.008], '#2F86DA', { r: 0.0015, rot: [0, b, s * 0.35], outline: false })
    })
    kit.sphere(g, 0.007, [Math.sin(b) * 0.101, 0.031, Math.cos(b) * 0.101], '#2F86DA', { seg: 8, outline: false })
  },

  // 围巾：粉白条纹，平放成一个圈、两条尾巴交叉垂下，尾端白流苏，前面一个打结
  scarf: function (g, kit) {
    const pink = '#FF7690'
    const white = '#FFF4F2'
    const cz = -0.065
    const R = 0.072
    kit.torus(g, R, 0.028, [0, 0.0174, cz], pink, { rot: [P / 2, 0, 0], scale: [1, 1, 0.62] })
    for (let i = 0; i < 12; i++) {
      const f = (i / 12) * P * 2 + P / 12
      if (Math.abs(f - P / 2) < 0.5) continue
      kit.cyl(g, [0.0305, 0.0305, 0.014], [Math.cos(f) * R, 0.0174, cz + Math.sin(f) * R], white, { center: true, rot: [0, -(f + P / 2), -P / 2], scale: [0.62, 1, 1], seg: 16, outline: false })
    }
    ;[-1, 1].forEach(function (s) {
      const t = part(g, kit, [s * 0.012, s > 0 ? 0.003 : 0, cz + R - 0.01], s * 0.24)
      kit.box(t, [0.052, 0.02, 0.13], [0, 0, 0.065], pink, { r: 0.009 })
      ;[0.035, 0.07, 0.105].forEach(function (z) {
        kit.box(t, [0.0535, 0.0212, 0.016], [0, -0.0006, z], white, { r: 0.006, outline: false })
      })
      ;[-0.018, -0.006, 0.006, 0.018].forEach(function (x) {
        kit.cyl(t, [0.0048, 0.0042, 0.022], [x, 0.009, 0.138], white, { rot: [P / 2, 0, 0], center: true, seg: 8 })
      })
    })
    kit.box(g, [0.06, 0.04, 0.046], [0, 0.006, cz + R], '#F0587A', { r: 0.017 })
    kit.box(g, [0.0605, 0.0405, 0.012], [0, 0.00575, cz + R + 0.004], white, { r: 0.006, outline: false })
    kit.box(g, [0.044, 0.003, 0.004], [0, 0.0458, cz + R - 0.012], '#C93558', { r: 0, outline: false })
  },

  // 衣服：平摊的浅蓝 T 恤（领口朝里）——压扁的软圆筒当衣身，两只短袖斜着撇开，深蓝圆领圈，右下黄口袋、左下一颗黄星，下摆一排白明线
  shirt: function (g, kit) {
    const blue = '#74C4F6'
    const deep = '#3F89D8'
    const s = part(g, kit, [0, 0, 0.002], 0)
    const A = 0.094 // 衣身半宽
    const B = 0.016 // 衣身半厚
    // 压扁的圆头圆筒：半径 R、长 L，从 pos 往 +z 躺下，厚度压到 2*b
    const tube = function (h, R, L, b, pos, color) {
      const e = Math.min(0.014, L / 4)
      kit.lathe(h, [[0.001, 0], [R - 0.012, 0], [R - 0.004, e * 0.3], [R, e], [R, L - e], [R - 0.004, L - e * 0.3], [R - 0.012, L], [0.001, L]], pos, color, { rot: [P / 2, 0, 0], scale: [1, 1, b / R], seg: 28, double: false })
    }
    tube(s, A, 0.22, B, [0, B, -0.11], blue)
    ;[-1, 1].forEach(function (k) {
      const sl = part(s, kit, [k * 0.05, 0, -0.084], k * 0.98)
      tube(sl, 0.044, 0.118, 0.0145, [0, 0.0145, 0], blue)
    })
    // 贴在衣身顶面上的小件：按椭圆面算高度和倾斜
    const c = [0, B, 0]
    const ax = [A, B, 1e3]
    // 领口：里面露出深一点的后背 + 一圈深蓝领边
    kit.cyl(s, [0.03, 0.03, 0.004], [0, B * 2 - 0.0025, -0.076], '#5AA6E6', { scale: [1, 1, 0.62], seg: 20, outline: false })
    flat(s, kit, arcPts(0, 0, 0.035, 0.013, 0, P * 2, 24), 0.0075, [0, B * 2 - 0.003, -0.076], deep, { scale: [1, 0.62, 1], outline: true })
    // 口袋 + 星星
    const pk = onTop(c, ax, 0.042, 0.05, 0.002)
    kit.box(s, [0.044, 0.006, 0.046], pk.p, '#FFD54A', { r: 0.006, rot: orient(kit, pk.n) })
    const fl = onTop(c, ax, 0.042, 0.0305, -0.001)
    kit.box(s, [0.044, 0.006, 0.007], fl.p, '#F0B92E', { r: 0.002, rot: orient(kit, fl.n), outline: false })
    const st = onTop(c, ax, -0.042, 0.064, 0.001)
    flat(s, kit, starPts(0.019, 0.0085), 0.004, st.p, '#FFD54A', { rot: face(kit, st.n, [1, 0, 0]) })
    // 下摆明线 + 左肩高光
    for (let i = 0; i < 6; i++) {
      const o = onTop(c, ax, -0.0625 + i * 0.025, 0.093, 0.001)
      kit.box(s, [0.015, 0.002, 0.0035], o.p, '#FFFFFF', { r: 0, rot: orient(kit, o.n), outline: false })
    }
    const hl = onTop(c, ax, -0.05, -0.02, 0.0015)
    kit.sphere(s, 0.03, hl.p, '#A9DEFC', { scale: [0.3, 0.07, 1], rot: orient(kit, hl.n), seg: 12, outline: false })
  },


  // 衣架：平躺的木衣架，三角架 + 圆木横杆，银色挂钩，木纹
  hanger: function (g, kit) {
    const wood = '#DE9B52'
    const light = '#EDB673'
    const grain = '#B9773C'
    const metal = '#A9B3BF'
    const s = part(g, kit, [0, 0, 0.04], 0)
    const apex = [0, -0.058]
    ;[-1, 1].forEach(function (k) {
      const end = [k * 0.15, 0.066]
      const dx = end[0] - apex[0]
      const dz = end[1] - apex[1]
      const L = Math.hypot(dx, dz)
      const ry = Math.atan2(-dz, dx)
      const mid = [(apex[0] + end[0]) / 2, (apex[1] + end[1]) / 2]
      kit.box(s, [L + 0.02, 0.024, 0.03], [mid[0], 0, mid[1]], wood, { r: 0.01, rot: [0, ry, 0] })
      kit.box(s, [L * 0.6, 0.002, 0.003], [mid[0] - 0.004 * k, 0.0238, mid[1] - 0.005], grain, { r: 0, rot: [0, ry, 0], outline: false })
      kit.box(s, [L * 0.4, 0.002, 0.003], [mid[0] + 0.008 * k, 0.0238, mid[1] + 0.004], grain, { r: 0, rot: [0, ry, 0], outline: false })
      kit.sphere(s, 0.016, [end[0], 0.012, end[1]], wood, { scale: [1, 0.78, 1], seg: 16 })
    })
    kit.cyl(s, [0.0095, 0.0095, 0.29], [0, 0.0095, 0.066], light, { rot: [0, 0, P / 2], center: true, seg: 20 })
    kit.box(s, [0.046, 0.027, 0.034], [0, 0, -0.06], wood, { r: 0.012 })
    // 挂钩
    kit.cyl(s, [0.0095, 0.0095, 0.012], [0, 0.0095, -0.082], metal, { rot: [P / 2, 0, 0], center: true, seg: 16 })
    kit.cyl(s, [0.0066, 0.0066, 0.042], [0, 0.0066, -0.105], metal, { rot: [P / 2, 0, 0], center: true, seg: 12 })
    flat(s, kit, arcPts(0.03, 0.128, 0.03, 0.0135, -P * 0.36, P, 18), 0.013, [0, 0, 0], metal, { outline: true })
    kit.sphere(s, 0.0085, [0.03 + Math.cos(-P * 0.36) * 0.03, 0.0068, -(0.128 + Math.sin(-P * 0.36) * 0.03)], metal, { seg: 12 })
  },

  // 睡帽：深蓝尖帽软软地垂向一边，白色毛绒帽边带紫点，尖上白绒球，黄星星和月亮
  nightcap: function (g, kit) {
    const navy = '#4F5EC2'
    const white = '#FFFFFF'
    const gold = '#FFD54A'
    kit.lathe(g, [[0.001, 0.02], [0.082, 0.02], [0.08, 0.05], [0.072, 0.08], [0.06, 0.106], [0.047, 0.125], [0.001, 0.135]], [0, 0, 0], navy, { seg: 28, double: false })
    const chain = [[0, 0.125, 0.045], [0.45, 0.05, 0.033], [1.1, 0.045, 0.022], [1.85, 0.04, 0.012]]
    let px = 0
    let py = 0.125
    kit.sphere(g, 0.045, [0, 0.125, 0], navy, { seg: 22 })
    for (let i = 1; i < chain.length; i++) {
      const a = chain[i][0]
      const L = chain[i][1]
      const r0 = chain[i - 1][2]
      const r1 = chain[i][2]
      const dx = Math.sin(a)
      const dy = Math.cos(a)
      kit.cyl(g, [r0, r1, L], [px + (dx * L) / 2, py + (dy * L) / 2, 0], navy, { rot: [0, 0, -a], center: true, seg: 24 })
      px += dx * L
      py += dy * L
      if (i < chain.length - 1) kit.sphere(g, r1, [px, py, 0], navy, { seg: 18 })
    }
    kit.sphere(g, 0.029, [px + 0.016, py - 0.012, 0], white, { seg: 22 })
    // 毛绒帽边 + 紫点
    const R = 0.08
    const tb = 0.031
    kit.torus(g, R, tb, [0, 0.0265, 0], white, { rot: [P / 2, 0, 0], scale: [1, 1, 0.85] })
    for (let i = 0; i < 9; i++) {
      const f = (i / 9) * P * 2 + 0.2
      const v = i % 2 ? 0.01 : -0.008
      const d = R + tb * Math.sqrt(1 - Math.pow(v / (tb * 0.85), 2)) - 0.002
      kit.sphere(g, 0.0062, [Math.cos(f) * d, 0.0265 + v, Math.sin(f) * d], '#B5A2F2', { scale: [1, 1, 1], seg: 8, outline: false })
    }
    // 星星和月亮（贴在帽身前面）
    function onCone(psi, y, pts, t) {
      const rr = 0.08 - (y - 0.05) * 0.4 - 0.0015
      const pos = [Math.sin(psi) * rr, y, Math.cos(psi) * rr]
      kit.extrude(g, pts, t, pos, gold, { bevel: false, outline: false, rot: face(kit, [Math.sin(psi), 0.4, Math.cos(psi)], [Math.cos(psi), 0, -Math.sin(psi)]) })
    }
    onCone(0.05, 0.075, moonPts(0.017), 0.004)
    onCone(-0.55, 0.098, starPts(0.012, 0.0055), 0.004)
    onCone(0.62, 0.06, starPts(0.011, 0.005), 0.004)
    onCone(-0.2, 0.118, starPts(0.008, 0.0036), 0.004)
  },

  // 眼罩：平放的淡紫色软眼罩——两瓣连成一体（上沿小凹、下沿鼻梁缺口），一圈深紫虚线缝线，两只闭眼带睫毛和粉腮红，上沿正中粉蝴蝶结，后面一圈深紫松紧带
  eyemask: function (g, kit) {
    const lilac = '#C8B4FA'
    const purple = '#7A5FD0'
    const pink = '#FF86A6'
    const ink = kit.pal.ink
    const A = 0.118
    const Bz = 0.058
    // 眼罩轮廓（俯视画法：x 向右、y 向后），k<1 时往里缩
    function outline(k, n) {
      const pts = []
      for (let i = 0; i < n; i++) {
        const t = (i / n) * P * 2
        const c = Math.cos(t)
        const s = Math.sin(t)
        const x = A * k * Math.sign(c) * Math.pow(Math.abs(c), 0.78)
        let y = Bz * k * Math.sign(s) * Math.pow(Math.abs(s), 0.78)
        if (y > 0) y -= 0.012 * k * Math.exp(-Math.pow(x / 0.032, 2))
        else y += 0.03 * k * Math.exp(-Math.pow(x / 0.03, 2))
        pts.push([x, y])
      }
      return pts
    }
    // 软垫：挤出件压扁一点，边上一圈圆润的斜边
    const top = 0.024
    kit.extrude(g, outline(1, 56), 0.004, [0, 0.0105, 0], lilac, { rot: [-P / 2, 0, 0], scale: [1, 1, 0.7] })
    // 松紧带：后面一圈，从两边绕过去
    kit.torus(g, 0.1, 0.0065, [0, 0.0055, -0.04], purple, { rot: [P / 2, 0, 0], scale: [1.45, 0.7, 0.8] })
    // 虚线缝线：沿往里缩的轮廓按长度均匀放短线
    const ring = outline(0.82, 160)
    const acc = [0]
    for (let i = 1; i <= ring.length; i++) {
      const a = ring[i - 1]
      const b = ring[i % ring.length]
      acc.push(acc[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]))
    }
    const N = 36
    const step = acc[ring.length] / N
    let j = 0
    for (let n = 0; n < N; n++) {
      const d = (n + 0.5) * step
      while (acc[j + 1] < d) j++
      const a = ring[j]
      const b = ring[(j + 1) % ring.length]
      const f = (d - acc[j]) / (acc[j + 1] - acc[j])
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0])
      kit.box(g, [step * 0.55, 0.0024, 0.0042], [a[0] + (b[0] - a[0]) * f, top - 0.0004, -(a[1] + (b[1] - a[1]) * f)], purple, { r: 0, rot: [0, ang, 0], outline: false })
    }
    ;[-1, 1].forEach(function (k) {
      const ex = k * 0.056
      // 闭着的眼睛：往下弯的弧 + 三根睫毛
      flat(g, kit, arcPts(0, 0.01, 0.024, 0.0062, P * 1.15, P * 1.85, 12), 0.003, [ex, top, 0.0], ink)
      ;[1.32, 1.5, 1.68].forEach(function (f) {
        const a = P * f
        const lx = ex + Math.cos(a) * 0.04
        const lz = -0.01 - Math.sin(a) * 0.04
        kit.box(g, [0.0045, 0.003, 0.012], [lx, top, lz], ink, { r: 0, rot: [0, Math.atan2(Math.cos(a), -Math.sin(a)), 0], outline: false })
      })
      kit.sphere(g, 0.012, [ex + k * 0.03, top, 0.026], pink, { scale: [1.3, 0.2, 0.8], seg: 12, outline: false })
      // 蝴蝶结两片
      kit.sphere(g, 0.016, [k * 0.019, top + 0.006, -0.046], pink, { scale: [1.3, 0.55, 0.85], rot: [0, k * 0.4, 0], seg: 12 })
    })
    kit.sphere(g, 0.009, [0, top + 0.008, -0.046], '#F0648E', { seg: 10 })
  },

  // 手套：平放的青绿连指手套，指尖朝右后方——圆头手掌鼓鼓的，左边斜伸出胖拇指，奶白罗纹袖口（一道道竖纹），手背一颗粉心和一道高光
  glove: function (g, kit) {
    const teal = '#2FB8A8'
    const cuffC = '#FFF3DC'
    const s = part(g, kit, [0.01, 0, 0.012], -0.35)
    const zH = 0.045
    // 手掌：直边 + 半圆头（俯视画法：x 向右、y 向后）
    const hand = [[-0.052, 0], [0.052, 0], [0.058, 0.06], [0.06, 0.108]]
    for (let i = 1; i < 12; i++) {
      const a = (i / 12) * P
      hand.push([Math.cos(a) * 0.06, 0.108 + Math.sin(a) * 0.06])
    }
    hand.push([-0.06, 0.108], [-0.058, 0.06])
    kit.extrude(s, hand, 0.01, [0, 0.0105, zH], teal, { rot: [-P / 2, 0, 0], scale: [1, 1, 0.7] })
    // 鼓起来的手背（椭球底不低于地面）
    const pc = [0.001, 0.026, zH - 0.098]
    const pax = [0.055, 0.026, 0.082]
    kit.sphere(s, 0.055, pc, teal, { scale: [1, pax[1] / 0.055, pax[2] / 0.055], seg: 24 })
    // 大拇指：斜向左上的胖椭球，根部塞进手掌边
    kit.sphere(s, 0.023, [-0.07, 0.022, zH - 0.056], teal, { scale: [0.95, 0.96, 1.6], rot: [0, 0.95, 0], seg: 16 })
    // 粉心 + 高光
    const h = onTop(pc, pax, 0.006, zH - 0.074, 0.0015)
    flat(s, kit, heartPts(0.044), 0.004, h.p, '#FF6F8A', { rot: face(kit, h.n, [1, 0, 0]) })
    const hl = onTop(pc, pax, -0.03, zH - 0.132, 0.002)
    kit.sphere(s, 0.017, hl.p, '#9BEDE1', { scale: [0.5, 0.25, 1.4], rot: orient(kit, hl.n), seg: 12, outline: false })
    // 罗纹袖口：圆边带子 + 一道道竖纹（包住顶面和正面）
    kit.box(s, [0.146, 0.04, 0.052], [0, 0, zH + 0.02], cuffC, { r: 0.017 })
    for (let i = 0; i < 6; i++) {
      kit.sphere(s, 0.0205, [-0.05 + i * 0.02, 0.021, zH + 0.02], '#E9D2AE', { scale: [0.13, 1.03, 1.4], seg: 12, outline: false })
    }
  },

  // 书包：立着的绿色双肩包——圆顶的胖包身（上半截翻盖压出一道边）、顶上深绿提手，正面鼓出来的黄色前袋带橙色拉链和拉链头，翻盖下两条橙色扣带配黄扣，背后两条肩带
  bag: function (g, kit) {
    const green = '#43BE72'
    const dark = '#2E9A58'
    const yel = '#FFE26E'
    const orange = '#FF9A3A'
    const kz = 0.6 // 包身前后压扁
    kit.lathe(g, [[0.001, 0], [0.088, 0], [0.102, 0.005], [0.109, 0.018], [0.11, 0.04], [0.11, 0.148], [0.114, 0.152], [0.114, 0.176], [0.111, 0.193], [0.1025, 0.21], [0.0886, 0.2245], [0.0717, 0.236], [0.05, 0.245], [0.0256, 0.251], [0.001, 0.253]], [0, 0, 0], green, { scale: [1, 1, kz], seg: 32, double: false })
    kit.torus(g, 0.036, 0.0105, [0, 0.25, -0.006], dark, {})
    // 前袋：圆角的扁圆墩，后半截埋在包身里；一圈橙色拉链 + 拉链头
    const pz = 0.044
    kit.lathe(g, [[0.001, 0], [0.07, 0], [0.08, 0.005], [0.085, 0.016], [0.085, 0.086], [0.08, 0.099], [0.07, 0.106], [0.001, 0.106]], [0, 0.02, pz], yel, { scale: [1, 1, 0.5], seg: 28, double: false })
    kit.lathe(g, [[0.085, 0], [0.0872, 0.0012], [0.0872, 0.0058], [0.085, 0.007]], [0, 0.092, pz], orange, { scale: [1, 1, 0.5], seg: 28, outline: false })
    kit.box(g, [0.013, 0.024, 0.007], [0.012, 0.07, pz + 0.0425], orange, { r: 0.003 })
    ;[-1, 1].forEach(function (k) {
      // 翻盖下的扣带 + 黄扣（顺着包身的弧度转一点）
      const x = k * 0.058
      const z = kz * Math.sqrt(0.114 * 0.114 - x * x)
      kit.box(g, [0.03, 0.07, 0.012], [x, 0.138, z], orange, { r: 0.005, rot: [0, k * 0.36, 0] })
      kit.box(g, [0.04, 0.026, 0.016], [x, 0.142, z + 0.001], '#FFC93D', { r: 0.006, rot: [0, k * 0.36, 0] })
      // 背后的肩带
      kit.box(g, [0.03, 0.18, 0.016], [k * 0.05, 0.03, -0.062], dark, { r: 0.007 })
    })
    // 左上高光
    kit.sphere(g, 0.022, [-0.062, 0.212, 0.048], '#7FDDA3', { scale: [1, 0.55, 0.25], rot: [-0.5, -0.5, 0.5], seg: 12, outline: false })
  },

  // 枕头：薄荷绿方枕立着微微往后靠（同贴纸正面）——两颗压扁的长椭球沿两条对角线交叉叠成软垫（中间鼓、四边微微往里收），四个角再各出一个小尖，正中一颗扣，左上一道高光
  pillow: function (g, kit) {
    const mint = '#5DD8A5'
    const lean = 0.28
    // 先按“平躺、正面朝上”搭，再整组立起来往后靠
    const s = part(g, kit, [0, 0.138, 0], 0)
    s.rotation.x = P / 2 - lean
    ;[P / 4, -P / 4].forEach(function (a) {
      kit.sphere(s, 1, [0, 0, 0], mint, { scale: [0.166, 0.046, 0.118], rot: [0, a, 0], seg: 24 })
      kit.sphere(s, 1, [0, 0, 0], mint, { scale: [0.19, 0.022, 0.05], rot: [0, a, 0], seg: 16 })
    })
    kit.sphere(s, 0.013, [0, 0.044, 0], '#3BBF88', { scale: [1, 0.45, 1], seg: 14, outline: false })
    kit.sphere(s, 0.03, [-0.05, 0.04, -0.05], '#97EEC6', { scale: [1.3, 0.12, 0.42], rot: [0.3, 0.75, 0.3], seg: 14, outline: false })
  },






  // 毛巾：两条叠好的薄荷绿毛巾摞在一起（上面那条小一圈、往前探一点、歪一点）——每条两层布 + 前面一道圆鼓的折边；上面那条折边正面一道粉条一道白条，底下垂出一排白流苏（正面看就是贴纸下半截）
  towel: function (g, kit) {
    const mint = '#8FE3BC'
    const pink = '#FF6F8A'
    const white = '#FFFFFF'
    function folded(p, w, d, h, rot, bands) {
      const s = kit.group(g, p, rot)
      const t = h / 2
      kit.box(s, [w, t + 0.001, d], [0, 0, 0], mint, { r: t / 2 })
      kit.box(s, [w - 0.004, t + 0.001, d - 0.006], [0, t - 0.001, -0.004], mint, { r: t / 2 })
      kit.box(s, [w, h, h], [0, 0, d / 2 - h / 2], mint, { r: h / 2 - 0.001 })
      // 折边正面的条纹（包到两侧）：[中心高, 宽, 颜色]
      bands.forEach(function (b) {
        kit.box(s, [w + 0.0016, b[1], h + 0.0016], [0, b[0] - b[1] / 2, d / 2 - h / 2], b[2], { r: b[1] / 2 - 0.0008, outline: false })
      })
      return s
    }
    folded([0, 0, 0], 0.23, 0.16, 0.046, 0, [])
    const w = 0.2
    const d = 0.138
    const top = folded([0.003, 0.044, 0.012], w, d, 0.04, 0.06, [[0.023, 0.01, pink], [0.0105, 0.005, white]])
    // 流苏：上面那条毛巾底下垂出来
    for (let i = 0; i < 14; i++) {
      kit.sphere(top, 0.0046, [-(w - 0.026) / 2 + i * (w - 0.026) / 13, -0.004, d / 2 - 0.003], white, { scale: [0.9, 1.8, 0.9], seg: 8, outline: false })
    }
  },



  // 篮子：立着的藤编篮，一道道编织棱 + 竖藤条，浅色篮沿，弯弯提手，里面盖着红白格子布，一角垂在外面
  basket: function (g, kit) {
    const brown = '#D6964E'
    const dark = '#A6672F'
    const light = '#E4A85E'
    const red = '#E84B57'
    const sz = 0.8
    const prof = [[0.001, 0], [0.092, 0], [0.1, 0.006]]
    for (let k = 0; k <= 10; k++) {
      const y = 0.012 + k * 0.0118
      prof.push([0.1 + y * 0.21 + (k % 2 ? 0.0042 : 0), y])
    }
    prof.push([0.122, 0.135], [0.001, 0.135])
    kit.lathe(g, prof, [0, 0, 0], brown, { seg: 32, double: false, scale: [1, 1, sz] })
    for (let i = 0; i < 14; i++) {
      const f = (i / 14) * P * 2
      const r0 = 0.1 + 0.006
      const r1 = 0.1 + 0.125 * 0.21 + 0.006
      const a = [Math.cos(f) * r0, 0.01, Math.sin(f) * r0 * sz]
      const b = [Math.cos(f) * r1, 0.128, Math.sin(f) * r1 * sz]
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
      const L = Math.hypot(d[0], d[1], d[2])
      kit.cyl(g, [0.0045, 0.0045, L], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], dark, { center: true, rot: orient(kit, d), seg: 8, outline: false })
    }
    kit.torus(g, 0.129, 0.013, [0, 0.135, 0], light, { rot: [P / 2, 0, 0], scale: [1, sz, 1] })
    // 提手 + 缠绕
    kit.torus(g, 0.112, 0.012, [0, 0.135, 0], light, {})
    ;[0.2, 0.35, 0.5, 0.65, 0.8].forEach(function (t) {
      const a = P * t
      kit.cyl(g, [0.0135, 0.0135, 0.007], [Math.cos(a) * 0.112, 0.135 + Math.sin(a) * 0.112, 0], dark, { center: true, rot: orient(kit, [-Math.sin(a), Math.cos(a), 0]), seg: 12, outline: false })
    })
    // 格子布
    const c = [0, 0.13, 0]
    const ax = [0.118, 0.118 * 0.32, 0.118 * sz]
    kit.sphere(g, 0.118, c, red, { scale: [1, 0.32, sz], seg: 32 })
    for (let i = -3; i <= 3; i++) {
      for (let j = -2; j <= 2; j++) {
        const x = i * 0.032
        const z = j * 0.032
        if ((i + j) % 2 || Math.pow(x / 0.1, 2) + Math.pow(z / 0.078, 2) > 1) continue
        const o = onTop(c, ax, x, z, 0.0012)
        kit.box(g, [0.024, 0.004, 0.024], o.p, '#FFFFFF', { r: 0, rot: orient(kit, o.n), outline: false })
      }
    }
    // 垂在篮沿外的布角
    const psi = 0.55
    const pos = [Math.sin(psi) * 0.141, 0.142, Math.cos(psi) * 0.141 * sz]
    const rot = face(kit, [Math.sin(psi), 0.18, Math.cos(psi) * 1.2], [Math.cos(psi), 0, -Math.sin(psi)])
    kit.extrude(g, [[0, -0.055], [0.032, 0.006], [-0.032, 0.006]], 0.005, pos, red, { bevel: false, rot: rot })
    const fo = [Math.sin(psi) * 0.0055, -0.002, Math.cos(psi) * 0.0055]
    const fp = pos.map(function (v, k) { return v + fo[k] })
    ;[[-0.013, -0.005], [0.013, -0.005], [0, -0.03]].forEach(function (q) {
      const h = 0.0065
      kit.extrude(g, [[q[0] - h, q[1] - h], [q[0] + h, q[1] - h], [q[0] + h, q[1] + h], [q[0] - h, q[1] + h]], 0.002, fp, '#FFFFFF', { bevel: false, outline: false, rot: rot })
    })
  },
}
