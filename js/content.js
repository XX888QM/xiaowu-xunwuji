// 关卡地图只列主线，首页的两条支线各自记进度。
const MODES = [
  { id: 'checklist', index: '一', title: '清单', desc: '名单上每样要找好几个，全找齐', brief: '照名单全找齐', cta: '开始对清单', tint: '#C9F1FF' },
]
const SIDE_MODES = [
  { id: 'mismatch', title: '不速之客' },
  { id: 'relay', title: '双人接力' },
]

function modeById(id) {
  for (let i = 0; i < MODES.length; i++) {
    if (MODES[i].id === id) return MODES[i]
  }
  for (let i = 0; i < SIDE_MODES.length; i++) {
    if (SIDE_MODES[i].id === id) return SIDE_MODES[i]
  }
  return MODES[0]
}

function sfx(platform, kind) {
  if (!platform || typeof platform.play !== 'function') return
  platform.play(kind)
}

module.exports = {
  MODES,
  modeById,
  sfx,
}
