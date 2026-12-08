import './helpers'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { truncateContent } from './helpers'

// Server-action context stubs: a fake admin session and no-op cache invalidation.
const session = vi.hoisted(() => ({ current: null as null | { user: { isAdmin: boolean } } }))
vi.mock('@/auth', () => ({ auth: async () => session.current }))
vi.mock('next/cache', () => ({
  revalidatePath: () => {},
  updateTag: () => {},
  revalidateTag: () => {},
  unstable_cache: <T>(fn: T) => fn,
}))
vi.mock('next/navigation', () => ({
  redirect: () => {
    throw new Error('redirect')
  },
}))

const { prisma } = await import('@/lib/db/prisma')
const repo = await import('@/lib/db/repositories/content')
const pub = await import('@/lib/db/repositories/publication')
const { saveSite } = await import('@/actions/admin/site')
const { publishChanges, revertChanges } = await import('@/actions/admin/publish')
const { createProject, setProjectFeatured } = await import('@/actions/admin/projects')
const { site } = await import('../../prisma/seed-data')

const asAdmin = () => (session.current = { user: { isAdmin: true } })

beforeEach(async () => {
  session.current = null
  await truncateContent()
  await prisma.siteSettings.create({ data: { id: 1, content: site as unknown as object } })
})

describe('draft / publish model', () => {
  it('rejects every write without an admin session', async () => {
    const result = await saveSite({ interests: ['x'] }, 'profile')
    expect(result.ok).toBe(false)
    expect((await publishChanges()).ok).toBe(false)
    expect(await prisma.changeLog.count()).toBe(0)
  })

  it('keeps drafts out of the publication until "Publish", then clears the change log', async () => {
    asAdmin()
    expect((await publishChanges()).ok).toBe(true)
    const before = await pub.latestPublication()
    expect(before?.snapshot.site.interests).toEqual(site.interests)

    const saved = await saveSite({ interests: ['Draft only'] }, 'profile')
    expect(saved.ok).toBe(true)
    expect(await pub.countChanges()).toBe(1)
    expect((await pub.latestPublication())?.snapshot.site.interests).toEqual(site.interests)

    expect((await publishChanges()).ok).toBe(true)
    expect((await pub.latestPublication())?.snapshot.site.interests).toEqual(['Draft only'])
    expect(await pub.countChanges()).toBe(0)
  })

  it('"Annulla tutte" restores the working copy from the live publication', async () => {
    asAdmin()
    await publishChanges()
    await saveSite({ interests: ['Discard me'] }, 'profile')
    const created = await createProject()
    expect(created.ok).toBe(true)
    expect(await prisma.project.count()).toBe(1)

    expect((await revertChanges()).ok).toBe(true)
    const { content } = await repo.getSiteContent()
    expect(content.interests).toEqual(site.interests)
    expect(await prisma.project.count()).toBe(0)
    expect(await pub.countChanges()).toBe(0)
  })

  it('collapses repeated saves of the same thing into one change', async () => {
    asAdmin()
    await saveSite({ interests: ['a'] }, 'profile')
    await saveSite({ interests: ['b'] }, 'profile')
    expect(await pub.countChanges()).toBe(1)
  })
})

describe('server-side limits', () => {
  it('allows at most 4 featured projects', async () => {
    asAdmin()
    const ids: string[] = []
    for (let i = 0; i < 5; i++) ids.push(await repo.createProject())
    for (const id of ids.slice(0, 4)) expect((await setProjectFeatured(id, true)).ok).toBe(true)
    const fifth = await setProjectFeatured(ids[4] as string, true)
    expect(fifth.ok).toBe(false)
    expect(await prisma.project.count({ where: { featured: true } })).toBe(4)
  })

  it('allows at most 5 photos on the home page', async () => {
    const ids: string[] = []
    for (let i = 0; i < 6; i++) {
      const { id } = await repo.createPhoto({
        key: `originals/aa/${String(i).repeat(64).slice(0, 64)}.png`,
        contentHash: `hash-${i}`,
        variants: [],
        width: 10,
        height: 10,
        blurDataUrl: null,
        title: `p${i}`,
        categoryId: null,
        camera: null,
        lens: null,
        settings: null,
      })
      ids.push(id)
    }
    for (const id of ids.slice(0, 5)) await repo.setPhotoOnHome(id, true)
    await expect(repo.setPhotoOnHome(ids[5] as string, true)).rejects.toBeInstanceOf(
      repo.ContentError,
    )
  })

  it('deduplicates photo uploads by content hash', async () => {
    const photo = {
      key: `originals/bb/${'b'.repeat(64)}.png`,
      contentHash: 'same',
      variants: [],
      width: 10,
      height: 10,
      blurDataUrl: null,
      title: 't',
      categoryId: null,
      camera: null,
      lens: null,
      settings: null,
    }
    const first = await repo.createPhoto(photo)
    const second = await repo.createPhoto(photo)
    expect(second).toEqual({ id: first.id, duplicate: true })
  })
})
