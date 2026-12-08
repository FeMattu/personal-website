'use client'

import { Loader2, Plus, Search, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { ConfirmDelete } from '@/components/admin/form/confirm-delete'
import { DragHandle, SortableList, type HandleProps } from '@/components/admin/form/sortable-list'
import { LogoTile } from '@/components/portfolio/logo-tile'
import { Tag } from '@/components/portfolio/tag'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { monogram } from '@/lib/content/format'
import type { Entry } from '@/lib/content/schema'
import { cn } from '@/lib/utils'
import { entrySubtitle, entryTitle, matchesQuery } from './entry-model'

/** Left column: search, "Aggiungi" and the sortable list of entries (drag disabled while searching). */
export function EntryList({
  entries,
  selectedId,
  creating,
  onSelect,
  onCreate,
  onDelete,
  onReorder,
}: {
  entries: Entry[]
  selectedId: string | null
  creating: boolean
  onSelect: (id: string) => void
  onCreate: () => void
  onDelete: (entry: Entry) => Promise<void>
  onReorder: (next: Entry[]) => void
}) {
  const [query, setQuery] = useState('')
  const searching = query.trim() !== ''
  const visible = searching ? entries.filter((e) => matchesQuery(e, query)) : entries

  const row = (entry: Entry, handle: HandleProps | null) => {
    const title = entryTitle(entry)
    const selected = entry.id === selectedId
    return (
      <div
        className={cn(
          'flex items-center gap-1.5 py-2.5 pr-3 pl-2 transition-colors',
          selected && 'bg-secondary',
        )}
      >
        {handle ? (
          <DragHandle handle={handle} label={title} />
        ) : (
          <span aria-hidden className="size-8 shrink-0" />
        )}
        <button
          type="button"
          onClick={() => onSelect(entry.id)}
          aria-current={selected ? 'true' : undefined}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-md py-0.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <LogoTile
            logoKey={entry.logoKey}
            monogram={monogram(entry.org, entry.initials)}
            size="sm"
          />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">{title}</span>
            <span className="block truncate text-xs text-muted-foreground">
              {entrySubtitle(entry)}
            </span>
          </span>
          {!entry.visible ? <Tag variant="warning">Nascosta</Tag> : null}
        </button>
        <ConfirmDelete
          title={`Eliminare «${title}»?`}
          onConfirm={() => onDelete(entry)}
          trigger={
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-9 text-destructive-text hover:text-destructive-text"
              aria-label={`Elimina ${title}`}
            >
              <Trash2 aria-hidden />
            </Button>
          }
        />
      </div>
    )
  }

  return (
    <section aria-label="Elenco delle voci" className="rounded-xl border bg-card">
      <div className="flex items-center gap-2 border-b p-3">
        <div className="relative min-w-0 flex-1">
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cerca…"
            aria-label="Cerca tra le voci"
            className="h-10 pl-9"
          />
        </div>
        <Button
          type="button"
          className="h-10 px-3.5 hover:bg-primary-hover"
          disabled={creating}
          onClick={onCreate}
        >
          {creating ? <Loader2 className="animate-spin" aria-hidden /> : <Plus aria-hidden />}
          Aggiungi
        </Button>
      </div>

      {entries.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-muted-foreground">
          Ancora nessuna voce. Crea la prima con «Aggiungi».
        </p>
      ) : visible.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-muted-foreground" role="status">
          Nessuna voce corrisponde a «{query.trim()}».
        </p>
      ) : searching ? (
        <ul className="divide-y overflow-hidden rounded-b-xl">
          {visible.map((entry) => (
            <li key={entry.id}>{row(entry, null)}</li>
          ))}
        </ul>
      ) : (
        <SortableList
          items={entries}
          onReorder={onReorder}
          className="divide-y overflow-hidden rounded-b-xl"
          renderItem={(entry, handle) => row(entry, handle)}
        />
      )}
    </section>
  )
}
