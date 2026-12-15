// 一栋连通的大房子（单层）：后墙和左墙是两面整墙，房间的家具区沿着这两面墙摆，中间是连通的大厅，
// 没有隔墙；前面和右边敞开（斜 45° 的 2.5D 剖面）。
// 所有房子共用这副骨架（7 个房间槽位的位置固定）；每栋房子（houses/*.js）给每个槽位一个房间文件、
// 外壳颜色和屋外风景。房间文件只管家具（见 kit.js 顶部的坐标约定）；墙在这里画，地板按房间的 style 画。
//
//   北墙(后墙) z=-4.8：厨房 客厅 书房 浴室（x 从左到右）
//   西墙(左墙) x=-8  ：卧室 童房（z 从后到前，整间转 90° 让“后墙”贴到左墙上）
//   中间 12.8×8 米是大厅
const kit = require('./kit')
const { houseById } = require('./houses/index')
const THREE = kit.THREE
const pal = kit.pal

const ROOM = { w: 4, d: 3.2, h: 2.8 }
const WALL = 0.14
const X0 = -8
const X1 = 8
const Z0 = -4.8
const Z1 = 6.4

// 房间槽位（每栋房子都一样）；放什么房间文件由房子定：house.rooms[槽位 id]
const LAYOUT = [
  { id: 'kitchen', pos: [-6, 0, -3.2], rot: 0, wall: 'north' },
  { id: 'living', pos: [-2, 0, -3.2], rot: 0, wall: 'north' },
  { id: 'study', pos: [2, 0, -3.2], rot: 0, wall: 'north' },
  { id: 'bath', pos: [6, 0, -3.2], rot: 0, wall: 'north' },
  { id: 'bedroom', pos: [-6.4, 0, 0.4], rot: Math.PI / 2, wall: 'west' },
  { id: 'kids', pos: [-6.4, 0, 4.4], rot: Math.PI / 2, wall: 'west' },
  { id: 'hall', pos: [1.6, 0, 2.4], rot: 0, wall: null },
]
LAYOUT.forEach(function (def, i) {
  def.index = i
})

const HOUSE = { x0: X0, x1: X1, z0: Z0, z1: Z1, w: X1 - X0, d: Z1 - Z0, h: ROOM.h }
// 镜头朝向（固定斜俯视；room3d 用同一组）
const YAW = 0.75
const PITCH = 0.6

function localToWorld(def, x, y, z) {
  const c = Math.cos(def.rot)
  const s = Math.sin(def.rot)
  return [def.pos[0] + x * c + z * s, def.pos[1] + y, def.pos[2] - x * s + z * c]
}

function buildFloor(root, style, w, d) {
  const kind = style.floorKind || 'wood'
  const c1 = style.floor
  const c2 = style.floor2 || style.floor
  if (kind === 'tile') {
    const n = Math.round(w / 0.5)
    const m = Math.round(d / 0.53)
    const tw = w / n
    const td = d / m
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < m; j++) {
        kit.box(root, [tw - 0.02, 0.04, td - 0.02], [-w / 2 + tw * (i + 0.5), -0.04, -d / 2 + td * (j + 0.5)],
          (i + j) % 2 ? c1 : c2, { r: 0, outline: false, cast: false })
      }
    }
    return
  }
  if (kind === 'wood') {
    const n = Math.round(w / 0.25)
    const pw = w / n
    for (let i = 0; i < n; i++) {
      kit.box(root, [pw - 0.012, 0.04, d], [-w / 2 + pw * (i + 0.5), -0.04, 0], i % 2 ? c1 : c2, { r: 0, outline: false, cast: false })
    }
    return
  }
  kit.box(root, [w, 0.04, d], [0, -0.04, 0], c1, { r: 0.01, cast: false })
}

