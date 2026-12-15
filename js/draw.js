const theme = require('./theme')

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2))
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

function strokeInk(ctx, width) {
  ctx.lineWidth = width || 3.5
  ctx.strokeStyle = theme.ink
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.stroke()
}

function card(ctx, x, y, w, h, r, fill) {
  const radius = r == null ? 20 : r
  ctx.save()
  const large = h > 85
  if (large) {
    ctx.shadowColor = 'rgba(70,44,24,0.19)'
    ctx.shadowBlur = 14
    ctx.shadowOffsetY = 7
  }
  roundRect(ctx, x, y + (large ? 4 : 2.5), w, h, radius)
  ctx.fillStyle = large ? '#DDB98C' : 'rgba(84,53,28,0.2)'
  ctx.fill()
  ctx.shadowColor = 'transparent'
  ctx.shadowBlur = 0
  ctx.shadowOffsetY = 0
  roundRect(ctx, x, y, w, h, radius)
  ctx.fillStyle = fill || theme.paper
  ctx.fill()
  ctx.strokeStyle = large ? '#906246' : '#866248'
  ctx.lineWidth = large ? 2.2 : 1.7
  ctx.stroke()
  if (large) {
    roundRect(ctx, x + 3, y + 3, w - 6, h - 6, radius - 2)
    ctx.strokeStyle = 'rgba(255,255,255,0.76)'
    ctx.lineWidth = 2
    ctx.stroke()
  }
  ctx.restore()
}

function paper(ctx, x, y, w, h, r) {
  card(ctx, x, y, w, h, r, theme.paper)
}

function pressable(ctx, box, pressed, drawFn) {
  const cx = box.x + box.w / 2
  const cy = box.y + box.h / 2
  ctx.save()
  ctx.translate(cx, cy + (pressed ? 2 : 0))
  ctx.scale(pressed ? 0.97 : 1, pressed ? 0.97 : 1)
  ctx.translate(-cx, -cy)
  drawFn()
  ctx.restore()
}

// 糖果按钮的配色：face 是面，base 是底下那道厚度。
const BUTTON_SKIN = {
  pop: { face: '#FF995C', top: '#FFBF74', base: '#D56534', rim: '#A34821', text: '#542A1C' },
  paper: { face: '#FFF7E8', top: '#FFFFFA', base: '#E8D0AF', rim: '#AB815C', text: theme.ink },
  teal: { face: '#226D64', top: '#388C7F', base: '#174E47', rim: '#15463E', text: '#FFFFFF' },
  ghost: { face: theme.white, base: '#DCCDB8', text: theme.ink },
  ink: { face: theme.ink, base: '#1C120D', text: theme.white },
  sky: { face: '#ACE5E6', top: '#D0F4EF', base: '#6FBAB4', rim: '#43877F', text: '#1D544E' },
  moss: { face: '#98E0BC', top: '#BEF0D4', base: '#4AAA82', rim: '#307E62', text: theme.teal },
  coral: { face: theme.coral, base: '#C63A50', text: theme.ink },
  butter: { face: theme.butter, top: '#FFF3A1', base: '#E4AA3C', rim: '#AC702E', text: theme.ink },
  off: { face: '#EFE4D4', base: '#CDBBA3', text: theme.inkSoft },
}

// 厚实的糖果按钮：墨线描边，底下一道深色厚度，上缘一条高光；按下时整块面沉下去。
// 命中区域始终是整个 box；文字先缩到 12 号，还放不下就折成两行。
function button(ctx, box, label, options) {
  const opts = options || {}
  const pressed = !!opts.pressed && !opts.disabled
  const skin = BUTTON_SKIN[opts.disabled ? 'off' : opts.fill] || BUTTON_SKIN.paper
  const depth = Math.max(3, Math.min(6, Math.round(box.h * 0.11)))
  const faceH = box.h - depth
  const radius = Math.min(faceH / 2, opts.radius == null ? 26 : opts.radius)
  const sink = pressed ? depth - 1 : 0
  ctx.save()
  // 落地阴影
  roundRect(ctx, box.x, box.y + depth + 2.5, box.w, faceH, radius)
  ctx.fillStyle = 'rgba(74, 42, 22, ' + (pressed ? 0.07 : 0.12) + ')'
  ctx.fill()
  // 厚度
  roundRect(ctx, box.x, box.y + depth, box.w, faceH, radius)
  ctx.fillStyle = skin.base
  ctx.fill()
  ctx.strokeStyle = skin.rim || theme.line
  ctx.lineWidth = opts.fill === 'pop' ? 2 : 1.5
  ctx.stroke()
  // 面
  const fy = box.y + sink
  roundRect(ctx, box.x, fy, box.w, faceH, radius)
  const paint = ctx.createLinearGradient(box.x, fy, box.x, fy + faceH)
  paint.addColorStop(0, skin.top || skin.face)
  paint.addColorStop(1, skin.face)
  ctx.fillStyle = paint
  ctx.fill()
  ctx.stroke()
  roundRect(ctx, box.x + 2.5, fy + 2.5, box.w - 5, faceH - 5, radius - 2)
  ctx.strokeStyle = opts.fill === 'teal' ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.55)'
  ctx.lineWidth = 1.5
  ctx.stroke()
  // 文字
  const text = String(label == null ? '' : label)
  const maxW = box.w - Math.min(32, Math.max(16, radius))
  const start = faceH >= 48 ? 19 : (faceH >= 40 ? 17 : 15)
  const size = fitText(ctx, text, maxW, start, 700, 'sans')
  ctx.fillStyle = skin.text
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const cx = box.x + box.w / 2
  const cy = fy + faceH / 2 + 1
  if (ctx.measureText(text).width <= maxW || faceH < size * 2.4) {
    ctx.fillText(text, cx, cy)
  } else {
    const lines = wrapText(ctx, text, maxW).slice(0, 2)
    const lh = size + 2
    lines.forEach(function (line, i) {
      ctx.fillText(line, cx, cy + (i - (lines.length - 1) / 2) * lh)
    })
  }
  ctx.restore()
}

