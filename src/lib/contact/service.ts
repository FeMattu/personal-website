import 'server-only'
import { createHash } from 'node:crypto'
import { messagesRepo } from '@/lib/db/repositories/messages'
import { contactSchema } from '@/lib/validation/contact'
import { sendContactEmail } from './mailer'

export const RATE_LIMIT = { max: 5, windowMs: 60 * 60 * 1000 }

export type ContactOutcome =
  | { ok: true }
  | { ok: false; reason: 'invalid'; fieldErrors: Record<string, string> }
  | { ok: false; reason: 'rate_limited' | 'error' }

/** sha256(ip + secret): rate limiting without storing raw addresses. */
export function hashIp(ip: string, secret = process.env.AUTH_SECRET ?? ''): string {
  return createHash('sha256').update(`${ip}|${secret}`).digest('hex')
}

/**
 * Validates, applies the honeypot and the DB-backed rate limit, stores the message (table `Message`)
 * and e-mails it to the owner. An e-mail failure never fails the submission: the message is stored.
 */
export async function submitContact(
  raw: unknown,
  ctx: { ip: string; locale: string; now?: Date },
): Promise<ContactOutcome> {
  const parsed = contactSchema.safeParse(raw)
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {}
    for (const issue of parsed.error.issues)
      fieldErrors[String(issue.path[0] ?? 'form')] ??= issue.message
    return { ok: false, reason: 'invalid', fieldErrors }
  }
  if (parsed.data.website && parsed.data.website.trim() !== '') return { ok: true }

  const ipHash = hashIp(ctx.ip)
  const since = new Date((ctx.now ?? new Date()).getTime() - RATE_LIMIT.windowMs)
  if ((await messagesRepo.countSince(ipHash, since)) >= RATE_LIMIT.max) {
    return { ok: false, reason: 'rate_limited' }
  }

  try {
    const { name, email, message } = parsed.data
    await messagesRepo.create({ name, email, body: message, locale: ctx.locale, ipHash })
    try {
      await sendContactEmail({ name, email, body: message, locale: ctx.locale })
    } catch (error) {
      console.error('Contact e-mail failed (message was stored):', (error as Error).message)
    }
    return { ok: true }
  } catch (error) {
    console.error('Contact submission failed:', (error as Error).message)
    return { ok: false, reason: 'error' }
  }
}
