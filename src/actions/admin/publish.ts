'use server'

import { revalidatePath, updateTag } from 'next/cache'
import { fail, ok, type ActionResult } from '@/lib/action-result'
import { toFailure } from '@/lib/admin/action'
import { assertAdmin } from '@/lib/auth/session'
import { PUBLICATION_TAG } from '@/lib/content/public'
import { publishWorkingCopy, revertToPublication } from '@/lib/db/repositories/publication'
import { getStorage } from '@/lib/storage'

/** Best effort: a file that cannot be removed only wastes space, it never breaks a page. */
async function removeFiles(keys: string[]): Promise<void> {
  const storage = getStorage()
  await Promise.allSettled(keys.map((key) => storage.delete(key)))
}

/** "Pubblica modifiche": freezes the drafts into the live publication and refreshes the public site. */
export async function publishChanges(): Promise<ActionResult> {
  try {
    await assertAdmin()
    const { orphanKeys } = await publishWorkingCopy()
    updateTag(PUBLICATION_TAG)
    revalidatePath('/', 'layout')
    await removeFiles(orphanKeys)
    return ok()
  } catch (error) {
    return toFailure(error)
  }
}

/** "Annulla tutte": discards every unpublished change, restoring the live publication as the draft. */
export async function revertChanges(): Promise<ActionResult> {
  try {
    await assertAdmin()
    const result = await revertToPublication()
    if (!result) return fail('Non c’è ancora nessuna versione pubblicata da ripristinare')
    await removeFiles(result.orphanKeys)
    revalidatePath('/admin', 'layout')
    return ok()
  } catch (error) {
    return toFailure(error)
  }
}
