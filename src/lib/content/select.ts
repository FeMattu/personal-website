import { LIMITS, type Entry, type Photo, type Project, type Snapshot } from './schema'

const byPosition = <T extends { position: number }>(a: T, b: T) => a.position - b.position

/** True when a photo may appear publicly: published and with the required EN alt text. */
export const isPhotoPublishable = (p: Photo) => p.status === 'PUBLISHED' && p.alt.en.trim() !== ''

export interface PublicView {
  site: Snapshot['site']
  experiences: Entry[]
  educations: Entry[]
  /** Experience then education: the order the detail sheet's Previous / Next walks through. */
  entries: Entry[]
  skillGroups: Snapshot['skillGroups']
  projects: Project[]
  featuredProjects: Project[]
  photoCategories: Snapshot['photoCategories']
  photos: Photo[]
  homePhotos: Photo[]
}

/**
 * Applies every visibility rule of the public site to a snapshot: hidden entries, draft projects,
 * photos without alt text are dropped (`includeDrafts` keeps them for the admin preview); featured/home limits are capped; links to hidden projects removed.
 */
export function publicView(s: Snapshot, { includeDrafts = false } = {}): PublicView {
  const projects = s.projects
    .filter((p) => includeDrafts || p.status === 'PUBLISHED')
    .sort(byPosition)
  const publishedIds = new Set(projects.map((p) => p.id))
  const visible = s.entries
    .filter((e) => e.visible)
    .sort(byPosition)
    .map((e) => (e.projectId && !publishedIds.has(e.projectId) ? { ...e, projectId: null } : e))
  const experiences = visible.filter((e) => e.kind === 'EXPERIENCE')
  const educations = visible.filter((e) => e.kind === 'EDUCATION')
  const photos = s.photos
    .filter((p) => (includeDrafts ? p.status === 'PUBLISHED' : isPhotoPublishable(p)))
    .sort(byPosition)
  const usedCategories = new Set(photos.map((p) => p.categoryId))

  return {
    site: s.site,
    experiences,
    educations,
    entries: [...experiences, ...educations],
    skillGroups: [...s.skillGroups].sort(byPosition).filter((g) => g.items.length > 0),
    projects,
    featuredProjects: projects.filter((p) => p.featured).slice(0, LIMITS.featuredProjects),
    photoCategories: [...s.photoCategories]
      .sort(byPosition)
      .filter((c) => usedCategories.has(c.id)),
    photos,
    homePhotos: photos.filter((p) => p.showOnHome).slice(0, LIMITS.homePhotos),
  }
}

/** Distinct project categories in display order (for the filter tabs). */
export const projectCategories = (projects: Project[]) => [
  ...new Set(projects.map((p) => p.category)),
]

/** Next project in the (circular) display order. */
export function nextProject(projects: Project[], slug: string): Project | null {
  if (projects.length < 2) return null
  const i = projects.findIndex((p) => p.slug === slug)
  return projects[(i + 1) % projects.length] ?? null
}
