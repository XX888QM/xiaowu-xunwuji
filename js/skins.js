// 收纳盒皮肤：攒星星解锁，在关卡页里选。关卡里画盒子（play.js）和关卡页展示/选择（levels.js）都读这里。
// crates：每个盒子轮流用的 [正面色, 盖子色]；ribbon：皮肤预览/标签用的主色。
const SKINS = [
  {
    id: 'candy', name: '糖果盒', stars: 0, ribbon: '#FF8FA3',
    crates: [
      ['#FFC9D3', '#FF8FA3'], ['#BFEAFF', '#62C1F0'], ['#C6F2D4', '#5FCB8A'],
      ['#FFE59A', '#F2BE3A'], ['#E2D4FF', '#A98CF0'], ['#FFD7B0', '#FF9F52'],
    ],
  },
  {
    id: 'wood', name: '原木盒', stars: 15, ribbon: '#C98F4A',
    crates: [['#F3CD8E', '#C98F4A'], ['#EBC184', '#B97A3C'], ['#F6D9A8', '#D19A55']],
  },
  {
    id: 'mint', name: '薄荷盒', stars: 40, ribbon: '#3FB98A',
    crates: [['#CFF5E4', '#3FB98A'], ['#DDF7EE', '#58C9A0'], ['#C2EEDD', '#2FA678']],
  },
  {
    id: 'night', name: '星空盒', stars: 80, ribbon: '#5B6CD6',
    crates: [['#C9D1FF', '#5B6CD6'], ['#D9CCFF', '#7C5BD6'], ['#BFE3FF', '#4C86D6']],
  },
  {
    id: 'gold', name: '金宝盒', stars: 150, ribbon: '#E0A320',
    crates: [['#FFE9A8', '#E0A320'], ['#FFF1C2', '#E8B53A'], ['#FFE08A', '#D49412']],
  },
]

function skinById(id) {
  for (let i = 0; i < SKINS.length; i++) if (SKINS[i].id === id) return SKINS[i]
  return SKINS[0]
}

// 总星数够了的皮肤都算解锁
function unlocked(stars) {
  const n = Number(stars) || 0
  return SKINS.filter(function (s) { return n >= s.stars })
}

// 存档里选的皮肤没解锁（比如星数被重置）就退回第一个
function activeSkin(id, stars) {
  const s = skinById(id)
  return (Number(stars) || 0) >= s.stars ? s : SKINS[0]
}

module.exports = { SKINS, skinById, unlocked, activeSkin }
