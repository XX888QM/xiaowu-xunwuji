// 厨房组物品 3D 模型（黏土风格，只用 kit 积木）。规矩见 index.js 顶部。
const P = Math.PI
const INK = '#3A2A22'
const NO = { outline: false }

function o(extra) { return Object.assign({}, NO, extra) }

// 搭完后整体挪一下：底面贴 y=0、水平居中（斜放的零件用精确包围盒算）
function settle(g, kit) {
  const b = new kit.THREE.Box3().setFromObject(g, true)
  const dx = -(b.min.x + b.max.x) / 2
  const dz = -(b.min.z + b.max.z) / 2
  const dy = -b.min.y
  g.children.forEach(function (c) {
    c.position.x += dx
    c.position.y += dy
    c.position.z += dz
  })
}

// 平面轮廓里的一段圆弧（逆时针，a0→a1 弧度）
function arc(pts, cx, cy, rx, ry, a0, a1, n) {
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n
    pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry])
  }
  return pts
}

// 爱心轮廓（尖朝 -y），s=半宽
function heart(s) {
  const pts = []
  for (let i = 0; i < 28; i++) {
    const t = (i / 28) * P * 2
    const x = 16 * Math.pow(Math.sin(t), 3)
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)
    pts.push([(x / 16) * s, (y / 16) * s])
  }
  return pts.reverse()
}

// 平躺挤出：轮廓画在 xy（y 朝远处），沿 +y 往上长厚度
const FLAT = [-P / 2, 0, 0]

