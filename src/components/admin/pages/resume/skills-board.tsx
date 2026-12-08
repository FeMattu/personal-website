'use client'

import { Plus, Trash2 } from 'lucide-react'
import { ConfirmDelete } from '@/components/admin/form/confirm-delete'
import { EditLocaleTabs, LTextField } from '@/components/admin/form/fields'
import { DragHandle, SortableList, type HandleProps } from '@/components/admin/form/sortable-list'
import { TagInput } from '@/components/admin/form/tag-input'
import { Button } from '@/components/ui/button'
import type { SkillGroup } from '@/lib/content/schema'
import { MAX_SKILL_GROUPS, errorAt, newSkillGroup } from './entry-model'

/** "Competenze" tab: sortable grid of skill groups (name + skills) and a dashed "Nuovo gruppo" card. */
export function SkillsBoard({
  groups,
  errors,
  onChange,
}: {
  groups: SkillGroup[]
  errors: Record<string, string>
  onChange: (groups: SkillGroup[]) => void
}) {
  const update = (id: string, patch: Partial<SkillGroup>) =>
    onChange(groups.map((g) => (g.id === id ? { ...g, ...patch } : g)))

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          I gruppi compaiono nella sezione Competenze del sito, in questo ordine.
        </p>
        <EditLocaleTabs />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <SortableList
          items={groups}
          layout="grid"
          as="div"
          className="contents"
          onReorder={onChange}
          renderItem={(group, handle, index) => (
            <GroupCard
              group={group}
              handle={handle}
              index={index}
              errors={errors}
              onChange={(patch) => update(group.id, patch)}
              onRemove={() => onChange(groups.filter((g) => g.id !== group.id))}
            />
          )}
        />
        <button
          type="button"
          disabled={groups.length >= MAX_SKILL_GROUPS}
          onClick={() => onChange([...groups, newSkillGroup(groups.length)])}
          className="flex min-h-40 items-center justify-center gap-2 rounded-xl border border-dashed border-border-strong text-sm font-medium text-muted-foreground transition-colors outline-none hover:border-ring hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50"
        >
          <Plus className="size-4" aria-hidden />
          Nuovo gruppo
        </button>
      </div>
    </div>
  )
}

function GroupCard({
  group,
  handle,
  index,
  errors,
  onChange,
  onRemove,
}: {
  group: SkillGroup
  handle: HandleProps
  index: number
  errors: Record<string, string>
  onChange: (patch: Partial<SkillGroup>) => void
  onRemove: () => void
}) {
  const name = group.label.en.trim() || `Gruppo ${index + 1}`
  const itemsError = errorAt(errors, `${index}.items`)
  return (
    <div className="flex h-full flex-col gap-4 rounded-xl border bg-card p-4">
      <div className="flex items-center gap-2">
        <DragHandle handle={handle} label={name} className="-ml-1.5" />
        <span className="min-w-0 flex-1 truncate font-mono text-xs text-muted-foreground tabular-nums">
          {group.items.length === 1 ? '1 competenza' : `${group.items.length} competenze`}
        </span>
        <ConfirmDelete
          title={`Eliminare il gruppo «${name}»?`}
          onConfirm={onRemove}
          trigger={
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-9 text-destructive-text hover:text-destructive-text"
              aria-label={`Elimina il gruppo ${name}`}
            >
              <Trash2 aria-hidden />
            </Button>
          }
        />
      </div>
      <LTextField
        label="Nome del gruppo"
        value={group.label}
        maxLength={60}
        onChange={(label) => onChange({ label })}
        error={errorAt(errors, `${index}.label`)}
      />
      <div className="space-y-2">
        <TagInput
          value={group.items}
          max={40}
          label={`Competenze del gruppo ${name}`}
          placeholder="Aggiungi una competenza…"
          onChange={(items) => onChange({ items })}
        />
        {itemsError ? (
          <p className="text-xs text-destructive-text" role="alert">
            {itemsError}
          </p>
        ) : null}
      </div>
    </div>
  )
}
