import 'server-only'
import { Prisma } from '@prisma/client'
import { emptySiteContent } from '@/lib/content/defaults'
import { LIMITS, siteContentSchema, type EntryKind, type SiteContent } from '@/lib/content/schema'
import { prisma } from '@/lib/db/prisma'
import { lt } from '@/lib/i18n/text'
import { slugify } from '@/lib/slug'
import type {
  CategoriesInput,
  EntryInput,
  PhotoUpdate,
  ProjectInput,
  SitePatch,
  SkillGroupsInput,
} from '@/lib/validation/admin'
import {
  asJson,
  fromIsoDay,
  toEntry,
  toPhoto,
  toPhotoCategory,
  toProject,
  toSiteContent,
  toSkillGroup,
} from './mappers'

/** Write-side repositories for the admin. The ONLY module (with publication.ts) that touches Prisma for content. */

/** Error with a message safe to show in the (Italian) admin UI. */
export class ContentError extends Error {
  constructor(
    message: string,
    readonly fieldErrors?: Record<string, string>,
  ) {
    super(message)
    this.name = 'ContentError'
  }
}

const byPosition = { position: 'asc' } as const

async function reorder(
  table: 'entry' | 'project' | 'photo' | 'photoCategory' | 'skillGroup',
  ids: string[],
): Promise<void> {
  await prisma.$transaction(
    ids.map((id, position) =>
      // The five delegates share the same `update({ where: { id }, data: { position } })` shape.
      (
        prisma[table] as unknown as {
          update: (args: {
            where: { id: string }
            data: { position: number }
          }) => Prisma.PrismaPromise<unknown>
        }
      ).update({ where: { id }, data: { position } }),
    ),
  )
}

async function uniqueSlug(
  base: string,
  taken: (slug: string) => Promise<boolean>,
): Promise<string> {
  const root = slugify(base) || 'item'
  let candidate = root
  for (let i = 2; await taken(candidate); i++) candidate = `${root}-${i}`
  return candidate
}

// ------------------------------------------------------------------ site settings

export async function getSiteContent(): Promise<{ content: SiteContent; updatedAt: Date | null }> {
  const row = await prisma.siteSettings.findUnique({ where: { id: 1 } })
  return row
    ? { content: toSiteContent(row.content), updatedAt: row.updatedAt }
    : { content: emptySiteContent(), updatedAt: null }
}

/** Merges `patch` into the working site content, validates the whole document and saves it. */
export async function saveSitePatch(patch: SitePatch): Promise<SiteContent> {
  const { content } = await getSiteContent()
  const next = siteContentSchema.parse({ ...content, ...patch })
  await prisma.siteSettings.upsert({
    where: { id: 1 },
    create: { id: 1, content: asJson(next) },
    update: { content: asJson(next) },
  })
  return next
}

// ------------------------------------------------------------------ entries (experience + education)

export async function listEntries() {
  const rows = await prisma.entry.findMany({ orderBy: byPosition, include: { roles: true } })
  return rows.map(toEntry)
}

export async function createEntry(kind: EntryKind): Promise<string> {
  const org = kind === 'EXPERIENCE' ? 'Nuova esperienza' : 'Nuova formazione'
  const slug = await uniqueSlug(
    org,
    async (s) => !!(await prisma.entry.findUnique({ where: { slug: s } })),
  )
  const last = await prisma.entry.aggregate({ where: { kind }, _max: { position: true } })
  const row = await prisma.entry.create({
    data: {
      kind,
      slug,
      org,
      about: asJson(lt('')),
      skills: [],
      visible: false,
      position: (last._max.position ?? -1) + 1,
      roles: { create: [{ title: asJson(lt('')), points: asJson({ en: [] }), position: 0 }] },
    },
  })
  return row.id
}

export async function updateEntry(id: string, input: EntryInput): Promise<void> {
  const current = await prisma.entry.findUnique({ where: { id }, include: { roles: true } })
  if (!current) throw new ContentError('Voce non trovata')
  if (input.projectId && !(await prisma.project.findUnique({ where: { id: input.projectId } }))) {
    throw new ContentError('Progetto collegato non trovato', { projectId: 'Progetto non trovato' })
  }
  const slug =
    current.org === input.org
      ? current.slug
      : await uniqueSlug(input.org, async (s) => {
          const hit = await prisma.entry.findUnique({ where: { slug: s } })
          return !!hit && hit.id !== id
        })

  const keepIds = new Set(input.roles.map((r) => r.id).filter((r): r is string => !!r))
  await prisma.$transaction(async (tx) => {
    await tx.entry.update({
      where: { id },
      data: {
        slug,
        org: input.org,
        about: asJson(input.about),
        place: input.place,
        logoKey: input.logoKey,
        initials: input.initials?.trim() || null,
        startDate: fromIsoDay(input.startDate),
        endDate: fromIsoDay(input.endDate),
        periodLabel: input.periodLabel?.trim() || null,
        note: input.note ? asJson(input.note) : Prisma.DbNull,
        skills: input.skills,
        projectId: input.projectId,
        visible: input.visible,
      },
    })
    await tx.role.deleteMany({ where: { entryId: id, id: { notIn: [...keepIds] } } })
    for (const [position, role] of input.roles.entries()) {
      const data = {
        title: asJson(role.title),
        period: role.period,
        points: asJson(role.points),
        position,
      }
      if (role.id && current.roles.some((r) => r.id === role.id)) {
        await tx.role.update({ where: { id: role.id }, data })
      } else {
        await tx.role.create({ data: { ...data, entryId: id } })
      }
    }
  })
}

