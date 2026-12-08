import type { MetadataRoute } from 'next'
import { defaultLocale, locales } from '@/i18n/config'
import { getPublishedView } from '@/lib/content/public'
import { localePath, siteUrl } from '@/lib/seo'

export const dynamic = 'force-dynamic'

/** Every public page in every language, with hreflang alternates (§4.5). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl()
  const { projects } = await getPublishedView()
  const paths = ['/', '/projects', '/photography', ...projects.map((p) => `/projects/${p.slug}`)]
  return paths.map((path) => ({
    url: `${base}${localePath(defaultLocale, path)}`,
    changeFrequency: path === '/' ? 'weekly' : 'monthly',
    priority: path === '/' ? 1 : 0.7,
    alternates: {
      languages: Object.fromEntries(locales.map((l) => [l, `${base}${localePath(l, path)}`])),
    },
  }))
}
