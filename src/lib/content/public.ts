import 'server-only'
import { draftMode } from 'next/headers'
import { unstable_cache } from 'next/cache'
import { latestPublication, loadWorkingSnapshot } from '@/lib/db/repositories/publication'
import { emptySiteContent } from './defaults'
import type { Snapshot } from './schema'
import { publicView, type PublicView } from './select'

/** Cache tag of the live publication: expired by "Publish" / "Revert" (`updateTag`). */
export const PUBLICATION_TAG = 'publication'

const EMPTY: Snapshot = {
  version: 1,
  site: emptySiteContent(),
  entries: [],
  skillGroups: [],
  projects: [],
  photoCategories: [],
  photos: [],
}

const cachedPublication = unstable_cache(
  async (): Promise<Snapshot> => (await latestPublication())?.snapshot ?? EMPTY,
  ['publication-v1'],
  { tags: [PUBLICATION_TAG], revalidate: 3600 },
)

/**
 * What the public site renders. Normally the cached live publication; in Next.js Draft Mode
 * (enabled from the admin "Anteprima" button) the uncached working copy with all drafts.
 */
export async function getPublicContent(): Promise<PublicView & { preview: boolean }> {
  const { isEnabled } = await draftMode()
  const snapshot = isEnabled ? await loadWorkingSnapshot() : await cachedPublication()
  return { ...publicView(snapshot, { includeDrafts: isEnabled }), preview: isEnabled }
}

/** The live publication only (no Draft Mode): sitemap and other non-page contexts. */
export async function getPublishedView(): Promise<PublicView> {
  return publicView(await cachedPublication())
}
