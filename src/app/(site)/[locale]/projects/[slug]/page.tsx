import { ArrowRight, ArrowUpRight } from 'lucide-react'
import type { Metadata } from 'next'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import type { ReactNode } from 'react'
import { BrowserFrame } from '@/components/portfolio/browser-frame'
import { Tag } from '@/components/portfolio/tag'
import { Markdown } from '@/components/site/markdown'
import { PreviewBanner } from '@/components/site/preview-banner'
import { SiteFooter } from '@/components/site/site-footer'
import { SubHeader } from '@/components/site/sub-header'
import { Button } from '@/components/ui/button'
import { Link } from '@/i18n/navigation'
import { displayUrl, pad2 } from '@/lib/content/format'
import { getPublicContent } from '@/lib/content/public'
import { nextProject } from '@/lib/content/select'
import { tr } from '@/lib/i18n/text'
import { mediaUrl } from '@/lib/media'
import { localePath, pageMetadata } from '@/lib/seo'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ locale: string; slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params
  const { site, projects } = await getPublicContent()
  const project = projects.find((p) => p.slug === slug)
  if (!project) return {}
  return pageMetadata({
    site,
    locale,
    path: `/projects/${slug}`,
    title: project.title,
    description: tr(project.summary, locale),
    imageKey: project.previewKey,
  })
}

function Cell({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="bg-background p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="mt-1.5 text-sm font-medium">{children}</div>
    </div>
  )
}

/** Project detail (§4.3, after itssharl.ee). */
export default async function ProjectPage({ params }: Props) {
  const { locale, slug } = await params
  setRequestLocale(locale)
  const t = await getTranslations()
  const { site, projects, preview } = await getPublicContent()
  const project = projects.find((p) => p.slug === slug)
  if (!project) notFound()

  const following = nextProject(projects, slug)
  const followingIndex = following ? projects.findIndex((p) => p.slug === following.slug) + 1 : 0
  const links = project.links.filter((l) => l.url && l.label)
  const role = tr(project.role, locale)
  const showPreview = project.previewMode !== 'NONE' || !!project.previewKey
  const sections = project.sections.filter((s) => tr(s.body, locale).trim() !== '')

  return (
    <>
      {preview ? <PreviewBanner path={localePath(locale, `/projects/${slug}`)} /> : null}
      <SubHeader
        backHref="/projects"
        backLabel={t('nav.allProjects')}
        right={
          <nav aria-label="Breadcrumb" className="hidden text-xs text-muted-foreground sm:block">
            <ol className="flex items-center gap-2">
              <li>
                <Link href="/" className="hover:text-foreground">
                  {t('nav.home')}
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li>
                <Link href="/projects" className="hover:text-foreground">
                  {t('nav.projects')}
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li aria-current="page" className="text-foreground">
                {project.title}
              </li>
            </ol>
          </nav>
        }
      />

      <main id="main">
        <article className="mx-auto max-w-[1200px] px-6 pt-14 md:pt-20">
          {project.tags.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {project.tags.map((tag, i) => (
                <Tag key={tag} variant={i === 0 ? 'brand' : 'outline'}>
                  {tag}
                </Tag>
              ))}
            </div>
          ) : null}
          <h1 className="text-project-title mt-6 break-words">{project.title}</h1>
          <p className="text-lead mt-8 max-w-[720px] text-[clamp(18px,1.6vw,22px)]">
            {tr(project.summary, locale)}
          </p>

          <div className="mt-12 grid gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-2 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto]">
            {role ? <Cell label={t('projects.role')}>{role}</Cell> : null}
            {project.client ? <Cell label={t('projects.partner')}>{project.client}</Cell> : null}
            <Cell label={t('projects.year')}>{project.year}</Cell>
            {project.stack.length > 0 ? (
              <Cell label={t('projects.stack')}>{project.stack.join(' · ')}</Cell>
            ) : null}
            {links.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2 bg-background p-4">
                <span className="sr-only">{t('projects.links')}</span>
                {links.map((l) => (
                  <Button key={l.url} asChild variant="outline" className="h-10 px-3 text-xs">
                    <a href={l.url} target="_blank" rel="noopener noreferrer">
                      {l.label}
                      <ArrowUpRight aria-hidden />
                    </a>
                  </Button>
                ))}
              </div>
            ) : (
              <div className="hidden bg-background lg:block" />
            )}
          </div>

          {showPreview ? (
            <div className="mt-10 overflow-hidden rounded-xl border">
              <BrowserFrame
                url={displayUrl(project.liveUrl) || project.slug}
                imageKey={project.previewKey}
                alt={t('projects.previewOf', { title: project.title })}
                placeholder={t('projects.noPreview')}
                sizes="(min-width: 1200px) 1150px, 100vw"
                priority
                action={
                  project.liveUrl ? (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-8 shrink-0 items-center gap-1 text-xs font-medium text-brand-text hover:underline"
                    >
                      {t('projects.openLive')}
                      <ArrowUpRight className="size-3.5" aria-hidden />
                    </a>
                  ) : null
                }
              />
            </div>
          ) : null}

          {sections.length > 0 ? (
            <div className="mt-16 divide-y">
              {sections.map((s, i) => (
                <section
                  key={s.id}
                  className="grid gap-4 py-10 md:grid-cols-[minmax(0,1fr)_minmax(0,760px)] md:gap-10"
                  aria-labelledby={`section-${s.id}`}
                >
                  <h2
                    id={`section-${s.id}`}
                    className="font-mono text-xs font-medium text-brand-text"
                  >
                    {pad2(i + 1)} — {tr(s.title, locale)}
                  </h2>
                  <Markdown>{tr(s.body, locale)}</Markdown>
                </section>
              ))}
            </div>
          ) : null}

          {project.gallery.length > 0 ? (
            <section aria-label={t('projects.gallery')} className="mt-12 grid gap-3 sm:grid-cols-2">
              {project.gallery.map((g) => (
                <figure key={g.key}>
                  <Image
                    src={mediaUrl(g.key)}
                    alt={tr(g.caption, locale)}
                    width={g.width}
                    height={g.height}
                    sizes="(min-width: 1200px) 580px, (min-width: 640px) 50vw, 100vw"
                    className="h-auto w-full rounded-lg border bg-surface"
                  />
                  {tr(g.caption, locale) ? (
                    <figcaption className="mt-2 text-xs text-muted-foreground">
                      {tr(g.caption, locale)}
                    </figcaption>
                  ) : null}
                </figure>
              ))}
            </section>
          ) : null}
        </article>

        {following ? (
          <Link href={`/projects/${following.slug}`} className="group mt-24 block border-t">
            <div className="mx-auto flex max-w-[1200px] items-end justify-between gap-6 px-6 py-16">
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">
                  {t('projects.nextProject')} · {pad2(followingIndex)}
                </p>
                <p className="mt-2 truncate text-[clamp(48px,8vw,96px)] leading-none font-semibold tracking-[-0.05em]">
                  {following.title}
                </p>
              </div>
              <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-colors group-hover:bg-primary-hover">
                <ArrowRight className="size-5" aria-hidden />
              </span>
            </div>
          </Link>
        ) : null}
      </main>
      <SiteFooter name={site.profile.name} />
    </>
  )
}
