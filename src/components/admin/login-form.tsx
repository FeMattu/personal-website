'use client'

import { useActionState, useTransition } from 'react'
import { loginWithPassword, loginWithProvider, type LoginState } from '@/actions/auth'
import { SocialIcon } from '@/components/portfolio/social-icon'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.4a5.5 5.5 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.6-5.2 3.6-8.7z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9H1.4v3.1A12 12 0 0 0 12 24z"
      />
      <path fill="#FBBC05" d="M5.4 14.4a7.2 7.2 0 0 1 0-4.7V6.6h-4a12 12 0 0 0 0 10.9l4-3.1z" />
      <path
        fill="#EA4335"
        d="M12 4.8c1.7 0 3.3.6 4.5 1.8l3.4-3.4A12 12 0 0 0 1.4 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8z"
      />
    </svg>
  )
}

/** Password form + OAuth buttons. Only ADMIN_EMAIL is accepted by the server, whatever the method. */
export function LoginForm({
  providers,
  callbackUrl,
  initialError,
}: {
  providers: { password: boolean; github: boolean; google: boolean }
  callbackUrl: string
  initialError?: string
}) {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(loginWithPassword, {
    error: initialError,
  })
  const [oauthPending, startOauth] = useTransition()
  const oauth = providers.github || providers.google

  return (
    <div className="rounded-2xl border bg-card p-6">
      {providers.password ? (
        <form action={formAction} className="space-y-4">
          <input type="hidden" name="callbackUrl" value={callbackUrl} />
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              required
              className="h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              className="h-11"
            />
          </div>
          <Button type="submit" disabled={pending} className="h-11 w-full hover:bg-primary-hover">
            {pending ? 'Accesso…' : 'Accedi'}
          </Button>
        </form>
      ) : null}

      {state.error ? (
        <p role="alert" className="mt-4 text-sm text-destructive-text">
          {state.error}
        </p>
      ) : null}

      {providers.password && oauth ? (
        <div className="my-5 flex items-center gap-3 text-xs tracking-wider text-muted-foreground uppercase">
          <span className="h-px flex-1 bg-border" />
          oppure
          <span className="h-px flex-1 bg-border" />
        </div>
      ) : null}

      <div className="space-y-2">
        {providers.google ? (
          <Button
            type="button"
            variant="outline"
            className="h-11 w-full"
            disabled={oauthPending}
            onClick={() => startOauth(() => loginWithProvider('google', callbackUrl))}
          >
            <GoogleIcon />
            Continua con Google
          </Button>
        ) : null}
        {providers.github ? (
          <Button
            type="button"
            variant="outline"
            className="h-11 w-full"
            disabled={oauthPending}
            onClick={() => startOauth(() => loginWithProvider('github', callbackUrl))}
          >
            <SocialIcon platform="github" />
            Continua con GitHub
          </Button>
        ) : null}
      </div>

      {!providers.password && !oauth ? (
        <p className="text-sm text-muted-foreground">
          Nessun metodo di accesso configurato: imposta ADMIN_PASSWORD_HASH oppure le credenziali
          OAuth.
        </p>
      ) : null}
    </div>
  )
}
