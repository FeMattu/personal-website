'use client'

import { Loader2, Upload } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { toast } from 'sonner'
import { AdminCard } from '@/components/admin/form/admin-card'
import { EditLocaleTabs, Field, LTextField, TextField } from '@/components/admin/form/fields'
import { TagInput } from '@/components/admin/form/tag-input'
import { uploadFile } from '@/components/admin/form/upload'
import { LogoTile } from '@/components/portfolio/logo-tile'
import { Tag } from '@/components/portfolio/tag'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { monogram } from '@/lib/content/format'
import type { Entry } from '@/lib/content/schema'
import {
  currentMonthIso,
  entryPeriodText,
  entryTitle,
  errorAt,
  fromMonth,
  monthOf,
  type ProjectOption,
} from './entry-model'
import { RolesEditor } from './roles-editor'

const LOGO_ACCEPT = 'image/svg+xml,image/png,image/jpeg,image/webp'
const NO_PROJECT = '__none__'

type Patch = (patch: Partial<Entry>) => void

/** "Modifica voce": the right column of the Esperienze / Formazione tabs. */
export function EntryEditor({
  entry,
  projects,
  errors,
  onPatch,
}: {
  entry: Entry
  projects: ProjectOption[]
  errors: Record<string, string>
  onPatch: Patch
}) {
  const projectId = useId()
  const visibleId = useId()
  const visibleHintId = useId()

  return (
    <AdminCard
      title="Modifica voce"
      description={entryTitle(entry)}
      action={
        <div className="flex flex-wrap items-center gap-2">
          <Tag variant={entry.visible ? 'success' : 'warning'}>
            {entry.visible ? 'Visibile' : 'Nascosta'}
          </Tag>
          <EditLocaleTabs />
        </div>
      }
      bodyClassName="space-y-6"
    >
      <LogoField entry={entry} onPatch={onPatch} error={errors.initials ?? errors.logoKey} />

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Organizzazione"
          value={entry.org}
          onChange={(org) => onPatch({ org })}
          error={errors.org}
        />
        <TextField
          label="Luogo"
          value={entry.place}
          onChange={(place) => onPatch({ place })}
          error={errors.place}
        />
      </div>

      <LTextField
        label="Descrizione breve"
        value={entry.about}
        maxLength={200}
        onChange={(about) => onPatch({ about })}
        error={errorAt(errors, 'about')}
      />

      <DatesFields entry={entry} errors={errors} onPatch={onPatch} />

      {entry.kind === 'EDUCATION' ? (
        <LTextField
          label="Nota"
          value={entry.note ?? { en: '' }}
          maxLength={200}
          hint="Facoltativa: ad esempio il voto o la tesi."
          onChange={(note) => onPatch({ note })}
          error={errorAt(errors, 'note')}
        />
      ) : null}

      <RolesEditor roles={entry.roles} errors={errors} onChange={(roles) => onPatch({ roles })} />

      <Field label="Competenze collegate" error={errorAt(errors, 'skills')}>
        <TagInput
          value={entry.skills}
          max={30}
          label="Competenze collegate"
          placeholder="Aggiungi…"
          onChange={(skills) => onPatch({ skills })}
        />
      </Field>

      <Field label="Progetto collegato" htmlFor={projectId} error={errors.projectId}>
        <Select
          value={entry.projectId ?? NO_PROJECT}
          onValueChange={(v) => onPatch({ projectId: v === NO_PROJECT ? null : v })}
        >
          <SelectTrigger id={projectId} className="h-10 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NO_PROJECT}>Nessuno</SelectItem>
            {projects.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <div className="flex items-center justify-between gap-4 rounded-lg border px-4 py-3">
        <div>
          <Label htmlFor={visibleId} className="text-sm font-medium">
            Visibile
          </Label>
          <p id={visibleHintId} className="mt-0.5 text-xs text-muted-foreground">
            Le voci nascoste non compaiono nel curriculum pubblico.
          </p>
        </div>
        <Switch
          id={visibleId}
          aria-describedby={visibleHintId}
          checked={entry.visible}
          onCheckedChange={(visible) => onPatch({ visible })}
        />
      </div>
    </AdminCard>
  )
}

function LogoField({ entry, onPatch, error }: { entry: Entry; onPatch: Patch; error?: string }) {
  const file = useRef<HTMLInputElement>(null)
  const initialsId = useId()
  const [busy, setBusy] = useState(false)

  const upload = async (selected: File) => {
    setBusy(true)
    const result = await uploadFile('logo', selected)
    setBusy(false)
    if (result.ok) onPatch({ logoKey: result.data.key })
    else toast.error(result.error)
  }

  return (
    <div className="flex items-start gap-4">
      <LogoTile logoKey={entry.logoKey} monogram={monogram(entry.org, entry.initials)} size="lg" />
      <div className="min-w-0 flex-1 space-y-2">
        <p className="text-sm font-medium">Logo</p>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            className="h-9 px-3"
            disabled={busy}
            onClick={() => file.current?.click()}
          >
            {busy ? <Loader2 className="animate-spin" aria-hidden /> : <Upload aria-hidden />}
            Carica SVG / PNG
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="h-9 px-3"
            disabled={!entry.logoKey}
            onClick={() => onPatch({ logoKey: null })}
          >
            Usa iniziali
          </Button>
          <div className="flex items-center gap-2">
            <Label htmlFor={initialsId} className="text-xs text-muted-foreground">
              Iniziali
            </Label>
            <Input
              id={initialsId}
              value={entry.initials ?? ''}
              maxLength={6}
              placeholder={monogram(entry.org)}
              aria-invalid={!!error}
              onChange={(e) => onPatch({ initials: e.target.value || null })}
              className="h-9 w-24 font-mono text-sm uppercase"
            />
          </div>
        </div>
        {error ? (
          <p className="text-xs text-destructive-text" role="alert">
            {error}
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">
            Senza logo il sito mostra le iniziali (automatiche dal nome se lasci vuoto).
          </p>
        )}
        <input
          ref={file}
          type="file"
          accept={LOGO_ACCEPT}
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(e) => {
            const selected = e.target.files?.[0]
            e.target.value = ''
            if (selected) void upload(selected)
          }}
        />
      </div>
    </div>
  )
}

