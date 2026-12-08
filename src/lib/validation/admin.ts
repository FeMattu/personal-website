import { z } from 'zod'
import {
  BIO_MAX,
  ENTRY_KINDS,
  PREVIEW_MODES,
  STATUSES,
  galleryImageSchema,
  lList,
  lText,
  projectLinkSchema,
  projectSectionSchema,
  siteContentSchema,
  storageKey,
  urlOrEmpty,
} from '@/lib/content/schema'
import { SLUG_PATTERN } from '@/lib/slug'

/**
 * Inputs of the admin write actions. Error messages are Italian: the admin UI is Italian only (spec §5).
 * Server actions parse with these schemas after `assertAdmin()`; the forms reuse them for inline hints.
 */

const it = {
  required: 'Campo obbligatorio',
  date: 'Data non valida (AAAA-MM-GG)',
  slug: 'Solo lettere minuscole, numeri e trattini',
}

const isoDateOrNull = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, it.date)
  .nullable()

/** Partial update of the singleton site content (each admin page saves its own sections). */
export const sitePatchSchema = siteContentSchema.partial()
export type SitePatch = z.infer<typeof sitePatchSchema>

export const roleInputSchema = z.object({
  id: z.string().optional(),
  title: lText(120),
  period: z.string().max(60),
  points: lList,
})

export const entryInputSchema = z.object({
  org: z.string().trim().min(1, it.required).max(120),
  about: lText(200),
  place: z.string().max(120),
  logoKey: storageKey.nullable(),
  initials: z.string().max(6).nullable(),
  startDate: isoDateOrNull,
  endDate: isoDateOrNull,
  periodLabel: z.string().max(40).nullable(),
  note: lText(200).nullable(),
  skills: z.array(z.string().trim().min(1).max(60)).max(30),
  projectId: z.string().nullable(),
  visible: z.boolean(),
  roles: z.array(roleInputSchema).max(12),
})
export type EntryInput = z.infer<typeof entryInputSchema>
export const entryKindSchema = z.enum(ENTRY_KINDS)

export const skillGroupsInputSchema = z
  .array(
    z.object({
      id: z.string().optional(),
      label: lText(60),
      items: z.array(z.string().trim().min(1).max(60)).max(40),
    }),
  )
  .max(20)
export type SkillGroupsInput = z.infer<typeof skillGroupsInputSchema>

export const projectInputSchema = z.object({
  title: z.string().trim().min(1, it.required).max(120),
  slug: z.string().trim().min(1, it.required).max(80).regex(SLUG_PATTERN, it.slug),
  summary: lText(400),
  category: z.string().trim().min(1, it.required).max(40),
  year: z.number().int().min(1990).max(2100),
  tags: z.array(z.string().trim().min(1).max(40)).max(12),
  role: lText(120),
  client: z.string().max(120).nullable(),
  stack: z.array(z.string().trim().min(1).max(40)).max(20),
  links: z.array(projectLinkSchema).max(8),
  previewMode: z.enum(PREVIEW_MODES),
  liveUrl: urlOrEmpty.nullable(),
  previewKey: storageKey.nullable(),
  sections: z.array(projectSectionSchema).max(20),
  gallery: z.array(galleryImageSchema).max(40),
  featured: z.boolean(),
  status: z.enum(STATUSES),
})
export type ProjectInput = z.infer<typeof projectInputSchema>

export const photoUpdateSchema = z.object({
  title: z.string().max(120),
  alt: lText(300),
  categoryId: z.string().nullable(),
  camera: z.string().max(80).nullable(),
  lens: z.string().max(80).nullable(),
  settings: z.string().max(80).nullable(),
  showExif: z.boolean(),
})
export type PhotoUpdate = z.infer<typeof photoUpdateSchema>

export const categoriesInputSchema = z
  .array(z.object({ id: z.string().optional(), name: lText(40) }))
  .max(20)
export type CategoriesInput = z.infer<typeof categoriesInputSchema>

export const idSchema = z.string().min(1).max(64)
export const idsSchema = z.array(idSchema).max(500)

export { BIO_MAX }
