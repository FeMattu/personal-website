import { ArrowRight } from 'lucide-react'
import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { AvailabilityBar } from '@/components/portfolio/availability-bar'
import { ProjectCard } from '@/components/portfolio/project-card'
import { SectionHeading } from '@/components/portfolio/section-heading'
import { StatCard } from '@/components/portfolio/stat-card'
import { ContactSection } from '@/components/site/contact-section'
import { EntrySections } from '@/components/site/entry-sections'
import { Hero } from '@/components/site/hero'
import { PhotoStrip } from '@/components/site/photo-strip'
import { PreviewBanner } from '@/components/site/preview-banner'
import { SiteFooter } from '@/components/site/site-footer'
import { SiteHeader } from '@/components/site/site-header'
import { SkillsCard } from '@/components/site/skills-card'
import { Link } from '@/i18n/navigation'
import { getPublicContent } from '@/lib/content/public'
import { currentEducation, toEntryView } from '@/lib/content/views'
import { tr } from '@/lib/i18n/text'
import { cvLink } from '@/lib/media'
import { localePath, pageMetadata, siteUrl } from '@/lib/seo'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ entry?: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const { site } = await getPublicContent()
  return pageMetadata({ site, locale, path: '/' })
}

export default async function HomePage({ params, searchParams }: Props) {
  const { locale } = await params
  const { entry } = await searchParams
  setRequestLocale(locale)
  const t = await getTranslations()
  const c = await getPublicContent()
  const { site } = c
  const nowLabel = t('entry.now')
  const views = (list: typeof c.experiences) =>
    list.map((e) => toEntryView(e, locale, nowLabel, c.projects))
  const experiences = views(c.experiences)
  const educations = views(c.educations)
  const socials = site.socials.filter((s) => s.inHero && s.url)
  const linkedin = site.socials.find((s) => s.platform === 'linkedin' && s.url)?.url ?? null
  const strip = c.homePhotos.length > 0 ? c.homePhotos : c.photos.slice(0, 5)
  const sameAs = site.socials.filter((s) => s.url.startsWith('http')).map((s) => s.url)

  const person = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: site.profile.name,
    url: `${siteUrl()}${localePath(locale)}`,
    jobTitle: tr(site.profile.headline, locale) || undefined,
    description: tr(site.profile.bio, locale) || undefined,
    ...(site.contacts.email.visible && site.contacts.email.value
      ? { email: `mailto:${site.contacts.email.value}` }
      : {}),
    address: site.profile.location
      ? { '@type': 'PostalAddress', addressLocality: site.profile.location }
      : undefined,
    sameAs,
  }

  let section = 3
  const workIndex = ++section
  const lensIndex = strip.length > 0 ? ++section : 0
  const contactIndex = ++section

  return (
    <>
      {c.preview ? <PreviewBanner path={localePath(locale)} /> : null}
      {site.availability.enabled && tr(site.availability.message, locale) ? (
        <AvailabilityBar
          message={tr(site.availability.message, locale)}
          location={site.profile.location}
        />
      ) : null}
      <SiteHeader name={site.profile.name} cv={cvLink(site.cv, locale)} />

      <main id="main">
        <Hero
          name={site.profile.name}
          headline={tr(site.profile.headline, locale)}
          bio={tr(site.profile.bio, locale)}
          portraitKey={site.profile.portraitKey}
          socials={socials}
          current={currentEducation(educations, c.educations)}
        />

        {site.stats.length > 0 ? (
          <section
            aria-label={t('sections.experience')}
            className="mx-auto max-w-[1200px] px-6 pb-24"
          >
            <ul className="grid [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))] gap-3">
              {site.stats.map((s) => (
                <li key={s.id}>
                  <StatCard label={tr(s.label, locale)} value={s.value} hint={tr(s.hint, locale)} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <EntrySections
          experiences={experiences}
          educations={educations}
          initialSlug={entry ?? null}
          labels={{
            experience: t('sections.experience'),
            education: t('sections.education'),
            skills: t('sections.skills'),
            selectRole: t('sections.selectRole'),
            period: t('entry.period'),
            location: t('entry.location'),
            roles: t('entry.roles'),
            skillsTitle: t('entry.skills'),
            relatedProject: t('entry.relatedProject'),
            open: t.raw('entry.open') as string,
          }}
          skills={
            <SkillsCard
              title={t('sections.skills')}
              interestsLabel={t('sections.interests')}
              groups={c.skillGroups.map((g) => ({ label: tr(g.label, locale), items: g.items }))}
              interests={site.interests}
            />
          }
        />

        {c.featuredProjects.length > 0 ? (
          <section
            aria-labelledby="work"
            className="mx-auto max-w-[1200px] scroll-mt-20 px-6 pb-24"
          >
            <SectionHeading
              index={workIndex}
              id="work"
              title={t('sections.selectedWork')}
              action={
                <Link
                  href="/projects"
                  className="inline-flex h-10 items-center gap-1.5 font-medium hover:text-brand-text"
                >
                  {t('nav.allProjects')}
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
              }
            />
            <ul className="grid gap-4 md:grid-cols-2">
              {c.featuredProjects.map((p) => (
                <li key={p.id} className="flex">
                  <ProjectCard
                    project={p}
                    locale={locale}
                    placeholder={t('projects.previewOf', { title: p.title })}
                  />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {strip.length > 0 ? (
          <PhotoStrip
            index={lensIndex}
            title={t('sections.lens')}
            intro={tr(site.photography.homeIntro, locale)}
            cta={t('sections.openGallery')}
            photos={strip}
            locale={locale}
          />
        ) : null}

        <ContactSection
          index={contactIndex}
          title={tr(site.contactSection.title, locale)}
          subtitle={tr(site.contactSection.subtitle, locale)}
          email={
            site.contacts.email.visible && site.contacts.email.value
              ? site.contacts.email.value
              : null
          }
          linkedin={linkedin}
          city={
            site.contacts.city.visible && site.contacts.city.value ? site.contacts.city.value : null
          }
          formEnabled={site.contactSection.formEnabled}
          locale={locale}
        />
      </main>
      <SiteFooter name={site.profile.name} />
      <script
        type="application/ld+json"
        // JSON-LD: serialised with `<` escaped so content can never close the script tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(person).replace(/</g, '\\u003c') }}
      />
    </>
  )
}