// 扁平小胶囊（时间牌、标签之类，不可点）：墨线描边 + 一点落地阴影。
function capsule(ctx, box, fill, label, size) {
  const r = box.h / 2
  roundRect(ctx, box.x, box.y + 2, box.w, box.h, r)
  ctx.fillStyle = 'rgba(69, 42, 30, 0.12)'
  ctx.fill()
  roundRect(ctx, box.x, box.y, box.w, box.h, r)
  ctx.fillStyle = fill || theme.white
  ctx.fill()
  ctx.strokeStyle = 'rgba(102,68,40,0.62)'
  ctx.lineWidth = 1.5
  ctx.stroke()
  if (label == null) return
  fitText(ctx, String(label), box.w - box.h * 0.8, size || Math.round(box.h * 0.5), 700, 'sans')
  ctx.fillStyle = theme.ink
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(String(label), box.x + box.w / 2, box.y + box.h / 2 + 1)
}

function hit(x, y, box) {
  if (!box) return false
  return x >= box.x && y >= box.y && x <= box.x + box.w && y <= box.y + box.h
}

function drawChevron(ctx, x, y) {
  ctx.beginPath()
  ctx.moveTo(x + 5, y - 7)
  ctx.lineTo(x - 4, y)
  ctx.lineTo(x + 5, y + 7)
  ctx.strokeStyle = theme.ink
  ctx.lineWidth = 3.5
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.stroke()
}

function drawCheck(ctx, x, y) {
  ctx.beginPath()
  ctx.moveTo(x - 7, y)
  ctx.lineTo(x - 2, y + 5)
  ctx.lineTo(x + 8, y - 6)
  ctx.strokeStyle = theme.ink
  ctx.lineWidth = 3.5
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.stroke()
}

function drawLens(ctx, x, y, r) {
  ctx.save()
  ctx.translate(x, y)
  ctx.beginPath()
  ctx.arc(0, 0, r, 0, Math.PI * 2)
  ctx.fillStyle = theme.white
  ctx.fill()
  strokeInk(ctx, 3.5)
  ctx.beginPath()
  ctx.arc(-r * 0.22, -r * 0.22, r * 0.42, 0, Math.PI * 2)
  ctx.fillStyle = '#B9ECFF'
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(r * 0.55, r * 0.55)
  ctx.lineTo(r * 1.15, r * 1.15)
  ctx.lineWidth = Math.max(4, r * 0.22)
  ctx.strokeStyle = theme.ink
  ctx.lineCap = 'round'
  ctx.stroke()
  ctx.restore()
}

