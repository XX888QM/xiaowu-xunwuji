const fs = require('node:fs')
const path = require('node:path')
const { buildSync } = require(path.join(process.argv[2], 'node_modules/esbuild'))
const { ITEMS } = require('../js/game/items')
const { manifest } = require('../js/menu-art')
const { FILES, VOICE, HOUSE_BGM } = require('../js/audio')
const { SHARE_IMAGES } = require('../js/platform')
const { art } = require('../js/adventure/game')
const out = process.argv[3]
const assets = [
  ...ITEMS.concat(manifest(), art).map(item => item.src),
  ...[FILES, VOICE, HOUSE_BGM, SHARE_IMAGES].flatMap(group => Object.values(group)),
  'LICENSE', 'docs/three-LICENSE.txt',
]
const copy = (file, target) => {
  const dest = path.join(out, target)
  fs.mkdirSync(path.dirname(dest), { recursive: true })
  fs.copyFileSync(path.join(__dirname, file), dest)
}
for (const file of new Set(assets)) copy('../' + file, file)
copy('Web/index.html', 'index.html')
buildSync({
  entryPoints: [path.join(__dirname, 'Web/entry.js')],
  bundle: true, format: 'iife', target: 'safari16', minify: true,
  legalComments: 'inline', outfile: path.join(out, 'game.js'),
})
