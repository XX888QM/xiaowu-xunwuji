const test = require('node:test')
const assert = require('node:assert/strict')
const { getTier, warmupTier } = require('./difficulty')
const { buildLevel, checklistTime, foreignTargetCount, isFloor, TUTORIAL_SEED, tutorialTargetIds } = require('./level')
const { planFor, nextLine, relayTargetCount, relayShare, relayTime, mismatchCounts, MIN_SCALE, MAX_TOTAL, LEVEL_COUNT, levelKind } = require('./plan')
const { createSave } = require('./storage')
const { ITEMS, itemById, fitsRoom, canFloor, alike } = require('./items')
const room = require('../room3d')
const tutorial = require('./tutorial')

function memory() {
  const map = new Map()
  return {
    get: function (key) { return map.get(key) || '' },
    set: function (key, value) { map.set(key, String(value)) },
  }
}

test('过关次数越高，时间不增、目标不减', function () {
  let prev = getTier(0)
  for (let n = 1; n <= 40; n++) {
    const tier = getTier(n)
    assert.ok(tier.time <= prev.time, 'time ' + n)
    assert.ok(tier.targets >= prev.targets, 'targets ' + n)
    assert.ok(tier.clutter >= prev.clutter, 'clutter ' + n)
    assert.ok(tier.scale <= prev.scale + 0.0001, 'scale ' + n)
    assert.ok(tier.scale >= 0.62, 'scale floor ' + n)
    assert.ok(tier.time >= 40, 'time floor ' + n)
    if (n <= 7) {
      assert.ok(tier.targets + tier.clutter >= prev.targets + prev.clutter + 1, 'total ' + n)
    }
    prev = tier
  }
  const easy = getTier(0)
  assert.equal(easy.targets, 3)
  assert.ok(easy.clutter >= 4 && easy.clutter <= 6)
  assert.equal(easy.time, 85)
  assert.equal(easy.maxMistakes, 99)
  assert.equal(easy.showMistakes, false)
  const second = getTier(1)
  assert.ok(second.targets > easy.targets)
  assert.ok(second.clutter > easy.clutter)
  assert.ok(second.overlap > easy.overlap)
  assert.ok(second.scale < easy.scale)
  assert.ok(second.time >= 60 && second.time <= 75)
  assert.equal(second.maxMistakes, 3)
  const seen = {}
  let kinds = 0
  for (let n = 0; n < LEVEL_COUNT; n++) {
    const name = getTier(n).name
    if (!seen[name]) {
      seen[name] = true
      kinds += 1
    }
  }
  assert.ok(kinds >= 16)
  const last = getTier(LEVEL_COUNT - 1)
  assert.equal(last.time, 40)
  assert.equal(last.maxMistakes, 2)
  assert.equal(last.scale, 0.62)
  assert.equal(last.targets, 11)
  assert.equal(last.clutter, 24)
  assert.equal(last.id, 18)
  // 前 8 关每关一档，之后每 12 关一档，第 129 关（n=128）到顶
  assert.equal(getTier(7).id, 7)
  assert.equal(getTier(19).id, 8)
  assert.equal(getTier(127).id, 17)
  assert.equal(getTier(128).id, 18)
  assert.equal(getTier(128).time, last.time)
  assert.equal(getTier(128).scale, last.scale)
})

test('热身比高难关更大、更从容', function () {
  const warm = warmupTier()
  const hard = getTier(8)
  assert.ok(warm.scale > hard.scale)
  assert.ok(warm.time > hard.time)
  assert.ok(warm.time >= 50 && warm.time <= 60)
  assert.equal(warm.targets, 3)
  assert.equal(warm.showMistakes, false)
  assert.equal(hard.showMistakes, true)
})

const ODD = {}
ITEMS.forEach(function (item) { if (item.odd) ODD[item.id] = true })

