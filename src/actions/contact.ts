'use server'

import { headers } from 'next/headers'
import { defaultLocale, isLocale } from '@/i18n/config'
import { clientIp } from '@/lib/auth/rate-limit'
import { submitContact } from '@/lib/contact/service'

export type ContactActionState =
  | { status: 'idle' }
  | { status: 'success' }
  | { status: 'error'; reason: 'rate_limited' | 'error' }
  | { status: 'invalid'; fieldErrors: Record<string, string> }

/** Public action (no session): zod + honeypot + DB rate limit live in the service. */
export async function sendContactMessage(
  input: { name: string; email: string; message: string; website?: string },
  locale: string,
): Promise<ContactActionState> {
  const ip = clientIp(await headers())
  const outcome = await submitContact(input, {
    ip,
    locale: isLocale(locale) ? locale : defaultLocale,
  })
  if (outcome.ok) return { status: 'success' }
  if (outcome.reason === 'invalid') return { status: 'invalid', fieldErrors: outcome.fieldErrors }
  return { status: 'error', reason: outcome.reason }
}
