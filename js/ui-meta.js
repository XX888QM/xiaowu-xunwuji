// 首页/结果页/图鉴页共用的小绘制工具（draw.js 归游戏界面那边管，这里只放 meta 自己用的）。
const theme = require('./theme')
const draw = require('./draw')
const { icon } = require('./icons')

function pageHeader(ctx, back, w, title, pressed) {
  const cy = back.y + back.h / 2
  draw.pressable(ctx, back, pressed, function () {
    draw.card(ctx, back.x + 3, back.y + 3, back.w - 6, back.h - 6, 21, '#FFFCF3')
    icon(ctx, 'chevron-left', back.x + back.w / 2 - 1, cy, 25, theme.ink, 2.8)
  })
  ctx.save()
  fitFont(ctx, title, w - 176, 26, 17, 800)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = theme.teal
  ctx.fillText(title, w / 2, cy + 1)
  ctx.restore()
}

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v))
}

function label(ctx, text, x, y, width, size, color, align, weight) {
  fitFont(ctx, text, width, size, Math.min(12, size), weight || 700)
  ctx.textAlign = align || 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = color || theme.ink
  ctx.fillText(text, x, y + 1, width)
}

function menuArt(ctx, images, key, x, y, size) {
  const img = images && images['menu-' + key]
  if (!img || !img.width || !img.height) return false
  const k = size / Math.max(img.width, img.height)
  const w = img.width * k
  const h = img.height * k
  ctx.drawImage(img, x - w / 2, y - h / 2, w, h)
  return true
}

// 回弹放大：k 从 0 到 1，先冲过头再回到 1（星星、贴纸弹出用）
function outBack(k) {
  const t = clamp(k, 0, 1)
  const c1 = 1.70158
  const c3 = c1 + 1
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2)
}

// 字放不下就缩，最小 min 号
function fitFont(ctx, text, maxW, size, min, weight) {
  let s = size
  ctx.font = theme.sans(s, weight || 700)
  while (s > min && ctx.measureText(String(text)).width > maxW) {
    s -= 1
    ctx.font = theme.sans(s, weight || 700)
  }
  return s
}

// 描边字：压在 3D 画面上也看得清
function outlineText(ctx, text, x, y, fill, stroke, width) {
  ctx.lineJoin = 'round'
  ctx.lineWidth = width || 4
  ctx.strokeStyle = stroke || theme.ink
  ctx.strokeText(text, x, y)
  ctx.fillStyle = fill || theme.white
  ctx.fillText(text, x, y)
}

// 物品贴纸：图片居中画成 size 见方；没有图就画个问号圆。clipR 给了就裁进这个半径的圆里（宽贴纸不顶出圆框）
function sticker(ctx, img, cx, cy, size, clipR) {
  if (img && img.width) {
    if (clipR) {
      ctx.save()
      ctx.beginPath()
      ctx.arc(cx, cy, clipR, 0, Math.PI * 2)
      ctx.clip()
    }
    ctx.drawImage(img, cx - size / 2, cy - size / 2, size, size)
    if (clipR) ctx.restore()
    return
  }
  ctx.beginPath()
  ctx.arc(cx, cy, size * 0.36, 0, Math.PI * 2)
  ctx.fillStyle = theme.paper
  ctx.fill()
  draw.strokeInk(ctx, 2.5)
}

// 齿轮图标（设置）
function gear(ctx, x, y, r) {
  ctx.save()
  ctx.translate(x, y)
  ctx.beginPath()
  for (let i = 0; i < 16; i++) {
    const a = (Math.PI * 2 * i) / 16
    const rr = i % 2 === 0 ? r : r * 0.74
    const a0 = a - Math.PI / 16
    const a1 = a + Math.PI / 16
    ctx.lineTo(Math.cos(a0) * rr, Math.sin(a0) * rr)
    ctx.lineTo(Math.cos(a1) * rr, Math.sin(a1) * rr)
  }
  ctx.closePath()
  ctx.fillStyle = theme.butter
  ctx.fill()
  draw.strokeInk(ctx, 2.6)
  ctx.beginPath()
  ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2)
  ctx.fillStyle = theme.paper
  ctx.fill()
  draw.strokeInk(ctx, 2.4)
  ctx.restore()
}

// 把图按“铺满”方式画满整屏（裁掉多出来的边）
function cover(ctx, img, w, h) {
  const iw = img.width || 1
  const ih = img.height || 1
  const k = Math.max(w / iw, h / ih)
  const dw = iw * k
  const dh = ih * k
  ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh)
}