module.exports = {
  // 杯子：奶白马克杯立着，杯口微敞、杯底圆润，胖橙色把手（真的有洞，洞口一圈玫红内衬），杯里浅棕底
  mug: function (g, kit) {
    const cream = '#FFF4E3'
    kit.lathe(g, [[0.001, 0], [0.058, 0], [0.074, 0.005], [0.085, 0.018], [0.091, 0.04], [0.094, 0.08], [0.097, 0.15], [0.1, 0.212], [0.098, 0.222], [0.091, 0.223], [0.087, 0.205], [0.082, 0.19], [0.001, 0.186]], [0, 0, 0], cream, { seg: 32, double: false })
    kit.cyl(g, [0.083, 0.083, 0.003], [0, 0.186, 0], '#E9C99C', o({ seg: 32 }))
    kit.torus(g, 0.0955, 0.0045, [0, 0.219, 0], '#FFFFFF', o({ rot: [P / 2, 0, 0] }))
    // 把手：胖橙圈，中间是真的洞；洞口一圈玫红内衬（贴纸上把手里那块粉）
    kit.torus(g, 0.05, 0.0175, [0.12, 0.112, 0], '#FF8A1E', { scale: [0.86, 1, 1] })
    kit.torus(g, 0.0345, 0.008, [0.12, 0.112, 0], '#EC2E8C', o({ scale: [0.86, 1, 1.5] }))
    kit.sphere(g, 0.012, [-0.05, 0.13, 0.08], '#FFFFFF', o({ scale: [0.7, 4, 0.5], rot: [0, -0.56, 0], seg: 10 }))
    settle(g, kit)
  },

  // 勺子：平躺，银色椭圆勺头（浅凹、圆勺沿、内壁高光），细颈接银箍，奶白色越往尾越宽的胖柄
  spoon: function (g, kit) {
    const silver = '#C5CDD8'
    const ivory = '#FFF1D4'
    // 横躺的压扁旋转体：轮廓 [[半径, 沿 +x 距离]]，从 x 往 +x 长，竖直方向压成 k 倍
    const bar = function (prof, x, y, color, k) {
      kit.lathe(g, prof, [x, y, 0], color, { rot: [0, 0, -P / 2], scale: [k, 1, 1], seg: 24, double: false })
    }
    // 勺头：浅碟旋转体拉成椭圆，勺沿圆润，中间凹下去
    kit.lathe(g, [[0.001, 0], [0.019, 0.0015], [0.032, 0.006], [0.0405, 0.013], [0.044, 0.02], [0.044, 0.025], [0.0413, 0.0275], [0.037, 0.026], [0.0286, 0.0205], [0.016, 0.017], [0.001, 0.0155]], [0.088, 0, 0], silver, { seg: 32, double: false, scale: [1.45, 1, 1] })
    kit.sphere(g, 0.009, [0.116, 0.0235, -0.022], '#FFFFFF', o({ scale: [2, 0.4, 0.8], rot: [0, -0.6, 0], seg: 10 }))
    kit.sphere(g, 0.004, [0.064, 0.019, 0.017], '#FFFFFF', o({ scale: [1.4, 0.5, 1], seg: 8 }))
    // 勺跟：勺头接颈处在外侧鼓一块，俯看勺头成蛋形（顶面低于勺里的凹面，不会露进勺里）
    kit.sphere(g, 0.02, [0.022, 0.016, 0], silver, { scale: [1.1, 0.45, 1], seg: 18 })
    // 勺颈：细、略压扁，往柄那头稍粗
    kit.cyl(g, [0.0105, 0.0075, 0.044], [0.01, 0.02, 0], silver, { rot: [0, 0, -P / 2], center: true, scale: [0.7, 1, 1], seg: 16 })
    kit.cyl(g, [0.0178, 0.0178, 0.013], [-0.0155, 0.0185, 0], '#A9B4C2', { rot: [0, 0, -P / 2], center: true, scale: [0.7, 1, 1], seg: 20 })
    bar([[0.001, 0], [0.015, 0.002], [0.023, 0.008], [0.028, 0.018], [0.0295, 0.03], [0.028, 0.046], [0.024, 0.067], [0.019, 0.096], [0.016, 0.121], [0.0155, 0.133]], -0.148, 0.0185, ivory, 0.62)
    kit.sphere(g, 0.008, [-0.104, 0.0342, -0.009], '#FFFFFF', o({ scale: [3, 0.35, 0.6], seg: 8 }))
    settle(g, kit)
  },

  // 打蛋器：平躺，青绿色胖手柄（肚子鼓、圆尾）、深青箍、银色套管，四圈亮银钢丝围成气球头（头略翘起）
  whisk: function (g, kit) {
    const w = kit.group(g, [0, 0, 0])
    w.rotation.z = 0.125
    const teal = '#22B5AE'
    const tealD = '#178C87'
    const steel = '#CFD6E0'
    const RZ = [0, 0, -P / 2]
    kit.lathe(w, [[0.001, 0], [0.016, 0.002], [0.027, 0.011], [0.033, 0.028], [0.034, 0.052], [0.031, 0.088], [0.026, 0.124], [0.023, 0.15]], [-0.19, 0, 0], teal, { rot: RZ, seg: 24, double: false })
    kit.cyl(w, [0.027, 0.027, 0.022], [-0.034, 0, 0], tealD, { rot: RZ, center: true, seg: 24 })
    kit.cyl(w, [0.02, 0.015, 0.032], [-0.008, 0, 0], steel, { rot: RZ, center: true, seg: 16 })
    kit.sphere(w, 0.009, [-0.135, 0.031, 0.01], '#FFFFFF', o({ scale: [3.6, 0.35, 0.7], seg: 8 }))
    ;[1, 3, 5, 7].forEach(function (k) {
      kit.torus(w, 0.062, 0.006, [0.085, 0, 0], steel, { rot: [(k * P) / 8, 0, 0], scale: [1.45, 1, 1] })
    })
    settle(g, kit)
  },

  // 盘子：平放的白瓷盘，宽沿上一圈粉点，盘心淡蓝、蓝色细圈
  plate: function (g, kit) {
    kit.lathe(g, [[0.001, 0.004], [0.072, 0.004], [0.078, 0], [0.088, 0.002], [0.1, 0.012], [0.135, 0.024], [0.148, 0.03], [0.151, 0.036], [0.146, 0.04], [0.13, 0.037], [0.1, 0.028], [0.09, 0.019], [0.082, 0.014], [0.001, 0.014]], [0, 0, 0], '#FFFFFF', { seg: 40, double: false })
    kit.cyl(g, [0.08, 0.08, 0.002], [0, 0.014, 0], '#E4F4FF', o({ seg: 32 }))
    kit.torus(g, 0.086, 0.0032, [0, 0.0165, 0], '#8FD0F2', o({ rot: [P / 2, 0, 0] }))
    kit.sphere(g, 0.016, [-0.035, 0.016, -0.03], '#FFFFFF', o({ scale: [1.6, 0.15, 0.8], rot: [0, 0.6, 0], seg: 12 }))
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * P * 2
      kit.sphere(g, 0.0085, [Math.cos(a) * 0.124, 0.0352, Math.sin(a) * 0.124], '#FF6F82', o({ scale: [1, 0.35, 1], seg: 12 }))
    }
    settle(g, kit)
  },

  // 碗：天蓝饭碗、白色腰带配蓝点、深蓝碗脚，上面堆一座白米饭
  bowl: function (g, kit) {
    kit.lathe(g, [[0.001, 0.014], [0.052, 0.014], [0.054, 0.002], [0.058, 0], [0.066, 0], [0.069, 0.008], [0.066, 0.028]], [0, 0, 0], '#4757B0', { seg: 32, double: false })
    kit.lathe(g, [[0.001, 0.02], [0.062, 0.02], [0.088, 0.03], [0.112, 0.055], [0.13, 0.085], [0.14, 0.115], [0.143, 0.14], [0.139, 0.148], [0.132, 0.143], [0.126, 0.12], [0.001, 0.11]], [0, 0, 0], '#5DB9F2', { seg: 32, double: false })
    kit.lathe(g, [[0.1235, 0.07], [0.1325, 0.085], [0.1375, 0.1]], [0, 0, 0], '#FFFFFF', o({ seg: 32, double: false }))
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * P * 2 + 0.35
      kit.sphere(g, 0.0075, [Math.sin(a) * 0.1332, 0.0855, Math.cos(a) * 0.1332], '#3E8FD9', o({ scale: [1, 1, 0.4], rot: [0, a, 0], seg: 8 }))
    }
    // 米饭：中间一座矮圆顶，边上一圈小团子，蓬松得像贴纸里的云朵边
    const rice = '#FFFFFF'
    kit.sphere(g, 0.122, [0, 0.14, 0], rice, { scale: [1, 0.48, 1], seg: 24 })
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * P * 2
      kit.sphere(g, 0.036, [Math.sin(a) * 0.1, 0.155, Math.cos(a) * 0.1], rice, { scale: [1, 0.72, 1], seg: 12 })
    }
    ;[[0.03, 0.04, 0.4], [-0.05, 0.0, 1.2], [0.045, -0.04, 2.2], [-0.015, -0.06, 0.1], [-0.03, 0.065, 2.7]].forEach(function (p) {
      kit.sphere(g, 0.009, [p[0], 0.193, p[1]], '#E3DDD2', o({ scale: [1.6, 0.4, 0.6], rot: [0, p[2], 0], seg: 8 }))
    })
    settle(g, kit)
  },

  // 叉子：平躺，银色平板叉头（叉面往颈部收窄）伸出四根分得开的圆头齿，细颈微微抬起接深粉箍，粉红胖柄上一颗白爱心
  fork: function (g, kit) {
    const silver = '#C5CDD8'
    const pink = '#F2506E'
    // 叉头整片轮廓（单位米，画在 xy，y 朝远处）：叉面两侧 + 四根齿（齿宽 0.008、齿缝 0.026，倒角后变成 0.018 / 0.016）
    const side = [[0, 0.007], [0.008, 0.011], [0.018, 0.022], [0.03, 0.036], [0.042, 0.047], [0.055, 0.053], [0.075, 0.055]]
    const pts = [[-0.012, -0.007]]
    side.forEach(function (p) { pts.push([p[0], -p[1]]) })
    ;[-0.051, -0.017, 0.017, 0.051].forEach(function (c, i) {
      arc(pts, 0.141, c, 0.004, 0.004, -P / 2, P / 2, 6)
      if (i < 3) arc(pts, 0.088, c + 0.017, 0.013, 0.013, -P / 2, -1.5 * P, 8)
    })
    side.slice().reverse().forEach(function (p) { pts.push(p) })
    pts.push([-0.012, 0.007])
    // kit 的倒角固定 0.015，对叉齿太粗：轮廓放大 3 倍挤出、整体缩回 1/3，倒角只剩 0.005，板厚 0.012
    kit.extrude(g, pts.map(function (p) { return [p[0] * 3, p[1] * 3] }), 0.006, [0, 0.0065, 0], silver, { rot: FLAT, scale: [1 / 3, 1 / 3, 1 / 3] })
    kit.sphere(g, 0.007, [0.045, 0.0138, -0.024], '#FFFFFF', o({ scale: [2.4, 0.3, 0.8], rot: [0, 0.35, 0], seg: 8 }))
    kit.cyl(g, [0.0115, 0.0105, 0.056], [-0.0125, 0.011, 0], silver, { rot: [0, 0, -P / 2 - 0.19], center: true, scale: [0.6, 1, 1], seg: 16 })
    kit.cyl(g, [0.017, 0.017, 0.013], [-0.037, 0.0155, 0], '#D63A5A', { rot: [0, 0, -P / 2], center: true, scale: [0.7, 1, 1], seg: 20 })
    // 柄：横躺的压扁旋转体，尾端最宽、圆头
    kit.lathe(g, [[0.001, 0], [0.015, 0.002], [0.023, 0.008], [0.0275, 0.018], [0.028, 0.03], [0.026, 0.05], [0.021, 0.08], [0.016, 0.108], [0.015, 0.12]], [-0.155, 0.0155, 0], pink, { rot: [0, 0, -P / 2], scale: [0.55, 1, 1], seg: 24, double: false })
    // 白爱心：两个斜放的扁椭球拼成（尖朝柄尾），贴着柄面的弧度
    ;[-1, 1].forEach(function (s) {
      kit.sphere(g, 0.011, [-0.112, 0.0297 - s * 0.001, 0.008 + s * 0.0062], '#FFFFFF', o({ scale: [1.15, 0.4, 0.62], rot: [0.17, -s * 0.8, 0], seg: 14 }))
    })
    settle(g, kit)
  },

  // 筷子：一双木筷，粗头着桌、尖头搭在粉色小枕头筷托上；粗头方形粉红套 + 黄色细箍，尖头微微并拢
  chopsticks: function (g, kit) {
    const wood = '#DDA460'
    const pink = '#F2577A'
    const rest = '#FFA8BC'
    const rx = 0.07
    // 筷托：粉色小枕头（扁椭球），横在筷子尖头下
    kit.sphere(g, 0.02, [rx, 0.017, 0], rest, { scale: [1.35, 0.85, 3.3], rot: [0, 0.5, 0], seg: 24 })
    kit.sphere(g, 0.006, [rx + 0.014, 0.0295, 0.036], '#FFFFFF', o({ scale: [1.2, 0.5, 2], rot: [0, 0.5, 0], seg: 8 }))
    ;[-1, 1].forEach(function (s) {
      // 每根筷子一个组：粗头在原点，沿本地 +x 长；先抬头（搭上筷托），再偏一点让两根尖头并拢
      const st = kit.group(g, [-0.14, 0.013, s * 0.034], s * 0.05)
      st.rotation.z = 0.133
      kit.box(st, [0.064, 0.026, 0.026], [0.032, 0, 0], pink, { r: 0.009, center: true })
      kit.box(st, [0.011, 0.0275, 0.0275], [0.0665, 0, 0], '#FFCC33', { r: 0.005, center: true })
      kit.cyl(st, [0.0115, 0.0065, 0.215], [0.1795, 0, 0], wood, { rot: [0, 0, -P / 2], center: true, seg: 14 })
      kit.sphere(st, 0.0066, [0.287, 0, 0], wood, { seg: 10 })
      kit.box(st, [0.04, 0.003, 0.007], [0.03, 0.0122, -0.003], '#FFFFFF', o({ r: 0.0014 }))
    })
    settle(g, kit)
  },

  // 汤锅：珊瑚红锅身、粉白腰带、黄色圆顶锅盖、深蓝盖钮和两侧提耳
  pot: function (g, kit) {
    const red = '#FF6377'
    const navy = '#3E4C9A'
    kit.lathe(g, [[0.001, 0], [0.09, 0], [0.103, 0.006], [0.109, 0.022], [0.11, 0.12], [0.113, 0.128], [0.108, 0.133], [0.102, 0.126], [0.001, 0.12]], [0, 0, 0], red, { seg: 32, double: false })
    kit.cyl(g, [0.1115, 0.1115, 0.016], [0, 0.1, 0], '#FFE0E5', o({ seg: 32 }))
    kit.sphere(g, 0.011, [-0.06, 0.06, 0.09], '#FFFFFF', o({ scale: [0.6, 3.2, 0.4], rot: [0, -0.6, 0], seg: 10 }))
    kit.lathe(g, [[0.117, 0.128], [0.12, 0.134], [0.114, 0.143], [0.095, 0.162], [0.06, 0.179], [0.025, 0.185], [0.001, 0.186]], [0, 0, 0], '#FFC23D', { seg: 32, double: false })
    kit.torus(g, 0.117, 0.006, [0, 0.133, 0], '#F29A18', o({ rot: [P / 2, 0, 0] }))
    kit.sphere(g, 0.01, [-0.04, 0.172, 0.05], '#FFF3C4', o({ scale: [2.2, 0.5, 1], rot: [0, 0.7, 0], seg: 8 }))
    kit.cyl(g, [0.016, 0.011, 0.016], [0, 0.182, 0], navy, { seg: 16 })
    kit.sphere(g, 0.022, [0, 0.205, 0], navy, { scale: [1, 0.75, 1], seg: 20 })
    kit.sphere(g, 0.006, [-0.008, 0.214, 0.01], '#9AA8F0', o({ seg: 8 }))
    ;[-1, 1].forEach(function (s) {
      kit.torus(g, 0.026, 0.0085, [s * 0.117, 0.1, 0], navy, { rot: [P / 2, 0, 0], scale: [1, 1.5, 1] })
      kit.sphere(g, 0.007, [s * 0.112, 0.1, 0.03], '#C9D0F5', o({ seg: 8 }))
      kit.sphere(g, 0.007, [s * 0.112, 0.1, -0.03], '#C9D0F5', o({ seg: 8 }))
    })
    settle(g, kit)
  },

  // 平底锅：平放，珊瑚红锅身、深灰锅沿、浅灰锅底，橙木把手末端深色箍
  pan: function (g, kit) {
    kit.lathe(g, [[0.001, 0], [0.072, 0], [0.083, 0.006], [0.091, 0.028], [0.098, 0.05], [0.1, 0.054]], [0, 0, 0], '#F25C74', { seg: 32, double: false })
    kit.lathe(g, [[0.094, 0.056], [0.086, 0.03], [0.078, 0.013], [0.068, 0.011], [0.001, 0.011]], [0, 0, 0], '#B9C3CF', { seg: 32, double: false })
    kit.torus(g, 0.097, 0.0075, [0, 0.055, 0], '#4B4F5C', { rot: [P / 2, 0, 0] })
    kit.sphere(g, 0.03, [-0.02, 0.012, 0.015], '#D3DAE3', o({ scale: [1.4, 0.06, 0.9], rot: [0, 0.6, 0], seg: 16 }))
    kit.sphere(g, 0.008, [-0.04, 0.0125, 0.03], '#FFFFFF', o({ scale: [2, 0.3, 1], rot: [0, 0.6, 0], seg: 8 }))
    kit.box(g, [0.03, 0.02, 0.03], [0.1, 0.03, 0], '#4B4F5C', { r: 0.008 })
    kit.box(g, [0.11, 0.024, 0.032], [0.162, 0.035, 0], '#E08A2E', { r: 0.011, rot: [0, 0, 0.14] })
    kit.box(g, [0.022, 0.028, 0.036], [0.205, 0.04, 0], '#6B4426', { r: 0.01, rot: [0, 0, 0.14] })
    kit.cyl(g, [0.006, 0.006, 0.004], [0.2, 0.068, 0], '#3A2A22', o({ seg: 12 }))
    kit.sphere(g, 0.006, [0.15, 0.049, -0.008], '#FFD08A', o({ scale: [3, 0.4, 0.6], rot: [0, 0, 0.14], seg: 8 }))
    settle(g, kit)
  },

  // 水壶：宽底青绿烧水壶，薄荷色盖、深蓝提梁跨过壶顶，左边斜嘴，底部一道白线
  kettle: function (g, kit) {
    const teal = '#2DBBA0'
    const navy = '#4058A8'
    kit.lathe(g, [[0.001, 0], [0.108, 0], [0.12, 0.008], [0.124, 0.025], [0.12, 0.07], [0.105, 0.12], [0.08, 0.152], [0.06, 0.161], [0.056, 0.164]], [0, 0, 0], teal, { seg: 32, double: false })
    kit.lathe(g, [[0.1255, 0.022], [0.1255, 0.032]], [0, 0, 0], '#E8FFF7', o({ seg: 32, double: false }))
    kit.lathe(g, [[0.06, 0.156], [0.063, 0.164], [0.052, 0.176], [0.028, 0.184], [0.001, 0.186]], [0, 0, 0], '#A6EDD3', { seg: 32, double: false })
    kit.cyl(g, [0.009, 0.007, 0.012], [0, 0.183, 0], navy, { seg: 12 })
    kit.sphere(g, 0.017, [0, 0.198, 0], navy, { scale: [1, 0.8, 1], seg: 16 })
    kit.torus(g, 0.088, 0.013, [0, 0.13, 0], navy, { scale: [1, 1.08, 1] })
    ;[-1, 1].forEach(function (s) {
      kit.sphere(g, 0.016, [s * 0.09, 0.128, 0], navy, { scale: [1, 0.8, 1], seg: 12 })
    })
    kit.cyl(g, [0.026, 0.016, 0.1], [-0.124, 0.094, 0], teal, { rot: [0, 0, 0.8], center: true, seg: 20 })
    kit.cyl(g, [0.017, 0.02, 0.014], [-0.162, 0.131, 0], '#1F9883', { rot: [0, 0, 0.8], center: true, seg: 16 })
    kit.sphere(g, 0.012, [-0.06, 0.07, 0.095], '#FFFFFF', o({ scale: [0.6, 3.5, 0.4], rot: [0, -0.55, 0.15], seg: 10 }))
    kit.sphere(g, 0.007, [-0.025, 0.178, 0.03], '#E6FFF6', o({ scale: [2, 0.6, 1], rot: [0, 0.6, 0], seg: 8 }))
    settle(g, kit)
  },

  // 面包：平放一片厚吐司，焦黄面包边、奶黄面心，右上角一块黄油
  bread: function (g, kit) {
    const pts = []
    arc(pts, -0.08, -0.09, 0.02, 0.02, P, P * 1.5, 5)
    arc(pts, 0.08, -0.09, 0.02, 0.02, -P / 2, 0, 5)
    pts.push([0.1, 0.0])
    arc(pts, 0, 0.045, 0.12, 0.08, -0.42, P + 0.42, 30)
    pts.push([-0.1, 0.0])
    const inner = pts.map(function (p) { return [p[0] * 0.76, p[1] * 0.76 + 0.004] })
    const d = 0.026
    kit.extrude(g, pts, d, [0, 0.015, 0], '#D98E45', { rot: FLAT })
    kit.extrude(g, inner, 0.001, [0, d + 0.022, 0], '#FCE3A6', { rot: FLAT })
    const top = d + 0.038
    ;[[-0.04, 0.03], [0.03, 0.05], [-0.06, -0.04], [0.01, -0.02]].forEach(function (p) {
      kit.sphere(g, 0.005, [p[0], top, p[1]], '#E9C27E', o({ scale: [1, 0.3, 1], seg: 8 }))
    })
    kit.sphere(g, 0.03, [0.045, top - 0.002, -0.035], '#FFF0A8', o({ scale: [1.3, 0.1, 1], seg: 16 }))
    kit.box(g, [0.06, 0.02, 0.048], [0.045, top - 0.003, -0.04], '#FFD84D', { r: 0.01, rot: 0.35 })
    kit.box(g, [0.03, 0.004, 0.022], [0.038, top + 0.016, -0.045], '#FFF4C2', o({ r: 0.002, rot: 0.35 }))
    settle(g, kit)
  },

  // 鸡蛋：米色鸡蛋坐在粉红高脚蛋杯里，蛋杯上白点、白杯沿
  egg: function (g, kit) {
    const pink = '#FF6B81'
    kit.lathe(g, [[0.001, 0], [0.055, 0], [0.06, 0.006], [0.056, 0.013], [0.028, 0.02], [0.02, 0.032], [0.022, 0.045], [0.042, 0.054], [0.06, 0.07], [0.068, 0.09], [0.07, 0.104], [0.066, 0.108], [0.061, 0.1], [0.001, 0.085]], [0, 0, 0], pink, { seg: 32, double: false })
    kit.torus(g, 0.068, 0.0042, [0, 0.106, 0], '#FFFFFF', o({ rot: [P / 2, 0, 0] }))
    kit.torus(g, 0.058, 0.0035, [0, 0.008, 0], '#FFC2CC', o({ rot: [P / 2, 0, 0] }))
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * P * 2 + 0.2
      const y = i % 2 ? 0.075 : 0.092
      const r = i % 2 ? 0.0625 : 0.0685
      kit.sphere(g, 0.0075, [Math.sin(a) * r, y, Math.cos(a) * r], '#FFFFFF', o({ scale: [1, 1, 0.45], rot: [0, a, 0], seg: 10 }))
    }
    const prof = []
    for (let i = 0; i <= 16; i++) {
      const t = (i / 16) * P
      prof.push([Math.max(0.001, 0.061 * Math.sin(t) * (1 + 0.14 * Math.cos(t))), 0.08 - 0.08 * Math.cos(t)])
    }
    kit.lathe(g, prof, [0, 0.058, 0], '#FBE8D0', { seg: 32, double: false })
    ;[[0.03, 0.17, 0.045], [0.045, 0.145, 0.03], [-0.01, 0.195, 0.045]].forEach(function (p) {
      kit.sphere(g, 0.004, p, '#C9A27A', o({ seg: 8 }))
    })
    kit.sphere(g, 0.01, [-0.03, 0.18, 0.04], '#FFFFFF', o({ scale: [0.7, 2.4, 0.4], rot: [0, -0.6, 0.3], seg: 10 }))
    settle(g, kit)
  },

  // 牛奶盒：立着的屋顶形纸盒，白盒身、蓝屋顶和封口条、下半截淡蓝牛奶（四面波浪边）、正面蓝水滴
  milk: function (g, kit) {
    const blue = '#3D8FE0'
    const wave = '#8FD3FF'
    kit.box(g, [0.12, 0.19, 0.12], [0, 0, 0], '#FFFFFF', { r: 0.01 })
    kit.box(g, [0.124, 0.062, 0.124], [0, 0, 0], wave, { r: 0.012 })
    // 牛奶波浪：四面各贴一片波浪边的薄片（接在淡蓝盒底上面）
    const crest = [[-0.05, 0], [0.05, 0]]
    for (let i = 0; i <= 24; i++) {
      const x = 0.05 - (0.1 * i) / 24
      crest.push([x, 0.012 + 0.008 * (1 - Math.cos(((x + 0.05) / 0.1) * P * 4))])
    }
    for (let k = 0; k < 4; k++) {
      kit.extrude(kit.group(g, [0, 0, 0], (k * P) / 2), crest, 0.004, [0, 0.046, 0.06], wave, o({ bevel: false }))
    }
    kit.box(g, [0.004, 0.092, 0.1], [0.061, 0.09, 0], '#DCEBF8', o({ r: 0.002 }))
    kit.extrude(g, [[-0.061, 0], [0.061, 0], [0, 0.052]], 0.12, [-0.06, 0.188, 0], blue, { rot: [0, P / 2, 0], bevel: false })
    kit.box(g, [0.124, 0.032, 0.016], [0, 0.228, 0], blue, { r: 0.006 })
    kit.box(g, [0.06, 0.008, 0.017], [0, 0.248, 0], '#9CCBF5', o({ r: 0.003 }))
    kit.sphere(g, 0.017, [0, 0.128, 0.06], blue, o({ scale: [1, 1, 0.35], seg: 16 }))
    kit.cyl(g, [0.0145, 0.001, 0.024], [0, 0.133, 0.06], blue, o({ scale: [1, 1, 0.35], seg: 16 }))
    kit.sphere(g, 0.004, [-0.006, 0.125, 0.067], '#FFFFFF', o({ seg: 8 }))
    kit.sphere(g, 0.006, [-0.03, 0.03, 0.063], '#FFFFFF', o({ scale: [1, 1, 0.4], seg: 8 }))
    kit.sphere(g, 0.004, [0.035, 0.02, 0.063], '#FFFFFF', o({ scale: [1, 1, 0.4], seg: 8 }))
    settle(g, kit)
  },

  // 砧板：平放的木砧板，远端带把手和挂孔，上面黄瓜片两片、胡萝卜片一片
  cutboard: function (g, kit) {
    const hx = -0.035
    const pts = []
    arc(pts, -0.065, -0.095, 0.02, 0.02, P, P * 1.5, 5)
    arc(pts, 0.065, -0.095, 0.02, 0.02, -P / 2, 0, 5)
    arc(pts, 0.065, 0.075, 0.02, 0.02, 0, P / 2, 5)
    pts.push([hx + 0.024, 0.095])
    arc(pts, hx, 0.125, 0.024, 0.03, 0, P, 12)
    pts.push([hx - 0.024, 0.095])
    arc(pts, -0.065, 0.075, 0.02, 0.02, P / 2, P, 5)
    kit.extrude(g, pts, 0.008, [0, 0.015, 0], '#DDA25E', { rot: FLAT })
    const top = 0.038
    kit.cyl(g, [0.011, 0.011, 0.002], [hx, top, -0.13], '#7A4A28', o({ seg: 16 }))
    kit.box(g, [0.006, 0.002, 0.15], [-0.075, top, 0.005], '#F2C98E', o({ r: 0.001 }))
    kit.box(g, [0.05, 0.002, 0.005], [-0.035, top, 0.06], '#C8873F', o({ r: 0.001, rot: 0.2 }))
    kit.box(g, [0.04, 0.002, 0.005], [-0.03, top, -0.04], '#C8873F', o({ r: 0.001, rot: -0.25 }))
    const slice = function (x, z, rind, flesh, seeds) {
      kit.cyl(g, [0.031, 0.031, 0.012], [x, top, z], rind, { seg: 24 })
      kit.cyl(g, [0.024, 0.024, 0.0125], [x, top, z], flesh, o({ seg: 24 }))
      if (seeds) {
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * P * 2
          kit.sphere(g, 0.003, [x + Math.cos(a) * 0.01, top + 0.0125, z + Math.sin(a) * 0.01], '#EEF9D2', o({ seg: 6, scale: [1, 0.4, 1] }))
        }
      } else {
        kit.cyl(g, [0.01, 0.01, 0.013], [x, top, z], '#FFC46B', o({ seg: 16 }))
      }
    }
    slice(0.045, -0.055, '#4DAF45', '#BDEB8C', true)
    slice(0.05, 0.012, '#FF8A1A', '#FFAA45', false)
    slice(0.025, 0.07, '#4DAF45', '#BDEB8C', true)
    settle(g, kit)
  },
}