test('每一档、每个模式都能摆出完整的一屋', function () {
  for (let n = 0; n <= 20; n++) {
    const tier = getTier(n)
    const plan = planFor(tier)
    const modes = ['mismatch', 'checklist', 'relay', 'memory', 'rush']
    modes.forEach(function (mode) {
      const level = buildLevel({ seed: 1000 + n, mode: mode, tier: tier, seat: 'a', phase: 'formal' })
      // 大关清单多一个彩蛋宝箱（不算在这关的物品数里）
      const chests = level.items.filter(function (item) { return item.bonus })
      assert.equal(chests.length, mode === 'checklist' && plan.flavor === 'boss' ? 1 : 0, mode + ' chest at ' + n)
      const items = level.items.filter(function (item) { return !item.bonus })
      const targets = items.filter(function (item) { return item.target })
      assert.equal(items.length, plan.total, mode + ' total items at ' + n)
      const want = mode === 'checklist' ? plan.time : mode === 'relay' ? relayTime(relayShare(tier, 'a')) : checklistTime(tier.time)
      assert.equal(level.time, want, mode + ' time at ' + n)
      if (mode === 'rush') assert.ok(targets.length >= Math.min(9, tier.targets), 'rush targets ' + n)
      else if (mode === 'checklist') assert.equal(targets.length, plan.targets, 'checklist targets ' + n)
      else if (mode === 'mismatch') {
        const c = mismatchCounts(tier)
        assert.equal(targets.length, c.total, 'mismatch targets ' + n)
        assert.equal(targets.filter(function (item) { return item.role === 'foreign' }).length, foreignTargetCount(tier, 12), 'mismatch foreign ' + n)
        assert.equal(targets.filter(function (item) { return item.astray }).length, c.astray, 'mismatch astray ' + n)
      }
      else if (mode === 'relay') assert.equal(targets.length, relayTargetCount(tier), 'relay targets at ' + n)
      else assert.equal(targets.length, tier.targets, mode + ' targets at ' + n)
      // 错位/连找的杂物里不出现“像外来物”的东西
      if (mode === 'mismatch' || mode === 'rush') items.forEach(function (item) { if (!item.target) assert.ok(!ODD[item.id], 'odd clutter ' + item.id) })
      let minY = 1
      let maxY = 0
      items.forEach(function (item) {
        ;[item.ax, item.ay, item.az].forEach(function (v) { assert.ok(Number.isFinite(v), mode + ' xyz at ' + n) })
        assert.ok(item.room, mode + ' room tag at ' + n)
        assert.ok(item.scale >= 0.7)
        assert.ok(item.sit)
        assert.ok(item.x >= 0.05 && item.x <= 0.95, 'x ' + item.x)
        assert.ok(item.y >= 0.12 && item.y <= 0.96, 'y ' + item.y)
        if (item.y < minY) minY = item.y
        if (item.y > maxY) maxY = item.y
      })
      assert.ok(maxY - minY > 0.28, 'house spread ' + mode + n)
      let closest = 99
      for (let i = 0; i < items.length; i++) {
        for (let j = i + 1; j < items.length; j++) {
          const dx = items[i].ax - items[j].ax
          const dy = items[i].ay - items[j].ay
          const dz = items[i].az - items[j].az
          const d = dx * dx + dy * dy + dz * dz
          if (d < closest) closest = d
        }
      }
      assert.ok(closest > 0.2 * 0.2, 'items piled at ' + mode + n)
      if (mode === 'checklist') {
        assert.equal(level.maxMistakes, plan.mistakes)
        assert.equal(level.showMistakes, plan.mistakes < 90)
        assert.equal(level.overlap, 0)
        // 每样正好 plan.copies 个、共 plan.types 样，且不会和杂物同名
        const byId = {}
        targets.forEach(function (item) {
          assert.equal(item.role, 'normal')
          assert.equal(item.mine, true)
          byId[item.id] = (byId[item.id] || 0) + 1
        })
        assert.equal(Object.keys(byId).length, plan.types, 'target kinds at ' + n)
        Object.keys(byId).forEach(function (id) { assert.equal(byId[id], plan.copies, 'copies of ' + id) })
        items.forEach(function (item) {
          if (!item.target) assert.equal(byId[item.id], undefined, 'clutter must not look like a target: ' + item.id)
        })
        // 第 1 关：前两个在同一间房（开局就看得见），第 3 个在隔壁；之后同一种的几个分在不同房间
        if (n === 0) {
          assert.equal(targets[0].room, targets[1].room, 'first two share the start room')
          assert.ok(room.neighborRooms(targets[0].room).indexOf(targets[2].room) >= 0, 'third one is next door')
          assert.equal(level.time, 120)
          assert.equal(plan.types, 1)
          assert.equal(plan.copies, 3)
        } else {
          Object.keys(byId).forEach(function (id) {
            const rooms = {}
            targets.filter(function (item) { return item.id === id }).forEach(function (item) { rooms[item.room] = true })
            assert.equal(Object.keys(rooms).length, plan.copies, 'copies of ' + id + ' spread over rooms at ' + n)
          })
        }
      } else {
        targets.forEach(function (item) {
          if (mode !== 'rush' && mode !== 'mismatch') assert.equal(item.role, 'normal')
          if (mode === 'mismatch' && item.role === 'normal') assert.ok(item.astray, 'normal target in mismatch must be misplaced')
          if (mode !== 'relay') assert.equal(item.mine, true)
        })
      }
    })
  }
})

test('长得像的东西不会同关出现：目标之间不像，杂物也不像任何目标', function () {
  const { alike } = require('./items')
  const modes = ['mismatch', 'checklist', 'relay', 'memory', 'rush']
  for (let n = 0; n <= 20; n++) {
    modes.forEach(function (mode) {
      for (let seed = 0; seed < 25; seed++) {
        const level = buildLevel({ seed: 7000 + seed * 31 + n, mode: mode, tier: getTier(n), seat: 'a', phase: 'formal' })
        const targetIds = {}
        level.items.forEach(function (item) { if (item.target) targetIds[item.id] = true })
        const ids = Object.keys(targetIds)
        for (let i = 0; i < ids.length; i++) {
          for (let j = i + 1; j < ids.length; j++) assert.ok(!alike(ids[i], ids[j]), mode + ' targets look alike: ' + ids[i] + '/' + ids[j])
        }
        level.items.forEach(function (item) {
          if (item.target) return
          ids.forEach(function (t) {
            assert.ok(item.id !== t && !alike(item.id, t), mode + ' clutter ' + item.id + ' looks like target ' + t + ' at ' + n)
          })
        })
      }
    })
  }
})

