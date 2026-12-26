// 3D 房子（所有模式共用）：对 play.js / level.js 暴露一层薄接口，真正的 3D 在 world/。
// 一栋连通的大房子，镜头固定斜 45° 俯视（2.5D），手指上下左右滑动看各处。
// 相机 cam = { tx,ty,tz（看向的点）, yaw, pitch, dist, aspect }：
//   yaw/pitch 固定；一根手指拖动 = 在地面上平移；双指 = 缩放 + 平移；滚轮 = 缩放，触控板横竖滑 = 平移。
const { createView, fitDist, FOV, itemScale, jitterOf } = require('./world/view')
const { collectSpots, roomList, HOUSE, YAW, PITCH, LAYOUT } = require('./world/house')
const { isLong, dimsOf, fitItem } = require('./world/models/index')
const { HOUSES } = require('./world/houses/index')
const DEFAULT_HOUSE = HOUSES[0].id
const { itemById, poseFor } = require('./game/items')
const THREE = require('./world/kit').THREE

const ROOMS = roomList()
const TAN_HALF_FOV = Math.tan((FOV * Math.PI) / 360)
const CX = (HOUSE.x0 + HOUSE.x1) / 2
const CZ = (HOUSE.z0 + HOUSE.z1) / 2
// 镜头最近距离：再近镜头就低于墙顶、会被身边的家具糊满屏（镜头高度 ≥ 0.3 + 4.8×sin(0.6) ≈ 3 米 > 墙高 2.8）
const NEAR_DIST = 4.8
// 单间视角：目标点往房间前沿挪 1.3 米、高 1 米，镜头再近一点（ROOM_DIST），后墙顶贴着画框上沿，
// 窄屏上墙外的草地树冠从约 14% 降到约 6%（tools 里 fixP 的 frame2.js 量过），多出来的下半屏是房间前沿和大厅
const ROOM_FRONT = 1.3
const ROOM_TY = 1.0
const ROOM_DIST = 0.95
// 拖到后墙/左墙那一侧时，墙顶最多到画面这个高度（NDC，1 = 上沿）：再往后拖就停住，不让墙外草地占半屏
const BACK_TOP = 0.86
// 全屋取景：房子实际外框（含屋檐和地基）四周再留 1 米
const FRAME_BOX = {
  x0: HOUSE.x0 - 0.45 - 1,
  x1: HOUSE.x1 + 0.2 + 1,
  z0: HOUSE.z0 - 0.5 - 1,
  z1: HOUSE.z1 + 0.15 + 1,
  y0: -0.3,
  y1: 3.0,
}
// 拖动时画面中心离房子边留的余量
const EDGE = 0.3

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

function lerp(a, b, t) {
  return a + (b - a) * t
}

// 不画图、只做投影的相机（取景计算、判断位置在不在开局画面里）
const probe = new THREE.PerspectiveCamera(FOV, 1, 0.5, 140)
const pv = new THREE.Vector3()
function aimProbe(cam, aspect) {
  const cp = Math.cos(cam.pitch)
  probe.aspect = aspect
  probe.updateProjectionMatrix()
  probe.position.set(
    cam.tx + cam.dist * Math.sin(cam.yaw) * cp,
    cam.ty + cam.dist * Math.sin(cam.pitch),
    cam.tz + cam.dist * Math.cos(cam.yaw) * cp
  )
  probe.lookAt(cam.tx, cam.ty, cam.tz)
  probe.updateMatrixWorld(true)
}

// 全屋视角：把房子外框 +1 米边距正好装进画面、居中。返回 { tx, tz, dist }
function frameHouse(aspect) {
  const cam = { tx: CX, ty: 0.9, tz: CZ, yaw: YAW, pitch: PITCH, dist: 40 }
  for (let iter = 0; iter < 10; iter++) {
    aimProbe(cam, aspect)
    let x0 = 1e9
    let x1 = -1e9
    let y0 = 1e9
    let y1 = -1e9
    for (let i = 0; i < 8; i++) {
      pv.set(i & 1 ? FRAME_BOX.x1 : FRAME_BOX.x0, i & 2 ? FRAME_BOX.y1 : FRAME_BOX.y0, i & 4 ? FRAME_BOX.z1 : FRAME_BOX.z0).project(probe)
      x0 = Math.min(x0, pv.x)
      x1 = Math.max(x1, pv.x)
      y0 = Math.min(y0, pv.y)
      y1 = Math.max(y1, pv.y)
    }
    // 外框中心挪到画面中心（按“手指拖了多少像素”换算，画面高按 2 个单位算），再按外框大小缩放距离
    const d = panDelta(cam, (-(x0 + x1) / 2) * aspect, (y0 + y1) / 2, 2)
    cam.tx += d.x
    cam.tz += d.z
    cam.dist *= Math.max((x1 - x0) / 2, (y1 - y0) / 2)
  }
  return { tx: cam.tx, tz: cam.tz, dist: cam.dist }
}

const limitCache = {}
function limits(aspect) {
  const a = aspect || 0.7
  const key = Math.round(a * 200)
  if (limitCache[key]) return limitCache[key]
  const one = fitDist(a, 4.6, 4.6) // 一屏大约一个房间那么大，物品看得清
  const all = frameHouse(a)
  const lim = {
    one: one,
    distMin: Math.max(NEAR_DIST, one * 0.55), // 近景
    distMax: Math.max(one * 1.2, all.dist), // 远景：整栋房子
    all: all,
  }
  limitCache[key] = lim
  return lim
}

