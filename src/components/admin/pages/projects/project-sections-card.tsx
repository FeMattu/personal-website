'use client'

import { Plus, X } from 'lucide-react'
import { AdminCard } from '@/components/admin/form/admin-card'
import { ConfirmDelete } from '@/components/admin/form/confirm-delete'
import { useEditLocale } from '@/components/admin/form/fields'
import { DragHandle, SortableList } from '@/components/admin/form/sortable-list'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { pad2 } from '@/lib/content/format'
import type { ProjectSection } from '@/lib/content/schema'
import type { LText } from '@/lib/i18n/text'
import type { ProjectCardProps } from './project-editor'

const MAX_SECTIONS = 20

const textOf = (value: LText, locale: string) =>
  (value as Record<string, string | undefined>)[locale] ?? ''

/** «Contenuto della pagina»: numbered Markdown sections of the detail page, drag to reorder. */
export function SectionsCard({ input, update }: ProjectCardProps) {
  const { locale } = useEditLocale()
  const tag = locale.toUpperCase()

  const setSection = (id: string, field: 'title' | 'body', text: string) =>
    update((prev) => ({
      sections: prev.sections.map((s) =>
        s.id === id ? { ...s, [field]: { ...s[field], [locale]: text } } : s,
      ),
    }))
  const remove = (id: string) =>
    update((prev) => ({ sections: prev.sections.filter((s) => s.id !== id) }))
  const add = () =>
    update((prev) =>
      prev.sections.length >= MAX_SECTIONS
        ? {}
        : {
            sections: [
              ...prev.sections,
              { id: crypto.randomUUID(), title: { en: '' }, body: { en: '' } },
            ],
          },
    )

  return (
    <AdminCard
      title="Contenuto della pagina"
      description="Sezioni numerate nell'ordine mostrato. Supporta Markdown."
      action={
        <Button
          type="button"
          variant="outline"
          className="h-8 px-2.5"
          onClick={add}
          disabled={input.sections.length >= MAX_SECTIONS}
        >
          <Plus aria-hidden />
          Sezione
        </Button>
      }
    >
      {input.sections.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          Nessuna sezione. Aggiungine una con «Sezione» (es. Context, What I built, Outcome).
        </p>
      ) : (
        <SortableList<ProjectSection>
          items={input.sections}
          onReorder={(sections) => update({ sections })}
          className="space-y-3"
          renderItem={(section, handle, index) => {
            const n = pad2(index + 1)
            const title = textOf(section.title, locale)
            return (
              <div className="space-y-2.5 rounded-lg border bg-background p-3">
                <div className="flex items-center gap-2">
                  <DragHandle handle={handle} label={`sezione ${n}`} />
                  <span className="w-6 font-mono text-xs text-brand-text" aria-hidden>
                    {n}
                  </span>
                  <Input
                    value={title}
                    maxLength={80}
                    placeholder={
                      locale === 'en'
                        ? 'Titolo della sezione'
                        : section.title.en || 'Titolo della sezione'
                    }
                    aria-label={`Titolo della sezione ${n} (${tag})`}
                    onChange={(e) => setSection(section.id, 'title', e.target.value)}
                    className="h-9 flex-1 font-medium"
                  />
                  <ConfirmDelete
                    title={`Rimuovere la sezione ${n}${section.title.en ? ` «${section.title.en}»` : ''}?`}
                    description="Il testo della sezione (in tutte le lingue) viene tolto dalla bozza."
                    confirmLabel="Rimuovi"
                    onConfirm={() => remove(section.id)}
                    trigger={
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-9 text-destructive-text hover:text-destructive-text"
                        aria-label={`Rimuovi la sezione ${n}`}
                      >
                        <X aria-hidden />
                      </Button>
                    }
                  />
                </div>
                <Textarea
                  value={textOf(section.body, locale)}
                  rows={5}
                  maxLength={10000}
                  placeholder={
                    locale === 'en' ? 'Testo in Markdown…' : section.body.en || 'Testo in Markdown…'
                  }
                  aria-label={`Testo della sezione ${n} (${tag}, Markdown)`}
                  onChange={(e) => setSection(section.id, 'body', e.target.value)}
                  className="text-sm leading-relaxed"
                />
              </div>
            )
          }}
        />
      )}
    </AdminCard>
  )
}