test('名单上的名字不重名，也不互相包含（比如“帽子”和“睡帽”）以免看错', function () {
  const { alike } = require('./items')
  const names = ITEMS.map(function (item) { return item })
  for (let i = 0; i < names.length; i++) {
    for (let j = 0; j < names.length; j++) {
      if (i === j) continue
      const a = names[i]
      const b = names[j]
      assert.notEqual(a.name, b.name)
      // 名字互相包含的两件，必须在同一个“像”组里（这样永远不会同关出现）
      if (b.name.indexOf(a.name) >= 0) assert.ok(alike(a.id, b.id), a.name + ' 包含于 ' + b.name)
    }
  }
})

test('难度坡度平缓：前 3 关东西少、点错不扣分，前 7 关每档只加一项，第 8 关起口味轮换，物品不小于 0.88', function () {
  const first = planFor(getTier(0))
  assert.deepEqual([first.types, first.copies, first.total, first.time, first.mistakes], [1, 3, 24, 120, 99])
  const second = planFor(getTier(1))
  assert.deepEqual([second.types, second.copies, second.total, second.time, second.mistakes], [2, 2, 30, 120, 99])
  const third = planFor(getTier(2))
  assert.deepEqual([third.types, third.copies, third.total, third.mistakes], [2, 2, 36, 99])
  // 前 3 关屋里不超过 36 件
  for (let n = 0; n <= 2; n++) assert.ok(planFor(getTier(n)).total <= 36 && planFor(getTier(n)).mistakes >= 90, 'gentle start ' + n)
  let prev = second
  for (let n = 2; n <= 6; n++) {
    const cur = planFor(getTier(n))
    assert.ok(cur.total >= prev.total && cur.targets >= prev.targets, 'grows ' + n)
    assert.ok(cur.scale <= prev.scale + 1e-9 && cur.deep >= prev.deep - 1e-9 && cur.mistakes <= prev.mistakes, 'harder ' + n)
    // 每档最多变两项：样数、每样个数里最多动一个，时间不减
    const knobs = (cur.types !== prev.types) + (cur.copies !== prev.copies)
    assert.ok(knobs <= 1, 'one knob at ' + n)
    assert.ok(cur.time >= prev.time, 'time ' + n)
    prev = cur
  }
  // 第 8 关（clears=7）起三种口味轮换（第 10、20… 关是大关，第 11、21… 关是轻松关），每种口味自己越来越难
  const flavors = [7, 8, 12].map(function (n) { return planFor(getTier(n)).flavor })
  assert.deepEqual(flavors.slice().sort(), ['deep', 'standard', 'wide'])
  const byFlavor = {}
  for (let n = 7; n <= 80; n++) {
    const p = planFor(getTier(n))
    assert.ok(p.scale >= MIN_SCALE - 1e-9, 'scale floor ' + n)
    assert.ok(p.total <= MAX_TOTAL, 'total cap ' + n)
    const last = byFlavor[p.flavor]
    if (last) {
      assert.ok(p.total >= last.total && p.scale <= last.scale + 1e-9 && p.deep >= last.deep - 1e-9 && p.mistakes <= last.mistakes, 'flavor ' + p.flavor + ' at ' + n)
    }
    byFlavor[p.flavor] = p
  }
  const wide = [7, 8, 12].map(function (n) { return planFor(getTier(n)) }).filter(function (p) { return p.flavor === 'wide' })[0]
  assert.ok(wide.types >= 8 && wide.copies === 2)
  const deep = [7, 8, 12].map(function (n) { return planFor(getTier(n)) }).filter(function (p) { return p.flavor === 'deep' })[0]
  assert.ok(deep.deepTargets && deep.types === 3 && deep.copies === 4)
  for (let n = 0; n <= 60; n++) assert.ok(planFor(getTier(n)).scale >= MIN_SCALE, 'scale ' + n)
  // 首页/结果页的“下一关”说明照常可用
  assert.equal(nextLine(getTier(0), 'checklist'), '找齐 3 个同样的东西')
  assert.equal(nextLine(getTier(1), 'checklist'), '2 样，每样 2 个')
  assert.equal(nextLine(getTier(3), 'checklist'), '2 样，每样 3 个，6 颗爱心')
  assert.equal(nextLine(getTier(0), 'relay'), '你找 3 个，朋友找另外 3 个')
  assert.equal(nextLine(getTier(7), 'relay'), '你找 8 个，朋友找另外 8 个')
  assert.ok(nextLine(getTier(1), 'mismatch').indexOf('放错') < 0)
  assert.ok(nextLine(getTier(2), 'mismatch').indexOf('件东西放错房间') >= 0)
  assert.ok(nextLine(getTier(8), 'mismatch').indexOf('外来物') >= 0)
})