function DatesFields({
  entry,
  errors,
  onPatch,
}: {
  entry: Entry
  errors: Record<string, string>
  onPatch: Patch
}) {
  const startId = useId()
  const endId = useId()
  const ongoingId = useId()
  const ongoing = entry.endDate === null
  const period = entryPeriodText(entry)

  return (
    <fieldset className="space-y-3">
      <legend className="mb-3 text-sm font-medium">Date</legend>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Inizio" htmlFor={startId} error={errors.startDate}>
          <Input
            id={startId}
            type="month"
            value={monthOf(entry.startDate)}
            aria-invalid={!!errors.startDate}
            onChange={(e) => onPatch({ startDate: fromMonth(e.target.value) })}
            className="h-10"
          />
        </Field>
        <Field label="Fine" htmlFor={endId} error={errors.endDate}>
          <Input
            id={endId}
            type="month"
            value={monthOf(entry.endDate)}
            disabled={ongoing}
            aria-invalid={!!errors.endDate}
            onChange={(e) => onPatch({ endDate: fromMonth(e.target.value) })}
            className="h-10"
          />
        </Field>
        <TextField
          label="Etichetta periodo"
          value={entry.periodLabel ?? ''}
          placeholder="es. 5 months"
          error={errors.periodLabel}
          onChange={(v) => onPatch({ periodLabel: v || null })}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Checkbox
            id={ongoingId}
            checked={ongoing}
            onCheckedChange={(checked) =>
              onPatch({ endDate: checked === true ? null : currentMonthIso() })
            }
          />
          <Label htmlFor={ongoingId} className="text-sm">
            In corso
          </Label>
        </div>
        {period ? (
          <p className="text-xs text-muted-foreground">
            Sul sito: <span className="font-mono">{period}</span>
          </p>
        ) : null}
      </div>
    </fieldset>
  )
}
