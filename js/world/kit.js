// 3D 积木工具箱：房间文件只用这里的函数搭家具，保证整栋房子风格统一。
// 画风：黏土小模型。圆润的色块 + 柔和的明暗（MeshStandard，哑光）+ 细墨线描边（bake 时自动给每个网格加）。
// 颜色要饱和、明快、糖果色；别用写实的灰脏色。
//
// 坐标约定（房间局部坐标，单位≈米）：
//   x 向右，y 向上，z 朝玩家。地板表面 y=0；房间 x∈[-2,2]，z∈[-1.6,1.6]，高 y∈[0,2.8]。
//   后墙在 z=-1.6（墙面朝 +z），左右墙在 x=±2，正面(z=+1.6)和顶面是敞开的（娃娃屋剖面）。
//   房间文件不要画地板/墙/天花板，house.js 会按 style 画；只摆家具和墙面装饰。
//
// 所有“位置”参数：
//   box / cyl / cone / lathe …… 用“底面中心”（想用中心就传 {center:true}）
//   sphere / torus / disc …… 用“中心”
// 颜色传 '#RRGGBB' 字符串或 kit.pal.xxx；同色同参数材质自动复用。
// 家具摆完调用 kit.bake(root) 合并网格（house.js 统一调用，房间文件无需关心）。
const THREE = require('./vendor-three')

const pal = {
  ink: '#3A2A22',
  paper: '#FFF8EE',
  cream: '#F7EBDD',
  white: '#FFFFFF',
  wood: '#E2A862',
  woodLight: '#F2CB8E',
  woodDark: '#B9773C',
  walnut: '#8C5A2B',
  coral: '#FF6F82',
  rose: '#FFB3BE',
  sky: '#7ED4FF',
  skyLight: '#CDEEFF',
  butter: '#FFE56A',
  moss: '#4CC77F',
  mint: '#B8F0CF',
  amber: '#FF9A4A',
  lilac: '#CDB8FF',
  navy: '#5B6FB5',
  gray: '#D3CCC4',
  grayDark: '#8C847B',
}

const matCache = {}
const plainClay = new WeakSet()
function mat(color, o) {
  if (color && color.isMaterial) return color
  const opt = o || {}
  const key = [color, opt.emissive, opt.opacity, opt.double ? 1 : 0].join('|')
  if (matCache[key]) return matCache[key]
  // 哑光黏土：粗糙度高、不带金属感，明暗过渡柔和（之前三档色阶的卡通明暗看着平、像色块）
  const params = { color: color || '#FFFFFF', roughness: 0.69, metalness: 0 }
  if (opt.emissive) {
    params.emissive = opt.emissive
    params.emissiveIntensity = opt.emissiveIntensity == null ? 0.9 : opt.emissiveIntensity
  }
  if (opt.opacity != null && opt.opacity < 1) {
    params.transparent = true
    params.opacity = opt.opacity
  }
  if (opt.double) params.side = THREE.DoubleSide
  const m = new THREE.MeshStandardMaterial(params)
  if (!opt.emissive && !opt.double && !params.transparent) plainClay.add(m)
  matCache[key] = m
  return m
}

// 墨线：把网格沿平滑法线外扩一圈，背面涂墨色。线宽随距离变，屏幕上粗细基本不变。
// thin（物品模型用）：物品只有 30 厘米大，零件才一两厘米粗，用家具那么粗的线（镜头拉远时有一厘米多）
// 细零件会糊成一团黑、边上全是黑刺。物品的线细一半多，拉远了也封顶。
const outlineMats = {}
function outlineMat(thin) {
  const key = thin ? 'thin' : 'bold'
  if (outlineMats[key]) return outlineMats[key]
  const m = new THREE.MeshBasicMaterial({ color: '#60403B', side: THREE.BackSide })
  const width = thin ? 'clamp( -omv.z, 3.0, 12.0 ) * 0.00048' : 'clamp( -omv.z, 3.0, 26.0 ) * 0.00092'
  m.onBeforeCompile = function (shader) {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      'vec3 transformed = vec3( position );\n' +
      'vec4 omv = modelViewMatrix * vec4( position, 1.0 );\n' +
      'transformed += normalize( normal ) * ( ' + width + ' );'
    )
  }
  m.customProgramCacheKey = function () { return 'ink-' + key }
  outlineMats[key] = m
  return m
}