function makeCamera() {
  return { tx: -2, ty: 0.9, tz: -3, yaw: YAW, pitch: PITCH, dist: 0, aspect: 0.7, ready: true }
}

// 后墙（z0）/左墙（x0）那一侧画面中心离墙要留多远：墙顶（2.8 米）落在画面 BACK_TOP 高度时正好停住。
// 画面竖直中线和墙顶线的交点，比画面中心“往上”= 离墙距离 × sin(俯角) / cos(或 sin)(偏航) + 墙顶比目标点高出的部分 × cos(俯角)。
// 按正交近似算（墙比目标点远，透视下只会更靠下，偏保守）；拉近时墙本身够高，留 EDGE 就够。
function backInset(cam) {
  const up = BACK_TOP * cam.dist * TAN_HALF_FOV - (HOUSE.h - cam.ty) * Math.cos(PITCH)
  const k = Math.max(0, up) / Math.sin(PITCH)
  return { x: Math.max(EDGE, k * Math.sin(YAW)), z: Math.max(EDGE, k * Math.cos(YAW)) }
}

// 画面中心始终落在房子里：近景能走遍整栋房子（前边、右边留 0.3 米；后墙、左墙那边按 backInset 多留一点，
// 墙外草地树冠不会占掉半屏），越拉远能挪的范围越小，拉到最远正好是全屋取景。
function clampCamera(cam) {
  const lim = limits(cam.aspect)
  cam.yaw = YAW
  cam.pitch = PITCH
  if (!cam.dist) cam.dist = lim.one
  cam.dist = clamp(cam.dist, lim.distMin, lim.distMax)
  cam.ty = clamp(cam.ty, 0.3, 1.8)
  const t = clamp((cam.dist - lim.one) / Math.max(0.01, lim.distMax - lim.one), 0, 1)
  const inset = backInset(cam)
  const x0 = Math.min(HOUSE.x0 + inset.x, HOUSE.x1 - EDGE)
  const z0 = Math.min(HOUSE.z0 + inset.z, HOUSE.z1 - EDGE)
  cam.tx = clamp(cam.tx, lerp(x0, lim.all.tx, t), lerp(HOUSE.x1 - EDGE, lim.all.tx, t))
  cam.tz = clamp(cam.tz, lerp(z0, lim.all.tz, t), lerp(HOUSE.z1 - EDGE, lim.all.tz, t))
  return cam
}

// 手指在屏幕上拖了 (dx,dy) 像素，镜头目标点在地面上要挪多少（内容跟着手走）。
function panDelta(cam, dx, dy, boardH) {
  const k = (2 * cam.dist * TAN_HALF_FOV) / Math.max(1, boardH)
  const kz = k / Math.sin(PITCH)
  const c = Math.cos(YAW)
  const s = Math.sin(YAW)
  return { x: -dx * k * c - dy * kz * s, z: dx * k * s - dy * kz * c }
}

// 以屏幕点 (px,py) 为中心缩放（双指中点/鼠标位置）：那一点下面的东西缩放前后都留在手指下（按地面近似）。
// factor<1 拉近，>1 拉远；结果已经过 clampCamera。
function zoomAt(cam, factor, px, py, board) {
  const d0 = cam.dist
  cam.dist = d0 * factor
  clampCamera(cam)
  const f = cam.dist / d0
  const w = panDelta({ dist: d0 }, px - (board.x + board.w / 2), py - (board.y + board.h / 2), board.h)
  cam.tx -= (1 - f) * w.x
  cam.tz -= (1 - f) * w.z
  return clampCamera(cam)
}

function focusAll(cam) {
  const lim = limits(cam.aspect)
  return { tx: lim.all.tx, ty: 0.9, tz: lim.all.tz, yaw: YAW, pitch: PITCH, dist: lim.distMax }
}

// 房间取景的目标点：靠墙的房间往前沿挪（北墙房间的“前”是世界 +z，西墙房间是 +x）
function roomTarget(r) {
  if (!r.wall) return { x: r.center[0], y: 0.9, z: r.center[2] }
  return {
    x: r.center[0] + (r.wall === 'west' ? ROOM_FRONT : 0),
    y: ROOM_TY,
    z: r.center[2] + (r.wall === 'north' ? ROOM_FRONT : 0),
  }
}

function focusRoom(cam, id) {
  const r = ROOMS.filter(function (room) { return room.id === id })[0]
  if (!r) return focusAll(cam)
  const lim = limits(cam.aspect)
  const t = roomTarget(r)
  return { tx: t.x, ty: t.y, tz: t.z, yaw: YAW, pitch: PITCH, dist: id === 'hall' ? lim.one * 1.35 : lim.one * ROOM_DIST }
}

// 对准一件物品（提示、失败巡视）：贴着后墙的东西镜头到不了正中（限位），直接给限位后的位置，东西仍在画面里
function focusItem(cam, item) {
  const lim = limits(cam.aspect)
  const f = clampCamera({
    aspect: cam.aspect,
    tx: item.ax,
    ty: clamp(item.ay * 0.5 + 0.3, 0.4, 1.4),
    tz: item.az,
    dist: Math.max(lim.distMin, lim.one * 0.6),
  })
  return { tx: f.tx, ty: f.ty, tz: f.tz, yaw: YAW, pitch: PITCH, dist: f.dist }
}

