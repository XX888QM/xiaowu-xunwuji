// 菜单摆件单独加载，不加入可收集物品池。离线预览会将同一份清单内联。
const art = ['scout', 'cottage', 'guest', 'relay', 'album', 'daily', 'compass'].map(function (name) {
  return { id: 'menu-' + name, src: 'images/menu/' + name + '.png' }
})
for (const house of require('./world/houses/index').ORDER) {
  art.push({ id: 'menu-stamp-' + house, src: 'images/souvenirs/' + house + '.png' })
}

function manifest() {
  return art
}

module.exports = { manifest }
