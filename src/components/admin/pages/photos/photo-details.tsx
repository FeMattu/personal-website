'use client'

import { Trash2 } from 'lucide-react'
import { useEffect, useId } from 'react'
import { updatePhoto } from '@/actions/admin/photos'
import { AdminCard } from '@/components/admin/form/admin-card'
import { ConfirmDelete } from '@/components/admin/form/confirm-delete'
import {
  EditLocaleProvider,
  EditLocaleTabs,
  Field,
  LTextField,
  TextField,
} from '@/components/admin/form/fields'
import { useAutosave, type Autosave } from '@/components/admin/shell/autosave'
import { photoSrc } from '@/components/site/photo-image'
import { Tag } from '@/components/portfolio/tag'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import type { Photo, PhotoCategory } from '@/lib/content/schema'
import { tr } from '@/lib/i18n/text'
import type { PhotoUpdate } from '@/lib/validation/admin'

/** Radix Select items cannot have an empty value: this sentinel stands for "no category". */
export const NO_CATEGORY = '__none__'

/** The editable part of a photo (exactly the `updatePhoto` payload). */
export function toPhotoUpdate(photo: Photo): PhotoUpdate {
  return {
    title: photo.title,
    alt: photo.alt,
    categoryId: photo.categoryId,
    camera: photo.camera,
    lens: photo.lens,
    settings: photo.settings,
    showExif: photo.showExif,
  }
}

export const categoryLabel = (category: PhotoCategory) => tr(category.name, 'it') || 'Senza nome'

/**
 * "Dettagli foto" card. Mount it with `key={photo.id}`: the autosave baseline is the photo at mount time.
 * Edits go up through `onChange` (the board owns the photo list); the autosave state goes up through
 * `onAutosave` so the page header can show it and "Salva bozza" / "Pubblica" can flush it.
 */
export function PhotoDetails({
  photo,
  categories,
  onChange,
  onAutosave,
  onDelete,
}: {
  photo: Photo
  categories: PhotoCategory[]
  onChange: (patch: Partial<PhotoUpdate>) => void
  onAutosave: (autosave: Autosave) => void
  onDelete: () => Promise<void>
}) {
  const photoId = photo.id
  const input = toPhotoUpdate(photo)
  const { status, savedAt, errors, flush } = useAutosave(input, (value) =>
    updatePhoto(photoId, value),
  )
  useEffect(() => {
    onAutosave({ status, savedAt, errors, flush })
  }, [status, savedAt, errors, flush, onAutosave])

  // `updatePhoto` validates `{ id, input }`: zod paths start with "input."; repository errors do not.
  const fieldError = (path: string): string | undefined => errors[`input.${path}`] ?? errors[path]
  const categoryId = useId()
  const exifId = useId()
  const altMissing = photo.alt.en.trim() === ''
  const title = photo.title.trim() || 'Senza titolo'

  return (
    <AdminCard title="Dettagli foto" description={title} bodyClassName="space-y-5">
      {/* eslint-disable-next-line @next/next/no-img-element -- renditions are pre-generated at upload time */}
      <img
        src={photoSrc(photo, 720)}
        alt={tr(photo.alt, 'it')}
        width={photo.width}
        height={photo.height}
        className="max-h-[360px] w-full rounded-lg border bg-muted object-contain"
        style={{ aspectRatio: `${photo.width} / ${photo.height}` }}
      />

      <TextField
        label="Titolo"
        value={photo.title}
        onChange={(v) => onChange({ title: v })}
        error={fieldError('title')}
      />

      <Field label="Categoria" htmlFor={categoryId} error={fieldError('categoryId')}>
        <Select
          value={photo.categoryId ?? NO_CATEGORY}
          onValueChange={(v) => onChange({ categoryId: v === NO_CATEGORY ? null : v })}
        >
          <SelectTrigger id={categoryId} className="h-10 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NO_CATEGORY}>Nessuna categoria</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {categoryLabel(c)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <EditLocaleProvider>
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <EditLocaleTabs />
            {altMissing ? <Tag variant="warning">Testo alternativo mancante</Tag> : null}
          </div>
          <LTextField
            label="Testo alternativo"
            value={photo.alt}
            onChange={(alt) => onChange({ alt })}
            multiline
            rows={3}
            maxLength={300}
            error={fieldError('alt.en') ?? fieldError('alt.it')}
            hint="Obbligatorio per pubblicare: senza testo alternativo la foto non compare sul sito."
          />
        </div>
      </EditLocaleProvider>

      <div className="grid grid-cols-2 gap-3">
        <TextField
          label="Fotocamera"
          value={photo.camera ?? ''}
          onChange={(v) => onChange({ camera: v === '' ? null : v })}
          placeholder="da EXIF"
          error={fieldError('camera')}
        />
        <TextField
          label="Obiettivo"
          value={photo.lens ?? ''}
          onChange={(v) => onChange({ lens: v === '' ? null : v })}
          placeholder="da EXIF"
          error={fieldError('lens')}
        />
      </div>

      <TextField
        label="Impostazioni"
        value={photo.settings ?? ''}
        onChange={(v) => onChange({ settings: v === '' ? null : v })}
        placeholder="f/2.8 · 1/200 s · ISO 100"
        mono
        error={fieldError('settings')}
      />

      <div className="flex items-center gap-2.5">
        <Checkbox
          id={exifId}
          checked={photo.showExif}
          onCheckedChange={(checked) => onChange({ showExif: checked === true })}
        />
        <Label htmlFor={exifId} className="text-sm font-normal">
          Mostra i dati EXIF sul sito
        </Label>
      </div>

      <Separator />

      <ConfirmDelete
        title={`Eliminare «${title}»?`}
        onConfirm={onDelete}
        trigger={
          <Button
            variant="ghost"
            className="h-9 px-2 text-destructive-text hover:text-destructive-text"
          >
            <Trash2 aria-hidden />
            Elimina foto
          </Button>
        }
      />
    </AdminCard>
  )
}
