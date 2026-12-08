import { entryPeriod, entryYears } from '@/lib/content/format'
import type { Entry, EntryKind, Role, SkillGroup } from '@/lib/content/schema'
import type { LList } from '@/lib/i18n/text'
import type { EntryInput, SkillGroupsInput } from '@/lib/validation/admin'

/** View model of the /admin/resume board: tabs, conversions to action inputs and list labels. */

export const RESUME_TABS = ['experience', 'education', 'skills'] as const
export type ResumeTab = (typeof RESUME_TABS)[number]
export type EntryTab = Exclude<ResumeTab, 'skills'>

export const TAB_KIND: Record<EntryTab, EntryKind> = {
  experience: 'EXPERIENCE',
  education: 'EDUCATION',
}

export const parseTab = (value: string | undefined): ResumeTab =>
  RESUME_TABS.find((t) => t === value) ?? 'experience'

export interface ProjectOption {
  id: string
  title: string
}

export const MAX_ROLES = 12
export const MAX_SKILL_GROUPS = 20

/** Roles created in the browser carry this prefix until the server assigns a real id. */
const LOCAL_PREFIX = 'local-'

const randomId = () =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`

export function newRole(position: number): Role {
  return {
    id: `${LOCAL_PREFIX}${randomId()}`,
    title: { en: '' },
    period: '',
    points: { en: [] },
    position,
  }
}

/** Skill groups are saved with a client-generated id (the repository upserts by id), so no reconciliation is needed. */
export function newSkillGroup(position: number): SkillGroup {
  return { id: randomId(), label: { en: '' }, items: [], position }
}

/** Mirrors `repo.createEntry`, so the new entry can be selected before the server data arrives. */
export function newEntry(id: string, kind: EntryKind, position: number): Entry {
  return {
    id,
    kind,
    slug: '',
    org: kind === 'EXPERIENCE' ? 'Nuova esperienza' : 'Nuova formazione',
    about: { en: '' },
    place: '',
    logoKey: null,
    initials: null,
    startDate: null,
    endDate: null,
    periodLabel: null,
    note: null,
    skills: [],
    projectId: null,
    visible: false,
    position,
    roles: [newRole(0)],
  }
}

const cleanLines = (lines: string[]) => lines.map((l) => l.trim()).filter((l) => l !== '')

/** Textareas keep empty lines while typing; they are dropped from what is saved. */
function cleanList(list: LList): LList {
  return list.it === undefined
    ? { en: cleanLines(list.en) }
    : { en: cleanLines(list.en), it: cleanLines(list.it) }
}

export function toEntryInput(entry: Entry): EntryInput {
  const note = entry.note && (entry.note.en.trim() || entry.note.it?.trim()) ? entry.note : null
  return {
    org: entry.org,
    about: entry.about,
    place: entry.place,
    logoKey: entry.logoKey,
    initials: entry.initials,
    startDate: entry.startDate,
    endDate: entry.endDate,
    periodLabel: entry.periodLabel,
    note,
    skills: entry.skills,
    projectId: entry.projectId,
    visible: entry.visible,
    roles: entry.roles.map((role) => ({
      ...(role.id.startsWith(LOCAL_PREFIX) ? {} : { id: role.id }),
      title: role.title,
      period: role.period,
      points: cleanList(role.points),
    })),
  }
}

export const toSkillsInput = (groups: SkillGroup[]): SkillGroupsInput =>
  groups.map((g) => ({ id: g.id, label: g.label, items: g.items }))

/** List title: the first role (EN), else the organisation. */
export const entryTitle = (entry: Entry) =>
  entry.roles[0]?.title.en.trim() || entry.org.trim() || 'Senza titolo'

/** Period as the public site shows it (months for experience, years for education). */
export const entryPeriodText = (entry: Entry) =>
  entry.kind === 'EDUCATION' ? entryYears(entry) : entryPeriod(entry, 'en', 'Now')

export const entrySubtitle = (entry: Entry) =>
  [entry.org, entryPeriodText(entry)].filter(Boolean).join(' · ')

export function matchesQuery(entry: Entry, query: string): boolean {
  const q = query.trim().toLowerCase()
  if (!q) return true
  const haystack = [
    entry.org,
    entry.place,
    ...entry.roles.flatMap((r) => [r.title.en, r.title.it ?? '']),
  ]
  return haystack.some((s) => s.toLowerCase().includes(q))
}

/**
 * New server data (after any admin write the page is re-rendered) replaces the local list, except the
 * entry being edited: its unsaved local state wins.
 */
export function mergeEntries(server: Entry[], local: Entry[], editingId: string | null): Entry[] {
  const editing = editingId ? local.find((e) => e.id === editingId) : undefined
  if (!editing) return server
  if (!server.some((e) => e.id === editing.id)) return [...server, editing]
  return server.map((e) => (e.id === editing.id ? editing : e))
}

/** <input type="month"> value of an ISO day ("2025-04-01" -> "2025-04"). */
export const monthOf = (iso: string | null) => (iso ? iso.slice(0, 7) : '')
export const fromMonth = (value: string) => (/^\d{4}-\d{2}$/.test(value) ? `${value}-01` : null)
export const currentMonthIso = () => `${new Date().toISOString().slice(0, 7)}-01`

/** First field error at `path` or below it (zod paths such as "roles.0.points.en.2"). */
export function errorAt(errors: Record<string, string>, path: string): string | undefined {
  if (errors[path]) return errors[path]
  const key = Object.keys(errors).find((k) => k.startsWith(`${path}.`))
  return key ? errors[key] : undefined
}