// 开局镜头：教程关对准 level.tutorial.startRoom；第一档直接对准第一件目标所在的房间；其余从客厅开始。
function startCamera(cam, firstItem, easy, level) {
  if (level && level.tutorial && level.tutorial.startRoom) return focusRoom(cam, level.tutorial.startRoom)
  if (easy && firstItem && firstItem.room) return focusRoom(cam, firstItem.room)
  return focusRoom(cam, 'living')
}

function rooms() {
  return ROOMS.map(function (r) { return { id: r.id, name: r.name } })
}

// 全屋导览的引线指向房间中央，复用取景相机，尺寸改变时才需要重新投影。
function roomPins(board) {
  const aspect = board.w / board.h
  aimProbe(focusAll({ aspect: aspect }), aspect)
  return ROOMS.map(function (r) {
    pv.set(r.center[0], 0.7, r.center[2]).project(probe)
    return { id: r.id, name: r.name, upper: r.wall === 'north',
      x: board.x + (1 + pv.x) * board.w / 2, y: board.y + (1 - pv.y) * board.h / 2 }
  })
}

// 相邻的房间（靠墙的几间里，中心相距不超过 4.2 米的；大厅太大不算）——第 1 关/教程“滑一下看隔壁”用
function neighborRooms(id) {
  const me = ROOMS.filter(function (r) { return r.id === id })[0]
  if (!me || !me.wall) return []
  return ROOMS.filter(function (r) {
    return r.id !== id && r.wall && Math.hypot(r.center[0] - me.center[0], r.center[2] - me.center[2]) <= 4.2
  }).map(function (r) { return r.id })
}

// 镜头现在主要在看哪个区域；拉得很远时返回 'all'。
function activeRoom(cam) {
  const lim = limits(cam.aspect)
  if (cam.dist > lim.one * 1.9) return 'all'
  let best = ROOMS[0].id
  let bestD = 1e9
  ROOMS.forEach(function (r) {
    const d = Math.hypot(r.center[0] - cam.tx, r.center[2] - cam.tz)
    if (d < bestD) {
      bestD = d
      best = r.id
    }
  })
  return best
}

// 位置在某间房的开局画面里：framed = 窄屏 0.6 和方屏 1.0 都整件框得住（下边让出房间按钮那一条）；
// seen = 任何一种屏幕上露出了一点（“要滑过去才看得见”的位置得 seen 为 false）
const VIEW_ASPECTS = [0.6, 1.0]
function viewOf(roomId, s) {
  let framed = true
  let seen = false
  for (let k = 0; k < VIEW_ASPECTS.length; k++) {
    const a = VIEW_ASPECTS[k]
    aimProbe(Object.assign({ aspect: a }, focusRoom({ aspect: a }, roomId)), a)
    for (let j = 0; j < 3; j++) {
      pv.set(s.ax, s.ay + j * 0.22, s.az).project(probe)
      if (Math.abs(pv.x) > 0.84 || pv.y > 0.84 || pv.y < -0.72) framed = false
      if (Math.abs(pv.x) < 1.05 && Math.abs(pv.y) < 1.05) seen = true
    }
  }
  return { framed: framed, seen: seen }
}
function framedIn(roomId, s) {
  return viewOf(roomId, s).framed
}

// 关卡摆放用：某栋房子（默认第一栋）里所有能放物品的位置（世界坐标），x/y 是供“互相拉开”用的平面坐标（俯视图）。
// views[房间] = true：这个位置在那间房的开局镜头里完整可见；seen[房间] = true：开局镜头里露出了一点。结果缓存（别改里面的对象）。
const spotLists = {}
function checklistSpots(houseId) {
  const id = houseId || DEFAULT_HOUSE
  if (spotLists[id]) return spotLists[id]
  spotLists[id] = collectSpots(id).map(function (s) {
    const views = {}
    const seen = {}
    ROOMS.forEach(function (r) {
      if (!r.wall) return
      const v = viewOf(r.id, s)
      if (v.framed) views[r.id] = true
      if (v.seen) seen[r.id] = true
    })
    return {
      x: clamp((s.ax - HOUSE.x0) / HOUSE.w, 0.03, 0.97),
      y: clamp(0.14 + 0.78 * ((s.az - HOUSE.z0) / HOUSE.d) - 0.04 * (s.ay / 2.8), 0.14, 0.94),
      v: 0.5,
      ax: s.ax,
      ay: s.ay,
      az: s.az,
      jx: 0.05,
      jz: 0.04,
      kind: s.kind,
      room: s.room,
      open: s.open,
      // 底下被挡住的位置（low）不算一眼能看到
      easy: s.easy && !s.low,
      deep: s.deep,
      stand: s.stand,
      low: !!s.low,
      show: s.show,
      showLong: s.showLong,
      clear: s.clear,
      views: views,
      seen: seen,
    }
  })
  return spotLists[id]
}