// 糊掉的背景（只用 drawImage，微信里也能跑）：
// 1) 一半一半地缩到 width 宽（每步 2 倍取平均，不出锯齿）；2) 在小图上做两遍 3×3 平均（盒式模糊）；
// 3) 再一倍一倍地放大到 outWidth 宽（每步平滑插值，不会出台阶/马赛克），画满屏时只剩一两倍放大。
// 拷不到或全透明返回 null。
function blurCopy(platform, src, width, outWidth) {
  if (!src || !src.width || !platform.createCanvas) return null
  function scaled(from, sw) {
    const w = Math.max(8, Math.round(sw))
    const h = Math.max(8, Math.round((w * from.height) / from.width))
    const c = platform.createCanvas(w, h)
    const cx = c.getContext('2d')
    cx.imageSmoothingEnabled = true
    cx.drawImage(from, 0, 0, w, h)
    return c
  }
  // 把自己和 8 个错开 1 像素的拷贝做平均：第 n 张用 1/n 的透明度叠上去，叠完正好是平均值
  function boxBlur(from) {
    const c = platform.createCanvas(from.width, from.height)
    const cx = c.getContext('2d')
    cx.drawImage(from, 0, 0)
    let n = 1
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue
        n += 1
        cx.globalAlpha = 1 / n
        cx.drawImage(from, dx, dy)
      }
    }
    return c
  }
  try {
    const small = Math.max(16, Math.round(width))
    let cur = src
    while (cur.width / 2 >= small) cur = scaled(cur, cur.width / 2)
    if (cur === src || cur.width !== small) cur = scaled(cur, small)
    // WebGL 画布在别的帧里可能已经被清空：抽查一行像素，全透明就当没拿到
    // （读不了像素的环境就不查，照常用）
    let alpha = 1
    try {
      const row = cur.getContext('2d').getImageData(0, Math.floor(cur.height / 2), cur.width, 1).data
      alpha = 0
      for (let i = 3; i < row.length; i += 4) alpha += row[i]
    } catch (err) {}
    if (alpha === 0) return null
    cur = boxBlur(boxBlur(cur))
    const big = outWidth || small * 8
    while (cur.width * 2 <= big) cur = scaled(cur, cur.width * 2)
    return cur
  } catch (err) {
    return null
  }
}

