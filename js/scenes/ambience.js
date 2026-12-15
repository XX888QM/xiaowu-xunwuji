// 景窗使用逻辑像素。每一笔的位置只取决于秒数和镜头转角，切换小屋不留粒子。
const TAU = Math.PI * 2
const petals = ['#FF9B8D', '#FFE7B5', '#FFB6A0']
const leaves = ['#81B45A', '#D9B849', '#47966A']
const bubbles = ['#FFABDB', '#9EDCFF', '#B9FFEB']

function cycle(n) { return n - Math.floor(n) }

function disc(ctx, x, y, r, color) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, TAU)
  ctx.fillStyle = color
  ctx.fill()
}

function sunlight(ctx, x, y, r) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, r)
  light.addColorStop(0, 'rgba(255,255,226,0.98)')
  light.addColorStop(0.39, 'rgba(255,240,156,0.87)')
  light.addColorStop(0.43, 'rgba(255,224,132,0.46)')
  light.addColorStop(1, 'rgba(255,223,118,0)')
  disc(ctx, x, y, r, light)
}

// 降落时翻面，亮面和背面共用一条叶脉。
function foliage(ctx, x, y, size, phase, color, leaf) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(0.85 * Math.sin(phase) + 0.4)
  ctx.scale(size, size * (0.28 + 0.72 * Math.abs(Math.cos(phase * 1.3))))
  ctx.beginPath()
  ctx.moveTo(-1, 0)
  ctx.quadraticCurveTo(0, -1, 1, 0)
  ctx.quadraticCurveTo(leaf ? 0 : 1, leaf ? 1 : 1.3, -1, 0)
  ctx.fillStyle = color
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(-1, 0)
  ctx.quadraticCurveTo(0, -0.98, 1, 0)
  ctx.fillStyle = 'rgba(255,255,221,0.43)'
  ctx.fill()
  ctx.restore()
}

function bubble(ctx, x, y, r, color, alpha) {
  ctx.globalAlpha = alpha * 0.31
  disc(ctx, x, y, r, color)
  ctx.globalAlpha = alpha * 0.8
  ctx.strokeStyle = '#FFFDFC'
  ctx.lineWidth = 1.1
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(x, y, r * 0.72, 3.7, 4.55)
  ctx.lineWidth = 1.7
  ctx.stroke()
  ctx.strokeStyle = color
  ctx.beginPath()
  ctx.arc(x, y, r * 0.82, 0.52, 1.87)
  ctx.stroke()
  disc(ctx, x - r * 0.28, y - r * 0.24, r * 0.12, '#FFFFFF')
}

function glint(ctx, x, y, r) {
  ctx.beginPath()
  ctx.moveTo(x, y - r)
  ctx.quadraticCurveTo(x, y, x + r * 0.8, y)
  ctx.quadraticCurveTo(x, y, x, y + r)
  ctx.quadraticCurveTo(x, y, x - r * 0.8, y)
  ctx.quadraticCurveTo(x, y, x, y - r)
  ctx.fillStyle = '#FFF3A4'
  ctx.fill()
}

// 海鸥先上提翼根，翼尖慢半拍；拍翼间歇展翅滑翔。
function gull(ctx, x, y, size, phase) {
  const beat = Math.max(0, Math.sin(phase * 0.19))
  const lift = Math.sin(phase) * beat * beat
  const elbow = -3 + 3.2 * lift
  const tip = -1.5 + 6 * Math.sin(phase - 0.8) * beat * beat
  ctx.save()
  ctx.translate(x, y - lift * size)
  ctx.scale(size, size)
  ctx.rotate(0.14 * Math.sin(phase * 0.27))
  ctx.beginPath()
  ctx.moveTo(-12, tip)
  ctx.quadraticCurveTo(-5, elbow - 3, 0, -1)
  ctx.quadraticCurveTo(5, elbow - 3, 12, tip)
  ctx.quadraticCurveTo(5, elbow, 1, 1.6)
  ctx.lineTo(-1, 1.6)
  ctx.quadraticCurveTo(-5, elbow, -12, tip)
  ctx.lineWidth = 0.8
  ctx.strokeStyle = '#709DA8'
  ctx.stroke()
  ctx.fillStyle = '#FFFFFF'
  ctx.fill()
  ctx.restore()
}

function coast(ctx, w, h, sky, t, turn, k, low, alpha) {
  const count = low ? 2 : 3
  for (let i = 0; i < count; i++) {
    const p = cycle(0.19 + i / count + t / 16)
    const x = p * (w + 60) - 30 - turn * 12
    const y = sky * (0.44 + 0.15 * (i % 2) + 0.13 * Math.sin(i * 2 + t * 0.74))
    gull(ctx, x, y, k * (1 - 0.15 * i), t * 9 + 4 * i)
  }
  for (let i = 0; i < (low ? 2 : 7); i++) {
    const p = cycle(t * 0.59 + i * 0.38)
    const x = (i % 2 ? 0.92 : 0.08) * w + 12 * Math.sin(i * 3.8 + t)
    const y = h * (0.54 + 0.4 * cycle(i * 0.71)) + 3 * p
    ctx.globalAlpha = alpha * Math.sin(p * Math.PI) * 0.84
    if (i % 3 === 0) glint(ctx, x, y, k * 4.5)
    else {
      ctx.fillStyle = '#FFFEEC'
      ctx.fillRect(x - 6, y, 12, 1.5)
    }
  }
}