// 单间预览（开发看图用）：后墙 + 左右墙，和整栋房子里的样子无关。
function buildMiniShell(root, style) {
  const wall = style.wall
  const trim = style.trim || pal.white
  kit.box(root, [ROOM.w, ROOM.h, WALL], [0, 0, -ROOM.d / 2 - WALL / 2], wall, { r: 0.012 })
  kit.box(root, [ROOM.w, 0.1, 0.05], [0, 0, -ROOM.d / 2 + 0.025], trim, { r: 0.008 })
  ;[-1, 1].forEach(function (side) {
    kit.box(root, [WALL, ROOM.h, ROOM.d + WALL], [side * (ROOM.w / 2 + WALL / 2), 0, -WALL / 2], wall, { r: 0.012 })
  })
  buildFloor(root, style, ROOM.w, ROOM.d)
}

// 两面整墙：按每个房间的墙色分段上色；踢脚线、墙裙、屋檐边。
function buildWalls(root, house) {
  const top = ROOM.h
  const shell = house.shell || {}
  LAYOUT.forEach(function (slot) {
    const def = { id: slot.id, pos: slot.pos, wall: slot.wall, index: slot.index, mod: house.rooms[slot.id] }
    if (def.wall === 'north') {
      const first = def.index === 0
      const w = ROOM.w + (first ? WALL : 0)
      const cx = def.pos[0] - (first ? WALL / 2 : 0)
      kit.box(root, [w, ROOM.h, WALL], [cx, 0, Z0 - WALL / 2], def.mod.style.wall, { r: 0.012 })
      kit.box(root, [ROOM.w, 0.1, 0.05], [def.pos[0], 0, Z0 + 0.025], def.mod.style.trim || pal.white, { r: 0.008 })
      if (def.mod.style.wainscot) {
        kit.box(root, [ROOM.w, def.mod.style.wainscotH || 0.9, 0.03], [def.pos[0], 0, Z0 + 0.015], def.mod.style.wainscot, { r: 0.006 })
      }
    } else if (def.wall === 'west') {
      kit.box(root, [WALL, ROOM.h, ROOM.w], [X0 - WALL / 2, 0, def.pos[2]], def.mod.style.wall, { r: 0.012 })
      kit.box(root, [0.05, 0.1, ROOM.w], [X0 + 0.025, 0, def.pos[2]], def.mod.style.trim || pal.white, { r: 0.008 })
    }
  })
  // 西墙靠后的那一段（厨房那一角）
  const k = house.rooms[LAYOUT[0].id].style
  kit.box(root, [WALL, ROOM.h, ROOM.d], [X0 - WALL / 2, 0, Z0 + ROOM.d / 2], k.wall, { r: 0.012 })
  kit.box(root, [0.05, 0.1, ROOM.d], [X0 + 0.025, 0, Z0 + ROOM.d / 2], k.trim || pal.white, { r: 0.008 })
  // 屋檐边，沿两面墙的顶
  const eave = shell.eave || pal.coral
  kit.box(root, [HOUSE.w + 0.5, 0.2, 0.4], [0, top - 0.04, Z0 - WALL - 0.1], eave, { r: 0.04, cast: false })
  kit.box(root, [0.4, 0.2, HOUSE.d + WALL + 0.4], [X0 - WALL - 0.1, top - 0.04, (Z0 + Z1) / 2 - WALL / 2], eave, { r: 0.04, cast: false })
}

// 地基板和前缘
function buildBase(root, house) {
  const shell = house.shell || {}
  const slabY = -0.22
  const w = HOUSE.w + WALL * 2
  const d = HOUSE.d + WALL
  const cz = (Z0 - WALL + Z1) / 2
  const edge = shell.edge || pal.woodLight
  kit.box(root, [w, 0.18, d], [0, slabY, cz], shell.base || '#FFF1DC', { r: 0.02, cast: false })
  kit.box(root, [w + 0.1, 0.14, 0.1], [0, slabY + 0.02, Z1 + 0.03], edge, { r: 0.02, cast: false })
  kit.box(root, [0.1, 0.14, d], [X1 + 0.03, slabY + 0.02, cz], edge, { r: 0.02, cast: false })
}