// 物品视图缺 size/pose 时（调用方没抄过来）按 id 和所在位置补上
const spotIndexes = {}
function spotAt(item, houseId) {
  const id = houseId || DEFAULT_HOUSE
  if (!spotIndexes[id]) {
    const index = {}
    collectSpots(id).forEach(function (s) {
      index[Math.round(s.ax * 1000) + ',' + Math.round(s.ay * 1000) + ',' + Math.round(s.az * 1000)] = s
    })
    spotIndexes[id] = index
  }
  return spotIndexes[id][Math.round(item.ax * 1000) + ',' + Math.round(item.ay * 1000) + ',' + Math.round(item.az * 1000)] || { kind: item.home || 'floor' }
}
function prepViews(views, houseId) {
  views.forEach(function (item) {
    if (item.size == null) {
      const def = itemById(item.id)
      item.size = def && def.size ? def.size : 1
    }
    if (!item.pose || item.head == null) {
      const spot = spotAt(item, houseId)
      if (!item.pose) item.pose = poseFor(item.id, spot)
      // 头顶空间、离邻位多远：3D 物品放大时按这两个封顶（见 view.js 的 itemScale）
      item.head = spot.head || 0
      item.gap = spot.gap || 0
      // 按这个位置四周的空定朝向和大小上限：朝镜头摆得下就朝镜头；摆不下（窗台、架子这类窄位置）就正面朝前或侧过来，
      // 还放不下就缩小。细长的东西立着放的位置优先顺着墙。这样不会戳进墙里、伸到台面外
      const d = dimsOf(item.id)
      const def = LAYOUT.filter(function (r) { return r.id === item.room })[0]
      if (d && def && spot.clear) {
        const want = itemScale(item, d)
        const fit = fitItem(d, spot.clear, def.rot, YAW, jitterOf(item.uid), want, item.pose === 'stand' && isLong(item.id))
        if (fit.face != null) item.face = fit.face
        item.fit = fit.scale
      }
    }
  })
}

// ---- 画面 ----------------------------------------------------------------
let view = null
let failed = null
let syncedViews = null
let syncedImages = null
let sized = { w: 0, h: 0, dpr: 0 }
let appliedQuality = ''
// 上一次真正画 3D 时的状态：镜头、画布、物品状态都没变就不重画，直接贴上一帧
const drawn = { tx: NaN, ty: 0, tz: 0, yaw: 0, pitch: 0, dist: 0, w: 0, h: 0, dpr: 0, quality: '', items: 0, hint: '', clock: 0, k: 1, at: 0 }
// 上一次画的参数（snapshot 要补画一帧完整的时候用）
const last = { cam: null, views: null, clock: 0, hint: null, settle: false }

// ---- 拖动时自动调清晰度（慢手机保流畅）----
// dyn.k = 镜头在动时画多大（1 = 原样；0.85 / 0.7 / 0.55 = 少画些像素再放大，稍微软一点，停下来马上补一帧高清）。
// 量“连续两帧在动”的间隔：10 帧的中位数超过 25 毫秒（不到 40 帧）就降一档；连着 50 帧都在 19 毫秒内、且离上次降档过了一阵，再升回去。
// 升上去马上又掉下来的，下次多等一倍时间再试（最多等一分钟），免得来回抖。档位记在本地，下次启动接着用。
const DYN_KEY = 'zhaoyizhao-dynk'
const DYN_STEPS = [1, 0.85, 0.7, 0.55]
const dyn = { k: 1, i: 0, samples: [], lastAt: 0, lastMoving: false, downAt: -1e9, upAt: -1e9, good: 0, wait: 8000, loaded: false }
function setDyn(platform, i, now) {
  dyn.i = Math.max(0, Math.min(DYN_STEPS.length - 1, i))
  dyn.k = DYN_STEPS[dyn.i]
  dyn.good = 0
  try { if (platform && platform.storage) platform.storage.set(DYN_KEY, String(dyn.i)) } catch (err) {}
}
function trackSpeed(platform, now, moving) {
  if (dyn.fixed) return
  if (!dyn.loaded) {
    dyn.loaded = true
    let saved = 0
    try { saved = Number(platform && platform.storage && platform.storage.get(DYN_KEY)) || 0 } catch (err) {}
    if (saved > 0 && saved < DYN_STEPS.length) {
      dyn.i = saved
      dyn.k = DYN_STEPS[saved]
    }
  }
  if (moving && dyn.lastMoving && now - dyn.lastAt < 200) {
    dyn.samples.push(now - dyn.lastAt)
    if (dyn.samples.length >= 10) {
      const m = median(dyn.samples)
      dyn.samples.length = 0
      if (m > 25) {
        if (dyn.i < DYN_STEPS.length - 1) {
          if (now - dyn.upAt < 5000) dyn.wait = Math.min(64000, dyn.wait * 2)
          dyn.downAt = now
          setDyn(platform, dyn.i + 1, now)
        }
      } else if (m < 19) {
        dyn.good += 1
        if (dyn.good >= 5 && dyn.i > 0 && now - dyn.downAt > dyn.wait) {
          dyn.upAt = now
          setDyn(platform, dyn.i - 1, now)
        }
      } else dyn.good = 0
    }
  } else if (!moving) dyn.samples.length = 0
  dyn.lastAt = now
  dyn.lastMoving = moving
}
let dirty = true
// WebGL 上下文丢了：恢复以后画布是空的，下一帧必须重画（不然镜头不动就一直贴空画布）
let contextLost = false
// opts.renderEvery：镜头在动时隔几次 paint 才真正重画一次 3D（首页背景慢慢平移用）
let sinceRender = 0
// 调试/自检用：paint 调了几次、真正画了几次 3D
const stats = { paints: 0, renders: 0 }

// 画质：每秒最多读一次存储（别每帧读）；本次启动临时降档时 sessionLow=true
let sessionLow = false
let lastPlatform = null
const qCache = { at: -1e9, value: 'high' }
function nowOf(platform) {
  return platform && platform.now ? platform.now() : Date.now()
}
function storedQuality(platform) {
  const now = nowOf(platform)
  if (now - qCache.at > 1000) {
    qCache.at = now
    qCache.value = platform && platform.getQuality ? platform.getQuality() : 'high'
  }
  return qCache.value
}
function qualityOf(platform) {
  const q = storedQuality(platform)
  return sessionLow ? 'low' : q
}

