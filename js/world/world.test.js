// node --test js/world/world.test.js —— 3D 房子的自检（不需要浏览器 / WebGL）
const test = require('node:test')
const assert = require('node:assert/strict')
const { collectSpots, roomList, buildHouse, HOUSE } = require('./house')
const room = require('../room3d')
const { getTier } = require('../game/difficulty')
const { buildLevel } = require('../game/level')
const { HOUSES, SLOTS, houseFor } = require('./houses/index')

test('房子清单：每栋 7 个槽位都有房间文件（id 对得上），id 不重复，按关数轮流、相邻两关不同', function () {
  const ids = {}
  HOUSES.forEach(function (h) {
    assert.ok(h.id && h.name && !ids[h.id], 'house id ' + h.id)
    ids[h.id] = true
    SLOTS.forEach(function (slot) {
      const mod = h.rooms[slot]
      assert.ok(mod && typeof mod.build === 'function', h.id + ' missing ' + slot)
      assert.equal(mod.id, slot, h.id + ' room id')
      assert.ok(mod.name && mod.style && mod.style.wall && mod.style.floor, h.id + '/' + slot + ' style')
    })
    assert.equal(typeof h.scenery, 'function', h.id + ' scenery')
  })
  assert.equal(houseFor({ phase: 'tutorial', clears: 5 }), HOUSES[0].id)
  if (HOUSES.length > 1) {
    for (let n = 0; n < 20; n++) assert.notEqual(houseFor({ clears: n }), houseFor({ clears: n + 1 }))
  }
  assert.equal(houseFor({ phase: 'daily', day: '20261115' }), houseFor({ phase: 'daily', day: '20261115' }))
})

HOUSES.forEach(function (house) {
test(house.name + '：七个区域都有足够的物品位置，且都在自己的范围里', function () {
  const spots = collectSpots(house.id)
  const rooms = roomList(house.id)
  assert.equal(rooms.length, 7)
  rooms.forEach(function (r) {
    const mine = spots.filter(function (s) { return s.room === r.id })
    assert.ok(mine.length >= 22, r.id + ' spots ' + mine.length)
    const kinds = {}
    mine.forEach(function (s) { kinds[s.kind] = true })
    assert.ok(Object.keys(kinds).length >= 5, r.id + ' kinds')
    assert.ok(mine.filter(function (s) { return s.easy }).length >= 4, r.id + ' easy')
    assert.ok(mine.filter(function (s) { return s.deep }).length >= 4, r.id + ' deep')
    const reach = r.id === 'hall' ? 7.2 : 2.7
    mine.forEach(function (s) {
      ;[s.ax, s.ay, s.az].forEach(function (n) { assert.ok(Number.isFinite(n), r.id + ' finite') })
      assert.ok(Math.hypot(s.ax - r.center[0], s.az - r.center[2]) <= reach, r.id + ' inside its area ' + s.ax + ',' + s.az)
      assert.ok(s.ax >= HOUSE.x0 && s.ax <= HOUSE.x1 && s.az >= HOUSE.z0 && s.az <= HOUSE.z1, r.id + ' inside the house')
      assert.ok(s.ay >= -0.1 && s.ay <= 2.9, r.id + ' height')
    })
  })
  assert.ok(spots.length >= 180, 'total spots ' + spots.length)
})

test(house.name + '：同一房间里的位置不会叠在一起', function () {
  const spots = collectSpots(house.id)
  for (let i = 0; i < spots.length; i++) {
    for (let j = i + 1; j < spots.length; j++) {
      const a = spots[i]
      const b = spots[j]
      if (Math.abs(a.ay - b.ay) > 0.3) continue
      assert.ok(Math.hypot(a.ax - b.ax, a.az - b.az) >= 0.3, a.room + ' spots too close ' + i + ',' + j)
    }
  }
})

test(house.name + '：每个房间都能单独建出来，面数不爆；整栋也不爆', function () {
  roomList(house.id).forEach(function (r) {
    const built = buildHouse(r.id, null, house.id)
    let tris = 0
    built.root.traverse(function (o) {
      if (o.isMesh) tris += o.geometry.attributes.position.count / 3
    })
    assert.ok(tris < 160000, r.id + ' tris ' + tris)
  })
  const whole = buildHouse(null, null, house.id)
  let tris = 0
  whole.root.traverse(function (o) { if (o.isMesh) tris += o.geometry.attributes.position.count / 3 })
  assert.ok(tris < 520000, house.id + ' whole house tris ' + tris)
})

test(house.name + '：三种玩法、各种难度都能在这栋房子里摆出关卡', function () {
  ;['checklist', 'mismatch', 'relay'].forEach(function (mode) {
    ;[0, 3, 8, 14].forEach(function (n) {
      const level = buildLevel({ seed: 500 + n, mode: mode, tier: getTier(n), seat: 'a', phase: 'formal', house: house.id })
      assert.equal(level.house, house.id)
      assert.ok(level.items.length > 0, house.id + ' ' + mode + ' ' + n)
      level.items.forEach(function (it) { assert.ok(Number.isFinite(it.ax) && Number.isFinite(it.az), 'placed') })
    })
  })
})
})

