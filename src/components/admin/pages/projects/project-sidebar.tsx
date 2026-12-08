'use client'

import { useRouter } from 'next/navigation'
import { useId, useState } from 'react'
import { toast } from 'sonner'
import { deleteProject } from '@/actions/admin/projects'
import { ConfirmDelete } from '@/components/admin/form/confirm-delete'
import { Field, useEditLocale } from '@/components/admin/form/fields'
import { BrowserFrame } from '@/components/portfolio/browser-frame'
import { Tag } from '@/components/portfolio/tag'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { displayUrl } from '@/lib/content/format'
import { LIMITS, STATUSES, type Status } from '@/lib/content/schema'
import { tr } from '@/lib/i18n/text'
import { slugify } from '@/lib/slug'
import { cn } from '@/lib/utils'
import type { ProjectInput } from '@/lib/validation/admin'
import type { ProjectCardProps } from './project-editor'

const STATUS_LABELS: Record<Status, { label: string; dot: string }> = {
  PUBLISHED: { label: 'Pubblicato', dot: 'bg-success' },
  DRAFT: { label: 'Bozza', dot: 'bg-warning' },
}

const isStatus = (v: string): v is Status => (STATUSES as readonly string[]).includes(v)

/** «Pubblicazione»: status, featured slot, public address and delete. */
export function PublicationCard({
  input,
  update,
  errors,
  projectId,
  featuredCount,
}: ProjectCardProps & { projectId: string; featuredCount: number }) {
  const router = useRouter()
  const statusId = useId()
  const featuredId = useId()
  const slugId = useId()
  const [slug, setSlug] = useState(input.slug)
  const used = featuredCount + (input.featured ? 1 : 0)
  const noSlot = !input.featured && featuredCount >= LIMITS.featuredProjects
  // Offer the title-based address only while the placeholder one from «Nuovo progetto» is still in use.
  const suggested = input.slug.startsWith('untitled-project') ? slugify(input.title) : ''

  const commitSlug = (raw: string) => {
    const next = slugify(raw) || input.slug
    setSlug(next)
    if (next !== input.slug) update({ slug: next })
  }

  const onDelete = async () => {
    const result = await deleteProject(projectId, input.title)
    if (!result.ok) {
      toast.error(result.error)
      return
    }
    toast.success('Progetto eliminato')
    router.push('/admin/projects')
    router.refresh()
  }

  return (
    <section className="rounded-xl border bg-card p-5">
      <h2 className="text-base font-semibold tracking-[-0.01em]">Pubblicazione</h2>
      <div className="mt-4 space-y-5">
        <Field label="Stato" htmlFor={statusId}>
          <Select value={input.status} onValueChange={(v) => isStatus(v) && update({ status: v })}>
            <SelectTrigger id={statusId} className="h-10 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  <span aria-hidden className={cn('size-2 rounded-full', STATUS_LABELS[s].dot)} />
                  {STATUS_LABELS[s].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <div className="flex items-start justify-between gap-3">
          <div>
            <Label htmlFor={featuredId} className="text-sm font-medium">
              In evidenza in home
            </Label>
            <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
              {used} / {LIMITS.featuredProjects} posti usati
            </p>
            {noSlot ? (
              <p className="mt-1 text-xs text-warning-text">
                Posti esauriti: togli un altro progetto dalla home.
              </p>
            ) : null}
            {errors.featured ? (
              <p className="mt-1 text-xs text-destructive-text" role="alert">
                {errors.featured}
              </p>
            ) : null}
          </div>
          <Switch
            id={featuredId}
            checked={input.featured}
            disabled={noSlot}
            onCheckedChange={(featured) => update({ featured })}
            className="mt-0.5"
          />
        </div>

        <Field label="Indirizzo" htmlFor={slugId} error={errors.slug}>
          <div
            className={cn(
              'flex h-10 items-stretch overflow-hidden rounded-md border focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50',
              errors.slug && 'border-destructive',
            )}
          >
            <span className="flex items-center border-r bg-surface px-2.5 font-mono text-xs text-muted-foreground">
              /projects/
            </span>
            <input
              id={slugId}
              value={slug}
              maxLength={80}
              spellCheck={false}
              autoComplete="off"
              aria-invalid={!!errors.slug}
              onChange={(e) => setSlug(e.target.value)}
              onBlur={(e) => commitSlug(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitSlug(e.currentTarget.value)
              }}
              className="min-w-0 flex-1 bg-transparent px-2.5 font-mono text-sm outline-none"
            />
          </div>
          {suggested && suggested !== input.slug && !errors.slug ? (
            <button
              type="button"
              onClick={() => commitSlug(suggested)}
              className="text-xs text-brand-text underline-offset-2 hover:underline"
            >
              Usa il titolo: /projects/{suggested}
            </button>
          ) : null}
        </Field>

        <div className="border-t pt-4">
          <ConfirmDelete
            title={`Eliminare «${input.title || 'Senza titolo'}»?`}
            onConfirm={onDelete}
            trigger={
              <button
                type="button"
                className="text-sm font-medium text-destructive-text underline-offset-2 hover:underline"
              >
                Elimina progetto…
              </button>
            }
          />
        </div>
      </div>
    </section>
  )
}

/** «Anteprima card in home»: the home ProjectCard, updated live as you type. */
export function HomeCardPreview({ input }: { input: ProjectInput }) {
  const { locale } = useEditLocale()
  const summary = tr(input.summary, locale)
  return (
    <section
      aria-labelledby="home-card-preview"
      className="overflow-hidden rounded-xl border bg-card"
    >
      <h2
        id="home-card-preview"
        className="border-b px-4 py-3 text-xs font-medium text-muted-foreground"
      >
        Anteprima card in home
      </h2>
      <div className={cn(!input.featured && 'opacity-70')}>
        <BrowserFrame
          url={displayUrl(input.liveUrl) || input.slug}
          imageKey={input.previewMode === 'NONE' ? null : input.previewKey}
          alt=""
          placeholder="Anteprima"
          sizes="300px"
        />
        <div className="space-y-2 border-t p-4">
          {input.tags.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {input.tags.slice(0, 3).map((t) => (
                <Tag key={t}>{t}</Tag>
              ))}
            </div>
          ) : null}
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="truncate text-base font-semibold tracking-[-0.02em]">
              {input.title || 'Senza titolo'}
            </h3>
            <span className="font-mono text-xs text-muted-foreground">{input.year}</span>
          </div>
          <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
            {summary || 'Aggiungi una descrizione breve.'}
          </p>
        </div>
      </div>
      {!input.featured ? (
        <p className="border-t px-4 py-2.5 text-xs text-muted-foreground">
          Non in evidenza: la card non compare in home.
        </p>
      ) : null}
    </section>
  )
}