// 3D 物品要完整露出、还得放得下（窗台这类深位置很窄），所以不是每个目标都能放进“藏得深”的位置：
// 宽裕的深位置用完了才放浅处，大多数（七成以上）还在深位置
test('深藏口味：目标大多在藏得深的位置', function () {
  const n = [7, 8, 12].filter(function (k) { return planFor(getTier(k)).flavor === 'deep' })[0]
  const spots = {}
  room.checklistSpots().forEach(function (s) { spots[[s.ax, s.ay, s.az].join(',')] = s })
  let deep = 0
  let total = 0
  for (let seed = 0; seed < 10; seed++) {
    const level = buildLevel({ seed: 40 + seed, mode: 'checklist', tier: getTier(n), seat: 'a' })
    level.items.filter(function (item) { return item.target }).forEach(function (item) {
      total += 1
      if (spots[[item.ax, item.ay, item.az].join(',')].deep) deep += 1
    })
  }
  assert.ok(deep / total >= 0.7, 'deep targets ' + deep + '/' + total)
})

test('物品放在合理的房间：杂物大多对口、地板位只放能放地上的、错位模式普通物品全部放对、清单不拿 3D 摆件当目标', function () {
  const spots = {}
  room.checklistSpots().forEach(function (s) { spots[[s.ax, s.ay, s.az].join(',')] = s })
  let home = 0
  let normals = 0
  ;['checklist', 'mismatch', 'relay', 'rush'].forEach(function (mode) {
    for (let n = 0; n <= 20; n += 2) {
      for (let seed = 0; seed < 4; seed++) {
        const level = buildLevel({ seed: 900 + seed * 13 + n, mode: mode, tier: getTier(n), seat: 'a' })
        level.items.forEach(function (item) {
          const def = itemById(item.id)
          const spot = spots[[item.ax, item.ay, item.az].join(',')]
          assert.ok(spot, 'item sits on a real spot')
          if (isFloor(spot)) assert.ok(canFloor(def), item.id + ' on the floor at ' + mode + n)
          if (item.target && (mode === 'checklist' || mode === 'relay')) assert.ok(!def.prop, 'prop target ' + item.id)
          if (item.role !== 'normal' || item.target) return
          if (mode === 'mismatch' || mode === 'rush') assert.ok(fitsRoom(def, item.room), mode + ' ' + item.id + ' in ' + item.room)
          if (mode === 'checklist') {
            normals++
            if (fitsRoom(def, item.room)) home++
          }
        })
      }
    }
  })
  assert.ok(home / normals >= 0.7, 'clutter in its own room ' + (home / normals).toFixed(2))
})

test('物品数据：每件普通物品都有房间标签，大小档只有三种，玩偶算“像外来物”', function () {
  ITEMS.forEach(function (item) {
    if (item.role === 'normal') assert.ok(item.rooms && item.rooms.length, item.id + ' rooms')
    assert.ok([0.85, 1, 1.15].indexOf(item.size) >= 0, item.id + ' size')
  })
  ;['bear', 'bunny', 'robot'].forEach(function (id) {
    assert.ok(itemById(id).odd)
    assert.ok(alike(id, 'lion') && alike(id, 'cow') && alike(id, 'penguin'))
  })
  ;['lamp', 'globe', 'plant', 'clock', 'book', 'towel', 'basket', 'bucket', 'mirror', 'photo', 'pillow'].forEach(function (id) {
    assert.ok(itemById(id).prop, id + ' prop')
  })
  assert.equal(itemById('key').size, 0.85)
  assert.equal(itemById('umbrella').size, 1.15)
  assert.ok(canFloor(itemById('ball')) && !canFloor(itemById('pot')) && !canFloor(itemById('keyboard')))
})

test('新手教程关：清单 1 样 × 3 个，两个在开局房间、一个在隔壁，时间足、不限点错', function () {
  for (let seed = 0; seed < 30; seed++) {
    const level = buildLevel({ seed: 300 + seed * 7, mode: 'relay', tier: warmupTier(), seat: 'a', phase: 'tutorial' })
    const targets = level.items.filter(function (item) { return item.target })
    assert.equal(level.mode, 'checklist')
    assert.equal(level.phase, 'tutorial')
    assert.equal(targets.length, 3)
    assert.equal(targets[0].id, targets[2].id)
    assert.ok(level.items.length >= 20 && level.items.length <= 28)
    assert.ok(level.time >= 300)
    assert.ok(level.maxMistakes >= 90 && !level.showMistakes)
    const tut = level.tutorial
    assert.ok(tut && tut.startRoom && tut.nextRoom && tut.startRoom !== tut.nextRoom)
    assert.ok(room.neighborRooms(tut.startRoom).indexOf(tut.nextRoom) >= 0)
    assert.deepEqual(tut.firstUids, [targets[0].uid, targets[1].uid])
    assert.equal(tut.lastUid, targets[2].uid)
    assert.equal(targets[0].room, tut.startRoom)
    assert.equal(targets[1].room, tut.startRoom)
    assert.equal(targets[2].room, tut.nextRoom)
    // 开局镜头对准开局房间，前两个在画面里，第 3 个要滑过去才看得见
    const cam = room.makeCamera()
    cam.aspect = 0.7
    const start = room.startCamera(cam, targets[0], false, level)
    assert.deepEqual(start, room.focusRoom(cam, tut.startRoom))
    assert.ok(room._framedIn(tut.startRoom, targets[0]) && room._framedIn(tut.startRoom, targets[1]), 'first two in the opening shot')
    assert.ok(!room._seenIn(tut.startRoom, targets[2]), 'last one is next door, not in the opening shot')
  }
})

