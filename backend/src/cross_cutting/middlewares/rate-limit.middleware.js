const buckets = new Map()

const prune = (now) => {
  if (buckets.size < 5000) return
  for (const [key, entry] of buckets) {
    if (now > entry.reset) buckets.delete(key)
  }
}

export function rateLimit({ windowMs, max, message } = {}) {
  const limit = max ?? 10
  const window = windowMs ?? 15 * 60 * 1000

  return (req, res, next) => {
    const now = Date.now()
    prune(now)

    const key = req.ip || req.socket?.remoteAddress || 'unknown'
    let entry = buckets.get(key)

    if (!entry || now > entry.reset) {
      entry = { count: 0, reset: now + window }
      buckets.set(key, entry)
    }

    entry.count += 1

    if (entry.count > limit) {
      res.set('Retry-After', String(Math.ceil((entry.reset - now) / 1000)))
      res.status(429).json({
        error: message || 'Demasiados intentos. Intenta de nuevo más tarde.',
      })
      return
    }

    next()
  }
}
