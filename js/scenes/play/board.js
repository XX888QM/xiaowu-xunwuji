const draw = require('../../draw')
const room = require('../../room3d')
const { sfx } = require('../../content')
const tutorial = require('../../game/tutorial')

// 统筹房间、线索和手指归属。按下、抬起必须是同一根手指，缩放或拖动不能顺便点中物件。
function createBoard(platform, round, camera, clues, crates, controls) {
  const { cam } = camera
  const { tutorial: tut, hintTotal, mystery } = round
  const pickable = round.items.filter(function (item) { return item.mine || item.target })
  let lookedAt = -1e9
  let noteUntil = 6

  function clueAt(e, box) {
    if (!clues) return -1
    return box.cells.findIndex(function (c) {
      return e.x >= c.x - 3 && e.x <= c.x + c.s + 3 && e.y >= c.y && e.y <= c.y + c.h
    })
  }

  function showNote(L) {
    return L.note && round.status === 'play' && !round.waitingForTip && round.intro <= 0 && (!L.note.compact ||
      (round.elapsed < noteUntil && !camera.dragging() && !camera.flying() && !round.hint))
  }

  function onMap() {
    return clues && round.status === 'play' && !round.waitingForTip && round.intro <= 0 && camera.onMap()
  }

  function roomAt(e, box) {
    return onMap() && box.rooms.find(function (b) { return draw.hit(e.x, e.y, b) })
  }

  function found(item) {
    if (!clues) return
    clues.found(item, round.clock)
    // 同种物品有多件。找到另一件也能推进集章，旧的自动圈不能把镜头带回上一步。
    const { trail, hint } = round
    if (hint && trail && !trail.done && !trail.missed && !clues.current() &&
        round.byUid[hint.uid].id !== trail.ids[trail.index]) {
      round.clearOtherHint(item)
    }
    noteUntil = round.elapsed + (mystery ? 7 : 2)
  }

  function controlAt(e, box) {
    if (draw.hit(e.x, e.y, box.back)) return 'back'
    if (hintTotal > 0 && draw.hit(e.x, e.y, box.hint)) return 'hint'
    if (draw.hit(e.x, e.y, box.all)) return 'all'
    if (clues) {
      const i = clueAt(e, box)
      const dest = roomAt(e, box)
      if (i >= 0) return 'box-' + i
      if (dest) return 'room-' + dest.pin.id
      if (box.note.compact && showNote(box) && draw.hit(e.x, e.y, box.note)) return 'note'
    }
    return ''
  }

  function activate(id) {
    if (id === 'back' || id === 'hint') return id
    if (id === 'note') {
      noteUntil = 0
      return
    }
    if (id === 'all') camera.toggleAll()
    else if (id.indexOf('room-') === 0) camera.focusRoom(id.slice(5))
    else if (id.indexOf('box-') === 0) {
      const b = crates.boxes[Number(id.slice(4))]
      round.shortenIntro(0)
      clues.select(b.id, round.clock)
      round.clearOtherHint(clues.current())
      noteUntil = round.elapsed + 7
      crates.hop(b)
    } else return
    lookedAt = round.elapsed
    sfx(platform, 'tap')
  }

  function pointer(e, box) {
    if (camera.tracking(e.id)) {
      const action = camera.pointer(e, box.board)
      if (tut && action === 'drag') tutorial.dragged(tut)
      if (action === 'look') lookedAt = round.elapsed
      return action
    }
    if (e.type === 'down') {
      if (controls.controlId != null) {
        if (e.id !== controls.controlId) controls.press = ''
        return
      }
      controls.press = controlAt(e, box)
      if (controls.press) {
        if (camera.dragging()) {
          camera.markMulti()
          controls.press = ''
        } else controls.controlId = e.id
      } else if (draw.hit(e.x, e.y, box.board)) {
        // 开局横幅还在：按一下先把它收起来，这一下不算点物品。
        if (round.intro > 0) round.shortenIntro(0.3)
        else camera.pointer(e, box.board)
      }
      return
    }
    if (controls.controlId !== e.id || (e.type !== 'up' && e.type !== 'cancel')) return
    controls.controlId = null
    const was = controls.press
    controls.press = ''
    if (e.type === 'up' && was && was === controlAt(e, box)) return activate(was)
  }

  function pick(sx, y, B) {
    let hit = room.pick(round.items, sx, y, B, cam, round.clock)
    if (hit && !hit.item.mine && !hit.item.target && !hit.item.bonus && !hit.tight) {
      // 只是宽容圈蹭到杂物，优先找圈里的目标，否则按空点处理。
      hit = room.pick(pickable, sx, y, B, cam, round.clock)
    }
    return hit
  }

  function choices() {
    const left = round.remaining()
    const trail = round.trail
    if (!trail || trail.missed || trail.done) return left
    const step = left.filter(item => item.id === trail.ids[trail.index])
    return step.length ? step : left
  }

  function useHint(B) {
    let target = clues && clues.current()
    if (!target && !tut && !round.hint && round.hints > 0 && B) {
      const left = choices()
      target = left.find(function (v) { return room.canSee(v, B, cam, round.clock) }) || left[0]
    }
    const action = round.useHint(target && target.uid)
    if (action === 'spent' || !action) return action
    if (action === 'start') sfx(platform, 'tap')
    camera.focusItem(round.byUid[round.hint.uid])
    return action
  }

  function idleFlash(B) {
    // 主动逛房间、刚读完线索或镜头还在移动时，不抢走玩家的视角。
    if (!B || camera.dragging() || controls.controlId != null || camera.flying() || onMap() || round.elapsed - lookedAt < 4) return
    const target = clues && clues.current()
    const left = target ? [target] : choices()
    if (!left.length) return
    let item = left.find(function (v) { return room.onScreen(v, B, cam, round.clock) })
    if (!item) {
      item = left.find(function (v) { return room.canSee(v, B, cam, round.clock) }) || left[0]
      camera.focusItem(item)
    }
    round.flash(item.uid)
    sfx(platform, 'tap')
  }

  function wheel(e, B) {
    lookedAt = round.elapsed
    camera.wheel(e, B)
  }

  return { pointer, wheel, pick, found, useHint, idleFlash, showNote, onMap }
}

module.exports = { createBoard }
