// 海风卧室（左墙靠后那间，整间转 90°：局部后墙贴着整栋的左墙，镜头在局部左前方）：珊瑚粉白墙 + 白色木板护墙，漂白木地板。
// 后墙中间大床配藤编太阳形床头、蓝白条纹被子；左边百叶窗下浮木五斗柜，床两侧小床头柜（夜灯是发光的玻璃浮球灯）；
// 右后角白色百叶衣柜；床尾藤编长凳压在海浪圈地毯上，左前角一把孔雀藤椅，右边绳编坐墩和一筐浴巾。
const { B, arc, shutterWindow } = require('./helpers')

module.exports = {
  id: 'bedroom',
  name: '卧室',
  style: { wall: '#FFE6DC', floor: '#F2E2C4', floor2: B.drift, floorKind: 'wood', trim: B.white },

  build: function (root, kit) {
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }
    const PI = Math.PI

    // —— 白色木板护墙（自己画在后墙上：竖条木板） ——
    kit.box(root, [4.0, 0.9, 0.02], [0, 0, -1.59], B.white, { r: 0, cast: false, outline: false })
    for (let x = -1.9; x < 2; x += 0.2) {
      kit.box(root, [0.012, 0.86, 0.012], [x, 0.02, -1.578], B.seaLight, { r: 0, cast: false, outline: false })
    }
    kit.box(root, [4.0, 0.05, 0.05], [0, 0.88, -1.57], B.white, { r: 0.01, cast: false })

    // —— 左边：百叶窗 + 浮木五斗柜 ——
    const WX = -1.5
    shutterWindow(root, [WX, 1.3, -1.6], 0.56, 0.8, B.aqua)
    S('sill', WX - 0.16, 1.24, -1.48, { deep: true, r: 0.14 })
    S('sill', WX + 0.16, 1.24, -1.48, { deep: true, r: 0.14 })
    const DX = -1.5
    const DZ = -1.36
    kit.box(root, [0.86, 0.76, 0.4], [DX, 0.06, DZ], B.drift, { r: 0.03 })
    ;[[0.12, 0.2], [0.36, 0.2], [0.6, 0.18]].forEach(function (d) {
      kit.box(root, [0.78, d[1], 0.03], [DX, d[0], DZ + 0.2], B.white, { r: 0.02 })
      kit.sphere(root, 0.025, [DX - 0.2, d[0] + d[1] / 2, DZ + 0.225], B.coral, { seg: 8 })
      kit.sphere(root, 0.025, [DX + 0.2, d[0] + d[1] / 2, DZ + 0.225], B.coral, { seg: 8 })
    })
    kit.box(root, [0.9, 0.05, 0.44], [DX, 0.82, DZ], B.driftDark, { r: 0.018 })
    ;[[-0.38, -0.16], [0.38, -0.16], [-0.38, 0.16], [0.38, 0.16]].forEach(function (p) {
      kit.cyl(root, [0.03, 0.025, 0.06], [DX + p[0], 0, DZ + p[1]], B.driftDark, { seg: 8 })
    })
    S('dresser', DX - 0.22, 0.87, DZ + 0.06, { easy: true, r: 0.18 })
    S('dresser', DX + 0.2, 0.87, DZ + 0.06, { r: 0.18 })

    // —— 大床 + 藤编太阳床头 ——
    const BX = 0.18
    const head = [[-0.8, 0.06], [0.8, 0.06], [0.8, 0.55]]
    for (let i = 1; i < 16; i++) {
      const a = (i / 16) * PI
      head.push([Math.cos(a) * 0.8, 0.55 + Math.sin(a) * 0.8])
    }
    head.push([-0.8, 0.55])
    kit.extrude(root, head, 0.06, [BX, 0, -1.58], B.rattan)
    for (let i = 1; i < 8; i++) {
      const a = (i / 8) * PI
      kit.box(root, [0.025, 0.62, 0.02], [BX + Math.cos(a) * 0.36, 0.55 + Math.sin(a) * 0.36, -1.5], B.rattanDark, { center: true, r: 0.006, rot: [0, 0, a - PI / 2], cast: false, outline: false })
    }
    arc(root, 0.8, 0.04, 0, PI, [BX, 0.55, -1.52], B.rattanDark)
    kit.box(root, [1.56, 0.24, 1.92], [BX, 0.06, -0.58], B.driftDark, { r: 0.04 })
    ;[[-0.7, -1.46], [0.7, -1.46], [-0.7, 0.3], [0.7, 0.3]].forEach(function (p) {
      kit.cyl(root, [0.05, 0.045, 0.06], [BX + p[0], 0, p[1]], B.rattanDark, { seg: 8 })
    })
    kit.box(root, [1.46, 0.2, 1.86], [BX, 0.3, -0.6], B.white, { r: 0.06 })
    // 蓝白条纹被子（横条）+ 白色翻边
    kit.box(root, [1.56, 0.12, 1.26], [BX, 0.42, -0.28], B.sea, { r: 0.06 })
    ;[-0.42, -0.14, 0.14, 0.42].forEach(function (dz) {
      kit.box(root, [1.58, 0.125, 0.1], [BX, 0.4175, -0.28 + dz], B.white, { r: 0.04, cast: false, outline: false })
    })
    kit.box(root, [1.58, 0.1, 0.24], [BX, 0.46, -0.88], B.white, { r: 0.045 })
    kit.box(root, [0.6, 0.17, 0.34], [BX - 0.36, 0.5, -1.3], B.foam, { r: 0.08, rot: [-0.25, 0.05, 0] })
    kit.box(root, [0.6, 0.17, 0.34], [BX + 0.36, 0.5, -1.3], B.foam, { r: 0.08, rot: [-0.25, -0.05, 0] })
    kit.box(root, [0.38, 0.3, 0.12], [BX, 0.58, -1.12], B.coral, { r: 0.07, rot: [-0.3, 0, 0] })
    S('bed', BX - 0.4, 0.54, -0.5, { easy: true })
    S('bed', BX + 0.36, 0.54, -0.42)
    S('bed', BX - 0.3, 0.54, 0.12, { easy: true })
    S('bed', BX + 0.4, 0.54, 0.14)

    // —— 两个小床头柜 + 玻璃浮球夜灯（灯靠外侧） ——
    function nightstand(cx, w, lampX) {
      kit.box(root, [w, 0.56, 0.36], [cx, 0.04, -1.36], B.white, { r: 0.03 })
      kit.box(root, [w + 0.04, 0.04, 0.4], [cx, 0.6, -1.36], B.drift, { r: 0.015 })
      kit.box(root, [w - 0.08, 0.16, 0.03], [cx, 0.34, -1.17], B.aquaLight, { r: 0.015 })
      kit.sphere(root, 0.022, [cx, 0.42, -1.15], B.rope, { seg: 8 })
      kit.cyl(root, [0.05, 0.045, 0.04], [lampX, 0.64, -1.46], B.rattanDark, { seg: 10 })
      kit.sphere(root, 0.085, [lampX, 0.76, -1.46], B.aquaLight, { seg: 14, emissive: '#BFF5EC', emissiveIntensity: 0.6 })
      kit.torus(root, 0.085, 0.008, [lampX, 0.76, -1.46], B.rope, { rot: [PI / 2, 0, 0], cast: false, outline: false })
    }
    nightstand(-0.83, 0.36, -0.93)
    nightstand(1.13, 0.36, 1.23)
    S('nightstand', -0.76, 0.64, -1.26, { stand: true, r: 0.14 })
    S('nightstand', 1.06, 0.64, -1.26, { stand: true, r: 0.14 })

    // —— 右后角白色百叶衣柜 ——
    const AX = 1.64
    const AZ = -1.28
    kit.box(root, [0.62, 1.92, 0.54], [AX, 0.06, AZ], B.white, { r: 0.04 })
    kit.box(root, [0.68, 0.06, 0.58], [AX, 1.98, AZ], B.driftDark, { r: 0.02 })
    ;[-0.15, 0.15].forEach(function (dx) {
      kit.box(root, [0.27, 1.76, 0.02], [AX + dx, 0.14, AZ + 0.275], B.foam, { r: 0.02 })
      for (let y = 0.24; y < 1.8; y += 0.11) {
        kit.box(root, [0.22, 0.03, 0.02], [AX + dx, y, AZ + 0.29], B.sea, { r: 0.006, cast: false, outline: false })
      }
      kit.sphere(root, 0.025, [AX + dx * 0.25, 1.0, AZ + 0.3], B.rope, { seg: 8 })
    })
    S('wardrobe', AX, 2.04, AZ, { deep: true, r: 0.2 })

    // —— 床头上方：一幅长长的海浪画 ——
    const art = kit.group(root, [BX, 1.62, -1.6], 0)
    kit.box(art, [1.0, 0.36, 0.04], [0, 0, 0.02], B.white, { r: 0.01 })
    kit.box(art, [0.9, 0.26, 0.02], [0, 0.05, 0.045], B.seaLight, { r: 0.004, cast: false })
    kit.box(art, [0.9, 0.1, 0.02], [0, 0.05, 0.052], B.sea, { r: 0.004, cast: false, outline: false })
    for (let x = -0.38; x < 0.42; x += 0.15) arc(art, 0.05, 0.01, 0, PI, [x, 0.15, 0.06], B.white, { cast: false, outline: false })
    kit.cyl(art, [0.05, 0.05, 0.012], [0.3, 0.24, 0.06], B.sun, { rot: [PI / 2, 0, 0], center: true, seg: 14, cast: false })

    // —— 海浪圈地毯 + 床尾藤编长凳 ——
    kit.plane(root, [2.6, 1.3], [0.05, 0.012, 0.92], B.aqua, { round: true })
    kit.plane(root, [2.24, 1.04], [0.05, 0.024, 0.92], B.white, { round: true, outline: false })
    kit.plane(root, [1.8, 0.78], [0.05, 0.036, 0.92], B.sand, { round: true, outline: false })
    kit.box(root, [1.2, 0.36, 0.4], [BX, 0.04, 0.68], B.rattan, { r: 0.05 })
    ;[0.13, 0.25].forEach(function (y) { kit.box(root, [1.16, 0.02, 0.01], [BX, y, 0.885], B.rattanDark, { r: 0, cast: false, outline: false }) })
    kit.box(root, [1.16, 0.08, 0.38], [BX, 0.4, 0.68], B.white, { r: 0.035 })
    kit.box(root, [1.17, 0.085, 0.06], [BX, 0.398, 0.68], B.navy, { r: 0.02, cast: false, outline: false })
    S('bench', BX - 0.3, 0.48, 0.68, { easy: true, stand: true })
    S('bench', BX + 0.3, 0.48, 0.68, { stand: true })

    // —— 左前角：孔雀藤椅（放在镜头这一侧的角上：放右边会挡住隔壁厨房前沿） ——
    const PX = -1.45
    const PZ = 1.05
    const PR = 0.5
    const pg = kit.group(root, [PX, 0, PZ], PR)
    kit.cyl(pg, [0.22, 0.3, 0.32], [0, 0, 0], B.rattanDark, { seg: 16 })
    kit.cyl(pg, [0.32, 0.32, 0.08], [0, 0.32, 0], B.rattan, { seg: 20, r: 0.02 })
    kit.cyl(pg, [0.3, 0.3, 0.07], [0, 0.4, 0.02], B.coralLight, { seg: 20, r: 0.03 })
    // 扇形高靠背（立着的半圆 + 一圈粗边 + 放射编条）
    const fan = []
    for (let i = 0; i <= 14; i++) {
      const a = 0.12 + (i / 14) * (PI - 0.24)
      fan.push([Math.cos(a) * 0.55, Math.sin(a) * 0.7])
    }
    fan.push([-0.3, -0.02], [0.3, -0.02])
    kit.extrude(pg, fan.reverse(), 0.05, [0, 0.52, -0.32], B.rattan)
    arc(pg, 0.6, 0.035, 0.12, PI - 0.24, [0, 0.52, -0.26], B.rattanDark, { rot: [0, 0, 0] })
    for (let i = 1; i < 6; i++) {
      const a = (i / 6) * PI
      kit.box(pg, [0.022, 0.56, 0.015], [Math.cos(a) * 0.28, 0.52 + Math.sin(a) * 0.34, -0.26], B.rattanDark, { center: true, r: 0.005, rot: [0, 0, a - PI / 2], cast: false, outline: false })
    }
    S('armchair', PX + 0.04 * Math.sin(PR), 0.47, PZ + 0.04 * Math.cos(PR), { stand: true, r: 0.18 })

    // —— 右边（挨着厨房前沿，只放矮的）：绳编坐墩 + 一筐卷浴巾 ——
    const OX = 1.32
    const OZ = -0.36
    kit.cyl(root, [0.27, 0.29, 0.34], [OX, 0, OZ], B.rope, { seg: 20, r: 0.04 })
    ;[0.09, 0.18, 0.27].forEach(function (y) {
      kit.torus(root, 0.287, 0.012, [OX, y, OZ], B.rattan, { rot: [PI / 2, 0, 0], cast: false, outline: false })
    })
    S('pouf', OX, 0.34, OZ, { easy: true })
    const QX = 1.48
    const QZ = 0.72
    kit.cyl(root, [0.2, 0.23, 0.32], [QX, 0, QZ], B.rattan, { seg: 16 })
    kit.torus(root, 0.23, 0.022, [QX, 0.32, QZ], B.rattanDark, { rot: [PI / 2, 0, 0], cast: false })
    ;[[-0.06, 0.04, B.coral], [0.07, -0.05, B.white]].forEach(function (t) {
      kit.cyl(root, [0.07, 0.07, 0.24], [QX + t[0], 0.3, QZ + t[1]], t[2], { rot: [PI / 2, 0, 0.5], center: true, seg: 12 })
    })
    S('basket', QX + 0.02, 0.42, QZ, { stand: true, r: 0.16 })

    // —— 地面空位 ——
    S('floor', -1.0, 0.02, -0.6, { deep: true })
    S('floor', -0.95, 0.02, -0.05)
    S('floor', -0.6, 0.02, 1.35, { easy: true })
    S('floor', 0.1, 0.04, 1.15)
    S('floor', 0.65, 0.02, 1.3)
    S('floor', 1.15, 0.02, 1.25)
    S('floor', 0.75, 0.04, 0.95)

    return spots
  },
}
