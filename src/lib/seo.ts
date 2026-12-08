import 'server-only'
import type { Metadata } from 'next'
import { env } from '@/env'
import { defaultLocale, locales, type Locale } from '@/i18n/config'
import type { SiteContent } from '@/lib/content/schema'
import { tr } from '@/lib/i18n/text'
import { mediaUrl } from '@/lib/media'

export const siteUrl = () => env('site').NEXT_PUBLIC_SITE_URL.replace(/\/$/, '')

/** Locale-prefixed path: EN has no prefix (`/projects`), IT is `/it/projects`. */
export function localePath(locale: string, path = '/'): string {
  const clean = path === '/' ? '' : path
  return locale === defaultLocale ? clean || '/' : `/${locale}${clean}`
}

/** Absolute URL for a stored file (OG images must be absolute). */
export function absoluteMedia(key: string): string {
  const url = mediaUrl(key)
  return url.startsWith('http') ? url : `${siteUrl()}${url}`
}

/** Title / description / canonical / hreflang / OG for a public page (§4.5). */
export function pageMetadata({
  site,
  locale,
  path,
  title,
  description,
  imageKey,
}: {
  site: SiteContent
  locale: string
  path: string
  title?: string
  description?: string
  imageKey?: string | null
}): Metadata {
  const siteTitle = tr(site.seo.title, locale) || site.profile.name
  const fullTitle = title ? `${title} — ${site.profile.name}` : siteTitle
  const desc = description || tr(site.seo.description, locale) || tr(site.profile.bio, locale)
  const image = imageKey ?? site.seo.ogImageKey
  const languages = Object.fromEntries(locales.map((l: Locale) => [l, localePath(l, path)]))
  return {
    metadataBase: new URL(siteUrl()),
    title: fullTitle,
    description: desc,
    alternates: {
      canonical: localePath(locale, path),
      languages: { ...languages, 'x-default': localePath(defaultLocale, path) },
    },
    openGraph: {
      type: 'website',
      siteName: site.profile.name,
      title: fullTitle,
      description: desc,
      url: localePath(locale, path),
      locale: locale === 'it' ? 'it_IT' : 'en_US',
      ...(image ? { images: [{ url: absoluteMedia(image), width: 1200, height: 630 }] } : {}),
    },
    twitter: {
      card: image ? 'summary_large_image' : 'summary',
      title: fullTitle,
      description: desc,
    },
  }
}