// 现在 3D 实际用的画质（含本次启动的自动降档）：'high' | 'low'。设置页拿它显示当前选中的档。
function effectiveQuality(platform) {
  return qualityOf(platform || lastPlatform) === 'low' ? 'low' : 'high'
}

// 玩家在设置里手动选了画质（尤其是选回“精致”）：清掉本次自动降档和存着的“卡顿次数”，
// 这次启动也不再自动测速降档（玩家的选择说了算）；下一帧按存档里的画质重画。
function resetAutoQuality(platform) {
  const p = platform || lastPlatform
  sessionLow = false
  qCache.at = -1e9
  perf.done = true
  perf.samples.length = 0
  if (p && p.storage) {
    try { p.storage.set(SLOW_KEY, '0') } catch (err) {}
  }
  if (p) p.qualityNotice = false
  dirty = true
}

// 微信里自动降档：进关 5 秒后量 60 帧真正重画过的帧间隔，取中位数；超过 45ms 算卡。
// 第一次卡只在本次启动降到流畅并提示；连续两次启动都卡才把“流畅”存下来（计数存在 SLOW_KEY）。
const SLOW_KEY = 'zhaoyizhao-slow'
const perf = { start: 0, last: 0, lastRendered: false, samples: [], done: false }
function watchFrames(platform, rendered, inLevel) {
  if (!platform || platform.kind !== 'wx' || perf.done) return
  const now = platform.now()
  if (!inLevel || qualityOf(platform) === 'low') {
    perf.last = 0
    return
  }
  if (!perf.start) perf.start = now
  if (now - perf.start >= 5000 && perf.last && perf.lastRendered && now - perf.last < 500) perf.samples.push(now - perf.last)
  perf.last = now
  perf.lastRendered = rendered
  if (perf.samples.length >= 60) {
    perf.done = true
    judgeSpeed(platform, median(perf.samples))
  }
}

function median(list) {
  const s = list.slice().sort(function (a, b) { return a - b })
  return s[Math.floor(s.length / 2)]
}

function judgeSpeed(platform, ms) {
  const store = platform.storage
  let count = 0
  try { count = Number(store.get(SLOW_KEY)) || 0 } catch (err) {}
  // 门槛 45ms（不到约 22 帧才算卡）：低电量模式、系统锁 30 帧时帧间隔本来就在 33~35ms 抖，
  // 之前门槛 34ms 会把这种好手机误判成卡、存成流畅档，降画质也不会更快
  if (ms <= 45) {
    try { store.set(SLOW_KEY, '0') } catch (err) {}
    return false
  }
  count += 1
  try {
    if (count >= 2) {
      platform.setQuality('low')
      store.set(SLOW_KEY, '0')
    } else {
      store.set(SLOW_KEY, String(count))
    }
  } catch (err) {}
  sessionLow = true
  qCache.at = -1e9
  platform.qualityNotice = true
  return true
}

let retries = 0
// 开局前确认 3D 能用（顺便把房子建好）。失败最多再试两次，免得每帧都去建 WebGL。
function available(platform) {
  if (view) return true
  if (failed) {
    if (retries >= 2) return false
    failed = null
    retries += 1
  }
  const board = { x: 0, y: 0, w: Math.max(200, platform.width - 24), h: Math.max(300, platform.height * 0.55) }
  return !!ensureView(platform, board)
}

// maxDpr：调用方再压一档分辨率上限（结果页背景是糊的，用 1 倍就够）
function ensureView(platform, board, maxDpr) {
  if (failed) return null
  lastPlatform = platform
  const quality = qualityOf(platform)
  // 分辨率上限：精致跟屏幕一样（最多 3 倍）；流畅 2 倍（3 倍屏上像素量不到一半，看着还清楚）。
  // 之前精致 2 倍 / 流畅 1.5 倍，在 3 倍屏上 3D 被放大 1.5~2 倍，整个画面发虚。
  const dpr = Math.min(platform.dpr || 1, quality === 'low' ? 2 : 3, maxDpr > 0 ? maxDpr : 9)
  try {
    if (!view) {
      const canvas = platform.createCanvas(Math.max(2, Math.round(board.w * dpr)), Math.max(2, Math.round(board.h * dpr)))
      const q = platform.getQuery ? platform.getQuery() : {}
      view = createView({ canvas: canvas, lazyHouse: true, msaa: q.msaa === '1' ? true : q.msaa === '0' ? false : null })
      // 调试（网页预览）：?dyn=0~3 固定拖动时的清晰度档位
      if (platform.kind === 'web' && q.dyn) {
        dyn.loaded = true
        dyn.i = Math.max(0, Math.min(DYN_STEPS.length - 1, Number(q.dyn) | 0))
        dyn.k = DYN_STEPS[dyn.i]
        dyn.fixed = true
      }
      sized = { w: 0, h: 0, dpr: 0 }
    }
    if (appliedQuality !== quality) {
      view.setQuality(quality)
      appliedQuality = quality
      dirty = true
    }
    if (sized.w !== board.w || sized.h !== board.h || sized.dpr !== dpr) {
      view.resize(board.w, board.h, dpr)
      sized = { w: board.w, h: board.h, dpr: dpr }
      dirty = true
    }
    return view
  } catch (err) {
    failed = err
    console.error(err)
    return null
  }
}

const NO_VIEWS = []