test('相机限位：怎么拖都不会跑出房子', function () {
  for (let i = 0; i < 400; i++) {
    const cam = room.makeCamera()
    cam.aspect = 0.5 + (i % 7) * 0.1
    cam.tx = Math.sin(i) * 60
    cam.ty = Math.cos(i * 1.7) * 30
    cam.tz = Math.sin(i * 2.3) * 40
    cam.yaw = Math.sin(i * 0.9) * 4
    cam.pitch = Math.cos(i * 0.4) * 4
    cam.dist = i % 5 === 0 ? 0 : (i % 40) * 2.1
    room.clampCamera(cam)
    const lim = room.limits(cam.aspect)
    assert.ok(cam.dist >= lim.distMin - 1e-9 && cam.dist <= lim.distMax + 1e-9, 'dist ' + cam.dist)
    assert.ok(cam.tx >= HOUSE.x0 - 1 && cam.tx <= HOUSE.x1 + 1, 'tx ' + cam.tx)
    assert.ok(cam.tz >= HOUSE.z0 - 1 && cam.tz <= HOUSE.z1 + 1, 'tz ' + cam.tz)
    assert.ok(cam.ty >= 0.3 - 1e-9 && cam.ty <= 1.8 + 1e-9)
  }
})

test('拖动：内容跟着手走（往右拖，镜头往左；往下拖，镜头往前）', function () {
  const cam = room.makeCamera()
  cam.aspect = 0.7
  room.clampCamera(cam)
  const right = room.panDelta(cam, 100, 0, 500)
  const down = room.panDelta(cam, 0, 100, 500)
  // 镜头朝向 = (-sin(yaw), -cos(yaw))；右方向 = (cos(yaw), -sin(yaw))
  const fx = -Math.sin(cam.yaw)
  const fz = -Math.cos(cam.yaw)
  const rx = Math.cos(cam.yaw)
  const rz = -Math.sin(cam.yaw)
  assert.ok(right.x * rx + right.z * rz < 0, 'drag right moves camera left')
  assert.ok(down.x * fx + down.z * fz > 0, 'drag down moves camera forward')
  assert.ok(Math.abs(right.x * fx + right.z * fz) < 1e-9, 'horizontal drag has no forward part')
})

test('跳转镜头：房间/物品/全屋都落在限位内', function () {
  const cam = room.makeCamera()
  cam.aspect = 0.7
  room.clampCamera(cam)
  const spots = collectSpots()
  const targets = [room.focusAll(cam), room.focusItem(cam, { ax: spots[0].ax, ay: spots[0].ay, az: spots[0].az })]
  room.rooms().forEach(function (r) { targets.push(room.focusRoom(cam, r.id)) })
  targets.forEach(function (t) {
    const probe = Object.assign({}, cam, t)
    const before = JSON.stringify(probe)
    room.clampCamera(probe)
    // 靠近房子两端的物品镜头可能没法正好居中，只要它还在画面里（偏离不超过半个画面宽）就行
    const halfW = t.dist * Math.tan((room.FOV * Math.PI) / 360) * cam.aspect
    const moved = ['ty', 'tz', 'dist'].some(function (k) { return Math.abs(probe[k] - t[k]) > 0.05 }) ||
      Math.abs(probe.tx - t.tx) > halfW * 0.5
    assert.ok(!moved, 'focus target must be reachable ' + before + ' -> ' + JSON.stringify(probe))
  })
})

