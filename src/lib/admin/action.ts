import 'server-only'
import { revalidatePath } from 'next/cache'
import type { z } from 'zod'
import { fail, ok, type ActionResult } from '@/lib/action-result'
import { AuthError, assertAdmin } from '@/lib/auth/session'
import { ContentError } from '@/lib/db/repositories/content'
import { logChange, type ChangeEntity } from '@/lib/db/repositories/publication'
import { UploadError } from '@/lib/uploads/images'

/** Maps zod issues to `{ "a.b": "message" }` (first message per path). */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {}
  for (const issue of error.issues) {
    const path = issue.path.join('.') || 'form'
    out[path] ??= issue.message
  }
  return out
}

function prismaCode(error: unknown): string | null {
  if (typeof error !== 'object' || error === null) return null
  const code: unknown = Reflect.get(error, 'code')
  return typeof code === 'string' && /^P\d{4}$/.test(code) ? code : null
}

/** Any thrown value -> a safe Italian message (internals are only logged). */
export function toFailure(error: unknown): ReturnType<typeof fail> {
  if (error instanceof AuthError) return fail('Sessione scaduta: accedi di nuovo')
  if (error instanceof ContentError) return fail(error.message, error.fieldErrors)
  if (error instanceof UploadError) return fail(error.message)
  const code = prismaCode(error)
  if (code === 'P2002') return fail('Esiste già un elemento con questo valore')
  if (code === 'P2025') return fail('Elemento non trovato (forse è stato eliminato)')
  console.error('[admin action]', error)
  return fail('Qualcosa è andato storto. Riprova.')
}

export interface ChangeNote {
  entity: ChangeEntity
  entityId?: string
  summary: string
}

/**
 * The one write pipeline of the admin: assertAdmin -> zod -> handler (repository) -> change log ->
 * revalidate the admin -> ActionResult. Never throws to the caller. Public pages are NOT revalidated:
 * they read the publication, which only "Publish" changes.
 */
export async function adminWrite<S extends z.ZodType, T = undefined>(
  schema: S,
  input: unknown,
  handler: (data: z.infer<S>) => Promise<T>,
  note?: ChangeNote | ((data: z.infer<S>, result: T) => ChangeNote | null),
): Promise<ActionResult<T>> {
  try {
    await assertAdmin()
    const parsed = schema.safeParse(input)
    if (!parsed.success) return fail('Controlla i campi evidenziati', fieldErrors(parsed.error))
    const result = await handler(parsed.data)
    const change = typeof note === 'function' ? note(parsed.data, result) : note
    if (change) await logChange(change.entity, change.entityId ?? '', change.summary)
    revalidatePath('/admin', 'layout')
    return ok(result)
  } catch (error) {
    return toFailure(error)
  }
}