// 物品状态的指纹（出场、飞走、找到）：变了才需要重画
function itemsKey(views) {
  let h = views.length
  for (let i = 0; i < views.length; i++) {
    const it = views[i]
    const appear = it.appear == null ? 64 : (it.appear * 64) | 0
    const lift = ((it.lift || 0) * 64) | 0
    // 刚找到的那一下在弹（pop 0→1）：每一步都要重画
    const pop = it.pop == null ? 0 : 1 + ((it.pop * 48) | 0)
    h = (Math.imul(h, 31) + appear + lift * 97 + pop * 389 + (it.found ? 7919 : 0) + i) | 0
  }
  return h
}

// opts: { board, cam, views, images, clock, hintUid, platform, house?, maxDpr?, renderEvery? }
//   house：画哪栋房子（关卡的 level.house；不给 = 第一栋）。换房子要重建 3D，那一帧会慢一下。
//   maxDpr：分辨率上限（结果页传 1）；renderEvery：镜头/物品在变时最多每 N 次 paint 真正重画一次 3D（首页传 2），
//   中间几次贴上一帧。画布尺寸/画质/物品换了、上下文恢复这些情况照样立刻重画。
function paint(ctx, opts) {
  const board = opts.board
  const cam = opts.cam
  // 首页每帧传一个新的 [] 也算同一份（不然每帧都要重新同步、重画）
  const views = opts.views && opts.views.length ? opts.views : NO_VIEWS
  const v = ensureView(opts.platform, board, opts.maxDpr)
  // opts.custom = { key, build }：画自己搭的一间（装修小屋），不画整栋房子
  let houseId = opts.house || DEFAULT_HOUSE
  // 过场卡片正在换房子（stepHouse）：卡片底下还在画的旧页面别把房子换回去，跟着一起建新的
  if (pin.id) {
    if (houseId === pin.id || nowOf(opts.platform) - pin.at > 3000) pin.id = ''
    else if (!opts.custom) houseId = pin.id
  }
  if (opts.custom) {
    if (v && v.setCustom(opts.custom.key, opts.custom.build)) dirty = true
  } else if (v && opts.progressive) {
    // 首页背景：房子一般已经在加载画面 / 结算页后面建好了（main.js 的 prepStep）；万一没有，一帧建一步，不卡界面
    if (v.stepHouse(houseId)) dirty = true
  } else if (v && v.setHouse && v.setHouse(houseId)) dirty = true
  ctx.save()
  ctx.beginPath()
  ctx.rect(board.x, board.y, board.w, board.h)
  ctx.clip()
  if (!v) {
    ctx.fillStyle = '#CDEEFF'
    ctx.fillRect(board.x, board.y, board.w, board.h)
    ctx.fillStyle = '#3A2A22'
    ctx.font = '700 15px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('这台设备暂时不能显示 3D 房子', board.x + board.w / 2, board.y + board.h / 2)
    ctx.restore()
    return
  }
  cam.aspect = board.w / Math.max(1, board.h)
  stats.paints++
  if (views !== syncedViews || opts.images !== syncedImages) {
    prepViews(views, houseId)
    v.syncItems(views, opts.images)
    if (views !== syncedViews && views.length && !perf.done) {
      // 新的一关：自动降档的测量从进关 5 秒后重新算
      perf.start = 0
      perf.samples.length = 0
    }
    syncedViews = views
    syncedImages = opts.images
    dirty = true
  }
  // 上下文丢了又回来（微信前台也可能发生）：恢复后的第一帧强制重画
  const gl = v.renderer.getContext ? v.renderer.getContext() : null
  if (gl && gl.isContextLost && gl.isContextLost()) contextLost = true
  else if (contextLost) {
    contextLost = false
    v.invalidate()
    dirty = true
  }
  const items = itemsKey(views)
  const hint = opts.hintUid || ''
  // 提示圈在跳动：有提示时每帧都画
  const clock = hint || (opts.custom && opts.custom.live) ? opts.clock : 0
  let changed = dirty || cam.tx !== drawn.tx || cam.ty !== drawn.ty || cam.tz !== drawn.tz || cam.yaw !== drawn.yaw ||
    cam.pitch !== drawn.pitch || cam.dist !== drawn.dist || sized.w !== drawn.w || sized.h !== drawn.h ||
    sized.dpr !== drawn.dpr || appliedQuality !== drawn.quality || items !== drawn.items || hint !== drawn.hint || clock !== drawn.clock
  sinceRender += 1
  // 隔帧重画：只有“镜头/物品在动”这种变化可以等一等；dirty（尺寸、画质、换物品、恢复上下文）必须马上画
  if (changed && !dirty && opts.renderEvery > 1 && sinceRender < opts.renderEvery) changed = false
  const now = nowOf(opts.platform)
  // 镜头 / 物品在动的帧（不是换了尺寸、画质、物品那种必须画清楚的）：慢手机上按 dyn.k 少画些像素保流畅；
  // 停下来 0.14 秒后补一帧高清（下面的 else 分支）。首页背景一直在动、又是隔帧画的，不拿它量快慢
  const moving = changed && !dirty
  const paced = !(opts.renderEvery > 1)
  if (!changed && drawn.k < 1 && now - drawn.at > 140) {
    changed = true
    last.settle = true
  }
  if (changed) {
    sinceRender = 0
    const k = moving && !last.settle ? dyn.k : 1
    last.settle = false
    v.render(cam, views, opts.clock, opts.hintUid, k)
    drawn.k = k
    drawn.at = now
    if (paced) trackSpeed(opts.platform, now, moving)
    last.cam = cam
    last.views = views
    last.clock = opts.clock
    last.hint = opts.hintUid
    // 微信里把 WebGL 画布 drawImage 到 2D 画布时不会等 GPU 画完：不等的话贴上去的是画了一半的帧，
    // 画面一闪一闪（地板变白/变黑、描边和贴纸时有时无）。真机 A/B 对照确认过，等一下每帧只多几毫秒。
    // 浏览器自己会同步，不用等。没重画的帧贴的是上一帧（早就画完了），也不用等。
    if (opts.platform && opts.platform.kind === 'wx' && gl && gl.finish) gl.finish()
    stats.renders++
    drawn.tx = cam.tx
    drawn.ty = cam.ty
    drawn.tz = cam.tz
    drawn.yaw = cam.yaw
    drawn.pitch = cam.pitch
    drawn.dist = cam.dist
    drawn.w = sized.w
    drawn.h = sized.h
    drawn.dpr = sized.dpr
    drawn.quality = appliedQuality
    drawn.items = items
    drawn.hint = hint
    drawn.clock = clock
    dirty = false
  } else {
    // 没变：不重画 3D（绘图缓冲是保留的），只把镜头矩阵对齐，后面的屏幕坐标换算照常
    v.applyCam(cam)
  }
  watchFrames(opts.platform, changed, views.length > 0)
  // 贴到屏幕时对齐物理像素、1 比 1 贴：位置差半个像素、尺寸差一点点，整张图都会被插值糊一遍
  const cv = v.renderer.domElement
  const pd = (opts.platform && opts.platform.dpr) || 1
  if (drawn.k < 1) {
    // 这一帧只画了左下角 k 倍的一块：把它放大贴满
    const sw = Math.max(2, Math.round(cv.width * drawn.k))
    const sh = Math.max(2, Math.round(cv.height * drawn.k))
    ctx.drawImage(cv, 0, cv.height - sh, sw, sh, board.x, board.y, board.w, board.h)
  } else if (sized.dpr === pd) ctx.drawImage(cv, Math.round(board.x * pd) / pd, Math.round(board.y * pd) / pd, cv.width / pd, cv.height / pd)
  else ctx.drawImage(cv, board.x, board.y, board.w, board.h)
  if (opts.hintUid) {
    const target = views.filter(function (item) { return item.uid === opts.hintUid })[0]
    if (target && !target.found) {
      const s = v.itemScreen(target, board, opts.clock)
      if (!s.behind) {
        const pulse = 1 + Math.sin(opts.clock * 7) * 0.08
        const radius = Math.max(26, s.size * 0.62) * pulse
        ctx.beginPath()
        ctx.arc(s.x, s.y, radius, 0, Math.PI * 2)
        ctx.strokeStyle = '#FF8A34'
        ctx.lineWidth = 5
        ctx.stroke()
        ctx.beginPath()
        ctx.arc(s.x, s.y, radius + 9, 0, Math.PI * 2)
        ctx.globalAlpha = 0.45
        ctx.lineWidth = 3
        ctx.stroke()
      }
    }
  }
  ctx.restore()
}