test('清单关每一档：物品都有三维位置、互不重叠、分布在多个房间', function () {
  for (let n = 0; n <= 20; n++) {
    const level = buildLevel({ seed: 500 + n, mode: 'checklist', tier: getTier(n), seat: 'a', phase: 'formal' })
    const items = level.items
    const rooms = {}
    items.forEach(function (it) {
      ;[it.ax, it.ay, it.az].forEach(function (v) { assert.ok(Number.isFinite(v), 'xyz at ' + n) })
      assert.ok(it.room, 'room tag at ' + n)
      rooms[it.room] = true
    })
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const d = Math.hypot(items[i].ax - items[j].ax, items[i].az - items[j].az)
        if (Math.abs(items[i].ay - items[j].ay) < 0.3) assert.ok(d > 0.22, 'items piled at tier ' + n)
      }
    }
    if (n >= 3) assert.ok(Object.keys(rooms).length >= 4, 'rooms used at tier ' + n)
  }
})

test('全屋视角：房子外框 +1 米边距正好装进画面，房子占满画面的一边（≥80%）', function () {
  const THREE = require('./kit').THREE
  ;[0.6, 0.7, 0.9, 1.3].forEach(function (aspect) {
    const cam = room.makeCamera()
    cam.aspect = aspect
    const f = Object.assign({ aspect: aspect }, room.focusAll(cam))
    room.clampCamera(f)
    const c = new THREE.PerspectiveCamera(room.FOV, aspect, 0.5, 140)
    const cp = Math.cos(f.pitch)
    c.position.set(f.tx + f.dist * Math.sin(f.yaw) * cp, f.ty + f.dist * Math.sin(f.pitch), f.tz + f.dist * Math.cos(f.yaw) * cp)
    c.lookAt(f.tx, f.ty, f.tz)
    c.updateMatrixWorld(true)
    let x0 = 9
    let x1 = -9
    let y0 = 9
    let y1 = -9
    for (let i = 0; i < 8; i++) {
      const p = new THREE.Vector3(i & 1 ? HOUSE.x1 : HOUSE.x0, i & 2 ? 2.8 : 0, i & 4 ? HOUSE.z1 : HOUSE.z0).project(c)
      x0 = Math.min(x0, p.x)
      x1 = Math.max(x1, p.x)
      y0 = Math.min(y0, p.y)
      y1 = Math.max(y1, p.y)
    }
    assert.ok(x0 > -1 && x1 < 1 && y0 > -1 && y1 < 1, 'whole house inside the frame at ' + aspect)
    assert.ok(Math.max(x1 - x0, y1 - y0) / 2 >= 0.8, 'house fills the frame at ' + aspect + ': ' + (Math.max(x1 - x0, y1 - y0) / 2).toFixed(2))
    assert.ok(Math.abs(x0 + x1) < 0.15 && Math.abs(y0 + y1) < 0.2, 'house centered at ' + aspect)
  })
})

test('任何缩放下画面中心都在房子里；镜头最近也高过墙顶，不会钻进家具', function () {
  for (let i = 0; i < 300; i++) {
    const cam = room.makeCamera()
    cam.aspect = 0.55 + (i % 9) * 0.1
    cam.tx = Math.sin(i * 1.3) * 40
    cam.tz = Math.cos(i * 0.7) * 40
    const lim = room.limits(cam.aspect)
    cam.dist = lim.distMin + ((i % 11) / 10) * (lim.distMax - lim.distMin)
    room.clampCamera(cam)
    assert.ok(cam.tx >= HOUSE.x0 && cam.tx <= HOUSE.x1 && cam.tz >= HOUSE.z0 && cam.tz <= HOUSE.z1, 'center in house ' + i)
    assert.ok(0.3 + lim.distMin * Math.sin(cam.pitch) >= 2.85, 'camera above the walls')
  }
})

test('单间视角：目标点在房间前沿（少拍墙外草地）', function () {
  const cam = room.makeCamera()
  roomList().forEach(function (r) {
    if (!r.wall) return
    const f = room.focusRoom(cam, r.id)
    const forward = r.wall === 'north' ? f.tz - r.center[2] : f.tx - r.center[0]
    assert.ok(forward >= 1, r.id + ' target moved toward the front')
    assert.ok(f.ty >= 0.9 && f.ty <= 1.2)
  })
})

