/** Italian relative time for the admin ("ora", "2 min fa", "ieri"). Usable on server and client. */
const rtf = new Intl.RelativeTimeFormat('it', { numeric: 'auto' })

/** "ora", "2 min fa", "ieri"… */
export function relativeTime(date: Date, now = new Date()): string {
  const seconds = Math.round((date.getTime() - now.getTime()) / 1000)
  const abs = Math.abs(seconds)
  if (abs < 45) return 'ora'
  if (abs < 3600)
    return rtf
      .format(Math.round(seconds / 60), 'minute')
      .replace('minuti', 'min')
      .replace('minuto', 'min')
  if (abs < 86_400) return rtf.format(Math.round(seconds / 3600), 'hour')
  if (abs < 86_400 * 30) return rtf.format(Math.round(seconds / 86_400), 'day')
  return date.toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' })
}
