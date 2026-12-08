import type {
  Entry as EntryRow,
  Photo as PhotoRow,
  PhotoCategory as PhotoCategoryRow,
  Prisma,
  Project as ProjectRow,
  Role as RoleRow,
  SkillGroup as SkillGroupRow,
} from '@prisma/client'
import { z } from 'zod'
import { emptySiteContent } from '@/lib/content/defaults'
import {
  galleryImageSchema,
  lList,
  lText,
  photoVariantSchema,
  projectLinkSchema,
  projectSectionSchema,
  siteContentSchema,
  type Entry,
  type Photo,
  type PhotoCategory,
  type Project,
  type SiteContent,
  type SkillGroup,
} from '@/lib/content/schema'
import type { LList, LText } from '@/lib/i18n/text'

/** Parses DB JSON defensively: a malformed value never crashes a page, it falls back. */
function parseOr<T>(schema: z.ZodType<T>, value: unknown, fallback: T): T {
  const parsed = schema.safeParse(value)
  return parsed.success ? parsed.data : fallback
}

export const asJson = (value: unknown): Prisma.InputJsonValue => value as Prisma.InputJsonValue

const toLText = (value: unknown): LText => parseOr(lText(), value, { en: '' })
const toLList = (value: unknown): LList => parseOr(lList, value, { en: [] })
const isoDay = (date: Date | null): string | null => (date ? date.toISOString().slice(0, 10) : null)
export const fromIsoDay = (iso: string | null | undefined): Date | null =>
  iso ? new Date(`${iso}T00:00:00Z`) : null

/** Missing keys (older rows) are filled from the defaults so the shape always validates. */
export function toSiteContent(value: unknown): SiteContent {
  const base = emptySiteContent()
  const merged =
    typeof value === 'object' && value !== null
      ? { ...base, ...(value as Record<string, unknown>) }
      : base
  return parseOr(siteContentSchema, merged, base)
}

export function toEntry(row: EntryRow & { roles: RoleRow[] }): Entry {
  return {
    id: row.id,
    kind: row.kind,
    slug: row.slug,
    org: row.org,
    about: toLText(row.about),
    place: row.place,
    logoKey: row.logoKey,
    initials: row.initials,
    startDate: isoDay(row.startDate),
    endDate: isoDay(row.endDate),
    periodLabel: row.periodLabel,
    note: row.note === null ? null : toLText(row.note),
    skills: row.skills,
    projectId: row.projectId,
    visible: row.visible,
    position: row.position,
    roles: [...row.roles]
      .sort((a, b) => a.position - b.position)
      .map((r) => ({
        id: r.id,
        title: toLText(r.title),
        period: r.period,
        points: toLList(r.points),
        position: r.position,
      })),
  }
}

export const toSkillGroup = (row: SkillGroupRow): SkillGroup => ({
  id: row.id,
  label: toLText(row.label),
  items: row.items,
  position: row.position,
})

export const toProject = (row: ProjectRow): Project => ({
  id: row.id,
  slug: row.slug,
  title: row.title,
  summary: toLText(row.summary),
  category: row.category,
  year: row.year,
  tags: row.tags,
  role: toLText(row.role),
  client: row.client,
  stack: row.stack,
  links: parseOr(z.array(projectLinkSchema), row.links, []),
  previewMode: row.previewMode,
  liveUrl: row.liveUrl,
  previewKey: row.previewKey,
  sections: parseOr(z.array(projectSectionSchema), row.sections, []),
  gallery: parseOr(z.array(galleryImageSchema), row.gallery, []),
  featured: row.featured,
  position: row.position,
  status: row.status,
  updatedAt: row.updatedAt.toISOString(),
})

export const toPhotoCategory = (row: PhotoCategoryRow): PhotoCategory => ({
  id: row.id,
  name: toLText(row.name),
  position: row.position,
})

export const toPhoto = (row: PhotoRow): Photo => ({
  id: row.id,
  key: row.key,
  contentHash: row.contentHash,
  variants: parseOr(z.array(photoVariantSchema), row.variants, []),
  width: row.width,
  height: row.height,
  blurDataUrl: row.blurDataUrl,
  title: row.title,
  alt: toLText(row.alt),
  categoryId: row.categoryId,
  camera: row.camera,
  lens: row.lens,
  settings: row.settings,
  showExif: row.showExif,
  showOnHome: row.showOnHome,
  position: row.position,
  status: row.status,
})