// 吉祥物：笑脸 + 放大镜（首页、启动页的标志都用它）。
// mood（结算页用）：不给 / 'happy' 笑眯眯（首页标志就是这个）；'wow' 瞪圆眼张嘴；'cheer' 眯眼大笑带小星星；'sad' 八字眉、瘪嘴、一滴泪
function mascot(ctx, x, y, s, mood) {
  const faceX = x - s * 0.2
  const lx = faceX - s * 0.26
  const rx = faceX + s * 0.22
  ctx.beginPath()
  ctx.arc(faceX, y, s, 0, Math.PI * 2)
  ctx.fillStyle = theme.paper
  ctx.fill()
  draw.strokeInk(ctx, 3.5)
  ctx.fillStyle = mood === 'cheer' || mood === 'wow' ? '#FFB8C6' : '#FFD5DC'
  ctx.beginPath()
  ctx.arc(faceX - s * 0.4, y + s * 0.22, s * 0.16, 0, Math.PI * 2)
  ctx.arc(faceX + s * 0.34, y + s * 0.22, s * 0.16, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = theme.ink
  ctx.lineWidth = 2.4
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.fillStyle = theme.ink
  const dot = Math.max(1.6, s * 0.09)
  if (mood === 'wow') {
    // 瞪圆的眼睛（白眼珠 + 黑瞳孔）、挑起的眉毛、圆圆的“哦”
    ;[lx, rx].forEach(function (ex) {
      ctx.beginPath()
      ctx.arc(ex, y - s * 0.1, s * 0.15, 0, Math.PI * 2)
      ctx.fillStyle = theme.white
      ctx.fill()
      ctx.lineWidth = 2
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(ex + s * 0.02, y - s * 0.08, dot, 0, Math.PI * 2)
      ctx.fillStyle = theme.ink
      ctx.fill()
      ctx.beginPath()
      ctx.arc(ex, y - s * 0.24, s * 0.16, 1.25 * Math.PI, 1.75 * Math.PI)
      ctx.stroke()
    })
    ctx.save()
    ctx.translate(faceX - s * 0.02, y + s * 0.34)
    ctx.scale(0.8, 1)
    ctx.beginPath()
    ctx.arc(0, 0, s * 0.14, 0, Math.PI * 2)
    ctx.restore()
    ctx.fillStyle = theme.ink
    ctx.fill()
  } else if (mood === 'cheer') {
    // 笑得眯成 ^ ^ 的眼睛、张大的笑嘴（里面一点粉舌头）
    ctx.lineWidth = Math.max(2, s * 0.09)
    ;[lx, rx].forEach(function (ex) {
      ctx.beginPath()
      ctx.arc(ex, y - s * 0.02, s * 0.12, 1.15 * Math.PI, 1.85 * Math.PI)
      ctx.stroke()
    })
    ctx.beginPath()
    ctx.arc(faceX - s * 0.02, y + s * 0.14, s * 0.3, 0, Math.PI)
    ctx.closePath()
    ctx.fillStyle = theme.ink
    ctx.fill()
    ctx.save()
    ctx.clip()
    ctx.beginPath()
    ctx.arc(faceX - s * 0.02, y + s * 0.46, s * 0.17, 0, Math.PI * 2)
    ctx.fillStyle = '#FF7A90'
    ctx.fill()
    ctx.restore()
  } else if (mood === 'sad') {
    // 八字眉、低垂的眼睛、瘪嘴，眼角一滴泪
    ctx.beginPath()
    ctx.moveTo(lx - s * 0.13, y - s * 0.17)
    ctx.lineTo(lx + s * 0.1, y - s * 0.27)
    ctx.moveTo(rx + s * 0.13, y - s * 0.17)
    ctx.lineTo(rx - s * 0.1, y - s * 0.27)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(lx, y - s * 0.02, dot, 0, Math.PI * 2)
    ctx.arc(rx, y - s * 0.02, dot, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(faceX - s * 0.02, y + s * 0.5, s * 0.22, 1.2 * Math.PI, 1.8 * Math.PI)
    ctx.stroke()
    const tx = lx - s * 0.08
    const ty = y + s * 0.16
    ctx.beginPath()
    ctx.moveTo(tx, ty - s * 0.14)
    ctx.quadraticCurveTo(tx + s * 0.1, ty + s * 0.02, tx, ty + s * 0.06)
    ctx.quadraticCurveTo(tx - s * 0.1, ty + s * 0.02, tx, ty - s * 0.14)
    ctx.fillStyle = '#7ED4FF'
    ctx.fill()
    ctx.lineWidth = 1.6
    ctx.stroke()
  } else {
    ctx.beginPath()
    ctx.arc(lx, y - s * 0.08, dot, 0, Math.PI * 2)
    ctx.arc(rx, y - s * 0.08, dot, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(faceX - s * 0.02, y + s * 0.12, s * 0.3, 0.18 * Math.PI, 0.82 * Math.PI)
    ctx.stroke()
  }
  draw.drawLens(ctx, x + s * 0.82, y + s * 0.22, s * 0.72)
}

// 一朵白云（首页天空、柔和背景用）
function cloud(ctx, x, y, s) {
  ctx.save()
  ctx.globalAlpha *= 0.92
  ctx.fillStyle = theme.white
  ctx.beginPath()
  ctx.arc(x - s * 0.7, y + s * 0.15, s * 0.55, 0, Math.PI * 2)
  ctx.arc(x, y - s * 0.12, s * 0.75, 0, Math.PI * 2)
  ctx.arc(x + s * 0.75, y + s * 0.18, s * 0.5, 0, Math.PI * 2)
  ctx.fill()
  draw.roundRect(ctx, x - s * 1.2, y + s * 0.05, s * 2.4, s * 0.6, s * 0.3)
  ctx.fill()
  ctx.restore()
}

// 远处的一栋小房子剪影：淡淡的白墙、粉屋顶、一扇亮窗，描边很浅，只当背景
function farHouse(ctx, x, ground, s, roof) {
  const bw = s
  const bh = s * 0.72
  ctx.lineJoin = 'round'
  ctx.lineWidth = 2
  ctx.strokeStyle = 'rgba(58, 42, 34, 0.16)'
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)'
  ctx.fillRect(x - bw / 2, ground - bh, bw, bh)
  ctx.strokeRect(x - bw / 2, ground - bh, bw, bh)
  // 烟囱 + 屋顶
  ctx.fillStyle = roof
  ctx.fillRect(x + bw * 0.18, ground - bh - s * 0.42, s * 0.14, s * 0.26)
  ctx.beginPath()
  ctx.moveTo(x - bw * 0.62, ground - bh + 1)
  ctx.lineTo(x, ground - bh - s * 0.5)
  ctx.lineTo(x + bw * 0.62, ground - bh + 1)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = 'rgba(255, 229, 106, 0.75)'
  ctx.fillRect(x - bw * 0.3, ground - bh * 0.7, bw * 0.22, bw * 0.2)
  ctx.fillStyle = 'rgba(240, 181, 106, 0.55)'
  ctx.fillRect(x + bw * 0.08, ground - bh * 0.55, bw * 0.2, bh * 0.55)
}

// 柔和背景（启动页、设置、说明、关卡、图鉴共用）：天空渐变 + 太阳光晕 + 云朵 + 远处草坡上一排淡淡的小房子。
// 底下没有硬线、没有木色带，刘海屏的横条区只是草坡。
function paintBackdrop(ctx, w, h) {
  const sky = ctx.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, '#AAE4E5')
  sky.addColorStop(0.38, '#E4F5EA')
  sky.addColorStop(0.76, '#FFF6E1')
  sky.addColorStop(1, '#FFE8BA')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)
  const sun = ctx.createRadialGradient(w * 0.86, h * 0.06, 0, w * 0.86, h * 0.06, Math.max(w, h) * 0.32)
  sun.addColorStop(0, 'rgba(255, 246, 196, 0.9)')
  sun.addColorStop(1, 'rgba(255, 246, 196, 0)')
  ctx.fillStyle = sun
  ctx.fillRect(0, 0, w, h)
  // 云避开 0.17–0.45 屏高：各页滚动区的上沿在这一段，盖回背景时别切出半朵云
  cloud(ctx, w * 0.34, h * 0.055, 18) // 别压在左上角的返回按钮后面
  cloud(ctx, w * 0.86, h * 0.14, 15)
  cloud(ctx, w * 0.3, h * 0.53, 13)
  cloud(ctx, w * 0.88, h * 0.63, 11)
  // 后坡和上面的小房子
  const base = h * 0.86
  function backY(x) { return base - h * 0.035 - Math.sin((x / w) * Math.PI * 1.3 + 0.4) * h * 0.022 }
  function frontY(x) { return base + h * 0.03 - Math.sin((x / w) * Math.PI * 1.1 + 2.1) * h * 0.02 }
  function hill(fn, color) {
    ctx.beginPath()
    ctx.moveTo(0, h)
    for (let i = 0; i <= 24; i++) ctx.lineTo((w * i) / 24, fn((w * i) / 24))
    ctx.lineTo(w, h)
    ctx.closePath()
    ctx.fillStyle = color
    ctx.fill()
  }
  hill(backY, '#D9F3DC')
  const s = Math.max(24, Math.min(42, w * 0.085))
  ;[[0.1, 0.8, '#FFC2CC'], [0.29, 1.05, '#BFE3FF'], [0.6, 0.92, '#FFD9A8'], [0.84, 0.74, '#D4C8FF']].forEach(function (hs) {
    const x = w * hs[0]
    farHouse(ctx, x, backY(x) + 3, s * hs[1], hs[2])
  })
  hill(frontY, '#C9EDCF')
  // 前坡上几簇小草
  ctx.strokeStyle = 'rgba(80, 160, 100, 0.35)'
  ctx.lineWidth = 2
  ctx.lineCap = 'round'
  ;[0.08, 0.22, 0.47, 0.69, 0.93].forEach(function (k) {
    const x = w * k
    const y = frontY(x) + 10
    ctx.beginPath()
    ctx.moveTo(x - 4, y)
    ctx.lineTo(x - 6, y - 6)
    ctx.moveTo(x, y)
    ctx.lineTo(x, y - 8)
    ctx.moveTo(x + 4, y)
    ctx.lineTo(x + 6, y - 6)
    ctx.stroke()
  })
}

