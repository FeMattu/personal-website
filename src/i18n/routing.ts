import { defineRouting } from 'next-intl/routing'
import { defaultLocale, locales } from './config'

/** `/` = EN (no prefix), `/it` = IT. No Accept-Language redirect: the default is predictable for crawlers. */
export const routing = defineRouting({
  locales: [...locales],
  defaultLocale,
  localePrefix: 'as-needed',
  localeDetection: false,
})
