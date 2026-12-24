const { scheduledHouse } = require('./world/houses/index')

const SCOPE = 'scope.WxFriendInteraction'
const KEY = 'daily'

function bindRank(state) {
  let open = null
  try { open = wx.getOpenDataContext({ sharedCanvasMode: 'screenCanvas' }) } catch (err) {}
  const canvas = open && open.canvas
  const supported = !!(canvas && canvas.style && wx.getSetting && wx.authorize && wx.setUserCloudStorage)
  let shown = ''

  function check(done) {
    if (!supported) return done(undefined)
    wx.getSetting({
      success: function (res) { done((res.authSetting || {})[SCOPE]) },
      fail: function () { done(undefined) },
    })
  }

  function place(left, top, width, height) {
    canvas.style.left = left + 'px'
    canvas.style.top = top + 'px'
    canvas.style.width = width + 'px'
    canvas.style.height = height + 'px'
  }

  function hide() {
    if (!shown) return
    shown = ''
    place(-10, -10, 1, 1)
  }

  function show(box, day) {
    if (!supported) return
    const key = [box.x, box.y, box.w, box.h, state.dpr, day].join('|')
    if (key === shown) return
    shown = key
    canvas.width = Math.round(box.w * state.dpr)
    canvas.height = Math.round(box.h * state.dpr)
    place(box.x, box.y, box.w, box.h)
    open.postMessage({ type: 'daily', day: day, width: box.w, height: box.h, dpr: state.dpr })
  }

  function report(daily, done) {
    const finish = done || function () {}
    const fair = daily && daily.best > 0 && daily.house === scheduledHouse({ phase: 'daily', day: daily.lastDate })
    if (!fair) return finish()
    check(function (allowed) {
      if (!allowed) return finish()
      wx.setUserCloudStorage({
        KVDataList: [{ key: KEY, value: JSON.stringify({ day: daily.lastDate, t: daily.best }) }],
        complete: finish,
      })
    })
  }

  function join(denied, done) {
    if (denied) {
      return wx.openSetting({
        success: function (res) { done((res.authSetting || {})[SCOPE]) },
        fail: function () { done(false) },
      })
    }
    wx.authorize({
      scope: SCOPE,
      success: function () { done(true) },
      fail: function () { check(done) },
    })
  }

  if (supported) place(-10, -10, 1, 1)
  state.rank = { supported, check, show, hide, report, join }
}

module.exports = { bindRank }
