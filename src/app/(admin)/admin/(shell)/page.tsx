import { ChevronRight, Pencil } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import {
  OverviewHeader,
  AvailabilityCard,
  RevertAllButton,
  Shortcuts,
} from '@/components/admin/pages/overview-widgets'
import { Tag, type TagVariant } from '@/components/portfolio/tag'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { relativeTime } from '@/lib/admin/time'
import { requireAdmin } from '@/lib/auth/session'
import { dashboardCounts, getSiteContent, lastUpdates } from '@/lib/db/repositories/content'
import { messagesRepo } from '@/lib/db/repositories/messages'
import { latestPublication, listChanges } from '@/lib/db/repositories/publication'
import { tr } from '@/lib/i18n/text'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Panoramica' }

const ENTITY: Record<string, { label: string; variant: TagVariant; href: (id: string) => string }> =
  {
    profile: { label: 'Profilo', variant: 'secondary', href: () => '/admin/profile' },
    contacts: { label: 'Contatti', variant: 'secondary', href: () => '/admin/contacts' },
    entry: {
      label: 'Curriculum',
      variant: 'success',
      href: (id) => (id ? `/admin/resume?id=${id}` : '/admin/resume'),
    },
    skills: { label: 'Competenze', variant: 'success', href: () => '/admin/resume?tab=skills' },
    project: {
      label: 'Progetto',
      variant: 'brand',
      href: (id) => (id ? `/admin/projects/${id}` : '/admin/projects'),
    },
    photo: { label: 'Foto', variant: 'warning', href: () => '/admin/photos' },
    category: { label: 'Foto', variant: 'warning', href: () => '/admin/photos' },
  }

const when = (d: Date | null) => (d ? relativeTime(d) : '—')