test('接力：跟同一关清单一样多（至少 6 个），两人各一半，朋友分到的不少于一半；时间按自己的件数给、不随关数减', function () {
  for (let n = 0; n <= 20; n++) {
    const tier = getTier(n)
    const a = buildLevel({ seed: 70 + n, mode: 'relay', tier: tier, seat: 'a' })
    const b = buildLevel({ seed: 70 + n, mode: 'relay', tier: tier, seat: 'b' })
    const total = a.items.filter(function (item) { return item.target }).length
    const mineA = a.items.filter(function (item) { return item.mine }).length
    const mineB = b.items.filter(function (item) { return item.mine }).length
    assert.equal(total, Math.max(6, planFor(tier).targets), 'relay total = checklist targets at ' + n)
    if (n === 0) assert.equal(mineA, 3, 'relay starts at 3 each')
    assert.equal(mineA + mineB, total)
    assert.ok(mineB >= total / 2 && mineA === Math.floor(total / 2), 'friend gets at least half at ' + n)
    // 每张目标都是不同的一种（每人一样一个盒子）
    assert.equal(new Set(a.items.filter(function (item) { return item.target }).map(function (item) { return item.id })).size, total)
    // 时间按自己的件数给：件数一样时间就一样，件数多时间多
    assert.equal(a.time, relayTime(mineA))
    assert.equal(b.time, relayTime(mineB))
    assert.ok(a.time >= 100 && a.time / mineA >= 6, 'enough time at ' + n)
    // 下一关说明和实际一致
    assert.equal(nextLine(tier, 'relay'), '你找 ' + mineA + ' 个，朋友找另外 ' + mineB + ' 个')
  }
  // 第 8 关（n=7）每人十多个，比原来的 4 个重得多
  assert.equal(relayShare(getTier(7), 'a'), 8)
  assert.equal(relayTargetCount(getTier(20)), Math.max(6, planFor(getTier(20)).targets))
})

test('第 1 关不会和新手教程找同一种东西（任意种子、清单和接力都一样）', function () {
  // 对照实际开局参数，确保排除的是玩家练习过的目标。
  const spec = require('./round-spec').tutorialOf({}, 'checklist')
  assert.equal(spec.seed, TUTORIAL_SEED)
  const tut = buildLevel({ seed: TUTORIAL_SEED, mode: 'checklist', tier: getTier(0), seat: 'a', phase: 'tutorial' })
  const tutIds = Array.from(new Set(tut.items.filter(function (item) { return item.target }).map(function (item) { return item.id })))
  assert.deepEqual(tutorialTargetIds(), tutIds)
  for (let seed = 0; seed < 200; seed++) {
    ;['checklist', 'relay'].forEach(function (mode) {
      const level = buildLevel({ seed: seed * 7919 + 3, mode: mode, tier: getTier(0), seat: 'a', phase: 'formal' })
      level.items.forEach(function (item) {
        if (item.target) assert.ok(tutIds.indexOf(item.id) < 0, mode + ' level 1 repeats tutorial ' + item.id + ' at seed ' + seed)
      })
    })
  }
  // 第 2 关起照常能挑到它（只排除第 1 关）
  let seen = false
  for (let seed = 0; seed < 400 && !seen; seed++) {
    const level = buildLevel({ seed: seed, mode: 'checklist', tier: getTier(1), seat: 'a', phase: 'formal' })
    seen = level.items.some(function (item) { return item.target && tutIds.indexOf(item.id) >= 0 })
  }
  assert.ok(seen, 'tutorial type still appears from level 2')
})

test('不速之客第 3 关起：约 1/3 目标是放错房间的家里东西，真的放在明显不对的屋里；普通杂物照旧全放对', function () {
  const { fitsRoom } = require('./items')
  for (let n = 0; n <= 14; n++) {
    for (let seed = 0; seed < 12; seed++) {
      const level = buildLevel({ seed: 4100 + seed * 17 + n, mode: 'mismatch', tier: getTier(n), seat: 'a' })
      const targets = level.items.filter(function (item) { return item.target })
      const astray = targets.filter(function (item) { return item.astray })
      if (n < 2) assert.equal(astray.length, 0, 'no misplaced items before level 3')
      else {
        assert.ok(astray.length >= 1 && astray.length <= Math.ceil(targets.length / 3) + 0, 'about a third at ' + n)
        assert.equal(level.objective, '找出不该在这儿的东西')
      }
      astray.forEach(function (item) {
        const def = itemById(item.id)
        assert.ok(def.wrongRooms.indexOf(item.room) >= 0, item.id + ' clearly misplaced, not in ' + item.room)
        assert.ok(!fitsRoom(def, item.room), item.id + ' must not fit ' + item.room)
        assert.ok(level.items.filter(function (o) { return o.id === item.id }).length === 1, 'no second ' + item.id + ' as clutter')
      })
      level.items.forEach(function (item) {
        if (!item.target) assert.ok(fitsRoom(itemById(item.id), item.room), 'clutter in its room: ' + item.id + ' in ' + item.room)
      })
    }
  }
})

