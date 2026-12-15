const room = require('../../room3d')
const { clamp } = require('../../ui-meta')

const PAN_SLOP = 10
const RUBBER = 1.4 // 拖出边界最多约 1.4 米，越拉越紧
const FAR_K = 1.5 // 镜头比“一屏一间房”远这么多倍，算远景（点空不扣次数）

// 镜头独立管理飞行、惯性和按下的手指。上层只接收点按、拖动、停止滑行三种动作。
function createCamera(platform, level, aspect, first, easyStart) {
  const state = {
    cam: room.makeCamera(),
    camFocus: null,
    inertia: { tx: 0, tz: 0 },
    touches: {},
    gesture: null,
    allBack: null,
  }
  state.cam.aspect = aspect
  Object.assign(state.cam, room.startCamera(state.cam, first, easyStart, level))
  room.clampCamera(state.cam)

  function isFar() {
    const lim = room.limits ? room.limits(state.cam.aspect) : null
    if (lim && lim.one) return state.cam.dist > lim.one * FAR_K
    return room.activeRoom(state.cam) === 'all'
  }

  // 分屏或窗口大小变化时，当前镜头、飞行终点和“回去”都要适配新画幅。
  function resizeCamera(aspect) {
    const old = room.limits(state.cam.aspect)
    const next = room.limits(aspect)
    ;[state.cam, state.camFocus, state.allBack].forEach(function (cam) {
      if (!cam) return
      cam.aspect = aspect
      if (cam.dist >= old.distMax * 0.99) Object.assign(cam, room.focusAll(cam))
      else cam.dist *= next.one / old.one
      room.clampCamera(cam)
    })
    cancel()
  }

  function cancel() {
    state.touches = {}
    state.gesture = null
    stopLook()
  }

  function stopLook() {
    state.inertia.tx = 0
    state.inertia.tz = 0
  }

  function flyCam(target) {
    // 画面边缘有取景限位，要飞向实际能到达的位置，避免一直停在过渡中。
    state.camFocus = room.clampCamera(Object.assign({ aspect: state.cam.aspect }, target))
    state.touches = {}
    state.gesture = null
    stopLook()
  }

  // 限位用的探针相机（复用一个对象，别每帧 new）
  const probe = room.makeCamera()
  function bounds(cam) {
    probe.tx = cam.tx
    probe.ty = cam.ty
    probe.tz = cam.tz
    probe.dist = cam.dist
    probe.aspect = cam.aspect
    return room.clampCamera(probe)
  }

  // 橡皮筋：超出边界的部分越拉越紧，最多 RUBBER 米
  function rubber(o) {
    const a = Math.abs(o)
    if (a < 1e-4) return 0
    return (o > 0 ? 1 : -1) * RUBBER * a / (a + RUBBER)
  }

  function stepCamera(dt, touring) {
    if (state.gesture || !state.cam) return
    const cam = state.cam
    if (state.camFocus) {
      const f = state.camFocus
      const k = 1 - Math.exp(-dt * (touring ? 9 : 6))
      const keys = ['tx', 'ty', 'tz', 'yaw', 'pitch', 'dist']
      let far = 0
      keys.forEach(function (key) {
        cam[key] += (f[key] - cam[key]) * k
        far = Math.max(far, Math.abs(f[key] - cam[key]) / (key === 'dist' ? 2 : key === 'yaw' || key === 'pitch' ? 0.05 : 0.12))
      })
      room.clampCamera(cam)
      if (far < 0.1) {
        keys.forEach(function (key) { cam[key] = f[key] })
        room.clampCamera(cam)
        state.camFocus = null
      }
      return
    }
    cam.tx += state.inertia.tx * dt
    cam.tz += state.inertia.tz * dt
    const damp = Math.exp(-dt * 3.2)
    state.inertia.tx *= damp
    state.inertia.tz *= damp
    const b = bounds(cam)
    cam.dist = b.dist
    cam.ty = b.ty
    cam.yaw = b.yaw
    cam.pitch = b.pitch
    // 拖出边界/惯性冲出边界：往外的速度很快刹住，再弹回来
    const back = Math.exp(-dt * 11)
    const ox = cam.tx - b.tx
    const oz = cam.tz - b.tz
    if (ox) {
      if (ox * state.inertia.tx > 0) state.inertia.tx *= Math.exp(-dt * 18)
      cam.tx = Math.abs(ox) < 0.003 ? b.tx : b.tx + ox * back
    }
    if (oz) {
      if (oz * state.inertia.tz > 0) state.inertia.tz *= Math.exp(-dt * 18)
      cam.tz = Math.abs(oz) < 0.003 ? b.tz : b.tz + oz * back
    }
    if (Math.abs(state.inertia.tx) < 0.05) state.inertia.tx = 0
    if (Math.abs(state.inertia.tz) < 0.05) state.inertia.tz = 0
  }

  function boardTouches() {
    return Object.keys(state.touches).map(function (k) { return state.touches[k] })
  }

  // 一根手指：平移（带惯性、到边上有橡皮筋）；两根手指：以两指中点为中心缩放 + 平移。手指数变了就重新起算。
  function rebaseGesture() {
    const list = boardTouches()
    const cam = state.cam
    if (!list.length) {
      state.gesture = null
      return
    }
    if (list.length === 1) {
      state.gesture = {
        kind: 'pan', x: list[0].x, y: list[0].y, tx: cam.tx, tz: cam.tz,
        lastTx: cam.tx, lastTz: cam.tz, lt: platform.now(), vtx: 0, vtz: 0,
      }
      return
    }
    const a = list[0]
    const b = list[1]
    room.clampCamera(cam)
    state.gesture = {
      kind: 'pinch',
      d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)),
      mx: (a.x + b.x) / 2,
      my: (a.y + b.y) / 2,
    }
  }


  function markMulti() {
    boardTouches().forEach(function (t) { t.multi = true })
  }

  function down(e) {
    if (state.touches[e.id]) {
      state.touches[e.id].x = e.x
      state.touches[e.id].y = e.y
      return
    }
    // 镜头还在滑（惯性/飞镜头）时按下去，只是为了停住它，抬起时不算点物品
    const f = state.camFocus
    const flying = !!f && (Math.hypot(f.tx - state.cam.tx, f.tz - state.cam.tz) > 0.15 || Math.abs(f.dist - state.cam.dist) > 0.3)
    const stopper = Math.abs(state.inertia.tx) + Math.abs(state.inertia.tz) > 0.4 || flying
    stopLook()
    state.camFocus = null
    state.touches[e.id] = { id: e.id, x: e.x, y: e.y, x0: e.x, y0: e.y, moved: false, multi: false, stopper: stopper }
    if (Object.keys(state.touches).length >= 2) markMulti()
    rebaseGesture()
  }

  function move(e, t, board) {
    t.x = e.x
    t.y = e.y
    if (!t.moved && Math.hypot(e.x - t.x0, e.y - t.y0) > PAN_SLOP) t.moved = true
    const g = state.gesture
    if (!g) return
    const cam = state.cam
    if (g.kind === 'pan') {
      if (!t.moved) return
      const d = room.panDelta(cam, e.x - g.x, e.y - g.y, board.h)
      cam.tx = g.tx + d.x
      cam.tz = g.tz + d.z
      const b = bounds(cam)
      cam.tx = b.tx + rubber(cam.tx - b.tx)
      cam.tz = b.tz + rubber(cam.tz - b.tz)
      const now = platform.now()
      const step = Math.max(8, now - g.lt) / 1000
      g.vtx = g.vtx * 0.35 + ((cam.tx - g.lastTx) / step) * 0.65
      g.vtz = g.vtz * 0.35 + ((cam.tz - g.lastTz) / step) * 0.65
      g.lastTx = cam.tx
      g.lastTz = cam.tz
      g.lt = now
      return 'drag'
    }
    const list = boardTouches()
    const a = list[0]
    const b = list[1]
    const d = Math.max(20, Math.hypot(a.x - b.x, a.y - b.y))
    const mx = (a.x + b.x) / 2
    const my = (a.y + b.y) / 2
    // 先跟着中点平移，再以新的中点为中心缩放：两指中间那点一直在手指下
    const p = room.panDelta(cam, mx - g.mx, my - g.my, board.h)
    cam.tx += p.x
    cam.tz += p.z
    room.zoomAt(cam, g.d / d, mx, my, board)
    g.d = d
    g.mx = mx
    g.my = my
    return 'drag'
  }

  function pointer(e, board) {
    if (e.type === 'down') return down(e)
    const t = state.touches[e.id]
    if (!t) return
    if (e.type === 'move') return move(e, t, board)
    const g = state.gesture
    delete state.touches[e.id]
    rebaseGesture()
    if (e.type !== 'up' || state.gesture) return
    if (!t.moved && !t.multi && !t.stopper && Math.hypot(e.x - t.x0, e.y - t.y0) <= PAN_SLOP) return 'tap'
    if (g && g.kind === 'pan' && t.moved && platform.now() - g.lt <= 80) {
      state.inertia.tx = clamp(g.vtx || 0, -16, 16)
      state.inertia.tz = clamp(g.vtz || 0, -16, 16)
    }
    if (t.moved || t.multi || t.stopper) return 'look'
  }

  function toggleAll() {
    room.clampCamera(state.cam)
    if (state.allBack && isFar()) {
      flyCam(state.allBack)
      state.allBack = null
      return
    }
    const c = state.cam
    state.allBack = { tx: c.tx, ty: c.ty, tz: c.tz, yaw: c.yaw, pitch: c.pitch, dist: c.dist }
    flyCam(room.focusAll(state.cam))
  }

  function wheel(e, B) {
    state.camFocus = null
    // 竖着滚 = 以鼠标位置为中心缩放；触控板横着滑 = 左右看房间
    const px = e.x == null ? B.x + B.w / 2 : e.x
    const py = e.y == null ? B.y + B.h / 2 : e.y
    room.clampCamera(state.cam)
    if (e.dy) room.zoomAt(state.cam, Math.exp(e.dy * 0.0012), px, py, B)
    if (e.dx) {
      const d = room.panDelta(state.cam, -e.dx, 0, B.h)
      state.cam.tx += d.x
      state.cam.tz += d.z
      room.clampCamera(state.cam)
    }
  }

  function focusRoom(id) {
    state.allBack = null
    flyCam(room.focusRoom(state.cam, id))
  }

  function focusItem(item) {
    room.clampCamera(state.cam)
    flyCam(room.focusItem(state.cam, item))
  }

  return {
    cam: state.cam,
    resize: resizeCamera, step: stepCamera, stop: stopLook, cancel,
    pointer, markMulti, wheel, toggleAll, focusRoom, focusItem, isFar,
    tracking: function (id) { return !!state.touches[id] },
    dragging: function () { return !!state.gesture },
    flying: function () { return !!state.camFocus },
    canReturn: function () { return !!state.allBack && isFar() },
    onMap: function () { return state.cam.dist >= room.limits(state.cam.aspect).distMax * 0.99 },
    cancelFlight: function () { state.camFocus = null },
  }
}

module.exports = { createCamera }
