function bindWx(cb) {
  const active = new Map()
  const reset = function () { active.clear() }
  function emit(type, e) {
    const ending = type === 'up' || type === 'cancel'
    const changed = e.changedTouches && e.changedTouches.length
    let list = changed ? e.changedTouches : (e.touches || [])
    if (ending && !changed) {
      // touches 里是仍按着的手指。没有变化列表时，只结束刚消失的编号。
      const stillDown = new Set()
      for (let i = 0; i < list.length; i++) stillDown.add(list[i].identifier)
      list = []
      active.forEach(function (touch, id) { if (!stillDown.has(id)) list.push(touch) })
    }
    for (let i = 0; i < list.length; i++) {
      const touch = list[i]
      if (ending) active.delete(touch.identifier)
      else {
        const duplicate = !changed && type === 'down' && active.has(touch.identifier)
        active.set(touch.identifier, touch)
        if (duplicate) continue
      }
      cb({
        type: type,
        x: touch.clientX,
        y: touch.clientY,
        id: touch.identifier,
      })
    }
  }
  function onStart(e) {
    // 系统弹层或窗口切换可能打断抬手。在新一轮按下时只取消已不在完整触点列表中的手指。
    // 单指重新按下还可能复用相同编号，多指交叠时不取消一直按着的那根手指。
    if (active.size && e.touches && e.touches.length) {
      const held = new Set()
      for (let i = 0; i < e.touches.length; i++) held.add(e.touches[i].identifier)
      const started = new Set()
      const changes = e.changedTouches || []
      for (let i = 0; i < changes.length; i++) started.add(changes[i].identifier)
      const stale = []
      active.forEach(function (touch, id) {
        if (!held.has(id) || e.touches.length === 1 || started.has(id)) stale.push(touch)
      })
      if (stale.length) emit('cancel', { changedTouches: stale })
    }
    emit('down', e)
  }
  const onMove = function (e) { emit('move', e) }
  const onEnd = function (e) { emit('up', e) }
  const onCancel = function (e) { emit('cancel', e) }
  wx.onTouchStart(onStart)
  wx.onTouchMove(onMove)
  wx.onTouchEnd(onEnd)
  wx.onTouchCancel(onCancel)
  if (wx.onHide) wx.onHide(reset)
  return function () {
    reset()
    if (wx.offHide) wx.offHide(reset)
    if (wx.offTouchStart) wx.offTouchStart(onStart)
    if (wx.offTouchMove) wx.offTouchMove(onMove)
    if (wx.offTouchEnd) wx.offTouchEnd(onEnd)
    if (wx.offTouchCancel) wx.offTouchCancel(onCancel)
  }
}

function bindWeb(platform, cb) {
  const canvas = platform.canvas
  function position(e, rect) {
    const sx = rect.width > 0 ? platform.width / rect.width : 1
    const sy = rect.height > 0 ? platform.height / rect.height : 1
    return { x: (e.clientX - rect.left) * sx, y: (e.clientY - rect.top) * sy }
  }
  // 触摸每根手指一个 id（identifier+1），鼠标固定 0；滚轮单独发 wheel 事件（缩放用）。
  function touches(type, ev, list) {
    const rect = canvas.getBoundingClientRect()
    for (let i = 0; i < list.length; i++) {
      cb(Object.assign(position(list[i], rect), { type: type, id: list[i].identifier + 1 }))
    }
  }
  function mouse(type, ev) {
    const rect = canvas.getBoundingClientRect()
    cb(Object.assign(position(ev, rect), { type: type, id: 0 }))
  }
  const onMouseDown = function (ev) { if (ev.preventDefault) ev.preventDefault(); mouse('down', ev) }
  const onMouseMove = function (ev) { mouse('move', ev) }
  const onMouseUp = function (ev) { mouse('up', ev) }
  const onTouchStart = function (ev) { ev.preventDefault(); touches('down', ev, ev.changedTouches) }
  const onTouchMove = function (ev) { ev.preventDefault(); touches('move', ev, ev.changedTouches) }
  const onTouchEnd = function (ev) { touches('up', ev, ev.changedTouches) }
  const onTouchCancel = function (ev) { touches('cancel', ev, ev.changedTouches) }
  const onWheel = function (ev) {
    if (ev.preventDefault) ev.preventDefault()
    const rect = canvas.getBoundingClientRect()
    cb(Object.assign(position(ev, rect), { type: 'wheel', dy: ev.deltaY, dx: ev.deltaX }))
  }
  const onMenu = function (ev) { ev.preventDefault() }
  canvas.addEventListener('mousedown', onMouseDown)
  window.addEventListener('mousemove', onMouseMove)
  window.addEventListener('mouseup', onMouseUp)
  canvas.addEventListener('touchstart', onTouchStart, { passive: false })
  canvas.addEventListener('touchmove', onTouchMove, { passive: false })
  canvas.addEventListener('touchend', onTouchEnd)
  canvas.addEventListener('touchcancel', onTouchCancel)
  canvas.addEventListener('wheel', onWheel, { passive: false })
  canvas.addEventListener('contextmenu', onMenu)
  return function () {
    canvas.removeEventListener('mousedown', onMouseDown)
    window.removeEventListener('mousemove', onMouseMove)
    window.removeEventListener('mouseup', onMouseUp)
    canvas.removeEventListener('touchstart', onTouchStart)
    canvas.removeEventListener('touchmove', onTouchMove)
    canvas.removeEventListener('touchend', onTouchEnd)
    canvas.removeEventListener('touchcancel', onTouchCancel)
    canvas.removeEventListener('wheel', onWheel)
    canvas.removeEventListener('contextmenu', onMenu)
  }
}

function bindPointer(platform, cb) {
  if (platform.kind === 'wx') return bindWx(cb)
  return bindWeb(platform, cb)
}

module.exports = { bindPointer }
