const { PAGES, DEVELOPER } = require('../../js/scenes/legal')

function storage(key, value) {
  const response = window.prompt('house.store', JSON.stringify({ key, value }))
  if (response == null) throw new Error('存档暂时不可用')
  return response
}

window.houseIOS = {
  version: window.houseInfo.version,
  storage: {
    get(key) { return storage(key) },
    set(key, value) { storage(key, String(value)) },
  },
  safe(element, scale) {
    const style = getComputedStyle(element)
    const inset = name => Math.max(window.houseInfo[name], parseFloat(style.getPropertyValue('--' + name)) || 0) * scale
    return { top: Math.max(12, inset('top')), bottom: Math.max(10, inset('bottom')), left: 0, right: 0 }
  },
  vibrate(kind) {
    window.webkit.messageHandlers.house.postMessage({ action: 'vibrate', kind: kind || 'light' })
  },
  share(card, notify) {
    try {
      window.webkit.messageHandlers.house.postMessage({ action: 'share', ...card })
    } catch (error) {
      notify('暂时无法打开分享面板')
    }
  },
  pages: {
    age: {
      ...PAGES.age,
      blocks: PAGES.age.blocks.map(block => block.head === '没有聊天'
        ? { head: block.head, body: '游戏内不能聊天或加好友。你可以通过系统分享面板邀请朋友。' } : block),
    },
    privacy: {
      ...PAGES.privacy,
      blocks: [
        { head: '离线游戏', body: '不需要登录。游戏没有接入广告、统计或第三方账号服务，不收集个人信息。' },
        { head: '本机存档', body: '进度、奖励和设置保存在这台设备的应用数据里，不与微信版互通。删除应用会清除本机存档。' },
        { head: '分享', body: '点分享后，由你选择是否发送。内容可能包括游戏图片、关卡、藏物码或用时。游戏不会读取你的通讯录，也不知道你发给了谁。' },
        { head: '设备功能', body: '屏幕尺寸用于调整画面，触感反馈可以在设置中关闭。游戏不读取相册、定位、相机或麦克风。' },
        { head: '开发者', body: DEVELOPER },
      ],
    },
  },
}

require('../../js/main')
