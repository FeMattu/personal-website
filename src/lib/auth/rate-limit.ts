/**
 * Fixed-window in-memory rate limiter. One app instance runs per deployment, so memory is enough
 * for the login form (the contact form uses the DB-backed limiter in `lib/contact`).
 */
export function createLimiter({ max, windowMs }: { max: number; windowMs: number }) {
  const hits = new Map<string, { count: number; resetAt: number }>()
  return {
    /** Records one attempt; false when the key is over the limit for the current window. */
    hit(key: string, now = Date.now()): boolean {
      const slot = hits.get(key)
      if (!slot || slot.resetAt <= now) {
        hits.set(key, { count: 1, resetAt: now + windowMs })
        if (hits.size > 10_000) {
          for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k)
        }
        return true
      }
      slot.count += 1
      return slot.count <= max
    },
  }
}

export const loginLimiter = createLimiter({ max: 10, windowMs: 15 * 60 * 1000 })

/** First hop of X-Forwarded-For (set by nginx), else X-Real-IP. */
export function clientIp(h: Headers): string {
  return h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || 'unknown'
}