function drawGlyph(ctx, id, x, y) {
  ctx.save()
  ctx.translate(x, y)
  ctx.strokeStyle = theme.ink
  ctx.fillStyle = theme.ink
  ctx.lineWidth = 3
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  if (id === 'checklist') {
    ctx.beginPath()
    ctx.moveTo(-8, -6)
    ctx.lineTo(8, -6)
    ctx.moveTo(-8, 0)
    ctx.lineTo(4, 0)
    ctx.moveTo(-8, 6)
    ctx.lineTo(8, 6)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(4, -2)
    ctx.lineTo(7, 2)
    ctx.lineTo(12, -6)
    ctx.stroke()
  } else if (id === 'memory') {
    ctx.beginPath()
    ctx.ellipse(0, 0, 9, 5.5, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(0, 0, 2.4, 0, Math.PI * 2)
    ctx.fill()
  } else if (id === 'rush') {
    ctx.beginPath()
    ctx.arc(-7, 3, 3.1, 0, Math.PI * 2)
    ctx.arc(0, 0, 3.1, 0, Math.PI * 2)
    ctx.arc(7, -4, 3.1, 0, Math.PI * 2)
    ctx.stroke()
  } else if (id === 'relay') {
    ctx.beginPath()
    ctx.arc(-6, 0, 4, 0, Math.PI * 2)
    ctx.arc(6, -2, 4, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(-1, 7)
    ctx.lineTo(8, 7)
    ctx.lineTo(5, 4)
    ctx.moveTo(8, 7)
    ctx.lineTo(5, 10)
    ctx.stroke()
  } else {
    ctx.beginPath()
    ctx.arc(-6, 1, 5, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(5, -4, 3.2, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

// 天空渐变按画布和高度缓存一份（每帧都要画，别每帧新建渐变对象）
let skyCache = { ctx: null, h: 0, key: '', grad: null }
const SKY = ['#69CFFF', '#D8F4FF', '#FFE7BF']
// colors：[顶, 中, 底] 三色（每栋房子可以有自己的天空，见 houses/*.js 的 sky）；不给用默认的蓝天
function drawSky(ctx, w, h, colors) {
  const c = colors && colors.length === 3 ? colors : SKY
  const key = c.join(',')
  if (skyCache.ctx !== ctx || skyCache.h !== h || skyCache.key !== key) {
    const sky = ctx.createLinearGradient(0, 0, 0, h)
    sky.addColorStop(0, c[0])
    sky.addColorStop(0.46, c[1])
    sky.addColorStop(1, c[2])
    skyCache = { ctx: ctx, h: h, key: key, grad: sky }
  }
  ctx.fillStyle = skyCache.grad
  ctx.fillRect(0, 0, w, h)
}

// 心形（点错次数）：(x,y) 是心的中心，r 是半宽
function heartPath(ctx, x, y, r) {
  ctx.beginPath()
  ctx.moveTo(x, y + r * 0.95)
  ctx.bezierCurveTo(x - r * 1.25, y + r * 0.1, x - r * 1.05, y - r * 1.05, x, y - r * 0.38)
  ctx.bezierCurveTo(x + r * 1.05, y - r * 1.05, x + r * 1.25, y + r * 0.1, x, y + r * 0.95)
  ctx.closePath()
}

function drawHeart(ctx, x, y, r, fill) {
  heartPath(ctx, x, y, r)
  ctx.fillStyle = fill || theme.coral
  ctx.fill()
  strokeInk(ctx, Math.max(2, r * 0.24))
  if (fill !== '#EFE4D4') {
    ctx.beginPath()
    ctx.ellipse(x - r * 0.42, y - r * 0.28, r * 0.2, r * 0.13, -0.6, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)'
    ctx.fill()
  }
}

// 点错时的红叉
function drawCross(ctx, x, y, r) {
  ctx.save()
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(x - r, y - r)
  ctx.lineTo(x + r, y + r)
  ctx.moveTo(x + r, y - r)
  ctx.lineTo(x - r, y + r)
  ctx.lineWidth = r * 0.62
  ctx.strokeStyle = theme.ink
  ctx.stroke()
  ctx.lineWidth = r * 0.36
  ctx.strokeStyle = '#FF4060'
  ctx.stroke()
  ctx.restore()
}

// 小闹钟：两只铃铛 + 表盘 + 指针；wobble 是摇晃角度（快没时间时闹钟抖）
function drawAlarm(ctx, x, y, r, fill, wobble) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(wobble || 0)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ;[-1, 1].forEach(function (side) {
    ctx.beginPath()
    ctx.arc(side * r * 0.72, -r * 0.78, r * 0.38, 0, Math.PI * 2)
    ctx.fillStyle = theme.ink
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(side * r * 0.5, r * 0.8)
    ctx.lineTo(side * r * 0.72, r * 1.08)
    ctx.lineWidth = Math.max(2, r * 0.22)
    ctx.strokeStyle = theme.ink
    ctx.stroke()
  })
  ctx.beginPath()
  ctx.arc(0, 0, r, 0, Math.PI * 2)
  ctx.fillStyle = fill || theme.white
  ctx.fill()
  strokeInk(ctx, Math.max(2, r * 0.22))
  ctx.beginPath()
  ctx.moveTo(0, -r * 0.55)
  ctx.lineTo(0, 0)
  ctx.lineTo(r * 0.42, r * 0.2)
  ctx.lineWidth = Math.max(1.8, r * 0.18)
  ctx.strokeStyle = theme.ink
  ctx.stroke()
  ctx.restore()
}

// 小房子图标（“全屋”按钮）
function drawHouseIcon(ctx, x, y, s) {
  ctx.save()
  ctx.translate(x, y)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(-s, -s * 0.05)
  ctx.lineTo(0, -s * 0.95)
  ctx.lineTo(s, -s * 0.05)
  ctx.lineTo(s * 0.72, -s * 0.05)
  ctx.lineTo(s * 0.72, s * 0.8)
  ctx.lineTo(-s * 0.72, s * 0.8)
  ctx.lineTo(-s * 0.72, -s * 0.05)
  ctx.closePath()
  ctx.fillStyle = theme.butter
  ctx.fill()
  strokeInk(ctx, Math.max(2, s * 0.2))
  roundRect(ctx, -s * 0.22, s * 0.22, s * 0.44, s * 0.58, s * 0.12)
  ctx.fillStyle = theme.coral
  ctx.fill()
  strokeInk(ctx, Math.max(1.5, s * 0.14))
  ctx.restore()
}

// 弯箭头图标（“回到刚才的位置”）
function drawBackArrow(ctx, x, y, s) {
  ctx.save()
  ctx.translate(x, y)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.arc(s * 0.1, s * 0.1, s * 0.7, Math.PI * 1.05, Math.PI * 2.3)
  ctx.lineWidth = Math.max(3, s * 0.26)
  ctx.strokeStyle = theme.ink
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(-s * 0.95, -s * 0.45)
  ctx.lineTo(-s * 0.6, s * 0.25)
  ctx.lineTo(-s * 0.05, -s * 0.2)
  ctx.stroke()
  ctx.restore()
}

// 收纳盒（关卡里的名单）。c = { x, y, s, h }：s 是盒宽，h 是连盖子的总高。
// o = { face, lid, open(0..1 盖子打开程度), image, known, label, badge(0..1.2 徽章弹出), flash(0..1), squash, dy, alpha, bump, scale(开局落下时 0.85→1，以盒底为中心) }
// 分两遍画：crateBack（盒口 + 打开着的盖子）→ 飞进来的物品 → crateFront（盒身正面），东西就像落进了盒子里。
function crateGeom(c) {
  const lidH = Math.max(6, Math.round(c.s * 0.15))
  return { lidH: lidH, bx: c.x, by: c.y + lidH, bw: c.s, bh: c.h - lidH - 2 }
}

// 盖子铰链在盒子后沿：先往上掀起一点，再翻起来立在盒口后面（看到的是盖子里面，颜色深一点）
function crateLid(ctx, g, o) {
  const lw = g.bw + 6
  const x0 = g.bx - 3
  if (o.open < 0.35) {
    const lift = o.open / 0.35
    ctx.save()
    ctx.translate(x0, g.by + 2 - lift * g.lidH * 0.8)
    ctx.rotate(-lift * 0.12)
    roundRect(ctx, 0, -g.lidH - 2, lw, g.lidH + 2, Math.min(6, g.lidH / 2))
    ctx.fillStyle = o.lid
    ctx.fill()
    strokeInk(ctx, 2.5)
    roundRect(ctx, lw / 2 - g.bw * 0.14, -g.lidH - 5, g.bw * 0.28, 5, 2.5)
    ctx.fillStyle = theme.ink
    ctx.fill()
    ctx.restore()
    return
  }
  // 翻起来最高 0.24 个盒宽，回弹不再往上顶（盖子不冒进顶栏）
  const k = Math.min(1, (o.open - 0.35) / 0.65)
  const H = g.lidH + (g.bw * 0.24 - g.lidH) * k
  const inset = 5 * k
  const y1 = g.by - 3
  const y0 = y1 - H
  ctx.beginPath()
  ctx.moveTo(x0, y1)
  ctx.lineTo(x0 + inset, y0 + 4)
  ctx.quadraticCurveTo(x0 + inset, y0, x0 + inset + 4, y0)
  ctx.lineTo(x0 + lw - inset - 4, y0)
  ctx.quadraticCurveTo(x0 + lw - inset, y0, x0 + lw - inset, y0 + 4)
  ctx.lineTo(x0 + lw, y1)
  ctx.closePath()
  ctx.fillStyle = o.lid
  ctx.fill()
  ctx.fillStyle = 'rgba(58, 42, 34, 0.22)'
  ctx.fill()
  strokeInk(ctx, 2.5)
  // 盖子内侧一道浅色边
  roundRect(ctx, x0 + inset + 6, y0 + 4, lw - inset * 2 - 12, Math.max(3, H * 0.18), 2)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)'
  ctx.fill()
}

// 开局落下时的整体缩放（以盒底中心为准）
function crateScale(ctx, g, o) {
  if (o.scale == null || o.scale === 1) return
  const cx = g.bx + g.bw / 2
  const by = g.by + g.bh
  ctx.translate(cx, by)
  ctx.scale(o.scale, o.scale)
  ctx.translate(-cx, -by)
}

function crateBack(ctx, c, o) {
  const g = crateGeom(c)
  ctx.save()
  ctx.globalAlpha = o.alpha == null ? 1 : o.alpha
  ctx.translate(0, o.dy || 0)
  crateScale(ctx, g, o)
  if (o.open >= 0.35) crateLid(ctx, g, o)
  if (o.open > 0.03) {
    roundRect(ctx, g.bx + 2, g.by - 6, g.bw - 4, 14, 7)
    ctx.fillStyle = 'rgba(58, 42, 34, ' + (0.85 * Math.min(1, o.open * 2)) + ')'
    ctx.fill()
  }
  ctx.restore()
}

function crateFront(ctx, c, o) {
  const g = crateGeom(c)
  const s = c.s
  ctx.save()
  ctx.globalAlpha = o.alpha == null ? 1 : o.alpha
  ctx.translate(0, o.dy || 0)
  crateScale(ctx, g, o)
  // 合盖时压扁一下再弹回来
  if (o.squash) {
    const cx = g.bx + g.bw / 2
    const by = g.by + g.bh
    ctx.translate(cx, by)
    ctx.scale(1 + o.squash * 0.08, 1 - o.squash * 0.12)
    ctx.translate(-cx, -by)
  }
  const r = Math.min(10, s * 0.18)
  // 装满那一下：盒身外面亮一圈暖黄光 + 白边（先画、压在盒身后面，不盖住贴纸和数字）
  if (o.flash > 0.01) {
    roundRect(ctx, g.bx - 1, g.by - 1, g.bw + 2, g.bh + 2, r + 1)
    ctx.lineJoin = 'round'
    ctx.lineWidth = 4 + 12 * o.flash
    ctx.strokeStyle = 'rgba(255, 229, 106, ' + (0.9 * o.flash).toFixed(3) + ')'
    ctx.stroke()
    ctx.lineWidth = 3 + 5 * o.flash
    ctx.strokeStyle = 'rgba(255, 255, 255, ' + o.flash.toFixed(3) + ')'
    ctx.stroke()
  }
  roundRect(ctx, g.bx + 2, g.by + 4, g.bw, g.bh, r)
  ctx.fillStyle = 'rgba(58, 42, 34, 0.18)'
  ctx.fill()
  roundRect(ctx, g.bx, g.by, g.bw, g.bh, r)
  ctx.fillStyle = o.face
  ctx.fill()
  strokeInk(ctx, 2.5)
  // 正面的标签纸
  const px = g.bx + s * 0.13
  const py = g.by + s * 0.09
  const pw = g.bw - s * 0.26
  const ph = Math.min(pw, g.bh * 0.58)
  roundRect(ctx, px, py, pw, ph, Math.min(7, ph * 0.2))
  ctx.fillStyle = o.badge > 0 ? '#FFF3C4' : theme.white
  ctx.fill()
  ctx.lineWidth = 1.5
  ctx.strokeStyle = 'rgba(58, 42, 34, 0.55)'
  ctx.stroke()
  const cx = px + pw / 2
  const cy = py + ph / 2
  if (o.known && o.image) {
    const is = Math.min(pw, ph) * 1.02
    ctx.drawImage(o.image, cx - is / 2, cy - is / 2, is, is)
  } else {
    ctx.fillStyle = theme.inkSoft
    ctx.font = theme.serif(Math.round(ph * 0.78), 700)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('?', cx, cy + 1)
  }
  if (o.label) {
    const ly = (py + ph + g.by + g.bh) / 2 + 1
    const size = Math.max(10, Math.round(s * 0.2))
    ctx.save()
    ctx.translate(cx, ly)
    const k = 1 + (o.bump || 0) * 0.45
    ctx.scale(k, k)
    ctx.font = theme.sans(size, 700)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = theme.ink
    ctx.fillText(o.label, 0, 0, s - 5)
    ctx.restore()
  }
  if (o.open < 0.35) crateLid(ctx, g, o)
  // 装满的绿勾：贴在盒子正面右上角里面（不伸出盒外压到隔壁的盖子）；刚满时后面闪一圈白光
  if (o.badge > 0.01) {
    const br0 = Math.max(7, s * 0.15)
    const br = br0 * o.badge
    const bx = g.bx + g.bw - br0 * 1.05
    const by = g.by + br0 * 0.6
    if (o.flash > 0.01) {
      ctx.beginPath()
      ctx.arc(bx, by, br0 * (1.2 + 0.7 * o.flash), 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(255, 255, 255, ' + (0.85 * o.flash).toFixed(3) + ')'
      ctx.fill()
    }
    ctx.beginPath()
    ctx.arc(bx, by, br, 0, Math.PI * 2)
    ctx.fillStyle = theme.moss
    ctx.fill()
    strokeInk(ctx, 2)
    ctx.beginPath()
    ctx.moveTo(bx - br * 0.45, by)
    ctx.lineTo(bx - br * 0.1, by + br * 0.35)
    ctx.lineTo(bx + br * 0.5, by - br * 0.35)
    ctx.lineWidth = Math.max(2, br * 0.3)
    ctx.strokeStyle = theme.white
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.stroke()
  }
  ctx.restore()
}

// 吉祥物（笑脸 + 放大镜，和 ui-meta.mascot 同一个样子）带表情：
// mood = happy（笑）| wow（瞪大眼、小 o 嘴）| sad（八字眉、嘴角往下、挂一滴泪，放大镜垂下来）| cheer（眯眼大笑、举起放大镜）。
// (x, y) 和 s 跟 ui-meta.mascot 一样（s 是脸的半径，脸中心在 x - 0.2s）；face 可换脸色（默认奶油色）。
function drawMascot(ctx, x, y, s, mood, face) {
  const fx = x - s * 0.2
  const line = Math.max(2, Math.min(3.5, s * 0.16))
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  // 欢呼：放大镜举过头顶（画在脸后面，像举着它挥）
  if (mood === 'cheer') drawLens(ctx, x + s * 0.92, y - s * 0.78, s * 0.62)
  ctx.beginPath()
  ctx.arc(fx, y, s, 0, Math.PI * 2)
  ctx.fillStyle = face || theme.paper
  ctx.fill()
  strokeInk(ctx, line)
  // 腮红
  ctx.fillStyle = mood === 'sad' ? 'rgba(255, 213, 220, 0.7)' : '#FFD5DC'
  ctx.beginPath()
  const blush = s * (mood === 'cheer' ? 0.19 : 0.16)
  ctx.arc(fx - s * 0.42, y + s * 0.24, blush, 0, Math.PI * 2)
  ctx.arc(fx + s * 0.36, y + s * 0.24, blush, 0, Math.PI * 2)
  ctx.fill()
  const ex = [fx - s * 0.26, fx + s * 0.22]
  const ey = y - s * 0.08
  const dot = Math.max(1.6, s * 0.09)
  ctx.fillStyle = theme.ink
  ctx.strokeStyle = theme.ink
  ctx.lineWidth = Math.max(1.8, s * 0.11)
  if (mood === 'cheer') {
    // 眯成弯月的眼睛 + 张大的嘴（里面一点舌头）
    ex.forEach(function (cx) {
      ctx.beginPath()
      ctx.arc(cx, ey + s * 0.06, s * 0.13, Math.PI * 1.1, Math.PI * 1.9)
      ctx.stroke()
    })
    ctx.beginPath()
    ctx.moveTo(fx - s * 0.3, y + s * 0.1)
    ctx.quadraticCurveTo(fx - s * 0.02, y + s * 0.12, fx + s * 0.26, y + s * 0.1)
    ctx.quadraticCurveTo(fx - s * 0.02, y + s * 0.62, fx - s * 0.3, y + s * 0.1)
    ctx.closePath()
    ctx.fill()
    ctx.save()
    ctx.clip()
    ctx.beginPath()
    ctx.arc(fx - s * 0.02, y + s * 0.5, s * 0.17, 0, Math.PI * 2)
    ctx.fillStyle = theme.coral
    ctx.fill()
    ctx.restore()
  } else if (mood === 'wow') {
    // 瞪大的眼睛（带高光）+ 挑起的眉毛 + 小 o 嘴
    ex.forEach(function (cx, i) {
      ctx.beginPath()
      ctx.arc(cx, ey, Math.max(2.4, s * 0.15), 0, Math.PI * 2)
      ctx.fillStyle = theme.ink
      ctx.fill()
      ctx.beginPath()
      ctx.arc(cx - s * 0.05, ey - s * 0.05, Math.max(1, s * 0.055), 0, Math.PI * 2)
      ctx.fillStyle = theme.white
      ctx.fill()
      ctx.beginPath()
      ctx.arc(cx, ey - s * 0.08, s * 0.2, Math.PI * (i ? 1.3 : 1.2), Math.PI * (i ? 1.8 : 1.7))
      ctx.stroke()
    })
    ctx.beginPath()
    ctx.ellipse(fx - s * 0.02, y + s * 0.3, s * 0.11, s * 0.14, 0, 0, Math.PI * 2)
    ctx.fillStyle = theme.ink
    ctx.fill()
  } else if (mood === 'sad') {
    // 八字眉 + 小眼睛 + 嘴角往下 + 一滴泪
    ex.forEach(function (cx, i) {
      const side = i ? 1 : -1
      ctx.beginPath()
      ctx.arc(cx, ey + s * 0.02, dot, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(cx - side * s * 0.03, ey - s * 0.26)
      ctx.lineTo(cx + side * s * 0.17, ey - s * 0.17)
      ctx.stroke()
    })
    ctx.beginPath()
    ctx.arc(fx - s * 0.02, y + s * 0.46, s * 0.2, 1.15 * Math.PI, 1.85 * Math.PI)
    ctx.stroke()
    const tx = ex[0] - s * 0.02
    const ty = ey + s * 0.24
    ctx.beginPath()
    ctx.moveTo(tx, ty - s * 0.1)
    ctx.quadraticCurveTo(tx + s * 0.1, ty + s * 0.06, tx, ty + s * 0.1)
    ctx.quadraticCurveTo(tx - s * 0.1, ty + s * 0.06, tx, ty - s * 0.1)
    ctx.fillStyle = theme.sky
    ctx.fill()
    ctx.lineWidth = Math.max(1.2, s * 0.06)
    ctx.stroke()
  } else {
    ctx.beginPath()
    ctx.arc(ex[0], ey, dot, 0, Math.PI * 2)
    ctx.arc(ex[1], ey, dot, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(fx - s * 0.02, y + s * 0.12, s * 0.3, 0.18 * Math.PI, 0.82 * Math.PI)
    ctx.lineWidth = Math.max(1.8, s * 0.11)
    ctx.stroke()
  }
  ctx.restore()
  if (mood === 'sad') drawLens(ctx, x + s * 0.78, y + s * 0.5, s * 0.62)
  else if (mood !== 'cheer') drawLens(ctx, x + s * 0.82, y + s * 0.22, s * 0.72)
}

// 物品落进盒子时，标签纸中心在哪（飞行终点）
function crateSlot(c) {
  const g = crateGeom(c)
  return { x: g.bx + g.bw / 2, y: g.by + c.s * 0.09 + Math.min(g.bw - c.s * 0.26, g.bh * 0.58) / 2, size: (g.bw - c.s * 0.26) }
}

function drawGround(ctx, w, h) {
  const y = h - 16
  ctx.fillStyle = theme.wood
  ctx.fillRect(0, y, w, h - y)
  ctx.beginPath()
  ctx.moveTo(0, y)
  ctx.lineTo(w, y)
  ctx.lineWidth = 4
  ctx.strokeStyle = theme.ink
  ctx.lineCap = 'round'
  ctx.stroke()
}

function drawLobby(ctx, w, h) {
  drawSky(ctx, w, h)
  drawGround(ctx, w, h)
}

function drawDesk(ctx, image, w, h, top) {
  drawSky(ctx, w, h)
  const deskY = top == null ? Math.round(h * 0.34) : top
  roundRect(ctx, 8, deskY, w - 16, h - deskY + 28, 28)
  ctx.fillStyle = theme.wood
  ctx.fill()
  strokeInk(ctx, 4)
  roundRect(ctx, 22, deskY + 14, w - 44, 12, 6)
  ctx.fillStyle = '#F8D7A2'
  ctx.fill()
  strokeInk(ctx, 3)
}


function scrim(ctx, w, h, alpha) {
  ctx.fillStyle = 'rgba(58, 42, 34, ' + (alpha == null ? 0.45 : alpha) + ')'
  ctx.fillRect(0, 0, w, h)
}

function toy(ctx, kind, x, y, s) {
  ctx.save()
  ctx.translate(x, y)
  if (kind === 'book') {
    roundRect(ctx, -s, -s * 0.75, s * 2, s * 1.5, 6)
    ctx.fillStyle = '#FFF8EE'
    ctx.fill()
    strokeInk(ctx, 3)
    ctx.beginPath()
    ctx.moveTo(-s * 0.4, -s * 0.2)
    ctx.lineTo(s * 0.55, -s * 0.2)
    ctx.moveTo(-s * 0.4, s * 0.2)
    ctx.lineTo(s * 0.35, s * 0.2)
    strokeInk(ctx, 2.5)
  } else if (kind === 'mug') {
    roundRect(ctx, -s * 0.7, -s * 0.55, s * 1.4, s * 1.2, s * 0.35)
    ctx.fillStyle = '#C9F1FF'
    ctx.fill()
    strokeInk(ctx, 3)
    ctx.beginPath()
    ctx.arc(s * 0.85, 0, s * 0.32, -1.2, 1.2)
    strokeInk(ctx, 3)
  } else if (kind === 'pen') {
    roundRect(ctx, -s * 0.22, -s, s * 0.44, s * 2, s * 0.2)
    ctx.fillStyle = theme.coral
    ctx.fill()
    strokeInk(ctx, 3)
  } else if (kind === 'ball') {
    ctx.beginPath()
    ctx.arc(0, 0, s * 0.72, 0, Math.PI * 2)
    ctx.fillStyle = '#C8F6D8'
    ctx.fill()
    strokeInk(ctx, 3)
  } else {
    star(ctx, 0, 0, s * 0.85, theme.butter)
  }
  ctx.restore()
}

function drawTable(ctx, box) {
  roundRect(ctx, box.x, box.y, box.w, box.h, 18)
  ctx.fillStyle = theme.wood
  ctx.fill()
  strokeInk(ctx, 3.5)
  if (box.h > 36) {
    roundRect(ctx, box.x + 12, box.y + 12, box.w - 24, 10, 5)
    ctx.fillStyle = '#F8D7A2'
    ctx.fill()
    strokeInk(ctx, 2.5)
  }
  const spots = [
    ['book', 0.22, 0.22],
    ['mug', 0.5, 0.18],
    ['star', 0.78, 0.24],
    ['pen', 0.3, 0.48],
    ['ball', 0.62, 0.46],
    ['book', 0.22, 0.74],
    ['star', 0.5, 0.76],
    ['mug', 0.78, 0.7],
  ]
  const size = Math.max(16, Math.min(28, box.w * 0.065))
  spots.forEach(function (spot) {
    if (box.h < 180 && spot[2] > 0.55) return
    const px = box.x + spot[1] * box.w
    const py = box.y + 28 + spot[2] * Math.max(0, box.h - 48)
    toy(ctx, spot[0], px, py, size)
  })
}

function vignette() {}

// 行首不放的标点 / 行尾不放的标点（避免「。」单独一行、「「」挂在行尾）。
const NO_START = '，。、；：？！）」』”’》〉…·,.;:?!)%'
const NO_END = '（「『“‘《〈('

// 按宽度折行：数字/英文单词不拆开，标点按避头尾规则带上前一个字一起换行。
function wrapText(ctx, text, maxWidth) {
  const lines = []
  let line = []
  const tokens = String(text || '').match(/[A-Za-z0-9.%]+|[\s\S]/g) || []
  function width(arr) { return ctx.measureText(arr.join('')).width }
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]
    if (!line.length || width(line.concat(t)) <= maxWidth) {
      line.push(t)
      continue
    }
    if (t === ' ') {
      lines.push(line.join(''))
      line = []
      continue
    }
    let carry = []
    if (NO_START.indexOf(t) >= 0 && line.length > 1) carry = line.splice(line.length - 1, 1)
    while (line.length > 1 && NO_END.indexOf(line[line.length - 1]) >= 0) carry = line.splice(line.length - 1, 1).concat(carry)
    lines.push(line.join('').replace(/\s+$/, ''))
    line = carry.concat(t)
  }
  if (line.length) lines.push(line.join(''))
  return lines.length ? lines : ['']
}

function fitText(ctx, text, maxWidth, size, weight, kind) {
  const font = kind === 'serif' ? theme.serif : theme.sans
  let next = size
  ctx.font = font(next, weight || 700)
  while (next > 12 && ctx.measureText(text).width > maxWidth) {
    next -= 1
    ctx.font = font(next, weight || 700)
  }
  return next
}

function fade(ctx, alpha, drawFn) {
  ctx.save()
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha))
  drawFn()
  ctx.restore()
}

function star(ctx, x, y, r, color) {
  ctx.save()
  ctx.translate(x, y)
  ctx.beginPath()
  for (let i = 0; i < 8; i++) {
    const radius = i % 2 === 0 ? r : r * 0.42
    const a = (Math.PI * 2 * i) / 8 - Math.PI / 2
    const px = Math.cos(a) * radius
    const py = Math.sin(a) * radius
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
  ctx.fillStyle = color || theme.butter
  ctx.fill()
  ctx.lineWidth = Math.max(1.5, r * 0.18)
  ctx.strokeStyle = theme.ink
  ctx.lineJoin = 'round'
  ctx.stroke()
  ctx.restore()
}

module.exports = {
  roundRect,
  strokeInk,
  card,
  paper,
  button,
  capsule,
  hit,
  pressable,
  drawChevron,
  drawCheck,
  drawLens,
  drawGlyph,
  drawDesk,
  drawLobby,
  drawSky,
  drawHeart,
  drawCross,
  drawAlarm,
  drawHouseIcon,
  drawBackArrow,
  crateBack,
  crateFront,
  crateSlot,
  drawMascot,
  scrim,
  drawTable,
  vignette,
  wrapText,
  fitText,
  fade,
  star,
  toy,
}
