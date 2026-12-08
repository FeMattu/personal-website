import { PrismaAdapter } from '@auth/prisma-adapter'
import NextAuth from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import GitHub from 'next-auth/providers/github'
import Google from 'next-auth/providers/google'
import { z } from 'zod'
import { env } from '@/env'
import { isAdminEmail } from '@/lib/auth/allowlist'
import { verifyPassword } from '@/lib/auth/password'
import { prisma } from '@/lib/db/prisma'

const credentialsSchema = z.object({ email: z.string(), password: z.string().min(1) })

/**
 * Auth.js v5: JWT sessions + Prisma adapter (OAuth accounts are stored). Providers: password (scrypt hash),
 * GitHub and Google, each enabled only when its env vars are set. Whatever the provider, only `ADMIN_EMAIL`
 * may sign in (enforced in `signIn`); Google additionally requires a verified e-mail.
 * The config is lazy so `next build` needs no auth secrets.
 */
export const { handlers, auth, signIn, signOut } = NextAuth(() => {
  const a = env('auth')
  const providers = []

  if (a.AUTH_GOOGLE_ID && a.AUTH_GOOGLE_SECRET) {
    providers.push(Google({ clientId: a.AUTH_GOOGLE_ID, clientSecret: a.AUTH_GOOGLE_SECRET }))
  }
  if (a.AUTH_GITHUB_ID && a.AUTH_GITHUB_SECRET) {
    providers.push(GitHub({ clientId: a.AUTH_GITHUB_ID, clientSecret: a.AUTH_GITHUB_SECRET }))
  }
  if (a.ADMIN_PASSWORD_HASH) {
    const hash = a.ADMIN_PASSWORD_HASH
    providers.push(
      Credentials({
        credentials: { email: {}, password: {} },
        async authorize(raw) {
          const parsed = credentialsSchema.safeParse(raw)
          if (!parsed.success) return null
          if (!isAdminEmail(parsed.data.email, a.ADMIN_EMAIL)) return null
          if (!(await verifyPassword(parsed.data.password, hash))) return null
          return { id: 'admin', email: a.ADMIN_EMAIL, name: 'Admin' }
        },
      }),
    )
  }

  return {
    adapter: PrismaAdapter(prisma),
    session: { strategy: 'jwt', maxAge: 60 * 60 * 24 * 7 },
    trustHost: true,
    providers,
    pages: { signIn: '/admin/login', error: '/admin/login' },
    callbacks: {
      signIn: ({ user, account, profile }) => {
        if (account?.provider === 'google' && profile?.email_verified !== true) return false
        return isAdminEmail(user.email, a.ADMIN_EMAIL)
      },
      jwt: ({ token }) => {
        token.isAdmin = isAdminEmail(token.email, a.ADMIN_EMAIL)
        return token
      },
      session: ({ session, token }) => {
        if (session.user) session.user.isAdmin = token.isAdmin === true
        return session
      },
    },
  }
})

/** Which sign-in methods the login page should offer. */
export const authProviders = () => {
  const a = env('auth')
  return {
    password: !!a.ADMIN_PASSWORD_HASH,
    github: !!(a.AUTH_GITHUB_ID && a.AUTH_GITHUB_SECRET),
    google: !!(a.AUTH_GOOGLE_ID && a.AUTH_GOOGLE_SECRET),
  }
}
