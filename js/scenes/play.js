const draw = require('../draw')
const room = require('../room3d')
const { houseById } = require('../world/houses/index')
const { sfx } = require('../content')
const { createFx } = require('../fx')
const tutorial = require('../game/tutorial')
const skins = require('../skins')
const { CHEST_STARS } = require('../game/decor')
const { createClues } = require('../game/clues')
const { createRound } = require('../game/round-state')
const { trailFor } = require('../game/souvenirs')
const { replayOf } = require('../game/round-spec')
const { buildStats, settleRound } = require('../game/settle')
const { layoutMap, paintMap } = require('./room-map')
const { createCamera } = require('./play/camera')
const { createBoard } = require('./play/board')
const { createCrates } = require('./play/crates')
const { createFeedback } = require('./play/feedback')
const { createGuide } = require('./play/tutorial')
const { needsTip, createTip } = require('./play/mode-tip')
const { layoutPlay, layoutShelf, layoutBar } = require('./play/layout')
const { createHud } = require('./play/hud')
const { createOverlays, stageTitle, WIN_SLOW, WIN_BANNER, FAIL_BANNER } = require('./play/overlays')

const TOUR_STOP = 0.9 // 失败后镜头在每件漏掉的东西上停多久

function createPlayScene(app, payload) {
  const { level } = payload
  const { platform, images } = app
  const house = houseById(level.house)
  const saved = app.save.load()
  const round = createRound(payload, needsTip(platform, payload), trailFor(payload, saved, platform))
  const { mine, mystery, items: views, tutorial: tut } = round
  views.forEach(function (view, index) {
    Object.assign(view, { index, appear: 0, gone: 0, lift: 0 })
    app.motion.to(view, { appear: 1 }, {
      duration: 0.5,
      delay: Math.min(index, 12) * 0.04,
      ease: 'outCubic',
    })
  })
  const clues = payload.phase !== 'tutorial' && (mystery || level.mode === 'checklist' || level.mode === 'relay')
    ? createClues(mine, mystery, house.rooms) : null

  const fx = createFx()
  const colors = skins.activeSkin(saved.skin, saved.stars).crates
  const crates = createCrates(platform, images, round, colors, fx)
  const hud = createHud(round, clues, crates.boxById, images)
  const feedback = createFeedback(platform, app.motion, round, fx)
  const controls = { press: '', controlId: null, overlayDown: null }
  let box = null
  let pauseBox = null
  let finale = null
  let fail = null
  let debugFocus = 0
  let width, height, top, bottom

  const first = layoutPlay(platform.width, platform.height, platform.safe, crates.boxes.length, !!clues).board
  const camera = createCamera(platform, level, first.w / first.h, mine[0], !!(payload.tier && payload.tier.id === 0))
  const board = createBoard(platform, round, camera, clues, crates, controls)
  const overlays = createOverlays(payload, round, crates.boxes, screenOf, images)
  const tip = round.waitingForTip ? createTip(platform, images, round, level.seed, colors, overlays, controls) : null
  const guide = tut ? createGuide(round, platform, images, screenOf, controls, function () {
    const settled = !round.end()
    tutorial.leave(app, {
      review: payload.review, mode: payload.nextMode, settled,
      foundIds: settled ? [] : buildStats(level, round).foundIds,
    })
  }) : null

  function layout() {
    const { safe } = platform
    if (box && width === platform.width && height === platform.height && top === safe.top && bottom === safe.bottom) return box
    width = platform.width
    height = platform.height
    top = safe.top
    bottom = safe.bottom
    const L = layoutPlay(width, height, safe, crates.boxes.length, !!clues)
    if (box) {
      camera.resize(L.board.w / L.board.h)
      resetPress()
    }
    if (clues) L.rooms = layoutMap(L.board)
    layoutBar(L, width, !!tut, round.heartCount)
    crates.resize(L)
    feedback.resize(L)
    box = L
    return box
  }

  function screenOf(item) {
    const B = box ? box.board : { x: 0, y: 0, w: platform.width, h: platform.height }
    if (room.flyingVisual) {
      const s = room.flyingVisual(item, B, camera.cam, round.clock)
      return { x: s.x, y: s.y, size: s.size }
    }
    return { x: B.x + B.w / 2, y: B.y + B.h / 2, size: 48 }
  }

  function collected(item, vis) {
    board.found(item)
    hud.picked(item)
    crates.launch(item, vis)
    feedback.found(item, vis)
    if (round.status === 'clearing') camera.stop()
  }

  function tapBoard(x, y) {
    if (round.memoryLeft > 0) return
    const sx = x - feedback.shakeOffset()
    if (!draw.hit(sx, y, box.board)) return
    const far = camera.isFar()
    const hit = board.pick(sx, y, box.board)
    if (!hit) {
      if (far) feedback.zoomTip(x, y)
      else feedback.emptyTap(x, y)
      return
    }
    const { item, vis } = hit
    const action = round.pick(item.uid, far || vis.size < 14)
    if (action === 'found') collected(item, vis)
    else if (action === 'chest') {
      feedback.openChest(item, vis)
      const r = app.save.openChest(payload.clears | 0)
      app.toastMessage(r.fresh ? '发现彩蛋宝箱！多了 ' + CHEST_STARS + ' 颗星，可以拿去装修小屋' : '这个宝箱开过啦')
    } else if (action === 'friend') feedback.friend(vis)
    else if (action === 'zoom') feedback.zoomTip(x, y)
    else if (action === 'miss') {
      feedback.miss(x, y, hud)
      if (round.status === 'failing') startFail()
    }
  }

  function useHint() {
    if (board.useHint(box && box.board) === 'spent') app.toastMessage('这局的看一眼用完了')
  }

  function finish() {
    const result = settleRound(app.save, payload, round, platform)
    if (!result) return
    if (result.kind === 'tutorial-done') guide.done(result.doneLabel)
    else app.openResult(result)
  }

  function startFail() {
    // 镜头依次飞到最多 3 件没找到的东西（每种一件）
    const tour = []
    const seen = {}
    mine.forEach(function (item) {
      if (item.found || seen[item.id] || tour.length >= 3) return
      seen[item.id] = true
      tour.push(item)
    })
    fail = { t: 0, reason: round.reason, tour, idx: -1, at: -1, go: 0 }
    camera.cancel()
    camera.cancelFlight()
    feedback.fail()
  }

  // 失败巡视：镜头飞到一件，飞到了再停 TOUR_STOP 秒画圈，然后下一件
  function stepFail(dt) {
    const f = fail
    f.t += dt
    if (f.t < FAIL_BANNER) return
    if (f.idx >= 0 && f.at < 0) {
      if (!camera.flying() || f.t - f.go > 0.9) f.at = f.t
      return
    }
    if (f.idx >= 0 && f.t - f.at < TOUR_STOP) return
    f.idx += 1
    if (f.idx >= f.tour.length) {
      finish()
      return
    }
    f.at = -1
    f.go = f.t
    camera.focusItem(f.tour[f.idx])
  }

  function update(dt, activeDt) {
    if (round.paused) return
    round.tick(dt, activeDt, platform.now())
    // 完成卡仍要念出结尾，主动跳过时不让旧教程在下一局预热期间继续说话。
    if (guide && (!round.ended || tut.step === 'done')) guide.speak()
    const fdt = finale && finale.t < WIN_SLOW ? dt * 0.3 : dt
    fx.update(fdt)
    crates.step(fdt)
    feedback.step(dt)
    camera.step(dt, !!fail)
    if (round.ended) return
    if (fail) return stepFail(dt)
    if (round.status === 'clearing') {
      // 最后一件已经停止计时，等所有贴纸落进盒子再庆祝。
      if (crates.busy()) return
      if (!finale) {
        finale = { t: 0, reason: round.reason }
        camera.stop()
        feedback.win()
        crates.celebrate()
      }
      finale.t += dt
      if (finale.t >= WIN_SLOW + WIN_BANNER) finish()
      return
    }
    if (round.waitingForTip) tip.step(dt)
    else if (round.needsFlash()) board.idleFlash(box && box.board)
  }

  function paint(ctx) {
    const { width: w, height: h, safe } = platform
    const L = layout()
    const B = L.board
    const shakeX = feedback.shakeOffset()
    const mapVisible = board.onMap()

    // 统一顶栏底色，夜色或暖色小屋也能衬清计时和进度。
    if (!L.paper) {
      L.paper = ctx.createLinearGradient(0, 0, 0, h)
      L.paper.addColorStop(0, '#BBEAE3')
      L.paper.addColorStop(Math.min(B.y / h, 1), '#EDF8E9')
      L.paper.addColorStop(1, '#F4E4C5')
    }
    ctx.fillStyle = L.paper
    ctx.fillRect(0, 0, w, h)
    ctx.save()
    ctx.translate(shakeX, 0)
    draw.roundRect(ctx, B.x + 3, B.y + 5, B.w, B.h, 22)
    ctx.fillStyle = 'rgba(58, 42, 34, 0.16)'
    ctx.fill()
    // 房子窗口里先铺同一张天空（3D 的天是透明的）：里外天空颜色对得上，不会透出窗口阴影
    ctx.save()
    draw.roundRect(ctx, B.x, B.y, B.w, B.h, 22)
    ctx.clip()
    draw.drawSky(ctx, w, h, house.sky)
    room.paint(ctx, {
      board: B,
      cam: camera.cam,
      views: views,
      images: app.images,
      clock: round.clock,
      hintUid: round.hint && round.hint.uid,
      platform: platform,
      house: level.house,
    })
    if (mapVisible) {
      const chosen = clues.current()
      // 猜谜不提前透露稀客的位置。
      const lit = chosen && (!mystery || chosen.astray) && chosen.room
      paintMap(ctx, L.rooms, clues, lit, controls.press)
    }
    ctx.restore()
    draw.roundRect(ctx, B.x, B.y, B.w, B.h, 22)
    ctx.strokeStyle = '#725540'
    ctx.lineWidth = 2.5
    ctx.stroke()
    const winOn = finale && !(tut && tut.step === 'done')
    if (winOn) overlays.drawWin(ctx, L, finale)
    ctx.restore()

    // 盒盖从顶栏后面经过，半空的贴纸在最上层，落箱时交给收纳盒遮挡。
    crates.drawShelf(ctx, L, clues)
    hud.drawTrail(ctx, L)
    if (board.showNote(L)) hud.drawClue(ctx, L, mapVisible)
    hud.drawTopBar(ctx, L, controls.press)
    crates.drawFlyers(ctx, false)
    if (!fail && !finale) hud.drawCornerButtons(ctx, L, controls.press, camera.canReturn())
    ctx.save()
    ctx.translate(shakeX, 0)
    fx.draw(ctx, w)
    if (!finale && !fail) overlays.drawPeek(ctx, B, feedback.peek)
    if (winOn) overlays.drawWinBanner(ctx, L, finale)
    if (fail) overlays.drawFail(ctx, L, fail)
    ctx.restore()
    if (round.intro > 0) overlays.drawIntro(ctx, L)
    if (round.waitingForTip) tip.draw(ctx, L, w, h, safe)
    if (guide) guide.draw(ctx, L, w, h, safe)
    pauseBox = round.paused ? overlays.drawPause(ctx, w, h, safe, controls.press) : null
  }

  function resetPress() {
    controls.press = ''
    controls.controlId = null
    controls.overlayDown = null
    pauseBox = null
  }

  function pause() {
    camera.cancel()
    resetPress()
    round.pause()
  }

  function resume() {
    resetPress()
    round.resume(platform.now())
  }

  function pausePointer(e) {
    if (!pauseBox) return
    const buttons = pauseBox.buttons
    if (e.type === 'down') {
      controls.press = ''
      controls.overlayDown = e.id
      for (let i = 0; i < buttons.length; i++) {
        if (draw.hit(e.x, e.y, buttons[i])) controls.press = buttons[i].id
      }
      return
    }
    if (e.type !== 'up' || controls.overlayDown !== e.id) return
    const was = controls.press
    controls.press = ''
    controls.overlayDown = null
    for (let i = 0; i < buttons.length; i++) {
      if (buttons[i].id !== was || !draw.hit(e.x, e.y, buttons[i])) continue
      sfx(platform, 'tap')
      if (was === 'resume') resume()
      else if (was === 'retry') app.openPlay(replayOf(payload))
      else if (was === 'home') app.openHome()
      else if (was === 'settings') app.openSettings('pause')
      return
    }
    if (!draw.hit(e.x, e.y, pauseBox.card)) resume()
  }

  function pointer(e) {
    if (!box) return
    if (e.type === 'cancel' && (round.paused || (guide && guide.modal()) || round.waitingForTip)) {
      controls.press = ''
      controls.overlayDown = null
      return
    }
    if (round.paused) return pausePointer(e)
    if (round.waitingForTip) return tip.pointer(e)
    if (guide && guide.pointer(e)) return
    if (fail) {
      if (e.type === 'down' && fail.t > 0.45) finish()
      return
    }
    if (round.status !== 'play') return
    const action = board.pointer(e, box)
    if (action === 'back') {
      sfx(platform, 'tap')
      pause()
    } else if (action === 'tap') {
      const before = round.found
      tapBoard(e.x, e.y)
      if (tut && round.found === before) tutorial.missed(tut)
    } else if (action === 'hint') useHint()
  }

  function wheel(e) {
    if (round.paused || round.status !== 'play' || !box || (guide && guide.modal()) || round.waitingForTip) return
    board.wheel(e, box.board)
  }

  function key(key) {
    if (guide && key === 'Enter' && !round.paused) return guide.enter()
    if (round.waitingForTip && !round.paused) {
      if (key === 'Enter') return tip.close()
      if (key === 'n' || key === 'l') tip.close()
    }
    if (round.status !== 'play') return
    if (key === 'Escape') return round.paused ? resume() : pause()
    if (round.paused) return
    if (key === 'h' || key === 'H') return useHint()
    if (platform.kind !== 'web') return
    // 网页预览：一键找齐、失败巡视、宝箱和剩余目标定位。
    if (key === 'n') {
      round.skipPreview()
      round.remaining().forEach(function (item) {
        const vis = screenOf(item)
        if (round.pick(item.uid) === 'found') collected(item, vis)
      })
    } else if (key === 'l' && !tut) {
      round.fail('time')
      startFail()
    } else if (key === 'c') {
      const chest = views.find(function (item) { return item.bonus && !item.found })
      if (chest) camera.focusItem(chest)
    } else if (key === 'f') {
      const left = round.remaining()
      if (left.length) {
        debugFocus = (debugFocus + 1) % left.length
        camera.focusItem(left[debugFocus])
      }
    }
  }

  function destroy() {
    fx.clear()
    if (tut && platform.hush) platform.hush()
  }

  return { update, draw: paint, pointer, handlesCancel: true, blur: pause, wheel, key, destroy }
}

module.exports = { createPlayScene, layoutPlay, layoutShelf, stageTitle }
