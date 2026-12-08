'use client'

import { Eye, Menu } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Fragment, useEffect, useState, useTransition, type ReactNode } from 'react'
import { toast } from 'sonner'
import { publishChanges } from '@/actions/admin/publish'
import { Button } from '@/components/ui/button'
import { useShell } from './admin-shell'
import { relativeTime, type Autosave } from './autosave'

export interface Crumb {
  label: string
  href?: string
}

/** Sticky 56px header (§5.2): hamburger (mobile) · breadcrumb · status · page actions. */
export function AdminPageHeader({
  crumbs,
  status,
  actions,
}: {
  crumbs: Crumb[]
  status?: ReactNode
  actions?: ReactNode
}) {
  const { openNav } = useShell()
  return (
    <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur">
      <div className="flex h-14 items-center gap-3 px-4 sm:px-7">
        <Button
          variant="ghost"
          size="icon"
          className="size-10 lg:hidden"
          onClick={openNav}
          aria-label="Apri il menu"
        >
          <Menu aria-hidden />
        </Button>
        <nav aria-label="Percorso" className="min-w-0 flex-1">
          <ol className="flex items-center gap-2 truncate text-sm">
            {crumbs.map((c, i) => (
              <Fragment key={`${c.label}-${i}`}>
                {i > 0 ? (
                  <li aria-hidden className="text-muted-foreground">
                    /
                  </li>
                ) : null}
                <li className="truncate">
                  {c.href ? (
                    <Link href={c.href} className="text-muted-foreground hover:text-foreground">
                      {c.label}
                    </Link>
                  ) : (
                    <span aria-current="page" className="font-medium">
                      {c.label}
                    </span>
                  )}
                </li>
              </Fragment>
            ))}
          </ol>
        </nav>
        {status ? (
          <div className="hidden text-xs text-muted-foreground md:block">{status}</div>
        ) : null}
        {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
      </div>
    </header>
  )
}

/** "Salvato in bozza · 2 min fa" or "● N modifiche non pubblicate". */
export function SaveStatusText({ autosave }: { autosave?: Autosave }) {
  const { pendingCount } = useShell()
  const [, tick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 30_000)
    return () => clearInterval(id)
  }, [])
  if (autosave?.status === 'saving') return <span>Salvataggio…</span>
  if (autosave?.status === 'dirty') return <span>Modifiche non ancora salvate</span>
  if (autosave?.status === 'error')
    return <span className="text-destructive-text">Salvataggio non riuscito</span>
  if (autosave?.savedAt) return <span>Salvato in bozza · {relativeTime(autosave.savedAt)}</span>
  if (pendingCount > 0) {
    return (
      <span className="inline-flex items-center gap-2 text-warning-text">
        <span aria-hidden className="size-2 rounded-full bg-warning" />
        {pendingCount === 1
          ? '1 modifica non pubblicata'
          : `${pendingCount} modifiche non pubblicate`}
      </span>
    )
  }
  return <span>Tutto pubblicato</span>
}

/** Publishes every draft (flushing the current form first). */
export function PublishButton({
  autosave,
  label = 'Pubblica',
}: {
  autosave?: Autosave
  label?: string
}) {
  const router = useRouter()
  const [pending, start] = useTransition()
  return (
    <Button
      className="h-9 px-3.5 hover:bg-primary-hover"
      disabled={pending}
      onClick={() =>
        start(async () => {
          if (autosave && !(await autosave.flush())) return
          const result = await publishChanges()
          if (result.ok) {
            toast.success('Modifiche pubblicate: il sito è aggiornato')
            router.refresh()
          } else toast.error(result.error)
        })
      }
    >
      {pending ? 'Pubblicazione…' : label}
    </Button>
  )
}

/** "Anteprima": opens the public site in Draft Mode in a new tab. */
export function PreviewButton({ path = '/' }: { path?: string }) {
  return (
    <Button asChild variant="outline" className="h-9 px-3">
      <a
        href={`/api/draft?to=${encodeURIComponent(path)}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        <Eye aria-hidden />
        <span className="hidden sm:inline">Anteprima</span>
      </a>
    </Button>
  )
}

/** Standard actions of an editing page: status · "Salva bozza" · "Pubblica". */
export function DraftHeader({
  crumbs,
  autosave,
  preview,
}: {
  crumbs: Crumb[]
  autosave: Autosave
  preview?: string
}) {
  return (
    <AdminPageHeader
      crumbs={crumbs}
      status={<SaveStatusText autosave={autosave} />}
      actions={
        <>
          {preview ? <PreviewButton path={preview} /> : null}
          <Button
            variant="outline"
            className="h-9 px-3"
            onClick={async () => {
              if (await autosave.flush()) toast.success('Salvato in bozza')
            }}
          >
            Salva bozza
          </Button>
          <PublishButton autosave={autosave} />
        </>
      }
    />
  )
}