// 整张背景画进一张离屏图（按尺寸缓存），每帧只贴一次；拿不到离屏画布就每帧现画
let backCache = { key: '', canvas: null }
function backdrop(platform, ctx, w, h) {
  if (!(w > 0 && h > 0)) return // 窗口还没尺寸（网页预览在后台打开时）：0×0 的离屏图贴不了，会每帧报错
  const dpr = platform.dpr || 1
  const key = w + 'x' + h + '@' + dpr
  if (backCache.key !== key) {
    backCache = { key: key, canvas: null }
    try {
      if (platform.createCanvas) {
        const c = platform.createCanvas(Math.round(w * dpr), Math.round(h * dpr))
        const cx = c.getContext('2d')
        cx.scale(dpr, dpr)
        paintBackdrop(cx, w, h)
        backCache.canvas = c
      }
    } catch (err) {
      backCache.canvas = null
    }
  }
  if (backCache.canvas) ctx.drawImage(backCache.canvas, 0, 0, w, h)
  else paintBackdrop(ctx, w, h)
}

// 滚动区的边：把这一条背景按“实 → 透明”一层层盖回去，滚出去的格子软软地淡掉（down = 往下越来越实，用在下沿）
function backdropFade(ctx, w, y, hh, down) {
  const c = backCache.canvas
  if (!c) return
  const k = c.width / w
  const steps = Math.max(2, Math.round(hh / 2))
  const sh = hh / steps
  ctx.save()
  for (let i = 0; i < steps; i++) {
    const yy = y + i * sh
    const a = (i + 0.5) / steps
    ctx.globalAlpha = down ? a : 1 - a
    ctx.drawImage(c, 0, Math.max(0, yy * k), c.width, sh * k, 0, yy, w, sh)
  }
  ctx.restore()
}