test('单间取景：开局后墙墙顶在画面上沿附近；拖到后墙边上墙顶也停在画面上沿附近（0.7–0.95）', function () {
  const THREE = require('./kit').THREE
  function project(f, aspect, p) {
    const c = new THREE.PerspectiveCamera(room.FOV, aspect, 0.5, 140)
    const cp = Math.cos(f.pitch)
    c.position.set(f.tx + f.dist * Math.sin(f.yaw) * cp, f.ty + f.dist * Math.sin(f.pitch), f.tz + f.dist * Math.cos(f.yaw) * cp)
    c.lookAt(f.tx, f.ty, f.tz)
    c.updateMatrixWorld(true)
    return new THREE.Vector3(p[0], p[1], p[2]).project(c)
  }
  // 画面竖直中线上，墙顶在哪（沿墙顶线找 x 最接近 0 的点）
  function wallTopY(f, aspect, wall) {
    let best = null
    for (let k = -12; k <= 12; k += 0.05) {
      const p = wall === 'north' ? [Math.max(HOUSE.x0, Math.min(HOUSE.x1, f.tx + k)), 2.8, HOUSE.z0] : [HOUSE.x0, 2.8, Math.max(HOUSE.z0, Math.min(HOUSE.z1, f.tz + k))]
      const q = project(f, aspect, p)
      if (!best || Math.abs(q.x) < Math.abs(best.x)) best = q
    }
    return best.y
  }
  ;[0.6, 0.7, 1.0].forEach(function (aspect) {
    const cam = room.makeCamera()
    cam.aspect = aspect
    roomList().forEach(function (r) {
      if (!r.wall) return
      const f = Object.assign({ aspect: aspect }, room.focusRoom(cam, r.id))
      room.clampCamera(f)
      // 开局：墙顶在画面上半部的上沿附近（墙外只露一条）

      const y = wallTopY(f, aspect, r.wall)
      assert.ok(y > 0.75, r.id + ' wall top near the top edge at ' + aspect + ': ' + y.toFixed(2))
      // 使劲往后墙拖：被限位挡住，墙顶不会掉到画面中间（墙外草地不占半屏）
      const back = Object.assign({}, f, r.wall === 'north' ? { tz: f.tz - 6 } : { tx: f.tx - 6 })
      room.clampCamera(back)
      const yb = wallTopY(back, aspect, r.wall)
      if (process.env.SHOW) console.log(r.id, aspect, y.toFixed(2), yb.toFixed(2))
      assert.ok(yb > 0.7 && yb < 0.95, r.id + ' dragged to the back wall at ' + aspect + ': ' + yb.toFixed(2))
    })
  })
})

// 不建 WebGL：把 view 换成假的，数一数 render 调了几次
function fakeRoom() {
  const viewMod = require('./view')
  const real = viewMod.createView
  const stats = { renders: 0, draws: 0, dpr: 0 }
  const gl = { lost: false, isContextLost: function () { return this.lost } }
  viewMod.createView = function () {
    return {
      renderer: { domElement: { fake: true }, getContext: function () { return gl } },
      house: { id: '' },
      setHouse(id) {
        const changed = this.house.id !== id
        this.house.id = id
        return changed
      },
      stepHouse(id) { return this.setHouse(id) },
      prime: () => false,
      render: function () { stats.renders++ },
      applyCam: function () {},
      syncItems: function () {},
      setQuality: function () {},
      resize: function (w, h, dpr) { stats.dpr = dpr },
      invalidate: function () {},
      itemScreen: function () { return { x: 0, y: 0, size: 20, behind: false } },
    }
  }
  delete require.cache[require.resolve('../room3d')]
  const fresh = require('../room3d')
  viewMod.createView = real
  delete require.cache[require.resolve('../room3d')]
  const store = {}
  const platform = {
    kind: 'web', dpr: 2, width: 390, height: 844, t: 0,
    now: function () { return this.t },
    createCanvas: function () { return {} },
    getQuality: function () { return 'high' },
    setQuality: function (q) { store.quality = q },
    storage: { get: function (k) { return store[k] || '' }, set: function (k, v) { store[k] = v } },
  }
  const ctx = {}
  ;['save', 'restore', 'beginPath', 'rect', 'clip', 'arc', 'stroke', 'fillRect', 'fillText'].forEach(function (k) { ctx[k] = function () {} })
  ctx.drawImage = function () { stats.draws++ }
  return { room: fresh, stats: stats, platform: platform, ctx: ctx, store: store, gl: gl }
}

