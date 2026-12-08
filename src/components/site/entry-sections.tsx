'use client'

import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronRight } from 'lucide-react'
import Image from 'next/image'
import { useCallback, useRef, useState, type ReactNode } from 'react'
import { LogoTile } from '@/components/portfolio/logo-tile'
import { SectionHeading } from '@/components/portfolio/section-heading'
import { Tag } from '@/components/portfolio/tag'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { Link } from '@/i18n/navigation'
import type { EntryView } from '@/lib/content/views'
import { mediaUrl } from '@/lib/media'
import { cn } from '@/lib/utils'

export interface EntryLabels {
  experience: string
  education: string
  skills: string
  selectRole: string
  period: string
  location: string
  roles: string
  skillsTitle: string
  relatedProject: string
  open: string
}

/**
 * 01 Experience + 02 Education (+ the 03 Skills card passed in) with the shared detail Sheet (§4.1).
 * The open entry is mirrored in `?entry=<slug>` (shareable); Esc / close returns focus to its row.
 */
export function EntrySections({
  experiences,
  educations,
  skills,
  labels,
  initialSlug,
}: {
  experiences: EntryView[]
  educations: EntryView[]
  skills: ReactNode
  labels: EntryLabels
  initialSlug: string | null
}) {
  const all = [...experiences, ...educations]
  const [slug, setSlug] = useState<string | null>(
    initialSlug && all.some((e) => e.slug === initialSlug) ? initialSlug : null,
  )
  const focusSlug = useRef<string | null>(null)

  const select = useCallback((next: string | null) => {
    setSlug(next)
    if (next) focusSlug.current = next
    const url = new URL(window.location.href)
    if (next) url.searchParams.set('entry', next)
    else url.searchParams.delete('entry')
    window.history.replaceState(window.history.state, '', url)
  }, [])

  const index = all.findIndex((e) => e.slug === slug)
  const current = index >= 0 ? all[index] : undefined
  const prev = all.length > 1 && index >= 0 ? all[(index - 1 + all.length) % all.length] : undefined
  const next = all.length > 1 && index >= 0 ? all[(index + 1) % all.length] : undefined

  return (
    <>
      {experiences.length > 0 ? (
        <section
          aria-labelledby="experience"
          className="mx-auto max-w-[1200px] scroll-mt-20 px-6 pb-24"
        >
          <SectionHeading
            index={1}
            id="experience"
            title={labels.experience}
            action={<span className="text-xs text-muted-foreground">{labels.selectRole}</span>}
          />
          <ul className="divide-y overflow-hidden rounded-xl border bg-card">
            {experiences.map((e) => (
              <li key={e.slug}>
                <ExperienceRow entry={e} onOpen={select} openLabel={labels.open} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="mx-auto grid max-w-[1200px] gap-x-8 gap-y-24 px-6 pb-24 lg:grid-cols-2">
        {educations.length > 0 ? (
          <section aria-labelledby="education" className="min-w-0 scroll-mt-20">
            <SectionHeading index={2} id="education" title={labels.education} />
            <ul className="divide-y overflow-hidden rounded-xl border bg-card">
              {educations.map((e) => (
                <li key={e.slug}>
                  <EducationRow entry={e} onOpen={select} openLabel={labels.open} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        {skills}
      </div>

      <Sheet open={!!current} onOpenChange={(open) => !open && select(null)}>
        <SheetContent
          side="right"
          className="w-full gap-0 p-0 data-[side=right]:sm:max-w-[560px]"
          onCloseAutoFocus={(event) => {
            const target = focusSlug.current
            if (!target) return
            event.preventDefault()
            document.querySelector<HTMLElement>(`[data-entry-row="${CSS.escape(target)}"]`)?.focus()
          }}
        >
          {current ? (
            <EntryDetail
              entry={current}
              labels={labels}
              prev={prev}
              next={next}
              onNavigate={(s) => select(s)}
            />
          ) : null}
        </SheetContent>
      </Sheet>
    </>
  )
}

function ExperienceRow({
  entry,
  onOpen,
  openLabel,
}: {
  entry: EntryView
  onOpen: (slug: string) => void
  openLabel: string
}) {
  return (
    <button
      type="button"
      data-entry-row={entry.slug}
      onClick={() => onOpen(entry.slug)}
      aria-label={openLabel.replace('{title}', `${entry.title}, ${entry.org}`)}
      className="flex w-full items-center gap-4 px-4 py-4 text-left transition-colors duration-150 hover:bg-surface focus-visible:bg-surface sm:px-5"
    >
      <LogoTile logoKey={entry.logoKey} monogram={entry.monogram} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-medium">{entry.title}</span>
        <span className="block truncate text-xs text-muted-foreground">{entry.subtitle}</span>
        <span className="mt-1 block font-mono text-xs text-muted-foreground md:hidden">
          {entry.period}
        </span>
      </span>
      {entry.chips.length > 0 ? (
        <span className="hidden max-w-[260px] flex-wrap justify-end gap-1.5 lg:flex">
          {entry.chips.map((c) => (
            <Tag key={c}>{c}</Tag>
          ))}
        </span>
      ) : null}
      <span className="hidden w-[140px] text-right font-mono text-xs text-muted-foreground md:block">
        {entry.period}
      </span>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
    </button>
  )
}

function EducationRow({
  entry,
  onOpen,
  openLabel,
}: {
  entry: EntryView
  onOpen: (slug: string) => void
  openLabel: string
}) {
  return (
    <button
      type="button"
      data-entry-row={entry.slug}
      onClick={() => onOpen(entry.slug)}
      aria-label={openLabel.replace('{title}', `${entry.title}, ${entry.org}`)}
      className="flex w-full items-start gap-4 px-4 py-4 text-left transition-colors duration-150 hover:bg-surface focus-visible:bg-surface sm:px-5"
    >
      <LogoTile logoKey={entry.logoKey} monogram={entry.monogram} />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-3">
          <span className="text-[15px] font-medium">{entry.title}</span>
          <span className="shrink-0 font-mono text-xs text-muted-foreground">{entry.period}</span>
        </span>
        <span className="block text-xs text-muted-foreground">{entry.subtitle}</span>
        {entry.note ? <span className="mt-1.5 block text-xs text-subtle">{entry.note}</span> : null}
      </span>
    </button>
  )
}

function EntryDetail({
  entry,
  labels,
  prev,
  next,
  onNavigate,
}: {
  entry: EntryView
  labels: EntryLabels
  prev: EntryView | undefined
  next: EntryView | undefined
  onNavigate: (slug: string) => void
}) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-start gap-4 p-6 pr-14">
        <LogoTile logoKey={entry.logoKey} monogram={entry.monogram} size="lg" />
        <div className="min-w-0">
          <SheetTitle className="text-xl font-semibold tracking-[-0.02em]">{entry.org}</SheetTitle>
          <SheetDescription className="mt-1 text-sm text-muted-foreground">
            {entry.about}
          </SheetDescription>
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-8 overflow-y-auto px-6 pb-8">
        <div className="grid grid-cols-2 gap-3">
          <MiniCard label={labels.period} value={entry.periodLong} />
          <MiniCard label={labels.location} value={entry.place} />
        </div>

        {entry.roles.length > 0 ? (
          <div>
            <h3 className="mb-4 text-sm text-muted-foreground">{labels.roles}</h3>
            <ol>
              {entry.roles.map((role, i) => {
                const last = i === entry.roles.length - 1
                return (
                  <li key={`${role.title}-${i}`} className="relative pb-6 pl-8 last:pb-0">
                    <span
                      aria-hidden
                      className={cn(
                        'absolute top-1 left-0 size-3.5 rounded-full border-2 border-brand-text',
                        role.current ? 'bg-brand-text' : 'bg-background',
                      )}
                    />
                    {!last ? (
                      <span
                        aria-hidden
                        className="absolute top-5 bottom-0 left-[6px] w-px bg-border-strong"
                      />
                    ) : null}
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <p className="font-semibold">{role.title}</p>
                      {role.period ? (
                        <p className="font-mono text-xs text-muted-foreground">{role.period}</p>
                      ) : null}
                    </div>
                    {role.points.length > 0 ? (
                      <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-subtle">
                        {role.points.map((p) => (
                          <li key={p}>{p}</li>
                        ))}
                      </ul>
                    ) : null}
                  </li>
                )
              })}
            </ol>
          </div>
        ) : null}

        {entry.skills.length > 0 ? (
          <div>
            <h3 className="mb-3 text-sm text-muted-foreground">{labels.skillsTitle}</h3>
            <div className="flex flex-wrap gap-2">
              {entry.skills.map((s) => (
                <Tag key={s} variant="secondary">
                  {s}
                </Tag>
              ))}
            </div>
          </div>
        ) : null}

        {entry.related ? (
          <Link
            href={`/projects/${entry.related.slug}`}
            className="flex items-center gap-4 rounded-xl border p-3 transition-colors hover:border-border-strong"
          >
            <span className="relative h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-surface">
              {entry.related.previewKey ? (
                <Image
                  src={mediaUrl(entry.related.previewKey)}
                  alt=""
                  fill
                  sizes="96px"
                  className="object-cover object-top"
                />
              ) : null}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs text-muted-foreground">{labels.relatedProject}</span>
              <span className="block truncate font-medium">{entry.related.title}</span>
            </span>
            <ArrowUpRight className="size-4 text-brand-text" aria-hidden />
          </Link>
        ) : null}
      </div>

      {prev && next ? (
        <div className="flex items-center justify-between gap-3 border-t p-4">
          <Button
            variant="outline"
            className="h-10 max-w-[48%] px-3"
            onClick={() => onNavigate(prev.slug)}
          >
            <ArrowLeft aria-hidden />
            <span className="truncate">{prev.org}</span>
          </Button>
          <Button
            variant="outline"
            className="h-10 max-w-[48%] px-3"
            onClick={() => onNavigate(next.slug)}
          >
            <span className="truncate">{next.org}</span>
            <ArrowRight aria-hidden />
          </Button>
        </div>
      ) : null}
    </div>
  )
}

function MiniCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-sm font-medium">{value || '—'}</p>
    </div>
  )
}
