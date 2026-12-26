const { book } = require('./book')
const { puppy } = require('./puppy')
const { workshop } = require('./workshop')
const { mission } = require('./mission')
const { EPISODES, seasonal, remix } = require('./episodes')
const { encodeHunt } = require('../game/adventure')
const { toy } = require('./toys')
const { loadImages } = require('../assets')

const art = { id: 'prizes', src: 'js/adventure/prizes.png' }
let pending

function createAdventureScene(app, page, param) {
  if (!app.images.prizes && app.platform.createImage && !pending) {
    pending = loadImages(app.platform, [art]).then(images => {
      app.images.prizes = images.prizes
      pending = null
    })
  }
  if (page === 'workshop') return workshop(app, encodeHunt(param) ? param : null)
  if (page === 'pet') return puppy(app)
  if (page === 'hunt' && encodeHunt(param)) return mission(app, param)
  if (page === 'season') return mission(app, seasonal())
  if ((page === 'story' || page === 'remix') && Number.isInteger(param) && EPISODES[param]) {
    const episode = EPISODES[param]
    const change = page === 'remix' && app.adventure.load().done.includes(param)
    return mission(app, change ? remix(episode, Math.floor(Math.random() * 4294967296)) : episode, param)
  }
  return book(app, param)
}

function keepsake(index) {
  const e = EPISODES[index]
  if (!e) return null
  return {
    index,
    build(root, k) {
      const plinth = k.group(root, [1.12, 0, 0.82], 0.71)
      k.cyl(plinth, [0.36, 0.32, 0.09], [0, 0.024, 0], '#9B5B46')
      k.cyl(plinth, [0.24, 0.21, 0.37], [0, 0.1, 0], '#F6BE7B')
      k.cyl(plinth, [0.39, 0.39, 0.076], [0, 0.47, 0], '#FFF0B7')
      const model = toy(plinth, k, e.id)
      model.root.scale.setScalar(0.59)
      model.root.position.y = 0.546
      model.pose(0, 7, -1)
      const hidden = []
      model.root.traverse(o => { if (!o.visible) hidden.push(o) })
      hidden.forEach(o => o.removeFromParent())
    },
  }
}

module.exports = { createAdventureScene, keepsake, art }