test('后台在换房途中打开奇遇卡，下载失败后原关第一帧立即显示正确房子', () => {
  const { room, platform, ctx } = fakeRoom()
  const cam = room.makeCamera()
  const board = { x: 0, y: 0, w: 375, h: 667 }
  const paint = () => room.paint(ctx, { platform, board, cam, house: 'classic', views: [], clock: 0 })
  paint()
  room.prepWork(platform, 'forest', 10)
  assert.equal(room.currentHouse(), 'forest')
  room.refresh()
  paint()
  assert.equal(room.currentHouse(), 'classic')
})

test('按需重画：镜头和物品状态都没变时不重画 3D，只贴上一帧', function () {
  const f = fakeRoom()
  const board = { x: 10, y: 100, w: 360, h: 520 }
  const cam = f.room.makeCamera()
  const views = [{ uid: 'a-0', id: 'pen', ax: 0, ay: 0, az: 0, appear: 1 }, { uid: 'b-1', id: 'key', ax: 1, ay: 0, az: 1, appear: 1 }]
  const images = {}
  const paint = function (extra) {
    f.room.paint(f.ctx, Object.assign({ board: board, cam: cam, views: views, images: images, clock: 0, platform: f.platform }, extra))
  }
  paint()
  paint()
  paint()
  assert.equal(f.stats.renders, 1, 'static frame drawn once')
  assert.equal(f.stats.draws, 3, 'last frame still pasted every time')
  cam.tx += 0.5
  paint()
  paint()
  assert.equal(f.stats.renders, 2, 'camera moved')
  views[0].appear = 0.5
  paint()
  views[0].appear = 1
  views[0].found = true
  paint()
  views[0].lift = 0.4
  paint()
  paint()
  assert.equal(f.stats.renders, 5, 'appear / found / lift')
  paint({ hintUid: 'b-1', clock: 1 })
  paint({ hintUid: 'b-1', clock: 1.02 })
  paint({ hintUid: '', clock: 1.04 })
  paint({ hintUid: '', clock: 1.06 })
  assert.equal(f.stats.renders, 8, 'hint pulses every frame, then stops')
  // 首页：views = [] 也能画，同样不重复画
  paint({ views: [] })
  paint({ views: [] })
  paint({ views: undefined })
  assert.equal(f.stats.renders, 9, 'home background drawn once')
  // 调用方没抄 size/pose 时按 id 和位置补上
  assert.ok(views[0].size === 1 && views[1].size === 0.85, 'size filled from items.js')
  assert.ok(views[0].pose === 'lie' || views[0].pose === 'stand')
})

test('自动降画质：第一次卡只降本次，连续两次卡才存成流畅，不卡就清零', function () {
  const f = fakeRoom()
  const judge = f.room._judgeSpeed
  assert.equal(judge(f.platform, 20), false)
  assert.equal(f.store['zhaoyizhao-slow'], '0')
  assert.equal(judge(f.platform, 50), true)
  assert.equal(f.store.quality, undefined, 'first slow run is session-only')
  assert.equal(f.store['zhaoyizhao-slow'], '1')
  assert.equal(f.platform.qualityNotice, true)
  assert.equal(judge(f.platform, 50), true)
  assert.equal(f.store.quality, 'low', 'second slow run in a row is saved')
  f.store.quality = undefined
  judge(f.platform, 50)
  judge(f.platform, 12)
  assert.equal(f.store['zhaoyizhao-slow'], '0', 'a smooth run resets the count')
})

