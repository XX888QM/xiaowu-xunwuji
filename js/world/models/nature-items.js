// 自然/食物组：金鱼、西瓜、仙人掌、皇冠、胡萝卜、贝壳、菠萝、蘑菇、草莓、盆栽、扫帚、水桶
// 写法同 index.js 的样品：单位米、最长边约 0.3、底面贴 y=0、正面朝 +z。
const P = Math.PI

// 旋转体轮廓在高度 y 处的半径（轮廓要随 y 单调，线性插值）
function rAt(prof, y) {
  for (let i = 1; i < prof.length; i++) {
    const a = prof[i - 1]
    const b = prof[i]
    if (a[1] !== b[1] && (y - a[1]) * (y - b[1]) <= 0) return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1])
  }
  return 0
}

// 贴在旋转体表面的小零件：高度 y、方位角 a（0 = 正前 +z）、沿法线外移 out。
// 返回位置和朝向（零件自身 +z 对着表面法线；配合 yxz() 用）
function surf(prof, y, a, out) {
  const d = 0.004
  const s = Math.atan2(rAt(prof, y - d) - rAt(prof, y + d), 2 * d)
  const r = rAt(prof, y) + out * Math.cos(s)
  return { pos: [r * Math.sin(a), y + out * Math.sin(s), r * Math.cos(a)], rot: [-s, a, 0] }
}
// 先转 z、再按表面坡度翘、最后绕 y 转到方位（Euler YXZ）
function yxz(m) {
  m.rotation.order = 'YXZ'
  return m
}

// 整体歪着放的东西：在子组里搭好、按 rot 转，再挪到底面贴地、水平居中
function tilted(g, kit, rot, build) {
  const inner = new kit.THREE.Group()
  inner.rotation.set(rot[0], rot[1], rot[2])
  g.add(inner)
  build(inner)
  inner.updateMatrixWorld(true)
  const b = new kit.THREE.Box3().setFromObject(inner, true)
  inner.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2)
}

// 鱼缸的水和玻璃：半透明、不写深度（几层透明不会互相挡掉）。
// 水只画“背面”（缸后壁和缸底的内侧）当蓝色背景，金鱼前面只隔一层很淡的玻璃，颜色才鲜亮。
let clear = null
function clearMat(kit, color, opacity, side) {
  return new kit.THREE.MeshStandardMaterial({
    color: color, roughness: 0.2, metalness: 0, transparent: true, opacity: opacity, depthWrite: false, side: side,
  })
}