function worldSpot(def, s) {
  const p = localToWorld(def, s.x, s.y, s.z)
  return {
    room: def.id,
    kind: s.kind,
    ax: p[0],
    ay: p[1],
    az: p[2],
    open: s.open,
    deep: s.deep,
    easy: s.easy,
    stand: s.stand,
    r: s.r,
  }
}

// 只要位置、不要渲染（关卡生成用），结果按房子缓存。
// 每个位置除了坐标，还带着“放一件东西看不看得清”的几个数（抬高多少 lift、底下被挡 low、头顶空间 head、
// 露出多少 show / showLong、离邻位多远 gap）。这些要把房间搭一遍、再打几万条射线才量得出来，
// 电脑上 0.25 秒、手机上要卡一下，所以提前量好存成表（house.spotData，`node tools/build-spots.mjs` 生成，
// 改了房间文件或量法要重跑；world.test.js 会查表是不是最新的），运行时直接读表，不搭房间、不打射线。
// 表里一行一个位置：[房间槽位序号, kind, ax, ay（已抬高）, az, 标记位, r, lift, head, show, showLong, gap, 后空, 前空, 左空, 右空]
//   标记位：1 open，2 deep，4 easy，8 stand，16 low
const spotCache = {}
function collectSpots(houseId) {
  const house = houseById(houseId)
  if (spotCache[house.id]) return spotCache[house.id]
  // 没有表（开发中新加的房子）：现场量，慢
  const rows = house.spotData || measureRows(house)
  const out = rows.map(function (r) {
    const w = { room: LAYOUT[r[0]].id, kind: r[1], ax: r[2], ay: r[3], az: r[4], open: !!(r[5] & 1), deep: !!(r[5] & 2), easy: !!(r[5] & 4), stand: !!(r[5] & 8), r: r[6] }
    if (r[7]) w.lift = r[7]
    if (r[5] & 16) w.low = true
    w.head = r[8]
    w.show = r[9]
    w.showLong = r[10]
    w.gap = r[11]
    w.clear = [r[12], r[13], r[14], r[15]]
    return w
  })
  spotCache[house.id] = out
  return out
}

function eachRoom(house, fn) {
  LAYOUT.forEach(function (def) {
    const group = new THREE.Group()
    const mod = house.rooms[def.id]
    // 地板也要（量“脚下有没有东西托着”用）
    const size = mod.style.size
    buildFloor(group, mod.style, size ? size[0] : ROOM.w, size ? size[1] : ROOM.d)
    const local = mod.build(group, kit) || []
    fn(def, group, local)
  })
}