// 收纳盒皮肤的小盒子（关卡页、结算页“解锁新皮肤”用）：盒底中点 (cx, bottom)，盒宽 s。
// o = { locked, image, open(0..0.35 掀一点盖子), dy }；锁着的画成灰盒子 + “？”
function skinCrate(ctx, skin, cx, bottom, s, o) {
  const opt = o || {}
  const ch = Math.round(s * 1.06) + 4
  const colors = opt.locked ? ['#EFE7DB', '#D5C9B8'] : skin.crates[0]
  draw.crateFront(ctx, { x: cx - s / 2, y: bottom - ch, s: s, h: ch }, {
    face: colors[0], lid: colors[1], open: opt.open || 0, image: opt.locked ? null : opt.image,
    known: !opt.locked && !!opt.image, label: '', badge: 0, flash: 0, squash: 0, dy: opt.dy || 0, alpha: 1, bump: 0,
  })
  return ch
}

// 一排小圆点：这个皮肤里每个盒子的颜色
function skinDots(ctx, skin, cx, y, r, locked) {
  const list = skin.crates
  const gap = r * 2 + 3
  for (let i = 0; i < list.length; i++) {
    ctx.beginPath()
    ctx.arc(cx + (i - (list.length - 1) / 2) * gap, y, r, 0, Math.PI * 2)
    ctx.fillStyle = locked ? '#DCD0C0' : list[i][1]
    ctx.fill()
    ctx.lineWidth = 1.5
    ctx.strokeStyle = 'rgba(58, 42, 34, 0.55)'
    ctx.stroke()
  }
}

// 印章（结算页“首通”“新纪录”）：双线圆角框 + 字，斜着盖。k 0→1 是砸下来的过程（从大到正常大小）
function stamp(ctx, x, y, text, color, k, rot) {
  if (k <= 0) return
  const u = clamp(k, 0, 1)
  const scale = 1 + Math.pow(1 - u, 2) * 1.8
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rot == null ? -0.2 : rot)
  ctx.scale(scale, scale)
  ctx.globalAlpha *= Math.min(1, u * 2.5)
  ctx.font = theme.serif(17, 700)
  const tw = ctx.measureText(text).width + 22
  const th = 34
  draw.roundRect(ctx, -tw / 2, -th / 2, tw, th, 9)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.82)'
  ctx.fill()
  ctx.lineWidth = 3.5
  ctx.strokeStyle = color
  ctx.stroke()
  draw.roundRect(ctx, -tw / 2 + 4, -th / 2 + 4, tw - 8, th - 8, 6)
  ctx.lineWidth = 1.5
  ctx.stroke()
  ctx.fillStyle = color
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, 0, 1)
  ctx.restore()
}