// 同位置顶点的法线取平均，外扩时不会在棱角处裂开。grid = 每米分多少格算“同位置”（家具 200 = 5 毫米；物品零件小，用 2000 = 半毫米）
function smoothOutline(geo, grid) {
  const G = grid || 200
  const pos = geo.attributes.position
  const nor = geo.attributes.normal
  const acc = new Map()
  const keyOf = function (i) {
    const x = Math.round(pos.getX(i) * G) + 32768
    const y = Math.round(pos.getY(i) * G) + 32768
    const z = Math.round(pos.getZ(i) * G) + 32768
    return (x * 65536 + y) * 65536 + z
  }
  for (let i = 0; i < pos.count; i++) {
    const k = keyOf(i)
    let a = acc.get(k)
    if (!a) {
      a = [0, 0, 0]
      acc.set(k, a)
    }
    a[0] += nor.getX(i)
    a[1] += nor.getY(i)
    a[2] += nor.getZ(i)
  }
  const out = new Float32Array(pos.count * 3)
  for (let i = 0; i < pos.count; i++) {
    const a = acc.get(keyOf(i))
    const len = Math.hypot(a[0], a[1], a[2]) || 1
    out[i * 3] = a[0] / len
    out[i * 3 + 1] = a[1] / len
    out[i * 3 + 2] = a[2] / len
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', pos)
  g.setAttribute('normal', new THREE.Float32BufferAttribute(out, 3))
  return g
}

// 精细度：物品模型只有 30 厘米大，用不着家具那么多段数。withDetail(0.75, fn) 期间，圆柱 / 球 / 旋转体 / 圆环的段数都乘这个数
// （最少 6 段），三角形少三四成，手机上画得快、加载也快，缩小了看不出差别。家具不受影响（默认 1）。
let detail = 1
function withDetail(k, fn) {
  const old = detail
  detail = k
  try {
    return fn()
  } finally {
    detail = old
  }
}
function segs(n) {
  return detail === 1 ? n : Math.max(6, Math.round(n * detail))
}

const geoCache = {}
function cached(key, make) {
  if (!geoCache[key]) geoCache[key] = make()
  return geoCache[key]
}

function finish(mesh, parent, pos, o) {
  const opt = o || {}
  mesh.position.set(pos[0], pos[1], pos[2])
  const rot = opt.rot
  if (typeof rot === 'number') mesh.rotation.y = rot
  else if (rot) mesh.rotation.set(rot[0] || 0, rot[1] || 0, rot[2] || 0)
  if (opt.scale) mesh.scale.set(opt.scale[0], opt.scale[1], opt.scale[2])
  mesh.castShadow = opt.cast !== false
  mesh.receiveShadow = opt.recv !== false
  if (opt.noBake) mesh.userData.noBake = true
  if (opt.outline === false) mesh.userData.noOutline = true
  if (opt.name) mesh.name = opt.name
  parent.add(mesh)
  return mesh
}

// 圆角盒。size=[宽,高,深]，pos=底面中心。o.r 圆角半径（默认 min(0.03, 最小边/4)），r:0 为直角。
function box(parent, size, pos, color, o) {
  const opt = o || {}
  const w = size[0]
  const h = size[1]
  const d = size[2]
  const r = opt.r == null ? Math.min(0.03, Math.min(w, h, d) / 4) : Math.min(opt.r, Math.min(w, h, d) / 2 - 0.001)
  const geo = cached(['box', w, h, d, r].join(','), function () {
    return r > 0.004 ? new THREE.RoundedBoxGeometry(w, h, d, 1, r) : new THREE.BoxGeometry(w, h, d)
  })
  const y = opt.center ? pos[1] : pos[1] + h / 2
  return finish(new THREE.Mesh(geo, mat(color, opt)), parent, [pos[0], y, pos[2]], opt)
}

// 圆柱/圆台。dims=[底半径,顶半径,高]，pos=底面中心。
function cyl(parent, dims, pos, color, o) {
  const opt = o || {}
  const seg = segs(opt.seg || 36)
  const geo = cached(['cyl', dims[0], dims[1], dims[2], seg].join(','), function () {
    return new THREE.CylinderGeometry(dims[1], dims[0], dims[2], seg)
  })
  const y = opt.center ? pos[1] : pos[1] + dims[2] / 2
  return finish(new THREE.Mesh(geo, mat(color, opt)), parent, [pos[0], y, pos[2]], opt)
}

// 球/椭球。pos=球心；o.scale=[sx,sy,sz] 压扁拉长。
function sphere(parent, r, pos, color, o) {
  const opt = o || {}
  const seg = segs(opt.seg || 24)
  const geo = cached(['sph', r, seg].join(','), function () {
    return new THREE.SphereGeometry(r, seg, Math.max(8, Math.round(seg * 0.7)))
  })
  return finish(new THREE.Mesh(geo, mat(color, opt)), parent, pos, opt)
}

function cone(parent, r, h, pos, color, o) {
  return cyl(parent, [r, 0.0001, h], pos, color, o)
}

// 圆环。pos=圆心；默认立在 xy 平面（朝 +z），o.rot=[Math.PI/2,0,0] 躺平。
function torus(parent, r, tube, pos, color, o) {
  const opt = o || {}
  const ts = segs(10)
  const rs = segs(28)
  const geo = cached(['tor', r, tube, ts, rs].join(','), function () {
    return new THREE.TorusGeometry(r, tube, ts, rs)
  })
  return finish(new THREE.Mesh(geo, mat(color, opt)), parent, pos, opt)
}

// 水平薄片（地毯、桌垫）。dims=[宽,深]，pos=底面中心，高度 pos[1]；o.round:true 为椭圆。
// 贴地薄片不用外扩描边（几层地毯叠在一起，描边会互相穿插断成虚线），改成在下面垫一圈稍大的墨色边。
// o.outline:false = 连墨色边也不要；o.outline:true = 照旧用外扩描边。
const RIM = 0.02
function plane(parent, dims, pos, color, o) {
  const opt = o || {}
  const t = opt.thick || 0.012
  const rim = opt.outline == null
  const flat = Object.assign({}, opt, { outline: opt.outline === true })
  if (opt.round) {
    if (rim) {
      const w = dims[0] + RIM * 2
      cyl(parent, [w / 2, w / 2, t - 0.002], pos, pal.ink, { scale: [1, 1, (dims[1] + RIM * 2) / w], cast: false, seg: 36, outline: false })
    }
    return cyl(parent, [dims[0] / 2, dims[0] / 2, t], pos, color, Object.assign(flat, {
      scale: [1, 1, dims[1] / dims[0]],
      cast: false,
      seg: 36,
    }))
  }
  if (rim) box(parent, [dims[0] + RIM * 2, t - 0.002, dims[1] + RIM * 2], pos, pal.ink, { r: (opt.r == null ? 0.004 : opt.r) + RIM, cast: false, outline: false, rot: opt.rot })
  return box(parent, [dims[0], t, dims[1]], pos, color, Object.assign({ r: 0.004, cast: false }, flat))
}

// 贴墙的竖直薄片（画、招贴）。dims=[宽,高]，pos=底边中心；默认面朝 +z（贴后墙）；o.rot 转向。
function panel(parent, dims, pos, color, o) {
  const opt = o || {}
  return box(parent, [dims[0], dims[1], opt.thick || 0.025], pos, color, Object.assign({ r: 0.004 }, opt))
}

// 旋转体（花瓶、台灯座、杯子）。profile=[[半径,高度],…] 从下往上，pos=底面中心。
function lathe(parent, profile, pos, color, o) {
  const opt = o || {}
  const pts = profile.map(function (p) { return new THREE.Vector2(p[0], p[1]) })
  const lseg = segs(opt.seg || 24)
  const geo = cached('lathe' + JSON.stringify(profile) + lseg, function () {
    return new THREE.LatheGeometry(pts, lseg)
  })
  return finish(new THREE.Mesh(geo, mat(color, Object.assign({ double: true }, opt))), parent, pos, opt)
}

// 挤出：outline=[[x,y],…] 平面轮廓（逆时针），沿 z 拉出 depth；pos=轮廓原点。
function extrude(parent, outline, depth, pos, color, o) {
  const opt = o || {}
  const shape = new THREE.Shape()
  outline.forEach(function (p, i) {
    if (i === 0) shape.moveTo(p[0], p[1])
    else shape.lineTo(p[0], p[1])
  })
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: depth,
    bevelEnabled: opt.bevel !== false,
    bevelSize: 0.015,
    bevelThickness: 0.015,
    bevelSegments: 1,
  })
  return finish(new THREE.Mesh(geo, mat(color, opt)), parent, pos, opt)
}

