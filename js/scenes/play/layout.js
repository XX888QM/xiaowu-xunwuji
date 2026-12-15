const { clamp } = require('../../ui-meta')
const draw = require('../../draw')

// 收纳盒排几行、多大：一行放得下（盒宽 ≥ 40）就一行；放不下才两行/三行；高度超了整体缩小。
function layoutShelf(n, w, maxH) {
  if (!n) return { cells: [], h: 0 }
  const gap = 8
  const avail = w - 24
  let pick = null
  for (let rows = 1; rows <= 3; rows++) {
    const per = Math.ceil(n / rows)
    const byW = Math.floor((avail - gap * (per - 1)) / per)
    if (byW < 34) continue
    const byH = Math.floor(((maxH - (rows - 1) * 6) / rows - 4) / 1.06)
    const s = Math.min(rows === 1 ? 64 : 56, byW, Math.max(34, byH))
    if (!pick || s >= pick.s + 6) pick = { rows: rows, per: per, s: s }
    if (pick.s >= 40) break
  }
  if (!pick) pick = { rows: 3, per: Math.ceil(n / 3), s: 34 }
  const s = pick.s
  const ch = Math.round(s * 1.06) + 4
  const cells = []
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / pick.per)
    const c = i % pick.per
    const inRow = Math.min(pick.per, n - r * pick.per)
    const rowW = inRow * s + (inRow - 1) * gap
    cells.push({ x: Math.round((w - rowW) / 2 + c * (s + gap)), y: r * (ch + 6), s: s, h: ch })
  }
  return { cells: cells, h: pick.rows * ch + (pick.rows - 1) * 6 }
}

// 关卡排版：顶栏一条（暂停 / 闹钟 / 心）→ 一排收纳盒 → 下面全是房子窗口。
// 房子窗口高度：640 高的屏不低于 55%，844 高起不低于 65%（中间按比例）。
function layoutPlay(w, h, safe, boxCount, withClues) {
  const top = (safe.top || 0) + 4
  const bar = { x: 0, y: top, w: w, h: 52 }
  const back = { x: 12, y: top + 2, w: 48, h: 48 }
  const bottom = h - Math.max(safe.bottom || 0, 8) - 4
  const minRatio = 0.55 + 0.1 * clamp((h - 640) / 204, 0, 1)
  const shelfY = top + bar.h + 6
  const room = bottom - shelfY - 8 - Math.ceil(h * minRatio)
  // 有余量时把线索排在木板下面。小屏长名单改用两个角按钮间的空当，保住房子和盒子的最小尺寸。
  let shelf = layoutShelf(boxCount, w, Math.max(40, room - (withClues ? 38 : 0)))
  const inline = withClues && room - shelf.h >= 38
  if (withClues && !inline) shelf = layoutShelf(boxCount, w, Math.max(40, room))
  const boardY = shelfY + shelf.h + (shelf.h ? 8 : 0) + (inline ? 38 : 0)
  const board = { x: 8, y: boardY, w: w - 16, h: Math.max(80, bottom - boardY) }
  const cells = shelf.cells.map(function (c) { return { x: c.x, y: shelfY + c.y, s: c.s, h: c.h } })
  // 每排盒子下面一块小木板
  const planks = []
  cells.forEach(function (c) {
    const last = planks[planks.length - 1]
    if (last && last.row === c.y) {
      last.x1 = c.x + c.s
      return
    }
    planks.push({ row: c.y, y: c.y + c.h - 4, x0: c.x, x1: c.x + c.s })
  })
  const R = 25
  const all = { x: board.x + 12, y: board.y + board.h - 12 - 2 * R, w: 2 * R, h: 2 * R }
  const hint = { x: board.x + board.w - 12 - 2 * R, y: board.y + board.h - 12 - 2 * R, w: 2 * R, h: 2 * R }
  const noteW = inline ? Math.min(360, w - 32) : Math.min(320, hint.x - all.x - all.w - 20)
  const note = withClues ? { x: (w - noteW) / 2, y: inline ? boardY - 38 : all.y + 2, w: noteW, h: inline ? 30 : 46, compact: !inline } : null
  return { bar: bar, back: back, shelf: { y: shelfY, h: shelf.h }, cells: cells, planks: planks, board: board, all: all, hint: hint, note: note }
}

function layoutBar(L, w, tutorial, heartCount) {
  const edge = Math.max(12, (w - 510) / 2)
  L.back.x = edge
  const start = L.back.x + L.back.w + 5
  const end = w - edge
  const budget = end - start
  const step = clamp(Math.floor((budget - 154) / Math.max(1, heartCount)), 16, 23)
  const hearts = heartCount > 0 && heartCount <= 6 && step * heartCount <= budget - 144
  const rightW = tutorial ? 74 : hearts ? step * heartCount + 8 : 72
  const tw = tutorial ? 112 : Math.min(106, Math.max(80, Math.round(budget * 0.32)))
  const y = L.bar.y + 4
  L.timer = { x: tutorial ? (w - tw) / 2 : start, y, w: tw, h: 44 }
  L.right = { x: end - rightW, y, w: rightW, h: 44, step: hearts ? step : 0 }
  const x = L.timer.x + tw + 5
  L.meter = { x, y, w: Math.max(0, L.right.x - x - 7), h: 44 }
}

function heartX(box, i) {
  return box.x + (box.step ? 4 + (i + 0.5) * box.step : 14)
}

// 教程/引导卡的短句折行（用 ctx 当前字体，最多 4 行）：一行放不下时，两半各放得下就在第一个逗号后断开；
// 否则在行数不变的前提下把宽度收到最窄，免得最后一行只剩一两个字
function tutLines(ctx, text, maxW) {
  const lines = draw.wrapText(ctx, text, maxW).slice(0, 4)
  if (lines.length < 2) return lines
  const comma = text.indexOf('，') + 1
  if (comma > 0 && ctx.measureText(text.slice(0, comma)).width <= maxW && ctx.measureText(text.slice(comma)).width <= maxW) {
    return [text.slice(0, comma), text.slice(comma)]
  }
  let lo = 40
  let hi = maxW
  while (hi - lo > 4) {
    const mid = (lo + hi) / 2
    if (draw.wrapText(ctx, text, mid).length > lines.length) lo = mid
    else hi = mid
  }
  return draw.wrapText(ctx, text, hi).slice(0, 4)
}

module.exports = { layoutPlay, layoutShelf, layoutBar, heartX, tutLines }
