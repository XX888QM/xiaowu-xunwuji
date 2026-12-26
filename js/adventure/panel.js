const draw = require('../draw')
const ui = require('../ui-meta')
const theme = require('../theme')
const { icon } = require('../icons')
const { ITEMS, illustration } = require('./episodes')

function layout(w, h, safe) {
  const top = safe.top + 3
  const bottom = h - Math.max(9, safe.bottom) - 8
  const height = bottom - top
  const compact = height < 564
  const pad = Math.max(12, (w - 526) / 2)
  const width = w - pad * 2
  const panel = { x: pad - 4, y: bottom - (compact ? 118 : 161), w: width + 8, h: compact ? 123 : 165 }
  const back = { x: pad, y: top, w: 46, h: 46 }
  const light = { x: w - pad - 68, y: top, w: 68, h: 46 }
  const speech = { x: pad, y: top + 50, w: width, h: compact ? 34 : 45 }
  const board = { x: 0, y: speech.y + speech.h - 9, w, h: panel.y - speech.y - speech.h + 18 }
  const gap = 8
  const size = (width - 32) / 3
  const row = compact ? 47 : 60
  const parts = [0, 1, 2].map(i => ({ x: pad + 8 + i * (size + gap), y: panel.y + (compact ? 25 : 32), w: size, h: row }))
  const y = bottom - (compact ? 44 : 54)
  const left = { x: pad + 7, y, w: (width - 22) / 2, h: bottom - y }
  const right = { ...left, x: left.x + left.w + 8 }
  const next = { ...left, w: width - 14 }
  return { top, pad, width, compact, board, panel, parts, back, light, speech, left, right, next }
}