function group(parent, pos, rotY) {
  const g = new THREE.Group()
  const p = pos || [0, 0, 0]
  g.position.set(p[0], p[1], p[2])
  g.rotation.y = rotY || 0
  parent.add(g)
  return g
}

// 登记“可摆物品的位置”。list 是房间 build 返回的数组。
// kind: 家具类型名，随便起（shelf / sofa / table / bed / floor …），关卡按它分配。
// pos=[x,y,z] 房间局部坐标，y 为物品底部所在的表面高度（别让物品陷进家具）。
// opts.open 默认 true：能直接看到；false 表示在抽屉/柜里（暂不用）。
// opts.deep：藏得深（被家具挡一半、在角落）；opts.easy：开局一眼能看到。
// opts.r：这个位置周围的空地半径（默认 0.2），物品之间间距 ≥ 两者 r 之和。
// opts.stand：这里放不下平躺的东西（台面太窄/紧挨家具），能平放的物品到这儿也立着。
function spot(list, kind, pos, opts) {
  const o = opts || {}
  list.push({
    kind: kind,
    x: pos[0],
    y: pos[1],
    z: pos[2],
    open: o.open !== false,
    deep: !!o.deep,
    easy: !!o.easy,
    stand: !!o.stand,
    r: o.r == null ? 0.2 : o.r,
  })
}

