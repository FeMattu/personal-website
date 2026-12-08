import { defaultLocale } from '@/i18n/config'

/** Translatable DB text: EN is required, other locales are optional and fall back to EN when empty. */
export type LText = { en: string; it?: string | undefined }
export type LList = { en: string[]; it?: string[] | undefined }

/** Builds an `LText` (seed / defaults). */
export const lt = (en: string, it = ''): LText => ({ en, it })

/** Resolves `text` for `locale`, falling back to the default locale (EN) when missing or blank. */
export function tr(text: LText | null | undefined, locale: string): string {
  if (!text) return ''
  const value = (text as Record<string, string | undefined>)[locale]
  if (typeof value === 'string' && value.trim() !== '') return value
  return (text as Record<string, string | undefined>)[defaultLocale] ?? ''
}

/** Same as `tr` for lists (e.g. role bullet points): an empty list falls back to EN. */
export function trList(list: LList | null | undefined, locale: string): string[] {
  if (!list) return []
  const value = (list as Record<string, string[] | undefined>)[locale]
  if (Array.isArray(value) && value.some((v) => v.trim() !== '')) return value
  return (list as Record<string, string[] | undefined>)[defaultLocale] ?? []
}
