import { z } from 'zod'
import { isSafeKey } from '@/lib/storage/keys'

/**
 * Content contracts (spec §6). `SiteContent` is the singleton profile block; `Snapshot` is the whole
 * working copy frozen by "Publish" and the ONLY thing the public site reads.
 */

const text = (max: number) => z.string().max(max)
export const lText = (max = 2000) => z.object({ en: text(max), it: text(max).optional() })
export const lList = z.object({
  en: z.array(text(500)).max(30),
  it: z.array(text(500)).max(30).optional(),
})

export const storageKey = z.string().refine(isSafeKey, 'Invalid storage key')
/** Empty, or an absolute http(s) / mailto URL. */
export const urlOrEmpty = z
  .string()
  .trim()
  .max(500)
  .refine(
    (v) => v === '' || /^(https?:\/\/|mailto:)[^\s]+$/i.test(v),
    'Enter a full URL (https://…)',
  )
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD')

// ------------------------------------------------------------------ site content

export const SOCIAL_PLATFORMS = [
  'linkedin',
  'github',
  'instagram',
  'email',
  'x',
  'website',
] as const
export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number]

const contactField = z.object({ value: text(200), visible: z.boolean() })
const cvFile = z.object({
  key: storageKey,
  name: text(200),
  size: z.number().int().nonnegative(),
  uploadedAt: z.string(),
})

export const statSchema = z.object({
  id: text(40),
  label: lText(60),
  value: text(40),
  hint: lText(120),
})

export const socialSchema = z.object({
  id: text(40),
  platform: z.enum(SOCIAL_PLATFORMS),
  url: urlOrEmpty,
  inHero: z.boolean(),
})

export const BIO_MAX = 280

export const siteContentSchema = z.object({
  profile: z.object({
    name: text(80).min(1, 'Required'),
    location: text(80),
    headline: lText(120),
    bio: lText(BIO_MAX),
    portraitKey: storageKey.nullable(),
  }),
  availability: z.object({ enabled: z.boolean(), message: lText(120) }),
  stats: z.array(statSchema).max(8),
  interests: z.array(text(60)).max(30),
  cv: z.object({ en: cvFile.nullable(), it: cvFile.nullable() }),
  contacts: z.object({ email: contactField, phone: contactField, city: contactField }),
  socials: z.array(socialSchema).max(12),
  contactSection: z.object({ title: lText(80), subtitle: lText(80), formEnabled: z.boolean() }),
  photography: z.object({ intro: lText(400), homeIntro: lText(300) }),
  seo: z.object({ title: lText(80), description: lText(200), ogImageKey: storageKey.nullable() }),
})
export type SiteContent = z.infer<typeof siteContentSchema>
export type Stat = z.infer<typeof statSchema>
export type Social = z.infer<typeof socialSchema>
export type CvFile = z.infer<typeof cvFile>

// ------------------------------------------------------------------ entries (experience + education)

export const ENTRY_KINDS = ['EXPERIENCE', 'EDUCATION'] as const
export type EntryKind = (typeof ENTRY_KINDS)[number]

export const roleSchema = z.object({
  id: z.string(),
  title: lText(120),
  period: text(60),
  points: lList,
  position: z.number().int(),
})

export const entrySchema = z.object({
  id: z.string(),
  kind: z.enum(ENTRY_KINDS),
  slug: z.string(),
  org: text(120),
  about: lText(200),
  place: text(120),
  logoKey: storageKey.nullable(),
  initials: text(6).nullable(),
  startDate: isoDate.nullable(),
  endDate: isoDate.nullable(),
  periodLabel: text(40).nullable(),
  note: lText(200).nullable(),
  skills: z.array(text(60)).max(30),
  projectId: z.string().nullable(),
  visible: z.boolean(),
  position: z.number().int(),
  roles: z.array(roleSchema),
})
export type Entry = z.infer<typeof entrySchema>
export type Role = z.infer<typeof roleSchema>

export const skillGroupSchema = z.object({
  id: z.string(),
  label: lText(60),
  items: z.array(text(60)).max(40),
  position: z.number().int(),
})
export type SkillGroup = z.infer<typeof skillGroupSchema>

// ------------------------------------------------------------------ projects

export const PREVIEW_MODES = ['AUTO', 'UPLOAD', 'NONE'] as const
export const STATUSES = ['DRAFT', 'PUBLISHED'] as const
export type PreviewMode = (typeof PREVIEW_MODES)[number]
export type Status = (typeof STATUSES)[number]

export const projectLinkSchema = z.object({ label: text(40), url: urlOrEmpty })
export const projectSectionSchema = z.object({
  id: text(40),
  title: lText(80),
  body: lText(10000),
})
export const galleryImageSchema = z.object({
  key: storageKey,
  caption: lText(160),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
})

export const projectSchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: text(120),
  summary: lText(400),
  category: text(40),
  year: z.number().int(),
  tags: z.array(text(40)).max(12),
  role: lText(120),
  client: text(120).nullable(),
  stack: z.array(text(40)).max(20),
  links: z.array(projectLinkSchema).max(8),
  previewMode: z.enum(PREVIEW_MODES),
  liveUrl: z.string().nullable(),
  previewKey: storageKey.nullable(),
  sections: z.array(projectSectionSchema).max(20),
  gallery: z.array(galleryImageSchema).max(40),
  featured: z.boolean(),
  position: z.number().int(),
  status: z.enum(STATUSES),
  updatedAt: z.string(),
})
export type Project = z.infer<typeof projectSchema>
export type ProjectLink = z.infer<typeof projectLinkSchema>
export type ProjectSection = z.infer<typeof projectSectionSchema>
export type GalleryImage = z.infer<typeof galleryImageSchema>

// ------------------------------------------------------------------ photos

export const photoVariantSchema = z.object({
  width: z.number().int(),
  height: z.number().int(),
  format: z.enum(['avif', 'webp']),
  key: storageKey,
})
export const photoCategorySchema = z.object({
  id: z.string(),
  name: lText(40),
  position: z.number().int(),
})
export const photoSchema = z.object({
  id: z.string(),
  key: storageKey,
  contentHash: z.string(),
  variants: z.array(photoVariantSchema),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  blurDataUrl: z.string().nullable(),
  title: text(120),
  alt: lText(300),
  categoryId: z.string().nullable(),
  camera: text(80).nullable(),
  lens: text(80).nullable(),
  settings: text(80).nullable(),
  showExif: z.boolean(),
  showOnHome: z.boolean(),
  position: z.number().int(),
  status: z.enum(STATUSES),
})
export type Photo = z.infer<typeof photoSchema>
export type PhotoVariant = z.infer<typeof photoVariantSchema>
export type PhotoCategory = z.infer<typeof photoCategorySchema>

// ------------------------------------------------------------------ snapshot

export const snapshotSchema = z.object({
  version: z.literal(1),
  site: siteContentSchema,
  entries: z.array(entrySchema),
  skillGroups: z.array(skillGroupSchema),
  projects: z.array(projectSchema),
  photoCategories: z.array(photoCategorySchema),
  photos: z.array(photoSchema),
})
export type Snapshot = z.infer<typeof snapshotSchema>

/** Hard limits enforced both in the admin UI and on the server (spec §6). */
export const LIMITS = { featuredProjects: 4, homePhotos: 5 } as const