test('首页省电（maxDpr / renderEvery）、WebGL 上下文恢复后重画、手动选精致清掉自动降档', function () {
  const f = fakeRoom()
  const board = { x: 0, y: 0, w: 390, h: 844 }
  const cam = f.room.makeCamera()
  const paint = function (extra) {
    f.room.paint(f.ctx, Object.assign({ board: board, cam: cam, views: [], clock: 0, platform: f.platform }, extra))
  }
  paint({ maxDpr: 1 })
  assert.equal(f.stats.dpr, 1, 'home renders at 1x')
  paint()
  assert.equal(f.stats.dpr, 2, 'level goes back to 2x')
  // 镜头每帧都在挪：renderEvery 2 只画一半
  const r0 = f.stats.renders
  for (let i = 0; i < 6; i++) {
    cam.tx += 0.01
    paint({ renderEvery: 2 })
  }
  assert.equal(f.stats.renders - r0, 3, 'every other frame')
  assert.equal(f.stats.draws, 8, 'still pasted every frame')
  // 上下文丢了又恢复：镜头不动也要重画一次
  paint()
  const r1 = f.stats.renders
  f.gl.lost = true
  paint()
  paint()
  f.gl.lost = false
  paint()
  paint()
  assert.equal(f.stats.renders, r1 + 1, 'redrawn once after restore')
  // 自动降档后设置页能拿到实际画质；手动选精致清掉本次降档和卡顿次数
  assert.equal(f.room.effectiveQuality(f.platform), 'high')
  f.room._judgeSpeed(f.platform, 50)
  assert.equal(f.room.effectiveQuality(f.platform), 'low')
  assert.equal(f.store['zhaoyizhao-slow'], '1')
  f.room.resetAutoQuality(f.platform)
  assert.equal(f.room.effectiveQuality(f.platform), 'high')
  assert.equal(f.store['zhaoyizhao-slow'], '0')
  assert.equal(f.platform.qualityNotice, false)
})

test('清晰度：3 倍屏按 3 倍画 3D（流畅档 2 倍）；锁 30 帧的手机不算卡（不误降画质）', function () {
  const f = fakeRoom()
  f.platform.dpr = 3
  const board = { x: 0, y: 0, w: 424, h: 678 }
  const cam = f.room.makeCamera()
  const paint = function () { f.room.paint(f.ctx, { board: board, cam: cam, views: [], clock: 0, platform: f.platform }) }
  paint()
  assert.equal(f.stats.dpr, 3, '精致：跟屏幕一样清楚')
  f.platform.getQuality = function () { return 'low' }
  f.platform.t += 5000 // 画质每秒最多读一次
  paint()
  assert.equal(f.stats.dpr, 2, '流畅：2 倍，不再糊成 1.5 倍')
  // 低电量模式 / 系统锁 30 帧：帧间隔 33~35ms 是常态，降画质也不会更快
  assert.equal(f.room._judgeSpeed(f.platform, 34.5), false)
  assert.equal(f.store['zhaoyizhao-slow'], '0')
})

test('微信里 3D 画完再贴屏：重画后先 gl.finish() 再 drawImage（不然贴到画了一半的帧，画面一闪一闪缺东西）', function () {
  const f = fakeRoom()
  const order = []
  f.gl.finish = function () { order.push('finish') }
  f.ctx.drawImage = function () { order.push('draw') }
  f.platform.kind = 'wx'
  const board = { x: 0, y: 0, w: 390, h: 600 }
  const cam = f.room.makeCamera()
  const paint = function () { f.room.paint(f.ctx, { board: board, cam: cam, views: [], clock: 0, platform: f.platform }) }
  paint()
  assert.deepEqual(order, ['finish', 'draw'], '重画的那一帧：先等 GPU 画完')
  order.length = 0
  paint()
  assert.deepEqual(order, ['draw'], '没重画：贴的是上一帧（已经画完的），不用再等')
  order.length = 0
  cam.tx += 0.3
  paint()
  assert.deepEqual(order, ['finish', 'draw'])
  // 网页（浏览器自己会同步）不用等，省掉这一下
  order.length = 0
  f.platform.kind = 'web'
  cam.tx += 0.3
  paint()
  assert.deepEqual(order, ['draw'])
})

// 物品位置的那张表是提前量好随包带上的（手机上现场量要卡好几秒）：房间文件或量法改了就得重新生成
test('每栋房子提前量好的位置表是最新的（不是就跑 node tools/build-spots.mjs）', function () {
  const { measureRows } = require('./house')
  const { HOUSES } = require('./houses/index')
  HOUSES.forEach(function (house) {
    assert.ok(Array.isArray(house.spotData) && house.spotData.length >= 180, house.id + ' 没有位置表')
    assert.deepEqual(house.spotData, measureRows(house), house.id + ' 的位置表过期了：node tools/build-spots.mjs')
  })
})