export async function deleteEntry(id: string): Promise<void> {
  await prisma.entry.delete({ where: { id } })
}

export const reorderEntries = (ids: string[]) => reorder('entry', ids)

// ------------------------------------------------------------------ skill groups

export async function listSkillGroups() {
  return (await prisma.skillGroup.findMany({ orderBy: byPosition })).map(toSkillGroup)
}

/** Replaces the whole list (the admin edits groups as one board). */
export async function saveSkillGroups(groups: SkillGroupsInput): Promise<void> {
  const keep = groups.map((g) => g.id).filter((g): g is string => !!g)
  await prisma.$transaction(async (tx) => {
    await tx.skillGroup.deleteMany({ where: { id: { notIn: keep } } })
    for (const [position, g] of groups.entries()) {
      const data = { label: asJson(g.label), items: g.items, position }
      if (g.id)
        await tx.skillGroup.upsert({
          where: { id: g.id },
          create: { id: g.id, ...data },
          update: data,
        })
      else await tx.skillGroup.create({ data })
    }
  })
}

// ------------------------------------------------------------------ projects

export async function listProjects() {
  return (await prisma.project.findMany({ orderBy: byPosition })).map(toProject)
}

export async function getProject(id: string) {
  const row = await prisma.project.findUnique({ where: { id } })
  return row ? toProject(row) : null
}

export async function createProject(): Promise<string> {
  const slug = await uniqueSlug(
    'untitled-project',
    async (s) => !!(await prisma.project.findUnique({ where: { slug: s } })),
  )
  const last = await prisma.project.aggregate({ _max: { position: true } })
  const row = await prisma.project.create({
    data: {
      slug,
      title: 'Untitled project',
      summary: asJson(lt('')),
      category: 'Web',
      year: new Date().getFullYear(),
      tags: [],
      role: asJson(lt('')),
      stack: [],
      links: asJson([]),
      sections: asJson([]),
      gallery: asJson([]),
      position: (last._max.position ?? -1) + 1,
      status: 'DRAFT',
    },
  })
  return row.id
}

async function assertFeaturedSlot(id: string): Promise<void> {
  const count = await prisma.project.count({ where: { featured: true, id: { not: id } } })
  if (count >= LIMITS.featuredProjects) {
    throw new ContentError(
      `Puoi mettere in evidenza al massimo ${LIMITS.featuredProjects} progetti`,
      {
        featured: 'Posti esauriti',
      },
    )
  }
}

export async function updateProject(id: string, input: ProjectInput): Promise<void> {
  const current = await prisma.project.findUnique({ where: { id } })
  if (!current) throw new ContentError('Progetto non trovato')
  if (input.featured && !current.featured) await assertFeaturedSlot(id)
  const clash = await prisma.project.findUnique({ where: { slug: input.slug } })
  if (clash && clash.id !== id)
    throw new ContentError('Indirizzo già in uso', { slug: 'Già in uso' })
  await prisma.project.update({
    where: { id },
    data: {
      ...input,
      liveUrl: input.liveUrl || null,
      client: input.client?.trim() || null,
      summary: asJson(input.summary),
      role: asJson(input.role),
      links: asJson(input.links),
      sections: asJson(input.sections),
      gallery: asJson(input.gallery),
    },
  })
}

export async function setProjectFeatured(id: string, featured: boolean): Promise<void> {
  if (featured) await assertFeaturedSlot(id)
  await prisma.project.update({ where: { id }, data: { featured } })
}

export async function setProjectPreview(id: string, previewKey: string | null): Promise<void> {
  await prisma.project.update({ where: { id }, data: { previewKey } })
}

export async function deleteProject(id: string): Promise<void> {
  await prisma.project.delete({ where: { id } })
}

export const reorderProjects = (ids: string[]) => reorder('project', ids)

// ------------------------------------------------------------------ photos + categories

export async function listPhotos() {
  const [photos, categories] = await Promise.all([
    prisma.photo.findMany({ orderBy: [{ position: 'asc' }, { createdAt: 'asc' }] }),
    prisma.photoCategory.findMany({ orderBy: byPosition }),
  ])
  return { photos: photos.map(toPhoto), categories: categories.map(toPhotoCategory) }
}

export interface NewPhoto {
  key: string
  contentHash: string
  variants: { width: number; height: number; format: 'avif' | 'webp'; key: string }[]
  width: number
  height: number
  blurDataUrl: string | null
  title: string
  categoryId: string | null
  camera: string | null
  lens: string | null
  settings: string | null
}

