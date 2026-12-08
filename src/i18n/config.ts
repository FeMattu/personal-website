/**
 * Public site languages. EN is the default (served at `/`), IT lives under `/it` (spec §4).
 * Adding a language = one entry here + `src/i18n/messages/<code>.json`; DB text falls back to EN.
 */
export const locales = ['en', 'it'] as const
export type Locale = (typeof locales)[number]
export const defaultLocale: Locale = 'en'

export const localeNames: Record<Locale, string> = { en: 'English', it: 'Italiano' }

export function isLocale(value: string | undefined | null): value is Locale {
  return !!value && (locales as readonly string[]).includes(value)
}