test('同一颗种子摆出同一张桌子', function () {
  const tier = getTier(2)
  const a = buildLevel({ seed: 42, mode: 'relay', tier: tier, seat: 'a', phase: 'formal' })
  const b = buildLevel({ seed: 42, mode: 'relay', tier: tier, seat: 'b', phase: 'formal' })
  assert.deepEqual(
    a.items.map(function (item) { return [item.id, item.x, item.y, item.rot] }),
    b.items.map(function (item) { return [item.id, item.x, item.y, item.rot] })
  )
  const aMine = a.items.filter(function (item) { return item.mine }).map(function (item) { return item.uid })
  const bMine = b.items.filter(function (item) { return item.mine }).map(function (item) { return item.uid })
  aMine.forEach(function (uid) {
    assert.equal(bMine.indexOf(uid), -1)
  })
  const targets = a.items.filter(function (item) { return item.target })
  assert.equal(aMine.length + bMine.length, targets.length)
  assert.ok(aMine.length > 0)
  assert.ok(bMine.length > 0)
})

test('错位关里，外来的东西都是目标；普通东西只有放错房间的才是目标', function () {
  const level = buildLevel({ seed: 7, mode: 'mismatch', tier: getTier(4), seat: 'a', phase: 'formal' })
  level.items.forEach(function (item) {
    if (item.role === 'foreign') assert.equal(item.target, true)
    if (item.role === 'normal') assert.equal(item.target, !!item.astray)
  })
  assert.ok(level.items.some(function (item) { return item.target }))
})

test('存档只保留更好的用时', function () {
  const save = createSave(memory())
  save.addClear('mismatch', 20)
  save.addClear('mismatch', 30.04)
  assert.equal(save.load().clears, 2)
  assert.equal(save.load().best.mismatch, 20)
  save.addClear('checklist', 11.26)
  assert.equal(save.load().best.checklist, 11.3)
  assert.equal(save.load().warmupDone, true)
})

test('记忆关的目标各不相同', function () {
  const tier = getTier(6)
  const level = buildLevel({ seed: 9, mode: 'memory', tier: tier, seat: 'a', phase: 'formal' })
  assert.equal(level.objective, '先记住，再去找')
  assert.equal(level.time, checklistTime(tier.time))
  const targets = level.items.filter(function (item) { return item.target })
  const ids = {}
  assert.equal(targets.length, tier.targets)
  targets.forEach(function (item) {
    assert.equal(item.role, 'normal')
    assert.equal(item.mine, true)
    assert.equal(ids[item.id], undefined)
    ids[item.id] = true
  })
})

test('连找用满档位时间，外来的都算目标', function () {
  for (let n = 0; n <= 20; n++) {
    const tier = getTier(n)
    const level = buildLevel({ seed: 3000 + n, mode: 'rush', tier: tier, seat: 'a', phase: 'formal' })
    assert.equal(level.time, checklistTime(tier.time), 'time ' + n)
    assert.equal(level.objective, '限时把不该出现的都点出来')
    const targets = level.items.filter(function (item) { return item.target })
    assert.ok(targets.length >= Math.min(9, tier.targets) && targets.length <= 9, 'rush targets ' + n)
    const ids = {}
    level.items.forEach(function (item) {
      if (item.target) {
        assert.equal(ids[item.id], undefined)
        ids[item.id] = true
      }
      if (item.role === 'foreign') {
        assert.equal(item.target, true)
        assert.equal(item.mine, true)
      }
      if (item.role === 'normal') assert.equal(item.target, false)
    })
    assert.ok(level.items.some(function (item) { return item.role === 'normal' }))
  }
})

test('每个模式各算各的关数（玩错位不会跳过清单的引导关）', function () {
  const save = createSave(memory())
  save.addClear('mismatch', 20)
  save.addClear('mismatch', 22)
  save.addClear('checklist', 30)
  assert.equal(save.clearsFor('mismatch'), 2)
  assert.equal(save.clearsFor('checklist'), 1)
  assert.equal(save.clearsFor('relay'), 0)
  assert.equal(save.load().clears, 3)
})

test('老存档只有总关数：记到上次玩的模式上；坏数据不会出 NaN', function () {
  const store = memory()
  store.set('zhaoyizhao-save-v3', JSON.stringify({ clears: 5, lastMode: 'checklist', best: { mismatch: 'x', checklist: 1e12 } }))
  const save = createSave(store)
  assert.equal(save.clearsFor('checklist'), 5)
  assert.equal(save.clearsFor('mismatch'), 0)
  assert.equal(save.load().best.checklist, undefined)
  store.set('zhaoyizhao-save-v3', '{坏掉的 json')
  assert.equal(createSave(store).clearsFor('checklist'), 0)
})