// 现场把每个位置量一遍，返回上面那张表（坐标保留 4 位小数，其余 3 位）
function measureRows(houseOrId) {
  const house = typeof houseOrId === 'string' ? houseById(houseOrId) : houseOrId
  const rows = []
  // “+ 0”：把 -0 变成 0（存成表以后读回来是 0，对不上）
  const r3 = function (n) { return Math.round(n * 1000) / 1000 + 0 }
  const r4 = function (n) { return Math.round(n * 10000) / 10000 + 0 }
  const meshesOf = function (group) {
    group.updateMatrixWorld(true)
    const list = []
    group.traverse(function (o) {
      if (!o.isMesh) return
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere()
      const c = o.geometry.boundingSphere.center.clone().applyMatrix4(o.matrixWorld)
      list.push({ mesh: o, c: c, r: o.geometry.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis() })
    })
    return list
  }
  // 两面墙也算进去：贴墙的位置上，细长的东西转个角度就会戳进墙里
  const walls = new THREE.Group()
  buildWalls(walls, house)
  const wallMeshes = meshesOf(walls)
  eachRoom(house, function (def, group, local) {
    group.position.set(def.pos[0], def.pos[1], def.pos[2])
    group.rotation.y = def.rot
    const meshes = meshesOf(group).concat(wallMeshes)
    // 这间房顺着墙的方向（细长的东西在窄位置上顺着它摆，见 room3d.prepViews）
    const wallAxis = new THREE.Vector3(Math.cos(def.rot), 0, -Math.sin(def.rot))
    const mine = local.map(function (s) {
      const w = worldSpot(def, s)
      w.base = w.ay
      // 只拿这个位置附近、和朝镜头那条走廊挨得着的网格来打射线（快很多）
      const near = nearSpot(w, meshes)
      liftSpot(w, near)
      w.head = headroom(w, near)
      w.show = showing(w, near, 0.3)
      // 细长的放不放得下：窄的都露不全就不用量了
      w.showLong = w.show >= 0.9 ? showing(w, near, 0.55, wallAxis) : 0
      w.clear = clearance(w, def.rot, near)
      return w
    }).filter(function (w) { return !w.dead })
    // 离同一层最近的邻位多远（物品放大时不能大过它，免得和邻居挤在一起）
    mine.forEach(function (w) {
      let gap = 9
      mine.forEach(function (o) {
        if (o === w || Math.abs(o.ay - w.ay) > 0.25) return
        gap = Math.min(gap, Math.hypot(o.ax - w.ax, o.az - w.az))
      })
      const bits = (w.open ? 1 : 0) | (w.deep ? 2 : 0) | (w.easy ? 4 : 0) | (w.stand ? 8 : 0) | (w.low ? 16 : 0)
      const lift = r3(w.ay - w.base)
      rows.push([def.index, w.kind, r4(w.ax), r4(w.base + lift), r4(w.az), bits, w.r, lift, r3(w.head), r3(w.show), r3(w.showLong), r3(gap)].concat(w.clear.map(r3)))
    })
  })
  return rows
}

// 3D 物品就坐在位置点上。liftSpot 把每个位置点对到实际的面上（埋在东西里的抬上来、悬着的落下去），
// 再从位置点朝镜头打几条射线：底下看不见的（篮子、浴缸、玩具箱里面，沙发背后的地板）记 low，关卡不把要找的东西放那儿。
const VIEW_DIR = new THREE.Vector3(Math.sin(YAW) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(YAW) * Math.cos(PITCH))
const SIDE = new THREE.Vector3(Math.cos(YAW), 0, -Math.sin(YAW))
const UP = new THREE.Vector3(0, 1, 0)
const liftRay = new THREE.Raycaster()
const liftHits = []
// 位置点周围 0.8 米、往上 1.3 米、再往镜头方向 3 米这一圈里可能挡事的网格
function nearSpot(s, meshes) {
  const o = new THREE.Vector3(s.ax, s.ay + 0.3, s.az)
  return meshes.filter(function (m) {
    const cx = m.c.x - o.x
    const cy = m.c.y - o.y
    const cz = m.c.z - o.z
    const t = Math.max(0, Math.min(3, cx * VIEW_DIR.x + cy * VIEW_DIR.y + cz * VIEW_DIR.z))
    const ex = cx - VIEW_DIR.x * t
    const ey = cy - VIEW_DIR.y * t
    const ez = cz - VIEW_DIR.z * t
    return Math.sqrt(ex * ex + ey * ey + ez * ez) <= m.r + 1.0
  })
}