// 常用小件，各房间共用，风格统一 -----------------------------------------

// 一排书。pos=书架这一格的左下角中心，n 本，沿 x 排开，总宽 ≈ n*0.075。
function books(parent, pos, n, palette, o) {
  const opt = o || {}
  const colors = palette || [pal.coral, pal.sky, pal.butter, pal.moss, pal.lilac, pal.amber]
  let x = pos[0]
  for (let i = 0; i < n; i++) {
    const w = 0.05 + ((i * 37) % 5) * 0.008
    const h = (opt.h || 0.26) - ((i * 53) % 4) * 0.02
    box(parent, [w, h, opt.d || 0.2], [x + w / 2, pos[1], pos[2]], colors[(i + (opt.shift || 0)) % colors.length], { r: 0.006 })
    x += w + 0.004
  }
  return x - pos[0]
}

// 盆栽。pos=盆底中心，h=整体高度。
function plant(parent, pos, h, o) {
  const opt = o || {}
  const s = h || 0.8
  const potH = s * 0.32
  const potR = s * 0.17
  cyl(parent, [potR * 0.75, potR, potH], pos, opt.pot || pal.amber, { r: 0.01 })
  cyl(parent, [potR * 0.95, potR * 0.95, 0.02], [pos[0], pos[1] + potH, pos[2]], '#6B4A32', { cast: false })
  const g1 = opt.leaf || pal.moss
  const g2 = opt.leaf2 || '#7BDDA0'
  sphere(parent, s * 0.22, [pos[0], pos[1] + potH + s * 0.3, pos[2]], g1, { scale: [1, 1.1, 1] })
  sphere(parent, s * 0.17, [pos[0] + s * 0.14, pos[1] + potH + s * 0.22, pos[2] + s * 0.03], g2)
  sphere(parent, s * 0.15, [pos[0] - s * 0.13, pos[1] + potH + s * 0.24, pos[2] - s * 0.02], g1)
  sphere(parent, s * 0.13, [pos[0] + s * 0.02, pos[1] + potH + s * 0.46, pos[2] + s * 0.02], g2)
}

