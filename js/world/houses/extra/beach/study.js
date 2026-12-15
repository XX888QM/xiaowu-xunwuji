// 航海书房：浅海蓝墙 + 白色护墙板，深一点的浮木地板。左后角一条竖起来的小木船当书架，后墙中间浮木书桌 + 船舱圆窗 + 海图，
// 藤编小转椅；右后角海军蓝海图柜（上面摆灯塔模型），墙上舵轮；中间条纹沙滩折椅 + 小脚凳 + 木箱边几，左前航海旧皮箱，右前一筐卷起的海图。
const { B, mesh, rod, arc, porthole, shipWheel, lighthouse, stripeRug } = require('./helpers')

module.exports = {
  id: 'study',
  name: '书房',
  style: { wall: '#BFE4F6', wainscot: B.white, wainscotH: 0.95, floor: '#DDBB8E', floor2: B.driftDark, floorKind: 'wood', trim: B.white },

  build: function (root, kit) {
    const THREE = kit.THREE
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }
    const PI = Math.PI

    // —— 左后角：竖起来的小木船书架 ——
    const BX = -1.45
    const BD = 0.4
    const hull = [[-0.34, 0], [0.34, 0], [0.47, 0.4], [0.5, 0.9], [0.45, 1.4], [0.32, 1.85], [0, 2.32], [-0.32, 1.85], [-0.45, 1.4], [-0.5, 0.9], [-0.47, 0.4]]
    const inner = [[-0.28, 0.07], [-0.41, 0.42], [-0.44, 0.9], [-0.39, 1.38], [-0.27, 1.8], [0, 2.18], [0.27, 1.8], [0.39, 1.38], [0.44, 0.9], [0.41, 0.42], [0.28, 0.07]]
    const shape = new THREE.Shape()
    hull.forEach(function (p, i) { if (i) shape.lineTo(p[0], p[1]); else shape.moveTo(p[0], p[1]) })
    const hole = new THREE.Path()
    inner.forEach(function (p, i) { if (i) hole.lineTo(p[0], p[1]); else hole.moveTo(p[0], p[1]) })
    shape.holes.push(hole)
    const ring = new THREE.ExtrudeGeometry(shape, { depth: BD, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 })
    mesh(root, ring, B.sea, [BX, 0.02, -1.58])
    const back = new THREE.Shape()
    hull.forEach(function (p, i) { if (i) back.lineTo(p[0] * 0.96, p[1]); else back.moveTo(p[0] * 0.96, p[1]) })
    mesh(root, new THREE.ExtrudeGeometry(back, { depth: 0.03, bevelEnabled: false }), B.white, [BX, 0.02, -1.585])
    // 搁板：宽度按船身里面的宽度
    const boards = [[0.07, 0.4], [0.6, 0.43], [1.12, 0.42], [1.58, 0.33]]
    boards.forEach(function (b) {
      kit.box(root, [b[1] * 2, 0.04, BD - 0.04], [BX, b[0], -1.38], B.drift, { r: 0.01 })
    })
    kit.books(root, [BX + 0.08, 0.11, -1.4], 4, [B.coral, B.sun, B.navy, B.aqua], { h: 0.3, d: 0.26 })
    kit.books(root, [BX - 0.38, 0.64, -1.4], 3, [B.sea, B.coral, B.white], { h: 0.32, d: 0.26 })
    kit.books(root, [BX + 0.12, 1.16, -1.4], 3, [B.navy, B.sun, B.coral], { h: 0.28, d: 0.26 })
    S('shelf', BX - 0.18, 0.11, -1.36, { deep: true, r: 0.16 })
    S('shelf', BX + 0.2, 0.64, -1.36, { r: 0.16 })
    S('shelf', BX - 0.18, 1.16, -1.36, { r: 0.16 })

    // —— 后墙：船舱圆窗 + 海图框 ——
    porthole(root, [-0.42, 1.62, -1.6], 0.25)
    // 一幅海上落日画：暖黄天、珊瑚色太阳、几道海浪
    const art = kit.group(root, [0.42, 1.28, -1.6], 0)
    kit.box(art, [0.66, 0.52, 0.04], [0, 0, 0.02], B.driftDark, { r: 0.01 })
    kit.box(art, [0.56, 0.42, 0.02], [0, 0.05, 0.045], '#FFF0BE', { r: 0.004, cast: false })
    kit.cyl(art, [0.09, 0.09, 0.012], [0.08, 0.27, 0.058], B.coral, { rot: [PI / 2, 0, 0], center: true, seg: 18, cast: false })
    kit.box(art, [0.56, 0.17, 0.012], [0, 0.05, 0.06], B.sea, { r: 0.004, cast: false, outline: false })
    kit.box(art, [0.56, 0.06, 0.012], [0, 0.05, 0.066], B.navy, { r: 0.004, cast: false, outline: false })
    for (let x = -0.2; x < 0.24; x += 0.13) arc(art, 0.04, 0.008, 0, PI, [x, 0.17, 0.068], B.white, { cast: false, outline: false })

    // —— 浮木书桌（后墙中间）——
    const DX = 0.0
    const DZ = -1.24
    kit.box(root, [1.38, 0.06, 0.62], [DX, 0.72, DZ], B.drift, { r: 0.025 })
    kit.box(root, [0.44, 0.2, 0.56], [DX + 0.42, 0.52, DZ], B.white, { r: 0.02 })
    kit.box(root, [0.38, 0.14, 0.02], [DX + 0.42, 0.55, DZ + 0.285], B.sea, { r: 0.01 })
    kit.sphere(root, 0.024, [DX + 0.42, 0.62, DZ + 0.3], B.sun, { seg: 8 })
    ;[[-0.62, -0.24], [0.62, -0.24], [-0.62, 0.24], [0.62, 0.24]].forEach(function (p) {
      kit.cyl(root, [0.035, 0.03, 0.72], [DX + p[0], 0, DZ + p[1]], B.driftDark, { seg: 10 })
    })
    rod(root, [DX - 0.62, 0.14, DZ], [DX + 0.62, 0.14, DZ], 0.022, B.driftDark, { seg: 8 })
    kit.plane(root, [0.5, 0.36], [DX - 0.22, 0.78, DZ + 0.02], B.seaLight, { thick: 0.008 })
    S('desk', DX - 0.43, 0.79, DZ + 0.04, { easy: true })
    S('desk', DX - 0.05, 0.79, DZ + 0.06)
    S('desk', DX + 0.4, 0.78, DZ + 0.06, { easy: true })

    // 藤编小转椅（侧对书桌）
    const ch = kit.group(root, [-0.72, 0, -0.68], -0.95)
    for (let k = 0; k < 4; k++) {
      const a = (k * PI) / 2 + PI / 4
      rod(ch, [Math.sin(a) * 0.2, 0.0, Math.cos(a) * 0.2], [Math.sin(a) * 0.05, 0.36, Math.cos(a) * 0.05], 0.02, B.rattanDark, { seg: 6 })
    }
    kit.cyl(ch, [0.24, 0.24, 0.08], [0, 0.36, 0], B.rattan, { seg: 20, r: 0.02 })
    kit.cyl(ch, [0.2, 0.2, 0.05], [0, 0.44, 0], B.coralLight, { seg: 20, r: 0.02 })
    arc(ch, 0.23, 0.035, PI * 1.08, PI * 0.84, [0, 0.72, 0], B.rattan, { rot: [-PI / 2, 0, 0] })
    ;[-0.8, 0, 0.8].forEach(function (a) {
      rod(ch, [Math.sin(a) * 0.22, 0.43, Math.cos(a) * 0.22], [Math.sin(a) * 0.23, 0.72, Math.cos(a) * 0.23], 0.018, B.rattanDark, { seg: 6 })
    })
    const cp = [-0.72, -0.68]
    S('chair', cp[0] + 0.03, 0.49, cp[1] - 0.03, { stand: true, r: 0.16 })

    // —— 右后角海图柜 + 灯塔模型 + 墙上舵轮 ——
    const MX = 1.46
    const MZ = -1.3
    kit.box(root, [0.92, 0.82, 0.5], [MX, 0.06, MZ], B.navy, { r: 0.03 })
    kit.box(root, [0.98, 0.05, 0.54], [MX, 0.88, MZ], B.drift, { r: 0.02 })
    ;[0.14, 0.32, 0.5, 0.68].forEach(function (y) {
      kit.box(root, [0.84, 0.15, 0.02], [MX, y, MZ + 0.255], B.sea, { r: 0.01 })
      kit.box(root, [0.16, 0.03, 0.03], [MX, y + 0.09, MZ + 0.27], B.sun, { r: 0.01 })
    })
    ;[[-0.4, -0.2], [0.4, -0.2], [-0.4, 0.2], [0.4, 0.2]].forEach(function (p) {
      kit.cyl(root, [0.035, 0.03, 0.06], [MX + p[0], 0, MZ + p[1]], B.driftDark, { seg: 8 })
    })
    lighthouse(root, [MX + 0.27, 0.93, MZ - 0.08], 0.6)
    S('cabinet', MX - 0.3, 0.93, MZ + 0.04, { easy: true })
    S('cabinet', MX + 0.05, 0.93, MZ + 0.08, { r: 0.16 })
    shipWheel(root, [MX, 1.72, -1.54], 0.3)

    // —— 中间：条纹沙滩折椅 + 脚凳 + 木箱边几，压在条纹地毯上 ——
    stripeRug(root, 1.9, 1.3, [0.25, 0.002, 0.45], B.white, B.navy, 4, { rot: 0.0 })
    const dc = kit.group(root, [0.15, 0, 0.35], 0.55)
    ;[-0.29, 0.29].forEach(function (x) {
      rod(dc, [x, 0, 0.42], [x, 0.95, -0.38], 0.025, B.driftDark, { seg: 8 })
      rod(dc, [x, 0, -0.32], [x, 0.5, 0.22], 0.025, B.driftDark, { seg: 8 })
      kit.box(dc, [0.05, 0.04, 0.42], [x, 0.5, 0.06], B.drift, { r: 0.012 })
    })
    rod(dc, [-0.3, 0.95, -0.38], [0.3, 0.95, -0.38], 0.025, B.driftDark, { seg: 8 })
    rod(dc, [-0.3, 0.34, 0.3], [0.3, 0.34, 0.3], 0.025, B.driftDark, { seg: 8 })
    // 帆布：从顶横杆垂到座横杆，竖条纹
    const sling = kit.group(dc, [0, 0.62, -0.06], 0)
    sling.rotation.x = -0.77
    const cols = [B.coral, B.white, B.sea, B.white, B.coral]
    cols.forEach(function (c, i) {
      kit.box(sling, [0.11, 0.86, 0.025], [-0.22 + i * 0.11, 0, 0], c, { center: true, r: 0.006, outline: i === 0 || i === 4 })
    })
    // 脚凳（绳编面）
    const fx = 0.75
    const fz = 0.95
    ;[[-0.15, -0.12], [0.15, -0.12], [-0.15, 0.12], [0.15, 0.12]].forEach(function (p) {
      kit.cyl(root, [0.025, 0.022, 0.28], [fx + p[0], 0, fz + p[1]], B.driftDark, { seg: 8 })
    })
    kit.box(root, [0.42, 0.06, 0.34], [fx, 0.28, fz], B.rope, { r: 0.025 })
    S('stool', fx, 0.34, fz, { easy: true, stand: true, r: 0.16 })
    // 木箱边几
    const kx = 1.48
    const kz = 0.25
    kit.box(root, [0.5, 0.48, 0.5], [kx, 0, kz], B.drift, { r: 0.02 })
    ;[0.1, 0.24, 0.38].forEach(function (y) {
      kit.box(root, [0.52, 0.02, 0.52], [kx, y, kz], B.driftDark, { r: 0, cast: false, outline: false })
    })
    kit.box(root, [0.56, 0.04, 0.56], [kx, 0.48, kz], B.driftDark, { r: 0.012 })
    S('table', kx, 0.52, kz, { r: 0.2 })

    // —— 左前：航海旧皮箱 ——
    const TX = -1.35
    const TZ = 0.78
    const tg = kit.group(root, [TX, 0, TZ], -0.25)
    kit.box(tg, [0.86, 0.42, 0.5], [0, 0.02, 0], B.navy, { r: 0.04 })
    kit.box(tg, [0.9, 0.08, 0.54], [0, 0.42, 0], B.sea, { r: 0.03 })
    ;[-0.28, 0.28].forEach(function (x) {
      kit.box(tg, [0.07, 0.5, 0.56], [x, 0.01, 0], B.rattanDark, { r: 0.012 })
    })
    kit.box(tg, [0.1, 0.1, 0.03], [0, 0.34, 0.265], B.sun, { r: 0.012 })
    kit.torus(tg, 0.06, 0.014, [-0.45, 0.28, 0], B.rope, { rot: [0, PI / 2, 0], cast: false })
    S('chest', TX - 0.18, 0.5, TZ - 0.06, { r: 0.18 })
    S('chest', TX + 0.2, 0.5, TZ + 0.04, { easy: true, r: 0.18 })

    // —— 右前：一筐卷起的海图 ——
    const QX = 1.62
    const QZ = 1.12
    kit.cyl(root, [0.2, 0.23, 0.36], [QX, 0, QZ], B.rattan, { seg: 16 })
    kit.torus(root, 0.23, 0.02, [QX, 0.36, QZ], B.rattanDark, { rot: [PI / 2, 0, 0], cast: false })
    ;[[-0.08, -0.08, 0.15], [0.1, -0.06, -0.1]].forEach(function (c, i) {
      kit.cyl(root, [0.035, 0.035, 0.62], [QX + c[0], 0.05, QZ + c[1]], i ? B.white : B.seaLight, { seg: 10, rot: [c[2], 0, -c[2]] })
    })
    S('basket', QX + 0.02, 0.32, QZ + 0.1, { deep: true, stand: true, r: 0.16 })

    // —— 地面空位 ——
    S('floor', -0.1, 0.02, -0.6, { deep: true })
    S('floor', 0.85, 0.02, -0.72, { deep: true })
    S('floor', -1.4, 0.02, -0.3)
    S('floor', -0.6, 0.02, 0.2, { easy: true })
    S('floor', -0.5, 0.02, 1.3)
    S('floor', 0.3, 0.02, 1.25)
    S('floor', -0.15, 0.03, 0.98)
    S('floor', -1.0, 0.02, 0.0)
    S('floor', -1.6, 0.02, 1.35)
    S('floor', 1.2, 0.02, 1.35)

    return spots
  },
}