// 射线 o + t·dir（0 ≤ t ≤ far）离包围球心够近的网格才求交（dir 是单位向量）
function blockedFrom(o, dir, far, meshes) {
  liftRay.set(o, dir)
  liftRay.far = far
  for (let i = 0; i < meshes.length; i++) {
    const m = meshes[i]
    const cx = m.c.x - o.x
    const cy = m.c.y - o.y
    const cz = m.c.z - o.z
    const t = Math.max(0, Math.min(far, cx * dir.x + cy * dir.y + cz * dir.z))
    const ex = cx - dir.x * t
    const ey = cy - dir.y * t
    const ez = cz - dir.z * t
    if (ex * ex + ey * ey + ez * ez > m.r * m.r) continue
    liftHits.length = 0
    m.mesh.raycast(liftRay, liftHits)
    if (liftHits.length) return true
  }
  return false
}
// 底面中心和前后左右 4 个点（一件东西大约 0.3 米见方），至少 4 个点看得见镜头
const AHEAD = new THREE.Vector3(Math.sin(YAW), 0, Math.cos(YAW))
const PROBES = [[0, 0], [-0.11, 0], [0.11, 0], [0, -0.09], [0, 0.09]]
// 从镜头那边往这个点打射线，半路撞到东西就算看不见（点埋在墙里、家具里也算看不见）
const BACK = VIEW_DIR.clone().negate()
const eyeSide = new THREE.Vector3()
function seenFrom(o, meshes) {
  eyeSide.copy(o).addScaledVector(VIEW_DIR, 3)
  return !blockedFrom(eyeSide, BACK, 2.995, meshes)
}
function bottomSeen(s, h, meshes) {
  let clear = 0
  const o = new THREE.Vector3()
  PROBES.forEach(function (p) {
    o.set(s.ax, s.ay + h + 0.02, s.az).addScaledVector(SIDE, p[0]).addScaledVector(AHEAD, p[1])
    if (seenFrom(o, meshes)) clear++
  })
  return clear >= 4
}
const DOWN = new THREE.Vector3(0, -1, 0)
// 一件东西放在这儿，从镜头看能露出多少（0~1）：拿一个 wide 宽（一般 0.3，细长的东西 0.55）× 0.2 深 × 最高 0.3 的方块代表物品，
// 朝镜头的正面 4×3 个点 + 顶面 3×2 个点往镜头方向打射线，没被家具挡住的比例。
// 要找的东西只放在露得全的位置（level.js 的 SHOW），玩家看得见完整的一件，而不是露个角。
function showing(s, meshes, wide, axis) {
  const across = axis || SIDE
  const h = Math.max(0.08, Math.min(0.3, s.head - 0.03))
  const o = new THREE.Vector3()
  let seen = 0
  let n = 0
  const probe = function () {
    n++
    if (seenFrom(o, meshes)) seen++
  }
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 3; j++) {
      o.set(s.ax, s.ay + 0.02 + (j / 2) * (h - 0.04), s.az).addScaledVector(across, ((i + 0.5) / 4 - 0.5) * wide).addScaledVector(AHEAD, 0.1)
      probe()
    }
  }
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 2; j++) {
      o.set(s.ax, s.ay + h, s.az).addScaledVector(across, ((i + 0.5) / 3 - 0.5) * wide).addScaledVector(AHEAD, ((j + 0.5) / 2 - 0.5) * 0.2)
      probe()
    }
  }
  return seen / n
}

