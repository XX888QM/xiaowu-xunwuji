function loadOne(platform, src) {
  return new Promise(function (resolve, reject) {
    const image = platform.createImage()
    let settled = false
    const timer = setTimeout(function () {
      if (settled) return
      settled = true
      reject(new Error('timeout'))
    }, 8000)
    image.onload = function () {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve(image)
    }
    image.onerror = function () {
      if (settled) return
      settled = true
      clearTimeout(timer)
      reject(new Error('image'))
    }
    image.src = (platform.assetBase || '') + src
  })
}

function loadImages(platform, list, onProgress) {
  let done = 0
  const total = Math.max(1, list.length)
  return Promise.all(list.map(function (item) {
    return loadOne(platform, item.src).then(function (image) {
      done += 1
      if (onProgress) onProgress(done / total)
      return [item.id, image]
    }).catch(function () {
      done += 1
      if (onProgress) onProgress(done / total)
      return [item.id, null]
    })
  })).then(function (pairs) {
    const map = {}
    pairs.forEach(function (pair) { map[pair[0]] = pair[1] })
    return map
  })
}

module.exports = { loadImages }
