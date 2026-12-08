/** Public URL of a stored file. The DB holds KEYS only; the CDN/base URL comes from the environment. */
export function mediaUrl(key: string): string {
  const base = (process.env.NEXT_PUBLIC_IMAGE_BASE_URL ?? '').replace(/\/$/, '')
  return `${base || '/api/media'}/${key.split('/').map(encodeURIComponent).join('/')}`
}

/** Download link of the CV for `locale` (falls back to the EN file), with a readable file name. */
export function cvLink(
  cv: { en: { key: string; name: string } | null; it: { key: string; name: string } | null },
  locale: string,
): { href: string; file: string } | null {
  const file = (locale === 'it' ? cv.it : null) ?? cv.en ?? cv.it
  if (!file) return null
  const name = file.name.replace(/[^\w .()-]/g, '').slice(0, 100) || 'cv.pdf'
  const safe = name.toLowerCase().endsWith('.pdf') ? name : `${name}.pdf`
  return { href: `${mediaUrl(file.key)}?download=${encodeURIComponent(safe)}`, file: safe }
}
