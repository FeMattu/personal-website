import { draftMode } from 'next/headers'
import { redirect } from 'next/navigation'
import { auth } from '@/auth'

export const dynamic = 'force-dynamic'

/** Only internal public paths are valid preview targets. */
const safePath = (value: string | null) => (value && /^\/(?!\/)[\w\-/]*$/.test(value) ? value : '/')

/**
 * "Anteprima": enables Next.js Draft Mode (the public site then renders the working copy) and opens the
 * site. Admin only. `?disable=1` turns it off again (used by the preview banner).
 */
export async function GET(request: Request) {
  const url = new URL(request.url)
  const draft = await draftMode()
  if (url.searchParams.has('disable')) {
    draft.disable()
    redirect(safePath(url.searchParams.get('to')))
  }
  const session = await auth()
  if (!session?.user?.isAdmin) redirect('/admin/login')
  draft.enable()
  redirect(safePath(url.searchParams.get('to')))
}
