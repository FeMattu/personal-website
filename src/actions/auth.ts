'use server'

import { AuthError } from 'next-auth'
import { headers } from 'next/headers'
import { signIn, signOut } from '@/auth'
import { clientIp, loginLimiter } from '@/lib/auth/rate-limit'

export type LoginState = { error?: string }

/** Only same-site admin paths are valid post-login destinations (no open redirect). */
function safeCallback(value: FormDataEntryValue | string | null | undefined): string {
  const v = typeof value === 'string' ? value : ''
  return /^\/admin(\/[\w\-/]*)?$/.test(v) && !v.startsWith('/admin/login') ? v : '/admin'
}

export async function loginWithPassword(_prev: LoginState, form: FormData): Promise<LoginState> {
  const ip = clientIp(await headers())
  if (!loginLimiter.hit(ip)) return { error: 'Troppi tentativi. Riprova tra qualche minuto.' }
  try {
    await signIn('credentials', {
      email: String(form.get('email') ?? ''),
      password: String(form.get('password') ?? ''),
      redirectTo: safeCallback(form.get('callbackUrl')),
    })
    return {}
  } catch (error) {
    // signIn throws NEXT_REDIRECT on success: only Auth.js errors are failures.
    if (error instanceof AuthError) return { error: 'Email o password non corretti.' }
    throw error
  }
}

export async function loginWithProvider(provider: 'github' | 'google', callbackUrl?: string) {
  await signIn(provider, { redirectTo: safeCallback(callbackUrl) })
}

export async function logout() {
  await signOut({ redirectTo: '/admin/login' })
}
