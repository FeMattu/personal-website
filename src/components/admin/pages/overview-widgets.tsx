'use client'

import { Plus, Upload } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useId, useState, useTransition, type ReactNode } from 'react'
import { toast } from 'sonner'
import { createProject } from '@/actions/admin/projects'
import { revertChanges } from '@/actions/admin/publish'
import { createEntry } from '@/actions/admin/resume'
import { setAvailability } from '@/actions/admin/site'
import { ConfirmDelete } from '@/components/admin/form/confirm-delete'
import {
  AdminPageHeader,
  PreviewButton,
  PublishButton,
  SaveStatusText,
} from '@/components/admin/shell/page-header'
import { Switch } from '@/components/ui/switch'

export function OverviewHeader() {
  return (
    <AdminPageHeader
      crumbs={[{ label: 'Panoramica' }]}
      status={<SaveStatusText />}
      actions={
        <>
          <PreviewButton />
          <PublishButton label="Pubblica modifiche" />
        </>
      }
    />
  )
}

/** Quick switch for the availability bar (saved as a draft like everything else). */
export function AvailabilityCard({ enabled, message }: { enabled: boolean; message: string }) {
  const router = useRouter()
  const id = useId()
  const [on, setOn] = useState(enabled)
  const [pending, start] = useTransition()
  return (
    <section className="flex items-center justify-between gap-6 rounded-xl border bg-card px-5 py-4">
      <div>
        <h2 className="text-base font-semibold">Disponibilità</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Mostra la barra «{message || 'Disponibile per nuovi progetti'}» in cima al sito.
        </p>
      </div>
      <div className="flex items-center gap-3">
        <label htmlFor={id} className="text-sm text-muted-foreground">
          {on ? 'Attiva' : 'Spenta'}
        </label>
        <Switch
          id={id}
          checked={on}
          disabled={pending}
          onCheckedChange={(value) => {
            setOn(value)
            start(async () => {
              const result = await setAvailability(value)
              if (!result.ok) {
                setOn(!value)
                toast.error(result.error)
              } else router.refresh()
            })
          }}
        />
      </div>
    </section>
  )
}

export function RevertAllButton() {
  const router = useRouter()
  return (
    <ConfirmDelete
      title="Annullare tutte le modifiche non pubblicate?"
      description="Le bozze tornano identiche alla versione pubblicata. I file caricati e non pubblicati vengono eliminati."
      confirmLabel="Annulla tutte"
      trigger={
        <button type="button" className="text-sm font-medium text-destructive-text hover:underline">
          Annulla tutte
        </button>
      }
      onConfirm={async () => {
        const result = await revertChanges()
        if (result.ok) {
          toast.success('Modifiche annullate')
          router.refresh()
        } else toast.error(result.error)
      }}
    />
  )
}

function ShortcutCard({
  icon,
  title,
  text,
  onClick,
  href,
}: {
  icon: ReactNode
  title: string
  text: string
  onClick?: () => void
  href?: string
}) {
  const body = (
    <>
      <span className="flex size-10 items-center justify-center rounded-lg bg-secondary">
        {icon}
      </span>
      <span className="text-left">
        <span className="block text-sm font-semibold">{title}</span>
        <span className="block text-xs text-muted-foreground">{text}</span>
      </span>
    </>
  )
  const cls =
    'flex w-full items-center gap-4 rounded-xl border border-dashed border-border-strong p-5 transition-colors hover:border-ring hover:bg-brand-subtle'
  return href ? (
    <Link href={href} className={cls}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {body}
    </button>
  )
}

/** Dashed shortcuts: new project, upload photos, new experience. */
export function Shortcuts() {
  const router = useRouter()
  const [, start] = useTransition()
  return (
    <div className="grid gap-3 md:grid-cols-3">
      <ShortcutCard
        icon={<Plus className="size-4" aria-hidden />}
        title="Nuovo progetto"
        text="Aggiungi al portfolio"
        onClick={() =>
          start(async () => {
            const r = await createProject()
            if (r.ok && r.data) router.push(`/admin/projects/${r.data}`)
            else if (!r.ok) toast.error(r.error)
          })
        }
      />
      <ShortcutCard
        icon={<Upload className="size-4" aria-hidden />}
        title="Carica foto"
        text="Nella galleria"
        href="/admin/photos"
      />
      <ShortcutCard
        icon={<Plus className="size-4" aria-hidden />}
        title="Nuova esperienza"
        text="Lavoro o formazione"
        onClick={() =>
          start(async () => {
            const r = await createEntry('EXPERIENCE')
            if (r.ok && r.data) router.push(`/admin/resume?tab=experience&id=${r.data}`)
            else if (!r.ok) toast.error(r.error)
          })
        }
      />
    </div>
  )
}
