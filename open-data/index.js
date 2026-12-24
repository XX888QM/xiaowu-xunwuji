const { KEY, rankRows } = require('./rows')

const ROW = 52
const MEDALS = ['#FFCF3E', '#CBD5DB', '#E5A66B']
const canvas = wx.getSharedCanvas()
const ctx = canvas.getContext('2d')
const avatars = {}
let view = null
let selfId = ''
let turn = 0

function text(value, x, y, size, color, align, width) {
  ctx.font = 'bold ' + size + 'px sans-serif'
  ctx.fillStyle = color
  ctx.textAlign = align
  ctx.textBaseline = 'middle'
  let out = String(value)
  if (width && ctx.measureText(out).width > width) {
    const chars = Array.from(out)
    while (chars.length > 1 && ctx.measureText(chars.join('') + '…').width > width) chars.pop()
    out = chars.join('') + '…'
  }
  ctx.fillText(out, x, y)
}

function begin() {
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0)
}

function message(lines) {
  begin()
  lines.forEach(function (line, i) {
    text(line, view.width / 2, view.height / 2 + (i - (lines.length - 1) / 2) * 26, i ? 14 : 17, i ? '#6C5546' : '#22675E', 'center', view.width - 24)
  })
}

function avatar(row, x, y, r) {
  ctx.save()
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fillStyle = '#F1E0C2'
  ctx.fill()
  const img = avatars[row.avatar]
  if (img && img.ready) {
    ctx.clip()
    ctx.drawImage(img, x - r, y - r, r * 2, r * 2)
  }
  ctx.restore()
}

function paint(rows) {
  begin()
  rows.forEach(function (row, i) {
    const y = i * ROW + ROW / 2
    if (row.me) {
      ctx.fillStyle = '#DDF5EA'
      ctx.fillRect(0, i * ROW, view.width, ROW)
    }
    if (row.place <= 3) {
      ctx.beginPath()
      ctx.arc(24, y, 14, 0, Math.PI * 2)
      ctx.fillStyle = MEDALS[row.place - 1]
      ctx.fill()
    }
    text(row.place, 24, y + 1, row.place > 99 ? 13 : 16, '#40322D', 'center')
    avatar(row, 66, y, 18)
    text(row.name, 94, y + 1, 16, '#40322D', 'left', view.width - 94 - 96)
    text(row.time.toFixed(1) + ' 秒', view.width - 14, y + 1, 16, '#22675E', 'right')
  })
}

function load(rows, mine) {
  rows.forEach(function (row) {
    if (!row.avatar || avatars[row.avatar]) return
    const img = avatars[row.avatar] = wx.createImage()
    img.onload = function () {
      img.ready = true
      if (mine === turn) paint(rows)
    }
    img.onerror = function () { delete avatars[row.avatar] }
    img.src = row.avatar
  })
}

function whoAmI(done) {
  if (selfId) return done()
  wx.getUserInfo({
    openIdList: ['selfOpenId'],
    success: function (res) { selfId = (res.data && res.data[0] && res.data[0].openId) || '' },
    complete: done,
  })
}

wx.onMessage(function (data) {
  if (!data || data.type !== 'daily') return
  const mine = ++turn
  view = data
  message(['正在读取好友成绩'])
  whoAmI(function () {
    if (mine !== turn) return
    wx.getFriendCloudStorage({
      keyList: [KEY],
      success: function (res) {
        if (mine !== turn) return
        const rows = rankRows(res.data, view.day, selfId, Math.max(1, Math.floor(view.height / ROW)))
        if (!rows.length) return message(['今天还没人上榜', '抢个第一，再发到群里'])
        paint(rows)
        load(rows, mine)
      },
      fail: function () {
        if (mine === turn) message(['暂时读不到好友成绩', '过一会儿再来看看'])
      },
    })
  })
})
