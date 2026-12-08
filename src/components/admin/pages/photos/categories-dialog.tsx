'use client'

import { Plus, Trash2 } from 'lucide-react'
import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { saveCategories } from '@/actions/admin/photos'
import { DragHandle, SortableList } from '@/components/admin/form/sortable-list'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import type { PhotoCategory } from '@/lib/content/schema'
import type { LText } from '@/lib/i18n/text'

/** One editable row: `id` is a local key for dnd-kit, `dbId` the saved category (absent for new rows). */
interface Row {
  id: string
  dbId?: string
  name: LText
}

const MAX_CATEGORIES = 20
const toRows = (categories: PhotoCategory[]): Row[] =>
  categories.map((c) => ({ id: c.id, dbId: c.id, name: { en: c.name.en, it: c.name.it ?? '' } }))

/** "Gestisci categorie": rename (EN / IT), add, delete and reorder; saved all at once with `saveCategories`. */
export function CategoriesDialog({ categories }: { categories: PhotoCategory[] }) {
  const [open, setOpen] = useState(false)
  const [rows, setRows] = useState<Row[]>(() => toRows(categories))
  const [pending, start] = useTransition()

  const onOpenChange = (next: boolean) => {
    if (next) setRows(toRows(categories))
    setOpen(next)
  }
  const update = (id: string, name: LText) =>
    setRows((list) => list.map((r) => (r.id === id ? { ...r, name } : r)))
  const add = () =>
    setRows((list) => [...list, { id: `new-${crypto.randomUUID()}`, name: { en: '', it: '' } }])
  const remove = (id: string) => setRows((list) => list.filter((r) => r.id !== id))

  const save = () =>
    start(async () => {
      if (rows.some((r) => r.name.en.trim() === '')) {
        toast.error('Ogni categoria ha bisogno almeno del nome in inglese')
        return
      }
      const result = await saveCategories(
        rows.map((r) => {
          const name = { en: r.name.en.trim(), it: r.name.it?.trim() ?? '' }
          return r.dbId ? { id: r.dbId, name } : { name }
        }),
      )
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      toast.success('Categorie salvate')
      setOpen(false)
    })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="ghost" className="h-9 px-3 text-muted-foreground hover:text-foreground">
          Gestisci categorie
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Gestisci categorie</DialogTitle>
          <DialogDescription>
            Trascina per riordinare. Eliminando una categoria le sue foto restano nella galleria,
            senza categoria.
          </DialogDescription>
        </DialogHeader>

        {rows.length > 0 ? (
          <>
            <div className="grid grid-cols-[2rem_minmax(0,1fr)_minmax(0,1fr)_2rem] gap-2 text-xs text-muted-foreground">
              <span aria-hidden />
              <span>Nome inglese (EN)</span>
              <span>Nome italiano (IT)</span>
              <span aria-hidden />
            </div>
            <SortableList
              items={rows}
              onReorder={setRows}
              className="max-h-[50vh] space-y-2 overflow-y-auto"
              renderItem={(row, handle, index) => {
                const label = row.name.en.trim() || `Categoria ${index + 1}`
                return (
                  <div className="grid grid-cols-[2rem_minmax(0,1fr)_minmax(0,1fr)_2rem] items-center gap-2">
                    <DragHandle handle={handle} label={label} />
                    <Input
                      aria-label={`Nome inglese della categoria ${index + 1}`}
                      value={row.name.en}
                      maxLength={40}
                      placeholder="Product"
                      onChange={(e) => update(row.id, { ...row.name, en: e.target.value })}
                      className="h-9"
                    />
                    <Input
                      aria-label={`Nome italiano della categoria ${index + 1}`}
                      value={row.name.it ?? ''}
                      maxLength={40}
                      placeholder={row.name.en || 'Prodotto'}
                      onChange={(e) => update(row.id, { ...row.name, it: e.target.value })}
                      className="h-9"
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Elimina categoria ${label}`}
                      onClick={() => remove(row.id)}
                      className="text-muted-foreground hover:text-destructive-text"
                    >
                      <Trash2 aria-hidden />
                    </Button>
                  </div>
                )
              }}
            />
          </>
        ) : (
          <p className="rounded-lg border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
            Nessuna categoria. Le foto possono anche restare senza categoria.
          </p>
        )}

        <div>
          <Button
            variant="outline"
            className="h-9"
            onClick={add}
            disabled={rows.length >= MAX_CATEGORIES}
          >
            <Plus aria-hidden />
            Aggiungi
          </Button>
        </div>

        <DialogFooter>
          <Button variant="outline" className="h-9" onClick={() => setOpen(false)}>
            Annulla
          </Button>
          <Button className="h-9" onClick={save} disabled={pending}>
            {pending ? 'Salvataggio…' : 'Salva'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
