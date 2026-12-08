import { describe, expect, it } from 'vitest'
import { emptySiteContent } from '@/lib/content/defaults'
import {
  displayUrl,
  entryPeriod,
  entryYears,
  isOngoing,
  monogram,
  pad2,
} from '@/lib/content/format'
import {
  siteContentSchema,
  snapshotSchema,
  type Entry,
  type Photo,
  type Project,
  type Snapshot,
} from '@/lib/content/schema'
import { nextProject, projectCategories, publicView } from '@/lib/content/select'
import { toEntryView } from '@/lib/content/views'
import { lt, tr, trList } from '@/lib/i18n/text'
import { site as seedSite } from '../../../prisma/seed-data'

const NOW = new Date('2026-12-08T12:00:00Z')

const entry = (over: Partial<Entry> = {}): Entry => ({
  id: 'e1',
  kind: 'EXPERIENCE',
  slug: 'jevis',
  org: 'JEVIS Junior Enterprise',
  about: lt('About'),
  place: 'Pisa, Italy',
  logoKey: null,
  initials: 'JEVIS',
  startDate: '2025-04-01',
  endDate: null,
  periodLabel: null,
  note: null,
  skills: ['Mentoring', 'Agile', 'Client management', 'WordPress'],
  projectId: null,
  visible: true,
  position: 0,
  roles: [
    {
      id: 'r1',
      title: lt('IT Senior Associate', 'Senior'),
      period: 'Feb 2026 — Now',
      points: { en: ['a', 'b'] },
      position: 0,
    },
  ],
  ...over,
})

const project = (over: Partial<Project> = {}): Project => ({
  id: 'p1',
  slug: 'poesia',
  title: 'POESIA',
  summary: lt('Summary'),
  category: 'Blockchain',
  year: 2026,
  tags: ['BSc thesis', 'Blockchain'],
  role: lt(''),
  client: null,
  stack: [],
  links: [],
  previewMode: 'NONE',
  liveUrl: null,
  previewKey: null,
  sections: [],
  gallery: [],
  featured: false,
  position: 0,
  status: 'PUBLISHED',
  updatedAt: NOW.toISOString(),
  ...over,
})

const photo = (over: Partial<Photo> = {}): Photo => ({
  id: 'ph',
  key: `originals/ab/${'a'.repeat(64)}.png`,
  contentHash: 'h',
  variants: [],
  width: 100,
  height: 100,
  blurDataUrl: null,
  title: 'Dial',
  alt: lt('A watch dial'),
  categoryId: null,
  camera: null,
  lens: null,
  settings: null,
  showExif: true,
  showOnHome: false,
  position: 0,
  status: 'PUBLISHED',
  ...over,
})

const snapshot = (over: Partial<Snapshot> = {}): Snapshot => ({
  version: 1,
  site: emptySiteContent(),
  entries: [],
  skillGroups: [],
  projects: [],
  photoCategories: [],
  photos: [],
  ...over,
})

describe('localized text', () => {
  it('falls back to EN when the locale is missing or blank', () => {
    expect(tr(lt('Hello', 'Ciao'), 'it')).toBe('Ciao')
    expect(tr(lt('Hello', '  '), 'it')).toBe('Hello')
    expect(tr({ en: 'Hello' }, 'it')).toBe('Hello')
    expect(tr(null, 'en')).toBe('')
    expect(trList({ en: ['a'], it: [''] }, 'it')).toEqual(['a'])
    expect(trList({ en: ['a'], it: ['b'] }, 'it')).toEqual(['b'])
  })
})

describe('format', () => {
  it('formats experience periods with month precision', () => {
    expect(entryPeriod(entry(), 'en', 'Now', NOW)).toBe('Apr 2025 — Now')
    expect(
      entryPeriod(entry({ startDate: '2024-06-01', endDate: '2024-11-30' }), 'en', 'Now', NOW),
    ).toBe('Jun — Nov 2024')
    expect(
      entryPeriod(entry({ startDate: '2023-09-01', endDate: '2026-06-30' }), 'en', 'Now', NOW),
    ).toBe('Sep 2023 — Jun 2026')
    expect(entryPeriod(entry({ startDate: null, periodLabel: '5 months' }), 'en', 'Now', NOW)).toBe(
      '5 months',
    )
  })

  it('formats education years and knows what is ongoing', () => {
    expect(entryYears(entry({ startDate: '2026-09-01', endDate: '2028-09-30' }))).toBe(
      '2026 — 2028',
    )
    expect(entryYears(entry({ periodLabel: '5 months' }))).toBe('5 months')
    expect(isOngoing(entry({ startDate: '2026-09-01', endDate: '2028-09-30' }), NOW)).toBe(true)
    expect(isOngoing(entry({ startDate: '2023-09-01', endDate: '2026-06-30' }), NOW)).toBe(false)
    expect(isOngoing(entry({ startDate: '2027-01-01', endDate: null }), NOW)).toBe(false)
  })

  it('builds monograms, display URLs and padded numbers', () => {
    expect(monogram('Freelance', 'fl')).toBe('FL')
    expect(monogram('Universitat de Barcelona')).toBe('UDB')
    expect(displayUrl('https://www.ethibit.it/about')).toBe('ethibit.it')
    expect(displayUrl('https://github.com/FeMattu/poesia')).toBe('github.com/…/poesia')
    expect(displayUrl(null)).toBe('')
    expect(pad2(4)).toBe('04')
  })
})