// 窗（贴后墙或侧墙）。pos=窗洞下沿中心，w×h；facing 'back' 贴后墙(+z 面)，'left'/'right' 贴侧墙。
// 玻璃发淡蓝光，外框木色，加窗台。
function windowPane(parent, pos, w, h, facing, o) {
  const opt = o || {}
  const rotY = facing === 'left' ? Math.PI / 2 : facing === 'right' ? -Math.PI / 2 : 0
  const g = group(parent, pos, rotY)
  const frame = opt.frame || pal.white
  box(g, [w, h, 0.03], [0, 0, 0.02], pal.skyLight, { r: 0.004, emissive: '#9FDCFF', emissiveIntensity: 0.55, cast: false })
  const t = 0.07
  box(g, [w + t * 2, t, 0.09], [0, h, 0.02], frame)
  box(g, [w + t * 2, t, 0.09], [0, -t, 0.02], frame)
  box(g, [t, h, 0.09], [-w / 2 - t / 2, 0, 0.02], frame)
  box(g, [t, h, 0.09], [w / 2 + t / 2, 0, 0.02], frame)
  box(g, [0.04, h, 0.07], [0, 0, 0.04], frame)
  box(g, [w, 0.04, 0.07], [0, h / 2, 0.04], frame)
  box(g, [w + 0.24, 0.05, 0.2], [0, -t - 0.04, 0.1], frame)
  return g
}

// 相框/画。pos=底边中心，贴后墙。
function picture(parent, pos, w, h, color, o) {
  const opt = o || {}
  const g = group(parent, pos, opt.rotY || 0)
  box(g, [w, h, 0.04], [0, 0, 0.02], opt.frame || pal.woodDark, { r: 0.008 })
  box(g, [w - 0.1, h - 0.1, 0.02], [0, 0.05, 0.045], color || pal.skyLight, { r: 0.004, cast: false })
  if (opt.motif) {
    sphere(g, Math.min(w, h) * 0.16, [-w * 0.12, h * 0.62, 0.065], opt.motif, { scale: [1, 1, 0.2], cast: false })
    box(g, [w * 0.55, h * 0.22, 0.02], [0, h * 0.2, 0.06], opt.motif2 || pal.moss, { r: 0.004, cast: false })
  }
  return g
}

// 合并网格：同材质的 Mesh 合成一个，降低绘制次数。house.js 调用。opts.item：物品模型（墨线细、法线合并得细）
function bake(root, opts) {
  opts = opts || {}
  const buckets = {}
  const meshes = []
  let inv
  if (opts.parts) {
    for (const child of root.children) {
      if (child.isGroup) bake(child, opts)
      else if (child.isMesh && !child.userData.noBake) meshes.push(child)
    }
    if (!meshes.length) return root
  } else {
    root.updateMatrixWorld(true)
    inv = new THREE.Matrix4().copy(root.matrixWorld).invert()
    root.traverse(function (o) {
      if (o.isMesh && !o.userData.noBake) meshes.push(o)
    })
  }
  const tmp = new THREE.Matrix4()
  meshes.forEach(function (m) {
    let geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
    Object.keys(geo.attributes).forEach(function (name) {
      if (name !== 'position' && name !== 'normal' && name !== 'uv') geo.deleteAttribute(name)
    })
    if (!geo.attributes.uv) {
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2))
    }
    if (opts.parts) {
      m.updateMatrix()
      geo.applyMatrix4(m.matrix)
    } else {
      tmp.multiplyMatrices(inv, m.matrixWorld)
      geo.applyMatrix4(tmp)
    }
    const line = m.userData.noOutline ? 'n' : 'o'
    const key = m.material.uuid + (m.castShadow ? 'c' : '-') + (m.receiveShadow ? 'r' : '-') + line
    if (!buckets[key]) buckets[key] = { material: m.material, cast: m.castShadow, recv: m.receiveShadow, line: line === 'o', geos: [] }
    buckets[key].geos.push(geo)
    if (m.parent) m.parent.remove(m)
  })
  const inkGeos = []
  Object.keys(buckets).forEach(function (key) {
    const b = buckets[key]
    const merged = THREE.mergeGeometries(b.geos, false)
    b.geos.forEach(function (g) { g.dispose() })
    const mesh = new THREE.Mesh(merged, b.material)
    mesh.castShadow = b.cast
    mesh.receiveShadow = b.recv
    mesh.userData.baked = true
    root.add(mesh)
    if (b.line && opts.outline !== false) inkGeos.push(smoothOutline(merged, opts.item ? 2000 : 200))
  })
  // 所有描边合成一个网格（同一个墨线材质），绘制次数从几十次降到 1 次
  if (inkGeos.length) {
    const ink = new THREE.Mesh(THREE.mergeGeometries(inkGeos, false), outlineMat(opts.item))
    inkGeos.forEach(function (g) { g.dispose() })
    ink.castShadow = false
    ink.receiveShadow = false
    ink.userData.baked = true
    ink.userData.ink = true
    root.add(ink)
  }
  if (opts.parts) batchStatic(root)
  return root
}