test('连找纪录记个数', function () {
  const save = createSave(memory())
  save.addClear('rush', 40, 6)
  save.addClear('rush', 12, 4)
  assert.equal(save.load().clears, 2)
  assert.equal(save.load().bestFound.rush, 6)
  assert.equal(save.load().best.rush, undefined)
})

test('道具没有重复 id', function () {
  const ids = {}
  ITEMS.forEach(function (item) {
    assert.equal(ids[item.id], undefined)
    ids[item.id] = true
    assert.ok(item.name)
    assert.ok(item.src.indexOf(item.id) >= 0)
  })
})

test('新手教程：欢迎 → 收纳盒 → 手指指第一个 → 再找一个 → 隔壁最后一个 → 庆祝 → 完成卡', function () {
  const T = tutorial.TEXT
  const tut = tutorial.createTutorial({ firstUids: ['a-0', 'a-1'], lastUid: 'a-2' })
  let left = ['a-0', 'a-1', 'a-2']
  assert.equal(tut.step, 'welcome')
  assert.deepEqual(tutorial.view(tut, left), {})
  tutorial.advance(tut)
  assert.equal(tutorial.view(tut, left).mask, 'shelf')
  tutorial.advance(tut)
  let v = tutorial.view(tut, left)
  assert.equal(tut.step, 'point')
  assert.equal(v.finger, 'tap')
  assert.equal(tutorial.target(tut, left), 'a-0')
  // 点到别处：气泡轻轻提醒，过一会儿换回来；点错不改步骤
  tutorial.missed(tut)
  assert.equal(tutorial.view(tut, left).bubble, T.pointMiss)
  tutorial.tick(tut, 2)
  assert.equal(tutorial.view(tut, left).bubble, T.point)
  // 找到第一个：夸一句，然后“再找一个”（不给手指），5 秒没找到闪一圈
  left = ['a-1', 'a-2']
  tutorial.found(tut, 'a-0', left.length)
  assert.equal(tutorial.view(tut, left).bubble, T.praise1)
  tutorial.tick(tut, tutorial.PRAISE)
  v = tutorial.view(tut, left)
  assert.equal(tut.step, 'again')
  assert.ok(!v.finger && !v.flash)
  assert.equal(tutorial.target(tut, left), 'a-1')
  tutorial.tick(tut, tutorial.AGAIN_FLASH)
  assert.ok(tutorial.view(tut, left).flash)
  // 第二个：隔壁那个，先教拖动，拖了换成捏合/全屋，10 秒没找到高亮放大镜，用了放大镜指橙色圈
  left = ['a-2']
  tutorial.found(tut, 'a-1', left.length)
  assert.equal(tutorial.view(tut, left).bubble, T.praise2)
  tutorial.tick(tut, tutorial.PRAISE)
  assert.equal(tut.step, 'last')
  assert.equal(tutorial.view(tut, left).finger, 'drag')
  tutorial.dragged(tut)
  assert.equal(tutorial.view(tut, left).bubble, T.zoom)
  assert.equal(tutorial.view(tut, left).ring, 'all')
  tutorial.tick(tut, tutorial.LENS_AFTER)
  assert.equal(tutorial.view(tut, left).mask, 'lens')
  tutorial.hinted(tut)
  assert.equal(tutorial.view(tut, left).bubble, T.lensUsed)
  tutorial.found(tut, 'a-2', 0)
  assert.equal(tut.step, 'finale')
  tutorial.finish(tut)
  assert.equal(tut.step, 'done')
})

test('新手教程：顺序打乱（先在隔壁找到了）也能走完，不卡步骤', function () {
  const tut = tutorial.createTutorial({ firstUids: ['a-0', 'a-1'], lastUid: 'a-2' })
  tutorial.advance(tut)
  tutorial.advance(tut)
  tutorial.found(tut, 'a-2', 2)
  tutorial.tick(tut, tutorial.PRAISE)
  assert.equal(tut.step, 'again')
  assert.equal(tutorial.target(tut, ['a-0', 'a-1']), 'a-0')
  tutorial.found(tut, 'a-0', 1)
  tutorial.tick(tut, tutorial.PRAISE)
  assert.equal(tut.step, 'last')
  // 剩下的不在隔壁：不教“去隔壁”，直接说找找看
  const v = tutorial.view(tut, ['a-1'])
  assert.equal(v.bubble, tutorial.TEXT.lastNear)
  assert.ok(!v.finger)
  // 连着点太快（还在夸的时候又找到一个）也照样收尾
  const fast = tutorial.createTutorial({ firstUids: ['a-0', 'a-1'], lastUid: 'a-2' })
  tutorial.advance(fast)
  tutorial.advance(fast)
  tutorial.found(fast, 'a-0', 2)
  tutorial.found(fast, 'a-1', 1)
  tutorial.found(fast, 'a-2', 0)
  assert.equal(fast.step, 'finale')
})

