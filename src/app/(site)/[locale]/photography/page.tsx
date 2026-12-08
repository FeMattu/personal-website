import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { SocialIcon } from '@/components/portfolio/social-icon'
import { PhotoGallery } from '@/components/site/photo-gallery'
import { PreviewBanner } from '@/components/site/preview-banner'
import { SiteFooter } from '@/components/site/site-footer'
import { SubHeader } from '@/components/site/sub-header'
import { Button } from '@/components/ui/button'
import { getPublicContent } from '@/lib/content/public'
import { tr } from '@/lib/i18n/text'
import { localePath, pageMetadata } from '@/lib/seo'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'meta' })
  const { site } = await getPublicContent()
  return pageMetadata({
    site,
    locale,
    path: '/photography',
    title: t('photographyTitle'),
    description: tr(site.photography.intro, locale) || undefined,
  })
}

/** Photography (§4.4): masonry + category tabs + keyboard lightbox with EXIF. */
export default async function PhotographyPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations()
  const { site, photos, photoCategories, preview } = await getPublicContent()
  const instagram = site.socials.find((s) => s.platform === 'instagram' && s.url)
  const nameOf = new Map(photoCategories.map((c) => [c.id, tr(c.name, locale)]))
  const intro = tr(site.photography.intro, locale)

  return (
    <>
      {preview ? <PreviewBanner path={localePath(locale, '/photography')} /> : null}
      <SubHeader
        backHref="/"
        backLabel={site.profile.name}
        right={
          instagram ? (
            <Button asChild variant="outline" className="h-10 px-3.5">
              <a href={instagram.url} target="_blank" rel="noopener noreferrer">
                <SocialIcon platform="instagram" />
                {t('photos.instagram')}
              </a>
            </Button>
          ) : null
        }
      />
      <main id="main" className="mx-auto max-w-[1200px] px-6 pt-16 pb-24 md:pt-24">
        <h1 className="text-page-title">{t('meta.photographyTitle')}</h1>
        {intro ? (
          <p className="text-lead mt-6 mb-10 max-w-[620px]">{intro}</p>
        ) : (
          <div className="mb-10" />
        )}
        <PhotoGallery
          photos={photos.map((p) => ({
            photo: p,
            alt: tr(p.alt, locale) || p.title,
            category: p.categoryId ? (nameOf.get(p.categoryId) ?? null) : null,
            categoryId: p.categoryId,
            exif: p.showExif ? [p.camera, p.lens, p.settings].filter(Boolean).join(' · ') : '',
          }))}
          categories={photoCategories.map((c) => ({ id: c.id, name: tr(c.name, locale) }))}
          labels={{
            all: t('photos.all'),
            filter: t('photos.filter'),
            empty: t('photos.empty'),
            counter: t.raw('photos.counter') as string,
            previous: t('photos.previous'),
            next: t('photos.next'),
            open: t.raw('photos.open') as string,
            close: t('a11y.close'),
          }}
        />
      </main>
      <SiteFooter name={site.profile.name} />
    </>
  )
}
