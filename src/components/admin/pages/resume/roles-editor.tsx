'use client'

import { Plus, X } from 'lucide-react'
import { useId } from 'react'
import { ConfirmDelete } from '@/components/admin/form/confirm-delete'
import { useEditLocale } from '@/components/admin/form/fields'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import type { Role } from '@/lib/content/schema'
import { MAX_ROLES, errorAt, newRole } from './entry-model'

/** "Ruoli" of an entry: bordered cards (title, period, one activity per line). */
export function RolesEditor({
  roles,
  onChange,
  errors,
}: {
  roles: Role[]
  onChange: (roles: Role[]) => void
  errors: Record<string, string>
}) {
  const headingId = useId()
  const update = (index: number, patch: Partial<Role>) =>
    onChange(roles.map((r, i) => (i === index ? { ...r, ...patch } : r)))

  return (
    <section aria-labelledby={headingId} className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h3 id={headingId} className="text-sm font-medium">
          Ruoli
        </h3>
        <Button
          type="button"
          variant="outline"
          className="h-9 px-3"
          disabled={roles.length >= MAX_ROLES}
          onClick={() => onChange([...roles, newRole(roles.length)])}
        >
          <Plus aria-hidden />
          Aggiungi ruolo
        </Button>
      </div>
      {roles.length === 0 ? (
        <p className="rounded-lg border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
          Nessun ruolo: aggiungine almeno uno per descrivere cosa hai fatto.
        </p>
      ) : (
        <ul className="space-y-3">
          {roles.map((role, index) => (
            <li key={role.id}>
              <RoleCard
                role={role}
                index={index}
                errors={errors}
                onChange={(patch) => update(index, patch)}
                onRemove={() => onChange(roles.filter((_, i) => i !== index))}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function RoleCard({
  role,
  index,
  errors,
  onChange,
  onRemove,
}: {
  role: Role
  index: number
  errors: Record<string, string>
  onChange: (patch: Partial<Role>) => void
  onRemove: () => void
}) {
  const { locale } = useEditLocale()
  const hintId = useId()
  const n = index + 1
  const tag = locale.toUpperCase()
  const title = role.title[locale] ?? ''
  const points = role.points[locale] ?? []
  const label = role.title.en.trim() || `ruolo ${n}`
  const error =
    errorAt(errors, `roles.${index}.title`) ??
    errorAt(errors, `roles.${index}.period`) ??
    errorAt(errors, `roles.${index}.points`)

  return (
    <div className="space-y-2 rounded-lg border p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          aria-label={`Titolo del ruolo ${n} (${tag})`}
          value={title}
          maxLength={120}
          placeholder={locale === 'en' ? 'Titolo del ruolo' : role.title.en}
          onChange={(e) => onChange({ title: { ...role.title, [locale]: e.target.value } })}
          className="h-10 min-w-0 flex-1 basis-56 font-medium"
        />
        <Input
          aria-label={`Periodo del ruolo ${n}`}
          value={role.period}
          maxLength={60}
          placeholder="Feb 2026 — Now"
          onChange={(e) => onChange({ period: e.target.value })}
          className="h-10 w-full font-mono text-sm sm:w-44"
        />
        <ConfirmDelete
          title="Rimuovere questo ruolo?"
          description="Il ruolo viene tolto dalla voce. La modifica resta in bozza finché non pubblichi."
          confirmLabel="Rimuovi"
          onConfirm={onRemove}
          trigger={
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-10 text-destructive-text hover:text-destructive-text"
              aria-label={`Rimuovi ${label}`}
            >
              <X aria-hidden />
            </Button>
          }
        />
      </div>
      <Textarea
        aria-label={`Attività del ruolo ${n} (${tag})`}
        aria-describedby={hintId}
        aria-invalid={!!error}
        rows={4}
        value={points.join('\n')}
        placeholder={locale === 'en' ? 'Una attività per riga' : role.points.en.join('\n')}
        onChange={(e) =>
          onChange({ points: { ...role.points, [locale]: e.target.value.split('\n') } })
        }
      />
      {error ? (
        <p className="text-xs text-destructive-text" role="alert">
          {error}
        </p>
      ) : null}
      <p id={hintId} className="text-xs text-muted-foreground">
        Una attività per riga: diventa un elenco puntato.
        {locale !== 'en' ? ' Se vuoto, il sito mostra il testo inglese.' : ''}
      </p>
    </div>
  )
}