// 提前把 3D 房子建好并编译着色器，第一次进关就不会卡一下。失败了也无所谓（进关时会再提示）。
function warmup(platform) {
  const board = { x: 0, y: 0, w: Math.max(200, platform.width - 24), h: Math.max(300, platform.height * 0.55) }
  const v = ensureView(platform, board)
  if (!v) return
  // 用“全屋”镜头画一帧：每个房间都在画面里，着色器编译好、网格都传到显卡上，之后第一次真画就不卡
  const cam = makeCamera()
  cam.aspect = board.w / board.h
  Object.assign(cam, focusAll(cam))
  v.render(cam, [], 0)
  dirty = true
}

// 回到前台时调用：阴影图重画一次（防止上下文恢复后阴影没了），下一帧重画 3D
function refresh() {
  pin.id = ''
  if (view) view.invalidate()
  dirty = true
}

// 点到哪件物品（被家具挡住的点不到）。返回 { item, vis:{x,y,size} } 或 null。
function pick(views, x, y, board, cam, clock) {
  if (!view) return null
  view.applyCam(cam)
  const hit = view.pick(x, y, board, views, clock, 30)
  if (!hit) return null
  return { item: hit.item, tight: !!hit.tight, vis: { x: hit.screen.x, y: hit.screen.y, size: hit.screen.size } }
}

// 从“看一眼”的镜头看过去，这件东西能不能点中（没被家具挡住）。用完把镜头放回原样。
function canSee(item, board, cam, clock) {
  if (!view) return true
  const probeCam = Object.assign({}, cam, focusItem(cam, item))
  clampCamera(probeCam)
  view.applyCam(probeCam)
  const s = view.itemScreen(item, board, clock)
  const hit = view.pick(s.x, s.y, board, [item], clock, 4)
  view.applyCam(cam)
  return !!(hit && hit.item === item)
}

// 现在这个镜头里就看得见、点得中（在画面里，没被挡住）
function onScreen(item, board, cam, clock) {
  if (!view) return false
  view.applyCam(cam)
  const s = view.itemScreen(item, board, clock)
  const m = 16
  if (s.behind || s.x < board.x + m || s.x > board.x + board.w - m || s.y < board.y + m || s.y > board.y + board.h - m) return false
  const hit = view.pick(s.x, s.y, board, [item], clock, 4)
  return !!(hit && hit.item === item)
}

// 现在建好的是哪栋房子（还没建过返回 ''）
function currentHouse() {
  return view && view.house ? view.house.id : ''
}