module.exports = {
  // 金鱼：圆鱼缸（半透明水 + 玻璃口 + 白边沿），里面一条侧身的橙色金鱼，大扇尾，缸底彩色小石子
  goldfish: function (g, kit) {
    // 鱼在缸里会被缸身的影子罩住、又隔着一层水，给一点自发光保持贴纸那种亮橙色
    const fish = kit.mat('#FF8C2E', { emissive: '#FF7A1A', emissiveIntensity: 0.6 })
    const fin = kit.mat('#FFB54D', { emissive: '#FFA040', emissiveIntensity: 0.6 })
    const rim = '#E2F6FF'
    const white = '#FFFFFF'
    const ink = kit.pal.ink
    const T = kit.THREE
    if (!clear) {
      clear = {
        back: clearMat(kit, '#5EC4F5', 0.62, T.BackSide),
        top: clearMat(kit, '#9FE2FF', 0.14, T.FrontSide),
        front: clearMat(kit, '#E8F8FF', 0.12, T.FrontSide),
        collar: clearMat(kit, '#BFE8FA', 0.42, T.DoubleSide),
      }
    }
    const water = [[0.001, 0], [0.078, 0], [0.1, 0.008], [0.127, 0.042], [0.142, 0.095], [0.14, 0.145], [0.127, 0.19], [0.001, 0.19]]
    kit.lathe(g, water, [0, 0, 0], clear.back, { seg: 32, outline: false })
    kit.lathe(g, water.slice(0, 7), [0, 0, 0], clear.front, { seg: 32, outline: false })
    kit.cyl(g, [0.126, 0.126, 0.003], [0, 0.186, 0], clear.top, { seg: 32, outline: false })
    kit.lathe(g, [[0.127, 0.19], [0.112, 0.222], [0.098, 0.244], [0.093, 0.252]], [0, 0, 0], clear.collar, { seg: 32, outline: false })
    kit.torus(g, 0.095, 0.0095, [0, 0.252, 0], rim, { rot: [P / 2, 0, 0] })
    kit.torus(g, 0.126, 0.0035, [0, 0.188, 0], '#C8F0FF', { rot: [P / 2, 0, 0], outline: false })
    // 玻璃高光
    const hl = surf(water, 0.13, -0.8, 0.001)
    yxz(kit.sphere(g, 0.04, hl.pos, white, { scale: [0.3, 1, 0.15], rot: hl.rot, seg: 12, outline: false }))
    const hl2 = surf(water, 0.072, -0.95, 0.001)
    yxz(kit.sphere(g, 0.012, hl2.pos, white, { scale: [0.6, 1, 0.3], rot: hl2.rot, seg: 8, outline: false }))
    // 缸底小石子
    ;[[0.05, 0.03, '#FFB54D'], [-0.035, 0.055, white], [0.065, -0.035, '#FF9EB5'], [-0.06, -0.03, '#FFB54D']].forEach(function (p) {
      kit.sphere(g, 0.017, [p[0], 0.012, p[1]], p[2], { scale: [1.2, 0.6, 1], seg: 8, outline: false })
    })
    // 金鱼（头朝 -x，侧身对镜头）
    const fz = 0.01
    kit.sphere(g, 0.05, [-0.012, 0.11, fz], fish, { scale: [1.35, 1, 0.78], seg: 20 })
    kit.sphere(g, 0.042, [0.08, 0.128, fz], fin, { scale: [1.25, 0.55, 0.22], rot: [0, 0, 0.65], seg: 14 })
    kit.sphere(g, 0.042, [0.08, 0.09, fz], fin, { scale: [1.25, 0.55, 0.22], rot: [0, 0, -0.65], seg: 14 })
    kit.sphere(g, 0.032, [-0.004, 0.155, fz], fin, { scale: [1.3, 0.55, 0.2], rot: [0, 0, -0.35], seg: 14 })
    kit.sphere(g, 0.02, [0.02, 0.068, fz], fin, { scale: [1.2, 0.6, 0.2], rot: [0, 0, 0.5], seg: 12 })
    kit.sphere(g, 0.02, [-0.015, 0.095, fz + 0.04], fin, { scale: [1.3, 0.6, 0.3], rot: [0, 0.3, -0.6], seg: 12, outline: false })
    kit.sphere(g, 0.007, [-0.084, 0.104, fz], '#E8553A', { seg: 8, outline: false })
    ;[-1, 1].forEach(function (s) {
      kit.sphere(g, 0.016, [-0.056, 0.118, fz + s * 0.03], white, { scale: [1, 1, 0.6], seg: 10, outline: false })
      kit.sphere(g, 0.0095, [-0.06, 0.118, fz + s * 0.037], ink, { scale: [1, 1, 0.5], seg: 8, outline: false })
      kit.sphere(g, 0.0035, [-0.063, 0.122, fz + s * 0.042], white, { seg: 6, outline: false })
    })
    // 气泡
    kit.sphere(g, 0.008, [-0.1, 0.145, 0.03], rim, { seg: 6, outline: false })
    kit.sphere(g, 0.006, [-0.095, 0.172, 0.03], rim, { seg: 6, outline: false })
  },

  // 西瓜：一牙立着放（绿皮在下、尖朝上，稍往后仰让红瓤朝镜头），厚墩墩的圆角三角：正面红瓤 + 白瓤边 + 绿皮，黑籽 + 小脸
  watermelon: function (g, kit) {
    const R = 0.25
    const th = 0.56
    const d = 0.05
    // 扇形（r0=0）或扇环，尖在 (0,R)，弧在下面；逆时针。half = 半张角
    function ring(r0, r1, half) {
      const n = 20
      const pts = []
      for (let i = 0; i <= n; i++) {
        const f = -half + (2 * half * i) / n
        pts.push([r1 * Math.sin(f), R - r1 * Math.cos(f)])
      }
      if (r0 <= 0) pts.unshift([0, R])
      else for (let i = n; i >= 0; i--) {
        const f = -half + (2 * half * i) / n
        pts.push([r0 * Math.sin(f), R - r0 * Math.cos(f)])
      }
      return pts
    }
    tilted(g, kit, [-0.2, 0, 0], function (m) {
      // 三层都带圆角：红瓤最厚最宽，白瓤、绿皮依次薄一点、窄一点（切面上两层不会叠在同一个平面）
      kit.extrude(m, ring(R - 0.03, R, th - 0.016), d, [0, 0, -d / 2], '#3DB34B')
      kit.extrude(m, ring(R - 0.04, R - 0.026, th - 0.008), d + 0.004, [0, 0, -(d + 0.004) / 2], '#EAF8D4')
      // 正面朝镜头的平面受光少，红瓤给一点自发光，保持贴纸那种鲜红
      kit.extrude(m, ring(0, R - 0.05, th), d + 0.008, [0, 0, -(d + 0.008) / 2], '#FF566E', { emissive: '#FF2D4F', emissiveIntensity: 0.28 })
      const zf = d / 2 + 0.004 + 0.015
      ;[[-0.082, 0.062, 0.4], [-0.03, 0.04, 0.12], [0.03, 0.04, -0.12], [0.082, 0.062, -0.4], [-0.04, 0.152, 0.25], [0.04, 0.152, -0.25], [0, 0.2, 0]].forEach(function (s) {
        kit.sphere(m, 0.0095, [s[0], s[1], zf], '#3A2A22', { scale: [0.62, 1, 0.45], rot: [0, 0, s[2]], seg: 10, outline: false })
      })
      ;[-1, 1].forEach(function (s) {
        kit.sphere(m, 0.015, [s * 0.038, 0.108, zf], kit.pal.ink, { scale: [1, 1.12, 0.5], seg: 12, outline: false })
        kit.sphere(m, 0.0048, [s * 0.038 - 0.005, 0.114, zf + 0.007], '#FFFFFF', { seg: 8, outline: false })
        kit.sphere(m, 0.012, [s * 0.064, 0.09, zf], '#FF9DB4', { scale: [1.2, 0.7, 0.3], seg: 8, outline: false })
      })
      kit.sphere(m, 0.011, [0, 0.085, zf], '#7A1F2B', { scale: [1.15, 0.75, 0.4], seg: 10, outline: false })
    })
  },

  // 仙人掌：橙陶盆（浅色盆沿 + 土），圆滚滚分瓣的绿球，白点刺，顶上一朵粉花
  cactus: function (g, kit) {
    const green = '#62C04E'
    kit.lathe(g, [[0.001, 0], [0.066, 0], [0.073, 0.007], [0.09, 0.097]], [0, 0, 0], '#E8783C', { seg: 32, double: false })
    kit.lathe(g, [[0.087, 0.093], [0.1, 0.093], [0.106, 0.1], [0.106, 0.126], [0.1, 0.133], [0.088, 0.133], [0.086, 0.12], [0.001, 0.12]], [0, 0, 0], '#F59A5E', { seg: 32, double: false })
    kit.cyl(g, [0.086, 0.086, 0.008], [0, 0.12, 0], '#7A4E32', { seg: 32, outline: false })
    ;[[0.07, 0.03], [-0.05, 0.062], [0.02, -0.075]].forEach(function (p) {
      kit.sphere(g, 0.006, [p[0], 0.128, p[1]], '#A8774E', { seg: 6, outline: false })
    })
    // 8 瓣绿球，中间深绿芯从瓣缝里透出来当棱沟
    const cy = 0.2
    kit.sphere(g, 0.084, [0, cy, 0], '#3E9A3E', { scale: [1, 0.88, 1], seg: 20 })
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) * P) / 4
      kit.sphere(g, 0.075, [Math.sin(a) * 0.055, cy, Math.cos(a) * 0.055], green, { scale: [0.507, 1.06, 0.507], seg: 12 })
      ;[-0.042, 0, 0.042].forEach(function (dy) {
        const r = 0.055 + 0.038 * Math.sqrt(1 - (dy / 0.0795) * (dy / 0.0795)) + 0.001
        kit.box(g, [0.008, 0.008, 0.006], [Math.sin(a) * r, cy + dy, Math.cos(a) * r], '#FFF6C8', { r: 0, rot: [0, a, P / 4], center: true, outline: false })
      })
    }
    // 粉花
    const fy = 0.272
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * P) / 5
      kit.sphere(g, 0.026, [Math.sin(a) * 0.024, fy, Math.cos(a) * 0.024], '#FF8FBF', { scale: [0.75, 0.42, 1.1], rot: [0, a, 0], seg: 12 })
    }
    kit.sphere(g, 0.014, [0, fy + 0.008, 0], '#FFD23F', { seg: 12, outline: false })
  },

  // 皇冠：厚实的金色圆环冠身 + 上下浅金边条（下边胖一圈），五个胖尖角底边连成一圈、顶着小金球，
  // 正前一颗深金色的心（带高光），环上一圈浅金小钉
  crown: function (g, kit) {
    const gold = '#FFC233'
    const light = '#FFE27A'
    kit.lathe(g, [[0.1, 0.004], [0.124, 0.004], [0.128, 0.01], [0.128, 0.07], [0.124, 0.076], [0.1, 0.076], [0.1, 0.004]], [0, 0, 0], gold, { seg: 32, double: false })
    kit.torus(g, 0.126, 0.0125, [0, 0.0125, 0], light, { rot: [P / 2, 0, 0] })
    kit.torus(g, 0.126, 0.0075, [0, 0.074, 0], light, { rot: [P / 2, 0, 0] })
    const lean = 0.1
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * P) / 5
      const h = i === 0 ? 0.14 : 0.118
      const c = [Math.sin(a) * 0.114, 0.058 + h / 2, Math.cos(a) * 0.114]
      yxz(kit.cyl(g, [0.064, 0.01, h], c, gold, { scale: [1, 1, 0.34], rot: [lean, a, 0], center: true, seg: 24 }))
      const t = h / 2 + 0.008
      kit.sphere(g, 0.023, [c[0] + t * Math.sin(lean) * Math.sin(a), c[1] + t * Math.cos(lean), c[2] + t * Math.sin(lean) * Math.cos(a)], light, { seg: 14 })
    }
    // 正面的心
    const heart = []
    for (let i = 0; i < 24; i++) {
      const t = (-i / 24) * 2 * P
      const sx = Math.sin(t)
      heart.push([16 * sx * sx * sx * 0.0025, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.0025])
    }
    kit.extrude(g, heart, 0.01, [0, 0.044, 0.123], '#FF6B2B', { bevel: false })
    kit.sphere(g, 0.007, [-0.016, 0.058, 0.134], '#FFD9A0', { scale: [1, 1.3, 0.4], rot: [0, 0, 0.5], seg: 8, outline: false })
    // 环上一圈小金钉（让开正面的心）
    for (let k = 1; k < 8; k++) {
      const a = (k * 2 * P) / 8
      kit.sphere(g, 0.0095, [Math.sin(a) * 0.128, 0.043, Math.cos(a) * 0.128], light, { scale: [1, 1, 0.6], rot: [0, a, 0], seg: 8, outline: false })
    }
  },

  // 胡萝卜：平躺，尖朝右、缨子朝左；橙色锥身带几道浅纹，顶上深绿托，三簇绿叶贴着桌面散开
  carrot: function (g, kit) {
    const X = 0.165
    const R = 0.064
    const prof = [[0.001, 0], [0.01, 0.006], [0.023, 0.035], [0.039, 0.09], [0.054, 0.15], [0.062, 0.185], [0.064, 0.2], [0.057, 0.214], [0.039, 0.222], [0.001, 0.226]]
    // 竖着车出来再放倒：局部 (r, h) → 世界 (X - h, R + r·sinφ, r·cosφ)
    kit.lathe(g, prof, [X, R, 0], '#FF8A1F', { rot: [0, 0, P / 2], seg: 32, double: false })
    ;[[0.05, 0.2], [0.085, 1.35], [0.115, 0.55], [0.15, 1.5], [0.18, 0.3]].forEach(function (m) {
      const r = rAt(prof, m[0])
      kit.sphere(g, 0.018, [X - m[0], R + r * Math.sin(m[1]), r * Math.cos(m[1])], '#E2650F', { scale: [0.14, 1, 0.2], rot: [-m[1], 0, 0], seg: 10, outline: false })
    })
    kit.sphere(g, 0.02, [X - 0.125, R + rAt(prof, 0.125) - 0.003, 0.008], '#FFB25E', { scale: [2, 0.25, 0.6], seg: 10, outline: false })
    kit.sphere(g, 0.03, [X - 0.226, R, 0], '#2E9E46', { scale: [0.6, 1, 1], seg: 16 })
    // 缨子
    const sx = X - 0.232
    ;[-0.5, 0, 0.5].forEach(function (b, i) {
      const L = 0.06
      const dx = -Math.cos(b)
      const dz = Math.sin(b)
      kit.cyl(g, [0.008, 0.006, L], [sx + (dx * L) / 2, 0.042, (dz * L) / 2], '#3FB24D', { rot: [0, b, P / 2], center: true, seg: 10 })
      const ex = sx + dx * L
      const ez = dz * L
      ;[[0, 0.03, 0], [0.6, 0.018, -0.012], [-0.6, 0.018, 0.012]].forEach(function (o, j) {
        const bb = b + o[0]
        kit.sphere(g, 0.028, [ex - Math.cos(bb) * o[1], 0.034, ez + Math.sin(bb) * o[1]], (i + j) % 2 ? '#4CC25A' : '#2E9E46', { scale: [1.4, 0.32, 0.75], rot: [0, bb, 0], seg: 14 })
      })
    })
  },

  // 贝壳：侧躺的海螺。胖螺身在右，三圈螺塔往左上收尖（螺纹缝用深一点的桃色），尾端收成短尖；
  // 朝镜头的一面是粉色大开口，外面一圈奶白翻边
  shell: function (g, kit) {
    tilted(g, kit, [-0.5, 0, 1.2], function (s) {
      // h 从尾尖(0)到塔尖(0.284)
      const prof = [[0.001, 0], [0.022, 0.003], [0.045, 0.015], [0.07, 0.04], [0.09, 0.075], [0.1, 0.108], [0.103, 0.132], [0.099, 0.153], [0.088, 0.17], [0.072, 0.18],
        [0.068, 0.185], [0.07, 0.196], [0.062, 0.21], [0.05, 0.219], [0.044, 0.221],
        [0.043, 0.226], [0.044, 0.235], [0.036, 0.247], [0.027, 0.252],
        [0.026, 0.257], [0.024, 0.265], [0.014, 0.277], [0.001, 0.284]]
      kit.lathe(s, prof, [0, 0, 0], '#FFDCC8', { seg: 32, double: false })
      // 省面数的圆环（kit.torus 固定 560 面）
      const band = function (R, t, h, color) {
        const pts = []
        for (let i = 0; i <= 6; i++) {
          const a = -P / 2 + (i / 6) * 2 * P
          pts.push([R + Math.cos(a) * t, h + Math.sin(a) * t])
        }
        kit.lathe(s, pts, [0, 0, 0], color, { seg: 24, double: false, outline: false })
      }
      ;[[0.1825, 0.069], [0.2235, 0.0435], [0.2545, 0.0265]].forEach(function (b) { band(b[1], 0.005, b[0], '#F4A596') })
      // 螺身上两道浅纹
      ;[0.085, 0.132].forEach(function (h) { band(rAt(prof, h) - 0.002, 0.004, h, '#F7C2AE') })
      // 开口：一圈鼓起的奶白翻边，里面凹一点的粉色口、深粉的里面；顺着螺身的坡度往尾尖收
      const ap = new kit.THREE.Group()
      ap.position.set(0.006, 0.088, 0.096)
      ap.rotation.x = 0.2
      s.add(ap)
      kit.torus(ap, 0.05, 0.013, [0, 0, 0], '#FFF3E6', { scale: [0.7, 1.3, 1.6] })
      kit.sphere(ap, 0.05, [0, 0, -0.01], '#FF9EA8', { scale: [0.72, 1.32, 0.4], seg: 20, outline: false })
      kit.sphere(ap, 0.034, [0, -0.004, 0], '#E76E80', { scale: [0.55, 1.35, 0.36], seg: 14, outline: false })
    })
  },

  // 菠萝：蛋形果身，黄色菱形鳞片之间露出橙色缝（就是贴纸上的格纹），顶上两圈尖叶，小脸 + 腮红
  pineapple: function (g, kit) {
    const prof = [[0.001, 0], [0.042, 0.003], [0.068, 0.02], [0.086, 0.052], [0.095, 0.098], [0.091, 0.145], [0.077, 0.18], [0.052, 0.203], [0.022, 0.214], [0.001, 0.216]]
    kit.lathe(g, prof, [0, 0, 0], '#EE9A1A', { seg: 32, double: false })
    // 鳞片：一排排错开的小方锥（菱形朝上下左右），缝里露出橙色底
    let row = 0
    for (let y = 0.03; y <= 0.19; y += 0.0228, row++) {
      const r = rAt(prof, y)
      const n = 12
      const w = Math.min((P * r) / n, 0.0235) * 0.94
      for (let i = 0; i < n; i++) {
        const sp = surf(prof, y, ((i + (row % 2) * 0.5) * 2 * P) / n, 0.002)
        yxz(kit.cyl(g, [1, 0.42, 0.008], sp.pos, '#FFD03A', { scale: [w, 1, 0.0225], rot: [P / 2 + sp.rot[0], sp.rot[1], 0], center: true, seg: 4, outline: false }))
      }
    }
    kit.sphere(g, 0.03, [0, 0.207, 0], '#46B842', { scale: [1, 0.5, 1], seg: 12 })
    const lf = [[0.001, 0], [0.016, 0.02], [0.019, 0.05], [0.012, 0.09], [0.001, 0.12]]
    // 叶子侧着受光少，给一点自发光，保持贴纸那种嫩绿
    function leaf(yaw, tilt, len, col) {
      const ox = Math.cos(yaw) * 0.01
      const oz = -Math.sin(yaw) * 0.01
      kit.lathe(g, lf, [ox, 0.2, oz], kit.mat(col, { emissive: col, emissiveIntensity: 0.22 }), { seg: 10, scale: [0.45, len, 1.15], rot: [0, yaw, -tilt], double: false })
    }
    leaf(0.3, 0.05, 1, '#6FD44E')
    for (let i = 0; i < 5; i++) {
      leaf((i * 2 * P) / 5, 0.45, 0.85, i % 2 ? '#46B842' : '#6FD44E')
      leaf(((i + 0.5) * 2 * P) / 5, 0.95, 0.65, i % 2 ? '#6FD44E' : '#46B842')
    }
    ;[-1, 1].forEach(function (s) {
      const e = surf(prof, 0.108, s * 0.33, 0.005)
      yxz(kit.sphere(g, 0.012, e.pos, kit.pal.ink, { scale: [1, 1.12, 0.55], rot: e.rot, seg: 12, outline: false }))
      const h = surf(prof, 0.113, s * 0.33 - 0.04, 0.011)
      kit.sphere(g, 0.004, h.pos, '#FFFFFF', { seg: 6, outline: false })
      const c = surf(prof, 0.088, s * 0.6, 0.005)
      yxz(kit.sphere(g, 0.015, c.pos, '#FF8FA0', { scale: [1.2, 0.7, 0.35], rot: c.rot, seg: 10, outline: false }))
    })
    const m = surf(prof, 0.09, 0, 0.005)
    yxz(kit.sphere(g, 0.008, m.pos, kit.pal.ink, { scale: [1.3, 0.75, 0.5], rot: m.rot, seg: 8, outline: false }))
  },

  // 蘑菇：大红伞盖（卷边）+ 白圆点，奶白胖菌柄，柄上小脸和腮红
  mushroom: function (g, kit) {
    const cy = 0.178
    const A = 0.138
    const B = 0.115
    const cap = [[0.001, 0.168], [0.09, 0.166], [0.122, 0.163]]
    for (let i = 0; i <= 10; i++) {
      const t = ((-10 + (i * 100) / 10) * P) / 180
      cap.push([Math.max(0.001, A * Math.cos(t)), cy + B * Math.sin(t)])
    }
    kit.lathe(g, cap, [0, 0, 0], '#F0413A', { seg: 32, double: false })
    ;[[82, 0, 0.03], [30, -0.6, 0.03], [34, 0.62, 0.027], [40, -1.75, 0.028], [42, 1.75, 0.03], [48, 3.0, 0.028], [58, -2.4, 0.022]].forEach(function (p) {
      const e = (p[0] * P) / 180
      const k = p[2] * 0.6
      kit.sphere(g, p[2], [(A - k) * Math.cos(e) * Math.sin(p[1]), cy + (B - k) * Math.sin(e), (A - k) * Math.cos(e) * Math.cos(p[1])], '#FFFFFF', { seg: 14, outline: false })
    })
    const stem = [[0.001, 0], [0.07, 0], [0.078, 0.007], [0.082, 0.024], [0.08, 0.07], [0.073, 0.125], [0.066, 0.172], [0.001, 0.172]]
    kit.lathe(g, stem, [0, 0, 0], '#FBE8CC', { seg: 32, double: false })
    const body = stem.slice(0, 7)
    ;[-1, 1].forEach(function (s) {
      const e = surf(body, 0.092, s * 0.34, 0.002)
      yxz(kit.sphere(g, 0.0135, e.pos, kit.pal.ink, { scale: [1, 1.12, 0.55], rot: e.rot, seg: 12, outline: false }))
      const h = surf(body, 0.097, s * 0.34 - 0.045, 0.008)
      kit.sphere(g, 0.0045, h.pos, '#FFFFFF', { seg: 6, outline: false })
      const c = surf(body, 0.076, s * 0.64, 0.002)
      yxz(kit.sphere(g, 0.016, c.pos, '#FF9BAA', { scale: [1.2, 0.7, 0.35], rot: c.rot, seg: 10, outline: false }))
    })
    const m = surf(body, 0.074, 0, 0.002)
    yxz(kit.sphere(g, 0.009, m.pos, '#7A2E1F', { scale: [1.3, 0.75, 0.5], rot: m.rot, seg: 8, outline: false }))
  },

  // 草莓：立着的红草莓（上宽下尖、底部圆钝），满身黄籽，顶上六片绿萼 + 小梗，左上一点高光
  strawberry: function (g, kit) {
    const prof = [[0.001, 0], [0.022, 0.004], [0.042, 0.022], [0.068, 0.062], [0.09, 0.11], [0.101, 0.15], [0.099, 0.18], [0.084, 0.205], [0.05, 0.22], [0.001, 0.225]]
    kit.lathe(g, prof, [0, 0, 0], '#F23B3B', { seg: 32, double: false })
    let row = 0
    for (let y = 0.03; y <= 0.195; y += 0.025, row++) {
      const r = rAt(prof, y)
      const n = Math.max(5, Math.round((2 * P * r) / 0.034))
      for (let i = 0; i < n; i++) {
        const sp = surf(prof, y, ((i + (row % 2) * 0.5) * 2 * P) / n, 0.001)
        // 籽：上下尖的小菱形（四棱台），不是方块
        yxz(kit.cyl(g, [1, 0.5, 0.004], sp.pos, '#FFE27A', { scale: [0.0052, 1, 0.0085], rot: [P / 2 + sp.rot[0], sp.rot[1], 0], center: true, seg: 4, outline: false }))
      }
    }
    const hl = surf(prof, 0.165, -0.5, 0.003)
    yxz(kit.sphere(g, 0.016, hl.pos, '#FF8F86', { scale: [0.7, 1.3, 0.3], rot: hl.rot, seg: 10, outline: false }))
    for (let i = 0; i < 6; i++) {
      const a = (i * P) / 3 + 0.2
      yxz(kit.sphere(g, 0.046, [Math.sin(a) * 0.04, 0.222, Math.cos(a) * 0.04], i % 2 ? '#3FB24D' : '#2A9440', { scale: [0.42, 0.2, 1], rot: [0.35, a, 0], seg: 16 }))
    }
    kit.sphere(g, 0.018, [0, 0.226, 0], '#2A9440', { scale: [1, 0.5, 1], seg: 12 })
    kit.cyl(g, [0.011, 0.008, 0.045], [0.004, 0.226, 0], '#2A9440', { rot: [0, 0, -0.25], seg: 12 })
  },

  // 盆栽：赤陶盆（浅色盆沿、托盘、土和小石子），一丛向上散开的尖长绿叶（两种绿）
  plant: function (g, kit) {
    const b = 0.014
    kit.cyl(g, [0.078, 0.084, b], [0, 0, 0], '#C9653D', { seg: 32 })
    kit.lathe(g, [[0.001, b], [0.068, b], [0.074, b + 0.006], [0.092, b + 0.1]], [0, 0, 0], '#E9845A', { seg: 32, double: false })
    kit.lathe(g, [[0.088, b + 0.094], [0.102, b + 0.094], [0.108, b + 0.1], [0.108, b + 0.13], [0.102, b + 0.136], [0.09, b + 0.136], [0.088, b + 0.122], [0.001, b + 0.122]], [0, 0, 0], '#F6A47C', { seg: 32, double: false })
    kit.cyl(g, [0.088, 0.088, 0.008], [0, b + 0.122, 0], '#7A4E32', { seg: 32, outline: false })
    ;[[0.055, 0.04], [-0.06, -0.035]].forEach(function (p) {
      kit.sphere(g, 0.009, [p[0], b + 0.13, p[1]], '#EADBC8', { scale: [1.2, 0.7, 1], seg: 8, outline: false })
    })
    const lf = [[0.001, 0], [0.02, 0.03], [0.025, 0.075], [0.019, 0.125], [0.009, 0.16], [0.001, 0.18]]
    const base = b + 0.126
    function leaf(yaw, tilt, len, col) {
      kit.lathe(g, lf, [Math.cos(yaw) * 0.012, base, -Math.sin(yaw) * 0.012], col, { seg: 12, scale: [0.4, len, 1.25], rot: [0, yaw, -tilt], double: false })
    }
    leaf(0.3, 0.06, 1, '#5CCB6E')
    leaf(0.3 + P, 0.12, 0.92, '#3DAF57')
    for (let i = 0; i < 4; i++) leaf((i * P) / 2 + 0.8, 0.45, 0.85, i % 2 ? '#5CCB6E' : '#3DAF57')
    for (let i = 0; i < 5; i++) leaf((i * 2 * P) / 5, 0.9, 0.68, i % 2 ? '#3DAF57' : '#5CCB6E')
  },

  // 扫帚：侧躺在地上，柄朝右后、扫帚头朝左前（和贴纸一样柄在右上）。金棕粗木柄圆头带高光，
  // 扫帚头是压扁的胖钟形草束：深木色圆帽包住柄口、两道深棕扎绳，草面几道深色草纹，末端一排参差的尖草梢
  broom: function (g, kit) {
    const wood = '#DC9236'
    const cap = '#B8702A'
    const band = '#7A4A22'
    const straw = '#F7BE40'
    const strawD = '#DE9A28'
    const hi = '#F8D58E'
    const F = 0.36 // 扫帚头压扁：厚度 / 宽度
    const Y = new kit.THREE.Vector3(0, 1, 0)
    // 两点之间一根圆棍
    const stick = function (s, a, b, r, color, o) {
      const d = new kit.THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2])
      const m = kit.cyl(s, [r, r, d.length()], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], color, Object.assign({ center: true, seg: 8 }, o))
      m.quaternion.setFromUnitVectors(Y, d.normalize())
    }
    // 扫帚头轮廓：h 从扎口(0)往草梢(0.128)，局部 h 轴转到 -x
    const prof = [[0.001, 0], [0.03, 0.002], [0.04, 0.02], [0.056, 0.06], [0.07, 0.1], [0.076, 0.117], [0.071, 0.126], [0.001, 0.129]]
    const top = function (h, z) { return F * Math.sqrt(Math.max(0, rAt(prof, h) * rAt(prof, h) - z * z)) }
    tilted(g, kit, [0, 0.42, -0.033], function (s) {
      // 木柄 + 圆头 + 高光
      kit.cyl(s, [0.017, 0.017, 0.18], [0.12, 0, 0], wood, { rot: [0, 0, P / 2], center: true, seg: 20 })
      kit.sphere(s, 0.017, [0.21, 0, 0], wood, { seg: 16 })
      kit.box(s, [0.15, 0.004, 0.007], [0.125, 0.0135, 0.007], hi, { r: 0.0019, rot: [0.55, 0, 0], outline: false })
      // 草束
      kit.lathe(s, prof, [0, 0, 0], straw, { rot: [0, 0, P / 2], scale: [F, 1, 1], seg: 28, double: false })
      // 圆帽包住柄口 + 两道扎绳
      kit.sphere(s, 0.036, [0.006, 0, 0], cap, { scale: [0.8, 0.62, 1], seg: 20 })
      kit.cyl(s, [0.041, 0.041, 0.012], [-0.012, 0, 0], band, { rot: [0, 0, P / 2], scale: [0.6, 1, 1], center: true, seg: 24 })
      kit.cyl(s, [0.049, 0.049, 0.008], [-0.036, 0, 0], band, { rot: [0, 0, P / 2], scale: [0.46, 1, 1], center: true, seg: 24 })
      // 草面草纹：贴着上表面从扎绳往外散开
      ;[-0.62, -0.22, 0.22, 0.62].forEach(function (k) {
        let prev = null
        ;[0.046, 0.068, 0.09, 0.114].forEach(function (h) {
          const z = k * rAt(prof, h) * 0.86
          const p = [-h, top(h, z) + 0.0012, z]
          if (prev) stick(s, prev, p, 0.0034, strawD, { outline: false })
          prev = p
        })
      })
      // 末端一排压扁的尖草梢（长短交错、深浅相间、略微散开），像贴纸那样参差的扫帚尖
      for (let i = 0; i < 8; i++) {
        const z = (i / 7 - 0.5) * 0.126
        const L = i % 2 ? 0.02 : 0.028
        const ty = Math.max(0.006, top(0.11, z) * 0.85)
        kit.cyl(s, [0.0125, 0.0015, L], [-0.116 - L / 2, 0, z * (1 + L)], i % 2 ? strawD : straw, { rot: [0, z * 2.2, P / 2], scale: [ty / 0.0125, 1, 1], center: true, seg: 10 })
      }
    })
  },

  // 水桶：绿色塑料桶（下半一道台阶边、浅绿卷边），桶里一汪蓝水带白波光，灰提梁、黄握把、橙色耳扣
  bucket: function (g, kit) {
    const prof = [[0.001, 0], [0.084, 0], [0.09, 0.006], [0.098, 0.07], [0.104, 0.073], [0.105, 0.084], [0.108, 0.088], [0.121, 0.2]]
    kit.lathe(g, prof, [0, 0, 0], '#4CC25A', { seg: 32 })
    kit.torus(g, 0.121, 0.01, [0, 0.2, 0], '#7DDB84', { rot: [P / 2, 0, 0] })
    kit.cyl(g, [0.113, 0.113, 0.006], [0, 0.165, 0], '#74CFF5', { seg: 32, outline: false })
    kit.sphere(g, 0.03, [-0.03, 0.171, 0.035], '#FFFFFF', { scale: [1, 0.12, 0.22], rot: [0, 0.3, 0], seg: 10, outline: false })
    kit.sphere(g, 0.022, [0.045, 0.171, -0.02], '#FFFFFF', { scale: [1, 0.12, 0.22], rot: [0, 0.3, 0], seg: 10, outline: false })
    const hl = surf(prof.slice(5), 0.14, -0.55, 0.001)
    yxz(kit.sphere(g, 0.03, hl.pos, '#9BE8A0', { scale: [0.25, 1, 0.15], rot: hl.rot, seg: 10, outline: false }))
    kit.torus(g, 0.118, 0.0065, [0, 0.2, 0], '#B9C4CC', { scale: [1, 0.72, 1] })
    const gy = 0.2 + 0.118 * 0.72
    kit.cyl(g, [0.017, 0.017, 0.07], [0, gy, 0], '#FFC53D', { rot: [0, 0, P / 2], center: true, seg: 20 })
    ;[-1, 1].forEach(function (s) {
      kit.sphere(g, 0.017, [s * 0.035, gy, 0], '#FFC53D', { scale: [0.5, 1, 1], seg: 14 })
      kit.cyl(g, [0.02, 0.02, 0.014], [s * 0.126, 0.186, 0], '#FF9A3A', { rot: [0, 0, P / 2], center: true, seg: 20 })
    })
  },
}
