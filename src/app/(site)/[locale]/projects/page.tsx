import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { PreviewBanner } from '@/components/site/preview-banner'
import { ProjectsIndex } from '@/components/site/projects-index'
import { SiteFooter } from '@/components/site/site-footer'
import { SubHeader } from '@/components/site/sub-header'
import { displayUrl } from '@/lib/content/format'
import { getPublicContent } from '@/lib/content/public'
import { projectCategories } from '@/lib/content/select'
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
    path: '/projects',
    title: t('projectsTitle'),
    description: t('projectsDescription', { name: site.profile.name }),
  })
}

export default async function ProjectsPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations()
  const { site, projects, preview } = await getPublicContent()

  return (
    <>
      {preview ? <PreviewBanner path={localePath(locale, '/projects')} /> : null}
      <SubHeader
        backHref="/"
        backLabel={site.profile.name}
        right={
          <span className="inline-flex h-7 items-center rounded-md border px-2.5 text-xs font-medium">
            {t('projects.count', { count: projects.length })}
          </span>
        }
      />
      <main id="main" className="mx-auto max-w-[1200px] px-6 pt-16 pb-24 md:pt-24">
        <h1 className="text-page-title mb-10">{t('meta.projectsTitle')}</h1>
        <ProjectsIndex
          projects={projects.map((p) => ({
            slug: p.slug,
            title: p.title,
            type: p.tags.slice(0, 2).join(' · '),
            year: p.year,
            category: p.category,
            summary: tr(p.summary, locale),
            stack: p.stack,
            previewKey: p.previewKey,
            url: displayUrl(p.liveUrl) || p.slug,
          }))}
          categories={projectCategories(projects)}
          labels={{
            all: t('projects.all'),
            filter: t('projects.filter'),
            previewOf: t.raw('projects.previewOf') as string,
            empty: t('projects.empty'),
          }}
        />
      </main>
      <SiteFooter name={site.profile.name} />
    </>
  )
}