// 只在普通房间烘焙完、描边已经生成后，合并只差颜色的小网格。大网格单独保留，
// 让近景仍能剔除画面外的部分，也限制分步建房时一次复制的顶点量。
const BATCH_VERTEX_LIMIT = 16384
const clayColors = mat('#FFFFFF').clone()
clayColors.vertexColors = true
// 限于 mat 创建的普通黏土。逐项核对开关、数值和原本为空的贴图槽，避免合并后来定制过的材质。
const claySettings = Object.keys(clayColors).filter(function (key) {
  return key !== 'uuid' && key !== 'vertexColors' && (clayColors[key] === null || typeof clayColors[key] !== 'object')
})
function canBatch(m) {
  if (!plainClay.has(m) || m.vertexColors || m.onBeforeCompile !== clayColors.onBeforeCompile) return false
  if (m.emissive.r || m.emissive.g || m.emissive.b) return false
  const c = m.color
  if (Math.min(c.r, c.g, c.b) < 0 || Math.max(c.r, c.g, c.b) > 1) return false
  return claySettings.every(function (key) { return m[key] === clayColors[key] })
}

function batchStatic(group) {
  const buckets = [[], [], [], []]
  group.children.forEach(function (mesh) {
    if (!mesh.isMesh || !mesh.userData.baked || mesh.userData.ink || !canBatch(mesh.material)) return
    const geo = mesh.geometry
    if (geo.index || !geo.attributes.normal || geo.attributes.position.count > BATCH_VERTEX_LIMIT) return
    buckets[(mesh.castShadow ? 1 : 0) + (mesh.receiveShadow ? 2 : 0)].push(mesh)
  })
  buckets.forEach(function (list) {
    if (list.length < 2) return
    const count = list.reduce(function (n, m) { return n + m.geometry.attributes.position.count }, 0)
    const positions = new Float32Array(count * 3)
    const normals = new Float32Array(count * 3)
    // 归一化 RGBA16，按 8 字节对齐，正好替换无贴图材质用不到的两个浮点 UV。
    const colors = new Uint16Array(count * 4)
    let vertex = 0
    list.forEach(function (mesh) {
      const attrs = mesh.geometry.attributes
      positions.set(attrs.position.array, vertex * 3)
      normals.set(attrs.normal.array, vertex * 3)
      const color = mesh.material.color
      const r = Math.round(color.r * 65535)
      const g = Math.round(color.g * 65535)
      const b = Math.round(color.b * 65535)
      const end = vertex + attrs.position.count
      for (; vertex < end; vertex++) {
        const offset = vertex * 4
        colors[offset] = r
        colors[offset + 1] = g
        colors[offset + 2] = b
        colors[offset + 3] = 65535
      }
    })
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3))
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 4, true))
    geometry.computeBoundingBox() // 合并后包围球变大，点选射线先用包围盒排除无关家具
    const mesh = new THREE.Mesh(geometry, clayColors)
    mesh.castShadow = list[0].castShadow
    mesh.receiveShadow = list[0].receiveShadow
    mesh.userData.baked = true
    list.forEach(function (source) {
      group.remove(source)
      source.geometry.dispose()
    })
    group.add(mesh)
  })
}

module.exports = {
  THREE, pal, mat, batchStatic,
  box, cyl, sphere, cone, torus, plane, panel, lathe, extrude, group,
  spot, books, plant, windowPane, picture, bake, withDetail,
}