/** A1 Panoramica: counters, availability switch, unpublished changes, site sections, shortcuts. */
export default async function OverviewPage() {
  await requireAdmin()
  const [counts, { content }, changes, updates, live, messages] = await Promise.all([
    dashboardCounts(),
    getSiteContent(),
    listChanges(20),
    lastUpdates(),
    latestPublication(),
    messagesRepo.recent(5),
  ])
  const firstName = content.profile.name.split(' ')[0] ?? ''
  const cvLangs = [content.cv.en ? 'EN' : null, content.cv.it ? 'IT' : null]
    .filter(Boolean)
    .join(' · ')
  const liveSite = live?.snapshot.site

  const stats = [
    {
      label: 'Progetti',
      value: String(counts.projects),
      hint: `${counts.published} pubblicati · ${counts.projects - counts.published} bozze`,
      href: '/admin/projects',
    },
    {
      label: 'Foto',
      value: String(counts.photos),
      hint: `${counts.onHome} in evidenza in home`,
      href: '/admin/photos',
    },
    {
      label: 'Esperienze',
      value: String(counts.experiences),
      hint: `+ ${counts.educations} voci di formazione`,
      href: '/admin/resume',
    },
    {
      label: 'CV',
      value: 'PDF',
      hint: cvLangs ? `caricato · ${cvLangs}` : 'non ancora caricato',
      href: '/admin/profile',
    },
  ]

  const sections = [
    {
      name: 'Hero e profilo',
      what: 'nome, titolo, bio, ritratto',
      at: updates.site,
      visible: true,
      href: '/admin/profile',
    },
    {
      name: 'Numeri chiave',
      what: `${content.stats.length} card`,
      at: updates.site,
      visible: (liveSite?.stats.length ?? 0) > 0,
      href: '/admin/profile',
    },
    {
      name: 'Esperienze',
      what: `${counts.experiences} voci · ${counts.roles} ruoli`,
      at: updates.experience,
      visible: live?.snapshot.entries.some((e) => e.kind === 'EXPERIENCE' && e.visible) ?? false,
      href: '/admin/resume?tab=experience',
    },
    {
      name: 'Formazione',
      what: `${counts.educations} voci`,
      at: updates.education,
      visible: live?.snapshot.entries.some((e) => e.kind === 'EDUCATION' && e.visible) ?? false,
      href: '/admin/resume?tab=education',
    },
    {
      name: 'Competenze',
      what: `${counts.skillGroups} gruppi · ${counts.skills} skill`,
      at: updates.site,
      visible: (live?.snapshot.skillGroups.length ?? 0) > 0,
      href: '/admin/resume?tab=skills',
    },
    {
      name: 'Progetti',
      what: `${counts.published} pubblicati · ${counts.projects - counts.published} bozze`,
      at: updates.project,
      visible: live?.snapshot.projects.some((p) => p.status === 'PUBLISHED') ?? false,
      href: '/admin/projects',
    },
    {
      name: 'Fotografia',
      what: `${counts.photos} foto · ${counts.categories} categorie`,
      at: updates.photo,
      visible: (live?.snapshot.photos.length ?? 0) > 0,
      href: '/admin/photos',
    },
    {
      name: 'Contatti',
      what: 'email, LinkedIn, social',
      at: updates.site,
      visible: true,
      href: '/admin/contacts',
    },
  ]

  return (
    <>
      <OverviewHeader />
      <main className="mx-auto max-w-[1120px] space-y-5 p-4 sm:p-7">
        <div className="mb-6">
          <h1 className="text-[28px] leading-tight font-semibold tracking-[-0.025em]">
            Ciao, {firstName}
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Le modifiche restano in bozza finché non premi «Pubblica modifiche». I visitatori vedono
            la versione pubblicata.
          </p>
        </div>

        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((s) => (
            <li key={s.label}>
              <Link
                href={s.href}
                className="block rounded-xl border bg-card p-5 transition-colors hover:border-border-strong"
              >
                <span className="flex items-center justify-between text-sm text-muted-foreground">
                  {s.label}
                  <ChevronRight className="size-4" aria-hidden />
                </span>
                <span className="mt-2 block text-[30px] leading-tight font-semibold tracking-[-0.03em]">
                  {s.value}
                </span>
                <span className="mt-1 block text-xs text-muted-foreground">{s.hint}</span>
              </Link>
            </li>
          ))}
        </ul>

        <AvailabilityCard
          enabled={content.availability.enabled}
          message={tr(content.availability.message, 'it')}
        />

        <section className="rounded-xl border bg-card">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4">
            <h2 className="text-base font-semibold">
              Modifiche non pubblicate{changes.count > 0 ? ` (${changes.count})` : ''}
            </h2>
            {changes.count > 0 ? <RevertAllButton /> : null}
          </header>
          {changes.items.length === 0 ? (
            <p className="px-5 py-6 text-sm text-muted-foreground">
              Nessuna modifica in sospeso: il sito è aggiornato.
            </p>
          ) : (
            <ul className="divide-y">
              {changes.items.map((c) => {
                const meta = ENTITY[c.entity] ?? ENTITY.profile!
                return (
                  <li key={c.id} className="flex items-center gap-4 px-5 py-3 text-sm">
                    <Tag variant={meta.variant} className="w-24 justify-center uppercase">
                      {meta.label}
                    </Tag>
                    <span className="min-w-0 flex-1 truncate">{c.summary}</span>
                    <span className="hidden text-xs text-muted-foreground sm:block">
                      {when(c.createdAt)}
                    </span>
                    <Link
                      href={meta.href(c.entityId)}
                      className="text-sm font-medium text-brand-text hover:underline"
                    >
                      Apri
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <section className="overflow-hidden rounded-xl border bg-card">
          <h2 className="sr-only">Sezioni del sito</h2>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="px-5">Sezione del sito</TableHead>
                  <TableHead>Contenuti</TableHead>
                  <TableHead>Ultima modifica</TableHead>
                  <TableHead>Visibile</TableHead>
                  <TableHead className="px-5 text-right">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sections.map((s) => (
                  <TableRow key={s.name}>
                    <TableCell className="px-5 font-medium">{s.name}</TableCell>
                    <TableCell className="text-muted-foreground">{s.what}</TableCell>
                    <TableCell className="text-muted-foreground">{when(s.at)}</TableCell>
                    <TableCell>
                      {s.visible ? (
                        <Tag variant="success">Visibile</Tag>
                      ) : (
                        <Tag variant="warning">Nascosta</Tag>
                      )}
                    </TableCell>
                    <TableCell className="px-5 text-right">
                      <Button asChild variant="outline" className="h-9 px-3">
                        <Link href={s.href}>
                          <Pencil aria-hidden />
                          Modifica
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </section>

        {messages.length > 0 ? (
          <section className="rounded-xl border bg-card">
            <h2 className="border-b px-5 py-4 text-base font-semibold">
              Messaggi recenti dal sito
            </h2>
            <ul className="divide-y">
              {messages.map((m) => (
                <li key={m.id} className="px-5 py-3 text-sm">
                  <p className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-medium">
                      {m.name}{' '}
                      <a
                        href={`mailto:${m.email}`}
                        className="font-normal text-brand-text hover:underline"
                      >
                        {m.email}
                      </a>
                    </span>
                    <span className="text-xs text-muted-foreground">{when(m.createdAt)}</span>
                  </p>
                  <p className="mt-1 line-clamp-2 text-muted-foreground">{m.body}</p>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <Shortcuts />
      </main>
    </>
  )
}
