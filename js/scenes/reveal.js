// 进屋时圆镜内是新房、圆镜外是上一帧，避免两张卡片的字交叠。镜框离开最远的屏幕角后结束。
function revealRoom(ctx, previous, w, h, progress) {
  const cx = w / 2
  const cy = h * 0.54
  const t = Math.max(0, Math.min(1, progress))
  if (t >= 1) return
  const radius = (Math.hypot(cx, cy) + 9) * (1 - (1 - t) ** 2)
  const turn = Math.PI * 2
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, w, h)
  ctx.moveTo(cx + radius, cy)
  ctx.arc(cx, cy, radius, 0, -turn, true)
  ctx.closePath()
  ctx.clip()
  ctx.drawImage(previous, 0, 0, w, h)
  ctx.restore()
  if (radius < 3) return
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(Math.PI * (0.2 + t * 0.1))
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(radius, 0)
  ctx.lineTo(radius + Math.min(55, radius * 0.53), 0)
  ctx.strokeStyle = '#724325'
  ctx.lineWidth = 17
  ctx.stroke()
  ctx.strokeStyle = '#D99850'
  ctx.lineWidth = 11
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(0, 0, radius, 0, turn)
  ctx.lineWidth = 10
  ctx.strokeStyle = '#8B4F22'
  ctx.stroke()
  ctx.lineWidth = 7
  ctx.strokeStyle = '#FFCB59'
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(0, 0, radius + 1, Math.PI * 0.86, Math.PI * 1.16)
  ctx.lineWidth = 2.5
  ctx.strokeStyle = '#FFF8CD'
  ctx.stroke()
  ctx.restore()
}
module.exports = { revealRoom }