function panel(ctx, b, s, spec, app, pressed, zones, receipt) {
  const { panel: card, compact, width, left, right, next } = b
  const cx = card.x + card.w / 2
  const cy = card.y
  draw.card(ctx, card.x, cy, card.w, card.h, 22, theme.paper)
  function btn(id, box, label, fill) {
    zones[id] = box
    draw.button(ctx, box, label, { fill, pressed: pressed === id, radius: 16 })
  }
  function line(text, y, size, color) {
    ui.label(ctx, text, cx, cy + y, width - 18, size, color, 'center', 800)
  }
  if (s.finish >= 0) {
    let heading, note
    if (spec.gift) {
      heading = receipt.first ? '获得摆件 · ' + spec.gift : '故事完成 · ' + spec.gift
      note = receipt.unlock ? '小狗新装「' + receipt.unlock + '」解锁啦' : s.paw ? '金爪印已收下 · ' + receipt.paws + ' / 12' : '还有一枚金爪印藏在屋里'
    } else if (spec.day) {
      heading = spec.title + ' · 完成'
      note = '明天再来，宝物会换个藏处'
    } else {
      heading = '三件宝贝找齐啦'
      note = '翻找了 ' + s.moves + ' 处 · 用了 ' + receipt.elapsed.toFixed(1) + ' 秒'
    }
    line(heading, compact ? 20 : 27, compact ? 18 : 22, theme.teal)
    if (spec.gift) {
      const x = b.pad + 9
      const y = cy + (compact ? 35 : 49)
      const extra = zones.extra = { x, y: y - 3, w: width - 18, h: left.y - y + 1 }
      draw.pressable(ctx, extra, pressed === 'extra', () => {
        const label = note + (s.paw ? '  看小狗' : '  去找找')
        ui.label(ctx, label, cx - 4, y + (left.y - y) / 2 - 3, extra.w - 26, compact ? 13 : 15, '#935322')
        icon(ctx, 'chevron-right', x + extra.w - 9, y + (left.y - y) / 2 - 2, 16, '#935322')
      })
    } else line(note, compact ? 54 : 73, compact ? 14 : 16, theme.inkSoft)
    if (spec.gift) {
      btn('display', left, '摆进小屋', 'sky')
      btn('next', right, spec.id === 'carousel' ? '回到手册' : '下一个故事', 'pop')
    } else {
      btn('retry', left, '再玩一次', 'sky')
      btn('next', right, spec.day ? '回到手册' : '换我来藏', 'pop')
    }
    return
  }

  const ready = s.mask === 7 && !s.extra
  const pattern = ready && spec.pattern
  if (ready && !pattern) {
    line(spec.cue, compact ? 18 : 27, compact ? 18 : 21, theme.teal)
    const progress = s.phase
    const copy = { tap: '点蜡烛，给小企鹅一个惊喜', spin: '画个圈，或连点下方按钮', hold: '长按下方按钮，也能蓄力', up: '从雪人身上往上滑', down: '从火车头往下滑', right: '从船身往右滑' }
    line(copy[spec.action], compact ? 48 : 68, 14, theme.inkSoft)
    if (spec.action === 'hold' || spec.action === 'spin') {
      const barW = width * 0.75
      const y = left.y - (compact ? 12 : 19)
      draw.roundRect(ctx, cx - barW / 2, y, barW, 6, 3)
      ctx.fillStyle = '#E7D7BE'
      ctx.fill()
      if (progress > 0) {
        draw.roundRect(ctx, cx - barW / 2, y, Math.max(6, barW * progress), 6, 3)
        ctx.fillStyle = theme.moss
        ctx.fill()
      }
    }
    btn('go', next, { tap: '点亮蜡烛', spin: '转一转', hold: '按住蓄力', up: '扶正礼帽', down: '拉响汽笛', right: '扬帆出港' }[spec.action], 'pop')
    return
  }
  const title = pattern ? (s.melody > 0 ? '看清亮起的顺序' : '轮到你啦  ' + s.count + ' / ' + pattern.length) :
    s.extra ? '看看还有哪里没找过' : s.mask === 7 ? '找齐啦' : '点物品读线索，翻开家具找一找'
  line(title, compact ? 13 : 17, compact ? 13 : 15, theme.inkSoft)
  const lit = pattern && s.melody > 0 ? pattern[pattern.length - Math.ceil(s.melody / 0.6)] : -1
  b.parts.forEach((r, i) => {
    const id = 'piece' + i
    const x = r.x + r.w / 2
    const y = r.y + r.h / 2
    const got = !pattern && !!(s.mask & (1 << i))
    const selected = pattern ? i === lit : i === s.focus
    zones[id] = r
    draw.pressable(ctx, r, pressed === id, () => {
      draw.roundRect(ctx, r.x, r.y, r.w, r.h - 3, 13)
      ctx.fillStyle = selected ? '#FFE584' : got ? '#CEF0DA' : '#F5E7D0'
      ctx.fill()
      if (selected) {
        ctx.strokeStyle = '#BD7929'
        ctx.lineWidth = 1.5
        ctx.stroke()
      }
      const size = Math.min(r.h - 4, r.w * 0.44)
      const item = spec.items[i]
      const art = illustration(ctx, app.images, item, r.x + size / 2 + 3, y - 1, size)
      const shift = art ? size / 2 : 0
      ui.label(ctx, ITEMS[item], x + shift, y - 1, r.w - shift * 2 - 7, compact ? 14 : 16, got ? theme.teal : theme.ink)
      if (got) {
        ctx.fillStyle = theme.teal
        ctx.beginPath()
        ctx.arc(r.x + r.w - 5, r.y + 5, 9, 0, Math.PI * 2)
        ctx.fill()
        icon(ctx, 'check', r.x + r.w - 5, r.y + 5, 12, theme.white, 3)
      }
    })
  })
  if (pattern) btn('repeat', next, '再看一遍', 'sky')
  else if (spec.gift) {
    btn('paw', left, s.paw ? '已得金爪印' : '找隐藏爪印', s.paw ? 'moss' : 'butter')
    btn('hint', right, '小狗帮帮忙', 'sky')
  } else btn('hint', next, '请小狗指路', 'sky')
}

module.exports = { layout, panel }