// 头顶有多高的空（上一层隔板、桌面底下），中心和左右各量一下取最小，最多量 1.2 米
function headroom(s, meshes) {
  let best = 1.2
  const o = new THREE.Vector3()
  ;[-0.1, 0, 0.1].forEach(function (u) {
    o.set(s.ax, s.ay + 0.01, s.az).addScaledVector(SIDE, u)
    liftRay.set(o, UP)
    liftRay.far = best
    meshes.forEach(function (m) {
      if (m.c.distanceTo(o) > m.r + best) return
      liftHits.length = 0
      m.mesh.raycast(liftRay, liftHits)
      if (liftHits.length) best = Math.min(best, liftHits[0].distance)
    })
  })
  return best + 0.01
}
function liftSpot(s, meshes) {
  // 位置点埋在东西里（篮子里的填充块、浴缸水面比点高一点）：贴纸冒得出头，3D 模型会整个陷进去——先挪到那层面上
  liftRay.set(new THREE.Vector3(s.ax, s.ay + 0.14, s.az), DOWN)
  liftRay.far = 0.14
  let top = s.ay
  meshes.forEach(function (m) {
    if (m.c.distanceTo(liftRay.ray.origin) > m.r + 0.14) return
    liftHits.length = 0
    m.mesh.raycast(liftRay, liftHits)
    if (liftHits.length) top = Math.max(top, liftHits[0].point.y)
  })
  if (top > s.ay + 0.005) {
    s.lift = top - s.ay
    s.ay = top
  }
  // 位置点悬着（房间文件里写高了）：下面 5 厘米内没东西托着，就落到下面那个面上；下面 30 厘米都是空的 = 这个位置没法用（dead，不进表）
  // （正下方和旁边 2 厘米各探一下：木地板一条条之间有缝，正好探在缝里不能算悬空）
  let under = 0.32
  ;[[0, 0], [0.02, 0.02], [-0.02, 0.02], [0.02, -0.02]].forEach(function (d) {
    under = Math.min(under, rayDist(new THREE.Vector3(s.ax + d[0], s.ay + 0.02, s.az + d[1]), DOWN, 0.32, meshes))
  })
  if (under >= 0.32) s.dead = true
  else if (under > 0.07) s.ay -= under - 0.02
  // 底下从镜头看不见（篮子、浴缸、玩具箱里面，沙发背后的地板）：记 low，关卡不把要找的东西放这儿。
  // 以前试过把容器里的位置往上抬到看得见——可上面没东西托着，物品就悬在半空了，所以不抬
  if (!bottomSeen(s, 0, meshes)) s.low = true
}

// 这个位置四周有多大空（房间自己的前后左右，单位米，最多量 0.4）：每个方向取“撞到家具/墙有多远”和“台面往那边还有多宽”里小的。
// 物品按这个封顶大小、选朝向（room3d.prepViews），就不会戳进墙里、伸到台面外。返回 [后, 前, 左, 右]
const CLEAR_MAX = 0.4
function rayDist(o, dir, far, meshes) {
  liftRay.set(o, dir)
  liftRay.far = far
  let best = far
  for (let i = 0; i < meshes.length; i++) {
    const m = meshes[i]
    const cx = m.c.x - o.x
    const cy = m.c.y - o.y
    const cz = m.c.z - o.z
    const t = Math.max(0, Math.min(far, cx * dir.x + cy * dir.y + cz * dir.z))
    const ex = cx - dir.x * t
    const ey = cy - dir.y * t
    const ez = cz - dir.z * t
    if (ex * ex + ey * ey + ez * ez > m.r * m.r) continue
    liftHits.length = 0
    m.mesh.raycast(liftRay, liftHits)
    if (liftHits.length && liftHits[0].distance < best) best = liftHits[0].distance
  }
  return best
}
function clearance(s, rot, meshes) {
  const c = Math.cos(rot)
  const sn = Math.sin(rot)
  // 房间局部的 -z、+z、-x、+x 在世界里的方向（见 localToWorld）
  const dirs = [[-sn, -c], [sn, c], [-c, sn], [c, -sn]]
  const o = new THREE.Vector3()
  const d = new THREE.Vector3()
  return dirs.map(function (v) {
    d.set(v[0], 0, v[1])
    // 撞到东西有多远：贴着台面、稍高一点、再高一点各量一次（上面有隔板、桌面的，只量到它底下）
    let hit = CLEAR_MAX
    ;[0.05, 0.16, 0.3].forEach(function (h) {
      if (h > 0.05 && h > s.head - 0.04) return
      o.set(s.ax, s.ay + h, s.az)
      hit = Math.min(hit, rayDist(o, d, CLEAR_MAX, meshes))
    })
    // 台面往这边还有多宽：一步 4 厘米往外走，脚下 6 厘米内没东西了就是到边了（可以探出去 3 厘米）
    let edge = CLEAR_MAX
    for (let t = 0.04; t <= CLEAR_MAX; t += 0.04) {
      // 正下方和旁边 2 厘米各探一下：木地板一条条之间有 1 厘米的缝，正好探在缝里不能算“到边了”
      let held = false
      for (let k = 0; k < 3 && !held; k++) {
        const off = (k - 1) * 0.02
        o.set(s.ax + v[0] * t - v[1] * off, s.ay + 0.03, s.az + v[1] * t + v[0] * off)
        held = blockedFrom(o, DOWN, 0.09, meshes)
      }
      if (!held) {
        edge = t - 0.04 + 0.03
        break
      }
    }
    return Math.max(0, Math.min(hit - 0.01, edge))
  })
}