describe('publicView', () => {
  it('drops hidden entries, draft projects and photos without alt text', () => {
    const view = publicView(
      snapshot({
        entries: [entry({ id: 'a', slug: 'a' }), entry({ id: 'b', slug: 'b', visible: false })],
        projects: [project({ id: 'p1' }), project({ id: 'p2', slug: 'draft', status: 'DRAFT' })],
        photos: [photo({ id: 'x' }), photo({ id: 'y', alt: lt('') })],
      }),
    )
    expect(view.experiences.map((e) => e.slug)).toEqual(['a'])
    expect(view.projects.map((p) => p.slug)).toEqual(['poesia'])
    expect(view.photos.map((p) => p.id)).toEqual(['x'])
  })

  it('caps featured projects at 4 and home photos at 5, in display order', () => {
    const projects = Array.from({ length: 6 }, (_, i) =>
      project({ id: `p${i}`, slug: `p${i}`, featured: true, position: 5 - i }),
    )
    const photos = Array.from({ length: 7 }, (_, i) =>
      photo({ id: `f${i}`, showOnHome: true, position: i }),
    )
    const view = publicView(snapshot({ projects, photos }))
    expect(view.featuredProjects.map((p) => p.slug)).toEqual(['p5', 'p4', 'p3', 'p2'])
    expect(view.homePhotos).toHaveLength(5)
  })

  it('removes links to unpublished projects and keeps drafts only in preview', () => {
    const s = snapshot({
      entries: [entry({ projectId: 'p2' })],
      projects: [project({ id: 'p2', slug: 'draft', status: 'DRAFT' })],
    })
    expect(publicView(s).entries[0]?.projectId).toBeNull()
    expect(publicView(s, { includeDrafts: true }).projects).toHaveLength(1)
  })

  it('lists categories and walks projects circularly', () => {
    const list = [
      project({ slug: 'a', category: 'Web' }),
      project({ slug: 'b', category: 'Work' }),
      project({ slug: 'c', category: 'Web' }),
    ]
    expect(projectCategories(list)).toEqual(['Web', 'Work'])
    expect(nextProject(list, 'c')?.slug).toBe('a')
    expect(nextProject([project()], 'poesia')).toBeNull()
  })
})

describe('entry view', () => {
  it('localises roles, marks the current one and resolves the related project', () => {
    const view = toEntryView(entry({ projectId: 'p1' }), 'it', 'Oggi', [project()], NOW)
    expect(view.title).toBe('Senior')
    expect(view.roles[0]?.current).toBe(true)
    expect(view.chips).toEqual(['Mentoring', 'Agile', 'Client management'])
    expect(view.related?.slug).toBe('poesia')
    expect(view.subtitle).toBe('JEVIS Junior Enterprise · Pisa, Italy')
  })
})

describe('schemas', () => {
  it('accepts the seed content and an empty site', () => {
    expect(siteContentSchema.safeParse(seedSite).success).toBe(true)
    expect(snapshotSchema.safeParse(snapshot()).success).toBe(true)
  })

  it('rejects unsafe storage keys and non-http URLs', () => {
    const bad = {
      ...emptySiteContent(),
      profile: { ...emptySiteContent().profile, portraitKey: '../etc/passwd' },
    }
    expect(siteContentSchema.safeParse(bad).success).toBe(false)
    const js = {
      ...emptySiteContent(),
      socials: [{ id: 'x', platform: 'website', url: 'javascript:alert(1)', inHero: true }],
    }
    expect(siteContentSchema.safeParse(js).success).toBe(false)
  })
})
