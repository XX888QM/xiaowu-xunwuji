const room = require('../room3d')
const { houseById, isLoaded } = require('../world/houses/index')
const { YAW } = require('../world/house')
const ui = require('../ui-meta')
const draw = require('../draw')
const { paintAmbience } = require('./ambience')
const { icon } = require('../icons')

// 标题和底部纸页之间给小屋留出取景区。只转预览镜头，关卡的投影和点选不受影响。
function aimHome(cam, w, h, time, turn) {
  cam.aspect = w / Math.max(1, h)
  const all = room.focusAll(cam)
  const zoom = ui.clamp(0.77 + (cam.aspect - 1) * 0.12, 0.63, 0.92)
  cam.dist = all.dist * zoom
  cam.tx = all.tx + Math.sin(time * 0.12) * 0.55
  cam.tz = all.tz - 0.52
  cam.ty = 0.95
  cam.yaw = YAW + (turn || 0) + Math.sin(time * 0.15) * 0.036
  cam.pitch = 0.61
  return cam
}

function createPreview(app) {
  const cam = room.makeCamera()
  const empty = []
  let available
  let turning = null
  let angle = 0
  let target = 0
  let clock = 0
  let house = ''
  let since = 0
  function select(id) {
    if (id === house) return
    house = id
    since = 0
    angle = target = 0
    turning = null
    if (isLoaded(house) && app.platform.setBgm) app.platform.setBgm(house)
  }
  function update(dt) {
    clock += dt
    since += dt
    angle += (target - angle) * (1 - Math.exp(-dt * 14))
  }
  function pointer(e, rect) {
    if (e.type === 'down' && draw.hit(e.x, e.y, rect)) {
      turning = { id: e.id, x: e.x, initial: target }
    } else if (turning && turning.id === e.id) {
      if (e.type === 'move') target = ui.clamp(turning.initial - (e.x - turning.x) / rect.w, -0.47, 0.47)
      else turning = null
    }
  }
  function paint(ctx, w, h, rect) {
    const ready = isLoaded(house)
    const sky = houseById(house).sky || ['#88D8F5', '#C6EFF5', '#FFF1CC']
    draw.drawSky(ctx, w, h, sky)
    if (clock > 0 && available == null) available = room.available(app.platform)
    const top = Math.max(0, rect.y - 50)
    const board = { x: 0, y: top, w: w, h: rect.y + rect.h + 42 - top }
    if (available && ready) {
      ctx.save()
      ctx.globalAlpha *= ui.clamp(since * 4, 0, 1)
      room.paint(ctx, {
        platform: app.platform, board: board, cam: aimHome(cam, w, board.h, clock, angle),
        views: empty, images: app.images, clock: clock, maxDpr: 2, renderEvery: turning ? 1 : 2,
        house: house, progressive: true,
      })
      ctx.restore()
    } else if (!ready || available === false) {
      const cy = rect.y + rect.h * 0.47
      const size = Math.min(120, rect.h * 0.6)
      if (!ui.menuArt(ctx, app.images, 'cottage', w / 2, cy - 16, size)) {
        icon(ctx, 'house', w / 2, cy - 16, size * 0.72, '#22675E')
      }
      ctx.textAlign = 'center'
      ctx.fillStyle = '#49372F'
      ctx.font = 'bold 14px sans-serif'
      ctx.fillText(ready ? '此设备暂时无法显示小屋' : '开始时下载这栋小屋', w / 2, cy + size * 0.55 + 6)
    }
    const fade = ctx.createLinearGradient(0, 0, 0, rect.y + 62)
    fade.addColorStop(0, '#A0E1EA')
    fade.addColorStop(rect.y / (rect.y + 62) * 0.77, '#C8EFE9')
    fade.addColorStop(1, 'rgba(217,248,244,0)')
    ctx.fillStyle = fade
    ctx.fillRect(0, 0, w, rect.y + 62)
    const edge = rect.y + rect.h
    const ground = ctx.createLinearGradient(0, edge - 12, 0, edge + 38)
    ground.addColorStop(0, 'rgba(247,238,207,0)')
    ground.addColorStop(1, '#F7EECF')
    ctx.fillStyle = ground
    ctx.fillRect(0, edge - 12, w, h - edge + 12)
    ui.cloud(ctx, w * 0.035 + 9 * Math.sin(clock * 0.24), rect.y + 9, 26)
    ui.cloud(ctx, w * 0.954 + 7 * Math.cos(clock * 0.19), rect.y - 5, 17)
    if (ready && available) paintAmbience(ctx, rect, house, clock, angle, room.effectiveQuality(app.platform) === 'low')
  }
  return { select, paint, update, pointer }
}

module.exports = { createPreview, aimHome }