// 房间槽位（名字用房间类型的通用名：厨房、客厅…）
function roomList(houseId) {
  const house = houseById(houseId)
  return LAYOUT.map(function (def) {
    const c = localToWorld(def, 0, ROOM.h * 0.46, 0)
    return { id: def.id, name: house.rooms[def.id].name, index: def.index, center: c, wall: def.wall }
  })
}

// 建房子分成一步一步（外壳 + 屋外风景一步，每个房间一步）：手机上整栋一口气建完要卡一下，
// 一帧做一步就只是连着几帧稍慢（view.js 的 beginHouse / stepHouse）。返回 { id, root, rooms, spots, bounds, steps }，
// steps 里的函数按顺序各调一次，房子就建完了。
function planHouse(only, hooks, houseId) {
  const house = houseById(houseId)
  const root = new THREE.Group()
  const rooms = []
  const spots = []
  const steps = []

  steps.push(function () {
    const shell = new THREE.Group()
    root.add(shell)
    if (!only) {
      buildWalls(shell, house)
      buildBase(shell, house)
    } else {
      kit.box(shell, [ROOM.w + 1, 0.3, ROOM.d + 1], [0, -0.34, 0], '#7ED86C', { r: 0.08 })
    }
    kit.bake(shell)
  })
  if (!only && house.scenery) {
    steps.push(function () {
      const outside = new THREE.Group()
      root.add(outside)
      house.scenery(outside, HOUSE)
      kit.bake(outside)
    })
  }

  LAYOUT.forEach(function (def) {
    if (only && only !== def.id) return
    steps.push(function () {
      const mod = house.rooms[def.id]
      const group = new THREE.Group()
      if (!only) {
        group.position.set(def.pos[0], def.pos[1], def.pos[2])
        group.rotation.y = def.rot
      }
      group.name = def.id
      root.add(group)
      const size = mod.style.size
      if (only) {
        if (def.wall) buildMiniShell(group, mod.style)
        else buildFloor(group, mod.style, size[0], size[1])
      } else {
        buildFloor(group, mod.style, size ? size[0] : ROOM.w, size ? size[1] : ROOM.d)
      }
      const local = mod.build(group, kit) || []
      if (hooks && hooks.beforeBake) hooks.beforeBake(def, group, local)
      kit.bake(group)
      local.forEach(function (s) { spots.push(only ? Object.assign(worldSpot({ id: def.id, pos: [0, 0, 0], rot: 0 }, s)) : worldSpot(def, s)) })
      rooms.push({
        id: def.id,
        name: mod.name,
        index: def.index,
        center: only ? [0, ROOM.h * 0.46, 0] : localToWorld(def, 0, ROOM.h * 0.46, 0),
        count: local.length,
      })
    })
  })
  return {
    id: house.id,
    root: root,
    rooms: rooms,
    spots: spots,
    bounds: { x0: X0, x1: X1, y0: 0, y1: HOUSE.h, z0: Z0, z1: Z1 },
    steps: steps,
  }
}

// only: 只建某一间（开发看图用，用单间小外壳）。houseId：哪栋（默认第一栋）。返回 { id, root, rooms, spots, bounds }
function buildHouse(only, hooks, houseId) {
  const plan = planHouse(only, hooks, houseId)
  plan.steps.forEach(function (step) { step() })
  plan.steps = []
  return plan
}

module.exports = { buildHouse, planHouse, buildFloor, collectSpots, measureRows, roomList, ROOM, HOUSE, LAYOUT, localToWorld, YAW, PITCH, WALL }