function city(ctx, w, sky, t, turn, k, low) {
  ctx.save()
  ctx.translate(w * (0.14 + 0.045 * Math.sin(t * 0.23)) - turn * 8, sky * 0.61 + 3 * Math.sin(t * 0.65))
  ctx.scale(k, k)
  ctx.rotate(Math.sin(t * 0.78) * 0.08)
  ctx.beginPath()
  ctx.moveTo(-4, 9)
  ctx.bezierCurveTo(-25, -15, 25, -15, 4, 9)
  ctx.closePath()
  ctx.fillStyle = '#F3846B'
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(-2, 9)
  ctx.bezierCurveTo(-11, -15, 11, -15, 2, 9)
  ctx.fillStyle = '#FFE8AC'
  ctx.fill()
  ctx.translate(0, 9)
  ctx.rotate(0.15 * Math.sin(t * 0.78 - 0.6))
  ctx.strokeStyle = '#946754'
  ctx.lineWidth = 0.9
  ctx.beginPath()
  ctx.moveTo(-3, 0)
  ctx.lineTo(-2, 5)
  ctx.lineTo(2, 5)
  ctx.lineTo(3, 0)
  ctx.stroke()
  ctx.fillStyle = '#A66B46'
  ctx.fillRect(-2.5, 4, 5, 3.5)
  ctx.restore()
  if (low) return
  const p = cycle(t / 10 + 0.68)
  const angle = TAU * p
  ctx.save()
  ctx.translate(p * (w + 70) - 35 - turn * 18, sky * (0.44 - Math.sin(angle) * 0.24))
  ctx.rotate(-0.22 * Math.cos(angle))
  ctx.scale(k, k)
  ctx.beginPath()
  ctx.moveTo(-10, -5)
  ctx.lineTo(13, -2)
  ctx.lineTo(-5, 6)
  ctx.fillStyle = '#FFFEF7'
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(-8, 0)
  ctx.lineTo(13, -2)
  ctx.lineTo(-5, 3)
  ctx.fillStyle = '#75AEBA'
  ctx.fill()
  ctx.restore()
}

function paintAmbience(ctx, rect, houseId, time, turn, low) {
  const w = rect.w
  const h = rect.h - 70
  if (!(w > 0 && h >= 40)) return
  const sky = Math.min(88, Math.max(40, rect.h * 0.22))
  const k = Math.min(1.35, w / 355, sky / 45)
  const alpha = ctx.globalAlpha
  const t = time || 0
  turn = turn || 0
  ctx.save()
  ctx.translate(rect.x, rect.y)
  ctx.beginPath()
  ctx.rect(0, 0, w, h)
  ctx.clip()
  ctx.lineCap = 'round'
  if (houseId === 'beach') coast(ctx, w, h, sky, t, turn, k, low, alpha)
  else if (houseId === 'city') city(ctx, w, sky, t, turn, k, low)
  else {
    const snow = houseId === 'snow'
    const forest = houseId === 'forest'
    const sweet = houseId === 'sweet'
    if (!snow && !forest && !sweet) sunlight(ctx, 0.17 * w - turn * 9, sky * 0.52, sky * (0.47 + 0.02 * Math.sin(t * 0.7)))
    const count = snow ? (low ? 9 : 26) : low ? 3 : 8
    for (let i = 0; i < count; i++) {
      const near = i % 4 === 0
      const upper = i % 3 === 2
      const d = near ? 1 : 0.57 + 0.14 * (i % 3)
      const span = upper ? sky : h
      const phase = t * (0.86 + d * 0.57) + i * 2.4
      const p = cycle(0.24 + i * 0.618 + t * d * (snow ? 28 : 19) / span)
      const side = 0.06 + 0.05 * cycle(i * 0.754)
      const lane = upper ? 0.2 + 0.6 * cycle(i * 0.407) : ((i + Math.floor(i / 4)) % 2 ? 1 - side : side)
      const x = w * lane + k * d * (12 * Math.sin(phase) + 7 * (p - 0.5) - 14 * turn)
      const firefly = forest && i % 2
      const fall = p * (0.85 + 0.15 * p)
      const y = firefly ? span * (0.5 + 0.33 * Math.sin(phase * 0.53)) : (sweet ? 1 - fall : fall) * span
      // 先隐去再循环，避免一道风把物体从窗口一侧瞬移到另一侧。
      const a = alpha * Math.min(1, p * 7, (1 - p) * 7)
      ctx.globalAlpha = a
      if (snow) {
        ctx.globalAlpha *= near ? 0.93 : 0.68
        disc(ctx, x, y, k * (near ? 2.5 : d * 1.8), '#FFFFFF')
      } else if (sweet) {
        if (i % 3 === 1) glint(ctx, x, y, k * (5 + Math.sin(phase)))
        else bubble(ctx, x, y, 11 * k * d, bubbles[i % 3], a)
      } else if (firefly) {
        ctx.globalAlpha *= 0.66 + 0.31 * Math.cos(phase * 1.5)
        disc(ctx, x, y, 5.5 * k, 'rgba(255,246,107,0.28)')
        disc(ctx, x, y, 2 * k, '#FFFFAA')
      } else {
        foliage(ctx, x, y, (forest ? 7 : 5.5) * k * d, phase, (forest ? leaves : petals)[i % 3], forest)
      }
    }
  }
  ctx.restore()
}

module.exports = { paintAmbience }
