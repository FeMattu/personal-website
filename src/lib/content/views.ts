import { tr, trList } from '@/lib/i18n/text'
import { entryPeriod, entryYears, isOngoing, monogram } from './format'
import type { Entry, Project } from './schema'

/** Everything the home rows and the detail Sheet need, already localised (serialisable for the client). */
export interface EntryView {
  slug: string
  kind: Entry['kind']
  org: string
  about: string
  place: string
  logoKey: string | null
  monogram: string
  title: string
  subtitle: string
  chips: string[]
  period: string
  periodLong: string
  note: string
  roles: { title: string; period: string; points: string[]; current: boolean }[]
  skills: string[]
  related: { title: string; slug: string; previewKey: string | null } | null
}

export function toEntryView(
  entry: Entry,
  locale: string,
  nowLabel: string,
  projects: Project[],
  now = new Date(),
): EntryView {
  const ongoing = isOngoing(entry, now)
  const roles = entry.roles.map((r, i) => ({
    title: tr(r.title, locale),
    period: r.period,
    points: trList(r.points, locale).filter((p) => p.trim() !== ''),
    current: i === 0 && ongoing,
  }))
  const first = roles[0]
  const project = entry.projectId ? projects.find((p) => p.id === entry.projectId) : undefined
  const isExperience = entry.kind === 'EXPERIENCE'
  return {
    slug: entry.slug,
    kind: entry.kind,
    org: entry.org,
    about: tr(entry.about, locale),
    place: entry.place,
    logoKey: entry.logoKey,
    monogram: monogram(entry.org, entry.initials),
    title: first?.title || entry.org,
    subtitle: isExperience ? [entry.org, entry.place].filter(Boolean).join(' · ') : entry.org,
    chips: isExperience ? entry.skills.slice(0, 3) : [],
    period: isExperience ? entryPeriod(entry, locale, nowLabel, now) : entryYears(entry),
    periodLong: entryPeriod(entry, locale, nowLabel, now),
    note: entry.note ? tr(entry.note, locale) : '',
    roles,
    skills: entry.skills,
    related: project
      ? { title: project.title, slug: project.slug, previewKey: project.previewKey }
      : null,
  }
}

/** The education entry in progress, shown as the hero's "Currently" badge. */
export function currentEducation(
  educations: EntryView[],
  entries: Entry[],
  now = new Date(),
): EntryView | null {
  const ongoing = entries.find((e) => e.kind === 'EDUCATION' && isOngoing(e, now))
  return ongoing ? (educations.find((v) => v.slug === ongoing.slug) ?? null) : null
}
