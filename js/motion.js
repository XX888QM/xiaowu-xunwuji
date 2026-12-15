const EASES = {
  linear: function (t) { return t },
  outCubic: function (t) { return 1 - Math.pow(1 - t, 3) },
  outQuart: function (t) { return 1 - Math.pow(1 - t, 4) },
  inOutCubic: function (t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
  },
  outBack: function (t) {
    const c1 = 1.70158
    const c3 = c1 + 1
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2)
  },
}

function createMotion() {
  const jobs = []
  return {
    to: function (target, props, opts) {
      const options = opts || {}
      const from = {}
      Object.keys(props).forEach(function (key) {
        from[key] = target[key] || 0
      })
      const job = {
        target: target,
        props: props,
        from: from,
        duration: Math.max(0.01, options.duration || 0.4),
        delay: options.delay || 0,
        ease: EASES[options.ease] || EASES.outCubic,
        elapsed: 0,
      }
      jobs.push(job)
      return job
    },
    tick: function (dt) {
      for (let i = jobs.length - 1; i >= 0; i--) {
        const job = jobs[i]
        job.elapsed += dt
        const t = job.elapsed - job.delay
        if (t < 0) continue
        const u = Math.min(1, t / job.duration)
        const e = job.ease(u)
        Object.keys(job.props).forEach(function (key) {
          const a = job.from[key]
          const b = job.props[key]
          job.target[key] = a + (b - a) * e
        })
        if (u >= 1) {
          Object.keys(job.props).forEach(function (key) {
            job.target[key] = job.props[key]
          })
          jobs.splice(i, 1)
        }
      }
    },
    clear: function () {
      jobs.length = 0
    },
  }
}

module.exports = { createMotion, EASES }