// 往 id 这栋房子建一步（过场卡片盖着的时候一帧调一次）。返回 true = 还没建完
// ---- 提前准备（不卡的关键）：换房子、搭物品模型都是重活，手机上一口气做完要卡好一会儿。----
// 所以拆成一小步一小步：warmItems 把要用的物品排进队；prepWork 每次调用干几步（最多花 budget 毫秒，至少一步）：
// 先把 houseId 这栋房子一步步建好（每步建完不上屏地画一帧，网格就传到显卡了），再一件件搭物品模型（也各画一次）。
// main.js 在加载画面、首页、结算页后面一帧调一次；点“开始”时还没干完，就盖一张会动的加载卡片接着干（prepLeft 给进度）。
const warmQueue = []
function warmItems(ids) {
  ids.forEach(function (id) { if (warmQueue.indexOf(id) < 0) warmQueue.push(id) })
}
const pin = { id: '', at: 0 }
function houseReady(id) {
  return !!view && !!view.house && view.house.id === id && !view.building
}
// 还剩几步：建房子的步数（还没开始建按 9 步算）+ 排着队的物品
function prepLeft(houseId) {
  let n = warmQueue.length
  if (houseId && !houseReady(houseId)) n += view && view.building && view.house.id === houseId ? view.buildLeft : 9
  return n
}
function buildStep(platform, houseId) {
  pin.id = houseId
  pin.at = nowOf(platform)
  if (!view.stepHouse(houseId)) return
  // 每建一步就不上屏地画一帧全屋：这一步新加的网格传到显卡、着色器编译好，
  // 等真正亮出来时第一帧不用一口气传整栋房子
  if (!sized.w) ensureView(platform, { x: 0, y: 0, w: platform.width, h: platform.height }, 2)
  const cam = makeCamera()
  cam.aspect = sized.w / Math.max(1, sized.h)
  Object.assign(cam, focusAll(cam))
  view.render(cam, NO_VIEWS, 0)
  dirty = true
}
// houseId 不给 = 只搭物品（首页自己的背景就是那栋房子，不用管）。返回还剩几步
function prepWork(platform, houseId, budget) {
  if (!available(platform) || !view) return 0
  const t0 = Date.now()
  const limit = budget || 5
  do {
    if (houseId && !houseReady(houseId)) buildStep(platform, houseId)
    else if (warmQueue.length) {
      // 已经搭过的（warm 返回 false）不花时间，接着下一件
      while (warmQueue.length && !view.warm(warmQueue.shift())) { /* 跳过 */ }
    } else break
  } while (Date.now() - t0 < limit)
  if (!prepLeft(houseId) && view.prime()) dirty = true
  return prepLeft(houseId)
}

// 提前换好房子（换房子要重建 3D，手机上要几百毫秒）：调用方先盖一张“正在走进…”的卡片，下一帧再调这个
function prepareHouse(platform, id) {
  if (!available(platform) || !view) return
  if (view.setHouse(id)) dirty = true
}

// 最近一帧 3D 画面（离屏画布），结果页/首页拿来当背景；还没画过返回 null。
// 上一帧要是降了清晰度（只画了左下角一块），先按原样补画一帧完整的
function snapshot() {
  if (!view) return null
  if (drawn.k < 1 && last.cam) {
    view.render(last.cam, last.views, last.clock, last.hint, 1)
    const gl = view.renderer.getContext ? view.renderer.getContext() : null
    if (lastPlatform && lastPlatform.kind === 'wx' && gl && gl.finish) gl.finish()
    drawn.k = 1
  }
  return view.renderer.domElement
}

// 找到后飞走的那一帧在屏幕上的位置（play.js 用 2D 画整张贴纸，所以对齐整张方片的中心）。
function flyingVisual(item, board, cam, clock) {
  const lift = item.lift || 0
  if (!view) return { x: board.x + board.w / 2, y: board.y + board.h / 2, size: 48, alpha: 0, rot: 0 }
  view.applyCam(cam)
  const s = view.squareScreen(item, board, clock)
  const pop = 1 + Math.sin(Math.min(1, lift) * Math.PI) * 0.32
  const fade = lift <= 0.5 ? 1 : 1 - (lift - 0.5) / 0.5
  return {
    x: s.x,
    y: s.y - Math.pow(lift, 0.8) * 180,
    size: Math.max(28, s.size) * pop,
    alpha: fade,
    rot: (item.rot || 0) + lift * 0.55,
  }
}

function toScreen(x, y, z, board) {
  return view ? view.toScreen(x, y, z, board) : null
}

module.exports = {
  toScreen,
  checklistSpots,
  neighborRooms,
  makeCamera,
  clampCamera,
  limits,
  panDelta,
  zoomAt,
  snapshot,
  currentHouse,
  prepareHouse,
  warmItems,
  prepWork,
  prepLeft,
  houseReady,
  focusAll,
  focusRoom,
  focusItem,
  startCamera,
  rooms,
  roomPins,
  activeRoom,
  paint,
  warmup,
  effectiveQuality,
  resetAutoQuality,
  available,
  canSee,
  onScreen,
  refresh,
  pick,
  flyingVisual,
  FOV,
  stats,
  // 测试用
  _dyn: dyn,
  _trackSpeed: trackSpeed,
  prepViews,
  _judgeSpeed: judgeSpeed,
  _itemsKey: itemsKey,
  _framedIn: framedIn,
  _seenIn: function (roomId, s) { return viewOf(roomId, s).seen },
}