test('新手教程：完成/跳过标记教程和热身；第一次进第 1 关，重玩回首页；不动关数和星星，找到的进图鉴', function () {
  const save = createSave(memory())
  assert.equal(tutorial.needed(save.load()), true)
  const calls = []
  const app = {
    save: save,
    openHome: function () { calls.push('home') },
    begin: function (mode, noTutorial) { calls.push('begin:' + mode + ':' + noTutorial) },
  }
  // 第一次（新玩家点“开始”）：跳过 → 标记完成，直接进所选玩法
  tutorial.leave(app, { review: false, mode: 'mismatch', foundIds: [] })
  assert.deepEqual(calls, ['begin:mismatch:true'])
  let data = save.load()
  assert.equal(data.tutorialDone, true)
  assert.equal(data.warmupDone, true)
  assert.equal(tutorial.needed(data), false)
  // 老玩家有进度：首页“？”重玩，完成后回首页，关数/星星/最好成绩都不变，找到的东西进图鉴
  save.beginRound({ mode: 'checklist', clears: 0, phase: 'formal' })
  save.addClear('checklist', 30, 3, { timeLimit: 100, timeLeft: 70, mistakes: 0, foundIds: ['frog'] })
  save.addClear('checklist', 40, 3, { timeLimit: 100, timeLeft: 60, mistakes: 0, foundIds: [] })
  const before = save.load()
  save.beginRound({ mode: 'checklist', clears: 0, phase: 'tutorial' })
  tutorial.leave(app, { review: true, mode: 'checklist', foundIds: ['apple'] })
  assert.equal(calls[calls.length - 1], 'home')
  const after = save.load()
  assert.deepEqual(after.clearsBy, before.clearsBy)
  assert.equal(after.clears, before.clears)
  assert.deepEqual(after.levels, before.levels)
  assert.equal(after.stars, before.stars)
  assert.deepEqual(after.best, before.best)
  assert.ok(after.collection.indexOf('apple') >= 0 && after.collection.indexOf('frog') >= 0)
  assert.equal(after.tutorialDone, true)
  // 老存档（有 warmupDone 或已有关数、没有 tutorialDone）读得进来，算老玩家，不再被拉进教程
  const old = memory()
  old.set('zhaoyizhao-save-v3', JSON.stringify({ clears: 5, clearsBy: { checklist: 5 }, warmupDone: true, lastMode: 'checklist' }))
  const oldData = createSave(old).load()
  assert.equal(oldData.warmupDone, true)
  assert.equal(oldData.clearsBy.checklist, 5)
  assert.equal(tutorial.needed(oldData), false)
})

test('200 关：每 10 关一个大关（名单更长、时间更多、可多错一次），后面跟一个轻松关；慢坡第 128 关左右到顶', function () {
  assert.equal(LEVEL_COUNT, 200)
  const kinds = { boss: 0, rest: 0 }
  for (let n = 0; n < LEVEL_COUNT; n++) {
    const kind = levelKind(n)
    if (kind !== 'normal') kinds[kind] += 1
    if ((n + 1) % 10 === 0) assert.equal(kind, 'boss', '第 ' + (n + 1) + ' 关是大关')
    const p = planFor(getTier(n))
    assert.ok(p.scale >= MIN_SCALE - 1e-9 && p.total <= MAX_TOTAL && p.targets >= 3 && p.targets <= 28, 'plan ' + n)
    if (kind === 'boss' && n >= 19) {
      const before = planFor(getTier(n - 3))
      assert.ok(p.targets >= before.targets, 'boss list ' + n)
      assert.ok(p.time > before.time, 'boss time ' + n)
      assert.ok(p.mistakes >= before.mistakes, 'boss mistakes ' + n)
    }
    if (kind === 'rest') {
      const boss = planFor(getTier(n - 1))
      assert.ok(p.targets < boss.targets && p.total < boss.total && p.scale > boss.scale, 'rest easier ' + n)
    }
  }
  assert.equal(kinds.boss, 20)
  assert.equal(kinds.rest, 19)
  // 慢坡：第 50 关比第 15 关难，第 150 关和第 199 关一样（到顶）
  const a = planFor(getTier(14))
  const b = planFor(getTier(49))
  assert.ok(b.total > a.total && b.scale < a.scale && b.deep > a.deep)
  const c = planFor(getTier(149))
  const d = planFor(getTier(198))
  assert.equal(c.total, MAX_TOTAL)
  assert.equal(d.total, MAX_TOTAL)
  // 所有关都摆得出来（隔几关抽查，三种玩法）
  for (let n = 0; n < LEVEL_COUNT; n += 13) {
    ;['checklist', 'mismatch', 'relay'].forEach(function (mode) {
      const level = buildLevel({ seed: 3000 + n, mode: mode, tier: getTier(n), seat: 'a', phase: 'formal' })
      assert.ok(level.items.length > 0, mode + ' ' + n)
    })
  }
})