/** Inserts an uploaded photo at the end; a re-upload of the same bytes returns the existing row. */
export async function createPhoto(photo: NewPhoto): Promise<{ id: string; duplicate: boolean }> {
  const existing = await prisma.photo.findUnique({ where: { contentHash: photo.contentHash } })
  if (existing) return { id: existing.id, duplicate: true }
  const last = await prisma.photo.aggregate({ _max: { position: true } })
  const row = await prisma.photo.create({
    data: {
      ...photo,
      variants: asJson(photo.variants),
      alt: asJson(lt('')),
      position: (last._max.position ?? -1) + 1,
      status: 'PUBLISHED',
    },
  })
  return { id: row.id, duplicate: false }
}

export async function updatePhoto(id: string, input: PhotoUpdate): Promise<void> {
  if (
    input.categoryId &&
    !(await prisma.photoCategory.findUnique({ where: { id: input.categoryId } }))
  ) {
    throw new ContentError('Categoria non trovata', { categoryId: 'Categoria non trovata' })
  }
  await prisma.photo.update({
    where: { id },
    data: {
      ...input,
      alt: asJson(input.alt),
      camera: input.camera?.trim() || null,
      lens: input.lens?.trim() || null,
      settings: input.settings?.trim() || null,
    },
  })
}

export async function setPhotoOnHome(id: string, showOnHome: boolean): Promise<void> {
  if (showOnHome) {
    const count = await prisma.photo.count({ where: { showOnHome: true, id: { not: id } } })
    if (count >= LIMITS.homePhotos) {
      throw new ContentError(`In home ci stanno al massimo ${LIMITS.homePhotos} foto`)
    }
  }
  await prisma.photo.update({ where: { id }, data: { showOnHome } })
}

export async function movePhotos(ids: string[], categoryId: string | null): Promise<void> {
  await prisma.photo.updateMany({ where: { id: { in: ids } }, data: { categoryId } })
}

/** Deletes rows and returns their storage keys (original + variants) for the caller to clean up. */
export async function deletePhotos(ids: string[]): Promise<string[]> {
  const rows = await prisma.photo.findMany({ where: { id: { in: ids } } })
  await prisma.photo.deleteMany({ where: { id: { in: ids } } })
  return rows.flatMap((r) => {
    const p = toPhoto(r)
    return [p.key, ...p.variants.map((v) => v.key)]
  })
}

export const reorderPhotos = (ids: string[]) => reorder('photo', ids)

export async function saveCategories(categories: CategoriesInput): Promise<void> {
  const keep = categories.map((c) => c.id).filter((c): c is string => !!c)
  await prisma.$transaction(async (tx) => {
    await tx.photoCategory.deleteMany({ where: { id: { notIn: keep } } })
    for (const [position, c] of categories.entries()) {
      const data = { name: asJson(c.name), position }
      if (c.id)
        await tx.photoCategory.upsert({
          where: { id: c.id },
          create: { id: c.id, ...data },
          update: data,
        })
      else await tx.photoCategory.create({ data })
    }
  })
}

// ------------------------------------------------------------------ dashboard

export async function dashboardCounts() {
  const [
    projects,
    published,
    featured,
    photos,
    onHome,
    categories,
    experiences,
    educations,
    roles,
    groups,
  ] = await Promise.all([
    prisma.project.count(),
    prisma.project.count({ where: { status: 'PUBLISHED' } }),
    prisma.project.count({ where: { featured: true } }),
    prisma.photo.count(),
    prisma.photo.count({ where: { showOnHome: true } }),
    prisma.photoCategory.count(),
    prisma.entry.count({ where: { kind: 'EXPERIENCE' } }),
    prisma.entry.count({ where: { kind: 'EDUCATION' } }),
    prisma.role.count({ where: { entry: { kind: 'EXPERIENCE' } } }),
    prisma.skillGroup.findMany({ select: { items: true } }),
  ])
  return {
    projects,
    published,
    featured,
    photos,
    onHome,
    categories,
    experiences,
    educations,
    roles,
    skillGroups: groups.length,
    skills: groups.reduce((n, g) => n + g.items.length, 0),
  }
}

/** Last write time per section (for the overview table). */
export async function lastUpdates() {
  const pick = async (p: Promise<{ updatedAt: Date } | null>) => (await p)?.updatedAt ?? null
  const latest = { orderBy: { updatedAt: 'desc' as const }, select: { updatedAt: true } }
  const [site, experience, education, project, photo] = await Promise.all([
    pick(prisma.siteSettings.findUnique({ where: { id: 1 }, select: { updatedAt: true } })),
    pick(prisma.entry.findFirst({ where: { kind: 'EXPERIENCE' }, ...latest })),
    pick(prisma.entry.findFirst({ where: { kind: 'EDUCATION' }, ...latest })),
    pick(prisma.project.findFirst(latest)),
    pick(prisma.photo.findFirst(latest)),
  ])
  return { site, experience, education, project, photo }
}
