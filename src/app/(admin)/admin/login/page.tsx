import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { auth, authProviders } from '@/auth'
import { LoginForm } from '@/components/admin/login-form'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Accedi' }

const ERRORS: Record<string, string> = {
  AccessDenied: 'Questo account non è autorizzato ad accedere all’area admin.',
  OAuthAccountNotLinked: 'Questo indirizzo è già collegato a un altro metodo di accesso.',
  Configuration: 'Accesso non configurato correttamente sul server.',
}

/** A0: centered card with password login + GitHub / Google (each shown only when configured). */
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>
}) {
  const session = await auth()
  if (session?.user?.isAdmin) redirect('/admin')
  const { callbackUrl, error } = await searchParams
  const providers = authProviders()
  return (
    <main id="main" className="flex min-h-dvh items-center justify-center px-4 py-16">
      <div className="w-full max-w-[380px]">
        <div className="mb-8 text-center">
          <span className="mx-auto flex size-11 items-center justify-center rounded-xl bg-primary text-sm font-bold text-primary-foreground">
            FM
          </span>
          <h1 className="mt-5 text-2xl font-semibold tracking-[-0.025em]">Accedi all’area admin</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Gestisci i contenuti del tuo portfolio
          </p>
        </div>
        <LoginForm
          providers={providers}
          callbackUrl={callbackUrl ?? '/admin'}
          initialError={error ? (ERRORS[error] ?? 'Accesso non riuscito. Riprova.') : undefined}
        />
        <p className="mt-6 text-center text-sm">
          <Link href="/" className="text-brand-text hover:underline">
            ← Torna al sito
          </Link>
        </p>
      </div>
    </main>
  )
}
