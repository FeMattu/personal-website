import 'server-only'
import { emptySiteContent } from '@/lib/content/defaults'
import { snapshotSchema, type Snapshot } from '@/lib/content/schema'
import { prisma } from '@/lib/db/prisma'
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

const byPosition = { position: 'asc' } as const

/** Reads the whole working copy (what the admin is editing) as a `Snapshot`. */
export async function loadWorkingSnapshot(): Promise<Snapshot> {
  const [settings, entries, skillGroups, projects, photoCategories, photos] = await Promise.all([
    prisma.siteSettings.findUnique({ where: { id: 1 } }),
    prisma.entry.findMany({ orderBy: byPosition, include: { roles: true } }),
    prisma.skillGroup.findMany({ orderBy: byPosition }),
    prisma.project.findMany({ orderBy: byPosition }),
    prisma.photoCategory.findMany({ orderBy: byPosition }),
    prisma.photo.findMany({ orderBy: [{ position: 'asc' }, { createdAt: 'asc' }] }),
  ])
  return {
    version: 1,
    site: settings ? toSiteContent(settings.content) : emptySiteContent(),
    entries: entries.map(toEntry),
    skillGroups: skillGroups.map(toSkillGroup),
    projects: projects.map(toProject),
    photoCategories: photoCategories.map(toPhotoCategory),
    photos: photos.map(toPhoto),
  }
}

/** The live publication, or null before the first publish. Invalid rows are skipped (never served). */
export async function latestPublication(): Promise<{ snapshot: Snapshot; createdAt: Date } | null> {
  const rows = await prisma.publication.findMany({ orderBy: { createdAt: 'desc' }, take: 3 })
  for (const row of rows) {
    const parsed = snapshotSchema.safeParse(row.content)
    if (parsed.success) return { snapshot: parsed.data, createdAt: row.createdAt }
    console.error('[publication] invalid snapshot skipped', row.id)
  }
  return null
}

const KEEP_PUBLICATIONS = 20

/**
 * Freezes the working copy into a new publication and clears the change log.
 * Returns the storage keys the previous publication used and the new one no longer needs.
 */
export async function publishWorkingCopy(): Promise<{ snapshot: Snapshot; orphanKeys: string[] }> {
  const previous = await latestPublication()
  const snapshot = snapshotSchema.parse(await loadWorkingSnapshot())
  await prisma.$transaction(async (tx) => {
    await tx.publication.create({ data: { content: asJson(snapshot) } })
    await tx.changeLog.deleteMany({})
    const stale = await tx.publication.findMany({
      orderBy: { createdAt: 'desc' },
      skip: KEEP_PUBLICATIONS,
      select: { id: true },
    })
    if (stale.length > 0) {
      await tx.publication.deleteMany({ where: { id: { in: stale.map((s) => s.id) } } })
    }
  })
  const keep = new Set(snapshotKeys(snapshot))
  const orphanKeys = previous ? snapshotKeys(previous.snapshot).filter((k) => !keep.has(k)) : []
  return { snapshot, orphanKeys }
}

/**
 * "Annulla tutte": rewrites the working copy from the live publication (same ids) and clears the log.
 * Returns the storage keys that only existed in the discarded drafts, so the caller can delete the files.
 */
export async function revertToPublication(): Promise<{ orphanKeys: string[] } | null> {
  const live = await latestPublication()
  if (!live) return null
  const before = await loadWorkingSnapshot()
  const s = live.snapshot

  await prisma.$transaction(async (tx) => {
    await tx.role.deleteMany({})
    await tx.entry.deleteMany({})
    await tx.skillGroup.deleteMany({})
    await tx.photo.deleteMany({})
    await tx.photoCategory.deleteMany({})
    await tx.project.deleteMany({})

    await tx.siteSettings.upsert({
      where: { id: 1 },
      create: { id: 1, content: asJson(s.site) },
      update: { content: asJson(s.site) },
    })
    if (s.projects.length > 0) {
      await tx.project.createMany({
        data: s.projects.map(({ updatedAt: _updatedAt, ...p }) => ({
          ...p,
          summary: asJson(p.summary),
          role: asJson(p.role),
          links: asJson(p.links),
          sections: asJson(p.sections),
          gallery: asJson(p.gallery),
        })),
      })
    }
    for (const { roles, ...e } of s.entries) {
      await tx.entry.create({
        data: {
          ...e,
          about: asJson(e.about),
          note: e.note === null ? undefined : asJson(e.note),
          startDate: fromIsoDay(e.startDate),
          endDate: fromIsoDay(e.endDate),
          roles: {
            create: roles.map((r) => ({
              id: r.id,
              title: asJson(r.title),
              period: r.period,
              points: asJson(r.points),
              position: r.position,
            })),
          },
        },
      })
    }
    if (s.skillGroups.length > 0) {
      await tx.skillGroup.createMany({
        data: s.skillGroups.map((g) => ({ ...g, label: asJson(g.label) })),
      })
    }
    if (s.photoCategories.length > 0) {
      await tx.photoCategory.createMany({
        data: s.photoCategories.map((c) => ({ ...c, name: asJson(c.name) })),
      })
    }
    if (s.photos.length > 0) {
      await tx.photo.createMany({
        data: s.photos.map((p) => ({ ...p, alt: asJson(p.alt), variants: asJson(p.variants) })),
      })
    }
    await tx.changeLog.deleteMany({})
  })

  const keep = new Set(snapshotKeys(s))
  return { orphanKeys: snapshotKeys(before).filter((k) => !keep.has(k)) }
}

/** Every storage key referenced by a snapshot (files the publication still needs). */
export function snapshotKeys(s: Snapshot): string[] {
  const keys: (string | null)[] = [
    s.site.profile.portraitKey,
    s.site.seo.ogImageKey,
    s.site.cv.en?.key ?? null,
    s.site.cv.it?.key ?? null,
    ...s.entries.map((e) => e.logoKey),
    ...s.projects.flatMap((p) => [p.previewKey, ...p.gallery.map((g) => g.key)]),
    ...s.photos.flatMap((p) => [p.key, ...p.variants.map((v) => v.key)]),
  ]
  return [...new Set(keys.filter((k): k is string => !!k))]
}

// ------------------------------------------------------------------ change log

export type ChangeEntity =
  'profile' | 'contacts' | 'entry' | 'skills' | 'project' | 'photo' | 'category'

/** Records an unpublished change; the same (entity, id, summary) only bumps its timestamp. */
export async function logChange(
  entity: ChangeEntity,
  entityId: string,
  summary: string,
): Promise<void> {
  await prisma.changeLog.upsert({
    where: { entity_entityId_summary: { entity, entityId, summary } },
    create: { entity, entityId, summary },
    update: { createdAt: new Date() },
  })
}

export async function listChanges(take = 20) {
  const [items, count] = await Promise.all([
    prisma.changeLog.findMany({ orderBy: { createdAt: 'desc' }, take }),
    prisma.changeLog.count(),
  ])
  return { items, count }
}

export const countChanges = () => prisma.changeLog.count()

export async function lastChangeAt(): Promise<Date | null> {
  const row = await prisma.changeLog.findFirst({ orderBy: { createdAt: 'desc' } })
  return row?.createdAt ?? null
}
