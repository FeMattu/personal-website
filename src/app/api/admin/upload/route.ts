import { revalidatePath } from 'next/cache'
import { NextResponse } from 'next/server'
import { auth } from '@/auth'
import { createPhoto } from '@/lib/db/repositories/content'
import { logChange } from '@/lib/db/repositories/publication'
import { UPLOAD_KINDS, type UploadKind } from '@/lib/storage/keys'
import { UploadError, storeUpload } from '@/lib/uploads/images'
import { ingestPhoto } from '@/lib/uploads/photo'

export const dynamic = 'force-dynamic'
export const maxDuration = 120

const json = (status: number, body: unknown) => NextResponse.json(body, { status })

/** Rejects cross-site POSTs: the Origin header (when present) must match the request host. */
function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin')
  if (!origin) return true
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host')
  try {
    return new URL(origin).host === host
  } catch {
    return false
  }
}

/**
 * Admin uploads (multipart, field `file` + `kind`). A route handler instead of a server action so large
 * PNG / JPEG originals are not bound by the server-action body limit.
 * - kind=photo: gallery photo -> EXIF + WebP renditions + DB row (returns `{ photoId, duplicate }`)
 * - other kinds: normalised file in storage (returns `{ key, name, size, width, height }`)
 */
export async function POST(request: Request) {
  const session = await auth()
  if (!session?.user?.isAdmin) return json(401, { error: 'Sessione scaduta: accedi di nuovo' })
  if (!sameOrigin(request)) return json(403, { error: 'Origine non consentita' })

  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return json(400, { error: 'Richiesta non valida' })
  }
  const file = form.get('file')
  const kind = String(form.get('kind') ?? '')
  if (!(file instanceof File)) return json(400, { error: 'Nessun file ricevuto' })

  try {
    if (kind === 'photo') {
      const rawCategory = form.get('categoryId')
      const categoryId = typeof rawCategory === 'string' && rawCategory ? rawCategory : null
      const photo = await ingestPhoto(file, categoryId)
      const { id, duplicate } = await createPhoto(photo)
      if (!duplicate) await logChange('photo', id, 'Foto caricata')
      revalidatePath('/admin', 'layout')
      return json(200, { photoId: id, duplicate })
    }
    if (!(UPLOAD_KINDS as readonly string[]).includes(kind))
      return json(400, { error: 'Tipo di upload sconosciuto' })
    return json(200, await storeUpload(kind as UploadKind, file))
  } catch (error) {
    if (error instanceof UploadError) return json(422, { error: error.message })
    console.error('[upload]', error)
    return json(500, { error: 'Caricamento non riuscito. Riprova.' })
  }
}