// 落地时的一圈灰尘和小星星：u 0→1 是落地后经过的进度（往外散、慢慢淡掉）
function burst(ctx, x, y, u, r) {
  if (u <= 0 || u >= 1) return
  const out = 1 - Math.pow(1 - u, 2)
  ctx.save()
  ctx.globalAlpha *= 1 - u
  for (let i = 0; i < 7; i++) {
    const a = (Math.PI * 2 * i) / 7 + 0.3
    const d = r * (0.6 + out * 0.9)
    ctx.beginPath()
    ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.6, 3 + 5 * (1 - u), 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(214, 190, 160, 0.85)'
    ctx.fill()
  }
  for (let j = 0; j < 5; j++) {
    const a = (Math.PI * 2 * j) / 5 - Math.PI / 2
    const d = r * (0.8 + out * 1.3)
    star5(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d, 4 + 3 * (1 - u), theme.butter)
  }
  ctx.restore()
}

// 图鉴小书图标（首页入口、结算页“飞进图鉴”用）
function bookIcon(ctx, x, y, s) {
  const k = (s || 18) / 18
  draw.roundRect(ctx, x - 9 * k, y - 9 * k, 18 * k, 18 * k, 3 * k)
  ctx.fillStyle = theme.sky
  ctx.fill()
  draw.strokeInk(ctx, 2.4)
  draw.star(ctx, x + k, y, 5 * k, theme.butter)
}

// 软陶小侦探和五个略有错落的立体字，启动页、首页共用。
function brand(ctx, cx, top, bannerH, maxW, images) {
  const title = '小屋寻物记'
  const size = Math.floor(Math.min(bannerH * 0.55, maxW / 7.3))
  const step = size * 1.055
  const mascotSize = Math.round(size * 1.98)
  const groupW = step * 5 + mascotSize
  const start = cx - groupW / 2
  const mid = top + bannerH / 2
  const turns = [-0.1, -0.045, 0.015, 0.075, -0.025]
  const lifts = [0.05, -0.024, -0.08, -0.035, 0.035]
  ctx.save()
  ctx.font = theme.serif(size, 900)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  // 先铺整行阴影和奶白边，相邻字的描边不会擦掉前一个字。
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < 5; i++) {
      ctx.save()
      ctx.translate(start + mascotSize + (i + 0.43) * step, mid + lifts[i] * size + 1)
      ctx.rotate(turns[i])
      const letter = title.charAt(i)
      const face = i === 2 ? '#ED6C32' : '#174F4B'
      ctx.strokeStyle = pass === 0 ? 'rgba(48,98,88,0.4)' : pass === 1 ? '#FFFCED' : face
      ctx.lineWidth = size * [0.31, 0.31, 0.035][pass]
      ctx.strokeText(letter, 0, pass === 0 ? size * 0.085 : 0)
      if (pass === 2) {
        ctx.fillStyle = face
        ctx.fillText(letter, 0, 0)
      }
      ctx.restore()
    }
  }
  if (!menuArt(ctx, images, 'scout', start + mascotSize * 0.46, mid, mascotSize)) {
    mascot(ctx, start + mascotSize * 0.46, mid, size * 0.6, 'happy')
  }
  draw.star(ctx, start + groupW + 2, mid - size * 0.62, size * 0.16, theme.butter)
  ctx.restore()
  return groupW
}

// 玩法图标：同一套画法——浅色圆底 + 3 号墨线圆框，里面一个 3 号墨线小图（清单 / 问号剪影 / 接力）
function modeIcon(ctx, id, x, y, r, tint) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fillStyle = tint || theme.paper
  ctx.fill()
  draw.strokeInk(ctx, 3)
  if (id !== 'mismatch') {
    draw.drawGlyph(ctx, id, x, y)
    return
  }
  // 不速之客：一个虚线圆圈住的问号（不剧透是什么东西）
  ctx.save()
  ctx.translate(x, y)
  ctx.strokeStyle = theme.ink
  ctx.lineWidth = 3
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.arc(0, -3.5, 5.5, Math.PI * 1.05, Math.PI * 2.35)
  ctx.quadraticCurveTo(0.8, 2.2, 0, 4)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(0, 9.2, 1.9, 0, Math.PI * 2)
  ctx.fillStyle = theme.ink
  ctx.fill()
  ctx.restore()
}

// 小三星：n 颗亮，其余灰（关卡格子用）
function starRow(ctx, cx, cy, r, n) {
  for (let i = 0; i < 3; i++) {
    star5(ctx, cx + (i - 1) * r * 2.3, cy + (i === 1 ? -r * 0.25 : 0), r, i < n ? theme.butter : '#E6D5BE')
  }
}

