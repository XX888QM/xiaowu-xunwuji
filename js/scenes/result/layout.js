// 安全区内按内容排版。顶部横幅和底部按钮留足空间，先收紧图文，再精简已展示过的奖励。
function layoutResult(w, h, safe, page, footerWidth) {
  const left = safe.left || 0
  const width = w - left - (safe.right || 0)
  const cardW = Math.min(width - 32, 412)
  const inset = cardW < 320 ? 14 : 22
  const inner = cardW - inset * 2
  const top = (safe.top || 0) + 34
  const floor = h - (safe.bottom || 0) - 12
  const avail = floor - top
  const rest = page.buttons.slice(1)
  const columns = rest.length === 4 ? 2 : rest.length
  const rows = rest.length === 4 ? 2 : 1
  const opt = {
    star: Math.min(52, Math.floor((inner - 96) / 4)), sticker: 44, gap: 12, mainH: 58, subH: 48,
    stickerRows: page.stickers ? 2 : 0, badges: page.badges.length, art: page.stars || page.cheer ? 0 : 72,
  }
  // 下一关的目标和容错次数在窄屏分两行，避免把整段说明缩成小字。
  const footer = []
  if (page.footer) {
    const cut = page.footer.lastIndexOf('，')
    const measured = footerWidth == null ? page.footer.length * 15 : footerWidth
    if (cut > 0 && measured > inner) {
      footer.push(page.footer.slice(0, cut), page.footer.slice(cut + 1))
    } else footer.push(page.footer)
  }

  function measure() {
    let y = 42 + opt.gap
    const parts = {}
    if (page.stars) { parts.stars = y; y += opt.star + 12 + opt.gap }
    if (opt.art) { parts.art = y; y += opt.art + opt.gap }
    if (page.time) { parts.time = y; y += 40 }
    if (page.record) { parts.record = y + 2; y += 24 }
    if (page.cheer) { parts.cheer = y + opt.gap; y += 50 + opt.gap }
    if (page.lines.length) { parts.lines = y + opt.gap; y += page.lines.length * 24 + opt.gap }
    if (page.vs) { parts.vs = y + opt.gap; y += 32 + opt.gap }
    if (opt.badges) { parts.badges = y + opt.gap; y += opt.badges * (32 + opt.gap) }
    if (opt.stickerRows) {
      const per = Math.max(1, Math.floor((inner + 6) / (opt.sticker + 6)))
      const count = Math.min(opt.stickerRows, Math.ceil(page.stickers.ids.length / per))
      parts.stickers = y + opt.gap
      parts.stickerRows = { per, rows: count }
      y += 24 + count * (opt.sticker + 6) + opt.gap
    }
    if (footer.length) { parts.footer = y + opt.gap; y += footer.length * 21 + opt.gap }
    parts.buttons = y + opt.gap + 6
    parts.h = parts.buttons + opt.mainH + rows * (Math.max(opt.gap, 8) + opt.subH) + opt.gap + 10
    return parts
  }

  let parts = measure()
  // 每档缩减后重新测量，能放下就停。弹卡和贴纸飞入图鉴的动效始终保留。
  for (const compact of [
    { gap: 9, sticker: 38 }, { gap: 6, star: 36, sticker: 34, mainH: 52, subH: 44 },
    { stickerRows: Math.min(1, opt.stickerRows), art: Math.min(48, opt.art) },
    { badges: 0 }, { art: 0, gap: 4 }, { stickerRows: 0 },
  ]) {
    if (parts.h <= avail) break
    Object.assign(opt, compact)
    parts = measure()
  }
  // 极矮屏同时有集章提示时省去与主按钮重复的“下一局”，保留目标和爱心数。
  if (parts.h > avail && footer.length > 1 && page.nextGoal) {
    footer.splice(0, footer.length, page.nextGoal)
    parts = measure()
  }
  const card = { x: left + (width - cardW) / 2, y: top + (avail - parts.h) / 2, w: cardW, h: parts.h }
  const x = card.x + inset
  const y = card.y + parts.buttons
  const buttons = [{ id: page.buttons[0].id, x, y, w: inner, h: opt.mainH }]
  // 三个副按钮时让四字按钮多占一点宽度。四个副按钮分两排，热区和可见按钮共用坐标。
  const weights = rest.map(b => columns === 3 && b.label.length >= 4 ? 1.4 : 1)
  const unit = (inner - (columns - 1) * 8) / weights.slice(0, columns).reduce((n, v) => n + v, 0)
  let bx = x
  rest.forEach(function (b, i) {
    if (i % columns === 0) bx = x
    const by = y + opt.mainH + Math.max(opt.gap, 8) + Math.floor(i / columns) * (opt.subH + Math.max(opt.gap, 8))
    const bw = unit * weights[i]
    buttons.push({ id: b.id, x: bx, y: by, w: bw, h: opt.subH })
    bx += bw + 8
  })
  return { card, inner, parts, opt, buttons, footer }
}

module.exports = { layoutResult }
