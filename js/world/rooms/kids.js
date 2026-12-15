// 童房（右列二楼）：小房子床、格子玩具柜、三角帐篷、画架、敞口玩具箱、小书桌+两把小椅，墙上彩虹/星星/云朵/ABC。
// 布局：左后=小房子床，后中=低格子柜(上方窗)，右后=帐篷，右侧=画架，右前=玩具箱，左前=小书桌，中间=圆地毯+星星坐垫。
module.exports = {
  id: 'kids',
  name: '童房',
  style: { wall: '#CFF3E0', floor: '#FFD6E0', floor2: '#FFC2D2', floorKind: 'carpet', trim: '#FFFFFF' },

  build: function (root, kit) {
    const THREE = kit.THREE
    const pal = kit.pal
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }

    // —— 局部小工具 ——
    // 两点之间的圆棍（帐篷杆、画架腿、床架）
    const UP = new THREE.Vector3(0, 1, 0)
    function rod(parent, a, b, r, color, seg) {
      const dir = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2])
      const len = dir.length()
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg || 8), kit.mat(color))
      m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
      m.quaternion.setFromUnitVectors(UP, dir.normalize())
      m.castShadow = true
      m.receiveShadow = true
      parent.add(m)
      return m
    }
    // 一段圆弧管（彩虹、字母 B/C）。默认立在 xy 面，从 +x 方向逆时针转 len 弧度。
    function arc(parent, r, tube, len, pos, rot, color) {
      const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, Math.max(8, Math.round(len * 9)), len), kit.mat(color))
      m.position.set(pos[0], pos[1], pos[2])
      m.rotation.set(rot[0], rot[1], rot[2])
      m.castShadow = false
      m.receiveShadow = true
      parent.add(m)
      return m
    }
    // 五角星轮廓（逆时针）
    function starPts(R) {
      const pts = []
      for (let i = 0; i < 10; i++) {
        const a = Math.PI / 2 + (i * Math.PI) / 5
        const rr = i % 2 ? R * 0.45 : R
        pts.push([Math.cos(a) * rr, Math.sin(a) * rr])
      }
      return pts
    }
    // 墙上的星星：wall 'back' 贴后墙，'left' 贴左墙
    function wallStar(wall, R, a, y, color) {
      if (wall === 'left') kit.extrude(root, starPts(R), 0.02, [-2.0, y, a], color, { rot: [0, Math.PI / 2, 0], cast: false })
      else kit.extrude(root, starPts(R), 0.02, [a, y, -1.6], color, { cast: false })
    }
    // 墙上的云朵（扁球拼）
    function wallCloud(wall, a, y, s) {
      const parts = [[0, 0, 0.16], [-0.15, -0.03, 0.11], [0.15, -0.03, 0.12], [0.06, 0.07, 0.11]]
      parts.forEach(function (p) {
        const pos = wall === 'left' ? [-1.99, y + p[1] * s, a - p[0] * s] : [a + p[0] * s, y + p[1] * s, -1.59]
        const sc = wall === 'left' ? [0.25, 1, 1.15] : [1.15, 1, 0.25]
        kit.sphere(root, p[2] * s, pos, pal.white, { scale: sc, cast: false, seg: 14 })
      })
    }
    // 墙上的笔画（字母）
    function strokeBack(x1, y1, x2, y2, color) {
      const len = Math.hypot(x2 - x1, y2 - y1)
      kit.box(root, [0.075, len + 0.06, 0.04], [(x1 + x2) / 2, (y1 + y2) / 2, -1.575], color,
        { center: true, r: 0.02, rot: [0, 0, Math.atan2(x1 - x2, y2 - y1)], cast: false })
    }

    // ============ 1. 小房子床（左后角） ============
    const bx0 = -1.92
    const bx1 = -0.7
    const bz0 = -1.55
    const bz1 = -0.85
    const bcx = (bx0 + bx1) / 2
    const bcz = (bz0 + bz1) / 2
    ;[[bx0 + 0.08, bz0 + 0.08], [bx1 - 0.08, bz0 + 0.08], [bx0 + 0.08, bz1 - 0.08], [bx1 - 0.08, bz1 - 0.08]].forEach(function (p) {
      kit.cyl(root, [0.05, 0.045, 0.08], [p[0], 0, p[1]], pal.woodDark, { seg: 10 })
    })
    kit.box(root, [bx1 - bx0, 0.2, bz1 - bz0], [bcx, 0.08, bcz], pal.woodLight, { r: 0.06 })
    kit.box(root, [bx1 - bx0 - 0.08, 0.14, bz1 - bz0 - 0.06], [bcx, 0.28, bcz], pal.white, { r: 0.06 })
    // 被子：珊瑚色 + 黄边
    kit.box(root, [0.86, 0.05, bz1 - bz0 + 0.02], [-1.08, 0.42, bcz], pal.coral, { r: 0.025 })
    kit.box(root, [0.08, 0.055, bz1 - bz0 + 0.04], [-1.5, 0.42, bcz], pal.butter, { r: 0.025 })
    // 枕头
    kit.box(root, [0.3, 0.12, 0.5], [-1.71, 0.42, -1.25], pal.skyLight, { r: 0.055 })
    // 床头板 / 床尾板（圆顶）
    kit.box(root, [0.07, 0.5, bz1 - bz0], [bx0 + 0.035, 0.08, bcz], pal.sky, { r: 0.03 })
    kit.cyl(root, [0.35, 0.35, 0.07], [bx0 + 0.035, 0.58, bcz], pal.sky, { rot: [0, 0, Math.PI / 2], center: true, seg: 22, scale: [1, 1, 1] })
    kit.box(root, [0.07, 0.36, bz1 - bz0], [bx1 - 0.035, 0.08, bcz], pal.sky, { r: 0.03 })
    // 房子形床架：4 根立柱 + 屋脊 + 人字椽
    const eave = 1.3
    const ridge = 1.72
    const posts = [[bx0 + 0.04, bz0 + 0.04], [bx1 - 0.04, bz0 + 0.04], [bx0 + 0.04, bz1 - 0.04], [bx1 - 0.04, bz1 - 0.04]]
    posts.forEach(function (p) {
      kit.cyl(root, [0.035, 0.035, eave], [p[0], 0, p[1]], pal.white, { seg: 10 })
    })
    ;[bx0 + 0.04, bx1 - 0.04].forEach(function (x) {
      rod(root, [x, eave, bz0 + 0.04], [x, ridge, bcz], 0.035, pal.white)
      rod(root, [x, eave, bz1 - 0.04], [x, ridge, bcz], 0.035, pal.white)
      kit.sphere(root, 0.05, [x, ridge, bcz], pal.butter, { seg: 10 })
    })
    rod(root, [bx0 + 0.04, ridge, bcz], [bx1 - 0.04, ridge, bcz], 0.035, pal.white)
    rod(root, [bx0 + 0.04, eave, bz1 - 0.04], [bx1 - 0.04, eave, bz1 - 0.04], 0.03, pal.white)
    rod(root, [bx0 + 0.04, eave, bz0 + 0.04], [bx1 - 0.04, eave, bz0 + 0.04], 0.03, pal.white)
    // 后坡搭一块紫色布（帐篷顶）
    const slopeLen = Math.hypot(ridge - eave, bcz - bz0 - 0.04)
    kit.box(root, [bx1 - bx0 + 0.04, 0.03, slopeLen + 0.06], [bcx, (eave + ridge) / 2 + 0.03, (bz0 + 0.04 + bcz) / 2],
      pal.lilac, { center: true, r: 0.012, rot: [Math.atan2(ridge - eave, bcz - bz0 - 0.04), 0, 0] })
    // 前沿挂三角旗
    const flagC = [pal.coral, pal.butter, pal.sky, pal.moss, pal.amber, pal.rose]
    for (let i = 0; i < 6; i++) {
      const fx = bx0 + 0.2 + i * 0.165
      kit.extrude(root, [[-0.06, 0], [0.06, 0], [0, -0.13]], 0.008, [fx, eave - 0.02, bz1 - 0.04], flagC[i], { cast: false })
    }
    S('bed', -1.3, 0.47, -1.06, { easy: true })
    S('bed', -0.88, 0.47, -1.32)
    // 枕头上不放：床头板在镜头这一侧（整栋房子的前沿），把枕头整个挡住

    // ============ 2. 低格子玩具柜（后墙中间）+ 窗 ============
    const cx0 = -0.6
    const cx1 = 0.85
    const cw = cx1 - cx0
    const cz = -1.37
    const cd = 0.42
    const cTop = 0.7
    kit.box(root, [cw, 0.05, cd - 0.04], [(cx0 + cx1) / 2, 0, cz], pal.woodDark, { r: 0.015 })
    kit.box(root, [cw, 0.05, cd], [(cx0 + cx1) / 2, 0.05, cz], pal.white, { r: 0.015 })
    kit.box(root, [cw + 0.04, 0.05, cd + 0.03], [(cx0 + cx1) / 2, cTop - 0.05, cz], pal.white, { r: 0.022 })
    const cellW = (cw - 4 * 0.05) / 3
    const cellBack = [pal.coral, pal.butter, pal.sky]
    for (let i = 0; i < 4; i++) {
      kit.box(root, [0.05, cTop - 0.15, cd], [cx0 + 0.025 + i * (cellW + 0.05), 0.1, cz], pal.white, { r: 0.012 })
    }
    for (let i = 0; i < 3; i++) {
      const x = cx0 + 0.05 + cellW / 2 + i * (cellW + 0.05)
      kit.box(root, [cellW + 0.02, cTop - 0.15, 0.03], [x, 0.1, cz - cd / 2 + 0.02], cellBack[i], { r: 0.006 })
      // 最左一格往右前挪一点：镜头那一侧是床尾和床柱，会挡住格子深处
      const lx = i ? x : x + 0.04
      S('cubby', lx, 0.1, i ? -1.3 : -1.25, { deep: i === 2 })
      S('cubby', lx, cTop, i ? -1.33 : -1.25, { easy: i === 0 })
    }
    kit.windowPane(root, [0.125, 1.42, -1.6], 0.8, 0.7, 'back')
    // 窗帘（短，扎在两边）
    kit.box(root, [0.2, 0.85, 0.08], [0.125 - 0.6, 1.36, -1.53], pal.rose, { r: 0.04 })
    kit.box(root, [0.2, 0.85, 0.08], [0.125 + 0.6, 1.36, -1.53], pal.rose, { r: 0.04 })
    kit.cyl(root, [0.025, 0.025, 1.5], [0.125, 2.27, -1.53], pal.white, { rot: [0, 0, Math.PI / 2], center: true, seg: 8 })
    S('sill', -0.12, 1.36, -1.47, { deep: true })
    S('sill', 0.37, 1.36, -1.47, { deep: true })

    // ============ 3. 三角帐篷（右后角） ============
    const tx = 1.38
    const tz = -0.98
    const tR = 0.58
    const tH = 1.62
    const face = -0.82 // 门朝向：正对镜头（本房间转了 90°，镜头在局部 (-x,+z) 方向），里面的东西才看得见
    const gap = 1.25
    const th0 = face + gap / 2
    const thL = Math.PI * 2 - gap
    function tentRing(y0, y1, out, color) {
      const rb = tR * (1 - y0 / tH) + out
      const rt = tR * (1 - y1 / tH) + out
      const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, y1 - y0, 24, 1, true, th0, thL), kit.mat(color, { double: true }))
      m.position.set(tx, (y0 + y1) / 2, tz)
      m.castShadow = true
      m.receiveShadow = true
      root.add(m)
    }
    tentRing(0, 1.48, 0, pal.paper)
    tentRing(0.16, 0.34, 0.012, pal.coral)
    tentRing(0.98, 1.12, 0.012, '#69D6BE')
    for (let i = 0; i < 5; i++) {
      const a = th0 + (thL * i) / 4
      const base = [tx + Math.sin(a) * (tR + 0.02), 0, tz + Math.cos(a) * (tR + 0.02)]
      const top = [tx + (tx - base[0]) * 0.2, tH + tH * 0.2, tz + (tz - base[2]) * 0.2]
      rod(root, base, top, 0.022, pal.woodDark)
    }
    kit.extrude(root, [[0, 0], [0.16, 0.05], [0, 0.1]], 0.008, [tx + 0.03, 1.82, tz], pal.butter, { cast: false })
    kit.cyl(root, [0.36, 0.36, 0.07], [tx, 0, tz], pal.lilac, { seg: 20, r: 0.02 })
    kit.plane(root, [0.62, 0.5], [1.15, 0.014, -0.3], pal.butter, { round: true })
    S('tent', 1.33, 0.07, -0.9, { deep: true })
    S('tent', 1.12, 0.02, -0.3)

    // ============ 4. 画架（右侧） ============
    // 儿童矮画架（总高 ≤ 0.9，放在右前也不挡视线）
    const ex = 1.62
    const ez = 0.62
    const eRot = -0.5
    const eg = kit.group(root, [ex, 0, ez], eRot)
    rod(eg, [0.27, 0, 0.12], [0.06, 0.88, -0.03], 0.025, pal.wood)
    rod(eg, [-0.27, 0, 0.12], [-0.06, 0.88, -0.03], 0.025, pal.wood)
    rod(eg, [0, 0, -0.34], [0, 0.85, -0.05], 0.025, pal.wood)
    kit.sphere(eg, 0.04, [0, 0.89, -0.03], pal.coral, { seg: 10 })
    kit.box(eg, [0.6, 0.04, 0.18], [0, 0.26, 0.11], pal.woodDark, { r: 0.012 })
    kit.box(eg, [0.6, 0.045, 0.025], [0, 0.3, 0.19], pal.woodDark, { r: 0.008 })
    const cv = kit.group(eg, [0, 0.31, 0.01], 0)
    cv.rotation.x = -0.12
    kit.box(cv, [0.56, 0.5, 0.03], [0, 0, 0], pal.white, { r: 0.01 })
    kit.sphere(cv, 0.07, [-0.15, 0.37, 0.02], pal.butter, { scale: [1, 1, 0.2], cast: false, seg: 12 })
    kit.sphere(cv, 0.18, [0.08, 0.06, 0.02], pal.moss, { scale: [1.2, 0.5, 0.12], cast: false, seg: 14 })
    kit.box(cv, [0.13, 0.12, 0.02], [0.1, 0.14, 0.025], pal.coral, { r: 0.004, cast: false })
    kit.extrude(cv, [[-0.09, 0], [0.09, 0], [0, 0.07]], 0.005, [0.1, 0.26, 0.02], pal.sky, { cast: false, bevel: false })
    const eL = function (x, y, z) {
      return [ex + x * Math.cos(eRot) + z * Math.sin(eRot), y, ez - x * Math.sin(eRot) + z * Math.cos(eRot)]
    }
    const ep = eL(0, 0.3, 0.12)
    S('easel', ep[0], ep[1], ep[2])

    // ============ 5. 敞口玩具箱（左前，没有盖，正面星星朝镜头） ============
    const kx = -1.62
    const kz = 1.08
    const kw = 0.8
    const kd = 0.5
    const kh = 0.4
    // 左墙这边在整栋房子里是敞开的前沿、正对镜头：箱子正面(局部 +z)朝那边
    const kg = kit.group(root, [kx, 0, kz], -Math.PI / 2)
    ;[[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) {
      kit.box(kg, [0.08, 0.04, 0.08], [p[0] * (kw / 2 - 0.06), 0, p[1] * (kd / 2 - 0.06)], pal.walnut, { r: 0.015 })
    })
    kit.box(kg, [kw, 0.06, kd], [0, 0.04, 0], pal.wood, { r: 0.01 })
    kit.box(kg, [kw, kh, 0.05], [0, 0.04, kd / 2 - 0.025], pal.wood, { r: 0.02 })
    kit.box(kg, [kw, kh, 0.05], [0, 0.04, -kd / 2 + 0.025], pal.wood, { r: 0.02 })
    kit.box(kg, [0.05, kh, kd], [-kw / 2 + 0.025, 0.04, 0], pal.woodLight, { r: 0.02 })
    kit.box(kg, [0.05, kh, kd], [kw / 2 - 0.025, 0.04, 0], pal.woodLight, { r: 0.02 })
    // 箱口一圈奶黄包边 + 正面星星
    kit.box(kg, [kw + 0.03, 0.04, 0.07], [0, 0.42, kd / 2 - 0.025], pal.butter, { r: 0.015 })
    kit.box(kg, [0.07, 0.04, kd], [-kw / 2 + 0.025, 0.42, 0], pal.butter, { r: 0.015 })
    kit.box(kg, [0.07, 0.04, kd], [kw / 2 - 0.025, 0.42, 0], pal.butter, { r: 0.015 })
    kit.extrude(kg, starPts(0.1), 0.015, [0, 0.24, kd / 2 + 0.005], pal.coral, { cast: false })
    // 不做竖起的箱盖：不管朝哪边掀，都会挡住箱口或后面书桌底下
    // 箱里堆着玩具（垫高，物品站在玩具堆上才露得出箱沿）
    const pileTop = 0.24
    kit.box(kg, [kw - 0.1, pileTop - 0.1, kd - 0.1], [0, 0.1, 0], pal.mint, { r: 0.04 })
    // 小玩具都靠箱背（局部 -z），别挡在物品前面
    kit.sphere(kg, 0.075, [0, pileTop + 0.04, -0.12], pal.coral, { seg: 12 })
    kit.box(kg, [0.1, 0.1, 0.1], [-0.3, pileTop - 0.03, -0.12], pal.butter, { r: 0.02, rot: 0.5 })
    kit.sphere(kg, 0.055, [0.3, pileTop + 0.02, -0.12], pal.sky, { seg: 10 })
    S('chest', kx + 0.04, pileTop, kz - 0.18, { deep: true })
    S('chest', kx + 0.04, pileTop, kz + 0.18, { deep: true })

    // ============ 5b. 圆软凳（右前，矮） ============
    kit.cyl(root, [0.26, 0.28, 0.3], [0.62, 0, 1.18], pal.sky, { seg: 20 })
    kit.cyl(root, [0.25, 0.25, 0.05], [0.62, 0.3, 1.18], pal.skyLight, { seg: 20 })
    S('pouf', 0.62, 0.35, 1.18, { easy: true })

    // ============ 6. 儿童小书桌 + 两把小椅（左前） ============
    const dx = -1.05
    const dz = 0.35
    kit.box(root, [1.0, 0.05, 0.6], [dx, 0.53, dz], pal.butter, { r: 0.025 })
    ;[[-0.42, -0.24], [0.42, -0.24], [-0.42, 0.24], [0.42, 0.24]].forEach(function (p) {
      kit.cyl(root, [0.04, 0.035, 0.53], [dx + p[0], 0, dz + p[1]], '#69D6BE', { seg: 10 })
    })
    S('desk', dx - 0.27, 0.58, dz, { easy: true })
    S('desk', dx + 0.27, 0.58, dz + 0.05)
    S('floor', dx + 0.1, 0.02, dz + 0.25, { deep: true }) // 桌子靠镜头的前沿底下；正中间被桌面挡死
    function chair(x, z, rot, color) {
      const g = kit.group(root, [x, 0, z], rot)
      ;[[-0.13, -0.13], [0.13, -0.13], [-0.13, 0.13], [0.13, 0.13]].forEach(function (p) {
        kit.cyl(g, [0.025, 0.022, 0.27], [p[0], 0, p[1]], pal.white, { seg: 8 })
      })
      kit.box(g, [0.36, 0.06, 0.36], [0, 0.26, 0], color, { r: 0.025 })
      kit.box(g, [0.36, 0.22, 0.05], [0, 0.32, -0.155], color, { r: 0.04 }) // 矮靠背：左边那把背朝镜头，高了会挡住座位
      const sx = Math.sin(rot)
      const cz2 = Math.cos(rot)
      S('chair', x + 0.02 * sx, 0.32, z + 0.02 * cz2, { stand: true })
    }
    chair(-1.78, dz, Math.PI / 2, pal.coral)
    chair(-0.2, dz, -Math.PI / 2, pal.amber)

    // ============ 8. 后墙：ABC 字母 + 星星 + 云 ============
    const ly = 1.95
    const lh = 0.34
    // A
    strokeBack(-1.72, ly, -1.62, ly + lh, pal.coral)
    strokeBack(-1.52, ly, -1.62, ly + lh, pal.coral)
    strokeBack(-1.69, ly + 0.12, -1.55, ly + 0.12, pal.coral)
    // B
    strokeBack(-1.32, ly, -1.32, ly + lh, pal.sky)
    arc(root, 0.085, 0.037, Math.PI, [-1.31, ly + 0.25, -1.575], [0, 0, -Math.PI / 2], pal.sky)
    arc(root, 0.085, 0.037, Math.PI, [-1.31, ly + 0.085, -1.575], [0, 0, -Math.PI / 2], pal.sky)
    // C
    arc(root, 0.15, 0.037, Math.PI * 1.5, [-0.92, ly + 0.17, -1.575], [0, 0, Math.PI / 4], pal.moss)
    wallStar('back', 0.12, 1.15, 2.3, pal.butter)
    wallStar('back', 0.08, 1.7, 2.05, pal.coral)
    wallStar('back', 0.07, -0.42, 2.45, pal.lilac)
    wallStar('back', 0.06, 0.75, 2.5, pal.amber)
    wallCloud('back', 1.5, 2.45, 1.0)
    wallCloud('back', -0.3, 2.05, 0.8)

    // ============ 9. 地毯 + 星星坐垫 ============
    kit.plane(root, [1.9, 1.4], [0.2, 0.012, 0.42], '#D9CCFF', { round: true })
    kit.plane(root, [1.4, 1.0], [0.2, 0.022, 0.42], pal.white, { round: true })
    kit.extrude(root, starPts(0.3), 0.08, [-0.1, 0.035, 1.05], pal.butter, { rot: [-Math.PI / 2, 0, 0.2] })
    S('cushion', -0.1, 0.14, 1.05, { easy: true, stand: true })

    // ============ 10. 地面空位 ============
    S('floor', 0.35, 0.03, 0.45, { easy: true })
    S('floor', -0.75, 0.02, 1.22, { easy: true })
    S('floor', 1.75, 0.02, 1.3)
    S('floor', 1.2, 0.02, 1.1)
    S('floor', -1.74, 0.02, -0.52, { deep: true })
    S('floor', 0.25, 0.02, -0.72)

    return spots
  },
}
