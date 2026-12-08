'use client'

import { Plus, X } from 'lucide-react'
import { useId, useState } from 'react'
import { AdminCard } from '@/components/admin/form/admin-card'
import { Field, LTextField, TextField } from '@/components/admin/form/fields'
import { TagInput } from '@/components/admin/form/tag-input'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { ProjectLink } from '@/lib/content/schema'
import type { ProjectCardProps } from './project-editor'

const MAX_LINKS = 8

/** «Informazioni di base»: title, short description, category, year, tags. */
export function BasicInfoCard({
  input,
  update,
  errors,
  categories,
}: ProjectCardProps & { categories: string[] }) {
  const categoryId = useId()
  const listId = useId()
  const yearId = useId()
  const [year, setYear] = useState(String(input.year))

  return (
    <AdminCard title="Informazioni di base" bodyClassName="space-y-5">
      <TextField
        label="Titolo"
        value={input.title}
        onChange={(title) => update({ title })}
        error={errors.title}
      />
      <LTextField
        label="Descrizione breve"
        value={input.summary}
        onChange={(summary) => update({ summary })}
        multiline
        rows={3}
        maxLength={400}
        error={errors['summary.en']}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          label="Categoria"
          htmlFor={categoryId}
          error={errors.category}
          hint="Scegli una categoria o scrivine una nuova."
        >
          <Input
            id={categoryId}
            list={listId}
            value={input.category}
            maxLength={40}
            aria-invalid={!!errors.category}
            onChange={(e) => update({ category: e.target.value })}
            className="h-10"
          />
          <datalist id={listId}>
            {categories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </Field>
        <Field label="Anno" htmlFor={yearId} error={errors.year}>
          <Input
            id={yearId}
            type="number"
            inputMode="numeric"
            min={1990}
            max={2100}
            value={year}
            aria-invalid={!!errors.year}
            onChange={(e) => {
              setYear(e.target.value)
              const n = Number.parseInt(e.target.value, 10)
              if (Number.isInteger(n) && n >= 1990 && n <= 2100) update({ year: n })
            }}
            onBlur={() => setYear(String(input.year))}
            className="h-10 font-mono"
          />
        </Field>
      </div>
      <Field
        label="Tag"
        hint="I primi due compaiono come «Tipo» nell'elenco; i primi tre sulla card."
      >
        <TagInput
          value={input.tags}
          onChange={(tags) => update({ tags })}
          max={12}
          label="Aggiungi un tag"
        />
      </Field>
    </AdminCard>
  )
}

/** «Scheda tecnica»: role, client, stack and links (the grid under the title of the detail page). */
export function TechSheetCard({ input, update, errors }: ProjectCardProps) {
  const setLink = (index: number, patch: Partial<ProjectLink>) =>
    update((prev) => ({ links: prev.links.map((l, i) => (i === index ? { ...l, ...patch } : l)) }))
  const addLink = () =>
    update((prev) =>
      prev.links.length >= MAX_LINKS ? {} : { links: [...prev.links, { label: '', url: '' }] },
    )
  const removeLink = (index: number) =>
    update((prev) => ({ links: prev.links.filter((_, i) => i !== index) }))

  return (
    <AdminCard
      title="Scheda tecnica"
      description="La griglia sotto il titolo nella pagina di dettaglio."
      bodyClassName="space-y-5"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <LTextField
          label="Ruolo"
          value={input.role}
          onChange={(role) => update({ role })}
          maxLength={120}
        />
        <TextField
          label="Cliente / partner"
          value={input.client ?? ''}
          onChange={(client) => update({ client: client === '' ? null : client })}
          error={errors.client}
        />
      </div>
      <Field label="Stack" hint="Tecnologie usate: Invio o virgola per aggiungere.">
        <TagInput
          value={input.stack}
          onChange={(stack) => update({ stack })}
          max={20}
          label="Aggiungi una tecnologia"
        />
      </Field>

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-medium">Link</h3>
          <Button
            type="button"
            variant="outline"
            className="h-8 px-2.5"
            onClick={addLink}
            disabled={input.links.length >= MAX_LINKS}
          >
            <Plus aria-hidden />
            Aggiungi link
          </Button>
        </div>
        {input.links.length === 0 ? (
          <p className="text-xs text-muted-foreground">Nessun link: aggiungi codice, demo, PDF…</p>
        ) : (
          <ul className="space-y-2">
            {input.links.map((link, i) => {
              const urlError = errors[`links.${i}.url`]
              return (
                <li key={i} className="space-y-1">
                  <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,5fr)_auto] items-center gap-2">
                    <Input
                      value={link.label}
                      maxLength={40}
                      placeholder="Etichetta"
                      aria-label={`Etichetta del link ${i + 1}`}
                      onChange={(e) => setLink(i, { label: e.target.value })}
                      className="h-10"
                    />
                    <Input
                      value={link.url}
                      placeholder="https://"
                      aria-label={`URL del link ${i + 1}`}
                      aria-invalid={!!urlError}
                      onChange={(e) => setLink(i, { url: e.target.value })}
                      className="h-10 font-mono text-sm"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-10 text-destructive-text hover:text-destructive-text"
                      aria-label={`Rimuovi il link ${link.label || i + 1}`}
                      onClick={() => removeLink(i)}
                    >
                      <X aria-hidden />
                    </Button>
                  </div>
                  {urlError ? (
                    <p className="text-xs text-destructive-text" role="alert">
                      {urlError}
                    </p>
                  ) : null}
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </AdminCard>
  )
}