// 上下拖动滚动（图鉴、关卡页共用）：拉过头只跟手一小半，松手按速度滑一会儿，过头弹回
function makeScroll() {
  return { pos: 0, vel: 0, drag: null }
}
function scrollStep(sc, dt, max) {
  if (sc.drag) return
  sc.pos += sc.vel * dt
  sc.vel *= Math.exp(-4 * dt)
  if (Math.abs(sc.vel) < 4) sc.vel = 0
  if (sc.pos < 0) {
    sc.pos += (0 - sc.pos) * Math.min(1, dt * 12)
    sc.vel = 0
  } else if (sc.pos > max) {
    sc.pos += (max - sc.pos) * Math.min(1, dt * 12)
    sc.vel = 0
  }
}
function scrollDown(sc, e) {
  const now = Date.now()
  sc.drag = { id: e.id, y: e.y, pos: sc.pos, lastY: e.y, lastT: now, moved: 0 }
  sc.vel = 0
}
function scrollMove(sc, e, max) {
  const d = sc.drag
  if (!d || d.id !== e.id) return
  let next = d.pos - (e.y - d.y)
  if (next < 0) next *= 0.4
  else if (next > max) next = max + (next - max) * 0.4
  sc.pos = next
  d.moved = Math.max(d.moved, Math.abs(e.y - d.y))
  const now = Date.now()
  sc.vel = (-(e.y - d.lastY) / Math.max(1, now - d.lastT)) * 1000
  d.lastY = e.y
  d.lastT = now
}
// 松手：返回这次拖了多远（用来区分“点”和“拖”）
function scrollUp(sc, e) {
  const d = sc.drag
  if (!d || d.id !== e.id) return 0
  if (Date.now() - d.lastT > 80) sc.vel = 0
  sc.drag = null
  return d.moved
}

// 五角星（结算的星级用）
function star5(ctx, x, y, r, fill) {
  ctx.save()
  ctx.translate(x, y)
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 === 0 ? r : r * 0.48
    const a = (Math.PI * i) / 5 - Math.PI / 2
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr)
  }
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()
  ctx.lineWidth = Math.max(2, r * 0.14)
  ctx.strokeStyle = theme.ink
  ctx.lineJoin = 'round'
  ctx.stroke()
  ctx.restore()
}

// 彩纸：一次性生成一组，update 里推着走，落到底再从上面撒（只到 until 秒为止）
const CONFETTI = ['#FFE56A', '#FF8A34', '#7ED4FF', '#FF5D73', '#2FBF71', '#FFFFFF']
function makeConfetti(count, w, h) {
  const list = []
  for (let i = 0; i < count; i++) {
    list.push({
      x: Math.random() * w,
      y: -20 - Math.random() * h * 0.9,
      vx: (Math.random() - 0.5) * 40,
      vy: 90 + Math.random() * 120,
      rot: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 10,
      sway: Math.random() * Math.PI * 2,
      s: 5 + Math.random() * 5,
      color: CONFETTI[i % CONFETTI.length],
      live: true,
    })
  }
  return list
}

function stepConfetti(list, dt, w, h, refill) {
  for (let i = 0; i < list.length; i++) {
    const p = list[i]
    if (!p.live) continue
    p.sway += dt * 3
    p.x += (p.vx + Math.sin(p.sway) * 30) * dt
    p.y += p.vy * dt
    p.rot += p.spin * dt
    if (p.y > h + 20) {
      if (refill) {
        p.y = -20
        p.x = Math.random() * w
      } else {
        p.live = false
      }
    }
  }
}

function drawConfetti(ctx, list) {
  for (let i = 0; i < list.length; i++) {
    const p = list[i]
    if (!p.live || p.y < -16) continue
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.rotate(p.rot)
    ctx.scale(1, 0.45 + 0.55 * Math.abs(Math.cos(p.sway)))
    ctx.fillStyle = p.color
    ctx.fillRect(-p.s / 2, -p.s * 0.35, p.s, p.s * 0.7)
    ctx.restore()
  }
}

module.exports = {
  clamp, outBack, fitFont, outlineText, sticker, gear, cover, blurCopy, star5, starRow, makeConfetti, stepConfetti, drawConfetti,
  mascot, brand, modeIcon, makeScroll, scrollStep, scrollDown, scrollMove, scrollUp,
  cloud, backdrop, backdropFade, pageHeader, label, menuArt, skinCrate, skinDots, stamp, burst, bookIcon,
}
