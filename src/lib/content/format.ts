import type { Entry } from './schema'

const DASH = ' — '

/** "2025-04-01" -> Date at UTC midnight (DB dates carry no time zone). */
const toDate = (iso: string) => new Date(`${iso}T00:00:00Z`)

/** "Apr 2025" / "apr 2025" in the given locale. */
export function formatMonthYear(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { month: 'short', year: 'numeric', timeZone: 'UTC' })
    .format(toDate(iso))
    .replace('.', '')
}

const year = (iso: string) => iso.slice(0, 4)
const month = (iso: string, locale: string) =>
  new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' })
    .format(toDate(iso))
    .replace('.', '')

/** True when the entry has started and has no end date, or ends in the future. */
export function isOngoing(entry: Pick<Entry, 'startDate' | 'endDate'>, now = new Date()): boolean {
  if (!entry.startDate || toDate(entry.startDate) > now) return false
  return !entry.endDate || toDate(entry.endDate) > now
}

/**
 * Month-precision period for experience rows and the detail sheet:
 * "Apr 2025 — Now", "Jun — Nov 2024" (same year), "Sep 2023 — Jun 2026". Falls back to `periodLabel`.
 */
export function entryPeriod(
  entry: Pick<Entry, 'startDate' | 'endDate' | 'periodLabel'>,
  locale: string,
  nowLabel: string,
  now = new Date(),
): string {
  if (!entry.startDate) return entry.periodLabel ?? ''
  const start = entry.startDate
  if (!entry.endDate || toDate(entry.endDate) > now) {
    if (entry.endDate && toDate(start) > now) return formatMonthYear(start, locale)
    return `${formatMonthYear(start, locale)}${DASH}${entry.endDate ? formatMonthYear(entry.endDate, locale) : nowLabel}`
  }
  if (year(start) === year(entry.endDate)) {
    return `${month(start, locale)}${DASH}${formatMonthYear(entry.endDate, locale)}`
  }
  return `${formatMonthYear(start, locale)}${DASH}${formatMonthYear(entry.endDate, locale)}`
}

/** Year-precision period for education rows: "2026 — 2028", "2018 — 2023", or `periodLabel` ("5 months"). */
export function entryYears(entry: Pick<Entry, 'startDate' | 'endDate' | 'periodLabel'>): string {
  if (entry.periodLabel) return entry.periodLabel
  if (!entry.startDate) return ''
  if (!entry.endDate) return `${year(entry.startDate)}${DASH}`
  return year(entry.startDate) === year(entry.endDate)
    ? year(entry.startDate)
    : `${year(entry.startDate)}${DASH}${year(entry.endDate)}`
}

/** Monogram for a LogoTile: explicit initials, else the capitals of the organisation name (max 4). */
export function monogram(org: string, initials?: string | null): string {
  if (initials && initials.trim()) return initials.trim().toUpperCase().slice(0, 6)
  const words = org
    .replace(/\(.*?\)/g, '')
    .split(/[\s·\-–—]+/)
    .filter(Boolean)
  const letters = words.length > 1 ? words.map((w) => w[0]).join('') : (words[0] ?? '').slice(0, 3)
  return letters.toUpperCase().slice(0, 4) || '·'
}

/** "https://www.ethibit.it/x" -> "ethibit.it"; GitHub repos -> "github.com/…/repo". */
export function displayUrl(url: string | null | undefined): string {
  if (!url) return ''
  try {
    const u = new URL(url)
    const host = u.hostname.replace(/^www\./, '')
    const parts = u.pathname.split('/').filter(Boolean)
    if (host === 'github.com' && parts.length >= 2) return `github.com/…/${parts[parts.length - 1]}`
    if (u.protocol === 'mailto:') return u.pathname
    return host
  } catch {
    return url
  }
}

/** Zero-padded section / row number: 1 -> "01". */
export const pad2 = (n: number) => String(n).padStart(2, '0')
